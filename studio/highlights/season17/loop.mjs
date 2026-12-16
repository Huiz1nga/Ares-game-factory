// 真正放完一遍，等待 video.loop 原速回到片头。回调次数受解码与调度影响，不作帧率结论。
import {isolated} from './browser.mjs'
import {clips} from './manifest.mjs'
import {base,read} from './choreography.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const record=process.argv.includes('--record'),host='http://127.0.0.1:47361'
const rows=[]
const observe=async frames=>{
  const v=document.querySelector('#film')
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  for(let i=0;i<160&&(!v.currentSrc||v.readyState<2);i++)await wait(60)
  if(!v.currentSrc||v.error)throw Error('载入影片失败')
  v.pause()
  if(v.currentTime!==0)await new Promise(ok=>{v.addEventListener('seeked',ok,{once:true});v.currentTime=0})
  const poster=new Image()
  poster.src=v.poster;await poster.decode()
  const s=document.createElement('canvas');s.width=128;s.height=72
  const g=s.getContext('2d',{willReadFrequently:true})
  const read=src=>{
    g.drawImage(src,0,0,128,72)
    const rgba=g.getImageData(0,0,128,72).data
    const y=new Uint8Array(9216)
    for(let j=0;j<y.length;j++)y[j]=(54*rgba[4*j]+183*rgba[4*j+1]+19*rgba[4*j+2])>>8
    return y
  }
  const gap=(a,b)=>+(a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length).toFixed(3)
  const head=read(v),posterDiff=gap(head,read(poster))
  const observations=[]
  let prior=-1,minMean=255,tail,wrapped=null
  const loop=new Promise((done,fail)=>{
    const timeout=setTimeout(()=>fail(Error('没有等到影片循环')),16000)
    const onframe=(now,m)=>{
      const f=Math.round(m.mediaTime*30)
      const next=read(v)
      minMean=Math.min(minMean,next.reduce((s,y)=>s+y,0)/next.length)
      if(f<6&&prior>frames-10){
        wrapped={lastFrame:prior,restartFrame:f,restartDiff:gap(head,next),seamDiff:gap(tail,next)}
        clearTimeout(timeout)
        done()
        return
      }
      observations.push(f)
      prior=f;tail=next
      v.requestVideoFrameCallback(onframe)
    }
    v.requestVideoFrameCallback(onframe)
  })
  await v.play()
  await loop
  await wait(280)
  const resumed=v.currentTime>0&&!v.paused&&!v.ended&&!v.error
  v.pause()
  return {posterDiff,minMean:+minMean.toFixed(2),observed:new Set(observations).size,firstObserved:observations[0],
    ...wrapped,loop:v.loop,muted:v.muted,rate:v.playbackRate,resumed}
}
await isolated(async({request,route,evaluate})=>{
  await route(e=>request(new URL(e.request.url).origin===host?'Fetch.continueRequest':'Fetch.failRequest',
    {requestId:e.requestId,...(new URL(e.request.url).origin===host?{}:{errorReason:'Aborted'})}))
  await request('Emulation.setDeviceMetricsOverride',{width:390,height:844,mobile:true,deviceScaleFactor:1})
  for(const {id,frames} of clips){
    const url=host+'/studio/highlights/season17/replay.html?clip='+id
    await request('Page.navigate',{url})
    for(let i=0;i<150;i++){
      if(await evaluate(url=>location.href===url&&!!document.querySelector('video[src]'),url))break
      await new Promise(resolve=>setTimeout(resolve,60))
    }
    assert.equal(await evaluate(()=>document.querySelector('video').getAttribute('src')),'./reels/'+id+'.mp4')
    const r=await evaluate(observe,frames)
    console.log(id,r)
    assert.ok(r.loop&&r.resumed&&r.muted&&r.rate===1)
    assert.ok(r.firstObserved<12&&r.lastFrame>=frames-9&&r.restartFrame<6)
    assert.ok(r.minMean>12&&r.posterDiff<12&&r.restartDiff<16&&r.observed>frames/2)
    rows.push({id,frames,...r})
  }
})
if(record)writeFileSync(base('loop.json'),JSON.stringify(rows,null,2)+'\n')
else{
  const flags=xs=>xs.map(({id,frames,loop,muted,rate,resumed})=>({id,frames,loop,muted,rate,resumed}))
  assert.deepEqual(flags(rows),flags(read('loop.json')))
}
