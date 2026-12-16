// 用现有的试选弹窗播两路，然后从真实接手帧进入。屏幕尺寸、触控均为浏览器模拟。
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {clips} from './manifest.mjs'
import {read,base} from './choreography.mjs'
import {isolated} from './browser.mjs'
const record=process.argv.includes('--record'),host='http://127.0.0.1:47361'
const evidence=[],references=read('editor.json'),branches=read('branch.json')
const pause=ms=>new Promise(done=>setTimeout(done,ms))
await isolated(async({evaluate,request,route})=>{
  await route(event=>{
    const here=new URL(event.request.url).origin===host
    return request(here?'Fetch.continueRequest':'Fetch.failRequest',{requestId:event.requestId,...(here?{}:{errorReason:'Aborted'})})
  })
  const wait=async selector=>{
    for(let i=0;i<130;i++){
      if(await evaluate(s=>!!document.querySelector(s),selector))return
      await pause(65)
    }
    throw Error('未找到 '+selector+' '+await evaluate(()=>document.querySelector('#cue')?.textContent))
  }
  const capture=async name=>{
    if(!record)return
    const {data}=await request('Page.captureScreenshot',{format:'jpeg',quality:86})
    writeFileSync(base(name+'.jpg'),Buffer.from(data,'base64'))
  }
  const rgba=selector=>evaluate(async s=>{
    const cs=[...document.querySelectorAll(s)]
    return Promise.all(cs.map(async c=>{
      const p=c.getContext('2d').getImageData(0,0,c.width,c.height)
      return [...new Uint8Array(await crypto.subtle.digest('SHA-256',p.data))].map(x=>x.toString(16).padStart(2,'0')).join('')
    }))
  },selector)
  for(const mobile of [true,false]){
    const screen=mobile?{width:390,height:844}:{width:1366,height:845}
    await request('Emulation.setDeviceMetricsOverride',{...screen,mobile,deviceScaleFactor:1})
    await request('Emulation.setTouchEmulationEnabled',{enabled:mobile})
    await request('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:mobile?'no-preference':'reduce'}]})
    const click=async s=>{
      await wait(s)
      const pt=await evaluate(selector=>{
        const el=document.querySelector(selector)
        el.scrollIntoView({block:'nearest',behavior:'instant'})
        const box=el.getBoundingClientRect(),x=box.x+box.width/2,y=box.y+box.height/2
        if(!el.contains(document.elementFromPoint(x,y)))throw Error('试选按钮遮挡 '+selector)
        return {x,y}
      },s)
      if(mobile){
        await request('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]})
        await request('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      }else for(const type of ['mousePressed','mouseReleased'])await request('Input.dispatchMouseEvent',{...pt,type,button:'left',clickCount:1})
    }
    for(const [i,c] of clips.entries()){
      const {id}=c,reference=references[i],branch=branches[i]
      const url=host+'/studio/highlights/season21/replay.html?clip='+id
      await request('Page.navigate',{url})
      for(let n=0;n<80&&(await evaluate(()=>location.href))!==url;n++)await pause(60)
      await wait('#join:not([hidden])')
      assert.equal(await evaluate(()=>location.href),url)
      await click('[data-split="open"]')
      await wait('dialog[open]')
      const before=await rgba('dialog .zc-split-view > canvas:not([hidden])')
      assert.deepEqual(before,[reference.native])
      assert.equal(await evaluate(()=>document.querySelector("dialog h2").textContent),branch.question)
      for(const n of mobile?[0,1]:[1,0]){
        const button='dialog [data-pick="'+n+'"]'
        await click(button)
        await wait(button+'[data-seen="true"]')
      }
      await wait('.zc-paired')
      const shown=await evaluate(()=>({
        labels:[...document.querySelectorAll('.zc-finish b')].map(x=>x.textContent.slice(1).trim()),
        results:[...document.querySelectorAll('.zc-finish span')].map(x=>x.textContent),
        overflow:document.querySelector('dialog').scrollWidth>document.querySelector('dialog').clientWidth+1
      }))
      assert.deepEqual(shown,{labels:branch.choices.map(x=>x.label),results:branch.choices.map(x=>x.result),overflow:false})
      const paired=await rgba('.zc-finish canvas')
      assert.equal(paired.length,2)
      assert.notEqual(...paired)
      if(mobile)await capture('pair-'+id)
      await click('[data-again]')
      await wait('dialog [data-again]:disabled')
      assert.deepEqual(await rgba('dialog .zc-split-view > canvas:not([hidden])'),before)
      await click('[data-enter]')
      await wait('#stage [data-state=ready][data-join]')
      const returned=await rgba('#stage canvas')
      assert.deepEqual(returned,before)
      assert.equal(await evaluate(()=>Number(document.querySelector('#stage').dataset.tick)),c.handoff.tick)
      evidence.push({id,screen,reducedMotion:!mobile,before:before[0],returned:returned[0],shown,paired,endsEqual:paired.map((x,j)=>x===reference.endPixels[j])})
      console.log(id,screen.width,'试选对照、回到选择前、接手通过',evidence.at(-1).endsEqual)
    }
  }
})
// 实时预演会按显示帧率重绘。比对状态文案和交接画面，保留终点像素摘要用于诊断。
if(record)writeFileSync(base('preview.json'),JSON.stringify(evidence,null,2)+'\n')
else{
  const fixed=rows=>rows.map(({paired,endsEqual,...rest})=>rest)
  assert.deepEqual(fixed(evidence),fixed(read('preview.json')))
}
