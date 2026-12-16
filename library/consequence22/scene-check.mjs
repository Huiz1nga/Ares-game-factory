// R22 internal controls. All decisions use public snapshots and 60 Hz keys,
// including the two pairs that share a family with an existing choice.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const file=path=>new URL(path,import.meta.url)
const options={seed:271,difficulty:'normal',feel:'flow',target:3,world:'alpine'}
const evidence={},engines={}
const read=name=>JSON.parse(readFileSync(file(name),'utf8'))
async function scene(key){
  const [engine,pattern]=key.split('.')
  const path='../../production/forge/'+engine+'/index.mjs'
  engines[engine]=createHash('sha256').update(readFileSync(file(path),'utf8').replaceAll('\r\n','\n')).digest('hex')
  const {createScene}=await import(path)
  const obj=createScene({engine,pattern,...options})
  const peek=()=>obj.snapshot()
  assert.equal(peek().score,0)
  const trace=[]
  function step(buttons=''){
    const pressed=buttons.split(' ').filter(Boolean)
    const input=Object.fromEntries(['left','right','up','down','action'].map(k=>[k,pressed.includes(k)]))
    const key=Object.keys(input).filter(k=>input[k]).join(' ')
    if(trace.at(-1)?.[1]===key)trace.at(-1)[0]++
    else trace.push([1,key])
    obj.step(1/60,input)
    return peek()
  }
  return {step,peek,trace}
}
function project(snapshot,fields){
  return Object.fromEntries(fields.split(' ').map(k=>{
    const value=snapshot[k]
    assert.notEqual(value,undefined,k)
    return [k,typeof value==='number'?Number(value.toFixed(5)):value]
  }))
}
async function sample(key,name,controls,fields){
  const {peek,step,trace}=await scene(key)
  const before=peek()
  if(typeof controls==='function')controls(peek,step)
  else for(const [ticks,buttons] of controls)for(let n=0;n<ticks;n++)step(buttons)
  const result=peek(),selected='tick status score '+fields
  evidence[key]??={}
  evidence[key][name]={before:project(before,selected),inputs:trace,after:project(result,selected)}
  // A fresh scene must reproduce the exact outcome from the compressed buttons.
  const replay=await scene(key)
  for(const [n,buttons] of trace)for(let t=0;t<n;t++)replay.step(buttons)
  assert.deepEqual(replay.peek(),result)
  return result
}
{
  const fields='x z spent visited fuel dashes onPath'
  const key='traverse.pulse'
  const travel=path=>(peek,step)=>{
    const {goal,near,spring}=peek().next
    for(let n=0;n<470&&!peek().score;n++){
      const {x,z}=peek(),to=z>near.z-.3?goal:path==='near'?near:spring
      step([z<to.z-.28?'up':'',x>to.x+.38?'left':x<to.x-.38?'right':''].join(' '))
    }
  }
  const direct=await sample(key,'near',travel('near'),fields)
  const far=await sample(key,'spring',travel('spring'),fields)
  assert.ok(direct.score===1&&far.score===1&&!direct.visited&&far.visited===1)
  assert.ok(direct.tick<far.tick&&direct.spent<far.spent&&direct.fuel<far.fuel)
  const walk=await sample(key,'walk',[[30,'up']],fields)
  const dash=await sample(key,'dash',[[30,'up action']],fields)
  assert.ok(walk.z<dash.z&&walk.spent<dash.spent&&dash.dashes===1)
  const other=await sample('traverse.switch','sameDash',[[30,'up action']],fields)
  const otherWalk=await sample('traverse.switch','walk',[[30,'up']],fields)
  assert.ok(other.next.spring&&other.next.near&&other.dashes===1&&other.spent>otherWalk.spent&&other.z>otherWalk.z)
  // The two geometries trigger different off-path costs. Check a shorter matched section too.
  for(const pattern of [key,'traverse.switch']){
    const early=await sample(pattern,'startupWalk',[[12,'up']],fields)
    const earlyDash=await sample(pattern,'startupDash',[[12,'up action']],fields)
    assert.ok(early.z===earlyDash.z&&early.spent===earlyDash.spent)
    const a=await sample(pattern,'onPathWalk',[[24,'up']],fields)
    const b=await sample(pattern,'onPathDash',[[24,'up action']],fields)
    assert.ok(a.onPath&&b.onPath&&a.spent<b.spent&&a.z<b.z&&b.spent/b.z>a.spent/a.z)
  }
}
{
  const key='expedition.sweep',fields='load airUsed dropped rescues returns'
  const pick=[[13,'left down'],[43,'left'],[1,'action']]
  const hold=await sample(key,'pick',pick,fields)
  const back=await sample(key,'return',[...pick,[13,'right up'],[42,'right'],[72]],fields)
  const extra=await sample(key,'another',[...pick,[20,'left down'],[53,'left'],[1,'action'],[32,'right up'],[106,'right'],[74]],fields)
  const late=await sample(key,'stranded',[...pick,[471]],fields)
  assert.ok(!hold.score&&hold.load===1&&back.score===1&&back.returns===1)
  assert.ok(extra.score===2&&extra.airUsed>back.airUsed)
  assert.ok(late.dropped===1&&late.rescues===1&&!late.score)
}
{
  const key='stealth.sweep',fields='steps x y exposed lives'
  const shadow=await sample(key,'shadow',[[26,'up'],[51,'right']],fields)
  const bright=await sample(key,'bright',[[26,'down'],[51,'right']],fields)
  assert.ok(shadow.tick===bright.tick&&!shadow.exposed&&bright.exposed>0&&shadow.lives>bright.lives)
}
{
  const key='pulse.switch',fields='hits last lives misses combo'
  const first=(await scene(key)).peek().next
  const tap=button=>[[first.ticksUntil-1],[1,button]]
  const correct=await sample(key,'correct',tap(first.key),fields)
  const opposite=await sample(key,'opposite',tap(first.key==='left'?'right':'left'),fields)
  const plain=await sample('pulse.pulse','sameInput',tap(first.key),fields)
  const single=await sample('pulse.pulse','action',tap('action'),fields)
  assert.ok(correct.hits===1&&correct.last==='perfect'&&opposite.last==='wrong'&&opposite.lives<correct.lives)
  assert.ok(!plain.hits&&single.hits===1)
}
{
  const fields='unit cursor turn preview foes', key='tactics.switch'
  const target=(await scene(key)).peek().foes[0].next[0]
  const input=side=>[[1,side],[1],[1,'down'],[1],[1,'action']]
  const preview=await sample(key,'preview',input('left').slice(0,-1),fields)
  const meet=await sample(key,'intercept',input('left'),fields)
  const miss=await sample(key,'miss',input('right'),fields)
  const other=await sample('tactics.sweep','sameInput',input('left'),fields)
  assert.ok(preview.preview===1&&preview.cursor===target&&!preview.turn&&!preview.score)
  assert.ok(meet.unit===target&&meet.turn===1&&meet.score===1&&meet.foes.length===1)
  assert.ok(miss.unit!==target&&miss.turn===1&&!miss.score&&miss.foes.length===2)
  assert.ok(!other.foes.length&&!other.score)
}
{
  const fields='lane goal misses reason dodges attempts',key='duel.pulse'
  function move(mode){
    return (peek,step)=>{
      for(let n=0;n<450&&!peek().misses&&!peek().score;n++){
        const p=peek(),swap=mode!=='stay'&&p.phase==='cue'&&!p.airborne
        const dir=swap?(p.lane<p.goal?'right':p.lane>p.goal?'left':''):''
        step(dir+(p.ticksToBeat===0&&mode!=='skip'?' action':''))
      }
    }
  }
  const timed=await sample(key,'timed',move('timed'),fields)
  const stay=await sample(key,'stay',move('stay'),fields)
  const skip=await sample(key,'skip',move('skip'),fields)
  assert.ok(timed.score===1&&timed.dodges===1&&stay.reason==='lane'&&!stay.score&&skip.reason==='late'&&!skip.score)
}
const covered=Object.keys(read('coverage.json').added.byVariant)
for(const key of covered){
  assert.ok(evidence[key])
  const still=await sample(key,'idle',[[240]],'target')
  assert.equal(still.score,0)
}
const count=Object.values(evidence).reduce((n,g)=>n+Object.keys(g).length,0)
const result={options,fps:60,engines,count,covered,controls:'每项为持续帧数与空格分开的按键。空串表示松开全部键。',evidence}
if(process.argv[2]==='--write')writeFileSync(file('scene-deltas.json'),JSON.stringify(result,null,2)+'\n')
else assert.deepEqual(result,read('scene-deltas.json'))
console.log('Verified and replayed '+count+' branches for '+covered.length+' new and '+(Object.keys(evidence).length-covered.length)+' prior patterns.')
