import {centre,terrain,pilotY,sections,TAKE,LAND,END} from './src/course.js'
const x=d=>19+451*d/END
const alt=d=>d>=TAKE&&d<=LAND?pilotY(d):terrain(centre(d),d)
const y=a=>17-a*.1
const n=v=>v.toFixed(2)
function trace(a,b,field=alt){
 const steps=Math.max(1,Math.ceil((b-a)/6))
 return Array.from({length:steps+1},(_,i)=>{
  const d=a+(b-a)*i/steps
  return (i?'L':'M')+n(x(d))+' '+n(y(field(d)))
 }).join(' ')
}
export function courseMap(){
 const box=document.createElement('div')
 box.className='profile'
 const land=trace(0,END,d=>terrain(centre(d),d))
 const dividers=sections.slice(1,-1).map(d=>'<path d="M'+n(x(d))+' 12v67"/>').join('')
 const names=['雪顶','林海','公园','冰谷','山麓'].map((s,i)=>'<text x="'+n(x((sections[i]+sections[i+1])/2))+'" y="99" text-anchor="middle">'+s+'</text>').join('')
 box.innerHTML=`<svg viewBox="0 0 490 109" role="img" aria-label="赛道海拔剖面">
  <defs><linearGradient id="profile-snow" x1="0" x2="0" y1="0" y2="1">
   <stop offset="0%" stop-color="#b1e9ff" stop-opacity=".46"></stop><stop offset="95%" stop-color="#4e8ddd" stop-opacity=".04"></stop>
  </linearGradient></defs>
  <g stroke="#b0d6f344" stroke-dasharray="2 4" stroke-width="1.1">${dividers}</g>
  <path d="${land} L470 82 H19 Z" fill="url(#profile-snow)" />
  <path d="${land}" fill="none" stroke="#e3efffb5" stroke-width="1.45" />
  <path d="${trace(TAKE,LAND)}" fill="none" stroke="#aac2dc" stroke-dasharray="3 4"/>
  <path class="leg" stroke-width="3.7" fill="none" stroke-linejoin="round"/>
  <path class="fly" stroke-width="3.7" fill="none" stroke-dasharray="6 3"/>
  <circle r="5.1" fill="#f6ffff" stroke="#142c44" stroke-width="2.4"/>
  <circle r="5.1" fill="#e7ff3e" stroke="#142c44" stroke-width="2.4"/>
  <g class="terrains" fill="#dce9fb" stroke="none">${names}</g>
 </svg><span></span>`
 const ground=box.querySelector('.leg'),air=box.querySelector('.fly')
 const pins=box.querySelectorAll('circle'),caption=box.querySelector('span')
 function paint(c){
  const a=c.start,b=c.end
  const line=(a<TAKE?trace(a,Math.min(TAKE,b)):'')+(b>LAND?trace(LAND,b):'')
  const flight=b>TAKE?trace(TAKE,Math.min(b,LAND)):''
  ground.setAttribute('d',line);air.setAttribute('d',flight)
  for(let i=0;i<2;i++){
    const d=i?b:a
    pins[i].setAttribute('cx',n(x(d)));pins[i].setAttribute('cy',n(y(alt(d))))
  }
  caption.textContent=c.length+' m　/　落差 '+Math.round(alt(a)-alt(b))+' m'
  box.querySelectorAll('.terrains text').forEach((item,i)=>item.setAttribute('fill',a<sections[i+1]&&b>sections[i]?'#f8feff':'#97b3c185'))
 }
 return {box,paint}
}
