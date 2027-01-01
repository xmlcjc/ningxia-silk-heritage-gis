// node scripts/test-routes.mjs （验证 dist，CHROME_PATH 可指定 Chrome 或 Edge）
// 轻量冒烟检查：覆盖全部页面在桌面、移动端的首屏挂载、横向溢出和运行时异常。
import assert from 'node:assert/strict'
import { checkInteractions } from './check-interactions.mjs'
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
const server = await preview({ configFile: false, build: { outDir: 'dist' }, preview: { host: '127.0.0.1', port: 0, open: false } })
const origin = 'http://127.0.0.1:' + server.httpServer.address().port
const profile = await mkdtemp(join(tmpdir(), 'nx-routes-test-'))
const chrome = spawn(browserPath, [
  '--headless', '--no-first-run', '--disable-background-networking', '--disable-sync',
  '--remote-debugging-pipe', '--user-data-dir=' + profile
], { windowsHide: true, stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] })

let seq = 0
let sessionId
let buffer = ''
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
    if (msg.method === 'Runtime.exceptionThrown') {
      const detail = msg.params.exceptionDetails
      errors.push(detail.exception?.description || detail.text)
    }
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
const wait = async (expression, label = expression, attempts = 140) => {
  for (let i = 0; i < attempts; i++) {
    if (await read('Boolean(' + expression + ')')) return
    await pause(100)
  }
  const state = await read(`({
    path: location.pathname + location.search + location.hash,
    title: document.title,
    text: document.body.innerText.slice(0, 300),
    busy: [...document.querySelectorAll('[aria-busy="true"]')].map(el => el.outerHTML.slice(0, 120)),
    loading: document.querySelectorAll('.terrain-loading, .map-loadbar').length
  })`)
  throw new Error('Timeout: ' + label + ' ' + JSON.stringify(state))
}

const routes = [
  ['/', '.home-page', ['以地理为索引，重述丝路非遗', '五市之间，非遗分布在哪里', '条古道，穿过宁夏', '从样本走向研究']],
  ['/project', '.project-page', ['研究内容', '技术路线', '项目成果']],
  ['/map', '.map-page', ['空间分布格局与历史演变脉络', '非遗类别分布', '地市分布统计', '非遗历史时期与源流分布']],
  ['/archive', '.archive-page', ['宁夏丝路非遗档案', '选录样本', '遗产类别', '所在地市']],
  ['/archive/1', '.detail-page', ['项目概述', '技艺特色', '文化价值与传承', '丝路关联', '档案依据', hasMedia ? '场景展示' : '档案题签']],
  ['/protection', '.protection-page', ['同属环灵道主题', '实地调研需要核实什么', 'GIS 支持下的保护建议', '协同发展路径']],
  ['/about', '.about-page', ['数据来源与致谢', '档案核对与署名']],
  ['/screen', '.screen-page', ['三维数据大屏', '类别分布', '名录级别', '历史源流年代分布']],
  ['/404', '.notfound-page', ['古道迷踪', '打开 GIS 地图']]
]

const open = async (path, selector, width, height, expectedPath = path, attempts = 140, requiredText = []) => {
  await cdp('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: width < 768
  })
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: width < 768 })
  await cdp('Page.navigate', { url: origin + path })
  await wait(
    `location.pathname === ${JSON.stringify(expectedPath)} && ${JSON.stringify(selector)} && document.querySelector(${JSON.stringify(selector)})?.offsetWidth`,
    path,
    attempts
  )
  if (path === '/map') await wait('document.querySelector(".heritage-marker")?.offsetWidth', 'map markers')
  if (hasMedia && path === '/archive/1' && width > 768) {
    await wait('document.querySelector("#scene .artifact-viewer")', '三维查看器入口')
    const canLaunch = await read('Boolean(document.querySelector(".av-launch"))')
    if (canLaunch) {
      await read('document.querySelector(".av-launch").click()')
      await wait('document.querySelector(".scene-frame")', '三维查看器挂载')
      await wait(
        'document.querySelector(".scene-frame")?.getAttribute("aria-busy") === "false"',
        '三维查看器载入结果',
        260
      )
    } else {
      await wait('document.body.innerText.includes("当前浏览器不支持 WebGL")', 'WebGL 降级提示')
    }
  }
  if (path === '/screen') {
    await wait(
      '![...document.querySelectorAll(".scene-frame")].some(el => el.getAttribute("aria-busy") === "true")',
      '三维场景加载状态',
      260
    )
  }
  if (width === 1440 && ['/', '/map', '/screen', '/archive'].includes(path)) {
    const scripts = await read(`performance.getEntriesByType('resource')
      .filter(e => new URL(e.name).pathname.endsWith('.js') && e.name.startsWith(location.origin + '/assets/'))
      .map(e => [new URL(e.name).pathname, e.decodedBodySize])`)
    const bytes = scripts.reduce((sum, [, size]) => sum + size, 0)
    assert.ok(bytes > 0, path + ' 未取得脚本体积')
    console.log(path, '冷启动 JS', (bytes / 1000).toFixed(1), 'kB')
    for (const [name, size] of scripts) assert.ok(size <= 500000, name + ' 超过 500 kB')
  }
  await pause(350)
  const state = await read(`(() => {
    const visible = el => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'
    return {
      width: innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      textLength: document.body.innerText.trim().length,
      stuck: [...document.querySelectorAll('[aria-busy="true"], .terrain-loading, .map-loadbar')]
        .filter(visible)
        .map(el => (el.textContent || el.className).trim().slice(0, 80)),
      scene: [...document.querySelectorAll('.scene-frame')]
        .map(el => ({
          busy: el.getAttribute('aria-busy'),
          text: (el.innerText || '').trim().slice(0, 80),
          retry: Boolean(el.querySelector('button'))
        }))
    }
  })()`)
  assert.ok(state.textLength > 100, path + ' rendered empty content')
  assert.ok(state.scrollWidth <= state.width, path + ' horizontal overflow ' + state.scrollWidth + ' > ' + state.width)
  assert.deepEqual(state.stuck, [], path + ' retains a visible loading state')
  const text = await read('document.body.innerText')
  for (const expected of requiredText) {
    assert.ok(text.includes(expected), path + ' 缺少核心内容：' + expected)
  }
  if (path === '/') {
    assert.equal(await read('document.querySelectorAll(".hero-quick a[href=\\"/archive/1\\"]").length'), 1, '首页缺少三维场景入口')
  }
  for (const scene of state.scene) {
    assert.equal(scene.busy, 'false', path + ' scene remains busy')
    assert.equal(scene.text, '', path + ' scene did not load')
    assert.equal(scene.retry, false)
  }
  return state
}

const navigate = async (path, selector) => {
  await cdp('Page.navigate', { url: origin + path })
  await wait('document.querySelector(' + JSON.stringify(selector) + ')?.offsetWidth', path)
}
const press = async (key, code, modifiers = 0) => {
  for (const type of ['keyDown', 'keyUp']) {
    await cdp('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: code, modifiers })
  }
}
const size = (width, height) => cdp('Emulation.setDeviceMetricsOverride', {
  width, height, deviceScaleFactor: 1, mobile: width < 768
})
const checkScreen = async () => {
  await size(1440, 900)
  await navigate('/screen?id=5', '.poi-name')
  await wait('!document.querySelector(".terrain-loading")', '地形就绪', 500)
  const regional = heritageData.filter(d => d.level === '自治区级').map(d => d.id)
  const filter = async () => {
    assert.equal(await read('document.querySelector(".poi-name").textContent.trim()'), '固原砖雕')
    await read('[...document.querySelectorAll(".level-row")].find(e=>e.innerText.includes("自治区级")).click()')
    await wait('!document.querySelector(".poi-name") && !new URLSearchParams(location.search).has("id")')
    assert.equal(await read('new URLSearchParams(location.search).get("level")'), '自治区级')
    assert.deepEqual(await read('[...document.querySelectorAll(".top-index")].map(e=>Number(e.textContent))'), regional)
    assert.equal(await read('document.querySelectorAll(".top-list .is-active").length'), 0)
  }
  const has3d = await read('!!document.querySelector(".canvas-container canvas")')
  await filter()
  await read('history.back()')
  await wait('location.search === "?id=5" && document.querySelector(".poi-name")')
  if (has3d) {
    await read('document.querySelector(".canvas-container canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext()')
  }
  await wait('document.querySelector(".terrain-fallback")')
  await filter()
  assert.equal(await read(`document.querySelectorAll('.fallback-map circle[opacity="1"]').length`), regional.length)
  console.log('Screen filters and history passed, WebGL:', has3d)

  await size(390, 844)
  await wait('document.querySelectorAll(".panel[inert]").length === 2')
  await read('document.querySelector(".panel-toggle").focus()')
  await press('Tab', 9)
  assert.ok(!await read('document.activeElement.closest(".panel")'))
  await press('Tab', 9, 8)
  await wait('document.activeElement.matches(".panel-toggle")')
  for (const side of ['left', 'right']) {
    await read('document.querySelector(".panel-toggle").click()')
    await wait('document.activeElement.matches(".panel-' + side + ':not([inert]) .panel-close")')
    assert.equal(await read('document.querySelectorAll(".panel[inert]").length'), 1)
  }
  await press('Escape', 27)
  await wait('document.activeElement.matches(".panel-toggle") && document.querySelectorAll(".panel[inert]").length === 2')
  await size(1440, 900)
  await wait('!document.querySelector(".panel[inert]")')
  await read('document.querySelector(".level-row").focus()')
  assert.ok(await read('document.activeElement.matches(".level-row")'))
  console.log('Screen keyboard and resize passed')
}

async function checkPublicBuild() {
  await size(390, 844)
  let decoded = 0
  for (const [path, selector, item] of [
    ['/', '.gallery-lead img'], ['/archive', '.h-card__media img'],
    ...heritageData.map(item => ['/archive/' + item.id, '.head-figure img', item]),
    ['/map?id=5', '.detail-panel-figure img']
  ]) {
    const image = 'document.querySelector(' + JSON.stringify(selector) + ')'
    await cdp('Page.navigate', { url: origin + path })
    await wait('location.href === ' + JSON.stringify(origin + path) + ' && ' + image)
    await read(image + '.scrollIntoView({block:"center",behavior:"instant"})')
    await wait(image + '?.naturalWidth > 0')
    assert.ok(await read('document.documentElement.scrollWidth <= innerWidth'))
    if (path === '/') assert.ok(await read('document.querySelector(".data-note").innerText.includes("按展示点所在地市统计")'))
    if (!hasMedia) {
      assert.ok(await read(image + '.src.startsWith("data:image/svg+xml")'))
      assert.ok(await read('!document.querySelector("#scene,#artifact,#gallery,.head-figure__btn,.av-launch")'))
      assert.deepEqual(await read('performance.getEntriesByType("resource").filter(e=>["/heritage/","/models/"].some(prefix=>new URL(e.name).pathname.startsWith(prefix))).map(e=>e.name)'), [])
      continue
    }
    assert.ok(await read('new URL(' + image + '.src).pathname.startsWith("/heritage/")'), path)
    if (!item) continue
    assert.equal(await read('new URL(' + image + '.src).pathname'), item.coverImage)
    assert.deepEqual(await read('[...document.querySelectorAll("#gallery img")].map(img=>new URL(img.src).pathname)'), item.gallery)
    // 触发屏幕外的懒加载，并实际解码缩略图，防止 SPA 回退页被误判为图片。
    const result = await cdp('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => {
      const thumb = new Image()
      thumb.src = ${JSON.stringify(item.thumbImage)}
      const images = [thumb, ...document.querySelectorAll(".head-figure img, #gallery img")]
      await Promise.all(images.map(img => { img.loading = 'eager'; return img.decode() }))
      return images.filter(img => img.naturalWidth > 0).length
    })()` })
    assert.equal(result.result.value, item.gallery.length + 2, path + ' 图片解码失败')
    decoded += result.result.value
    const target = item.id === 20 ? '#artifact' : '#scene'
    assert.equal(await read('Boolean(document.querySelector(' + JSON.stringify('.head-actions a[href="' + target + '"]') + '))'), !!item.models?.length)
  }
  console.log(hasMedia ? 'Public build decoded ' + decoded + ' images including all galleries' : 'Public build displays archive labels')
}

const checkViewer = async () => {
  const ready = 'document.querySelector(".scene-frame iframe") && !document.querySelector(".scene-status")'
  await navigate('/archive/1', '.artifact-viewer')
  if (!await read('document.querySelector(".av-launch") !== null')) {
    await wait('document.querySelector(".av-tip")')
    console.log('WebGL unavailable, viewer fallback only')
    return
  }
  for (const item of heritageData.filter(d => d.models?.length)) {
    for (const [index, model] of item.models.entries()) {
      await navigate('/archive/' + item.id, '.av-launch')
      if (index) await read('document.querySelectorAll(".av-tabs button")[' + index + ']?.click()')
      await read('document.querySelectorAll(".av-launch")[' + (item.id === 20 ? index : 0) + '].click()')
      await wait('document.querySelector(".scene-frame")?.getAttribute("aria-busy") === "false"', model.url, 950)
      assert.ok(await read('Boolean(' + ready + ')'), model.url + ' 未就绪')
      assert.equal(await read('new URL(document.querySelector(".scene-frame iframe").src).searchParams.get("content")'), model.url)
      console.log('Viewer ready', model.url)
    }
  }
  await cdp('Network.setBlockedURLs', { urls: ['https://*', '*helanyan.sog*'] })
  await navigate('/archive/1', '.av-launch')
  await read('document.querySelector(".av-launch").click()')
  await wait('document.querySelector(".scene-status button")', '模型故障提示')
  await cdp('Network.setBlockedURLs', { urls: ['https://*'] })
  await read('document.querySelector(".scene-status button").click()')
  await wait(ready, '模型重试', 950)
  console.log('Viewer recovery passed')
}

try {
  await once(chrome, 'spawn')
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' })
  sessionId = (await cdp('Target.attachToTarget', { targetId, flatten: true })).sessionId
  await cdp('Runtime.enable')
  await cdp('Network.enable')
  // 每个路由独立冷启动，避免之前访问的页面让共享分包计为 0 字节。
  await cdp('Network.setCacheDisabled', { cacheDisabled: true })
  await cdp('Network.setBlockedURLs', { urls: ['https://*'] })
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })

  await checkPublicBuild()
  for (const [width, height, label] of [[1440, 900, '桌面'], [390, 844, '移动端']]) {
    for (const [path, selector, requiredText] of routes) await open(path, selector, width, height, path, 140, requiredText)
    await open('/results', '.project-page', width, height, '/project')
    assert.equal(await read('location.hash'), '#results', '/results redirect hash lost')
    await open('/archive/999999', '.notfound-page', width, height, '/archive/999999', 140, ['古道迷踪'])
    console.log(label + ': ' + (routes.length + 2) + ' 条路由通过')
  }
  await checkScreen()
  if (hasMedia) await checkViewer()
  await checkInteractions({ cdp, read, wait, size, navigate, press, hasMedia })
  assert.deepEqual(errors, [], '存在未捕获运行时异常')
  console.log('无未捕获运行时异常')
} finally {
  server.httpServer.close()
  if (chrome.pid && chrome.exitCode === null) {
    const exited = once(chrome, 'exit')
    chrome.kill()
    await exited
  }
  await rm(profile, { recursive: true, force: true, maxRetries: 4 })
}
