import test from 'node:test';
import assert from 'node:assert/strict';
import { heritageData, silkRoadRoutes } from '../src/data/heritageData.js';
import { mapArchiveData } from '../src/data/archiveData.js';
import neighbors from '../src/data/ningxia-neighbors.geo.json' with { type: 'json' };
import osmRaw from '../src/data/osm-boundaries.raw.json' with { type: 'json' };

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
  assert.equal(item.lng, 106.55);
  assert.equal(item.lat, 38.595);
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

function inRing(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function inPolygon(lng, lat, polygon) {
  if (!inRing(lng, lat, polygon[0])) return false;
  for (let i = 1; i < polygon.length; i++) {
    if (inRing(lng, lat, polygon[i])) return false;
  }
  return true;
}
function inGeometry(lng, lat, geometry) {
  if (geometry.type === 'Polygon') return inPolygon(lng, lat, geometry.coordinates);
  return geometry.coordinates.some((polygon) => inPolygon(lng, lat, polygon));
}

test('43 条地图点位均落在对应区县边界内，任意两处点位互相错开', () => {
  const counties = osmRaw.relations.filter((relation) => relation.adminLevel === 6);
  assert.equal(mapArchiveData.length, 43);
  const seen = new Set();
  for (const item of mapArchiveData) {
    assert.ok(Number.isFinite(item.lng) && Number.isFinite(item.lat), `${item.id} 缺少坐标`);
    assert.ok(item.city && item.county && item.routeRelation, `${item.id} 缺少地图字段`);
    const county = counties.find((candidate) => candidate.name === item.county);
    assert.ok(county, `${item.id} 的区县 ${item.county} 不存在`);
    assert.ok(inGeometry(item.lng, item.lat, county.geometry), `${item.id} 不在 ${item.county} 边界内`);
    const key = `${item.lng},${item.lat}`;
    assert.ok(!seen.has(key), `${item.id} 坐标与其他项目重合`);
    seen.add(key);
  }
  for (let i = 0; i < mapArchiveData.length; i++) {
    for (let j = i + 1; j < mapArchiveData.length; j++) {
      const a = mapArchiveData[i], b = mapArchiveData[j];
      const distance = Math.hypot(a.lng - b.lng, a.lat - b.lat);
      assert.ok(distance >= 0.11, `${a.id} 与 ${b.id} 距离过近（${distance.toFixed(3)}°）`);
    }
  }
  for (const [id, city] of [[24, '银川市'], [26, '银川市'], [28, '固原市'], [31, '银川市'], [32, '吴忠市'], [41, '吴忠市'], [43, '银川市']]) {
    assert.equal(mapArchiveData.find((item) => item.id === id).city, city, `全区项目 ${id} 地市归属`);
  }
});
