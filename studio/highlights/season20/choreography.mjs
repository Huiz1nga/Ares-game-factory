// 元数据仅决定输入与取景。原生 step 与 snapshot 决定局面。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
export const base=path=>new URL(path,import.meta.url)
export const read=path=>JSON.parse(readFileSync(base(path)))
export const hash=b=>createHash('sha256').update(b).digest('hex')
export const digest=obj=>hash(JSON.stringify(obj))
export const specs=read('./requirements.json')
export const configOf=({engine,pattern,world,feel,difficulty,seed,target,composition})=>({engine,pattern,world,feel,difficulty,seed,target,...(composition?{composition}:{})})
import {bits,decode,pack,expand,play as trace,schedule} from '../reel-maker/select.mjs'
import {readRecipe} from '../../forge/all.mjs'
import {tapes} from './takes.mjs'
import {posts} from './catalog.mjs'
export {bits,decode,pack,expand}

function event(p,s){
  if(s.status!==p.status)return s.status
  if(s.score!==p.score)return 'score'
  if(s.visited!==p.visited)return 'spring'
  if(s.blocked!==p.blocked)return s.blocked?'blocked':'free'
  if(s.order?.premium!==p.order?.premium)return 'quote'
  if(s.dashes!==p.dashes)return 'dash'
  if(s.serial!==p.serial)return s.event||s.phase
  if(s.event!==p.event)return s.event
  if(s.phase!==p.phase)return String(s.phase)
  if(s.selected!==p.selected)return 'select'
  if(s.turn!==p.turn)return 'turn'
  if(s.clicks!==p.clicks)return s.event
  if(s.cursor!==p.cursor)return "move"
}
export async function play(i,other=false){
  const spec=specs[i],tape=tapes[i],config=configOf(spec)
  const {cut:[first,handoff,still,last],lead,main}=tape
  const runs=[...lead,...main]
  const keys=expand(runs),alt=expand([...lead,...tape.other])
  assert.equal(expand(lead).length,handoff)
  assert.equal(keys.length,last)
  assert.equal(alt.length,last)
  const from=1+keys.findIndex((m,t)=>m!==alt[t])
  const through=1+keys.findLastIndex((m,t)=>m!==alt[t])
  const change={from,through,primary:pack(keys.slice(from-1,through)),secondary:pack(alt.slice(from-1,through))}
  assert.ok(handoff-first>=30&&from>handoff&&from<still&&through<=last-30)
  assert.ok(through-from<60,'只允许一秒以内的决策差异')
  const modulePath='production/forge/'+config.engine+'/index.mjs'
  const bytes=readFileSync(base('../../../'+modulePath))
  const {createScene}=await import('data:text/javascript;base64,'+bytes.toString('base64'))
  const path=(other?alt:keys).slice(0,last)
  const states=trace(()=>createScene(config),path),inputs=path.slice(0,states.length-1)
  assert.equal(inputs.length,last,'两路均需运行到剪出点')
  assert.ok(states.every(s=>s.status==='playing'),'不得让任一路提前结束')
  const events=[]
  for(let j=1;j<states.length;j++){
    const p=states[j],label=event(states[j-1],p)
    if(label)events.push([j,label,p.score,p.coins??p.hp??Math.round(p.fuel)])
  }
  let proposal
  if(!other){
    const {ids,options}=posts[i]
    assert.deepEqual(readRecipe({version:1,ids,options}).config,config)
    const clock=schedule(config,states,inputs)
    assert.ok(clock.every((tick,f)=>tick===2*f))
    proposal={firstTick:first,lastTick:last,handoff,from,through,method:'editorial',firstInput:1+handoff+keys.slice(handoff).findIndex(Boolean)}
  }
  return {config,states,inputs,events,createScene,modulePath,moduleHash:hash(bytes),change,proposal}
}
