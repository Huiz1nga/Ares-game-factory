// Only artificial recipes and synthetic keys are used here. No owner text or
// previously captured player data is required to reproduce these comparisons.
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {profiles,readRecipe} from '../../../../studio/forge/all.mjs'
import {assemble} from '../../../../studio/forge/export.mjs'
import {createProbe} from '../harness/index.mjs'
import {sourceFor,pad} from './inputs.mjs'
import {reviewRecipe} from './index.mjs'

const load=u=>readFile(u,'utf8')
const local=name=>new URL('./'+name+'.json',import.meta.url)
const flags=process.argv.slice(2)
if(flags.length&&!(flags.length===1&&flags[0]==='--create'))throw Error('仅允许 --create 或无参数复算')
const create=flags.length===1
async function save(name,value){
  // Published samples are never overwritten.
  await writeFile(local(name),JSON.stringify(value,null,2)+'\n',{flag:'wx'})
}
const names=['original','edited','other-feel','unrestorable']
if(create){
  const find=(role,...keys)=>profiles.find(p=>keys.every(key=>p.available[role].some(v=>v.key===key)))?.id
  const ids=[find(0,'workshop.sweep'),find(1,'ink.spectrum'),find(2,'snap.steady','weight.steady')]
  const options={seed:2714,target:3,difficulty:'normal',picks:['workshop.sweep','ink.spectrum','snap.steady']}
  const exportRecipe=async options=>(await assemble({version:1,ids,options},load)).recipe
  const original=await exportRecipe(options)
  const edited=structuredClone(original)
  edited.options.challenge='decision'  // leaves an obsolete export fingerprint
  const other=await exportRecipe({...options,picks:[...options.picks.slice(0,2),'weight.steady']})
  const broken=structuredClone(original)
  broken.ids[1]=broken.ids[0] // applied and digest still present but insufficient
  const c=readRecipe({version:1,ids,options}).config,probe=createProbe(c)
  const source=sourceFor(c,undefined,'auto'),runs=[]
  for(let t=0;t<3600&&probe.snapshot().status==='playing';t++){
    const {mask}=source.sample(t,probe.snapshot())
    probe.step(pad(mask))
    if(runs.at(-1)?.[0]===mask)runs.at(-1)[1]++
    else runs.push([mask,1])
  }
  assert.equal(probe.snapshot().status,'won')
  for(const [i,r] of [original,edited,other,broken].entries())await save(names[i],r)
  await save('recording',{clock:'player',hz:60,runs})
}
async function json(name){return JSON.parse(await load(local(name)))}
const inputs=await json('recording')
const rows=[]
for(const name of names){
  const recipe=await json(name)
  for(const mode of name==='original'?['lens','provided']:name==='other-feel'?['provided','auto']:['provided']){
    const report=await reviewRecipe(recipe,mode==='provided'?inputs:undefined,{mode:mode==='lens'?'lens':'auto'})
    const {restore,run,levels}=report
    rows.push({name,mode,restore:restore.status,hash:restore.fingerprint??null,feel:restore.config?.feel??null,
      source:run?.source??null,consumedStreamSha256:run?.consumedStreamSha256??null,
      frames:run?.frames??null,...Object.fromEntries(Object.entries(levels).map(([k,v])=>[k,v.frame??null])),
      status:run?.end.status??null,score:run?.end.score??null,goal:run?.end.goal??null,reason:levels.win.reason??null})
  }
}
const sources={}
for(const path of ['./index.mjs','./inputs.mjs','./scenarios.mjs','../harness/index.mjs','../signals.mjs',
  '../../../../studio/forge/all.mjs','../../../../studio/forge/export.mjs','../../../../studio/forge/runtime.mjs',
  '../../../../studio/forge/lens/index.mjs','../../../../production/goals/index.mjs','../../../../production/forge/workshop/index.mjs']){
  const code=await load(new URL(path,import.meta.url))
  sources[path]=createHash('sha256').update(code.replaceAll('\r\n','\n')).digest('hex')
}
console.table(rows.map(({consumedStreamSha256,goal,...row})=>row))
const data={rows,sources}
if(create)await save('evidence',data)
else{
  const saved=await json('evidence')
  const changes=Object.keys(sources).filter(k=>sources[k]!==saved.sources[k])
  if(changes.length)console.warn('公开来源变动',changes)
  assert.deepEqual(rows,saved.rows)
  console.log('6 项结果与本批留存一致')
}
