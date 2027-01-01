// node scripts/test-map.mjs （先运行 npm run build，CHROME_PATH 可指定 Chrome 或 Edge）
import assert from 'node:assert/strict'
import { browserPath } from './browser-path.mjs'
import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { setTimeout as pause } from 'node:timers/promises'
import { preview } from 'vite'
import { mapArchiveData as heritageData } from '../src/data/archiveData.js'

// 使用独立临时配置和调试管道，禁止向外部瓦片服务发送请求，连同底图故障降级一起测试。
const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0, open: false } })
const origin = 'http://127.0.0.1:' + server.httpServer.address().port
const profile = await mkdtemp(join(tmpdir(), 'nx-map-test-'))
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
  await read(el + '.scrollIntoView({ block: "nearest", behavior: "instant" })')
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

const marker = id => `.heritage-marker[data-item-ids~="${id}"]`
const openMap = async (width, height, query = '') => {
  const mobile = width < 992
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile })
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: mobile })
  await cdp('Page.navigate', { url: origin + '/map' + query })
  await wait(find('.heritage-marker') + '?.offsetWidth')
  await wait(find('[aria-label="地形底图"]') + '?.getAttribute("aria-pressed")==="true"')
  await pause(600)
  assert.match(await read(find('.hero-subtitle') + '.textContent'), /空间分布格局与历史演变脉络/)
  assert.match(await read(find('.charts-section .sample-note') + '.textContent'), new RegExp(`${heritageData.length} 条选录样本`))
  assert.ok(await read('document.documentElement.scrollWidth <= innerWidth'), 'page overflow ' + width)
}
const checkSelection = async id => {
  const name = heritageData.find(it => it.id === id).name
  await wait(`new URLSearchParams(location.search).get('id') === '${id}' && ${find('.detail-panel-body h2')}?.textContent === ${JSON.stringify(name)}`)
  assert.equal(await read(find('.detail-panel-body h2') + '.textContent'), name)
}
const select = async (id, method) => {
  const grouped = await read(find(marker(id)) + '?.dataset.itemIds.includes(" ")')
  await activate(marker(id), method)
  if (grouped) await activate(`.pick-item[data-id="${id}"]`, method)
  await checkSelection(id)
}

try {
  await once(chrome, 'spawn')
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' })
  sessionId = (await cdp('Target.attachToTarget', { targetId, flatten: true })).sessionId
  await cdp('Runtime.enable')
  await cdp('Network.enable')
  await cdp('Network.setBlockedURLs', { urls: ['https://*'] })
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  await openMap(1363, 936)
  // 冷启动只取默认图层，开启可选图层后验证真实矢量路径及重新开关。
  const requests = await read('performance.getEntriesByType("resource").map(e => new URL(e.name).pathname)')
  assert.deepEqual(requests.filter(path => /geo-(cities|river)-|vendor-(echarts|zrender)-/.test(path)), [])
  for (const [layer, selector, count] of [
    ['yellowRiver', '.yellow-river-centerline', 1],
    ['choropleth', '.choropleth-path', 5]
  ]) {
    const label = find('[data-layer="' + layer + '"]')
    const paths = 'document.querySelectorAll("' + selector + '")'
    for (let i = 0; i < 2; i++) {
      await read(label + '.click()')
      await wait(paths + '.length === ' + count)
      assert.ok(await read('Array.from(' + paths + ').every(el => el.getAttribute("d")?.length > 20)'))
      await read(label + '.click()')
      await wait(paths + '.length === 0')
    }
  }
  console.log('On-demand river and city layers passed')
  const groups = await read('[...document.querySelectorAll(".heritage-marker")].map(el=>el.dataset.itemIds)')
  assert.deepEqual(groups.join(' ').split(' ').map(Number).sort((a,b) => a-b), heritageData.map(h => h.id))
  assert.equal(await read('document.querySelectorAll(".heritage-dot").length'), heritageData.length)
  assert.equal(await read('document.querySelectorAll(".heritage-marker[data-item-ids*=\\" \\"]").length'), 0)
  console.log('Default groups:', groups)
  await activate(marker(1), 'keyboard')
  await wait(find('.map-detail-panel'))
  await key('Escape', 27)
  await wait('document.activeElement === ' + find(marker(1)))
  for (const { id } of heritageData) {
    await select(id, 'mouse')
    await pause(380)
    await activate('.detail-panel-close')
    await wait('!' + find('.map-detail-panel'))
    await pause(400)
  }
  console.log('All marker and detail IDs match')
  for (const method of ['keyboard', 'mouse']) {
    for (const id of [1,17]) {
      await select(id, method)
      await pause(380)
      await activate('.detail-panel-actions .btn-primary', method)
      await wait('location.pathname === "/archive/' + id + '"')
      await openMap(1363, 936)
    }
  }
  await activate('[aria-label="影像底图"]')
  await wait('!' + find('.map-loadbar'))
  await activate('[aria-label="放大"]')
  await pause(600)
  await select(17, 'mouse')
  await key('Escape', 27)
  await wait('!' + find('.map-detail-panel'))
  await activate('.list-toggle')
  await wait(find('.list-item'))
  assert.equal(await read('document.querySelectorAll(".list-item").length'), heritageData.length)
  await activate('.list-back')
  await wait('!' + find('.list-view-overlay'))
  console.log('Keyboard, archive links, zoom, basemap, list OK')
  await openMap(1440, 900, '?lng=106.36&lat=38.35&zoom=10')
  await wait(find('.sample-marker.national svg'))
  assert.equal(await read('document.querySelectorAll(".sprout-pin svg").length'), heritageData.length)
  assert.equal(await read('document.querySelectorAll(".sample-marker").length'), new Set(heritageData.map(d => d.level)).size)
  assert.ok(await read('[...document.querySelectorAll(".sample-marker")].every(el => el.innerHTML === document.querySelector(".sprout-pin.tier-" + el.classList[1])?.innerHTML)'))
  await select(31, 'mouse')
  await wait(find('.sprout-pin.is-selected'))
  await activate('.detail-panel-close')
  console.log('Zoomed markers and legend match')
  for (const [w,h] of [[320,700],[375,812],[390,844],[768,1024]]) {
    await openMap(w,h)
    await select(17, 'touch')
    await pause(420)
    await activate('.detail-panel-close', 'touch')
    await wait('!' + find('.map-detail-panel'))
    await openMap(w,h)
    await activate('.sidebar-mobile-toggle', 'touch')
    await pause(400)
    await activate('.search-section input', 'touch')
    await cdp('Input.insertText', { text: '贺兰砚' })
    await wait('document.querySelectorAll(".heritage-marker").length === 1')
    await activate('.sidebar-close', 'touch')
    await pause(400)
    await select(1, 'touch')
    await pause(400)
    await activate('.detail-panel-actions .btn-primary', 'touch')
    await wait('location.pathname === "/archive/1"')
    await read('history.back()')
    await wait(find('.map-detail-panel'))
    await checkSelection(1)
    console.log('Touch filter → archive → back:', w, h)
  }
  await openMap(1363,936,'?city=' + encodeURIComponent('银川市') + '&id=1')
  await wait(find('.heritage-marker') + '?.offsetWidth')
  await checkSelection(1)
  await pause(500)
  assert.equal(await read('new URLSearchParams(location.search).get("city")'), '银川市')
  assert.equal(await read('new URLSearchParams(location.search).get("id")'), '1')
  console.log('City + item deep link OK')
  await openMap(1920,1080,'?route=' + encodeURIComponent('环灵道'))
  await wait(find('.route-item-chip'))
  assert.match(await read(find('.route-card-desc') + '.textContent'), /唐宋环灵道经环州/)
  await activate('.route-item-chip')
  await checkSelection(1)
  const sharedQuery = await read('location.search')
  await openMap(1920,1080,sharedQuery)
  await wait(find('.route-focus-card'))
  await checkSelection(1)
  assert.equal(await read('new URLSearchParams(location.search).get("route")'), '环灵道')
  assert.equal(await read('new URLSearchParams(location.search).get("id")'), '1')
  console.log('Route + item refresh restore OK')
  await openMap(1440, 900, '?id=1')
  await checkSelection(1)
  await activate('.detail-panel-close')
  await wait('!location.search')
  await activate('.search-section input')
  await cdp('Input.insertText', { text: '砖雕' })
  const onlyBrick = 'new URLSearchParams(location.search).get("q") === "砖雕" && ' +
    'document.querySelectorAll(".heritage-marker").length === 1 && ' +
    find(marker(5)) + ' && !' + find('.detail-panel-body') + ' && ' +
    `(() => {
      const rect = ${find(marker(5))}.getBoundingClientRect()
      const map = document.querySelector('.leaflet-container').getBoundingClientRect()
      return rect.left >= map.left && rect.right <= map.right && rect.top >= map.top && rect.bottom <= map.bottom
    })()`
  await wait(onlyBrick)
  await read('history.back()')
  await checkSelection(1)
  await wait(find(marker(1)))
  assert.equal(await read(find('.search-section input') + '.value'), '')
  await read('history.forward()')
  await wait(onlyBrick)
  await cdp('Page.reload')
  await pause(400)
  await wait(onlyBrick)
  console.log('History and refresh preserve map filters and selected IDs')

  await openMap(1440, 900)
  await activate('.panel-section-head', 'keyboard')
  await key('Tab', 9)
  assert.ok(await read('document.activeElement === document.querySelectorAll(".panel-section-head")[1]'))
  await activate('.panel-section-head', 'keyboard')
  await activate('.time-filter-toggle', 'keyboard')
  const count = find('.result-count-inline strong') + '.textContent'
  const mingqingCount = heritageData.filter(h => h.period === '明清').length
  await wait(count + ' === "' + mingqingCount + '" && new URLSearchParams(location.search).get("period") === "明清"')
  await read(find('.period-chart') + '.scrollIntoView({block:"center", behavior:"instant"})')
  await wait(find('.period-chart canvas'))
  await pause(1100)
  // 明清在六个时期及待核实组中排第四，筛选后只有这一根柱。
  const point = await read(`(() => {
    const r = document.querySelector('.period-chart canvas').getBoundingClientRect()
    return { x: r.left + r.width * 3.5 / 7 + 10, y: r.top + r.height / 2 }
  })()`)
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
    await cdp('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 })
  }
  await wait(count + ' === "' + heritageData.length + '" && !location.search')
  assert.equal(await read(find('.time-filter-toggle') + '.getAttribute("aria-pressed")'), 'false')
  assert.equal(await read('document.querySelectorAll(".filter-group")[2].querySelector("input").disabled'), false)
  assert.equal(await read(find('.period-flag')), null)
  console.log('Collapsed filters and timeline → chart reset passed')
  assert.deepEqual(errors, [])
  console.log('Route, uncaught errors OK')
} finally {
  server.httpServer.close()
  if (chrome.pid && chrome.exitCode === null) {
    const exited = once(chrome, 'exit')
    chrome.kill()
    await exited
  }
  await rm(profile, { recursive: true, force: true, maxRetries: 4 })
}
