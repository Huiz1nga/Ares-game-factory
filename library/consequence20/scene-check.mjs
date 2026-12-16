// One representative local configuration per emitted operation. Each branch uses
// a fresh scene, only public controls, and a fixed 60 Hz step. No sample replays.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const options={seed:271,difficulty:'normal',feel:'flow',target:3,world:'alpine'}
const results={}
async function start(key){
  const [engine,pattern]=key.split('.')
  const {createScene}=await import('../../production/forge/'+engine+'/index.mjs')
  const game=createScene({engine,pattern,...options})
  const peek=()=>game.snapshot()
  function hold(frames,keys=''){
    const input=Object.fromEntries(['left','right','up','down','action'].map(k=>[k,keys.split(' ').includes(k)]))
    for(let n=0;n<frames;n++)game.step(1/60,input)
    return peek()
  }
  return {peek,hold}
}
function save(key,states,keys){
  results[key]=Object.fromEntries(Object.entries(states).map(([name,s])=>[name,
    Object.fromEntries(keys.split(' ').map(k=>{
      assert.notEqual(s[k],undefined,k)
      return [k,typeof s[k]==='number'?+s[k].toFixed(4):s[k]]
    }))]))
}
async function branches(key,controls){
  const states={}
  for(const [name,inputs] of Object.entries(controls)){
    const {peek,hold}=await start(key)
    for(const [frames,buttons] of inputs)hold(frames,buttons)
    states[name]=peek()
  }
  return states
}
{
  const key='expedition.sweep'
  const pick=[[13,'left down'],[43,'left'],[1,'action']]
  const p=await branches(key,{
    held:pick,
    return:[...pick,[13,'right up'],[42,'right'],[72]],
    extra:[...pick,[20,'left down'],[53,'left'],[1,'action'],[32,'right up'],[106,'right'],[74]],
    deep:[[37,'left down'],[45,'down'],[1,'action'],[45,'up'],[38,'up right'],[75]],
    stranded:[...pick,[471]]
  })
  assert.ok(!p.held.score&&p.held.load===1&&p.return.score===1&&p.return.returns===1)
  assert.ok(p.extra.score===2&&p.deep.score===2&&p.extra.airUsed>p.return.airUsed&&p.deep.airUsed>p.return.airUsed)
  assert.ok(p.stranded.dropped===1&&p.stranded.rescues===1&&p.stranded.score===0)
  save(key,p,'tick load score airUsed dropped rescues returns')
}
{
  const key='traverse.pulse'
  async function follow(waypoint){
    const {peek,hold}=await start(key)
    const {goal,near,spring}=peek().next
    for(let i=0;i<470&&!peek().score;i++){
      const {x,z}=peek()
      const to=z>near.z-.3?goal:waypoint==='near'?near:spring
      const keys=[z<to.z-.28?'up':'',x>to.x+.38?'left':x<to.x-.38?'right':'']
      hold(1,keys.join(' '))
    }
    return peek()
  }
  const direct=await follow('near'),detour=await follow('spring')
  assert.ok(direct.score===1&&detour.score===1&&direct.visited===0&&detour.visited===1)
  assert.ok(direct.tick<detour.tick&&direct.spent<detour.spent&&direct.fuel<detour.fuel)
  save(key,{direct,detour},'tick visited score fuel spent')
}
{
  const key='stealth.pulse'
  const p=await branches(key,{wait:[[74],[50,'right']],early:[[50,'right'],[74]]})
  assert.ok(p.wait.tick===p.early.tick&&p.wait.x>p.early.x&&!p.wait.exposed&&p.early.exposed>0&&p.wait.lives>p.early.lives)
  save(key,p,'tick steps x y exposed lives')
}
{
  const key='stealth.sweep'
  const p=await branches(key,{shadow:[[26,'up'],[51,'right']],bright:[[26,'down'],[51,'right']]})
  assert.ok(!p.shadow.exposed&&p.bright.exposed>0&&p.shadow.lives>p.bright.lives)
  save(key,p,'tick steps x y exposed lives')
}
{
  const key='pulse.switch',first=(await start(key)).peek().next
  const respond=direction=>[[first.ticksUntil-1],[1,direction]]
  const p=await branches(key,{same:respond(first.key),opposite:respond(first.key==='left'?'right':'left')})
  assert.ok(p.same.hits===1&&p.same.last==='perfect'&&p.opposite.last==='wrong'&&p.opposite.lives<p.same.lives)
  save(key,p,'tick last hits misses combo lives')
}
{
  const key='duel.pulse'
  async function respond(mode){
    const {peek,hold}=await start(key)
    for(let tick=0;tick<450&&!peek().misses&&!peek().score;tick++){
      const p=peek(),move=mode!=='stay'&&p.phase==='cue'&&!p.airborne
      const keys=move?(p.goal<p.lane?'left':p.goal>p.lane?'right':''):''
      hold(1,keys+(p.ticksToBeat===0&&mode!=='skip'?' action':''))
    }
    return peek()
  }
  const timed=await respond('timed'),stay=await respond('stay'),skip=await respond('skip')
  assert.ok(timed.score===1&&timed.dodges===1&&stay.reason==='lane'&&!stay.score&&skip.reason==='late'&&!skip.score)
  save(key,{timed,stay,skip},'score dodges reason misses')
}
{
  const key='jump.pulse'
  const p=await branches(key,{
    hold:[[15,'right'],[36,'right action'],[24]],tap:[[15,'right'],[1,'right action'],[35,'right'],[24]]
  })
  assert.ok(p.hold.score===1&&p.hold.platform===1&&p.tap.status==='lost'&&p.tap.score===0)
  save(key,p,'score platform status jumps landings')
}
const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url),'utf8'))
assert.deepEqual(Object.keys(results).sort(),Object.keys(read('coverage.json').added.byVariant).sort())
const output={options,results}
if(process.argv[2]==='--write')writeFileSync(new URL('scene-deltas.json',import.meta.url),JSON.stringify(output,null,2)+'\n')
else assert.deepEqual(output,read('scene-deltas.json'))
console.log('Simulated with public button inputs',Object.keys(results).length,'variants',Object.values(results).reduce((n,r)=>n+Object.keys(r).length,0),'branches')
