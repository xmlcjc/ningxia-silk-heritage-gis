import test from 'node:test'
import assert from 'node:assert/strict'
import { archiveCategories, mapArchiveData } from '../src/data/archiveData.js'
import { cities, periods } from '../src/data/heritageData.js'
import { barOptions, categoryColor, countBy, hoverMotion } from '../src/utils/heritageCharts.js'

test('类别色在两种底色下均不重复，筛选后计数仍覆盖全部选中项目', () => {
  for (const dark of [false, true]) {
    const colors = archiveCategories.slice(1).map(name => categoryColor(name, dark))
    assert.equal(new Set(colors).size, colors.length)
  }
  for (const city of cities.slice(1)) {
    const scope = mapArchiveData.filter(item => item.city === city)
    const rows = countBy(scope, 'category', archiveCategories)
    assert.equal(rows.reduce((sum, row) => sum + row.value, 0), scope.length)
  }
})

test('年代图保持标签顺序，待核实使用独立色阶，减少动态效果时关闭数值动画', () => {
  const rows = countBy(mapArchiveData, 'period', periods)
  const chart = barOptions(rows, { dark: true, period: true, reduced: true })
  const bars = chart.series[0]
  assert.deepEqual(chart.yAxis.data, periods.slice(1))
  assert.deepEqual(bars.data.map(d => d.value), rows.map(d => d.value))
  const pending = bars.data.find(d => d.name === '年代待核实')
  assert.notDeepEqual(pending.itemStyle.color, bars.data[0].itemStyle.color)
  assert.equal(chart.animation, false)
  assert.equal(bars.label.valueAnimation, false)
  assert.equal(chart.stateAnimation.duration, 0)
})

test('地市高亮不改变各市数量，取消高亮恢复不透明度', () => {
  const rows = countBy(mapArchiveData, 'city', cities)
  const highlight = new Set([rows[0].name])
  const active = barOptions(rows, { dark: true, highlight }).series[0].data
  const reset = barOptions(rows, { dark: true }).series[0].data
  assert.equal(active[0].itemStyle.opacity, 1)
  assert.ok(active.slice(1).every(d => d.itemStyle.opacity < 1))
  assert.deepEqual(active.map(d => d.value), reset.map(d => d.value))
  assert.ok(reset.every(d => d.itemStyle.opacity === 1))
})

test('悬停采用短淡变，系统减少动态时不缩放数据或移动提示阴影', () => {
  const rows = countBy(mapArchiveData, 'city', cities)
  for (const reduced of [true, false]) {
    const option = barOptions(rows, { reduced })
    const bars = option.series[0]
    assert.equal(bars.emphasis.focus, 'none')
    assert.ok(bars.stateAnimation.duration > 0 && bars.stateAnimation.duration < 250)
    assert.equal(option.tooltip.axisPointer.animation, !reduced)
    assert.equal(bars.animationDuration === 0, reduced)
    assert.equal(bars.animationDurationUpdate === 0, reduced)
    const position = point => option.tooltip.position(point, [{ dataIndex: 1 }], null, null, {
      viewSize: [300, 200], contentSize: [90, 28]
    })
    assert.deepEqual(position([75, 90]), position([81, 40]))
  }
})

test('筛选后保留零值类目，柱条收拢到 0 而不是从数据里被移除', () => {
  const rows = countBy(mapArchiveData, 'city', cities)
  const narrowed = rows.map((row, index) => ({ ...row, value: index ? 0 : row.value }))
  const chart = barOptions(narrowed, { dark: true })
  const bars = chart.series[0]
  assert.deepEqual(bars.data.map(d => d.name), rows.map(r => r.name))
  assert.deepEqual(bars.data.map(d => d.value), narrowed.map(r => r.value))
  assert.equal(bars.data.length, rows.length)
  assert.notEqual(bars.data[0].label.color, bars.data[1].label.color)
  assert.ok(chart.animationDurationUpdate >= 800)
  assert.equal(chart.animationEasingUpdate, 'cubicInOut')
})

test('饼图强调态使用弹性缓动，减少动态时回落到短淡变', () => {
  assert.equal(hoverMotion(false).stateAnimation.easing, 'elasticOut')
  assert.ok(hoverMotion(false).stateAnimation.duration >= 600)
  assert.equal(hoverMotion(true).stateAnimation.duration, 130)
  assert.equal(hoverMotion(true).animationDurationUpdate, 0)
})
