// 使用同一真实发现页换片，不改浏览器时钟。只给公开播放器发送真实触控事件。
import {strict as assert} from 'node:assert'
import {readFileSync,writeFileSync} from 'node:fs'
import {host,localAssets} from '../../season11/registered/assets.mjs'
import {isolated} from './headless.mjs'
import {clips} from '../manifest.mjs'
import {href} from '../../model.mjs'
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const results=[]
await isolated(async({request,route,evaluate,product})=>{
  await localAssets(request,route)
  await request('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
  await request('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2})
  const wait=async(fn,arg)=>{
    for(let k=0;k<160;k++){
      if(await evaluate(fn,arg))return
      await delay(50)
    }
    throw Error('未达目标 '+fn+' '+JSON.stringify(await inspect()))
  }
  const inspect=()=>evaluate(()=>{
    const $=s=>document.querySelector(s)
    return {id:new URLSearchParams(location.search).get('clip'),tick:+$('#stage').dataset.tick,
      score:parseInt($('#stage [data-score]')?.textContent),status:$('#stage .zcplay')?.dataset.state,hint:$('#stage [data-hint]')?.textContent}
  })
  const point=async s=>{
    await evaluate(s=>document.querySelector(s).scrollIntoView({block:'center',behavior:'instant'}),s)
    await delay(100)
    return evaluate(s=>{
      const el=document.querySelector(s),r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
      if(!el.contains(document.elementFromPoint(x,y)))throw Error('控件遮挡 '+s)
      return {x,y}
    },s)
  }
  const event=(type,touchPoints)=>request('Input.dispatchTouchEvent',{type,touchPoints})
  const release=()=>event('touchEnd',[])
  const tap=async selector=>{
    await event('touchStart',[await point(selector)])
    await delay(65)
    await release()
  }
  const key=button=>'#stage [data-key="'+button+'"]'
  const move=async button=>{await tap(key(button));await delay(290)}
  const retry=async tick=>{
    await tap('#retry-cut')
    await wait(tick=>document.querySelector('#stage .zcplay[data-join][data-state=ready]')&&+document.querySelector('#stage').dataset.tick===tick,tick)
  }
  for(const [i,c] of [...clips].reverse().entries()){
    if(!i)await request('Page.navigate',{url:host+href(c.id)})
    else await tap('#grid [data-id="'+c.id+'"]')
    await wait(id=>document.querySelector('#media')?.readyState>=2&&document.querySelector('#media').currentSrc.endsWith('/'+id+'.mp4'),c.id)
    await tap('#clutch')
    await wait(()=>document.querySelector('#stage .zcplay[data-join][data-state=ready]'))
    const start=await inspect()
    assert.equal(start.tick,c.handoff.tick)
    let outcome
    if(c.engine==='relay'){
      // 一次先让团团到，再由“重试这一刻”实测换人键。
      for(const b of ['right','action','right','right','right'])await move(b)
      await wait(()=>document.querySelector('#stage .zcplay[data-state=lost]'))
      const lost=await inspect()
      assert.equal(lost.score,0)
      await retry(c.handoff.tick)
      assert.deepEqual(await inspect(),start)
      for(const b of ['action','right','right','right','action','right'])await move(b)
      await wait(()=>parseInt(document.querySelector('#stage [data-score]').textContent)===1)
      const after=await inspect()
      assert.equal(after.status,'playing')
      outcome={lost,after,control:'换人'}
    }else if(c.pattern==='switch'){
      await move('right')
      await move('action')
      const right=await point(key('right')),jump=await point(key('action'))
      await event('touchStart',[{...right,id:2}])
      await delay(350)
      await event('touchStart',[{...right,id:2},{...jump,id:16}])
      await delay(80)
      const held=await evaluate(()=>[...document.querySelectorAll('#stage [data-held]')].map(b=>b.dataset.key))
      assert.deepEqual(held,['right','action'])
      await release()
      await retry(c.handoff.tick)
      assert.deepEqual(await inspect(),start)
      outcome={held,reset:true}
    }else{
      await event('touchStart',[await point(key('right'))])
      await wait(()=>document.querySelector('#stage [data-key=right][data-held]'))
      await wait(()=>parseInt(document.querySelector('#stage [data-score]').textContent)===1)
      await release()
      const after=await inspect()
      assert.equal(after.status,'playing')
      outcome={held:['right'],after}
    }
    console.log(c.id,'实时触控通过',JSON.stringify(outcome))
    results.push({id:c.id,start,outcome})
    await tap('#playbox [data-close]')
    await wait(()=>!document.querySelector('#playbox[open]'))
    await delay(220)
  }
  const report={product,deviceTest:false,clock:'native',screen:[390,844],results}
  const url=new URL('./sequence.json',import.meta.url)
  if(process.argv.includes('--record'))writeFileSync(url,JSON.stringify(report,null,2)+'\n',{flag:'wx'})
  else {
    const shape=rows=>rows.map(({id,start,outcome:o})=>[id,start.tick,o.after?.score,o.lost?.status,o.held,o.reset])
    assert.deepEqual(shape(results),shape(JSON.parse(readFileSync(url)).results))
  }
})
