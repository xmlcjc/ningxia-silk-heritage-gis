import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { encodeGeo } from './src/utils/geoPolyline.js'

const files = new Map([
  ['virtual:geo-cities', './src/data/ningxia-cities.geo.json'],
  ['virtual:geo-outline', './src/assets/ningxia-outline.json'],
  ['virtual:geo-river', './src/data/yellow-river.geo.json']
])

// 仅在打包边界时编码。数据源、GIS 校验和纹理生成脚本继续读原始 GeoJSON。
export default function geoLayers() {
  return {
    name: 'geo-layers',
    resolveId(id) {
      if (files.has(id)) return '\0' + id
    },
    load(id) {
      if (!id.startsWith('\0')) return
      const file = files.get(id.slice(1))
      if (!file) return
      const path = fileURLToPath(new URL(file, import.meta.url))
      this.addWatchFile(path)
      const data = encodeGeo(JSON.parse(readFileSync(path, 'utf8')))
      return `import { decodeGeo } from '/src/utils/geoPolyline.js'
        export default decodeGeo(${JSON.stringify(data)})`
    }
  }
}
