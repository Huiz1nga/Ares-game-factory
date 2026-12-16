'use strict'
// MODEL
const el=k=>document.getElementById(k)
function openPage(story){
  el('replay').hidden=story
  el('story').hidden=!story
  el('navStory').setAttribute('aria-pressed',String(story))
  el('navReplay').setAttribute('aria-pressed',String(!story))
}
el('navStory').onclick=()=>openPage(true)
el('navReplay').onclick=()=>openPage(false)
let boost=18
function ship(label,row){
  const color=row.arrived?'#115c43':'#984715'
  const marker='<svg aria-hidden="true" viewBox="0 0 30 26" style="left:'+row.end/6.2+'%"><path d="M1 15h28l-6 9H7Z" fill="'+color+'"/><path d="M6 13h10V1Z" fill="#ffa950" stroke="'+color+'"/><path d="M18 13h7l-7-8Z" fill="'+color+'"/></svg>'
  const note=row.visible===null?(row.first===null?'与基准吻合':'仅状态不同'):'第 '+row.visible+' 帧偏移'
  return '<div class="metric"><div><b>'+label+' · '+row.end+'</b><small>'+row.pulses+' 桨 / '+(row.arrived?'进站':'未到位')+'</small></div><div><div class="water"><i></i>'+marker+'</div><small class="'+(row.first===null?'':'delta')+'">'+note+'</small></div></div>'
}
function draw(){
  const mark=Number(el('mark').value)
  const p=compare(mark,boost)
  el('number').textContent=mark+' / 60'
  el('cursor').style.left=mark/60*100+'%'
  el('at').textContent='当前版接手位置 '+p.at.x+' 像素 · '+(p.at.down?'按住中':'已松开')+' · 已划 '+p.at.pulses+' 桨'
  for(const b of document.querySelectorAll('[data-boost]'))b.setAttribute('aria-pressed',String(Number(b.dataset.boost)===boost))
  for(const b of document.querySelectorAll('[data-mark]'))b.setAttribute('aria-pressed',String(Number(b.dataset.mark)===mark))
  el('lanes').innerHTML=ship('原输入重算',p.reference)+ship('完整存档',p.complete)+ship('漏存按键',p.partial)+ship('丢掉帧号',p.flat)+(p.changed?ship('沿用旧档',p.stale):'')
  const key=p.partial.visible!==null?'漏存按键让下帧误认成新按下，多划了一桨。':p.partial.first!==null?'上帧按键状态已不同，但下一帧恰好松开，停点相同。':'此处已松手，漏掉按键也会碰巧一致。'
  el('comment').textContent=key+(p.changed?' 规则已改，改用原输入从头算，停在 '+p.guarded.end+' 像素。回放正确也可能没能进站。':' 完整存档只需再算 '+p.complete.steps+' 帧。')
}
el('mark').oninput=draw
for(const b of document.querySelectorAll('[data-mark]'))b.onclick=()=>{el('mark').value=b.dataset.mark;draw()}
for(const b of document.querySelectorAll('[data-boost]'))b.onclick=()=>{boost=Number(b.dataset.boost);draw()}
const stories=[['weigh','meet'],['meet','weigh'],['weigh','meet','fruit']]
let actions=[]
function actionButton(key,off=false){
  const button=document.createElement('button')
  button.dataset.action=key;button.textContent=names[key];button.disabled=off
  button.onclick=()=>{actions.push(key);storyView()}
  return button
}
function storyView(){
  const {state:s,log,options}=trace(actions)
  const info=(k,v,ok)=>'<div class="'+(ok?'set':'')+'"><small>'+k+'</small><b>'+v+'</b></div>'
  el('summary').innerHTML=info('秤单',s.weighed?'已查':'未查',s.weighed)+info('合运许可',s.permit?'已签':s.visited?'错过':'待签',s.permit)+info('独运',s.promise?s.promise==='book'?'书屋':'果园':'无',!!s.promise)
  el('feedback').textContent=log.at(-1)?.why??'先选动作，或点上面的示例载入一段经历。'
  el('options').replaceChildren(...setupActions.map(key=>actionButton(key,!!s.shipped||!!(key==='weigh'?s.weighed:key==='meet'?s.visited:s.promise))))
  el('undo').disabled=!actions.length
  el('history').textContent=actions.length?'行动顺序　'+actions.map(k=>names[k]).join(' → '):''
  el('send').replaceChildren(...options.map(k=>actionButton(k)))
  el('why').textContent=s.shipped?'本次已交付，不能重复收款。':s.promise?'舱位已锁定。即使拿到合运许可也不能再接第二家。':s.permit?'许可已到手，可选两箱合运。':s.visited?'船长已走，这次只能送一家。':'缺合运许可。船长见面后就会离开。'
  el('result').textContent=s.shipped?names[s.shipped]+' · '+s.clients+' 家 · '+s.coins+' 币':''
}
for(const b of document.querySelectorAll('[data-demo]'))b.onclick=()=>{actions=stories[Number(b.dataset.demo)].slice();storyView()}
el('undo').onclick=()=>{actions.pop();storyView()}
el('reset').onclick=()=>{actions=[];storyView();resetRisk()}
function resetRisk(){el('demoHint').textContent='这里单独对照两种恢复方式，不会替你发船。'}
function restoreMenu(byId){
  const old=trace(['fruit']),fresh=trace(['book'])
  const test=relocate(old.options,fresh.options)
  const key=byId?test.byId:test.bySeat
  const outcome=key?act(fresh.state,key):null
  el('demoHint').textContent=outcome?.ok?'两版都是一项，却从“'+names[test.expected]+'”变成“'+names[key]+'”。按位置继续会改投。':'“'+names[test.expected]+'”已经不可用。停在选择前，请重新选。'
}
el('slot').onclick=()=>restoreMenu(false)
el('stable').onclick=()=>restoreMenu(true)
openPage(new URLSearchParams(location.search).get('case')==='story')
draw();storyView();resetRisk()
