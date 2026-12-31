import { categories, cities, levels, periods, silkRoadRoutes } from '../data/heritageData.js'

const choices = {
  city: cities.slice(1),
  category: categories.slice(1),
  level: levels.slice(1),
  period: periods.slice(1),
  route: silkRoadRoutes.map(r => r.name)
}

export function readMapFilters(query, fallback = {}) {
  const explicit = ['id', 'lng', 'q', ...Object.keys(choices)].some(key => key in query)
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
  if (!changed.length) return
  if (changed.includes('id') && route.query.id) {
    delete next.lng
    delete next.lat
    delete next.zoom
  }
  const push = !replace && changed.some(key => ['city', 'route', 'id'].includes(key))
  const location = { query: next, hash: route.hash }
  return push ? router.push(location) : router.replace(location)
}
