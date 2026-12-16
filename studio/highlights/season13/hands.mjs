// 在空白用户目录打开原版发现页。静态文件从磁盘经独立浏览器管道应答，无本地 HTTP 服务。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {host,localAssets} from '../season11/registered/assets.mjs'
import {isolated} from './browser.mjs'
import {read} from './choreography.mjs'
import {clips} from './manifest.mjs'
import {moments,momentTime} from '../moments.mjs'
import {feed,lookup,toPath,href} from '../model.mjs'
import {clipFile} from '../series.mjs'
const saved=read('choices.json')
const report={humanEvidence:false,source:'local files via pipe, real discovery page',clock:'60 Hz controlled after pause check',rows:[]}
const delay=ms=>new Promise(r=>setTimeout(r,ms))
const record=process.argv.includes('--record')
const path=name=>new URL(name,import.meta.url)
const captures=new Map()
const exercise=(c,mobile)=>isolated(async({request,route,product,evaluate})=>{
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
  const expected=async(config,runs,prefix=runs.length)=>evaluate(async({config,runs,prefix})=>{
    const {createScene}=await import('/production/forge/'+config.engine+'/index.mjs')
    const raw=createScene(config)
    const cv=document.createElement('canvas')
    cv.width=960;cv.height=540
    const ctx=cv.getContext('2d',{alpha:false})
    // 复现浏览器同一张画布的绘制与读取节奏，包含接手前的暂停。
    for(const [j,[mask,n]] of runs.entries()){
      const input=Object.fromEntries(['left','right','up','down','action'].map((key,i)=>[key,!!(mask&(1<<i))]))
      for(let i=0;i<n;i++){
        raw.step(1/60,input)
        if(j>=prefix&&((i+1)%3===0||i===n-1))raw.draw(ctx)
      }
      if(j===prefix-1){
        raw.draw(ctx)
        if(j+1<runs.length){await window.frameHash(cv);await window.frameHash(cv)}
      }
    }
    window.reference=cv
    const s=raw.snapshot()
    return {frame:await window.frameHash(cv),score:s.score,status:s.status,reserve:s.hp??s.coins??s.fuel,hint:s.hint,extra:s.dodges??s.dashes??s.level}
  },{config,runs,prefix})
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
      // 触摸屏同时抬指。冲刺与闪避只响应按下，触摸版保持动作键直至转向或松手。
      const runs=suffix.map(([mask,n])=>[mask,n])
      if(mobile)for(let j=1;j<runs.length;j++){
        const [prev]=runs[j-1]
        if((prev&16)&&runs[j][0]&&runs[j][0]===(prev&15))runs[j][0]=prev
      }
      const sample=await expected(p.config,[...q.beforeRuns,...runs],q.beforeRuns.length)
      assert.deepEqual([sample.score,sample.status,sample.hint,sample.extra],[facts.score,facts.status,facts.hint,facts.dodges??facts.dashes??facts.level])
      assert.ok(Math.abs(sample.reserve-(facts.hp??facts.coins??facts.fuel))<1e-9)
      await click('#stage [data-start]',mobile)
      await wait(()=>document.querySelector('#stage .zcplay[data-state=playing]'))
      if(mobile)await delay(240)
      let held=0,tick=m.tick
      const fingers=[]
      for(const [mask,n] of runs){
        if(mobile){
          if(held&~mask){
            await release()
            held=0;fingers.length=0
          }
          for(const [bit,[,,name]] of Object.entries(keyboard))if(mask&bit&&!(held&bit))
            fingers.push(await press('#stage [data-key="'+name+'"]',Number(bit),fingers))
          const down=await evaluate(()=>[...document.querySelectorAll('#stage [data-key][data-held]')].map(b=>b.dataset.key))
          assert.deepEqual(down,Object.entries(keyboard).flatMap(([bit,item])=>mask&bit?[item[2]]:[]))
        }else{
          for(const bit of [1,2,4,8,16])if(held&bit&&!(mask&bit))await key(bit,false)
          for(const bit of [1,2,4,8,16])if(mask&bit&&!(held&bit))await key(bit,true)
        }
        await evaluate(n=>window.advance(n),n)
        tick+=n;held=mask
      }
      if(held){
        if(mobile)await release()
        else for(const bit of [1,2,4,8,16])if(held&bit)await key(bit,false)
      }
      assert.equal(tick,facts.tick)
      const actual=await evaluate(async()=>{
        const $=s=>document.querySelector(s)
        return {frame:await window.frameHash($('#stage canvas')),score:parseInt($('#stage [data-score]').textContent),
          status:$('#stage .zcplay').dataset.state,hud:$('#stage [data-hint]').textContent}
      })
      if(actual.frame!==sample.frame){
        const diff=await evaluate(()=>{
          const pixels=cv=>cv.getContext('2d').getImageData(0,0,960,540).data
          const a=pixels(document.querySelector('#stage canvas')),b=pixels(window.reference)
          let bytes=0,max=0,total=0,top=540,left=960,bottom=0,right=0
          for(let i=0;i<a.length;i++)if(a[i]!==b[i]){
            bytes++
            const d=Math.abs(a[i]-b[i]),x=(i>>2)%960,y=Math.floor(i/3840)
            max=Math.max(d,max);total+=d
            top=Math.min(top,y);left=Math.min(left,x);bottom=Math.max(bottom,y);right=Math.max(right,x)
          }
          return {bytes,max,total,top,left,bottom,right}
        })
        console.log('画布差异',c.id,button,name,diff)
      }
      assert.deepEqual([actual.frame,actual.score,actual.status],[sample.frame,sample.score,sample.status],c.id+' '+button+' '+name+' '+JSON.stringify(actual))
      outputs.push({name,tick,runs,...actual,reserve:sample.reserve})
    }
    assert.notEqual(outputs[0].frame,outputs[1].frame)
    const {frame,tick,begin,goal}=start
    report.rows.push({id:p.id,screen,button,input:mobile?'touch':'keyboard',start:{tick,frame,begin,goal},
      pauseMs:550,retrySame:true,outputs})
    console.log(p.id,button,'暂停、原始画布、双路输入和重试一致')
  }
  await evidence(c,mobile)
})
for(const mobile of [true,false])for(const c of clips)await exercise(c,mobile)
if(record){
  for(const [name,bytes] of captures)writeFileSync(path('mobile-'+name),bytes)
  writeFileSync(path('hands.json'),JSON.stringify(report,null,2)+'\n')
}else assert.deepEqual(report.rows,read('hands.json').rows)
console.log('OK',report.rows.length*2,'条发现页操作路径')
