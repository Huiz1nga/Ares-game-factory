import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {records} from '../../../library/registry.mjs';

const read=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
const baseline=read('../../../docs/pm/evidence/phase4/coverage.json');
const prior=read('../phase4/excluded.json');
const covers=read('../../../library/covers/phase4b.json');
const ids=Object.keys(covers);
const evidence=read('./evidence.json');
const report=read('./get.json');
const review=read('./review.json');
const registry=new Map(records.map(g=>[g.id,g]));
const sorted=x=>[...x].sort();
const sha=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');

test('覆盖清单、优先组、保留缺口互斥并与交接基线一致',()=>{
  const pending=Object.keys(review.priorityGaps);
  assert.deepEqual(sorted([...ids,...pending,...review.priorGaps]),sorted(baseline.missing.map(([id])=>id)));
  assert.deepEqual(sorted([...ids.filter(id=>prior.notReviewed.includes(id)),...pending]),sorted(prior.notReviewed));
  assert.deepEqual(sorted([...ids.filter(id=>id in prior.excluded),...review.priorGaps]),sorted(Object.keys(prior.excluded)));
  for(const r of Object.values(review.priorityGaps)) assert.ok(r.reason.trim());
  for(const key of ['console','nintendo','others','special','asia','xbox','phase4']){
    const existing=read('../../../library/covers/'+key+'.json');
    assert.deepEqual(ids.filter(id=>Object.hasOwn(existing,id)),[],key);
  }
});

test('候选数据结构、来源与主图安全边界符合现有代理',()=>{
  assert.deepEqual(sorted(ids),sorted(Object.keys(evidence)));
  assert.equal(new Set(Object.values(covers).map(r=>r.url)).size,ids.length);
  for (const [id,r] of Object.entries(covers)) {
    assert.ok(registry.has(id),id);
    assert.deepEqual(Object.keys(r).sort(),['source','title','url']);
    assert.ok(r.title.trim() && r.source!==r.url,id);
    for (const address of [r.source,r.url]) {
      const u=new URL(address);
      assert.equal(u.protocol,'https:',id);
      assert.ok(u.hostname.includes('.') && !u.username && !u.password && !u.port,id);
      assert.doesNotMatch(u.hostname,/localhost|\.local$|\.internal$|^[\d.]+$|wikipedia|wikimedia|fandom|youtube|igdb/i);
    }
    assert.equal(new URL(r.url).hash,'');
    assert.doesNotMatch(r.url,/placeholder|favicon|[?&](?:token|sig|expires)=/i);
    assert.equal(evidence[id].registryYear,registry.get(id).year,id);
    assert.equal(evidence[id].sourceMethod,'GET');
    assert.equal(evidence[id].sourceStatus,200);
    for(const f of ['sourceTitle','field','version']) assert.ok(evidence[id][f]?.trim(),id);
  }
});

test('真实 GET 记录绑定具体条目、正文摘要、签名和 MIME，排除只查头部的记录',()=>{
  assert.equal(report.method,'GET');
  assert.equal(report.timeoutMs,9500);
  assert.deepEqual(sorted(ids),sorted(Object.keys(report.checks)));
  for(const id of ids){
    const r=report.checks[id];
    assert.equal(r.entryHash,sha(covers[id]),id);
    assert.equal(r.compatible,true,id);
    assert.equal(r.status,200,id);
    assert.ok(r.bytes>=1024 && r.bytes<=6*1024*1024,id);
    assert.match(r.mime,/^image\/(png|webp|avif|jpeg)$/);
    assert.equal(r.detected,r.mime,id);
    assert.match(r.imageHash,/^[0-9a-f]{64}$/);
    assert.ok(Date.parse(r.batchFinish)>=Date.parse(r.batchStart),id);
  }
  assert.equal(new Set(Object.values(report.checks).map(r=>r.imageHash)).size,ids.length);
});

test('系列和同名版本分别匹配，排除活动横幅、背景底图与格式异常',()=>{
  for (const id of ids.filter(id=>id.startsWith('cod-bf-'))) {
    assert.equal(new URL(covers[id].source).hostname,'www.dice.se');
    assert.ok(evidence[id].field.includes(covers[id].title+' | '),id);
    assert.ok(evidence[id].field.includes(String(registry.get(id).year)),id);
  }
  for (const id of ids.filter(id=>id.startsWith('west-nfs-'))) {
    assert.match(covers[id].source,/^https:\/\/www\.nintendo\.com\/en-gb\/Games\/(Nintendo-GameCube|Wii)\//);
    assert.ok(evidence[id].version.includes('/'+registry.get(id).year),id);
  }
  for (let i=1;i<=4;i++){
    const id='console-forza-motorsport-'+(i===1?'2005':i);
    assert.ok(covers[id].url.includes('timeline_forza_motorsport_'+i+'_'),id);
  }
  assert.match(covers['console-god-of-war-2'].url,/thumbnail-gow-ii-/);
  assert.match(covers['east-elsword'].url,/\/apps\/237310\//);
  assert.match(covers['lore-lost-crusade'].source,/warhammer-40000-lost-crusade/);
  for(const id of ['east-roco-kingdom','lore-blood-bowl-kerrunch','east-moonlight-blade']){
    const r=review.priorityGaps[id];
    assert.ok(!covers[id] && r.check.status===200);
    assert.equal(r.check.entryHash,sha(r.trial));
  }
});
