import snapshot from './locationChecks.json' with { type: 'json' }

const locationRecord = (item) => snapshot.find((entry) => entry.id === item?.id);

export function checkedLocation(item) {
  const record = locationRecord(item);
  if (!record || item?.county !== record.county || item?.lng !== record.lng || item?.lat !== record.lat || record.match !== true) {
    return '展示点坐标已变动，与标注区县不符。';
  }
  return `展示点坐标为（${item.lng}, ${item.lat}），按 OpenStreetMap 区县边界核对，该点位于${record.hit}。坐标未做坐标系转换。该点为展示位置，不是传习地。${record.stable ? '' : '该点邻近区县界线。'}`;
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
    desc: '汉唐萧关道经宁夏南部连接长安与凉州，原州（今固原）为枢纽。萧关道在宁夏境内长190余公里，泾源县瓦厅村自汉唐起雄踞萧关古道。',
    sources: [MCT_ROUTE_ARTICLE, MCT_GUYUAN_FEATURE]
  },
  '环灵道': {
    desc: '唐宋环灵道经环州（今环县）往灵州（今吴忠一带）。唐宋时期以灵州为中心形成环灵道和长安西域道。',
    sources: [MCT_ROUTE_ARTICLE]
  },
  '长安西域道': {
    desc: '文旅部资料将长安西域道置于经灵州网络中。唐宋时期以灵州为中心形成环灵道和长安西域道。',
    sources: [MCT_ROUTE_ARTICLE]
  },
  '灵州道': {
    desc: '灵州道自灵州西渡黄河，经中卫往武威。文旅部资料记其走向为：由长安北上经环州到灵州，再向西渡黄河经中卫到甘肃武威。',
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
