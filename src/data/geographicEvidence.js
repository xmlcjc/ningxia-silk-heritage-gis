import snapshot from './locationChecks.json' with { type: 'json' }

const locationRecord = (item) => snapshot.find((entry) => entry.id === item?.id);

export function checkedLocation(item) {
  const record = locationRecord(item);
  if (!record || item?.county !== record.county || item?.lng !== record.lng || item?.lat !== record.lat || record.match !== true) {
    return '展示点已变动或与标注区县不符，需复核。';
  }
  return `原展示点经纬度为（${item.lng}, ${item.lat}），沿用版本 fef46e7。2026-12-25 按原值比对 OpenStreetMap 区县边界，落入${record.hit}，未做坐标系转换，采集精度不明，不定位传习地。${record.stable ? '' : '该点位邻近区县界线，归属判定可能随边界数据源变化。'}`;
}

// 文旅部文章原文标题：《宁夏二十一景——绘就宁夏文化旅游新底色》（来源《中国旅游报》，2023-01-17）。
const MCT_ROUTE_ARTICLE = {
  title: '文化和旅游部 · 宁夏二十一景——绘就宁夏文化旅游新底色（来源：《中国旅游报》，2023-01-17）',
  url: 'https://www.mct.gov.cn/wlbphone/wlbydd/xxfb/qglb/nx/202301/t20230117_938687.html'
};

// 文旅部专题页原文标题：《宁夏·周月汉风 古道固原》（2024-07-17）。全文不含须弥山、石门关字样。
const MCT_GUYUAN_FEATURE = {
  title: '文化和旅游部 · 宁夏·周月汉风 古道固原（2024-07-17）',
  url: 'https://zhuanti.mct.gov.cn/xcss2024_xcygj/ningxia/detail/7204.html'
};

export const routeEvidence = {
  '萧关道': {
    desc: '汉唐萧关道经宁夏南部连接长安与凉州，原州（今固原）为枢纽。萧关道在宁夏境内长190余公里，泾源县瓦厅村自汉唐起雄踞萧关古道。沿线具体技艺传播关系待证。',
    sources: [MCT_ROUTE_ARTICLE, MCT_GUYUAN_FEATURE]
  },
  '环灵道': {
    desc: '唐宋环灵道经环州（今环县）往灵州（今吴忠一带），本图仅示意此段。唐宋时期以灵州为中心形成环灵道和长安西域道。沿线具体技艺传播关系待证。',
    sources: [MCT_ROUTE_ARTICLE]
  },
  '长安西域道': {
    desc: '文旅部资料将长安西域道置于经灵州网络中。唐宋时期以灵州为中心形成环灵道和长安西域道。图上仅取六盘山隆德向西作主题示意，与文献口径有差异。沿线具体技艺传播关系待证。',
    sources: [MCT_ROUTE_ARTICLE]
  },
  '灵州道': {
    desc: '灵州道自灵州西渡黄河，经中卫往武威，图上分支仅示意。“灵州道”为本站线路命名，文旅部原文未使用该名称，仅记其走向：由长安北上经环州到灵州，再向西渡黄河经中卫到甘肃武威。沿线具体技艺传播关系待证。',
    sources: [MCT_ROUTE_ARTICLE]
  }
};

export function geographicEvidence(item) {
  const route = routeEvidence[item.routeRelation];
  const record = locationRecord(item);
  return {
    locationBasis: checkedLocation(item),
    routeBasis: route ? route.desc : '未匹配路线记录',
    geoSources: [
      ...(route ? route.sources : []),
      {
        title: `${item.county}区县边界（OpenStreetMap contributors · ODbL 1.0）`,
        url: record?.source ?? 'https://www.openstreetmap.org/copyright',
        reuse: 'odbl-1.0'
      }
    ]
  };
}
