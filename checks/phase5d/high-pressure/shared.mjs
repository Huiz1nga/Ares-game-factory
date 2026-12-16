import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {decorate} from '../../../studio/forge/finish.mjs'
import {wrapGoal} from '../../../production/goals/index.mjs'

export const worlds=['ink','neon','alpine','dusk'],patterns=['sweep','switch','pulse'],feels=['flow','weight','snap']
export const dt=1/60,limit=7200
export const keys=['left','right','up','down','action']
export const mask=buttons=>keys.reduce((acc,k,i)=>acc|(buttons[k]?1<<i:0),0)
export const inputs=Array.from({length:32},(_,bits)=>Object.fromEntries(keys.map((k,i)=>[k,!!(bits&1<<i)])))
export const sha=data=>createHash('sha256').update(data).digest('hex')
export const digest=data=>sha(JSON.stringify(data))
export const file=name=>new URL(name,import.meta.url)
export async function hashes(paths){
  const result={}
  for(const path of paths)result[path]=sha(await readFile(file(path)))
  return result
}
export const common=['./shared.mjs','../../../production/goals/index.mjs','../../../studio/forge/finish.mjs']
export const factory=create=>decorate(wrapGoal(create))
export function* grid(engine){
  for(const pattern of patterns)for(const world of worlds)for(const feel of feels){
    for(const [target,difficulty,seed] of [[3,'easy',1],[7,'hard',9999]])
      yield {engine,pattern,world,feel,seed,target,difficulty}
  }
}
export function* broader(engine,n){
  // 根据区间长度取中点，与预设压力格分开。在四景间轮换，同一规则不换景重复计数。
  for(const difficulty of ['normal','hard'])for(const pattern of patterns)for(const feel of feels)
    for(let i=0;i<n;i++)yield {engine,pattern,world:worlds[i%worlds.length],feel,
      seed:1+Math.floor((i+.5)*9999/n),target:7,difficulty}
}
export function append(tape,key){
  if(tape.at(-1)?.[0]===key)tape.at(-1)[1]++
  else tape.push([key,1])
}
export function replay(scene,tape,change=v=>v){
  for(const [key,n] of tape)for(let t=0;t<n;t++)scene.step(dt,inputs[change(key)])
  return scene.snapshot()
}
export function check(make,c,s,tape,initial){
  const g=make(c)
  const end=replay(g,tape)
  assert.deepEqual(end,s)
  g.reset()
  assert.deepEqual(g.snapshot(),initial)
  return {exact:true,reset:true,finalHash:digest(end),inputHash:digest(tape)}
}
export const tally=()=>({won:0,lost:0,playing:0})
export async function evidence(name,value){
  const path=file(name)
  if(process.argv.includes('--record'))await writeFile(path,JSON.stringify(value)+'\n',{flag:'wx'})
  else assert.deepEqual(JSON.parse(await readFile(path,'utf8')),value)
}
