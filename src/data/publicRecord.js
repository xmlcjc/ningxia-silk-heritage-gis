// 现有档案照片和模型全部待核。公开版用项目编号和首字作为档案题签。
export function publicRecord(record) {
  const first = record.name.match(/[\u3400-\u9fff]/u)?.[0] ?? '档'
  const number = String(record.id).padStart(2, '0')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" width="640" height="480">
    <rect width="640" height="480" fill="#efe3ce"/>
    <path d="M0 360 Q170 218 326 363 T660 320 V480 H0Z" fill="#dfc8a2"/>
    <path d="M0 330 Q205 480 374 340 T660 374 V480 H0Z" fill="#bd9a67" opacity=".38"/>
    <g text-anchor="middle" font-family="serif" fill="#703d29">
      <text x="320" y="283" font-size="190">${first}</text>
      <text x="320" y="351" font-size="25" letter-spacing="5">档案 · ${number}</text>
    </g>
  </svg>`
  const label = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  return { ...record, coverImage: label, thumbImage: label, gallery: [], models: [], mediaWithheld: true }
}
