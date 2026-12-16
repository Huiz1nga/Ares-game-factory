import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import * as m from './model.mjs'
import {decisionsFor,fragments,canHint,canClose,forecast} from './fragments.mjs'
const path=name=>new URL(name,import.meta.url)
const read=name=>readFileSync(path(name),'utf8')
const eq=assert.deepEqual
const record=JSON.parse(read('records.json'))
const plans=fragments()
for(const {id,demo,sources} of plans){
  assert(sources.length>=3&&['bells.html','post.html'].includes(demo),id)
  for(const sid of sources)assert(record.candidates.some(r=>r.id===sid),sid)
}
eq(decisionsFor({engine:'unknown'}),[])
eq([5,6,7].map(i=>canHint(i,5)),[false,true,true])
eq([NaN,-1,1.5,'5',Infinity].map(i=>canHint(i,1)),Array(5).fill(false))
const close={scheduled:3,arrived:3,waiting:0,inTransit:0,periodEnded:true}
assert(canClose(close))
for(const c of [{arrived:2},{waiting:1},{inTransit:1},{periodEnded:false}])assert(!canClose({...close,...c}))
const notes={fragments:plans.length,matchedEngineHints:new Set(plans.flatMap(p=>p.engines)).size}
const nights=[],totals={won:0,lost:0,undo:0,openings:0}
const select=(i,j,d=0)=>m.ring(m.ring(m.festival(d),i-1),j-1)
for(let d=0;d<12;d++){
  const s=m.festival(d),first=new Set(),wins=[],ends=new Set()
  eq(s.veil.filter(Boolean).length,2)
  const point=m.clue(s)
  const secrets=s.veil.flatMap((v,k)=>v&&[1,5].includes((k-point+6)%6)?[k]:[])
  eq(secrets.length,1)
  eq(s.need[secrets[0]],2)
  const visible=s.need.map((x,i)=>s.veil[i]?(i===secrets[0]?2:1):x)
  eq(visible,s.need)
  for(let i=0;i<6;i++){
    const a=m.ring(s,i)
    eq(m.ring(a,i),a)
    eq(m.count(a.lit),1+ + (s.need[(i+5)%6]===1)+ +(s.need[(i+1)%6]===1))
    eq(m.ring(s,i),a)
    for(let j=0;j<6;j++){
      const b=m.ring(a,j)
      if(m.has(a.lit,j)){eq(b,a);continue}
      assert(['won','lost'].includes(b.state))
      totals[b.state]++
      eq(m.ring(b,(j+2)%6),b)
      eq(m.back(b),m.reveal(a))
      if(b.state==='won'){
        eq(b.lit,63)
        first.add(i)
        wins.push([i+1,j+1])
        ends.add(m.award(b).split(' ')[0])
        assert(m.award(b).endsWith('即兴章'))
        assert(m.award(m.ring(m.back(b),j)).endsWith('排练章'))
      }else{
        const [p,q]=m.route(b)
        const retry=p===i?m.back(b):m.ring(m.back(m.back(b)),p)
        eq(m.ring(retry,q).state,'won')
        totals.undo++
      }
    }
  }
  eq(ends.size,2);eq(wins.length,3)
  if(d%2===1){
    assert(nights.at(-1).wins.every(([f])=>!first.has(f-1)))
    totals.openings++
  }
  nights.push({night:d+1,clue:point+1,wins})
}
eq(m.count(select(1,2).lit),4)
const manifest=JSON.parse(read('manifest.suggestion.json')).entries
for(let d=0;d<2;d++)eq([[1,3],[2,4]].map(([a,b])=>m.count(select(a,b,d).lit)+' 盏'),manifest[0][d?'changed':'defaults'])
notes.bells={...totals,nights}
const voyage=(s,ms)=>{
  if(s.phase!=='ready')return s
  const press=m.move(m.launch(s),ms/1000),glide=m.letGo(press)
  eq(m.launch(glide),glide)
  eq(glide.boats.length,s.boats.length)
  const next=m.move(glide,2)
  eq(next.x,forecast({position:press.x,speed:press.v,brake:m.drag(press)}))
  return next
}
const play=(ms,day=0,guide=true)=>ms.reduce(voyage,m.ferry(day,guide))
const tests=[[2200,1800,1100,2200],[1800,2200,1100,2200],[200,200],[1800,1800],[2200,1800],[1800,2200,1600],[1800,3000,1600]]
const rows=tests.map(ms=>{
  const a=play(ms),b=play(ms,0,false)
  eq(a,{...b,guide:true})
  return {ms,stops:a.boats.map(o=>o.x),marks:a.boats.map(o=>o.grade),phase:a.phase}
})
eq(rows.map(r=>r.phase),['won','lost','lost','ready','ready','ready','ready'])
eq(rows.slice(3).map(r=>r.stops.at(-1)),[540,622,485,567])
for(let d=0;d<2;d++)eq(rows.slice(3+d*2,5+d*2).map(r=>r.marks.at(-1)+' 戳'),manifest[1][d?'changed':'defaults'])
let steady=0,wins=0,targets=0,frameChecks=0
for(let day=0;day<4;day++){
  for(let t=0;t<=4500;t++){
    steady++
    if(play([t,t,t,t],day).phase==='won')wins++
  }
  // 仅看暴露的预报和泊位，用首次命中橙区 / 绿区中间的时刻放开。
  for(let mask=0;mask<16;mask++){
    let s=m.ferry(day)
    for(let j=0;j<4;j++){
      const b=m.berth(s),double=mask>>j&1
      const goal=double?b.gold+60:(b.gold+b.left)/2
      let hold=m.launch(s)
      while(m.coast(hold)<goal)hold=m.move(hold,1/60)
      s=m.move(m.letGo(hold),2)
      eq(s.boats[j].grade,1+double)
      targets++
    }
    eq(s.phase,mask?'won':'lost')
  }
}
eq(wins,0)
for(const fps of [30,60,120,144])for(const heavy of [true,false])for(const ms of [200,1100,1600,1800,2200,3000]){
  let s=m.launch({...m.ferry(),heavy})
  const goal=voyage({...m.ferry(),heavy},ms)
  const n=Math.floor(ms/1000*fps)
  for(let i=0;i<n;i++)s=m.move(s,1/fps)
  s=m.letGo(m.move(s,ms/1000-n/fps))
  for(let i=0;i<fps*2;i++)s=m.move(s,1/fps)
  eq(s,goal);frameChecks++
}
const base=m.ferry()
for(const [x,v] of [[384.49,0],[384.5,1],[599.49,1],[599.5,2],[720,2],[720.5,0]])eq(m.settle({...base,x}).marks,v)
eq(m.move(base,600),base)
eq(m.cancel(m.move(m.launch(base),2)),base)
eq(m.toggle(m.toggle(base)),base)
eq(m.toggle(m.launch(base)),m.launch(base))
eq(forecast({position:5,speed:1,brake:0}),null)
notes.post={rows,constantTrials:steady,constantWins:wins,targetChecks:targets,frameChecks}
const index=read('index.html')
for(const f of record.candidates){
  assert(index.includes('id="ref-'+f.id+'"')&&index.includes(f.version))
  for(const url of [f.license.evidence.url,...f.files.flatMap(v=>v.links)])assert(index.includes('href="'+url+'"'),url)
}
for(const match of index.matchAll(/href="#([^"]+)"/g))assert(index.includes('id="'+match[1]+'"'),match[1])
for(const k of record.xPosts)assert(index.includes('href="'+k.url+'"'))
eq((index.match(/<details id="ref-/g)||[]).length,35)
notes.indexSources=record.candidates.length
notes.pages={}
for(const entry of manifest){
  const name=entry.singleFile.split('/').pop(),html=read(name)
  assert(index.includes('href="'+name+'"'))
  assert(!/\b(?:fetch|eval|XMLHttpRequest|import|WebSocket|localStorage|sessionStorage)\b|https?:|<script src=|<iframe/i.test(html))
  assert(html.includes("default-src 'none'"))
  notes.pages[name]=createHash('sha256').update(html).digest('hex')
}
writeFileSync(path('verification.json'),JSON.stringify(notes,null,2)+'\n')
console.log(JSON.stringify({bells:totals,constantTrials:steady,constantWins:wins,targets,frameChecks,fragments:plans.length,engines:notes.matchedEngineHints}))
