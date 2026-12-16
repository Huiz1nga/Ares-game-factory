// Passive inspection, no scene access. Record physical inputs before and after the transition.
export function observe(){
  const history=[]
  const identify=e=>{
    const b=e?.closest('button')
    if(b)return b.dataset.key||Object.keys(b.dataset)[0]||b.id||b.textContent.trim()
    return e?.tagName||null
  }
  for(const name of ['pointerdown','pointerup','click']){
    document.addEventListener(name,e=>{
      history.push({ms:Math.round(performance.now()),type:name,role:identify(e.target),
        x:Math.round(e.clientX),y:Math.round(e.clientY),trusted:e.isTrusted,
        state:document.querySelector('.zcplay')?.dataset.state})
    },true)
  }
  new MutationObserver(records=>{
    for(const record of records)if(record.oldValue===null){
      history.push({ms:Math.round(performance.now()),type:'held',role:record.target.dataset.key})
    }
  }).observe(document,{subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['data-held']})
  window.visualRead=()=>history
}
export function state(){
  const root=document.querySelector('.zcplay')
  const round=v=>Math.round(v*10)/10
  function bounds(el){
    if(!el)return null
    const {x,y,width:w,height:h}=el.getBoundingClientRect()
    if(!w||!h||getComputedStyle(el).visibility==='hidden')return null
    const xy=[x+w/2,y+h/2]
    const top=document.elementFromPoint(...xy)
    const visible=Math.max(0,Math.min(innerWidth,x+w)-Math.max(0,x))*Math.max(0,Math.min(innerHeight,y+h)-Math.max(0,y))/(w*h)
    return {x:round(x),clip:el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1,y:round(y),w:round(w),h:round(h),xy:xy.map(round),
      visible:round(100*visible),center:!!top&&el.contains(top)}
  }
  const buttons={}
  if(root)for(const b of root.querySelectorAll('button,.zchud span,.zchud b,[data-instructions],.zccurtain strong')){
    const pos=bounds(b)
    if(pos)buttons[b.dataset.key||Object.keys(b.dataset)[0]||'notice']={...pos,str:b.textContent.trim()}
  }
  const goal=root?.querySelector('.zc-goal')
  const progress=bounds(goal)
  if(progress){
    progress.text=goal.textContent
    progress.met=goal.hasAttribute('data-met')
    progress.overlaps=[]
    for(const [key,r] of Object.entries({...buttons,canvas:bounds(root.querySelector('canvas'))})){
      if(r&&Math.min(progress.x+progress.w,r.x+r.w)-Math.max(progress.x,r.x)>1&&
         Math.min(progress.y+progress.h,r.y+r.h)-Math.max(progress.y,r.y)>1)progress.overlaps.push(key)
    }
  }
  const marker=root?.querySelector('.zctap')
  return {progress,status:root?.dataset.state,buttons,full:document.fullscreenElement?'native':root?.classList.contains('zcmobile')?'fallback':'inline',
    frame:bounds(root?.querySelector('canvas')),marker:marker?.style.left?bounds(marker):null,
    score:root?.querySelector('[data-score]')?.textContent,hint:root?.querySelector('[data-hint]')?.textContent,
    open:document.querySelector('#playbox')?.open,close:bounds(document.querySelector('#playbox [data-close]')),
    scroll:Math.round(scrollY),dialogScroll:document.querySelector('#playbox')?.scrollTop,
    history:window.visualRead?.()||[]}
}





