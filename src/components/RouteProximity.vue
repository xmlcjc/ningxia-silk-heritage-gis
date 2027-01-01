<template>
  <section id="proximity" class="section" aria-labelledby="proximity-title">
    <div class="container">
      <p class="eyebrow">空间分析 · {{ samples.length }} 个展示点</p>
      <h2 id="proximity-title">哪些展示点靠近古道？</h2>
      <p>选择一条古道，查看示意线两侧指定距离内的展示点。所有距离均为近似值，单位为千米。</p>
      <div class="controls">
        <label>古道示意线
          <select :value="routeName" @change="changeQuery('route', $event)">
            <option v-for="line in silkRoadRoutes" :key="line.id">{{ line.name }}</option>
          </select>
        </label>
        <label>缓冲区半径
          <select :value="radius" @change="changeQuery('radius', $event)">
            <option v-for="km in radii" :key="km" :value="km">{{ km }} 千米</option>
          </select>
        </label>
        <label>显示范围
          <select :value="scope" @change="changeQuery('scope', $event)">
            <option v-for="(label, key) in scopes" :key="key" :value="key">{{ label }}</option>
          </select>
        </label>
        <router-link :to="{ path: '/map', query: { route: routeName } }">在地图查看{{ routeName }} →</router-link>
      </div>
      <p class="summary" role="status">
        {{ routeName }} {{ radius }} 千米内有 <strong>{{ inside.length }}</strong> 项，其中 {{ taggedInside }} 项标注了这条古道。
        全部样本中有 {{ different.length }} 项的标签与最近古道不同。下方显示 {{ rows.length }} 项。
      </p>
      <ol v-if="rows.length" class="rows">
        <li v-for="row in rows" :key="row.item.id">
          <router-link :to="'/archive/' + row.item.id">{{ row.item.name }}</router-link>
          <span :class="{ inside: row.inside }">距{{ routeName }} {{ row.km.toFixed(1) }} · {{ row.inside ? '区内' : '区外' }}</span>
          <span>标签 · {{ row.tagged.name }} {{ row.tagged.km.toFixed(1) }}</span>
          <span>最近 · {{ row.nearest.name }} {{ row.nearest.km.toFixed(1) }}</span>
        </li>
      </ol>
      <p v-else>当前范围内没有展示点，可以扩大半径或切换古道。</p>
      <p class="method">以各展示点为原点，将经纬度差近似换算为平面距离，逐段求到示意线的最短距离。灵州道各支线分开计算。按未四舍五入的距离判断，边界计入区内。半径仅用于比较样本，点位和路线均为示意，不能据此判定历史传播路径或保护范围。</p>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { heritageData, silkRoadRoutes } from '../data/heritageData.js'
import { analyzeBuffer, routeDistances } from '../utils/routeProximity.js'

const route = useRoute()
const router = useRouter()
const radii = [5, 10, 25, 50, 100]
const scopes = { inside: '缓冲区内', different: '标签与最近古道不同', all: '全部展示点' }
const routeName = computed(() => silkRoadRoutes.find(line => line.name === route.query.route)?.name ?? '环灵道')
const radius = computed(() => radii.find(km => String(km) === route.query.radius) ?? 10)
const scope = computed(() => Object.keys(scopes).find(key => key === route.query.scope) ?? 'inside')

function changeQuery(key, event) {
  const query = { ...route.query, route: routeName.value, radius: String(radius.value), scope: scope.value }
  query[key] = event.target.value
  router.replace({ query, hash: '#proximity' })
}
const samples = heritageData.map(item => routeDistances(item, silkRoadRoutes))
const all = computed(() => analyzeBuffer(samples, routeName.value, radius.value))
const inside = computed(() => all.value.filter(row => row.inside))
const taggedInside = computed(() => inside.value.filter(row => row.tagged.name === routeName.value).length)
const different = computed(() => all.value.filter(row => row.tagged.name !== row.nearest.name))
const rows = computed(() => {
  if (scope.value === 'different') return different.value
  return scope.value === 'all' ? all.value : inside.value
})
</script>

<style scoped>
h2 { font-family: var(--font-display); font-size: clamp(1.55rem, 3vw, 2.2rem); margin: 8px 0 12px; }
p { line-height: 1.85; }
.controls { display: flex; flex-wrap: wrap; align-items: end; gap: 16px; margin: 24px 0; }
label { display: grid; gap: 6px; font-weight: 600; }
select {
  min-height: 44px; padding: 0 12px; font: inherit; font-weight: 400;
  color: inherit; background: var(--color-surface); border: 1px solid var(--color-primary);
  border-radius: 6px;
}
a { display: inline-block; padding: 10px 0; line-height: 24px; font-weight: 600;
  color: var(--color-primary-dark); text-decoration: underline; text-underline-offset: 4px; }
.summary { padding: 12px 18px; background: var(--color-surface); border-left: 3px solid var(--color-primary); }
.rows { padding: 0; font-variant-numeric: tabular-nums; }
li {
  display: grid; align-items: center; grid-template-columns: 1.25fr 1.1fr 1fr 1fr;
  gap: 8px; padding: 10px 0; border-bottom: 1px solid var(--color-border-light);
}
.inside { color: #23604c; font-weight: 600; }
.method { margin-top: 20px; font-size: .92rem; }
@media (max-width: 940px) {
  li { grid-template-columns: 1fr 1fr; }
}
@media (max-width: 560px) {
  li { grid-template-columns: 1fr; gap: 4px; padding-bottom: 16px; }
  label { width: 100%; }
}
</style>
