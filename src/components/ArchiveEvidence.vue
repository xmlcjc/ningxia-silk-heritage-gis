<template>
  <section id="evidence" class="record" aria-labelledby="evidence-title" tabindex="-1">
    <div class="record__header">
      <h2 id="evidence-title">档案依据</h2>
      <span>{{ evidence.status }}</span>
    </div>
    <p>{{ evidence.notes }}</p>
    <dl>
      <div><dt>正式名录名称</dt><dd>{{ evidence.officialName }}</dd></div>
      <div><dt>保护级别</dt><dd>{{ item.level }}</dd></div>
      <div><dt>批次 / 编号</dt><dd>{{ evidence.batch }} / {{ evidence.number }}</dd></div>
      <div><dt>申报地区或单位</dt><dd>{{ evidence.region }}</dd></div>
      <div><dt>代表性传承人举例</dt><dd>{{ item.inheritor || '待核实' }}</dd></div>
      <div><dt>年代依据</dt><dd>{{ evidence.periodBasis }}</dd></div>
      <div><dt>点位依据</dt><dd>{{ evidence.locationBasis }}</dd></div>
      <div><dt>核对日期</dt><dd>{{ evidence.checkedAt }}</dd></div>
    </dl>
    <div class="record__links">
      <div v-for="source in evidence.sources" :key="source.url" class="record__link">
        <a
          :href="source.url"
          target="_blank"
          rel="noopener noreferrer"
        >{{ source.title }} <span aria-hidden="true">↗</span></a>
        <span v-if="source.reuse === 'official-citable'" class="record__badge">官方文件可引用</span>
      </div>
    </div>
    <p class="record__note">本文所介绍的工艺与年代系编辑整理结果，仅供查阅参考，不能作为当地传承状况或正式认定的依据。</p>
    <p v-if="item.level === '自治区级'" class="record__note">自治区名录所据表格的编号栏为空白，表内序号仅用于定位条目，不代表名录编号。</p>
    <p class="record__note">来源标注说明：仅政府正式文件、公告与公示标为“官方文件可引用”，可作为引用依据；条目页、媒体报道与转载仅作引用来源。公开可访问不等于不受著作权保护，也不等于可自由再利用；转载或再发布前请自行确认授权。</p>
  </section>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({ item: { type: Object, required: true } })
const evidence = computed(() => props.item.evidence)
</script>

<style scoped>
.record {
  margin-top: var(--space-8);
  padding: clamp(16px, 3vw, 28px);
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  border-radius: var(--radius-card);
  color: var(--color-text);
  line-height: 1.75;
  font-size: 0.95rem;
  overflow-wrap: anywhere;
}
.record__header {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-3);
  color: var(--color-primary-dark);
}
.record__header span {
  padding: 2px 8px;
  border-left: 2px solid var(--color-primary);
  font-size: 0.9rem;
}
h2 {
  margin: 0;
  font-size: 1.2rem;
}
p, dl { margin: 12px 0 0; }
dl > div {
  padding: 7px 0;
  display: grid;
  grid-template-columns: 9em 1fr;
  gap: 0 12px;
  border-top: 1px solid var(--color-border-light);
}
dt, .record__note { color: var(--color-text-medium); }
dd { margin: 0; }
.record__links { display: grid; justify-items: start; }
.record__link {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 8px;
}
.record__badge {
  padding: 1px 6px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  color: var(--color-primary-dark);
  font-size: 0.72rem;
  line-height: 1.6;
  white-space: nowrap;
}
a {
  color: var(--color-primary-dark);
  padding: 7px 0;
  text-decoration: underline;
  text-underline-offset: 4px;
}
.record__note { font-size: 0.875rem; }
@media (max-width: 560px) {
  dl > div { grid-template-columns: 1fr; }
  dt { font-size: 0.875rem; }
}
</style>
