// 本站展示与台账共用的索引，文件版本见 scripts/archive-media.json。
const gallerySizes = {
  1: 5, 2: 4, 3: 5, 4: 4, 5: 4, 6: 4, 7: 4, 8: 4, 9: 4, 10: 4,
  11: 4, 12: 4, 13: 4, 14: 5, 15: 4, 16: 5, 17: 4, 18: 5, 19: 4, 20: 4
}

const models = {
  1: [{ label: '山野人物 · 关联待核实', url: '/models/helanyan.sog' }],
  2: [
    { label: '人物场景一 · 关联待核实', url: '/models/huihuaer-a.sog' },
    { label: '人物场景二 · 关联待核实', url: '/models/huihuaer-b.sog' }
  ],
  20: [
    { label: '李元昊', url: '/models/liyuanhao.sog', kind: 'artifact', autoframe: true },
    { label: '郭守敬', url: '/models/guoshoujing.sog', kind: 'artifact', autoframe: true }
  ]
}

const pad = n => String(n).padStart(2, '0')

export function localRecord(record) {
  const dir = '/heritage/' + pad(record.id) + '/'
  const coverImage = dir + 'cover.jpg'
  const gallery = Array.from({ length: gallerySizes[record.id] }, (_, i) => dir + pad(i + 1) + '.jpg')
  const scans = models[record.id]?.map(model => ({
    ...model, type: 'gsplat', poster: coverImage, credit: record.evidence.modelCredit
  }))
  return { ...record, coverImage, thumbImage: dir + 'thumb.jpg', gallery, models: scans }
}
