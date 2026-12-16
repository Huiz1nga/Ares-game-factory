import studies from './atlas-cases.mjs'
import {mount} from '../production/index.mjs'
const $=id=>document.getElementById(id)
let instance,index,mode
function button(name,selected,callback){
 const b=document.createElement('button')
 b.type='button';b.textContent=name;b.setAttribute('aria-pressed',String(selected));b.onclick=callback;return b
}
function view(i,v){
 index=i;mode=v
 const c=studies[i],part=c.choices[v]
 const plan=part?part.without:v==='edit'?c.edit:c.base
 const delta=part?'去掉「'+part.idea+'」后，'+part.delta:v==='edit'?'本版更改 · '+c.revision:'初版 · 已采用 '+c.choices.length+' 条参考'
 $('cases').replaceChildren(...studies.map((x,n)=>button(x.choices[0].title,n===i,()=>view(n,'base'))))
 $('idea').textContent=c.text
 $('extra').textContent=c.extra
 $('answer').textContent='已退回 · '+c.blocked
 $('parts').replaceChildren(...c.choices.map((x,n)=>{
  const row=document.createElement('div')
  const line=document.createElement('span'),t=document.createElement('small'),a=document.createElement('strong')
  t.textContent='#'+x.rank+'　'+x.title
  a.textContent=x.idea;line.append(t,a)
  row.append(line,button(v===n?'加回来':'移除',v===n,()=>view(i,v===n?'base':n)))
  return row
 }))
 $('versions').replaceChildren(button('初版',v==='base',()=>view(i,'base')),button('试改 · '+c.revision,v==='edit',()=>view(i,'edit')),button('重玩',false,()=>view(index,mode)))
 $('status').textContent=delta
 instance?.destroy()
 $('game').replaceChildren()
 if(plan)instance=mount($('game'),structuredClone(plan))
 else{$('game').textContent='缺少核心玩法，加回参考即可再玩。';instance=null}
}
view(0,'base')
addEventListener('pagehide',()=>instance?.destroy())
addEventListener('pageshow',e=>{if(e.persisted)view(index,mode)})
