import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
export const withheld = JSON.parse(readFileSync(join(root, 'scripts/withheld-media.json'), 'utf8'))
const hashes = new Set(Object.values(withheld).map(entry => entry.sha256))
const digest = data => createHash('sha256').update(data).digest('hex')

// 新克隆无需原件。演示版只允许载入清单对应的本地文件。
export function localMediaReady(required = false) {
  for (const [url, entry] of Object.entries(withheld)) {
    const file = join(root, 'public', url)
    if (!existsSync(file) || statSync(file).size !== entry.bytes || digest(readFileSync(file)) !== entry.sha256) {
      if (required) throw new Error('本地演示素材缺失或与登记版本不符：' + url + '。公开版请运行 npm run build。')
      return false
    }
  }
  return true
}

// 用登记的校验值检查改名副本，干净克隆中也能检查。公开脚本不能带有原件地址。
export function verifyPublicBuild(dir) {
  if (!existsSync(join(dir, 'index.html'))) throw new Error('未找到公开构建入口')
  const paths = new Set(Object.keys(withheld))
  function inspect(folder) {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const file = join(folder, entry.name)
      const name = relative(dir, file).replaceAll('\\', '/')
      if (entry.isSymbolicLink() || /^(?:heritage|models|viewer|private-media)(?:\/|$)|^viewer-embed\.html$|\.sog$/i.test(name)) {
        throw new Error('公开包包含本地专用文件：' + name)
      }
      if (entry.isDirectory()) {
        inspect(file)
        continue
      }
      const bytes = readFileSync(file)
      if (hashes.has(digest(bytes))) throw new Error('公开包包含待核素材副本：' + name)
      if (/\.(?:js|css|html|json|map)$/i.test(name)) {
        const text = bytes.toString('utf8')
        for (const url of paths) {
          if (text.includes(url)) throw new Error('公开包引用了待核素材：' + name + ' → ' + url)
        }
      }
    }
  }
  inspect(dir)
}
