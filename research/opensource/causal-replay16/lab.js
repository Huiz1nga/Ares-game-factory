'use strict'
// 所有坐标、帧数、委托和收益均是本地演练参数。第 k 帧读一次持续状态。
const tape=Object.freeze([[5,true],[18,false],[35,true],[48,false]].map(pair=>Object.freeze(pair)))
const horizon=60
const dock=342
const radius=10
const base=()=>({tick:0,x:0,speed:0,down:false,pulses:0})
function rules(boost){
  if(![18,19].includes(boost))throw RangeError('速度档须为 18 或 19')
  return 'boat/v1/60/'+boost
}
function run(boost=18,events=tape,checkpoint=null){
  const tag=rules(boost)
  let last=0
  for(const [n,d] of events){
    if(!Number.isInteger(n)||n<last||n<1||n>horizon||typeof d!=='boolean')throw RangeError('帧号或按键无效')
    last=n
  }
  const origin=checkpoint?{...checkpoint}:base()
  let state=origin,down=false,index=0
  while(index<events.length&&events[index][0]<=origin.tick)down=events[index++][1]
  const frames=[origin]
  while(state.tick<horizon){
    const tick=state.tick+1
    while(index<events.length&&events[index][0]===tick)down=events[index++][1]
    const edge=down&&!state.down
    const v=edge?boost:state.speed
    state={tick,x:state.x+v,speed:Math.max(0,v-1),down,pulses:state.pulses+Number(edge)}
    frames.push(state)
  }
  return {tag,frames,final:state,arrived:state.speed===0&&Math.abs(state.x-dock)<=radius}
}
function compare(mark=10,boost=18){
  if(!Number.isInteger(mark)||mark<0||mark>horizon)throw RangeError('帧号越界')
  const truth=run(boost)
  const old=run()
  const saved=JSON.parse(JSON.stringify(old.frames[mark]))
  const snapshot=JSON.parse(JSON.stringify(truth.frames[mark]))
  const full=run(boost,tape,snapshot)
  // 有意仿造只存可见量的错误路径。事件流仍知道按键按下，但接手点丢了上一帧的锁存值。
  const partial=run(boost,tape,{...snapshot,down:false})
  const changed=truth.tag!==old.tag
  const stale=run(boost,tape,saved)
  const collapsed=run(boost,tape.map(pair=>[1,pair[1]]))
  const summarize=r=>{
    const first=r.frames.find(s=>JSON.stringify(s)!==JSON.stringify(truth.frames[s.tick]))
    const visible=r.frames.find(s=>s.x!==truth.frames[s.tick].x)
    return {end:r.final.x,pulses:r.final.pulses,arrived:r.arrived,first:first?.tick??null,visible:visible?.tick??null,steps:r.frames.length-1}
  }
  // 不信任跨版本旧档，重新执行输入。stale 保留用于独立反例。
  return {mark,boost,changed,at:truth.frames[mark],reference:summarize(truth),complete:summarize(full),
    partial:summarize(partial),stale:summarize(stale),flat:summarize(collapsed),
    guarded:summarize(changed?truth:stale)}
}

const names=Object.freeze({
  weigh:'查秤单',meet:'见船长',fruit:'答应果园独运',book:'答应书屋独运',
  pair:'两箱合运',sendFruit:'运水果',sendBook:'运书箱'
})
const setupActions=Object.freeze(['weigh','meet','fruit','book'])
const destinations=['sendFruit','sendBook']
const exclusive={fruit:'sendFruit',book:'sendBook'}
function start(){
  return {weighed:false,visited:false,permit:false,promise:null,shipped:null,coins:0,clients:0}
}
function menu(s){
  if(s.shipped)return []
  if(s.promise)return [exclusive[s.promise]]
  return s.weighed&&s.permit?['pair',...destinations]:[...destinations]
}
function act(s,key){
  if(!Object.hasOwn(names,key))throw TypeError('未知动作')
  const keep=why=>({state:s,ok:false,why})
  const accept=(patch,why)=>({state:{...s,...patch},ok:true,why})
  if(s.shipped)return keep('船已离港，不能再次交货')
  if(key==='weigh'){
    if(s.weighed)return keep('已查过，仍是同一张秤单')
    return accept({weighed:true},s.visited?'秤单齐了，但船长已离开':'两箱没超重，现在见船长可拿许可')
  }
  if(key==='meet'){
    if(s.visited)return keep('船长已经离开，不能补签')
    return accept({visited:true,permit:s.weighed},s.weighed?'出示秤单，拿到合运许可':'没带秤单，船长未签就离开了')
  }
  if(key==='fruit'||key==='book'){
    if(s.promise)return keep('独运已承诺，不能反悔')
    return accept({promise:key},'承诺独运，交付多得 3 币')
  }
  if(!menu(s).includes(key))return keep(s.promise?'独运承诺已锁定舱位':'尚无合运许可')
  return accept({shipped:key,coins:key==='pair'?6:s.promise?7:4,clients:key==='pair'?2:1},'已交货')
}
function trace(inputs){
  let state=start()
  const log=[]
  for(const key of inputs){
    const result=act(state,key)
    state=result.state
    log.push({key,ok:result.ok,why:result.why,menu:menu(state)})
  }
  return {state,log,options:menu(state)}
}
// 将旧菜单中第 index 项移到新菜单。只允许稳定动作标识仍然存在时继续。
function relocate(before,after,index=0){
  if(!Number.isInteger(index)||index<0||index>=before.length)throw RangeError('旧选项不存在')
  const key=before[index]
  return {sameLength:before.length===after.length,expected:key,bySeat:after[index]??null,byId:after.includes(key)?key:null}
}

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
