// 公开场景、注册表和通用按键驱动。拒绝把标识、提示、颜色、随机位置或校验摘要当作规则差异。
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {available,profiles,plan} from '../../../studio/forge/all.mjs'
import {clockRate} from '../../../studio/forge/runtime.mjs'
import {games} from '../../../fusion/weave/components.mjs'

export const patterns=['sweep','switch','pulse']
export const seeds=Array.from({length:7},(_,i)=>Math.floor((i+.5)*9999/7)+1)
export const defaults={world:'ink',feel:'flow',target:5,difficulty:'normal'}
const keys=['left','right','up','down','action'],dt=1/60
const inputs=Array.from({length:32},(_,n)=>Object.fromEntries(keys.map((k,i)=>[k,!!(n&(1<<i))])))
const mask=k=>keys.reduce((n,key,i)=>n+(k[key]?1<<i:0),0)
const pairCount=n=>n*(n-1)/2
const count=(lst,fn)=>lst.filter(fn).length
const sum=a=>a.reduce((x,y)=>x+y,0)
const ratio=(a,b)=>b?Math.round(10000*a/b)/100:null
const record=process.argv.includes('--record')
const work=new URL('../../../.local/contrast/',import.meta.url)
const short=s=>({status:s.status,score:s.score})
const option=(r,i)=>r.available[i][0]
const without=(arr,...users)=>arr.find(x=>users.every(r=>r.id!==x.id))
const art=profiles.filter(p=>p.world==='ink'&&option(p,1)?.mode==='dossier')
const feel=profiles.filter(p=>p.feel==='flow'&&option(p,2)?.mode==='dossier')
const options=seed=>({difficulty:'normal',target:5,seed})
export const compile=(r,seed,refs)=>{
  const b=without(art,r,...(refs||[])),c=without(feel,r,b,...(refs||[]))
  const p=plan([r.id,b.id,c.id],options(seed))
  assert.equal(p.status,'ready')
  const {engine,pattern}=r
  assert.deepEqual(p.config,{...defaults,engine,pattern,seed})
  return p
}
function distribution(keys){
  const bins={}
  for(const k of keys)bins[k]=(bins[k]||0)+1
  const entries=Object.entries(bins).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))
  const n=keys.length,pairs=pairCount(n),same=sum(entries.map(([,v])=>pairCount(v)))
  return {n,distinct:entries.length,pairs,same,pct:ratio(same,pairs),beyondFirst:n-entries.length,
    effective:+(n*n/sum(entries.map(([,v])=>v*v))).toFixed(2),bins:Object.fromEntries(entries)}
}
function cells(rows){
  const action=distribution(rows.map(r=>option(r,0).key))
  const engine=distribution(rows.map(r=>r.engine))
  // 敏感性分析，按相同计分判定和动作、仅改变关卡几何的四类归并。不是实测同感率。
  const topology=distribution(rows.map(r=>['drive','jump','fly','traverse'].includes(r.engine)?r.engine:option(r,0).key))
  return {action,engine,topology,withinEnginePct:ratio(action.same,engine.same)}
}
function sourceStats(){
  const playable=profiles.filter(r=>r.engine)
  assert.equal(new Set(profiles.map(r=>r.id)).size,profiles.length)
  const variants=new Map()
  for(const r of playable){
    const p=compile(r,seeds[0]),alts=r.available[0].slice(1)
    assert.equal(new Set(r.available[0].map(o=>o.key)).size,r.available[0].length)
    for(const o of alts){
      const b=plan(p.ids,{...options(seeds[0]),picks:[o.key,null,null]})
      assert.equal(b.status,'ready')
      assert.deepEqual(b.config,{...p.config,engine:o.engine,pattern:o.pattern})
      assert.equal(b.tentative.includes(0),o.proof.decision==='confirm')
    }
    variants.set(r,alts.some(o=>o.proof.decision==='pass'&&o.engine!==r.engine))
  }
  const all=playable.flatMap(r=>r.available[0].map(o=>o.key))
  const preferred=cells(playable)
  const approved=cells(playable.filter(r=>option(r,0).proof.decision==='pass'))
  const extra=distribution(all)
  const grid={}
  for(const engine of available)for(const p of patterns){
    const key=engine+'.'+p
    grid[key]={defaults:preferred.action.bins[key]||0,pass:approved.action.bins[key]||0,
      selectable:extra.bins[key]||0,alternatePass:count(playable,r=>option(r,0).key===key&&variants.get(r))}
  }
  const handling=profiles.filter(p=>option(p,2))
  const touchKey=r=>[option(r,2).feel,option(r,2).tempo||'standard'].join('.')
  // 只统计玩法与手感来自两条不同记录的有序搭配。画面不参与比较。
  const touch=distribution(handling.map(touchKey))
  const combo={},running={}
  const rates=(engine,cell)=>{
    const [feel,tempo]=cell.split('.')
    return [feel,...[[false,0],[true,0],[true,60],[false,60]].map(args=>clockRate({engine,tempo},...args))].join('/')
  }
  for(const r of playable)for(const [cell,n] of Object.entries(touch.bins)){
    const size=n-Number(!!option(r,2)&&touchKey(r)===cell)
    const name=option(r,0).key+'+'+cell
    if(size<=0)continue
    combo[name]=(combo[name]||0)+size
    const key=option(r,0).key+'+'+rates(r.engine,cell)
    running[key]=(running[key]||0)+size
  }
  const values=Object.values(running),pairN=sum(values),equal=sum(values.map(pairCount))
  assert.equal(pairN,playable.length*handling.length-count(playable,r=>option(r,2)))
  return {catalog:profiles.length,distinctTitles:new Set(playable.map(x=>x.title)).size,alternatePass:count(playable,r=>variants.get(r)),unmapped:profiles.length-playable.length,preferred,approved,grid,
    offered:{n:all.length,distinct:extra.distinct},touch,
    orderedActionTouch:{pairs:pairN,rawLabels:Object.keys(combo).length,distinct:values.length,largest:Math.max(...values),equal,pct:ratio(equal,pairCount(pairN))},
    alternateAvailable:count(playable,r=>r.available[0].length>1)}
}
async function modules(engine){
  const dir='../../../production/forge/'+engine+'/'
  const {createScene}=await import(dir+'index.mjs')
  const driver=await import(dir+'tests/'+(engine==='drive'?'driver':'replay')+'.mjs')
  return {createScene,driver}
}
function recordPolicy(c,{createScene,driver}){
  const g=createScene(c),track=[]
  if(c.engine==='drive'){
    const result=driver.run(g,c)
    for(const {dir,boost,frames} of result.runs)for(let i=0;i<frames;i++)track.push(mask(driver.buttons(dir,boost)))
  }else{
    const use=driver.makeDriver?driver.makeDriver(c):
      c.engine==='jump'?driver.controls:
      c.engine==='fly'?s=>driver.steer(s,c.feel):
      c.engine==='traverse'?s=>driver.route(s):
      c.engine==='survive'?driver.steer(c):null
    assert.ok(use)
    let s=g.snapshot()
    while(s.status==='playing'&&track.length<5400){
      const k=mask(use(s,track.length+1))
      track.push(k)
      g.step(dt,inputs[k])
      s=g.snapshot()
    }
  }
  return {track,initial:short(g.snapshot())}
}
// 只保留可能改变决策的公开数值。用于检查通关是否必须做出相应选择。
const countermaps={deck:'plays chains bonus swaps additions refunds bursts',
  workshop:'profit level spent shipped rejected',idle:'invested sold bursts taps consumed',
  quest:'jumps casts levelUps',story:'clues revisions',survive:'dashes gold wind hits',
  settle:'placed population output streets',duel:'dodges jumps perfects',aim:'clicks misses focusFrames'}
function replay(createScene,c,track,tail=60,detail=false){
  const g=createScene(c)
  const n=track.length+tail
  for(let i=0;i<n;i++)g.step(dt,inputs[track[i]||0])
  const s=g.snapshot(),result=short(s)
  if(detail&&countermaps[c.engine])result.metrics=Object.fromEntries(countermaps[c.engine].split(' ')
    .filter(k=>Number.isFinite(s[k])).map(k=>[k,s[k]]))
  return result
}
// 仅对真实按键变化做编辑距离，松开分隔两次相同按键，不把等待时长当成不同策略。
const tokens=track=>track.filter((k,i)=>k&&k!==track[i-1])
function distance(a,b){
  const last=Array.from({length:b.length+1},(_,j)=>j)
  for(let i=1;i<=a.length;i++){
    let old=last[0]
    last[0]=i
    for(let j=1;j<=b.length;j++){
      const hold=last[j]
      last[j]=Math.min(hold+1,last[j-1]+1,old+Number(a[i-1]!==b[j-1]))
      old=hold
    }
  }
  return last.at(-1)
}
const idle=new Array(3600).fill(0)
const press=idle.map((_,i)=>i%32===0?16:0)
const straight=press.map(k=>k+2)
const sustained=idle.map(()=>2)
const cadence=Object.fromEntries([24,40].map(period=>[period,idle.map((_,t)=>2+(t%period?0:16))]))
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i])
const won=s=>s.status==='won'
function performance(out){
  return {n:out.length,won:count(out,won),lost:count(out,s=>s.status==='lost'),
    playing:count(out,s=>s.status==='playing'),positive:count(out,s=>s.score>0),score:sum(out.map(x=>x.score))}
}
const packed=track=>{
  const runs=[]
  for(const k of track)if(runs.at(-1)?.[0]===k)runs.at(-1)[1]++;else runs.push([k,1])
  return runs
}
async function benchmark(engine){
  const mods=await modules(engine)
  const {createScene}=mods
  const cases=[],tracks=[]
  for(const [i,seed] of seeds.entries()){
    const trial={}
    const reference={}
    for(const pattern of patterns){
      const config={...defaults,engine,seed,pattern}
      const {initial,track}=recordPolicy(config,mods)
      reference[pattern]=track
      const self=replay(createScene,config,track,0,true)
      assert.deepEqual(short(self),initial,engine+'.'+pattern)
      const changedSeed={...config,seed:seeds[(i+1)%seeds.length]}
      const others=patterns.filter(p=>p!==pattern)
      trial[pattern]={frames:track.length,taps:tokens(track).length,own:self,
        idle:replay(createScene,config,idle,0),single:replay(createScene,config,press,0),
        march:replay(createScene,config,straight,0,true),right:replay(createScene,config,sustained,0),
        rates:Object.fromEntries(Object.entries(cadence).map(([period,seq])=>[period,replay(createScene,config,seq,0)])),
        feelControl:Object.fromEntries(['snap','weight'].map(feel=>[feel,replay(createScene,{...config,feel},straight,0)])),
        nextSeed:replay(createScene,changedSeed,track),
        transferred:Object.fromEntries(others.map(p=>[p,replay(createScene,{...config,pattern:p},track)]))}
      tracks.push({config,runs:packed(track)})
    }
    const pairs=[]
    for(let a=0;a<2;a++)for(let b=a+1;b<3;b++){
      const from=patterns[a],to=patterns[b]
      const first=reference[from],second=reference[to]
      const x=tokens(first),y=tokens(second),diff=distance(x,y)
      pairs.push({from,to,exact:same(first,second),sameFirst3:same(first.slice(0,180),second.slice(0,180)),
        edit:diff,longer:Math.max(x.length,y.length)})
    }
    cases.push({seed,trial,pairs})
  }
  if(record)await writeFile(new URL(engine+'.json',work),JSON.stringify(tracks))
  const table={}
  for(const p of patterns){
    const samples=cases.map(o=>o.trial[p])
    table[p]=Object.fromEntries(['own','idle','single','march','right','nextSeed'].map(k=>[k,performance(samples.map(s=>s[k]))]))
    table[p].rates=Object.fromEntries([24,40].map(n=>[n,performance(samples.map(s=>s.rates[n]))]))
    table[p].feelControl=Object.fromEntries(['snap','weight'].map(f=>[f,performance(samples.map(s=>s.feelControl[f]))]))
    table[p].meanFrames=Math.round(sum(samples.map(x=>x.frames))/seeds.length)
    table[p].meanTaps=Math.round(sum(samples.map(x=>x.taps))/seeds.length)
  }
  const pairs={}
  for(const {from,to} of cases[0].pairs){
    const matched=cases.map(x=>x.pairs.find(z=>z.from===from&&z.to===to))
    const a=cases.map(x=>x.trial[from]).filter(z=>won(z.own))
    const b=cases.map(x=>x.trial[to]).filter(z=>won(z.own))
    const cross=performance([...a.map(x=>x.transferred[to]),...b.map(x=>x.transferred[from])])
    const sameMode=performance([...a,...b].map(x=>x.nextSeed))
    const n=sum(matched.map(x=>x.longer))
    pairs[from+'-'+to]={cross,sameMode,exact:count(matched,x=>x.exact),first3:count(matched,x=>x.sameFirst3),
      keySimilarity:ratio(n-sum(matched.map(x=>x.edit)),n)}
  }
  return {label:games[engine].label,table,pairs,cases}
}
export async function study(){
  const stats=sourceStats()
  if(record)await mkdir(work,{recursive:true})
  const scenes={}
  for(const engine of available){
    const scene=await benchmark(engine)
    scenes[engine]=scene
    console.log(engine,...patterns.map(p=>scene.table[p].own.won),...Object.values(scene.pairs).map(x=>
      x.cross.won+'/'+x.cross.n+' v'+x.sameMode.won+' k'+x.keySimilarity+'%'))
  }
  const payload={synthetic:true,humanEvidence:false,defaults,seeds,stats,scenes}
  const dest=new URL('./measures.json',import.meta.url)
  if(record)await writeFile(dest,JSON.stringify(payload)+'\n')
  else {
    const before=JSON.parse(await readFile(dest,'utf8'))
    for(const key of Object.keys(payload))assert.ok(JSON.stringify(before[key])===JSON.stringify(payload[key]),
      key+' 与当前构建不符，请先核实是否有规则或来源变更，再用 --record 重新采样')
  }
  return payload
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await study()
