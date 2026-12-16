import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {record,apply,makeDriver,toMask,buttons,verifyTape} from './index.mjs'
import {entries,configFor,createScene,scenes} from './scenes.mjs'
const pressure=JSON.parse(readFileSync(new URL('pressure.json',import.meta.url)))
const {targets,feels,seeds}=pressure
const count=(s,k)=>s[k]=(s[k]||0)+1
const data={blind:{},slow:{},repeat:{},jump:{},examples:{}}
function raw(c){
  const {challenge,...base}=c
  return scenes[c.engine](base)
}
function finish(a,runs){
  const s=apply(a,runs)
  if(s.status!=='playing')return s
  const n=s.seconds?Math.max(1,Math.round(s.remaining*60)+1):120
  for(let i=0;i<n;i++)a.step(1/60,buttons(0))
  return a.snapshot()
}
function compare(group,a,b){
  count(group,a.status+'-'+b.status)
  if(b.consequence?.rejected)count(group,'blocked')
}
function pair(c,runs,group){
  const a=finish(raw(c),runs),b=finish(createScene(c),runs)
  compare(group,a,b)
  return [a,b]
}
function save(name,t){
  if(!data.examples[name]){
    verifyTape(createScene(t.config),t)
    data.examples[name]=t
  }
}
// 原版与挑战版各自播放同一份陌生种子的按键。不因挑战阻止按键而改后续原始输入。
for(const name of entries){
  const g=data.blind[name]={}
  for(const difficulty of ['easy','normal','hard'])for(const target of targets){
    const c=configFor(name,{difficulty,feel:'flow',world:'neon',target,seed:seeds[0]})
    const t=record(createScene(c),c)
    let ok=0
    for(let j=1;j<=32;j++){
      const seed=1+Math.floor(j*9998/32)
      const [,b]=pair({...c,seed},t.runs,g)
      ok+=Number(b.status==='won')
    }
    assert.equal(ok,pressure.blind[name][difficulty+'.'+target].won||0)
  }
  console.log(name,'同键换种子',g)
}
// 原版优先固定同伴或果园。跑完全程，再把相同按键交给开启连选券的实例。
for(const name of entries.slice(3)){
  const g=data.repeat[name]={}
  for(const difficulty of ['easy','normal','hard'])for(const target of targets)for(const seed of seeds){
    const c=configFor(name,{difficulty,feel:'flow',world:'ink',target,seed})
    const a=raw(c),driver=makeDriver(c,{mode:'repeat'}),runs=[]
    let s=a.snapshot(),tick=0
    while(s.status==='playing'&&tick<9000){
      const mask=toMask(driver(s,tick++))
      if(runs.at(-1)?.[0]===mask)runs.at(-1)[1]++
      else runs.push([mask,1])
      a.step(1/60,buttons(mask));s=a.snapshot()
    }
    assert.notEqual(s.status,'playing')
    const b=finish(createScene(c),runs)
    compare(g,s,b)
    if(s.status==='won'&&b.consequence.rejected&&!data.examples[name+'.repeatBaseWin'])
      data.examples[name+'.repeatBaseWin']={config:c,runs,raw:{score:s.score,status:s.status},challenge:{score:b.score,status:b.status,rejected:b.consequence.rejected}}
  }
  console.log(name,'原版持续同一身份',g)
}
// 模拟开场花 10 秒看规则。每步间隔至少 1.5 秒，模拟世界仍按 60 Hz 推进。
for(const name of entries.slice(0,3)){
  const g=data.slow[name]={}
  for(const target of targets)for(const feel of feels)for(const seed of seeds){
    const c=configFor(name,{difficulty:'hard',world:'dusk',feel,seed,target})
    const t=record(createScene(c),c,{wait:600,gap:90})
    const a=finish(raw(c),t.runs)
    const p=g[target]??={}
    compare(p,a,t.result)
    if(t.result.status==='lost'){
      if(a.status==='lost')count(p,'baseTimedOut')
      save(name+'.slow',t)
    }
  }
  console.log(name,'读规则 10 秒',g)
}
// 同一带延迟的按键也在未挂券的委托场景执行，比较首次失败原因与进度。
for(const jumpLag of [12,18,24]){
  const g=data.jump[jumpLag]={}
  for(const target of targets)for(const feel of feels)for(const seed of seeds){
    const c=configFor('quest.sweep',{difficulty:'hard',world:'alpine',feel,seed,target})
    const t=record(createScene(c),c,{jumpLag}),a=finish(raw(c),t.runs)
    compare(g,a,t.result)
    assert.equal(a.score,t.result.score)
    assert.equal(a.reason,t.result.reason)
    assert.equal(t.result.rejected,0)
  }
  console.log('起跳延后',jumpLag,g)
}
const result=JSON.stringify(data)+'\n'
const url=new URL('pairs.json',import.meta.url)
const hash=s=>createHash('sha256').update(s).digest('hex')
if(process.argv.includes('--save'))writeFileSync(url,result,{flag:'wx'})
else assert.equal(hash(readFileSync(url)),hash(result))
console.log('pairs.json',hash(result))
