import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { archiveData } from '../src/data/archiveData.js';
import {
  archiveVideos, videoByHeritageId, videoPlatforms, videoAccountTypes, videoSpreadTags
} from '../src/data/archiveVideos.js';

test('传播影像数据覆盖全部 43 条档案项目，每项一条记录', () => {
  assert.equal(archiveVideos.length, 43);
  assert.equal(new Set(archiveVideos.map(v => v.id)).size, 43);
  assert.deepEqual(
    archiveVideos.map(v => v.id).sort((a, b) => a - b),
    archiveData.map(h => h.id).sort((a, b) => a - b)
  );
  for (const item of archiveData) {
    assert.ok(videoByHeritageId[item.id], `档案 ${item.id} 缺少影像记录`);
  }
});

test('已收录视频字段完整、来源链接与平台一致', () => {
  const available = archiveVideos.filter(v => v.available);
  assert.equal(available.length, 42);
  for (const v of available) {
    assert.ok(videoPlatforms[v.platform], `id ${v.id} platform`);
    assert.match(v.url, v.platform === 'bilibili' ? /^https:\/\/www\.bilibili\.com\/video\/BV/ : /^https:\/\/www\.douyin\.com\/video\/\d+/, `id ${v.id} url`);
    assert.ok(v.title && v.author && v.publishedAt, `id ${v.id} meta`);
    assert.match(v.publishedAt, /^\d{4}-\d{2}-\d{2}$/, `id ${v.id} date`);
    assert.ok(Number.isFinite(v.duration) && v.duration > 0, `id ${v.id} duration`);
    assert.ok(videoAccountTypes[v.accountType], `id ${v.id} accountType`);
    assert.ok(Array.isArray(v.tags) && v.tags.length > 0, `id ${v.id} tags`);
    for (const tag of v.tags) assert.ok(videoSpreadTags.includes(tag), `id ${v.id} tag ${tag}`);
    assert.ok(v.spreadNote && v.spreadNote.length > 20, `id ${v.id} spreadNote`);
    const metrics = Object.values(v.metrics || {});
    assert.ok(metrics.length > 0 && metrics.every(n => Number.isFinite(n) && n >= 0), `id ${v.id} metrics`);
  }
});

test('已收录视频的本地 MP4 与封面资源存在', () => {
  for (const v of archiveVideos.filter(item => item.available)) {
    assert.equal(v.video, `/videos/${String(v.id).padStart(2, '0')}.mp4`);
    assert.equal(v.poster, `/videos/${String(v.id).padStart(2, '0')}.webp`);
    const mp4 = join(process.cwd(), 'public', v.video);
    const poster = join(process.cwd(), 'public', v.poster);
    assert.ok(existsSync(mp4), `缺少 ${mp4}`);
    assert.ok(statSync(mp4).size > 50000, `视频过小 ${mp4}`);
    assert.ok(existsSync(poster), `缺少 ${poster}`);
    assert.ok(statSync(poster).size > 1000, `封面过小 ${poster}`);
  }
});

test('第 13 号鱼尾剑附带的同账号延伸影像字段完整且资源存在', () => {
  const item = videoByHeritageId[13];
  assert.ok(Array.isArray(item.extraVideos) && item.extraVideos.length === 2);
  for (const v of item.extraVideos) {
    assert.equal(v.available, true);
    assert.equal(v.platform, 'bilibili');
    assert.equal(v.author, '五灵妙仙');
    assert.match(v.url, /^https:\/\/www\.bilibili\.com\/video\/BV/);
    assert.ok(v.title && v.publishedAt && v.spreadNote, `扩展视频字段 ${v.title}`);
    assert.ok(Number.isFinite(v.duration) && v.duration > 0);
    assert.ok(videoAccountTypes[v.accountType]);
    for (const tag of v.tags) assert.ok(videoSpreadTags.includes(tag));
    for (const n of Object.values(v.metrics || {})) assert.ok(Number.isFinite(n) && n >= 0);
    for (const rel of [v.video, v.poster]) {
      const fp = join(process.cwd(), 'public', rel);
      assert.ok(existsSync(fp), `缺少 ${fp}`);
      assert.ok(statSync(fp).size > 1000, `资源过小 ${fp}`);
    }
  }
});

test('暂缺项目如实标注，不生成伪造视频字段', () => {
  const missing = archiveVideos.filter(v => !v.available);
  assert.deepEqual(missing.map(v => v.id), [19]);
  assert.ok(missing[0].missingNote && missing[0].missingNote.includes('西吉擀毡'));
  assert.equal(missing[0].video, undefined);
  assert.equal(missing[0].poster, undefined);
});
