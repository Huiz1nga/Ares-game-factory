// Single draw stream for the unmodified workbench, independent of the next plan's status.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {profiles,randomTrio,defaults} from '../../studio/forge/recipe.mjs'
import {drawBlind,readJSON,digest,opts,rounds,rng,save} from './common.mjs'

export function frame200(){
  const f=readJSON('profile-frame-200.json')
  assert.equal(f.poolHash,'c45ae48cf536fd29093430f6e4720526d3ac81a376d7d54c785f58c9e0bb6c53')
  assert.equal(f.drawHash,'d1671a6d41779d503c621f71088afdc444b8a5d22cc4de64450bd2a11e89a5a7')
  assert.deepEqual(drawBlind(f.catalog),f)
  assert.deepEqual(profiles.map(p=>p.id).sort(),f.catalog,'200 份档案范围已变，保留原题')
  return f
}
export function trigger(){
  frame200()
  assert.deepEqual(defaults,opts)
  const recipe=digest(readFileSync(new URL('../../studio/forge/recipe.mjs',import.meta.url)))
  const seq=rng(42)
  let calls=0
  const stream=()=>{calls++;return seq()}
  const rows=Array.from({length:rounds},(_,i)=>{
    const n=i+1
    try{return {n,ids:randomTrio(stream)}}
    catch(e){return {n,ids:[],error:e.message.slice(0,160)}}
  })
  return {synthetic:true,humanEvidence:false,name:'studio/forge/recipe.mjs randomTrio',recipe,
    seed:42,algorithm:'LCG32',settings:defaults,profileHash:digest(profiles),calls,
    first:rows[0],rows,sequenceHash:digest(rows)}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const a=trigger()
  if(process.argv[2]==='--freeze')save('random-200-first.json',a)
  else {
    const original=readJSON('random-200-first.json')
    assert.deepEqual(a.rows,original.rows)
    assert.equal(a.calls,original.calls)
    console.log('sameProfileContent',a.profileHash===original.profileHash,'sameSelector',a.recipe===original.recipe)
  }
  console.log(JSON.stringify({...a,rows:undefined}))
}
