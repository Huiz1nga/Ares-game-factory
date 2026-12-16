// Offline checks. No Apple runtime or people are represented in this report.
import {readFile,readdir,stat} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const root=new URL('./',import.meta.url)
const text=p=>readFile(new URL(p,root),'utf8')
const sha=data=>createHash('sha256').update(data).digest('hex')
const js=await text('Pocket/Media/Trail.js')
const context=vm.createContext({})
vm.runInContext(js,context)
const api=context.PocketTrail
const control=vm.createContext({})
vm.runInContext(await text('Shared/Original.js'),control)
const tape=JSON.parse(await text('Shared/Tape.json'))
const catalog=JSON.parse(await text('Pocket/Media/Catalog.json'))
const base=JSON.parse(JSON.stringify(api.original))
const check=(x,y)=>{
  for(const k of ['tick','status','score','target','hint','blocked'])assert.equal(x[k],y[k],k)
  assert.equal(x.fuel,Math.ceil(y.fuel))
  assert.equal(x.values.length,36);assert.ok(x.values.every(Number.isFinite))
  for(const [j,k] of [[0,'x'],[1,'z'],[2,'cameraX'],[3,'cameraZ'],[12,'speed'],[13,'travel'],[15,'yaw']])assert.equal(x.values[j],y[k],k)
}
const expected=control.createScene(base)
let view=api.start(base,'replay'),states=0
for(const [key,len] of tape)for(let n=0;n<len;n++){
  expected.step(1/60,{left:!!(key&1),right:!!(key&2),up:!!(key&4),down:!!(key&8),action:!!(key&16)})
  view=api.advance(1,0)
  check(view,expected.snapshot());states++
  if(states===360){assert.equal(view.score,0);assert.equal(view.fuel,45)}
}
assert.equal(view.score,1);assert.equal(view.fuel,46);assert.equal(states,568)
assert.equal(api.advance(1,0).loop,1)
for(const entry of ['handoff','replay'])for(const cfg of [{...base,world:'ink'},{...base,feel:'snap'},{...base,target:3}])assert.throws(()=>api.start(cfg,entry))
const invalid=[{target:4},{target:'5'},{seed:42},{difficulty:'hard'},{world:'file'},{feel:'bad'},{pattern:'switch'},{engine:'story'},{url:'invalid'},{script:'x'}]
for(const extra of invalid)assert.throws(()=>api.start({...base,...extra},'play'))
assert.throws(()=>api.start(base,'outside'))
assert.throws(()=>api.advance(13,0))
assert.throws(()=>api.advance(1,32))
let handoff=api.start(base,'handoff')
assert.equal(handoff.tick,360);assert.equal(handoff.score,0)
for(let i=0;i<74;i++)handoff=api.advance(1,i<53?8:0)
assert.equal(handoff.score,1)
api.start(base,'handoff')
for(let i=0;i<60;i++)assert.equal(api.advance(10,0).score,0)
api.start(base,'play')
let spent
for(let i=0;i<30;i++)for(let j=0;j<18;j++)spent=api.advance(12,i%2?2:1)
assert.equal(spent.status,'lost')
let wins=0,variants=0,maxTicks=0
const steering=(dx,dz)=>{
 const d=Math.max(Math.abs(dx),Math.abs(dz))*0.45
 return (dx < -d ? 1 : dx>d?2:0)|(dz < -d ? 8 : dz>d?4:0)
}
assert.deepEqual(catalog.map(c=>c.id),[90,89,41,91])
for(const card of catalog){
  const media='Pocket/Media/clip-'+card.id
  const html=await text(media+'.html')
  assert.equal(sha(html),card.htmlSHA256)
  const movie=await readFile(new URL(media+'.mp4',root))
  assert.equal(sha(movie),card.reelSHA256)
  assert.ok((await stat(new URL(media+'.jpg',root))).size>10000)
  const marker=/<script type="application\/json" id="zc-config">([^<]+)<\/script>/
  assert.deepEqual(JSON.parse(html.match(marker)[1]),card.config)
  assert.ok(html.includes("connect-src 'none'"))
  for(const world of ['alpine','dusk','ink','neon'])for(const feel of ['flow','weight','snap'])for(const target of [3,5,7]){
    const cfg={...card.config,world,feel,target}
    const sorted=JSON.stringify(cfg,Object.keys(cfg).sort())
    const field=html.match(marker)[1]
    const revised=html.replace(field,()=>sorted)
    assert.deepEqual(JSON.parse(revised.match(marker)[1]),cfg)
    assert.equal(revised.replace(sorted,()=>field),html)
    variants++
    if(card.id!==90)continue
    const real=control.createScene(cfg)
    let state=api.start(cfg,'play')
    for(let tick=0;tick<5600&&state.status==='playing';tick++){
      const s=real.snapshot(), goal=s.springs[s.score]?s.next.goal:s.next.spring
      const dx=goal.x-s.x,dz=goal.z-s.z
      const m=s.springs[s.score]&&Math.hypot(dx,dz)<0.96?0:steering(dx,dz)
      real.step(1/60,{left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:false})
      state=api.advance(1,m)
      if(tick%60===0)check(state,real.snapshot())
    }
    check(state,real.snapshot())
    assert.equal(state.status,'won',JSON.stringify([cfg,state.status,state.score,state.tick,state.hint]))
    assert.equal(state.score,target);wins++;maxTicks=Math.max(maxTicks,state.tick)
  }
}
const msl=await text('Pocket/Source/Summit.metal'),glsl=await text('Shared/Mountain.glsl')
assert.ok(msl.includes(glsl.replace(/\bvec([234])\b/g,'float$1')))
const html=await text('Pocket/Media/Studio.html')
assert.ok(html.includes(js)&&html.includes(JSON.stringify(glsl).slice(1,-1)))
assert.ok(html.includes((await text('Pocket/Media/PairID.txt')).trim()))
assert.equal(variants,144);assert.equal(wins,36)
console.log(JSON.stringify({executable:'Node',states,handoffAfter74:handoff.score,idleScore:0,loss:spent.status,variants,wins,maxTicks,sharedShader:true,videoHashCount:catalog.length,swiftBuilt:false,iPhoneTested:false,humanEvidence:false},null,2))
