// 从已交付目录和原始时间轴定位。仅读取生产模块，重演本身不依赖测试控制器。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {posts,clipFile} from '../series.mjs'
import {stories as first} from '../stories/manifest.mjs'
import {compact,readRecipe} from '../../forge/all.mjs'
import {signature,lookup} from '../model.mjs'
import {takeOver} from '../takeover.mjs'
import {stories} from './manifest.mjs'
import {takes,split} from './takes.mjs'

export const work=fileURLToPath(new URL('../../../.local/branches2/',import.meta.url))
export const output=fileURLToPath(new URL('./reels/',import.meta.url))
export const root=rel=>new URL(rel,import.meta.url)
export const sha=b=>createHash('sha256').update(b).digest('hex')
export const hash=x=>sha(JSON.stringify(x))
export const names=['left','right','up','down','action']
export const decode=mask=>Object.fromEntries(names.map((key,i)=>[key,Boolean(mask&(1<<i))]))
export const paths=['a','b']
export const hz=60,fps=30
const timelines=new Map()
export const sourceCatalog=new Map(posts.map(post=>{
  const dir='../'+post.base.replace(/^\.\//,'')
  const path=dir+'timeline.json'
  if(!timelines.has(path))timelines.set(path,JSON.parse(readFileSync(root(path))))
  return [post.id,{post,dir,t:timelines.get(path)[post.id]}]
}))
assert.ok(sourceCatalog.size>=52)
const oldEngines=new Set(first.map(s=>lookup.get(s.id).config.engine))
const engines=stories.map(s=>lookup.get(s.id).config.engine)
assert.deepEqual([...engines].sort(),['aim','deck','drive','idle','jump','logic','merge','pulse'])
assert.ok(engines.every(x=>!oldEngines.has(x)))
assert.equal(new Set([...engines,...oldEngines]).size,21)
assert.equal(new Set([...first,...stories].map(s=>s.id)).size,21)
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
  assert.ok(entry)
  assert.deepEqual([entry.ids,entry.config,signature(entry.recipe)],[p.ids,p.config,t.sig],id+' 发现页配方不一致')
  assert.equal(signature(p.recipe),t.sig,id+' 原片玩法签名变化')
  assert.equal(t.stride,2)
  const masks=unpack(t.runs)
  const modulePath='production/forge/'+p.config.engine+'/index.mjs'
  const bytes=readFileSync(root('../../../'+modulePath))
  const moduleURL='data:text/javascript;base64,'+bytes.toString('base64')
  const {createScene}=await import(moduleURL)
  const at=frame=>takeOver(createScene,p,{[id]:t},frame/fps)
  const original=dir+'reels/'+id+'.mp4'
  assert.equal(new URL(original,import.meta.url).href,new URL('../'+clipFile(id)+'.mp4',import.meta.url).href)
  const source={id,original,recipe,config:p.config,signature:t.sig,
    videoSha256:sha(readFileSync(root(original))),modulePath,moduleSha256:sha(bytes),timelineHash:hash(t)}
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
  assert.notEqual(segment.branches.a.endHash,segment.branches.b.endHash)
  return {segment,config:p.config,moduleURL,lead:pack(masks.slice(0,tick))}
}
export async function sources(){
  const out=[]
  for(const story of stories)out.push(await prepare(story))
  return out
}
