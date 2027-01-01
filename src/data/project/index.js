// 项目统一数据层入口。
// 仅做汇总导出与统计计算，不在此处保存任何手工统计数字。
import { archiveData } from '../archiveData.js'
import { silkRoadRoutes } from '../heritageData.js'

export { projectMeta } from './projectMeta.js'
export { projectDeliverables } from './projectDeliverables.js'
export { projectPartners } from './projectPartners.js'
export { contact } from './contact.js'
export { dataSources, officialStatistics } from './dataSources.js'

const toSafeArray = (value) => (Array.isArray(value) ? value : [])
const readText = (value) => (typeof value === 'string' ? value.trim() : '')
const UNKNOWN = '未标注'

// 平台统计：由图文档案、地图点位及古道数据计算。
// 新增或删除记录后无需修改任何数字。
export const getProjectStats = () => {
  const records = toSafeArray(archiveData).filter((item) => item && typeof item === 'object')
  const byLevel = {}
  const byCity = {}
  const categorySet = new Set()

  records.forEach((item) => {
    const level = readText(item.level) || UNKNOWN
    const city = readText(item.city)
    const category = readText(item.category)

    byLevel[level] = (byLevel[level] || 0) + 1
    if (city) byCity[city] = (byCity[city] || 0) + 1
    if (category) categorySet.add(category)
  })

  // 地市分布只统计设有展示点的档案，按点位所在地分组。
  return {
    total: records.length,
    points: records.filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng)).length,
    cities: Object.keys(byCity).length,
    routes: toSafeArray(silkRoadRoutes).filter((route) => route && typeof route === 'object').length,
    categories: categorySet.size,
    byLevel,
    byCity
  }
}
