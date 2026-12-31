import test from 'node:test'
import assert from 'node:assert/strict'
import { heritageData } from '../src/data/heritageData.js'
import { searchHeritage } from '../src/utils/heritageSearch.js'
import { readMapFilters, syncMapQuery } from '../src/utils/mapQuery.js'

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

test('筛选更新当前记录，点位切换保留历史并清除旧坐标', () => {
  const router = { push: loc => ['push', loc.query], replace: loc => ['replace', loc.query] }
  const route = { query: { id: '1', lng: '106', lat: '38', zoom: '12' } }
  assert.equal(syncMapQuery(router, route, { id: 1 }), undefined)
  assert.deepEqual(syncMapQuery(router, route, { id: null, q: '砖雕' }), ['push', { q: '砖雕' }])
  assert.deepEqual(syncMapQuery(router, { query: {} }, { q: '砖雕' }), ['replace', { q: '砖雕' }])
  assert.deepEqual(syncMapQuery(router, route, { id: null }, true), ['replace', {}])
})
