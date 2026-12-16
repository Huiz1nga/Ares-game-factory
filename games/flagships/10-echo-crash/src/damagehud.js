import {driverNo} from './garage.js'
const positions=['左前','右前','左后','右后']
export function wheelName(i,count){
 return count===6&&i>1?['左中','右中','左后','右后'][i-2]:positions[i]
}
function event(o){
 if(o.retired)return [o.retired,'退赛']
 const h=o.hubEvent
 return (o.rollAt||0)>(h?.t||0)?[o.rollAt,'翻滚']:h?[h.t,wheelName(h.i,o.hubs.length)+(h.lost?'轮脱落':'轮卡死')]:[0,'']
}
function tint(value){
 return value<.045?'#a3ddcd':value<.35?'#ffcf68':value<.65?'#ff963d':'#ff5742'
}
function body(o){
 let svg='<path fill="#0a1823" stroke="#e3eae7" stroke-width="1.3" d="M14 6 Q30 -1 46 6 L47 71 Q30 76 13 71 Z"/>'
 const parts=['M16 8Q30 2 44 8L43 21H17Z','M17 59H43V69Q30 72 17 69Z','M16 24H22V56H16Z','M38 24H44V56H38Z']
 o.sector.forEach((v,i)=>svg+='<path fill="'+tint(v)+'" opacity="'+(v>.04?.96:.65)+'" d="'+parts[i]+'"/>')
 for(let i=0;i<o.hubs.length;i++){
   const k=o.hubs[i],x=i%2?48:2,y=i<2?11:o.hubs.length===6&&i<4?36:54
   const shape=k>=1?'M0 0L10 13M10 0L0 13':k>=.65?'M0 0L9 2L7 15L-2 13ZM1 7H7':'M2 0H8V13H2Z'
   svg+='<path d="'+shape+'" transform="translate('+x+' '+y+')" fill="'+(k>=.65?'none':tint(k))+'" stroke="'+tint(k)+'" stroke-width="'+(k>=.65?2.7:1.6)+'"/>'
 }
 return svg
}
export function feedback(f,el){
 const o=f.cars[0],stamp=body(o)
 if(el.firstElementChild.cache!==stamp){
   el.firstElementChild.innerHTML=stamp;el.firstElementChild.cache=stamp
 }
 let report='',at=0
 for(let i=1;i<f.cars.length;i++){
   const [earlier,what]=event(f.cars[i])
   if(earlier>at&&f.t-earlier<2.5){report=driverNo[i]+' 号　'+what;at=earlier}
 }
 const chain=f.chain&&f.t-f.chain.t<1.58
 el.children[1].textContent=chain?f.chain.n+' 车连撞':report
 const [t,why]=event(o)
 const stuck=o.hubs.findIndex(v=>v>=.65)
 el.children[2].textContent=o.retired?'机械故障 · 退赛':stuck<0?'':wheelName(stuck,o.hubs.length)+(o.hubs[stuck]>=1?'轮脱落':'轮卡死')
 return t>0&&f.t-t<1.95?why:''
}
