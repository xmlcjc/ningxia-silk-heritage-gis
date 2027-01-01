import { heritageData, cities, categories } from './heritageData.js'
import { heritageCatalogue } from './heritageCatalogue.js'
import { nationalProfiles } from './nationalProfiles.js'
import { archivePhotos } from './archivePhotos.js'
import { archiveGeo } from './archiveGeo.js'

// 21–43 号国家级档案按项目介绍推断示意点位，详见 archiveGeo.js。
const countyCities = { 泾源县: '固原市', 平罗县: '石嘴山市', 隆德县: '固原市', 同心县: '吴忠市' }
const newArchives = heritageCatalogue.flatMap(row => {
  if (row.level !== '国家级') return []
  const profile = nationalProfiles[row.id.slice('national-'.length)]
  if (!profile) return []
  const { serial, unit, people = [], periodBasis, sources: profileSources = [], ...article } = profile
  const { archiveId: id, level, region, number, batch, type, name, url } = row
  const shortRegion = region.replace(/^宁夏回族自治区/, '') || region
  const regionCity = cities.slice(1).find(label => shortRegion.startsWith(label)) || countyCities[shortRegion]
  const inheritor = people.map(([who]) => who).join('、')
  const category = row.category === '民俗' ? '传统民俗' : row.category
  const geo = archiveGeo[id] || {}
  const photos = archivePhotos[id].map((photo, index) => ({
    ...photo,
    src: `/heritage/${id}/${index ? String(index).padStart(2, '0') : 'cover'}.webp`
  }))
  const publishers = [...new Set(photos.map(photo => photo.publisher))]
  const evidence = {
    officialName: name, level, region, number, batch, type, unit, inheritor,
    badge: level, status: '国家级名录已核对', checkedAt: '2026-12-31',
    notes: `项目序号 ${serial}，${type}。由${unit}负责保护。`,
    periodBasis: periodBasis || '本条未标注年代。',
    locationBasis: geo.lat == null
      ? '按名录展示申报范围，未设置地图点位。'
      : `按项目介绍推断的示意位置（${geo.city}${geo.county}），位于${geo.county}行政边界范围内，不是传习地。`,
    modelCredit: article.assembly === 'house' ? '本站依据档案制作的固原三合院营造示意，未经实地测绘。' : '无模型',
    imageCredit: publishers.join('、') + ' · 逐图标注来源，授权待核实',
    sources: [
      { title: '中国非遗网 · ' + name, url },
      ...people.map(([who, page]) => ({
        title: '中国非遗网 · ' + who, url: 'https://www.ihchina.cn/ccr_detail/' + page + '.html'
      })),
      ...profileSources
    ]
  }
  return [{
    ...article, id, level, category, regionCity, region, shortRegion, inheritor, evidence,
    city: geo.city, county: geo.county, lng: geo.lng, lat: geo.lat, routeRelation: geo.routeRelation,
    coverImage: photos[0].src, thumbImage: `/heritage/${id}/thumb.webp`,
    photos, gallery: photos.slice(1).map(photo => photo.src), models: []
  }]
})

// 1–20 号档案沿用原有 JPG 路径，补上逐图图注与来源。
const legacyArchives = heritageData.map(item => {
  const list = archivePhotos[item.id]
  if (!list) return item
  const folder = String(item.id).padStart(2, '0')
  const photos = list.map((photo, index) => ({
    ...photo,
    src: `/heritage/${folder}/${index ? String(index).padStart(2, '0') + '.jpg' : 'cover.jpg'}`
  }))
  const publishers = [...new Set(photos.map(photo => photo.publisher))]
  return {
    ...item,
    photos,
    gallery: photos.slice(1).map(photo => photo.src),
    evidence: {
      ...item.evidence,
      imageCredit: publishers.join('、') + ' · 逐图标注来源，授权待核实'
    }
  }
})

export const archiveData = [...legacyArchives, ...newArchives]
// 地图、三维大屏、首页分布图与古道邻近分析共用 43 条全量口径；未标年代的条目归入“年代待核实”。
export const mapArchiveData = archiveData.map(item => ({
  ...item,
  period: item.period || '年代待核实'
}))
export const archiveCategories = [...new Set([...categories, ...archiveData.map(item => item.category)])]
export const archiveRegions = [...cities, '宁夏回族自治区']
export const regionLabel = item => item.shortRegion || [item.city, item.county].filter(Boolean).join(' · ')
