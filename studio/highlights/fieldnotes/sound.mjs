// 片外剪辑提示音，独立合成。无音乐、录音、采样、人声或外部音库。
import {fps,total,chapters,outro} from './timeline.mjs'
export const rate=48000
const [fruit,cake,letter]=chapters
export const cues=[
  [fruit.start,'open'],[fruit.start+79,'print'],[fruit.spans[1].start,'retry'],[fruit.spans[1].start+79,'stamp'],
  [cake.start,'open'],[cake.start+73,'print'],[cake.spans[1].start,'retry'],[cake.spans[1].start+91,'stamp'],
  [letter.start,'open'],[letter.start+48,'wrong'],[letter.start+126,'retry'],[letter.start+153,'stamp'],[outro,'open']
]
export function pcm(){
  const floats=new Float32Array(total*rate/fps)
  let seed=47
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*2-1
  for(const [frame,kind] of cues){
    const start=frame*rate/fps
    function ping(offset,hz,end,ms,amp){
      const n=Math.floor(ms*rate/1000)
      for(let i=0;i<n;i++){
        const t=i/rate,u=i/n,angle=2*Math.PI*t*(hz+(end-hz)*u*.5)
        const edge=Math.min(1,i/140,(n-i)/280)
        floats[start+Math.floor(offset*rate/1000)+i]+=amp*edge*Math.exp(-4*u)*(Math.sin(angle)+.18*Math.sin(angle*2.02))
      }
    }
    function snap(offset){
      let low=0
      for(let i=0;i<1950;i++){
        low+=.3*(rand()-low)
        floats[start+Math.round(offset*rate/1000)+i]+=.15*low*Math.exp(-i/460)*Math.min(i/45,1)
      }
    }
    snap(0)
    if(kind==='open')ping(0,340,220,125,.12)
    if(kind==='print'){snap(31);ping(25,780,780,260,.14)}
    if(kind==='stamp'){ping(0,202,119,117,.18);snap(50);ping(44,855,855,185,.16);ping(126,1140,1140,296,.15)}
    if(kind==='retry'){snap(42);ping(8,380,845,170,.115)}
    if(kind==='wrong'){ping(0,468,370,189,.125);ping(103,305,237,214,.11)}
  }
  const b=Buffer.alloc(floats.length*2)
  for(let i=0;i<floats.length;i++)b.writeInt16LE(Math.round(floats[i]*32767),2*i)
  return b
}
