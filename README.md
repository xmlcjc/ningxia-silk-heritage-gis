# 宁夏丝路非遗地理志

基于 GIS 与 WebGIS 的宁夏丝路非物质文化遗产数字化保护、时空可视化与传播展示平台。

🔗 **线上体验**：https://ningxia-silk-heritage-gis.vercel.app
🌐 **三维数据大屏**：https://ningxia-silk-heritage-gis.vercel.app/screen
💬 **讨论交流**：[Discussions](https://github.com/xmlcjc/ningxia-silk-heritage-gis/discussions) ｜ 🐛 问题反馈：[Issues](https://github.com/xmlcjc/ningxia-silk-heritage-gis/issues)

**目录**：[项目简介](#项目简介) · [技术栈](#技术栈) · [视觉与字体](#视觉与字体方案a墨韵丝路) · [项目结构](#项目结构) · [功能模块](#功能模块) · [快速开始](#快速开始) · [数据说明](#数据说明) · [SEO 与无障碍](#seo-与无障碍) · [部署](#部署) · [联系方式](#联系方式) · [浏览器支持](#浏览器支持) · [许可证](#许可证) · [第三方资源](#第三方资源)

## 项目简介

本项目以宁夏丝绸之路沿线非物质文化遗产为研究对象，运用 GIS 空间分析技术，系统搜集、整理宁夏丝路非遗资源，构建非遗地理信息数据库；通过 WebGIS 技术实现非遗资源的时空可视化展示，并探索“非遗保护 + 乡村振兴 + 文旅融合”的协同发展路径。

## 技术栈

- **前端框架**：Vue 3（Composition API + `<script setup>`）+ Vite
- **UI 组件库**：Element Plus
- **路由**：Vue Router（History 模式）
- **地图引擎**：Leaflet —— 街道底图使用天地图矢量服务并以高德矢量兜底，影像和地形底图使用随站点发布的静态图片
- **三维引擎**：Three.js —— 卫星影像 + 高程位移的 3D 地形、市域边界、丝路古道与三维数据大屏
- **数据可视化**：ECharts
- **样式**：SCSS
- **自托管字体**：fontTools 生成本地 WOFF2 子集，缺字沿用 Noto 与系统字体回退

## 视觉与字体（方案A·墨韵丝路）

| 角色 | 字体 | 应用位置 |
| --- | --- | --- |
| 标题 | 马善政毛笔楷书 | h1 / h2、各页 Hero 主标题 |
| 副题 | 方正书宋 | Hero 副标题、区块副题 |
| 正文 | 汇文明朝体 | 全站正文、统计数字、Element Plus 组件 |
| 印章 | 峄山碑篆体 | 首页 Hero 右上角朱砂印「丝」 |
| 英文 | Georgia | 英文展示文字 |

四款中文字体的原有 WOFF2 文件位于 `public/fonts/`，合计约 2.14 MiB。首页、档案、地图和大屏使用的常用字另存为三份 `*-primary.woff2`。入口仅预加载约 44 KiB 的标题字，浏览器按实际用字加载正文、副标题及扩展字形。

维护常用字时更新 `scripts/font-chars.json`，在已安装 fontTools 和 Brotli 的 Python 环境中运行 `python scripts/subset-fonts.py`，同时更新三份字体与 `src/styles/_fonts.scss`。常规构建直接使用生成结果，无需 Python。

字体文件来源于 [dengcao/free-fonts](https://github.com/dengcao/free-fonts) 等免费字体，**商用部署前请自行核查各字体授权条款**。

### 站点 Logo 与图标

- 站点 Logo 为水墨风**八角罗盘徽章**（内嵌宁夏地图、贺兰山与丝路元素），提供两版 SVG：`public/logo.svg`（深色墨版，用于 favicon）与 `public/logo-gold.svg`（鎏金版，用于导航栏、页脚与首页 Hero 大徽章）
- 页面徽章与功能图标统一使用 [Font-GIS](https://github.com/Viglino/font-gis) 图标库，面性填充 + `currentColor` 继承，徽章 16px 图标 / 24px 圆底、区块装饰 18px 图标 / 40px 圆底，全站尺寸与视觉权重一致


## 项目结构

```
ningxia-silk-heritage-gis/
├── src/
│   ├── components/            # 公共组件
│   │   ├── LayoutHeader.vue   # 顶部导航
│   │   ├── LayoutFooter.vue   # 页脚
│   │   ├── ArtifactViewer.vue # 实景三维场景（3D 高斯泼溅）查看器
│   │   └── ArtifactModel.vue  # 器物三维预览组件（预留）
│   ├── pages/                 # 页面组件
│   │   ├── Home.vue           # 首页
│   │   ├── Project.vue        # 项目概况
│   │   ├── Map.vue            # GIS 地图
│   │   ├── Archive.vue        # 数字档案列表
│   │   ├── Detail.vue         # 非遗详情页
│   │   ├── Protection.vue     # 保护路径
│   │   ├── About.vue          # 关于我们
│   │   ├── Screen.vue         # 三维数据大屏（全屏沉浸路由 /screen）
│   │   └── NotFound.vue       # 404 兜底页
│   ├── data/
│   │   ├── heritageData.js            # 非遗图文数据、古道、三维模型索引
│   │   ├── yellow-river.geo.json      # 黄河宁夏段干流中心线
│   │   ├── artifactModels.js          # 器物模型对应关系（当前停用）
│   │   ├── ningxia-neighbors.geo.json # 邻省（甘肃/内蒙古/陕西）行政边界（OpenStreetMap）
│   │   └── project/                   # 项目概况单一数据层
│   │       ├── projectMeta.js         # 项目名称、定位、联系方式
│   │       ├── dataSources.js         # 官方统计数字与来源链接
│   │       └── projectDeliverables.js # 5 项项目成果与核验状态
│   ├── composables/
│   │   └── useGlobalSelection.js      # 地图 / 大屏 / 档案列表跨页选中态联动
│   ├── assets/
│   │   ├── ningxia-cities.json  # 五地市行政边界 GeoJSON（OpenStreetMap）
│   │   ├── ningxia-outline.json # 自治区轮廓 GeoJSON（OpenStreetMap）
│   │   └── textures/          # 卫星影像 / 高程 / 法线地形纹理
│   ├── styles/
│   │   └── main.scss          # 全局样式与主题变量
│   ├── router/
│   │   └── index.js           # 路由配置
│   ├── App.vue
│   └── main.js
├── scripts/
│   ├── fetch-osm-boundaries.mjs  # OpenStreetMap 行政区 relation 抓取与拼接
│   ├── build-ningxia-textures.mjs # 地形纹理与市域边界数据生成脚本
│   └── sync-viewer.mjs            # 三维查看器静态资源同步（predev/prebuild 自动执行）
├── public/
│   ├── heritage/              # 43 组项目照片（封面、列表缩略图和图集）
│   ├── models/                # 5 个 .sog 文件，含 3 个场景与 2 个区域文化背景模型
│   │   └── polyhaven/         # 停用的通用器物源文件，构建时排除
│   ├── fonts/                 # 方案A 自托管子集字体（woff2）
│   ├── logo.svg / logo-gold.svg # 八角罗盘徽章 Logo（墨版 / 鎏金版）
│   ├── robots.txt / sitemap.xml # 搜索引擎抓取与站点地图
│   ├── viewer/                # 三维查看器静态页（构建期生成，不纳入版本库）
│   └── viewer-embed.html      # 三维场景嵌入页（仅飞行相机）
├── index.html
├── package.json
├── vite.config.js
└── vercel.json
```

## 功能模块

### 首页
项目简介、数据概览、创新亮点、研究进度时间线、GIS 地图预览与项目成果展示；核心功能含「文物三维场景展示」卡片（悬停有提示文案），项目成果区含数据库、GIS 地图、白皮书、三维数据大屏与三维场景展示 5 项成果；Hero 顶部居中大号罗盘徽章、右上角朱砂印章，快捷导航提供三维大屏入口。研究路径保留 3 步摘要，并附「查看技术路线」链接直达项目概况的技术路线章节。

### 项目概况
页面按「项目介绍 → 项目基础 → 研究内容 → 技术路线 → 创新特色 → 项目成果 → 未来展望」7 个章节组织，全页仅一套吸顶章节导航（桌面吸顶、窄屏横向滚动并带渐隐提示）：

- Hero 提供「查看项目成果 / 了解项目内容」两个直达入口
- 「项目基础」选项卡实现完整 Tabs 语义：`tablist` / `tab` / `tabpanel`、roving tabindex、方向键与 Home / End 切换、品牌金色焦点环
- 创新点采用「常规做法 / 本项目做法 / 实际价值」对比式排版；未来展望标注「持续完善 / 计划」状态
- 项目成果按统一数据层展示 5 项成果：3 项可点击入口（GIS 地图、数字档案、三维大屏）+ 2 项静态数据资源，静态卡明确标注「不可点击」，不伪造链接
- 锚点落点与吸顶导航对齐（桌面 132px、≤768px 124px），章节小标题不被遮挡

### GIS 地图（核心）
- 43 项非遗点位按名录级别标注（国家级、自治区级、县级、待核实）；新增 23 项的示意坐标按项目介绍推断并落在对应区县边界内，同区县点位已错开
- 4 条由项目组绘制、史料依据待核实的丝路古道示意线：**萧关道、环灵道、长安西域道、灵州道**，以及黄河宁夏段真实河道
- 点击古道：视角飞行居中，选中路线加粗高亮、其余古道与非沿线点位弱化，古道简介卡片弹出（里程、沿线非遗）
- 古道与下方 ECharts 图表联动（类别分布、地市分布、历史时期），再次点击取消联动
- 在 `/protection#proximity` 可按 5、10、25、50、100 千米半径比较古道缓冲区内的展示点，也可对比线路标签与空间最近的古道。按局部平面点线最短距离计算，支线独立处理，边界计入。示意点、线和半径仅用于探索样本，不能证明传播关系。
- 年代标签属于站内整理结果。缺乏年代依据的条目（含青铜峡黄河祭祀）单列为“年代待核实”，可筛选，不参与时间轴播放。
- 古道名称标签带屏幕空间碰撞检测与自动避让
- 地市 / 类别 / 时期 / 等级多维度筛选、时光回放时间轴、点位详情弹窗；时间轴与「历史时期」筛选互斥，避免规则冲突产生零结果
- 默认全境视图以小圆点平铺全部 43 个项目（一个项目一个点，不用数字聚合），放大到 10 级起自动切换为带图标的完整图钉，点位仍可点击进入详情页
- 筛选变化后地图填色、图例、统计卡片与项目列表共用同一套结果，数据口径一致
- 工具栏：缩放至全图、距离测量、打印、全屏；图例与地图共用同一套图钉。八角花、四瓣花、实心圆和虚线环分别表示国家级、自治区级、县级和待核实。图例内含比例尺，可按级别筛选
- 打印时自动隐藏导航、筛选与工具栏，保留地图、图例、比例尺与数据来源说明，并等待瓦片加载完成后再输出
- 支持地图视图 / 列表视图切换：标记弹窗顶部带项目缩略图；列表视图以缩略图、等级徽章与标签胶囊呈现，点击列表项弹出左图右文的快速预览弹窗
- 支持从非遗详情页深链直达（`/map?id=5&zoom=12`，项目 ID 优先于旧链接中的坐标），地图自动飞行到项目坐标并弹开信息气泡
- 地图与大屏在 URL 中保留项目、地市、古道、类别、级别和时期，地图还记录关键词与时间轴开关。选中项目、地市或古道会新增历史记录，输入和回放更新当前记录。前进、后退和刷新时只恢复符合筛选的详情

### 三维数据大屏（`/screen`）
大屏采用深青色背景，概览数字为米白色，国家级点位用金色突出。初始视角为 45° 俯视，上北下南。
- 卫星影像 + 高程位移（displacement）构建真实起伏的 3D 地形，配 SRTM 高程与 Sobel 法线纹理
- **地形分层设色**（可开关）：沿 DEM 按海拔叠加色带（低海拔绿 → 黄土高原黄 → 贺兰山顶白），采用世界空间中心差分法线保证顶视与斜视下起伏层次一致
- 周边省级行政区参照层（甘肃 / 内蒙古 / 陕西），以圆盘边界裁切并径向淡出；参照层填充与省界线统一贴合 DEM 地形，与宁夏五市省界无缝衔接；省名锚点经"点在多边形内"校验落在真实省界内；可一键隐藏切换为仅看宁夏
- 五地市行政边界贴地渲染，市名 Sprite 标签始终面向相机；鼠标悬停时市域鎏金、边界**单点脉冲流光**（沿边界匀速跑动一个亮点）；点击相机 45° 飞行聚焦
- 4 条丝路古道（萧关道、环灵道、长安西域道、灵州道三段）以 Catmull-Rom 平滑曲线 + 贴地流光管线呈现，各配主题色名称标牌；支持点击聚焦，聚焦后右栏名录、环形图、年代图、地市柱图自动联动（沿线项目收敛、柱图高亮）
- 43 项非遗点位立体标注，支持鼠标悬停提示与点击查看；点击标记弹出项目详情卡片，有场景预览的条目内嵌三维查看，区域文化背景模型从完整档案进入。没有对应模型的条目保留文字提示
- 右下角图例、返回主站；组件卸载时自动释放 Three.js 几何体 / 材质 / 纹理与 ECharts 实例
- **光效** 默认播放星尘漂浮、点位起伏、脉冲环和飞线流光。点击地图上方的光效按钮可暂停，再次点击从原处继续。手机上仅显示暂停或播放图标。
- **图表交互** 地图和大屏共用同一套类别配色。悬停环形图或类别名称可看占比，悬停柱条可看数量。系统开启「减少动态效果」时，镜头切换和图表入场不播放位移动画，悬停保留短暂的颜色渐变。
- **移动端数据抽屉**：左/右栏可通过顶栏按钮切换，配半透明遮罩、44px 关闭按钮，支持 Esc 关闭、点击遮罩关闭，关闭后焦点返回触发按钮；1024 横屏默认展开左栏，首屏即可看到统计数据
- 三个 ECharts 图表均提供屏幕阅读器可读的文本摘要，左右面板带 `aria-label`，展开状态通过 `aria-expanded` / `aria-controls` 同步

### 数字档案
全站搜索和数字档案共用检索字段，支持名称、名录名、类别、地市、区县、级别、时期、简介与标签。全站浮层最多列出 8 条，档案每页展示 12 条。越界页码自动校正至有效范围。

### 非遗详情
叙事式图文排版：项目概述首字下沉、技艺特色以工序流程节点串联、文化价值与传承、丝路关联；**场景展示**区块可交互浏览实景扫描场景；图集为「首图铺满 + 两列网格」布局，点击进入灯箱查看大图（支持左右方向键循环切换、ESC 关闭）。另含传承人、地理坐标、关联古道、地图定位侧栏、相关项目推荐与上一项 / 下一项导航。

**场景展示**：仅对已采集三维场景的非遗项目显示。场景由实景照片经 3D 高斯泼溅（3DGS）重建，通过自托管嵌入页 `public/viewer-embed.html` 承载：**仅保留飞行相机**（隐藏环绕 / 行走相机与动画播放控件，并锁定模式防止切换），支持拖动环视、滚轮缩放与全屏。为控制首屏体积，查看器默认只显示封面，点击「载入三维场景」后才按需加载，且查看器代码不进入首屏主包；浏览器不支持 WebGL 或场景加载失败时保留封面并给出提示。

### 项目成果（`/project#results`）
项目概况页「项目成果」栏目按统一数据层展示 5 项已核实成果：GIS 动态地图、数字档案、三维数据大屏、非遗项目数据与三维场景资源，并标注核验状态。旧 `/results` 链接会重定向到该栏目。

### 关于我们
平台定位说明、项目组织与分工、项目理念、数据来源与致谢：

- Hero 以一句固定身份说明定位平台，并链接到项目概况的项目介绍章节
- 「项目组织与分工」列出项目统筹、数据整理、平台开发、内容核验、学术指导 5 类职责；人员信息未正式确认前统一标注「人员待补充」，不虚构姓名
- 数据来源区保留 5667 / 28 / 289 / 39 / 26 五项区域官方统计与对应的政府公开来源链接，并注明「官方统计口径 ≠ 平台收录量」；窄屏下逐行来源改为编号引用 + 底部统一来源清单
- 开源资源与版权致谢折叠为原生 `<details>`，键盘 Enter / Space 可展开

### 保护路径
现状分析（传承断层、传播不足、资料分散、空间分布不均）、GIS 支持下的保护建议（分级保护、分类建档、集聚保护、线路串联）、非遗与乡村振兴结合（非遗 + 旅游、非遗 + 社区）与协同发展路径（资源普查 → 价值评估 → 规划制定 → 实施推广）四个部分。

### 其他页面
404 兜底页；页脚导航标题使用 `h3`，避免与正文标题大纲同级。

## 快速开始

环境要求：Node.js 22+（与当前锁文件中的 `@playcanvas/splat-transform` 要求一致）。

```bash
# 安装依赖
npm ci

# 启动开发服务器（默认 http://localhost:3000，端口被占用时 Vite 自动递增）
npm run dev

# 构建生产版本（输出至 dist/）
npm run build

# 本地预览生产版本
npm run preview

# 单元测试、构建和浏览器回归（档案、地图、路由、三维加载和故障恢复）
npm run test:all
```

浏览器回归使用独立的临时配置，默认查找本机 Chrome、Edge 或 Chromium，也可通过 `CHROME_PATH` 指定可执行文件。已有生产构建时可单独运行 `npm run test:browser`。无 WebGL 2 时验证降级提示，完整模型加载与重试需在支持 WebGL 2 的环境中测试。

> 街道底图使用天地图服务，如需替换可在 `src/pages/Map.vue` 中更换为自己的天地图浏览器端 key。影像和地形底图不需要地图服务 key。

### 前端分包与地理数据

- 首页、GIS 地图和三维大屏共享同一份五市边界。Vite 通过 `vite.geo.js` 加载原始 GeoJSON，按线段的相邻坐标差编码，保留经纬度小数点后七位。超出可无损表示的精度时构建会报错。地理校验和纹理生成仍读原文件。
- GIS 地图在开启黄河或行政区填色时加载对应数据，滚动到统计区附近再加载 ECharts。三维大屏直接加载统计图表。Three.js 的基础类、WebGL 渲染器和扩展按照用途拆分。
- `npm run test:all` 覆盖地理数据往返一致性、按需图层与图表加载，以及三维大屏降级显示。

## 数据说明

二维地图的影像和地形底图位于 `src/assets/basemaps/`。外围概览覆盖东经 95.625°–118.125°、北纬 27.059°–45.089°，宁夏核心区保留更细的底图。地图缩放到 9 级起，按视野叠加核心区的四块高清图，核心区图幅由 2048 × 2816 提升到 4096 × 5632。影像来自 [EOX Sentinel‑2 cloudless 2016](https://new.eox.at/2017/08/sentinel-2-global-cloudless-mosaic/)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）。地形由 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 的 Terrarium 和 GeoTIFF 高程数据生成晕渲及分层设色，SRTM 数据由美国地质调查局提供。

图文档案由 `src/data/archiveData.js` 汇总。地图、三维大屏、首页分布图与古道邻近分析统一读取其导出的 `mapArchiveData`（43 条全量口径）。新增 23 条国家级档案的示意点位见 `src/data/archiveGeo.js`，坐标按项目介绍推断并校验落在对应区县 OSM 边界内；同区县点位已做交错偏移，避免重合。

- 43 条图文档案中，28 条为国家级、9 条为自治区级、1 条为县级，另有 5 条地方文化资料待核。名录索引按条目计数，允许多个条目对应一份图文档案。
- 新增的 23 条国家级档案（ID 21–43）按中国非遗网详情页 ID 关联 `src/data/nationalProfiles.js` 和 `src/data/heritageCatalogue.js`，同编号子项分开记录。每条保留项目原文链接，传承人按姓名、项目和申报地核对。
- 项目照片位于 `public/heritage/NN/`。原有 20 项沿用 JPG（封面 `cover.jpg`、缩略图 `thumb.jpg`、图集 `01.jpg` 等），新增 23 项使用 WebP（`cover.webp`、`thumb.webp`、`01.webp` 等），43 项各 5 张、共 215 张照片。首张照片用作封面并另生成列表缩略图，其余 4 张按顺序编入图集。全部 43 项均设地图示意点，新增 23 项示意坐标按项目介绍推断，仅用于展示。
- 全部照片的图注、原文和已知署名见 `src/data/archivePhotos.js`（1–20 号为 JPG 路径，21–43 号为 WebP 路径）。详情页、灯箱、图片 `alt` 与素材台账共用这些记录，逐图标注来源。照片使用授权待核实，公开发布前需核对许可和署名。日常构建直接使用本地成品，无需访问来源网站。
- 如需重新压缩照片，保留本地 `temp/real-photos/raw/` 下对应的原图，运行 `node scripts/photo-review/import.mjs`。1–20 号原图与改版前旧图的备份在 `temp/heritage-backup-before-photos-1-20/`，仅用于本地对照。
- 4 条丝路古道坐标（灵州道含主线、南线、北线三段）
- 黄河宁夏段干流中心线取自 [OpenStreetMap 黄河关系](https://www.openstreetmap.org/relation/171843) 的主河道，按本项目宁夏边界取入境至出境的连续段。© OpenStreetMap contributors，[ODbL 1.0](https://www.openstreetmap.org/copyright)
- 类别、地市、时期、等级等字典数据
- 3 件场景与 2 件区域文化背景模型索引。青铜峡黄河祭祀（id 20）档案中的李元昊、郭守敬模型用于介绍区域文化背景
- `src/data/artifactModels.js` 已停用通用器物映射。`public/models/polyhaven/` 下的 8 套源文件保留供台账核对，Vite 生产构建排除此目录

三维大屏、首页与 GIS 地图所用的五地市行政边界（`src/assets/ningxia-cities.json`、`src/data/ningxia-cities.geo.json`）、自治区轮廓（`src/assets/ningxia-outline.json`）及邻省参照层（`src/data/ningxia-neighbors.geo.json`）均取自 OpenStreetMap 行政区 relation，由 `scripts/fetch-osm-boundaries.mjs` 抓取、拼接并在生成阶段将邻省几何裁剪到宁夏周边后输出，`scripts/build-ningxia-textures.mjs` 负责生成上述四个文件。地形纹理（卫星影像 / SRTM 高程 / 法线，位于 `src/assets/textures/`）按自治区轮廓做了透明遮罩裁剪。

其中三维地形卫星纹理 `src/assets/textures/nx_sat.webp` 取自 EOX Sentinel-2 cloudless 2016（`s2cloudless_3857` 图层，Web Mercator / EPSG:3857，z=9），[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，署名：EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016), CC BY 4.0。本站已裁切、重采样并按轮廓遮罩，三维大屏与首页示意图内均展示上述署名。

行政边界与区县点位比对底稿采用 OpenStreetMap 数据，许可为 [ODbL 1.0](https://www.openstreetmap.org/copyright)，须署名 “© OpenStreetMap contributors”。数据层 `src/data/geographicEvidence.js` 中该来源标记为 `reuse: 'odbl-1.0'`。

### 固原传统民居三维营造

从 `/archive/35#house` 进入体验。点击「开始营造」后，上拖模型上的红色箭头或点按下一步，依次完成选址、动土、打胡墼、砌墙、立木、铺瓦与抹泥。碱砖与胡墼错缝垒起，檐柱落在柱础上，横梁、檩木、椽子与瓦片随后逐件就位。七道工序可以单独选择，也能连续播放。完成主房后可揭瓦看木架、剖看东山墙或展开三合院。

在三合院点击「走进村落」，或直接打开 `/viewer/house/index.html?view=village`。镜头拉远后，中央保留刚建好的三合院，另外十四户分布在村道两侧。点选院落拉近观察，点击「返回全村」复位。「雪晴」「暮色」「飘雪」可以在同一视角切换。无 WebGL 2 时也能查看三种天气的静态全景。

拖动旋转，滚轮或双指缩放，按住 Shift 拖动平移。聚焦画布后可用方向键旋转、加减键缩放、Home 复位、数字键 1 至 7 选工序、回车推进。「动效」默认遵循系统设置，可以手动开启。再次点选同一道施工工序会重播该步。设备不能使用 WebGL 2 时，自动切换到同一模型渲染的分步图。

营造工序、双坡顶主房、单坡顶偏房及墙体用料参考[中国非遗网的项目介绍](https://www.ihchina.cn/project_details/23607.html)。墙脚取四层碱砖。尺寸、门窗、梁架细节与院内陈设均为教学示意，未经实地测绘。

村落远山取自 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 的[固原附近 Terrarium 瓦片](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/6514/3213.png)（SRTM 数据由美国地质调查局提供）。高程瓦片保存在 `textures/terrarium-13-6514-3213.png`。近景台地、梯田、道路、十五户院落布局和冬季光照由程序生成，仅用于说明院落与村落的空间关系。

- `prototypes/guyuan-house/` 保存 Three.js 参数化模型、交互和渲染脚本。开发和构建前，`scripts/sync-viewer.mjs` 会生成 `public/viewer/house/` 供档案按需加载。
- `outputs/guyuan-house/index.html` 可离线打开。`guyuan-house.glb` 是带贴图的单户三合院，`guyuan-house.mp4` 是从选址到村落的无声演示。`village.png`、`dusk.png` 和 `snow.png` 分别为三种天气的预览图。
- 运行 `node prototypes/guyuan-house/build.mjs` 重新打包离线页。修改模型后加 `--render` 重建 GLB 和预览图，加 `--film` 重建视频。渲染需要 Chrome 或 Edge，视频编码另需 FFmpeg。材质文件已随项目提供，可用 `textures.py` 和 NumPy、SciPy、Pillow 重新生成。

### 固原砖雕与影壁安装

点「隐藏标注」或按 L 可关闭注释框和引线。点「专注查看」或按 F 可将模型铺满展示区，按 Esc 返回。也可从 `/viewer/brick/index.html?view=yard&focus=1` 直接查看无标注的三合院。

从 `/archive/5#brick` 打开《缠枝牡丹》。点「从头看制作」可看制坯烧砖、构图、打坯、起底、细刻和拼装。点「看砖雕上墙」可直接观察壁心对位、院门视角和三合院全景。拖动进度条可以回看。观众也能亲手雕刻中心砖、拖放另外八块，并把拼好的砖雕嵌入影壁。

模型按[中国非遗网的固原砖雕资料](https://www.ihchina.cn/art/detail/id/14018.html)演示刻活。九砖纹样、木模、剖开的砖窑和院门内影壁均为教学设计。院落复用 `prototypes/guyuan-house/` 的民居模型和材质。

开发和构建前会同步 `public/viewer/brick/`。离线网页、砖雕和院落两个 GLB、51 秒无声视频与对照图放在 `outputs/guyuan-brick/`。修改与验证方法见 [砖雕制作说明](prototypes/guyuan-brick/README.md)。

### 盐池皮影戏三维制偶与操演

在 `/archive/6#puppet` 打开制偶体验。点播放观看制作全过程，也可单独选「描样」「镂刻」「敷彩」，看扶皮的手和持笔、持刀的手逐片操作。默认描样 6 秒、镂刻 7 秒、敷彩 6 秒，连同自动缀合共 25 秒。工序内可拖动进度、变速或重演。选「亲手拼装」或「缀合」，把下方 15 片皮料逐件拖到对应轮廓，或先选皮片再点画布上的红圈。支持撤回、重拼和在画布上按回车逐片安装。

操演时拖动两手或手签可屈伸双臂，拖动头部、身段和靴子可摆姿势。可选择招手、行步或亮相，再切换「幕影」调节灯距。拖动空白处可旋转，滚轮或双指可缩放，放大后拖动空白处可平移。画布获得焦点后可用方向键转动视角、加减键缩放、空格键播放或暂停。无 WebGL 2 时保留皮片投影与操演交互。

「双人对打」播放 24 秒新编幕影，可暂停、拖动进度、开关伴奏或退场。点「原图」对照《宁夏非物质文化遗产名录》中的皮影戏偶插图（06a5）和西吉皮影合照右一（06a3）。未确认是盐池原件。两套模型按图提取并调整方向、色调。主影偶的侧脸与五官用 `prototypes/yanchi-puppet/profile.svg` 补绘，导出时合入头茬再提取轮廓。关节与遮挡处为教学补配，第二件的四肢和兵器借用第一件的形制。伴奏为 Sound 生成的原创器乐。

运行时用 Three.js 加载 GLB，第二套影偶与伴奏在开始对打时载入。`npm run sync:viewer` 同步到 `public/viewer/puppet/`。离线单页、两套 GLB、预览图和带伴奏的 `puppet-demo.mp4` 位于 `outputs/yanchi-puppet/`。

需要改动影偶时，依次执行 `node prototypes/yanchi-puppet/export.mjs`、`node prototypes/yanchi-puppet/render.mjs`、`node prototypes/yanchi-puppet/bundle.mjs` 和 `node prototypes/yanchi-puppet/verify.mjs`。第一步需要 Python、NumPy、OpenCV 和 Shapely。预览图使用本机 Chromium 渲染，另加 `--film` 可通过 FFmpeg 导出视频。日常网站构建使用已导出的模型和封面。

### 彭阳窑洞三维开挖

从 `/archive/14#cave` 打开靠崖式窑洞。在成品画面长按「按住开挖」便会从窑口向里挖。按住时往右拖加快施工，往左拖逐步还原，松手停在当前位置。也可长按下方的选址、整崖、开挖、砌券或布院，从该环节开始操作。轻点节点查看该步成果，拖动时间轴回看任意进度。主按钮获得焦点时，左右键可小步回退和前进。

默认从秋日黄土塬上的小路看向院落。拖动旋转，滚轮或双指缩放，按住 Shift 拖动平移。切换至「窑脸」后放大可看正贴的福字，点击木门开合门扇。纵剖和透视时，邻近土坡与柴篱自动隐藏。排水视角的箭头指示墙后浅沟的分流方向，只在该视角显示。聚焦画布后用方向键环视，加减键缩放，空格播放或暂停。设备无法使用 WebGL 2 时，自动切换为带场景的分步图。

五道工序沿用本站彭阳窑洞营造技艺档案，项目身份见[彭阳县政府公布的第二批县级名录](https://www.pengyang.gov.cn/xxgk_13872/zc/wjfb/xzfwj/202307/t20230704_4165950.html)。炕灶相连、对面摆桌、窑掌储粮的室内布局参考[央广网刊载的陇东窑洞记述](https://www.cnr.cn/gsfw/gsxw/jzgc/201401/t20140121_514706752.shtml)。洞室比例、崖畔土墙与浅沟、院树及起居陈设均为教学示意，未经实地测绘。

- `prototypes/pengyang-cave/` 保存 Three.js 模型、交互和材质。开发与生产构建前，通过 `scripts/sync-viewer.mjs` 同步到 `public/viewer/cave/`，仅在靠近档案中的三维区域时载入。
- `outputs/pengyang-cave/` 包含单文件离线页 `index.html`、带贴图的窑洞本体 `pengyang-cave.glb`、无声演示 `pengyang-cave.mp4`、门贴特写 `door.png` 和静态回退图集 `plates/`。网页中的远山、梯田和天空由 `landscape.js` 在本地生成，地形未经测绘。
- `node prototypes/pengyang-cave/build.mjs` 重新打包离线页。加 `--render` 用 Chrome 或 Edge 生成预览图、分步图和 GLB，加 `--film` 用浏览器和 FFmpeg 生成视频。运行 `npm run sync:viewer` 可将更新同步到本地档案。

### 三维场景模型

三维场景为实景照片经 3D 高斯泼溅（3DGS）重建的数据，位于 `public/models/`，由 `src/data/heritageData.js` 中对应条目的 `models` 字段索引：

| 场景文件 | 对应条目 | 大小 |
| --- | --- | --- |
| `helanyan.sog` | 贺兰砚制作技艺（id 1） | 10.35 MB |
| `huihuaer-a.sog` | 回族花儿（id 2） | 10.31 MB |
| `huihuaer-b.sog` | 回族花儿（id 2） | 9.90 MB |

- **来源与授权**：三件场景均由作者本人实地采集，可公开发布
- **格式**：原始数据为照片重建的 3DGS 点云 `.ply`（每件约 66 MB / 118 万高斯点），已用官方工具压缩为 `.sog` 格式（合计约 30 MB），压缩过程不改变高斯点数量
- **初始视角**：照片转 3DGS 场景在偏离拍摄机位的角度观察会产生伪 3D 感，`scripts/sync-viewer.mjs` 为每件场景解析原图机位并生成初始相机配置，默认复现拍摄视角
- **重新生成**（源 `.ply` 不在仓库内，需自备）：

  ```bash
  npx splat-transform <输入.ply> public/models/<输出.sog>
  ```

- **查看器**：使用 SuperSplat Viewer，静态资源由 `scripts/sync-viewer.mjs` 在 `predev` / `prebuild` 阶段从依赖包同步到 `public/viewer/`（该目录不纳入版本库），并按官方 schema 生成 `settings.json`（含站点暖色背景）

后续如需扩展，可将数据层替换为后端 API。

## SEO 与无障碍

- 每个路由配置独立的 `<title>`、描述、Open Graph 等社交分享元数据，路由切换时同步更新
- 动态筛选参数 URL（如 `/map?id=..&city=..`）的 canonical 归一至无参数的基础路由，避免被搜索引擎误判为独立页面
- 站点提供 `robots.txt` 与 `sitemap.xml`，仅收录真实存在、允许公开索引的页面
- 地图详情弹窗具备 `dialog` 语义与 `aria-modal`，打开时管理键盘焦点、支持 Esc 关闭并在关闭后恢复原焦点；列表项与工具栏图标按钮支持键盘访问并提供可访问名称
- 项目概况选项卡完整实现 WAI-ARIA Tabs 模式（`tablist` / `tab` / `tabpanel`、`aria-selected`、`aria-controls`、roving tabindex、方向键与 Home / End）
- 三维大屏的三个 ECharts 图表提供 `sr-only` 文本摘要，左右面板带可访问名称，移动抽屉支持 Esc 关闭与焦点返回
- 全站按钮显式声明 `type="button"`；页脚三组导航标题使用 `h3`，正文标题大纲不再被页脚追加同级标题
- 系统「减少动态效果」偏好适用于相机飞行、图表入场和页面过渡。大屏光效由地图上方的播放按钮单独控制
- 章节锚点偏移与吸顶导航高度一致（桌面 132px、≤768px 124px），跳转后章节小标题不被遮挡

## 部署

项目为纯静态站点，构建产物在 `dist/`，可托管于任意静态平台。以 Vercel 为例，仓库已内置 `vercel.json`，包含：

- SPA History 路由全部回退至 `index.html`
- `/assets/` 静态资源一年强缓存
- 全站基础安全响应头：`X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`、`X-Frame-Options: SAMEORIGIN`

其它平台（如 Nginx）部署时同样需要配置前端路由回退：

```nginx
location / {
  try_files $uri $uri/ /index.html;
}
```

## 联系方式

- 地址：宁夏银川市西夏区贺兰山西路539号文萃校区
- 邮箱：3313342914@qq.com
- 电话：13649570320

## 浏览器支持

Chrome / Edge（推荐）、Firefox、Safari。页面适配桌面与移动端，并对系统“减少动态效果”偏好做了降级处理。

## 许可证

本项目为大学生创新创业训练计划项目演示版本。

### 第三方资源

- 地图图标 [Font-GIS](https://github.com/Viglino/font-gis) by Jean-Marc Viglino · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- 三维查看器 [SuperSplat Viewer](https://github.com/playcanvas/supersplat-viewer) 与转换工具 [splat-transform](https://github.com/playcanvas/splat-transform) © PlayCanvas · [MIT](https://opensource.org/licenses/MIT)
- 器物三维预览模型 [Poly Haven](https://polyhaven.com/) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)（公共领域）
- 三维实景场景由作者本人采集，可公开发布
- 中卫羊皮筏子三维装配演示使用 [Three.js](https://github.com/mrdoob/three.js) · [MIT](https://opensource.org/licenses/MIT)。档案页 `/archive/3#raft` 展示四步装配、结构拆解和入河漂流。运行 `npm run sync:viewer` 会将 `prototypes/zhongwei-raft` 中的模型和 `outputs/zhongwei-raft/plates` 中的备用图像、视频同步至 `public/viewer/raft`，开发和构建前自动执行。

### 底图与数据许可

- 影像底图 [EOX Sentinel-2 cloudless](https://cloudless.eox.at/) by EOX IT Services GmbH：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，本站已裁切分图并作本地修改，地图内标注 “Contains modified Copernicus Sentinel data 2016”
- 三维地形卫星纹理 [EOX Sentinel-2 cloudless 2016](https://cloudless.eox.at/) by EOX IT Services GmbH：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，署名 “EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016), CC BY 4.0”，本站已裁切、重采样并按轮廓遮罩，大屏与首页示意图内展示署名
- 地形底图 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)，SRTM 高程数据 courtesy of the [U.S. Geological Survey](https://www.usgs.gov/)
- 街道底图 [天地图](https://www.tianditu.gov.cn/)：按其服务条款使用并保留“天地图”署名；降级备用 [高德地图](https://www.amap.com/) 按其服务条款使用
- 行政边界 [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors：[ODbL 1.0](https://www.openstreetmap.org/copyright)，含自治区轮廓、五地市与邻省参照层行政边界及区县点位比对底稿
- 黄河水系 [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors：[ODbL 1.0](https://www.openstreetmap.org/copyright)
