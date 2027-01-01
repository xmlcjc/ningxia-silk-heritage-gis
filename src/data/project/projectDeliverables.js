// 已核实的项目成果清单。
// 仅收录当前源码、路由或实际文件可以证明存在的成果；
// 白皮书、论文、研究报告等没有真实文件的规划内容不列入。
export const projectDeliverables = [
  {
    id: 'gis-map',
    name: 'GIS 动态地图网页平台',
    category: 'SOFTWARE',
    description: '基于 Leaflet 的交互式地图，支持非遗点位筛选、丝路古道联动与时空可视化展示。',
    availability: 'AVAILABLE',
    verificationStatus: 'VERIFIED',
    route: '/map',
    evidence: ['src/pages/Map.vue'],
    verificationNote: null
  },
  {
    id: 'digital-archive',
    name: '数字档案',
    category: 'SOFTWARE',
    description: '非遗项目档案列表与详情页，支持关键词检索、多维筛选与分页浏览。',
    availability: 'AVAILABLE',
    verificationStatus: 'VERIFIED',
    route: '/archive',
    evidence: ['src/pages/Archive.vue', 'src/pages/Detail.vue'],
    verificationNote: null
  },
  {
    id: 'three-dimension-screen',
    name: '三维数据大屏',
    category: 'SOFTWARE',
    description: '基于 Three.js 的宁夏三维地形与五市非遗数据可视化大屏。',
    availability: 'AVAILABLE',
    verificationStatus: 'CONDITIONAL',
    route: '/screen',
    evidence: ['src/pages/Screen.vue'],
    verificationNote: '功能已在软件渲染环境验证；真实 NVIDIA GPU 渲染尚未验证。'
  },
  {
    id: 'heritage-records',
    name: '非遗项目数据',
    category: 'DATA',
    description: '43 条图文档案中有 28 条国家级项目，全部 43 条均设有地图示意点；新增 23 条国家级档案的示意坐标按项目介绍推断。',
    availability: 'AVAILABLE',
    verificationStatus: 'CONDITIONAL',
    route: null,
    evidence: ['src/data/archiveData.js', 'src/data/nationalProfiles.js', 'src/data/archiveEvidence.js'],
    verificationNote: '名录级别只适用于各档案注明的正式项目。未能确认的项目身份、传承人或图像授权均标明待核实。'
  },
  {
    id: 'three-dimension-scenes',
    name: '三维场景资源',
    category: 'ASSET',
    description: '三维展示成果包含5个3D高斯泼溅文件，其中3个人物场景与制砚或花儿演唱的关联待核，另2个人物仅作区域背景。',
    availability: 'AVAILABLE',
    verificationStatus: 'CONDITIONAL',
    route: null,
    evidence: [
      'public/models/helanyan.sog',
      'public/models/huihuaer-a.sog',
      'public/models/huihuaer-b.sog',
      'public/models/guoshoujing.sog',
      'public/models/liyuanhao.sog'
    ],
    verificationNote: '三个人物场景的人物身份和技艺关联待核实。李元昊和郭守敬模型仅作区域背景，非祭祀仪式实景。未启用的 Poly Haven 素材不计入成果。'
  }
]
