import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferGeometry,Float32BufferAttribute} from 'three'
import {Structure,deform,bindSkin} from '../src/structure.js'
import {garage} from '../src/garage.js'
import {step} from '../src/config.js'

function settle(spec,point,impulse){
  const s=new Structure(spec)
  s.hit(...point,...impulse)
  for(let n=0;n<60;n++)s.step(step)
  return s.frame()
}
const hit=(g,index,j)=>settle(g,g.parts[index][0],[0,0,-Math.sign(g.parts[index][0][2])*j])

test('same axial bumper impulse yields the coupe, van, pickup and tractor by different amounts',()=>{
  const frames=garage.map(g=>hit(g,0,12000))
  const [coupe,pickup,van,tractor]=frames.map((f,i)=>f.front*garage[i].scale[2])
  assert.ok(coupe>van+.025&&van>pickup+.025&&pickup>tractor+.08)
  assert.ok(tractor>0&&frames[3].broken===0)
  assert.ok(frames[0].broken>0&&frames[0].parts[2]===1)
  assert.ok(frames[1].parts[2]<1&&frames[3].parts[0]<1)
  const nose=hit(garage[3],0,18000),tail=hit(garage[0],1,18000)
  assert.ok(tail.rear>4*nose.front*garage[3].scale[2])
  assert.ok(tail.parts[3]===1&&tail.front<.01)
})

test('the tailgate, right cargo door and visor respond to their actual mounting zones',()=>{
  const [,pickup,van,tractor]=garage
  const tailgate=hit(pickup,3,9000)
  assert.ok(tailgate.parts[3]===1&&tailgate.parts[1]<1)
  const [x,y,z]=van.parts[3][0]
  const left=settle(van,[-x,y,z],[0,0,-6000]),right=hit(van,3,6000)
  assert.ok(left.parts[3]<.6&&right.parts[3]===1)
  const rear=hit(tractor,1,40000),visor=hit(tractor,3,18000)
  assert.ok(rear.parts[1]===1&&rear.parts[3]<1)
  assert.ok(visor.parts[3]===1&&visor.parts[1]<.01)
})

test('both tandem axle stations can damage the near-side wheel group',()=>{
  const g=garage[3]
  for(let i=2;i<g.hubs.length;i++){
    const [x,z,r]=g.hubs[i]
    const {wear}=settle(g,[x,r,z],[-Math.sign(x)*13000,0,0])
    const near=2+i%2
    assert.ok(wear[near]>.2&&wear[near]>wear[near^1]&&wear[0]+wear[1]<.02)
  }
})

test('compressed spans raise a welded crease and restore the exact undeformed skin on rewind',()=>{
  const geo=new BufferGeometry()
  const rest=[0,.81,-2.4, 0,.81,-2.175, .1,.81,-2.175,
              .1,.81,-2.175, 0,.81,-2.175, 0,.81,-1.95]
  const attr=new Float32BufferAttribute(rest,3)
  geo.setAttribute('position',attr);geo.computeVertexNormals()
  bindSkin(geo)
  const before=attr.array.slice(),after=hit(garage[0],0,12000)
  deform(geo,after)
  const bent=attr.array.slice()
  assert.ok(bent[4]>(bent[1]+bent[16])*.5+.055)
  assert.deepEqual(bent.slice(3,6),bent.slice(12,15))
  assert.ok(geo.attributes.normal.array.every(Number.isFinite))
  deform(geo,null);assert.deepEqual(attr.array,before)
  deform(geo,after);assert.deepEqual(attr.array,bent)
})
