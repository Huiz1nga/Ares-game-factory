import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferGeometry,Float32BufferAttribute} from 'three'
import {Structure,bindSkin,deform} from '../src/structure.js'
import {Soil,nx,x0,z0,bias,scale,unit} from '../src/soil.js'
import {surface} from '../src/course.js'
import {step} from '../src/config.js'

function settle(s,...hit){
  s.hit(...hit)
  for(let j=0;j<60;j++)s.step(step)
  return s.frame()
}
const front=(impulse,s=new Structure())=>settle(s,0,.46,-2.4,0,0,impulse)

test('light contact rebounds, harder impacts yield members and progressively break mounts',()=>{
  const scrape=front(2000),medium=front(7000),strong=front(12000),severe=front(19000)
  assert.ok(scrape.front<.01&&scrape.parts[0]<.1)
  assert.equal(scrape.broken,0)
  assert.ok(medium.front>.07&&medium.front<strong.front&&strong.front<severe.front)
  assert.equal(medium.parts[0],1)
  assert.ok(medium.parts[2]<1)
  assert.equal(strong.parts[2],1)
  assert.ok(severe.broken>0&&severe.rear<.01)
  const rear=settle(new Structure(),0,.46,2.4,0,0,-15000)
  assert.ok(rear.rear>.15&&rear.front<.01)
  assert.deepEqual(rear.parts.map(value=>value>=.999),[false,true,false,true])
})

test('roof and wheel damage stay local and saved frames survive later impacts',()=>{
  const s=new Structure()
  const wheel=settle(s,-.945,.42,-1.43,12000,0,0)
  assert.ok(wheel.wear[0]>.8&&wheel.wear[0]>wheel.wear[1]&&wheel.wear[0]>wheel.wear[2])
  const saved=wheel.nodes.slice()
  assert.equal(s.frame(),wheel)
  const roof=settle(s,0,1.34,0,0,-12000,0)
  assert.ok(roof.roof>.12&&roof.broken>wheel.broken)
  assert.ok(roof.wear[0]>=wheel.wear[0])
  assert.deepEqual(wheel.nodes,saved)
  const next=front(15000,s)
  assert.ok(next.roof>=roof.roof&&next.broken>=roof.broken)
  assert.ok(next.nodes.every(Number.isFinite))
})

test('deformation respects welded seams, cached poses and exact rewind of positions and normals',()=>{
  const g=new BufferGeometry()
  const rest=[-.9,.38,-2.4,0,.3,-2.4,0,.67,-2.4, 0,.67,-2.4,0,.3,-2.4,.9,.38,-2.4]
  g.setAttribute('position',new Float32BufferAttribute(rest,3))
  g.setAttribute('rest',new Float32BufferAttribute(rest,3))
  g.computeVertexNormals()
  const {position,normal}=g.attributes
  const initial=position.array.slice(),normals=normal.array.slice()
  bindSkin(g)
  const s=new Structure(),before=s.frame(),after=front(15000,s)
  deform(g,after)
  const saved=position.array.slice(),version=position.version
  assert.notDeepEqual(saved,initial)
  assert.deepEqual(saved.slice(6,9),saved.slice(9,12))
  assert.ok(normal.array.every(Number.isFinite))
  assert.notDeepEqual(normal.array,normals)
  deform(g,after)
  assert.equal(position.version,version)
  deform(g,before)
  assert.deepEqual(position.array,initial)
  assert.deepEqual(normal.array,normals)
  deform(g,after)
  assert.deepEqual(position.array,saved)
})

test('mud ruts respond to load and slip, accumulate, raise shoulders and rewind without changing physics',()=>{
  const s=new Soil(),x=-24,z=20
  assert.equal(surface(x,z),1)
  assert.equal(surface(-18,z),0)
  const index=(x-x0)*scale+(z-z0)*scale*nx
  const stamp=(x,load,slip,t)=>s.press(x,z,load,slip,.11,t)
  stamp(x,0,.5,1)
  assert.equal(s.depth(x,z),0)
  stamp(-18,3600,.6,1)
  stamp(-25,1600,.6,1)
  stamp(-23,3600,0,1)
  stamp(x,3600,.6,1)
  const first=s.depth(x,z)
  for(const other of [-18,-25,-23])assert.ok(first>s.depth(other,z))
  assert.ok(s.sample(x+.25,z)<0)
  for(let j=0;j<80;j++)stamp(x,3600,.6,2+j*step)
  const final=s.depth(x,z)
  assert.ok(final>first&&final<.16)
  for(const [time,depth] of [[0,0],[1,first],[3,final],[1,first]]){
    const displayed=(s.raster(time)[index]-bias)*unit
    assert.ok(Math.abs(displayed-depth)<unit)
    assert.equal(s.depth(x,z),final)
  }
})

