// 同一首关走两条可行路线。只记录验证用操作，不进入离线页面。
import {createScene} from '../index.mjs'
import {makeDriver,pack,patterns,replay,sample} from './replay.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
function route(pattern,alt){
  const config=sample(pattern),game=createScene(config),driver=makeDriver(config)
  const read=game.snapshot,runs=[]
  function push(input){
    const m=pack(input)
    if(runs.at(-1)?.[0]===m)runs.at(-1)[1]++
    else runs.push([m,1])
    game.step(1/60,input)
    assert.ok(read().tick<3000&&read().status!=='lost')
  }
  function tap(key){
    push({[key]:true})
    do push({})
    while(read().move||read().pending||read().transfer)
  }
  function reach(id,col){
    if(read().active!==id)tap(id?'down':'up')
    while(read().actors[id].col!==col)tap(read().actors[id].col<col?'right':'left')
  }
  function green(){
    for(;;){
      const s=read(),ratio=Math.abs(s.center-s.landing)/s.window
      if(ratio>.5&&ratio<.9){tap('action');return}
      push({})
    }
  }
  const s=read(),a=s.leader,b=1-a
  if(pattern==='sweep'){
    if(alt)reach(b,s.gates[b]-s.direction)
    reach(a,s.plates[a]);reach(b,s.plates[b]);reach(a,s.finish);reach(b,s.finish)
  }else if(pattern==='switch'){
    const i=alt?s.finish-s.direction:s.start+s.direction
    reach(a,i);reach(b,i);tap('action');reach(b,s.finish)
  }else{
    tap('action') // 同一桨先失误
    green()
    assert.equal(read().streak,1)
    if(alt){tap('down');green()}
    green()
  }
  const v=read()
  assert.equal(v.score,1)
  const first={tick:v.tick,energy:v.energy,switches:v.switches,strokes:v.strokes,rests:v.rests,steps:v.steps,cross:v.cross}
  while(read().status==='playing')push(driver(read(),read().tick))
  assert.deepEqual(replay(config,runs),read())
  return {first,runs,end:read().status}
}
const results=patterns.map(p=>{
  const A=route(p,false),B=route(p,true)
  const a=A.first,b=B.first
  if(p==='sweep'){assert.equal(a.switches+2,b.switches);assert.equal(a.energy,b.energy)}
  if(p==='switch'){assert.equal(a.steps,b.steps+2);assert.equal(a.energy,b.energy)}
  if(p==='pulse'){assert.equal(a.strokes+1,b.strokes);assert.equal(a.energy+1,b.energy)}
  console.log(p,a,b)
  return {config:sample(p),A,B}
})
const file=new URL('branches.json',import.meta.url)
if(process.argv.includes('--record'))writeFileSync(file,JSON.stringify(results,null,1)+'\n',{flag:'wx'})
assert.deepEqual(JSON.parse(readFileSync(file,'utf8')),results)
