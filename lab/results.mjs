import {pairs} from './pairs.mjs'
import {metrics} from './metrics.mjs'
import {jobs} from './jobs.mjs'
const tags={palette:'配色',pace:'节奏',forgiving:'容错',target:'目标',engine:'玩法'}
function add(parent,tag,text){
 const el=document.createElement(tag);el.textContent=text;parent.append(el);return el
}
for(const e of pairs){
 const d=add(document.querySelector('#pairs'),'div','')
 d.className='pair'
 const outcome=metrics.pairs.find(x=>x.id===e.id)
 add(d,'b',e.id+'　'+e.raw)
 add(d,'p','两边共同缩小为「'+e.followup+'」')
 add(d,'p','暂未交付的原要求包括'+e.excluded+'。'+(e.id==='S25'?'两份交稿均保留了倒计时，与明确拒绝项冲突。':''))
 add(d,'small','实际差异　'+(outcome.submitted.map(x=>tags[x]).join('、')||'无'))
}
jobs.slice(1).forEach((j,i)=>{
 const row=add(document.querySelector('#jobs'),'a','')
 row.href='./rules.html?v='+(i+1)
 add(row,'small','0'+(i+1)+' · '+j.kind)
 add(row,'b',j.name+' ↗')
 add(row,'span',j.text)
})
