<template>
  <div v-if="overlayHeight" :style="{ height: overlayHeight + 'px' }" aria-hidden="true"></div>
  <div ref="shell" class="assembly-shell" :class="{ 'is-expanded': expanded }">
    <div class="assembly-heading">
      <slot />
      <button class="assembly-expand" type="button" :aria-pressed="expanded" @click="expand">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path :d="expanded ? 'M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6' : 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6'" />
        </svg>
        {{ expanded ? '退出全屏' : '全屏查看' }}
      </button>
    </div>
    <div class="assembly-window">
      <img v-if="!loaded" :src="base + model.poster" loading="lazy" :alt="model.alt">
      <iframe
        v-if="nearby && !failed"
        :src="base + 'index.html?embed=1'"
        :title="model.title"
        :class="{ ready: loaded }"
        @load="checkFrame"
        @error="failed = true"
      ></iframe>
      <a v-if="failed && model.id === 'brick'" class="assembly-backup" :href="base + 'wall.webp'" target="_blank" rel="noopener">查看影壁砖雕</a>
      <a v-else-if="failed && model.id === 'puppet'" class="assembly-backup" :href="base + model.poster" target="_blank" rel="noopener">查看影偶全貌</a>
      <a v-else-if="failed && model.id === 'raft'" class="assembly-backup" href="/viewer/raft/preview.mp4" target="_blank" rel="noopener">观看装配与入河视频</a>
      <a v-else-if="failed && model.id === 'cave'" class="assembly-backup" :href="base + 'section.webp'" target="_blank" rel="noopener">查看窑洞纵剖图</a>
      <a v-else-if="failed" class="assembly-backup" :href="base + 'yard.webp'" target="_blank" rel="noopener">查看三合院全貌</a>
    </div>
    <p class="assembly-note">{{ model.note }}</p>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'

const props = defineProps({ model: { type: Object, required: true } })
const base = '/viewer/' + props.model.id + '/'
const shell = ref(null)
const nearby = ref(false)
const loaded = ref(false)
const failed = ref(false)
const expanded = ref(false)
const overlayHeight = ref(0)
let originalOverflow
let observer

function checkFrame(event) {
  const doc = event.target.contentDocument
  if (!doc?.querySelector('#stage') || (props.model.id === 'house' && !doc.querySelector('nav button'))) {
    failed.value = true
    return
  }
  loaded.value = true
  doc.addEventListener('keydown', onEscape)
}

function syncFullscreen() {
  expanded.value = !!overlayHeight.value || document.fullscreenElement === shell.value
}

function exitOverlay() {
  if (!overlayHeight.value) return
  document.body.style.overflow = originalOverflow
  overlayHeight.value = 0
  expanded.value = false
}

function onEscape(event) {
  if (event.key === 'Escape') exitOverlay()
}

async function expand() {
  if (overlayHeight.value) return exitOverlay()
  if (document.fullscreenElement === shell.value) return document.exitFullscreen()
  if (document.fullscreenEnabled) {
    try {
      await shell.value.requestFullscreen()
      return
    } catch {
      // Some embedded browsers advertise fullscreen but reject the request.
    }
  }
  // Keep the original iframe mounted, including its camera and playback state.
  if (!shell.value) return
  overlayHeight.value = shell.value.offsetHeight
  originalOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  expanded.value = true
}

onMounted(() => {
  document.addEventListener('fullscreenchange', syncFullscreen)
  document.addEventListener('keydown', onEscape)
  if (!('IntersectionObserver' in window)) {
    nearby.value = true
    return
  }
  observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      nearby.value = true
      observer.disconnect()
    }
  }, { rootMargin: '280px 0px' })
  observer.observe(shell.value)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  exitOverlay()
  document.removeEventListener('keydown', onEscape)
  shell.value?.querySelector('iframe')?.contentDocument?.removeEventListener('keydown', onEscape)
  document.removeEventListener('fullscreenchange', syncFullscreen)
})
</script>

<style scoped lang="scss">
.assembly-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: var(--space-4);
  :slotted(h2) { margin: 0; }
}
.assembly-expand {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 0 8px 8px;
  background: transparent;
  border: 0;
  color: var(--color-primary);
  font-size: var(--text-body-sm);
  cursor: pointer;
  white-space: nowrap;
  svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 1.7; }
  &:hover { color: var(--color-primary-dark); text-decoration: underline; text-underline-offset: 4px; }
}
.assembly-window {
  position: relative;
  height: clamp(500px, calc(100svh - 218px), 670px);
  overflow: hidden;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  iframe, img { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
  img { object-fit: contain; padding: 5%; }
  iframe { opacity: 0; }
  iframe.ready { opacity: 1; }
}
.assembly-backup {
  position: absolute;
  bottom: 8%;
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
  background: var(--color-primary);
  color: var(--color-paper);
  border-radius: var(--radius-pill);
  padding: 10px 20px;
}
.assembly-note {
  margin: var(--space-3) 0 0;
  font-size: var(--text-caption);
  line-height: 1.7;
  color: var(--color-text-muted);
}
.assembly-shell.is-expanded {
  position: fixed;
  inset: 0;
  z-index: 1100;
  display: flex;
  flex-direction: column;
  background: var(--color-paper);
  .assembly-heading { margin: 0; padding: 8px 20px; }
  .assembly-window { flex: 1; height: auto; min-height: 0; border: 0; border-radius: 0; }
  .assembly-note { display: none; }
}
@media (max-width: 640px) {
  .assembly-window { height: clamp(456px, calc(100svh - 205px), 560px); }
  .assembly-expand { font-size: 13px; gap: 4px; }
}
</style>
