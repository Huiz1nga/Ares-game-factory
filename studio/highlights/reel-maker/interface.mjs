// 在隔离的 file 页面实测进度条、接手、实际游戏按键、对照和录入导出。无服务器。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdtempSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {isolated,dir} from './browser.mjs'
import {read,url,prepare} from './core.mjs'
import {expand,play} from './select.mjs'
const screen={width:390,height:844},answers=[]
const items=JSON.parse(read(url('example/manifest.json'))).items
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
await isolated(async({request,evaluate,open,product})=>{
  const output=mkdtempSync(join(dir,'downloads-'))
  await request('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:output},null)
  await request('Emulation.setDeviceMetricsOverride',{...screen,mobile:true,deviceScaleFactor:1})
  await request('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2})
  async function wait(fn,arg,label){
    for(let i=0;i<200;i++){
      const r=await evaluate(fn,arg)
      if(r)return r
      await sleep(45)
    }
    throw Error('超时 '+label+' '+await evaluate(()=>document.querySelector('#status')?.textContent))
  }
  const click=sel=>evaluate(s=>document.querySelector(s).click(),sel)
  const key=(code,down)=>request('Input.dispatchKeyEvent',{type:down?'keyDown':'keyUp',code,key:code==='Space'?' ':code,windowsVirtualKeyCode:code==='Space'?32:39})
  const ready=()=>wait(()=>{const s=document.querySelector('#game')
    if(s.querySelector('[data-state=ready]'))return {tick:+s.dataset.tick,score:s.querySelector('[data-score]').textContent,
      overflow:document.documentElement.scrollWidth>innerWidth+1}
  },null,'工作台播放器')
  await open(url('example/index.html'))
  for(const [i,item] of items.entries()){
    const {cut,id}=item
    if(i)await evaluate(n=>document.querySelectorAll('#gallery button')[n].click(),i)
    await wait(id=>{const v=document.querySelector('video')
      return v?.currentSrc.endsWith('/'+id+'.mp4')&&v.readyState>=2&&v.videoWidth===1280&&v.videoHeight===720
    },id,'视频')
    await click('#here')
    assert.equal((await ready()).tick,item.media.options[0].tick)
    await click('#back')
    await click('#play')
    await wait(()=>document.querySelector('video').currentTime>0,null,'播放')
    await evaluate(f=>{
      const range=document.querySelector('#seek')
      range.value=f
      range.dispatchEvent(new Event('input'))
    },item.cut.gainFrame)
    await wait(()=>!document.querySelector('video').seeking,null,'定位')
    await click('#here')
    const current=await ready()
    assert.equal(current.tick,item.cut.frameTicks[item.cut.gainFrame])
    await click('#take')
    const point=await ready()
    assert.deepEqual(point,{tick:cut.handoff,score:cut.startScore+' / '+item.config.target,overflow:false})
    await click('[data-start]')
    await wait(()=>document.querySelector('.zcplay')?.dataset.state==='playing',null,'接手')
    await key('ArrowRight',true);await sleep(130);await key('ArrowRight',false)
    await click('[data-reset]')
    assert.equal(await evaluate(()=>document.querySelector('#game [data-score]').textContent),'0 / '+item.config.target)
    await click('#other')
    const counter=await wait(()=>{
      const d=document.querySelector('#ghost').dataset
      if(d.done==='yes')return [+d.tick,+d.score,d.status]
    },null,'对照')
    assert.deepEqual(counter,[cut.alternate.tick,cut.alternate.score,cut.alternate.status])
    await click('#new')
    assert.equal((await ready()).tick,0)
    await click('[data-start]')
    const button=await evaluate(()=>{
      const el=document.querySelector('[data-key=action]')||document.querySelector('[data-key=right]')
      el.scrollIntoView({block:'center'})
      const r=el.getBoundingClientRect()
      return {x:r.left+r.width/2,y:r.top+r.height/2}
    })
    await request('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[button]})
    await sleep(150)
    await request('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await key('ArrowRight',true);await sleep(140);await key('ArrowRight',false)
    await click('#save')
    const filename=join(output,'take-'+id+'.json')
    for(let k=0;k<60&&!existsSync(filename);k++)await sleep(50)
    const task=JSON.parse(readFileSync(filename))
    assert.deepEqual(task.recipe,item.recipe)
    const stream=expand(task.runs)
    assert.ok(stream.some(m=>m&16)&&stream.some(m=>m&2))
    const {create}=await prepare({...task,runs:JSON.parse(read(url('example/inputs.json')))[i].runs})
    assert.equal(play(create,stream).length,stream.length+1)
    await click('#back')
    answers.push({id,posterTick:item.media.options[0].tick,seekTick:current.tick,handoff:point.tick,playing:true,reset:true,alternate:counter,
      overflow:false,localRecording:{touch:true,key:true,recipeMatched:true,replayed:true}})
    console.log(id,'播放、接手、对照、本地触控按键录入与 JSON 实际下载通过')
  }
  if(process.argv.includes('--record'))writeFileSync(url('interface.json'),JSON.stringify({screen,product,deviceTest:false,answers},null,2)+'\n')
  else assert.deepEqual(answers,JSON.parse(read(url('interface.json'))).answers)
})
