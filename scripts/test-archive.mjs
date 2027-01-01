import assert from 'node:assert/strict'
import { browserPath } from './browser-path.mjs'
import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { setTimeout as pause } from 'node:timers/promises'
import { preview } from 'vite'
import { heritageData } from '../src/data/heritageData.js'
import { verifyPublicBuild } from './media-policy.mjs'

const hasMedia = verifyPublicBuild('dist')
// CHROME_PATH 可指定 Chrome 或 Edge。临时配置仅用于本轮，不连接用户浏览器。
const server = process.argv[2] ? null : await preview({
  configFile: false, build: { outDir: 'dist' }, preview: { host: '127.0.0.1', port: 0, open: false }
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
    await browse('/archive/1',hasMedia ? '.head-actions a[href="#scene"]' : '.head-figure img')
    await pause(350)
    console.log('Detail viewport',w,await read('[document.documentElement.scrollWidth, innerWidth,document.querySelector(".head-actions").getBoundingClientRect().bottom]'))
    assert.ok(await read('document.documentElement.scrollWidth <= innerWidth'))
    const action = hasMedia ? '.head-actions a[href="#scene"]' : '.head-actions a[href="#evidence"]'
    assert.ok(await read(find(action) + '.getBoundingClientRect().bottom < innerHeight'))
    if (hasMedia) {
      await activate('.head-actions a[href="#scene"]',method)
      await wait('document.activeElement.id==="scene"')
    }
    await activate('.head-actions a[href="#evidence"]',method)
    await wait('document.activeElement.id==="evidence"')
    if (!hasMedia) continue
    await activate('.head-figure__btn',method)
    await wait(find('.lightbox-figure img') + '?.src.endsWith("cover.jpg")')
    await key('ArrowRight',39)
    await wait(find('.lightbox-figure img') + '?.src.endsWith("01.jpg")')
    await key('Escape',27)
    await wait('!'+find('.lightbox'))
  }
  await size(1363,936)
  for (const [word, ids] of [
    ['国家级', [1, 2, 4, 5, 9]],
    ['银川市', [1, 4, 13, 16, 17]],
    ['传统技艺', [1, 3, 10, 11, 14, 16, 19]]
  ]) {
    await browse('/', '.search-trigger')
    await activate('.search-trigger', 'keyboard')
    await wait('document.activeElement === ' + find('.search-panel .search-input'))
    await cdp('Input.insertText', { text: word })
    await wait(find('.result-item'))
    assert.equal(await read('document.querySelectorAll(".result-item").length'), ids.length)
    await activate('.search-all', 'keyboard')
    await wait(find('.result-count'))
    assert.equal(await read('new URLSearchParams(location.search).get("q")'), word)
    assert.deepEqual(await read('[...document.querySelectorAll(".h-card")].map(a=>Number(a.pathname.split("/").pop()))'), ids)
  }
  for (const [query, page, count] of [
    ['city=' + encodeURIComponent('银川市') + '&page=2', null, 5],
    ['period=' + encodeURIComponent('汉唐'), null, 3],
    ['period=' + encodeURIComponent('年代待核实'), null, 1],
    ['page=99', '2', 8], ['page=2', '2', 8], ['page=-4', null, 12], ['page=2bad', null, 12]
  ]) {
    await browse('/archive?' + query, '.result-count')
    await wait('new URLSearchParams(location.search).get("page") === ' + JSON.stringify(page))
    assert.equal(await read('document.querySelectorAll(".h-card").length'), count, query)
  }
  console.log('Search → archive IDs and page bounds passed')
  await browse('/archive?category='+encodeURIComponent('传统音乐'),'.h-card__title')
  assert.deepEqual((await read('[...document.querySelectorAll(".h-card__title")].map(x=>x.innerText)')).sort(),['泥哇呜','回族花儿'].sort())
  await activate('.tools-search input')
  await cdp('Input.insertText',{text:'不应命中的关键词'})
  await wait(find('.empty-state'))
  await activate('.empty-state .btn')
  await wait(find('.h-card'))
  console.log('Archive filters passed')
  await activate('.search-trigger','keyboard')
  await wait('document.activeElement === '+find('.search-panel .search-input'))
  await cdp('Input.insertText',{text:'青铜峡黄河祭祀'})
  await wait(find('.result-item'))
  await key('Enter',13)
  await wait('location.pathname==="/archive/20" && '+find('#evidence'))
  if (hasMedia) await wait(find('#artifact') + '?.innerText.includes("非祭祀仪式实景")')
  console.log('Global search passed')
  await browse('/archive/100000','.nf-actions a[href="/"]')
  await browse('/archive/1abc','.nf-actions a[href="/"]')
  await browse('/results','#results')
  assert.equal(await read('location.pathname+location.hash'),'/project#results')
  console.log('404 & results passed')
  await size(320,690)
  for(let item of heritageData){
    await browse('/archive/'+item.id,'#evidence')
    await wait(find('h1.detail-title') + '.innerText === '+JSON.stringify(item.name))
    const [width,num,text] = await read('[document.documentElement.scrollWidth,document.querySelectorAll("#evidence a").length,document.querySelector("#evidence").innerText]')
    assert.ok(width<=320,item.name+' overflow '+width)
    assert.equal(num,item.evidence.sources.length)
    assert.ok(text.includes(item.evidence.officialName),item.name)
    assert.deepEqual(await read('[...document.querySelectorAll("#evidence a")].map(a=>a.getAttribute("href"))'), item.evidence.sources.map(s=>s.url))
    if (!hasMedia) {
      assert.ok(await read('document.querySelector(".head-figure img").src.startsWith("data:image/svg+xml")'))
      assert.ok(await read('!document.querySelector("#scene,#artifact,#gallery,.head-figure__btn,.av-launch")'))
    } else if (item.models?.length) {
      const note = await read(find('.model-hint') + '.textContent')
      assert.ok(note.includes(item.evidence.sceneNote), item.name + ' missing scene note')
    }
  }
  assert.deepEqual(errors,[])
  console.log(heritageData.length, 'details passed at 320, no runtime errors')
} finally {
  server?.httpServer.close()
  if (chrome.pid && chrome.exitCode === null) {
    const exited = once(chrome, 'exit')
    chrome.kill()
    await exited
  }
  await rm(profile, { recursive: true, force: true, maxRetries: 4 })
}
