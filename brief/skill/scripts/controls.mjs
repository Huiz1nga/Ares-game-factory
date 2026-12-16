// Public layout observations only. Flag clipped controls, including nested text extending
// outside the viewport. Partly clipped gestures are reported; off-screen hidden panels aren't.
export function measureControls(){
 const vw=innerWidth,vh=innerHeight
 const suspects=[]
 let total=0
 const name=e=>String(e.dataset.testid||e.id||e.getAttribute('aria-label')||e.innerText||e.localName).trim().slice(0,54)
 for(const el of document.querySelectorAll('button,[role=button],input,select,textarea')){
   const style=getComputedStyle(el)
   const rect=el.getBoundingClientRect()
   if(style.visibility!=='visible'||style.display==='none'||style.opacity==='0'||rect.width<1||rect.height<1||el.closest('[hidden],[inert]'))continue
   if(rect.right<=0||rect.bottom<=0||rect.left>=vw||rect.top>=vh)continue
   total++
   const over=(r)=>Math.max(0,-r.left,r.right-vw,-r.top,r.bottom-vh)
   const crop=over(rect)
   let text=0
   const nodes=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
   for(let n=nodes.nextNode();n;n=nodes.nextNode())if(n.textContent.trim()){
    const range=document.createRange()
    range.selectNodeContents(n)
    for(const r of range.getClientRects())if(r.width>2&&r.height>2)text=Math.max(text,over(r))
   }
   const box={x:Math.round(rect.left),y:Math.round(rect.top),w:Math.round(rect.width),h:Math.round(rect.height)}
   if(crop>3||text>2)suspects.push({control:name(el),crop:Math.ceil(crop),text:Math.ceil(text),...box})
 }
 return {width:vw,height:vh,total,clipped:suspects.slice(0,40)}
}
export function checkControls(shots){
 return shots.flatMap((s,frame)=>(s.controls?.clipped??[]).map(v=>({frame,...v})))
}
