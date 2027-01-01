// node scripts/photo-review/build.mjs
// 基于原始照片和改版前的插画生成离线选图页，页面本身不进入站点构建。
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import vue from '@vitejs/plugin-vue'
import sharp from 'sharp'
import { archiveData } from '../../src/data/archiveData.js'
import { reasons } from './candidates.js'

const root = new URL('../../', import.meta.url)
const local = path => new URL(path, root)
const dataURL = (bytes, mime) => 'data:' + mime + ';base64,' + bytes.toString('base64')

async function resize(file, size) {
  const { data, info } = await sharp(fileURLToPath(local(file)))
    .rotate().resize(size, size, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 85 }).toBuffer({ resolveWithObject: true })
  return { image: dataURL(data, 'image/webp'), previewWidth: info.width, previewHeight: info.height }
}

const projects = []
for (const item of archiveData.filter(item => item.photos && item.id >= 21)) {
  const { id, name, category, shortRegion, regionCity, evidence, photos } = item
  const reason = reasons[id]
  const region = regionCity && !shortRegion.startsWith(regionCity) ? regionCity + shortRegion : shortRegion
  const choices = []
  for (const { key, title, publisher, credit } of photos) {
    const path = 'temp/real-photos/raw/' + key
    const { source, photo, w, h } = JSON.parse(await readFile(local(path + '.json'), 'utf8'))
    if (![source, photo].every(url => /^https?:\/\//.test(url))) throw Error('缺少来源 ' + key)
    choices.push({
      key, title, publisher: publisher === '《宁夏非物质文化遗产名录》' ? '宁夏非遗名录' : publisher,
      credit, source, photo, w, h,
      letter: String.fromCharCode(65 + choices.length),
      ...await resize(path + '.jpg', 1500)
    })
  }
  projects.push({
    id, name, region, category, reason, choices, official: evidence.sources[0].url,
    locality: shortRegion === '宁夏回族自治区' ? '宁夏' : shortRegion.replace(/^.+市(?=.+县$)/, ''),
    cover: (await resize('temp/real-photos/illustrations/' + id + '/cover.webp', 940)).image
  })
}

const bundle = await build({
  configFile: false, publicDir: false, plugins: [vue()],
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    write: false, minify: 'esbuild',
    lib: {
      entry: fileURLToPath(new URL('./main.js', import.meta.url)),
      formats: ['iife'], name: 'Review'
    }
  }
})
const output = [bundle].flat().flatMap(result => result.output)
const js = output.find(file => file.type === 'chunk').code
const css = output.find(file => file.fileName.endsWith('.css')).source
const mark = await readFile(local('public/logo.svg'), 'utf8')
const logo = dataURL(await sharp(Buffer.from(mark.replaceAll('#000000', '#803825')))
  .resize(146).png().toBuffer(), 'image/png')
const font = dataURL(await readFile(local('public/fonts/mashanzheng-primary.woff2')), 'font/woff2')
const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <meta name="referrer" content="no-referrer">
  <title>项目封面选图 · 宁夏丝路非遗地理志</title>
  <link rel="icon" href="${logo}">
  <style>@font-face{font-family:Brush;src:url("${font}") format("woff2")}${css}</style>
</head>
<body>
  <div id="app"></div>
  <script id="catalogue" type="application/json">${JSON.stringify({ projects, logo }).replaceAll('<', '\\u003c')}</script>
  <script>${js.replace(/<\/script/gi, '<\\/script')}</script>
</body>
</html>`
const dest = local('temp/非遗项目选图.html')
await writeFile(dest, html)
console.log(fileURLToPath(dest), projects.length, '项', projects.flatMap(p => p.choices).length,
  '张照片', (Buffer.byteLength(html) / 1048576).toFixed(1), 'MiB')
