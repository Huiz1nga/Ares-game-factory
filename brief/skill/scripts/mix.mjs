// Optional producer-only Web Audio export. Tee each game's existing destination without
// touching volume, mic, desktop audio, other apps, game state or input. Never shipped to players.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {hash} from './content.mjs'

export async function attachMix(page){
 await page.addInitScript(()=>{
  const original=AudioNode.prototype.connect
  let sink,recorder,samples=[],ctx
  AudioNode.prototype.connect=function(...args){
   const result=original.apply(this,args)
   if(args[0]!==this.context.destination||!(this.context instanceof AudioContext))return result
   if(!sink){
    ctx=this.context
    sink=ctx.createMediaStreamDestination()
    recorder=new MediaRecorder(sink.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:96000})
    recorder.ondataavailable=e=>{if(e.data.size)samples.push(e.data)}
    recorder.start(300)
   }
   if(ctx===this.context)original.call(this,sink,args[1]??0)
   return result
  }
  Object.defineProperty(window,'__zcReadOnlyMix',{value:async()=>{
   if(!recorder||recorder.state!=='recording')return null
   const finished=new Promise(resolve=>{recorder.onstop=resolve})
   recorder.stop()
   await finished
   const blob=new Blob(samples,{type:'audio/webm'})
   const bytes=await blob.arrayBuffer()
   if(bytes.byteLength>8*1024*1024||!bytes.byteLength)return null
   const buf=await ctx.decodeAudioData(bytes.slice(0))
   const pcm=buf.getChannelData(0),width=Math.floor(buf.sampleRate*.05)
   let peak=0,squares=0,active=0
   for(let i=0;i<pcm.length;i+=width){
    let sum=0
    for(let j=i;j<Math.min(i+width,pcm.length);j++){const v=pcm[j];sum+=v*v;peak=Math.max(peak,Math.abs(v))}
    squares+=sum
    if(Math.sqrt(sum/width)>.0008)active++
   }
   const url=await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(blob)})
   return {data:url.split(',')[1],peak,rms:Math.sqrt(squares/pcm.length),duration:buf.duration,activeMs:active*50}
  }})
 })
}
export async function exportMix(page,prefix){
 const r=await page.evaluate(()=>window.__zcReadOnlyMix())
 assert(r&&typeof r.data==='string'&&r.data.length<12*1024*1024,'no bounded audio from this game')
 const {data,...info}=r,bytes=Buffer.from(data,'base64')
 assert(bytes.length>500&&bytes.readUInt32BE(0)===0x1a45dfa3,'missing Opus export')
 fs.writeFileSync(prefix+'.audio.webm',bytes,{flag:'wx'})
 assert(Number.isFinite(info.peak)&&info.peak>.001&&info.rms>.0001&&info.activeMs>0,'silent mix')
 return {...info,sha256:hash(bytes)}
}
