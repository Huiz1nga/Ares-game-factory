// 老素材只读。对照录制时随片提供的场景函数和当前组件。
// 逐步审阅差异，只允许输出文本变动。此检查不会让正式源码指纹检查通过。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {read,hash,digest,decode,expand,base} from '../choreography.mjs'
import {clips} from '../manifest.mjs'
import {lookup,signature} from '../../model.mjs'
import {moments,momentTime} from '../../moments.mjs'
import {takeOver} from '../../takeover.mjs'
import {decorate} from '../../../forge/finish.mjs'

import {isolated} from './headless.mjs'
const sceneText=readFileSync(base('scenes.js'),'utf8')
const loadSource=path=>readFileSync(base('../../../'+path),'utf8')
const archived=(anchor,end)=>{
  const from=sceneText.indexOf(anchor)
  assert.ok(from>0)
  const to=sceneText.indexOf(end,from)
  assert.ok(to>from)
  return sceneText.slice(from+anchor.length,to)
}
const timeline=read('timeline.json'),choices=read('choices.json'),origins=read('origins.json')
const art=origins[0].art
const oldArt=archived('const bind=(',')\n    let draws=0')
assert.equal(hash(oldArt),art.fnSha256)
const artSource=loadSource(art.path)
const {withQuestArt}=await import('data:text/javascript;base64,'+Buffer.from(artSource).toString('base64'))
const newArt=withQuestArt.toString()
const changed={originalArt:art,currentArt:{path:art.path,sha256:hash(artSource),fnSha256:hash(newArt)},rows:[]}
const sourceCode=new Map()
for(const [index,c] of clips.entries()){
  const p=lookup.get(c.id),o=origins[index],q=choices[index],t=timeline[c.id]
  const liveText=loadSource(o.component.path),{createScene}=await import('data:text/javascript;base64,'+Buffer.from(liveText).toString('base64'))
  assert.equal(signature(p.recipe),t.sig)
  assert.deepEqual(p.config,c.config)
  assert.equal(o.id,c.id)
  const start=c.engine+':function nativeClip(config){\n    const create=('
  const oldEngine=archived(start,')\n    const bind=')
  const currentEngine=createScene.toString()
  const reconstructed=liveText.replace(currentEngine,()=>oldEngine)
  assert.equal(hash(reconstructed),o.component.sha256,'存档中的场景函数不能还原原始组件指纹')
  const original=(await import('data:text/javascript;base64,'+Buffer.from(reconstructed).toString('base64'))).createScene
  sourceCode.set(c.id,{oldEngine,currentEngine})
  const record={id:c.id,engine:c.engine,oldSource:o.component.sha256,liveSource:hash(liveText),paths:[]}
  for(const [name,suffix,end] of [['main',q.afterRuns,q.endHash],['other',q.alternateRuns,q.altHash]]){
    const keys=expand([...q.beforeRuns,...suffix])
    const before=original(p.config),after=createScene(p.config)
    const previous=[],now=[],differences=[]
    for(let k=0;k<=keys.length;k++){
      if(k){
        const input=decode(keys[k-1])
        before.step(1/60,input)
        after.step(1/60,input)
      }
      const a=before.snapshot(),b=after.snapshot()
      previous.push(digest(a));now.push(digest(b))
      if(previous[k]!==now[k]){
        const fields=[...new Set([...Object.keys(a),...Object.keys(b)])].filter(key=>JSON.stringify(a[key])!==JSON.stringify(b[key]))
        assert.deepEqual(fields,['hint'],'检测到实质性变化')
        differences.push({tick:k,before:a.hint,after:b.hint})
      }
    }
    assert.equal(previous.at(-1),end)
    if(name==='main'){
      assert.equal(digest(previous),o.traceHash)
      assert.equal(digest(now),o.traceHash)
      for(let f=0;f<t.frames;f++){
        const hand=takeOver(decorate(withQuestArt(createScene),false),p,timeline,(f+.5)/30)
        assert.equal(hand.tick,t.firstTick+f*t.stride)
        assert.equal(digest(hand.scene.snapshot()),previous[hand.tick])
      }
    }else assert.equal(digest(previous.slice(c.handoff.tick)),q.alternateTraceHash)
    const live=takeOver(decorate(withQuestArt(createScene),false),p,timeline,momentTime(moments.get(c.id)))
    assert.equal(digest(live.scene.snapshot()),q.startHash)
    for(const mask of expand(suffix))live.scene.step(1/60,decode(mask))
    const final=live.scene.snapshot()
    assert.equal(digest(final),now.at(-1))
    record.paths.push({name,ticks:keys.length,differences,originalEnd:end,liveEnd:now.at(-1),liveHint:final.hint,
      status:final.status,score:final.score,fullTrace:digest(now)})
  }
  changed.rows.push(record)
}
await isolated(async({request,evaluate,product})=>{
  changed.product=product
  // 录制设置为标准宽度、允许动态效果。逐个像素比较新旧组件在原分辨率下的所有录制帧。
  await request('Emulation.setDeviceMetricsOverride',{width:1366,height:840,deviceScaleFactor:1,mobile:false})
  await request('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'no-preference'}]})
  for(const [i,c] of clips.entries()){
    const row=changed.rows[i],t=timeline[c.id],q=choices[i]
    const {oldEngine,currentEngine}=sourceCode.get(c.id)
    const module=(engine,art)=>'data:text/javascript;base64,'+Buffer.from('export const make=('+art+')('+engine+')').toString('base64')
    for(const [k,suffix] of [q.afterRuns,q.alternateRuns].entries()){
      const keys=expand([...q.beforeRuns,...suffix])
      const frames=k?[c.handoff.tick,keys.length]:Array.from({length:t.frames},(_,i)=>t.firstTick+i*t.stride)
      const pixels=await evaluate(async({a,b,config,keys,frames})=>{
        const scenes=[]
        for(const path of [a,b]){
          const {make}=await import(path)
          const cv=document.createElement('canvas')
          cv.width=1280;cv.height=720
          const ctx=cv.getContext('2d',{alpha:false,willReadFrequently:true})
          ctx.scale(4/3,4/3)
          scenes.push({game:make(config),ctx})
        }
        let t=0,changedPixels=0,worst=0
        for(const tick of frames){
          while(t<tick){
            const m=keys[t++]
            const input={left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)}
            for(const {game} of scenes)game.step(1/60,input)
          }
          const [x,y]=scenes.map(({game,ctx})=>{
            game.draw(ctx)
            return new Uint32Array(ctx.getImageData(0,0,1280,720).data.buffer)
          })
          let d=0
          for(let j=0;j<x.length;j++)if(x[j]!==y[j])d++
          changedPixels+=d
          worst=Math.max(worst,d)
        }
        return {compared:frames.length,changedPixels,worst}
      },{a:module(oldEngine,oldArt),b:module(currentEngine,newArt),config:c.config,keys,frames})
      row.paths[k].pixels=pixels
      assert.equal(pixels.changedPixels,0,c.id+' 录制画面发生变化')
    }
    console.log(c.id,'轨迹和接手一致，逐像素核对',t.frames,'帧，另核对反例接手点与终点。提示文本差异',row.paths.flatMap(p=>p.differences))
  }
})
assert.equal(hash(loadSource(art.path)),changed.currentArt.sha256)
for(const [i,o] of origins.entries())assert.equal(hash(loadSource(o.component.path)),changed.rows[i].liveSource)
const file=new URL('./matched.json',import.meta.url)
if(process.argv.includes('--record'))writeFileSync(file,JSON.stringify(changed,null,2)+'\n',{flag:'wx'})
else assert.deepEqual(changed,JSON.parse(readFileSync(file)))
