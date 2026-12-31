import { distanceToLineKm } from './distanceToLineKm.js'

// 灵州道含多条支线，分开投影，避免把上一段末点与下一段起点连成虚构线段。
export function routeDistances(item, routes) {
  const point = [item.lng, item.lat]
  const distances = routes.map(route => {
    const lines = route.segments ?? [route.coordinates]
    return { name: route.name, km: Math.min(...lines.map(line => distanceToLineKm(point, line))) }
  }).sort((a, b) => a.km - b.km)
  const nearest = distances[0]
  const tagged = distances.find(d => d.name === item.routeRelation)
  return { item, distances, nearest, tagged }
}

// 用未舍入的点线距离判断是否落在缓冲区内，边界计入。
export function analyzeBuffer(samples, routeName, radiusKm) {
  return samples.map(sample => {
    const { km } = sample.distances.find(d => d.name === routeName)
    return { ...sample, km, inside: km <= radiusKm }
  }).sort((a, b) => a.km - b.km)
}
