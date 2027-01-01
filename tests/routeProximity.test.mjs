import test from 'node:test'
import assert from 'node:assert/strict'
import { silkRoadRoutes, datedPeriods, periods } from '../src/data/heritageData.js'
import { mapArchiveData } from '../src/data/archiveData.js'
import { routeDistances, analyzeBuffer } from '../src/utils/routeProximity.js'

const samples = mapArchiveData.map(item => routeDistances(item, silkRoadRoutes))

test('分别计算支线，不能在不相连的端点之间制造捷径', () => {
  const item = { lng: 105, lat: 37, routeRelation: '分支' }
  const route = { name: '分支', segments: [[[103, 37], [104, 37]], [[106, 37], [107, 37]]] }
  const { tagged } = routeDistances(item, [route])
  assert.ok(tagged.km > 88 && tagged.km < 90)
})

test('全部样本保留主题标签，并独立计算空间最近的示意线', () => {
  assert.equal(samples.length, 43)
  for (const sample of samples) {
    assert.equal(sample.tagged.name, sample.item.routeRelation)
    assert.equal(sample.distances.length, silkRoadRoutes.length)
    assert.ok(sample.nearest.km <= sample.tagged.km)
  }
  assert.deepEqual(
    samples.filter(s => s.nearest !== s.tagged).map(s => s.item.id),
    [2, 3, 8, 14, 17, 22, 23, 32, 33, 37, 40]
  )
  assert.equal(samples.find(s => s.item.id === 8).tagged.km.toFixed(1), '103.8')
})

test('缓冲区按未舍入距离计入边界，结果升序覆盖所有展示点', () => {
  const rows = analyzeBuffer(samples, '灵州道', 10)
  assert.equal(rows.length, mapArchiveData.length)
  assert.deepEqual(
    rows.filter(row => row.inside).map(row => row.item.id),
    [20, 3, 33, 39, 2, 23, 32, 30, 16, 11, 29]
  )
  const radius = rows[0].km
  assert.equal(analyzeBuffer(samples, '灵州道', radius)[0].inside, true)
  assert.equal(analyzeBuffer(samples, '灵州道', radius - 0.001)[0].inside, false)
})

test('年代待核实的条目参与统计，但不计入汉唐与时间轴', () => {
  assert.ok(mapArchiveData.every(h => periods.slice(1).includes(h.period) && h.evidence.periodBasis))
  assert.deepEqual(
    mapArchiveData.filter(h => !datedPeriods.includes(h.period)).map(h => h.id),
    [20, 22, 34]
  )
  assert.equal(mapArchiveData.find(h => h.id === 20).period, '年代待核实')
  assert.equal(mapArchiveData.filter(h => h.period === '汉唐').length, 9)
})
