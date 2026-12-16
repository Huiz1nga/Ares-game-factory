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
export const bits=['left','right','up','down','action']
export const decode=m=>Object.fromEntries(bits.map((k,i)=>[k,Boolean(m&1<<i)]))
export function pack(keys){
  const runs=[]
  for(const m of keys)if(runs.at(-1)?.[0]===m)runs.at(-1)[1]++
  else runs.push([m,1])
  return runs
}
export const expand=runs=>runs.flatMap(([m,n])=>Array(n).fill(m))
import {tapes} from './takes.mjs'
function event(prev,s){
  if(s.score!==prev.score)return 'score'
  if(s.serial!==undefined&&prev.serial!==s.serial)return s.event
  if(prev.jumps!==s.jumps)return s.jumpKind
  if(prev.landings!==s.landings)return 'land'
  if(s.turn!==undefined&&(s.turn!==prev.turn||s.rewinds!==prev.rewinds))return s.rewinds>prev.rewinds?'rewind':'move'
  if(s.lastTick!==undefined&&prev.lastTick!==s.lastTick)return s.last
  if(s.last?.tick!==prev.last?.tick)return s.last?.result||'shot'
  if(prev.phase!==s.phase)return s.phase
  if(prev.status!==s.status)return s.status
}
export async function play(i,other=false){
  const spec=specs[i],tape=tapes[i],config=configOf(spec)
  const [first,handoff,still,last]=tape.cut
  assert.ok([first,handoff,still,last].every(v=>Number.isInteger(v)&&v%2===0))
  assert.ok(first<handoff&&handoff<last&&first<still&&still<last)
  const modulePath='production/forge/'+config.engine+'/index.mjs'
  const bytes=readFileSync(base('../../../'+modulePath))
  const {createScene}=await import('data:text/javascript;base64,'+bytes.toString('base64'))
  const game=createScene(config),states=[game.snapshot()],events=[]
  const lead=expand(tape.before),inputs=lead.concat(expand(other?tape.other:tape.main))
  assert.equal(lead.length,handoff,spec.id)
  if(!other)assert.equal(inputs.length,last)
  for(const [k,m] of inputs.entries()){
    assert.ok(Number.isInteger(m)&&m>=0&&m<32)
    const prev=states.at(-1)
    assert.equal(prev.status,'playing',spec.id+' 提前结束 T'+k)
    game.step(1/60,decode(m))
    const state=game.snapshot()
    states.push(state)
    const label=event(prev,state)
    if(label)events.push([k+1,label,state.score,state.hp??state.lives??state.remaining??state.platform??null])
  }
  return {config,states,inputs,events,createScene,modulePath,moduleHash:hash(bytes)}
}
