// Local interaction probes. Do not import any sample drivers. Fresh scenes receive
// only public button states, at fixed 60 Hz. Never vary the sources or their roles.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const options={seed:271,difficulty:'normal',feel:'flow',target:3,world:'alpine'}
const observed={}
async function start(key){
  const [engine,pattern]=key.split('.')
  const {createScene}=await import('../../production/forge/'+engine+'/index.mjs')
  const scene=createScene({engine,pattern,...options})
  const s=()=>scene.snapshot()
  function hold(n,input={}){
    for(let i=0;i<n;i++)scene.step(1/60,input)
    return s()
  }
  function tap(...keys){
    for(const key of keys){hold(1,{[key]:true});hold(13)}
    return s()
  }
  return {s,hold,tap}
}
function log(key,states,names){
  observed[key]=Object.fromEntries(Object.entries(states).map(([branch,s])=>[branch,
    Object.fromEntries(names.split(' ').map(k=>{
      assert.notEqual(s[k],undefined,k)
      return [k,typeof s[k]==='number'?+s[k].toFixed(4):s[k]]
    }))]))
}
for(const key of ['duel.pulse','duel.sweep']){
  async function respond(mode){
    const {s,hold}=await start(key)
    for(let tick=0;tick<450&&!s().misses&&!s().score;tick++){
      const p=s(),jump=mode!=='stay'&&p.phase==='cue'&&!p.airborne
      hold(1,{left:jump&&p.goal<p.lane,right:jump&&p.goal>p.lane,
        action:p.ticksToBeat===0&&mode!=='noReturn'})
    }
    return s()
  }
  const timely=await respond('timely'),stay=await respond('stay'),noReturn=await respond('noReturn')
  assert.ok(timely.score===1&&timely.dodges===(key==='duel.sweep'?2:1))
  assert.ok(stay.reason==='lane'&&!stay.score&&noReturn.reason==='late'&&!noReturn.score)
  log(key,{timely,stay,noReturn},'score dodges requiredCharge reason misses')
}
for(const key of ['traverse.sweep','traverse.switch','traverse.pulse']){
  async function route(choice){
    const {s,hold}=await start(key)
    const first=s().next
    for(let tick=0;tick<470&&!s().score;tick++){
      const {x,z}=s(),to=z>first.near.z-.3?first.goal:first[choice]
      hold(1,{up:z<to.z-.28,left:x>to.x+.38,right:x<to.x-.38})
    }
    return s()
  }
  const near=await route('near'),spring=await route('spring')
  assert.ok(near.score===1&&spring.score===1&&near.visited===0&&spring.visited===1)
  assert.ok(near.tick<spring.tick&&near.spent<spring.spent&&near.fuel<spring.fuel)
  log(key,{near,spring},'visited spent fuel score tick')
}
{
  const key='survive.sweep',g=await start(key)
  g.hold(1,{right:true,action:true})
  const move=g.hold(74,{right:true}),stay=(await start(key)).hold(75)
  assert.ok(move.score===1&&move.shield===1&&move.hits===0&&move.dashes===1&&!stay.score)
  log(key,{move,stay},'score shield dashes hits')
}
{
  const key='logic.switch'
  const plate=(await start(key)).tap('up','right','up'),outOfOrder=(await start(key)).tap('left','right','left')
  assert.ok(plate.score===1&&plate.lit.length===1&&!outOfOrder.score&&outOfOrder.closed!==plate.closed)
  log(key,{plate,outOfOrder},'closed player score lit')
}
{
  const key='logic.sweep'
  const push=(await start(key)).tap('down','left','left'),move=(await start(key)).tap('down','left','up')
  assert.ok(push.score===1&&!move.score&&push.boxes.length<move.boxes.length)
  log(key,{push,move},'score boxes player')
}
{
  const key='tactics.switch'
  const preview=(await start(key)).tap('left'),move=(await start(key)).tap('left','action')
  assert.ok(move.unit!==preview.unit&&move.turn===1&&!preview.turn)
  assert.notDeepEqual(move.foes,preview.foes)
  const show=s=>({unit:s.unit,turn:s.turn,foes:s.foes.map(f=>f.cell)})
  log(key,{preview:show(preview),move:show(move)},'unit turn foes')
}
{
  const key='construct.switch'
  async function place(side){
    const g=await start(key)
    assert.deepEqual(g.s().shape,[[0,0],[1,0],[2,0],[0,1]])
    // Build the rotated footprint or its mirror, then ask for delivery at the pin.
    g.tap('action','up','action','down','down',side,'action',side==='right'?'left':'right','action')
    return g.hold(30)
  }
  const rotated=await place('right'),mirrored=await place('left')
  assert.ok(rotated.score===1&&!mirrored.score&&mirrored.event==='warn')
  log(key,{rotated,mirrored},'event score')
}
const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
assert.deepEqual(Object.keys(observed).sort(),Object.keys(read('coverage.json').byVariant).sort())
const output={options,observed}
if(process.argv.includes('--verify')){
  assert.deepEqual(output,read('scene-deltas.json'))
  console.log('Replayed',Object.keys(observed).length,'variants with actual button controls')
}else console.log(JSON.stringify(output,null,2))
