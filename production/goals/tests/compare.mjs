import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {goalsFor,wrapGoal} from '../index.mjs'
import {makeDriver} from './replay.mjs'

export const engines=['workshop','deck','idle','quest','story']
export const patterns=['sweep','switch','pulse']
export const midpointSeeds=Array.from({length:7},(_,i)=>1+Math.floor((i+.5)*9999/7))
export const normal={world:'ink',feel:'flow',seed:midpointSeeds[0],target:5,difficulty:'normal'}
const empty=()=>({count:0,baseWon:0,advancedWon:0,missed:0,baseLost:0,playing:0})
const keys=['left','right','up','down','action']
const neutral=Object.freeze(Object.fromEntries(keys.map(k=>[k,false])))
const tick=1/60

export async function load(engine){
  const dir='../../forge/'+engine+'/'
  const {createScene}=await import(dir+'index.mjs')
  const {makeDriver:stock}=await import(dir+'tests/replay.mjs')
  return {createScene,stock}
}

function pairCheck(ordinary,advanced){
  const {goal,status,hint,...actual}=advanced
  const {status:baseStatus,hint:baseHint,...base}=ordinary
  assert.deepEqual(actual,base)
  assert.equal(goal.baseStatus,baseStatus)
  if(baseStatus==='won'&&!goal.complete){
    assert.equal(status,'lost')
    assert.ok(hint.includes(goal.progress)&&hint.includes('重试'))
  }else{
    assert.equal(status,baseStatus)
    assert.equal(hint,baseHint)
  }
}

// 同一串按键分别喂给原版和进阶版。验收策略只读取公开快照，固定输入对照不观察局面。
export function play(create,c,driver,{limit=6000,capture=false}={}){
  const base=create(c)
  const game=wrapGoal(create)({...c,challenge:'decision'})
  let s=game.snapshot(),i=0
  const start=s,runs=[]
  pairCheck(base.snapshot(),s)
  for(;i<limit&&s.status==='playing';i++){
    const input=driver(s,i+1)
    if(capture){
      const mask=keys.reduce((m,k,n)=>input[k]?m|(1<<n):m,0)
      if(runs.at(-1)?.[0]===mask)runs.at(-1)[1]++
      else runs.push([mask,1])
    }
    base.step(tick,input)
    game.step(tick,input)
    if(!driver.fixed||i%120===119||i===limit-1){
      s=game.snapshot()
      if(i%120===119)pairCheck(base.snapshot(),s)
    }
  }
  const end=base.snapshot()
  pairCheck(end,s)
  base.reset()
  game.reset()
  assert.deepEqual(game.snapshot(),start)
  pairCheck(base.snapshot(),start)
  return {base:end.status,status:s.status,score:s.score,goal:s.goal,frames:i,runs}
}

function tally(out,result){
  out.count++
  if(result.base==='won'){
    out.baseWon++
    if(result.status==='won')out.advancedWon++
    else out.missed++
  }else if(result.base==='lost')out.baseLost++
  else out.playing++
}
export const fixed=(period,right=true)=>{
  const fn=(_,i)=>({...neutral,right,action:(i-1)%period===0})
  fn.fixed=true
  return fn
}
export async function compare(record=false){
  const sample={synthetic:true,normal,seeds:midpointSeeds,cases:{}}
  const views=['ink','alpine','neon','dusk']
  const work=new URL('../../../.local/goals/',import.meta.url)
  if(record)await mkdir(work,{recursive:true})
  for(const engine of engines){
    const {createScene,stock}=await load(engine)
    for(const pattern of patterns){
      const base={engine,pattern,...normal},spec=goalsFor(base)
      if(!spec)continue
      const key=engine+'.'+pattern
      const row=sample.cases[key]={spec,targets:{},stock:empty(),fixed:{},exceptions:[]}
      const runs=[]
      for(const target of [3,5,7]){
        const out=row.targets[target]={...empty(),maxTicks:0}
        for(const [j,seed] of midpointSeeds.entries())for(const difficulty of ['normal','easy','hard'])
        for(const feel of ['flow','snap','weight']){
          const c={...base,target,difficulty,feel,seed,world:views[j%views.length]}
          const capture=j===0&&difficulty==='normal'&&feel==='flow'
          const result=play(createScene,c,makeDriver(c),{capture})
          tally(out,result)
          out.maxTicks=Math.max(out.maxTicks,result.frames)
          if(capture){
            const {runs:inputs,...rest}=result
            runs.push({c,inputs})
            out.example=rest
          }
          if(result.status!=='won')row.exceptions.push({c,result})
        }
      }
      for(const seed of midpointSeeds){
        const c={...base,seed}
        tally(row.stock,play(createScene,c,stock(c)))
      }
      for(const period of [24,32,40]){
        const out=row.fixed[period]=empty()
        for(const [j,seed] of midpointSeeds.entries()){
          const result=play(createScene,{...base,seed},fixed(period,engine!=='story'),{limit:3600})
          tally(out,result)
          if(!j&&period===32)row.blindExample={base:result.base,status:result.status,score:result.score,goal:result.goal}
        }
      }
      console.log(key,'主动',Object.values(row.targets).map(o=>o.advancedWon+'/'+o.count).join(' '),
        '原策略',row.stock.baseWon,'→',row.stock.advancedWon,'固定输入',row.fixed[32].baseWon,'→',row.fixed[32].advancedWon)
      if(record)await writeFile(new URL(key+'.json',work),JSON.stringify(runs)+'\n')
    }
  }
  const file=new URL('./proof.json',import.meta.url)
  if(record)await writeFile(file,JSON.stringify(sample,null,2)+'\n')
  else assert.ok(JSON.stringify(JSON.parse(await readFile(file,'utf8')))===JSON.stringify(sample),'与归档测量不一致，请检查目标或原局是否改变')
  return sample
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await compare(process.argv.includes('--record'))
