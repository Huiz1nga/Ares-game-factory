// Reproducible observation scripts, never used by the planner. No scene-state injection.
import {createPairTrial} from './trial.mjs'
import {overlapFor} from './index.mjs'
import {createScene as plainShop} from '../../production/forge/workshop/index.mjs'
import {createScene as plainCity} from '../../production/forge/settle/index.mjs'

export const pairs={reinvest:['workshop.switch','idle.switch'],neighbor:['settle.sweep','collect.sweep'],bridge:['logic.switch','relay.sweep']}
export const defaults={world:'alpine',difficulty:'normal',target:5,feel:'flow',seed:128}
export function trial(id,options={},plain=false){
 const [first,second]=pairs[id],p=overlapFor(first,second).proposal
 const [engine,pattern]=p.owner.split('.')
 const config={...defaults,...options,engine,pattern}
 if(plain&&id!=='bridge')return (id==='reinvest'?plainShop:plainCity)(config)
 return createPairTrial(first,second,config,{owner:p.owner,accept:id,acceptLimits:true,allowCandidate:true})
}
// Every letter has exactly the same duration. A single rising edge is followed by 23 empty ticks.
const keys={L:'left',R:'right',U:'up',D:'down',A:'action','.':null}
export function send(scene,tape){
 for(const letter of tape){
   if(!Object.hasOwn(keys,letter))throw Error('未知键')
   const key=keys[letter]
   scene.step(1/60,key?{[key]:true}:{})
   for(let rest=1;rest<24;rest++)scene.step(1/60,{})
 }
 return scene.snapshot()
}
export function inspect(id,s){
 const {status,score}=s
 if(id==='reinvest')return {status,score,station:s.station,quoted:s.order.listed,cash:s.coins,raw:s.raw,stock:s.goods,
   upgrade:s.upgrade.price,level:s.level,baseEligible:s.available[3],balance:s.aftermath?.balance??null,blocked:s.aftermath?.blocked??0}
 if(id==='neighbor')return {status,score,layout:s.tiles.join(','),people:s.population,money:s.money,cursor:s.cursor,
   limit:s.budget?.limit??null,spent:s.budget?.spent??null,original:s.goal?.baseStatus??status}
 return {status,score,active:s.active,positions:s.actors.map(a=>a.col),plates:s.plates,gates:s.gates,
    open:s.open,latched:s.latched,bumps:s.bumps,steps:s.steps,energy:s.energy}
}
const collect=(id,options)=>{
 const scene=trial(id,options)
 let tape=''
 return {read:()=>scene.snapshot(),input(k){tape+=k;return send(scene,k)},take(){const saved=tape;tape='';return saved}}
}
function recordShop(options,high){
 const p=collect('reinvest',options)
 // Two sales at the low price cover a second restock even for the costliest supplier.
 // Compare at the next willing customer. Find the occasion in the public order, never by seed.
 p.input('ARARDA') // buy, bake, sell
 p.input('LARDA') // bake, sell
 p.input('RRARA') // restock and bake
 if(p.read().order.budget<7)p.input('RDALA') // one more sale, then bake
 p.input('R'+(high?'U':'D')+'AR')
 if(!p.read().available[3]||p.read().level!==0||p.read().rejected)throw Error('两边原局条件没有同时满足')
 const prior=p.take()
 p.input('A')
 const common=p.take()
 for(let round=0;round<20&&p.read().status==='playing';round++){
   const s=p.read()
   const aim=s.goods?2:s.raw?1:0
   const delta=(aim-s.selected+4)%4
   p.input((delta===3?'L':'R'.repeat(delta))+(aim===2?'D':'')+'A')
 }
 return {prior,common,finish:p.take()}
}
// Search for a real water centre and two diagonal parks that cover three neighbouring homes.
// The plan is derived from the visible rocks. If the geometry does not fit, fail explicitly.
function patternFor(s){
 const row=i=>Math.floor(i/s.cols)
 const dist=(a,b)=>Math.abs(a%s.cols-b%s.cols)+Math.abs(row(a)-row(b))
 const ids=s.tiles.flatMap((v,i)=>v==='empty'?[i]:[])
 for(const water of ids){
  const homes=ids.filter(i=>dist(i,water)===1)
  const parks=ids.filter(i=>dist(i,water)===2)
  for(const first of parks)for(const next of parks){
   const one=homes.find(i=>dist(i,first)===1&&dist(i,next)!==1)
   const both=homes.find(i=>dist(i,first)===1&&dist(i,next)===1)
   const other=homes.find(i=>dist(i,first)!==1&&dist(i,next)===1)
   if([one,both,other].every(Number.isInteger))return {water,first,next,one,both,other}
  }
 }
 throw Error('地形不满足本次同布局对照')
}
function recordTown(options,late){
 const p=collect('neighbor',options)
 const {water,first,next,one,both,other}=patternFor(p.read())
 function build(id,name){
   const s=p.read(),cols=s.cols
   const dx=id%cols-s.cursor%cols,dy=Math.floor(id/cols)-Math.floor(s.cursor/cols)
   const menu=p.input((dx<0?'L':'R').repeat(Math.abs(dx))+(dy<0?'U':'D').repeat(Math.abs(dy))+'A')
   if(menu.mode!=='choose'||menu.cursor!==id)throw Error('工地不可用')
   const turn=(menu.options.indexOf(name)-menu.tool+3)%3
   const after=p.input((turn===1?'D':turn===2?'U':'')+'A')
   if(after.tiles[id]!==name)throw Error('未建成 '+name)
 }
 if(late){build(one,'home');build(first,'park')}
 else{build(first,'park');build(one,'home')}
 // Return to the same water tower before both timelines use the exact same keys.
 build(water,'water')
 const prior=p.take()
 build(next,'park')
 build(both,'home')
 build(other,'home')
 return {prior,common:p.take(),finish:'',plan:{water,first,next,one,both,other}}
}
function recordBridge(options,short){
 const p=collect('bridge',options)
 const initial=p.read(),leader=initial.leader,other=1-leader
 const dir=initial.direction===1?'R':'L'
 const steps=Math.abs(initial.plates[leader]-initial.start)
 const toGate=Math.abs(initial.gates[other]-initial.start)
 p.input(dir.repeat(steps-1)+(short?'.':dir))
 const prior=p.take()
 p.input('A'+dir.repeat(toGate))
 const common=p.take()
 if(short)p.input('A'+dir+'A'+dir) // correct the missed plate and retry the same gate
 const move=(id,col)=>{
   const s=p.read()
   const dx=col-s.actors[id].col
   p.input((s.active===id?'':'A')+(dx<0?'L':'R').repeat(Math.abs(dx)))
 }
 const close=()=>{
   const s=p.read(),a=s.leader,b=1-a
   move(b,s.plates[b]);move(a,s.finish);move(b,s.finish)
   p.input('..')
 }
 close()
 for(let count=1;count<initial.target&&p.read().status==='playing';count++){
   const s=p.read()
   move(s.leader,s.plates[s.leader]);close()
 }
 return {prior,common,finish:p.take()}
}
export function replay(id,options,tape,plain=false){
 const scene=trial(id,options,plain)
 const run=()=>{
   const snap=()=>inspect(id,scene.snapshot())
   send(scene,tape.prior)
   const before=snap()
   const middle=[]
   for(const key of tape.common){
      const s=send(scene,key)
      if(id==='neighbor'&&key==='A'&&s.mode==='map')middle.push(inspect(id,s))
   }
   const after=snap()
   send(scene,tape.finish)
   return {before,middle,after,final:snap()}
 }
 const x=run()
 scene.reset()
 if(JSON.stringify(run())!==JSON.stringify(x))throw Error('重开后按键结果不一致')
 return x
}
export function observe(id,options=defaults){
 const make={reinvest:recordShop,neighbor:recordTown,bridge:recordBridge}[id]
 if((options.target??defaults.target)!==5)throw Error('对照脚本仅核验目标 5。')
 const a=make(options,false),b=make(options,true)
 const width=Math.max(a.prior.length,b.prior.length)
 for(const x of [a,b])x.prior=x.prior.padStart(width,'.')
 if(a.common!==b.common||!a.common)throw Error('不是相同输入')
 const branch=tape=>({tape,variant:replay(id,options,tape),
    ...(id==='bridge'?{}:{ordinary:replay(id,options,tape,true)})})
 return {id,options:{...defaults,...options},millisecondsPerKey:400,a:branch(a),b:branch(b)}
}
