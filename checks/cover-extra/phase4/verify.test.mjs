import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {records} from '../../../library/registry.mjs';

const read = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const mapped = read('../../../library/covers/phase4.json');
const base = read('../../../docs/pm/evidence/coverage.json');
const ids = Object.keys(mapped);
const proof = read('./evidence.json').items;
const {checks,retry} = read('./probe.json');
const {excluded,notReviewed} = read('./excluded.json');
const registry = new Map(records.map(r=>[r.id,r]));
const types = ['image/jpeg','image/png','image/webp','image/avif'];
const validURL = (s,source=false) => {
  const u = new URL(s);
  assert.equal(u.protocol,'https:');
  assert.ok(u.hostname.includes('.') && !u.port && !u.username && !u.password && (source || !u.hash));
  assert.doesNotMatch(u.hostname,/^(localhost|.*\.local|.*\.internal|[\d.]+|\[.*\])$|wikipedia|fandom|wikimedia|youtube|ytimg|igdb/i);
};

test('本次候选、排除与未完成清单完整且互斥，均来自 PM 记录',()=>{
  assert.deepEqual([...ids,...Object.keys(excluded),...notReviewed].sort(),base.missing.map(([id])=>id).sort());
  assert.equal(ids.length,new Set(Object.values(mapped).map(r=>r.url)).size);
  assert.deepEqual(Object.keys(proof).sort(),[...ids].sort());
  assert.deepEqual(Object.keys(checks).sort(),[...ids].sort());
  for (const key of ['console','nintendo','others','special','asia','xbox']) {
    const old = read('../../../library/covers/'+key+'.json');
    assert.deepEqual(ids.filter(id=>Object.hasOwn(old,id)),[]);
  }
});

test('按现有封面协议核验出处、字段与官方商品对应关系',()=>{
  for (const [id,item] of Object.entries(mapped)) {
    assert.deepEqual(Object.keys(item).sort(),['source','title','url']);
    assert.ok(item.title.trim().length>0);
    validURL(item.url);
    validURL(item.source,true);
    assert.notEqual(item.url,item.source);
    assert.doesNotMatch(item.url,/placeholder|favicon|dummythumb|[?&](sig|expires|token|se)=/i);
    assert.equal(registry.get(id)?.year,proof[id].registeredYear,id);
    assert.equal(proof[id].sourceStatus,200,id);
    assert.ok(proof[id].field.length>0 && proof[id].sourceTitle.length>0,id);
    if (proof[id].appId) {
      assert.equal(new URL(item.source).hostname,'store.steampowered.com');
      assert.equal(new URL(item.url).hostname,'shared.fastly.steamstatic.com');
      assert.ok(item.source.includes('/app/'+proof[id].appId+'/'));
      assert.ok(item.url.includes('/apps/'+proof[id].appId+'/'));
    }
  }
});

test('直链两次核查均有兼容响应，保留首次超时，并用摘要检测候选变化',()=>{
  for(const id of ids) {
    const a=proof[id].head, b=retry[id]??checks[id];
    assert.equal(a.status,200,id);
    assert.ok(types.includes(a.type) && a.size>=1024 && a.size<=6*1024*1024,id);
    assert.ok(b.compatible && b.status===200 && types.includes(b.type) &&
      b.length>=1024 && b.length<=6*1024*1024 && b.ms<9500,id);
    assert.equal(createHash('sha256').update(JSON.stringify(mapped[id])).digest('hex'),b.sha256,id);
    if(retry[id]) {
      assert.equal(checks[id].compatible,false,id);
      assert.equal(checks[id].sha256,b.sha256,id);
    }
  }
});

test('同名或替代版本隔离，保持平台和单独发行版本',()=>{
  assert.match(mapped['cod-jackal-assault'].source,/CALLOFDUTYJACKAL/);
  assert.match(mapped['lore-squad-command'].url,/NDS_Warhammer/);
  assert.match(mapped['console-the-last-of-us'].url,/ps3-game-thelastofus/);
  assert.match(mapped['console-god-of-war-2005'].url,/ps2-game-godofwar/);
  assert.match(mapped['jp-silent-hill2'].url,/^https:\/\/img\.konami\.com\//);
  assert.equal(new URL(mapped['jp-silent-hill2'].url).pathname,new URL(proof['jp-silent-hill2'].redirectFrom).pathname);
  for(const id of ['cod-waw-ds','lore-deathwatch','lore-tallarn','west-cs-go','cod-heroes','cod-warzone-mobile']) {
    assert.ok(excluded[id].reason && !mapped[id],id);
  }
});
