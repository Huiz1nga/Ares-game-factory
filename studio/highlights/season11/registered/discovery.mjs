// 在空白用户目录打开原版发现页。静态文件从磁盘经独立浏览器管道应答，无本地 HTTP 服务。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {host,localAssets} from './assets.mjs'
import {isolated} from './headless.mjs'
import {read} from '../choreography.mjs'
import {clips} from '../manifest.mjs'
import {moments,momentTime} from '../../moments.mjs'
import {feed,lookup,toPath,href} from '../../model.mjs'
import {clipFile} from '../../series.mjs'
const saved=read('choices.json')
const report={humanEvidence:false,source:'local files via pipe, real discovery page',clock:'60 Hz controlled after pause check',rows:[]}
const delay=ms=>new Promise(r=>setTimeout(r,ms))
const record=process.argv.includes('--record')
const path=name=>new URL(name,import.meta.url)
await isolated(async({request,route,product,evaluate})=>{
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
    await request('Emulation.setDeviceMetricsOverride',{...size,mobile,deviceScaleFactor:1})
    await request('Emulation.setTouchEmulationEnabled',{enabled:mobile})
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
  const captures=new Map()
  const keyboard={1:['ArrowLeft',37,'left'],2:['ArrowRight',39,'right'],4:['ArrowUp',38,'up'],8:['ArrowDown',40,'down'],16:['Space',32,'action']}
  async function press(selector){
    const point=await evaluate(selector=>{
      const el=document.querySelector(selector)
      el.scrollIntoView({block:'nearest',behavior:'instant'})
      const r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      if(!el.contains(document.elementFromPoint(x,y)))throw Error('按钮被遮挡 '+selector)
      return {x,y}
    },selector)
    await request('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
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
    const raw=createScene(config)
    for(const [mask,n] of runs){
      const input=Object.fromEntries(['left','right','up','down','action'].map((key,i)=>[key,!!(mask&(1<<i))]))
      for(let i=0;i<n;i++)raw.step(1/60,input)
    }
    const cv=document.createElement('canvas')
    cv.width=960;cv.height=540
    raw.draw(cv.getContext('2d',{alpha:false}))
    const s=raw.snapshot()
    return {frame:await window.frameHash(cv),score:s.score,status:s.status,hp:s.hp??null,hint:s.hint}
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
    if(mobile){
      assert.ok(start.goal.includes(m.lead))
      assert.equal(start.begin,m.begin||'接手游戏')
    }else assert.equal(Math.floor(start.videoTime*30),m.frame)
    await delay(550)
    assert.deepEqual(await ready(),start)
    if(record&&mobile){
      const {data}=await request('Page.captureScreenshot',{format:'jpeg',quality:86})
      captures.set(c.id+'.jpg',Buffer.from(data,'base64'))
    }
    await evaluate(()=>{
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
      const instant=!!(mobile&&m.begin)
      const runs=instant?suffix.slice(1):suffix
      // 蓄力入口首触立即按下动作键，因此只省去录制开始前的空等，不改变按住和飞行的步数。
      if(instant)assert.deepEqual([suffix[0][0],runs[0][0]],[0,16])
      const sample=await expected(p.config,[...q.beforeRuns,...runs])
      assert.deepEqual([sample.score,sample.status,sample.hp,sample.hint],[facts.score,facts.status,facts.hp??null,facts.hint])
      if(!instant)await click('#stage [data-start]',mobile)
      let tick=m.tick
      for(const [mask,n] of runs){
        if(mask){
          assert.ok(keyboard[mask])
          if(mobile)await press(instant&&tick===m.tick?'#stage [data-start]':'#stage [data-key="'+keyboard[mask][2]+'"]')
          else await key(mask,true)
        }
        await evaluate(n=>window.advance(n),n)
        if(mask){
          if(mobile)await release()
          else await key(mask,false)
        }
        tick+=n
      }
      const actual=await evaluate(async()=>{
        const $=s=>document.querySelector(s)
        return {frame:await window.frameHash($('#stage canvas')),score:parseInt($('#stage [data-score]').textContent),
          status:$('#stage .zcplay').dataset.state,hud:$('#stage [data-hint]').textContent}
      })
      assert.deepEqual([actual.frame,actual.score,actual.status],[sample.frame,sample.score,sample.status],c.id+' '+button+' '+name+' '+JSON.stringify(actual))
      outputs.push({name,tick,skippedNeutralTicks:facts.tick-tick,runs,...actual,referenceHp:sample.hp})
    }
    assert.notEqual(outputs[0].frame,outputs[1].frame)
    const {frame,tick,begin,goal}=start
    report.rows.push({id:p.id,screen,button,input:mobile?'touch':'keyboard',start:{tick,frame,begin,goal},
      pauseMs:550,retrySame:true,outputs})
    console.log(p.id,button,'暂停、原始画布、双路输入和重试一致')
  }
  for(const mobile of [false,true])for(const c of clips)await evidence(c,mobile)
  report.media=[]
  await open(feed[0].id,false)
  for(const [i,p] of feed.entries()){
    report.media.push(await inspect(p,i>0))
    if((i+1)%20===0)console.log(i+1,'条实机在发现页解码成功')
  }
  assert.equal(report.media.length,85)
  if(record){
    for(const [name,bytes] of captures)writeFileSync(path(name),bytes,{flag:'wx'})
  }
})
if(record)writeFileSync(path('discovery.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'})
else {
  const proof=JSON.parse(readFileSync(path('discovery.json')))
  assert.deepEqual(report.rows,proof.rows)
  assert.deepEqual(report.media,proof.media)
}
console.log('OK',report.browser,report.media.length,'条发现页视频和封面，',report.rows.length*2,'条操作路径')
