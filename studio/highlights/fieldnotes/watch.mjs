import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {dir,isolated} from './browser.mjs'
import {total,duration,width,height} from './timeline.mjs'
import {sha} from './sources.mjs'
const result=await isolated(async({go,evaluate,request,product})=>{
  await request('Emulation.setDeviceMetricsOverride',{width:360,height:640,deviceScaleFactor:1,mobile:false})
  await go('/render.html')
  const stats=await evaluate(async()=>{
    const v=document.createElement('video')
    v.muted=true;v.width=360;v.height=640;v.playsInline=true
    document.body.append(v)
    let timer
    const ended=new Promise((yes,no)=>{
      v.onended=()=>yes()
      v.onerror=()=>no(Error(v.error?.message||'无法解码'))
      timer=setTimeout(()=>no(Error('播放超时')),43000)
    })
    const samples=[]
    function observe(t,info){
      samples.push(info.mediaTime)
      if(!v.ended)v.requestVideoFrameCallback(observe)
    }
    v.requestVideoFrameCallback(observe)
    v.src='/movie.mp4'
    await v.play()
    await ended
    clearTimeout(timer)
    const q=v.getVideoPlaybackQuality()
    return {width:v.videoWidth,height:v.videoHeight,display:[v.clientWidth,v.clientHeight],duration:v.duration,ended:v.ended,
      playbackRate:v.playbackRate,muted:v.muted,decoded:q.totalVideoFrames,dropped:q.droppedVideoFrames,
      callbacks:samples.length,first:samples[0],last:samples.at(-1)}
  })
  assert.deepEqual([stats.width,stats.height,stats.display,stats.duration,stats.ended,stats.playbackRate],[width,height,[360,640],duration,true,1])
  assert.ok(stats.first<.25&&stats.last>duration-.25&&stats.decoded>=total-1)
  return {product,sha256:sha(readFileSync(join(dir,'fieldnotes.mp4'))),...stats}
})
console.log(result)
if(process.argv.includes('--record'))writeFileSync(new URL('./watch.json',import.meta.url),JSON.stringify(result,null,2)+'\n')
