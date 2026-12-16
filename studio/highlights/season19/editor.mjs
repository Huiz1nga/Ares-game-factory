// 下载到本目录内的新临时目录，离线打开、改目标、再下载并打开。只复用生产编辑器。
import {isolated,dir} from './browser.mjs'
import {clips} from './manifest.mjs'
import {goals} from './goals.mjs'
import {base,read,hash,digest} from './choreography.mjs'
import {decodeStep} from '../portable/transfer.mjs'
import {placesFor} from '../../forge/places.mjs'
import {makePortable} from '../portable/index.mjs'
import {mkdtempSync,readFileSync,readdirSync,unlinkSync,rmdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const record=process.argv.includes('--record')
const host='http://127.0.0.1:47361',links=read('links.json'),evidence=[]
const later=n=>new Promise(ok=>setTimeout(ok,n))
const folder=mkdtempSync(join(dir,'edition-'))
const files=new Set()
try{
  await isolated(async({request,route,evaluate})=>{
    const local=pathToFileURL(folder).href+'/'
    await request('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:folder},null)
    await route(e=>{
      const path=e.request.url
      const here=path.startsWith(local)||path.startsWith(host+'/')||/^(blob:|data:)/.test(path)
      return request(here?'Fetch.continueRequest':'Fetch.failRequest',{requestId:e.requestId,...(here?{}:{errorReason:'Aborted'})})
    })
    const wait=async(test,what)=>{
      for(let n=0;n<180;n++){if(await test())return;await later(70)}
      throw Error(what+' 超时 '+await evaluate(()=>document.querySelector('#tip')?.textContent||document.title))
    }
    const visit=async(url,where)=>{
      const page=await request('Page.navigate',{url})
      assert.ok(!page.errorText,page.errorText)
      await wait(()=>evaluate(({url,where})=>location.href===url&&!!document.querySelector(where),{url,where}),where)
    }
    const download=async selector=>{
      await evaluate(s=>document.querySelector(s).click(),selector)
      let file
      await wait(()=>{
        file=readdirSync(folder).find(n=>/^zaochang-remix-[\w-]+\.html$/.test(n)&&!files.has(n))
        return !!file
      },selector)
      files.add(file)
      const path=join(folder,file),bytes=readFileSync(path)
      return {url:pathToFileURL(path).href,sha256:hash(bytes),bytes:bytes.length,file}
    }
    const state=()=>evaluate(async()=>{
      const $=s=>document.querySelector(s)
      const canvas=$('#game canvas')
      const bytes=canvas.getContext('2d').getImageData(0,0,960,540).data
      const digest=await crypto.subtle.digest('SHA-256',bytes)
      return {frame:[...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join(''),
        ready:!!$('#game [data-state=ready]'),join:!!$('#game [data-join]'),
        score:$('#game [data-score]').textContent,goal:$('#target-caption').textContent,
        config:JSON.parse($('#zc-config').textContent),point:JSON.parse($('#zc-baton').textContent),
        overflow:document.documentElement.scrollWidth>innerWidth+1}
    })
    // 用下载文件实际嵌入的模块重新绘制。实录、独立回放与离线画布均要求同帧像素相同。
    const compare=async proof=>evaluate(async ({afterRuns,alternateRuns})=>{
      const url=document.querySelector('script[type=module]').textContent.match(/import \{createScene\} from "([^"]+)"/)[1]
      if(!url.startsWith('data:text/javascript;base64,'))throw Error('非内嵌场景')
      const {createScene}=await import(url)
      const config=JSON.parse(document.querySelector('#zc-config').textContent)
      const point=JSON.parse(document.querySelector('#zc-baton').textContent)
      const fields=['left','right','up','down','action']
      const scene=createScene(config)
      const run=runs=>{
        for(const [mask,ticks] of runs){
          const frame=Object.fromEntries(fields.map((key,i)=>[key,!!(mask&(1<<i))]))
          for(let t=0;t<ticks;t++)scene.step(1/60,frame)
        }
        return scene.snapshot()
      }
      const before=run(point.runs)
      const canvas=document.createElement('canvas');canvas.width=960;canvas.height=540
      const ctx=canvas.getContext('2d',{alpha:false})
      const frameHash=async()=>{
        scene.draw(ctx)
        const pixels=ctx.getImageData(0,0,960,540).data
        const buf=await crypto.subtle.digest('SHA-256',pixels)
        return [...new Uint8Array(buf)].map(v=>v.toString(16).padStart(2,'0')).join('')
      }
      const frame=await frameHash(),jpg=canvas.toDataURL('image/jpeg',.86).split(',')[1]
      const after=run(afterRuns),main=await frameHash()
      scene.reset()
      run(point.runs)
      const other=run(alternateRuns),alt=await frameHash()
      return {frame,before,after,other,jpg,endPixels:[main,alt]}
    },{afterRuns:proof.afterRuns,alternateRuns:proof.alternateRuns})
    const page='#game .zcplay[data-state=ready]'
    for(const [i,c] of clips.entries()){
      const {id,recipe,config}=c,l=links[i]
      assert.equal(l.id,id)
      const point=decodeStep(l.fragment,config)
      const screen=i===1?{width:1366,height:845}:{width:390,height:844}
      await request('Emulation.setDeviceMetricsOverride',{...screen,mobile:i!==1,deviceScaleFactor:1})
      await visit(new URL(l.replay,host+'/studio/highlights/season19/').href,'#portable:enabled')
      const ticket={v:1,code:point.code,from:point.end,key:goals[i].key}
      const ref=await makePortable(recipe,undefined,{point,ticket})
      // 直接取这一轮读到的实际接手像素，避免把机器字体差异当作失败。
      await evaluate(()=>document.querySelector('#join').click())
      const paused=await evaluate(async()=>{
        const canvas=document.querySelector('#stage canvas')
        const raw=canvas.getContext('2d').getImageData(0,0,960,540).data
        return [...new Uint8Array(await crypto.subtle.digest('SHA-256',raw))].map(v=>v.toString(16).padStart(2,'0')).join('')
      })
      const before=await download('#portable')
      assert.equal(before.file,ref.filename)
      assert.equal(before.sha256,hash(ref.html))
      await visit(before.url,page)
      const first=await state()
      assert.deepEqual(first.config,config)
      assert.deepEqual(first.point,point)
      const invite=await evaluate(()=>{
        const badge=document.querySelector('.zc-invite')
        return {ticket:JSON.parse(document.querySelector('#zc-ticket').textContent),
          key:badge?.dataset.goal,status:badge?.dataset.result,title:badge?.querySelector('strong')?.textContent}
      })
      assert.deepEqual(invite,{ticket,key:goals[i].key,status:'ready',title:goals[i].title})
      const proof=read('choices.json')[i],embedded=await compare(proof)
      assert.equal(first.frame,embedded.frame,id+' 离线接手画面与嵌入组件的直接绘制应相同')
      const ui=read('hands.json').rows.filter(r=>r.id===id)
      assert.deepEqual(ui.map(r=>r.input),['touch','keyboard'])
      const browserHashes=[digest(embedded.before),digest(embedded.after),digest(embedded.other)]
      for(const row of ui)assert.deepEqual(browserHashes,[row.start.hash,...row.outputs.map(o=>o.hash)],id+' 同浏览器三个完整状态')
      const scenery=!!placesFor(config)
      assert.equal(first.frame,paused,id+' 回放和离线接手画面')
      const native=read('pixels.json').clips[i].rgbaSha256[c.handoff.tick]
      assert.equal(first.frame,native,id+' 录制原生画布与离线接手画面')
      assert.equal(embedded.endPixels[0],read('pixels.json').clips[i].rgbaSha256[c.lastTick])
      assert.notEqual(...embedded.endPixels)
      for(const row of read('hands.json').rows.filter(row=>row.id===id)){
        assert.deepEqual(embedded.endPixels,row.outputs.map(o=>o.frame),id+' 两条路线的离线原生画面与 '+row.input+' 结果一致')
      }
      if(record)writeFileSync(base('editor-'+id+'.jpg'),Buffer.from(embedded.jpg,'base64'))
      assert.deepEqual([first.ready,first.join,first.overflow],[true,true,false])
      await evaluate(()=>document.querySelector('[data-target="3"]').click())
      const next=await state()
      assert.deepEqual([next.ready,next.join,next.score,next.overflow],[true,false,'0 / 3',false])
      const changed=await download('#download')
      await visit(changed.url,page)
      const reopened=await state()
      assert.equal(await evaluate(()=>JSON.parse(document.querySelector('#zc-ticket').textContent)),null)
      assert.deepEqual(reopened,{...next,point:null,config:{...config,target:3}})
      const strip=({url,...rest})=>rest
      evidence.push({id,invite,screen,handoff:c.handoff.tick,scenery,native,browserHashes,endPixels:embedded.endPixels,pausedPixelsMatch:first.frame===paused,offlinePixelsMatch:true,threeStateHashesMatch:true,
        firstGoal:first.goal,score:first.score,modified:next.goal,scoreAfterReopen:reopened.score,
        newPoint:reopened.point,original:strip(before),remix:strip(changed)})
      console.log(id,first.goal,'→',next.goal,'已从 HTML 接手、改目标、重新下载打开')
    }
  })
}finally{
  for(const name of readdirSync(folder))if(/^(?:zaochang-remix-[\w-]+\.html|[\w -]+\.crdownload)$/.test(name))unlinkSync(join(folder,name))
  if(!readdirSync(folder).length)rmdirSync(folder)
}
if(record)writeFileSync(base('editor.json'),JSON.stringify(evidence,null,2)+'\n')
else{
  // 文件散列和大小仅用来标识当次构建。若共用编辑器更新，重测行为，不重写旧证据。
  const behavior=rows=>rows.map(({original,remix,...rest})=>rest)
  assert.deepEqual(behavior(evidence),behavior(read('editor.json')))
}
