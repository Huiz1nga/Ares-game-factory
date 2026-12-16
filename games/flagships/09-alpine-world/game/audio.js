// Low mountain wind, granular ski chatter, and a motor layer. No fetched clips.
import {score,prepareSounds} from './music.js'
export function alpineSound(){
 let hub,tyre,ratchet,music,mutedMusic=false,lastAudio=-1,pan,carriage,drive,hum
 if(typeof requestIdleCallback==='function')requestIdleCallback(prepareSounds,{timeout:4000})
 let context,bus,noise,wind,edge,bump,rev,growl,motor,osc,ready=false,quiet=false,mode=false,down=false
 const smooth=(param,value,seconds=.051)=>param.setTargetAtTime(value,context.currentTime,seconds)
 function init(){
  if(down)return
  if(context){if(context.state==='suspended')void context.resume().catch(()=>{});return}
  try{
   const c=context=new AudioContext()
   bus=c.createGain();bus.gain.value=0;bus.connect(c.destination)
   const b=c.createBuffer(1,c.sampleRate*3,c.sampleRate)
   const buf=b.getChannelData(0);for(let i=0;i<buf.length;i++)buf[i]=Math.random()*2-1
   noise=c.createBufferSource();noise.buffer=b;noise.loop=true
   function band(f,q,src=noise,type='bandpass'){
    const eq=c.createBiquadFilter(),amp=c.createGain()
    eq.type=type;eq.frequency.value=f;eq.Q.value=q;amp.gain.value=0;src.connect(eq).connect(amp).connect(bus)
    return {eq,amp}
   }
   wind=band(390,.86);edge=band(1470,.82);bump=band(124,1.48)
   // Haul rope on the right. Damped sheave chatter rides over the drive.
   drive=c.createOscillator();drive.type='triangle';drive.frequency.value=108
   carriage=band(622,4.6);hum=band(170,1.2,drive,'lowpass');drive.start()
   if(c.createStereoPanner){
     const liftPan=c.createStereoPanner();liftPan.pan.value=.44;liftPan.connect(bus)
     for(const a of [hum.amp,carriage.amp]){a.disconnect();a.connect(liftPan)}
     pan=c.createStereoPanner();edge.amp.disconnect();edge.amp.connect(pan).connect(bus)
   }
   try{music=score(c,bus);music.enable(!mutedMusic)}catch{music=null}
   motor=c.createOscillator();motor.type='sawtooth'
   osc=c.createOscillator();osc.type='triangle'
   rev=band(392,1.1,motor,'lowpass');growl=band(151,.4,osc,'lowpass')
   // A coasting cassette drives a short, high-passed freehub click. Keep
   // the tyre in its own band so pedalling, freewheeling and flight differ.
   tyre=band(497,1.2)
   ratchet=c.createOscillator()
   const pulse=new Float32Array(24)
   for(let i=1;i<pulse.length;i++)pulse[i]=1-i/pulse.length
   ratchet.setPeriodicWave(c.createPeriodicWave(pulse,new Float32Array(pulse.length)))
   hub=band(2180,1.04,ratchet,'highpass')
   ratchet.start()
   motor.start();osc.start();noise.start();ready=true
   flow()
  }catch{}
 }
 function flow(){if(ready)smooth(bus.gain,quiet||!mode?0:1.08,.023)}
 function note(hz,type='sine',dur=.167,vol=.118,wait=0,to=hz){
   if(!ready||quiet)return
   const c=context,t=c.currentTime+wait
   const o=c.createOscillator(),a=c.createGain()
   o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(to,t+dur)
   o.connect(a).connect(bus);a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(vol,t+.008);a.gain.exponentialRampToValueAtTime(.0001,t+dur)
   o.start(t);o.stop(t+dur+.02);o.onended=()=>{o.disconnect();a.disconnect()}
 }
 function event(e,s){
   if(!ready)return
   switch(e.type){
    case 'start':note(440,'sine',.32,.094);note(659,'sine',.34,.069,.12);break
    case 'switch':note(554,'sine',.19,.057);note(831,'sine',.29,.056,.087);break
    case 'pass':note([370,440,494,554,659,740,880][Math.min(s.chain,6)],'sine',.23,.065);if(s.wing)note(880,'sine',.25,.044,.08,1318);break
    case 'take':note(129,'triangle',.51,.078,0,415);note(440,'sine',.62,.068,.07,659);break
    case 'stamp':note(783,'sine',.23,.068,.11);note(1175,'sine',.36,.068,.2);break
    case 'jump':note(277,'sine',.31,.041,0,554);break
    case 'miss':note(176,'triangle',.263,.135,0,116);break
    case 'fall':case 'scrape':note(120,'triangle',.3,.19,0,50);break
    case 'landing':case 'touch':note(132,'triangle',.27,.235,0,46);break
    case 'finish':(s.win?[330,415,494,659]:[294,220]).forEach((n,i)=>note(n,'triangle',.49,.116,i*.092))
   }
 }
 function update(s){
   if(!ready)return
   if(!quiet)music?.update(s)
   const now=context.currentTime
   if(now-lastAudio<.014&&lastAudio>=0)return
   lastAudio=now
   const airborne=s.wing||s.air,roll=Math.abs(s.load),bike=s.sport==='bike',cycle=s.sport==='mtb',deck=s.sport==='board'
   const gust=.76+.136*Math.sin(5.1*s.t+.29*s.zone)+.093*Math.cos(8.7*s.t+.4)
   const rail=.91+.066*Math.sin(s.d*1.725)+.083*Math.cos(.56*s.d)
   smooth(wind.eq.frequency,94+s.speed*4.5+(airborne?115:0)+82*gust+125*s.throttle*Number(s.wing))
   smooth(wind.amp.gain,(.021+s.speed*.0016+(s.wing?.099:0))*(s.zone===1?.65:gust))
   smooth(edge.eq.frequency,(deck?491:759)+roll*(deck?760:1290)+765*s.shudder+239*rail)
   if(pan)smooth(pan.pan,-.47*s.load)
   smooth(edge.amp.gain,airborne?0:(.013+.107*roll+.137*s.hit+.108*s.shudder)*rail*(bike?.43:cycle?.34:1),.024)
   smooth(bump.amp.gain,s.hit*.77+s.shudder*.31+(!airborne?Math.abs(s.force)*.094:0),.022)
   smooth(ratchet.frequency,Math.max(18,10.27*s.speed))
   smooth(hub.amp.gain,cycle?.028*(1-.95*s.throttle)*(airborne?.36:rail):0,.039)
   smooth(tyre.eq.frequency,265+9*s.speed+124*roll)
   smooth(tyre.amp.gain,cycle&&!airborne?rail*(.059+roll*.075+.026*s.throttle):0,.031)
   const near=Math.exp(-(((s.d-60)/19)**2))
   smooth(drive.frequency,106+9*Math.tanh((60-s.d)*.13))
   smooth(hum.amp.gain,.041*near)
   smooth(carriage.amp.gain,near*(.045+.10*Math.max(0,Math.cos(s.t*31.4))**5),.013)
   const revs=52+s.speed*1.13+s.throttle*61+3*Math.sin(32*s.t)
   smooth(motor.frequency,revs);smooth(osc.frequency,revs*.5+.5*Math.cos(21.5*s.t))
   smooth(rev.eq.frequency,245+s.throttle*392);smooth(rev.amp.gain,bike?.081+.071*s.throttle:0)
   smooth(growl.amp.gain,bike?.142:0)
 }
 return {init,event,update,
   copy(){
     if(!ready||!context?.createMediaStreamDestination)return
     const dest=context.createMediaStreamDestination();bus.connect(dest)
     const track=dest.stream.getAudioTracks()[0]
     let closed=false
     return {track,close(){if(closed)return;closed=true;try{bus.disconnect(dest)}catch{};track?.stop()}}
   },music(v){mutedMusic=!v;music?.enable(v)},
   mute(v){quiet=v;flow()},play(v){mode=v;flow();if(v)music?.start();else music?.stop()},
   dispose(){if(down)return;down=true;ready=false;music?.dispose();for(const n of [noise,motor,osc,drive,ratchet])try{n?.stop();n?.disconnect()}catch{};bus?.disconnect();context?.close().catch(()=>{})}}
}
