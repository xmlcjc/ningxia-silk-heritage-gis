// 图标尺寸在屏幕上固定，按实际命中框分组，保留每组第一个项目的原始坐标。
// 只跟仍在地图上显示的锚点比较，避免串联重叠把相隔很远的项目归入一组。
export function groupMapMarkers(items, boundsFor) {
  const groups = []
  for (const item of items) {
    const box = boundsFor(item)
    const target = groups.find(({ bounds }) =>
      box.left < bounds.right && box.right > bounds.left &&
      box.top < bounds.bottom && box.bottom > bounds.top
    )
    if (target) target.items.push(item)
    else groups.push({ bounds: box, items: [item] })
  }
  return groups.map(group => group.items)
}
