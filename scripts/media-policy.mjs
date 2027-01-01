import { createHash } from 'node:crypto'
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
export const archiveMedia = JSON.parse(readFileSync(join(root, 'scripts/archive-media.json'), 'utf8'))
export const viewerFiles = [
  'viewer-embed.html', 'viewer/index.html', 'viewer/index.js', 'viewer/index.css', 'viewer/settings.json',
  'models/helanyan.settings.json', 'models/huihuaer-a.settings.json', 'models/huihuaer-b.settings.json'
]
const hashes = new Set(Object.values(archiveMedia).map(entry => entry.sha256))
const digest = data => createHash('sha256').update(data).digest('hex')

// 源码仓库不分发原件。全部缺席时可构建题签版，缺件或被替换时阻止误发布。
export function localMediaReady(required = false, dir = join(root, 'public')) {
  if (!required && !Object.keys(archiveMedia).some(url => existsSync(join(dir, url)))) return false
  for (const [url, entry] of Object.entries(archiveMedia)) {
    const file = join(dir, url)
    const stat = lstatSync(file, { throwIfNoEntry: false })
    if (!stat?.isFile() || stat.size !== entry.bytes || digest(readFileSync(file)) !== entry.sha256) {
      throw new Error('档案素材缺失或与登记版本不符：' + url)
    }
  }
  return true
}

// 许可仅覆盖清单中的版本。查看器和相机配置也只按明确的文件名发布。
export function verifyPublicBuild(dir, withMedia = localMediaReady()) {
  if (!existsSync(join(dir, 'index.html'))) throw new Error('未找到公开构建入口')
  const required = new Set(withMedia ? [...Object.keys(archiveMedia).map(url => url.slice(1)), ...viewerFiles] : [])
  function inspect(folder) {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const file = join(folder, entry.name)
      const name = relative(dir, file).replaceAll('\\', '/')
      if (entry.isSymbolicLink() || /(^|\/)private-media(\/|$)|\.csv$/i.test(name)) {
        throw new Error('公开包包含本地专用文件：' + name)
      }
      if (entry.isDirectory()) {
        inspect(file)
        continue
      }
      const expected = required.delete(name)
      if (!expected && /^(?:heritage|models|viewer)(?:\/|$)|^viewer-embed\.html$|\.sog$/i.test(name)) {
        throw new Error('公开包包含未登记素材：' + name)
      }
      const bytes = readFileSync(file)
      const hash = digest(bytes)
      const asset = archiveMedia['/' + name]
      if (asset) {
        if (hash !== asset.sha256 || bytes.length !== asset.bytes) throw new Error('公开包素材校验失败：' + name)
      } else if (hashes.has(hash)) throw new Error('公开包包含改名素材副本：' + name)
      if (!withMedia && /\.(?:js|css|html|json|map)$/i.test(name)) {
        const text = bytes.toString('utf8')
        for (const url of Object.keys(archiveMedia)) {
          if (text.includes(url)) throw new Error('题签版引用了档案素材：' + name + ' → ' + url)
        }
      }
    }
  }
  inspect(dir)
  if (required.size) throw new Error('公开包缺少文件：' + [...required].join('、'))
  return withMedia
}
