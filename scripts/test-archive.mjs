import assert from 'node:assert/strict'
import { browserPath } from './browser-path.mjs'
import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { setTimeout as pause } from 'node:timers/promises'
import { preview } from 'vite'
import { archiveData } from '../src/data/archiveData.js'

// 默认预览本地构建，也可传入已启动的本地 HTTP 地址。
// CHROME_PATH 可指定 Chrome 或 Edge。临时配置仅用于本轮，不连接用户浏览器。
const server = process.argv[2] ? null : await preview({
  configFile: false, preview: { host: '127.0.0.1', port: 0, open: false }
})
const url = new URL(process.argv[2] || 'http://127.0.0.1:' + server.httpServer.address().port)
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) && url.protocol === 'http:', '仅支持本地 HTTP 预览')
const origin = url.origin
const profile = await mkdtemp(join(tmpdir(), 'nx-archive-test-'))
const chrome = spawn(browserPath, [
  '--headless', '--no-first-run', '--disable-background-networking', '--disable-sync',
  '--remote-debugging-pipe', '--user-data-dir=' + profile
], { windowsHide: true, stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] })

let seq = 0, sessionId, buffer = ''
const pending = new Map()
const errors = []
const cdp = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq
  pending.set(id, { resolve, reject })
  chrome.stdio[3].write(JSON.stringify({ id, sessionId, method, params }) + '\0')
})
chrome.stdio[4].setEncoding('utf8').on('data', chunk => {
  buffer += chunk
  while (buffer.includes('\0')) {
    const end = buffer.indexOf('\0')
    const msg = JSON.parse(buffer.slice(0, end))
    buffer = buffer.slice(end + 1)
    if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.text)
    const cb = pending.get(msg.id)
    if (!cb) continue
    pending.delete(msg.id)
    if (msg.error) cb.reject(new Error(msg.error.message))
    else cb.resolve(msg.result)
  }
})
chrome.on('exit', () => {
  for (const { reject } of pending.values()) reject(new Error('Chrome exited'))
})
const read = async expression => {
  const reply = await cdp('Runtime.evaluate', { expression, returnByValue: true })
  if (reply.exceptionDetails) throw new Error(reply.exceptionDetails.exception.description)
  return reply.result.value
}
const find = selector => 'document.querySelector(' + JSON.stringify(selector) + ')'
const wait = async expression => {
  for (let i = 0; i < 100; i++) {
    if (await read('Boolean(' + expression + ')')) return
    await pause(70)
  }
  throw new Error('Timeout: ' + expression + ' ' + JSON.stringify(await read('[location.pathname, location.search,document.activeElement.outerHTML.slice(0,140), document.body.innerText.slice(0, 320)]')))
}

const activate = async (selector, method = 'mouse') => {
  const el = find(selector)
  await wait(el + '?.offsetWidth')
  if (method === 'keyboard') {
    await read(el + '.focus()')
    return key('Enter', 13)
  }
  await read(el + '.scrollIntoView({ block: "center", behavior: "instant" })')
  const [x, y, hit] = await read(`(() => {
    const el = ${el}
    const r = el.getBoundingClientRect()
    const x = Math.floor(r.left + r.width / 2), y = Math.floor(r.top + r.height / 2)
    return [x, y, el.contains(document.elementFromPoint(x, y))]
  })()`)
  assert.ok(hit, selector + ' covered at ' + [x, y])
  if (method === 'touch') {
    await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
    await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } else {
    for (const type of ['mousePressed', 'mouseReleased']) {
      await cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
    }
  }
}
const key = async (key, windowsVirtualKeyCode) => {
  for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode, text: type === 'keyDown' && key === 'Enter' ? '\r' : '' })
}

try {
  await once(chrome, 'spawn')
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' })
  sessionId = (await cdp('Target.attachToTarget', { targetId, flatten: true })).sessionId
  await cdp('Runtime.enable')
  await cdp('Network.enable')
  await cdp('Network.setBlockedURLs', { urls: ['https://*'] })
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await cdp('Page.enable')
  const browse = async(path, selector) => {
    await cdp('Page.navigate', {url:origin+path})
    await pause(300)
    await wait(find(selector) + '?.offsetWidth')
  }
  const size = async(width,height) => {
    await cdp('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<768,deviceScaleFactor:1})
    await cdp('Emulation.setTouchEmulationEnabled',{enabled:width<768})
  }
  for(const [w,h] of [[1363,936],[320,690],[375,812],[390,844],[768,1024],[1920,1080]]){
    await size(w,h)
    const method=w<768?'touch':'mouse'
    await browse('/archive/1','.head-actions a[href="#scene"]')
    await pause(350)
    console.log('Detail viewport',w,await read('[document.documentElement.scrollWidth, innerWidth,document.querySelector(".head-actions").getBoundingClientRect().bottom]'))
    assert.ok(await read('document.documentElement.scrollWidth <= innerWidth'))
    assert.ok(await read(find('.head-actions a[href="#scene"]') + '.getBoundingClientRect().bottom < innerHeight'))
    await activate('.head-actions a[href="#scene"]',method)
    await wait('document.activeElement.id==="scene"')
    await activate('.head-actions a[href="#evidence"]',method)
    await wait('document.activeElement.id==="evidence"')
    await activate('.head-figure__btn',method)
    await wait(find('.lightbox-figure img') + '?.src.endsWith("cover.jpg")')
    await key('ArrowRight',39)
    await wait(find('.lightbox-figure img') + '?.src.endsWith("01.jpg")')
    await key('Escape',27)
    await wait('!'+find('.lightbox'))
  }
  await size(1363,936)
  for (const [word, ids] of [
    ['国家级', [1, 2, 4, 5, 9, 21, 22, 23, 24, 25, 26, 27]],
    ['银川市', [1, 4, 13, 16, 17, 24, 25, 26, 31, 38, 43]],
    ['传统技艺', [1, 3, 10, 11, 14, 16, 19, 30, 31, 32, 33, 34]],
    ['IX-17', [37, 38, 39]]
  ]) {
    await browse('/', '.search-trigger')
    await activate('.search-trigger', 'keyboard')
    await wait('document.activeElement === ' + find('.search-panel .search-input'))
    await cdp('Input.insertText', { text: word })
    await wait(find('.result-item'))
    assert.equal(await read('document.querySelectorAll(".result-item").length'), Math.min(8, ids.length))
    await activate('.search-all', 'keyboard')
    await wait(find('.result-count'))
    assert.equal(await read('new URLSearchParams(location.search).get("q")'), word)
    assert.deepEqual(await read('[...document.querySelectorAll(".h-card")].map(a=>Number(a.pathname.split("/").pop()))'), ids)
  }
  for (const [query, page, count] of [
    ['city=' + encodeURIComponent('银川市') + '&page=2', null, 11],
    ['period=' + encodeURIComponent('汉唐'), null, 9],
    ['period=' + encodeURIComponent('年代待核实'), null, 3],
    ['page=99', '4', 7], ['page=2', '2', 12], ['page=-4', null, 12], ['page=2bad', null, 12]
  ]) {
    await browse('/archive?' + query, '.result-count')
    await wait('new URLSearchParams(location.search).get("page") === ' + JSON.stringify(page))
    assert.equal(await read('document.querySelectorAll(".h-card").length'), count, query)
  }
  console.log('Search → archive IDs and page bounds passed')
  await browse('/archive?category='+encodeURIComponent('传统音乐'),'.h-card__title')
  assert.deepEqual((await read('[...document.querySelectorAll(".h-card__title")].map(x=>x.innerText)')).sort(),['泥哇呜','回族花儿','海原回族山花儿','北武当庙寺庙音乐'].sort())
  await activate('.tools-search input')
  await cdp('Input.insertText',{text:'不应命中的关键词'})
  await wait(find('.empty-state'))
  await activate('.empty-state .btn')
  await wait(find('.h-card'))
  await browse('/archive?period=' + encodeURIComponent('年代待核实'), '.h-card')
  assert.equal(await read(find('.result-count strong') + '.innerText'), String(archiveData.filter(item => !item.period || item.period === '年代待核实').length))
  await size(320,690)
  for (const page of [1, 2, 3]) {
    await browse('/archive?level=' + encodeURIComponent('国家级') + '&page=' + page, '.h-card')
    assert.ok(await read('document.documentElement.scrollWidth <= innerWidth'))
    await read('document.querySelectorAll(".h-card img").forEach(img => {img.loading="eager"})')
    await wait('[...document.querySelectorAll(".h-card")].every(el=>el.querySelector("img")?.naturalWidth > 0)')
    const expected = archiveData.filter(item => item.level === '国家级').slice(12*(page-1),12*page)
    assert.deepEqual(await read('[...document.querySelectorAll(".h-card img")].map(img=>img.getAttribute("src"))'), expected.map(i => i.thumbImage))
  }
  await size(1363,936)
  console.log('Archive filters and all national thumbnails passed')
  await browse('/archive?q=' + encodeURIComponent('海原花儿会'), '#archive-card-15')
  assert.ok(await read(find('#archive-card-15') + '.innerText.includes("自治区级")'))
  await browse('/archive?view=catalogue&level=' + encodeURIComponent('国家级'), '.catalogue-row')
  assert.equal(await read(find('.result-count strong') + '.innerText'), '28')
  await activate('.catalogue-links a[href="/archive/21"]')
  await wait(find('#evidence') + '?.innerText.includes("泾源县文化馆")')
  await activate('.crumb a[href^="/archive"]')
  await wait('document.activeElement.id === "archive-card-national-12396"')
  await activate('.unlinked-filter input')
  await wait('location.search.includes("unlinked=1")')
  assert.equal(await read(find('.result-count strong') + '.innerText'), '0')
  assert.equal(await read('document.querySelectorAll(".catalogue-links a[href^=\'/archive/\']").length'), 0)
  await browse('/archive?view=catalogue&unlinked=1', '.catalogue-row')
  assert.equal(await read(find('.result-count strong') + '.innerText'), '198')
  await activate('.custom-pagination .btn-next')
  await wait('location.search.includes("page=2")')
  assert.equal(await read('document.querySelectorAll(".catalogue-row").length'), 12)
  await browse('/archive?view=catalogue&q=' + encodeURIComponent('回族山花儿'), '.catalogue-row')
  await activate('.catalogue-links a[href="/archive/15"]')
  await wait(find('#evidence') + '?.innerText.includes("妥燕")')
  await activate('.crumb a[href^="/archive"]')
  await wait('document.activeElement.id.startsWith("archive-card-nx1")')
  assert.equal(await read('document.querySelectorAll(".catalogue-row").length'), 2)
  await activate('.archive-views a:first-child')
  await wait(find('#archive-card-15'))
  await activate('.search-trigger', 'keyboard')
  await wait('document.activeElement === ' + find('.search-panel .search-input'))
  await cdp('Input.insertText', { text: '黄羊钱鞭' })
  await wait(find('.result-item'))
  await key('Enter', 13)
  await wait('location.pathname==="/archive/23" && '+find('#evidence'))
  assert.equal(await read(find('#evidence a') + '.href'), 'https://www.ihchina.cn/project_details/23479.html')
  await activate('.head-figure__btn','keyboard')
  await wait(find('.lightbox-figure img') + '?.naturalWidth > 0')
  const dance = archiveData.find(item => item.id === 23)
  for (const photo of dance.photos) {
    await wait(find('.lightbox-figure img') + '?.getAttribute("src") === ' + JSON.stringify(photo.src))
    await wait(find('.lightbox-figure img') + '?.naturalWidth > 0')
    assert.equal(await read(find('.lightbox-figure img') + '.alt'), photo.title)
    assert.equal(await read(find('.lightbox-figure a') + '.getAttribute("href")'), photo.source)
    assert.ok(await read(find('.lightbox-figure figcaption') + '.innerText.includes(' + JSON.stringify(photo.credit) + ')'))
    await key('ArrowRight', 39)
  }
  await key('Escape',27)
  await browse('/archive?level=' + encodeURIComponent('国家级') + '&page=3', '#archive-card-43')
  assert.equal(await read(find('.result-count strong') + '.innerText'), '28')
  await activate('#archive-card-43')
  await wait('location.pathname==="/archive/43" && '+find('#evidence'))
  await activate('.crumb a[href^="/archive"]')
  await wait('document.activeElement.id==="archive-card-43"')
  await size(320,690)
  await browse('/archive?view=catalogue&page=99', '.catalogue-row')
  await wait('location.search.includes("page=20")')
  assert.ok(await read('document.documentElement.scrollWidth <= innerWidth'))
  await size(1363,936)
  console.log('Catalogue filters, pagination, detail return and search passed')
  await activate('.search-trigger','keyboard')
  await wait('document.activeElement === '+find('.search-panel .search-input'))
  await cdp('Input.insertText',{text:'青铜峡黄河祭祀'})
  await wait(find('.result-item'))
  await key('Enter',13)
  await wait('location.pathname==="/archive/20" && '+find('#artifact'))
  await wait(find('#artifact') + '.innerText.includes("非祭祀仪式实景")')
  console.log('Global search passed')
  await browse('/archive/100000','.nf-actions a[href="/"]')
  await browse('/archive/1abc','.nf-actions a[href="/"]')
  await browse('/results','#results')
  assert.equal(await read('location.pathname+location.hash'),'/project#results')
  console.log('404 & results passed')
  // The raft is lazy-loaded within its archive and replaces the old illustration.
  for (const [width,height] of [[1280,720],[320,690]]) {
    await size(width,height)
    await browse('/archive/3', '.head-actions a[href="#raft"]')
    await activate('.head-actions a[href="#raft"]', width < 768 ? 'touch' : 'keyboard')
    await wait('document.activeElement.id==="raft"')
    const raft = find('#raft iframe.ready') + '?.contentDocument'
    await wait(raft + '?.querySelector("#stage canvas, #stage #still")')
    assert.equal(await read(raft + '.querySelectorAll("nav button").length'),4)
    assert.ok(await read(raft + '.querySelector("#launch").offsetWidth > 0'))
    assert.ok(await read(raft + '.documentElement.scrollWidth <= ' + find('#raft iframe') + '.clientWidth'))
    assert.equal(await read(find('.toc a[href="#raft"]') + '.innerText'), '三维装配演示')
    assert.equal(await read('document.querySelectorAll("#raft summary, .heritage-figure").length'),0)
  }
  console.log('Embedded raft and navigation passed at desktop and mobile sizes')
  for (const [width,height] of [[1280,800],[320,690]]) {
    await size(width,height)
    await browse('/archive/6', '.head-actions a[href="#puppet"]')
    await activate('.head-actions a[href="#puppet"]', width < 768 ? 'touch' : 'keyboard')
    await wait('document.activeElement.id==="puppet"')
    const frame = find('#puppet iframe.ready')
    const doc = frame + '?.contentDocument'
    const part = sel => doc + '?.querySelector(' + JSON.stringify(sel) + ')'
    await wait(part('#load') + '?.hidden')
    assert.equal(await read(find('.toc a[href="#puppet"]') + '.innerText'), '三维制偶与操演')
    assert.equal(await read(doc + '.querySelectorAll("nav button").length'),5)
    await read(part('#sources') + '.click()')
    await wait('[...'+doc+'.querySelectorAll("#reference img")].every(img=>img.naturalWidth>0)')
    await read(part('#close') + '.click()')
    await read(part('#join') + '.click()')
    await wait(doc + '.querySelectorAll("#tray button").length===15 && [...'+doc+'.querySelectorAll("#tray img")].every(img=>img.naturalWidth>0)')
    await read(part('#model') + '.focus()')
    await key('Enter',13)
    await wait(part('#assembled') + '.textContent==="1 / 15"')
    await read(part('#undo') + '.click()')
    await wait(part('#assembled') + '.textContent==="0 / 15"')
    for (const [selector,step] of [['#apart',2],['nav button:first-child',0],['#next',1],['nav button:last-child',4]]) {
      await read(part(selector) + '.click()')
      await wait(part('#seek') + '.valueAsNumber===' + step)
      assert.ok(await read(doc + '.documentElement.scrollWidth<=' + frame + '.clientWidth'))
    }
    await read(part('#screen') + '.click()')
    await wait(part('#lamp') + '.offsetWidth>0')
    await read(part('.actions button:nth-of-type(2)') + '.click()')
    await wait(part('#play') + '.title==="暂停"')
    await read(part('#play') + '.click()')
    assert.ok(await read(part('nav') + '.getBoundingClientRect().bottom<=' + frame + '.clientHeight'))
  }
  console.log('Yanchi puppet, step controls and screen projection passed at desktop and mobile sizes')
  for (const [width,height] of [[1280,800],[320,690]]) {
    await size(width,height)
    await browse('/archive/35', '.head-actions a[href="#house"]')
    await activate('.head-actions a[href="#house"]', width < 768 ? 'touch' : 'keyboard')
    await wait('document.activeElement.id==="house"')
    const frame = find('#house iframe.ready')
    const house = frame + '?.contentDocument'
    const control = selector => house + '?.querySelector(' + JSON.stringify(selector) + ')'
    await wait(control('#stage canvas, #stage #still') + '?.offsetWidth')
    assert.equal(await read(find('.toc a[href="#house"]') + '.innerText'), '三维营造体验')
    assert.equal(await read(house + '.querySelectorAll("nav button").length'),7)
    for(const [selector,title] of [
      ['#next','定出主房的位置'], ['#next','筑出台基'], ['nav button:nth-child(5)','立柱、架梁、排椽'],
      ['[data-view="frame"]','揭瓦看木架'], ['[data-view="cut"]','剖看东山墙'],
      ['nav button:last-child','抹上细草泥'], ['#next','一座三合院'], ['#next','冬日村落'],
      ['[data-sky="dusk"]','冬日村落'], ['[data-sky="snow"]','冬日村落'], ['#next','定出主房的位置']
    ]) {
      await read(control(selector) + '.click()')
      assert.equal(await read(control('#title') + '.textContent'),title)
      if(title==='冬日村落')await wait(control('#weather')+'.offsetWidth>0')
      assert.ok(await read(house + '.documentElement.scrollWidth <= ' + frame + '.clientWidth'))
      assert.ok(await read(control('nav') + '.getBoundingClientRect().bottom <= ' + frame + '.clientHeight'))
    }
    if(await read('!!' + control('canvas'))){
      await wait(control('#point') + '.offsetWidth')
      await read(control('#point') + '.click()')
      assert.equal(await read(control('#title') + '.textContent'),'筑出台基')
    }else{
      await wait(control('#still') + '?.naturalWidth > 0')
    }
  }
  console.log('Guyuan house construction and courtyard views passed at desktop and mobile sizes')
  for (const [width,height] of [[1280,800],[320,690]]) {
    await size(width,height)
    await browse('/archive/14', '.head-actions a[href="#cave"]')
    await activate('.head-actions a[href="#cave"]', width < 768 ? 'touch' : 'keyboard')
    await wait('document.activeElement.id==="cave"')
    const frame = find('#cave iframe.ready')
    const cave = frame + '?.contentDocument'
    const control = selector => cave + '?.querySelector(' + JSON.stringify(selector) + ')'
    await wait(control('#stage canvas, #stage #still') + '?.offsetWidth')
    assert.equal(await read(find('.toc a[href="#cave"]') + '.innerText'), '三维开挖体验')
    assert.equal(await read(cave + '.querySelectorAll("nav button").length'),5)
    for(const [sel,title] of [
      ['nav button:first-child','选址'],['#next','整理崖面'],['#next','开挖洞室'],
      ['#next','砖石加固'],['#next','院落布局'],['[data-view="drainage"]','崖顶排水'],['[data-view="inside"]','室内起居'],
      ['[data-view="section"]','院落布局']
    ]){
      await read(control(sel)+'.click()')
      await wait(control('#title')+'.textContent==='+JSON.stringify(title))
      assert.ok(await read(cave+'.documentElement.scrollWidth<='+frame+'.clientWidth'))
      assert.ok(await read(control('nav')+'.getBoundingClientRect().bottom<='+frame+'.clientHeight'))
    }
    assert.equal(await read(control('[data-view="section"]')+'.getAttribute("aria-pressed")'),'true')
    await read(control('[data-view="drainage"]')+'.click()')
    await read(control('nav button:nth-child(3)')+'.click()')
    await wait(control('#title')+'.textContent==="开挖洞室"')
    if(await read('!!'+control('canvas'))){
      assert.equal(await read(control('[data-view="section"]')+'.getAttribute("aria-pressed")'),'true')
      await read(control('[data-view="inside"]')+'.click()')
      await read(control('nav button:nth-child(3)')+'.click()')
      await wait(control('#title')+'.textContent==="开挖洞室"')
    }
  }
  console.log('Pengyang cave stages, interior and section passed at desktop and mobile sizes')
  // Hold, reverse, change direction again, and release outside the button.
  for(const [w,h] of [[1120,710],[320,610]]){
    await size(w,h)
    await browse('/viewer/cave/index.html','#canvasArea canvas, #still')
    const touch=w<768
    if(await read('!!'+find('#canvasArea canvas'))){
      const method=touch?'touch':'mouse'
      await activate('[data-view="front"]',method)
      await read('for(let i=0;i<5;i++)document.querySelector("#plus").click()')
      await wait('document.querySelector("[data-view=front]").getAttribute("aria-pressed")==="true"')
      // Zooming into the facade brings the two door papers just above centre.
      const [x,y]=await read(`(()=>{
        const canvas=document.querySelector("#canvasArea canvas").getBoundingClientRect()
        const stage=document.querySelector("#stage").getBoundingClientRect()
        if(canvas.width!==stage.width||canvas.height!==stage.height)throw Error("Scene does not fill the stage")
        const unit=Math.min(canvas.width/6.34,canvas.height/5.93)*2.65
        return [Math.round(canvas.x+canvas.width/2+.28*unit),Math.round(canvas.y+canvas.height/2-.15*unit)]
      })()`)
      if(touch){
        await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
        await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      }else for(const type of ['mousePressed','mouseReleased']){
        await cdp('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1})
      }
      await wait('!document.querySelector("#label").hidden && document.querySelector("#label").innerText.includes("福字")')
      await activate('#label',method)
      await activate('[data-view="outside"]',method)
    }
    const progress=()=>read('+document.querySelector("#range").value')
    const gesture=async(selector,lo,hi)=>{
      const [x,y]=await read(`(() => {
        const b=${find(selector)}.getBoundingClientRect()
        return [Math.round(b.x+b.width/2),Math.round(b.y+b.height/2)]
      })()`)
      const pointer=(type,dx=0)=>touch?
        cdp('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[{x:x+dx,y}]}):
        cdp('Input.dispatchMouseEvent',{type:'mouse'+({Start:'Pressed',End:'Released',Move:'Moved'})[type],
          x:x+dx,y,button:'left',buttons:type==='End'?0:1,clickCount:1})
      await pointer('Start')
      await wait(find('#action')+'.dataset.direction==="forward"')
      const first=await progress()
      assert.ok(first>lo&&first<hi,[selector,first])
      await pointer('Move',touch?30:74)
      await wait('+'+find('#range')+'.value>'+first)
      const forward=await progress()
      await pointer('Move',touch?-12:-36)
      await wait(find('#action')+'.dataset.direction==="back" && +'+find('#range')+'.value<'+forward)
      const backward=await progress()
      await pointer('Move',touch?24:64)
      await wait(find('#action')+'.dataset.direction==="forward" && +'+find('#range')+'.value>'+backward)
      await pointer('End',touch?24:64)
      await wait(find('#action')+'.dataset.direction==="idle"')
      const released=await progress()
      await pause(240)
      assert.equal(await progress(),released,'Release must freeze the model')
    }
    await gesture('#action',1,2)
    await gesture('nav button:first-child',0,1)
    await gesture('nav button:nth-child(3)',1,2)
    await gesture('nav button:nth-child(2)',0,1)
    await gesture('nav button:nth-child(4)',2,3)
    await gesture('nav button:nth-child(5)',3,4)
    await activate('nav button:first-child',touch?'touch':'mouse')
    await wait(find('#range')+'.value==="0"')
    console.log('Pengyang press, reverse and resume',w,await read(find('#canvasArea')+'.firstElementChild.tagName'))
  }
  // A 320px phone can have a much narrower viewer after the archive margins.
  await size(275,467)
  await browse('/viewer/cave/index.html?embed=1','#canvasArea canvas, #still')
  await read('('+find('#range')+').value="1.98";'+find('#range')+'.dispatchEvent(new Event("input"))')
  assert.ok(await read(find('#action')+'.scrollWidth<='+find('#action')+'.clientWidth'))
  if(await read('!!'+find('#canvasArea canvas'))){
    assert.ok(await read(find('#action')+'.getBoundingClientRect().right<='+find('.tools')+'.getBoundingClientRect().left'))
  }
  for(const [width,height] of [[1280,800],[320,690]]){
    await size(width,height)
    await browse('/archive/5', '.head-actions a[href="#brick"]')
    await activate('.head-actions a[href="#brick"]',width<768?'touch':'keyboard')
    await wait('document.activeElement.id==="brick"')
    const frame=find('#brick iframe.ready')
    const doc=frame+'?.contentDocument'
    const control=sel=>doc+'?.querySelector('+JSON.stringify(sel)+')'
    await wait(control('#notice')+'?.hidden')
    assert.equal(await read(find('.toc a[href="#brick"]')+'.innerText'),'三维砖雕体验')
    assert.equal(await read(doc+'.querySelectorAll("nav button").length'),8)
    await read(control('#yard')+'.click()')
    await wait(control('#name')+'.textContent==="院落全景" && '+control('#leaveFocus')+'.offsetWidth')
    assert.ok(await read(control('#labels')+'.hidden && !'+control('footer')+'.offsetHeight'))
    await read(control('#leaveFocus')+'.click()')
    await read(control('#place')+'.click()')
    await wait(control('#name')+'.textContent==="修整拼装" && '+control('#yard')+'.offsetWidth')
    for(const [sel,label] of [['nav button:first-child','和泥入模'],['#blank button:nth-child(3)','入窑焙烧'],
      ['nav button:nth-child(7)','嵌入影壁'],['#site button:nth-child(3)','站在院门口'],['#site button:last-child','院落全景'],['#place','修整拼装']]){
      await read(control(sel)+'.click()')
      await wait(control('#name')+'.textContent==='+JSON.stringify(label))
      assert.ok(await read(doc+'.documentElement.scrollWidth<='+frame+'.clientWidth'))
      assert.ok(await read(control('nav')+'.getBoundingClientRect().bottom<='+frame+'.clientHeight'))
      if(label==='嵌入影壁'){
        await read(control('#toggleLabels')+'.click()')
        assert.equal(await read(control('#toggleLabels')+'.innerText'),'显示标注')
      }
      if(label==='院落全景'){
        assert.ok(await read(control('#labels')+'.hidden'))
        await read(control('#focusMode')+'.click()')
        await wait(control('#leaveFocus')+'.offsetWidth && !'+control('footer')+'.offsetHeight')
        assert.equal(await read(control('#model')+'.clientHeight'),await read(frame+'.clientHeight'))
        await key('Escape',27)
        await wait(control('#focusMode')+'.offsetWidth')
        assert.ok(await read(control('#labels')+'.hidden'))
        await key('l',76)
        await wait('!'+control('#labels')+'.hidden')
        assert.equal(await read(control('#toggleLabels')+'.innerText'),'隐藏标注')
      }
    }
    await read(control('#join')+'.click()')
    await read(control('#advance')+'.click()')
    await wait(control('#advance')+'.innerText==="嵌入影壁"')
    await read(control('#advance')+'.click()')
    await wait(control('#play')+'.title==="暂停"')
    await read(control('#play')+'.click()')
  }
  console.log('Guyuan carving, assembly, installation, labels and focus mode passed at desktop and mobile sizes')
  await size(320,690)
  for(let item of archiveData){
    await browse('/archive/'+item.id,'#evidence')
    await wait(find('h1.detail-title') + '.innerText === '+JSON.stringify(item.name))
    const [width,num,text] = await read('[document.documentElement.scrollWidth,document.querySelectorAll("#evidence a").length,document.querySelector("#evidence").innerText]')
    assert.ok(width<=320,item.name+' overflow '+width)
    assert.equal(await read('!!'+find('#raft')),item.id===3)
    assert.equal(await read('!!'+find('#puppet')),item.id===6)
    assert.equal(await read('!!'+find('#house')),item.id===35)
    assert.equal(await read('!!'+find('#cave')),item.id===14)
    assert.equal(await read('!!'+find('#brick')),item.id===5)
    assert.equal(num,item.evidence.sources.length)
    assert.ok(text.includes(item.evidence.officialName === '待核实' ? item.evidence.identity : item.evidence.officialName),item.name)
    assert.deepEqual(await read('[...document.querySelectorAll("#evidence a")].map(a=>a.getAttribute("href"))'), item.evidence.sources.map(s=>s.url))
    if (item.photos) {
      const imgs = '.head-figure img, #gallery img'
      await read(`document.querySelectorAll("${imgs}").forEach(img => { img.loading = "eager" })`)
      await wait(`[...document.querySelectorAll("${imgs}")].every(img => img.naturalWidth > 0)`)
      assert.deepEqual(await read(`[...document.querySelectorAll("${imgs}")].map(img => [img.getAttribute("src"), img.alt])`),
        item.photos.map(photo => [photo.src, photo.title]))
      assert.deepEqual(await read('[...document.querySelectorAll(".head-figure figcaption a, #gallery figcaption a")].map(a=>a.getAttribute("href"))'),
        item.photos.map(photo => photo.source))
      assert.ok(!await read('document.body.innerText.includes("AI 示意插画")'))
      const mapLinks = await read('document.querySelectorAll("#route, .detail-page a[href^=\\"/map\\"]").length')
      assert.equal(mapLinks > 0, Number.isFinite(item.lat), item.name + ' map links')
      assert.ok(!/undefined|NaN/.test(await read('document.body.innerText')), item.name)
    }
    if (item.models?.length) {
      const note = await read(find('#scene .model-hint, #artifact .model-hint') + '.textContent')
      assert.ok(note.includes(item.evidence.sceneNote), item.name + ' missing scene note')
    }
  }
  console.log(archiveData.length, 'details passed at 320, no runtime errors')
  // Offline export must work directly as a file, including when WebGL is unavailable.
  const offline = new URL('../outputs/guyuan-house/index.html', import.meta.url).href
  await size(1170,720)
  await cdp('Page.navigate',{url:offline})
  await wait('location.protocol==="file:" && document.querySelector("#viewport canvas, #viewport #still")')
  await activate('#next')
  await wait('document.querySelector("#title").textContent==="定出主房的位置"')
  if(await read('!!document.querySelector("#viewport canvas")')){
    await activate('#point')
    await wait('document.querySelector("#title").textContent==="筑出台基"')
    await read('document.querySelector("canvas").focus()')
    await key('5',53)
    await wait('document.querySelector("#title").textContent==="立柱、架梁、排椽"')
    await wait('!document.querySelector("#point").hidden')
    assert.equal(await read('document.querySelector("#motion").getAttribute("aria-checked")'),'false')
    await activate('#motion')
    await wait('document.querySelector("#point").hidden && document.querySelector("#motion").getAttribute("aria-checked")==="true"')
    await wait('!document.querySelector("#point").hidden')
    await activate('nav button:nth-child(5)')
    await wait('document.querySelector("#point").hidden')
    await activate('#motion')
    await wait('!document.querySelector("#point").hidden')
    console.log('Offline WebGL, direct construction, keyboard and animation replay passed')
  }
  const { identifier }=await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`
    const originalGetContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(type,...args) {
      return type === 'webgl2' ? null : originalGetContext.call(this,type,...args)
    }
  `})
  await size(360,640)
  await cdp('Page.reload')
  await wait('document.querySelector("#still")?.naturalWidth > 0')
  for(const selector of ['[data-view="cut"]','nav button:nth-child(3)','[data-view="yard"]','[data-view="village"]']){
    const before=await read('document.querySelector("#still").alt')
    await activate(selector,'touch')
    await wait('document.querySelector("#still").alt!=='+ JSON.stringify(before) +
      ' && document.querySelector("#still").naturalWidth>0')
  }
  for(const sky of ['dusk','snow','village']){
    await activate('[data-sky="'+sky+'"]','touch')
    await wait('document.querySelector("#still").complete && document.querySelector("#still").naturalWidth>0')
    assert.equal(await read('document.querySelector("#weather [aria-pressed=true]").dataset.sky'),sky)
  }
  const caveOffline = new URL('../outputs/pengyang-cave/index.html', import.meta.url).href
  await cdp('Page.navigate',{url:caveOffline})
  await wait('location.href==='+JSON.stringify(caveOffline)+' && document.querySelector("#still")?.naturalWidth>0')
  for(const sel of ['[data-view="inside"]','[data-view="drainage"]','[data-view="section"]','nav button:nth-child(2)','nav button:last-child']){
    const before=await read('document.querySelector("#still").alt')
    await activate(sel,'touch')
    await wait('document.querySelector("#still").alt!=='+JSON.stringify(before)+' && document.querySelector("#still").naturalWidth>0')
  }
  await read('for(const value of [1.6,3.9]){const r=document.querySelector("#range");r.value=value;r.dispatchEvent(new Event("input"))}')
  await wait('document.querySelector("#still").naturalWidth>0 && document.querySelector("#still").src.startsWith("data:image/webp")')
  console.log('Offline Pengyang cave fallback passed without WebGL')
  const puppetOffline = new URL('../outputs/yanchi-puppet/index.html', import.meta.url).href
  await cdp('Page.navigate',{url:puppetOffline})
  await wait('location.href==='+JSON.stringify(puppetOffline)+' && document.querySelector("#load")?.hidden')
  await activate('#screen','touch')
  await wait('document.querySelector("#lamp").offsetWidth>0')
  await activate('.actions button','touch')
  await wait('document.querySelector("#play").title==="暂停"')
  await activate('#play','touch')
  await activate('#apart','touch')
  await wait('document.querySelector("#seek").valueAsNumber===2')
  console.log('Offline Yanchi puppet passed without WebGL')
  const brickOffline = new URL('../outputs/guyuan-brick/index.html', import.meta.url).href
  await cdp('Page.navigate',{url:brickOffline})
  await wait('location.href==='+JSON.stringify(brickOffline)+' && document.querySelector("#notice")?.hidden')
  await activate('#yard','touch')
  await wait('document.querySelector("#name").textContent==="院落全景" && document.querySelector("#labels").hidden')
  await activate('#leaveFocus','touch')
  await activate('#place','touch')
  await wait('document.querySelector("#yard").offsetWidth')
  for(const [selector,title] of [['nav button:first-child','和泥入模'],['nav button:last-child','院落全景'],['#site button:nth-child(2)','嵌入影壁']]){
    await activate(selector,'touch')
    await wait('document.querySelector("#name").textContent==='+JSON.stringify(title))
  }
  await activate('#toggleLabels','touch')
  await activate('#focusMode','touch')
  await wait('document.querySelector("#labels").hidden && !document.querySelector("header").offsetHeight')
  await activate('#leaveFocus','touch')
  await wait('document.querySelector("#labels").hidden && document.querySelector("#toggleLabels").offsetWidth')
  await activate('#toggleLabels','touch')
  await wait('!document.querySelector("#labels").hidden')
  await activate('#carve','touch')
  await activate('#advance','touch')
  await wait('document.querySelector("#score").innerText.includes("100%")')
  console.log('Offline Guyuan kiln, courtyard and carving passed without WebGL')
  await cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier})
  assert.deepEqual(errors,[])
  console.log('Offline house fallback passed without WebGL')
} finally {
  server?.httpServer.close()
  if (chrome.pid && chrome.exitCode === null) {
    const exited = once(chrome, 'exit')
    chrome.kill()
    await exited
  }
  await rm(profile, { recursive: true, force: true, maxRetries: 4 })
}
