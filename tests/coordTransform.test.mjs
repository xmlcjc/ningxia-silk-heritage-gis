import test from 'node:test'
import assert from 'node:assert/strict'
import { wgs84ToGcj02, gcj02ToWgs84, transformGeoJson } from '../src/utils/coordTransform.js'

const close = (actual, expected, tolerance, message) => {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${message}: expected ${expected}, got ${actual}`)
}

test('宁夏坐标在 WGS84 与 GCJ-02 转换后可逆', () => {
  const [lng, lat] = [104.908013, 37.401256]
  const [gcjLng, gcjLat] = wgs84ToGcj02(lng, lat)
  assert.ok(Math.abs(gcjLng - lng) > 0.001)
  assert.ok(Math.abs(gcjLat - lat) > 0.0001)
  const [backLng, backLat] = gcj02ToWgs84(gcjLng, gcjLat)
  close(backLng, lng, 1e-5, '经度反算')
  close(backLat, lat, 1e-5, '纬度反算')
})

test('GeoJSON 坐标转换不修改原始数据', () => {
  const source = {
    type: 'FeatureCollection',
    features: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [[104.908013, 37.401256]] } }]
  }
  const converted = transformGeoJson(source, wgs84ToGcj02)
  assert.deepEqual(source.features[0].geometry.coordinates, [[104.908013, 37.401256]])
  assert.notDeepEqual(converted.features[0].geometry.coordinates, source.features[0].geometry.coordinates)
})
