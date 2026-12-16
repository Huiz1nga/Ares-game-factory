import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {compact,plan,readRecipe} from '../../../studio/forge/all.mjs'
import {chooseStop} from './choice.mjs'
import {createScene as traverse} from '../../../production/forge/traverse/index.mjs'
import {createScene as fly} from '../../../production/forge/fly/index.mjs'

const runs=[[22,49],[0,131],[22,45],[0,45]]
const round=x=>Number(x.toFixed(3))
const input=m=>Object.fromEntries(['left','right','up','down','action'].map((key,i)=>[key,Boolean(m&(1<<i))]))
function trace(c,tape){
  const game=({traverse,fly})[c.engine](c)
  const log=[game.snapshot()]
  for(const [m,n] of tape)for(let i=0;i<n;i++){game.step(1/60,input(m));log.push(game.snapshot())}
  game.reset()
  assert.deepEqual(game.snapshot(),log[0])
  return log
}
function outcome(c,s){return c.engine==='traverse'?s.visited:s.score}
function measure(c){
  const log=trace(c,runs),s=log[49],end=log.at(-1)
  const x30=log[79].x-s.x
  const speed6=100*log[55].vx/s.vx
  assert.ok(s.vx>0&&x30>0&&log.every(x=>x.status==='playing'))
  const controls=[-3,0,3].map(delta=>{
    const alt=trace(c,[[22,49+delta],[0,131-delta],...runs.slice(2)])
    return outcome(c,alt.at(-1))
  })
  assert.equal(controls[1],outcome(c,end))
  const zero=trace(c,[[0,270]]).at(-1)
  assert.equal(zero.x,0)
  assert.equal(outcome(c,zero),0)
  return {
    releaseX:round(s.x),releaseVx:round(s.vx),remainingPct100:Math.round(speed6),
    coastX500:round(x30),slow90Ticks:log.findIndex((v,i)=>i>49&&v.vx<=s.vx*.1)-49,
    ...(c.engine==='traverse'?{springVisits:end.visited,oil:round(end.fuel),score:end.score,
      result:end.visited?'擦到蓝泉，补过油':'停在蓝泉外，没补油'}:
      {misses:end.misses,score:end.score,result:end.score?'穿过首门，得 1 分':'越过门边，漏掉首门'}),
    timingControl:controls
  }
}
const facts={
  version:1,question:'松开方向后，想让横移很快收住，还是再滑一段？',
  answers:{snap:'很快收住',weight:'再滑一段',keep:'保留原选'},
  instruction:'右上加速，松开，再往右上加速一次。第一段松手后只看横向移动。',
  hz:60,bits:{left:1,right:2,up:4,down:8,action:16},runs,
  measurement:'第 49 步后全松。remainingPct100 为 0.1 秒后横速剩余百分比，coastX500 为 0.5 秒内继续向右的场景距离。slow90Ticks 为横速降至松手时一成所用的步数。',
  control:'timingControl 依次只把第一次松手改成第 46、49、52 步，第二次始终从第 181 步开始。巡灯记录补给次数，滑翔记录分数。',
  limit:'只比较生成原型。手选后操控归作者指定。加速和起步也会变化，滑得久不保证走得远。数字仅适用于列出的配方和输入。',
  engines:{}
}
for(const [engine,id] of [['traverse','console-ghost-of-tsushima'],['fly','SKY']]){
  const p=plan([id,'A1','G7'],{seed:42,target:5,difficulty:'normal'})
  assert.equal(p.config.engine,engine)
  assert.equal(p.config.feel,'flow')
  assert.ok(p.selections.every(x=>x.proof.decision==='pass'))
  const recipe=compact(p),choices={}
  const spec=facts.engines[engine]={
    title:p.title,sourceKeys:p.selections.map(x=>x.key),original:recipe,
    limit:engine==='traverse'?'蓝泉只补油，金灯旁停稳才得分。惯性档起步较慢，松开后继续走得久。':
      '松手后仍向前飞。平顺档的过门范围更宽，灵敏和惯性两档的范围相同。只测首门。',
    choices
  }
  const frozen=JSON.stringify(recipe)
  for(const answer of ['keep','snap','weight']){
    const pick=chooseStop(recipe,answer)
    assert.deepEqual(pick.config,{...p.config,feel:answer==='keep'?'flow':answer})
    assert.equal(pick.key,answer==='keep'?'flow.standard':'~'+answer+'.standard')
    assert.equal(pick.changed,answer!=='keep')
    assert.deepEqual(readRecipe(pick.recipe).config,pick.config)
    assert.deepEqual(chooseStop(pick.recipe,answer).recipe,pick.recipe)
    assert.equal(JSON.stringify(recipe),frozen)
    choices[answer]={...pick,reading:measure(pick.config)}
    const log=trace(pick.config,runs)
    assert.deepEqual(log,trace(pick.config,runs))
    const raw=trace(p.config,runs)[0]
    for(const k of ['x','y','z','target','score','next','fuel'])assert.deepEqual(log[0][k],raw[k])
    if(engine==='fly'){
      for(const k of ['x','y','z'])assert.equal(log[0].gate[k],raw.gate[k])
      assert.equal(log[0].gate.radius,answer==='keep'?6:5.3)
    }
  }
  const a=choices.snap.reading,b=choices.weight.reading
  assert.ok(a.remainingPct100<b.remainingPct100&&a.slow90Ticks<b.slow90Ticks&&a.coastX500<b.coastX500)
  assert.deepEqual(a.timingControl,engine==='traverse'?[0,1,1]:[1,0,0])
  assert.deepEqual(b.timingControl,engine==='traverse'?[0,0,0]:[1,1,0])
  for(const answer of ['','auto',null,undefined])assert.equal(chooseStop(recipe,answer),null)
  // A pre-existing tempo, manual play and art must survive a hand-picked feel.
  const layered={...recipe,options:{...recipe.options,picks:['~'+engine+'.sweep','~alpine.base','~flow.watch']}}
  const swapped=chooseStop(layered,'weight')
  assert.deepEqual(swapped.recipe.options.picks,[...layered.options.picks.slice(0,2),'~weight.watch'])
  console.log(engine,choices.snap.reading,choices.weight.reading)
}
const file=new URL('facts.json',import.meta.url)
if(process.argv.includes('--write'))await writeFile(file,JSON.stringify(facts,null,2)+'\n')
else assert.deepEqual(JSON.parse(await readFile(file,'utf8')),facts)

