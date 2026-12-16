// Test-only. Two normal routes from the same start, no private runtime reads.
// Each returned tape = [frame count, pressed button] pairs at 60 Hz.
import assert from 'node:assert/strict'
import {createScene as deck} from '../../../production/forge/deck/index.mjs'
import {createScene as tactics} from '../../../production/forge/tactics/index.mjs'
import {createScene as dispatch} from '../../../production/forge/dispatch/index.mjs'
import {createScene as quest} from '../../../production/forge/quest/index.mjs'
const factories={deck,tactics,dispatch,quest}
function run(config){
 const scene=factories[config.engine](config),tape=[]
 const now=()=>scene.snapshot()
 function step(button='',ticks=1){
   if(ticks<1)return
   const input=button?{[button]:true}:{}
   tape.push([ticks,button])
   for(let i=0;i<ticks;i++)scene.step(1/60,input)
 }
 function tap(button,frames=2){step(button);step('',frames-1)}
 return {now,tape,tap,step}
}
function playToDraft(p){
 for(let i=0;i<24&&p.now().phase==='play';i++){
   const s=p.now()
   const ranked=s.hand.map((v,i)=>({i,value:v.preview.light*10+v.preview.gain}))
     .filter(x=>x.i!==s.resting).sort((a,b)=>b.value-a.value)
   const delta=(ranked[0].i-s.selected+3)%3
   if(delta)p.tap(delta===1?'right':'left',s.travel+2)
   p.tap('action')
 }
 assert.equal(p.now().phase,'draft')
}
function cards(a,b){
 for(const p of [a,b])playToDraft(p)
 assert.deepEqual(a.now(),b.now())
 const s=a.now(),old=s.offers[s.selected].replace.id
 a.tap('up');b.tap('down')
 for(const p of [a,b])p.tap('action')
 const report=p=>{
   const v=p.now(),present=[...v.hand,...v.drawPile,...v.discard].some(x=>x.id===old)
   return {phase:v.phase,deckSize:v.deckSize,swaps:v.swaps,additions:v.additions,retainsOld:present}
 }
 const x=report(a),y=report(b)
 assert.equal(x.swaps,1);assert.equal(y.additions,1)
 assert.equal(x.retainsOld,false);assert.equal(y.retainsOld,true)
 assert.equal(x.deckSize+1,y.deckSize)
 return [x,y]
}
function send(a,b){
 for(const p of [a,b])p.tap('action')
 a.tap('left',20);b.step('',20)
 for(const p of [a,b]){
   p.tap('action')
   p.step('',420)
 }
 const count=p=>{
   const s=p.now()
   assert.equal(s.dispatches,2)
   return {stock:s.stock,order:s.order,enough:s.stock.every((n,i)=>n>=s.order[i])}
 }
 const x=count(a),y=count(b)
 assert.ok(x.enough&&!y.enough)
 return [x,y]
}
function recruit(a,b){
 a.tap('left');b.tap('right')
 const result=p=>{
   p.tap('action')
   const s=p.now()
   assert.equal(s.phase,'run')
   const {jump,restore,capacity}=s.skills
   return {jump,restore,capacity}
 }
 const x=result(a),y=result(b)
 assert.notDeepEqual(x,y)
 return [x,y]
}
function lights(a,b){
 // Navigate the public grid using the game's interception preview.
 const {cols,legal}=b.now()
 for(const cell of legal){
   const x=cell%cols,y=Math.floor(cell/cols)
   let dx=x-b.now().cursor%cols,dy=y-Math.floor(b.now().cursor/cols)
   for(let n=0;n<Math.abs(dx);n++)b.tap(dx>0?'right':'left')
   for(let n=0;n<Math.abs(dy);n++)b.tap(dy>0?'down':'up')
   if(b.now().preview===0)break
 }
 a.step('',b.now().tick)
 assert.ok(a.now().preview>0&&b.now().preview===0)
 function place(p){
   const {preview,cursor}=p.now()
   p.tap('action')
   const {score,turn,last}=p.now()
   assert.equal(turn,1)
   assert.equal(last.kind,'light')
   assert.equal(preview,score)
   return {cursor,preview,score}
 }
 const x=place(a),y=place(b)
 assert.ok(x.score>y.score)
 return [x,y]
}
const demonstrations={
 'deck.switch':cards,'dispatch.switch':send,'quest.switch':recruit,'tactics.pulse':lights
}
export function demonstrate(config){
 const key=config.engine+'.'+config.pattern
 const a=run(config),b=run(config)
 assert.deepEqual(a.now(),b.now())
 const [x,y]=demonstrations[key](a,b)
 const length=p=>p.tape.reduce((t,[n])=>n+t,0)
 assert.equal(length(a),length(b))
 for(const p of [a,b]){
   const repeat=run(config)
   for(const [n,btn] of p.tape)repeat.step(btn,n)
   assert.deepEqual(repeat.now(),p.now())
 }
 const idle=run(config)
 idle.step('',length(a))
 assert.equal(idle.now().score,0)
 return {key,config,frames:length(a),a:x,b:y,left:a.tape,right:b.tape,idleScore:0}
}


// What would the former first tile have done with the exact same tape?
// The original preview remains playable and may have its own trade-offs.
export function priorWithInputs(oldConfig,tape){
 const p=run(oldConfig)
 for(const [n,key] of tape)p.step(key,n)
 const s=p.now()
 if(oldConfig.engine==='deck')return {phase:s.phase,score:s.score,plays:s.plays,swaps:s.swaps,additions:s.additions,deckSize:s.deckSize}
 if(oldConfig.engine==='tactics')return {turn:s.turn,score:s.score,commit:s.last?.kind??null,territory:s.land.length,lamps:s.lamps.length}
 return {status:s.status,score:s.score}
}
