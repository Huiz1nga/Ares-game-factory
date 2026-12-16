import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {games} from '../../../fusion/weave/components.mjs'
import {measure,overlaps,playKeys} from '../probe.mjs'
import {decodeJ,decode21,wordingJ} from './menu-j.mjs'
import {sha,historyCheck,keyOf,frames,sheet,additional} from './history.mjs'

export const load=file=>readFileSync(new URL(file,import.meta.url),'utf8').replace(/\r\n/g,'\n')
export const getJSON=file=>JSON.parse(load(file))
const asText=v=>JSON.stringify(v,null,2)+'\n'
export const fingerprint=s=>sha(JSON.stringify(s))
export function checkFile(name,text,record){
  const file=new URL(name,import.meta.url)
  if(record){
    assert.ok(['keys.json','evidence.json','summary.json','pairs.tsv'].includes(name))
    writeFileSync(file,text,{flag:'wx'})
  }
  assert.equal(sha(load(name)),sha(text),name+' 当前复算与留存版本不同')
}
export const catalogKeys=()=>Object.entries(games).flatMap(([e,v])=>Object.keys(v.variants).map(p=>e+'.'+p)).sort()

async function sameInput(rows){
  const project=(s,keys)=>Object.fromEntries(keys.map(k=>[k,s[k]]))
  const first={},haul={}
  const path=rows.find(r=>r.key==='expedition.sweep').A.runs
  for(const p of ['sweep','switch','pulse']){
    const build=await playKeys('construct',p,[['a',1],['',5]])
    first[p]=project(build,['score','placed','stock','material'])
    const dive=await playKeys('expedition',p,path)
    haul[p]=project(dive,['score','returns','saved','stock','load','upgraded'])
  }
  assert.deepEqual(Object.values(first).map(x=>[x.score,x.placed]),[[0,1],[0,1],[0,1]])
  assert.deepEqual(Object.values(haul).map(x=>[x.score,x.returns,x.saved,x.load,x.upgraded]),
    [[1,1,1,0,true],[0,1,1,0,true],[2,1,1,0,true]])
  assert.deepEqual(haul.switch.stock,{sun:0,moon:1})
  return {first,haul}
}
export async function checkProbes({record=false}={}){
  const traces=[]
  const info=await measure((engine,pattern,side,runs,end)=>{
    const key=engine+'.'+pattern
    if(side==='A')traces.push({key})
    const t=traces.at(-1)
    assert.equal(t.key,key)
    assert.equal(t[side],undefined)
    t[side]={runs,frames:runs.reduce((n,row)=>n+row[1],0),finalSHA256:fingerprint(end)}
  })
  const keys=info.cases.map(keyOf)
  assert.equal(keys.length,75)
  assert.equal(new Set(keys).size,75)
  assert.deepEqual(keys.slice().sort(),catalogKeys())
  assert.deepEqual(traces.map(t=>t.key),keys)
  for(const [i,t] of traces.entries()){
    for(const side of ['A','B'])assert.equal(t[side].frames,info.cases[i][side].frames)
    assert.notDeepEqual(t.A.runs,t.B.runs,t.key+' 对照两侧按键完全相同')
  }
  const common=await overlaps(info.cases)
  const archive=historyCheck(info,common)
  const fresh=info.cases.slice(archive.pairs)
  assert.deepEqual(fresh.map(keyOf),additional)
  const evidence={base:info.base,dt:info.dt,cases:fresh,sameInput:await sameInput(traces)}
  const keysFile={format:'decision-keys/1',base:info.base,dt:info.dt,traces}
  checkFile('keys.json',JSON.stringify(keysFile)+'\n',record)
  checkFile('evidence.json',asText(evidence),record)
  checkFile('pairs.tsv',sheet(info.cases)+'\n',record)
  const stats={pairs:keys.length,tracks:traces.length*2,frames:frames(info.cases),newFrames:frames(fresh),
    common,archive,keysSHA256:sha(load('keys.json')),evidenceSHA256:sha(load('evidence.json')),pairsSHA256:sha(load('pairs.tsv'))}
  return {info,stats}
}
export async function checkAll({record=false}={}){
  const {stats}=await checkProbes({record})
  const {census}=await import('./pairing.mjs')
  // Restore the exact old inputs and question text, including the documented
  // wording defect. A changing library cannot replace the original receipt.
  const catalog=decodeJ(load('menu-j.json'))
  const atCapture={current:census({catalog,ask:wordingJ}),
    filtered:census({catalog,ask:wordingJ,withoutIslands:true})}
  checkFile('summary.json',asText({...stats,...atCapture}),record)
  assert.equal(sha(load('summary.json')),'29de975fb60e02af3b6d7cc5526ddc1c6aa77ba234fcfda8567ce8d8600ed592')
  // Filtering is only an ablation of the six island rules, never historical data.
  const current=census(),filtered=census({withoutIslands:true})
  assert.equal(current.returnsConflict,0)
  assert.equal(sha(load('catalog-21.json')),'2b126d0e4838ac3f8dae7ceea29af939ab88ef42fbd07fd963c551d0d9838f12')
  const prior=decode21(load('../../../docs/pm/evidence/round22/menu-in.json'))
  checkFile('catalog-21.json',asText({current:census({catalog:prior}),filtered:census({catalog:prior,withoutIslands:true})}),false)
  assert.equal(sha(load('catalog-22.json')),'e44ffca55e328f89a9f311475513f705d5ee11bba6ff60b4380f7faf6d7efc7c')
  checkFile('catalog-22.json',asText({current,filtered}),false)
  return {...stats,atCapture,current,filtered}
}
