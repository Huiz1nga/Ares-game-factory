// 合成手动操作。只通过公开控件定位与确认，不导入回放器或样本。
import assert from 'node:assert/strict'
import {createScene as workshop} from '../../../forge/workshop/index.mjs'
import {createScene as settle} from '../../../forge/settle/index.mjs'
import {createScene as story} from '../../../forge/story/index.mjs'
import {createGestures} from '../../../../studio/forge/gestures/index.mjs'
import {wrapGuest} from '../index.mjs'
export const scenes={workshop,settle,story}
export const kinds=Object.keys(scenes)
export function config(engine,params={}){
  return {engine,pattern:engine==='workshop'?'pulse':'sweep',seed:73,world:'ink',difficulty:'normal',
    feel:'flow',target:5,challenge:'guest',...params}
}
export const make=c=>wrapGuest(scenes[c.engine])(c)
export const keys=['left','right','up','down','action']
export const pad=m=>Object.fromEntries(keys.map((key,i)=>[key,!!(m&1<<i)]))
export const dt=1/60
export function replay(scene,runs){
  for(const [m,n] of runs){
    const x=pad(m)
    for(let i=0;i<n;i++)scene.step(dt,x)
  }
  return scene.snapshot()
}
function layout(s,late){
  const x=i=>i%s.cols,y=i=>Math.floor(i/s.cols)
  const near=(a,b)=>Math.abs(x(a)-x(b))+Math.abs(y(a)-y(b))===1
  const empty=s.tiles.flatMap((k,i)=>k==='empty'?[i]:[])
  const homes=Math.ceil(s.target/2)
  function* choose(items,n,at=0){
    if(!n){yield [];return}
    for(let j=at;j<=items.length-n;j++)for(const rest of choose(items,n-1,j+1))yield [items[j],...rest]
  }
  for(let total=2;total<=5;total++)for(let n=1;n<=Math.min(2,total-1);n++){
    if(total-n>3)continue
    for(const a of choose(empty,n)){
      const wet=empty.filter(i=>!a.includes(i)&&a.some(j=>near(i,j)))
      if(wet.length<homes)continue
      const land=empty.filter(i=>!a.includes(i)&&wet.some(j=>near(i,j)))
      for(const b of choose(land,total-n)){
        const houses=wet.filter(i=>!b.includes(i)&&b.some(j=>near(i,j))).slice(0,homes)
        if(houses.length<homes)continue
        const sites=(cells,kind)=>cells.map(id=>[id,kind])
        const water=sites(a,'water'),parks=sites(b,'park'),residents=sites(houses,'home')
        return late?[...water,...residents,...parks]:[...water,...parks,...residents]
      }
    }
  }
  throw Error('找不到有水和公园的空地')
}
export function controls(c,a,{gap=16,inspect=()=>{}}={}){
  const gestures=createGestures(c)
  assert.ok(gestures)
  const runs=[],taps=[]
  let ticks=0
  const read=()=>a.snapshot()
  function step(input={}){
    if(++ticks>16000)throw Error('按键超时')
    const mask=keys.reduce((m,k,i)=>input[k]?m|1<<i:m,0)
    if(runs.at(-1)?.[0]===mask)runs.at(-1)[1]++
    else runs.push([mask,1])
    a.step(dt,input)
  }
  function wait(n){
    for(let j=0;j<n&&read().status==='playing';j++)step()
  }
  function tap(x,y){
    const before=read()
    if(before.status!=='playing')return
    assert.ok(gestures.tap(x,y,before),'触点未接收 '+[x,y,before.hint])
    const begin=ticks
    while(gestures.pending()&&read().status==='playing')step(gestures.step(read())||{})
    while(read().confirming)step()
    wait(Math.max(1,gap-(ticks-begin)))
    const s=read()
    taps.push([x,y,ticks-begin])
    inspect(s,before)
  }
  const card=i=>tap(i?713:247,474)
  const station=i=>tap([130,362,598,830][i],394)
  const cell=i=>{
    const col=i%5,row=Math.floor(i/5)
    tap(338+(col-2)*(108+row*7),189+row*104+row*row*3)
  }
  const tool=kind=>{
    const s=read(),i=s.options.indexOf(kind)
    assert.notEqual(i,-1)
    tap(815,212+(s.options.length===4?61:81)*(i+.5))
  }
  return {runs,taps,step,wait,tap,cell,tool,card,station,read}
}
export function exercise(c,{mistake=false,wait=0,gap=16,inspect}={}){
  const a=make(c),p=controls(c,a,{gap,inspect})
  p.wait(wait)
  if(c.engine==='settle'){
    for(const [id,kind] of layout(p.read(),mistake)){
      if(p.read().status!=='playing')break
      p.cell(id)
      if(p.read().status==='playing')p.tool(kind)
    }
  }else if(c.engine==='workshop'){
    while(p.read().status==='playing'){
      const s=p.read()
      if(s.goods)p.station(2)
      else if(!mistake&&s.upgrade.available)p.station(3)
      else if(s.raw>=s.recipe*Math.min(s.batch,s.target-s.score))p.station(1)
      else if(!s.available[0])p.wait(1)
      else p.station(0)
    }
  }else{
    while(p.read().status==='playing'){
      const s=p.read()
      const weight=o=>{
        const a=s.stock.fox+o.delta.fox,b=s.stock.owl+o.delta.owl,fuel=s.stock.oil+o.delta.oil
        return mistake?-fuel:(o.warning?-100:0)+8*Math.min(a,b,fuel+1)+Math.min(a,b)+Math.min(fuel,2)
      }
      const [first]=s.options.map((o,i)=>({i,rank:weight(o),ok:o.consequence.allowed}))
        .filter(e=>e.ok).sort((a,b)=>b.rank-a.rank)
      p.card(first.i);p.card(1)
    }
  }
  return {scene:a,runs:p.runs,taps:p.taps,end:p.read()}
}
