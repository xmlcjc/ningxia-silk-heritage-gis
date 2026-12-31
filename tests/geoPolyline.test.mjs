import test from 'node:test'
import assert from 'node:assert/strict'
import cities from '../src/data/ningxia-cities.geo.json' with { type: 'json' }
import outline from '../src/assets/ningxia-outline.json' with { type: 'json' }
import river from '../src/data/yellow-river.geo.json' with { type: 'json' }
import { encodeGeo, decodeGeo } from '../src/utils/geoPolyline.js'

for (const [name, source] of Object.entries({ cities, outline, river })) {
  test(name + ' 逐点还原坐标、分环及属性，编码后体积缩小', () => {
    const original = JSON.stringify(source)
    const encoded = JSON.stringify(encodeGeo(source))
    assert.ok(encoded.length < original.length)
    assert.deepEqual(decodeGeo(JSON.parse(encoded)), source)
    assert.equal(JSON.stringify(source), original)
  })
}

test('坐标不能无损保存时构建报错，避免静默舍入或丢失高程', () => {
  const line = point => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: [point] } })
  assert.throws(() => encodeGeo(line([106.12345678, 38])), /无法无损编码/)
  assert.throws(() => encodeGeo(line([106, 38, 1200])), /二维坐标/)
})
