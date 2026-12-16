// 工坊慢速键盘对照。每次移动工位也要等 1.5 秒，未就绪时不发送无效输入。
// 同步驱动两实例，不做加时、状态修补或重试。走与外壳一致的读秒倍率。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {config,make,scenes} from './cases.mjs'
import {clockRate,advanceClock} from '../../../../studio/forge/runtime.mjs'
function run(c,read){
  const {challenge,...base}=c,a=make(c),b=scenes.workshop(base)
  let next=read*60,debt=0,frame=0,keys=0
  const log=[]
  while(frame<60*160){
    const s=a.snapshot()
    if(s.status!=='playing'){
      const other=b.snapshot()
      assert.equal(s.status,other.status)
      assert.equal(s.score,other.score)
      assert.equal(s.remaining,other.remaining)
      assert.equal(s.time,other.time)
      assert.equal(s.budget.over,0)
      return {status:s.status,seed:c.seed,target:c.target,feel:c.feel,score:s.score,keys,
        wallFrames:frame,remaining:Number(s.remaining.toFixed(3)),spent:s.budget.spent,limit:s.budget.limit,hint:s.hint,log}
    }
    const input={}
    if(frame>=next&&!s.move&&!s.pending){
      const station=s.goods?2:s.upgrade.available?3:s.raw>=s.recipe*Math.min(s.batch,s.target-s.score)?1:0
      const distance=(station-s.selected+4)%4
      const code=distance===3?'left':distance?'right':s.available[station]?'action':null
      if(code){
        input[code]=true
        next=frame+90
        keys++
        log.push([frame,code])
      }
    }
    const elapsed=clockRate(c,!!Object.keys(input).length,0)/60
    debt=advanceClock(debt,elapsed,dt=>{a.step(dt,input);b.step(dt,input)})
    frame++
  }
  throw Error('没有结算')
}
const groups=[]
for(const tempo of ['steady','quick'])for(const read of [5,10]){
  const g={tempo,read,gap:90,won:0,lost:0,byTarget:{},failed:[]}
  for(const target of [3,5,7])for(const feel of ['snap','flow','weight'])for(let i=0;i<13;i++){
    const seed=1+Math.floor((i+.5)*9999/13)
    const c=config('workshop',{difficulty:'hard',world:'dusk',seed,target,feel,tempo})
    const {status,log,...result}=run(c,read)
    g[status]++
    const row=g.byTarget[target]??={won:0,lost:0}
    row[status]++
    if(status==='lost'){
      g.failed.push(result)
      g.example??={...result,log}
    }
  }
  groups.push(g)
  console.log(tempo,read,g.won,g.lost,g.byTarget)
}
assert.ok(groups.some(g=>g.lost)&&groups.some(g=>g.won))
const url=new URL('../timing.json',import.meta.url),text=JSON.stringify(groups,null,2)+'\n'
const hash=x=>createHash('sha256').update(x).digest('hex')
if(process.argv.includes('--save'))writeFileSync(url,text,{flag:'wx'})
else assert.equal(hash(readFileSync(url,'utf8').replace(/\r\n/g,'\n')),hash(text))
