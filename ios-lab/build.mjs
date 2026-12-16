// Rebuilds a standalone Xcode handoff and its local browser reference.
// When copied to the Mac without the web repo, the packaged sources remain sufficient.
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir,copyFile,access} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const root=new URL('./',import.meta.url)
const at=p=>new URL(p,root)
const get=p=>readFile(at(p),'utf8')
const put=(p,s)=>writeFile(at(p),s)
const hash=b=>createHash('sha256').update(b).digest('hex')
const available=async p=>{try{await access(at(p));return true}catch{return false}}
await mkdir(at('Pocket/Media/'),{recursive:true})
await mkdir(at('Pocket/Source/'),{recursive:true})
let original=await available('../studio/highlights/model.mjs')
if(original){
  const {lookup}=await import('../studio/highlights/model.mjs')
  const {makePortable}=await import('../studio/highlights/portable/index.mjs')
  const {createScene}=await import('../production/forge/traverse/index.mjs')
  const tape=JSON.parse(await get('../studio/highlights/season13/timeline.json'))['clip-90']
  assert.equal(tape.sig,'traverse/alpine/flow/sweep/normal/171/5')
  await put('Shared/Original.js',createScene.toString()+'\n')
  await put('Shared/Tape.json',JSON.stringify(tape.runs)+'\n')
  const catalog=[]
  for(const n of [90,89,41,91]){
    const post=lookup.get('clip-'+n)
    const {html}=await makePortable(post.recipe)
    const key='clip-'+n
    const actual=JSON.parse(html.match(/<script type="application\/json" id="zc-config">([^<]+)</)[1])
    assert.deepEqual(actual,post.config)
    await put('Pocket/Media/'+key+'.html',html)
    const source='../studio/highlights/'+(n===41?'season4':'season13')+'/reels/'+key
    for(const ext of ['.mp4','.jpg'])await copyFile(at(source+ext),at('Pocket/Media/'+key+ext))
    catalog.push({id:n,name:post.title,config:actual,htmlSHA256:hash(html),reelSHA256:hash(await readFile(at(source+'.mp4')))})
  }
  await put('Pocket/Media/Catalog.json',JSON.stringify(catalog,null,2)+'\n')
}
const tape=(await get('Shared/Tape.json')).trim()
const core=(await get('Shared/Trail.src.js')).replace('__ORIGINAL_TAPE__',tape)
const scene=(await get('Shared/Original.js')).trim()
assert.match(scene,/^function createScene\(config\)/)
const enhanced=scene.replace('return {step,draw,snapshot,reset}', 'return {step,draw,snapshot,reset,route:legs}')
  .replace('if(!skyLayer){','const density=ctx.getTransform().a; if(!skyLayer||skyLayer.width!==Math.round(1180*density)){')
  .replace('new OffscreenCanvas(1180,284)','new OffscreenCanvas(Math.round(1180*density),Math.round(284*density))')
  .replace("c=skyLayer.getContext('2d');","c=skyLayer.getContext('2d');c.scale(density,density);")
  .replace('c.drawImage(skyLayer,offset,0)','c.drawImage(skyLayer,offset,0,1180,284)')
assert.ok(enhanced.includes('c.scale(density,density)')&&enhanced.includes('route:legs'))
const script=core.replace('// __ORIGINAL_SCENE__',()=>enhanced)
assert.ok(script.includes('function createScene(config)'))
await put('Pocket/Media/Trail.js',script)
const common=await get('Shared/Mountain.glsl')
const vertex=`#version 300 es
precision highp float;
void main() {
  vec2 position = vec2(gl_VertexID==1?3.0:-1.0,gl_VertexID==2?3.0:-1.0);
  gl_Position=vec4(position,0.0,1.0);
}`
const fragment=`#version 300 es
precision highp float;
uniform vec4 u[9];
out vec4 pixel;
${common}
void main(){
  vec2 point=gl_FragCoord.xy/u[6].xy;
  pixel=vec4(alpineFrame(vec2(point.x,1.0-point.y),u[0],u[1],u[2],u[3],u[4],u[5],u[6],u[7],u[8]),1.0);
}`
const metal=`// Generated from Shared/Mountain.glsl. Do not edit the generated file.
#include <metal_stdlib>
using namespace metal;
${common.replace(/\bvec([234])\b/g,'float$1')}
vertex float4 summitVertex(uint index [[vertex_id]]) {
  return float4(index==1?3.0:-1.0,index==2?3.0:-1.0,0.0,1.0);
}
fragment float4 summitFragment(float4 position [[position]],constant float4* u [[buffer(0)]]) {
  float2 point=position.xy/u[6].xy;
  return float4(alpineFrame(point,u[0],u[1],u[2],u[3],u[4],u[5],u[6],u[7],u[8]),1.0);
}
`
await put('Pocket/Source/Summit.metal',metal)
const paired=hash([script,common,vertex,'clip-90-shared-v1'].join('\n'))
await put('Pocket/Media/PairID.txt',paired+'\n')
const client=(await get('Shared/Bench.js')).replace('__PAIR_ID__',paired)
const web=(await get('Shared/Studio.src.html'))
  .replace('/*__TRAIL__*/',()=>script)
  .replace('__VERTEX__',()=>JSON.stringify(vertex))
  .replace('__FRAGMENT__',()=>JSON.stringify(fragment))
  .replace('/*__BENCH__*/',()=>client)
assert.ok(!web.includes('__TRAIL__'))
await put('Pocket/Media/Studio.html',web)
console.log('Rebuilt',fileURLToPath(at('Pocket/Media/Studio.html')),Buffer.byteLength(web),hash(web))
