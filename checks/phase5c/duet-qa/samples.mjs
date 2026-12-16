// Fresh draws from supported public offers. No question banks, client drafts or game saves.
import {profiles,available,compact,plan,offer} from '../../../studio/forge/all.mjs'
import {alternatives} from '../../../studio/forge/compare.mjs'
import {randomBytes,createHash} from 'node:crypto'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import assert from 'node:assert/strict'

export const local=fileURLToPath(new URL('../../../.local/duet-qa/',import.meta.url))
export const args=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.split('=')[1]
export async function prepare(name){
  const dir=args('out')||name+'-'+Date.now()
  if(!/^[\w-]+$/.test(dir))throw Error('Use a fresh folder name')
  const folder=path.join(local,dir)
  await mkdir(local,{recursive:true});await mkdir(folder)
  const save=async (file,data)=>{
    if(!/^[\w.-]+$/.test(file)||file.startsWith('.'))throw Error(file)
    const buf=Buffer.isBuffer(data)?data:JSON.stringify(data,null,2)+'\n'
    await writeFile(path.join(folder,file),buf,{flag:'wx'})
    return path.join(folder,file)
  }
  return {folder,save}
}
export async function provenance(){
  const files=['compare.mjs','app.mjs','index.html','forge.css','runtime.mjs','finish.mjs','guidance.mjs','lens/index.mjs','all.mjs']
  const digests={}
  for(const p of files)digests[p]=createHash('sha256').update(await readFile(new URL('../../../studio/forge/'+p,import.meta.url))).digest('hex')
  return digests
}
export const defaults=profiles.filter(p=>p.available[2][0]?.proof.decision==='pass')
export const compatible=(a,b)=>a.available[0][0]?.engine===b
export const groups=[...new Set(defaults.map(r=>r.available[2][0].tempo||'base'))]
export function draw(seed=Number(args('seed'))||randomBytes(4).readUInt32LE(0)){
  let n=seed>>>0
  const next=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
  const pick=rows=>{if(!rows.length)throw Error('Empty pool');return rows[Math.floor(next()*rows.length)]}
  const worlds=['ink','alpine','dusk','neon'],cases=[]
  const patterns=['sweep','switch','pulse']
  const rotate=Math.floor(next()*groups.length)
  for(const engine of available)for(const pattern of patterns){
    const i=cases.length
    const isOffer=v=>v?.engine===engine&&v.pattern===pattern&&v.proof?.decision==='pass'
    const primary=profiles.filter(r=>isOffer(r.available[0][0]))
    const secondary=profiles.filter(r=>r.available[0].some(isOffer))
    const source=primary.length?'default':secondary.length?'secondary':'manual'
    const play=pick(primary.length?primary:secondary.length?secondary:profiles.filter(r=>compatible(r,engine)&&r.available[0][0].proof?.decision==='pass'))
    const feature=source==='manual'?offer(play,0,'@'+engine+'.'+pattern):play.available[0].find(isOffer)
    const world=worlds[(i+rotate)%4]
    const art=pick(profiles.filter(r=>r.id!==play.id&&r.available[1][0]?.world===world&&r.available[1][0]?.proof?.decision==='pass'))
    const tempo=groups[(i+rotate)%groups.length]
    const feel=pick(defaults.filter(r=>r.id!==play.id&&r.id!==art.id&&(r.available[2][0].tempo||'base')===tempo))
    const ids=[play.id,art.id,feel.id]
    const p=plan(ids,{seed:Math.floor(next()*9999)+1,difficulty:['normal','easy','hard'][(Math.floor(i/3)+i)%3],target:[3,5,7][Math.floor(next()*3)],picks:[feature.key,null,null]})
    assert.equal(p.config?.engine,engine,engine+'/'+pattern)
    assert.equal(p.config.pattern,pattern)
    assert.equal(p.config.world,world)
    const options=[2,1].map(slot=>alternatives(p,slot).map(x=>({title:x.plan.rows[slot].title,config:x.plan.config,recipe:compact(x.plan)})))
    assert.ok(options.every(a=>a.length))
    cases.push({i,source,engine,pattern,config:p.config,recipe:compact(p),titles:p.rows.map(r=>r.title),options,choice:options.map(a=>Math.floor(next()*a.length))})
  }
  assert.equal(cases.length,63)
  return {seed,cases}
}
