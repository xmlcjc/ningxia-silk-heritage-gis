import test from 'node:test';
import assert from 'node:assert/strict';
import { heritageData } from '../src/data/heritageData.js';
const NAT = '国家级', AUTO = '自治区级', PEND = '待核实';
const id = (i) => String(i.id);
const at = (n) => heritageData.find((i) => String(i.id) === String(n));
test('20 unique ids; level groups 国家级5 自治区级6 待核实9', () => {
  assert.equal(heritageData.length, 20);
  assert.equal(new Set(heritageData.map(id)).size, 20);
  assert.deepEqual(heritageData.reduce((a, i) => ((a[i.level] = (a[i.level] ?? 0) + 1), a), {}), { [NAT]: 5, [AUTO]: 6, [PEND]: 9 });
});
test('evidence.level equals level; only 国家级 number is not 待核实', () => {
  for (const i of heritageData) {
    assert.equal(i.evidence.level, i.level, `id ${id(i)} level`); assert.equal(i.level === NAT, i.evidence.number !== PEND, `id ${id(i)} number`);
  }
});
test('evidence.sources non-empty; each source has title and http(s) url', () => {
  for (const i of heritageData) {
    assert.ok(i.evidence.sources?.length > 0, `id ${id(i)} sources`);
    for (const s of i.evidence.sources) { assert.ok(s.title, `id ${id(i)} title`); assert.match(s.url, /^https?:\/\//, `id ${id(i)} url ${s.url}`); }
  }
});
test('id 18 spot-check; ids 8,10,13,14,15,19,20 are 待核实', () => {
  const i = at(18);
  assert.ok(i, 'id 18 missing');
  assert.equal(i.evidence.officialName, '民间绘画');
  assert.strictEqual(i.evidence.batch, "第一批");
  assert.ok(i.evidence.sources.length >= 3 && i.evidence.sources.some((source) => new URL(source.url).hostname === "www.pingluo.gov.cn"));
  for (const n of [8, 10, 13, 14, 15, 19, 20]) { assert.ok(at(n), `id ${n} missing`); assert.equal(at(n).level, PEND, `id ${n} level`); }
});
test('图片和模型的本站展示许可独立于人物身份、技艺关联和第三方再利用', () => {
  for (const i of heritageData) {
    assert.match(i.evidence.imageCredit, /自采.*本站公开展示.*第三方再利用范围待核实/);
    for (const m of i.models ?? []) {
      const c = String(m.credit ?? '');
      assert.match(c, /自采.*本站公开展示.*第三方再利用范围待核实/);
      assert.equal(c, i.evidence.modelCredit, `id ${id(i)} credit`);
      assert.match(i.evidence.sceneNote, /关联待核实/);
      assert.match(i.evidence.sceneNote, i.id === 20 ? /仅作区域文化背景，非祭祀仪式实景/ : /无法确认人物身份/);
    }
  }
});

const GOVERNMENT_HOSTS = new Set([
  'www.pingluo.gov.cn',
  'www.tongxin.gov.cn',
  'nxlw.gov.cn',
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
  for (const i of heritageData) {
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
