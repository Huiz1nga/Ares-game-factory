// Local, single-process fixture builder. Only the public export shell and public compiler are used.
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join,dirname,relative,sep} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
export const root=fileURLToPath(new URL('../../../',import.meta.url))
const local=join(root,'.local/import-map')
const readJson=f=>JSON.parse(readFileSync(f,'utf8'))
export const hash=v=>createHash('sha256').update(v).digest('hex')
const meta=readJson(join(root,'checks/phase5d/source-split/SUMMARY.json')).compiler
assert.equal(hash(JSON.stringify(meta.files)),meta.fingerprint)
assert.deepEqual(meta.changed,['library/store-zh/facts.mjs'])
const source=join(root,'.local/source-split',meta.fingerprint)
const safe=f=>/^(?:fusion|library|production|studio\/forge)\/[a-z0-9_./-]+\.(?:mjs|css)$/i.test(f)&&!f.includes('..')&&!/audit|bench|blind|private|scratch|vault|holdout|\/tests?\/|\./i.test(f.slice(0,f.lastIndexOf('.')))
function put(where,bytes){
  if(!existsSync(where)){
    mkdirSync(dirname(where),{recursive:true})
    writeFileSync(where,bytes,{flag:'wx'})
  }
  assert.ok(readFileSync(where).equals(bytes),'Snapshot copy mismatch')
}
const shell=['export.mjs','embed.mjs','controls.mjs','places.mjs','landmarks/index.mjs',
  'landmarks-plus/index.mjs','vista/index.mjs','gestures/index.mjs','extra-controls/index.mjs',
  'finish.mjs','runtime.mjs','player.css'].map(f=>'studio/forge/'+f)
function scan(old,active){
  const removed=[],drift=[],all={play:0,art:0,touch:0}
  const roles=Object.keys(all)
  const prior=old.api,now=active.api
  for(const r of prior.profiles){
    const cur=now.byId.get(r.id)
    for(const [i,role] of roles.entries()){
      for(const {value} of prior.question(r,i)?.choices||[]){
        const key='?'+value
        const before=prior.offer(r,i,key)
        assert.equal(before?.rule,'author-answer')
        all[role]++
        const after=cur&&now.offer(cur,i,key)
        const entry={id:r.id,slot:i,key,engine:before.engine,pattern:before.pattern}
        if(!after)removed.push(entry)
        else if(['rule','mode','engine','pattern','feel','world','tempo','look'].some(k=>before[k]!==after[k]))drift.push(entry)
      }
    }
  }
  return {removed,drift,all}
}
export async function prepare(){
  const runtime=new Map(shell.map(f=>[f,readFileSync(join(root,f))]))
  const identity=Object.fromEntries([...runtime].map(([n,b])=>[n,hash(b)]))
  const folder=join(local,hash(JSON.stringify([meta.fingerprint,identity])))
  const copy=async side=>{
    const base=join(folder,side)
    for(const [f,h] of Object.entries(meta.files)){
      assert.ok(safe(f))
      const bytes=readFileSync(join(source,side,f))
      assert.equal(hash(bytes),side==='off'&&meta.changed.includes(f)?meta.emptyHash:h)
      if(side==='on')assert.equal(hash(readFileSync(join(root,f))),h,'Live compiler changed: '+f)
      put(join(base,f),bytes)
    }
    for(const [name,bytes] of runtime)put(join(base,name),bytes)
    const get=f=>import(pathToFileURL(join(base,f)).href)
    const api=await get(meta.entry)
    const {records}=await get('library/live-catalog.mjs')
    const {assemble}=await get('studio/forge/export.mjs')
    const read=url=>{
      const f=relative(base,fileURLToPath(url)).split(sep).join('/')
      assert.ok(safe(f))
      if(!shell.includes(f)&&f!=='production/goals/index.mjs'){
        assert.ok(/^production\/forge\/[a-z]+\/index\.mjs$/.test(f)&&api.available.includes(f.split('/')[2]))
        put(join(base,f),readFileSync(join(root,f)))
      }
      return readFileSync(join(base,f),'utf8')
    }
    const graph=side==='off'?meta.offHash:meta.fingerprint
    return {api,graph,records:new Map(records.map(r=>[r.id,r])),assemble:r=>assemble(r,read)}
  }
  const old=await copy('off'),active=await copy('on')
  const diff=scan(old,active)
  for(const name of new Set(diff.removed.map(x=>x.engine).filter(Boolean))){
    assert.ok(active.api.available.includes(name)&&/^[a-z]+$/.test(name))
    const f='production/forge/'+name+'/index.mjs'
    identity[f]=hash(readFileSync(join(root,f)))
  }
  const info={old:old.graph,active:active.graph,identity}
  put(join(folder,'shell.json'),Buffer.from(JSON.stringify(info,null,2)+'\n'))
  return {old,active,...diff,folder,info}
}
export function selection(ctx,loss,extras={},ids=null){
  const {old,active}=ctx
  if(!ids){
    ids=[loss.id]
    for(const i of [1,2]){
      const f=old.api.profiles.find(r=>!ids.includes(r.id)&&r.available[i][0]?.proof.decision==='pass'&&
        JSON.stringify(r.available[i][0])===JSON.stringify(active.api.byId.get(r.id)?.available[i][0]))
      ids.push(f.id)
    }
  }
  const plan=old.api.plan(ids,{picks:[loss.key,null,null],seed:42,target:5,difficulty:'normal',...extras})
  assert.equal(plan.status,'ready')
  return old.api.compact(plan)
}
export async function sample(ctx,request){
  const pack=await ctx.old.assemble(request)
  const text=JSON.stringify(pack.recipe,null,2)
  const file=new File([text],'working-copy.json',{type:'application/json'})
  return {request,pack,file,receipt:{source:ctx.old.graph,digest:hash(text)}}
}
