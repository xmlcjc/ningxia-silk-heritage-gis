import test from 'node:test';
import assert from 'node:assert/strict';
import { heritageData } from '../src/data/heritageData.js';
import { archiveData, archiveCategories } from '../src/data/archiveData.js';
import { getProjectStats } from '../src/data/project/index.js';
import { readFileSync } from 'node:fs';
import { heritageCatalogue, catalogueSources } from '../src/data/heritageCatalogue.js';
import { searchHeritage } from '../src/utils/heritageSearch.js';
const NAT = '国家级', AUTO = '自治区级', PEND = '待核实';
const id = (i) => String(i.id);
const at = (n) => archiveData.find((i) => String(i.id) === String(n));
test('图文档案保留 20 个独立点位编号，区分名录级别和未确认资料', () => {
  assert.equal(heritageData.length, 20);
  assert.equal(new Set(heritageData.map(id)).size, 20);
  assert.deepEqual(heritageData.reduce((a, i) => ((a[i.level] = (a[i.level] ?? 0) + 1), a), {}), { [NAT]: 5, [AUTO]: 9, 县级: 1, [PEND]: 5 });
});
test('evidence.level equals level; only 国家级 number is not 待核实', () => {
  for (const i of archiveData) {
    assert.equal(i.evidence.level, i.level, `id ${id(i)} level`); assert.equal(i.level === NAT, i.evidence.number !== PEND, `id ${id(i)} number`);
  }
});
test('evidence.sources non-empty; each source has title and http(s) url', () => {
  for (const i of archiveData) {
    assert.ok(i.evidence.sources?.length > 0, `id ${id(i)} sources`);
    for (const s of i.evidence.sources) { assert.ok(s.title, `id ${id(i)} title`); assert.match(s.url, /^https?:\/\//, `id ${id(i)} url ${s.url}`); }
  }
});
test('地方文化资料不沿用其他地区、传承人或农业文化遗产的名录级别', () => {
  const i = at(18);
  assert.ok(i, 'id 18 missing');
  assert.equal(i.evidence.officialName, '民间绘画');
  assert.strictEqual(i.evidence.batch, "第一批");
  assert.ok(i.evidence.sources.length >= 3 && i.evidence.sources.some((source) => new URL(source.url).hostname === "www.pingluo.gov.cn"));
  for (const n of [8, 16, 17, 19, 20]) {
    assert.equal(at(n).level, PEND);
    assert.equal(at(n).evidence.officialName, PEND);
    assert.match(at(n).evidence.status, /未列/);
    assert.ok(!heritageCatalogue.some(row => row.archiveId === n));
  }
  assert.match(at(8).inheritor, /柳生平、崔诗芮/);
  assert.equal(at(16).evidence.badge, '农业文化遗产');
});
test('图文档案旧题名可查，级别限于重新核对过的项目及地区', () => {
  for (const [term, n] of [['同心清真小吃制作技艺', 10], ['永宁回族武术', 13], ['海原花儿会', 15]]) {
    assert.deepEqual(searchHeritage(heritageData, term).map(item => item.id), [n]);
    assert.equal(at(n).level, AUTO);
    assert.notEqual(at(n).evidence.officialName, term);
  }
  assert.equal(at(13).evidence.region, '银川市');
  assert.equal(at(14).evidence.officialName, '窑洞营造技艺');
  assert.equal(at(14).level, '县级');
  assert.equal(at(15).category, '传统音乐');
  assert.equal(at(15).evidence.officialName, '回族山花儿');
  assert.match(at(15).evidence.region, /海原县/);
});
test('名录索引保留同编号的子项、正表和扩展表，关联已有档案，不生成坐标', () => {
  const national = heritageCatalogue.filter(row => row.level === NAT);
  assert.equal(national.length, 28);
  assert.equal(national.filter(row => !row.archiveId).length, 0);
  assert.equal(searchHeritage(national, 'IX-17').length, 3);
  assert.equal(new Set(heritageCatalogue.map(id)).size, 237);
  for (const [key, regular, expanded] of [['nx1', 6, 0], ['nx2', 2, 0], ['nx5', 30, 7], ['nx6', 60, 22], ['nx7', 39, 26], ['py2', 17, 0]]) {
    const rows = heritageCatalogue.filter(row => row.url === catalogueSources[key]);
    assert.equal(rows.length, regular + expanded);
    assert.equal(rows.filter(row => row.type === '扩展项目').length, expanded);
  }
  for (const row of heritageCatalogue) {
    assert.ok(row.name && row.level && row.region && row.category && row.batch);
    assert.match(row.url, /^https:\/\//);
    assert.equal(Boolean(row.number), row.level === NAT);
    assert.equal(Boolean(row.serial), row.level !== NAT);
    assert.ok(!('lat' in row || 'lng' in row));
    if (row.archiveId) {
      const target = at(row.archiveId);
      assert.equal(target.level, row.level);
      assert.ok(target.evidence.officialName.includes(row.name), row.name);
      if (row.number) assert.equal(target.evidence.number, row.number);
    }
  }
  for (const item of archiveData.filter(h => h.level !== PEND)) {
    assert.ok(heritageCatalogue.some(row => row.archiveId === item.id), item.name);
  }
  assert.deepEqual(heritageCatalogue.filter(row => row.archiveId === 10).map(row => row.name), ['同心汤碗制作技艺', '韦州馃子（锅盖梁子）']);
});
test('国家级 28 个子项一一对应，43 条档案均设地图字段并统计到五地市', () => {
  const national = heritageCatalogue.filter(row => row.level === NAT);
  assert.equal(new Set(national.map(row => row.archiveId)).size, 28);
  assert.equal(archiveData.length, 43);
  assert.equal(new Set(archiveData.map(id)).size, 43);
  assert.equal(archiveCategories.length, 11);
  assert.equal(heritageCatalogue.filter(r => !r.archiveId).length, 198);
  assert.deepEqual(searchHeritage(archiveData, 'IX-17').map(i => i.id), [37, 38, 39]);
  assert.equal(at(31).inheritor, '');
  assert.equal(at(33).inheritor, '于振玲');
  const stats = getProjectStats();
  assert.equal(stats.total, 43);
  assert.equal(stats.points, 43);
  assert.equal(stats.byLevel[NAT], 28);
  assert.equal(Object.values(stats.byCity).reduce((a,b) => a + b), 43);
  const inferred = archiveData.filter(i => i.id >= 21);
  assert.equal(inferred.length, 23);
  const sitemap = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
  for (const item of inferred) {
    const row = national.find(n => n.archiveId === item.id);
    assert.equal(row.url, item.evidence.sources[0].url);
    assert.equal(row.region, item.region);
    assert.equal(row.batch, item.evidence.batch);
    assert.ok(item.evidence.unit && item.intro && item.overview && item.craft && item.value && item.process);
    assert.ok(Number.isFinite(item.lat) && Number.isFinite(item.lng), `id ${item.id} 缺少坐标`);
    assert.ok(item.city && item.county && item.routeRelation, `id ${item.id} 缺少地图字段`);
    assert.match(item.evidence.locationBasis, /示意位置/);
    assert.ok(sitemap.includes('/archive/' + item.id + '</loc>'));
  }
});
test('21–43 档案各收录 5 张有出处的照片，缩略图不计入图集', () => {
  const keys = new Set();
  const urls = new Set();
  for (let n = 21; n <= 43; n++) {
    const item = at(n);
    assert.equal(item.photos.length, 5);
    assert.deepEqual(item.photos.map(photo => photo.src), [item.coverImage, ...item.gallery]);
    assert.match(item.evidence.imageCredit, /授权待核实/);
    for (const photo of item.photos) {
      assert.ok(photo.key && photo.title && photo.publisher, item.name);
      assert.match(photo.source, /^https?:\/\//);
      keys.add(photo.key);
    }
    for (const path of [item.coverImage, item.thumbImage, ...item.gallery]) {
      assert.ok(path.startsWith('/heritage/' + n + '/'));
      urls.add(path);
      const file = readFileSync(new URL('../public' + path, import.meta.url));
      assert.equal(file.toString('ascii', 8, 12), 'WEBP', item.name);
    }
  }
  assert.equal(keys.size, 115);
  assert.equal(urls.size, 115 + 23);
});
test('model credits: 授权+待核实, no 可公开展示, equals evidence.modelCredit', () => {
  for (const i of archiveData) {
    for (const m of i.models ?? []) {
      const c = String(m.credit ?? '');
      assert.ok(c.includes('授权') && c.includes('待核实') && !c.includes('可公开展示'), `id ${id(i)} credit`);
      assert.equal(c, i.evidence.modelCredit, `id ${id(i)} credit`);
    }
  }
});

const GOVERNMENT_HOSTS = new Set([
  'www.pingluo.gov.cn',
  'www.tongxin.gov.cn',
  'nxlw.gov.cn',
  'www.nxlw.gov.cn',
  'www.dwk.gov.cn',
  'www.nxxj.gov.cn',
  'www.qtx.gov.cn',
  'www.pengyang.gov.cn',
  'www.nx.gov.cn',
  'whhlyt.nx.gov.cn'
]);
const NON_CITABLE_DOMAINS = [
  'ihchina.cn',
  'minwang.com.cn',
  'fsou.com',
  'people.com.cn',
  'chinanews.com',
  'sohu.com',
  'fx361.com',
  'crnews.net',
  'nxrb.cn'
];
const hostMatchesDomain = (host, domain) => host === domain || host.endsWith(`.${domain}`);

test('official-citable 仅用于政府域名原文来源', () => {
  let citableCount = 0;
  for (const i of archiveData) {
    for (const s of i.evidence.sources) {
      const host = new URL(s.url).hostname;
      if (s.reuse === 'official-citable') {
        citableCount += 1;
        assert.ok(GOVERNMENT_HOSTS.has(host), `id ${id(i)} 的 official-citable 来源域名不属政府域名集合：${host}`);
      }
      for (const domain of NON_CITABLE_DOMAINS) {
        assert.ok(
          !(hostMatchesDomain(host, domain) && s.reuse === 'official-citable'),
          `id ${id(i)} 的来源 ${host} 不得标记 official-citable`
        );
      }
    }
  }
  assert.ok(citableCount > 0, '未发现任何 official-citable 政府原文来源');
});
