// Add exactly three original films. The new stills are decoded from those
// same movies at the nominated frame, never invented or copied from a reference.
import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync as write} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {programs} from '../../../studio/highlights/decide/programs.mjs'
import {lookup} from '../../../studio/highlights/model.mjs'
import {starts} from '../../../studio/highlights/portable/choice/start.mjs'
import {clipCommands} from '../../../studio/highlights/portable/cuts.mjs'
import {choicesFor} from '../../../studio/highlights/portable/choice/index.mjs'
import {moments} from '../../../studio/highlights/season20/moments.mjs'
import {factory} from '../../phase5c/playback.mjs'
import {kit} from './cases.mjs'
const base='studio/highlights/decide/',store=base+'media/manifest.json'
const registering=process.argv.includes('--register')
const sha=v=>createHash('sha256').update(v).digest('hex')
const folder='studio/highlights/season20/',meta=JSON.parse(read(store)),timelines=JSON.parse(read(folder+'timeline.json'))
const manifest=JSON.parse(read(folder+'reels/metadata.json')).clips
const rules=[
 ['clip-111','沙海巡灯','金灯就在前面，身后那口蓝泉刚好够加一趟油。','#ffbd78','lamp'],
 ['clip-110','蛋糕小店','第二位客人来了。上一块卖了七币，先看清他带了多少钱。','#ffd28b','budget'],
 ['clip-112','雪地追光','已经有一面盾了。背后那只影兽，可不会等你慢慢选。','#98dfef','wind']
]
const ids=new Set(rules.map(x=>x[0])),intro=[],points={},receipt=[]
for(const [id,kind,setup,tint,key] of rules){
  const post=lookup.get(id),c=post.config,{tick,frame}=moments.get(id)
  const create=await factory(c),cmd=clipCommands(id,kit.tag(c)),point=kit.seal(create,c,cmd)
  const {fork,data,goals}=choicesFor(c),turn=fork.pick(create,c,kit,data,point)
  assert.equal(turn.id,id)
  assert.equal(turn.point.end,point.end)
  const book=goals.list({create,c,kit,fork,turn,point,extra:data.extra})
  assert.equal(book[0].key,key)
  const x=data.examples.find(x=>x.id===id)
  assert.deepEqual(x.tape[0],cmd)
  const {title,question,choices}=x.copy
  const movie='../season20/reels/'+id+'.mp4',poster='./media/'+id+'-cut.jpg',tile='./media/'+id+'-tile.jpg'
  const frames=timelines[id].frames,time=(frame+.5)/30
  const src=manifest.find(x=>x.id===id)
  const hash=sha(read(base+movie))
  assert(JSON.stringify(src).includes(hash))
  const sizes=[]
  for(const [url,w] of [[poster,1280],[tile,416]]){
    if(registering){
      const bytes=execFileSync('ffmpeg',['-v','error','-i',base+movie,'-vf','select=eq(n\\,'+frame+'),scale='+w+':-2:flags=lanczos','-frames:v','1','-q:v','2','-f','image2pipe','-c:v','mjpeg','pipe:1'],{maxBuffer:2*1024*1024})
      write(base+url,bytes,{flag:'wx'})
    }
    sizes.push(sha(read(base+url)))
  }
  intro.push({id,ticket:book[0].ticket,task:book[0].title,title,kind,editor:false,setup,tint,labels:choices.map(x=>x.label),question,feature:true,tile,poster,movie,time,frames})
  points[id]={recipe:post.recipe,point}
  receipt.push({id,tick,entry:movie,frames,time,score:turn.initial.score,movie:hash,poster:sizes[0],small:sizes[1],source:post.title,channel:post.channel.name,editor:false,width:1280,height:720,point:point.end,original:true})
}
const joined=intro.concat(programs.filter(x=>!ids.has(x.id)))
assert.equal(joined.length,15)
if(registering){
  assert.equal(programs.length,12)
  const emit=(path,name,content)=>{
    const f='studio/highlights/'+path
    const head=read(f,'utf8').split('export const '+name+'=')[0]
    write(f,head+'export const '+name+'='+JSON.stringify(content,null,2)+'\n')
  }
  emit('decide/programs.mjs','programs',joined)
  emit('portable/choice/start.mjs','starts',{...starts,...points})
  write(store,JSON.stringify({...meta,clips:meta.clips.concat(receipt)},null,2)+'\n')
}else{
  assert.deepEqual(programs,joined)
  for(const [id,d]of Object.entries(points))assert.deepEqual(starts[id],JSON.parse(JSON.stringify(d)))
  assert.deepEqual(meta.clips.slice(-3),receipt)
}
console.log('programs',joined.length,intro.map(t=>[t.id,t.ticket.key,t.time]))
