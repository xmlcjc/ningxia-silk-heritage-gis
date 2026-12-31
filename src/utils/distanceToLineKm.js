const radians = Math.PI / 180
const kmPerDegree = 6371.0088 * radians

function coordinate(value) {
  if (!Array.isArray(value) && !(ArrayBuffer.isView(value) && !(value instanceof DataView))) {
    throw new TypeError('坐标必须为 [经度, 纬度]')
  }
  const [lon, lat] = value
  if (value.length !== 2) throw new RangeError('坐标应含两个分量')
  if (!Number.isFinite(lon) || !Number.isFinite(lat)) throw new TypeError('坐标应为有限数值')
  if (Math.abs(lon) > 180 || Math.abs(lat) > 90) throw new RangeError('经纬度超出范围')
  return value
}

// 仅用于宁夏区域示意，采用局部等距圆柱近似，不适用于极区或跨日期变更线的折线。
// point 与折线各顶点均按 [经度, 纬度] 输入，返回千米。
export function distanceToLineKm(point, line) {
  const [lon0, lat0] = coordinate(point)
  if (!Array.isArray(line)) throw new TypeError('折线应为顶点数组')
  if (!line.length) throw new RangeError('折线至少需要一个顶点')

  const lonScale = Math.cos(lat0 * radians) * kmPerDegree
  const project = vertex => {
    const [lon, lat] = coordinate(vertex)
    return [(lon - lon0) * lonScale, (lat - lat0) * kmPerDegree]
  }

  // 以待测点为原点，投影超出线段时取最近端点。单顶点或零长段取点距。
  let [x, y] = project(line[0])
  let best = Math.hypot(x, y)
  for (let i = 1; i < line.length; i++) {
    const [nextX, nextY] = project(line[i])
    const dx = nextX - x
    const dy = nextY - y
    const lengthSq = dx * dx + dy * dy
    const t = lengthSq ? Math.max(0, Math.min(1, -(x * dx + y * dy) / lengthSq)) : 0
    best = Math.min(best, Math.hypot(x + dx * t, y + dy * t))
    x = nextX
    y = nextY
  }
  return best
}

export default distanceToLineKm
