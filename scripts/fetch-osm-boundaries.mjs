/**
 * 抓取并归一化宁夏及邻省行政区 OSM relation（宁夏 28 条 + 邻省 3 条）。
 * 数据许可：© OpenStreetMap contributors，ODbL 1.0。
 *
 * 用法：node scripts/fetch-osm-boundaries.mjs
 * 默认读取 temp/osm-full/<id>.json 缓存；缓存缺失时请求 OSM API。
 * 输出：src/data/osm-boundaries.raw.json
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CACHE_DIR = join(ROOT, 'temp', 'osm-full')
const OUT = join(ROOT, 'src', 'data', 'osm-boundaries.raw.json')
const API = 'https://api.openstreetmap.org/api/0.6/relation'
const UA = 'ningxia-silk-heritage-gis/1.0 boundary-migration'

const TARGETS = [
  [913101, '宁夏回族自治区', 4],
  [3307138, '银川市', 5],
  [3307098, '石嘴山市', 5],
  [3307137, '吴忠市', 5],
  [2793583, '固原市', 5],
  [2793622, '中卫市', 5],
  [3307202, '兴庆区', 6],
  [3307203, '西夏区', 6],
  [3307200, '金凤区', 6],
  [3307204, '永宁县', 6],
  [3307199, '贺兰县', 6],
  [3307201, '灵武市', 6],
  [3307095, '大武口区', 6],
  [3307096, '惠农区', 6],
  [3307097, '平罗县', 6],
  [4563635, '利通区', 6],
  [4563684, '红寺堡区', 6],
  [4562843, '同心县', 6],
  [3924669, '盐池县', 6],
  [4429427, '青铜峡市', 6],
  [2793582, '原州区', 6],
  [2793581, '西吉县', 6],
  [2700341, '隆德县', 6],
  [2700340, '泾源县', 6],
  [2793580, '彭阳县', 6],
  [2793620, '沙坡头区', 6],
  [2793621, '中宁县', 6],
  [2793619, '海原县', 6],
  [161349, '内蒙古自治区', 4, {
    adcode: 150000,
    short: '内蒙古',
    bboxGuard: [90, 30, 130, 55],
    clipBounds: [100.5, 32.8, 111.5, 41.8]
  }],
  [913100, '陕西省', 4, {
    adcode: 610000,
    short: '陕西',
    bboxGuard: [90, 30, 130, 55],
    clipBounds: [100.5, 32.8, 111.5, 41.8]
  }],
  [153314, '甘肃省', 4, {
    adcode: 620000,
    short: '甘肃',
    bboxGuard: [90, 30, 130, 55],
    clipBounds: [100.5, 32.8, 111.5, 41.8]
  }]
]

async function loadRelationData(id, attempt = 1) {
  mkdirSync(CACHE_DIR, { recursive: true })
  const cache = join(CACHE_DIR, `${id}.json`)
  if (existsSync(cache) && readFileSync(cache, 'utf8').length > 1000) {
    return JSON.parse(readFileSync(cache, 'utf8'))
  }
  try {
    const res = await fetch(`${API}/${id}/full.json`, { headers: { 'User-Agent': UA } })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const text = await res.text()
    writeFileSync(cache, text)
    return JSON.parse(text)
  } catch (error) {
    if (attempt >= 4) throw new Error(`relation ${id} 抓取失败: ${error.message}`)
    await new Promise(resolveDelay => setTimeout(resolveDelay, attempt * 800))
    return loadRelationData(id, attempt + 1)
  }
}

function stitchSegments(segments, relationId, role) {
  const pending = segments.map(segment => [...segment])
  const rings = []
  while (pending.length) {
    let chain = pending.shift()
    let extended = true
    while (chain[0] !== chain[chain.length - 1] && extended) {
      extended = false
      for (let index = 0; index < pending.length; index++) {
        const segment = pending[index]
        const head = chain[0]
        const tail = chain[chain.length - 1]
        const first = segment[0]
        const last = segment[segment.length - 1]
        let merged = null
        if (first === tail) merged = [...chain, ...segment.slice(1)]
        else if (last === tail) merged = [...chain, ...[...segment].reverse().slice(1)]
        else if (last === head) merged = [...segment.slice(0, -1), ...chain]
        else if (first === head) merged = [...[...segment].reverse().slice(0, -1), ...chain]
        if (merged) {
          pending.splice(index, 1)
          chain = merged
          extended = true
          break
        }
      }
    }
    if (chain[0] !== chain[chain.length - 1]) {
      throw new Error(`relation ${relationId} 的 ${role} 边界未能闭合成环`)
    }
    rings.push(chain)
  }
  return rings
}

function pointInRing([lng, lat], ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside
    }
  }
  return inside
}

function assembleGeometry(relation, elements) {
  const nodes = new Map(elements.filter(e => e.type === 'node').map(n => [n.id, [n.lon, n.lat]]))
  const ways = new Map(elements.filter(e => e.type === 'way').map(w => [w.id, w]))
  const members = relation.members.filter(member => member.type === 'way')
  const segmentsByRole = { outer: [], inner: [] }
  for (const member of members) {
    const role = member.role === 'inner' ? 'inner' : 'outer'
    const way = ways.get(member.ref)
    if (!way) throw new Error(`relation ${relation.id} 缺少 way ${member.ref}`)
    segmentsByRole[role].push(way.nodes)
  }
  if (!segmentsByRole.outer.length) throw new Error(`relation ${relation.id} 缺少 outer 边界`)

  const toCoordinates = nodeIds => {
    const coords = []
    for (const nodeId of nodeIds) {
      const coord = nodes.get(nodeId)
      if (!coord) throw new Error(`relation ${relation.id} 缺少 node ${nodeId}`)
      const previous = coords[coords.length - 1]
      if (!previous || previous[0] !== coord[0] || previous[1] !== coord[1]) coords.push(coord)
    }
    if (coords.length < 4) throw new Error(`relation ${relation.id} 的边界点数不足`)
    return coords
  }

  const outers = stitchSegments(segmentsByRole.outer, relation.id, 'outer').map(toCoordinates)
  const inners = stitchSegments(segmentsByRole.inner, relation.id, 'inner').map(toCoordinates)
  const polygons = outers.map(outer => [outer])
  for (const inner of inners) {
    const index = outers.findIndex(outer => pointInRing(inner[0], outer))
    if (index === -1) throw new Error(`relation ${relation.id} 的 inner 未落入任何 outer`)
    polygons[index].push(inner)
  }
  return { type: 'MultiPolygon', coordinates: polygons }
}

function getCenter(relation, elements, geometry) {
  const node = relation.members.find(member => member.type === 'node' && member.role === 'label')
    || relation.members.find(member => member.type === 'node' && member.role === 'admin_centre')
  if (node) {
    const match = elements.find(element => element.type === 'node' && element.id === node.ref)
    if (match) return [match.lon, match.lat]
  }
  const points = geometry.coordinates.flat(2)
  const lngs = points.map(([lng]) => lng)
  const lats = points.map(([, lat]) => lat)
  return [(Math.min(...lngs) + Math.max(...lngs)) / 2, (Math.min(...lats) + Math.max(...lats)) / 2]
}

const stripClosing = ring => {
  if (ring.length > 1) {
    const first = ring[0]
    const last = ring[ring.length - 1]
    if (first[0] === last[0] && first[1] === last[1]) return ring.slice(0, -1)
  }
  return ring
}

function clipAgainst(points, inside, intersect) {
  if (!points.length) return []
  const out = []
  for (let index = 0; index < points.length; index++) {
    const current = points[index]
    const previous = points[(index + points.length - 1) % points.length]
    const currentInside = inside(current)
    const previousInside = inside(previous)
    if (currentInside) {
      if (!previousInside) out.push(intersect(previous, current))
      out.push(current)
    } else if (previousInside) {
      out.push(intersect(previous, current))
    }
  }
  return out
}

function pointSegmentDistanceSq(point, start, end) {
  const dx = end[0] - start[0]
  const dy = end[1] - start[1]
  if (dx === 0 && dy === 0) {
    return (point[0] - start[0]) ** 2 + (point[1] - start[1]) ** 2
  }
  const ratio = Math.max(0, Math.min(1, ((point[0] - start[0]) * dx + (point[1] - start[1]) * dy) / (dx * dx + dy * dy)))
  const x = start[0] + ratio * dx
  const y = start[1] + ratio * dy
  return (point[0] - x) ** 2 + (point[1] - y) ** 2
}

function simplifyOpenLine(points, toleranceSq) {
  if (points.length < 3) return points
  const keep = new Uint8Array(points.length)
  keep[0] = 1
  keep[points.length - 1] = 1
  const stack = [[0, points.length - 1]]
  while (stack.length) {
    const [start, end] = stack.pop()
    let index = -1
    let maxDistance = toleranceSq
    for (let i = start + 1; i < end; i++) {
      const distance = pointSegmentDistanceSq(points[i], points[start], points[end])
      if (distance > maxDistance) {
        maxDistance = distance
        index = i
      }
    }
    if (index !== -1) {
      keep[index] = 1
      stack.push([start, index], [index, end])
    }
  }
  return points.filter((_, i) => keep[i])
}

function simplifyClosedRing(ring, tolerance) {
  const open = stripClosing(ring)
  if (open.length <= 4) return [...open, open[0]]
  let far = 1
  let maxDistance = -1
  for (let i = 1; i < open.length; i++) {
    const dx = open[i][0] - open[0][0]
    const dy = open[i][1] - open[0][1]
    const distance = dx * dx + dy * dy
    if (distance > maxDistance) {
      maxDistance = distance
      far = i
    }
  }
  const toleranceSq = tolerance * tolerance
  const first = simplifyOpenLine(open.slice(0, far + 1), toleranceSq)
  const second = simplifyOpenLine([...open.slice(far), open[0]], toleranceSq)
  const merged = [...first.slice(0, -1), ...second]
  return merged.length >= 4 ? merged : [...open, open[0]]
}

function clipRingToBounds(ring, [minLng, minLat, maxLng, maxLat]) {
  let points = stripClosing(ring)
  const vertical = bound => (from, to) => {
    const t = (bound - from[0]) / (to[0] - from[0])
    return [bound, from[1] + (to[1] - from[1]) * t]
  }
  const horizontal = bound => (from, to) => {
    const t = (bound - from[1]) / (to[1] - from[1])
    return [from[0] + (to[0] - from[0]) * t, bound]
  }
  points = clipAgainst(points, point => point[0] >= minLng, vertical(minLng))
  points = clipAgainst(points, point => point[0] <= maxLng, vertical(maxLng))
  points = clipAgainst(points, point => point[1] >= minLat, horizontal(minLat))
  points = clipAgainst(points, point => point[1] <= maxLat, horizontal(maxLat))
  if (points.length < 3) return []
  const closed = [...points, points[0]]
  if (closed.length < 4) return []
  return closed
}

function clipGeometryToBounds(geometry, bounds) {
  const polygons = []
  for (const polygon of geometry.coordinates) {
    const rings = []
    for (const ring of polygon) {
      const clipped = clipRingToBounds(ring, bounds)
      if (clipped.length >= 4) rings.push(simplifyClosedRing(clipped, 0.004))
    }
    if (rings.length) polygons.push(rings)
  }
  if (!polygons.length) throw new Error('邻省边界裁剪后为空')
  return { type: 'MultiPolygon', coordinates: polygons }
}

const relations = []
for (const [id, expectedName, expectedLevel, options = {}] of TARGETS) {
  const data = await loadRelationData(id)
  const relation = data.elements.find(element => element.type === 'relation' && element.id === id)
  if (!relation) throw new Error(`响应中找不到 relation ${id}`)
  const names = [relation.tags?.name, relation.tags?.['name:zh'], relation.tags?.official_name]
  if (!names.includes(expectedName)) {
    throw new Error(`relation ${id} 名称不符: ${relation.tags?.name} != ${expectedName}`)
  }
  if (Number(relation.tags?.admin_level) !== expectedLevel) {
    throw new Error(`relation ${id} admin_level 不符: ${relation.tags?.admin_level} != ${expectedLevel}`)
  }
  const fullGeometry = assembleGeometry(relation, data.elements)
  const points = fullGeometry.coordinates.flat(2)
  const lngs = points.map(([lng]) => lng)
  const lats = points.map(([, lat]) => lat)
  const bbox = [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)]
  const [guardMinLng, guardMinLat, guardMaxLng, guardMaxLat] = options.bboxGuard ?? [104, 35, 108, 39.5]
  if (bbox[0] < guardMinLng || bbox[2] > guardMaxLng || bbox[1] < guardMinLat || bbox[3] > guardMaxLat) {
    throw new Error(`relation ${id} bbox 超出预期范围: ${bbox.join(',')}`)
  }
  const geometry = options.clipBounds ? clipGeometryToBounds(fullGeometry, options.clipBounds) : fullGeometry
  for (const polygon of geometry.coordinates) {
    for (const ring of polygon) {
      const [firstLng, firstLat] = ring[0]
      const [lastLng, lastLat] = ring[ring.length - 1]
      if (firstLng !== lastLng || firstLat !== lastLat) throw new Error(`relation ${id} 存在未闭合环`)
    }
  }
  relations.push({
    id,
    name: expectedName,
    adminLevel: expectedLevel,
    center: getCenter(relation, data.elements, geometry),
    bbox,
    relationUrl: `https://www.openstreetmap.org/relation/${id}`,
    ...(options.adcode ? { adcode: options.adcode, short: options.short } : {}),
    geometry
  })
  console.log(`${id} ${expectedName} L${expectedLevel} polygons=${geometry.coordinates.length} bbox=${bbox.map(n => n.toFixed(3)).join(',')}`)
}

writeFileSync(OUT, JSON.stringify({
  generatedAt: new Date().toISOString(),
  source: 'OpenStreetMap contributors',
  license: 'ODbL 1.0',
  licenseUrl: 'https://www.openstreetmap.org/copyright',
  relations
}) + '\n')
console.log(`输出 ${OUT}（${relations.length} 条 relation）`)
