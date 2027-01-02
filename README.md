# 宁夏丝路非遗地理志

基于 GIS 与 WebGIS 的宁夏丝绸之路沿线非物质文化遗产数字化保护、时空可视化与传播展示平台。

🔗 **线上体验**：https://ningxia-silk-heritage-gis.vercel.app
🌐 **三维数据大屏**：https://ningxia-silk-heritage-gis.vercel.app/screen
💬 **讨论交流**：[Discussions](https://github.com/xmlcjc/ningxia-silk-heritage-gis/discussions) ｜ 🐛 **问题反馈**：[Issues](https://github.com/xmlcjc/ningxia-silk-heritage-gis/issues)

**目录**：[项目概览](#项目概览) · [功能模块](#功能模块) · [三维体验](#三维体验) · [技术架构](#技术架构) · [数据与来源](#数据与来源) · [开发与部署](#开发与部署) · [许可与致谢](#许可与致谢)

## 项目概览

本项目以宁夏丝绸之路沿线非物质文化遗产为研究对象，运用 GIS 空间分析技术搜集、整理非遗资源并构建非遗地理信息数据库，通过 WebGIS 实现时空可视化展示，探索“非遗保护 + 乡村振兴 + 文旅融合”的协同发展路径。

| 维度 | 当前规模与口径 |
| --- | --- |
| 图文档案 | 43 条：国家级 28、自治区级 9、县级 1，另有 5 条地方文化资料待核实 |
| 地图点位 | 43 个展示点（21–43 号为按项目介绍推断的示意坐标）、4 条丝路古道、黄河宁夏段 |
| 档案照片 | 215 张（43 项 × 5 张：封面、缩略图与 4 张图集） |
| 传播影像 | 43 项逐项检索，收录 42 条公开视频（B站 21 / 抖音 21）与 2 条同账号延伸影像，第 19 号暂缺 |
| 三维资源 | 3 个 3DGS 实景场景 + 2 个区域文化背景模型；5 套 Three.js 三维体验 |

## 功能模块

### 首页（`/`）

- 首屏：主标题、平台统计与「三维大屏 / 三维场景」等延伸入口，右侧为基于真实 GIS 数据绘制的矢量地图 `HomeGeoMap`（宁夏轮廓、黄河、古道与点位）。
- 平台定位与三步研究路径、地理分布（五市 / 类别 / 级别真实统计）、五条特色非遗图文、四条丝路古道入口，底部 CTA 直达项目成果与数据说明。

### 项目概况（`/project`）

- 按 7 个章节组织：项目介绍 → 项目基础 → 研究内容 → 技术路线 → 创新特色 → 项目成果 → 未来展望；全页唯一吸顶章节导航（窄屏横向滚动）；「项目基础」选项卡完整实现 WAI-ARIA Tabs，创新点按「常规做法 / 本项目做法 / 实际价值」对比，未来展望标注「持续完善 / 计划」。
- 项目成果取自统一数据层 `src/data/project/projectDeliverables.js`（5 项已核实成果，逐项标注可用性与核验状态）；旧 `/results` 重定向至 `/project#results`。

### GIS 地图（`/map`，核心）

- 43 项非遗按名录级别标注；默认全境以小圆点平铺全部项目（一项目一点、不聚合），放大到 10 级起切换为带图标的完整图钉。
- 4 条丝路古道（萧关道、环灵道、长安西域道、灵州道）示意线与黄河宁夏段；点击古道飞行聚焦、高亮路线并弹出简介卡，与类别分布、地市分布、历史时期图表联动。
- 地市 / 类别 / 时期 / 等级筛选、时光回放时间轴（与「历史时期」筛选互斥）、距离测量、打印、全屏；筛选变化后地图填色、图例、统计卡片与列表共用一套结果。
- 图例与地图共用图钉（八角花 / 四瓣花 / 实心圆 / 虚线环分别表示国家级 / 自治区级 / 县级 / 待核实），内嵌比例尺；图例、工具栏、底图切换三个浮层可手动折叠，弹窗、气泡、列表或古道聚焦卡打开时自动收起让位。
- 地图 / 列表双视图；支持 `/map?id=5&zoom=12` 深链直达并弹开气泡；筛选与选中状态同步 URL，前进后退可恢复；打印时隐藏无关控件并等待瓦片加载完成。

### 三维数据大屏（`/screen`）

- 深青色全屏大屏，概览数字米白、国家级金色，初始视角 45° 俯视、上北下南；卫星影像 + 高程位移 3D 地形（SRTM 高程 + Sobel 法线），可开关地形分层设色；邻省参照层（甘肃 / 内蒙古 / 陕西）贴合 DEM，可一键隐藏只看宁夏。
- 五市贴地边界与市名 Sprite，悬停鎏金、边界脉冲流光，点击 45° 飞行聚焦；4 条古道贴地流光管线可点击聚焦，联动右栏名录与图表。
- 43 项点位立体标注与点击详情卡（有 3DGS 场景时内嵌查看）；ECharts 环形图、地市柱图、年代图与地图共用类别配色，支持悬停与点击筛选。
- 光效（星尘、点位起伏、脉冲环、飞线）可暂停续播；移动端数据抽屉支持 Esc 与焦点返回；图表附屏幕阅读器文本摘要；卸载时释放 Three.js 与 ECharts 资源。

### 数字档案（`/archive`）

- 三种浏览方式：图文档案（43 条，按类别、级别、地区、时期筛选，支持检索、排序与分页，每页 12 条）、名录索引、传播影像入口；全站搜索 `GlobalSearch` 与档案共用检索字段（名称、名录名、类别、地市、区县、级别、时期、简介、标签），最多展示 8 条结果。

### 非遗详情（`/archive/:id`）

- 叙事式图文排版：项目概述、档案依据、技艺特色（工序节点）、文化价值与传承、丝路关联；另含传承人、坐标、关联古道、地图定位与上一项 / 下一项导航；图集为首图铺满 + 两列网格，灯箱支持左右方向键循环、Esc 关闭，逐图标注来源与署名。
- **文化传播影像**：每条档案内嵌对应传播视频及其平台、作者与传播数据（第 13 号附 2 条延伸影像，第 19 号标注暂缺）。
- **三维体验与场景**：固原民居、固原砖雕、盐池皮影、彭阳窑洞、中卫羊皮筏子入口按档案挂载（见[三维体验](#三维体验)）；3 个 3DGS 实景场景经自托管 `viewer-embed.html`（仅飞行相机）按需加载，不支持 WebGL 或加载失败时保留封面与提示。

### 文化传播（`/communication`）

- 「非遗向外传播影像志」以抖音、哔哩哔哩为观察窗口：传播图景（平台分布、传播主体、传播特征标签）与 4 项观察结论。
- 43 项影像库可按平台、账号类型、特征标签筛选；收录 42 条公开视频（B站 21 / 抖音 21）与第 13 号 2 条同账号延伸影像，每条保留原链接、作者、发布时间与传播数据快照（2027-01-01）。
- 收录口径与版权说明：视频版权归原作者及平台所有，授权待核实；暂缺项如实标注，不做替代性误标。

### 保护路径（`/protection`）

- 环灵道同主题样本与路线距离案例、GIS 支持下的保护建议（分级保护、分类建档、集聚保护、线路串联）、非遗与乡村振兴结合、协同发展路径；`/protection#proximity` 可按古道与 5 / 10 / 25 / 50 / 100 千米缓冲区比较展示点及「标签与最近古道不同」的样本（局部平面点线最短距离，仅作探索样本，不能证明传播关系）。

### 关于我们（`/about`）

- 平台介绍、项目组织与分工（5 类职责，人员未确认前标注「人员待补充」）、项目理念、数据来源与致谢：保留 5667 / 28 / 289 / 39 / 26 五项区域官方统计及政府公开链接，注明「官方统计口径 ≠ 平台收录量」，第三方资源与版权致谢折叠为 `<details>`。
- 其他：404 兜底页；页脚导航标题使用 `h3`。

## 三维体验

| 体验 | 入口 | 核心交互与内容 | 源文件 / 离线成果 |
| --- | --- | --- | --- |
| 固原传统民居营造 | `/archive/35#house` | 选址、动土、打胡墼、砌墙、立木、铺瓦、抹泥七道工序；揭瓦看木架、剖看墙、三合院；走进十五户冬日村落，切换雪晴 / 暮色 / 飘雪 | `prototypes/guyuan-house/`、`outputs/guyuan-house/` |
| 固原砖雕与影壁安装 | `/archive/5#brick` | 《缠枝牡丹》制坯烧砖 → 构图 → 打坯 → 起底 → 细刻 → 拼装上墙；亲手雕中心砖、拖放九砖嵌入影壁；L 隐藏标注、F 专注查看 | `prototypes/guyuan-brick/`（[制作说明](prototypes/guyuan-brick/README.md)）、`outputs/guyuan-brick/` |
| 盐池皮影戏制偶与操演 | `/archive/6#puppet` | 描样、镂刻、敷彩流程与 15 片皮料拼装；拖动操签屈伸摆姿，招手 / 行步 / 亮相；24 秒双人对打（可开关伴奏） | `prototypes/yanchi-puppet/`、`outputs/yanchi-puppet/` |
| 彭阳窑洞三维开挖 | `/archive/14#cave` | 长按开挖（右拖推进、左拖还原）；选址 → 整崖 → 开挖 → 砌券 → 布院五道工序；纵剖 / 透视 / 排水视角、窑脸门贴 | `prototypes/pengyang-cave/`、`outputs/pengyang-cave/` |
| 中卫羊皮筏子装配 | `/archive/3#raft` | 十四囊式羊皮筏子四步装配、结构拆解与入河漂流 | `prototypes/zhongwei-raft/`、`outputs/zhongwei-raft/` |

- 五套体验均由 Three.js 参数化建模，档案页按需载入并支持全屏，不支持 WebGL 2 时自动回退到分步图、静态全景或预览视频。工序、比例、材料与布局均为教学示意，未经实地测绘；依据与参考来源见各档案「档案依据」与原型源码，修改后运行 `node prototypes/<名称>/build.mjs` 重建离线页（加 `--render` / `--film` 重建模型、预览图与演示视频）。
- 开发和构建前，`scripts/sync-viewer.mjs` 会将五套体验与 3DGS 查看器同步到 `public/viewer/`（不纳入版本库）；离线单页、GLB、演示视频与预览图位于 `outputs/`。

### 3DGS 实景场景

| 场景文件 | 对应条目 | 大小 |
| --- | --- | --- |
| `helanyan.sog` | 贺兰砚制作技艺（id 1） | 10.35 MB |
| `huihuaer-a.sog` | 回族花儿（id 2） | 10.31 MB |
| `huihuaer-b.sog` | 回族花儿（id 2） | 9.90 MB |
| `liyuanhao.sog` / `guoshoujing.sog` | 青铜峡黄河祭祀（id 20，区域文化背景） | 9.01 MB / 7.43 MB |

- 三个实景场景由作者本人实地采集、照片经 3D 高斯泼溅（3DGS）重建，可公开发布；`.sog` 由 `splat-transform` 压缩自约 66 MB 的原始 `.ply`（原文件不入库），重新生成：`npx splat-transform <输入.ply> public/models/<输出.sog>`。查看器采用 SuperSplat Viewer，`scripts/sync-viewer.mjs` 按原图机位生成 `*.settings.json` 复现拍摄视角，避免伪 3D 感。

## 技术架构

### 技术栈

- **前端框架**：Vue 3（Composition API + `<script setup>`）+ Vite；Vue Router（History 模式，路由级懒加载）
- **UI 与图标**：Element Plus（按需引入）、Font-GIS + `@iconify/vue`
- **地图与三维**：Leaflet（街道底图用天地图矢量服务、高德矢量兜底；影像 / 地形底图为本地静态图）；Three.js；`@playcanvas/supersplat-viewer`
- **图表、样式与字体**：ECharts、SCSS；fontTools 生成的自托管 WOFF2 子集字体，缺字回退 Noto 与系统字体

### 视觉与字体（方案A·墨韵丝路）

| 角色 | 字体 | 应用位置 |
| --- | --- | --- |
| 标题 | 马善政毛笔楷书 | h1 / h2、各页 Hero 主标题 |
| 副题 | 方正书宋 | Hero 副标题、区块副题 |
| 正文 | 汇文明朝体 | 全站正文、统计数字、Element Plus 组件 |
| 印章 | 峄山碑篆体 | 首页 Hero 右上角朱砂印「丝」 |
| 英文 | Georgia | 英文展示文字 |

- 四款中文字体原有 WOFF2 位于 `public/fonts/`（合计约 2.14 MiB），常用字另存为三份 `*-primary.woff2`；入口仅预加载约 44 KiB 的标题字（`mashanzheng-primary.woff2`）。更新常用字时修改 `scripts/font-chars.json`，在具备 fontTools 与 Brotli 的 Python 环境运行 `python scripts/subset-fonts.py`。
- 字体来自 [dengcao/free-fonts](https://github.com/dengcao/free-fonts) 等免费字体，**商用部署前请自行核查授权条款**。
- Logo 为水墨风八角罗盘徽章：`public/logo.svg`（墨版，favicon）、`public/logo-gold.svg`（鎏金版，导航 / 页脚 / 首页）；全站图标统一使用 [Font-GIS](https://github.com/Viglino/font-gis) 面性图标并继承 `currentColor`。

### 项目结构

```
ningxia-silk-heritage-gis/
├── src/
│   ├── pages/                 # Home / Project / Map / Archive / Detail / Communication / Protection / About / Screen / NotFound
│   ├── components/            # 导航页脚、GlobalSearch、HomeGeoMap、ArtifactViewer、AssemblyViewer、ArchiveVideo、CategoryDonut 等
│   ├── data/                  # 档案、传播影像、古道与边界数据，project/ 项目数据层
│   ├── composables/ utils/    # 跨页选中态、页面动效、图表、地理计算与检索
│   ├── assets/                # basemaps/ 底图、textures/ 地形纹理、行政区 GeoJSON
│   ├── styles/ router/        # 全局样式与字体、路由与逐路由 SEO
│   └── App.vue / main.js
├── prototypes/                # 五套三维体验源码（guyuan-house、guyuan-brick、yanchi-puppet、pengyang-cave、zhongwei-raft）
├── outputs/                   # 各三维体验的离线单页、GLB、演示视频与预览图
├── public/
│   ├── heritage/              # 43 组项目照片
│   ├── videos/                # 42 条传播影像 + 2 条延伸影像（MP4 与 WebP 封面）
│   ├── models/                # 5 个 3DGS .sog 模型与场景 settings；polyhaven/ 停用且构建时排除
│   ├── fonts/                 # 自托管 WOFF2 子集字体
│   ├── viewer-embed.html      # 3DGS 场景嵌入页（仅飞行相机）
│   ├── logo.svg / logo-gold.svg / robots.txt / sitemap.xml
│   └── viewer/                # 查看器静态资源（构建期生成，不纳入版本库）
├── scripts/                   # 字体子集、边界 / 纹理生成、viewer 同步、浏览器回归脚本
├── tests/                     # node:test 单元测试
├── docs/                      # 各阶段审计与验收报告
├── index.html / vite.config.js / vite.geo.js / vite.gis.js / vercel.json / package.json
```

- 分包与地理数据：首页、地图、大屏共用五市边界，`vite.geo.js` 将 GeoJSON 按线段相邻坐标差编码并保留经纬度 7 位小数；地图在开启黄河或行政区填色时按需加载对应数据，滚动到统计区附近再加载 ECharts；Three.js 基础类、渲染器与各扩展按用途分包（`vendor-vue` / `vendor-three` / `vendor-three-core` / `vendor-echarts` / `vendor-zrender`）。

## 数据与来源

- **档案与点位**：汇总于 `src/data/archiveData.js`，导出 `mapArchiveData`（43 条全量口径）供地图、大屏、首页分布图与古道邻近分析共用；1–20 号沿用 `heritageData.js`，21–43 号国家级按中国非遗网详情页 ID 关联 `nationalProfiles.js` / `heritageCatalogue.js`（保留项目原文链接，传承人按姓名、项目、申报地核对）。年代标签为站内整理，缺依据者归入「年代待核实」（可筛选，不参与时间轴播放）；新增 23 条示意点位见 `src/data/archiveGeo.js`（按项目介绍推断，校验落在区县 OSM 边界内，同区县交错偏移），仅用于展示。
- **档案照片**：`public/heritage/NN/`，43 项各 5 张共 215 张（1–20 号 JPG，21–43 号 WebP）；图注、原文与署名见 `src/data/archivePhotos.js`，授权待核实，公开发布前需核对许可。原图备份在本地 `temp/`，重新压缩可运行 `node scripts/photo-review/import.mjs`。
- **文化传播影像**：`src/data/archiveVideos.js`（采集时间 2027-01-01，传播数据为当时快照），视频位于 `public/videos/`（42 条主视频与 2 条延伸影像，已转码为 720p H.264/AAC MP4 与 WebP 封面）。
- **古道与黄河**：4 条丝路古道由项目组绘制、史料依据待核实（灵州道含主线、南线、北线三段）；黄河干流取自 OSM 黄河关系主河道并裁剪为宁夏入境至出境连续段。
- **项目数据层**：`src/data/project/` 集中维护 `projectMeta`、`contact`、`dataSources`（5 项官方统计 5667 / 28 / 289 / 39 / 26 与口径说明）、`projectDeliverables`（5 项已核实成果）、`projectPartners`。
- **底图、边界与纹理**：二维影像与地形底图位于 `src/assets/basemaps/`（外围概览覆盖东经 95.625°–118.125°、北纬 27.059°–45.089°，9 级起按视野叠加宁夏核心区四块高清图）；五市边界、自治区轮廓与邻省参照层由 `scripts/fetch-osm-boundaries.mjs` 抓取拼接，`scripts/build-ningxia-textures.mjs` 生成 `src/assets/ningxia-cities.json`、`src/assets/ningxia-outline.json`、`src/data/ningxia-cities.geo.json`、`src/data/ningxia-neighbors.geo.json` 及 `src/assets/textures/` 下的卫星影像 / SRTM 高程 / 法线纹理（按轮廓遮罩；三维卫星纹理 EOX Sentinel-2 z=9 已裁切、重采样）。

## 开发与部署

### 快速开始

环境要求：Node.js 22+（与锁文件中的 `@playcanvas/splat-transform` 要求一致）。

```bash
npm ci                # 安装依赖
npm run dev           # 开发服务器，默认 http://localhost:3000（端口占用自动递增）
npm run build         # 生产构建，输出 dist/
npm run preview       # 本地预览生产构建
npm run test:all      # 单元测试 + 构建 + 浏览器回归（档案、地图、路由）
```

- 浏览器回归默认查找本机 Chrome、Edge 或 Chromium，也可通过 `CHROME_PATH` 指定；已有生产构建时可单独运行 `npm run test:browser`；无 WebGL 2 时验证降级提示，完整模型加载与重试需在支持 WebGL 2 的环境测试。
- 街道底图使用天地图服务，替换 key 请修改 `src/pages/Map.vue`（影像和地形底图不需要地图服务 key）；`npm run sync:viewer` 可手动同步 `public/viewer/`，三维体验与字体重建命令见[三维体验](#三维体验)与[视觉与字体](#视觉与字体方案a墨韵丝路)。

### 部署

项目为纯静态站点，构建产物在 `dist/`。仓库内置 `vercel.json`：SPA History 路由回退至 `index.html`、`/assets/` 一年 immutable 强缓存、基础安全响应头 `X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`、`X-Frame-Options: SAMEORIGIN`。其他平台（如 Nginx）同样需要配置前端路由回退：

```nginx
location / {
  try_files $uri $uri/ /index.html;
}
```

### SEO 与无障碍

- 每个路由配置独立 `<title>`、描述、Open Graph / Twitter 分享元数据（`src/router/index.js`），详情页标题与描述取自真实档案；动态筛选参数 URL 的 canonical 归一到无参数基础路由；`robots.txt` 与 `sitemap.xml` 仅收录真实可索引页面，404 标记 `noindex, nofollow`。
- 地图详情弹窗具备 `dialog` / `aria-modal` 语义与焦点管理，支持 Esc 关闭并恢复焦点；列表项与工具栏按钮可键盘访问并具可访问名称；项目概况选项卡完整实现 WAI-ARIA Tabs；大屏图表提供 `sr-only` 摘要。
- 系统「减少动态效果」适用于相机飞行、图表入场和页面过渡，大屏光效由地图上方按钮单独控制；章节锚点偏移与吸顶导航一致（桌面 132px、≤768px 124px）。

### 浏览器支持

Chrome / Edge（推荐）、Firefox、Safari；适配桌面与移动端，并对「减少动态效果」做降级。3DGS 查看与五套三维体验需要 WebGL 2，不支持时回退到封面、分步图或预览视频。

## 许可与致谢

### 许可证

本项目为大学生创新创业训练计划项目演示版本。

### 第三方资源

- 地图图标 [Font-GIS](https://github.com/Viglino/font-gis) by Jean-Marc Viglino · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- 三维查看器 [SuperSplat Viewer](https://github.com/playcanvas/supersplat-viewer) 与转换工具 [splat-transform](https://github.com/playcanvas/splat-transform) © PlayCanvas · [MIT](https://opensource.org/licenses/MIT)；三维体验与三维大屏使用 [Three.js](https://github.com/mrdoob/three.js) · [MIT](https://opensource.org/licenses/MIT)
- 器物三维预览模型 [Poly Haven](https://polyhaven.com/) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)（已停用的通用器物源文件位于 `public/models/polyhaven/`，保留供台账核对，构建时排除）
- 三维实景场景由作者本人实地采集，可公开发布；档案照片与传播视频版权归原作者及平台所有，授权待核实，公开发布前需核对许可与署名
- 字体来自 [dengcao/free-fonts](https://github.com/dengcao/free-fonts) 等免费字体，商用前请核查授权

### 底图与数据许可

- 影像底图 [EOX Sentinel-2 cloudless](https://cloudless.eox.at/) by EOX IT Services GmbH：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，本站已裁切分图并作本地修改，地图内标注 “Contains modified Copernicus Sentinel data 2016”
- 三维地形卫星纹理 [EOX Sentinel-2 cloudless 2016](https://cloudless.eox.at/) by EOX IT Services GmbH：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，署名 “EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016), CC BY 4.0”
- 地形底图 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)，SRTM 高程数据 courtesy of the [U.S. Geological Survey](https://www.usgs.gov/)
- 街道底图 [天地图](https://www.tianditu.gov.cn/)（按其服务条款使用并保留“天地图”署名），降级备用 [高德地图](https://www.amap.com/)（按其服务条款使用）
- 行政边界、黄河水系与区县点位比对底稿：[OpenStreetMap](https://www.openstreetmap.org/copyright) contributors：[ODbL 1.0](https://www.openstreetmap.org/copyright)，须署名 “© OpenStreetMap contributors”（`src/data/geographicEvidence.js` 中标记 `reuse: 'odbl-1.0'`）

### 联系方式

站内暂未开放公开联系渠道（与「关于我们」页及页脚一致）；项目讨论与问题反馈请通过 GitHub [Discussions](https://github.com/xmlcjc/ningxia-silk-heritage-gis/discussions) 或 [Issues](https://github.com/xmlcjc/ningxia-silk-heritage-gis/issues)。
