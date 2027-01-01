<template>
  <article v-if="video && video.available" class="video-block" :class="{ 'video-block--extra': variant === 'extra' }">
    <div class="video-player" :class="{ 'is-portrait': isPortrait, 'is-pseudo-fullscreen': isPseudoFullscreen }">
      <video
        ref="player"
        class="video-player__el"
        :poster="video.poster"
        controls
        preload="metadata"
        playsinline
        :aria-label="`${video.title}（${platformLabel}）`"
        @loadedmetadata="onLoadedMetadata"
      >
        <source :src="video.video" type="video/mp4" />
        您的浏览器暂不支持 HTML5 视频播放，请
        <a :href="video.url" target="_blank" rel="noopener noreferrer">前往原平台观看</a>。
      </video>
      <button
        type="button"
        class="video-player__fs"
        :aria-label="isFullscreen ? '退出全屏' : '全屏播放'"
        :title="isFullscreen ? '退出全屏' : '全屏播放'"
        :aria-pressed="isFullscreen"
        @click="toggleFullscreen"
      >
        <svg v-if="!isFullscreen" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <path fill="currentColor" d="M4 9V4h5v2H6v3H4Zm11-5h5v5h-2V6h-3V4ZM4 15h2v3h3v2H4v-5Zm14 0h2v5h-5v-2h3v-3Z" />
        </svg>
        <svg v-else viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <path fill="currentColor" d="M9 4v5H4V7h3V4h2Zm6 0h2v3h3v2h-5V4ZM4 15h5v5H7v-3H4v-2Zm11 0h5v2h-3v3h-2v-5Z" />
        </svg>
        <span>{{ isFullscreen ? '退出全屏' : '全屏' }}</span>
      </button>
      <span class="video-player__duration">{{ durationText }}</span>
    </div>

    <div class="video-info">
      <div class="video-info__head">
        <span class="video-platform" :class="`is-${video.platform}`">{{ platformLabel }}</span>
        <span class="video-fact">{{ accountTypeLabel }}</span>
        <span class="video-fact">发布账号 · {{ video.author }}</span>
        <span class="video-fact">发布时间 · {{ video.publishedAt }}</span>
      </div>

      <h3 class="video-title">{{ video.title }}</h3>

      <div v-if="metricItems.length" class="video-metrics" aria-label="视频传播数据（抓取时快照）">
        <div v-for="item in metricItems" :key="item.key" class="video-metric">
          <span class="video-metric__value">{{ item.value }}</span>
          <span class="video-metric__label">{{ item.label }}</span>
        </div>
        <span class="video-metrics__note">数据抓取于 2027-01-01</span>
      </div>

      <p class="video-note">{{ video.spreadNote }}</p>

      <div class="video-tags" aria-label="传播特征标签">
        <span v-for="tag in video.tags" :key="tag" class="video-tag">{{ tag }}</span>
      </div>

      <div class="video-foot">
        <a class="video-source" :href="video.url" target="_blank" rel="noopener noreferrer">
          查看原视频页面
          <span aria-hidden="true">↗</span>
        </a>
        <p class="video-rights">
          版权归原作者及发布平台所有；本站仅作文化传播展示与教学研究，授权待核实。视频已转码为 720p 网页播放版。
        </p>
      </div>
    </div>
  </article>

  <div v-else class="video-missing">
    <div class="video-missing__icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="30" height="30">
        <path fill="currentColor" d="M4 6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3.5l4-2.2v9.4l-4-2.2V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6Zm2 0v12h8V6H6Zm10 4.3v3.4l2 1.1v-5.6l-2 1.1Z" />
      </svg>
    </div>
    <div>
      <h3 class="video-missing__title">暂未找到可核验视频</h3>
      <p class="video-missing__text">{{ video?.missingNote || '暂未找到与该非遗项目直接对应、来源可核验的公开视频。' }}</p>
      <p class="video-rights">检索平台：抖音 · 哔哩哔哩 ｜ 检索时间：2027-01-01 ｜ 后续如找到直接相关视频将补充收录。</p>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { videoPlatforms, videoAccountTypes } from '../data/archiveVideos'

const props = defineProps({
  video: { type: Object, default: null },
  variant: { type: String, default: 'main' }
})

const player = ref(null)
const isPortrait = ref(false)
const isPseudoFullscreen = ref(false)
let bodyOverflowBefore = ''

const isFullscreen = computed(() => isPseudoFullscreen.value)

const enterPseudoFullscreen = () => {
  if (!player.value) return
  bodyOverflowBefore = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  isPseudoFullscreen.value = true
  window.addEventListener('keydown', onFsKeydown)
}

const exitPseudoFullscreen = () => {
  if (!isPseudoFullscreen.value) return
  isPseudoFullscreen.value = false
  window.removeEventListener('keydown', onFsKeydown)
  document.body.style.overflow = bodyOverflowBefore || ''
}

const onFsKeydown = (event) => {
  if (event.key === 'Escape' && isPseudoFullscreen.value) {
    event.preventDefault()
    exitPseudoFullscreen()
  }
}

// 统一使用页面内全屏层，不依赖原生 Fullscreen API 与各浏览器内置控件，
// 避免在嵌入式浏览器、手机 WebView 中出现“有的能全屏、有的不能”的差异。
const toggleFullscreen = () => {
  if (isPseudoFullscreen.value) exitPseudoFullscreen()
  else enterPseudoFullscreen()
}

onBeforeUnmount(() => {
  if (isPseudoFullscreen.value) exitPseudoFullscreen()
})

const platformLabel = computed(() => videoPlatforms[props.video?.platform]?.label || '视频平台')
const accountTypeLabel = computed(() => videoAccountTypes[props.video?.accountType] || '创作者')

const formatCount = (value) => {
  if (!Number.isFinite(value)) return '—'
  if (value >= 100000000) return `${(value / 100000000).toFixed(1).replace(/\.0$/, '')}亿`
  if (value >= 10000) return `${(value / 10000).toFixed(1).replace(/\.0$/, '')}万`
  return value.toLocaleString('zh-CN')
}

const formatDuration = (seconds) => {
  const total = Math.max(0, Math.round(seconds || 0))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

const durationText = computed(() => formatDuration(props.video?.duration))

const METRIC_LABELS = [
  ['views', '播放'],
  ['likes', '点赞'],
  ['comments', '评论'],
  ['collects', '收藏'],
  ['shares', '分享'],
  ['coins', '投币']
]

const metricItems = computed(() => {
  const m = props.video?.metrics || {}
  return METRIC_LABELS
    .filter(([key]) => Number.isFinite(m[key]))
    .map(([key, label]) => ({ key, label, value: formatCount(m[key]) }))
})

const onLoadedMetadata = (event) => {
  const el = event.target
  if (el?.videoWidth && el?.videoHeight) isPortrait.value = el.videoHeight > el.videoWidth
}
</script>

<style lang="scss" scoped>
.video-block {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  gap: var(--space-6);
  padding: var(--space-4);
  background: var(--color-paper);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-card);

  @media (max-width: 900px) {
    grid-template-columns: minmax(0, 1fr);
  }

  &--extra {
    grid-template-columns: minmax(0, 0.82fr) minmax(0, 1.18fr);
    background: var(--color-background);

    .video-player.is-portrait {
      max-width: 300px;
    }

    .video-title {
      font-size: 1.05rem;
    }

    .video-rights {
      display: none;
    }

    @media (max-width: 900px) {
      grid-template-columns: minmax(0, 1fr);
    }
  }
}

.video-player {
  position: relative;
  align-self: start;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: #1b130d;
  border-radius: var(--radius-control);
  overflow: hidden;
  box-shadow: var(--shadow-sm);

  &.is-portrait {
    aspect-ratio: 3 / 4;
    max-width: 380px;
    margin-inline: auto;
  }

  &__el {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
    background: #1b130d;

    // 隐藏各浏览器内置的全屏按钮，统一使用右上角自定义全屏按钮，
    // 避免原生按钮在部分浏览器/WebView 中无效或缺失。
    &::-webkit-media-controls-fullscreen-button {
      display: none !important;
    }
  }

  &.is-pseudo-fullscreen {
    position: fixed;
    inset: 0;
    z-index: 4000;
    width: 100vw;
    height: 100vh;
    height: 100dvh;
    max-width: none;
    margin: 0;
    aspect-ratio: auto;
    border-radius: 0;
    box-shadow: none;
    background: #000;

    .video-player__el {
      width: 100%;
      height: 100%;
    }

    .video-player__duration {
      display: none;
    }

    .video-player__fs {
      top: 12px;
      left: 12px;
      right: auto;
      height: 40px;
      padding: 0 14px;
      font-size: var(--text-caption);
      background: rgba(0, 0, 0, 0.72);
    }
  }

  &__fs {
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 5;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 32px;
    padding: 0 10px;
    border: 1px solid rgba(255, 255, 255, 0.24);
    border-radius: var(--radius-pill);
    background: rgba(27, 19, 13, 0.62);
    color: #fff;
    font-family: var(--font-ui);
    font-size: var(--text-label);
    line-height: 1;
    cursor: pointer;
    backdrop-filter: blur(4px);
    transition: background-color 0.2s var(--ease-out, ease), border-color 0.2s ease;

    &:hover {
      background: rgba(27, 19, 13, 0.88);
      border-color: var(--color-gold-refined-line);
    }

    &:focus-visible {
      outline: 2px solid var(--color-secondary);
      outline-offset: 2px;
    }
  }

  &__duration {
    position: absolute;
    left: 10px;
    top: 10px;
    padding: 2px 8px;
    border-radius: var(--radius-sm);
    background: rgba(27, 19, 13, 0.72);
    color: #fff;
    font-family: var(--font-en);
    font-size: var(--text-label);
    letter-spacing: 0.04em;
    pointer-events: none;
  }
}

.video-info {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-width: 0;
}

.video-info__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.video-platform {
  display: inline-flex;
  align-items: center;
  padding: 3px 9px;
  border-radius: var(--radius-sm);
  background: var(--color-primary-soft);
  color: var(--color-primary-dark);
  font-size: var(--text-label);
  letter-spacing: 0.04em;

  &.is-douyin {
    background: rgba(22, 24, 35, 0.08);
    color: #161823;
  }

  &.is-bilibili {
    background: rgba(0, 174, 236, 0.12);
    color: #006b91;
  }
}

.video-fact {
  font-size: var(--text-label);
  color: var(--color-text-muted);
}

.video-title {
  margin: 0;
  font-family: var(--font-sub);
  font-size: 1.2rem;
  font-weight: 400;
  line-height: 1.55;
  color: var(--color-text);
}

.video-metrics {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--space-2) var(--space-4);
  padding: var(--space-3) var(--space-4);
  background: var(--color-background);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-control);
}

.video-metric {
  display: flex;
  flex-direction: column;
  gap: 2px;

  &__value {
    font-family: var(--font-en);
    font-size: 1.05rem;
    font-weight: 600;
    color: var(--color-primary-dark);
  }

  &__label {
    font-size: var(--text-label);
    color: var(--color-text-muted);
  }
}

.video-metrics__note {
  margin-left: auto;
  font-size: var(--text-label);
  color: var(--color-text-muted);
}

.video-note {
  margin: 0;
  font-size: var(--text-body-sm);
  line-height: 1.85;
  color: var(--color-text-medium);
}

.video-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.video-tag {
  padding: 2px 9px;
  border: 1px solid var(--color-gold-refined-line);
  border-radius: var(--radius-pill);
  font-size: var(--text-label);
  color: var(--color-primary);
  background: var(--color-gold-refined-soft);
}

.video-foot {
  margin-top: auto;
  padding-top: var(--space-3);
  border-top: 1px dashed var(--color-border-light);
}

.video-source {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-height: 32px;
  font-size: var(--text-body-sm);
  color: var(--color-primary);
  border-bottom: 1px solid var(--color-gold-refined-line);

  &:hover {
    color: var(--color-primary-hover);
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }
}

.video-rights {
  margin: var(--space-2) 0 0;
  font-size: var(--text-label);
  line-height: 1.7;
  color: var(--color-text-muted);
}

.video-missing {
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
  padding: var(--space-4);
  background: var(--color-paper);
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-card);

  &__icon {
    flex: none;
    display: grid;
    place-items: center;
    width: 52px;
    height: 52px;
    border-radius: 50%;
    background: var(--color-primary-soft);
    color: var(--color-primary);
  }

  &__title {
    margin: 0 0 var(--space-2);
    font-family: var(--font-sub);
    font-size: 1.1rem;
    font-weight: 400;
    color: var(--color-text);
  }

  &__text {
    margin: 0;
    font-size: var(--text-body-sm);
    line-height: 1.85;
    color: var(--color-text-medium);
  }
}

@media (max-width: 640px) {
  .video-block {
    padding: var(--space-3);
  }

  .video-player.is-portrait {
    max-width: 300px;
  }

  .video-player__fs {
    height: 40px;
    padding: 0 12px;
    font-size: var(--text-caption);
  }

  .video-metrics__note {
    margin-left: 0;
    width: 100%;
  }
}
</style>
