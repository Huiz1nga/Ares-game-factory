// Geometry observed from the live dialog. The glyph range, button and scrollport are measured separately.
export function inspect(){
  const q=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)], root=q('dialog[open]')
  const box=el=>{
    if(!el||!el.getClientRects().length)return null
    const r=el.getBoundingClientRect()
    const x=r.x+r.width/2,y=r.y+r.height/2,top=document.elementFromPoint(x,y)
    const range=document.createRange()
    range.selectNodeContents(el)
    const t=range.getBoundingClientRect()
    let left=0,right=innerWidth,up=0,low=innerHeight
    for(let node=el.parentElement;node;node=node.parentElement){
      const style=getComputedStyle(node),p=node.getBoundingClientRect()
      if(style.overflowX!=='visible'){left=Math.max(left,p.left);right=Math.min(right,p.right)}
      if(style.overflowY!=='visible'){up=Math.max(up,p.top);low=Math.min(low,p.bottom)}
    }
    const n=v=>Math.round(v*100)/100
    const h=r=>n(Math.max(0,Math.min(r.bottom,low)-Math.max(r.top,up)))
    return {x:n(r.x),y:n(r.y),w:n(r.width),h:n(r.height),inside:h(r),ink:n(t.height),inkVisible:h(t),hit:el.contains(top),
      xVisible:n(Math.max(0,Math.min(r.right,right)-Math.max(r.x,left))),overflow:el.scrollWidth-el.clientWidth,
      travel:el.scrollHeight-el.clientHeight,scroll:el.scrollTop}
  }
  const filters=all('#filters button').map(b=>({...box(b),text:b.innerText,selected:b.getAttribute('aria-pressed')==='true'}))
  return {size:[innerWidth,innerHeight],theme:document.documentElement.dataset.theme||'dark',stage:q('#choose-title').innerText,
    pageOverflow:document.documentElement.scrollWidth-innerWidth,root:box(root),picker:box(q('#step-info')),prior:box(q('#prior')),
    close:box(root?.querySelector('[data-close]')),field:box(q('#query')),focus:document.activeElement.id,strip:box(q('#filters')),
    selected:filters.find(b=>b.selected),count:filters.length,filters,
    label:box(q('#found')),list:box(q('#list')),first:box(q('#list [data-choice]')),firstName:box(q('#list [data-choice] b')),
    trait:box(q('#trait-list')),firstTrait:box(q('#trait-list button')),ok:box(q('#confirm-swap')),back:box(q('#cancel-swap'))}
}
export const sized=async(io,w,h)=>{
  await io.p.setViewportSize({width:w,height:h})
  await io.wait(95)
  return io.p.evaluate(inspect)
}
export function issues(s){
  const reasons=[]
  if(s.root?.overflow>1||s.root?.travel>1||s.pageOverflow>1)reasons.push('overflow')
  if(!s.close?.hit||s.prior&&!s.prior.hit)reasons.push('header')
  if(!s.field?.hit||s.field.h<40)reasons.push('search')
  if(s.filters.some(f=>f.inkVisible+.1<f.ink||f.inside+.1<f.h||f.h<40||f.w<40))reasons.push('filters')
  if(!s.first?.hit||s.first.inside<44||s.list.inside+.1<s.list.h)reasons.push('results')
  return reasons
}
