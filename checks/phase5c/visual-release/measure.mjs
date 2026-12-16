// Read the text drawing geometry, retaining only the latest frame of the workshop canvas.
export function observe(){
  let seq=0,last=-1,entries=[],inputs=[]
  const count=()=>{seq++;requestAnimationFrame(count)}
  requestAnimationFrame(count)
  const proto=CanvasRenderingContext2D.prototype,paint=proto.fillText
  proto.fillText=function(str,x,y,mw){
    if(this.canvas.isConnected&&this.canvas.closest('.zcplay')&&this.globalAlpha>.3&&String(str).trim()){
      if(last!==seq){last=seq;entries=[]}
      const a=this.getTransform(),m=this.measureText(str)
      const squeeze=mw&&mw<m.width?mw/m.width:1
      const px=Number(this.font.match(/([0-9.]+)px/)?.[1]||0)
      const left=x-m.actualBoundingBoxLeft*squeeze,right=x+m.actualBoundingBoxRight*squeeze
      const top=y-m.actualBoundingBoxAscent,bottom=y+m.actualBoundingBoxDescent
      if(Math.abs(a.b)<.02&&Math.abs(a.c)<.02&&a.a>0&&a.d>0&&m.width>0){
        entries.push({str:String(str).slice(0,96),font:px*a.d,x:a.a*left+a.e,y:a.d*top+a.f,w:(right-left)*a.a,h:(bottom-top)*a.d})
      }
    }
    return paint.apply(this,arguments)
  }
  addEventListener('pointerdown',e=>{
    const b=e.target.closest('button')
    if(b||e.target.matches('.zcplay canvas'))inputs.push({source:e.pointerType,key:b?b.dataset.key||b.textContent.trim():'canvas',role:b?Object.keys(b.dataset)[0]:'canvas',x:Math.round(e.clientX),y:Math.round(e.clientY)})
  },true)
  addEventListener('keydown',e=>inputs.push({source:'keyboard',key:e.code}),true)
  window.reviewRead=()=>({entries,inputs})
}

export function geometry(){
  const $=q=>document.querySelector(q)
  const round=n=>Math.round(n*10)/10
  function bounds(el){
    const {x,y,width:w,height:h}=el.getBoundingClientRect()
    return {x:round(x),y:round(y),w:round(w),h:round(h)}
  }
  function area(a,b){
    return Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*
      Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y))
  }
  const canvas=bounds($('.zcscreen canvas')),viewport={x:0,y:0,w:innerWidth,h:innerHeight}
  const scale=canvas.w/960
  const status=$('.zcplay').dataset.state
  const items=[]
  for(const el of document.querySelectorAll('.zcplay button,.zchud span,.zchud b,[data-instructions],.zccurtain strong')){
    const r=bounds(el)
    if(!r.w||!r.h||getComputedStyle(el).visibility==='hidden')continue
    const key=el.dataset.key||Object.keys(el.dataset)[0]||'notice',css=getComputedStyle(el)
    const center=[r.x+r.w/2,r.y+r.h/2],hits=el.contains(document.elementFromPoint(...center))
    let good=0,point=null
    for(const [x,y] of [[.5,.5],[.2,.2],[.8,.2],[.2,.8],[.8,.8],[.5,.2],[.5,.8],[.2,.5],[.8,.5]]){
      const p=[r.x+r.w*x,r.y+r.h*y]
      if(el.contains(document.elementFromPoint(...p))){good++;point??=p.map(round)}
    }
    items.push({key,str:el.textContent.trim(),...r,px:parseFloat(css.fontSize),hits,good,point,
      canvasPct:round(100*area(canvas,r)/(canvas.w*canvas.h)),onScreen:round(100*area(viewport,r)/(r.w*r.h)),
      overflow:el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1})
  }
  const {entries,inputs}=window.reviewRead()
  const text=entries.map(e=>{
    const r={x:canvas.x+e.x*scale,y:canvas.y+e.y*(canvas.h/540),w:e.w*scale,h:e.h*(canvas.h/540)}
    const overlaps=items.filter(el=>area(r,el)>.11*r.w*r.h&&area(r,el)>1)
      .map(el=>[el.key,round(100*area(r,el)/(r.w*r.h))])
    return {str:e.str,px:round(e.font*scale),x:round(r.x),y:round(r.y),w:round(r.w),h:round(r.h),overlaps}
  }).filter(t=>t.x<canvas.x+canvas.w&&t.y<canvas.y+canvas.h&&t.x+t.w>canvas.x&&t.y+t.h>canvas.y)
  const dot=$('.zctap')?.offsetParent
  const actor=items.find(e=>e.key==='start')
  return {title:$('#name').textContent,badge:$('#badge').textContent,status,viewport,
    fullscreen:document.fullscreenElement?'native':$('.zcplay').classList.contains('zcmobile')?'fallback':'inline',
    canvas,direct:$('.zcscreen canvas').hasAttribute('data-direct'),tapSpace:dot?bounds(dot):null,player:bounds($('.zcplay')),hint:$('[data-hint]').textContent,controls:$('[data-instructions]').textContent,
    hasGuide:items.some(e=>e.key==='instructions'),startBlockers:actor?items.filter(e=>e!==actor&&area(e,actor)>1).map(e=>e.key):[],
    held:document.querySelectorAll('.zcplay [data-held]').length,
    marker:$('.zctap').style.left?bounds($('.zctap')):null,
    scroll:scrollY,scrollW:document.documentElement.scrollWidth,items,text,inputs}
}


