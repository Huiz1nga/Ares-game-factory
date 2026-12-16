import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { records } from '../../library/registry.mjs';

const base = new URL('../../library/covers/', import.meta.url);
const parse = url => JSON.parse(readFileSync(url, 'utf8'));
const covers = parse(new URL('others.json', base));
const snapshot = parse(new URL('./verification.json', import.meta.url));
const ids = Object.keys(covers);
const library = new Map(records.map(g => [g.id, g]));
const baseline = ['A2','C2','C3','D6','F6','H2','H4','H5','H7'];
const outside = /^(?:SKY$|GTA$|console-|west-gta-|fill-(?!wow-classic$|warcraft-3-frozen-throne$|aether-gazer$|valorant$))/;

test('仅补充本组无 steamId 的注册表作品，无重复键、复用图片或跨组覆盖', () => {
  const raw = readFileSync(new URL('others.json',base), 'utf8');
  assert.equal([...raw.matchAll(/^\s*"[^"]+"\s*:\s*\{/gm)].length, ids.length);
  assert.equal(new Set(Object.values(covers).map(x => x.url)).size, ids.length);
  for (const id of ids) {
    assert.ok(library.has(id) && !library.get(id).steamId, id);
    assert.ok(!outside.test(id), id);
  }
  for (const file of readdirSync(base).filter(f => f.endsWith('.json') && f !== 'others.json')) {
    const other = parse(new URL(file,base));
    assert.deepEqual(ids.filter(id => Object.hasOwn(other,id)), [], file);
  }
});

test('字段齐全，直链与出处均为 HTTPS，排除百科、临时签名、视频和占位图', () => {
  for (const [id, item] of Object.entries(covers)) {
    assert.deepEqual(Object.keys(item).sort(), ['source','title','url'],id);
    assert.ok(item.title.trim().length>0,id);
    for (const s of [item.url, item.source]) {
      const u = new URL(s);
      assert.equal(u.protocol,'https:',id);
      assert.ok(!u.username && !u.password,id);
      assert.doesNotMatch(u.hostname,/wikipedia|wikimedia|fandom|youtube|ytimg|wiki\.gg/i,id);
    }
    assert.notEqual(item.url,item.source,id);
    assert.doesNotMatch(item.url, /[?&](?:sig|expires|se|token|x-amz-signature)=|placeholder|dummythumb|favicon|youtube/i,id);
  }
});

test('每项绑定核验时的记录摘要及 HEAD 响应，离线运行不请求图片', () => {
  assert.deepEqual(Object.keys(snapshot).sort(),[...ids].sort());
  for(const id of ids) {
    const {sha256,code,mime,bytes,field} = snapshot[id];
    assert.equal(sha256,createHash('sha256').update(JSON.stringify(covers[id])).digest('hex'),id);
    assert.equal(code,200,id);
    assert.match(mime,/^image\/(?:png|jpeg|webp)(?:;|$)/,id);
    assert.ok(bytes>0 && field.length>0,id);
  }
});

test('常用作品齐全，COD 国服、国际版、重制战役与 BO4 分别匹配', () => {
  for(const id of baseline) assert.ok(covers[id],id);
  assert.match(covers.H7.source,/a_realm_reborn/);
  assert.match(covers['cod-bo4'].source,/black-ops-4/i);
  assert.match(covers['cod-mw2cr'].source,/campaign-remastered/i);
  assert.match(covers['cod-mobile-cn'].source,/apps\.apple\.com\/cn\/.*1488410151/);
  assert.match(covers['cod-mobile'].source,/com\.activision\.callofduty\.shooter/);
  assert.ok(!covers['cod-3'] && !covers['cod-mw-ds']);
});

test('暴雪原版、资料片、重制版以及同名端手游保持独立出处', () => {
  for (const group of [
    ['west-warcraft-3','fill-warcraft-3-frozen-throne','west-warcraft-3-reforged'],
    ['west-starcraft','west-starcraft-remastered','west-starcraft-2'],
    ['west-diablo-2','west-diablo-2-resurrected'],
    ['west-wow','fill-wow-classic'],
    ['east-fantasy-westward-mobile','east-fantasy-westward-journey'],
    ['east-sword-of-justice','east-justice-online'],
  ]) assert.equal(new Set(group.map(id => covers[id].source)).size,group.length,group.join(' '));
});
