// 元数据仅决定输入与取景。原生 step 与 snapshot 决定局面。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
export const base=path=>new URL(path,import.meta.url)
export const read=path=>JSON.parse(readFileSync(base(path)))
export const hash=b=>createHash('sha256').update(b).digest('hex')
export const digest=obj=>hash(JSON.stringify(obj))
export const specs=read('./requirements.json')
export const configOf=({engine,pattern,world,feel,difficulty,seed,target})=>({engine,pattern,world,feel,difficulty,seed,target})
import {bits,decode,pack,expand,play as trace,schedule} from '../reel-maker/select.mjs'
import {prepare} from '../reel-maker/core.mjs'
import {tapes} from './takes.mjs'
import {posts} from './catalog.mjs'
export {bits,decode,pack,expand}

function event(p,s){
  if(s.status!==p.status)return s.status
  if(s.score!==p.score)return 'score'
  if(s.serial!==p.serial)return s.event||s.phase
  if(s.visited!==p.visited)return 'spring'
  if(s.turn!==p.turn)return s.last?.event||'move'
  if(s.phase!==p.phase)return s.phase
  if(s.hp!==p.hp)return s.last?.reason||'miss'
  if(s.denied!==p.denied)return 'denied'
  if(s.selected!==p.selected||s.tool!==p.tool||s.cursor!==p.cursor)return 'select'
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
  assert.ok(handoff-first>=90&&from>handoff&&from<still&&through<=last-60)
  assert.ok(through-from<60,'只允许一秒以内的决策差异')
  const modulePath='production/forge/'+config.engine+'/index.mjs'
  const bytes=readFileSync(base('../../../'+modulePath))
  const {createScene}=await import('data:text/javascript;base64,'+bytes.toString('base64'))
  const path=(other?alt:keys).slice(0,last)
  const states=trace(()=>createScene(config),path),inputs=path.slice(0,states.length-1)
  assert.ok(inputs.length===last||other&&states.at(-1).status==='lost')
  const events=[]
  for(let j=1;j<states.length;j++){
    const p=states[j],label=event(states[j-1],p)
    if(label)events.push([j,label,p.score,p.hp??p.remaining??null])
  }
  let proposal
  if(!other){
    const {ids,options,caption}=posts[i]
    const r=await prepare({recipe:{version:1,ids,options},runs,caption})
    assert.deepEqual(r.data.config,config)
    assert.deepEqual(r.keys,keys)
    assert.equal(digest(states),digest(r.states.slice(0,last+1)))
    assert.equal(hash(bytes),r.data.evidence.sha256)
    const clock=schedule(config,states,inputs)
    assert.ok(clock.every((tick,f)=>tick===2*f))
    const {firstTick,lastTick,from,through,handoff:h,action,reasons}=r.data.cut
    proposal={firstTick,lastTick,handoff:h,from,through,action,reasons}
  }
  return {config,states,inputs,events,createScene,modulePath,moduleHash:hash(bytes),change,proposal}
}
