import { defineConfig } from 'vite'
import { cpSync } from 'node:fs'
import { resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'
import geoLayers from './vite.geo.js'
import gisSubset from './vite.gis.js'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue(), gisSubset(), geoLayers(), {
    name: 'copy-active-public-assets',
    apply: 'build',
    writeBundle({ dir }) {
      // 保留未启用的器物源文件供台账核对，构建时只复制在用资源。
      const publicDir = fileURLToPath(new URL('./public', import.meta.url))
      const inactive = resolve(publicDir, 'models/polyhaven')
      cpSync(publicDir, dir, { recursive: true, filter: src => resolve(src) !== inactive })
    }
  }],
  css: {
    preprocessorOptions: { scss: { api: 'modern-compiler' } }
  },
  build: {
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
})
