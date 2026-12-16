// Identical unscaled panel strokes on the destination or on a small offscreen surface.
import {load,fake,stage,scratch,record} from './setup.mjs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const {render}=await load('screen'),dir=join(scratch,'cache-control')
stage(dir)
function factory(cached){
  return 'export function createScene(config){return {'+
    'snapshot(){return {score:0,status:"playing",target:5}},step(){},reset(){},draw(ctx){'+
    'ctx.fillStyle="#101010";ctx.fillRect(0,0,960,540);'+
    'const pane=g=>{g.fillStyle="#101010";g.fillRect(0,0,480,240);g.fillStyle="#e5ecea";'+
    'for(let i=0;i<7;i++)for(let j=0;j<7;j++)g.fillRect((config.world==="ink"?0:240)+15+i*30,15+j*30,15,15)};'+
    (cached?'const buf=document.createElement("canvas");buf.width=480;buf.height=240;pane(buf.getContext("2d"));ctx.drawImage(buf,240,150)':
      'ctx.save();ctx.translate(240,150);pane(ctx);ctx.restore()')+'}}}'
}
const rows=['direct','cached'].map((engine,i)=>{
  const hash=Object.values(fake(dir,engine,factory(i===1)))[0]
  const config={engine,seed:42,difficulty:'normal',target:5,pattern:'sweep',world:'ink',feel:'flow'}
  return {D:{bound:true,config},runtime:hash,E:{artInput:{ticks:Array(60).fill(1),actual:Array(60).fill(0)}}}
})
render(dir,rows)
const [direct,cached]=rows.map(x=>x.E.art.screenWorld)
assert.equal(direct.geometryEffect,true)
assert.equal(cached.geometryEffect,false)
assert.equal(cached.stable,true)
assert.equal(cached.pixels.changed,true)
assert.deepEqual(direct.pixels.distance,cached.pixels.distance)
assert.deepEqual(cached.structural.distance,[null,null,null])
const select=x=>({stable:x.stable,strongEdges:x.pixels.distance,structure:x.structural.distance,geometry:x.geometryEffect})
const result={syntheticOnly:true,width:480,height:240,drawnSquares:49,worldSwitch:'whole panel motif moved laterally',
  direct:select(direct),viaSmallCanvas:select(cached),changedScoring:false}
record('cache.json',result)
console.log(result)
