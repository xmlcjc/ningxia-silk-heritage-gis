import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { heritageData } from '../src/data/heritageData.js'
import { publicRecord } from '../src/data/publicRecord.js'
import { verifyPublicBuild, withheld } from '../scripts/media-policy.mjs'

test('待核清单逐项对应 125 张图片和 5 个模型，公开题签不引用原件', () => {
  const photos = heritageData.flatMap(item => [item.coverImage, item.thumbImage, ...item.gallery])
  const models = heritageData.flatMap(item => item.models ?? [])
  assert.equal(photos.length, 125)
  assert.equal(models.length, 5)
  assert.deepEqual([...photos, ...models.map(model => model.url)].sort(), Object.keys(withheld).sort())
  for (const { sha256, bytes } of Object.values(withheld)) {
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
    assert.match(record.evidence.imageCredit, /授权.*待核实/)
    assert.equal(!!item.models?.length, !!record.evidence.sceneNote)
  }
})

test('Git 索引不收录待核原件和本地凭据', { skip: !existsSync('.git') }, () => {
  const tracked = execFileSync('git', ['ls-files', '--', 'public/heritage', 'public/models/*.sog',
    'private-media', 'docs/acceptance/素材授权补证清单.csv'], { encoding: 'utf8' })
  assert.equal(tracked, '')
})

test('公开包检查拦截本地模型、脚本中的原件引用和改名副本', t => {
  const dir = mkdtempSync(join(tmpdir(), 'nx-public-media-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  writeFileSync(join(dir, 'index.html'), '<main>档案题签</main>')
  verifyPublicBuild(dir)
  const model = join(dir, 'new.sog')
  writeFileSync(model, 'example')
  assert.throws(() => verifyPublicBuild(dir), /本地专用文件/)
  rmSync(model)
  const url = Object.keys(withheld)[0]
  const script = join(dir, 'app.js')
  writeFileSync(script, JSON.stringify(url))
  assert.throws(() => verifyPublicBuild(dir), /引用了待核素材/)
  rmSync(script)
  if (existsSync('public' + url)) {
    copyFileSync('public' + url, join(dir, 'renamed.bin'))
    assert.throws(() => verifyPublicBuild(dir), /待核素材副本/)
  }
})
