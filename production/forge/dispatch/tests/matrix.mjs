import {createScene as current} from '../index.mjs'
import {createScene as archived} from '../replay-v1.mjs'
import {makeDriver} from './replay.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

const legacy=process.argv.includes('--v1')
if(legacy&&process.argv.includes('--record'))throw Error('旧证据只读')
export const createScene=legacy?archived:current
export const evidence=legacy?'../evidence/':'../evidence/v2/'
export const sample={engine:'dispatch',world:'alpine',pattern:'sweep',feel:'flow',difficulty:'normal',seed:42,target:5}
export const patterns=['sweep','switch','pulse'],worlds=['alpine','dusk','neon','ink']
const keys=['left','right','up','down','action']
const empty=Object.fromEntries(keys.map(k=>[k,false]))
const masks=Array.from({length:32},(_,v)=>Object.fromEntries(keys.map((k,i)=>[k,Boolean(v&1<<i)])))
const pack=buttons=>keys.reduce((v,k,i)=>v+(buttons[k]?1<<i:0),0)
const dt=1/60,maxTicks=7200
export function recovery(c){
  const regular=makeDriver(c)
  let last=-100,ready=false
  return (s,tick)=>{
    if(ready)return regular(s,tick)
    if(s.misses||s.stock[0]===s.capacity){ready=true;return regular(s,tick)}
    if(tick-last<17||s.move||s.held)return {}
    last=tick
    const send=line=>s.selected===line?{action:true}:(line+3-s.selected)%3===1?{right:true}:{left:true}
    if(c.pattern==='sweep'){
      // 错把两艇分去送轻件，先错过一次重件。不能放任下一轮继续漏件。
      const dest=s.lanes.find(l=>l.ready&&l.need===1&&!l.assigned)
      return dest&&s.available?send(dest.id):{}
    }
    if(c.pattern==='switch')return s.available?send(0):{}
    // 需要两艇只派一艘，需要一艇却派两艘。
    return s.lanes[s.window.id].assigned<3-s.window.need?send(s.window.id):{}
  }
}
export function run(c,driver=makeDriver(c),capture=false){
  const g=createScene(c),records=[]
  let f=g.snapshot(),frames=0
  while(f.status==='playing'&&frames<maxTicks){
    const k={...empty,...driver(f,++frames)}
    const n=pack(k)
    if(capture){
      if(records.at(-1)?.[0]===n)records.at(-1)[1]++
      else records.push([n,1])
    }
    g.step(dt,k);f=g.snapshot()
  }
  return {f,frames,records}
}
export function fixed(c,policy){
  const g=createScene(c)
  for(let t=0;t<maxTicks;t++)g.step(dt,masks[policy(t)])
  return g.snapshot()
}
export const programs={
  idle:()=>0,hold:()=>16,tap:t=>t%32===0?16:0,
  march:t=>t%32===0?18:2,
  alternate:t=>(Math.floor(t/60)%2?1:2)|(t%30===0?16:0),
  shift:t=>2+(t%32===0?16:t%32===16?8:0)
}
function tally(){return {n:0,won:0,lost:0,playing:0,scored:0}}
const add=(r,f)=>{r.n++;r[f.status]++;if(f.score>0)r.scored++}
export function matrix(){
  const report={synthetic:true,worlds,feels:['snap','flow','weight'],difficulties:['easy','normal','hard'],targets:[3,5,7],
    seeds:[1,5000,9999],cases:{},exceptions:[]}
  for(const pattern of patterns){
    const stats=report.cases[pattern]={win:tally(),rescue:tally(),noAction:tally(),noSelection:tally(),fixed:{},seconds5:[Infinity,0],failures:0}
    for(const name in programs)stats.fixed[name]=tally()
    for(const seed of report.seeds)for(const feel of report.feels)for(const difficulty of report.difficulties)for(const target of report.targets){
      let equal=null
      for(const world of worlds){
        const c={...sample,pattern,world,feel,difficulty,seed,target}
        const {f,records}=run(c,makeDriver(c),true)
        const retry=recovery(c)
        let setback=null
        const r=run(c,(snap,tick)=>{
          if(!setback&&(snap.misses>0||snap.stock[0]===snap.capacity))setback={
            tick:snap.tick,score:snap.score,stock:snap.stock,misses:snap.misses,
            assigned:snap.lanes.map(l=>l.assigned)}
          return retry(snap,tick)
        }).f
        assert.ok(setback)
        if(pattern==='switch')assert.deepEqual(setback.assigned,[2,0,0])
        else assert.equal(setback.misses,1)
        const replay=createScene(c),noAction=createScene(c),noSelection=createScene(c)
        for(const [v,n] of records)for(let t=0;t<n;t++){
          replay.step(dt,masks[v]);noAction.step(dt,masks[v&~16]);noSelection.step(dt,masks[v&~3])
        }
        assert.deepEqual(replay.snapshot(),f)
        // 只删掉一类输入，保持其余按键原时序，之后静置到结算。
        for(const [name,sc] of [['noAction',noAction],['noSelection',noSelection]]){
          for(let t=f.tick;t<maxTicks;t++)sc.step(dt,empty)
          const final=sc.snapshot()
          add(stats[name],final)
          assert.equal(final.status,'lost')
        }
        if(world==='alpine'&&feel==='flow'&&difficulty==='normal'&&target===5&&seed===5000){
          const brief=s=>({time:s.time,score:s.score,lives:s.lives,misses:s.misses,
            dispatches:s.dispatches,transfers:s.transfers,parallelTicks:s.parallelTicks,
            assistTicks:s.assistTicks,harvest:s.harvest,used:s.used,history:s.history})
          stats.example={config:c,first:brief(f),setback,recovered:brief(r)}
        }
        replay.reset()
        assert.deepEqual(replay.snapshot(),createScene(c).snapshot())
        add(stats.win,f);add(stats.rescue,r)
        const ok=f.status==='won'&&r.status==='won'&&(pattern==='switch'?r.transfers>0:r.misses>=1)
        if(!ok){
          stats.failures++
          if(report.exceptions.length<8)report.exceptions.push({c,stock:f.status,score:f.score,retry:r.status,after:r.score,misses:r.misses})
        }
        if(target===5)stats.seconds5=[Math.min(stats.seconds5[0],f.time),Math.max(stats.seconds5[1],f.time)]
        for(const [k,fn] of Object.entries(programs)){
          const end=fixed(c,fn)
          add(stats.fixed[k],end)
          if(k==='idle')assert.ok(end.status==='lost'&&end.score===0)
          if(k==='tap'||k==='hold')assert.notEqual(end.status,'won',JSON.stringify(c))
        }
        const evidence={frames:f.tick,history:f.history,dispatches:f.dispatches,transfers:f.transfers,misses:f.misses}
        if(!equal)equal=evidence
        else assert.deepEqual(evidence,equal)
      }
    }
  }
  return report
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
  const data=matrix(),file=new URL(evidence+'matrix.json',import.meta.url)
  if(process.argv.includes('--record'))await writeFile(file,JSON.stringify(data,null,2)+'\n')
  else assert.deepEqual(data,JSON.parse(await readFile(file,'utf8')))
  console.log(JSON.stringify(data))
  assert.equal(data.exceptions.length,0)
}
