// 隔离的本机回放。尝试访问外部时直接阻断。故意不依赖尚未登记的片号。
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {isolated} from './browser.mjs'
import {base,read,digest} from './choreography.mjs'
import {clips} from './manifest.mjs'
import {moments} from './moments.mjs'
import {channels} from '../model.mjs'
import {reference} from './compare.mjs'
const host='http://127.0.0.1:47361'
const report={humanEvidence:false,source:'season21/replay.html + official mountPlayer',clock:'60 Hz controlled after pause check',rows:[]}
const delay=ms=>new Promise(r=>setTimeout(r,ms))
const record=process.argv.includes('--record')
const grouped=process.argv.includes('--grouped')
const evidenceName=grouped?'grouped.json':'hands.json'
report.stepsPerPaint=grouped?3:1
const captures=new Map(),saved=read('choices.json')
const exercise=(c,mobile)=>isolated(async({request,route,product,evaluate})=>{
  report.browser=product
  const q=saved.find(x=>x.id===c.id),m=moments.get(c.id)
  const screen=mobile?{width:390,height:844}:{width:1366,height:845}
  await request('Emulation.setDeviceMetricsOverride',{...screen,mobile,deviceScaleFactor:1})
  await request('Emulation.setTouchEmulationEnabled',{enabled:mobile,...(mobile?{maxTouchPoints:2}:{})})
  await route(event=>request(new URL(event.request.url).origin===host?'Fetch.continueRequest':'Fetch.failRequest',
    {requestId:event.requestId,...(new URL(event.request.url).origin===host?{}:{errorReason:'Aborted'})}))
  const path='/studio/highlights/season21/replay.html?clip='+c.id
  const page=await request('Page.navigate',{url:host+path})
  assert.ok(!page.errorText,page.errorText)
  const wait=async fn=>{
    for(let i=0;i<180;i++){
      if(await evaluate(fn))return
      await delay(60)
    }
    throw Error('等待超时 '+fn+' '+await evaluate(()=>[location.pathname,document.querySelector('#cue')?.textContent,document.querySelector('video')?.error?.message]))
  }
  await wait(()=>document.querySelector('#join')?.hidden===false&&document.querySelector('video')?.readyState>=2)
  const media=await evaluate(async seconds=>{
    const $=s=>document.querySelector(s),v=$('video')
    v.pause()
    if(Math.abs(v.currentTime-seconds)>.00001)await new Promise(resolve=>{v.onseeked=resolve;v.currentTime=seconds})
    const img=new Image();img.src=v.poster;await img.decode()
    return {caption:$('#caption').textContent,credit:$('#byline').textContent,video:v.getAttribute('src'),jpg:v.getAttribute('poster'),
      size:[v.videoWidth,v.videoHeight,img.naturalWidth,img.naturalHeight],frames:Math.round(v.duration*30),
      at:Math.floor(v.currentTime*30),recipe:$('#file').getAttribute('href'),tease:$('#cue').textContent}
  },c.handoff.seek)
  assert.deepEqual(media,{caption:c.caption,credit:'造场出品 · '+channels.get(c.author).name+' · '+c.topic+(c.note.includes('作者改编')?' · 编辑改编':c.note.includes('手选')?' · 编辑手选':''),
    video:c.video,jpg:c.poster,size:[1280,720,1280,720],frames:c.frames,at:m.frame,recipe:'./recipes/'+c.id+'.json',tease:m.tease})
  const keyboard={1:['ArrowLeft',37,'left'],2:['ArrowRight',39,'right'],4:['ArrowUp',38,'up'],8:['ArrowDown',40,'down'],16:['Space',32,'action']}
  async function press(selector,id=0,prior=[]){
    const point=await evaluate(selector=>{
      const el=document.querySelector(selector)
      el.scrollIntoView({block:'nearest',behavior:'instant'})
      const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      if(!el.contains(document.elementFromPoint(x,y)))throw Error('按钮被遮挡 '+selector)
      return {x,y}
    },selector)
    await request('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[...prior,{...point,id}]})
    return {...point,id}
  }
  const release=()=>request('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  async function click(selector,touch){
    if(touch){await press(selector);await release()}
    else await evaluate(s=>document.querySelector(s).click(),selector)
  }
  async function key(bit,down){
    const [code,windowsVirtualKeyCode]=keyboard[bit]
    await request('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',code,key:bit===16?' ':code,windowsVirtualKeyCode})
  }
  const idle=read('first-try.json').rows.find(x=>x.id===c.id).idle
  const check=await reference(c,q,idle)
  const sample=async(path='lead')=>{
    const {state,mode,...ui}=await evaluate(async({config,runs})=>{
      const {inspect}=await import('./replay.mjs')
      const {mode,...state}=inspect()
      const cv=document.querySelector('#stage canvas')
      const buffer=cv.getContext('2d').getImageData(0,0,960,540).data
      const hash=await crypto.subtle.digest('SHA-256',buffer)
      const {createScene}=await import('../../../production/forge/'+config.engine+'/index.mjs')
      const {decorate}=await import('../../forge/finish.mjs')
      const raw=decorate(createScene,true)(config)
      const fields=['left','right','up','down','action']
      for(const [mask,n] of runs){
        const input=Object.fromEntries(fields.map((key,i)=>[key,!!(mask&(1<<i))]))
        for(let k=0;k<n;k++)raw.step(1/60,input)
      }
      const tmp=document.createElement('canvas')
      tmp.width=960;tmp.height=540
      const ctx=tmp.getContext('2d',{alpha:false});raw.draw(ctx)
      const plain=ctx.getImageData(0,0,960,540).data
      const direct=[...new Uint8Array(await crypto.subtle.digest('SHA-256',plain))].map(v=>v.toString(16).padStart(2,'0')).join('')
      const delta={pixels:0,max:0,total:0}
      for(let j=0;j<plain.length;j+=4){
        let d=0
        for(let k=j;k<j+4;k++){
          const v=Math.abs(plain[k]-buffer[k])
          d=Math.max(d,v);delta.total+=v
        }
        if(d){delta.pixels++;delta.max=Math.max(delta.max,d)}
      }
      return {state,mode,direct,delta,goal:document.querySelector('#challenge').dataset.state,frame:[...new Uint8Array(hash)].map(v=>v.toString(16).padStart(2,'0')).join(''),
        score:parseInt(document.querySelector('[data-score]').textContent),
        cue:document.querySelector('#cue').textContent,overflow:document.documentElement.scrollWidth>innerWidth+1,
        paused:document.querySelector('video').paused}
    },{config:c.config,runs:q.beforeRuns.concat(path==='lead'?[]:path==='main'?q.afterRuns:path==='other'?q.alternateRuns:idle.runs)})
    if(ui.delta.pixels)console.log(c.id,path,mobile?'touch':'keyboard','逐通道复核',ui.delta,ui.direct,ui.frame)
    if(!grouped)assert.equal(ui.direct,ui.frame,c.id+' 逐步绘制与原生画面')
    assert.equal(ui.paused,true)
    assert.equal(ui.overflow,false)
    assert.equal(ui.score,state.score)
    return {mode,tick:state.tick??Math.round(state.time*60),status:state.status,...check(path,state),...ui}
  }
  await click('#join',mobile)
  await wait(()=>document.querySelector('#stage .zcplay[data-state=ready][data-join]'))
  const start=await sample()
  const px=read('pixels.json').clips.find(p=>p.id===c.id)
  assert.equal(start.frame,px.rgbaSha256[m.tick],c.id+' 接手画布和原生录制帧不同')
  assert.deepEqual([start.nodeHash,start.tick,start.mode,start.cue,start.goal],[q.startHash,m.tick,'ready',m.lead,'ready'])
  await delay(550)
  assert.deepEqual(await sample(),start)
  if(record&&mobile&&!grouped){
    const {data}=await request('Page.captureScreenshot',{format:'jpeg',quality:87})
    captures.set('mobile-'+c.id+'.jpg',Buffer.from(data,'base64'))
  }
  await evaluate(stride=>{
    let now=performance.now(),seq=0
    const handles=new Map()
    Object.defineProperty(performance,'now',{value:()=>now})
    window.requestAnimationFrame=fn=>{handles.set(++seq,fn);return seq}
    window.cancelAnimationFrame=id=>handles.delete(id)
    window.advance=n=>{
      for(let sample=0;sample<n;sample+=stride){
        now+=Math.min(n-sample,stride)*1000/60+.0001
        const funcs=[...handles.values()]
        handles.clear()
        if(!funcs.length)throw Error('动画时钟停止')
        for(const fn of funcs)fn(now)
        if(stride===1)document.querySelector('#stage canvas').getContext('2d').getImageData(0,0,960,540)
      }
    }
  },report.stepsPerPaint)
  async function pressRuns(runs){
    let held=0
    const fingers=[]
    for(const [mask,n] of runs){
      if(mobile){
        if(held&~mask){await release();held=0;fingers.length=0}
        for(const [bit,[,,name]] of Object.entries(keyboard))if(mask&bit&&!(held&bit))
          fingers.push(await press('#stage [data-key="'+name+'"]',Number(bit),fingers))
        const down=await evaluate(()=>[...document.querySelectorAll('#stage [data-key][data-held]')].map(b=>b.dataset.key).sort())
        assert.deepEqual(down,Object.entries(keyboard).flatMap(([bit,item])=>mask&bit?[item[2]]:[]).sort())
      }else{
        for(const bit of [1,2,4,8,16])if(held&bit&&!(mask&bit))await key(bit,false)
        for(const bit of [1,2,4,8,16])if(mask&bit&&!(held&bit))await key(bit,true)
      }
      await evaluate(n=>window.advance(n),n)
      held=mask
    }
    if(held){if(mobile)await release()
      else for(const bit of [1,2,4,8,16])if(held&bit)await key(bit,false)}
  }
  const outputs=[]
  for(const [cut,runs,expected] of [['main',q.afterRuns,q.endHash],['other',q.alternateRuns,q.altHash],['idle',idle.runs,idle.endHash]]){
    if(outputs.length){
      await click('#retry',mobile)
      await wait(()=>document.querySelector('#stage .zcplay[data-state=ready][data-join]'))
      assert.deepEqual(await sample(),start)
    }
    await click('#stage [data-start]',mobile)
    await wait(()=>document.querySelector('#stage .zcplay[data-state=playing]'))
    await pressRuns(runs)
    const last=await sample(cut)
    assert.equal(last.goal,cut==='main'?'done':cut==='idle'&&!idle.miss?'ready':'miss')
    assert.equal(last.nodeHash,expected,c.id+' '+cut+' '+JSON.stringify(last))
    assert.equal(last.mode,last.status)
    assert.equal(last.status,'playing')
    assert.equal(last.tick,c.lastTick)
    outputs.push({cut,...last})
  }
  const noInput=outputs.pop()
  assert.notEqual(noInput.nodeHash,outputs[0].nodeHash)
  assert.notEqual(outputs[0].frame,outputs[1].frame)
  await click('#back',mobile)
  await wait(()=>document.querySelector('video').hidden===false&&!document.querySelector('#stage canvas'))
  report.rows.push({id:c.id,screen,input:mobile?'touch':'keyboard',media,start,pauseMs:550,outputs,noInput,retrySame:true})
  console.log(c.id,mobile?'触摸模拟':'键盘','接手、重试、两条实录与空操作逐字段一致')
})
for(const mobile of [true,false])for(const c of clips)await exercise(c,mobile)
if(record){
  for(const [name,bytes] of captures)writeFileSync(base(name),bytes)
  writeFileSync(base(evidenceName),JSON.stringify(report,null,2)+'\n')
}else{
  // 不同机器文字栅格化允许差异，状态与各显示值都要一致。每次仍比较同浏览器重试前后的全部像素。
  const neutral=x=>JSON.parse(JSON.stringify(x,(k,v)=>k==='frame'?undefined:v))
  assert.deepEqual(neutral(report.rows),neutral(read(evidenceName).rows))
}
console.log('OK',report.rows.length*3,'条独立回放接手路径（含空操作）')
