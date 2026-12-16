// 从已交付目录和原始时间轴定位。仅读取生产模块，重演本身不依赖测试控制器。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {clipFile} from '../series.mjs'
import {posts} from '../season6/catalog.mjs'
import {resolve} from '../season6/source.mjs'
import {sceneModule,work,sha,keys as names,decode,hz,fps} from '../season6/performance.mjs'
import {compact,readRecipe} from '../../forge/all.mjs'
import {signature,lookup} from '../model.mjs'
import {takeOver} from '../takeover.mjs'
import {stories} from './manifest.mjs'
import {takes,split} from './takes.mjs'

export {work,sha,names,decode,hz,fps}
export const output=fileURLToPath(new URL('./reels/',import.meta.url))
export const root=rel=>new URL(rel,import.meta.url)
export const hash=x=>sha(JSON.stringify(x))
export const paths=['a','b']
const dir='../season6/'
const timelines=JSON.parse(readFileSync(root(dir+'timeline.json')))
export const sourceCatalog=new Map(posts.map(post=>[post.id,{post,dir,t:timelines[post.id]}]))
const engines=stories.map(s=>resolve(sourceCatalog.get(s.id).post).config.engine)
assert.equal(new Set(engines).size,stories.length)
assert.deepEqual(stories.map(s=>s.id).sort(),Object.keys(takes).sort())
export function unpack(runs){
  const masks=[]
  for(const [m,n] of runs){
    assert.ok(Number.isInteger(m)&&m>=0&&m<32&&Number.isInteger(n)&&n>0&&n<=3600)
    for(let i=0;i<n;i++)masks.push(m)
  }
  return masks
}
export function pack(masks){
  const runs=[]
  for(const m of masks){
    if(runs.at(-1)?.[0]===m)runs.at(-1)[1]++
    else runs.push([m,1])
  }
  assert.deepEqual(unpack(runs),masks)
  return runs
}

export async function openSource(id){
  const {post,dir,t}=sourceCatalog.get(id)
  const recipe={version:1,ids:post.ids,options:post.options}
  const plan=readRecipe(recipe)
  const p={...post,config:plan.config,recipe:compact(plan)}
  assert.deepEqual(p.ids,t.ids)
  const entry=lookup.get(id)
  if(entry)assert.deepEqual([entry.ids,entry.config,signature(entry.recipe)],[p.ids,p.config,t.sig],id+' 发现页配方不一致')
  assert.equal(signature(p.recipe),t.sig,id+' 原片玩法签名变化')
  assert.equal(t.stride,2)
  const masks=unpack(t.runs)
  const {modulePath,moduleURL,moduleSha256}=sceneModule(p.config.engine)
  const {createScene}=await import(moduleURL)
  const at=frame=>takeOver(createScene,p,{[id]:t},frame/fps)
  const original=dir+'reels/'+id+'.mp4'
  if(entry)assert.equal(new URL(original,import.meta.url).href,new URL('../'+clipFile(id)+'.mp4',import.meta.url).href)
  const source={id,original,recipe,config:p.config,signature:t.sig,
    videoSha256:sha(readFileSync(root(original))),modulePath,moduleSha256,timelineHash:hash(t)}
  return {p,t,masks,moduleURL,source,at,createScene}
}

export async function prepare(story){
  const {id}=story
  const {p,t,masks,moduleURL,source,at}=await openSource(id)
  const plan=split(id,masks),{tick,steps,poster}=plan
  const frame=(tick-t.firstTick)/t.stride
  assert.ok(frame>0&&frame<t.frames&&Number.isInteger(frame),id)
  assert.ok(steps%2===0&&poster%2===0&&poster>0&&poster<=steps)
  const frames=steps/2+1
  const start=at(frame)
  assert.deepEqual([start.frame,start.tick],[frame,tick])
  const before=start.scene.snapshot()
  assert.ok(before.score>0&&before.status==='playing')
  assert.ok(frames/fps>=2.6&&frames/fps<=5)
  const segment={id,source,frame,tick,seconds:frame/fps,steps,frames,duration:frames/fps,
    posterFrame:poster/2,score:before.score,startHash:hash(before),branches:{}}
  for(const side of paths){
    const stream=plan[side]
    assert.ok(stream.length===steps&&stream.filter(Boolean).length>=2)
    const {scene}=at(frame)
    assert.deepEqual(scene.snapshot(),before)
    const transcript=[hash(before)],scoreChanges=[]
    let state=before
    for(const [i,m] of stream.entries()){
      scene.step(1/hz,decode(m))
      const prev=state
      state=scene.snapshot()
      assert.equal(state.status,'playing',id+' '+side+' 片内已结束')
      transcript.push(hash(state))
      if(prev.score!==state.score)scoreChanges.push([i+1,state.score])
    }
    segment.branches[side]={runs:pack(stream),scoreChanges,endScore:state.score,
      endHash:hash(state),traceHash:hash(transcript)}
    assert.equal(story[side].video,'./reels/'+id+'-'+side+'.mp4')
    assert.equal(story[side].poster,'./reels/'+id+'-'+side+'.jpg')
  }
  segment.firstDifferentInput=plan.a.findIndex((m,i)=>m!==plan.b[i])+1
  assert.ok(segment.firstDifferentInput>0&&segment.firstDifferentInput<=poster)
  assert.deepEqual(plan.a,masks.slice(tick,tick+steps))
  assert.equal(plan.a.reduce((n,m,j)=>n+(m!==plan.b[j]),0),1)
  assert.notEqual(segment.branches.a.endHash,segment.branches.b.endHash)
  return {segment,config:p.config,moduleURL,lead:pack(masks.slice(0,tick))}
}
export async function sources(){
  const out=[]
  for(const story of stories)out.push(await prepare(story))
  return out
}
