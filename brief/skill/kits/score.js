// A small event score. Melodic notes, surface sounds and noise are synthesized locally.
// Voices are bounded and one mixer covers an entire play session, including resets.
;(() => {
 const Z=globalThis.ZC
 // Partial ratios, amplitudes and decay lengths. The final pair sets pitch contour and contact noise.
 const palettes={
   ceramic:{partials:[[1,1,1],[2.72,.25,.48],[5.12,.14,.22]],body:'sine',noise:3150,click:.094,decay:.88,
    scale:[0,2,5,7,9,12,14,17],cadence:[0,3,4,7,5],beat:.135},
   lute:{partials:[[1,.83,1],[2,.42,.58],[3,.2,.37],[4.01,.12,.19]],body:'triangle',noise:1660,click:.12,decay:.73,
    scale:[0,3,5,7,10,12,15,17],cadence:[2,1,3,6,5],beat:.119},
   tide:{partials:[[1,.83,1],[1.011,.21,.91],[2.01,.18,.79]],body:'sine',noise:910,click:.22,decay:1.08,
    scale:[0,4,7,9,11,12,16,19],cadence:[1,3,2,4,5],beat:.171},
   relay:{partials:[[1,.87,1],[1.997,.27,.58],[4,.14,.18]],body:'triangle',noise:5100,click:.066,decay:.49,
    scale:[0,2,4,7,9,12,16,19],cadence:[0,4,1,3,7],beat:.097},
   hide:{partials:[[1,1,1],[1.51,.38,.43],[2.31,.26,.25]],body:'sine',noise:1310,click:.28,decay:.54,
    scale:[0,3,5,7,8,12,15,19],cadence:[0,0,3,1,5],beat:.153}
 }
 const cues=['step','push','undo','block','jump','land','pick','prepare','serve','flag','alert','fail','win']
 function score({color='lute',root=293.66,volume=.36,muted=false}={}){
   const p=palettes[color]
   Z.check(Object.hasOwn(palettes,color)&&Number.isFinite(root)&&root>=100&&root<=880,'score tuning')
   Z.check(Number.isFinite(volume)&&volume>=0&&volume<=.65,'score volume')
   const ctrl=new AbortController(),on=(a,ev,fn,capture=false)=>a.addEventListener(ev,fn,{capture,signal:ctrl.signal})
   const voices=new Set(),last=new Map(),rng=Z.seed(721)
   let ctx,bus,button,noise,disposed=false,unavailable=false,count=0
   function update(){
     if(!button)return
     const label=unavailable?'本设备不支持音效':muted?'打开音效':'关闭音效'
     button.setAttribute('aria-label',label)
     button.setAttribute('aria-pressed',String(!muted&&!unavailable))
     button.title=label;button.disabled=unavailable
   }
   function enable(){
     if(muted||unavailable||disposed||document.hidden)return false
     try{
       if(!ctx){
         const Audio=globalThis.AudioContext||globalThis.webkitAudioContext
         ctx=new Audio({latencyHint:'interactive'})
         bus=ctx.createGain()
         bus.gain.value=volume
         const limit=ctx.createDynamicsCompressor()
         limit.threshold.value=-13;limit.knee.value=7;limit.ratio.value=9
         limit.attack.value=.004;limit.release.value=.15
         bus.connect(limit).connect(ctx.destination)
         noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.35),ctx.sampleRate)
         const a=noise.getChannelData(0)
         for(let i=0;i<a.length;i++)a[i]=rng()*2-1
       }
       if(['suspended','interrupted'].includes(ctx.state))ctx.resume().catch(()=>{})
       return ctx.state!=='closed'
     }catch{unavailable=true;update();return false}
   }
   function stop(){
     last.clear()
     for(const n of voices)try{n.stop(ctx.currentTime+.02)}catch{}
   }
   function mute(value=true){
     muted=!!value
     if(bus)bus.gain.setTargetAtTime(muted?0:volume,ctx.currentTime,.008)
     if(muted)stop()
     update()
   }
   function play(name,shift=0){
     if(!ctx||disposed||unavailable||document.hidden||muted||!cues.includes(name)||ctx.state==='closed')return
     const t=ctx.currentTime
     if(t-(last.get(name)??-5)<(name==='step'?.073:.041))return
     last.set(name,t)
     const base=root*2**(Z.clamp(Number.isFinite(shift)?shift:0,-12,12)/12)
     const hz=degree=>base*2**((p.scale[degree]??degree)/12)
     const beat=p.beat
     function voice(at,duration,amp,pitch,slide=1,type='sine',attack=.004,band=0){
       if(voices.size>=36)return
       const start=t+.006+at,g=ctx.createGain(),end=start+Math.max(.04,duration)
       const n=band?ctx.createBufferSource():ctx.createOscillator()
       let filter
       if(band){
         n.buffer=noise
         filter=ctx.createBiquadFilter()
         filter.type='bandpass';filter.Q.value=.8
         filter.frequency.setValueAtTime(band,start)
         filter.frequency.exponentialRampToValueAtTime(Z.clamp(band*slide,95,8800),end)
         n.connect(filter).connect(g)
       }else{
         n.type=type
         n.frequency.setValueAtTime(Z.clamp(pitch,46,7200),start)
         n.frequency.exponentialRampToValueAtTime(Z.clamp(pitch*slide,46,7200),start+Math.min(.14,duration*.6))
         n.connect(g)
       }
       g.gain.setValueAtTime(.00001,start)
       g.gain.linearRampToValueAtTime(amp,start+Math.min(attack,duration*.22))
       g.gain.exponentialRampToValueAtTime(.00001,end)
       g.connect(bus)
       voices.add(n)
       n.onended=()=>{n.disconnect();g.disconnect();filter?.disconnect();voices.delete(n)}
       n.start(start);n.stop(end+.01)
     }
     function touch(at,d,mul=1,bend=.57){
       voice(at,d,p.click*mul,0,bend,'sine',.002,p.noise*(.95+rng()*.1))
     }
     function note(n,at=0,life=.7,gain=.3,slide=1){
       for(const [ratio,level,d] of p.partials)
         voice(at,life*d*p.decay,gain*level,hz(n)*ratio,slide*(color==='hide'?.83:1),ratio===1?p.body:'sine',color==='tide'?.02:.005)
     }
     switch(name){
       case 'step':touch(0,.08,.7);voice(0,.107,.126,(count++%2?.51:.46)*root,.68);break
       case 'push':touch(0,.24,1.35);voice(0,.21,.21,base*.56,.65,'triangle');note(0,.103,.22,.115);break
       case 'land':touch(0,.18,1.32);voice(0,.23,.33,base*.55,.43);voice(.012,.16,.13,base*.83,.48);break
       case 'jump':touch(0,.19,.59,2.1);note(0,0,.48,.24,1.5);break
       case 'block':touch(0,.092,1.22);voice(0,.15,.25,base*.59,.58,'triangle');voice(.048,.12,.11,base*.66,.57);break
       case 'pick':note(2,0,.54,.23);note(5,beat*.51,.76,.2);break
       case 'undo':note(4,0,.44,.21,.9);note(0,beat*.7,.61,.21);break
       case 'prepare':touch(0,.108,.8);note(1,.009,.36,.21);note(3,beat*.6,.32,.16);break
       case 'flag':note(0);note(3,beat*.85,.65,.24);note(5,beat*1.7,1,.19);break
       case 'serve':touch(0,.17,.7);note(1);note(3,beat*.6,.65,.19);note(6,beat*1.45,1,.2);break
       case 'alert':note(4,0,.32,.22);note(2,beat,.42,.21,.95);break
       case 'fail':note(3,0,.63,.19);note(1,beat*1.5,.53,.21);note(-5,beat*3,1.4,.22,.94);break
       case 'win':
         p.cadence.forEach((v,i)=>note(v,[0,1,1.65,3,4.5][i]*beat,i===4?1.45:.83,i===4?.29:.21))
         note(-12,0,1.25,.19);note(0,beat*4.5,1.16,.18);note(3,beat*4.56,.84,.13)
         break
     }
   }
   function bind(el){
     Z.check(!button&&el?.tagName==='BUTTON','one native sound button')
     button=el
     const toggle=()=>{mute(!muted);if(!muted&&enable())play('flag');el.blur()}
     if(Z.tap)ctrl.signal.addEventListener('abort',Z.tap(el,toggle),{once:true})
     else on(el,'click',toggle)
     update()
     return el
   }
   for(const key of ['keydown','pointerdown'])on(document,key,e=>{
     if(e.isTrusted&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!button?.contains(e.target))enable()
   },true)
   on(document,'visibilitychange',()=>{
     if(!ctx||disposed)return
     if(document.hidden){stop();ctx.suspend().catch(()=>{})}
     else enable()
   })
   function dispose(){
     if(disposed)return
     disposed=true;ctrl.abort();stop();ctx?.close().catch(()=>{})
   }
   return {play,mute,bind,dispose,get muted(){return muted}}
 }
 Object.assign(Z,{score})
})()
