// Standalone CPU geometry, start-grid, personal-best and draw-range regression checks.
// The production code is imported with extra test-only exports from an in-memory URL.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import * as T from '../../game/three.module.min.js'
import {enter} from '../../game/src/rules.js'
import {centre,terrain,pilotY,TAKE,LAND,distanceTime} from '../../game/src/course.js'
const game=new URL('../../game/',import.meta.url),source=readFileSync(new URL('squad.js',game),'utf8')
const expose=source.replace('p.presence=presence','p.presence=presence;if(scene.userData.capture){scene.userData.capture.push(p);continue}').replaceAll("from './","from '"+game.href)+'\nexport {patterns,drawRider,racePose,personalBest,lane}'
const lib=await import('data:text/javascript;base64,'+Buffer.from(expose).toString('base64'))
const {squad,patterns,drawRider,racePose,competitor,place,personalBest,lane}=lib
const report={},N=6,range=n=>Array.from({length:n},(_,i)=>i),ix=range(N)
const near=(x,y,eps=.00001)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<eps,'Mismatch '+x+' vs '+y)
const rnd=x=>Math.round(x*10000)/10000,kit=patterns(true)
function grid(){
  let maxOffset=0,maxSpread=0,spacing=Infinity,samples=0
  for(const course of ['summit','dash','skyline'])for(const speed of [12,22,36]){
    const s=enter({course,speed})
    const start=s.c.start,a=ix.map(i=>competitor(s,i))
    const d=a.map(v=>v.d-start),x=[0,...a.map(v=>v.x)].sort((a,b)=>a-b)
    maxOffset=Math.max(maxOffset,...d.map(Math.abs));maxSpread=Math.max(maxSpread,Math.max(...d)-Math.min(...d))
    spacing=Math.min(spacing,...x.slice(1).map((q,i)=>q-x[i]))
    assert.equal(place(s),1)
    let last=a.map(q=>q.d)
    for(let tick=1;tick<Math.floor(s.c.time*60);tick+=7){
      s.tick=tick;s.t=tick/60
      const values=ix.map(i=>competitor(s,i).d)
      for(const i of ix)assert.ok(values[i]>=last[i])
      s.d=values[(tick*5)%6]+.43*Math.cos(tick/82)
      assert.equal(place(s),1+values.filter(d=>d>s.d+.25).length)
      last=values;samples++
    }
  }
  assert.ok(maxOffset<=1.5&&maxSpread<=1.5&&spacing>1.39)
  report.fairStart={courseSpeeds:9,maxOffset:rnd(maxOffset),maxSpread:rnd(maxSpread),spacing:rnd(spacing),rankComparisons:samples}
}
const gear=['ski','board','bike','wing']
function replay(){
  const tests=[]
  for(const [i,sport] of gear.entries())for(const legacy of [true,false]){
    const wing=sport==='wing',s=enter({course:wing?'glide':'summit',sport:wing?'ski':sport})
    const q=wing?1211.7:43.7,d=q+1,off=2.11
    s.tick=63;s.t=1.05;s.d=d-4.76;s.x=-.43
    const sample=(x,u,h,turn)=>legacy?[Math.round(x*10),Math.round(u*100),h]:
        [Math.round(x*10),Math.round(u*100),h,Math.round((wing?pilotY(x)-h*.01:terrain(centre(x)+u,x)+2)*100),i,turn?300:200,turn?630:420,turn?-180:-130,wing?0:2]
    const a=sample(q,2,17,0),b=sample(q+2,2.22,31,1)
    s.prevTrack=[];s.prevTrack[9]=a;s.prevTrack[10]=b
    const p=personalBest(s,s.t)
    assert.equal(p.sport,sport);near(p.d,d);near(p.x,centre(d)+off)
    const expectedY=legacy?wing?pilotY(d)-.24:terrain(centre(d)+off,d):(a[3]+b[3])*.005
    near(p.y,expectedY)
    if(!legacy){near(p.yaw,-.155);near(p.edge,.525);near(p.flight,.25);assert.equal(p.trick,wing?0:2)}
    tests.push({sport,record:a.length,at:rnd(d),worldX:rnd(p.x),worldY:rnd(p.y),heightError:rnd(p.y-expectedY)})
  }
  report.replay=tests
}
function budget(low){
  const scene=new T.Scene(),field=squad(scene,low),s=enter({sport:'bike'})
  let peak=0,calls=0,worst,frames=0,culled=0
  const check=()=>{
    let total=0,draws=0
    for(const obj of scene.children){
      if(!obj.visible)continue
      const g=obj.geometry,n=g.drawRange.count
      assert.ok(n>0&&n%3===0);assert.ok(n<=(g.index||g.attributes.position).count)
      const r=g.attributes.position.updateRanges[0]?.count/3||n
      assert.ok(r<=g.attributes.position.count)
      if(g.index)for(let j=0;j<n;j+=9)assert.ok(g.index.array[j]<r)
      for(let j=0;j<r*3;j+=31)assert.ok(Number.isFinite(g.attributes.position.array[j]))
      total+=n/3;draws++
    }
    calls=Math.max(calls,draws)
    if(total>peak){peak=total;worst={d:rnd(s.d),t:rnd(s.t),breakdown:scene.children.map(o=>[o.name,o.visible?o.geometry.drawRange.count/3:0])}}
    frames++
    return total
  }
  for(const d of [0,1,3,5,8,11,18,25,32,48,61,77,83,98,178,313,419,504,549,704,802,899,1018,1098,1105,1177,1342,1498,1584,1650,1698]){
    for(const delta of [-4,-.55,0,1.3,5.5,13.1,32]){
      s.d=d;s.t=Math.max(0,distanceTime(0,d+delta,s.cfg.speed));s.wing=d>=TAKE&&d<LAND
      s.x=2.37*Math.sin(d*.027)
      const q=d+5.3,x=centre(q)+2.2,y=s.wing?pilotY(q):terrain(x,q)
      s.tick=60;s.prevTrack=[];s.prevTrack[9]=[Math.round(q*10),220,0,Math.round(y*100),s.wing?3:2,0,263,-173,0]
      field.update(s,s.t,false);check()
    }
  }
  s.prevTrack=[];s.d=1177;s.wing=true
  for(const i of ix){
    let lo=0,hi=90
    for(let k=0;k<36;k++){s.t=(lo+hi)*.5;if(competitor(s,i).d<s.d-.3)lo=s.t;else hi=s.t}
    field.update(s,s.t,false)
    const g=scene.children[0].geometry,a=g.attributes.position.array
    let nearest=Infinity
    for(let j=0;j<g.drawRange.count;j++){
      const z=a[g.index.array[j]*3+2]
      nearest=Math.min(nearest,-z-s.d)
    }
    assert.ok(nearest> -1.36,'An arm or boot entered the chase camera field '+nearest)
    culled++
  }
  assert.ok(peak<=(low?10000:20000));assert.ok(calls<=6)
  field.update(s,0,true);assert.equal(check(),0)
  field.update(enter({course:'free'}),0,false);assert.equal(check(),0)
  field.update(enter({course:'glide'}),0,false);assert.equal(check(),0)
  field.dispose();field.dispose();assert.equal(scene.children.length,0)
  return {frames,drawCalls:calls,triangles:peak,worst,wingPasses:culled,disposed:true}
}
function crossings(){
  const scene=new T.Scene(),field=squad(scene,false)
  let sampled=0,closest=99,pair=99,peril=0,collision=0,position
  for(const course of ['summit','dash','skyline'])for(const delta of [0,.019,-.017]){
    const state=enter({course}),start=state.c.start
    state.tick=0
    for(let d=start;d<state.c.end;d+=1.83){
      state.d=d;state.t=distanceTime(start,d,state.cfg.speed)*(1+delta)
      state.tick=Math.floor(state.t*60);state.wing=d>=TAKE&&d<LAND
      state.x=6.4*Math.sin((d-start)*.059)
      const poses=scene.userData.capture=[]
      field.update(state,state.t,false)
      for(let i=0;i<poses.length;i++){
        const p=poses[i],off=p.x-centre(p.d)-state.x
        const distance=Math.hypot(p.d-d,off)
        closest=Math.min(closest,distance)
        if(distance<(state.wing?1.65:1.19))peril++
        for(let j=0;j<i;j++){
          const q=poses[j],space=Math.hypot(p.x-q.x,p.d-q.d)
          if(space<pair){pair=space;position={d:rnd(d),course,delta,i:p.i,j:q.i}}
          if(space<1.13)collision++
        }
        sampled++
      }
    }
  }
  field.dispose()
  assert.ok(sampled>8000);assert.equal(peril,0);assert.equal(collision,0)
  report.crossings={sampled,closest:rnd(closest),pair:rnd(pair),peril,collision,position}
}
function contact(){
  const s=enter(),ground={ski:[],board:[]},jumpSeen=new Set(),probe=new T.Vector3()
  let actor,measured=0
  const sink={use(){},link(){},fabric(){},put(part,origin,q){
    if(part!==kit.ski&&part!==kit.board)return
    const p=part.p
    let clearance=Infinity
    for(let j=0;j<p.length;j+=3){
      probe.fromArray(p,j).applyQuaternion(q).add(origin)
      clearance=Math.min(clearance,probe.y-terrain(probe.x,-probe.z));measured++
    }
    ground[actor.sport].push({gap:clearance,d:actor.d,i:actor.i})
  }}
  for(let d=0;d<1716;d+=1.25)for(const i of ix){
    actor=racePose(s,i,d/22,4.7,lane(i,d,0),d)
    if(actor.sport==='wing')continue
    if(actor.flight){jumpSeen.add(s.c.jumps.filter(q=>q<=d).at(-1));continue}
    drawRider(sink,kit,actor)
  }
  const output={}
  for(const sport of ['ski','board']){
    const a=ground[sport].sort((a,b)=>a.gap-b.gap)
    const gaps=a.map(v=>Math.abs(v.gap)).sort((a,b)=>a-b)
    const sample=v=>({...v,gap:rnd(v.gap)})
    output[sport]={samples:a.length,p95Absolute:rnd(gaps[Math.floor(.95*a.length)]),lowest:sample(a[0]),highest:sample(a.at(-1)),beyond3cm:gaps.filter(x=>x>.03).length}
  }
  report.contact={vertices:measured,lips:[...jumpSeen],...output}
  assert.equal(jumpSeen.size,s.c.jumps.length)
  assert.equal(output.ski.beyond3cm+output.board.beyond3cm,0)
}
try{
  grid();replay();crossings();report.desktop=budget(false);report.mobile=budget(true);contact()
  writeFileSync(new URL('audit.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
  console.log(JSON.stringify(report))
}catch(e){console.error(e.message,e.stack?.split('\n').slice(0,5).map(l=>l.slice(-150)));process.exitCode=1}
