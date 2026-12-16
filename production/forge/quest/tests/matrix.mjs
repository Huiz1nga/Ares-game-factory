// 从逻辑帧回放输入。无操作、只走不跳、策略通关、重放同一轨迹均走公开接口。
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createScene} from '../index.mjs'
import {idle,makeDriver} from './replay.mjs'

const hash=b=>createHash('sha256').update(b).digest('hex')
const sha256=hash(await readFile(new URL('../index.mjs',import.meta.url)))
const names=['left','right','up','down','action']
const dt=1/60
const mask=input=>names.reduce((n,v,i)=>n+(input[v]?1<<i:0),0)
const buttons=Array.from({length:32},(_,v)=>Object.fromEntries(names.map((k,i)=>[k,Boolean(v&(1<<i))])))
function play(config){
  const g=createScene(config),initial=g.snapshot()
  const reset=()=>{g.reset();assert.deepEqual(g.snapshot(),initial)}
  for(let i=0;i<600;i++)g.step(dt,idle())
  assert.equal(g.snapshot().score,0)
  assert.equal(g.snapshot().status,'playing')
  assert.deepEqual(g.snapshot().team,initial.team)
  reset()
  for(let i=0;i<620;i++)g.step(dt,{action:i===0,right:i>=2})
  const lost=g.snapshot()
  assert.equal(lost.status,'lost')
  assert.equal(lost.reason,'stars')
  assert.equal(lost.score,0)
  reset()
  const decide=makeDriver(config),runs=[]
  let s=g.snapshot()
  for(let i=0;i<4800&&s.status==='playing';i++){
    const v=mask(decide(s,i))
    if(runs.at(-1)?.[0]===v)runs.at(-1)[1]++
    else runs.push([v,1])
    g.step(dt,buttons[v])
    s=g.snapshot()
    assert.ok(s.stamina>=0&&s.stamina<=s.maxStamina)
  }
  assert.equal(s.status,'won',JSON.stringify({config,s}))
  assert.equal(s.score,config.target)
  assert.equal(s.history.length,config.target)
  assert.ok(s.levelUps>0)
  assert.ok(s.time<60)
  g.step(dt,buttons[2])
  assert.deepEqual(g.snapshot(),s)
  reset()
  for(const [keys,n] of runs)for(let i=0;i<n;i++)g.step(dt,buttons[keys])
  assert.deepEqual(g.snapshot(),s)
  reset()
  return {config,ticks:s.tick,trace:hash(JSON.stringify(runs)),partners:s.team.length,levels:s.levelUps,
    decisions:s.history.map(h=>h.decision),casts:s.history.reduce((n,h)=>n+h.skillUses,0),failureTick:lost.tick}
}
const rows=[]
for(const pattern of ['sweep','switch','pulse'])
  for(const world of ['ink','alpine','dusk','neon'])
    for(const feel of ['weight','flow','snap'])
      for(const difficulty of ['easy','normal','hard'])
        for(const target of [3,5,7]){
          const seed=[1,42,9999,193,9007,548][rows.length%6]
          rows.push(play({engine:'quest',world,feel,pattern,difficulty,seed,target}))
        }
const byPattern={}
for(const pattern of ['sweep','switch','pulse']){
  const games=rows.filter(r=>r.config.pattern===pattern)
  const range=target=>{
    const ticks=games.filter(r=>r.config.target===target).map(r=>r.ticks)
    return [Math.min(...ticks),Math.max(...ticks)]
  }
  byPattern[pattern]={games:games.length,ticks3:range(3),ticks5:range(5),ticks7:range(7)}
}
const evidence={sha256,synthetic:true,humanEvidence:false,dt,won:rows.length,idleZero:rows.length,noJumpLost:rows.length,replayed:rows.length,byPattern,rows}
console.log(JSON.stringify({...evidence,rows:undefined},null,2))
const file=new URL('../evidence/matrix.json',import.meta.url)
if(process.argv.includes('--record'))await writeFile(file,JSON.stringify(evidence)+'\n')
else assert.deepEqual(JSON.parse(await readFile(file,'utf8')),evidence)
