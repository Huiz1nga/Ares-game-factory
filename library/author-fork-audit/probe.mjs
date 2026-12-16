import assert from 'node:assert/strict'
import {decisionFor} from '../../studio/forge/decision.mjs'
import {controlScheme} from '../../studio/forge/runtime.mjs'
const setup=(engine,pattern)=>({engine,pattern,feel:'snap',world:'ink',difficulty:'normal',seed:37,target:5})
const frame=(scene,k)=>scene.step(1/60,{left:false,right:false,up:false,down:false,action:false,...k&&{[k]:true}})
const rest=(scene,n)=>{for(let t=0;t<n;t++)frame(scene)}
const tap=(scene,k)=>{frame(scene,k);rest(scene,8)}
const file=engine=>'../../production/forge/'+engine+'/index.mjs'
async function play(engine,pattern){
 const {createScene}=await import(file(engine))
 return createScene(setup(engine,pattern))
}
async function deck(pattern,order){
 const scene=await play('deck',pattern)
 for(const kind of order){
  const {hand,selected}=scene.snapshot()
  const i=hand.findIndex(c=>c.kind===kind)
  assert.ok(i>=0)
  for(let j=0;j<Math.abs(i-selected);j++)tap(scene,i>selected?'right':'left')
  assert.equal(scene.snapshot().hand[scene.snapshot().selected].kind,kind)
  tap(scene,'action')
 }
 const {plays,bonus,generated,chain,score,energy}=scene.snapshot()
 return {plays,bonus,generated,chain,score,energy}
}
async function logic(direction){
 const scene=await play('logic','switch')
 const before=scene.snapshot()
 for(const k of ['left','left','down',direction])tap(scene,k)
 const {closed,lit,score,player}=scene.snapshot()
 return {startBridge:before.closed,closed,lit,score,player}
}
async function idle(station){
 const scene=await play('idle','switch')
 rest(scene,600)
 for(let j=0;j<station;j++)tap(scene,'right')
 rest(scene,(3-station)*9)
 const {coins,crystals}=scene.snapshot()
 assert.equal(scene.snapshot().selected,station)
 tap(scene,'action')
 const s=scene.snapshot()
 return {coins,crystals,afterCoins:s.coins,afterCrystals:s.crystals,score:s.score,sold:s.sold}
}
async function compare(index){
 const scene=await play('deduce','switch')
 for(let j=0;j<index;j++)tap(scene,'right')
 tap(scene,'action')
 const {phase,proof,errors,score,lives}=scene.snapshot()
 return {phase,proof,errors,score,lives}
}
async function pairs(){
 return {chain:await deck('pulse',[0,2,4]),broken:await deck('pulse',[0,4,2]),
         switched:await deck('switch',[0,2,4]),switchBroken:await deck('switch',[0,4,2]),
         plate:await logic('down'),beside:await logic('right'),
         sell:await idle(2),build:await idle(3),excluded:await compare(1),other:await compare(0)}
}
// Small, deterministic production smoke check. No canvas, autoplay or existing test inputs.
export async function checkRuntime(games){
 const boot=[]
 for(const [engine,game] of Object.entries(games)){
  assert.match(engine,/^[a-z]+$/)
  for(const pattern of Object.keys(game.variants)){
   const config=setup(engine,pattern)
   const decision=decisionFor(config)
   for(const k of ['move','cost','alternative'])assert.ok(decision?.[k],engine+'.'+pattern)
   assert.ok(controlScheme(config)[1])
   const scene=await play(engine,pattern)
   assert.equal(scene.snapshot().status,'playing')
   tap(scene,'right')
   assert.ok(Number.isFinite(scene.snapshot().score))
   boot.push(engine+'.'+pattern)
  }
 }
 assert.equal(boot.length,69)
 const p=await pairs()
 assert.equal(p.chain.plays,3)
 assert.equal(p.broken.plays,3)
 assert.ok(p.chain.bonus>p.broken.bonus&&p.chain.generated>p.broken.generated)
 assert.deepEqual(p.switched,p.switchBroken)
 assert.ok(p.plate.closed!==p.plate.startBridge&&p.beside.closed===p.beside.startBridge)
 assert.ok(p.plate.score>p.beside.score)
 assert.equal(p.sell.coins,p.build.coins)
 assert.equal(p.sell.crystals,p.build.crystals)
 assert.ok(p.sell.afterCoins>p.build.afterCoins&&p.sell.sold===1&&p.build.score>p.sell.score)
 assert.ok(p.excluded.phase>p.other.phase&&p.excluded.errors<p.other.errors)
 return {boot,config:setup(),pairs:p}
}
