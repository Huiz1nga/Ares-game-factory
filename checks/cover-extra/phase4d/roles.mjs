// Process-local integration exercise. No server, personal input, registry files or browser state.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {records} from '../../../library/live-catalog.mjs';
import {entries as previous} from '../../../library/volumes/phase4c/entries.mjs';
import {entries} from '../../../library/volumes/phase4d/entries.mjs';

const root = new URL('../../../',import.meta.url);
const hash = x => createHash('sha256').update(x).digest('hex');
const ids=new Set(records.map(g=>g.id));
assert.equal(ids.size,records.length);
for (const g of [...previous,...entries]) {
  assert.ok(ids.has(g.id),'missing from live-catalog: '+g.id);
}
const {games,search,compile}=await import(new URL('library/explore.mjs',root));
const {roleOf,startsDeck}=await import(new URL('studio/intake/references.mjs',root));
const catalogue=new Map(games.map(g=>[g.id,g]));
const present = entries.map(g=>catalogue.get(g.id));
const visible = [
  ['玩法',(g,m)=>['grid','route','garden'].includes(m.tag)||startsDeck(g,m)],
  ['画风',(_,m)=>['mint','dusk','neon','ink'].includes(m.tag)],
  ['手感',(_,m)=>['calm','brisk','forgiving','strict'].includes(m.tag)]
];
const filtered = (g,k,test) => g.moments.filter(m=>roleOf(g,m)===k&&test(g,m));
const roles=Object.fromEntries(visible.map(([k,test])=>[k,present.flatMap(g=>
  filtered(g,k,test).map(m=>({id:g.id,tag:startsDeck(g,m)?'deck':m.tag,moment:m.id,label:m.label})))]));
const counts=Object.fromEntries(Object.entries(roles).map(([k,rows])=>[k,new Set(rows.map(x=>x.id)).size]));
const atLeastOne=new Set(Object.values(roles).flat().map(x=>x.id)).size;
const blocked=present.filter(g=>!Object.values(roles).flat().some(row=>row.id===g.id)).map(g=>g.id);
const {prepareEdition}=await import(new URL('production/pipeline/edition.mjs',root));
const {loadAtlas}=await import(new URL('production/pipeline/atlas.mjs',root));
const {makePlan}=await import(new URL('studio/model.mjs',root));
const {createVersion,editVersion}=await import(new URL('production/deck/delivery.mjs',root));
const catalogueAdapter=await loadAtlas();
for(const g of present){
  const found=search(g.title).slice(0,12).map(row=>(row.game??row).id);
  assert.ok(found.includes(g.id),'not found: '+g.title);
}
const cases=[
  ['grid','tomb-raider-legend','audiosurf','neon','speedrunners'],
  ['route','trackmania-nations-forever','flower','mint','mirrors-edge-catalyst'],
  ['deck','potionomics','arkham-city','neon',null]
];
function pick(kind,name,tag){
  const ref=roles[kind].find(x=>x.id==='phase4d-'+name&&x.tag===tag);
  assert.ok(ref,kind+' '+name+' '+tag);
  return {gameId:ref.id,momentId:ref.moment,priority:'must'};
}
function standardDraft(draft,plan,target){
  return {
    format:'zaochang/reference-brief/1',synthetic:true,intent:draft.text,picks:draft.picks,sourceCount:3,
    references:draft.picks.map(({gameId,momentId,priority})=>{
      const g=catalogue.get(gameId),m=g.moments.find(m=>m.id===momentId);
      return {gameId,momentId,priority,title:g.title,year:g.year,source:g.url,aspect:m.kind,
        label:m.label,mapping:m.tag,scope:'prototype-option'};
    }),
    prototype:{engine:plan.engine,params:{...plan.params,target},applied:plan.applied,
      conflicts:plan.conflicts,questions:plan.questions,gaps:plan.gaps}
  };
}
const rejectedPicks=[pick('玩法','potionomics','deck'),pick('画风','thronebreaker','ink'),pick('手感','zuma-deluxe','brisk')];
const refused=createVersion({text:'',picks:rejectedPicks});
const counterexample={picks:rejectedPicks,playable:refused.playable,gaps:refused.gaps,status:refused.status};
const trials=[];
for(const [engine,game,style,palette,pace] of cases){
  const draft={text:'',picks:[pick('玩法',game,engine),pick('画风',style,palette),pace?pick('手感',pace,'brisk'):{gameId:'A1',momentId:'A1-forgiving',priority:'exclude'}]};
  assert.equal(new Set(draft.picks.map(p=>p.gameId)).size,3);
  const deck=engine==='deck';
  const plan=deck?createVersion(draft):makePlan(draft,games,compile);
  assert.ok(plan.playable,engine+' initial plan');
  assert.equal(plan.params.palette,palette);
  if (deck) assert.equal(plan.params.forgiving,false);
  else assert.equal(plan.params.pace,'brisk');
  assert.equal(plan.params.target,5);
  const versions=[];
  for(const target of [5,3]){
    const doc=deck?{format:'zaochang/deck-brief/1',original:draft,choice:null,
      version:target===5?plan:editVersion(plan,{target})}:standardDraft(draft,plan,target);
    const first=await prepareEdition(doc,catalogueAdapter);
    const serialized=JSON.stringify(doc);
    const rebuilt=await prepareEdition(JSON.parse(serialized),catalogueAdapter);
    assert.equal(first.html,rebuilt.html);
    const {summary:s,html}=rebuilt;
    assert.equal(s.humanEvidence,false);
    assert.equal(s.status,'ready');
    assert.equal(s.config.engine,engine);
    assert.deepEqual(s.config.params,{...plan.params,target});
    assert.equal(s.standalone.sha256,hash(html));
    assert.equal(s.standalone.bytes,Buffer.byteLength(html));
    assert.equal(s.proof.win.final.status,'won');
    assert.equal(s.proof.win.final.score,target);
    versions.push({target,config:s.config,designSHA256:hash(serialized),htmlSHA256:hash(html),
      bytes:s.standalone.bytes,win:s.proof.win.final,sameBytes:true});
  }
  assert.notEqual(versions[0].htmlSHA256,versions[1].htmlSHA256);
  trials.push({engine,picks:draft.picks,versions});
}
const {readFile}=await import('node:fs/promises');
const files=['library/volumes/phase4d/entries.mjs','library/volumes/phase4d/covers.json',
  'library/live-catalog.mjs','library/database.mjs','library/transfer.mjs','library/support.mjs',
  'studio/intake/references.mjs','production/deck/compiler.mjs','production/pipeline/edition.mjs'];
const sourceHashes=Object.fromEntries(await Promise.all(files.map(async f=>[f,hash(await readFile(new URL(f,root)))])));
console.log(JSON.stringify({synthetic:true,humanEvidence:false,scope:'in-memory-only',sourceHashes,
  combined:records.length,previous:previous.length,added:present.length,counts,atLeastOne,blocked,
  roles,trials,counterexample},null,2));
