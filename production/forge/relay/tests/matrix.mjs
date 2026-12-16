import {createScene} from '../index.mjs'
import {makeDemo} from '../adapter.mjs'
import {run,patterns,sample,unpack} from './replay.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const worlds=['ink','alpine','neon','dusk'],feels=['snap','flow','weight']
const evidence={logicHz:60,mask:['left','right','up','down','action'],matrix:{},sameInput:{},examples:[]}
function unattended(c,mask){
  const scene=createScene(c)
  for(let t=0;t<2100;t++)scene.step(1/60,unpackInput(typeof mask==='function'?mask(t):mask))
  return scene.snapshot()
}
const controls=Array.from({length:32},(_,i)=>unpack(i))
const unpackInput=m=>controls[m]
for(const pattern of patterns){
  const total={cases:0,won:0,touchWon:0,lost:0,still:0,hold:0,cycle:0,cycleWins:[],seeds:[],fastest:Infinity,slowest:0}
  evidence.matrix[pattern]=total
  for(const world of worlds)for(const feel of feels)for(const difficulty of ['easy','normal','hard'])for(const target of [3,4,5,6,7]){
    const i=total.cases++
    const seed=[1,9999,2,9998,41,73][i]??(1+(i*743)%9999)
    total.seeds.push(seed)
    const c={engine:'relay',pattern,world,feel,difficulty,target,seed}
    const key=run(c).end
    total.won++
    const touch=run(c,{touch:true}).end
    assert.deepEqual(touch.history,key.history)
    total.touchWon++
    total.fastest=Math.min(total.fastest,key.tick)
    total.slowest=Math.max(total.slowest,key.tick)
    run(c,{mistake:true})
    total.lost++
    const idle=unattended(c,0)
    assert.equal(idle.status,pattern==='pulse'?'lost':'playing')
    assert.equal(idle.score,0)
    total.still++
    for(const mask of [1,2,4,8,16]){
      const hold=unattended(c,mask)
      assert.equal(hold.score,0)
      total.hold++
    }
    // 盲按只作风险观测。固定节拍有可能碰巧合拍，保留碰巧通关的配置。
    for(const period of [12,24,36]){
      const cycle=unattended(c,t=>t%period?0:16)
      total.cycle++
      if(cycle.status==='won')total.cycleWins.push({seed,target,feel,difficulty,world,period,tick:cycle.tick})
    }
  }
  evidence.sameInput[pattern]=feels.map(feel=>{
    const c={...sample(pattern),feel}
    const scene=createScene(c),demo=makeDemo(c)
    for(let i=0;i<demo.frames;i++)scene.step(1/60,demo.keys(i))
    const s=scene.snapshot()
    return {feel,metric:demo.metric(s),walking:s.walking,stroke:s.lastStroke}
  })
  assert.equal(new Set(evidence.sameInput[pattern].map(x=>x.metric)).size,3)
  for(const touch of [false,true])for(const mistake of [false,true])
    evidence.examples.push({touch,mistake,...run(sample(pattern),{touch,mistake,record:true})})
  console.log(pattern,JSON.stringify({...total,seeds:new Set(total.seeds).size,cycleWins:total.cycleWins.length}),evidence.sameInput[pattern].map(x=>x.metric))
}
const path=new URL('evidence.json',import.meta.url)
if(process.argv.includes('--record'))writeFileSync(path,JSON.stringify(evidence,null,1)+'\n',{flag:'wx'})
if(!process.argv.includes('--dry'))assert.deepEqual(JSON.parse(readFileSync(path,'utf8')),evidence)
