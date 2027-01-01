// 仅生成本地核对底稿，输出目录不会被 Vite 发布。
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { heritageData } from '../src/data/heritageData.js'
import { mediaRights } from '../src/data/archiveEvidence.js'
import { artifactFor } from '../src/data/artifactModels.js'
import { archiveMedia } from './media-policy.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const out = join(root, 'docs/acceptance')
const pending = '待核实'
const confirmation = '项目方在对话中确认自采及本站展示范围，文件版本见 scripts/archive-media.json'
const records = []
const assets = []
const evidenceRequests = []
const registered = new Set()

function csv(filename, rows, options) {
  const cell = value => {
    const text = String(value ?? pending)
    const safe = /^\s*[=+@-]/.test(text) ? "'" + text : text
    return '"' + safe.replaceAll('"', '""') + '"'
  }
  const keys = Object.keys(rows[0])
  const lines = [keys, ...rows.map(row => keys.map(key => row[key]))]
  const body = lines.map(row => row.map(cell).join(',')).join('\r\n')
  writeFileSync(join(out, filename), '\uFEFF' + body + '\r\n', options)
  console.log(filename, rows.length)
}

function register(file, type, purpose, author, source, rights, item, status = '站内展示') {
  if (registered.has(file)) throw new Error('重复登记 ' + file)
  registered.add(file)
  const entry = item && archiveMedia[file.slice('public'.length)]
  if (item && !entry) throw new Error('未登记的档案素材 ' + file)
  if (entry) {
    evidenceRequests.push({
      文件: file, 档案ID: item.id, 关联档案: item.name, 用途: purpose, SHA256: entry.sha256,
      原始出处或采集记录: confirmation, 作者或采集者: mediaRights.source, 授权方: '', 凭据编号或本地路径: '',
      公开展示范围: mediaRights.display, 再利用范围: mediaRights.reuse, 授权期限: '', 署名要求: '',
      涉及人物的展示许可: '涉及人物时另行核实', 核对人: '', 核对日期: '',
      备注: type === '3DGS' ? item.evidence.sceneNote : '人物身份及与技艺的关联需另行核实'
    })
  }
  assets.push({
    文件: file, 类型: type, 关联档案: item?.name ?? '无', 用途: purpose, 状态: status,
    作者或提供方: author, 来源或证据: source, 授权记录: rights,
    字节: entry?.bytes ?? statSync(join(root, file)).size, SHA256: entry?.sha256 ?? ''
  })
}

for (const item of heritageData) {
  const e = item.evidence
  if (!e.sources.length || item.level !== e.level) throw new Error('请复核条目 ' + item.name)
  if (artifactFor(item)) throw new Error('器物展示已启用，请先更新台账用途和署名')
  records.push({
    档案ID: item.id, 常用名: item.name, 正式名录名: e.officialName, 核验状态: e.status, 级别: e.level,
    批次: e.batch, 项目编号: e.number, 申报地区或单位: e.region, 代表性传承人举例: item.inheritor || pending,
    站内类别: item.category, 年代标签: item.period, 年代依据: e.periodBasis, 展示地市: item.city, 展示区县: item.county,
    经度: item.lng, 纬度: item.lat, 点位依据: e.locationBasis, 古道标签: item.routeRelation,
    线路说明: e.routeBasis, 图片署名: e.imageCredit, 模型署名: e.modelCredit, 场景关联: e.sceneNote || '无模型', 核验说明: e.notes,
    核对日期: e.checkedAt, 依据一: e.sources[0].title, 原文一: e.sources[0].url,
    依据二: e.sources[1]?.title ?? '', 原文二: e.sources[1]?.url ?? '',
    其余参考: e.sources.slice(2).map(s => s.title + ' ' + s.url).join(' / '),
    依据引用性质: e.sources.map(s => s.reuse ?? 'reference-only').join(' / ')
  })
  const images = [[item.coverImage, '封面'], [item.thumbImage, '缩略图'],
    ...item.gallery.map((url, index) => [url, '图集 ' + (index + 1)])]
  for (const [url, use] of images) {
    register('public' + url, '档案图片', use, mediaRights.source, confirmation, e.imageCredit, item)
  }
  for (const model of item.models ?? []) {
    const use = model.label + (model.kind === 'artifact' ? ' · 区域文化背景' : ' · 人物场景')
    register('public' + model.url, '3DGS', use, mediaRights.source, confirmation, model.credit || e.modelCredit, item)
  }
}

const models = 'public/models/polyhaven'
for (const folder of readdirSync(join(root, models), { withFileTypes: true })) {
  if (!folder.isDirectory()) continue
  const id = folder.name
  register(models + '/' + id + '/' + id + '.gltf', 'glTF 套件', '通用模型，含同目录缓冲与贴图',
    'Poly Haven，原作者待核实', 'https://polyhaven.com/a/' + id,
    '项目资产清单列 CC0 1.0，见 public/models/polyhaven/README.md', null, '未启用')
}

const terrainSource = 'https://registry.opendata.aws/terrain-tiles/'
for (const name of readdirSync(join(root, 'src/assets/basemaps')).sort()) {
  if (!name.endsWith('.webp')) continue
  const imagery = name.startsWith('ningxia-imagery')
  register('src/assets/basemaps/' + name, '二维底图', imagery ? '卫星影像裁切分图' : '高程晕渲与设色',
    imagery ? 'EOX IT Services GmbH' : 'Mapzen / USGS',
    imagery ? 'https://cloudless.eox.at/（含经修改的 Copernicus Sentinel 2016 数据）' : terrainSource,
    imagery ? '项目 README 列 CC BY 4.0，见 https://creativecommons.org/licenses/by/4.0/' : '原始高程数据许可待逐项核实')
}

const textures = {
  'nx_sat.webp': '卫星纹理', 'nx_disp.jpg': '地形置换', 'nx_normal.jpg': '法线贴图', 'nx_hillshade.png': '地形晕渲'
}
for (const [file, use] of Object.entries(textures)) {
  const satellite = file === 'nx_sat.webp'
  if (satellite) {
    // 卫星纹理：EOX Sentinel-2 cloudless 2016，CC BY 4.0，须保留署名
    register('src/assets/textures/' + file, '三维地形纹理', use, 'EOX IT Services GmbH',
      'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/GoogleMapsCompatible/{Z}/{y}/{x}.jpg（Contains modified Copernicus Sentinel data 2016）',
      'CC BY 4.0 · https://creativecommons.org/licenses/by/4.0/ ；本站已裁切、重采样并按轮廓遮罩',
      null, '站内发布 · 已授权')
  } else {
    register('src/assets/textures/' + file, '三维地形纹理', use, 'Mapzen / USGS',
      'scripts/build-ningxia-textures.mjs · ' + terrainSource,
      '衍生纹理展示及再利用许可待核实')
  }
}

// 行政边界：OpenStreetMap contributors，ODbL 1.0；由 relation 拼接为 GeoJSON
const osmAuthor = 'OpenStreetMap contributors'
const osmSource = 'scripts/fetch-osm-boundaries.mjs · https://www.openstreetmap.org/relation/3307138 等 relation'
const osmRights = 'ODbL 1.0 · https://www.openstreetmap.org/copyright'
for (const [file, purpose] of [
  ['src/assets/ningxia-cities.json', '三维大屏五地市行政边界渲染'],
  ['src/data/ningxia-cities.geo.json', '首页与 GIS 地图五地市行政边界渲染'],
  ['src/assets/ningxia-outline.json', '三维大屏与地形纹理的自治区轮廓'],
  ['src/data/ningxia-neighbors.geo.json', '三维大屏邻省参照层（裁剪到宁夏周边）']
]) {
  register(file, '行政边界', purpose, osmAuthor, osmSource,
    osmRights, null, '站内发布 · ODbL 1.0')
}

mkdirSync(out, { recursive: true })
if (evidenceRequests.length !== Object.keys(archiveMedia).length) throw new Error('素材清单与档案索引不一致')
csv('档案核验台账.csv', records)
csv('资产来源台账.csv', assets)
// 这是供核对人员填写的原始工作表，重复导出不得覆盖已填内容。
const form = '素材授权补证清单.csv'
if (!existsSync(join(out, form))) csv(form, evidenceRequests, { flag: 'wx' })
else console.log('已保留现有', form)
