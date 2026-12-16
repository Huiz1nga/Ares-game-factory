// 直接打开本机文件，无服务。六段分别验真实解码、任意帧接手、按钮输入与两种选择。
import assert from 'node:assert/strict'
import {join} from 'node:path'
import {writeFileSync} from 'node:fs'
import {isolated,dir} from './browser.mjs'
import {read,base} from './choreography.mjs'
import {clips} from './manifest.mjs'
const choices=read('./choices.json')
const results=[]
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
await isolated(async({request,open,evaluate,product})=>{
  await request('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
  await request('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2})
  async function wait(fn,arg){
    for(let i=0;i<180;i++){
      if(await evaluate(fn,arg))return
      await sleep(75)
    }
    throw Error('超时 '+fn.toString()+' '+await evaluate(()=>document.body.innerText.slice(0,300)))
  }
  async function tap(selector,ms=25){
    const point=await evaluate(async selector=>{
      const b=document.querySelector(selector)
      b.scrollIntoView({block:'center'})
      await new Promise(r=>requestAnimationFrame(()=>r()))
      const r=b.getBoundingClientRect()
      return {x:r.x+r.width/2,y:r.y+r.height/2}
    },selector)
    await request('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
    await sleep(ms)
    await request('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }
  const pos=()=>evaluate(()=>({tick:Number(document.querySelector('canvas').dataset.tick),score:Number(document.querySelector('canvas').dataset.score),
    mode:document.querySelector('canvas').dataset.mode,done:document.querySelector('canvas').dataset.done,status:document.querySelector('canvas').dataset.status}))
  const screenshot=async name=>{
    await evaluate(()=>window.scrollTo(0,0))
    const {data}=await request('Page.captureScreenshot',{format:'jpeg',quality:92})
    writeFileSync(join(dir,name+'.jpg'),Buffer.from(data,'base64'))
  }
  await open(clips.at(-1).id)
  await wait(()=>document.querySelector('nav')?.children.length===6&&document.querySelector('video').readyState>=1)
  assert.equal(await evaluate(()=>document.querySelector('#no').textContent),'#'+clips.at(-1).id.slice(-2))
  for(const [i,c] of clips.entries()){
    const choice=choices[i]
    await tap('nav button:nth-child('+(i+1)+')')
    await wait(id=>{const v=document.querySelector('video');return v.currentSrc.endsWith(id+'.mp4')&&v.readyState>=1},c.id)
    const meta=await evaluate(async c=>{
      const v=document.querySelector('video')
      await v.play()
      while(v.currentTime<.14)await new Promise(r=>requestAnimationFrame(r))
      v.pause()
      const playing=v.currentTime
      await new Promise(resolve=>{v.onseeked=resolve;v.currentTime=c.handoff.seek})
      return {size:[v.videoWidth,v.videoHeight],duration:v.duration,played:playing>0,seek:v.currentTime,fit:document.documentElement.scrollWidth<=innerWidth,
        recipe:document.querySelector('#recipe').getAttribute('href'),tag:document.querySelector('#type').textContent}
    },c)
    assert.deepEqual(meta.size,[1280,720])
    assert.ok(meta.played&&meta.fit&&Math.abs(meta.duration-c.duration)<.002)
    assert.equal(meta.recipe,'./recipes/'+c.id+'.json')
    await tap('#now')
    const here=await pos()
    assert.equal(here.tick,c.handoff.tick)
    assert.equal(here.score,choice.before.score)
    await tap('#reset')
    assert.equal((await pos()).tick,0)
    const key=c.engine==='construct'?2:8
    await tap('[data-bit="'+key+'"]',96)
    await wait(()=>Number(document.querySelector('canvas').dataset.tick)>3)
    await tap('#try')
    const at=await pos()
    assert.deepEqual(at,here)
    await screenshot(c.id+'-mobile')
    let waitedInPlace=false
    if(c.engine==='expedition'&&c.pattern==='pulse'){
      await tap('#clock')
      await wait(()=>Number(document.querySelector('canvas').dataset.tick)>=218)
      await tap('[data-bit="16"]',70)
      await wait(()=>document.querySelector('#hint').textContent.includes('2 珠'))
      await tap('#clock')
      waitedInPlace=true
    }
    const runs=[]
    for(const task of ['main','other']){
      await tap('#'+task)
      await wait(task=>{const v=document.querySelector('canvas');return v.dataset.mode===task&&v.dataset.done==='yes'},task)
      const observed=await pos(),end=task==='main'?choice.after:choice.alternate
      assert.equal(observed.score,end.score)
      assert.equal(observed.tick,end.tick)
      assert.equal(observed.status,'playing')
      assert.equal(await evaluate(()=>document.querySelector('#note').textContent),task==='main'?c.result:c.alternative)
      runs.push(observed)
    }
    const result={id:c.id,localFile:true,decoded:[1280,720],seekTick:here.tick,score:here.score,reset:true,touch:true,waitedInPlace,fit:meta.fit,runs}
    results.push(result)
    console.log(c.id,'手机窗口与两条路线通过',runs.map(a=>a.score))
  }
  const report={product,viewport:[390,844],physicalPhone:false,results}
  if(process.argv.includes('--record'))writeFileSync(base('./mobile.json'),JSON.stringify(report,null,2)+'\n')
})
