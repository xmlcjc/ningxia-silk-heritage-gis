<template>
  <div class="comm-page" data-reveal-scope>
    <!-- ==================== 页头 ==================== -->
    <header class="comm-head">
      <div class="container" data-reveal-stagger>
        <p class="comm-eyebrow"><span class="comm-eyebrow__no">03</span>数字档案 · CULTURAL DISSEMINATION</p>
        <h1 class="comm-title">非遗向外传播影像志</h1>
        <p class="comm-lead">
          以抖音、哔哩哔哩为观察窗口，逐条检索宁夏 43 条非遗项目，收录 42 条公开视频（另含 2 条同账号延伸影像），
          用影像、平台与传播数据呈现它们走出展柜、走向公众与海外的具体状况。
        </p>
        <dl class="comm-hero-stats">
          <div class="comm-hero-stat">
            <dt>档案项目</dt>
            <dd><strong>{{ rows.length }}</strong><span>项</span></dd>
          </div>
          <div class="comm-hero-stat">
            <dt>收录影像</dt>
            <dd><strong>{{ available.length }}</strong><span>条</span></dd>
          </div>
          <div class="comm-hero-stat">
            <dt>覆盖平台</dt>
            <dd><strong>{{ platformTotal }}</strong><span>个</span></dd>
          </div>
          <div class="comm-hero-stat">
            <dt>检索时间</dt>
            <dd><strong class="is-date">2027-01-01</strong></dd>
          </div>
        </dl>
      </div>
    </header>

    <div class="comm-main">
      <div class="container">
        <!-- ==================== 传播图景 ==================== -->
        <section id="landscape" class="comm-section" data-reveal>
          <div class="comm-section__head">
            <h2 class="comm-section__title">传播图景</h2>
            <p class="comm-section__sub">42 条可核验影像的平台、主体与内容类型分布</p>
          </div>

          <div class="comm-data-strip">
            <div class="comm-data-card">
              <span class="comm-data-card__label">哔哩哔哩累计播放</span>
              <strong class="comm-data-card__value">{{ formatCount(biliViews) }}</strong>
              <span class="comm-data-card__hint">{{ platformCounts.bilibili }} 条视频 · 抓取时快照</span>
            </div>
            <div class="comm-data-card">
              <span class="comm-data-card__label">抖音累计点赞</span>
              <strong class="comm-data-card__value">{{ formatCount(douyinLikes) }}</strong>
              <span class="comm-data-card__hint">{{ platformCounts.douyin }} 条视频 · 抓取时快照</span>
            </div>
            <div class="comm-data-card">
              <span class="comm-data-card__label">两平台点赞合计</span>
              <strong class="comm-data-card__value">{{ formatCount(totalLikes) }}</strong>
              <span class="comm-data-card__hint">B站 {{ formatCount(biliLikes) }} · 抖音 {{ formatCount(douyinLikes) }}</span>
            </div>
            <div class="comm-data-card">
              <span class="comm-data-card__label">评论 · 收藏 · 分享合计</span>
              <strong class="comm-data-card__value">{{ formatCount(totalInteractions) }}</strong>
              <span class="comm-data-card__hint">跨平台互动（不含播放）</span>
            </div>
          </div>

          <div class="comm-panels">
            <article class="comm-panel">
              <h3 class="comm-panel__title">平台分布</h3>
              <div class="bar-list">
                <div v-for="row in platformRows" :key="row.key" class="bar-row">
                  <div class="bar-row__head">
                    <span class="bar-row__label">{{ row.label }}</span>
                    <span class="bar-row__value">{{ row.count }} 条</span>
                  </div>
                  <div class="bar-row__track"><span class="bar-row__fill" :style="{ width: row.pct + '%' }"></span></div>
                </div>
              </div>
              <p class="comm-panel__note">B站与抖音各收录 {{ platformCounts.bilibili }} 条，覆盖长视频专题与短视频传播两类形态。</p>
            </article>

            <article class="comm-panel">
              <h3 class="comm-panel__title">传播主体</h3>
              <div class="bar-list">
                <div v-for="row in accountRows" :key="row.key" class="bar-row">
                  <div class="bar-row__head">
                    <span class="bar-row__label">{{ row.label }}</span>
                    <span class="bar-row__value">{{ row.count }} 条</span>
                  </div>
                  <div class="bar-row__track"><span class="bar-row__fill bar-row__fill--warm" :style="{ width: row.pct + '%' }"></span></div>
                </div>
              </div>
              <p class="comm-panel__note">官方媒体与政务/文化机构合计 {{ mediaOfficialCount }} 条，占已收录影像的 {{ mediaOfficialPct }}%。</p>
            </article>

            <article class="comm-panel">
              <h3 class="comm-panel__title">传播特征标签</h3>
              <div class="tag-bars">
                <div v-for="row in tagRows" :key="row.tag" class="tag-bar">
                  <button type="button" class="tag-bar__btn" :class="{ 'is-active': tagFilter === row.tag }" @click="toggleTag(row.tag)">
                    <span>{{ row.tag }}</span>
                    <strong>{{ row.count }}</strong>
                  </button>
                  <div class="tag-bar__track"><span :style="{ width: row.pct + '%' }"></span></div>
                </div>
              </div>
              <p class="comm-panel__note">同一条视频可能同时具有多种传播特征；点击标签可筛选下方影像。</p>
            </article>
          </div>

          <div class="comm-insights">
            <article class="comm-insight">
              <span class="comm-insight__no">01</span>
              <p>
                <strong>主流媒体与官方机构是传播主力。</strong>
                新华社、CGTN、中国日报、农民日报、宁夏卫视/宁夏广电等媒体账号，以及道中华、中国气象、中医药非遗网、北京非遗保护发展中心等机构账号合计 {{ mediaOfficialCount }} 条，把地方非遗带入全国乃至国际视野。
              </p>
            </article>
            <article class="comm-insight">
              <span class="comm-insight__no">02</span>
              <p>
                <strong>跨语言、跨文化表达正在出现。</strong>
                双语外宣、中英双语科普与外籍/跨国家庭视角共覆盖 {{ crossCount }} 条，从贺兰砚、宁夏刺绣的双语外宣片，到中国日报用剪纸呈现世界杯球星、二毛皮走上巴黎秀场，呈现非遗“向外走”的不同路径。
              </p>
            </article>
            <article class="comm-insight">
              <span class="comm-insight__no">03</span>
              <p>
                <strong>高热度内容集中在美食与民俗。</strong>
                B站播放最高为{{ topBili.name }}的视频《{{ topBili.title }}》（{{ formatCount(topBili.metrics.views) }} 播放）；抖音点赞最高为{{ topDouyin.name }}《{{ topDouyin.title }}》（{{ formatCount(topDouyin.metrics.likes) }} 赞），说明贴近日常生活的非遗内容更易获得大众传播。
              </p>
            </article>
            <article class="comm-insight">
              <span class="comm-insight__no">04</span>
              <p>
                <strong>仍有空白与间接影像。</strong>
                西吉擀毡技艺暂未检索到直接对应的可核验视频；西夏文书法、回族民间故事、青铜峡黄河祭祀等选用的是项目直接相关影像，具体说明见各项目档案。
              </p>
            </article>
          </div>
        </section>

        <!-- ==================== 视频影像库 ==================== -->
        <section id="videos" class="comm-section" data-reveal>
          <div class="comm-section__head">
            <h2 class="comm-section__title">43 项传播影像</h2>
            <p class="comm-section__sub">每条项目 1 条代表性影像 · 点击封面进入档案播放 · 保留原平台链接与署名</p>
          </div>

          <div class="comm-filter" role="group" aria-label="筛选传播影像">
            <div class="comm-filter__tabs">
              <button
                v-for="tab in platformTabs"
                :key="tab.key"
                type="button"
                class="comm-tab"
                :class="{ 'is-active': platformFilter === tab.key }"
                :aria-pressed="platformFilter === tab.key"
                @click="platformFilter = tab.key"
              >
                {{ tab.label }} <span>{{ tab.count }}</span>
              </button>
            </div>
            <div v-if="tagFilter" class="comm-filter__active">
              <span>标签 · {{ tagFilter }}</span>
              <button type="button" @click="tagFilter = ''">清除筛选 ×</button>
            </div>
            <p class="comm-filter__count" role="status" aria-live="polite">当前显示 <strong>{{ filteredRows.length }}</strong> 条</p>
          </div>

          <div class="comm-grid" data-reveal-stagger>
            <template v-for="item in filteredRows" :key="item.id">
              <article v-if="item.available" class="comm-card">
                <router-link
                  class="comm-card__media"
                  :to="{ path: `/archive/${item.id}`, hash: '#video' }"
                  :aria-label="`观看 ${item.name} 的传播影像`"
                >
                  <img :src="item.poster" :alt="item.title" loading="lazy" />
                  <span class="comm-card__platform" :class="`is-${item.platform}`">{{ platformLabel(item.platform) }}</span>
                  <span class="comm-card__duration">{{ formatDuration(item.duration) }}</span>
                  <span class="comm-card__play" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M8 5.14v13.72L19 12 8 5.14Z" /></svg>
                  </span>
                </router-link>

                <div class="comm-card__body">
                  <div class="comm-card__kicker">
                    <span class="comm-card__no">{{ String(item.id).padStart(2, '0') }}</span>
                    <router-link :to="detailLink(item.id)" class="comm-card__name">{{ item.name }}</router-link>
                  </div>
                  <h3 class="comm-card__title">{{ item.title }}</h3>
                  <p class="comm-card__meta">{{ item.author }} · {{ item.publishedAt }}</p>

                  <div class="comm-card__stats">
                    <span v-for="m in cardMetrics(item)" :key="m.label">{{ m.label }} {{ m.value }}</span>
                  </div>

                  <div class="comm-card__tags">
                    <span v-for="tag in item.tags" :key="tag">{{ tag }}</span>
                  </div>

                  <p class="comm-card__note">{{ item.spreadNote }}</p>

                  <div class="comm-card__foot">
                    <router-link :to="{ path: `/archive/${item.id}`, hash: '#video' }">观看视频与档案 →</router-link>
                    <a :href="item.url" target="_blank" rel="noopener noreferrer">原视频 ↗</a>
                  </div>
                </div>
              </article>

              <article v-else class="comm-card comm-card--missing">
                <div class="comm-card__missing-media">
                  <span class="comm-card__platform is-missing">暂缺</span>
                  <span class="comm-card__no">{{ String(item.id).padStart(2, '0') }}</span>
                </div>
                <div class="comm-card__body">
                  <div class="comm-card__kicker">
                    <router-link :to="detailLink(item.id)" class="comm-card__name">{{ item.name }}</router-link>
                  </div>
                  <h3 class="comm-card__title">暂未找到可核验视频</h3>
                  <p class="comm-card__note">{{ item.missingNote }}</p>
                  <div class="comm-card__foot">
                    <router-link :to="detailLink(item.id)">查看项目档案 →</router-link>
                  </div>
                </div>
              </article>
            </template>
          </div>
          <p v-if="!filteredRows.length" class="comm-empty">当前筛选条件下暂无影像，试试切换平台或清除标签。</p>
        </section>

        <!-- ==================== 口径与说明 ==================== -->
        <section id="method" class="comm-section comm-section--method" data-reveal>
          <div class="comm-section__head">
            <h2 class="comm-section__title">收录口径与版权说明</h2>
          </div>
          <div class="comm-method-grid">
            <div>
              <h3>检索与选片</h3>
              <p>以 43 条档案项目名、别名、传承人为线索，在抖音、哔哩哔哩逐项检索；每项收录 1 条最具代表性的视频，优先选择体现双语外宣、主流媒体报道、跨文化/跨区域展演与教学传播的内容。</p>
            </div>
            <div>
              <h3>数据口径</h3>
              <p>播放、点赞、评论、收藏、分享、投币均为 2027-01-01 抓取时的页面快照，会随时间变化；B站显示播放量，抖音页面不公开播放量，仅记录点赞等互动数据。</p>
            </div>
            <div>
              <h3>视频文件</h3>
              <p>入选视频已下载并统一转码为 720p 网页播放版（H.264 / AAC MP4），仅用于站内展示与教学研究；页面保留原平台链接、作者署名与发布时间。</p>
            </div>
            <div>
              <h3>版权声明</h3>
              <p>视频版权归原作者及发布平台所有，站内展示不构成授权证明；如需对外公开发布或商业使用，请先联系原作者/平台核实授权。暂缺项不作替代性误标。</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { archiveData } from '../data/archiveData'
import {
  archiveVideos, videoPlatforms, videoAccountTypes, videoSpreadTags
} from '../data/archiveVideos'

const rows = archiveVideos.map(v => {
  const h = archiveData.find(item => item.id === v.id)
  return {
    ...v,
    name: h?.name || `项目 ${v.id}`,
    category: h?.category || '',
    cover: h?.thumbImage || h?.coverImage || ''
  }
})

const available = computed(() => rows.filter(v => v.available))
const platformCounts = computed(() => ({
  bilibili: available.value.filter(v => v.platform === 'bilibili').length,
  douyin: available.value.filter(v => v.platform === 'douyin').length
}))
const platformTotal = computed(() => Object.values(platformCounts.value).filter(Boolean).length)

const platformRows = computed(() => {
  const total = available.value.length || 1
  return [
    { key: 'bilibili', label: videoPlatforms.bilibili.label, count: platformCounts.value.bilibili },
    { key: 'douyin', label: videoPlatforms.douyin.label, count: platformCounts.value.douyin }
  ].map(r => ({ ...r, pct: Math.round((r.count / total) * 1000) / 10 }))
})

const accountCounts = computed(() => {
  const base = Object.fromEntries(Object.keys(videoAccountTypes).map(k => [k, 0]))
  available.value.forEach(v => { if (v.accountType in base) base[v.accountType] += 1 })
  return base
})
const accountRows = computed(() => {
  const total = available.value.length || 1
  return Object.entries(videoAccountTypes)
    .map(([key, label]) => ({ key, label, count: accountCounts.value[key] }))
    .map(r => ({ ...r, pct: Math.round((r.count / total) * 1000) / 10 }))
})

const mediaOfficialCount = computed(() => (accountCounts.value.media || 0) + (accountCounts.value.official || 0))
const mediaOfficialPct = computed(() => Math.round((mediaOfficialCount.value / (available.value.length || 1)) * 100))

const tagRows = computed(() => {
  const total = available.value.length || 1
  return videoSpreadTags
    .map(tag => ({ tag, count: available.value.filter(v => v.tags.includes(tag)).length }))
    .map(r => ({ ...r, pct: Math.round((r.count / total) * 1000) / 10 }))
})

const crossCount = computed(() => available.value.filter(v => v.tags.includes('双语外宣') || v.tags.includes('海外/跨文化')).length)

const sum = (list, pick) => list.reduce((acc, v) => acc + (pick(v) || 0), 0)
const biliList = computed(() => available.value.filter(v => v.platform === 'bilibili'))
const dyList = computed(() => available.value.filter(v => v.platform === 'douyin'))
const biliViews = computed(() => sum(biliList.value, v => v.metrics.views))
const biliLikes = computed(() => sum(biliList.value, v => v.metrics.likes))
const douyinLikes = computed(() => sum(dyList.value, v => v.metrics.likes))
const totalLikes = computed(() => biliLikes.value + douyinLikes.value)
const totalInteractions = computed(() =>
  sum(available.value, v => (v.metrics.comments || 0) + (v.metrics.collects || 0) + (v.metrics.shares || 0))
)

const topBili = computed(() => biliList.value.slice().sort((a, b) => (b.metrics.views || 0) - (a.metrics.views || 0))[0])
const topDouyin = computed(() => dyList.value.slice().sort((a, b) => (b.metrics.likes || 0) - (a.metrics.likes || 0))[0])

const platformFilter = ref('all')
const tagFilter = ref('')

const platformTabs = computed(() => [
  { key: 'all', label: '全部', count: rows.length },
  { key: 'bilibili', label: '哔哩哔哩', count: platformCounts.value.bilibili },
  { key: 'douyin', label: '抖音', count: platformCounts.value.douyin },
  { key: 'missing', label: '暂缺', count: rows.filter(v => !v.available).length }
])

const filteredRows = computed(() => rows.filter(item => {
  if (platformFilter.value === 'missing') return !item.available
  if (platformFilter.value !== 'all' && (!item.available || item.platform !== platformFilter.value)) return false
  if (tagFilter.value && (!item.available || !item.tags.includes(tagFilter.value))) return false
  return true
}))

const toggleTag = (tag) => {
  tagFilter.value = tagFilter.value === tag ? '' : tag
}

const platformLabel = (key) => videoPlatforms[key]?.label || '视频平台'

const formatCount = (value) => {
  if (!Number.isFinite(value)) return '—'
  if (value >= 100000000) return `${(value / 100000000).toFixed(1).replace(/\.0$/, '')}亿`
  if (value >= 10000) return `${(value / 10000).toFixed(1).replace(/\.0$/, '')}万`
  return value.toLocaleString('zh-CN')
}

const formatDuration = (seconds) => {
  const total = Math.max(0, Math.round(seconds || 0))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

const cardMetrics = (item) => {
  const m = item.metrics || {}
  const list = []
  if (Number.isFinite(m.views)) list.push({ label: '播放', value: formatCount(m.views) })
  if (Number.isFinite(m.likes)) list.push({ label: '点赞', value: formatCount(m.likes) })
  if (Number.isFinite(m.comments)) list.push({ label: '评论', value: formatCount(m.comments) })
  return list.slice(0, 3)
}

const detailLink = (id) => ({ name: 'Detail', params: { id } })
</script>

<style lang="scss" scoped>
.comm-page {
  min-height: 100vh;
  background: var(--color-background);
}

.comm-head {
  padding: var(--hero-pad-top) 0 var(--hero-pad-bottom);
  background:
    var(--hero-glow),
    var(--hero-surface);
  border-bottom: 1px solid var(--color-border-light);
}

.comm-eyebrow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin: 0 0 var(--space-4);
  font-size: var(--text-label);
  letter-spacing: var(--tracking-wide);
  color: var(--color-text-muted);

  &__no {
    font-family: var(--font-en);
    color: var(--color-gold-refined);
  }
}

.comm-title {
  margin: 0 0 var(--space-4);
  font-family: var(--font-title);
  font-size: clamp(2.2rem, 4.4vw, 3.4rem);
  font-weight: 400;
  line-height: var(--leading-tight);
  color: var(--color-primary-dark);
}

.comm-lead {
  max-width: 46em;
  margin: 0;
  font-size: var(--text-body-lg);
  line-height: var(--leading-relaxed);
  color: var(--color-text-light);
}

.comm-hero-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-4);
  margin: var(--space-8) 0 0;
  padding: var(--space-4) var(--space-6);
  background: rgba(253, 251, 247, 0.72);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-card);

  @media (max-width: 768px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    padding: var(--space-4);
  }
}

.comm-hero-stat {
  dt {
    font-size: var(--text-label);
    letter-spacing: 0.04em;
    color: var(--color-text-muted);
  }

  dd {
    display: flex;
    align-items: baseline;
    gap: 4px;
    margin: 4px 0 0;

    strong {
      font-family: var(--font-en);
      font-size: clamp(1.5rem, 2.6vw, 2rem);
      font-weight: 600;
      color: var(--color-primary-dark);

      &.is-date {
        font-size: clamp(1.1rem, 1.8vw, 1.45rem);
      }
    }

    span {
      font-size: var(--text-caption);
      color: var(--color-text-muted);
    }
  }
}

.comm-main {
  padding: var(--space-12) 0 var(--space-20);

  @media (max-width: 768px) {
    padding: var(--space-8) 0 var(--space-16);
  }
}

.comm-section {
  padding-bottom: var(--space-12);
  margin-bottom: var(--space-12);
  border-bottom: 1px solid var(--color-border-light);

  &:last-child {
    border-bottom: none;
    margin-bottom: 0;
  }
}

.comm-section__head {
  margin-bottom: var(--space-6);
}

.comm-section__title {
  margin: 0 0 var(--space-2);
  font-family: var(--font-sub);
  font-size: 1.6rem;
  font-weight: 400;
  color: var(--color-text);
}

.comm-section__sub {
  margin: 0;
  font-size: var(--text-caption);
  color: var(--color-text-muted);
}

.comm-data-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-4);
  margin-bottom: var(--space-6);

  @media (max-width: 900px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: 480px) {
    grid-template-columns: 1fr;
  }
}

.comm-data-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: var(--space-4);
  background: var(--color-paper);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-card);

  &__label {
    font-size: var(--text-label);
    letter-spacing: 0.04em;
    color: var(--color-text-muted);
  }

  &__value {
    font-family: var(--font-en);
    font-size: 1.75rem;
    font-weight: 600;
    color: var(--color-primary-dark);
  }

  &__hint {
    font-size: var(--text-label);
    color: var(--color-text-muted);
  }
}

.comm-panels {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-4);

  @media (max-width: 992px) {
    grid-template-columns: 1fr;
  }
}

.comm-panel {
  padding: var(--space-4);
  background: var(--color-paper);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-card);

  &__title {
    margin: 0 0 var(--space-4);
    padding-bottom: var(--space-2);
    border-bottom: 1px solid var(--color-border-light);
    font-family: var(--font-sub);
    font-size: 1.05rem;
    font-weight: 400;
    color: var(--color-text);
  }

  &__note {
    margin: var(--space-4) 0 0;
    font-size: var(--text-label);
    line-height: 1.75;
    color: var(--color-text-muted);
  }
}

.bar-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.bar-row {
  &__head {
    display: flex;
    justify-content: space-between;
    gap: var(--space-2);
    margin-bottom: 4px;
    font-size: var(--text-caption);
  }

  &__label {
    color: var(--color-text-medium);
  }

  &__value {
    color: var(--color-text-muted);
    font-family: var(--font-en);
  }

  &__track {
    height: 8px;
    border-radius: 999px;
    background: var(--color-surface);
    overflow: hidden;
  }

  &__fill {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(90deg, var(--color-primary), var(--color-gold-refined));

    &--warm {
      background: linear-gradient(90deg, var(--color-secondary-dark), var(--color-secondary-light));
    }
  }
}

.tag-bars {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.tag-bar {
  &__btn {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: 2px 0;
    border: none;
    background: transparent;
    color: var(--color-text-medium);
    font-family: var(--font-ui);
    font-size: var(--text-caption);
    cursor: pointer;

    strong {
      font-family: var(--font-en);
      color: var(--color-primary-dark);
    }

    &:hover,
    &.is-active {
      color: var(--color-primary);
    }

    &.is-active strong {
      color: var(--color-interactive);
    }

    &:focus-visible {
      outline: 2px solid var(--color-primary);
      outline-offset: 2px;
    }
  }

  &__track {
    height: 5px;
    border-radius: 999px;
    background: var(--color-surface);
    overflow: hidden;

    span {
      display: block;
      height: 100%;
      border-radius: inherit;
      background: var(--color-gold-refined);
    }
  }
}

.comm-insights {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
  margin-top: var(--space-6);

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
}

.comm-insight {
  display: flex;
  gap: var(--space-3);
  padding: var(--space-4);
  background: linear-gradient(135deg, rgba(201, 168, 76, 0.08), rgba(253, 251, 247, 0.9));
  border: 1px solid var(--color-gold-refined-line);
  border-radius: var(--radius-card);

  &__no {
    flex: none;
    font-family: var(--font-en);
    font-size: var(--text-caption);
    color: var(--color-gold-refined);
    padding-top: 3px;
  }

  p {
    margin: 0;
    font-size: var(--text-body-sm);
    line-height: 1.85;
    color: var(--color-text-medium);
  }

  strong {
    color: var(--color-text);
    font-weight: 600;
  }
}

.comm-filter {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-6);
  padding: var(--space-3) var(--space-4);
  background: var(--color-paper);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-card);

  &__tabs {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  &__active {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--text-label);
    color: var(--color-primary);

    button {
      border: 1px solid var(--color-gold-refined-line);
      border-radius: var(--radius-pill);
      background: var(--color-gold-refined-soft);
      color: var(--color-primary-dark);
      font-size: var(--text-label);
      padding: 2px 8px;
      cursor: pointer;
    }
  }

  &__count {
    margin: 0 0 0 auto;
    font-size: var(--text-label);
    color: var(--color-text-muted);

    strong {
      color: var(--color-primary-dark);
      font-family: var(--font-en);
    }
  }
}

.comm-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  padding: 0 12px;
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-pill);
  background: var(--color-background);
  color: var(--color-text-medium);
  font-family: var(--font-ui);
  font-size: var(--text-caption);
  cursor: pointer;
  transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease;

  span {
    font-family: var(--font-en);
    font-size: var(--text-label);
    color: var(--color-text-muted);
  }

  &:hover {
    border-color: var(--color-gold-refined-line);
    color: var(--color-primary);
  }

  &.is-active {
    background: var(--color-primary);
    border-color: var(--color-primary);
    color: #fff;

    span {
      color: rgba(255, 255, 255, 0.82);
    }
  }

  &:focus-visible {
    outline: 2px solid var(--color-primary);
    outline-offset: 2px;
  }
}

.comm-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-6);

  @media (max-width: 1100px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (max-width: 680px) {
    grid-template-columns: 1fr;
  }
}

.comm-card {
  display: flex;
  flex-direction: column;
  background: var(--color-paper);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-card);
  overflow: hidden;
  transition: transform 0.25s var(--ease-out, ease), box-shadow 0.25s var(--ease-out, ease), border-color 0.25s ease;

  &:hover {
    transform: translateY(-2px);
    border-color: var(--color-gold-refined-line);
    box-shadow: var(--shadow-sm);
  }

  &__media {
    position: relative;
    display: block;
    aspect-ratio: 16 / 10;
    background: #1b130d;
    overflow: hidden;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform 0.5s var(--ease-out, ease);
    }

    &:hover img {
      transform: scale(1.04);
    }
  }

  &__platform {
    position: absolute;
    top: 10px;
    left: 10px;
    padding: 2px 8px;
    border-radius: var(--radius-sm);
    font-size: var(--text-label);
    background: rgba(253, 251, 247, 0.92);
    color: var(--color-primary-dark);

    &.is-bilibili {
      color: #006b91;
    }

    &.is-douyin {
      color: #161823;
    }

    &.is-missing {
      background: var(--color-surface);
      color: var(--color-text-muted);
    }
  }

  &__duration {
    position: absolute;
    right: 10px;
    bottom: 10px;
    padding: 2px 7px;
    border-radius: var(--radius-sm);
    background: rgba(27, 19, 13, 0.78);
    color: #fff;
    font-family: var(--font-en);
    font-size: var(--text-label);
  }

  &__play {
    position: absolute;
    left: 50%;
    top: 50%;
    display: grid;
    place-items: center;
    width: 46px;
    height: 46px;
    border-radius: 50%;
    background: rgba(253, 251, 247, 0.9);
    color: var(--color-primary);
    transform: translate(-50%, -50%);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.28);
    transition: transform 0.25s var(--ease-out, ease), background-color 0.25s ease;
  }

  &__media:hover &__play {
    transform: translate(-50%, -50%) scale(1.08);
    background: #fff;
  }

  &__body {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    padding: var(--space-4);
    flex: 1;
  }

  &__kicker {
    display: flex;
    align-items: baseline;
    gap: var(--space-2);
    min-width: 0;
  }

  &__no {
    flex: none;
    font-family: var(--font-en);
    font-size: var(--text-label);
    color: var(--color-gold-refined);
    letter-spacing: 0.06em;
  }

  &__name {
    font-size: var(--text-caption);
    color: var(--color-primary);
    text-decoration: underline;
    text-decoration-color: var(--color-gold-refined-line);
    text-underline-offset: 3px;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__title {
    margin: 0;
    font-family: var(--font-sub);
    font-size: 1.02rem;
    font-weight: 400;
    line-height: 1.55;
    color: var(--color-text);
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  &__meta {
    margin: 0;
    font-size: var(--text-label);
    color: var(--color-text-muted);
  }

  &__stats {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-3);
    font-size: var(--text-label);
    color: var(--color-text-medium);

    span {
      font-family: var(--font-en);
    }
  }

  &__tags {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;

    span {
      padding: 1px 8px;
      border: 1px solid var(--color-gold-refined-line);
      border-radius: var(--radius-pill);
      background: var(--color-gold-refined-soft);
      color: var(--color-primary);
      font-size: 0.6875rem;
    }
  }

  &__note {
    margin: 2px 0 0;
    font-size: var(--text-label);
    line-height: 1.75;
    color: var(--color-text-light);
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  &__foot {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: var(--space-2);
    margin-top: auto;
    padding-top: var(--space-3);
    border-top: 1px dashed var(--color-border-light);
    font-size: var(--text-caption);

    a {
      color: var(--color-primary);

      &:hover {
        color: var(--color-primary-hover);
      }

      &:focus-visible {
        outline: 2px solid var(--color-primary);
        outline-offset: 2px;
      }
    }
  }

  &--missing {
    border-style: dashed;
    border-color: var(--color-border-strong);
    background: rgba(253, 251, 247, 0.6);

    .comm-card__note {
      -webkit-line-clamp: unset;
    }
  }

  &__missing-media {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-3);
    aspect-ratio: 16 / 10;
    background: repeating-linear-gradient(135deg, var(--color-surface), var(--color-surface) 12px, var(--color-paper) 12px, var(--color-paper) 24px);

    .comm-card__platform {
      position: static;
    }
  }
}

.comm-empty {
  margin: var(--space-8) 0;
  text-align: center;
  font-size: var(--text-body-sm);
  color: var(--color-text-muted);
}

.comm-method-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-6);
  padding: var(--space-6);
  background: var(--color-paper);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-card);

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    padding: var(--space-4);
  }

  h3 {
    margin: 0 0 var(--space-2);
    font-family: var(--font-sub);
    font-size: 1.05rem;
    font-weight: 400;
    color: var(--color-text);
  }

  p {
    margin: 0;
    font-size: var(--text-body-sm);
    line-height: 1.85;
    color: var(--color-text-medium);
  }
}

@media (max-width: 768px) {
  .comm-filter__count {
    margin-left: 0;
  }

  .comm-tab {
    min-height: 44px;
  }
}
</style>
