// Public engines and the studio's unmodified fixed-step input loop only.
import {createScene as dispatch} from '../../../../production/forge/dispatch/index.mjs'
import {createScene as deduce} from '../../../../production/forge/deduce/index.mjs'
import {controlScheme, clockRate, advanceClock, edgeBuffer} from '../../../../studio/forge/runtime.mjs'
import {decorate} from '../../../../studio/forge/finish.mjs'
import {games} from '../../../../fusion/weave/components.mjs'
import assert from 'node:assert/strict'

export const engines = ['dispatch','deduce']
export const patterns = ['sweep','switch','pulse']
export const difficulties = ['easy','normal','hard']
export const feels = ['snap','flow','weight']
export const seeds = [1, ...Array.from({length:10},(_,i)=>731+i*907), 9999]
export const limit = 7200
export const gap = 18 // one discrete decision per 300 ms
export function* configs(engine,pattern) {
  for (const [i,seed] of seeds.entries()) for (const difficulty of difficulties) for (const feel of feels)
    yield {engine,pattern,difficulty,feel,world:['ink','neon','dusk','alpine'][i%4],seed,target:5,tempo:'steady'}
}

const factories = {dispatch:decorate(dispatch),deduce:decorate(deduce)}
const names = ['left','right','up','down','action']
const raw = new Map(names.map((k,i)=>[k,1<<i]))
const masks = Array.from({length:32},(_,m)=>Object.freeze(Object.fromEntries(names.map(k=>[k,!!(m&raw.get(k))]))))
export function promiseFor(config) {
  const [action,keys,four] = controlScheme(config)
  assert.ok(four && action && keys.includes('左右') && keys.includes('空格'))
  return {caption:games[config.engine].variants[config.pattern],keys}
}

// Capture emitted labels without loading fonts, executing a browser or inspecting game memory.
// Selection, hit points and step are visible glyphs. They are read separately from snapshot.
const noop = ()=>{}
const grad = {addColorStop:noop}
const context = {}
for (const k of ['beginPath','arcTo','closePath','save','restore','fill','stroke','fillRect','ellipse',
  'moveTo','lineTo','quadraticCurveTo','bezierCurveTo','translate','rotate','scale','arc','clip','rect',
  'setLineDash','strokeRect','roundRect']) context[k]=noop
context.createLinearGradient=context.createRadialGradient=()=>grad
function ink(scene) {
  const words=[]
  context.fillText=(v,x,y,w)=>{words.push({v:String(v),x,y,w})}
  scene.draw(context)
  return words
}
export function stage(config) {
  const scene=factories[config.engine](config)
  const edges=edgeBuffer()
  let debt=0, elapsed=0
  assert.equal(clockRate(config,false,0),1)
  assert.equal(clockRate(config,true,0),1)
  const snapshot=()=>scene.snapshot()
  function frame(key='') {
    if (key && !raw.has(key)) throw Error('非公开输入 '+key)
    edges.push(raw.get(key)||0)
    debt=advanceClock(debt,clockRate(config,!!key,0)/60,dt=>scene.step(dt,masks[edges.take()]))
    elapsed++
  }
  function wait(frames) {for(let n=0;n<frames;n++) frame()}
  function view() {
    const s=snapshot()
    const words=ink(scene)
    return {score:s.score, status:s.status, selected:s.selected, hint:s.hint, lives:s.lives, phase:s.phase,
      labels:words.map(w=>w.v),words}
  }
  return {frame,wait,snapshot,view,get time(){return elapsed},
    reset(){scene.reset();debt=0;elapsed=0;edges.clear()}}
}
export function towards(from,to) {
  if(![0,1,2].includes(to))throw Error('无可定位选项')
  return from===to?'':(from+1)%3===to?'right':'left'
}
export function tap(g,key,tape,frames=gap) {
  if (key) tape?.push([g.time,key])
  g.frame(key)
  g.wait(frames-1)
}
export function play(g,tape,until=limit) {
  let stop = false
  for (const [t,key] of tape) {
    if(t>=until)break
    assert.ok(t>=g.time)
    g.wait(t-g.time)
    g.frame(key)
    if (g.snapshot().status!=='playing') {stop=true;break}
  }
  while(!stop && g.time<until && g.snapshot().status==='playing')g.wait(Math.min(180,until-g.time))
  return g.snapshot()
}
export function blind(config,kind,interval=360) {
  const g=stage(config)
  const rotate=['right','action']
  for(let i=0;i<limit;i++){
    let key=''
    if(kind==='held')key='action'
    if(kind==='repeat' && !(i%gap))key='action'
    if(kind==='rotate' && !(i%gap))key=rotate[(i/gap)%2]
    if(kind==='convoy') {
      // Never read a sign. Send both to island 0. Every six seconds move both to the next island.
      if(i%interval===0)key=i===0?'left':'right'
      if(i%interval===gap || i%interval===gap*2)key=i<interval?'action':'down'
    }
    g.frame(key)
    if(i%180===179&&g.snapshot().status!=='playing')break
  }
  return g.snapshot()
}
export const outcome = s=>({status:s.status,score:s.score,tick:s.tick,lives:s.lives,
  ...(s.errors==null?{misses:s.misses}:{errors:s.errors})})

