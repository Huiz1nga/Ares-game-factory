'use strict'
const rows=[
 ['story-night','看阿柚和小砚的下脸，沿着河面向两侧看。候选只保护三块圆角牌与下方正文。','96.8%','96.8%'],
 ['idle-noir','看缆车和雪坡是否还有一整条高光，再核对四块计数牌上的数字。','96.1%','96.1%'],
 ['workshop-night','从订单向左右看，检查树冠、摩天轮和城市天际线是否被横向提亮。','96.1%','96.1%'],
 ['survive-night','看两个发光物件下的标签。候选恢复原有明暗差，字号保持原样。下方可看窄屏外置提示。','74.2%','100.0%']
]
const q=s=>document.querySelector(s)
const scenes=[...document.querySelectorAll('nav button')]
const versions=[...document.querySelectorAll('.versions button')]
let selected=0,side=1
function display(k){
  side=k
  versions.forEach((b,i)=>b.setAttribute('aria-pressed',String(k===i)))
  q('#main').classList.toggle('candidate',k===1)
  const caption=versions[k].textContent+' · '+scenes[selected].textContent
  q('#main img').alt=caption
  q('#value').textContent=caption+'　文字明暗差 '+rows[selected][k+2]
}
function openRow(i){
  selected=i
  const [name,note]=rows[i]
  scenes.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  q('#note').textContent=note
  q('#main img').src=q('#full').href='evidence/'+name+'-full.png'
  q('#pair').src='evidence/'+name+'-pair.png'
  q('#extra').src='evidence/extra-'+name.split('-')[0]+'-pair.png'
  display(side)
}
scenes.forEach((b,i)=>b.onclick=()=>openRow(i))
versions.forEach((b,i)=>b.onclick=()=>display(i))
q('#main').onclick=()=>display(1-side)
document.addEventListener('keydown',e=>{
  if(e.code==='Space'&&e.target!==q('#main')&&e.target.tagName!=='SUMMARY'&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
    e.preventDefault()
    if(!e.repeat)display(1-side)
  }
})
openRow(0)
