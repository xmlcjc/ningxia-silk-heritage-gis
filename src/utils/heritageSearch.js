const normalize = value => value.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase()

// 全站搜索和档案列表共享检索字段，结果上限由展示组件决定。
export function searchHeritage(items, keyword) {
  const query = normalize(keyword)
  if (!query) return items
  return items.filter(item => normalize([
    item.name, item.category, item.city, item.county, item.level, item.period,
    item.intro, item.evidence?.officialName, item.inheritor, item.evidence?.badge,
    item.regionCity, item.region, item.batch, item.number, item.type,
    item.evidence?.number, item.evidence?.batch, item.evidence?.unit, ...(item.tags || [])
  ].filter(Boolean).join(' ')).includes(query))
}
