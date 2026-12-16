import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {record,verifyTape,apply,verdict} from './index.mjs'
import {createScene,scenes,configFor,entries} from './scenes.mjs'

const worlds=['ink','alpine','neon','dusk'],seeds=[1,3333,6667,9999]
const diff=['easy','normal','hard'],targets=[3,5,7],feels=['snap','flow','weight']
const evidence=process.argv.includes('--save')
const sha=x=>createHash('sha256').update(x).digest('hex')
const source=Object.fromEntries([...Object.keys(scenes).map(k=>'forge/'+k), 'variants/budget','variants/consequence'].map(key=>
  [key,sha(readFileSync(new URL('../../../production/'+key+'/index.mjs',import.meta.url)))]))
const sources=()=>Object.entries(source).every(([k,v])=>sha(readFileSync(new URL('../../../production/'+k+'/index.mjs',import.meta.url)))===v)
const dt=1/60
const empty=Object.freeze({})
const brief=t=>({seed:t.config.seed,world:t.config.world,feel:t.config.feel,difficulty:t.config.difficulty,target:t.config.target,
  ticks:t.ticks,status:t.result.status,score:t.result.score,spent:t.result.spent,limit:t.result.limit,
  denied:t.result.rejected,ending:t.result.ending,reason:t.result.reason,leftFrames:t.result.leftFrames})
function baseView(s){
  const {budget,goal,consequence,...fields}=s
  if(budget){fields.status=budget.baseStatus;fields.hint=budget.baseHint}
  if(consequence){
    delete fields.hint
    fields.options=fields.options.map(({consequence,...o})=>o)
  }
  return fields
}
function count(box,k){
  box[k]=(box[k]||0)+1
}
function compare(a,b){
  // 连选券在未拒绝时与原场景的业务快照一致。唯一忽略的是提示文案和券字段。
  const pure=baseView(b)
  if(b.consequence)delete a.hint
  assert.deepEqual(a,pure)
}
function sameRun(c,t,scene){
  const {challenge,...base}=c
  const raw=scenes[c.engine](base),control=createScene(base)
  const {ticksExecuted,...normal}=apply(control,t.runs)
  apply(raw,t.runs)
  assert.deepEqual(raw.snapshot(),normal)
  compare(normal,scene.snapshot())
  assert.equal(ticksExecuted,t.ticks)
  return normal
}
function run(c,stats,book){
  const b=c.challenge==='budget',a=createScene(c),start=a.snapshot()
  const t=record(a,c)
  const end=a.snapshot()
  count(stats,'runs')
  count(stats.clear,t.result.status)
  if(t.result.status!=='won'){
    stats.failures.push(brief(t));book.failed??=t
  }
  if(t.result.leftFrames!==undefined&&(!stats.tight||stats.tight.leftFrames>t.result.leftFrames)){
    stats.tight=brief(t);book.tight=t
  }
  if(!stats.longest||stats.longest.ticks<t.ticks)stats.longest=brief(t)
  if(b)count(stats.margin,t.result.limit-t.result.spent)
  if(!b){
    if(t.result.ledger.some(x=>x[3]))count(stats.tickets,'spent')
    if(t.result.ledger.some(x=>x[4]))count(stats.tickets,'recharged')
    if(t.result.ledger.some(x=>x[5])){count(stats.tickets,'waived');book.waived??=t}
    assert.equal(t.result.rejected,0)
  }
  sameRun(c,t,a)
  a.reset()
  assert.deepEqual(a.snapshot(),start)
  verifyTape(a,t)
  assert.deepEqual(a.snapshot(),end)
  count(stats,'resetReplay')
  count(stats,'ordinaryIdentical')
  a.reset()
  // 空输入在有时限的场景走到关门，无时限的送信/委托等待整整 60 秒。
  const hold=(start.seconds??60)*60
  for(let i=0;i<hold;i++)a.step(dt,empty)
  const idle=a.snapshot()
  assert.equal(idle.score,0)
  assert.equal(idle.status,start.seconds?'lost':'playing')
  assert.equal(b?idle.budget.spent:idle.consequence.ledger.length,0)
  count(stats.idle,idle.status)
  a.reset()
  assert.deepEqual(a.snapshot(),start)
  const bad=record(a,c,{mode:b?'slip':'miss'})
  const r=bad.result
  count(stats.negative,r.status)
  if(b){
    const normal=sameRun(c,bad,a)
    count(stats.negativeBase,normal.status)
    if(r.status==='lost'&&r.base==='won')book.overspent??=bad
    if(r.status==='won')book.survived??=bad
  }else{
    if(r.status==='lost')book.missed??=bad
    a.reset()
    const repeat=record(a,c,{mode:'repeat'})
    const v=repeat.result
    count(stats.repeat,v.rejected?'locked':v.status)
    if(v.rejected){
      assert.equal(v.rejected,3)
      assert.equal(v.status,'playing')
      book.locked??=repeat
    }
    a.reset()
    const rescue=record(a,c,{mode:'recover'})
    const k=rescue.result
    count(stats.recovery,(k.rejected?'blockedThen':'noBlockThen')+k.status)
    if(k.rejected&&k.status==='lost')book.blockedLost??=rescue
    if(k.rejected&&k.status==='won')book.recovered??=rescue
    if(k.ledger.some(x=>x[5]))book.waived??=rescue
    if(k.status==='lost')stats.recoveryFailures.push(brief(rescue))
  }
  if(r.status==='playing')stats.incomplete.push(brief(bad))
  a.reset()
  assert.deepEqual(a.snapshot(),start)
  stats.rows.push([c.seed,c.world,c.difficulty,c.feel,c.target,t.ticks,t.result.score,t.result.status,
    t.result.leftFrames??null,t.result.spent??null,t.result.limit??null,r.status,r.base??null,r.spent??null])
  if(c.difficulty==='normal'&&c.target===5&&c.feel==='flow'&&!book.clear)book.clear=t
}
const results={},examples={}
for(const name of entries){
  const stats=results[name]={clear:{},negative:{},negativeBase:{},idle:{},repeat:{},recovery:{},margin:{},tickets:{},
    failures:[],incomplete:[],recoveryFailures:[],rows:[]}
  const book=examples[name]={}
  for(const [i,difficulty] of diff.entries())for(const [j,feel] of feels.entries())for(const [k,target] of targets.entries())
    for(const [n,seed] of seeds.entries()){
      const world=worlds[(i+j+k+n)%worlds.length]
      run(configFor(name,{seed,world,difficulty,feel,target}),stats,book)
    }
  const {rows,...summary}=stats
  console.log(name,JSON.stringify(summary))
}
assert.ok(sources(),'测试期间公开组件版本发生变化，拒绝混记')
const report={source,design:{seeds,worlds,diff,feels,targets,worldRotation:'(difficultyIndex+feelIndex+targetIndex+seedIndex)%4',
  columns:'seed world difficulty feel target ticks score status leftFrames spent limit negativeStatus negativeBase negativeSpent'},
  results}
function output(file,value){
  const at=new URL(file,import.meta.url)
  const data=JSON.stringify(value)+'\n'
  if(evidence)writeFileSync(at,data,{flag:'wx'})
  else assert.equal(sha(readFileSync(at)),sha(data),file+' 与本次实测不同，请查看版本与结果')
  console.log(file,sha(data))
}
output('matrix.json',report)
output('tapes.json',examples)
for(const stats of Object.values(results))if(stats.clear.won!==stats.runs||stats.incomplete.length)process.exitCode=1
