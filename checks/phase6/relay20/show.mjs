// Package only our reviewed decision points. No external covers or scripts.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {showChoices} from '../../../studio/highlights/decide/screen.mjs'
import {programs} from '../../../studio/highlights/decide/programs.mjs'
import {starts} from '../../../studio/highlights/portable/choice/start.mjs'
import {makePortable} from '../../../studio/highlights/portable/index.mjs'

const base=resolve('studio/highlights/decide')
const raw=name=>readFileSync(join(base,name))
const read=name=>raw(name).toString()
const sha=b=>createHash('sha256').update(b).digest('hex')
const json=v=>JSON.stringify(v).replaceAll('<','\\u003c')
const manifest=JSON.parse(read('media/manifest.json'))

// The frame may select a published entry by ID, never send a command, file or URL.
function install(list,frame,show){
  // Use a tiny frame document. A megabyte-sized srcdoc attribute makes every
  // element lookup and accessibility snapshot copy the movies again.
  if(frame&&!list){
    const receive=e=>{
      if(e.source!==parent||e.data?.type!=='zc-program'||!Array.isArray(e.data.list))return
      window.removeEventListener('message',receive)
      install(e.data.list,true,show)
    }
    window.addEventListener('message',receive)
    return
  }
  const initial=new URLSearchParams(location.search).get('piece')||document.body.dataset.resume
  show(list,(key,item)=>{
    if(key==='save'){
      const bytes=Uint8Array.from(atob(item.game),x=>x.charCodeAt(0))
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([bytes],{type:'text/html;charset=utf-8'}))
      a.download='造场-'+item.title+'-挑战版.html'
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),20000)
      return
    }
    if(frame){
      parent.postMessage({type:'zc-go',key,id:item.id},'*')
      return
    }
    try{history.replaceState({piece:item.id},'','?piece='+item.id)}catch{}
    const to=key==='desk'?'?workspace=1':key==='inbox'?'?inbox=1':'?stage='+item.id+(key==='play'?'':'&choose='+key)
    location.assign('./editor.html'+to)
  },initial)
}
function mount(slate,list){
  const ids=list.map(x=>x.id)
  const q=s=>document.querySelector(s),box=q('#cinema-box'),host=q('#film-host')
  const key='zaochang.screen.'+location.pathname
  const read=()=>{try{return sessionStorage.getItem(key)}catch{return null}}
  const remember=id=>{try{sessionStorage.setItem(key,id)}catch{}}
  function open(){
    if(box.open)return
    q('#player [data-pause]:not(:disabled)')?.click()
    const frame=document.createElement('iframe')
    frame.setAttribute('sandbox','allow-scripts allow-downloads')
    frame.setAttribute('allow','autoplay')
    frame.title='这局你来破 · 造场实机'
    const id=read()
    frame.addEventListener('load',()=>{
      if(host.firstChild===frame&&frame.contentWindow)frame.contentWindow.postMessage({type:'zc-program',list},'*')
    },{once:true})
    frame.srcdoc=ids.includes(id)?slate.replace('<body>','<body data-resume="'+id+'">'):slate
    host.replaceChildren(frame);box.showModal()
  }
  q('#watch-clips').onclick=open
  q('#bring-file').onclick=()=>q('#receive').click()
  box.onclose=()=>host.replaceChildren()
  window.addEventListener('message',e=>{
    if(!box.open||!host.firstChild||e.source!==host.firstChild.contentWindow)return
    const {type,key:act,id}=e.data||{}
    if(type!=='zc-go'||!ids.includes(id)||!['a','b','play','desk','inbox'].includes(act))return
    remember(id)
    if(act==='inbox'||act==='desk'){
      box.close();window.scrollTo(0,0)
      if(act==='inbox'){
        const button=q('#receive')
        button.dataset.inbox='true'
        button.focus()
        button.addEventListener('click',()=>{delete button.dataset.inbox},{once:true})
        if(navigator.userActivation?.isActive&&!button.disabled)button.click()
      }
      return
    }
    location.assign('?stage='+id+(act==='play'?'':'&choose='+act))
  })
  const initial=!location.search&&!location.hash&&!history.state?.zaochangSample
  if(initial)open()
}
function slate(list,frame){
  const csp="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; media-src blob:; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'"
  return read('index.html')
    .replace('<link rel="stylesheet" href="./screen.css">',()=>'<meta http-equiv="Content-Security-Policy" content="'+csp+'"><style>'+read('screen.css')+'</style>')
    .replace('<script type="module" src="./app.mjs"></script>',()=>'<script>('+install.toString()+')('+json(list)+','+frame+','+showChoices.toString()+')</script>')
}
const style='<style>body:has(#cinema-box[open]){overflow:hidden}#cinema-box{width:100vw;height:100dvh;margin:0;max-width:100vw;max-height:100dvh;border:0;padding:0;border-radius:0;background:#091015;overflow:hidden}#film-host,#film-host iframe{width:100%;height:100%;min-height:0;border:0;display:block}#player{scroll-margin-block-start:68px}#bring-file,#watch-clips{border:none;background:none;color:var(--accent);padding:4px 2px;font-weight:650;white-space:nowrap;min-height:44px}@media(max-width:760px){nav #watch-clips~a:not([aria-current]),nav a[aria-current]{display:none}nav{gap:12px}nav #watch-clips{font-size:13px}}@media(max-width:360px){nav a[aria-current]{display:none}}</style>'

export async function makeShow(dir,kitfile){
  const list=[],proof=[]
  for(const item of programs){
    const {id,tile,poster,movie,...rest}=item
    assert(/^[a-z0-9-]+$/.test(id))
    const meta=manifest.clips.find(a=>a.id===id)
    assert.equal(meta.point,starts[id].point.end)
    const load=(path,sum)=>{
      const bytes=raw(path)
      assert.equal(sha(bytes),sum,path)
      return bytes.toString('base64')
    }
    const port=await makePortable(starts[id].recipe,undefined,{point:starts[id].point,ticket:item.ticket})
    const game=Buffer.from(port.html)
    assert(game.length<2*1024*1024)
    list.push({id,...rest,tile:'data:image/jpeg;base64,'+load(tile,meta.small),poster:'data:image/jpeg;base64,'+load(poster,meta.poster),
      payload:load(movie,meta.movie),game:game.toString('base64')})
    proof.push({id,point:meta.point,movie:meta.movie,game:sha(game),bytes:game.length})
  }
  assert.equal(new Set(list.map(x=>x.id)).size,programs.length)
  assert.deepEqual(list.map(x=>x.id).sort(),Object.keys(starts).sort())
  assert.equal(list.length,manifest.clips.length)
  const gallery=slate(list,false)
  const source=readFileSync(kitfile,'utf8')
  const content='<dialog id="cinema-box" aria-label="造场团队实机"><div id="film-host"></div></dialog>'+
    '<script>('+mount.toString()+')('+json(slate(null,true))+','+json(list)+')</script>'
  const out=source.replace('<title>离线工作台 · 造场</title>','<title>这局你来破 · 造场</title>')
    .replace("frame-src 'self';","frame-src 'self'; media-src blob:;")
    .replace('</head>',style+'</head>')
    .replace('<a href="?guide=1">选参考</a>','<button id="watch-clips" type="button">看实机</button><button id="bring-file" type="button">收改版</button>')
    .replace('<script>(function boot',()=>content+'<script>(function boot')
  assert(out.includes('id="film-host"')&&out.includes('id="watch-clips"')&&out.includes('media-src blob:;'))
  const name='造场-这局你来破.html'
  mkdirSync(dir,{recursive:true})
  writeFileSync(join(dir,name),out)
  const summary={humanEvidence:false,internal:true,name,sources:proof,kit:sha(source),gallery:sha(gallery),bytes:Buffer.byteLength(out),sha256:sha(out)}
  writeFileSync(join(dir,'show-proof.json'),JSON.stringify(summary,null,2)+'\n')
  return {summary,gallery}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const dest=resolve(process.argv[2]||'.local/p20/dist-a')
  const {gallery,summary}=await makeShow(dest,join(dest,'造场-离线工作台.html'))
  writeFileSync(join(dest,'choose.html'),gallery)
  console.log(summary.bytes,summary.sha256)
}
