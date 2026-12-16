// Opt in to one-shot controls. Rapid taps after a swipe may lack a synthesized click.
// Trigger on a touch release inside the button, once, without shadowing real keyboard clicks.
;(() => {
 const Z=globalThis.ZC
 function tap(el,act){
   Z.check(el?.tagName==='BUTTON'&&typeof act==='function','tap needs a native button')
   const ctrl=new AbortController(),o={signal:ctrl.signal}
   const before=el.style.touchAction
   let id=null,ignoreUntil=-1
   el.style.touchAction='none'
   const clear=e=>{if(!e||e.pointerId===id)id=null}
   const enabled=()=>!el.disabled&&!el.closest('[inert],[hidden],[aria-disabled=true]')
   el.addEventListener('pointerdown',e=>{
     if(e.pointerType!=='touch'||!enabled()||id!==null||e.button!==0)return
     id=e.pointerId
     el.setPointerCapture(id)
     e.preventDefault()
   },o)
   el.addEventListener('pointerup',e=>{
     if(e.pointerType!=='touch'||e.pointerId!==id)return
     id=null
     ignoreUntil=performance.now()+850
     e.preventDefault()
     const r=el.getBoundingClientRect()
     if(enabled()&&e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom)act(e)
   },o)
   for(const type of ['pointercancel','lostpointercapture'])el.addEventListener(type,clear,o)
   el.addEventListener('click',e=>{
     if(e.detail!==0&&(e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents||
       !e.pointerType&&performance.now()<ignoreUntil)){e.preventDefault();return}
     if(enabled())act(e)
   },o)
   const blur=()=>clear()
   window.addEventListener('blur',blur,o)
   document.addEventListener('visibilitychange',blur,o)
   return ()=>{ctrl.abort();id=null;el.style.touchAction=before}
 }
 Object.assign(Z,{tap})
})()
