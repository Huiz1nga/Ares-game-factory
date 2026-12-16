import assert from 'node:assert/strict'
import {games} from '../../fusion/weave/components.mjs'

// Never import paths from the sample file. Only current registry entries and the
// two standalone deliveries can be loaded.
export async function start(config) {
  const {engine}=config
  assert.match(engine,/^[a-z]+$/)
  assert.ok(Object.hasOwn(games,engine)||['construct','expedition'].includes(engine))
  const {createScene}=await import('../../production/forge/'+engine+'/index.mjs')
  const scene=createScene(config)
  const s=scene.snapshot()
  assert.equal(s.status,'playing')
  assert.equal(typeof scene.draw,'function')
  assert.equal(s.score,0)
  return scene
}
const dt=1/60
const project=(s,keys)=>Object.fromEntries(keys.map(k=>[k,s[k]]))
const make=(engine,pattern)=>start({engine,pattern,world:'ink',feel:'snap',difficulty:'normal',seed:73,target:5})
async function pair(engine,pattern,series,keys) {
  const result=[]
  for(const actions of series){
    const scene=await make(engine,pattern)
    const before=scene.snapshot()
    for(const action of actions){
      for(let n=0;n<(typeof action==='number'?action:1);n++){
        scene.step(dt,typeof action==='number'?{}:{[action]:true})
      }
    }
    const after=scene.snapshot()
    assert.equal(after.status,'playing')
    result.push({actions,before:project(before,keys),after:project(after,keys)})
    scene.reset()
    assert.deepEqual(scene.snapshot(),before)
  }
  assert.deepEqual(result[0].before,result[1].before)
  assert.notDeepEqual(result[0].after,result[1].after)
  return result
}

async function returnTrip(unload){
  const scene=await make('expedition','sweep')
  const start=scene.snapshot()
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  const site=start.sites.filter(v=>!v.deep).sort((a,b)=>distance(start,a)-distance(start,b))[0]
  const keys=['load','air','capacity','score','returns','dives','atCamp']
  let first=null
  for(let n=0;n<235;n++){
    const s=scene.snapshot()
    if(s.load>0&&!first)first=project(s,keys)
    const target=first&&unload?s.home:site
    const dx=target.x-s.x,dy=target.y-s.y
    scene.step(dt,{left:dx<-6,right:dx>6,down:dy>6,up:dy<-6,action:!first&&distance(site,s)<s.reach})
  }
  assert.ok(first)
  return {first,after:project(scene.snapshot(),keys)}
}
export async function probe(){
  const deck=await pair('deck','switch',[[10,'right',9,1,8,'action',35],[10,'right',9,'down',8,'action',35]],['energy','light','event'])
  assert.ok(deck[1].after.energy>deck[0].after.energy&&deck[1].after.light<deck[0].after.light)
  const story=await pair('story','sweep',[[10,1,8,'action',35,'action',20],[10,'right',8,'action',35,'action',20]],['stock','memory','prompt','phase'])
  assert.notDeepEqual(story[0].after.memory,story[1].after.memory)
  assert.equal(story[0].after.prompt,story[1].after.prompt)
  const team=await pair('quest','switch',[[10,1,8,'action',35],[10,'right',8,'action',35]],['skills','phase'])
  assert.notDeepEqual(team[0].after.skills,team[1].after.skills)
  const turn=await pair('tactics','switch',[[10,'left',8,'action',35],[10,'right',8,'action',35]],['unit','turn'])
  assert.ok(turn.every(x=>x.after.turn===1))
  const swap=await pair('merge','sweep',[[10,'action',8,'left',8,'action',40],[10,'action',8,'down',8,'action',40]],['moves','remaining','cleared'])
  assert.equal(swap[0].after.remaining-swap[1].after.remaining,1)
  const bridge=await pair('construct','sweep',[['action',10,1,10],['action',10,'action',10]],['stock','placed','removed'])
  assert.equal(bridge[1].after.stock,bridge[1].before.stock)
  const trip=[await returnTrip(false),await returnTrip(true)]
  assert.deepEqual(trip[0].first,trip[1].first)
  assert.ok(trip[0].after.score===0&&trip[1].after.score>0&&trip[1].after.capacity>trip[0].after.capacity)
  return {deck,story,team,turn,swap,bridge,trip}
}

