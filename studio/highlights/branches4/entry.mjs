// 通过独立 Chrome 的管道读本地公开资源。真实片库直达和未接线时的单独预演分开记录。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,realpathSync,existsSync} from 'node:fs'
import {resolve,extname,sep,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {isolated,dir} from './browser.mjs'
import {root as base,hash,sha,openSource} from './source.mjs'
import {stories} from './manifest.mjs'
import {stories as bank} from '../story-bank.mjs'
import {lookup,href,toPath,fromParams} from '../model.mjs'
import {readRecipe} from '../../forge/all.mjs'
const bytes=readFileSync(base('./replays.json')),ledger=JSON.parse(bytes)
const registered=stories.filter(s=>bank.some(item=>item.id===s.id&&item.base==='branches4'))
assert.ok(!registered.length||registered.length===stories.length)
const merged=!!registered.length
if(process.argv.includes('--merged'))assert.ok(merged,'上级片库尚未登记这六对分岔')
const root=realpathSync(fileURLToPath(base('../../../'))).replace(/[\\/]$/,'')
const mime={'.mp4':'video/mp4','.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.jpg':'image/jpeg','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'}
const host='http://127.0.0.1'
await isolated(async({request,route,product,evaluate})=>{
  await route(async({requestId,request:r})=>{
    const u=new URL(r.url)
    const rel=decodeURIComponent(u.pathname).slice(1)+(u.pathname.endsWith('/')?'index.html':'')
    const send=(code,body=Buffer.alloc(0),headers=[])=>request('Fetch.fulfillRequest',{requestId,responseCode:code,body:body.toString('base64'),
      responseHeaders:[{name:'Content-Type',value:mime[extname(rel)]||'text/plain'},...headers]})
    if(u.origin!==host||r.method!=='GET')throw Error('禁止外部请求')
    if(rel==='favicon.ico')return send(204)
    if(!/^(studio|production|library|fusion|covers)\/[\w./-]+$/.test(rel)||/(^|\/)\.|audit|benchmark|first-draw/i.test(rel)||!mime[extname(rel)])return send(404)
    // 另一个 URL 的仅内存预演页面，不替换正式页面或模块。导入映射只在新页面生效。
    if(rel==='studio/highlights/branches4/sample.html'){
      const html=readFileSync(base('../index.html'),'utf8')
      const injection='<base href="/studio/highlights/"><script type="importmap">'+JSON.stringify({imports:{
        '/studio/highlights/story-bank.mjs':'/studio/highlights/branches4/sample.mjs'
      }})+'</script>'
      return send(200,Buffer.from(html.replace('<head>','<head>'+injection)))
    }
    const file=resolve(root,rel)
    if(!existsSync(file))return send(404)
    assert.ok(realpathSync(file).startsWith(root+sep))
    const data=readFileSync(file)
    const range=(r.headers.Range??r.headers.range)?.match(/^bytes=(\d+)-(\d*)$/)
    if(range){
      const start=Number(range[1]),end=range[2]?Math.min(data.length-1,+range[2]):data.length-1
      if(start>=data.length||start>end)return send(416)
      return send(206,data.subarray(start,end+1),[{name:'Content-Range',value:'bytes '+start+'-'+end+'/'+data.length},
        {name:'Accept-Ranges',value:'bytes'},{name:'Content-Length',value:String(end-start+1)}])
    }
    return send(200,data)
  })

  const screen={width:390,height:844}
  await request('Emulation.setDeviceMetricsOverride',{...screen,deviceScaleFactor:1,mobile:true})
  const rows=[]
  const pause=ms=>new Promise(r=>setTimeout(r,ms))
  async function until(fn,arg,tag){
    for(let i=0;i<225;i++){
      const result=await evaluate(fn,arg)
      if(result)return result
      await pause(60)
    }
    throw Error(tag+' 等待超时 '+JSON.stringify(await evaluate(()=>[location.pathname,document.title,
      document.querySelector('#branch-note')?.textContent,document.querySelector('#stage')?.textContent,
      document.querySelector('#media')?.error?.message])))
  }
  for(const p of ledger.pairs){
    const {id,frame,tick,score}=p,story=stories.find(s=>s.id===id)
    const item=lookup.get(id),main=href(id),remix=toPath(item.recipe,id)
    const editable=fromParams(new URL(remix,host).searchParams)
    assert.equal(editable.postId,id)
    assert.deepEqual(readRecipe(editable.recipe).config,p.source.config)
    const {at}=await openSource(id)
    const state=at(frame).scene.snapshot()
    assert.equal(hash(state),p.startHash)
    const expected='已接到 '+score+' / '+state.target+' 分 · '+state.hint
    async function stage(){
      const ready=await until(()=>{const stage=document.querySelector('#stage')
        if(!stage?.querySelector('[data-start]'))return
        return {tick:Number(stage.dataset.tick),text:document.querySelector('#goal').textContent,
          edit:document.querySelector('#after').getAttribute('href'),button:stage.querySelector('[data-start]').textContent}
      },null,id+' 接手')
      assert.deepEqual(ready,{tick,text:expected,edit:remix,button:'接手游戏'})
      return ready
    }
    await request('Page.navigate',{url:host+main})
    const loaded=await until(id=>{
      const v=document.querySelector('#media')
      if(v?.readyState>=2&&v.currentSrc.endsWith('/'+id+'.mp4')){
        v.pause()
        return [v.videoWidth,v.videoHeight,document.querySelector('#remix').getAttribute('href')]
      }
    },id,id+' 原片')
    assert.deepEqual(loaded,[1280,720,remix])
    const seek=await evaluate(async f=>{
      const v=document.querySelector('#media')
      v.pause()
      await new Promise(r=>{v.addEventListener('seeked',r,{once:true});v.currentTime=(f+.5)/30})
      document.querySelector('#take').click()
      return v.currentTime
    },frame)
    assert.equal(Math.floor(seek*30),frame)
    const original=await stage()
    const action=merged?main+'&fork=1':'/studio/highlights/branches4/sample.html?clip='+id+'&fork=1'
    await request('Page.navigate',{url:host+action})
    const intro=await until(()=>{
      const q=s=>document.querySelector(s)
      const clips=[...document.querySelectorAll('.branches video')]
      if(!q('#crossroads')?.open||q('#try-path').disabled||clips.length!==2||clips.some(v=>v.readyState<2))return
      return {title:q('#branch-title').textContent,labels:clips.map(v=>v.closest('button').querySelector('b').textContent),
        sizes:clips.map(v=>[v.videoWidth,v.videoHeight]),sources:clips.map(v=>new URL(v.currentSrc).pathname),
        overflow:document.documentElement.scrollWidth>innerWidth||q('#crossroads').scrollWidth>q('#crossroads').clientWidth+1}
    },null,id+' 分岔')
    assert.deepEqual(intro,{title:story.prompt,labels:['A　'+story.a.title,'B　'+story.b.title],sizes:[[1280,720],[1280,720]],
      sources:['a','b'].map(side=>'/studio/highlights/branches4/'+story[side].video.slice(2)),overflow:false})
    const pick=rows.length%2?'b':'a'
    await evaluate(key=>document.querySelector('[data-path="'+key+'"]').click(),pick)
    const outcome=await until(()=>{
      const q=s=>document.querySelector(s)
      if(q('#repeat-path').hidden)return
      const clips=[...document.querySelectorAll('.branches video')]
      return {ended:clips.map(v=>v.ended),duration:clips.map(v=>v.duration),
        captions:clips.map(v=>v.closest('button').querySelector('span:not([hidden])')?.textContent),
        selected:q('.branches [aria-pressed=true]')?.dataset.path,
        overflow:q('#crossroads').scrollWidth>q('#crossroads').clientWidth+1}
    },null,id+' 双路同播')
    assert.deepEqual(outcome.ended,[true,true])
    assert.equal(outcome.selected,pick)
    assert.equal(outcome.overflow,false)
    assert.deepEqual(outcome.captions,[story.a.outcome,story.b.outcome])
    assert.ok(outcome.duration.every(d=>Math.abs(d-p.duration)<.001))
    const shot=await request('Page.captureScreenshot',{format:'png',fromSurface:true})
    writeFileSync(join(dir,id+'-phone.png'),Buffer.from(shot.data,'base64'))
    await evaluate(()=>document.querySelector('#try-path').click())
    const branch=await stage()
    assert.deepEqual(branch,original)
    rows.push({id,main,seek,frame,tick,remix,branch:merged?action:null,entry:branch.text,
      pick,labels:intro.labels,ended:outcome.ended,duration:outcome.duration,overflow:outcome.overflow})
    console.log(id,merged?'已接入':'单独预演','原片与分岔接手一致 T'+tick)
  }
  const result={mode:merged?'merged':'isolated-preview',deviceTest:false,screen,browser:product,externalRequests:0,
    manifestHash:hash(stories),replaysSha256:sha(bytes),rows}
  writeFileSync(process.argv.includes('--record')?base('./entry.json'):join(dir,'entry.json'),JSON.stringify(result,null,2)+'\n')
})

