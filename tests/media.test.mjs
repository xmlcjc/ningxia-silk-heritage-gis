import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { heritageData } from '../src/data/heritageData.js'
import { publicRecord } from '../src/data/publicRecord.js'
import { archiveMedia, localMediaReady, verifyPublicBuild, viewerFiles } from '../scripts/media-policy.mjs'

test('本站清单逐项对应 125 张图片和 5 个模型，缺少原件时题签不引用原件', () => {
  const photos = heritageData.flatMap(item => [item.coverImage, item.thumbImage, ...item.gallery])
  const models = heritageData.flatMap(item => item.models ?? [])
  assert.equal(photos.length, 125)
  assert.equal(models.length, 5)
  assert.deepEqual([...photos, ...models.map(model => model.url)].sort(), Object.keys(archiveMedia).sort())
  for (const { sha256, bytes } of Object.values(archiveMedia)) {
    assert.match(sha256, /^[a-f0-9]{64}$/)
    assert.ok(Number.isSafeInteger(bytes) && bytes > 0)
  }
  for (const item of heritageData) {
    const record = publicRecord(item)
    assert.ok(record.mediaWithheld)
    assert.match(record.coverImage, /^data:image\/svg\+xml/)
    assert.equal(record.thumbImage, record.coverImage)
    assert.deepEqual(record.gallery, [])
    assert.deepEqual(record.models, [])
    assert.match(record.evidence.imageCredit, /本站公开展示/)
    assert.equal(!!item.models?.length, !!record.evidence.sceneNote)
  }
})

test('Git 索引不分发站内素材和本地凭据', { skip: !existsSync('.git') }, () => {
  const tracked = execFileSync('git', ['ls-files', '--', 'public/heritage', 'public/models/*.sog',
    'private-media', 'docs/acceptance/素材授权补证清单.csv'], { encoding: 'utf8' })
  assert.equal(tracked, '')
})

test('题签版拦截模型、脚本中的原件引用和改名副本', t => {
  const dir = mkdtempSync(join(tmpdir(), 'nx-public-media-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  writeFileSync(join(dir, 'index.html'), '<main>档案题签</main>')
  assert.equal(localMediaReady(false, dir), false)
  assert.equal(verifyPublicBuild(dir, false), false)
  assert.throws(() => verifyPublicBuild(dir, true), /缺少文件/)
  const model = join(dir, 'new.sog')
  writeFileSync(model, 'example')
  assert.throws(() => verifyPublicBuild(dir, false), /未登记素材/)
  rmSync(model)
  const url = Object.keys(archiveMedia)[0]
  const script = join(dir, 'app.js')
  writeFileSync(script, JSON.stringify(url))
  assert.throws(() => verifyPublicBuild(dir, false), /题签版引用了档案素材/)
  rmSync(script)
  if (existsSync('public' + url)) {
    copyFileSync('public' + url, join(dir, 'renamed.bin'))
    assert.throws(() => verifyPublicBuild(dir, false), /改名素材副本/)
  }
})

test('部分提供或校验不符时拒绝构建，不静默丢失素材', t => {
  const dir = mkdtempSync(join(tmpdir(), 'nx-partial-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const path = join(dir, Object.keys(archiveMedia)[0])
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, 'unexpected')
  assert.throws(() => localMediaReady(false, dir), /档案素材缺失或与登记版本不符/)
})

test('完整公开包校验登记版本，排除未列入的文件和凭据', { skip: !localMediaReady() }, t => {
  const dir = mkdtempSync(join(tmpdir(), 'nx-site-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  writeFileSync(join(dir, 'index.html'), '<main>本站展示</main>')
  for (const url of [...Object.keys(archiveMedia), ...viewerFiles]) {
    const path = join(dir, url)
    mkdirSync(dirname(path), { recursive: true })
    if (url.startsWith('/')) copyFileSync(join('public', url), path)
    else writeFileSync(path, 'viewer')
  }
  assert.ok(verifyPublicBuild(dir, true))
  const extra = join(dir, 'viewer', 'secret.json')
  writeFileSync(extra, '{}')
  assert.throws(() => verifyPublicBuild(dir, true), /未登记素材/)
  rmSync(extra)
  const form = join(dir, '授权记录.csv')
  writeFileSync(form, 'private')
  assert.throws(() => verifyPublicBuild(dir, true), /本地专用文件/)
  rmSync(form)
  writeFileSync(join(dir, 'models/helanyan.sog'), 'changed')
  assert.throws(() => verifyPublicBuild(dir, true), /素材校验失败/)
})
