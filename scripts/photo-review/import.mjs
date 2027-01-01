// 只在更新本地选图素材时运行。日常站点构建直接使用 public/heritage 下的成品。
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { archiveData } from '../../src/data/archiveData.js'
import sharp from 'sharp'

const root = new URL('../../', import.meta.url)
const files = new Map()
const keys = new Set()
for (const item of archiveData.filter(entry => entry.photos)) {
  for (const photo of item.photos) {
    if (keys.has(photo.key)) throw Error('重复照片 ' + photo.key)
    keys.add(photo.key)
    const input = await readFile(new URL('temp/real-photos/raw/' + photo.key + '.jpg', root))
    const resize = (size, quality, format = 'webp') => sharp(input).rotate()
      .resize(size, size, { fit: 'inside', withoutEnlargement: true })
      .toFormat(format, { quality }).toBuffer()
    if (typeof item.id === 'number' && item.id <= 20) {
      files.set(photo.src, await resize(1920, 84, 'jpeg'))
      if (photo.src === item.coverImage) files.set(item.thumbImage, await resize(640, 80, 'jpeg'))
    } else {
      files.set(photo.src, await resize(1920, 86))
      if (photo.src === item.coverImage) files.set(item.thumbImage, await resize(640, 79))
    }
  }
}
// 全部成功解码后再写入。封面和图集保留原始构图，卡片由 HeritageImage 适配。
for (const [url, bytes] of files) {
  const output = new URL('public' + url, root)
  await mkdir(new URL('.', output), { recursive: true })
  await writeFile(output, bytes)
}
console.log(`${keys.size} 张照片，${files.size - keys.size} 张列表缩略图`)
