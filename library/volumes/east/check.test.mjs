import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {games as base} from '../../catalog.mjs';

const data=await readFile(new URL('./games.json',import.meta.url));
const games=JSON.parse(data.toString('utf8'));
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
const set=(arr,label)=>assert.equal(new Set(arr).size,arr.length,label);
const platforms=new Set('Windows macOS Linux PlayStation Xbox Switch iOS Android 浏览器'.split(' '));
const fields='id title en aliases series year group genre platforms stores art play summary url'.split(' ');
function queryIndex(){
  const byQuery = new Map();
  const existing = new Set(base.flatMap(g=>[g.title,g.en,...g.aliases]).map(normalize));
  for(const g of games){
    for(const q of [g.title,g.en,...g.aliases]){
      const key=normalize(q);
      assert.ok(key&&!existing.has(key),'与首轮搜索名冲突 '+q);
      if(byQuery.has(key)) assert.equal(byQuery.get(key),g.id,q);
      byQuery.set(key,g.id);
    }
  }
  return byQuery;
}
test('UTF-8 无 BOM，独立编号和唯一作品',()=>{
  assert.equal(data.subarray(0,3).toString('hex')==='efbbbf',false);
  assert.ok(Array.isArray(games)&&games.length>=70);
  for(const k of ['id','title','en','url','summary']) set(games.map(g=>normalize(g[k])),k);
  set(games.filter(g=>g.steamId).map(g=>g.steamId),'Steam');
  const old=new Set(base.flatMap(g=>[g.title,g.en]).map(normalize));
  for(const g of games){
    assert.equal(old.has(normalize(g.title))||old.has(normalize(g.en)),false,g.title);
    assert.match(g.id,/^east-[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(fields.every(f=>Object.hasOwn(g,f)),g.id);
    assert.ok(Object.keys(g).every(k=>fields.includes(k)||k==='steamId'));
    assert.doesNotMatch(JSON.stringify(g),/[\u200b-\u200f\u202a-\u202e\ufeff\ufffd]|任天堂|使命召唤|战锤|Warhammer|Call of Duty|Nintendo|PlayStation Studios|季票|通行证/i);
  }
});
test('分类、设备、标签、简介及搜索别名',()=>{
  assert.equal(new Set(games.map(g=>g.group)).size,8);
  for(const g of games){
    assert.match(g.group,/^[A-H]$/);
    assert.ok(Number.isInteger(g.year)&&g.year>=1970&&g.year<=2026,g.id);
    assert.ok(g.platforms.length && g.platforms.every(p=>platforms.has(p)),g.id);
    assert.match(g.en,/[a-z]/i);
    for(const f of ['title','series','genre','summary']) assert.match(g[f],/\p{Script=Han}/u,g.id);
    for(const f of ['aliases','platforms','stores','art','play']){
      assert.ok(Array.isArray(g[f])&&g[f].every(v=>typeof v==='string'&&v.length>0&&v.trim()===v),g.id);
      set(g[f],g.id+' '+f);
    }
    assert.ok(g.aliases.length>=2,g.id);
    for(const tags of [g.art,g.play]){
      assert.ok(tags.length>=2&&tags.length<=4,g.id);
      assert.ok(tags.every(t=>[...t].length>=2&&[...t].length<=10&&/\p{Script=Han}/u.test(t)),g.id);
    }
    set([...g.art,...g.play],g.title);
    assert.ok([...g.summary].length>=20&&[...g.summary].length<=65,g.id);

  }
});
test('点名作品和常用简称命中，端游手游分开',()=>{
  const byQuery=queryIndex();
  for(const q of '黑神话 原神 王者 崩铁 三角洲 永劫 和平精英 逆战 绝区零 鸣潮 明日方舟 DNF 传奇 梦幻西游'.split(' ')){
    assert.ok(byQuery.has(normalize(q)),q);
  }
  for(const [a,b] of [['穿越火线','CF手游'],['英雄联盟手游','王者'],['游戏王MD','游戏王DL'],['逆水寒','逆水寒手游'],['QQ飞车','QQ飞车手游'],['梦幻西游','梦幻西游手游']]){
    assert.ok(byQuery.has(normalize(a))&&byQuery.has(normalize(b)));
    assert.notEqual(byQuery.get(normalize(a)),byQuery.get(normalize(b)));
  }
});
test('HTTPS 来源，Steam 编号与商店一致',()=>{
  for(const g of games){
    const url=new URL(g.url);
    assert.equal(url.protocol,'https:');
    assert.ok(!url.username&&!url.password&&!url.hash);
    if(url.hostname==='store.steampowered.com'){
      assert.ok(Number.isSafeInteger(g.steamId)&&g.steamId>0);
      assert.equal(url.pathname,'/app/'+g.steamId+'/');
      assert.ok(g.stores.includes('Steam'));
    }
    if(g.steamId)assert.ok(g.stores.includes('Steam')&&Number.isSafeInteger(g.steamId));
  }
});
