// This edition packages the actual offline workbench and three original films in one file.
// The screening does not infer references, post results, or accept content from the network.
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
import {moments} from '../../../studio/highlights/season17/moments.mjs'
import {lookup,toPath,fromParams} from '../../../studio/highlights/model.mjs'
import {makePortable} from '../../../studio/highlights/portable/index.mjs'
import {encodeStep,decodeStep} from '../../../studio/highlights/portable/transfer.mjs'
import {batonKit} from '../../../studio/highlights/portable/baton.mjs'
import {clipCommands} from '../../../studio/highlights/portable/cuts.mjs'
import {decodeReturn} from '../../../studio/highlights/portable/return.mjs'
import {factory} from '../../phase5c/playback.mjs'

const kitfile=resolve(process.argv[2]||'.local/p18/dist/造场-离线工作台.html')
const dir=resolve(process.argv[3]||'.local/p18/screening')
await mkdir(dir,{recursive:true})
const hash=b=>createHash('sha256').update(b).digest('hex')
const data=[],proof=[],routes=[],kit=batonKit()
const names=['101-暖手炉给谁','102-守住家门','103-漏掉的星']
const action=['最后一份油','最后一颗心','少拍一颗星']
const setup=['到雪驿只剩一份灯油。先暖谁的手，再看谁能领路。','两边都能布灯。看一眼影兽的位置，再决定先护哪头。','跳过三号拍四号，白白少了一次机会。下一次，该把镜头移到哪儿？']
const colors=['#ffcd8d','#9bedc9','#bfb7ff']
for(const [i,name] of names.entries()){
  const n=i+101,id='clip-'+n,src=lookup.get(id),m=moments.get(id),c=src.config
  const movie=await readFile('studio/highlights/season17/reels/'+id+'.mp4')
  const create=await factory(c)
  const point=kit.seal(create,c,clipCommands(id,kit.tag(c)))
  const transfer=encodeStep(point,c),check=kit.open(create,c,decodeStep(transfer,c))
  assert.equal(check.count,m.tick)
  assert.equal(check.s.status,'playing')
  const {html}=await makePortable(src.recipe,undefined,{point})
  assert.deepEqual(decodeReturn(html).point,point)
  const file=Buffer.from(html)
  const route=toPath(src.recipe,id).slice('/studio/forge/'.length)
  assert.equal(fromParams(new URLSearchParams(route)).postId,id)
  assert.match(route,/^\?mix=/)
  routes.push({n,route:route+transfer})
  const time=(m.frame+.5)/30
  proof.push({n,title:src.title,frame:m.frame,tick:m.tick,time,end:point.end,score:check.s.score,
    movie:hash(movie),game:hash(file),label:src.tag,config:c,ids:src.ids})
  data.push({n,time,title:src.title,topic:action[i],color:colors[i],caption:src.caption,
    channel:src.channel.name+(src.tag==='作者改编'?' · 编辑手选':''),tease:setup[i],
    video:movie.toString('base64'),game:file.toString('base64')})
  await writeFile(join(dir,name+'.mp4'),movie)
  await writeFile(join(dir,name+'-接力版.html'),file)
}
const json=x=>JSON.stringify(x).replaceAll('<','\\u003c')
const screen=(await readFile(new URL('./reels.template',import.meta.url),'utf8'))
  .replace('__REEL_DATA__',()=>json(data))
const source=await readFile(kitfile,'utf8')
function mount(slate,links){
  const q=s=>document.querySelector(s)
  const desk=q('#cinema-box'),stage=q('#film-host')
  const open=()=>{
    if(desk.open)return
    const pause=q('#player [data-pause]:not(:disabled)')
    if(pause)pause.click()
    const frame=document.createElement('iframe')
    frame.setAttribute('sandbox','allow-scripts allow-downloads')
    frame.setAttribute('allow','autoplay')
    frame.title='造场出品 · 三段实机接力'
    frame.srcdoc=slate
    stage.replaceChildren(frame)
    desk.showModal()
  }
  const initial=!location.search&&!location.hash&&!history.state?.zaochangSample
  q('#watch-clips').onclick=open
  q('#bring-file').onclick=()=>{if(!q('#read').disabled)q('#read').click()}
  desk.onclose=()=>stage.replaceChildren()
  window.addEventListener('message',e=>{
    if(!desk.open||!stage.firstChild||e.source!==stage.firstChild.contentWindow)return
    if(e.data?.type==='zc-studio'||e.data?.type==='zc-inbox'){
      desk.close();window.scrollTo(0,0)
      if(e.data.type==='zc-inbox'){
        const button=q('#receive')
        button.focus()
        if(navigator.userActivation?.isActive&&!button.disabled)button.click()
      }
      return
    }
    if(e.data?.type!=='zc-start-cut')return
    const selected=links.find(x=>x.n===e.data.n)
    if(selected)location.assign(selected.route)
  })
  if(initial)open()
}
const style='<style>body:has(#cinema-box[open]){overflow:hidden}#cinema-box{width:100vw;height:100dvh;margin:0;max-width:100vw;max-height:100dvh;border:0;padding:0;border-radius:0;background:#091015;overflow:hidden}#film-host,#film-host iframe{width:100%;height:100%;min-height:0;border:0;display:block}#player{scroll-margin-block-start:68px}#bring-file,#watch-clips{border:none;background:none;color:var(--accent);padding:4px 2px;font-weight:650;white-space:nowrap;min-height:44px}@media(max-width:760px){nav #watch-clips~a:not([aria-current]),nav a[aria-current]{display:none}nav{gap:12px}nav #watch-clips{font-size:13px}}@media(max-width:360px){nav a[aria-current]{display:none}}</style>'
const content='<dialog id="cinema-box" aria-label="造场团队实机"><div id="film-host"></div></dialog>'+
  '<script>('+mount.toString()+')('+json(screen)+','+json(routes)+')</script>'
const out=source.replace('<title>离线工作台 · 造场</title>','<title>下一步才知道 · 造场</title>')
  .replace("frame-src 'self';","frame-src 'self'; media-src blob:;")
  .replace('</head>',style+'</head>')
  .replace('<a href="?guide=1">选参考</a>','<button id="watch-clips" type="button">看实机</button><button id="bring-file" type="button">收改版</button>')
  .replace('<script>(function boot',()=>content+'<script>(function boot')
assert(out.includes('id="film-host"')&&out.includes('id="watch-clips"')&&out.includes('media-src blob:;'))
await writeFile(join(dir,'index.html'),out)
const summary={humanEvidence:false,internal:true,sources:proof,kit:hash(source),bytes:Buffer.byteLength(out),sha256:hash(out)}
await writeFile(join(dir,'proof.json'),JSON.stringify(summary,null,2)+'\n')
console.log(summary.bytes,summary.sha256)
