import assert from 'node:assert/strict'
import {test} from 'node:test'
import {mkdtempSync,rmSync} from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {write} from './content.mjs'
import {readCases,proofStages} from './suite.mjs'
const cfg={inputs:'a ! b ! c ! d ! e !',expect:'finish',stages:['blocked','free','finish','new','moved'],proof:{mistake:0,recovery:1,win:2,restart:3,replay:4}}
const run=()=>({shots:cfg.stages.map((text,i)=>({text,events:i+1}))})
test('five milestones require fresh visible changes and an active replay',()=>{
 proofStages(cfg,run())
 for(const [i,key,value] of [[0,'events',0],[1,'text','blocked'],[2,'text','active'],[2,'events',2],[3,'text','finish now'],[4,'events',4],[4,'text','new']]){
  const r=run();r.shots[i][key]=value
  assert.throws(()=>proofStages(cfg,r))
 }
})
test('cover every non-default setting exactly once with distinct roles and visible choices',()=>{
 const f=mkdtempSync(path.join(os.tmpdir(),'zc-suite-'))
 try{
  const r={schema:'zc-craft/1',slug:'example',kit:'market',title:'项目',hook:'带个小店',keys:'按键',touch:'点按',settings:[{key:'route',label:'路径',default:'a',options:[{value:'a',label:'甲'},{value:'b',label:'乙'}]}]}
  write(path.join(f,'recipe.json'),r)
  const plan={slug:r.slug,reference:{checked:true},reject:['wrong','late'],desktop:cfg,phone:cfg}
  const row={patch:{route:'b'},signature:'第二天',desktop:cfg,phone:cfg}
  const check=(rows,base=plan)=>{
   write(path.join(f,'plan.json'),base);write(path.join(f,'variants.json'),rows);return readCases(f)
  }
  assert.equal(check([row]).length,2)
  for(const rows of [[],[row,row],[{...row,signature:''}],[{...row,patch:{}}],[{...row,phone:null}],[{...row,patch:{route:'c'}}]])assert.throws(()=>check(rows))
  assert.throws(()=>check([row],{...plan,phone:{...cfg,proof:{...cfg.proof,restart:4}}}))
 }finally{rmSync(f,{force:true,recursive:true})}
})
