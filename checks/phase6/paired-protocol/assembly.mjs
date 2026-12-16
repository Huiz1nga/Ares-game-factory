// Isolated public routing smoke test. The functions under test are source slices of plan and
// arrangements. No catalogue import, real identities, search, draw, saved picks or examples.
import {createContext,runInContext} from 'node:vm'
import assert from 'node:assert/strict'
import {production,hash} from './offline.mjs'
import {first,classify,pairedReport} from './paired.mjs'
import {modes} from './register.mjs'
export const matrices=[
  ['unchanged','P--','-P-','--P'],
  ['swapTail','P--','-CP','-PC'],
  ['movePlay','CP-','PP-','--P'],
  ['gapAtPlay','-P-','P--','--P'],
  ['missing','P--','-P-','---'],
  ['analogy','A--','-P-','--P'],
  ['editorial','D--','-D-','--D'],
  ['noTrace','U--','-P-','--P'],
  ['tie','PPP','PPP','PPP'],
  ['stillConfirm','C--','-P-','--P']
]
export function router(){
  const all=production('studio/forge/all.mjs'),arrange=production('studio/forge/arrange.mjs')
  const start=all.indexOf('export function validatePicks('),end=all.indexOf('export function readRecipe(')
  const order=arrange.indexOf('export const scopeRank=')
  assert.ok(start>0&&end>start&&order>0,'routing contract changed')
  const methods=(all.slice(start,end)+'\n'+arrange.slice(order)).replace(/\bexport (?=const |function )/g,'')
  assert.doesNotMatch(methods,/\b(import|require|process|eval|fetch|drawAll)\b/)
  const program='const roles=["play","art","feel"];const defaults={seed:271,target:5,difficulty:"normal"};'+
    'const byId=new Map();const offer=(row,i)=>row.available[i][0]||null;'+
    'const decisionScope=(_,v)=>({kind:v.scope});const noop=()=>"";'+
    'const describe=noop,responseFor=noop,artFor=noop,boundary=noop;'+
    'let games,worldName;const classic={plan:()=>({status:"ready",config:cfg})};\n'+methods
  const context=createContext({},{codeGeneration:{strings:false,wasm:false}})
  const evaluate=code=>runInContext(code,context,{timeout:1500})
  evaluate(program)
  return {files:{all:hash(all),arrange:hash(arrange)},setup(config,matrix,byRow=[config,config,config]){
    assert.equal(byRow.length,3)
    const keys=[['engine','pattern'],['world','look','grade'],['feel','tempo']]
    const rows=matrix.slice(1).map((spec,i)=>({id:'synthetic-'+i,title:'合成槽 '+i,tags:[],available:[...spec].map((x,j)=>{
      if(x==='-')return []
      const item=Object.fromEntries(keys[j].filter(k=>Object.hasOwn(byRow[i],k)).map(k=>[k,byRow[i][k]]))
      return [{...item,key:'fixture-'+i+'-'+j,source:x==='U'?null:'synthetic-fixture',rule:'unit',
        cues:['synthetic'],origin:'synthetic',scope:x==='A'?'analogy':x==='D'?'dossier':'part',
        proof:{decision:x==='C'?'confirm':'pass'},mode:x==='D'?'dossier':'rule'}]
    })}))
    context.payload=JSON.stringify({config,rows,byRow})
    evaluate('var cfg = JSON.parse(payload).config; byId.clear();for(const r of JSON.parse(payload).rows)byId.set(r.id,r);'+
      'games={};worldName={};for(const c of JSON.parse(payload).byRow){games[c.engine]??={short:"",variants:{}};games[c.engine].variants[c.pattern]="";worldName[c.world]="";}')
    const call=name=>(...args)=>{
      context.payload=JSON.stringify(args)
      return JSON.parse(evaluate('JSON.stringify('+name+'(...JSON.parse(payload)))'))
    }
    return {ids:rows.map(r=>r.id),api:{plan:call('plan'),arrangements:call('arrangements'),decisionScope:call('decisionScope')}}
  }}
}
export function model(rows){
  const apiFactory=router()
  const queue=Object.fromEntries(modes.map(m=>[m,[]])),checks=[]
  for(const [n,row] of rows.entries()){
    // No outcome, engine name, title or score is used to choose a role matrix.
    const matrix=matrices[n%matrices.length]
    const {api,ids}=apiFactory.setup(row.config,matrix)
    const answers={}
    for(const mode of modes){
      const answer=first(api,ids,mode,mode!=='original',true)
      const result=classify(answer,answer.flags.ready?row:null)
      queue[mode].push({link:'test-'+n,...result})
      if(n<matrices.length)answers[mode]={order:answer.order,ready:answer.flags.ready,needs:answer.needs,missing:answer.missing}
    }
    if(n<matrices.length)checks.push({matrix:matrix[0],answers})
  }
  const {totals,differences}=pairedReport(queue,rows.length)
  return {source:apiFactory.files,checks,modes:totals,differences}

}

