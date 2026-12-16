// 在空白用户目录打开原版发现页。静态文件从磁盘经独立浏览器管道应答，无本地 HTTP 服务。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {host,localAssets} from '../../season11/registered/assets.mjs'
import {isolated} from './headless.mjs'
import {read} from '../choreography.mjs'
import {clips} from '../manifest.mjs'
import {moments,momentTime} from '../../moments.mjs'
import {feed,lookup,toPath,href} from '../../model.mjs'
import {clipFile} from '../../series.mjs'
const saved=read('choices.json')
const live=process.argv.includes('--live')
const file=live?'live.json':'reduced.json'
const report={humanEvidence:false,source:'local files via pipe, real discovery page',clock:'60 Hz controlled after pause check',rows:[]}
const delay=ms=>new Promise(r=>setTimeout(r,ms))
const record=process.argv.includes('--record')
const path=name=>new URL(name,import.meta.url)
const captures=new Map()
// 各片各建一个空白浏览器档，避免跨页面延续先前多点触控的指针状态。
const exercise=(clip,mobileView)=>isolated(async({request,route,product,evaluate})=>{
  report.browser=product
  await localAssets(request,route)
  const wait=async fn=>{
    for(let n=0;n<240;n++){
      if(await evaluate(fn))return
      await delay(45)
    }
    throw Error('页面等待超时 '+fn+' '+await evaluate(()=>[location.href,document.querySelector('#stage')?.textContent,document.querySelector('video')?.error?.message]))
  }
  async function open(id,mobile){
    const size=mobile?{width:390,height:844}:{width:1366,height:845}
    await request('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:live?'no-preference':'reduce'}]})
    await request('Emulation.setDeviceMetricsOverride',{...size,mobile,deviceScaleFactor:1})
    await request('Emulation.setTouchEmulationEnabled',{enabled:mobile,...(mobile?{maxTouchPoints:2}:{})})
    const result=await request('Page.navigate',{url:host+href(id)})
    assert.ok(!result.errorText)
    await wait(()=>document.querySelector('#media')?.readyState>=2&&document.querySelector('#grid [data-id]'))
    assert.equal(await evaluate(()=>location.pathname+location.search),href(id))
    return size
  }
  async function inspect(p,activate){
    const data=await evaluate(async({id,activate})=>{
      const $=s=>document.querySelector(s)
      if(activate)$('#grid [data-id="'+id+'"]').click()
      const v=$('#media'),img=new Image()
      img.src=v.poster
      await img.decode()
      for(let i=0;i<200&&v.readyState<2&&!v.error;i++)await new Promise(r=>setTimeout(r,30))
      if(v.error||v.readyState<2)throw Error(id+' 视频未解码 '+v.error?.message)
      const short=url=>new URL(url).pathname.split('/studio/highlights/')[1]
      return {id,src:short(v.currentSrc),poster:short(v.poster),size:[v.videoWidth,v.videoHeight],
        posterSize:[img.naturalWidth,img.naturalHeight],frames:Math.round(v.duration*30),
        address:location.pathname+location.search,caption:$('#caption').textContent,credited:$('#byline').textContent.includes('造场出品'),
        ready:!$('#film').classList.contains('no-film'),remix:$('#remix').getAttribute('href'),tease:$('#challenge').textContent,
        jump:!$('#clutch').hidden,second:$('#clutch b').textContent,cards:document.querySelectorAll('#grid [data-id]').length}
    },{id:p.id,activate})
    const stem=clipFile(p.id).slice(2),m=moments.get(p.id)
    assert.deepEqual([data.src,data.poster,data.address,data.caption,data.credited,data.ready,data.remix,data.cards],
      [stem+'.mp4',stem+'.jpg',href(p.id),p.caption,true,true,toPath(p.recipe,p.id),feed.length-1])
    assert.equal(data.frames,read('../'+p.base+'timeline.json')[p.id].frames)
    assert.ok([...data.size,...data.posterSize].every(n=>n>0))
    if(m)assert.deepEqual([data.jump,data.tease,data.second],[true,m.tease,(m.frame/30).toFixed(2)+' s'])
    return {id:data.id,size:data.size,posterSize:data.posterSize,frames:data.frames}
  }
  const keyboard={1:['ArrowLeft',37,'left'],2:['ArrowRight',39,'right'],4:['ArrowUp',38,'up'],8:['ArrowDown',40,'down'],16:['Space',32,'action']}
  async function press(selector,id=0,other=[]){
    const point=await evaluate(selector=>{
      const el=document.querySelector(selector)
      el.scrollIntoView({block:'nearest',behavior:'instant'})
      const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      if(!el.contains(document.elementFromPoint(x,y)))throw Error('按钮被遮挡 '+selector)
      return {x,y}
    },selector)
    await request('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[...other,{...point,id}]})
    if(id){
      const captured=await evaluate(selector=>document.querySelector(selector)?.hasAttribute('data-held'),selector)
      assert.ok(captured,'未捕获触点 '+selector+' '+JSON.stringify(await evaluate(()=>window.touchTrace)))
    }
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
  async function ready(){
    await wait(()=>document.querySelector('#playbox[open] #stage .zcplay[data-state=ready][data-join]'))
    return evaluate(async()=>{
      const $=s=>document.querySelector(s),box=$('#playbox')
      return {tick:+$('#stage').dataset.tick,videoPaused:$('#media').paused,frame:await window.frameHash($('#stage canvas')),
        videoTime:$('#media').currentTime,goal:$('#goal').textContent,begin:$('#stage [data-start]').textContent,
        remix:$('#after').getAttribute('href'),replay:!$('#retry-cut').hidden,overflow:box.scrollWidth>box.clientWidth+1}
    })
  }
  // 按实际输入重建未加后期修饰的原生画布，独立比对页面接手前、两路操作后。
  const expected=async(config,runs)=>evaluate(async({config,runs})=>{
    const {createScene}=await import('/production/forge/'+config.engine+'/index.mjs')
    const {withQuestArt}=await import('/studio/forge/visual-choice/live/draw.mjs')
    let applied=0
    const still=matchMedia('(prefers-reduced-motion: reduce)').matches
    const quality=matchMedia('(max-width: 640px)').matches?'low':'normal'
    const raw=withQuestArt(createScene,{still,quality,onDraw(){applied++}})(config)
    const normal=createScene(config)
    for(const [mask,n] of runs){
      const input=Object.fromEntries(['left','right','up','down','action'].map((key,i)=>[key,!!(mask&(1<<i))]))
      for(let i=0;i<n;i++){raw.step(1/60,input);normal.step(1/60,input)}
    }
    const cv=document.createElement('canvas')
    cv.width=960;cv.height=540
    raw.draw(cv.getContext('2d',{alpha:false}))
    const s=raw.snapshot()
    const frame=await window.frameHash(cv)
    const alt=document.createElement('canvas')
    alt.width=960;alt.height=540
    normal.draw(alt.getContext('2d',{alpha:false}))
    const noArt=await window.frameHash(alt)
    if(config.composition&&(!applied||frame===noArt))throw Error('未应用原构图 '+config.composition)
    if(JSON.stringify(s)!==JSON.stringify(normal.snapshot()))throw Error('构图改变了玩法')
    return {frame,noArt,score:s.score,status:s.status,hint:s.hint,reserve:s.stamina??s.energy,reason:s.reason,
      details:s.actors?{positions:s.actors.map(a=>a.col),latched:s.latched,steps:s.steps,bumps:s.bumps}:{stars:s.stars,fruits:s.fruits,partners:s.active.map(a=>a.name)}}
  },{config,runs})
  const evidence=async(c,mobile)=>{
    const p=lookup.get(c.id),q=saved.find(x=>x.id===p.id),m=moments.get(c.id)
    const screen=await open(c.id,mobile)
    await inspect(p,false)
    await evaluate(async seek=>{
      window.frameHash=async cv=>{
        const array=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data
        const hash=await crypto.subtle.digest('SHA-256',array)
        return [...new Uint8Array(hash)].map(v=>v.toString(16).padStart(2,'0')).join('')
      }
      if(seek===null)return
      const v=document.querySelector('#media')
      v.pause()
      await new Promise(resolve=>{v.onseeked=resolve;v.currentTime=seek})
    },mobile?null:momentTime(m))
    const before=await expected(p.config,q.beforeRuns)
    const button=mobile?'#clutch':'#take'
    await click(button,mobile)
    const start=await ready()
    assert.deepEqual([start.tick,start.videoPaused,start.frame,start.remix,start.replay,start.overflow],
      [m.tick,true,before.frame,toPath(p.recipe,p.id),true,false])
    if(p.config.engine==='relay'){
      const labels=await evaluate(()=>[...document.querySelectorAll('#stage [data-key]')].map(k=>k.textContent))
      assert.deepEqual(labels,['←','→','↑','↓','换人'])
    }
    if(mobile){
      assert.ok(start.goal.includes(m.lead))
      assert.equal(start.begin,m.begin||'接手游戏')
    }else assert.equal(Math.floor(start.videoTime*30),m.frame)
    await delay(550)
    assert.deepEqual(await ready(),start)
    if(record&&mobile&&live){
      const {data}=await request('Page.captureScreenshot',{format:'jpeg',quality:86})
      captures.set(c.id+'.jpg',Buffer.from(data,'base64'))
    }
    await evaluate(()=>{
      window.touchTrace=[]
      for(const type of ['pointerdown','pointercancel','pointerup'])document.addEventListener(type,e=>{
        const b=e.target
        window.touchTrace.push([type,b.dataset.key||b.id||b.tagName])
      },true)
      let now=performance.now(),seq=0
      const handles=new Map()
      Object.defineProperty(performance,'now',{value:()=>now})
      window.requestAnimationFrame=fn=>{handles.set(++seq,fn);return seq}
      window.cancelAnimationFrame=id=>handles.delete(id)
      window.advance=n=>{
        for(let sample=0;sample<n;sample+=3){
          now+=Math.min(n-sample,3)*1000/60+.0001
          const funcs=[...handles.values()]
          handles.clear()
          if(!funcs.length)throw Error('动画时钟停止')
          for(const fn of funcs)fn(now)
        }
      }
    })
    const outputs=[]
    for(const [name,suffix,facts] of [['main',q.afterRuns,q.after],['other',q.alternateRuns,q.alternate]]){
      if(outputs.length){
        await click('#retry-cut',mobile)
        await delay(130)
        assert.deepEqual(await ready(),start)
      }
      // 管道一次结束全部触点。双指跳后花一帧重新按右，保留完整记录，独立检查同一结局。
      const runs=mobile?suffix.flatMap(([mask,n],i)=>suffix[i-1]?.[0]===18&&mask===2?[[0,1],[2,n-1]]:[[mask,n]]):suffix
      const sample=await expected(p.config,[...q.beforeRuns,...runs])
      assert.deepEqual([sample.score,sample.status,sample.reserve,sample.hint,sample.reason],
        [facts.score,facts.status,facts.stamina??facts.energy,
          facts.hint,facts.reason])
      assert.deepEqual(sample.details,p.config.engine==='relay'?
        {positions:facts.actors.map(a=>a.col),latched:facts.latched,steps:facts.steps,bumps:facts.bumps}:
        {stars:facts.stars,fruits:facts.fruits,partners:facts.active.map(a=>a.name)})
      await click('#stage [data-start]',mobile)
      await wait(()=>document.querySelector('#stage .zcplay[data-state=playing]'))
      // 按下开始后手机控制区会重新排版，等浏览器完成一次合成再读取触点坐标。
      if(mobile)await delay(250)
      let tick=m.tick,held=0
      const touches=[]
      const events=[]
      for(const [mask,n] of runs){
        if(mask!==held){
          const delta=mask^held
          if(mobile){
            if(!mask){await release();touches.length=0}
            else{
              assert.ok(keyboard[delta]&&(mask&delta))
              touches.push(await press('#stage [data-key="'+keyboard[delta][2]+'"]',delta,touches))
            }
          }else{
            assert.ok(keyboard[delta])
            await key(delta,!!(mask&delta))
          }
          events.push([tick+1,mask])
          held=mask
        }
        if(mobile){
          const active=await evaluate(()=>[...document.querySelectorAll('#stage [data-key][data-held]')].map(el=>el.dataset.key))
          assert.deepEqual(active,Object.entries(keyboard).flatMap(([bit,item])=>mask&bit?[item[2]]:[]),p.id+' T'+tick)
        }
        await evaluate(n=>window.advance(n),n)
        tick+=n
      }
      if(held){
        if(mobile)await release()
        else await key(held,false)
      }
      assert.equal(tick,facts.tick)
      const actual=await evaluate(async()=>{
        const $=s=>document.querySelector(s)
        return {frame:await window.frameHash($('#stage canvas')),score:parseInt($('#stage [data-score]').textContent),
          status:$('#stage .zcplay').dataset.state,hud:$('#stage [data-hint]').textContent}
      })
      if(actual.frame!==sample.frame)console.log(p.id,name,events,await evaluate(()=>window.touchTrace))
      assert.deepEqual([actual.frame,actual.score,actual.status],[sample.frame,sample.score,sample.status],c.id+' '+button+' '+name+' '+JSON.stringify(actual))
      if(record&&mobile&&live&&p.config.engine==='relay'){
        const {data}=await request('Page.captureScreenshot',{format:'jpeg',quality:89})
        captures.set(c.id+'-'+name+'.jpg',Buffer.from(data,'base64'))
      }
      outputs.push({name,tick,runs,events,...actual,defaultBackground:sample.noArt,
        releaseGaps:runs.length-suffix.length,reason:sample.reason,reference:sample.details,reserve:sample.reserve})
    }
    assert.notEqual(outputs[0].frame,outputs[1].frame)
    const {frame,tick,begin,goal}=start
    report.rows.push({id:p.id,screen,button,input:mobile?'touch':'keyboard',start:{tick,frame,begin,goal,defaultBackground:before.noArt,composition:p.config.composition??null},
      pauseMs:550,retrySame:true,outputs})
    console.log(p.id,button,'暂停、原始画布、双路输入和重试一致')
  }
  if(clip)return evidence(clip,mobileView)
  report.media=[]
  await open(feed[0].id,false)
  for(const [i,p] of feed.entries()){
    report.media.push(await inspect(p,i>0))
    if((i+1)%20===0)console.log(i+1,'条实机在发现页解码成功')
  }
  assert.equal(report.media.length,88)
})
for(const mobile of [true,false])for(const c of clips)await exercise(c,mobile)
await exercise()
if(record)for(const [name,bytes] of captures)writeFileSync(path(live?'live-'+name:name),bytes,{flag:'wx'})
if(!live){
  // 新的宿主文案由正常动态复验结果交叉核对。原始失败快照和首轮记录保持原样。
  const old=JSON.parse(readFileSync(path('discovery.json')))
  const standard=JSON.parse(readFileSync(path('live.json')))
  const prior=structuredClone(old.rows)
  for(const [i,row] of prior.entries()){
    const ctrl=standard.rows[i]
    assert.deepEqual([ctrl.id,ctrl.input],[row.id,row.input])
    for(const [j,output] of row.outputs.entries()){
      assert.equal(ctrl.outputs[j].name,output.name)
      output.hud=ctrl.outputs[j].hud
    }
  }
  assert.deepEqual(report.rows,prior)
  assert.deepEqual(report.media,old.media)
}
if(record)writeFileSync(path(file),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
else {
  const proof=JSON.parse(readFileSync(path(file)))
  assert.deepEqual(report.rows,proof.rows)
  assert.deepEqual(report.media,proof.media)
}
console.log('OK',report.browser,report.media.length,'条发现页视频和封面，',report.rows.length*2,'条操作路径')
