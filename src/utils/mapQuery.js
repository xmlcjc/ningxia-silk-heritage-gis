import { cities, levels, periods, silkRoadRoutes } from '../data/heritageData.js'
import { archiveCategories as categories } from '../data/archiveData.js'

// 区域比宁夏范围宽，给低缩放级别的视口留出平移余量。
export const NINGXIA_BOUNDS = [[31.3, 99.5], [42.5, 113.8]]

const parseNumber = value => typeof value === 'string' && value.trim() && Number.isFinite(Number(value))
  ? Number(value) : null

const clampZoom = zoom => Math.min(15, Math.max(7, zoom))

// 点位链接以档案为准。只有不含 id 的链接才接受独立的坐标对。
export function resolveMapTarget(query, items) {
  const item = items.find(entry => String(entry.id) === query.id)
  if ('id' in query && !item) return null
  const lng = item?.lng ?? parseNumber(query.lng)
  const lat = item?.lat ?? parseNumber(query.lat)
  const [[south, west], [north, east]] = NINGXIA_BOUNDS
  if (lat == null || lng == null || lat < south || lat > north || lng < west || lng > east) return null
  const zoom = clampZoom(parseNumber(query.zoom) ?? 12)
  return { item, lng, lat, zoom }
}

const choices = {
  city: cities.slice(1),
  category: categories.slice(1),
  level: levels.slice(1),
  period: periods.slice(1),
  route: silkRoadRoutes.map(r => r.name)
}

export function readMapFilters(query, fallback = {}) {
  const explicit = ['id', 'lng', 'lat', 'q', ...Object.keys(choices)].some(key => key in query)
  const source = explicit ? query : fallback
  return Object.fromEntries(Object.entries(choices).map(([key, allowed]) =>
    [key, allowed.includes(source[key]) ? source[key] : '']
  ))
}

// 选择项目、地市或古道时保留历史。输入关键词和自动播放只更新当前记录。
export function syncMapQuery(router, route, state, replace = false) {
  const next = { ...route.query }
  const changed = []
  for (const [key, value] of Object.entries(state)) {
    const param = value ? String(value) : undefined
    if (route.query[key] === param) continue
    changed.push(key)
    if (param) next[key] = param
    else delete next[key]
  }
  // 切换或取消点位时清除上一视图。保留同一项目的缩放，但移除冗余坐标。
  if (changed.includes('id')) {
    delete next.lng
    delete next.lat
    delete next.zoom
  } else if ('lng' in next || 'lat' in next || 'zoom' in next) {
    const coordinateOnly = !next.id && resolveMapTarget(next, [])
    if (!coordinateOnly) {
      delete next.lng
      delete next.lat
    }
    const zoom = parseNumber(next.zoom)
    if (zoom == null || (!coordinateOnly && !next.id)) delete next.zoom
    else next.zoom = String(clampZoom(zoom))
    if (['lng', 'lat', 'zoom'].some(key => route.query[key] !== next[key])) changed.push('view')
  }
  if (!changed.length) return
  const push = !replace && changed.some(key => ['city', 'route', 'id'].includes(key))
  const location = { query: next, hash: route.hash }
  return push ? router.push(location) : router.replace(location)
}
