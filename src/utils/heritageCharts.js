// 色相按名称绑定，地市或古道筛选改变排序、数量时，同一类别仍保留原色。
const categoryColors = {
  传统技艺: ['#c38122', '#ffc565'],
  传统音乐: ['#238679', '#47d2bd'],
  传统美术: ['#cb5341', '#ff8168'],
  传统舞蹈: ['#557dc2', '#83afff'],
  传统戏剧: ['#955ea8', '#c497ed'],
  传统民俗: ['#669442', '#a5d46e'],
  传统体育: ['#a8406c', '#f08eb1'],
  民间文学: ['#429cc1', '#70dbff'],
  曲艺: ['#e27f45', '#ffa15c'],
  传统医药: ['#5868a4', '#9897ff']
}

export const categoryColor = (name, dark) => categoryColors[name]?.[dark ? 1 : 0] ?? '#87999f'

export const countBy = (items, field, labels) => labels.slice(1).map(name => ({
  name, value: items.filter(item => item[field] === name).length
}))

// 筛选后的数值变化用近 1 秒的缓入缓出，让柱高、扇区角度与数值滚动都看得见。
export const chartMotion = (reduced, delay = 0) => ({
  animation: !reduced,
  animationDuration: reduced ? 0 : 820,
  animationEasing: reduced ? 'linear' : 'cubicOut',
  animationDelay: reduced ? 0 : index => delay + index * 48,
  animationDurationUpdate: reduced ? 0 : 980,
  animationEasingUpdate: reduced ? 'linear' : 'cubicInOut',
  stateAnimation: { duration: reduced ? 0 : 220, easing: reduced ? 'linear' : 'cubicOut' }
})

// 饼图强调态改用更长的弹簧回弹：切片被悬停或点击时明显弹出并回稳。
export const hoverMotion = (reduced, delay = 0) => ({
  ...chartMotion(reduced, delay),
  animation: true,
  animationDurationUpdate: reduced ? 0 : 980,
  animationEasingUpdate: reduced ? 'linear' : 'cubicInOut',
  stateAnimation: {
    duration: reduced ? 130 : 720,
    easing: reduced ? 'linear' : 'elasticOut'
  }
})

const JELLY_CLASS = 'chart-jelly-pop'

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

function seriesElements(chart) {
  const data = chart?.getModel?.()?.getSeriesByIndex?.(0)?.getData?.()
  if (!data?.count) return []
  const list = []
  for (let i = 0; i < data.count(); i++) list.push(data.getItemGraphicEl(i))
  return list
}

const opacityOf = el => {
  const value = Number(el?.style?.opacity ?? 1)
  return Number.isFinite(value) ? value : 1
}

// 记录更新前的元素不透明度，供 setOption 后补一段渐变动画。
export function captureItemOpacity(chart) {
  return seriesElements(chart).map(opacityOf)
}

// ECharts 只在更新时补间几何形状，样式透明度会直接跳到目标值；
// 这里由调用方给出每个元素的目标透明度，再补间 style.opacity，让淡入淡出可见。
export function fadeItemOpacity(chart, before, targets, reduced, duration = 900) {
  if (reduced || !before?.length) return
  seriesElements(chart).forEach((el, index) => {
    const old = before[index]
    const next = targets?.[index]
    if (!el?.style || old == null || next == null) return
    if (Math.abs(old - next) < .01) {
      el.style.opacity = next
      return
    }
    el.style.opacity = old
    el.animateTo({ style: { opacity: next } }, { duration, easing: 'cubicInOut', scope: 'opacity' })
  })
}

function gradientCss(fill) {
  if (typeof fill === 'string') return fill
  if (!fill?.colorStops?.length) return ''
  const stops = fill.colorStops
    .map(({ offset = 0, color }) => `${color} ${Math.round(offset * 100)}%`)
    .join(', ')
  return `linear-gradient(${fill.x === fill.x2 ? 'to top' : 'to right'}, ${stops})`
}

// 点击柱条时在画布上叠一层同色克隆，用果冻挤压回弹后淡出，不影响图表真实数据与后续更新。
function jellyBar(chart, index, horizontal) {
  if (prefersReducedMotion()) return
  const dom = chart.getDom?.()
  const el = seriesElements(chart)[index]
  const shape = el?.shape
  if (!dom || !shape) return
  // 柱形布局可能用负宽高表示方向，这里统一折算成画布内的正向矩形。
  const left = shape.width >= 0 ? shape.x : shape.x + shape.width
  const top = shape.height >= 0 ? shape.y : shape.y + shape.height
  const width = Math.abs(shape.width)
  const height = Math.abs(shape.height)
  if (!(width > 0) || !(height > 0)) return
  const canvas = dom.querySelector('canvas')
  if (!canvas) return
  if (getComputedStyle(dom).position === 'static') dom.style.position = 'relative'
  dom.querySelectorAll(`.${JELLY_CLASS}`).forEach(node => node.remove())
  const box = dom.getBoundingClientRect()
  const view = canvas.getBoundingClientRect()
  const base = opacityOf(el)
  const pop = document.createElement('span')
  pop.className = JELLY_CLASS
  pop.setAttribute('aria-hidden', 'true')
  const highlight = el.style?.fill?.colorStops?.at(-1)?.color
  const glow = typeof highlight === 'string' && /^#[0-9a-f]{6}$/i.test(highlight) ? `${highlight}99` : ''
  Object.assign(pop.style, {
    position: 'absolute',
    left: `${view.left - box.left + left}px`,
    top: `${view.top - box.top + top}px`,
    width: `${width}px`,
    height: `${height}px`,
    background: gradientCss(el.style?.fill) || el.style?.fill || 'currentColor',
    borderRadius: horizontal ? '1px 4px 4px 1px' : '5px 5px 1px 1px',
    boxShadow: glow ? `0 0 18px ${glow}` : 'none',
    transformOrigin: horizontal ? '0% 50%' : '50% 100%',
    pointerEvents: 'none',
    zIndex: '2',
    willChange: 'transform, opacity',
    opacity: String(base)
  })
  dom.appendChild(pop)
  // 长轴与短轴交替大幅伸缩，形成明显的挤压—拉长—回稳节奏；只放大不缩小，保证盖住原柱条。
  const frames = horizontal
    ? [
        { transform: 'scale(1, 1)', opacity: base },
        { transform: 'scale(1.32, .78)', opacity: base, offset: .12 },
        { transform: 'scale(.82, 1.38)', opacity: base, offset: .27 },
        { transform: 'scale(1.22, .86)', opacity: base, offset: .43 },
        { transform: 'scale(.9, 1.2)', opacity: base, offset: .59 },
        { transform: 'scale(1.1, .95)', opacity: base, offset: .73 },
        { transform: 'scale(.97, 1.05)', opacity: base, offset: .85 },
        { transform: 'scale(1, 1)', opacity: base, offset: .94 },
        { transform: 'scale(1, 1)', opacity: 0 }
      ]
    : [
        { transform: 'scale(1, 1)', opacity: base },
        { transform: 'scale(1.32, .78)', opacity: base, offset: .12 },
        { transform: 'scale(.82, 1.38)', opacity: base, offset: .27 },
        { transform: 'scale(1.22, .86)', opacity: base, offset: .43 },
        { transform: 'scale(.9, 1.2)', opacity: base, offset: .59 },
        { transform: 'scale(1.1, .95)', opacity: base, offset: .73 },
        { transform: 'scale(.97, 1.05)', opacity: base, offset: .85 },
        { transform: 'scale(1, 1)', opacity: base, offset: .94 },
        { transform: 'scale(1, 1)', opacity: 0 }
      ]
  const animation = pop.animate(frames, { duration: 760, easing: 'ease-out' })
  const remove = () => pop.remove()
  animation.onfinish = remove
  animation.oncancel = remove
}

function gradient(colors, horizontal) {
  return {
    type: 'linear', x: 0, y: horizontal ? 0 : 1, x2: horizontal ? 1 : 0, y2: 0,
    colorStops: colors.map((color, offset) => ({ offset, color }))
  }
}

// 命中区与轴提示一致，移动端也能选中数量很少的短条。
export function onBarPick(chart, select, horizontal = false) {
  const axis = horizontal ? 'yAxisIndex' : 'xAxisIndex'
  chart.getZr().on('click', ({ offsetX, offsetY }) => {
    const point = [offsetX, offsetY]
    if (!chart.containPixel({ gridIndex: 0 }, point)) return
    const index = chart.convertFromPixel({ [axis]: 0 }, horizontal ? offsetY : offsetX)
    const row = chart.getOption().series[0].data[index]
    if (!row?.value) return
    jellyBar(chart, index, horizontal)
    select(row.name)
  })
}

// 柱图更新统一入口：按高亮集合算出每根柱的目标透明度，筛选变化后补间透明度并保留几何过渡。
export function updateBarChart(chart, rows, options = {}) {
  if (!chart) return
  const before = captureItemOpacity(chart)
  chart.setOption(barOptions(rows, options))
  const targets = rows.map(({ name }) => options.highlight && !options.highlight.has(name) ? .3 : 1)
  fadeItemOpacity(chart, before, targets, options.reduced)
}

// 竖柱的顶端和横条的右端均为亮色。待核实单列，避免赋予时间顺序。
export function barOptions(rows, { period = false, dark = false, reduced = false, highlight = null } = {}) {
  const horizontal = dark && period
  const ink = dark ? '#edf4ed' : '#4d3725'
  const muted = dark ? '#bbcfd1' : '#675745'
  const gridLine = dark ? '#adc9d31f' : '#7a5c3824'
  const jade = dark ? ['#186167', '#66eed1'] : ['#17575a', '#3cb29c']
  const amber = dark ? ['#ae573a', '#ffca77'] : ['#a2422d', '#eea741']
  const neutral = dark ? ['#576981', '#b4c9df'] : ['#66748b', '#a6b7c9']
  const category = {
    type: 'category', data: rows.map(d => d.name), inverse: horizontal,
    axisLine: { show: !horizontal, lineStyle: { color: gridLine } },
    axisTick: { show: false },
    axisLabel: {
      interval: 0, fontSize: dark ? 12 : 11, margin: 9, color: muted,
      formatter: name => name === '年代待核实' && !horizontal ? '待核实' : name.replace(/市$/, '')
    }
  }
  const value = {
    type: 'value', minInterval: 1, splitNumber: 3, show: !horizontal,
    max: horizontal ? 'dataMax' : undefined,
    axisLabel: { show: !horizontal, color: muted, fontSize: 10 },
    splitLine: { lineStyle: { color: gridLine, type: 'dashed' } }
  }
  const delay = period ? 190 : 70
  return {
    ...chartMotion(reduced, delay),
    tooltip: {
      trigger: 'axis', confine: true, transitionDuration: reduced ? 0 : .1,
      hideDelay: 65, enterable: false,
      // 每个类目固定一个提示位置，鼠标在同一柱条上移动时不反复翻边。
      position(point, params, el, rect, size) {
        const [width, height] = size.viewSize
        const [tw, th] = size.contentSize
        const fraction = ((params[0]?.dataIndex ?? 0) + .5) / Math.max(1, rows.length)
        if (horizontal) return [width - tw - 3, fraction * height - th - 9]
        return [fraction * (width - tw), 2]
      },
      backgroundColor: dark ? '#102a32f5' : '#fffaf0fa', borderColor: dark ? '#456266' : '#d6c0a2',
      padding: [7, 11], textStyle: { fontSize: 12, color: ink }, formatter: '{b}　{c} 项',
      axisPointer: {
        type: 'shadow', shadowStyle: { color: dark ? '#94d8db10' : '#9c733710' },
        animation: !reduced, animationDurationUpdate: 145, animationEasingUpdate: 'cubicOut'
      }
    },
    grid: { left: 1, right: horizontal ? 26 : 3, top: horizontal ? 2 : 23, bottom: 3, containLabel: true },
    xAxis: horizontal ? value : category,
    yAxis: horizontal ? category : value,
    series: [{
      ...hoverMotion(reduced, delay),
      // 柱条悬停保持短促反馈，点击回弹由 jellyBar 承担。
      stateAnimation: { duration: reduced ? 130 : 200, easing: 'cubicOut' },
      type: 'bar', barWidth: horizontal ? '36%' : '49%', barMaxWidth: horizontal ? 11 : 36,
      showBackground: horizontal,
      backgroundStyle: { color: '#c2e8ef0e', borderRadius: 4 },
      itemStyle: { borderRadius: horizontal ? [1, 4, 4, 1] : [5, 5, 1, 1] },
      label: {
        show: true, position: horizontal ? 'right' : 'top', fontSize: 13,
        fontWeight: 600, color: ink, valueAnimation: !reduced, distance: 6
      },
      emphasis: {
        // 不启用聚焦模糊：其余柱条的透明度统一由外层补间控制，避免状态动画抢占导致突变。
        focus: 'none',
        itemStyle: { shadowBlur: 10, shadowColor: period ? '#ffaf5c59' : '#4ccebc66' },
        label: { color: dark ? '#fff4d9' : '#442b14' }
      },
      data: rows.map(({ name, value }) => {
        const ramp = name === '年代待核实' ? neutral : period ? amber : jade
        const dim = highlight && !highlight.has(name)
        return {
          name, value,
          itemStyle: { color: gradient(ramp, horizontal), opacity: dim ? .3 : 1 },
          label: { color: dim || !value ? muted : ink }
        }
      })
    }]
  }
}
