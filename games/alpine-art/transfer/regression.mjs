// Offline kinematic regression. No game loop, browser profile or external services.
import * as T from '../../game/three.module.min.js'
import {createSkier} from '../../game/alpine-rider.js'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const rig=createSkier(T),{root}=rig
const node=n=>root.getObjectByName(n),vec=(...p)=>new T.Vector3(...p)
const R=x=>+x.toFixed(5),range=()=>[Infinity,-Infinity]
const record=(r,v)=>{r[0]=Math.min(r[0],v);r[1]=Math.max(r[1],v)}
function low(m){
 const a=m.geometry.attributes.position.array,e=m.matrixWorld.elements
 let v=Infinity
 for(let i=0;i<a.length;i+=3)v=Math.min(v,e[1]*a[i]+e[5]*a[i+1]+e[9]*a[i+2]+e[13])
 return v
}
const results={},contacts=[vec(),vec()],side=['L','R']
let count=0,invalid=0,unexpected=0
const time0=performance.now()
for(const sport of ['ski','board','bike','wing']){
 const stats=results[sport]={visibleMeshes:0,triangles:0,limbRatio:range(),lowestGroundGeometry:range(),contactHeight:range()}
 const deck=node('Twin rocker / 156'),bike=node('ALPINE / 07 · snow enduro'),chassis=node('Enduro · steering')
 const candidates={
  ski:side.map(s=>node('Carbon freeride twin tip '+s)),board:[node('Twin rocker · ash core, steel sidewalls')],
  bike:[node('Rear · drive tyre'),node('Front · ice tyre')],wing:[node('ALPINE / 07 · ram-air suit')]
 }[sport]
 if(sport==='bike'){stats.frontTyre=range();stats.rearTyre=range();stats.gripError=range();stats.frontTyreNeutral=range()}
 if(sport==='board'){stats.toeGrabError=range();stats.heelGrabError=range()}
 const p0={sport,speed:20}
 rig.pose(p0);root.updateMatrixWorld(true)
 root.traverseVisible(m=>{if(m.geometry){stats.visibleMeshes++;stats.triangles+=m.geometry.index.count/3}})
 for(let i=0;i<960;i++){
  const time=i/60,turn=Math.sin(time*2.9),edge=Math.sin(time*2.037),trick=1+(Math.floor(i/60)%3)
  const flight=i<480?0:(i%60)/59
  const p={sport,time,speed:i%27,turn,edge,preload:i<100?.94:0,impact:i>=330&&i<480?(i%30)/29:0,
    flight,trick,flutter:Math.sin(time*17),transfer:Math.sin(time*3.2),wing:.5+.5*Math.cos(time*2),dive:.5+.5*Math.sin(time),
    distance:i*.367,throttle:i<240?0:.5+.5*Math.sin(time*3)}
  rig.pose(p);root.updateMatrixWorld(true);rig.contacts(contacts,edge)
  count++
  root.traverseVisible(m=>{
    if(!m.matrixWorld.elements.every(Number.isFinite))invalid++
    if(/^(Stretch thigh|Articulated softshell knee|Storm sleeve|Gauntlet)/.test(m.name))record(stats.limbRatio,m.scale.y)
    if((sport!=='ski'&&/^(Carbon pole|Carbon freeride)/.test(m.name))||(sport!=='bike'&&m.name.startsWith('Enduro ·')))unexpected++
  })
  if(!flight){
    const heights=candidates.map(low)
    record(stats.lowestGroundGeometry,Math.min(...heights))
    for(const v of contacts)record(stats.contactHeight,v.y)
    if(sport==='bike'){
      record(stats.rearTyre,heights[0]);record(stats.frontTyre,heights[1])
      if(p.throttle===0)record(stats.frontTyreNeutral,heights[1])
    }
  }
  if(sport==='board'||sport==='bike'){
    for(let k=0;k<2;k++){
      const hand=node('Gauntlet '+side[k]).localToWorld(vec(0,-.046,0))
      if(sport==='bike')record(stats.gripError,chassis.worldToLocal(hand).distanceTo(vec((k?1:-1)*.344,1.14,-.376)))
      if(sport==='board'&&flight>.38&&flight<.61){
        if(k===1&&trick===1)record(stats.toeGrabError,deck.worldToLocal(hand).distanceTo(vec(.145,.042,-.082)))
        if(k===0&&trick===3)record(stats.heelGrabError,deck.worldToLocal(hand).distanceTo(vec(-.143,.038,-.129)))
      }
    }
  }
 }
 for(const key in stats)if(Array.isArray(stats[key]))stats[key]=stats[key].map(R)
}
rig.pose({sport:'ski'})
const before=rig.contacts(contacts,0).map(v=>v.clone())
root.position.set(8.2,17.9,-3.3);root.rotation.set(.15,.3,-.29)
rig.contacts(contacts,0)
const worldError=Math.max(...before.map((v,i)=>root.localToWorld(v).distanceTo(contacts[i])))
const report={poses:count,invalidTransforms:invalid,unexpectedGear:unexpected,worldContactError:R(worldError),results}
writeFileSync(new URL('regression.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
assert.deepEqual(report,JSON.parse(readFileSync(new URL('../riders/kinematics.json',import.meta.url),'utf8')))
console.log('Prior four-sport measurements unchanged for '+count+' poses.')
rig.dispose();rig.dispose()
if(invalid||unexpected||worldError>1e-5||results.bike.gripError[1]>.003||results.board.toeGrabError[1]>.012||results.board.heelGrabError[1]>.012||results.bike.rearTyre[0]<-.001||results.bike.frontTyreNeutral[1]>.002)process.exitCode=1

