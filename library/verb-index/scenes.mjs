import {operationSuggestions} from './index.mjs'
import {rows,load} from './frame.mjs'
import {authorChoice} from '../../fusion/weave/intent.mjs'
import {controlScheme} from '../../studio/forge/runtime.mjs'
import {strict as assert} from 'node:assert'
import {isDeepStrictEqual} from 'node:util'
const empty={left:false,right:false,up:false,down:false,action:false}
export async function checkScenes(){
 const want=new Set(load('locked.json').prior.registry.map(r=>r.code))
 const seen=new Set()
 const same=[]
 for(const x of rows().filter(x=>x.kind==='exact')){
  const [option]=operationSuggestions(x.text)
  assert.equal(option.code,x.want[0])
  assert.ok(want.has(option.code))
  // Simulate an explicit choice, never resolve a source title.
  const choice=authorChoice(0,'~'+option.code)
  assert.equal(choice.mode,'custom')
  const {engine,pattern}=choice
  assert.equal(engine+'.'+pattern,option.code)
  assert.ok(controlScheme(choice)[1].length>5)
  const {createScene}=await import('../../production/forge/'+engine+'/index.mjs')
  let changed=0
  for(const seed of [7,8613]){
   const config=Object.freeze({engine,pattern,seed,world:'dusk',target:5,difficulty:'normal',feel:'flow'})
   const a=createScene(config),b=createScene(config)
   assert.deepEqual(a.snapshot(),b.snapshot())
   assert.equal(a.snapshot().status,'playing')
   let different=false
   for(let i=0;i<120;i++){
    const index=i%60
    const input={...empty,right:index<15,left:index>=36&&index<44,up:index>=16&&index<20,down:index>=45&&index<49,action:index>=22&&index<31||index===53}
    a.step(1/60,input)
    b.step(1/60,{...empty})
    if(!different&&i%5===0&&!isDeepStrictEqual(a.snapshot(),b.snapshot()))different=true
   }
   if(different)changed++
   for(const s of [a,b]){
    assert.ok(['playing','won','lost'].includes(s.snapshot().status))
    s.reset()
   }
   assert.deepEqual(a.snapshot(),b.snapshot())
  }
  if(changed!==2)same.push([option.code,changed])
  seen.add(option.code)
 }
 assert.deepEqual(seen,want)
 return {branches:seen.size,pairedRuns:seen.size*2,noVisibleStateDifference:same}
}
