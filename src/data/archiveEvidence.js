import { geographicEvidence } from './geographicEvidence.js'
import { catalogueSources } from './heritageCatalogue.js'

// 台账与详情页共用。级别只适用于所列正式项目，不自动扩大至整个地方文化主题。
const source = (title, url, extra = {}) => ({ title, url, ...extra })
const first = source('中国民族文化资源库 · 宁夏自治区级第一批名录', catalogueSources.nx1)
const second = source('中国民族文化资源库 · 宁夏自治区级第二批名录', catalogueSources.nx2)
const official = (title, url) => source(title, url, { reuse: 'official-citable' })
const pingluoGazette = official('平罗县政府公报 · 2023 年第 3 期',
  'https://www.pingluo.gov.cn/xxgk/zfgb_77136/2023/202606/P020260603379291195386.pdf#page=11')
const sixth = official('自治区政府 · 第六批名录（宁政发〔2021〕18号）', catalogueSources.nx6)
const seventh = official('自治区政府 · 第七批名录（宁政发〔2024〕16号）', catalogueSources.nx7)
const pengyang = official('彭阳县政府 · 第二批县级项目名录（彭政发〔2023〕59号）', catalogueSources.py2)
const reviewed = '2026-12-31'
const pending = '待核实'
const records = {
  1: {
    checkedAt: '2026-12-19',
    level: '国家级', officialName: '砚台制作技艺（贺兰砚制作技艺）', batch: '第三批扩展（2011）',
    number: 'Ⅷ-133', region: '宁夏回族自治区银川市', inheritor: '闫森林',
    periodBasis: '清乾隆四十五年（1780）《宁夏府志》已记载小滚钟口出紫石可为砚，清末有“一端二歙三贺兰”之说。',
    sceneNote: '山野人物 · 关联待核实。仅凭画面无法确认人物身份，也无法认定此处为制砚现场。',
    notes: '项目序号 916。保护单位为银川市文化艺术馆（银川市群众艺术馆），名录申报地区为银川市。原展示点落在 OpenStreetMap 兴庆区边界内，旧标贺兰县已更正为兴庆区。',
    sources: [
      source('中国非遗网 · 贺兰砚制作技艺', 'https://www.ihchina.cn/project_details/14562.html'),
      source('中国非遗网 · 闫森林（04-1895）', 'https://www.ihchina.cn/ccr_detail/3260.html')
    ]
  },
  2: {
    level: '国家级', officialName: '花儿（宁夏回族山花儿）', batch: '第一批（2006）',
    number: 'Ⅱ-20', region: '宁夏回族自治区', inheritor: '马汉东',
    periodBasis: '中国非遗网项目页记载，宁夏山花儿继承了陇山古代山歌与汉魏南北朝乐府的特征；学界一般将花儿的产生时间定在明代。',
    sceneNote: '两个人物场景与本档案的关联待核实。仅凭画面无法确认人物身份、演唱曲目或具体表演。',
    notes: '项目序号 51。本站以“回族花儿”作简称。展示位置为吴忠市利通区，名录申报范围为宁夏回族自治区。',
    sources: [
      source('中国非遗网 · 花儿（宁夏回族山花儿）及传承人名录', 'https://www.ihchina.cn/project_details/12442.html'),
      source('中国非遗网 · 马汉东（05-2043）', 'https://www.ihchina.cn/ccr_detail/1080.html'),
      source('青海省人民政府 · 也谈《诗经》与花儿', 'http://www.qinghai.gov.cn/dmqh/system/2017/12/29/010291475.shtml')
    ]
  },
  3: {
    checkedAt: '2026-12-19', level: '自治区级', officialName: '羊皮筏子制作技艺', batch: '第二批', region: '中卫市',
    periodBasis: '《后汉书》记载东汉黄河上游已有马革船；唐代《太白阴经》《通典》记载浑脱羊皮浮囊；《宋史·高昌传》记载北宋太平兴国六年（981 年）以羊皮为囊渡河。',
    notes: '中卫羊皮筏子制作技艺在资源库第二批第 16 项；文旅部报道引述其 2009 年入选。名录未列项目编号，表列序号不是项目编号。', sources: [second,
      source('文旅部宁夏报道', 'https://www.mct.gov.cn/whzx/qgwhxxlb/nx/202409/t20240924_955406.htm'),
      source('中国水运报 · 黄河上的羊皮筏子', 'https://www.zgsyb.com/news.html?aid=667125')
    ]
  },
  4: {
    level: '国家级', officialName: '回族民间器乐', batch: '第一批（2006）',
    number: 'Ⅱ-63', region: '宁夏回族自治区', inheritor: '杨达吾德',
    periodBasis: '中国非遗网项目页记载，文史学者考证，哇呜、咪咪、口弦是汉唐以来在宁夏流传的古乐器埙、羌笛、芦管、簧的流变与遗存。',
    notes: '项目序号 94。国家级名录登记名称为“回族民间器乐”，本条介绍其中的泥哇呜。传承人档案记载杨达吾德在平罗县制作与演奏泥哇呜；本站展示点在兴庆区，不是传习地。',
    sources: [
      source('中国非遗网 · 回族民间器乐', 'https://www.ihchina.cn/project_details/12588.html'),
      source('中国非遗网 · 杨达吾德（03-0853）', 'https://www.ihchina.cn/ccr_detail/993.html')
    ]
  },
  5: {
    level: '国家级', officialName: '砖雕（固原砖雕）', batch: '第四批扩展（2014）',
    modelCredit: '本站依据固原砖雕档案制作的刻活与影壁安装示意。缠枝牡丹纹样、分块与院落布置为教学设计。',
    number: 'Ⅶ-38', region: '宁夏回族自治区固原市', inheritor: '马风章',
    periodBasis: '中国非遗网项目页记载，固原砖雕起源于唐宋年间，成熟于明清两代；魏氏家族传承谱系可追溯到清光绪年间。',
    notes: '项目序号 337。固原砖雕包含多个传承群体，此处代表性传承人列马风章一例。',
    sources: [
      source('中国非遗网 · 固原砖雕', 'https://www.ihchina.cn/art/detail/id/14018.html'),
      source('中国非遗网 · 马风章', 'https://www.ihchina.cn/ccr_detail/2867.html')
    ]
  },
  6: {
    checkedAt: '2026-12-19', level: '自治区级', officialName: '皮影', batch: '第一批', region: '贺兰县、盐池县',
    periodBasis: '盐池县图书馆资料记载，清末民初陕甘皮影艺人流入盐池，王乐井牛记山许氏家族的皮影班从清末传至 20 世纪 80 年代，共五代。',
    notes: '皮影：自治区第一批（2007 年，宁政发〔2007〕91 号）转载名单共 31 项，仅列序号，第 8 项为皮影，申报地区为贺兰县、盐池县。', sources: [first,
      source('人民网宁夏 · 盐池皮影展演报道', 'https://nx.people.com.cn/n2/2025/1216/c192482-41443655.html'),
      source('自治区级非物质文化遗产名录（第一批）通知（宁政发〔2007〕91号）（转载）', 'https://fsou.com/html/text/lar/169415/16941571.html'),
      source('盐池县图书馆 · 盐池皮影', 'http://www.ycxlib.cn/show/news_info?columnId=21215&id=51074')
    ]
  },
  7: {
    checkedAt: '2026-12-19', level: '自治区级', officialName: '刺绣', batch: '第一批', region: '红寺堡开发区、同心县、海原县',
    periodBasis: '中国新闻网报道，西北地区回族刺绣发展于清代。',
    notes: '刺绣：自治区第一批（2007 年，宁政发〔2007〕91 号）转载名单第 15 项为刺绣，申报地区为同心县等。国家级民间绣活（宁夏刺绣）编号 Ⅶ-77，是国家项目编号；自治区级项目未列项目编号。', sources: [first,
      source('自治区级非物质文化遗产名录（第一批）通知（宁政发〔2007〕91号）（转载）', 'https://fsou.com/html/text/lar/169415/16941571.html'),
      source('中国非物质文化遗产网 · 民间绣活（宁夏刺绣）Ⅶ-77（国家级项目）', 'https://www.ihchina.cn/art/detail/id/23736.html'),
      source('中国新闻网 · 回族婚礼绣品别具特色（2012-01-16）', 'http://www.chinanews.com.cn/cul/2012/01-16/3608673.shtml')
    ]
  },
  8: {
    checkedAt: reviewed, badge: '区级传承人已公布', status: '区级传承人已核对 · 市级非遗项目未列',
    identity: '大武口区级代表性传承人名单列有“剪纸”；市级非遗项目未列',
    inheritor: '柳生平、崔诗芮（大武口区级剪纸传承人）',
    notes: '大武口区文旅局公布的第二批区级代表性传承人名单第 9、10 行列有“剪纸”（柳生平、崔诗芮）；平罗县公报传承人表列有“石嘴山民间剪纸”。上述材料未列“石嘴山剪纸”的市级非遗项目批次。国家级“剪纸（回族剪纸）”为另一项目。',
    sources: [
      official('大武口区文旅局 · 第二批区级代表性传承人名单', 'https://www.dwk.gov.cn/xxgk/zfxxgkml/wj/bmwj/202206/t20220623_3583789.html'),
      pingluoGazette,
      source('中国非遗网 · 剪纸（回族剪纸）', 'https://www.ihchina.cn/project_details/13976.html')
    ]
  },
  9: {
    level: '国家级', officialName: '抬阁（芯子、铁枝、飘色）（隆德县高台）', batch: '第二批（2008）',
    number: 'Ⅹ-87', region: '宁夏回族自治区隆德县', inheritor: '张国勤',
    periodBasis: '抬阁源于中原迎神赛会，清代盛行一时；隆德县高台由祭神活动演化而来。',
    notes: '项目序号 994。名录项目为抬阁（芯子、铁枝、飘色）（隆德县高台）；“隆德社火”是本站概括标题，其他社火形式不属于该名录条目。',
    sources: [source('中国非遗网 · 隆德县高台及相关传承人', 'https://www.ihchina.cn/project_details/15208.html')]
  },
  10: {
    checkedAt: reviewed, level: '自治区级', officialName: '同心汤碗制作技艺、韦州馃子（锅盖梁子）',
    batch: '第七批（2024）、第六批（2021）', region: '吴忠市同心县',
    periodBasis: '《宁夏日报》报道，韦州馃子相传已有 400 年历史，无文字和史料可查；同心汤碗始于何代无确切文字记载，按传承人年龄推算有 150 年以上历史。',
    notes: '同心汤碗制作技艺见第七批附件 1 第 27 项，韦州馃子（锅盖梁子）见第六批正表第 46 项，两项保护单位均为同心县文化馆。原题“同心清真小吃制作技艺”是本站对当地饮食的统称，名录项目为上述两项。',
    sources: [seventh, sixth,
      source('宁夏日报 · 同心汤碗报道（2024-02-09）', 'https://szb.nxrb.cn/nxrb/pc/con/202402/09/content_109874.html'),
      source('宁夏日报 · 韦州馃子报道（2024-02-09）', 'https://szb.nxrb.cn/nxrb/pc/con/202402/09/content_109873.html')
    ]
  },
  11: {
    checkedAt: '2026-12-19', level: '自治区级', officialName: '枸杞传统栽培技术', batch: '第一批', region: '中宁县',
    periodBasis: '宁夏回族自治区政府新闻发布会通报，中宁枸杞有 4000 多年历史文化积淀和 600 余年栽培药用历史。',
    notes: '枸杞传统栽培技术：自治区第一批（2007 年，宁政发〔2007〕91 号）转载名单第 18 项，限中宁栽培，不含加工。资源库 33 项名单将枸杞排在第 20 位；两处均为表列序号，不是项目编号。', sources: [first,
      source('宁夏三农信息服务平台 · 中宁枸杞', 'https://12316.nynct.nx.gov.cn/ncpdlbz/7660.jhtml'),
      source('自治区级非物质文化遗产名录（第一批）通知（宁政发〔2007〕91号）（转载）', 'https://fsou.com/html/text/lar/169415/16941571.html'),
      source('宁夏回族自治区政府 · 第七届枸杞产业博览会新闻发布会（2024-08-29）', 'https://www.nx.gov.cn/hdjl/zxft/202408/t20240829_4640008.html')
    ]
  },
  12: {
    checkedAt: '2026-12-19', level: '自治区级', officialName: '回族踏脚', batch: '第一批', region: '泾源县',
    periodBasis: '《华兴时报》与固原市非物质文化遗产数字化公共服务平台记载，泾源踏脚起源于唐代，盛行于元、明、清。',
    notes: '回族踏脚（泾源）对应自治区第一批转载名单第 7 项。序号 7 是表列序号，不是项目编号。', sources: [first,
      source('中国非遗网 · 泾源县传统踏脚传习', 'https://www.ihchina.cn/news_1_details/18116.html'),
      source('自治区级非物质文化遗产名录（第一批）通知（宁政发〔2007〕91号）（转载）', 'https://fsou.com/html/text/lar/169415/16941571.html'),
      source('华兴时报 · “泾源回族踏脚”舞出动人故事（2022-11-28）', 'https://www.hxsbs.com/szb/pad/con/202211/28/content_53195.html')
    ]
  },
  13: {
    checkedAt: reviewed, level: '自治区级', officialName: '回族武术—鱼尾剑', batch: '第二批', region: '银川市',
    periodBasis: '现有资料未记载鱼尾剑的形成年代；《华兴时报》报道，鱼尾剑起源于宁夏民间传说，王樑据历史传说与剑器实物整理创编了武术套路。',
    notes: '中国民族文化资源库第二批表第 8 项为“回族武术—鱼尾剑”，申报地区为银川市。国家体育总局刊载永宁县回民高级中学的鱼尾剑展示，永宁是展演地。名录没有“永宁回族武术”这一项目。', sources: [second,
      source('国家体育总局 · 永宁县回民高级中学鱼尾剑展示', 'https://www.sport.gov.cn/n20001280/n20745751/n20767277/c21492134/content.html'),
      source('华兴时报 · 传承武魂 习武亦育人（2024-07-18）', 'https://www.hxsbs.com/szb/pad/con/202407/18/content_78517.html')
    ]
  },
  14: {
    checkedAt: reviewed, level: '县级', officialName: '窑洞营造技艺', batch: '第二批（2023）', region: '彭阳县',
    modelCredit: '本站依据彭阳窑洞营造技艺档案制作的靠崖式窑洞三维示意。崖畔挡水墙和浅沟用于演示分流，炕灶、桌凳和粮囤的位置参考陇东窑洞生活记述，未经实地测绘。',
    notes: '彭阳县政府于 2023 年 6 月 27 日公布第二批县级名录，附件第 4 项为“窑洞营造技艺”，项目代码 Ⅷ 表示传统技艺类别。自治区首批“箍窑”的申报地区为同心县。',
    sources: [
      pengyang,
      source('彭阳县文旅局 · 窑洞等 17 个项目的认定', 'https://www.pengyang.gov.cn/zjpy/whly/202506/t20250603_4923425.html'), first,
      source('央广网 · 陇东窑洞的起居陈设（三维模型参考）', 'https://www.cnr.cn/gsfw/gsxw/jzgc/201401/t20140121_514706752.shtml')
    ]
  },
  15: {
    checkedAt: reviewed, level: '自治区级', officialName: '回族山花儿', batch: '第一批（2007）',
    region: '自治区文化馆、海原县、同心县', inheritor: '妥燕（自治区级）',
    periodBasis: '中国非遗网项目页记载，宁夏山花儿继承了陇山古代山歌与汉魏南北朝乐府的特征；学界一般将花儿的产生时间定在明代。',
    notes: '自治区第一批名录第 3 项“回族山花儿”列有海原县。《宁夏日报》报道了海原县文化馆的花儿传承点和传承人妥燕。名录没有单列“海原花儿会”项目。国家级“花儿（宁夏回族山花儿）”见本站“回族花儿”档案。',
    sources: [
      first, source('宁夏日报 · 海原花儿传承点与传承人（2024-11-05）', 'https://szb.nxrb.cn/nxrb/pc/att/202411/05/83bc045c-600f-451a-b3a4-96c2aaa8aa6c.pdf#page=1'),
      source('中国非物质文化遗产网 · 花儿（宁夏回族山花儿）', 'https://www.ihchina.cn/project_details/12442.html'),
      source('青海省人民政府 · 也谈《诗经》与花儿', 'http://www.qinghai.gov.cn/dmqh/system/2017/12/29/010291475.shtml')
    ]
  },
  16: {
    checkedAt: reviewed, badge: '农业文化遗产', status: '农业文化遗产已核对 · 非遗名录未列',
    identity: '农业部第二批中国重要农业文化遗产；灵武市第六至九批非遗名录未列',
    periodBasis: '经济日报、中国新闻网报道，灵武长枣已有 1300 多年栽培史，唐代列为皇室贡品。',
    notes: '农业部将“宁夏灵武长枣种植系统”列入第二批中国重要农业文化遗产，该认定属农业文化遗产名录，不是非遗代表性项目。灵武市第六至九批非遗项目名录未列长枣种植技艺。',
    sources: [
      source('农业农村部 · 宁夏灵武长枣种植系统', 'https://www.moa.gov.cn/ztzl/zywhycsl/depzgzywhyc/201406/t20140624_3948563.htm'),
      ...['202402/t20240220_4460061', '202504/t20250421_4887035', '202607/t20260724_5297890', '202612/t20261231_5451391'].map((path, i) =>
        official('灵武市政府 · 第' + '六七八九'[i] + '批非遗项目名录', 'https://www.nxlw.gov.cn/zwgk/zfbmzsjgxxgk/lwszfb/xxgkml_29024/zfbwj/szff/' + path + '.html')),
      source('中国新闻网宁夏 · 脆甜的长枣熟了 “灵武味道”飘香全国（2023-10-12）', 'https://www.nx.chinanews.com.cn/tpgj/2023-10-12/doc-ihctxnww3253202.shtml'),
      source('宁夏统一战线 · 灵武长枣古树群留住根脉续芳华（2023-12）', 'https://www.nxtzb.gov.cn/contents/FJXZCJGXSD/2023/12/9921.html')
    ]
  },
  17: {
    checkedAt: reviewed,
    status: '未列入已核对非遗名录 · 地方文化资料',
    identity: '宁夏国家级名录及自治区第五至七批名录未列，按地方文化资料收录',
    periodBasis: '西夏受唐宋书法艺术影响发展出自己的书法，西夏文仿借汉字造字方式形成。',
    notes: '宁夏文物考古研究所介绍了西夏碑刻书法，人民网报道了开展书法体验活动的建议。“西夏文书法”未列入宁夏国家级名录及自治区第五至七批名录，按地方文化资料收录。',
    sources: [source('宁夏文物考古研究所 · 汉字影响下的西夏书法艺术', 'https://www.nxkg.org.cn/xueshuyanjiu/483.html'),
      source('人民网宁夏 · 西夏文书法体验建议', 'http://nx.people.com.cn/n2/2026/0205/c192493-41493905.html'),
      official('自治区政府 · 第五批名录（宁政发〔2019〕15号）', catalogueSources.nx5), sixth, seventh
    ]
  },
  18: {
    checkedAt: '2026-12-19', level: '自治区级', officialName: '民间绘画', batch: '第一批', region: '平罗县、隆德县',
    periodBasis: '平罗县头闸镇 2008 年被命名为“中国民间文化艺术（绘画）之乡”；“民间绘画”于 2007 年列入自治区第一批名录。',
    notes: '平罗农民画对应自治区首批“民间绘画”序号 13，平罗县公报与中新网报道可对应。序号 13 是表列序号，不是项目编号。',
    sources: [
      first,
      pingluoGazette,
      source('中国农网转载中新网', 'https://www.crnews.net/xf/h/976479_20260130024052.html'),
      source('平罗县文创大赛介绍转载', 'https://www.sohu.com/a/988505594_121106869'),
      source('自治区级非物质文化遗产名录（第一批）通知（宁政发〔2007〕91号）（转载）', 'https://fsou.com/html/text/lar/169415/16941571.html')
    ]
  },
  19: {
    checkedAt: reviewed,
    status: '未列入西吉县第三批非遗名录 · 地方文化资料',
    identity: '西吉县第三批非遗名录未列，按地方文化资料收录',
    periodBasis: '擀毡传入时间资料记载不一：《宁夏日报》报道为宋末元初由蒙古游牧部落传入；中国非遗网项目页记载，唐代原州（今固原）鞍毡已闻名西北。',
    notes: '西吉县第三批非遗项目名录未列擀毡。彭阳县第二批第 3 项“擀毡技艺”和自治区第六批中卫“杜氏擀毡”分属彭阳、中卫。西吉县人民法院刊载的回忆文章记述了当地使用毛毡的生活。', sources: [
      official('西吉县政府 · 第三批非遗项目名录', 'https://www.nxxj.gov.cn/xxgk_13648/zfwj/zfwj/202503/t20250317_4856514.html'), pengyang, sixth, first,
      source('西吉县人民法院 · 毛毡回忆文章', 'https://xj.nxfy.gov.cn/xjfyfywh/xjfyfgwy/201808/t20180801_4535194.html'),
      source('宁夏日报 · 非遗擀毡的“新生”', 'https://www.nxrb.cn/nxrb/template/displayTemplate/news/newsDetail/8297/8121344.html'),
      source('中国非物质文化遗产网 · 毛纺织及擀制技艺（东乡族擀毡技艺）', 'https://www.ihchina.cn/project_details/14484.html')
    ]
  },
  20: {
    sceneNote: '李元昊、郭守敬人物模型仅作区域文化背景，非祭祀仪式实景，与本条资料的直接关联待核实。',
    checkedAt: reviewed,
    status: '未列入青铜峡市第八批非遗名录 · 地方文化资料',
    identity: '青铜峡市第八批非遗名录未列，按地方文化资料收录',
    periodBasis: '现有资料未记载具体仪式举办年代。',
    notes: '青铜峡市第八批非遗项目名录所列 10 项均为传统技艺，未列黄河祭祀。自治区第一批“祭河神”申报地区为中卫市。青铜峡黄河坛与大禹文化园是当地水文化景区，本条按地方文化资料收录。',
    sources: [
      official('青铜峡市政府 · 第八批非遗代表作名录', 'https://www.qtx.gov.cn/xxgk/zfxxgkml/zfwj_17271/202306/t20230627_4160237.html'),
      source('文化和旅游部 · 青铜峡黄河大峡谷旅游区', 'https://sjfw.mct.gov.cn/site/dataservice/culdetails?curId=10&id=35119'), first,
      source('中新网视频新闻 · 宁夏青铜峡中华黄河坛（2012-07-17）', 'https://www.chinanews.com/shipin/cnstv/2012/07-17/news78757.shtml')
    ]
  }
}

export function withEvidence(item) {
  const record = records[item.id]
  const evidence = {
    level: pending, officialName: pending, batch: pending, number: pending, region: pending,
    inheritor: '', checkedAt: '2026-12-18',
    status: record.level ? record.level + '名录已核对' : '未列入已核对名录，按地方文化资料收录',
    badge: record.level || '地方文化资料',
    periodBasis: record?.periodBasis || (item.period === '年代待核实'
      ? '现有资料未记载具体仪式举办年代。'
      : '现有资料未记载该项目的起源年代。'),
    imageCredit: '作者、原始出处及授权待核实',
    modelCredit: item.assembly === 'raft' ? '本站依据档案制作的十四囊式羊皮筏子三维结构示意。'
      : item.models?.length ? '原始档案自述为自采，但采集者身份、公开展示授权与再利用许可均待核实。' : '无模型',
    ...record
  }
  const geo = geographicEvidence(item);
  const mergedSources = [...(evidence.sources || []), ...geo.geoSources];
  evidence.locationBasis = geo.locationBasis;
  evidence.routeBasis = geo.routeBasis;
  evidence.sources = mergedSources.filter((source, index) => mergedSources.findIndex((other) => other.url === source.url) === index);
  return { ...item, evidence, level: evidence.level, inheritor: evidence.inheritor, protectionStatus: pending }
}
