<template>
  <div class="category-donut" :class="{ dark }">
    <div class="ring-stage">
      <div ref="canvas" class="ring-canvas" aria-hidden="true"></div>
      <div class="ring-readout" aria-hidden="true">
        <div class="ring-value">
          <strong :key="detail?.name || total" :class="{ percent: detail }" :style="{ color: detail && color(detail.name) }">
            {{ detail ? (detail.value * 100 / total).toFixed(1) + '%' : total }}
          </strong>
          <span>{{ detail?.name || (total ? '非遗项目' : '暂无项目') }}</span>
        </div>
      </div>
    </div>
    <div class="category-key" @mouseleave="leave" @focusout="leave">
      <button v-for="row in rows" :key="row.name" type="button"
              :style="{ '--swatch': color(row.name) }"
              :class="{ muted: highlight && !highlight.has(row.name), preview: detail?.name === row.name, 'is-zero': !row.value }"
              :disabled="!row.value && active !== row.name"
              :aria-pressed="active === row.name" :aria-label="`${row.name}，${row.value} 项`"
              @mouseenter="preview(row.name)" @focus="preview(row.name)"
              @click="pick(row)">
        <i></i>{{ row.name }}<b>{{ row.value }}</b>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { init } from '@/utils/charts'
import { categoryColor, chartMotion, hoverMotion, captureItemOpacity, fadeItemOpacity } from '@/utils/heritageCharts'

const props = defineProps({
  rows: { type: Array, required: true },
  dark: Boolean,
  active: String,
  highlight: Set
})
const emit = defineEmits(['select'])
const canvas = ref(null)
const hovered = ref('')
const color = name => categoryColor(name, props.dark)
const total = computed(() => props.rows.reduce((sum, row) => sum + row.value, 0))
const detail = computed(() => props.rows.find(row => row.name === (hovered.value || props.active)))
const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
let chart
let observer

// 从一个扇区或色键滑到相邻项时，穿过细缝不闪回总数。
let leaveTimer
let emphasized = ''
function preview(name) {
  if (!props.rows.some(row => row.name === name && row.value)) return
  clearTimeout(leaveTimer)
  hovered.value = name
}
function leave() {
  clearTimeout(leaveTimer)
  leaveTimer = setTimeout(() => { hovered.value = '' }, 65)
}
// 点击图例或扇区时整只环形图做一次果冻式挤压回弹，反馈比单纯变色更明显。
function bounceRing() {
  const el = canvas.value
  if (!el?.animate || motion.matches) return
  el.getAnimations().forEach(animation => animation.cancel())
  el.animate([
    { transform: 'scale(1, 1)' },
    { transform: 'scale(1.09, .89)', offset: .16 },
    { transform: 'scale(.91, 1.09)', offset: .34 },
    { transform: 'scale(1.05, .96)', offset: .52 },
    { transform: 'scale(.97, 1.04)', offset: .7 },
    { transform: 'scale(1.015, .988)', offset: .85 },
    { transform: 'scale(1, 1)' }
  ], { duration: 680, easing: 'ease-out' })
}
function pick(row) {
  if (!row?.value) return
  bounceRing()
  emit('select', row.name)
}
function syncEmphasis() {
  const name = detail.value?.name || ''
  if (!chart || name === emphasized) return
  if (emphasized) chart.dispatchAction({ type: 'downplay', seriesIndex: 0, name: emphasized })
  if (name) chart.dispatchAction({ type: 'highlight', seriesIndex: 0, name })
  emphasized = name
}
watch(detail, syncEmphasis, { flush: 'post' })

function draw() {
  if (emphasized) {
    chart.dispatchAction({ type: 'downplay', seriesIndex: 0, name: emphasized })
    emphasized = ''
  }
  if (!props.rows.some(row => row.name === hovered.value)) hovered.value = ''
  const reduced = motion.matches
  const hover = hoverMotion(reduced)
  // 全部类别保留在数据里：计数归零时扇区平滑收拢到 0，重新出现时再从 0 长回。
  // 全为 0 时退回空数据以显示占位圆环。
  const rows = total.value ? props.rows : []
  const before = captureItemOpacity(chart)
  chart.setOption({
    ...chartMotion(reduced),
    stateAnimation: hover.stateAnimation,
    series: [{
      ...hover,
      type: 'pie', radius: ['57%', '84%'], animationType: 'expansion', animationTypeUpdate: 'transition',
      label: { show: false }, labelLine: { show: false },
      emptyCircleStyle: { color: props.dark ? '#26404b' : '#ece0ce' },
      itemStyle: { borderColor: props.dark ? '#11262d' : '#fffaf1', borderWidth: 2, borderRadius: 3 },
      emphasis: {
        scale: !reduced, scaleSize: 12,
        itemStyle: { shadowBlur: 14, shadowColor: '#0b18272e' }
      },
      data: rows.map(({ name, value }) => {
        const dim = Boolean(props.highlight && !props.highlight.has(name))
        return {
          name, value,
          itemStyle: { color: color(name), opacity: dim ? .22 : 1 }
        }
      })
    }]
  })
  // 透明度统一由补间动画控制（900ms 缓入缓出），目标值直接取自高亮集合，避免读到状态动画的中间值。
  const targets = rows.map(({ name }) => props.highlight && !props.highlight.has(name) ? .22 : 1)
  fadeItemOpacity(chart, before, targets, reduced, 900)
  syncEmphasis()
}

watch(() => [props.rows, props.active, props.highlight], draw, { flush: 'post' })
onMounted(() => {
  chart = init(canvas.value)
  chart.on('click', ({ name }) => {
    bounceRing()
    emit('select', name)
  })
  chart.on('mouseover', ({ name }) => preview(name))
  chart.on('mouseout', leave)
  draw()
  observer = new ResizeObserver(() => {
    const el = canvas.value
    if (el && (chart.getWidth() !== el.clientWidth || chart.getHeight() !== el.clientHeight)) chart.resize()
  })
  observer.observe(canvas.value)
  motion.addEventListener('change', draw)
})
onBeforeUnmount(() => {
  clearTimeout(leaveTimer)
  motion.removeEventListener('change', draw)
  observer?.disconnect()
  chart?.dispose()
})
</script>

<style lang="scss" scoped>
.category-donut {
  --key-ink: #5e4533;
  --key-value: #49301a;
  --ticks: #a47c434f;
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  min-height: 0;
  gap: 6px;
  color: var(--key-ink);
  &.dark {
    --key-ink: #c3d7da;
    --key-value: #fff1d4;
    --ticks: #f4ca8166;
  }
}
.ring-stage { position: relative; flex: 1; min-height: 0; container-type: size; }
.ring-canvas, .ring-readout { position: absolute; inset: 0; }
.ring-canvas { transform-origin: 50% 50%; will-change: transform; }
.ring-readout {
  display: grid;
  place-items: center;
  pointer-events: none;
  &::before {
    content: '';
    position: absolute;
    width: 98cqmin;
    aspect-ratio: 1;
    border-radius: 50%;
    background: repeating-conic-gradient(var(--ticks) 0deg 1deg, transparent 1deg 6deg);
    mask: radial-gradient(closest-side, transparent 94%, #000 95%);
  }
}
.ring-value {
  text-align: center;
  strong {
    display: block;
    font: 700 clamp(17px, 18cqmin, 32px)/1.15 var(--font-display);
    color: var(--key-value);
    font-variant-numeric: tabular-nums;
    transform-origin: center;
    transition: color .16s ease;
  }
  span { display: block; font-size: clamp(10px, 7cqmin, 12px); letter-spacing: .07em; margin-top: 2px; }
  strong.percent { font-size: clamp(13px, 12cqmin, 24px); }
}
.category-key {
  display: grid;
  grid-template-columns: repeat(2, minmax(0,1fr));
  gap: 1px 6%;
  width: 100%;
  max-width: 360px;
  margin: 0 auto;
  button {
    display: flex;
    align-items: center;
    gap: 7px;
    min-height: 23px;
    background: transparent;
    color: inherit;
    font: 12px/1.35 var(--font-body);
    white-space: nowrap;
    padding: 2px 5px;
    border: none;
    border-radius: 4px;
    cursor: pointer;
    transition:
      background .18s var(--ease-out),
      opacity .58s ease-in-out,
      color .18s var(--ease-out),
      transform .5s cubic-bezier(.34, 1.56, .64, 1);
    &:focus-visible { outline: 2px solid var(--swatch); outline-offset: -1px; }
    &.muted { opacity: .55; }
    &:not(:disabled):hover, &.preview {
      opacity: 1;
      background: color-mix(in srgb, var(--swatch) 13%, transparent);
      i { box-shadow: 0 0 0 3px color-mix(in srgb, var(--swatch) 20%, transparent); }
    }
    &.is-zero, &:disabled { opacity: .32; cursor: default; }
    &[aria-pressed="true"] { box-shadow: inset 0 -1px var(--swatch); }
  }
  i { transition: box-shadow .16s ease; width: 9px; height: 9px; border-radius: 3px; background: var(--swatch); flex: none; }
  b { margin-left: auto; color: var(--key-value); font: 600 13px/1.2 var(--font-display); }
}
.dark .category-key button { min-height: clamp(23px, 2.8vh, 31px); }
@media (max-width: 1024px) {
  .dark .category-key button { min-height: 34px; }
}
@media (prefers-reduced-motion: no-preference) {
  .ring-value strong { animation: jelly-readout .56s cubic-bezier(.34, 1.56, .64, 1); }
  .category-key button:not(:disabled):active { transform: scale(.86); }
  @keyframes jelly-readout {
    0% { transform: scale(.76); }
    38% { transform: scale(1.18); }
    62% { transform: scale(.93); }
    82% { transform: scale(1.04); }
    100% { transform: scale(1); }
  }
}
@media (prefers-reduced-motion: reduce) {
  // 仅颜色淡变，没有位移。
  .ring-value strong, .category-key button, .category-key i { transition-duration: .13s !important; }
  .category-key button { transform: none !important; }
}
</style>
