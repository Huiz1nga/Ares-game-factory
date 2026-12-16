import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {ledger,replay} from '../stories/replay.mjs'
import {decode,hash,openSource,root,sha,unpack} from '../stories/source.mjs'
import {href,lookup,signature} from '../model.mjs'
import {clipFile} from '../series.mjs'
import {chapters,lead,fps,total,outro} from './timeline.mjs'

export const dir=fileURLToPath(new URL('../../../.local/directors/',import.meta.url))
export const film=join(dir,'造场-只换一个方向.mp4')
export const file=(c,k)=>fileURLToPath(k==='original'?new URL('../'+clipFile(c.id)+'.mp4',import.meta.url):root('./reels/'+c.id+'-'+k+'.mp4'))
export const digest=filename=>sha(readFileSync(filename))
export const exec=(cmd,args)=>execFileSync(cmd,args,{windowsHide:true,maxBuffer:96*1024*1024})
export const probe=path=>JSON.parse(exec('ffprobe',['-v','error','-show_streams','-show_entries',
  'stream=codec_name,codec_type,width,height,pix_fmt,color_space,avg_frame_rate,nb_frames,duration','-of','json',path])).streams
export function group(c){
  return {original:file(c,'original'),top:file(c,c.routes[0]),bottom:file(c,c.routes[1])}
}
export async function evidence(){
  const selected=[]
  for(const c of chapters){
    const {id,tick,frame,step}=c
    const p=ledger.pairs.find(x=>x.id===id)
    const old=await replay(id)
    assert.deepEqual([p.frame,p.tick,p.firstDifferentInput],[frame,tick,step])
    const {t,at,masks}=await openSource(id),item=lookup.get(id)
    assert.equal(signature(item.recipe),t.sig)
    assert.equal(digest(file(c,'original')),p.source.videoSha256)
    assert.equal(Math.floor(Number(c.seekLabel)*fps+.00001),frame)
    assert.equal(at(frame).scene.snapshot().status,'playing')
    const result={id,title:item.title,href:href(id),config:item.config,
      ids:item.ids,signature:t.sig,source:clipFile(id)+'.mp4',sourceSha256:p.source.videoSha256,
      engineSha256:p.source.moduleSha256,timelineSha256:hash(t),fromFrame:frame-lead,handoffFrame:frame,
      handoffTick:tick,seek:c.seekLabel,startSha256:p.startHash,changedAtStep:step,
      changedAtTick:tick+step,videoFrames:{start:c.start,handoff:c.join,splitPlay:c.play,
        different:c.play+Math.ceil(step/2),reveal:c.answer,freeze:c.stop,last:c.next-1},
      differentInputCount:0,routes:[]}
    const comparison=[]
    for(const [j,key] of c.routes.entries()){
      const route=p.branches[key],input=unpack(route.runs)
      const {scene}=at(frame),trace=[scene.snapshot()]
      assert.equal(hash(trace[0]),p.startHash)
      for(const m of input){scene.step(1/60,decode(m));trace.push(scene.snapshot())}
      const change=trace[c.reveal*2],still=trace[c.hero*2]
      assert.ok(c.hero>=c.reveal&&c.hero<p.frames)
      assert.ok(trace.every(s=>s.status==='playing'))
      const summary=s=>id==='clip-21'?{hp:s.hp,combo:s.combo,score:s.score,reason:s.reason,quality:s.quality}:
        id==='clip-29'?{tiles:s.land.length,cut:s.cut,score:s.score,removed:s.faded}:
        {hp:s.hp,score:s.score,reply:s.last.reply,reason:s.last.reason}
      if(id==='clip-21'){
        assert.equal(input[100],16)
        for(const s of [change,still])assert.deepEqual([s.hp,s.combo,s.score,j?s.quality:s.reason],j?[3,4,4,'perfect']:[2,0,3,'aim'])
      }else if(id==='clip-29'){
        assert.deepEqual([input[59],input[117]],[16,16])
        for(const s of [change,still])assert.deepEqual([s.land.length,s.score,s.cut,s.faded],j?[1,4,0,7]:[8,4,2,0])
      }else{
        assert.equal(trace[51].phase,'return')
        for(const s of [change,still])assert.deepEqual([s.last.reason,s.score,s.hp],j?['winner',2,2]:['caught',1,1])
      }
      result.routes.push({position:j?'bottom':'top',key,caption:c.tips[j],outcome:c.result[j],
        choiceMask:input[step-1],sameAsOriginal:input.every((v,i)=>v===masks[tick+i]),
        runs:p.branches[key].runs,sourceSha256:digest(file(c,key)),branchFrames:[0,c.hero],
        originalBranchLength:input.length,hero:summary(still),heroSha256:hash(still),reveal:summary(change),
        traceSha256:hash(trace.map(hash))})
      assert.equal(result.routes[j].traceSha256,route.traceHash)
      assert.equal(input[step-1],c.masks[j])
      comparison.push(input)
    }
    const [a,b]=comparison
    assert.equal(a.length,b.length)
    result.differentInputCount=a.filter((v,i)=>b[i]!==v).length
    assert.equal(result.differentInputCount,1)
    assert.deepEqual(result.routes.map(r=>r.sameAsOriginal),[false,id!=='clip-29'])
    assert.equal(old.firstDifferentInput,step)
    for(const filename of Object.values(group(c))){
      const [s]=probe(filename)
      assert.deepEqual([s.width,s.height,s.avg_frame_rate,s.codec_name],[960,540,'30/1','h264'])
    }
    selected.push(result)
  }
  return {origin:'造场出品',synthetic:true,humanEvidence:false,frames:total,outro,fps,seconds:total/fps,
    pairedSource:'studio/highlights/stories/replays.json',traces:selected}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const facts=await evidence()
  for(const row of facts.traces)console.log(row.id,row.title,'F'+row.handoffFrame,'T'+row.handoffTick,'按键差异',row.differentInputCount,'步',
    row.routes.map(r=>r.caption+' → '+r.outcome).join(' / '))
  assert.deepEqual(facts,JSON.parse(readFileSync(new URL('./evidence.json',import.meta.url))))
  console.log('PASS',facts.seconds,'seconds')
}
