import test from 'node:test'
import assert from 'node:assert/strict'
import { heritageData } from '../src/data/heritageData.js'
import { globalSelection, syncArchiveSelection, syncGlobalSelection } from '../src/composables/useGlobalSelection.js'
import { searchHeritage } from '../src/utils/heritageSearch.js'
import { readMapFilters, resolveMapTarget, syncMapQuery } from '../src/utils/mapQuery.js'

test('搜索覆盖名录、区县、标签和时期，忽略大小写和多余空白', () => {
  const items = [{ evidence: { officialName: 'Abc Demo' }, county: '某县', tags: ['剪纸'], period: '宋元' }]
  for (const term of [' aBC  demo ', '某县', '剪纸', '宋元', ' ']) {
    assert.deepEqual(searchHeritage(items, term), items)
  }
  assert.equal(searchHeritage(heritageData, '明清').length >= 12, true)
})

test('显式深链不混入上一页的筛选，忽略无效字段', () => {
  const fallback = { city: '银川市', route: '环灵道' }
  assert.equal(readMapFilters({}, fallback).city, '银川市')
  assert.equal(readMapFilters({ id: '5' }, fallback).city, '')
  assert.equal(readMapFilters({ q: '砖雕' }, fallback).route, '')
  assert.equal(readMapFilters({ level: '自治区级' }).level, '自治区级')
  assert.equal(readMapFilters({ period: '无效时期' }).period, '')
})

test('查看档案仅清除会排除该项目的地市或古道，不额外添加筛选', t => {
  const previous = { ...globalSelection }
  t.after(() => Object.assign(globalSelection, previous))
  const item = heritageData.find(d => d.id === 5)
  for (const [city, route, expectedCity, expectedRoute] of [
    ['银川市', '环灵道', '', ''],
    ['固原市', '环灵道', '固原市', ''],
    ['吴忠市', '萧关道', '', '萧关道'],
    ['固原市', '萧关道', '固原市', '萧关道'],
    ['', '', '', '']
  ]) {
    syncGlobalSelection({ city, route }, 'map')
    syncArchiveSelection(item)
    assert.deepEqual([globalSelection.city, globalSelection.route], [expectedCity, expectedRoute])
  }
})

test('筛选更新当前记录，点位切换保留历史并清除旧坐标', () => {
  const router = { push: loc => ['push', loc.query], replace: loc => ['replace', loc.query] }
  const route = { query: { id: '1', lng: '106', lat: '38', zoom: '12' } }
  assert.deepEqual(syncMapQuery(router, route, { id: 1 }), ['replace', { id: '1', zoom: '12' }])
  assert.deepEqual(syncMapQuery(router, route, { id: null, q: '砖雕' }), ['push', { q: '砖雕' }])
  assert.deepEqual(syncMapQuery(router, { query: {} }, { q: '砖雕' }), ['replace', { q: '砖雕' }])
  assert.deepEqual(syncMapQuery(router, route, { id: null }, true), ['replace', {}])
})

test('档案深链使用当前点位，失效或被筛除的 id 不回退到旧坐标', () => {
  const query = { id: '5', lng: '106.23', lat: '38.48', zoom: '16' }
  const point = resolveMapTarget(query, heritageData)
  const item = heritageData.find(row => row.id === 5)
  assert.deepEqual(point, { item, lat: item.lat, lng: item.lng, zoom: 15 })
  assert.equal(resolveMapTarget(query, []), null)
  assert.equal(resolveMapTarget({ ...query, id: ['5'] }, heritageData), null)
})

test('独立坐标对需要在区域内，非法缩放使用默认值', () => {
  const query = { lng: '106.23', lat: '38.48', zoom: 'Infinity' }
  assert.equal(resolveMapTarget(query, []).zoom, 12)
  for (const lat of ['', '   ', 'NaN', '91', ['38'], undefined]) {
    assert.equal(resolveMapTarget({ ...query, lat }, []), null)
  }
})
