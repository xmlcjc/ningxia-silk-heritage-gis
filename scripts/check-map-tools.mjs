import assert from 'node:assert/strict'

export async function checkMapTools({ cdp, read, wait, activate, key, openMap, pause }) {
  const layer = name => activate(`[data-layer="${name}"]`)
  const print = media => cdp('Emulation.setEmulatedMedia', {
    media, features: [{ name: 'prefers-reduced-motion', value: 'reduce' }]
  })
  const markVisible = `(() => {
    const marker = document.querySelector('.heritage-marker.is-selected')?.getBoundingClientRect()
    const panel = document.querySelector('.map-detail-panel')?.getBoundingClientRect()
    const map = document.querySelector('.leaflet-container').getBoundingClientRect()
    return marker && panel && marker.top >= Math.max(72, map.top) && marker.left >= map.left &&
      marker.right <= map.right && marker.bottom <= Math.min(map.bottom, innerHeight) &&
      (marker.bottom < panel.top || marker.right < panel.left)
  })()`
  for (const [w,h] of [[320,700],[375,812],[390,844],[768,1024],[1024,768]]) {
    await openMap(w,h,'?id=5&zoom=12')
    await wait(markVisible)
    await activate('.detail-panel-actions .btn-secondary')
    await pause(200)
    await wait(markVisible)
  }
  await openMap(390,844)
  for (const trigger of ['.sidebar-mobile-toggle', '.list-filter']) {
    if (trigger === '.list-filter') await activate('.list-toggle')
    await activate(trigger, 'keyboard')
    await wait('document.activeElement.matches(".sidebar-close") && document.querySelector(".map-main").inert')
    for (let i = 0; i < 23; i++) {
      await key('Tab', 9)
      assert.ok(await read('!!document.activeElement.closest(".map-sidebar")'), '焦点离开筛选面板')
    }
    await key('Escape', 27)
    await wait('document.activeElement.matches("' + trigger + '") && !document.querySelector(".map-main").inert')
    await pause(350)
  }
  console.log('Map marker clearance and both drawer triggers passed')

  await openMap(1440,900)
  await layer('heatmap')
  await wait('document.querySelectorAll(".sample-neighborhood").length === 20')
  const heat = await read(`[...document.querySelectorAll(".sample-neighborhood")].map(p =>
    [p.getAttribute("fill"), p.getAttribute("fill-opacity"), p.getBBox().width])`)
  assert.equal(new Set(heat.map(([color,opacity]) => color + opacity)).size, 1)
  // 地理半径一致，在宁夏范围内纬度引起的投影差异较小。
  const widths = heat.map(row => row[2])
  assert.ok(Math.max(...widths) / Math.min(...widths) < 1.15)
  await activate('[aria-label="放大"]')
  await pause(600)
  assert.ok(await read('document.querySelector(".sample-neighborhood").getBBox().width') > widths[0] * 1.8)

  await openMap(1440,900)
  await layer('choropleth')
  await wait('document.querySelectorAll(".choropleth-path").length === 5')
  // 在市域面和第一条古道的交集内找一个可见采样位置，实际发送指针事件。
  const point = await read(`(() => {
    const path = document.querySelector(".route-path")
    for (let i = 10; i < 39; i++) {
      const p = path.getPointAtLength(path.getTotalLength()*i/40).matrixTransform(path.getScreenCTM())
      const x = Math.round(p.x), y = Math.round(p.y)
      const stack = document.elementsFromPoint(x, y)
      if (stack.includes(path) && stack.some(e => e.matches('.choropleth-path')) &&
        stack[0]?.matches('path') && !stack[0].matches('.choropleth-path')) return { x, y }
    }
  })()`)
  assert.ok(point, '行政区填色挡住了萧关道')
  const clickLine = async () => {
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
      await cdp('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 })
    }
  }
  await activate('[aria-label="更多工具"]')
  await activate('[aria-label="测量距离"]')
  await clickLine()
  await wait(`document.querySelector(".measure-cursor") && document.querySelector('.leaflet-overlay-pane path[fill="#fff"]')`)
  assert.equal(await read('!!document.querySelector(".route-focus-card")'), false)
  await key('Escape', 27)
  await clickLine()
  await wait('document.querySelector(".route-focus-card h3")?.textContent === "萧关道"')
  for (const name of ['legend','toolbar','base']) {
    const toggle = '.' + name + '-toggle'
    await activate(toggle)
    await wait('document.querySelector("' + toggle + '").nextElementSibling.offsetWidth > 0')
    await activate(toggle)
    await wait('!document.querySelector("' + toggle + '").nextElementSibling.offsetWidth')
  }
  await activate('.route-card-close')
  await wait('document.querySelector(".toolbar-body").offsetWidth && document.querySelector(".base-body").offsetWidth && document.querySelector(".legend-body").offsetWidth')
  console.log('Equal-weight neighborhoods, city fill, route controls and measuring passed')

  await activate('.legend-toggle')
  for (const list of [false,true]) {
    if (list) await activate('.list-toggle')
    await print('print')
    await wait('[".leaflet-container",".legend-body",".leaflet-control-scale-line"].every(s=>document.querySelector(s)?.offsetHeight>0)')
    assert.equal(await read('document.querySelector(".list-view-overlay")?.offsetWidth || 0'), 0)
    await print('screen')
    await wait('!document.querySelector(".legend-body").offsetWidth')
    assert.equal(await read('!!document.querySelector(".list-view-overlay")?.offsetWidth'),list)
  }
  console.log('Map and list print layouts passed')
}
