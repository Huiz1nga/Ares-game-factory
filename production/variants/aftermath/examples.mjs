import {wrapAftermath} from './index.mjs'
import {play,keys,replay} from './play.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'

export const branches=['deck.sweep','deck.switch','deck.pulse','workshop.switch','tactics.sweep','expedition.sweep']
export const factory=async engine=>(await import('../../forge/'+engine+'/index.mjs')).createScene
export const configFor=(key,seed=1)=>{
 const [engine,pattern]=key.split('.')
 return {engine,pattern,seed,world:'ink',difficulty:'easy',feel:'flow',target:5,challenge:'aftermath'}
}
const say={
  deck:['先回收红牌','先打出红牌','再出绿牌，回到原来的位置打出新红牌。','两边能量都够。右边没有储备，只能先出低费牌或回收。'],
  workshop:['第一单让利卖 4 币','第一单卖 7 币','移动到添炉位置，确认添炉。','两边都有钱和余料。高价成交赚得多，下一手却添不了炉。'],
  tactics:['先往旁边铺一格','直接摘第一朵花','挪到相邻的第二朵花，确认摘花。','两格花都够得着。右边要另铺一格或等一回合，红藤也会趁机生长。'],
  expedition:['带回浅贝攒一格','直接取深贝','从船边游向另一侧的深贝，确认采集。','右边先入账两珠，但还要回去交浅贝或绕去气泉，氧气继续消耗。']
}
const pack=a=>a.reduce((out,x)=>{
 if(out.at(-1)?.[0]===x)out.at(-1)[1]++
 else out.push([x,1])
 return out
},[])
function evidence(s){
 const {balance,blocked,spent,last}=s.aftermath||{}
 return {balance,spent,blocked,delta:last?.delta,score:s.score,
  plays:s.plays,energy:s.energy,phase:s.phase,coins:s.coins,level:s.level,raw:s.raw,
  turn:s.turn,buds:s.buds?.length,load:s.load,air:s.air==null?undefined:+s.air.toFixed(2),near:s.near}
}
// Find a reproducible fixture by state, not by game identity. Both plain scenes must
// be able to perform the common action before this is counted as a contrast.
export async function sampleSeed(){
 const scenes=await Promise.all(['deck.sweep','workshop.switch','tactics.sweep'].map(async k=>{
   const build=await factory(k.split('.')[0])
   return n=>build(configFor(k,n)).snapshot()
 }))
 for(let seed=1;seed<=9999;seed++){
   const [d,w,t]=scenes.map(fn=>fn(seed))
   if(w.restock===3&&w.order.budget===7&&d.drawPile[0].cost===3&&t.buds.slice(1).some(x=>Math.abs(x-t.buds[0])===t.cols))return seed
 }
 throw Error('no comparable fixture')
}
export function fork(create,config){
 const {engine}=config,build=wrapAftermath(create)
 const {challenge,...plain}=config
 const start=build(config).snapshot()
 const a=[],b=[],common=[]
 const tap=(t,m)=>t.push(m,0)
 const choose=(t,dir)=>{tap(t,dir);for(let j=0;j<12;j++)t.push(0)}
 const go=(t,from,to)=>{
   const dx=to%start.cols-from%start.cols,dy=Math.floor(to/start.cols)-Math.floor(from/start.cols)
   for(let i=0;i<Math.abs(dx);i++)tap(t,dx>0?2:1)
   for(let i=0;i<Math.abs(dy);i++)tap(t,dy>0?8:4)
 }
 switch(engine){
  case 'deck':{
   const at=start.hand.findIndex(c=>c.cost===2)
   for(const t of [a,b]){
    choose(t,(at-start.selected+3)%3===1?2:1)
    tap(t,t===a?24:20)
   }
   choose(common,(at-start.selected+3)%3===1?1:2)
   tap(common,20)
   choose(common,(at-start.selected+3)%3===1?2:1)
   tap(common,20)
   break
  }
  case 'workshop':
   for(const t of [a,b]){
    tap(t,16);choose(t,2);tap(t,16);choose(t,2)
    tap(t,t===a?24:20)
   }
   choose(common,2);tap(common,16)
   break
  case 'tactics':{
   const [first]=start.buds,second=start.buds.find(i=>Math.abs(i-first)===start.cols)
   const beside=start.home+Math.sign(second-first)*start.cols
   go(a,first,beside);tap(a,16);go(a,beside,first)
   tap(a,16);tap(b,16)
   go(common,first,second);tap(common,16)
   break
  }
  case 'expedition':{
   for(const t of [a,b]){
    const v=build(config),id=t===a?0:3
    const steer=(u,x,y,stop)=>{
     for(let i=0;i<200;i++){
      const s=v.snapshot()
      if(stop(s))return
      const dx=x-s.x,dy=y-s.y,m=(Math.abs(dx)<12?0:dx>0?2:1)|(Math.abs(dy)<12?0:dy>0?8:4)
      u.push(m);v.step(1/60,keys(m))
     }
     throw Error('did not arrive')
    }
    const p=start.sites[id]
    steer(t,p.x,p.y,s=>s.near===id&&Math.hypot(p.x-s.x,p.y-s.y)<35)
    t.push(16);v.step(1/60,keys(16))
    steer(t,start.home.x,start.home.y,s=>Math.hypot(start.home.x-s.x,start.home.y-s.y)<16)
    for(let i=0;i<65;i++){t.push(0);v.step(1/60,keys(0))}
    assert.equal(v.snapshot().returns,1)
    if(t===b){
      const q=start.sites[7]
      steer(common,q.x,q.y,s=>s.near===7&&Math.hypot(q.x-s.x,q.y-s.y)<26)
      tap(common,16)
    }
   }
   break
  }
 }
 // Neither prefix is extended with a different move after this point.
 // Idling in the camp or before acting keeps both panels synchronized.
 const n=Math.max(a.length,b.length)
 for(const t of [a,b])while(t.length<n)t.push(0)
 const forward=(pre,enabled,tail=common)=>replay(enabled?build:create,enabled?config:plain,pack([...pre,...tail]))
 const progress=s=>s.plays??s.level??s.turn??s.cargo.length
 const paths=[a,b].map((t,i)=>{
    const before=forward(t,true,common.slice(0,-2))
    const end=forward(t,true),base=forward(t,false)
    assert.equal(before.aftermath.blocked,0)
    assert.equal(end.aftermath.blocked,i)
    assert.equal(progress(base),progress(before)+1,engine+' base action')
    assert.equal(progress(end),progress(before)+1-i,engine+' reserved action')
    assert.equal(end.status,'playing')
    return {prior:pack(t),before:evidence(before),after:evidence(end),plain:evidence(base)}
 })
 return {captions:say[engine],prefixFrames:n,common:pack(common),paths}
}
export async function samples(){
 const seed=await sampleSeed(),out=[]
 for(const key of branches){
   const base=configFor(key,seed),create=await factory(base.engine)
   const config={...base,difficulty:'normal',target:7}
   const traces=['save','spend','overdraw'].map(style=>{
     const {tape,state,tick,events}=play(wrapAftermath(create),config,style)
     assert.deepEqual(replay(wrapAftermath(create),config,tape),state)
     const {challenge,...ordinary}=config
     const other=replay(create,ordinary,tape)
     if(style==='overdraw'){
       assert.ok(state.aftermath.blocked,key)
       assert.notDeepEqual(evidence(other),evidence({...state,aftermath:undefined}),key)
     }else assert.equal(state.status,'won',key)
     return {style,tick,tape,status:state.status,result:evidence(state),ordinary:evidence(other),events}
   })
   out.push({key,config,sourceHash:createHash('sha256').update(readFileSync(new URL('../../forge/'+config.engine+'/index.mjs',import.meta.url))).digest('hex'),traces,example:{config:base,...fork(create,base)}})
 }
 return out
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const result=await samples()
 const file=new URL('replays.json',import.meta.url)
 const txt=JSON.stringify(result,null,1)+'\n'
 if(process.argv.includes('--save'))writeFileSync(file,txt,{flag:'wx'})
 else assert.equal(readFileSync(file,'utf8'),txt,'公开组件或回放发生变化，保留旧证据')
 for(const r of result)console.log(r.key,r.config.seed,...r.traces.map(t=>t.style+' '+t.status+' '+t.tick+'f ('+t.result.blocked+')'))
}
