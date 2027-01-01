import {syncCaveViewer} from './bundle.mjs'

if(process.argv.includes('--render')||process.argv.includes('--film'))await import('./render.mjs')
await syncCaveViewer()
