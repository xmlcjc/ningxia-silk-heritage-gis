import { defineConfig } from 'vite'
import { cpSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'
import geoLayers from './vite.geo.js'
import gisSubset from './vite.gis.js'
import { archiveMedia, localMediaReady, verifyPublicBuild, viewerFiles } from './scripts/media-policy.mjs'
import { fileURLToPath, URL } from 'node:url'

const root = fileURLToPath(new URL('./', import.meta.url))
const publicDir = join(root, 'public')
const demoDir = join(root, 'temp/demo-dist')

function publicAssets(demo, withMedia) {
  return {
    name: 'copy-approved-public-assets',
    apply: 'build',
    configResolved(config) {
      if (demo && resolve(config.root, config.build.outDir) !== demoDir) throw new Error('本地演示仅可写入 temp/demo-dist')
      if (!withMedia) config.logger.warn('未提供档案素材，构建题签版。本站完整发布需提供登记的图片与模型。')
    },
    writeBundle({ dir }) {
      const copy = name => cpSync(join(publicDir, name), join(dir, name), { recursive: true })
      for (const name of ['logo.svg', 'logo-gold.svg', 'robots.txt', 'sitemap.xml']) copy(name)
      for (const font of readdirSync(join(publicDir, 'fonts'))) {
        if (font.endsWith('.woff2')) copy('fonts/' + font)
      }
      if (withMedia) {
        for (const url of Object.keys(archiveMedia)) copy(url.slice(1))
        for (const name of viewerFiles) copy(name)
      }
      verifyPublicBuild(dir, withMedia)
    }
  }
}

export default defineConfig(({ mode, isPreview }) => {
  const withMedia = !isPreview && localMediaReady(mode === 'demo')
  return {
    plugins: [vue(), gisSubset(), geoLayers(), publicAssets(mode === 'demo', withMedia)],
    define: {
      __ARCHIVE_MEDIA__: withMedia
    },
    css: {
      preprocessorOptions: { scss: { api: 'modern-compiler' } }
    },
    build: {
      outDir: mode === 'demo' ? demoDir : 'dist',
      copyPublicDir: false,
      rollupOptions: {
        output: {
          manualChunks(id) {
            const norm = id.replace(/\\/g, '/')
            const marker = 'node_modules/'
            const index = norm.lastIndexOf(marker)
            if (index === -1) return
            const parts = norm.slice(index + marker.length).split('/')
            if (!parts[0] || parts[0].startsWith('.')) return
            const pkg = parts[0].startsWith('@') ? parts.slice(0, 2).join('/') : parts[0]
            // 将渲染器和基础类分包。扩展随各自的使用页面加载（如 GLTFLoader）。
            if (pkg === 'three' && parts[1] === 'build') {
              return norm.endsWith('/three.core.js') ? 'vendor-three-core' : 'vendor-three'
            }
            if (pkg === 'zrender') return 'vendor-zrender'
            if (pkg === 'echarts') return 'vendor-echarts'
            if (pkg === 'vue' || pkg.startsWith('@vue/')) return 'vendor-vue'
          }
        }
      }
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url))
      }
    },
    server: {
      port: 3000,
      open: true
    }
  }
})
