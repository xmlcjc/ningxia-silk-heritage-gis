import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import gisSubset from './vite.gis.js'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [vue(), gisSubset()],
  css: {
    preprocessorOptions: { scss: { api: 'modern-compiler' } }
  },
  build: {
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
          if (pkg === 'three') return 'vendor-three'
          if (pkg === 'echarts' || pkg === 'zrender') return 'vendor-echarts'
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
