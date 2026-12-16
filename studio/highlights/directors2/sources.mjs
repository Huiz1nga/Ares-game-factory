import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {hash,sha,decode,unpack} from '../stories/source.mjs'
import {stories,readPairs} from '../story-bank.mjs'
import {chapters as previous} from '../directors/timeline.mjs'
import {href,lookup,signature} from '../model.mjs'
import {clipFile} from '../series.mjs'
import {chapters,fps,total,outro} from './timeline.mjs'

export const dir=fileURLToPath(new URL('../../../.local/directors2/',import.meta.url))
export const film=join(dir,'造场-别被第一眼骗了.mp4')
const file=(c,k)=>fileURLToPath(new URL('../'+(k==='original'?clipFile(c.id)+'.mp4':
  stories.find(s=>s.id===c.id)[k].video),import.meta.url))
export const digest=filename=>sha(readFileSync(filename))
export const exec=(cmd,args)=>execFileSync(cmd,args,{windowsHide:true,maxBuffer:180*1024*1024})
export const probe=path=>JSON.parse(exec('ffprobe',['-v','error','-show_streams','-show_entries',
  'stream=codec_name,codec_type,width,height,pix_fmt,color_space,avg_frame_rate,nb_frames,duration','-of','json',path])).streams
export function group(c){
  return {original:file(c,'original'),top:file(c,c.routes[0]),bottom:file(c,c.routes[1])}
}
function confirm(c,key,trace,inputs){
  const x=trace[c.reveal*2],y=trace[c.hero*2],first=trace[0],a=key==='a'
  const props=[]
  for(const s of [x,y]){
    if(c.id==='clip-27'){
      const q=trace[162]
      assert.ok(q.aligned&&!q.ready&&q.streak===2&&q.visible)
      assert.equal(q.tick,318)
      assert.deepEqual([inputs[162],inputs[168]],a?[0,16]:[16,0])
      if(a)assert.ok(trace[164].ready&&trace[168].ready)
      assert.deepEqual([s.score,s.streak,s.event,s.misses],a?[3,3,'hit',0]:[2,0,'early',1])
      props.push({score:s.score,streak:s.streak,shot:a?169:163,event:s.event,atQuestion:{tick:q.tick,ready:q.ready,aligned:q.aligned,focus:q.focus}})
    }else if(c.id==='clip-41'){
      assert.deepEqual([first.money,first.homes,first.population],[13,2,2])
      assert.deepEqual([s.homes,s.population,s.money],a?[2,4,12]:[4,4,9])
      const homes=s.cells.filter(v=>v.kind==='home')
      assert.ok(homes.every(v=>v.people===(a?2:1)&&v.park===a))
      if(a)assert.equal(s.tiles[1],'park')
      props.push({homes:s.homes,residents:s.population,materials:s.money,nearPark:homes.filter(v=>v.park).length})
    }else if(c.id==='clip-57'){
      assert.deepEqual(first.notes,['起点 茶山','依次 山 → 海 → 海'])
      assert.deepEqual(first.proof,[1,2])
      assert.deepEqual(first.options[2],{town:'竹里',to:[1,0]})
      assert.deepEqual([s.score,s.lives,s.options[s.selected].town],a?[2,3,'茶山']:[1,2,'月湾'])
      assert.equal(a?s.lastDelivery.why:s.feedback,a?'茶山→月湾→竹里→茶山':'再看海线的箭头')
      props.push({score:s.score,lives:s.lives,town:s.options[s.selected].town,feedback:a?s.lastDelivery.why:s.feedback})
    }else throw Error('未核对选题')
  }
  return {reveal:props[0],hero:props[1]}
}

export async function evidence(){
  const pairs=await readPairs(path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url))))
  const selected=[]
  assert.equal(new Set(chapters.map(c=>lookup.get(c.id).config.engine)).size,3)
  for(const c of chapters){
    const {id,tick,frame,step}=c
    assert.ok(!previous.some(p=>p.id===id))
    const story=stories.find(s=>s.id===id),p=pairs.find(x=>x.id===id)
    assert.ok(story&&p)
    const {replay}=await import('../'+story.base+'/replay.mjs')
    const {openSource}=await import('../'+story.base+'/source.mjs')
    const old=await replay(id)
    assert.deepEqual([p.frame,p.tick,p.firstDifferentInput],[frame,tick,step])
    const {t,at,masks}=await openSource(id),item=lookup.get(id)
    assert.equal(signature(item.recipe),t.sig)
    assert.equal(digest(file(c,'original')),p.source.videoSha256)
    assert.equal(Math.floor(Number(c.seekLabel)*fps+.00001),frame)
    assert.equal(at(frame).scene.snapshot().status,'playing')
    assert.equal(href(id),c.href)
    assert.ok(c.quiz<t.frames&&c.quiz>=frame&&c.first<=c.reveal&&c.hero>=c.reveal&&c.hero<p.frames)
    assert.equal(c.routes[c.better],'a')
    const quizState=at(c.quiz).scene.snapshot()
    const result={id,title:item.title,href:href(id),config:item.config,reference:item.options.picks??null,
      ids:item.ids,signature:t.sig,source:clipFile(id)+'.mp4',sourceSha256:p.source.videoSha256,
      engineSha256:p.source.moduleSha256,timelineSha256:hash(t),handoffFrame:frame,handoffTick:tick,
      quizFrame:c.quiz,quizTick:t.firstTick+c.quiz*t.stride,quizHash:hash(quizState),
      seek:c.seekLabel,startSha256:p.startHash,changedAtStep:step,changedAtTick:tick+step,
      videoFrames:{start:c.start,compare:c.play,different:c.play+Math.ceil(step/2)-c.first,
        reveal:c.answer,freeze:c.stop,last:c.next-1},volume:story.base,differentInputCount:0,routes:[]}
    const comparison=[]
    for(const [j,key] of c.routes.entries()){
      const route=p.branches[key],input=unpack(route.runs)
      const {scene}=at(frame),trace=[scene.snapshot()]
      assert.equal(hash(trace[0]),p.startHash)
      for(const m of input){scene.step(1/60,decode(m));trace.push(scene.snapshot())}
      assert.deepEqual(trace[2*(c.quiz-frame)],quizState)
      assert.ok(trace.every(s=>s.status==='playing'))
      assert.equal(hash(trace.map(hash)),route.traceHash)
      const video=file(c,key),sha256=digest(video)
      assert.equal(sha256,p.media[id+'-'+key+'.mp4'].sha256)
      result.routes.push({...c.sides[j],...confirm(c,key,trace,input),video:story[key].video,
        sameAsOriginal:input.every((v,i)=>v===masks[tick+i]),runs:route.runs,sourceSha256:sha256,
        branchFrames:[c.first,c.hero],originalBranchLength:input.length,heroSha256:hash(trace[c.hero*2]),
        traceSha256:route.traceHash})
      comparison.push(input)
    }
    const [a,b]=comparison
    assert.equal(a.length,b.length)
    result.differentInputCount=a.filter((v,i)=>b[i]!==v).length
    assert.equal(a.findIndex((v,i)=>b[i]!==v)+1,step)
    assert.equal(old.firstDifferentInput,step)
    for(const [index,filename] of Object.values(group(c)).entries()){
      const streams=probe(filename),s=streams[0]
      assert.equal(streams.length,1)
      assert.deepEqual([s.width*9,s.avg_frame_rate,s.codec_name,+s.nb_frames],
        [s.height*16,'30/1','h264',index?p.frames:t.frames])
    }
    selected.push(result)
  }
  return {origin:'造场出品',synthetic:true,humanEvidence:false,frames:total,outro,fps,seconds:total/fps,traces:selected}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const facts=await evidence()
  for(const row of facts.traces)console.log(row.id,row.title,'F'+row.handoffFrame,'T'+row.handoffTick,'按键差异',row.differentInputCount,'步',
    row.routes.map(r=>r.title+' → '+r.result).join(' / '))
  assert.deepEqual(facts,JSON.parse(readFileSync(new URL('./evidence.json',import.meta.url))))
  console.log('PASS',facts.seconds,'seconds')
}
