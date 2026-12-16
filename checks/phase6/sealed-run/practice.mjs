// Public, artificial nine-row library. No list of works, prior draw, or candidate input.
import {entries,engines,components,poolPath,sha,canon} from './common.mjs'
import {root,regular,here,owned,state} from './paths.mjs'
import {join,dirname} from 'node:path'
import {mkdtempSync,rmSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {template,verifyPackage} from './admission.mjs'
import {modes} from './register.mjs'
import {absent,one} from './measure.mjs'
import {method} from './pins.mjs'
export function mock(){
  const sources={
    [poolPath]:"export const records=Array.from({length:9},(_,i)=>({id:'made-up-'+i,title:'fabricated-'+i,year:2000+i}))",
    [components]:"export const available="+JSON.stringify(engines),
    [entries[0]]:[
      "import {records} from '../../library/live-catalog.mjs'",
      "import {available} from '../../fusion/weave/components.mjs'",
      "function slot(i,k){const fields=[{engine:'drive',pattern:'switch'},{world:'ink',look:'paper'},{feel:'flow',tempo:'steady'}][k]",
      "return {...fields,mode:'rule',key:'example',source:'fabricated',cues:['synth'],rule:'rule',proof:{decision:i%3===k?'pass':'confirm'}}}",
      "export const profiles=records.map((r,i)=>({...r,available:[0,1,2].map(k=>[slot(i,k)])}))",
      "export const byId=new Map(profiles.map(r=>[r.id,r]))",
      "export function offer(row,k){return row.available[k][0]}",
      "export function plan(ids,options){",
      "const rows=ids.map(x=>byId.get(x)),selections=rows.map(offer)",
      "const tentative=selections.flatMap((s,i)=>s.proof.decision==='confirm'?[i]:[])",
      "return {ids,rows,selections,options,tentative,status:'ready',coverage:'rule',",
      "config:{engine:'drive',pattern:'switch',world:'ink',look:'paper',feel:'flow',tempo:'steady',...options}}}"
    ].join('\n'),
    [entries[1]]:[
      "import {plan} from './all.mjs'",
      "export function arrangements(ids,{base,pinned}){",
      "return [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]].filter(a=>!pinned[0]||a[0]===0)",
      ".map(order=>({order,plan:plan(order.map(i=>ids[i]),base.options)})).sort((a,b)=>a.plan.tentative.length-b.plan.tentative.length)}"
    ].join('\n'),
    [entries[2]]:"export function decisionScope(row,v){return {kind:v.proof.decision==='pass'?'core':'part'}}",
    [entries[5]]:"export function wrapGoal(){}"
  }
  for(const f of [entries[3],entries[4],...entries.slice(6)])
    sources[f]=f.startsWith('studio/')||f==='production/forge/drive/index.mjs'?regular(join(root,f)).toString():
      "export function createScene(){throw Error('not an exercised scene')}"
  return sources
}
export function fresh(){return owned(mkdtempSync(join(here,'practice-')))}
export function discard(work){
  assert.ok(owned(work)!==state)
  rmSync(work,{recursive:true,maxRetries:4,retryDelay:250})
}
export function syntheticFiles(work,pins){
  assert.ok(owned(work)!==state)
  const sources=mock()
  const ids=Array.from({length:9},(_,i)=>'made-up-'+i)
  const pool={count:9,ids:sha(JSON.stringify(ids)),sourceOrder:sha(JSON.stringify(ids)),
    identity:sha(JSON.stringify(ids.map((id,i)=>[id,'fabricated-'+i,null,2000+i])))}
  const files=Object.fromEntries(Object.entries(sources).map(([k,v])=>[k,{hash:sha(v),bytes:Buffer.byteLength(v),
    imports:k===entries[0]?[components,poolPath]:k===entries[1]?[entries[0]]:[]}]))
  const manifest={format:'W-public-closure-v1',entries,pool,files}
  manifest.digest=sha(canon(manifest))
  const body=JSON.stringify(manifest)
  const a={...template(pins),format:'Y-synthetic-admission',n:3,seed:271,pool,
    frozenRoot:'.local/fiction/product',manifest:'docs/pm/evidence/example/mock.json',
    manifestSha256:sha(body),candidateDigest:manifest.digest}
  const request='docs/pm/evidence/example/input.json'
  for(const [k,bytes] of Object.entries(sources)){
    const f=join(work,a.frozenRoot,k)
    mkdirSync(dirname(f),{recursive:true})
    writeFileSync(f,bytes,{flag:'wx'})
  }
  mkdirSync(dirname(join(work,request)),{recursive:true})
  writeFileSync(join(work,a.manifest),body,{flag:'wx'})
  writeFileSync(join(work,request),JSON.stringify(a),{flag:'wx'})
  const expect=sha(JSON.stringify(a))
  return {request,expect,a,verify:()=>verifyPackage(work,request,expect,pins)}
}
export function small(work){
  assert.ok(owned(work)!==state)
  const ids=Array.from({length:9},(_,i)=>'mock-'+i)
  return {work,binding:{format:'Y-synthetic-only',pool:{ids:sha(JSON.stringify(ids))},n:3,method:method().methodDigest},
    ids,sources:{},check(){}}
}
export const syntheticSilence=()=>one(modes.map(k=>absent(k,'invalid-answer')))
