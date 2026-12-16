// 使用正式注册表和公开场景，记录同键序列首次改变的可玩字段。时间戳及纯绘制字段不参与。
import {records} from '../../live-catalog.mjs'
import {handlingFor} from '../index.mjs'
import {available} from '../../../fusion/weave/components.mjs'
import {advanceClock,clockRate} from '../../../studio/forge/runtime.mjs'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'

const params=new Map()
for(const r of records)for(const c of handlingFor(r)){
  const {feel,tempo}=c
  params.set(feel+'.'+tempo,{feel,tempo})
}
const sequence=frame=>{
  const period=frame%104
  return {left:period>=48&&period<72,right:period<32,up:period>=75&&period<86,down:period>=87&&period<97,
    action:[3,6,15,26,34,45,60,63,76,87,98].includes(period)}
}
function exercise(createScene,engine,control,held=false){
  const c={engine,world:'ink',pattern:'sweep',seed:739,difficulty:'normal',target:5,...params.get(control)}
  const g=createScene(c),start=g.snapshot(),trace=[]
  let debt=0,steps=0
  for(let i=0;i<208;i++){
    const input=held?{...sequence(i),action:i+1===start.next?.ticksUntil-7,right:i<38,left:false,up:false,down:false}:sequence(i)
    debt=advanceClock(debt,clockRate(c,Object.values(input).some(Boolean))/60,dt=>{
      g.step(dt,input)
      steps++
    })
    const v=g.snapshot()
    const signal={}
    for(const k of fields)if(k in v&&typeof v[k]!=='object')signal[k]=v[k]
    if(v.cursor&&typeof v.cursor==='object')signal.cursor=JSON.stringify(v.cursor)
    if(v.player&&typeof v.player==='object')signal.player=JSON.stringify(v.player)
    trace.push(signal)
  }
  g.reset()
  assert.deepEqual(g.snapshot(),start)
  return {steps,trace}
}
const fields=['score','status','phase','selected','cursor','moves','turn','player','decision','shots','attempts',
  'jumps','plays','actions','steps','dashes','clicks','misses','presses','perfect','hits','aim','x','vx','speed',
  'y','distance','height','angle','steering','position','power','progress','hp','combo','judged','light','coins','energy']
function compare(a,b){
  for(let i=0;i<a.trace.length;i++)for(const key in a.trace[i]){
    const z=a.trace[i][key],w=b.trace[i][key]
    if(z!==w)return {frame:i+1,key,steady:z,other:w}
  }
  return null
}
const rows=[]
for(const engine of available){
  const {createScene}=await import('../../../production/forge/'+engine+'/index.mjs')
  const run=(key,held=false)=>exercise(createScene,engine,key,held)
  const flow=run('flow.steady'),snap=run('snap.steady'),wait=run('flow.think'),quick=run('snap.quick')
  const probe=(a,b,key)=>{
    const check=compare(a,b)
    if(check)return {...check,input:'repeat'}
    const extra=compare(run('flow.steady',true),run(key,true))
    return extra?{...extra,input:'hold'}:null
  }
  const feel=probe(flow,snap,'snap.steady'),tempo=probe(flow,wait,'flow.think'),both=probe(flow,quick,'snap.quick')
  const allSteps={}
  for(const [key,p] of params){
    const {steps}=run(key)
    if(engine==='pulse')assert.equal(steps,208)
    allSteps[key]=steps
  }
  rows.push({engine,feel,tempo,both,allSteps})
  console.log(engine,feel?.key,tempo?.key,both?.key)
}
const report={synthetic:true,recipe:'同组按键 208 帧，比较只换手感、只换空闲节奏、同时换手感与速度。先重复点按，再试长按 38 帧，有拍点则提前 7 帧按一次。每次重置。',tested:rows.length,
  pairs:[...params.keys()],feel:rows.filter(x=>x.feel).length,tempo:rows.filter(x=>x.tempo).length,both:rows.filter(x=>x.both).length,
  controls:{base:'flow.steady',feel:'snap.steady',tempo:'flow.think',both:'snap.quick'},rows}
assert.ok(rows.length>=18&&report.both>=18)
console.log(report.tested,report.pairs.length,report.feel,report.tempo,report.both)
if(process.argv.includes('--record'))await writeFile(new URL('../transfer.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
