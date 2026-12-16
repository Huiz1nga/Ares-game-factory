import {tapes} from './takes.mjs'
import {clockRate,advanceClock,edgeBuffer} from '../../../studio/forge/runtime.mjs'
import {facts} from './facts.mjs'

const names={l:'left',r:'right',u:'up',d:'down',a:'action'}
const buttons=Object.values(names)
const equal=(x,y)=>JSON.stringify(x)===JSON.stringify(y)
const signature=c=>JSON.stringify(Object.entries(c||{}).sort(([a],[b])=>a<b?-1:a>b?1:0))

// Strictly recorded demonstrations. Never silently apply a seed-specific trajectory
// to another layout. UI annotations remain separate from the controls.
export function decisionClip(config){
 const t=tapes.find(t=>signature(config)===signature(t.config))
 if(!t)return null
 const out=JSON.parse(JSON.stringify(t))
 out.keys=(i,frame)=>{
   if(!Number.isInteger(frame)||frame<0||frame>=t.frames||![0,1].includes(i))return {}
   const mask=t.commands[i].find(([at,n])=>frame>=at&&frame<at+n)?.[2]||''
   return Object.fromEntries(Object.entries(names).map(([k,name])=>[name,mask.includes(k)]))
 }
 return out
}
export function availableClips(){
 return tapes.map(({config,kind,game,key,question})=>({config:JSON.parse(JSON.stringify(config)),kind,game,key,question}))
}
const buildings={tree:'树木',pond:'池塘',water:'水塔',power:'风塔',mill:'工坊',mine:'矿场',home:'住宅',park:'公园'}
const delta=(a,b)=>b.filter((v,i)=>!equal(v,a[i])).length
export function resultLine(c,s,base){
 const k=s.score, score=k+' 分'
 switch(c.engine){
 case 'drive':return s.status==='lost'?'驶离道路 · '+score:'通过 '+k+' 道门'
 case 'jump':return s.status==='lost'?'掉下平台':'摘星 '+k+' · 落台 '+s.landings+' 次'
 case 'fly':return '穿过 '+k+' 环 · 漏掉 '+s.misses+' 环'
 case 'traverse':return '补给 '+s.visited+' 次 · 余油 '+s.fuel.toFixed(1)
 case 'survive':return '护盾 '+s.shield+' · 提速 '+s.wind+' · 生命 '+s.hp
 case 'circuit':return '改动 '+delta(base.tiles.map(x=>x.ports),s.tiles.map(x=>x.ports))+' 格 · 用了 '+s.moves+' 步'
 case 'story':{
   const t=s.committed||s.stock
   return '油 '+t.oil+' · 绳 '+t.rope+' · 柚 '+t.fox+' · 砚 '+t.owl
 }
 case 'workshop':return s.rawName+' '+s.raw+' · '+s.goodName+' '+s.goods
 case 'tactics':return score+' · '+(c.pattern==='sweep'?s.land.length+' 格领地':c.pattern==='switch'?'已拦 '+k+' 次':s.lamps.length+' 盏灯')
 case 'deck':return '能量 '+s.energy+' · 灯光 '+s.light
 case 'collect':return score+' · 剩 '+s.hp+' 颗心'
 case 'duel':return score+' · 剩 '+s.hp+' 颗心'
 case 'pulse':return '命中 '+s.hits+' · 失误 '+s.misses
 case 'stealth':return '剩 '+s.lives+' 颗心'+(s.pads.length?' · 盖印 '+s.pads.filter(v=>v.marked).length:'')
 case 'quest':return s.phase!=='run'?'等待出发':c.pattern==='pulse'?'经验 '+s.experience+' · 体力 '+s.stamina:c.pattern==='sweep'?'目标 '+s.mission.stars+' 星 '+s.mission.fruit+' 果':s.active.at(-1).trait+' · 体力 '+s.stamina
 case 'idle':return c.pattern==='pulse'?'爆发 '+s.bursts+' 次 · 蓄力 '+s.charge:'矿场 '+s.quarry+' · 炉 '+s.furnace+' · 矿石 '+s.ore
 case 'sport':return score+' · 剩 '+s.hp+' 颗心'
 case 'merge':return c.pattern==='switch'?'合并用步 '+s.moves+' · 改动 '+delta(base.board,s.board)+' 格':'消去 '+s.cleared+' 枚 · '+score
 case 'settle':return (buildings[s.tiles.find((x,i)=>x!==base.tiles[i])]||'未建')+' · 剩余 '+s.money
 case 'logic':return c.pattern==='sweep'?'推离原位 '+delta(base.boxes,s.boxes)+' 箱':'点亮 '+s.lit.length+' 处 · '+score
 case 'dispatch':return c.pattern==='switch'?'果 '+s.lanes[0].stock+' · 纸 '+s.lanes[1].stock:score+' · 误单 '+s.misses+' · 剩 '+s.lives+' 颗心'
 case 'construct':return '已铺 '+s.built.length+' 格 · 余料 '+s.stock
 case 'expedition':return '已装 '+s.load+' 格 · 携带 '+s.cargo.length+' 枚'
 case 'deduce':return '已核对 '+s.proof.filter(x=>x>=0).length+' 条 · 余 '+s.lives+' 心'
 case 'aim':return '拍到 '+k+' 次 · 拍空 '+s.misses+' 次'
 }
 return score
}

// create(config) must construct a NEW scene per lane. Call step() at 60 Hz.
// Seeking recreates local scenes only, never the author's current game.
export function createPair(config,create){
 const clip=decisionClip(config)
 if(!clip)return null
 let n=0,lanes
 function reset(){
   n=0
   lanes=[0,1].map(i=>{
     const scene=create(clip.config)
     const base=scene.snapshot()
     return {scene,base,frame:0,buffer:edgeBuffer(),debt:0,award:0,s:base,held:{}}
   })
 }
 reset()
 function step(){
   if(n>=clip.frames)return false
   lanes.forEach((o,i)=>{
     const k=clip.keys(i,n)
     o.held=k
     if(o.s.status!=='playing')return
     const mask=buttons.reduce((acc,b,j)=>acc|(k[b]?1<<j:0),0)
     o.buffer.push(mask)
     const rate=clockRate(clip.config,!!mask,o.award)
     o.award=Math.max(0,o.award-1000/60)
     o.debt=advanceClock(o.debt,rate/60,dt=>{
       const bits=o.buffer.take()
       o.scene.step(dt,Object.fromEntries(buttons.map((b,j)=>[b,!!(bits&1<<j)])))
     })
     const s=o.scene.snapshot()
     if(s.score>o.s.score)o.award=124
     o.s=s
   })
   n++
   return true
 }
 function snapshot(){
   return lanes.map(o=>({pressed:{...o.held},line:resultLine(clip.config,o.s,o.base),
     state:facts(clip.config,o.s),hint:o.s.hint}))
 }
 function seek(t){
   if(!Number.isInteger(t)||t<0||t>clip.frames)throw RangeError('帧不在片段内')
   if(t<n)reset()
   while(n<t)step()
   return snapshot()
 }
 return {clip,step,snapshot,seek,reset,draw:(a,b)=>lanes.forEach((o,i)=>o.scene.draw(i?b:a)),get frame(){return n}}
}

