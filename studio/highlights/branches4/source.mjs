// 从已经登记的原片取同一个接手点，所有动作来自第七季的双路输入。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {clipFile} from '../series.mjs'
import {clips,posts} from '../season7/manifest.mjs'
import {readRecipe} from '../../forge/all.mjs'
import {signature,lookup} from '../model.mjs'
import {takeOver} from '../takeover.mjs'
import {stories} from './manifest.mjs'

export const hz=60,fps=30,names=['left','right','up','down','action']
export const decode=m=>Object.fromEntries(names.map((k,i)=>[k,!!(m&1<<i)]))
export const sha=b=>createHash('sha256').update(b).digest('hex')
export const output=fileURLToPath(new URL('./reels/',import.meta.url))
export const root=rel=>new URL(rel,import.meta.url)
export const hash=x=>sha(JSON.stringify(x))
export const paths=['a','b']
const dir='../season7/'
const read=f=>JSON.parse(readFileSync(root(dir+f+'.json')))
const timelines=read('timeline'),choices=read('choices'),origins=read('origins')
assert.deepEqual(stories.map(s=>s.id),choices.map(c=>c.id))
assert.equal(new Set(stories.map(s=>s.id)).size,6)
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
  const post=posts.find(p=>p.id===id),clip=clips.find(c=>c.id===id)
  const t=timelines[id],choice=choices.find(c=>c.id===id),origin=origins.find(o=>o.id===id)
  const recipe={version:1,ids:post.ids,options:post.options}
  const p=lookup.get(id)
  assert.deepEqual(recipe,clip.recipe)
  assert.deepEqual(readRecipe(recipe).config,clip.config)
  assert.deepEqual([p.ids,p.config,signature(p.recipe)],[t.ids,clip.config,t.sig])
  assert.deepEqual([t.firstTick,t.lastTick,t.frames,t.stride],[clip.firstTick,clip.lastTick,clip.frames,2])
  const original=dir+'reels/'+id+'.mp4'
  assert.equal(root(original).href,root('../'+clipFile(id)+'.mp4').href)
  const videoSha256=sha(readFileSync(root(original)))
  assert.equal(videoSha256,origin.media[clip.video])
  const modulePath='production/forge/'+p.config.engine+'/index.mjs'
  const bytes=readFileSync(root('../../../'+modulePath))
  const moduleSha256=sha(bytes)
  assert.deepEqual({path:modulePath,sha256:moduleSha256},origin.component,'引擎已变动，请保留原记录并独立核验')
  const moduleURL='data:text/javascript;base64,'+bytes.toString('base64')
  const {createScene}=await import(moduleURL)
  const at=frame=>takeOver(createScene,p,{[id]:t},frame/fps)
  const masks=unpack(t.runs)
  assert.deepEqual(masks,[...unpack(choice.beforeRuns),...unpack(choice.afterRuns)])
  assert.equal(masks.length,t.lastTick)
  assert.equal(choice.traceHash,origin.traceHash)
  const source={id,original,recipe,config:p.config,signature:t.sig,videoSha256,modulePath,moduleSha256,timelineHash:hash(t)}
  return {p,t,masks,moduleURL,source,at,createScene,clip,choice}
}
export function walk(scene,keys){
  const states=[scene.snapshot()],events=[],scoreChanges=[]
  for(const [i,m] of keys.entries()){
    const prev=states.at(-1)
    scene.step(1/hz,decode(m))
    const s=scene.snapshot()
    assert.equal(s.tick,prev.tick+1)
    assert.equal(s.status,'playing')
    states.push(s)
    if(s.serial!==prev.serial)events.push([s.tick,s.event,s.score,s.lastCell??s.message])
    if(s.score!==prev.score)scoreChanges.push([i+1,s.score])
  }
  const end=states.at(-1),traceHash=hash(states.map(hash))
  return {states,end,events,branch:{runs:pack(keys),scoreChanges,endScore:end.score,endHash:hash(end),traceHash}}
}
export async function prepare(story){
  const {id}=story
  const {p,t,masks,moduleURL,source,at,createScene,clip,choice:q}=await openSource(id)
  const {frame,tick,seconds}=clip.handoff
  const start=at(frame),before=start.scene.snapshot(),startHash=hash(before)
  assert.deepEqual([start.frame,start.tick,before.status,startHash,tick],[frame,tick,'playing',q.startHash,q.before.tick])
  const full=walk(createScene(p.config),masks)
  assert.equal(full.branch.traceHash,q.traceHash)
  assert.deepEqual(full.events,q.maskEvents)
  assert.deepEqual(full.states[tick],before)
  const a=masks.slice(tick),alt=unpack(q.alternateRuns),steps=a.length,frames=steps/2+1
  assert.equal(frame+frames,t.frames)
  assert.equal(tick,t.firstTick+frame*t.stride)
  // 先复核原始 B 的最后一步。只允许在松键尾巴对齐，不能剪掉动作或插入静帧。
  const raw=walk(at(frame).scene,alt)
  assert.equal(raw.branch.endHash,q.altHash)
  assert.equal(raw.branch.traceHash,q.alternateTraceHash)
  assert.deepEqual(raw.events,q.alternateEvents)
  assert.ok(alt.slice(steps).every(m=>m===0))
  const b=Array.from({length:steps},(_,i)=>alt[i]??0)
  const confirm=raw.events.find(e=>e[1]==='bank'&&e[0]>clip.hero.tick&&e[0]<clip.hero.tick+60)
  // 二次入库选卸货金环合拢前，分批配对选短路线首次入库，其余沿用原片精彩帧。
  const banks=full.events.filter(e=>e[1]==='bank'&&e[0]>tick)
  const heroTick=banks.length>1?banks.at(-1)[0]-26:confirm?.[0]??clip.hero.tick
  const posterFrame=Math.ceil((heroTick-tick)/2)
  const segment={id,source,frame,tick,seconds,steps,frames,duration:frames/fps,posterFrame,score:before.score,startHash,branches:{}}
  const notes={id,seek:clip.handoff.seek,choiceHash:hash(q),comparison:{},events:{}}
  for(const side of paths){
    const stream=side==='a'?a:b
    const {scene}=at(frame)
    assert.deepEqual(scene.snapshot(),before)
    const {branch,events,end,states}=walk(scene,stream)
    if(side==='a'){
      assert.equal(branch.endHash,q.endHash)
      assert.deepEqual(states,full.states.slice(tick))
    }else{
      assert.deepEqual(events,raw.events)
      assert.deepEqual(states.slice(0,alt.length+1),raw.states.slice(0,steps+1))
      const outcome=s=>[s.score,s.stock,s.load,s.lives,s.selected,s.water,s.event,s.capacity,s.cargo,s.history,s.rescues,s.pried,s.bubbles]
      assert.deepEqual(outcome(end),outcome(raw.end))
      notes.comparison={originalEnd:raw.end.tick,originalEndHash:q.altHash,originalTraceHash:q.alternateTraceHash,
        releaseAdjustment:steps-alt.length,alignedEnd:end.tick}
      if(typeof end.air==='number'){
        notes.comparison.airBefore=raw.end.air
        notes.comparison.airAfter=end.air
      }
    }
    notes.events[side]=events
    segment.branches[side]=branch
    assert.equal(story[side].video,'./reels/'+id+'-'+side+'.mp4')
    assert.equal(story[side].poster,'./reels/'+id+'-'+side+'.jpg')
  }
  segment.firstDifferentInput=a.findIndex((m,i)=>m!==b[i])+1
  const d=segment.firstDifferentInput
  assert.equal(tick+d,q.differencesAtStep)
  assert.ok(d>0&&d<=posterFrame*2&&posterFrame<frames)
  assert.ok(segment.branches.a.endScore>segment.branches.b.endScore)
  notes.diverge={tick:tick+d,seconds:(d-1)/hz,firstVisibleFrame:Math.ceil(d/2),a:a[d-1],b:b[d-1]}
  return {segment,config:p.config,moduleURL,lead:q.beforeRuns,notes}
}
export async function sources(){
  const out=[]
  for(const story of stories)out.push(await prepare(story))
  return out
}
