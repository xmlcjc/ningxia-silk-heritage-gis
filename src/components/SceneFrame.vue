<template>
  <div class="scene-frame" :aria-busy="state === 'loading'">
    <iframe v-if="state !== 'failed'" ref="frame" :key="src" :src="src" :title="title" allow="fullscreen" />
    <div v-if="state !== 'ready'" class="scene-status" role="status">
      <span v-if="state === 'loading'">正在载入三维数据…</span>
      <template v-else>
        <span>三维场景未能载入，请检查网络和 WebGL 2 支持。</span>
        <button type="button" @click="start">重新载入</button>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({ src: { type: String, required: true }, title: { type: String, required: true } })
const frame = ref(null)
const state = ref('loading')
let deadline
function start() {
  clearTimeout(deadline)
  state.value = 'loading'
  deadline = setTimeout(() => { state.value = 'failed' }, 90000)
}
// iframe 的 load 只说明文档已打开，等查看器实际完成场景加载后再收起遮罩。
function onViewerState(event) {
  if (!frame.value || event.origin !== location.origin || event.source !== frame.value.contentWindow) return
  if (event.data?.type !== 'nx-scene' || !['ready', 'failed'].includes(event.data.state)) return
  clearTimeout(deadline)
  state.value = event.data.state
}
watch(() => props.src, start)
onMounted(() => {
  window.addEventListener('message', onViewerState)
  start()
})
onBeforeUnmount(() => {
  clearTimeout(deadline)
  window.removeEventListener('message', onViewerState)
})
</script>

<style scoped>
.scene-frame { position: relative; color: #fff8e7; }
iframe, .scene-status { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.scene-status {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 12px; padding: 12px; background: #21170eef; font-size: 14px; text-align: center;
}
button {
  min-height: 44px; padding: 0 20px; border: 1px solid #c9a84c; border-radius: 24px;
  background: transparent; color: #ffc857; cursor: pointer;
}
</style>
