import { geographicEvidence } from './geographicEvidence.js'

// 台账与详情页共用。级别只适用于所列正式项目，不自动扩大至整个地方文化主题。
const source = (title, url, extra = {}) => ({ title, url, ...extra })
const first = source('中国民族文化资源库 · 宁夏自治区级第一批名录',
  'https://minwang.com.cn/mzwhzyk/674771/682705/765186/sjfwzwhycml/765267/766582/index.html')
const second = source('中国民族文化资源库 · 宁夏自治区级第二批名录',
  'https://minwang.com.cn/mzwhzyk/674771/682705/765186/sjfwzwhycml/765267/766585/index.html')
const pingluoGazette = source('平罗县政府公报',
  'https://www.pingluo.gov.cn/xxgk/zfxxgkml/zfgb/202310/P020231016651789282314.pdf#page=11',
  { reuse: 'official-citable' })
const pending = '待核实'
const records = {
  1: {
    checkedAt: '2026-12-19',
    level: '国家级', officialName: '砚台制作技艺（贺兰砚制作技艺）', batch: '第三批扩展（2011）',
    number: 'Ⅷ-133', region: '宁夏回族自治区银川市', inheritor: '闫森林',
    sceneNote: '山野人物 · 关联待核实。仅凭画面无法确认人物身份，也无法认定此处为制砚现场。',
    notes: '项目序号916。保护单位为银川市文化艺术馆（银川市群众艺术馆）。名录申报地区为银川市。原展示点落在OpenStreetMap兴庆区边界内，旧标贺兰县已更正。以该点经纬各±0.01度生成的8个邻点均在兴庆区边界内，但原坐标系未知，仍不能据此认定实际制砚点。',
    sources: [
      source('中国非遗网 · 贺兰砚制作技艺', 'https://www.ihchina.cn/project_details/14562.html'),
      source('中国非遗网 · 闫森林（04-1895）', 'https://www.ihchina.cn/ccr_detail/3260.html')
    ]
  },
  2: {
    level: '国家级', officialName: '花儿（宁夏回族山花儿）', batch: '第一批（2006）',
    number: 'Ⅱ-20', region: '宁夏回族自治区', inheritor: '马汉东',
    sceneNote: '两个人物场景与本档案的关联待核实。仅凭画面无法确认人物身份、演唱曲目或具体表演。',
    notes: '项目序号 51。本站以“回族花儿”作简称。吴忠市利通区仅为展示位置，申报范围依名录记为宁夏回族自治区。',
    sources: [
      source('中国非遗网 · 花儿（宁夏回族山花儿）及传承人名录', 'https://www.ihchina.cn/project_details/12442.html'),
      source('中国非遗网 · 马汉东（05-2043）', 'https://www.ihchina.cn/ccr_detail/1080.html')
    ]
  },
  3: {
    checkedAt: '2026-12-19', level: '自治区级', officialName: '羊皮筏子制作技艺', batch: '第二批', region: '中卫市',
    notes: '中卫羊皮筏子制作技艺在资源库第二批第16项，文旅部报道引述其2009年入选，未见编号，不以序号替代。', sources: [second,
      source('文旅部宁夏报道', 'https://www.mct.gov.cn/whzx/qgwhxxlb/nx/202409/t20240924_955406.htm')
    ]
  },
  4: {
    level: '国家级', officialName: '回族民间器乐', batch: '第一批（2006）',
    number: 'Ⅱ-63', region: '宁夏回族自治区', inheritor: '杨达吾德',
    notes: '项目序号 94。国家级名录登记的是“回族民间器乐”，本条介绍其中的泥哇呜。传承人档案记载其在平罗县制作与演奏泥哇呜，本站兴庆区展示点不代表传习地。',
    sources: [
      source('中国非遗网 · 回族民间器乐', 'https://www.ihchina.cn/project_details/12588.html'),
      source('中国非遗网 · 杨达吾德（03-0853）', 'https://www.ihchina.cn/ccr_detail/993.html')
    ]
  },
  5: {
    level: '国家级', officialName: '砖雕（固原砖雕）', batch: '第四批扩展（2014）',
    number: 'Ⅶ-38', region: '宁夏回族自治区固原市', inheritor: '马风章',
    notes: '项目序号 337。名录所述的固原砖雕包含多个传承群体，代表性传承人仅举一例。',
    sources: [
      source('中国非遗网 · 固原砖雕', 'https://www.ihchina.cn/art/detail/id/14018.html'),
      source('中国非遗网 · 马风章', 'https://www.ihchina.cn/ccr_detail/2867.html')
    ]
  },
  6: {
    checkedAt: '2026-12-19', level: '自治区级', officialName: '皮影', batch: '第一批', region: '贺兰县、盐池县',
    notes: '皮影：自治区第一批2007年宁政发〔2007〕91号转载名单31项仅有序号，第8项列皮影，署贺兰县、盐池县。', sources: [first,
      source('人民网宁夏 · 盐池皮影展演报道', 'https://nx.people.com.cn/n2/2025/1216/c192482-41443655.html'),
      source('自治区级非物质文化遗产名录（第一批）通知（宁政发〔2007〕91号）（转载）', 'https://fsou.com/html/text/lar/169415/16941571.html')
    ]
  },
  7: {
    checkedAt: '2026-12-19', level: '自治区级', officialName: '刺绣', batch: '第一批', region: '红寺堡开发区、同心县、海原县',
    notes: '刺绣：自治区第一批2007年宁政发〔2007〕91号转载名单第15项列刺绣，署同心县等。另有国家级民间绣活（宁夏刺绣）Ⅶ-77，属国家项目编号，不能套作自治区级项目编号。', sources: [first,
      source('自治区级非物质文化遗产名录（第一批）通知（宁政发〔2007〕91号）（转载）', 'https://fsou.com/html/text/lar/169415/16941571.html'),
      source('中国非物质文化遗产网 · 民间绣活（宁夏刺绣）Ⅶ-77（国家级项目）', 'https://www.ihchina.cn/art/detail/id/23736.html')
    ]
  },
  8: {
    checkedAt: '2026-12-19',
    notes: '平罗政府公报传承人公示见石嘴山民间剪纸，论文称平罗剪纸为市级。项目公告待查，不可套用国家级回族剪纸。',
    sources: [
      pingluoGazette, first,
      source('宁夏社会工作部门 · 大武口非遗体验活动', 'https://www.nxshgzb.gov.cn/njfwqz/zyfw/202608/t20260824_1150060.html'),
      source('《读与写》· 传承剪纸艺术，让美丽绽放在学生指尖', 'https://www.fx361.com/page/2018/1020/8335263.shtml'),
      source('中国非物质文化遗产网 · 回族剪纸', 'https://www.ihchina.cn/project_details/13976/')
    ]
  },
  9: {
    level: '国家级', officialName: '抬阁（芯子、铁枝、飘色）（隆德县高台）', batch: '第二批（2008）',
    number: 'Ⅹ-87', region: '宁夏回族自治区隆德县', inheritor: '张国勤',
    notes: '项目序号 994。“隆德社火”是本站概括性标题。名录所列为隆德县高台，其他社火形式需另行查证。',
    sources: [source('中国非遗网 · 隆德县高台及相关传承人', 'https://www.ihchina.cn/project_details/15208.html')]
  },
  10: {
    checkedAt: '2026-12-19',
    notes: '县公报第六批县级传承人名录见炸馓子、炸油香、八宝茶，仅属传承人线索，不能证明“清真小吃”总称单独入选。',
    sources: [
      source('同心县政府公报', 'https://www.tongxin.gov.cn/zwgk/zfgb/2018zfgb_47070/202108/P020250303339196446355.pdf#page=106', { reuse: 'official-citable' }), second
    ]
  },
  11: {
    checkedAt: '2026-12-19', level: '自治区级', officialName: '枸杞传统栽培技术', batch: '第一批', region: '中宁县',
    notes: '枸杞传统栽培技术：自治区第一批2007年宁政发〔2007〕91号转载名单第18项，限中宁栽培、不含加工。资源库33项把枸杞排在第20位，两处序号不同，都不是项目编号。', sources: [first,
      source('宁夏三农信息服务平台 · 中宁枸杞', 'https://12316.nynct.nx.gov.cn/ncpdlbz/7660.jhtml'),
      source('自治区级非物质文化遗产名录（第一批）通知（宁政发〔2007〕91号）（转载）', 'https://fsou.com/html/text/lar/169415/16941571.html')
    ]
  },
  12: {
    checkedAt: '2026-12-19', level: '自治区级', officialName: '回族踏脚', batch: '第一批', region: '泾源县',
    notes: '回族踏脚（泾源）对应首批序号7。该项目在2007年通知转载与资源库表中均可见，但序号7只是表列序号，不是项目编号。', sources: [first,
      source('中国非遗网 · 泾源县传统踏脚传习', 'https://www.ihchina.cn/news_1_details/18116.html'),
      source('自治区级非物质文化遗产名录（第一批）通知（宁政发〔2007〕91号）（转载）', 'https://fsou.com/html/text/lar/169415/16941571.html')
    ]
  },
  13: {
    checkedAt: '2026-12-19',
    notes: '第二批表列银川市回族武术—鱼尾剑。体育总局页面仅见永宁县回民高级中学展示，属校园展示线索，申报关系待核。', sources: [second,
      source('国家体育总局 · 永宁县回民高级中学鱼尾剑展示', 'https://www.sport.gov.cn/n20001280/n20745751/n20767277/c21492134/content.html')
    ]
  },
  14: {
    checkedAt: '2026-12-19',
    notes: '箍窑（窑洞）：自治区第一批2007年宁政发〔2007〕91号转载名单第22项，地域署同心县。资源库对应行序为24，序号与行序均非编号，不能据此认定彭阳窑洞入选。',
    sources: [
      source('文旅部', 'https://zhuanti.mct.gov.cn/csxz2022/ningxia/detail/1599.html'), first,
      source('宁夏新闻网 · 彭阳窑洞文化体验', 'https://py.nxnews.net/pypdwztt/202401/t20240118_475707.html'),
      source('自治区级非物质文化遗产名录（第一批）通知（宁政发〔2007〕91号）（转载）', 'https://fsou.com/html/text/lar/169415/16941571.html')
    ]
  },
  15: {
    checkedAt: '2026-12-19',
    notes: '国家级名录为花儿（宁夏回族山花儿），区级首批回族山花儿含海原县。日报载传承点比赛，具体歌会身份待核。',
    sources: [
      source('宁夏日报', 'https://szb.nxrb.cn/nxrb/pc/att/202411/05/83bc045c-600f-451a-b3a4-96c2aaa8aa6c.pdf#page=1'), first,
      source('中国非遗网 · 花儿与花儿会', 'https://www.ihchina.cn/tenyear_new_detail/19836.html'),
      source('中国非物质文化遗产网 · 花儿（宁夏回族山花儿）', 'https://www.ihchina.cn/project_details/12442.html')
    ]
  },
  16: {
    checkedAt: '2026-12-19',
    notes: '文章提及长枣栽培技艺。地理标志不能证明非遗身份，灵武市第八批公示未列，不能据此外推其他批次或认定入选。',
    sources: [source('宁夏三农信息服务平台 · 灵武长枣', 'https://12316.nynct.nx.gov.cn/ncpdlbz/3578.jhtml'),
      source('张晨曦《打造非遗保护“灵武经验”》', 'https://m.fx361.com/news/2016/1216/3503308.html'),
      source('灵武市人民政府 · 第八批非遗项目公示', 'https://nxlw.gov.cn/zwgk/zfbmzsjgxxgk/lwswgjdstwhgtsg/gyhtlm_34471/gsgg_29366/202606/t20260615_5265815.html', { reuse: 'official-citable' })
    ]
  },
  17: {
    checkedAt: '2026-12-19',
    notes: '人民网稿刊载委员建议开展体验活动。古代书法研究、西夏陵世遗均不能证明现代“西夏文书法”项目入选。',
    sources: [source('宁夏文物考古研究所 · 汉字影响下的西夏书法艺术', 'https://www.nxkg.org.cn/xueshuyanjiu/483.html'),
      source('人民网宁夏 · 西夏文书法相关报道', 'https://nx.people.com.cn/n2/2026/0205/c192493-41493905.html')
    ]
  },
  18: {
    checkedAt: '2026-12-19', level: '自治区级', officialName: '民间绘画', batch: '第一批', region: '平罗县、隆德县',
    notes: '平罗农民画依据公报和中新网报道可对应首批民间绘画序号13。该项目在2007年通知转载与资源库表中均可见，但序号13只是表列序号，不是项目编号。',
    sources: [
      first,
      pingluoGazette,
      source('中国农网转载中新网', 'https://www.crnews.net/xf/h/976479_20260130024052.html'),
      source('平罗县文创大赛介绍转载', 'https://www.sohu.com/a/988505594_121106869'),
      source('自治区级非物质文化遗产名录（第一批）通知（宁政发〔2007〕91号）（转载）', 'https://fsou.com/html/text/lar/169415/16941571.html')
    ]
  },
  19: {
    checkedAt: '2026-12-19',
    notes: '擀毡：自治区第一批2007年宁政发〔2007〕91号转载名单第21项为擀毡，地域署红寺堡开发区。资源库对应行序为23，两处序号并列。法院网个人回忆提及毛毡，属生活史材料，不能证明“西吉擀毡”入选名录，需项目公告等佐证。', sources: [first,
      source('自治区级非物质文化遗产名录（第一批）通知（宁政发〔2007〕91号）（转载）', 'https://fsou.com/html/text/lar/169415/16941571.html'),
      source('西吉县人民法院 · 毛毡回忆文章', 'https://xj.nxfy.gov.cn/xjfyfywh/xjfyfgwy/201808/t20180801_4535194.html')
    ]
  },
  20: {
    sceneNote: '李元昊、郭守敬人物模型仅作区域文化背景，非祭祀仪式实景，与本条资料的直接关联待核实。',
    checkedAt: '2026-12-19',
    notes: '祭河神：自治区第一批2007年宁政发〔2007〕91号转载名单第28项，地域中卫市，资源库对应行序30。中新网报道青铜峡中华黄河坛，场所与报道不能证明仪式入选。',
    sources: [source('文化和旅游部 · 青铜峡黄河大峡谷旅游区', 'https://sjfw.mct.gov.cn/site/dataservice/culdetails?curId=10&id=35119'), first,
      source('自治区级非物质文化遗产名录（第一批）通知（宁政发〔2007〕91号）（转载）', 'https://fsou.com/html/text/lar/169415/16941571.html'),
      source('中新网视频新闻 · 宁夏青铜峡中华黄河坛（2012-07-17）', 'https://www.chinanews.com/shipin/cnstv/2012/07-17/news78757.shtml')
    ]
  }
}

// 项目方确认的范围对应 scripts/archive-media.json，不延伸至第三方或画面内容认定。
export const mediaRights = {
  source: '项目组自采',
  display: '已获授权在本站公开展示',
  reuse: '第三方再利用范围待核实'
}
const credit = [mediaRights.source, mediaRights.display, mediaRights.reuse].join(' · ')

export function withEvidence(item) {
  const record = records[item.id]
  const evidence = {
    level: pending, officialName: pending, batch: pending, number: pending, region: pending,
    inheritor: '', checkedAt: '2026-12-18',
    status: record.number ? '国家名录已核对' : record.level ? '自治区名录已比对 · 编号待核实' : '名录身份待核实',
    periodBasis: item.period === '年代待核实'
      ? '现有材料仅提供当地水文化与治水传说线索，缺乏具体仪式举办年代的记录。'
      : '“' + item.period + '”为本站整理的历史源流标签，尚缺可独立核对的始见年代出处。名录公布时间仅说明入选批次。',
    imageCredit: credit,
    modelCredit: record.sceneNote ? credit : '无模型',
    ...record
  }
  const geo = geographicEvidence(item);
  const mergedSources = [...(evidence.sources || []), ...geo.geoSources];
  evidence.locationBasis = geo.locationBasis;
  evidence.routeBasis = geo.routeBasis;
  evidence.sources = mergedSources.filter((source, index) => mergedSources.findIndex((other) => other.url === source.url) === index);
  return { ...item, evidence, level: evidence.level, inheritor: evidence.inheritor, protectionStatus: pending }
}
