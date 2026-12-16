// 同一段离散按键从零分别跑旧版和现版。固定循环不读取快照，末尾只读取一次结果。
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {createScene as old} from '../replay-v1.mjs'
import {createScene as current} from '../index.mjs'
import {makeBatchDriver} from './batch.mjs'

const base={engine:'dispatch',pattern:'switch',world:'ink',difficulty:'normal',feel:'weight',target:5,seed:42}
const feels=['snap','flow','weight'],levels=['easy','normal','hard'],worlds=['ink','alpine','neon','dusk']
const seeds=Array.from({length:8},(_,i)=>Math.floor((i+.5)*9999/8))
const frames=7200,dt=1/60
const input={'-':{},a:{action:true},d:{down:true},u:{up:true},l:{left:true},r:{right:true}}
const digest=async path=>createHash('sha256').update(await readFile(new URL(path,import.meta.url))).digest('hex')
const finish=s=>({status:s.status,score:s.score,tick:s.tick})
const count=()=>({won:0,lost:0,playing:0})
function* cases(target){
  for(const [i,seed] of seeds.entries())for(const difficulty of levels)for(const feel of feels)
    yield {...base,target,world:worlds[i%worlds.length],seed,difficulty,feel}
}
export function cycle(create,c,interval,lag=18,program=null){
  const g=create(c)
  for(let t=0;t<frames;t++){
    const phase=t%interval
    let key='-'
    if(!phase)key=t===0?'l':'r'
    else if(program)key=program[phase/18-1]||'-'
    else if(phase===18||phase===18+lag)key=t<interval?'a':'d'
    g.step(dt,input[key])
  }
  return g.snapshot()
}
function pair({target=5,interval,lag=18,program=null}){
  const totals=[count(),count()],winsByLevel=[0,0,0]
  let n=0,best=-1,example=null
  for(const c of cases(target)){
    const a=cycle(old,c,interval,lag,program)
    const b=cycle(current,c,interval,lag,program)
    totals[0][a.status]++;totals[1][b.status]++;n++
    if(b.status==='won')winsByLevel[levels.indexOf(c.difficulty)]++
    if(b.score>best){
      best=b.score
      example={seed:c.seed,difficulty:c.difficulty,feel:c.feel,before:finish(a),after:finish(b)}
    }
  }
  return {target,interval,lag:program?null:lag,program,n,v1:totals[0],v2:totals[1],winsByLevel,example}
}
export function burst(create,c,keys,spacing,hold=1){
  const g=create(c)
  for(let i=0;i<keys.length*spacing+24;i++){
    const k=i%spacing<hold?keys[Math.floor(i/spacing)]:null
    g.step(dt,input[k]||{})
  }
  return g.snapshot()
}
function quick(create){
  const report={n:0,wrongIslandOrMissing:0,missingSecond:0,emptyHint:0}
  for(const pattern of ['sweep','switch','pulse'])for(const feel of feels){
    const c={...base,pattern,feel}
    for(const spacing of [2,4,6,8,10,12,14,18]){
      const fast=burst(create,c,'lar',spacing),twice=burst(create,c,'laa',spacing)
      report.n++
      if(fast.dispatches!==1||fast.lanes[0].assigned!==1)report.wrongIslandOrMissing++
      if(twice.dispatches!==2||twice.lanes[0].assigned!==2)report.missingSecond++
    }
    const s=burst(create,c,'aal',18)
    if(!s.lanes[s.selected].assigned&&s.control.includes('召回本岛艇'))report.emptyHint++
  }
  return report
}
export function runBatch(c,mistake){
  const driver=makeBatchDriver({mistake}),game=current(c)
  let s=game.snapshot(),jam=false
  const trace=[]
  while(s.status==='playing'&&s.tick<frames){
    const keys=driver(s),k=Object.keys(keys)[0]
    if(k)trace.push([s.tick,k])
    if(s.lanes[2].stage==='crowded'&&s.lanes[2].workers===2)jam=true
    const bill=s.order,oldScore=s.score,spent=s.used
    game.step(dt,keys)
    for(let t=1;t<18;t++)game.step(dt,{})
    s=game.snapshot()
    assert.ok(s.score-oldScore<=1)
    for(let i=0;i<2;i++){
      assert.equal(s.stock[i],s.harvest[i]-s.used[i])
      assert.equal(s.used[i]-spent[i],(s.score-oldScore)*bill[i])
    }
    if(s.score>oldScore&&bill[0]===2)assert.equal(s.history.at(-1).total,1)
  }
  return {s,jam,trace}
}
function active(mistake){
  const result={mistake,n:0,...count(),congested:0,express:0,solo:0,seconds5:[Infinity,0],failures:[]}
  for(const target of [3,5,7])for(const c of cases(target)){
    const {s,jam}=runBatch(c,mistake)
    result.n++;result[s.status]++
    if(jam)result.congested++
    for(const {total} of s.history)result[total===1?'solo':'express']++
    if(s.status!=='won'||mistake!==jam)result.failures.push({c,jam,...finish(s)})
    if(target===5)result.seconds5=[Math.min(result.seconds5[0],s.time),Math.max(result.seconds5[1],s.time)]
  }
  return result
}
async function compare(){
  const standard=[],staggered=[],retry=[],split=[]
  for(const target of [3,5,7])for(const interval of [240,300,330,360,390,450,540])
    standard.push(pair({interval,target}))
  for(const interval of [240,300,360,420,480])for(const lag of [45,72,100,140,180,220,280]){
    if(interval>=lag+36)staggered.push(pair({interval,lag}))
  }
  for(const interval of [120,150,180,210,240,300,360,420]){
    for(const program of ['aadd','ddaa','adad'])retry.push(pair({interval,program}))
    for(const program of ['ad','da','ada'])split.push(pair({interval,program}))
  }
  return {
    synthetic:true,hz:60,seeds,levels,feels,worlds,
    hashes:{v1:await digest('../replay-v1.mjs'),v2:await digest('../index.mjs')},
    quick:{v1:quick(old),v2:quick(current)},active:[active(false),active(true)],
    standard,staggered,retry,split
  }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const data=await compare(),file=new URL('../evidence/v2/changes.json',import.meta.url)
  if(process.argv.includes('--record'))await writeFile(file,JSON.stringify(data)+'\n')
  else assert.deepEqual(data,JSON.parse(await readFile(file,'utf8')))
  console.log(data.quick,data.active)
  for(const name of ['standard','staggered','retry','split']){
    const rows=data[name]
    const sum=fn=>rows.reduce((v,r)=>v+fn(r),0)
    console.log(name,'N',sum(r=>r.n),'v1',sum(r=>r.v1.won),'v2',sum(r=>r.v2.won),
      'peak',Math.max(...rows.map(r=>r.v2.won))+'/'+rows[0].n,'unfinished',sum(r=>r.v1.playing+r.v2.playing))
  }
  assert.equal(data.quick.v2.wrongIslandOrMissing+data.quick.v2.missingSecond+data.quick.v2.emptyHint,0)
  for(const method of data.active)assert.deepEqual(method.failures,[])
  for(const row of data.standard)assert.ok(row.v2.won<.2*row.n)
}
