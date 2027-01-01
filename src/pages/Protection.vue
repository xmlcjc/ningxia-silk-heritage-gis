<template>
  <div class="protection-page">
    <header class="protection-hero">
      <div class="container">
        <p class="hero-eyebrow" data-reveal>
          <span class="eyebrow-line" aria-hidden="true"></span>
          宁夏 · 非遗保护 · 乡村振兴
        </p>
        <h1 data-reveal>保护路径与乡村振兴</h1>
        <p class="hero-lead" data-reveal>
          从环灵道主题下的两个展示点出发，讨论如何为社区调研选点、核实资料，并与当地居民共同设计保护方案。
        </p>
      </div>
    </header>

    <section id="huanling-case" class="section section--paper case-study" aria-labelledby="case-title">
      <div class="container">
        <div class="section-head" data-reveal>
          <p class="eyebrow">环灵道 · 示范方案 · 尚未实施</p>
          <h2 id="case-title">同属环灵道主题，两个展示点离路线有多远？</h2>
          <p class="section-desc">贺兰砚与回族花儿都有国家级名录原文可查，也都被本站归入环灵道主题。选取一项传统技艺和一项传统音乐，可以比较主题归类与地理邻近是否一致。</p>
        </div>

        <div class="case-results">
          <article v-for="sample in samples" :key="sample.id">
            <h3>{{ sample.name }}</h3>
            <p>{{ sample.city }} · {{ sample.county }}示意点（{{ sample.lng }}°E，{{ sample.lat }}°N）</p>
            <p class="case-distance">距示意线约 <strong>{{ sample.km.toFixed(1) }}</strong> 千米</p>
            <div class="distance-rail" aria-hidden="true">
              <span :style="{ width: sample.km / scaleKm * 100 + '%' }"></span>
            </div>
            <p class="case-scale">0 至 {{ scaleKm }} 千米</p>
            <p>{{ sample.evidence.officialName }} · {{ sample.evidence.number }}</p>
            <nav :aria-label="sample.name + '资料与位置'">
              <router-link :to="'/archive/' + sample.id">查看档案</router-link>
              <router-link :to="{ path: '/map', query: { id: sample.id } }">定位示意点</router-link>
              <a :href="sample.evidence.sources[0].url" target="_blank" rel="noopener noreferrer">名录原文 ↗</a>
            </nav>
          </article>
        </div>

        <div class="case-method">
          <div>
            <h3>如何测量</h3>
            <p>把样本点和环灵道示意线的 {{ route.coordinates.length }} 个顶点放进同一张以样本点为原点的平面图，按下面方法把经纬度换算成千米，再求样本点到每一段线路的最短距离，取其中的最小值。</p>
            <details>
              <summary>查看换算方法与路线顶点</summary>
              <p>换算分三步：第一，取地球平均半径 6371.0088 千米，纬度每差 1 度约合 111.2 千米；第二，经度每差 1 度的距离，用同一数值再乘以该点纬度的余弦，纬度越高，东西方向的实际距离越短；第三，把经纬度差分别乘以这两个系数，得到以样本点为原点的平面坐标，即向东、向北各多少千米。</p>
              <p>求距离时，把线路上相邻两个顶点连成一段，逐段计算样本点到线段的最短距离；如果最近点落在线段两端之外，就取样本点到较近端点的距离。所有线段距离中的最小值，就是样本点到示意线的距离。</p>
              <p>下列为环灵道示意线的顶点坐标：</p>
              <table class="vertex-table" aria-label="环灵道示意线顶点坐标">
                <thead>
                  <tr>
                    <th scope="col">序号</th>
                    <th scope="col">经度（°E）</th>
                    <th scope="col">纬度（°N）</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="([lng, lat], index) in route.coordinates" :key="index">
                    <td>{{ index + 1 }}</td>
                    <td>{{ lng }}</td>
                    <td>{{ lat }}</td>
                  </tr>
                </tbody>
              </table>
            </details>
          </div>
          <div>
            <h3>如何解读</h3>
            <p>{{ finding }} 名录原文可核对项目身份。展示点的采集精度、古道走向的史料依据均待核实。此处距离不能当作交通里程，也无法证明历史传播关系、实际传承地或保护范围。</p>
            <router-link class="case-link" :to="{ path: '/map', query: { route: route.name } }">在 GIS 地图查看环灵道 →</router-link>
          </div>
        </div>

        <div class="case-application">
          <h3>如何用于社区调研</h3>
          <p>可把两个项目列为访谈候选，分别向当地文化馆和传承群体核实制砚工坊、花儿演唱活动的时间与地点。取得同意后记录可公开的位置和材料出处，再评估是否适合开展社区展演或研学。示意点不能直接用于安排行程。</p>
        </div>
      </div>
    </section>

    <RouteProximity />

    <section class="section">
      <div class="container">
        <div class="section-head" data-reveal>
          <p class="eyebrow"><span>01</span>问题</p>
          <h2>实地调研需要核实什么？</h2>
          <p class="section-desc">下面四个问题供田野访谈使用，答案仍需当地社区和保护单位参与核实。</p>
        </div>
        <div class="problems-grid" data-reveal-stagger>
          <div class="problem-card">
            <div class="problem-icon"><Icon icon="gis:flag" width="30" height="30" /></div>
            <h3>传习机会</h3>
            <p>有哪些人愿意学习？师徒之间如何安排时间、场地与材料费用？</p>
          </div>
          <div class="problem-card">
            <div class="problem-icon"><Icon icon="gis:signpost" width="30" height="30" /></div>
            <h3>公众参与</h3>
            <p>社区已有的展演和课程面向谁？参与者希望改善哪些环节？</p>
          </div>
          <div class="problem-card">
            <div class="problem-icon"><Icon icon="gis:folder-maps" width="30" height="30" /></div>
            <h3>资料保管</h3>
            <p>照片、录音和访谈稿由谁保管？哪些资料获准公开和再利用？</p>
          </div>
          <div class="problem-card">
            <div class="problem-icon"><Icon icon="gis:map" width="30" height="30" /></div>
            <h3>位置记录</h3>
            <p>档案点位对应工坊、展演场所还是行政区示意点？哪些地区的记录仍有空缺？</p>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--surface">
      <div class="container">
        <div class="section-head" data-reveal>
          <p class="eyebrow"><span>02</span>建议</p>
          <h2>GIS 支持下的保护建议</h2>
          <p class="section-desc">分级、分类、集聚与线路串联的保护策略</p>
        </div>
        <div class="strategies-grid" data-reveal-stagger>
          <div class="strategy-card">
            <span class="strategy-number">01</span>
            <h3>分级保护</h3>
            <p>与传承群体核对传习频次、学徒数量和资源需求，结合意愿讨论支持顺序。</p>
          </div>
          <div class="strategy-card">
            <span class="strategy-number">02</span>
            <h3>分类建档</h3>
            <p>建立标准化的非遗档案体系，运用GIS技术实现空间化管理，便于查询和分析</p>
          </div>
          <div class="strategy-card">
            <span class="strategy-number">03</span>
            <h3>集聚保护</h3>
            <p>先评估样本覆盖和坐标准确性，再与社区确认是否有共享工坊或展演空间的需求。</p>
          </div>
          <div class="strategy-card">
            <span class="strategy-number">04</span>
            <h3>线路串联</h3>
            <p>以古道主题组织访谈，查证文献和口述材料后再讨论展示线路。</p>
          </div>
        </div>
      </div>
    </section>

    <section class="section section--paper">
      <div class="container">
        <div class="section-head" data-reveal>
          <p class="eyebrow"><span>03</span>融合</p>
          <h2>非遗与乡村振兴结合</h2>
          <p class="section-desc">非遗与旅游、社区结合的乡村振兴方向</p>
        </div>
        <div class="combine-grid" data-reveal-stagger>
          <div class="combine-card">
            <div class="combine-icon"><Icon icon="gis:map-route" width="30" height="30" /></div>
            <h3>非遗+旅游</h3>
            <p>可与工坊试办小班体验课，记录参与反馈、材料成本及传承人收入，评估能否持续。</p>
            <div class="combine-tags">
              <span>文旅融合</span>
              <span>体验旅游</span>
              <span>经济发展</span>
            </div>
          </div>
          <div class="combine-card">
            <div class="combine-icon"><Icon icon="gis:poi-home" width="30" height="30" /></div>
            <h3>非遗+社区</h3>
            <p>可邀请社区成员共同策划节庆展演，提前商定影像授权、参与费用和成果返还方式。</p>
            <div class="combine-tags">
              <span>社区参与</span>
              <span>文化认同</span>
              <span>活态传承</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section path-section">
      <div class="container">
        <div class="section-head" data-reveal>
          <p class="eyebrow"><span>04</span>路径</p>
          <h2>协同发展路径</h2>
          <p class="section-desc">拟议步骤，具体安排需与社区协商。</p>
        </div>
        <div class="path-flow" data-reveal-stagger>
          <div class="path-step">
            <div class="path-icon"><Icon icon="gis:map-stat" width="28" height="28" /></div>
            <h3>资料核对</h3>
            <p>邀请当地机构复核档案和坐标，记录缺项与采集授权。</p>
          </div>
          <div class="path-arrow" aria-hidden="true">→</div>
          <div class="path-step">
            <div class="path-icon"><Icon icon="gis:zoom-in" width="28" height="28" /></div>
            <h3>价值评估</h3>
            <p>共同评估传承需求和资源限制，讨论保护优先级。</p>
          </div>
          <div class="path-arrow" aria-hidden="true">→</div>
          <div class="path-step">
            <div class="path-icon"><Icon icon="gis:map-edit" width="28" height="28" /></div>
            <h3>规划制定</h3>
            <p>制定分级分类保护规划和乡村振兴融合方案</p>
          </div>
          <div class="path-arrow" aria-hidden="true">→</div>
          <div class="path-step">
            <div class="path-icon"><Icon icon="gis:location-arrow" width="28" height="28" /></div>
            <h3>实施推广</h3>
            <p>小范围试行，复核社区反馈和参与成本，再决定是否推广。</p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import RouteProximity from '../components/RouteProximity.vue'
import { Icon } from '@iconify/vue'
import { heritageData, silkRoadRoutes } from '../data/heritageData.js'
import { distanceToLineKm } from '../utils/distanceToLineKm.js'

const route = silkRoadRoutes.find(item => item.id === 'huanling')
const samples = [1, 2].map(id => {
  const sample = heritageData.find(item => item.id === id)
  return { ...sample, km: distanceToLineKm([sample.lng, sample.lat], route.coordinates) }
})
const scaleKm = Math.max(10, Math.ceil(Math.max(...samples.map(sample => sample.km)) / 10) * 10)
const [near, far] = [...samples].sort((a, b) => a.km - b.km)
const difference = (far.km - near.km).toFixed(1)
const finding = Number(difference)
  ? `按当前图上位置，${near.name}的展示点比${far.name}的展示点近约 ${difference} 千米。相同的主题标签并不意味着到示意线的距离相同。`
  : '两处示意点与示意线的距离在当前显示精度下相近。'
</script>

<style scoped lang="scss">
// ============================================
// 保护路径与乡村振兴
// 视觉母版：Home.vue / Archive.vue（暖白宣纸 + 赭石鎏金 + 编辑部式左对齐）
// ============================================

.protection-page {
  background: var(--color-background);

  .section {
    // 标准内容区块间距（main.scss --section-gap）
    padding: var(--section-gap) 0;
  }
}

// ============================================
// 页头
// ============================================
.protection-hero {
  position: relative;
  // 内容页 Hero 统一留白与光晕（main.scss --hero-pad-* / --hero-glow）
  padding: var(--hero-pad-top) 0 var(--hero-pad-bottom);
  background:
    var(--hero-glow),
    var(--hero-surface);
  border-bottom: 1px solid var(--color-border-light);
}

.hero-eyebrow {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  font-family: var(--font-ui);
  font-size: var(--text-label);
  letter-spacing: var(--tracking-wider);
  color: var(--color-primary);
}

.eyebrow-line {
  width: 30px;
  height: 1px;
  background: var(--color-gold-refined);
}

.protection-hero h1 {
  margin: var(--space-4) 0 var(--space-3);
  font-family: var(--font-title);
  font-size: clamp(2.2rem, 4.4vw, 3.6rem);
  font-weight: 400;
  line-height: 1.15;
  letter-spacing: 0.02em;
  color: var(--color-primary-dark);
}

.hero-lead {
  max-width: 62ch;
  margin: 0;
  font-size: var(--text-body-lg);
  line-height: var(--leading-relaxed);
  color: var(--color-text-light);
}

// ============================================
// 章节头
// ============================================
.section-head {
  max-width: 760px;
  margin-bottom: var(--space-8);
}

// 眉标字体 / 字号 / 字距 / 颜色由 main.scss 的 .eyebrow 统一提供
// 本页仅保留下方间距与编号后的装饰线（页面专属装饰，不覆盖基础规范）
.eyebrow {
  margin: 0 0 var(--space-3);
  gap: var(--space-2);

  &::after {
    content: '';
    width: 48px;
    height: 1px;
    background: var(--color-gold-refined-line);
  }
}

.section-head h2 {
  margin: 0;
  font-family: var(--font-title);
  font-size: var(--text-h2);
  font-weight: 400;
  line-height: 1.28;
  letter-spacing: 0.02em;
  color: var(--color-primary-dark);
}

// 区块底色：与 Home 的 paper / surface 节奏一致
.section--surface {
  background: var(--color-surface);
}

.section--paper {
  background: var(--color-paper);
}

// ============================================
// 01 实地调研需要核实什么？
// ============================================
.problems-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--card-gap);
}

.problem-card {
  padding: clamp(24px, 2.4vw, 32px);
  background: var(--color-paper);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-card);
  text-align: left;
  transition:
    border-color var(--duration-normal) var(--ease-out),
    box-shadow var(--duration-normal) var(--ease-out),
    transform var(--duration-normal) var(--ease-out);

  &:hover {
    border-color: var(--color-gold-refined-line);
    box-shadow: var(--shadow-sm);
    transform: translateY(-2px);
  }

  h3 {
    margin: 0 0 var(--space-2);
    font-family: var(--font-sub);
    font-size: var(--text-h4);
    font-weight: 600;
    color: var(--color-primary-dark);
  }

  p {
    margin: 0;
    font-size: var(--text-body-sm);
    line-height: 1.9;
    color: var(--color-text-light);
  }
}

.problem-icon,
.combine-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  margin-bottom: var(--space-4);
  border-radius: 50%;
  background: var(--color-secondary-soft);
  color: var(--color-primary);
}

// ============================================
// 02 GIS 支持下的保护建议（编辑部式编号列表）
// ============================================
.strategies-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-8) clamp(32px, 5vw, 72px);
}

.strategy-card {
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
  text-align: left;

  h3 {
    margin: var(--space-2) 0 var(--space-2);
    font-family: var(--font-sub);
    font-size: var(--text-h4);
    font-weight: 600;
    color: var(--color-primary-dark);
  }

  p {
    margin: 0;
    font-size: var(--text-body-sm);
    line-height: 1.9;
    color: var(--color-text-light);
  }
}

.strategy-number {
  display: block;
  font-family: var(--font-en);
  font-size: var(--text-label);
  letter-spacing: var(--tracking-wider);
  color: var(--color-gold-refined);
}

// ============================================
// 03 非遗与乡村振兴结合
// ============================================
.combine-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--card-gap);
}

.combine-card {
  padding: clamp(24px, 2.4vw, 32px);
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-card);
  text-align: left;

  h3 {
    margin: 0 0 var(--space-2);
    font-family: var(--font-sub);
    font-size: var(--text-h4);
    font-weight: 600;
    color: var(--color-primary-dark);
  }

  p {
    margin: 0;
    font-size: var(--text-body-sm);
    line-height: 1.9;
    color: var(--color-text-light);
  }
}

.combine-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: var(--space-4);
}

.combine-tags span {
  padding: 4px 12px;
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-pill);
  background: var(--color-paper);
  font-family: var(--font-ui);
  font-size: var(--text-label);
  letter-spacing: var(--tracking-wide);
  color: var(--color-primary);
}

// ============================================
// 04 协同发展路径（深色节奏区块）
// ============================================
.path-section {
  background: var(--color-primary-dark);
  color: var(--color-background);

  .eyebrow {
    color: var(--color-secondary-light);

    &::after {
      background: rgba(255, 248, 231, 0.28);
    }
  }

  .section-head h2 {
    color: var(--color-background);
  }
}

.path-flow {
  display: flex;
  align-items: stretch;
  gap: var(--space-3);
}

.path-step {
  flex: 1 1 0;
  min-width: 0;
  padding: var(--space-6);
  background: rgba(255, 248, 231, 0.06);
  border: 1px solid rgba(255, 248, 231, 0.16);
  border-radius: var(--radius-card);
  text-align: left;

  h3 {
    margin: 0 0 var(--space-2);
    font-family: var(--font-sub);
    font-size: var(--text-h5);
    font-weight: 600;
    color: var(--color-background);
  }

  p {
    margin: 0;
    font-size: var(--text-caption);
    line-height: 1.8;
    color: rgba(255, 248, 231, 0.72);
  }
}

.path-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  margin-bottom: var(--space-4);
  border-radius: 50%;
  background: rgba(255, 248, 231, 0.08);
  color: var(--color-secondary-light);
}

.path-arrow {
  display: flex;
  align-items: center;
  flex: none;
  font-family: var(--font-en);
  font-size: 1.25rem;
  color: var(--color-secondary);
}

// ============================================
// 响应式
// ============================================
@media (max-width: 992px) {
  .problems-grid,
  .strategies-grid,
  .combine-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .path-flow {
    flex-direction: column;
  }

  .path-arrow {
    justify-content: center;
    transform: rotate(90deg);
  }
}

@media (max-width: 768px) {
  .protection-hero {
    padding-top: var(--space-12);
    padding-bottom: var(--space-8);
  }

  // 移动端 H1：字号由 clamp 下限 2.2rem 接管，此处只统一行高与字距
  .protection-hero h1 {
    line-height: 1.2;
    letter-spacing: 0.02em;
  }

  .section-head {
    margin-bottom: var(--space-6);
  }

  .problem-card,
  .combine-card {
    padding: var(--space-6);
  }
}

@media (max-width: 480px) {
  .hero-lead {
    font-size: var(--text-body-sm);
  }
}
#huanling-case { scroll-margin-top: 88px; }
.case-study {
  h3 { font-family: var(--font-display); color: var(--color-primary-dark); font-size: 1.22rem; }
  p:not(.eyebrow) { line-height: 1.85; margin-top: 8px; }
  a, summary {
    color: var(--color-primary-dark);
    cursor: pointer;
    text-underline-offset: 4px;
    text-decoration: underline;
    padding: 10px 0;
    line-height: 24px;
    font-weight: 600;
  }
  a { display: inline-block; }
  nav { display: flex; flex-wrap: wrap; column-gap: 18px; margin-top: 8px; }
}

.case-results, .case-method {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-6);
}

.case-results article {
  background: var(--color-surface);
  padding: clamp(16px, 3vw, 32px);
  border: 1px solid var(--color-border-light);
  border-radius: var(--radius-lg);
}

.case-method { margin: var(--space-8) 0; }
.case-method details { margin-top: 8px; }
.vertex-table {
  width: 100%;
  margin-top: 8px;
  border-collapse: collapse;
  font-size: .9rem;
  font-variant-numeric: tabular-nums;
}
.vertex-table th,
.vertex-table td {
  padding: 6px 10px;
  border-bottom: 1px solid var(--color-border-light);
  text-align: left;
}
.vertex-table th { color: var(--color-text-medium); font-weight: 600; }
.vertex-table th:first-child,
.vertex-table td:first-child { width: 3.5em; text-align: right; }
.case-distance strong {
  margin: 0 4px;
  color: var(--color-primary);
  font-size: 2rem;
  font-family: var(--font-display);
  font-variant-numeric: tabular-nums;
}
.distance-rail {
  height: 12px;
  border-radius: 6px;
  background: #eadfcb;
  span { display: block; height: 100%; border-radius: inherit; background: #925023; }
}
.case-scale { font-size: .85rem; text-align: right; }
.case-application { border-left: 3px solid var(--color-gold-refined); padding-left: 20px; }

@media (max-width: 768px) {
  .case-results, .case-method { grid-template-columns: minmax(0, 1fr); }
  .case-study nav { font-size: .92rem; column-gap: 14px; }
}
</style>
