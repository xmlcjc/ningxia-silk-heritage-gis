<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import {
  ArrowLeft, ArrowRight, Check, CircleCheckFilled, Close, CopyDocument, Download,
  FullScreen, Link, List, Location, RefreshLeft, Search, StarFilled, Switch
} from '@element-plus/icons-vue'

const props = defineProps({ projects: Array, logo: String })
const total = props.projects.length
const photoCount = props.projects.reduce((sum, p) => sum + p.choices.length, 0)
const key = 'nx-heritage:cover-review:v1'
const picks = ref({})
const storageOK = ref(true)
const count = computed(() => Object.keys(picks.value).length)
const picked = p => p.choices.find(c => c.key === picks.value[p.id])
const selected = p => picked(p)?.letter || (picks.value[p.id] ? '插画' : '')
const preview = p => picked(p)?.image || (picks.value[p.id] ? p.cover : p.choices[0].image)
try {
  const saved = JSON.parse(localStorage.getItem(key) || '{}')
  for (const p of props.projects) {
    if (saved[p.id] === 'keep' || p.choices.some(c => c.key === saved[p.id])) picks.value[p.id] = saved[p.id]
  }
} catch {
  storageOK.value = false
}

const nav = ref(null)
const gallery = ref(null)
const menuOpen = ref(false)
const active = ref(props.projects[0].id)
const filter = ref('全部')
const query = ref('')
const matching = computed(() => {
  const term = query.value.trim().toLowerCase()
  return props.projects.filter(p =>
    (filter.value === '全部' || Boolean(picks.value[p.id]) === (filter.value === '已选')) &&
    [p.name, p.region, p.category, String(p.id), ...p.choices.map(c => c.title)].some(t => t.toLowerCase().includes(term))
  )
})
function reset() {
  query.value = ''
  filter.value = '全部'
}
function jump(id) {
  menuOpen.value = false
  const section = document.getElementById('group-' + id)
  if (section) {
    gallery.value.scrollTop = section.offsetTop
    active.value = id
  }
}
function followScroll() {
  const el = gallery.value
  const groups = el.querySelectorAll('section')
  if (!groups.length) return
  const offset = el.scrollTop + Math.min(120, el.clientHeight / 3)
  const atEnd = el.scrollTop > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 1
  const current = atEnd ? groups[groups.length - 1] : [...groups].reverse().find(group => group.offsetTop <= offset)
  if (current) active.value = Number(current.dataset.project)
}
watch([filter, query], async () => {
  await nextTick()
  gallery.value.scrollTop = 0
  nav.value.scrollTop = 0
  followScroll()
})
watch([active, menuOpen], async () => {
  await nextTick()
  const item = nav.value.querySelector('[aria-current]')
  if (item) item.scrollIntoView({ block: 'nearest' })
})
onMounted(followScroll)

const lightbox = ref(null)
const project = ref(null)
const index = ref(0)
const comparing = ref(false)
const current = computed(() => project.value?.choices[index.value])
function show(p, n, compare = false) {
  project.value = p
  index.value = n
  comparing.value = compare
  lightbox.value.showModal()
}
function change(step) {
  const size = project.value.choices.length
  index.value = (index.value + step + size) % size
}
function compareWithCover(p) {
  show(p, Math.max(0, p.choices.indexOf(picked(p))), true)
}

const notice = ref('')
let timer
function notify(message) {
  notice.value = message
  clearTimeout(timer)
  timer = setTimeout(() => { notice.value = '' }, 2400)
}
async function choose(p, option) {
  const pos = matching.value.findIndex(row => row.id === p.id)
  if (lightbox.value.open) lightbox.value.close()
  if (picks.value[p.id] === option) delete picks.value[p.id]
  else picks.value[p.id] = option
  try {
    localStorage.setItem(key, JSON.stringify(picks.value))
    storageOK.value = true
  } catch {
    storageOK.value = false
  }
  const removed = filter.value !== '全部' && !matching.value.some(row => row.id === p.id)
  if (removed) {
    notify(p.name + (selected(p) ? ' · 已选' + selected(p) : ' · 已撤销'))
  }
  await nextTick()
  if (removed && matching.value.length) jump(matching.value[Math.min(pos,matching.value.length - 1)].id)
  followScroll()
}

const summary = ref(null)
const outputText = ref(null)
const copyState = ref('复制结果')
const resultText = computed(() => props.projects.filter(p => picks.value[p.id]).map(p =>
  p.id + ' ' + p.name + ' ' + (picked(p) ? selected(p) + ' · ' + picked(p).title : '保留插画')
).join('\n'))
async function copyResult() {
  try {
    await navigator.clipboard.writeText(resultText.value)
    copyState.value = '已复制'
  } catch {
    outputText.value.focus()
    outputText.value.select()
    copyState.value = '请手动复制'
  }
  setTimeout(() => { copyState.value = '复制结果' }, 2200)
}
function download() {
  const rows = [['档案 ID', '项目', '选择', '图注', '素材文件', '原始宽度', '原始高度', '来源', '署名或供图', '来源页', '图片网址', '使用说明']]
  for (const p of props.projects) {
    const c = picked(p)
    rows.push([p.id, p.name, selected(p) || '待选', c?.title || (picks.value[p.id] ? '保留现有 AI 示意插画' : ''),
      c && c.key + '.jpg', c?.w, c?.h, c?.publisher, c?.credit, c?.source, c?.photo, c && '候选照片，发布前核对授权与署名'])
  }
  const quote = field => '"' + String(field ?? '').replaceAll('"', '""') + '"'
  const csv = rows.map(row => row.map(quote).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = '宁夏非遗封面选图清单.csv'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
</script>

<template>
  <header>
    <div class="top shell">
      <button class="menu icon" aria-label="打开项目目录" @click="menuOpen = true"><List /></button>
      <div class="brand"><img :src="logo" alt="">宁夏丝路非遗地理志</div>
      <h1>项目封面选图</h1>
      <div class="progress" aria-live="polite">
        <span>已选 <strong>{{ count }}</strong> / {{ total }}</span>
        <progress :value="count" :max="total" aria-label="选图进度"></progress>
      </div>
      <button class="primary" @click="summary.showModal()"><Download />导出清单</button>
    </div>
  </header>

  <div class="shell workspace" @keydown.esc="menuOpen = false">
    <button v-if="menuOpen" class="shade" aria-label="收起目录" @click="menuOpen = false"></button>
    <aside :class="{ open: menuOpen }">
      <div class="aside-title">
        <h2>项目目录</h2><span>{{ photoCount }} 张候选图</span>
        <button class="icon menu" aria-label="收起目录" @click="menuOpen = false"><Close /></button>
      </div>
      <label class="search"><Search />
        <input v-model="query" type="search" aria-label="搜索项目" placeholder="搜索项目、地区或类别">
      </label>
      <div class="tabs">
        <button v-for="(t,i) in ['全部','待选','已选']" :key="t" :aria-pressed="filter === t" @click="filter = t">
          {{ t }} <small>{{ [total, total-count, count][i] }}</small>
        </button>
      </div>
      <nav ref="nav" aria-label="跳转到项目">
        <button v-for="p in matching" :key="p.id" :aria-current="active === p.id ? 'location' : null" @click="jump(p.id)">
          <img :src="preview(p)" alt="">
          <span><b>{{ p.name }}</b><small>{{ p.category }} · {{ p.locality }}</small></span>
          <CircleCheckFilled v-if="picks[p.id]" class="done" aria-label="已选" />
          <ArrowRight v-else-if="active === p.id" />
        </button>
        <button v-if="!matching.length" class="reset" @click="reset">无匹配项目，显示全部</button>
      </nav>
      <div class="save" :class="{ warning: !storageOK }">
        <CircleCheckFilled v-if="storageOK" />
        {{ storageOK ? '选择自动保存在本机浏览器' : '本机存储不可用，请及时导出' }}
      </div>
    </aside>

    <main ref="gallery" @scroll.passive="followScroll" aria-label="项目候选照片">
      <div v-if="!storageOK" class="warning">本机存储不可用，关闭页面前请导出清单。</div>
      <div v-if="!matching.length" class="empty">
        <h2>{{ query ? '没有匹配的项目' : filter === '待选' ? '所有项目都已选好' : '还没有选图' }}</h2>
        <button class="outline" @click="reset"><RefreshLeft />查看全部项目</button>
      </div>
      <section v-for="p in matching" :id="'group-' + p.id" :key="p.id" :data-project="p.id" :aria-label="p.name">
        <div class="heading">
          <div class="name">
            <span class="number">{{ p.id }}</span>
            <h2>{{ p.name }}</h2>
            <span class="category">{{ p.category }}</span>
            <span class="place"><Location />{{ p.region }}</span>
          </div>
          <div class="actions">
            <button class="compare" @click="compareWithCover(p)"><img :src="p.cover" alt="">对照现图</button>
            <button class="keep" :aria-pressed="picks[p.id] === 'keep'" @click="choose(p,'keep')">
              <Check v-if="picks[p.id] === 'keep'" />{{ picks[p.id] === 'keep' ? '已保留插画' : '保留插画' }}
            </button>
          </div>
        </div>
        <div class="photos" :class="{ pair: p.choices.length === 2 }">
          <article v-for="(c,i) in p.choices" :key="c.key" :class="{ chosen: picked(p) === c }">
            <button class="frame" :aria-label="'查看大图 · ' + p.name + ' ' + c.letter + ' ' + c.title" @click="show(p,i)">
              <img :src="c.image" :alt="c.title" :class="{ portrait: c.h > c.w * 1.15 }" decoding="async">
              <span class="label" :class="{ recommend: !i }">{{ c.letter }}<span v-if="!i">推荐</span></span>
              <span class="expand"><FullScreen /></span>
            </button>
            <div class="detail">
              <div>
                <h3>{{ c.title }}</h3>
                <div class="meta">
                  <span>{{ c.w }} × {{ c.h }}</span>
                  <a :href="c.source" rel="noopener noreferrer" target="_blank" title="打开来源页">{{ c.publisher }}<Link /></a>
                </div>
              </div>
              <button class="pick" :aria-label="p.name + ' ' + c.letter + (picked(p) === c ? ' 取消选用' : ' 选用')"
                :aria-pressed="picked(p) === c" @click="choose(p,c.key)">
                <span class="radio"><Check v-if="picked(p) === c" /></span>{{ picked(p) === c ? '已选' : '选用' }}
              </button>
            </div>
          </article>
        </div>
        <p class="reason"><StarFilled /><b>推荐 A</b><span>{{ p.reason }}</span></p>
      </section>
      <footer v-if="matching.length">照片仅供内部选图，发布前需核对授权与署名。这里的选择不会修改网站封面。</footer>
    </main>
  </div>

  <dialog ref="lightbox" class="lightbox" aria-label="照片预览" @click.self="lightbox.close()"
    @keydown.left.prevent="change(-1)" @keydown.right.prevent="change(1)">
    <template v-if="project">
      <div class="bar">
        <h2>{{ project.name }}</h2>
        <button class="contrast" :aria-pressed="comparing" @click="comparing = !comparing">
          <Switch />{{ comparing ? '只看照片' : '对照现图' }}
        </button>
        <button class="icon" aria-label="关闭照片预览" autofocus @click="lightbox.close()"><Close /></button>
      </div>
      <div class="stage" :class="{ comparing }">
        <figure><img :src="current.image" :alt="current.title"><figcaption>{{ current.letter }} · {{ current.title }}</figcaption></figure>
        <figure v-if="comparing"><img :src="project.cover" alt="现用示意插画"><figcaption>现用 · AI 示意插画</figcaption></figure>
        <button class="prev icon" aria-label="上一张" @click="change(-1)"><ArrowLeft /></button>
        <button class="next icon" aria-label="下一张" @click="change(1)"><ArrowRight /></button>
      </div>
      <div class="lightfoot">
        <div class="source">
          <span>原图 {{ current.w }} × {{ current.h }}</span>
          <span v-if="current.credit">{{ current.credit }}</span>
          <a :href="current.source" rel="noopener noreferrer" target="_blank">{{ current.publisher }}<Link /></a>
          <a :href="project.official" rel="noopener noreferrer" target="_blank">项目名录<Link /></a>
          <small>仅供选图，发布前请核对使用许可和署名。</small>
        </div>
        <div class="strip">
          <button v-for="(c,i) in project.choices" :key="c.key" :aria-label="'查看 ' + c.letter"
            :aria-pressed="i === index" @click="index = i"><img :src="c.image" alt=""></button>
        </div>
        <button class="primary" @click="choose(project,current.key)">
          <Check />{{ picked(project) === current ? '取消选用' : '选用 ' + current.letter }}
        </button>
      </div>
    </template>
  </dialog>

  <dialog ref="summary" class="summary" aria-label="导出选图清单" @click.self="summary.close()">
    <div class="bar">
      <h2>选图清单</h2>
      <button class="icon" aria-label="关闭清单" autofocus @click="summary.close()"><Close /></button>
    </div>
    <div class="summary-body">
      <p>已选 {{ count }} 项，待选 {{ total - count }} 项。清单只记录选择，不会替换网站照片。</p>
      <textarea v-if="count" ref="outputText" :value="resultText" aria-label="已选项目和图片编号" readonly></textarea>
      <p v-else class="tip">点照片看大图，点「选用」确定封面。想沿用现图时，点「保留插画」。</p>
      <p>CSV 包含全部项目、图片编号、素材文件名和来源链接。照片授权与署名需另行核对。</p>
      <div class="tools">
        <button v-if="count" class="outline" @click="copyResult"><CopyDocument />{{ copyState }}</button>
        <button v-else class="outline" @click="summary.close()">返回选图</button>
        <button class="primary" @click="download"><Download />下载 CSV</button>
      </div>
    </div>
  </dialog>
  <div v-if="notice" class="notice" role="status">{{ notice }}</div>
</template>
