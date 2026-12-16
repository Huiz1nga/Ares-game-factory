// 在本组目录以外不读写任何文件。仅用 Node 内建模块，离线校验结构和检索样例。
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const bytes = readFileSync(new URL('./games.json', import.meta.url));
assert.notDeepEqual([...bytes.subarray(0, 3)], [239, 187, 191], '请使用 UTF-8 无 BOM');
const games = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
assert.ok(Array.isArray(games));
const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const columns = ['id','title','en','aliases','series','year','group','genre','platforms','stores','art','play','summary','url'];
const unique = (values, label) => assert.equal(values.length, new Set(values).size, label);
const clean = s => typeof s === 'string' && s.length > 0 && s.trim() === s && !/[\x00-\x1f\uFFFD]/.test(s);
const han = /\p{Script=Han}/u;
const hosts = new Set(['store.steampowered.com','en.wikipedia.org','www.mobygames.com','tacticusgame.com','apps.apple.com','www.gog.com']);
for (const g of games) {
  const note = g.id;
  assert.ok(/^lore-[a-z0-9]+(-[a-z0-9]+)*$/.test(g.id), note);
  assert.deepEqual(Object.keys(g).filter(k => k !== 'steamId').sort(), [...columns].sort(), note);
  assert.match(g.group, /^[A-H]$/, note);
  assert.ok(Number.isInteger(g.year) && g.year >= 1980 && g.year <= 2026, note);
  assert.ok(clean(g.en) && /[a-z]/i.test(g.en), note);
  for (const k of ['title','series','genre','summary']) assert.ok(clean(g[k]) && han.test(g[k]), note+' '+k);
  assert.ok(g.summary.length >= 20 && g.summary.length <= 65, note);
  for (const k of ['aliases','platforms','stores','art','play']) {
    const a = g[k];
    assert.ok(Array.isArray(a) && a.every(clean), note+' '+k);
    unique(a,note+' '+k);
    if (k !== 'stores') assert.ok(a.length, note+' '+k);
    if (k === 'aliases') assert.ok(a.some(x => han.test(x)),note);
    if (k === 'art' || k === 'play') {
      assert.ok(a.length >= 2 && a.length <= 4, note+' '+k);
      for (const tag of a) assert.ok(han.test(tag) && tag.length >= 2 && tag.length <= 10, note+' '+tag);
    }
  }
  unique([...g.art,...g.play],note+' 标签重复');
  const url = new URL(g.url);
  assert.ok(url.protocol === 'https:' && hosts.has(url.hostname),note);
  if (g.stores.includes('Steam') || g.steamId || url.hostname === 'store.steampowered.com') {
    assert.ok(g.stores.includes('Steam') && Number.isSafeInteger(g.steamId) && g.steamId > 0,note);
    assert.equal(g.url,'https://store.steampowered.com/app/'+g.steamId+'/',note);
  }
}
for (const k of ['id','title','summary','steamId']) unique(games.map(g=>g[k]).filter(Boolean), k+' 不应重复');
unique(games.map(g=>normalize(g.en)+g.year),'同年同英文名重复');
const warhammer = games.filter(g => /战锤/.test(g.series));
const remasters = warhammer.filter(g => /高清复刻/.test(g.genre));
assert.ok(warhammer.length - remasters.length >= 60);
const search = word => games.filter(g => [g.title,g.en,g.series,...g.aliases].some(t => normalize(t).includes(normalize(word))));
for (const [word, id] of [
  ['无人深空','no-mans-sky'],['NMS','no-mans-sky'],['無人深空','no-mans-sky'],
  ['战锤全战3','tw-warhammer-iii'],['全战战锤2','tw-warhammer-ii'],['锤一','tw-warhammer'],
  ['鼠疫2','vermintide-ii'],['战锤四万暗潮','darktide'],['星际战士2','space-marine-ii'],
  ['战锤英雄时代','realms-of-ruin'],['战锤中古','dark-omen'],['战争黎明4','dawn-of-war-iv'],
  ['太空废船','space-hulk-tactics'],['血碗3','blood-bowl-iii'],['荷鲁斯之乱','heresy-legions'],
  ['行商浪人','rogue-trader'],['星际拓荒','outer-wilds'],
]) assert.ok(search(word).some(g=>g.id==='lore-'+id),word);
console.log('通过。共 %d 款，战锤 %d 款（含 %d 款高清复刻），太空题材补充 %d 款。',games.length,warhammer.length,remasters.length,games.length-warhammer.length);
console.log('Steam 编号 %d 个，系列清单来源 %d 条。',games.filter(g=>g.steamId).length,games.filter(g=>g.url.includes('List_of_Games_Workshop_video_games')).length);
