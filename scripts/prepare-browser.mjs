import { build } from 'vite'
import { localMediaReady, verifyPublicBuild } from './media-policy.mjs'

verifyPublicBuild('dist')
if (localMediaReady()) {
  await import('./sync-viewer.mjs')
  await build({ mode: 'demo' })
} else {
  console.log('本机没有完整且匹配的待核素材，使用公开包回归，跳过本地图集与模型加载。')
}
