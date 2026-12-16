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

// 去掉整个独立按键沿，其余每一步的按键保持原时间。游戏已结束时停止消耗输入。
export function omitOnce(keys,t){
  const start=t-1,bit=keys[start]
  assert.ok(bit&&bits.includes(bits[Math.log2(bit)])&&!keys[start-1],'须从单个按键的起点开始')
  let end=start
  while(keys[end]===bit)end++
  assert.equal(keys[end],0)
  assert.equal(end-start,3,'本季统一用 3 步轻按')
  const other=keys.slice()
  other.fill(0,start,end)
  return {other,bit,from:t,through:end}
}
function event(p,s){
  if(s.status!==p.status)return s.status
  if(s.score!==p.score)return 'score'
  if(s.serial!==p.serial)return s.event||s.phase
  if(s.turn!==p.turn)return s.last?.kind||'move'
  if(s.denied!==p.denied)return 'denied'
  if(s.selected!==p.selected||s.tool!==p.tool||s.cursor!==p.cursor)return 'select'
}
export async function play(i,other=false){
  const spec=specs[i],tape=tapes[i],config=configOf(spec)
  const {cut:[first,handoff,still,last],omit,runs}=tape
  const keys=expand(runs),change=omitOnce(keys,omit)
  assert.ok(last<=keys.length&&first<handoff&&handoff<omit&&omit<still&&still<last)
  assert.ok(handoff-first>=90&&omit-1-handoff>=40&&last-omit>=120)
  assert.ok(keys.slice(handoff-1,omit-1).every(m=>m===0))
  const modulePath='production/forge/'+config.engine+'/index.mjs'
  const bytes=readFileSync(base('../../../'+modulePath))
  const {createScene}=await import('data:text/javascript;base64,'+bytes.toString('base64'))
  const path=(other?change.other:keys).slice(0,last)
  const states=trace(()=>createScene(config),path),inputs=path.slice(0,states.length-1)
  assert.ok(inputs.length===last||other&&states.at(-1).status==='lost')
  const events=[]
  for(let j=1;j<states.length;j++){
    const p=states[j],label=event(states[j-1],p)
    if(label)events.push([j,label,p.score,p.hp??p.homes??p.light??p.coins??null])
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
