// "Above the treeline" — an original 128 BPM instrumental score.
// Short generated instruments, never a fetched track. The scheduler follows
// audio time rather than simulation ticks, including the slow-motion reel.
const {min,max,exp,sin,cos,tanh,PI}=Math,TAU=2*PI,sr=24000
let library
const limit=x=>min(1,max(0,x))
export function prepareSounds(){
 if(library)return library
 let seed=2718
 const noise=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/2147483648-1
 const sample=(dur,fn)=>{
  const data=new Float32Array(Math.ceil(sr*dur))
  for(let i=0;i<data.length;i++){
    const t=i/sr
    data[i]=fn(t,i)*limit(t*1500)*limit((dur-t)*80)
  }
  return data
 }
 const key=TAU*220,low=key*.25
 let prior=0,fast=0
 const hi=()=>{
    const p=noise(),v=p-.68*prior
    prior=p;fast=fast*.45+v*.55
    return fast
 }
 library={
   // Soft edge on the sub and a separate short transient.
   thud:sample(.42,t=>tanh(1.42*sin(TAU*(53*t+2.64*(1-exp(-53*t))))*exp(-9.8*t)+.48*hi()*exp(-190*t))),
   clap:sample(.31,t=>{
     const roll=exp(-3.3*((t*44)%1))*Number(t<.052)
     return .74*hi()*(.65*exp(-16*t)+roll*.4)+sin(TAU*193*t)*.24*exp(-32*t)
   }),
   brush:sample(.212,t=>hi()*(.82*exp(-57*t)+.17*exp(-15*t))+.09*sin(4111*TAU*t)*exp(-80*t)),
   low:sample(.73,t=>{
     const x=low*t+.52*(1-exp(-t*170))
     return tanh(.97*sin(x)+.3*sin(2*x+.28)+.23*sin(3*x+.15)*exp(-5*t))*limit(t/.011)*exp(-2.83*t)
   }),
   glass:sample(1.82,t=>{
     const x=t*key,hit=exp(-9*t)
     const glow=.57*sin(x+.24*hit*sin(2.006*x))+.26*sin(x*.997+.2)+.2*sin(x*2.002+.23)
     return (glow*exp(-3.52*t)+.22*hit*sin(3.014*x)+.12*sin(5.009*x+.6)*exp(-19*t))*limit(t/.005)
   }),
   air:sample(3.67,t=>{
     const x=t*key
     const a=sin(.997*x)+.73*sin(x*1.004)+.41*sin(1.998*x+.55)+.19*sin(3.001*x)
     return .44*a*limit(t/.195)*exp(-.48*t)*(.83-.17*cos(t*TAU*128/60))
   })
 }
 return library
}
const bars=[
 [30,[54,57,61,68],[73,76,78,81]],
 [26,[50,57,61,66],[76,73,69,66]],
 [33,[52,57,61,71],[73,76,81,83]],
 [28,[52,56,59,66],[80,76,71,68]],
 [30,[54,57,61,68],[69,73,76,78]],
 [26,[50,54,57,64],[81,78,76,73]],
 [33,[52,57,61,71],[76,73,71,69]],
 [28,[52,56,59,66],[68,71,76,80]]
]
export function score(c,bus){
 const samples={},voices=new Set(),sixteenth=60/128/4
 const g=c.createGain()
 g.gain.value=.77;g.connect(bus)
 for(const [k,d] of Object.entries(prepareSounds())){
   const b=c.createBuffer(1,d.length,sr);b.copyToChannel(d,0);samples[k]=b
 }
 const space=c.createDelay(.6),wet=c.createGain(),colour=c.createBiquadFilter()
 space.delayTime.value=3*sixteenth;wet.gain.value=.235;colour.type='lowpass';colour.frequency.value=3800
 space.connect(colour).connect(wet).connect(g)
 let next=0,n=0,armed=false,enabled=true
 function voice(name,time,volume,semi=0,dur=9,pan=0,echo=false){
   if(volume<.001)return
   const src=c.createBufferSource(),amp=c.createGain()
   const stereo=pan&&c.createStereoPanner?c.createStereoPanner():null
   src.buffer=samples[name]
   const pitch=2**(semi/12)
   src.playbackRate.value=pitch
   amp.gain.setValueAtTime(volume,time)
   const end=time+min(dur,src.buffer.duration/pitch)
   amp.gain.setValueAtTime(volume,max(time,end-.047))
   amp.gain.linearRampToValueAtTime(0,end)
   src.connect(amp)
   if(stereo){stereo.pan.value=pan;amp.connect(stereo).connect(g)}
   else amp.connect(g)
   if(echo)(stereo||amp).connect(space)
   voices.add(src)
   src.onended=()=>{voices.delete(src);src.disconnect();amp.disconnect();stereo?.disconnect()}
   src.start(time);src.stop(end+.002)
 }
 function playStep(s,i,t){
    const beat=i%16,b=Math.floor(i/16)%8,loop=Math.floor(i/128)
    const [root,chord,pick]=bars[b]
    const flying=s.wing,forest=s.zone===1,hot=s.zone===2||s.zone===4
    if(!beat){
      for(let j=0;j<chord.length;j++)voice('air',t+j*.011,(flying?.075:.048)*(j===3?.79:1),chord[j]-57,2.43,(j-1.5)*.39)
    }
    if(beat%4===0&&(!flying||beat%8===0))voice('thud',t,hot?.272:flying?.131:.221)
    if(beat%8===4&&!flying)voice('clap',t+.009,.209,forest?1:0,.24,-.152,true)
    if(beat%4===2&&!flying)voice('brush',t+.012,.121,0,.2,.32,true)
    if((hot||forest)&&[5,11,15].includes(beat))voice('brush',t,.078,7,.065,-.3)
    if([0,3,6,10,14].includes(beat)&&(!flying||beat===0||beat===10)){
      const octave=beat===14&&b%2?12:0
      voice('low',t+.012,beat===0?.139:.162,root-33+octave,beat===6?.37:.218)
    }
    const seq=flying?[0,6,11,14]:b%2?[0,3,9,14]:[0,6,10,13]
    const j=seq.indexOf(beat)
    if(j>=0){
      const note=pick[loop%2&&j>0?4-j:j]
      voice('glass',t+.005,.076+(j===0?.025:0),note-57,.92,j%2?.37:-.34,true)
    }
    if(hot&&[2,7,12].includes(beat))voice('glass',t,.051,chord[b%3]-45,.32,beat===7?-.5:.5,true)
 }
 function clear(){
   armed=false
   for(const src of voices)try{src.stop(c.currentTime+.018)}catch{}
 }
 return {
    start(){clear();next=c.currentTime+.02;n=0;armed=true},
    stop:clear,
    enable(v){enabled=!!v;g.gain.setTargetAtTime(enabled?.77:0,c.currentTime,.014)},
    update(s){
     if(!armed)return
     const now=c.currentTime
     // No burst of delayed music when the tab regains focus.
     if(next<now-.085){const skipped=Math.ceil((now-next)/sixteenth);n+=skipped;next+=skipped*sixteenth}
     while(next<now+.125){
       if(enabled)playStep(s,n,max(now+.001,next))
       next+=sixteenth;n++
     }
    },
    dispose(){clear();space.disconnect();colour.disconnect();wet.disconnect();g.disconnect()}
 }
}
