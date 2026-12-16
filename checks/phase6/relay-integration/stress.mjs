// 同一组种子轮流换世界、难度、目标、手感。除输入外只使用公开快照。
import {createScene} from '../../../production/forge/relay/index.mjs'
import {run,patterns,pack,unpack} from '../../../production/forge/relay/tests/replay.mjs'
import {createGestures,winScript,makeDriver} from './index.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const seeds=[1,2,2501,5000,7499,9998,9999]
const summary={seeds,holdTicks:2100,period:36,failures:[],cases:{}}
const pilot=process.argv.includes('--small')
const dt=1/60
function playTape(c,keys){
  const g=createScene(c),start=g.snapshot()
  for(const key of keys)g.step(dt,key)
  const end=g.snapshot()
  assert.equal(end.status,'won')
  assert.equal(end.tick,keys.length)
  assert.equal(end.score,c.target)
  assert.equal(end.history.length,c.target)
  g.reset()
  assert.deepEqual(g.snapshot(),start)
  return end
}
// 手机缩至 338×190 画面。先沿用旧手势录制，再把触点舍入到显示像素后逐帧复播。
function retap(c,{end,taps}){
  const g=createScene(c),control=createGestures(c)
  let i=0
  for(let t=0;t<end.tick;t++){
    if(taps[i]?.[0]===t){
      const [,x,y]=taps[i++]
      assert.ok(control.tap(Math.round(x*338/960)*960/338,Math.round(y*190/540)*540/190,g.snapshot()))
    }
    const keys=control.pending()?control.step(g.snapshot()):null
    g.step(dt,keys||{})
  }
  assert.equal(i,taps.length)
  assert.deepEqual(g.snapshot(),end)
}
const pad=[0,1,2,4,8,16].map(m=>unpack(m))
function fixed(c,input){
  const g=createScene(c)
  for(let n=0;n<summary.holdTicks;n++)g.step(dt,input??(n%summary.period?pad[0]:pad[5]))
  return g.snapshot()
}
// 只给每次白箭到达金心之后增加固定反应时间。不动速度、判定区、精力和后续节拍。
function lagged(c,lag){
  const g=createScene(c),driver=makeDriver(c)
  let pending=-1,s=g.snapshot()
  for(let t=0;t<3600&&s.status==='playing';t++){
    if(pending<0&&driver(s,t).action)pending=t+lag
    const hit=pending===t
    if(hit)pending=-1
    g.step(dt,hit?pad[5]:pad[0])
    s=g.snapshot()
  }
  return s
}
function runCase(c,stats,byWorld,byFeel){
  const tape=winScript(c),s=playTape(c,tape),touch=run(c,{touch:true})
  retap(c,touch)
  assert.deepEqual(touch.end.history,s.history)
  // 相同规则和种子换景后，五键序列与直点坐标均应一致。三档手感可能耗时不同，账本应一致。
  const identity=[c.seed,c.difficulty,c.target,c.feel].join('/')
  const route={keys:tape.map(pack),taps:touch.taps}
  if(byWorld.has(identity))assert.deepEqual(route,byWorld.get(identity))
  else byWorld.set(identity,route)
  const ledger=[c.seed,c.difficulty,c.target].join('/')
  if(byFeel.has(ledger))assert.deepEqual(s.history,byFeel.get(ledger))
  else byFeel.set(ledger,s.history)
  const edge=stats[c.difficulty]
  edge.keyboard++;edge.touch++;edge.scaled++
  edge.keyFrames=[Math.min(edge.keyFrames[0],tape.length),Math.max(edge.keyFrames[1],tape.length)]
  edge.touchFrames=[Math.min(edge.touchFrames[0],touch.end.tick),Math.max(edge.touchFrames[1],touch.end.tick)]
  for(const k of pad){
    const v=fixed(c,k)
    assert.equal(v.score,0,'长按或空手得分 '+pack(k))
    if(!pack(k)){edge.idle++;assert.equal(v.status,c.pattern==='pulse'?'lost':'playing')}
    else edge.hold++
  }
  // 世界一致性已经单独核对。重复策略只计一个世界，避免同一局重复四次。
  if(c.world==='ink'){
    const v=fixed(c)
    edge.periodic++
    if(v.status==='won')edge.periodicWins.push({seed:c.seed,target:c.target,feel:c.feel,tick:v.tick})
    if(c.pattern==='pulse'&&c.target===7)for(const lag of [2,4,6]){
      const x=lagged(c,lag)
      const a=edge.lag[lag]
      a.n++
      if(x.status==='won')a.won++
      else a.failed.push({seed:c.seed,feel:c.feel,score:x.score,misses:x.misses})
    }
  }
}
for(const pattern of patterns){
  const byWorld=new Map(),byFeel=new Map()
  const stats=summary.cases[pattern]={}
  for(const difficulty of ['easy','normal','hard']){
    const v=stats[difficulty]={keyboard:0,touch:0,scaled:0,idle:0,hold:0,keyFrames:[3600,0],touchFrames:[3600,0],periodic:0,periodicWins:[]}
    if(pattern==='pulse')v.lag=Object.fromEntries([2,4,6].map(lag=>[lag,{n:0,won:0,failed:[]}]))
    for(const seed of pilot?seeds.slice(0,1):seeds)for(const world of ['ink','dusk','neon','alpine'])
      for(const target of [3,5,7])for(const feel of ['snap','flow','weight']){
        const c={engine:'relay',pattern,world,seed,target,difficulty,feel}
        try{runCase(c,stats,byWorld,byFeel)}
        catch(e){summary.failures.push({...c,reason:e.message.slice(0,220)})}
      }
    const lag=v.lag&&Object.values(v.lag).map(r=>r.won+'/'+r.n)
    console.log(pattern,difficulty,v.keyboard,v.touch,v.scaled,v.idle,v.hold,v.periodicWins.length+'/'+v.periodic,lag||'')
  }
}
console.log('failed',summary.failures.length,summary.failures.slice(0,2))
const file=new URL('stress.json',import.meta.url)
if(!pilot){
  if(process.argv.includes('--record'))writeFileSync(file,JSON.stringify(summary,null,2)+'\n',{flag:'wx'})
  if(!process.argv.includes('--dry'))assert.deepEqual(JSON.parse(readFileSync(file,'utf8')),summary)
}
assert.equal(summary.failures.length,0)
