// Firing positions over 720 crank degrees, in fractions of a full cycle.
// Each branch is synthesised separately so headers can have different tuning.
const engines=[
  {bands:[[0,2,5,7],[1,3,4,6]],count:8,idle:940,max:6800,body:9,cut:1030,pipe:.303},
  {bands:[[0,3,5,6],[1,2,4,7]],count:8,idle:820,max:5800,body:6,cut:760,pipe:.324},
  {bands:[[0,2,4],[1,3,5]],count:6,idle:850,max:5700,body:13,cut:940,pipe:.299},
  {bands:[[0,2,5],[1,3,4]],count:6,idle:720,max:2950,body:6,cut:644,pipe:.391}
]
const unit=n=>Math.max(0,Math.min(1,n))
function exhaust(c,m,side){
  const re=new Float32Array(81),im=new Float32Array(81)
  for(let h=1;h<81;h++){
    const strength=(.31+.89*Math.exp(-(((h-m.body)/6)**2)))*Math.exp(-h/34)
    for(const n of m.bands[side]){
      const a=2*Math.PI*h*(n/m.count+(n%3-1)*.0037)
      re[h]+=strength*Math.cos(a);im[h]+=strength*Math.sin(a)
    }
  }
  return c.createPeriodicWave(re,im)
}
export class Motor {
  muted=false
  start(){
    if(this.ctx){this.ctx.resume().catch(()=>{});return}
    const c=this.ctx=new AudioContext()
    this.bus=c.createGain();this.bus.gain.value=this.muted?0:.53
    const guard=c.createDynamicsCompressor();this.bus.connect(guard);guard.connect(c.destination)
    this.engine=c.createGain();this.engine.gain.value=0;this.engine.connect(this.bus)
    this.bank=[1,1.012,1.5,2,3.01,5].map((f,i)=>{
      const o=c.createOscillator(),g=c.createGain()
      o.type=i<3?'triangle':'sine';g.gain.value=.24/(1+i*.45)
      o.connect(g);g.connect(this.engine);o.start();return o
    })
    // Two banks over two crank revolutions. The uneven exhaust pulses and
    // different header resonances become more audible as the throttle opens.
    this.waves=engines.map(m=>[exhaust(c,m,0),exhaust(c,m,1)])
    this.pipes=[0,1].map(side=>{
      const source=c.createOscillator(),filter=c.createBiquadFilter(),amp=c.createGain()
      source.setPeriodicWave(this.waves[0][side])
      amp.gain.value=0;filter.type='lowpass';filter.Q.value=.82
      source.connect(filter);filter.connect(amp);amp.connect(this.bus);source.start()
      return {source,filter,amp}
    })
    // A separate oscillator and stereo position for each neighbouring motor.
    this.traffic=Array.from({length:7},(_,i)=>{
      const source=c.createOscillator(),pan=c.createStereoPanner(),amp=c.createGain()
      amp.gain.value=0;source.type=i%2?'triangle':'sine'
      source.connect(amp);amp.connect(pan);pan.connect(this.bus);source.start()
      return {source,pan,amp}
    })
    this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate)
    const a=this.noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
    this.soil=this.hiss(345,'lowpass');this.water=this.hiss(2850,'bandpass')
    this.air=this.hiss(950,'lowpass');this.tires=this.hiss(1810,'bandpass')
    this.turbo=this.hiss(1460,'bandpass')
    this.whine=c.createOscillator();this.whineGain=c.createGain();this.whineGain.gain.value=0
    this.whine.connect(this.whineGain);this.whineGain.connect(this.bus);this.whine.start()
    this.note=0;this.nextBeat=0
  }
  hiss(freq,mode,time,bus=this.bus){
    const c=this.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain()
    g.gain.value=0;s.buffer=this.noise;s.loop=!time;f.type=mode;f.frequency.value=freq
    s.connect(f);f.connect(g);g.connect(bus)
    s.start(0,time?Math.random()*.73:0);if(time)s.stop(c.currentTime+time)
    return g
  }
  tone(freq,end,time,amp,wave='sine',delay=0,bus=this.bus){
    const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain()
    o.type=wave;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+time)
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+time)
    o.connect(g);g.connect(bus);o.start(t);o.stop(t+time+.01)
  }
  smash(h,rate){
    const c=this.ctx,t=c.currentTime,p=this.listener
    const dx=h.x-(p?.x??h.x),dz=h.z-(p?.z??h.z),d=Math.hypot(dx,dz)
    const dv=unit((h.deltaV||0)/9),heavy=h.heavy
    // Rail brushes, remote collisions and broadside hits have different mixes.
    const energy=unit(h.energy),e=h.direct?.58*Math.sqrt(energy)+.42*dv:Math.sqrt(energy)*.42*unit((19-d)/13)
    if(e<.025)return
    const pan=c.createStereoPanner()
    pan.pan.value=.81*(dx*Math.cos(p?.a||0)+dz*Math.sin(p?.a||0))/Math.max(d,1.5)
    pan.connect(this.bus)
    const floor=h.type==='落地'||h.type==='翻滚',pitch=(heavy?.78:1)*rate
    this.tone(138*pitch,Math.max(26,39*pitch),heavy?.52:.33,e*(heavy?1.12:.77),'triangle',0,pan)
    if(heavy)this.tone(65*rate,31,.41,.57*e,'sine',.036,pan)
    const burst=(freq,duration,amp,delay=0)=>{
      const g=this.hiss(freq*rate,'bandpass',duration+delay+.02,pan).gain
      g.setValueAtTime(0,t);g.setValueAtTime(amp*e,t+delay)
      g.exponentialRampToValueAtTime(.0001,t+delay+duration)
    }
    burst(heavy?176:278,.58,1.72)
    burst(floor?489:938,.28,1.21,.009)
    if(floor)return
    burst(3270,.19,.64)
    // Sheet buckling follows the first load peak. Widely spaced damped
    // resonances ring a little longer on the van's large hollow panels.
    const hollow=p?.type===2||h.actor===2
    for(const [i,f] of [273,562,1087].entries()){
      const n=f*pitch*(hollow?.86:1)
      this.tone(n,n*(.75+.04*i),hollow?.46:.29,e*(.144-.028*i),'sine',.013+i*.016,pan)
    }
    if(energy>.18){
      burst(1400,.34,.74,.068)
      burst(5490,.21,.32,.126)
      this.tone(188*pitch,69*pitch,.29,e*.31,'triangle',.092,pan)
    }
  }
  impact(hit,replay){
    if(!this.ctx||this.muted)return
    const e=Math.min(1,hit.energy),t=this.ctx.currentTime,rate=replay?.68:1
    if(this.last&&t-this.last<.038&&!hit.direct)return
    this.last=t
    if(hit.heavy!=null||hit.deltaV!=null){this.smash(hit,rate);return}
    this.tone((hit.type==='滚桶'?210:116)*rate,31,.44,e*.92,'triangle')
    for(const [freq,amp,d] of [[215,1.5,.67],[840,1.08,.48],[4650,.49,.35]]){
      const g=this.hiss(freq*rate,'bandpass',d)
      g.gain.setValueAtTime(e*amp,t);g.gain.exponentialRampToValueAtTime(.0001,t+d)
    }
    if(e>.35)for(let i=0;i<9;i++){
      const f=rate*(1345+Math.random()*4500)
      const at=t+.021*i+Math.random()*.045
      const glass=this.hiss(f,'bandpass',.58)
      glass.gain.setValueAtTime(0,t);glass.gain.setValueAtTime(.23*e,at)
      glass.gain.exponentialRampToValueAtTime(.0001,at+.084+Math.random()*.12)
      this.tone(f,f*.996,.156,.018*e,'sine',at-t)
    }
    this.tone(76,45,.61,.31*e,'triangle',.188)
  }
  update(frame,gas,paused,replay){
    if(!this.ctx)return
    const t=this.ctx.currentTime,set=(g,n)=>g.setTargetAtTime(n,t,.056)
    set(this.bus.gain,paused||this.muted?0:.52)
    if(paused||this.muted)return
    const car=frame.cars[0],v=frame.speed,type=frame.race?car.type:0
    const m=engines[type],rev=car.rpm||frame.rpm||m.idle,diesel=type===3
    const load=frame.race?unit(car.throttle??Number(gas||0)):0
    const range=unit((rev-m.idle)/(m.max-m.idle)),stretch=replay?.59:1
    const prev=this.listener
    if(frame.race&&prev?.type===type&&frame.t>this.at&&frame.t-this.at<.12){
      if(car.loss&~prev.loss){
        this.tone(517*stretch,264*stretch,.22,.17,'triangle')
        this.tone(912*stretch,885*stretch,.41,.077,'sine',.128)
        this.tone(418*stretch,374*stretch,.32,.056,'sine',.235)
      }
      if(diesel&&car.gear>prev.gear){
        const g=this.hiss(1710*stretch,'bandpass',.36).gain
        g.setValueAtTime(.257,t);g.exponentialRampToValueAtTime(.001,t+.34)
        this.tone(104,67,.155,.144,'triangle',.034)
      }
    }
    this.at=frame.t
    this.listener=frame.race?car:null
    const rpm=frame.race?(diesel?rev/40:23+rev*.0186)+Math.sin(frame.t*21):38+Math.min(v,33)*1.34+(v%11)*4.1+(gas?12:0)
    // Turbo whine and intake have different spool and overrun times.
    const spool=diesel?range*(.37+.63*load):0
    this.whine.frequency.setTargetAtTime((470+970*spool)*stretch,t,.245)
    this.whineGain.gain.setTargetAtTime(.018*spool,t,.094)
    this.turbo.gain.setTargetAtTime(.112*spool,t,.184)
    this.bank.forEach((o,i)=>set(o.frequency,rpm*[1,1.012,1.5,2,3.01,5][i]*(replay?.59:1)))
    this.traffic.forEach((node,i)=>{
      const {source,pan,amp}=node
      const o=frame.cars[i+1]
      if(!frame.race||!o){set(amp.gain,0);return}
      const x=o.x-car.x,z=o.z-car.z,d=Math.max(2.1,Math.hypot(x,z))
      const closing=((car.vx-o.vx)*x+(car.vz-o.vz)*z)/d
      set(pan.pan,Math.max(-1,Math.min(1,(x*Math.cos(car.a)+z*Math.sin(car.a))/d)))
      if(node.type!==o.type){source.setPeriodicWave(this.waves[o.type][i%2]);node.type=o.type}
      set(source.frequency,o.rpm/120*(343/(343-Math.min(80,closing)))*stretch)
      set(amp.gain,(.08+.079*(o.throttle??.65))*Math.min(1,24/(d*d))*(o.type===3?1.26:.91))
    })
    const loaded=load*(car.contact?1:.49)
    this.pipes.forEach(({source,filter,amp},i)=>{
      if(this.voice!==type)source.setPeriodicWave(this.waves[type][i])
      set(source.frequency,frame.race?rev/120*(1+Math.sin(frame.t*25)*.006)*stretch:20)
      set(filter.frequency,frame.race?(168+m.cut*(.08+.84*range)*(.47+.53*loaded))*(1+i*.15):150)
      set(amp.gain,frame.race?m.pipe*(.42+.58*loaded)*(replay?.62:1):0)
    })
    this.voice=type
    set(this.engine.gain,(frame.race?(diesel?.49:.41):1)*(.19+Math.min(1,v/40)*.41+(frame.race?load*.28:gas?.28:0))*(replay?.38:1))
    set(this.air.gain,.04+Math.min(.22,v*.006));set(this.tires.gain,frame.skid&&v>3?frame.race?[.148,.038,.016,.07][car.surface]:.24:.002)
    set(this.soil.gain,frame.race&&car.contact?Math.min(v/17,1)*[.066,.48,.2,.26][car.surface]:0)
    set(this.water.gain,frame.race&&car.contact?Math.min(v/14,1)*[.004,.048,.38,.077][car.surface]:0)
    if(t>=this.nextBeat){
      const n=this.note++%32,base=[55,65.406,49,41.204][n>>3]
      this.nextBeat=t+.278
      const bed=frame.race?.48:1
      if(n%2===0)this.tone(base,base,.67,.139*bed,'triangle')
      if(n%4===0)this.tone(114,32,.21,.18*bed)
      if([1,4,7].includes(n%8)){
        const top=base*[4,6,8,9,6,8,9,12][n%8]
        this.tone(top,top,.49,.053*bed);this.tone(top*1.502,top*1.5,.66,.021*bed,'sine',.14)
      }
    }
  }
  close(){this.ctx?.close()}
}
