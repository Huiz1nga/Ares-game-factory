// Normalize the editorial capture receipts into the library's handoff format.
// Never infer a completed run from a short highlight.
import {readFile,writeFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {decorate} from '../../forge/finish.mjs'
import {feed,signature} from '../model.mjs'
import {takeOver} from '../takeover.mjs'
import {posts} from './catalog.mjs'
import {readRecipe} from '../../forge/all.mjs'
const series='season20'
const root=new URL('./',import.meta.url)
const read=async name=>JSON.parse(await readFile(new URL(name,root),'utf8'))
const [origins,timeline,proof]=await Promise.all(['origins.json','timeline.json','acceptance.json'].map(read))
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const clips=[]
const get=async (record,path)=>{
  const bytes=await readFile(new URL(path,root))
  assert.equal(hash(bytes),record.media[path],path)
  return {sha256:record.media[path],bytes:bytes.length}
}
for(const r of origins){
 const {id}=r,registered=feed.find(p=>p.id===id)
 if(process.argv.includes('--registered'))assert.ok(registered,'片库待登记 '+id)
 const entry=posts.find(p=>p.id===id)
 const recipe={version:1,ids:entry.ids,options:entry.options}
 const post=registered||{...entry,base:'./season20/',recipe,config:readRecipe(recipe).config,layered:true}
 assert.equal(post.layered,true,'片库播放与接手都要启用工作台远景')
 assert.deepEqual([post.author,post.caption,post.challenge,post.tag],[entry.author,entry.caption,entry.challenge,entry.tag])
 assert.deepEqual(post.ids,entry.ids)
 assert.deepEqual(post.options,entry.options)
 assert.equal(post.base,'./'+series+'/')
 const data=proof.results.find(p=>p.id===id),cut=timeline[id]
 assert.equal(data.signature,signature(post.recipe))
 assert.equal(data.signature,cut.sig)
 assert.equal(data.frames,cut.frames)
 const file=new URL('./reels/'+id+'.mp4',root),meta=JSON.parse(execFileSync('ffprobe',['-v','error','-of','json','-show_streams',fileURLToPath(file)],{windowsHide:true}))
 assert.equal(meta.streams.length,1)
 const {codec_name,width,height,nb_frames,r_frame_rate}=meta.streams[0]
 assert.deepEqual([codec_name,width,height,Number(nb_frames),r_frame_rate],['h264',1280,720,cut.frames,'30/1'])
 const movie=await readFile(file)
 assert.ok(movie.indexOf('moov')>0&&movie.indexOf('moov')<movie.indexOf('mdat'))
 const media={}
 for(const ext of ['mp4','jpg'])media[id+'.'+ext]=await get(r,'./reels/'+id+'.'+ext)
 const {createScene}=await import('../../../production/forge/'+post.config.engine+'/index.mjs')
 const handoff=takeOver(decorate(createScene,true),post,timeline,data.handoff.seek)
 assert.equal(handoff.tick,data.handoff.tick)
 assert.equal(handoff.scene.snapshot().status,'playing')
 assert.equal(handoff.scene.snapshot().score,data.before)
 const {firstTick,lastTick,frames,stride}=cut
 assert.equal(lastTick,firstTick+(frames-1)*stride)
 assert.equal(cut.runs.reduce((s,x)=>s+x[1],0),lastTick)
 assert.equal(hash(await readFile(new URL('../../../'+r.component.path,root))),r.component.sha256)
 clips.push({id,ids:post.ids,options:post.options,config:post.config,modulePath:r.component.path,moduleSha256:r.component.sha256,
     proof:{kind:'excerpt',traceHash:r.traceHash,totalTicks:lastTick},cut:{firstTick,lastTick,frames,stride},media,
     still:{tick:data.hero.tick,...await get(r,data.hero.image)},handoff:{tick:data.handoff.tick,...await get(r,data.handoff.image)}})
}
assert.equal(clips.length,3)
const meta={format:'zaochang/reels/1',synthetic:true,humanEvidence:false,browser:origins[0].product,hz:60,fps:30,width:1280,height:720,codec:'h264',audio:false,faststart:true,poster:'first-sampled-frame',controller:'studio/highlights/'+series+'/recording.mjs',clips}
if(process.argv.includes('--write'))await writeFile(new URL('reels/metadata.json',root),JSON.stringify(meta,null,2)+'\n')
assert.deepEqual(await read('reels/metadata.json'),meta)
console.log('OK',clips.length,'reproducible season20 highlights')
