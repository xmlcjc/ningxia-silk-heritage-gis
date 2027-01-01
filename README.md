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
│   │   └── useGlobalSelection.js      # 地图 / 大屏 / 档案详情跨页筛选联动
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
│   ├── withheld-media.json        # 待核原件的相对地址、字节数和 SHA-256
│   ├── media-policy.mjs           # 原件校验与公开构建检查
│   └── sync-viewer.mjs            # 开发及本地演示构建前同步三维查看器
├── public/
│   ├── heritage/              # 可选的本地照片目录，Git 忽略
│   ├── models/                # 可选的本地 .sog 模型，Git 忽略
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
首页提供宁夏地理分布示意图、五市样本统计、特色档案和古道入口。公开版使用档案题签。本机具备完整素材时，开发服务和本地演示版可查看原图和三维场景。

### 项目概况
页面按「项目介绍 → 项目基础 → 研究内容 → 技术路线 → 创新特色 → 项目成果 → 未来展望」7 个章节组织，全页仅一套吸顶章节导航（桌面吸顶、窄屏横向滚动并带渐隐提示）：

- Hero 提供「查看项目成果 / 了解项目内容」两个直达入口
- 「项目基础」选项卡实现完整 Tabs 语义：`tablist` / `tab` / `tabpanel`、roving tabindex、方向键与 Home / End 切换、品牌金色焦点环
- 创新点采用「常规做法 / 本项目做法 / 实际价值」对比式排版；未来展望标注「持续完善 / 计划」状态
- 项目成果按统一数据层展示 5 项成果：3 项可点击入口（GIS 地图、数字档案、三维大屏）+ 2 项静态数据资源，静态卡明确标注「不可点击」，不伪造链接
- 锚点落点与吸顶导航对齐（桌面 132px、≤768px 124px），章节小标题不被遮挡

### GIS 地图（核心）
- 20 个展示点按档案核验状态标注（国家级 / 自治区级 / 待核实）。首页按各档案展示点所在的地市统计，每条档案计一次。正式申报地区或单位另见档案依据。
- 4 条由项目组绘制、史料依据待核实的丝路古道示意线：**萧关道、环灵道、长安西域道、灵州道**，以及黄河宁夏段真实河道
- 点击古道：视角飞行居中，选中路线加粗高亮、其余古道与非沿线点位弱化，古道简介卡片弹出（里程、沿线非遗）
- 行政区填色位于古道点击区下方。热力分布对每个筛选结果绘制相同透明度的 25 千米半径圆，重叠越多颜色越深。圆的覆盖数代表该位置 25 千米内的样本数，所有级别权重相同，仅用于比较站内样本的邻近分布。
- 古道与下方 ECharts 图表联动（类别分布、地市分布、历史时期），再次点击取消联动
- 在 `/protection#proximity` 可按 5、10、25、50、100 千米半径比较古道缓冲区内的展示点，也可对比线路标签与空间最近的古道。按局部平面点线最短距离计算，支线独立处理，边界计入。示意点、线和半径仅用于探索样本，不能证明传播关系。
- 调整古道、半径或显示范围会同步更新地址，如 `/protection?route=环灵道&radius=25&scope=different#proximity`。支持刷新、分享及查看详情后返回。
- 年代标签属于站内整理结果。缺乏具体仪式年代依据的青铜峡黄河祭祀单列为“年代待核实”，可筛选，不参与时间轴播放。
- 古道名称标签带屏幕空间碰撞检测与自动避让
- 地市 / 类别 / 时期 / 等级多维度筛选、时光回放时间轴、点位详情弹窗；时间轴与「历史时期」筛选互斥，避免规则冲突产生零结果
- 同址重叠点位自动合并为「重叠点」，点击弹出选择面板，保证每个点位都能独立进入详情页
- 筛选变化后地图填色、图例、统计卡片与项目列表共用同一套结果，数据口径一致
- 工具栏：缩放至全图、距离测量、打印、全屏；图例样本与地图标记同构（圆 + 底部尖角图钉，配色 / 形状 / 尺寸比例一致），比例尺内嵌图例卡片
- 打印时自动隐藏导航、筛选与工具栏，保留地图、图例、比例尺与数据来源说明，并等待瓦片加载完成后再输出
- 支持地图视图 / 列表视图切换：标记弹窗顶部带项目缩略图；列表视图以缩略图、等级徽章与标签胶囊呈现，点击列表项弹出左图右文的快速预览弹窗
- 支持从非遗详情页深链直达（`/map?id=5&zoom=12`，项目 ID 优先于旧链接中的坐标），地图自动飞行到项目坐标并弹开信息气泡
- 地图与大屏在 URL 中保留项目、地市、古道、类别、级别和时期，地图还记录关键词与时间轴开关。选中项目、地市或古道会新增历史记录，输入和回放更新当前记录。前进、后退和刷新时只恢复符合筛选的详情
- 从地图直接进入大屏会沿用地市和古道筛选。查看档案时，系统会分别清除与当前项目不符的地市和古道条件。例如先筛选银川市和环灵道，再查看固原砖雕并进入大屏，列表会显示全部 20 项，包括固原砖雕。

### 三维数据大屏（`/screen`）
全屏沉浸式数据大屏，采用赭石·鎏金·宣纸暖色调，初始 45° 俯视、上北下南：
- 卫星影像 + 高程位移（displacement）构建真实起伏的 3D 地形，配 SRTM 高程与 Sobel 法线纹理
- **地形分层设色**（可开关）：沿 DEM 按海拔叠加色带（低海拔绿 → 黄土高原黄 → 贺兰山顶白），采用世界空间中心差分法线保证顶视与斜视下起伏层次一致
- 周边省级行政区参照层（甘肃 / 内蒙古 / 陕西），以圆盘边界裁切并径向淡出；参照层填充与省界线统一贴合 DEM 地形，与宁夏五市省界无缝衔接；省名锚点经"点在多边形内"校验落在真实省界内；可一键隐藏切换为仅看宁夏
- 五地市行政边界贴地渲染，市名 Sprite 标签始终面向相机；鼠标悬停时市域鎏金、边界**单点脉冲流光**（沿边界匀速跑动一个亮点）；点击相机 45° 飞行聚焦
- 4 条丝路古道（萧关道、环灵道、长安西域道、灵州道三段）以 Catmull-Rom 平滑曲线 + 贴地流光管线呈现，各配主题色名称标牌；支持点击聚焦，聚焦后右栏名录、环形图、年代图、地市柱图自动联动（沿线项目收敛、柱图高亮）
- 20 个样本点支持悬停与点击查看。开发服务和本地演示版提供人物场景预览，区域文化背景模型从完整档案进入。公开版保留三维地形与档案文字。
- 右下角图例、返回主站；组件卸载时自动释放 Three.js 几何体 / 材质 / 纹理与 ECharts 实例
- **减少动态效果**：系统开启「减少动态效果」时冻结星尘、流光、脉冲环与飞行线路，ECharts 关闭动画，同时保留 rAF 与全部交互；运行时切换偏好即时生效
- **移动端数据抽屉**：左/右栏可通过顶栏按钮切换，配半透明遮罩、44px 关闭按钮，支持 Esc 关闭、点击遮罩关闭，关闭后焦点返回触发按钮；1024 横屏默认展开左栏，首屏即可看到统计数据
- 三个 ECharts 图表均提供屏幕阅读器可读的文本摘要，左右面板带 `aria-label`，展开状态通过 `aria-expanded` / `aria-controls` 同步

### 数字档案
全站搜索和数字档案共用检索字段，支持名称、名录名、类别、地市、区县、级别、时期、简介与标签。全站浮层最多列出 8 条，档案每页展示 12 条。越界页码自动校正至有效范围。

### 非遗详情
叙事式图文排版：项目概述首字下沉、技艺特色以工序流程节点串联、文化价值与传承、丝路关联；**场景展示**区块可交互浏览实景扫描场景；图集为「首图铺满 + 两列网格」布局，点击进入灯箱查看大图（支持左右方向键循环切换、ESC 关闭）。另含传承人、地理坐标、关联古道、地图定位侧栏、相关项目推荐与上一项 / 下一项导航。

**本地场景展示** 采用 3D 高斯泼溅（3DGS）重建，由自托管嵌入页 `public/viewer-embed.html` 承载，支持拖动环视、滚轮缩放与全屏。点击「载入三维场景」后按需加载。浏览器不支持 WebGL 或场景加载失败时保留封面并给出提示。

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

# 构建公开版本（dist/，不含授权待核的图片和三维模型）
npm run build

# 本地预览生产版本
npm run preview

# 可选，需本机已有全部 130 个登记文件，仅供本地核对（temp/demo-dist/）
npm run build:demo
npm run preview:demo

# 单元测试、构建和浏览器回归（档案、地图、路由、三维加载和故障恢复）
npm run test:all
```

浏览器回归使用独立的临时配置，默认查找本机 Chrome、Edge 或 Chromium，也可通过 `CHROME_PATH` 指定可执行文件。已有公开构建时可单独运行 `npm run test:browser`。新克隆可直接验证公开版。本地素材完整且匹配登记值时，测试还会构建演示版并验证灯箱和三维查看器。无 WebGL 2 时验证降级提示。

### 素材核验与发布范围

当前 125 张档案图片的作者、原始出处和展示授权待核实。5 个模型的采集者身份、公开展示与再利用权限也待核实。原始档案中的自采说明暂未附核验凭据。

- 公开构建只发布 `dist/`。档案封面使用首字及编号题签，图集、人物场景和背景模型入口隐藏。地图、空间分析和三维地形大屏保留。档案原图、灯箱及三维查看器功能适用于开发服务和本地演示版。
- `public/heritage/` 和 `public/models/*.sog` 只保留在本机，Git 和 Vercel 上传配置均排除原件。请勿对外开放含原件的开发服务或分发 `temp/demo-dist/`。旧提交、旧部署和已分发副本需要另行处理。
- `npm run build` 从 `public/` 仅复制站点标志、字体、robots.txt 和 sitemap.xml，构建结束时检查待核文件路径、改名副本的 SHA-256 及脚本中的原件地址。核对值保存在 `scripts/withheld-media.json` 中，只用于识别文件。
- `npm run registers` 在 `docs/acceptance/` 生成档案核验台账、资产来源台账和 `素材授权补证清单.csv`。前两份按索引更新，补证清单首次生成后保留手工填写内容。可将证明材料放在 Git 忽略的 `private-media/` 下，以文件名和校验值对应具体版本。
- 补证时分别记录原始来源、作者或采集者、授权方、凭据、展示和再利用范围、期限、署名要求、涉及人物的展示许可、核对人和日期。批量授权应能对应所涵盖的原件及衍生图。填表不会自动开放素材。核实后按许可范围更新公开展示内容、构建清单和测试。

> 街道底图使用天地图服务，如需替换可在 `src/pages/Map.vue` 中更换为自己的天地图浏览器端 key。影像和地形底图不需要地图服务 key。

### 前端分包与地理数据

- 首页、GIS 地图和三维大屏共享同一份五市边界。Vite 通过 `vite.geo.js` 加载原始 GeoJSON，按线段的相邻坐标差编码，保留经纬度小数点后七位。超出可无损表示的精度时构建会报错。地理校验和纹理生成仍读原文件。
- GIS 地图在开启黄河或行政区填色时加载对应数据，滚动到统计区附近再加载 ECharts。三维大屏直接加载统计图表。Three.js 的基础类、WebGL 渲染器和扩展按照用途拆分。
- `npm run test:all` 覆盖地理数据往返一致性、按需图层与图表加载，以及三维大屏降级显示。

## 数据说明

二维地图的影像和地形底图位于 `src/assets/basemaps/`。外围概览覆盖东经 95.625°–118.125°、北纬 27.059°–45.089°，宁夏核心区保留更细的底图。地图缩放到 9 级起，按视野叠加核心区的四块高清图，核心区图幅由 2048 × 2816 提升到 4096 × 5632。影像来自 [EOX Sentinel‑2 cloudless 2016](https://new.eox.at/2017/08/sentinel-2-global-cloudless-mosaic/)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）。地形由 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) 的 Terrarium 和 GeoTIFF 高程数据生成晕渲及分层设色，SRTM 数据由美国地质调查局提供。

当前为纯前端应用，结构化数据集中在 `src/data/heritageData.js`：

- 20 条宁夏代表性非遗项目，每条含项目概述、技艺特色、文化价值三段文字，以及地理坐标、历史时期、传承人、保护级别等属性
- 本地照片按 `public/heritage/NN/` 编排（`cover.jpg` 封面、`thumb.jpg` 缩略图、图集 `01.jpg` 起），不随新克隆提供
- 4 条丝路古道坐标（灵州道含主线、南线、北线三段）
- 黄河宁夏段干流中心线取自 [OpenStreetMap 黄河关系](https://www.openstreetmap.org/relation/171843) 的主河道，按本项目宁夏边界取入境至出境的连续段。© OpenStreetMap contributors，[ODbL 1.0](https://www.openstreetmap.org/copyright)
- 类别、地市、时期、等级等字典数据
- 3 件场景与 2 件区域文化背景模型索引。青铜峡黄河祭祀（id 20）档案中的李元昊、郭守敬模型用于介绍区域文化背景
- `src/data/artifactModels.js` 已停用通用器物映射。`public/models/polyhaven/` 下的 8 套源文件保留供台账核对，Vite 生产构建排除此目录

三维大屏、首页与 GIS 地图所用的五地市行政边界（`src/assets/ningxia-cities.json`、`src/data/ningxia-cities.geo.json`）、自治区轮廓（`src/assets/ningxia-outline.json`）及邻省参照层（`src/data/ningxia-neighbors.geo.json`）均取自 OpenStreetMap 行政区 relation，由 `scripts/fetch-osm-boundaries.mjs` 抓取、拼接并在生成阶段将邻省几何裁剪到宁夏周边后输出，`scripts/build-ningxia-textures.mjs` 负责生成上述四个文件。地形纹理（卫星影像 / SRTM 高程 / 法线，位于 `src/assets/textures/`）按自治区轮廓做了透明遮罩裁剪。

其中三维地形卫星纹理 `src/assets/textures/nx_sat.webp` 取自 EOX Sentinel-2 cloudless 2016（`s2cloudless_3857` 图层，Web Mercator / EPSG:3857，z=9），[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，署名：EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016), CC BY 4.0。本站已裁切、重采样并按轮廓遮罩，三维大屏与首页示意图内均展示上述署名。

行政边界与区县点位比对底稿采用 OpenStreetMap 数据，许可为 [ODbL 1.0](https://www.openstreetmap.org/copyright)，须署名 “© OpenStreetMap contributors”。数据层 `src/data/geographicEvidence.js` 中该来源标记为 `reuse: 'odbl-1.0'`。

### 三维场景模型

本地三维场景位于 `public/models/`，由 `src/data/localMedia.js` 为对应档案提供 `models` 字段。

| 模型文件 | 对应条目 | 大小（MiB） |
| --- | --- | --- |
| `helanyan.sog` | 贺兰砚制作技艺（id 1） | 10.35 |
| `huihuaer-a.sog` | 回族花儿（id 2） | 10.31 |
| `huihuaer-b.sog` | 回族花儿（id 2） | 9.90 |
| `liyuanhao.sog` | 青铜峡黄河祭祀（id 20，仅作区域背景） | 9.01 |
| `guoshoujing.sog` | 青铜峡黄河祭祀（id 20，仅作区域背景） | 7.43 |

- 三件场景原始档案自述为自采，采集者及公开展示授权待核实。另两件区域文化背景模型也只供本地核对。
- **格式**：前三件场景由照片重建的 3DGS 点云 `.ply` 压缩为 `.sog` 格式，三件合计约 30.55 MiB。
- **初始视角**：照片转 3DGS 场景在偏离拍摄机位的角度观察会产生伪 3D 感，`scripts/sync-viewer.mjs` 为每件场景解析原图机位并生成初始相机配置，默认复现拍摄视角
- **重新生成**（源 `.ply` 不在仓库内，需自备）：

  ```bash
  npx splat-transform <输入.ply> public/models/<输出.sog>
  ```

- 本地演示使用 SuperSplat Viewer。开发服务启动及演示构建前，`scripts/sync-viewer.mjs` 从依赖包同步资源到 `public/viewer/`，并生成 `settings.json`。

后续如需扩展，可将数据层替换为后端 API。

## SEO 与无障碍

- 每个路由配置独立的 `<title>`、描述、Open Graph 等社交分享元数据，路由切换时同步更新
- 动态筛选参数 URL（如 `/map?id=..&city=..`）的 canonical 归一至无参数的基础路由，避免被搜索引擎误判为独立页面
- 站点提供 `robots.txt` 与 `sitemap.xml`，仅收录真实存在、允许公开索引的页面
- 地图详情弹窗具备 `dialog` 语义与 `aria-modal`，打开时管理键盘焦点、支持 Esc 关闭并在关闭后恢复原焦点；列表项与工具栏图标按钮支持键盘访问并提供可访问名称
- 项目概况选项卡完整实现 WAI-ARIA Tabs 模式（`tablist` / `tab` / `tabpanel`、`aria-selected`、`aria-controls`、roving tabindex、方向键与 Home / End）
- 三维大屏的三个 ECharts 图表提供 `sr-only` 文本摘要，左右面板带可访问名称，移动抽屉支持 Esc 关闭与焦点返回
- 全站按钮显式声明 `type="button"`；页脚三组导航标题使用 `h3`，正文标题大纲不再被页脚追加同级标题
- 系统「减少动态效果」偏好同时作用于 CSS 过渡与 WebGL 装饰动画，运行时切换即时生效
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
- 三维实景与背景模型的采集者、公开展示授权及再利用许可待核实，公开构建已排除。
- 非遗工艺示意图（详情页「技艺特色」区块的等距插图）使用 [anatomy](https://github.com/wheresryan22/anatomy) © Ryan · [MIT](https://opensource.org/licenses/MIT)，仅取用其等距绘图 kit（`kit/iso-kit.mjs`、`kit/lathe.mjs`、`kit/iso.css`）离线生成；示意图中的结构与数量依据公开报道，由本项目自行绘制

### 底图与数据许可

- 影像底图 [EOX Sentinel-2 cloudless](https://cloudless.eox.at/) by EOX IT Services GmbH：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，本站已裁切分图并作本地修改，地图内标注 “Contains modified Copernicus Sentinel data 2016”
- 三维地形卫星纹理 [EOX Sentinel-2 cloudless 2016](https://cloudless.eox.at/) by EOX IT Services GmbH：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，署名 “EOxCloudless https://cloudless.eox.at by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016), CC BY 4.0”，本站已裁切、重采样并按轮廓遮罩，大屏与首页示意图内展示署名
- 地形底图 [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/)，SRTM 高程数据 courtesy of the [U.S. Geological Survey](https://www.usgs.gov/)
- 街道底图 [天地图](https://www.tianditu.gov.cn/)：按其服务条款使用并保留“天地图”署名；降级备用 [高德地图](https://www.amap.com/) 按其服务条款使用
- 行政边界 [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors：[ODbL 1.0](https://www.openstreetmap.org/copyright)，含自治区轮廓、五地市与邻省参照层行政边界及区县点位比对底稿
- 黄河水系 [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors：[ODbL 1.0](https://www.openstreetmap.org/copyright)
