import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {records} from '../../../library/live-catalog.mjs';
import {serveCover} from '../../../cover-server.mjs';
const read=async n=>JSON.parse(await readFile(new URL(n,import.meta.url),'utf8'));
const covers=await read('covers.json'), proof=await read('proof.json');
let old;
await serveCover('/covers/index.json',{method:'GET'},{writeHead(n){assert.equal(n,200)},end(x){old=JSON.parse(x)}},{});
const hashes=new Set();
for(const [id,c] of Object.entries(covers)){
 const p=proof[id];
 assert.equal(records.find(g=>g.id===id)?.title,p.game);
 assert.ok(c.title&&p.ok&&!hashes.has(p.sha256));
 if(id==='lore-blood-bowl-2009')assert.ok(!old[id],'后续版本封面不用于 2009 年版本');
 else assert.equal(old[id],c.source);
 hashes.add(p.sha256);
 for(const x of [c.source,c.url]){
  const u=new URL(x);
  assert.ok(u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&!u.hash&&u.hostname.includes('.')&&!/localhost|\.internal$|\.local$|^[\d.]+$/.test(u.hostname));
 }
 assert.ok(c.source===p.source&&p.sourceStatus===200&&c.url===p.url&&p.method==='GET'&&p.status===200);
 assert.ok(p.width>0&&p.height>0&&p.mime==='image/'+p.format.toLowerCase()&&p.bytes>=1024&&p.bytes<=6291456);
}
console.log({catalog:records.length,missing:records.length-Object.keys(old).length,verified:hashes.size});
