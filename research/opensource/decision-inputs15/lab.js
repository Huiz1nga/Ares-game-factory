'use strict'
// 三个独立实验只接收公开按键，轨迹是唯一可变输入。数值为造场自定。
const experiments={
  stock:{
    title:'备货',heading:'先接大单，钱够周转吗？',
    intro:'初始 5 币、空仓。仓位 2 份，进货立刻扣款。小单用 1 份换 4 币，大单用 2 份换 7 币。先交大单再加 2 币。两单各交一次。',
    actions:{buy:'进 1 份',small:'交小单',large:'交大单'},
    pairs:['每份 2 币','每份 3 币'],
    demos:[['先交大单',['buy','buy','large','buy','small']],['小单先回款',['buy','small','buy','buy','large']]],
    note:'两边都收同一串动作。进货被拒不会扣款，可先交小单回笼 4 币。'
  },
  proof:{
    title:'证物',heading:'这件包裹该送到哪站？',
    intro:'三站只收特定印色和班次。查看印章与票根，再选退件站。右侧要求查齐两件，拒绝后保留已查线索。',
    actions:{seal:'查印章',ticket:'看票根',bridge:'桥头',bay:'西湾',hill:'山门'},
    pairs:['只核目的站','还需两件证物'],
    demos:[['先猜再补证',['seal','bay']],['查齐但投错',['seal','ticket','bridge']]],
    note:'试着重复查同一件。已查件数不会上升。已经完成的一边不会再次投递。'
  },
  gate:{
    title:'节拍',heading:'踩准了拍子，为什么没过门？',
    intro:'正拍在门心左侧 60 厘米，向右每秒移动 5 米。按下时必须在正拍前后 90 毫秒内。右侧还要进入门心两侧各 30 厘米的区域，含边缘。',
    actions:{tap:'按此时差试过门'},
    pairs:['只看时间','同时看时间与位置'],
    demos:[['正拍',[0]],['刚进门',[60]],['到门心',[120]]],
    note:'每次单独重放同一扇门。负值表示早按，正值表示晚按。演练用指定事件时刻，不测实体按键或音频延迟。'
  }
}
const stations={bridge:['蓝','早'],bay:['蓝','晚'],hill:['红','晚']}
const proof=['蓝','晚']
const stockStart={coins:5,units:0,small:false,large:false}
const proofStart={seal:false,ticket:false}
function changeStock(state,action,cost){
  if(action==='buy'){
    if(state.large&&state.units===1)return [state,'余下一单已备齐']
    if(state.units===2)return [state,'仓满了，先交一单']
    if(state.coins<cost)return [state,'缺 '+(cost-state.coins)+' 币，先交小单']
    return [{...state,coins:state.coins-cost,units:state.units+1},'入库 1 份，扣 '+cost+' 币']
  }
  if(state[action])return [state,'这一单已交，不能重复领款']
  const need=action==='small'?1:2
  if(state.units<need)return [state,'缺 '+(need-state.units)+' 份，尚未交单']
  const amount=action==='small'?4:state.small?7:9
  return [{...state,[action]:true,units:state.units-need,coins:state.coins+amount},'交付 '+need+' 份，收到 '+amount+' 币']
}
function checkItem(state,action,strict){
  if(action==='seal'||action==='ticket'){
    if(state[action])return [state,'已经看过，仍是同一件证物']
    return [{...state,[action]:true},action==='seal'?'印章是蓝色':'票根写着晚班']
  }
  const missing=[!state.seal&&'印章',!state.ticket&&'票根'].filter(Boolean)
  if(strict&&missing.length)return [state,'请先检查'+missing.join('和')]
  if(!stations[action].every((v,i)=>v===proof[i]))return [state,'目的站不符，已查记录保留']
  return [{...state,delivered:action},'目的站相符，退件已签收']
}
function gateAt(ms){
  if(!Number.isInteger(ms)||ms< -180||ms>180)throw RangeError('时差必须为 −180 到 180 的整数毫秒')
  // 在同一个输入时间上求位置，使用半厘米定点量避免边界取整。
  const x2=ms-120
  const time=Math.abs(ms)<=90,space=Math.abs(x2)<=60
  return {ms,cm:x2/2,time,space,passBoth:time&&space}
}
function play(key,side,inputs){
  let state=key==='stock'?{...stockStart}:{...proofStart}
  let won=false
  const log=[]
  if(key==='gate'){
    if(!inputs.length)return {state:null,log,won:false}
    for(const input of inputs){
      const g=gateAt(input)
      state=g
      won=g.time&&(!side||g.space)
      const reasons=[!g.time&&'拍外',side&&!g.space&&'门外'].filter(Boolean)
      log.push({input,ok:won,why:won?'通过':reasons.join('、')})
    }
    return {state,log,won}
  }
  for(const input of inputs){
    if(!Object.hasOwn(experiments[key].actions,input))throw RangeError('动作无效')
    if(won){log.push({input,ok:false,why:'已完成',locked:true});continue}
    const [next,why]=key==='stock'?changeStock(state,input,side?3:2):checkItem(state,input,side)
    log.push({input,ok:next!==state,why})
    state=next
    won=key==='stock'?state.small&&state.large:!!state.delivered
  }
  return {state,won,log}
}
function replay(key,inputs=[]){
  if(!Object.hasOwn(experiments,key)||!Array.isArray(inputs))throw TypeError('未知实验或轨迹')
  return [play(key,false,inputs),play(key,true,inputs)]
}

const id=k=>document.getElementById(k)
const sign=v=>v>0?'+'+v:String(v)
let key,path=[],pages={}
const choice=(label,fn,attrs={})=>{
  const b=document.createElement('button')
  b.textContent=label
  Object.assign(b.dataset,attrs)
  b.onclick=fn
  return b
}
function aim(){
  const r=gateAt(+id('range').value)
  id('label').textContent=sign(r.ms)+' 毫秒'
  id('range').setAttribute('aria-valuetext',id('label').textContent)
  id('dot').style.left=(r.ms+180)/3.6+'%'
  id('pos').textContent='预览位置　门心'+(r.cm===0?'正中':(r.cm<0?'左侧 ':'右侧 ')+Math.abs(r.cm)+' 厘米')+'。按下方按钮判定。'
}
function setup(next){
  if(key)pages[key]={path,aim:id('range').value}
  key=next
  path=pages[key]?.path||[]
  const item=experiments[key]
  for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-pressed',String(b.dataset.key===key))
  for(const field of ['heading','intro','note'])id(field).textContent=item[field]
  id('places').innerHTML=key==='proof'?Object.entries(stations).map(([s,attr])=>'<div class="station"><b>'+item.actions[s]+'</b>'+attr[0]+'印 · '+attr[1]+'班</div>').join(''):''
  id('track').hidden=key!=='gate'
  id('range').value=pages[key]?.aim??0
  aim()
  id('demos').replaceChildren('重放示例',...item.demos.map(([name,inputs],i)=>choice(name,()=>{
    path=inputs.slice()
    if(key==='gate'){id('range').value=path[0];aim()}
    paint()
  },{demo:i})))
  id('actions').className='actions '+key
  id('actions').replaceChildren(...Object.entries(item.actions).map(([code,text])=>choice(text,()=>{
    path.push(key==='gate'?Number(id('range').value):code)
    paint()
  },{act:code})))
  paint()
}
const slot=(txt,c='')=>'<span class="'+c+'">'+txt+'</span>'
function panel({state:s,log,won},j){
  const last=log.at(-1)
  let title,slots
  if(key==='stock'){
    title=s.coins+' 币 · '+s.units+' 份'
    slots=slot(s.small?'小单 ✓':'待交小单',s.small?'ok':'')+slot(s.large?'大单 ✓':'待交大单',s.large?'ok':'')
  }else if(key==='proof'){
    title=won?'已签收':'已查 '+(+s.seal+Number(s.ticket))+' / 2'
    slots=slot(s.seal?'蓝印':'未查印',s.seal?'ok':'')+slot(s.ticket?'晚班':'未查票',s.ticket?'ok':'')
  }else{
    title=s?sign(s.ms)+' 毫秒':'等待试按'
    slots=slot(s?s.time?'拍内':'拍外':'时差',s?.time?'ok':'')+slot(j?(s?s.space?'门内':'门外':'位置'):'忽略位置',j&&s?.space?'ok':'')
  }
  const msg=won&&key!=='gate'?(key==='stock'?'两单已交齐':'退件已签收'):last?.why||'等你操作'
  return '<article class="card"><h2><b>'+('AB'[j])+'</b>'+experiments[key].pairs[j]+'</h2><div class="big">'+title+'</div><div class="state">'+slots+'</div><div class="reason '+(won?'good':last&&!last.ok?'bad':'')+'">'+msg+'</div></article>'
}
function paint(){
  const results=replay(key,path)
  id('panels').innerHTML=results.map(panel).join('')
  id('back').disabled=!path.length
  for(const b of id('actions').children)b.disabled=(key!=='gate'&&results.every(r=>r.won))||path.length>=64
  id('count').textContent='操作记录 · '+path.length+' / 64'+(path.length===64?'　请撤一步或重开':'')
  id('log').innerHTML=path.length?'<div class="log"><b>动作</b><b>A</b><b>B</b></div>'+path.map((x,i)=>'<div class="log"><span>'+(i+1)+'　'+(key==='gate'?sign(x)+' ms':experiments[key].actions[x])+'</span>'+results.map(row=>slot(row.log[i].why,row.log[i].ok||row.log[i].locked?'':'refuse')).join('')+'</div>').reverse().join(''):'<small>试一次动作，记录会列出两边各自的结果，最近一次在上方。</small>'
}
for(const [k,item] of Object.entries(experiments))document.querySelector('nav').append(choice(item.title,()=>setup(k),{key:k}))
id('range').oninput=aim
id('reset').onclick=()=>{path=[];id('range').value='0';aim();paint()}
id('back').onclick=()=>{path.pop();if(key==='gate'){id('range').value=path.at(-1)??0;aim()}paint()}
const entry=new URLSearchParams(location.search).get('case')
setup(Object.hasOwn(experiments,entry)?entry:'stock')
