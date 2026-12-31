// 逐条线按 encoded polyline 的有符号增量编码保存 [经度, 纬度]。
// 用七位小数覆盖原始 OSM 边界，超过该精度的数据在构建时明确报错。
const scale = 1e7

function encodeDelta(delta) {
  let n = delta < 0 ? -2 * delta - 1 : 2 * delta
  let text = ''
  while (n >= 32) {
    text += String.fromCharCode(95 + n % 32)
    n = Math.floor(n / 32)
  }
  return text + String.fromCharCode(63 + n)
}

function encodeLine(line) {
  const last = [0, 0]
  let text = ''
  for (const point of line) {
    if (point.length !== 2) throw new Error('仅支持二维坐标')
    for (let axis = 0; axis < 2; axis++) {
      const value = Math.round(point[axis] * scale)
      if (!Number.isSafeInteger(value) || value / scale !== point[axis]) {
        throw new Error('坐标无法无损编码：' + point[axis])
      }
      text += encodeDelta(value - last[axis])
      last[axis] = value
    }
  }
  return text
}

function decodeLine(text) {
  let i = 0
  function readDelta() {
    let value = 0
    let weight = 1
    while (i < text.length) {
      const digit = text.charCodeAt(i++) - 63
      value += (digit & 31) * weight
      if (digit < 32) return value % 2 ? -(value + 1) / 2 : value / 2
      weight *= 32
    }
    throw new Error('坐标数据不完整')
  }
  const line = []
  let x = 0, y = 0
  while (i < text.length) {
    x += readDelta()
    y += readDelta()
    line.push([x / scale, y / scale])
  }
  return line
}

function mapGeometry(data, transform) {
  if (data.type === 'FeatureCollection') {
    return { ...data, features: data.features.map(feature => mapGeometry(feature, transform)) }
  }
  const { geometry } = data
  return { ...data, geometry: { ...geometry, coordinates: transform(geometry.coordinates) } }
}

export function encodeGeo(data) {
  function encode(coords) {
    return typeof coords[0]?.[0] === 'number' ? encodeLine(coords) : coords.map(encode)
  }
  return mapGeometry(data, encode)
}

export function decodeGeo(data) {
  function decode(coords) {
    return typeof coords === 'string' ? decodeLine(coords) : coords.map(decode)
  }
  return mapGeometry(data, decode)
}
