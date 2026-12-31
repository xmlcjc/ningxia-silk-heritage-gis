import test from 'node:test';
import assert from 'node:assert/strict';
import { heritageData, silkRoadRoutes } from '../src/data/heritageData.js';
import neighbors from '../src/data/ningxia-neighbors.geo.json' with { type: 'json' };

const BOUNDARY_PATTERN = /^https:\/\/www\.openstreetmap\.org\/relation\/\d+$/;

test('heritageData 与 silkRoadRoutes 规模正确', () => {
  assert.equal(heritageData.length, 20);
  assert.equal(silkRoadRoutes.length, 4);
});

test('每条记录引用自身区县与线路依据', () => {
  for (const item of heritageData) {
    assert.ok(
      item.evidence.locationBasis.includes(item.county),
      `${item.id} 的 locationBasis 未包含 ${item.county}`
    );
    const route = silkRoadRoutes.find((candidate) => candidate.name === item.routeRelation);
    assert.ok(route, `${item.id} 缺少线路 ${item.routeRelation}`);
    assert.equal(item.evidence.routeBasis, route.desc);
  }
});

test('来源链接按 URL 去重', () => {
  for (const item of heritageData) {
    const urls = item.evidence.sources.map((source) => source.url);
    assert.equal(new Set(urls).size, urls.length, `${item.id} 存在重复来源链接`);
  }
});

test('每条记录引用唯一 OpenStreetMap 边界与文旅部来源', () => {
  for (const item of heritageData) {
    const boundaries = item.evidence.sources.filter((source) => source.url.includes('www.openstreetmap.org/relation/'));
    assert.equal(boundaries.length, 1, `${item.id} 的 OpenStreetMap 边界来源数量异常`);
    assert.match(boundaries[0].url, BOUNDARY_PATTERN);
    assert.ok(
      item.evidence.sources.some((source) => source.url.includes('www.mct.gov.cn')),
      `${item.id} 缺少文旅部来源`
    );
  }
});

test('id=1 点位位于兴庆区', () => {
  const item = heritageData.find((entry) => entry.id === 1);
  assert.ok(item, '缺少 id=1 记录');
  assert.equal(item.county, '兴庆区');
  assert.equal(item.lng, 106.27);
  assert.equal(item.lat, 38.45);
});

const BANNED_SOURCE_TITLES = ['宁夏古道与线路网络', '须弥山石门关'];

test('OpenStreetMap 边界来源标注 ODbL 1.0', () => {
  for (const item of heritageData) {
    const boundaries = item.evidence.sources.filter((source) => source.url.includes('www.openstreetmap.org/relation/'));
    assert.equal(boundaries.length, 1, `${item.id} 的 OpenStreetMap 边界来源数量异常`);
    assert.equal(boundaries[0].reuse, 'odbl-1.0', `${item.id} 的 OpenStreetMap 来源缺少 ODbL 标记`);
    assert.ok(boundaries[0].title.includes('OpenStreetMap'), `${item.id} 的边界来源标题缺少 OpenStreetMap 署名`);
    assert.ok(boundaries[0].title.includes('ODbL 1.0'), `${item.id} 的边界来源标题缺少 ODbL 1.0 许可`);
  }
});

test('来源标题不含已废弃的古道页面名称', () => {
  for (const item of heritageData) {
    for (const s of item.evidence.sources) {
      for (const banned of BANNED_SOURCE_TITLES) {
        assert.ok(!s.title.includes(banned), `${item.id} 的来源标题仍含「${banned}」`);
      }
    }
  }
});

test('邻省参照层为 OSM 裁剪数据且环闭合', () => {
  assert.deepEqual(
    neighbors.map((province) => [province.adcode, province.name, province.short]),
    [
      [150000, '内蒙古自治区', '内蒙古'],
      [610000, '陕西省', '陕西'],
      [620000, '甘肃省', '甘肃']
    ]
  );
  for (const province of neighbors) {
    assert.ok(province.coordinates.length > 0, `${province.name} 缺少面数据`);
    for (const polygon of province.coordinates) {
      for (const ring of polygon) {
        assert.ok(ring.length >= 4, `${province.name} 存在点数不足的环`);
        assert.deepEqual(ring[0], ring[ring.length - 1], `${province.name} 存在未闭合环`);
        for (const [lng, lat] of ring) {
          assert.ok(lng >= 100 && lng <= 112 && lat >= 32 && lat <= 42, `${province.name} 坐标超出裁剪范围`);
        }
      }
    }
  }
});
