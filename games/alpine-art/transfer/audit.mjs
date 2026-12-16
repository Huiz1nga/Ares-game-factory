// Reproducible, frame-independent transfer checks for each starting discipline.
// Exercise both direction changes, the slide extremities and paused replay seeks.
import * as T from '../../game/three.module.min.js'
import {createSkier} from '../../game/alpine-rider.js'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const rig=createSkier(T),{root}=rig,v=()=>new T.Vector3()
const round=x=>Number(x.toFixed(6)),fade=t=>{const x=Math.min(1,Math.max(0,t));return x*x*(3-2*x)}
const body=['Storm shell','Helmet + snow goggles','Stretch seat',...['L','R'].flatMap(s=>['Articulated softshell knee ','Stretch thigh ','Storm sleeve ','Gauntlet '].map(t=>t+s))]
const nodes=body.map(n=>root.getObjectByName(n)),wings=root.getObjectByName('ALPINE / 07 · ram-air suit')
const result={poses:0,invalid:0,maxJoinError:0,maxSeekError:0,limbScaleRange:[Infinity,-Infinity],maxCentroidStep:0,clips:[]}
const cameraEnvelope=[-.95,-.42,0,.48,.95]
function snapshot(o){
 rig.pose(o);root.updateMatrixWorld(true)
 result.poses++
 root.traverseVisible(m=>{
   if(!m.matrixWorld.elements.every(Number.isFinite))result.invalid++
   if(/^(Articulated|Stretch thigh|Storm sleeve|Gauntlet)/.test(m.name)){
     result.limbScaleRange[0]=Math.min(result.limbScaleRange[0],m.scale.y);result.limbScaleRange[1]=Math.max(result.limbScaleRange[1],m.scale.y)
   }
 })
 return nodes.map(n=>({pos:n.getWorldPosition(v()),q:n.getWorldQuaternion(new T.Quaternion()),m:n.matrixWorld.clone()}))
}
function diff(a,b){
 return Math.max(...a.map((p,i)=>Math.max(...p.m.elements.map((v,j)=>Math.abs(v-b[i].m.elements[j])))))
}
function state(gear,u,exit,edge){
 const d=exit?1496-u*16:1100+19*u,s=exit?-1:1
 return {gear,sport:'wing',unfold:u,exit,edge,turn:.79*edge,dive:exit?.13:.22*u,throttle:exit?0:.46,
   distance:d,time:63.17+u*s*.59,speed:exit?29:22+u*9,transfer:-edge*.51,flutter:.29,
   preload:exit?0:.48*(1-fade((d-1103)/8)),wing:exit?1-fade((d-1486)/12):fade((d-1099)/17)}
}
for(const gear of ['ski','board','bike'])for(const exit of [false,true]){
  let maxStep=0,maxAngle=0,stepAt='',angleAt='',join=0,maxWing=0
  for(const edge of cameraEnvelope){
    const conditions=state(gear,0,exit,edge)
    const standard=snapshot({...conditions,sport:gear,preload:exit?0:conditions.preload,impact:exit?1:0})
    const zero=snapshot(conditions)
    join=Math.max(join,diff(standard,zero))
    let prev
    for(let f=0;f<=100;f++){
      const u=exit?1-f/100:f/100,p=state(gear,u,exit,edge)
      const now=snapshot(p)
      if(prev)for(const [j,obj] of now.entries()){
        const step=obj.pos.distanceTo(prev[j].pos),a=obj.q.angleTo(prev[j].q)*180/Math.PI
        if(step>maxStep){maxStep=step;stepAt=body[j]+' '+u+' '+edge}
        if(a>maxAngle){maxAngle=a;angleAt=body[j]+' '+u+' '+edge}
        if(j<3)result.maxCentroidStep=Math.max(result.maxCentroidStep,step)
      }
      if(wings.visible){
        const a=wings.geometry.attributes.position
        for(let j=0;j<a.count;j+=11)assert.ok(Number.isFinite(a.getX(j)+a.getY(j)+a.getZ(j)))
        maxWing=Math.max(maxWing,a.getX(2*17*25+24)-a.getX(24))
      }
      prev=now
    }
    const p=state(gear,.414,exit,edge),m=snapshot(p)
    snapshot({sport:'bike',time:39,distance:535,speed:35,edge:-.85})
    snapshot({sport:'wing',wing:1,time:100})
    result.maxSeekError=Math.max(result.maxSeekError,diff(m,snapshot(p)))
  }
  result.maxJoinError=Math.max(result.maxJoinError,join)
  result.clips.push({gear,exit,join:round(join),maxStep:round(maxStep),stepAt,maxAngle:round(maxAngle),angleAt,maxWing:round(maxWing)})
}
const moving={poses:0,maxStep:0,maxAngle:0}
for(const gear of ['ski','board','bike'])for(const exit of [false,true])for(const scale of [-1,1]){
  let prev
  for(let f=0;f<=120;f++){
    const u=exit?1-f/120:f/120,edge=scale*Math.sin((u-.38)*Math.PI)
    const now=snapshot(state(gear,u,exit,edge));moving.poses++
    if(prev)for(const [i,obj] of now.entries()){
      const gap=obj.pos.distanceTo(prev[i].pos),angle=obj.q.angleTo(prev[i].q)*180/Math.PI
      if(gap>moving.maxStep){moving.maxStep=round(gap);moving.stepAt={gear,exit,scale,u:round(u),bone:body[i]}}
      if(angle>moving.maxAngle){moving.maxAngle=round(angle);moving.angleAt={gear,exit,scale,u:round(u),bone:body[i]}}
    }
    prev=now
  }
}
result.moving=moving
result.maxCentroidStep=round(result.maxCentroidStep);result.limbScaleRange=result.limbScaleRange.map(round)
result.maxJoinError=round(result.maxJoinError);result.maxSeekError=round(result.maxSeekError)
writeFileSync(new URL('audit.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
console.log(JSON.stringify(result))
rig.dispose();rig.dispose()
assert.equal(result.invalid,0);assert.ok(result.maxSeekError<.00001);assert.ok(result.maxJoinError<.00001)
assert.ok(result.clips.every(c=>c.maxAngle<9&&c.maxStep<.06))
assert.ok(result.moving.maxAngle<15&&result.moving.maxStep<.08)
