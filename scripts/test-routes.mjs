// node scripts/test-routes.mjs （先运行 npm run build，CHROME_PATH 可指定 Chrome 或 Edge）
// 轻量冒烟检查：覆盖全部页面在桌面、移动端的首屏挂载、横向溢出和运行时异常。
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { once } from 'node:events'
import { setTimeout as pause } from 'node:timers/promises'
import { preview } from 'vite'

const server = await preview({ configFile: false, preview: { host: '127.0.0.1', port: 0, open: false } })
const origin = 'http://127.0.0.1:' + server.httpServer.address().port
const profile = await mkdtemp(join(tmpdir(), 'nx-routes-test-'))
const chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', [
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
  ['/archive/1', '.detail-page', ['项目概述', '技艺特色', '文化价值与传承', '丝路关联', '档案依据', '场景展示']],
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
  if (path === '/archive/1' && width > 768) {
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
    assert.match(scene.text, /三维场景未能载入|正在载入三维数据|^$/, path + ' scene has no terminal status')
    assert.ok(!scene.text.includes('正在载入三维数据'), path + ' scene remains loading')
    if (scene.text.includes('三维场景未能载入')) assert.ok(scene.retry, path + ' failed scene has no retry button')
  }
  return state
}

try {
  await once(chrome, 'spawn')
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' })
  sessionId = (await cdp('Target.attachToTarget', { targetId, flatten: true })).sessionId
  await cdp('Runtime.enable')
  await cdp('Network.enable')
  await cdp('Network.setBlockedURLs', { urls: ['https://*'] })
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })

  for (const [width, height, label] of [[1440, 900, '桌面'], [390, 844, '移动端']]) {
    for (const [path, selector, requiredText] of routes) await open(path, selector, width, height, path, 140, requiredText)
    await open('/results', '.project-page', width, height, '/project')
    assert.equal(await read('location.hash'), '#results', '/results redirect hash lost')
    await open('/archive/999999', '.notfound-page', width, height, '/archive/999999', 140, ['古道迷踪'])
    console.log(label + ': ' + (routes.length + 2) + ' 条路由通过')
  }
  assert.deepEqual(errors, [], '存在未捕获运行时异常')
  console.log('无未捕获运行时异常')
} finally {
  chrome.kill()
  await once(chrome, 'exit').catch(() => {})
  server.httpServer.close()
  await rm(profile, { recursive: true, force: true })
}
