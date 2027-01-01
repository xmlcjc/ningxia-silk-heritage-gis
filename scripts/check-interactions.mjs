import assert from 'node:assert/strict'
import { setTimeout as pause } from 'node:timers/promises'

// 在正常动画时长下检查动态节点、URL 恢复和遮罩焦点。
export async function checkInteractions({ cdp, read, wait, size, navigate, press }) {
  const find = selector => 'document.querySelector(' + JSON.stringify(selector) + ')'
  const click = selector => read(find(selector) + '.click()')
  const scroll = selector => read(find(selector) + '.scrollIntoView({ block: "center", behavior: "instant" })')
  const visible = selector => wait(find(selector) + ' && getComputedStyle(' + find(selector) + ').opacity === "1"', selector)
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] })
  await size(1440, 900)
  await navigate('/archive?q=zzzzzz', '.empty-state')
  await click('.empty-state .btn')
  await wait('document.querySelectorAll(".h-card").length === 12')
  await scroll('.heritage-grid')
  await wait('[...document.querySelectorAll(".h-card")].every(el => getComputedStyle(el).opacity === "1")')
  await scroll('.pagination-section')
  await visible('.pagination-section')
  await click('#archive-tab-2')
  await wait('!document.querySelector(".pagination-section")')
  await click('#archive-tab-0')
  await wait(find('.pagination-section'))
  await scroll('.pagination-section')
  await visible('.pagination-section')
  await click('.pagination-section .btn-next')
  await wait('location.search === "?page=2" && document.activeElement.id === "archive-results"')
  await visible('#archive-card-13')
  const top = await read(find('#archive-card-13') + '.getBoundingClientRect().top')
  assert.ok(top >= 60 && top < 500, '第二页首项位置 ' + top)
  await click('#archive-card-13')
  const back = '.head-link[href^="/archive"]'
  await wait(find(back))
  await click(back)
  await wait('location.search === "?page=2" && document.activeElement.id === "archive-card-13"')
  await visible('#archive-card-13')
  await wait('Math.abs(document.activeElement.getBoundingClientRect().top - 100) < 10')
  await navigate('/archive?city=' + encodeURIComponent('银川市'), '.h-card')
  await wait('document.querySelectorAll(".h-card").length === 11')
  await click('.h-card')
  await wait(find(back))
  await click(back)
  await wait('new URLSearchParams(location.search).get("city") === "银川市" && document.querySelectorAll(".h-card").length === 11')
  await navigate('/archive/3', '.detail-nav')
  await click('.detail-nav .nav-btn:first-child')
  await wait('location.pathname === "/archive/2" && document.querySelector("#scene .av-launch")')
  await click('.head-actions a[href="#scene"]')
  await visible('#scene')
  console.log('Archive reveal, pagination, reading position and scene passed')

  await navigate('/map?id=5&lng=106.23&lat=38.48&zoom=12', '.detail-panel-close')
  await wait('!new URLSearchParams(location.search).has("lng")')
  const markerVisible = `(() => {
    const m = document.querySelector('.leaflet-container')?.getBoundingClientRect()
    const p = document.querySelector('.heritage-marker[data-item-ids="5"]')?.getBoundingClientRect()
    return p && m && p.left >= m.left && p.right <= m.right && p.top >= m.top && p.bottom <= m.bottom
  })()`
  await wait(markerVisible)
  await click('.search-trigger')
  await wait('document.activeElement.matches(".search-input")')
  await press('Escape', 27)
  await wait('!document.querySelector(".search-panel") && document.querySelector(".detail-panel-close")')
  // 关闭深链详情后检索异地唯一结果，保留正常飞行动画。
  await navigate('/map?id=1', '.detail-panel-close')
  await wait('location.search === "?id=1" && document.querySelector(".detail-panel-body h2")?.textContent.includes("贺兰砚")')
  await wait(`document.querySelector('.heritage-marker[data-item-ids="1"]')`)
  await pause(200) // 在飞行途中切换检索
  await click('.detail-panel-close')
  await read('document.querySelector(".search-section input").focus()')
  await cdp('Input.insertText', { text: '砖雕' })
  await wait('document.querySelectorAll(".heritage-marker").length === 1')
  await wait(markerVisible)
  await pause(600) // 检查详情收起和缩放动画结束后的最终位置
  assert.ok(await read(markerVisible), '旧点位的缩放动画覆盖了检索结果')
  await navigate('/map?id=5', '.detail-panel-close')
  await size(390, 844)
  await wait('document.activeElement.matches(".map-detail-panel[aria-modal=true] .btn-primary")')
  for (const modifiers of [0, 0, 0, 8, 8, 8]) {
    await press('Tab', 9, modifiers)
    assert.ok(await read('!!document.activeElement.closest(".map-detail-panel")'))
  }
  await press('Escape', 27)
  await wait('!document.querySelector(".map-detail-panel") && !document.body.style.overflow')
  await navigate('/screen?id=5', '.poi-name')
  await wait('!document.querySelector(".terrain-loading")', '手机地形加载', 500)
  assert.equal(await read('document.querySelectorAll(".vs-item").length'), 0)
  await press('Escape', 27)
  await wait('!document.querySelector(".poi-name") && document.querySelector(".vs-item, .terrain-fallback")')
  console.log('Map position, search Escape and mobile focus passed')

  await navigate('/protection?route=' + encodeURIComponent('灵州道') + '#proximity', '#proximity')
  await wait('document.querySelectorAll("#proximity li").length === 11')
  const choose = (index, value) => read(`(() => {
    const el = document.querySelectorAll('#proximity select')[${index}]
    el.value = ${JSON.stringify(value)}
    el.dispatchEvent(new Event("change"))
  })()`)
  await choose(0, '环灵道')
  await wait('document.querySelectorAll("#proximity li").length === 4')
  await choose(1, '25')
  await wait('document.querySelectorAll("#proximity li").length > 4')
  await choose(2, 'different')
  await wait('document.querySelectorAll("#proximity li").length === 11 && document.querySelector("#proximity").textContent.includes("103.8")')
  await choose(2, 'all')
  await wait('document.querySelectorAll("#proximity li").length === 43')
  assert.ok(await read('document.documentElement.scrollWidth <= innerWidth'))
  console.log('Mobile route distance and buffer controls passed')

  await size(1440, 900)
  await cdp('Network.setCacheDisabled', { cacheDisabled: true })
  for (const direct of [true, false]) {
    await cdp('Network.setBlockedURLs', { urls: ['https://*', '*/assets/Archive-*.js'] })
    if (direct) await navigate('/archive?page=2', '.route-error')
    else {
      await navigate('/', '.home-page')
      await click('a[href="/archive"]')
      await wait(find('.route-error'))
    }
    assert.equal(await read('document.body.style.cursor'), '')
    await cdp('Network.setBlockedURLs', { urls: ['https://*'] })
    await click('.route-error button')
    await wait('document.querySelector(".h-card") && location.pathname === "/archive"')
    assert.equal(await read('location.search'), direct ? '?page=2' : '')
  }
  console.log('Direct and in-app lazy route recovery passed')
}
