// Optional Web Audio feedback. The first trusted input unlocks a single quiet, bounded mixer.
;(() => {
 const Z=globalThis.ZC
 const scales={
  glass:[0,5,9,12,14,17], wood:[0,3,7,10,12,15], sky:[0,4,7,11,12,16], harbor:[0,2,7,9,12,14]
 }
 const motifs={
  step:[[0,.06,.12,-12]],push:[[0,.12,.26,-12],[.052,.09,.13,0]],
  undo:[[0,.1,.2,3],[.056,.14,.23,0]],block:[[0,.08,.25,-10],[.07,.095,.15,-13]],
  jump:[[0,.16,.26,0,7]],land:[[0,.095,.28,-12,-19]],pick:[[0,.19,.32,2],[.079,.23,.22,4]],
  prepare:[[0,.07,.22,1],[.049,.12,.14,3]],serve:[[0,.13,.31,1],[.076,.22,.26,2],[.152,.28,.19,5]],
  flag:[[0,.24,.36,2],[.105,.37,.24,4]],alert:[[0,.15,.22,3],[.095,.21,.18,-3]],
  fail:[[0,.17,.23,2],[.13,.23,.23,0],[.25,.44,.15,-5]],
  win:[[0,.28,.27,0],[.095,.29,.26,1],[.19,.32,.24,2],[.285,.37,.2,4],[.38,.76,.2,5],[.42,.8,.15,2]],
 }
 function sound({color='glass',root=330,volume=.28,muted=false}={}){
   Z.check(Object.hasOwn(scales,color)&&Number.isFinite(root)&&root>=100&&root<=880,'sound tuning')
   Z.check(Number.isFinite(volume)&&volume>=0&&volume<=.65,'sound volume')
   let ctx,bus,button,destroyed=false,unavailable=false
   const voices=new Set(),last=new Map()
   const controller=new AbortController()
   function paint(){
     if(!button)return
     const label=unavailable?'本设备不支持音效':muted?'打开音效':'关闭音效'
     button.setAttribute('aria-label',label)
     button.title=label
     button.setAttribute('aria-pressed',String(!muted&&!unavailable))
     button.disabled=unavailable
   }
   function enable(){
     if(muted||unavailable||destroyed||document.hidden)return false
     try{
       if(!ctx){
         const AC=globalThis.AudioContext||globalThis.webkitAudioContext
         if(!AC){unavailable=true;paint();return false}
         ctx=new AC({latencyHint:'interactive'})
         bus=ctx.createGain()
         bus.gain.value=volume
         const limiter=ctx.createDynamicsCompressor()
         limiter.threshold.value=-14;limiter.knee.value=8;limiter.ratio.value=6
         limiter.attack.value=.003;limiter.release.value=.13
         bus.connect(limiter).connect(ctx.destination)
       }
       if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{})
       return ctx.state!=='closed'
     }catch{unavailable=true;paint();return false}
   }
   function unlock(event){
     if(!event.isTrusted||button?.contains(event.target)||event.repeat||event.metaKey||event.altKey||event.ctrlKey)return
     enable()
   }
   function mute(value){
     muted=!!value
     if(bus)bus.gain.setTargetAtTime(muted?0:volume,ctx.currentTime,.009)
     if(muted){for(const osc of voices)try{osc.stop(ctx.currentTime+.02)}catch{};last.clear()}
     paint()
   }
   function play(name,degree=0){
     if(!ctx||muted||destroyed||unavailable||document.hidden||!Object.hasOwn(motifs,name)||ctx.state==='closed')return
     const t=ctx.currentTime
     if(t-(last.get(name)??-10)<.045)return
     last.set(name,t)
     const scale=scales[color]
     const offset=Number.isInteger(degree)?Z.clamp(degree,-12,12):0
     for(const [at,duration,level,n,bend] of motifs[name]){
       if(voices.size>=20)break
       const start=t+.008+at
       const o=ctx.createOscillator(),g=ctx.createGain()
       const pitch=scale[n]??n
       const hz=Z.clamp(root*2**((pitch+offset)/12),55,3200)
       o.type=color==='wood'||name==='step'||name==='land'?'triangle':'sine'
       o.frequency.setValueAtTime(hz,start)
       if(bend)o.frequency.exponentialRampToValueAtTime(hz*2**(bend/12),start+duration*.76)
       g.gain.setValueAtTime(.00001,start)
       g.gain.linearRampToValueAtTime(level,start+Math.min(.012,duration*.15))
       g.gain.exponentialRampToValueAtTime(.00001,start+duration)
       o.connect(g).connect(bus)
       voices.add(o)
       o.onended=()=>{voices.delete(o);o.disconnect();g.disconnect()}
       o.start(start);o.stop(start+duration+.008)
     }
   }
   function bind(el){
     Z.check(!button&&el?.tagName==='BUTTON','one sound button')
     button=el
     button.addEventListener('click',()=>{
       mute(!muted)
       if(!muted&&enable())play('flag')
       button.blur()
     },{signal:controller.signal})
     paint()
     return button
   }
   for(const kind of ['pointerdown','keydown'])document.addEventListener(kind,unlock,{capture:true,signal:controller.signal})
   document.addEventListener('visibilitychange',()=>{
     if(!ctx||destroyed)return
     if(document.hidden){
       for(const voice of voices)try{voice.stop()}catch{}
       last.clear();ctx.suspend().catch(()=>{})
     }else if(!muted)enable()
   },{signal:controller.signal})
   function dispose(){
     if(destroyed)return
     destroyed=true
     controller.abort()
     voices.clear()
     ctx?.close().catch(()=>{})
   }
   return {play,bind,mute,dispose,get muted(){return muted}}
 }
 Object.assign(Z,{sound})
})()
