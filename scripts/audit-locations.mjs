// 边界误差提示：OpenStreetMap 行政区边界为开放许可数据；±0.01°（约 1 km）样点只用于判断边界附近命中是否稳定，不代表测绘精度。
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { heritageData } from '../src/data/heritageData.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const shouldWrite = args.includes('--write');
const rawArg = args.find(arg => !arg.startsWith('-'));
const rawPath = rawArg ? resolve(rawArg) : join(ROOT, 'src', 'data', 'osm-boundaries.raw.json');
const OFFSET = 0.01;

const ADCODE_BY_COUNTY = {
  '兴庆区': 640104, '西夏区': 640105, '金凤区': 640106, '永宁县': 640121,
  '贺兰县': 640122, '灵武市': 640181, '大武口区': 640202, '惠农区': 640205,
  '平罗县': 640221, '利通区': 640302, '红寺堡区': 640303, '盐池县': 640323,
  '同心县': 640324, '青铜峡市': 640381, '原州区': 640402, '西吉县': 640422,
  '隆德县': 640423, '泾源县': 640424, '彭阳县': 640425, '沙坡头区': 640502,
  '中宁县': 640521, '海原县': 640522
};

function inRing(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > lat) !== (yj > lat) &&
        lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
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
  if (!geometry) return false;
  if (geometry.type === 'Polygon') {
    return inPolygon(lng, lat, geometry.coordinates);
  }
  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.some(polygon => inPolygon(lng, lat, polygon));
  }
  return false;
}

const raw = JSON.parse((await readFile(rawPath, 'utf8')).replace(/^\uFEFF/, ''));
const relations = (raw.relations ?? []).filter(relation => relation.adminLevel === 6);
if (relations.length !== 22) throw new Error(`OSM 区县 relation 数量异常: ${relations.length}`);

const features = relations.map(relation => {
  const adcode = ADCODE_BY_COUNTY[relation.name];
  if (!adcode) throw new Error(`缺少 adcode 映射: ${relation.name}`);
  return {
    properties: {
      name: relation.name,
      adcode,
      center: relation.center ?? null,
      relationId: relation.id
    },
    geometry: relation.geometry,
    source: relation.relationUrl ?? `https://www.openstreetmap.org/relation/${relation.id}`
  };
});

const samples = [
  [0, 0], [-1, -1], [0, -1], [1, -1],
  [-1, 0], [1, 0],
  [-1, 1], [0, 1], [1, 1],
].map(([dx, dy]) => [dx * OFFSET, dy * OFFSET]);

const rows = heritageData.map(item => {
  const lng = Number(item.lng);
  const lat = Number(item.lat);
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
    throw new Error(`经纬度无效: ${item.id} (${item.county})`);
  }

  const declared = features.find(feature => feature.properties.name === item.county);
  if (!declared) throw new Error(`找不到区县: ${item.county} (id=${item.id})`);

  const hitFeatures = features.filter(feature => inGeometry(lng, lat, feature.geometry));
  const hitNames = [
    ...new Set(hitFeatures.map(feature => feature.properties.name).filter(Boolean)),
  ];
  const match = hitNames.includes(declared.properties.name);
  const stable = samples.every(([dx, dy]) =>
    inGeometry(lng + dx, lat + dy, declared.geometry)
  );

  return {
    id: item.id,
    county: item.county,
    adcode: declared.properties.adcode,
    lng,
    lat,
    hit: hitNames.join('、'),
    match,
    stable,
    center: declared.properties.center,
    source: declared.source,
  };
});

const output = JSON.stringify(rows, null, 2) + '\n';
if (shouldWrite) {
  await writeFile(join(ROOT, 'src', 'data', 'locationChecks.json'), output);
  console.log(`输出 src/data/locationChecks.json（${rows.length} 条）`);
} else {
  process.stdout.write(output);
}
