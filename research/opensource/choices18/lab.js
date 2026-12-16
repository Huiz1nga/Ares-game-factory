'use strict'
// 造场 · 潮灯渡口。这里只使用原创参数，以一格船电为最小单位。
const steps=['邀谁同船','出发准备','选择航线','最后靠岸']
const title={keeper:'送守灯人',flowers:'送花客',read:'记下潮纹',charge:'多充一格',gate:'穿灯闸',shoal:'绕沙洲',chart:'循潮靠岸',beacon:'开引灯'}
const orders=[['keeper','flowers'],['read','charge'],['gate','shoal'],['chart','beacon']]
function start(power=3){
  if(![3,4].includes(power))throw new RangeError('初始船电只允许 3 或 4 格')
  return {initial:power,history:[],onboard:null,energy:power,reserve:0,status:'playing',route:null}
}
const knows=s=>s.history.includes('read')
const free=s=>s.energy-s.reserve
function option(id,detail,cost=0,block='',warn=''){
  return {id,label:title[id],detail,cost,block,warn,ok:!block}
}
function choices(s){
  if(s.status!=='playing')return []
  const marked=knows(s),spare=free(s)
  switch(s.history.length){
    case 0:return [option('keeper','有灯闸通行权。到岸点灯预留 1 格。'),option('flowers','不用留电，只能绕沙洲，航程耗 3 格。')]
    case 1:return [option('read','不耗电。穿闸省 1 格，也能循潮靠岸。'),option('charge','船电 +1。没记潮纹，靠岸还要用 1 格。')]
    case 2:{
      const cost=marked?1:2
      const leg=(id,c,detail,lock)=>option(id,detail,c,lock||(spare<c?'可用 '+spare+' 格，还差 '+(c-spare)+' 格。':''),
        !lock&&spare>=c&&!marked&&spare===c?'到岸后没有可用电，也没记潮纹。此行会失败。':'')
      return [
        leg('gate',cost,'耗 '+cost+' 格。'+(marked?'潮纹帮你省了 1 格。':'没记潮纹，按原价穿闸。'),s.onboard!=='keeper'?'守灯人不在船上，没有通行权。':''),
        leg('shoal',3,'耗 3 格。不需要通行权。','')
      ]
    }
    case 3:return [
      option('chart','认出浅滩，不耗船电。',0,marked?'':'出发时没记潮纹。'),
      option('beacon','耗 1 格，照亮泊位。',1,spare<1?'引灯需要 1 格可用电。':'')
    ]
    default:throw new Error('阶段超界')
  }
}
function decide(s,id){
  const item=choices(s).find(c=>c.id===id)
  const refuse=reason=>({ok:false,state:s,reason})
  if(!item)return refuse('行动已过期，请重新选。')
  if(!item.ok)return refuse(item.block)
  const n={...s,history:[...s.history,id],energy:s.energy-item.cost}
  switch(s.history.length){
    case 0:n.onboard=id;n.reserve=Number(id==='keeper');break
    case 1:if(id==='charge')n.energy++;break
    case 2:
      n.route=id
      if(!choices(n).some(c=>c.ok))n.status='lost'
      break
    case 3:n.energy-=s.reserve;n.reserve=0;n.status='won';break
  }
  const reason=n.status==='lost'?'泊位太暗，没有可用电，也没记潮纹。':
    n.status==='won'?(s.reserve?'守灯人用预留的 1 格点亮了塔灯。':'花客带着花篮上岸了。'):
    id==='keeper'?'守灯人开闸。1 格船电暂不能动。':
    id==='flowers'?'花客上船。所有船电均可用。':
    id==='read'?'已记潮纹，循潮靠岸已解锁。':
    id==='charge'?'船电多了 1 格。靠岸请留 1 格。':
    title[id]+'耗去 '+item.cost+' 格。'
  return {ok:true,state:n,reason}
}
function replay(sequence=[],power=3){
  let state=start(power)
  const entries=[]
  for(const id of sequence){
    const r=decide(state,id)
    entries.push({id,ok:r.ok,reason:r.reason,energy:r.state.energy,reserve:r.state.reserve})
    state=r.state
  }
  return {state,entries}
}
// 当前两格的动作 ID 永不随可用性左移。动作变更、重开、撤销都会使旧票据失效。
function session(prefix=[],power=3){
  const initial=replay(prefix,power)
  if(initial.entries.some(e=>!e.ok))throw new Error('开局历史不合法')
  let s=initial.state,side=0,held=0,version=1,msg=initial.entries.at(-1)?.reason||''
  const read=()=>({state:{...s,history:[...s.history]},side,held,version,msg,menu:choices(s)})
  const ticket=()=>({id:choices(s)[side]?.id,version,side})
  const send=t=>{
    if(!t||t.version!==version||side!==t.side||t.id!==ticket().id)return {ok:false,reason:'选项已变化，请重新选。'}
    const r=decide(s,t.id)
    msg=r.reason
    if(r.ok){s=r.state;side=0;version++}
    return {ok:r.ok,reason:r.reason}
  }
  function step(input={}){
    const mask=Number(!!(input.left||input.up))+2*Number(!!(input.right||input.down))+4*Number(!!input.action)
    const press=mask&~held
    held=mask
    if(!press||s.status!=='playing')return null
    if((mask&3)===3)return null
    if(press&3){
      const next=press&1?0:1
      if(side!==next){side=next;version++;msg=''}
    }
    if(press&4)return send(ticket())
    return null
  }
  function reset(back=false){
    const prior=back?s.history.slice(0,-1):[]
    const r=replay(prior,power)
    s=r.state;side=0;version++;msg=r.entries.at(-1)?.reason||''
  }
  return {step,read,ticket,send,undo:()=>reset(true),reset:()=>reset(false)}
}
function tap(run,side){
  run.step(side?{right:true}:{left:true});run.step()
  const result=run.step({action:true})
  run.step()
  return result
}
const comparisons=[
  {name:'同电量，不同承诺',title:'谁能穿灯闸？',a:['keeper','read'],b:['flowers','read'],side:0,
    detail:'都有 3 格船电，也都记了潮纹。守灯人带来通行权，同时锁住 1 格。换选右边，反而只有花客能绕行。'},
  {name:'同余电，不同记忆',title:'谁能循潮靠岸？',a:['keeper','read','gate'],b:['keeper','charge','gate'],side:0,
    detail:'同是守灯人、同走灯闸，船电都余 2 格，预留 1 格。早先记过潮纹才认得浅滩。否则只能开引灯。'},
  {name:'同航线，多一格电',title:'绕过去就能到岸吗？',a:['keeper','charge'],b:['keeper','charge'],powerA:4,side:1,
    detail:'两边都能绕沙洲。同样耗 3 格，起步少 1 格的船到岸时只剩预留电，无法开引灯。改选左边穿闸可救回。'}
]
function pair(i){
  const p=comparisons[i]
  return [session(p.a,p.powerA),session(p.b)]
}

const $=id=>document.getElementById(id)
const put=(id,str)=>{$(id).innerHTML=str}
const say=(id,str)=>{$(id).textContent=str}
const sideName=['左','右']
let run=session(),sample=0,duo,viewPair=new URLSearchParams(location.search).get('case')==='compare'
const meter=s=>'<div class="meter">'+Array.from({length:5},(_,i)=>'<i class="'+(i<free(s)?'':i<s.energy?'reserved':'off')+'"></i>').join('')+
  '<strong>共 '+s.energy+' 格 · 可用 '+free(s)+'</strong></div>'
const board=s=>meter(s)+'<div class="status"><span class="'+(s.onboard==='keeper'?'hold':'')+'">'+(s.onboard?title[s.onboard]:'尚未接客')+(s.reserve?' · 预留 1':'')+'</span>'+
  '<span class="'+(knows(s)?'on':'')+'">'+(knows(s)?'已记潮纹':s.history.length>1?'没有潮纹':'还未观潮')+'</span></div>'
const caption=s=>s.status==='won'?'顺利送达':s.status==='lost'?'未能靠岸':steps[s.history.length]
const path=s=>'起步 '+s.initial+' 格'+s.history.map(id=>' → '+title[id]).join('')
const next=s=>s.status==='playing'?'可选 · '+choices(s).filter(o=>o.ok).map(o=>o.label).join('、'):caption(s)
const answerTag=s=>s.status==='won'?'win':s.status==='lost'?'bad':'info'
function manual(){
  const {state:s,side,msg,menu}=run.read()
  const playing=s.status==='playing'
  const cue=['今晚只送一位乘客。答应谁，决定哪条水路能走。','两种准备只能选一种。比较船电和潮纹的用途。','出发前算好余电。没有潮纹时，靠岸还要用 1 格。','选一种靠岸方式。点灯预留会在送达后结算。'][s.history.length]
  say('phase',caption(s))
  say('progress',playing?'第 '+(s.history.length+1)+' / 4 步':s.status==='won'?'结余 '+s.energy+' 格':'换条航线试试')
  put('board',board(s))
  $('notice').className='box '+(playing&&menu[side].block?'bad':answerTag(s))
  say('notice',playing&&menu[side].block?(msg===menu[side].block?'已拦下，船电未扣 · ':'暂不可选 · ')+menu[side].block:msg||cue)
  put('actions',menu.map((o,i)=>'<button class="action '+(o.ok?'':'locked')+'" data-side="'+i+'" aria-pressed="'+(i===side)+'">'+
    '<em>'+sideName[i]+' · '+(!o.ok?'已锁':i===side?'已选':'可选')+'</em><b>'+o.label+'</b><span>'+o.detail+'</span>'+
    (o.warn?'<span class="warn">'+o.warn+'</span>':o.block?'<span class="block">'+o.block+'</span>':'')+'</button>').join(''))
  say('execute',playing?(menu[side].ok?'确认 · '+menu[side].label:'试按 · '+menu[side].label):s.status==='lost'?'退回上一步改航线':'再摆渡一次')
  $('back').disabled=!s.history.length
  put('history','<div class="steps"><b>出航 · '+s.initial+' 格船电</b><small>每次只结算已执行的动作。</small></div>'+
    replay(s.history,s.initial).entries.map(e=>'<div class="steps"><b>'+title[e.id]+' · 余 '+e.energy+' 格</b><small>'+e.reason+'</small></div>').join(''))
}
function showPair(side){
  const p=comparisons[sample]
  duo=pair(sample)
  const before=duo.map(x=>x.read())
  const ids=before[0].menu.map(o=>o.id)
  say('question',p.title);say('helper',p.detail)
  put('cases',comparisons.map((c,i)=>'<button data-sample="'+i+'" aria-pressed="'+(i===sample)+'">'+c.name+'</button>').join(''))
  for(let i=0;i<2;i++){
    const btn=$(i?'rightBoth':'leftBoth')
    btn.textContent=sideName[i]+' · '+title[ids[i]]
    btn.className=i===(side??p.side)?'primary':''
  }
  say('stats',side===undefined?'两船已就位，点上方任一动作同时试一次。':'已同步按下「'+sideName[side]+' → 确认」 · '+title[ids[side]])
  put('split',duo.map((c,i)=>{
    const pre=before[i],s=pre.state
    const r=side===undefined?null:tap(c,side)
    const updated=c.read().state
    let result
    if(!r)result='<div class="box">'+pre.menu.map(o=>'<div><b>'+o.label+'</b><br>'+(o.ok?o.warn||o.detail:'已锁 · '+o.block)+'</div>').join('<hr>')+'</div>'
    else result='<div class="box '+(!r.ok?'bad':answerTag(updated))+'"><b>'+(!r.ok?'已拦下':updated.status==='playing'?'已执行':caption(updated))+'</b><br>'+r.reason+'<br><b>余 '+updated.energy+' 格</b>'+(updated.status==='playing'?'<small>'+next(updated)+'</small>':'')+'</div>'
    return '<article class="pane"><h3>'+(i?'B':'A')+' 船 · 动作前</h3>'+board(s)+'<div class="track">'+path(s)+'</div>'+result+'<button data-join="'+i+'">接手 '+(i?'B':'A')+' 船</button></article>'
  }).join(''))
}
function render(){
  $('manual').setAttribute('aria-pressed',String(!viewPair));$('compare').setAttribute('aria-pressed',String(viewPair))
  $('game').hidden=viewPair;$('lab').hidden=!viewPair
  if(viewPair)showPair()
  else manual()
}
function select(side){
  run.step(side?{right:true}:{left:true});run.step()
  manual()
  document.querySelector('[data-side="'+side+'"]')?.focus({preventScroll:true})
}
function confirm(){
  const s=run.read().state
  if(s.status==='lost')run.undo()
  else if(s.status==='won')run.reset()
  else {run.step({action:true});run.step()}
  manual()
}
document.addEventListener('click',event=>{
  const b=event.target.closest('button')
  if(!b||b.disabled)return
  const d=b.dataset
  if(d.side!==undefined)return select(+d.side)
  if(d.sample!==undefined){
    sample=+d.sample;showPair()
    document.querySelector('[data-sample="'+sample+'"]').focus({preventScroll:true})
    return
  }
  if(d.tap!==undefined)return showPair(+d.tap)
  if(d.join!==undefined){run=duo[+d.join];viewPair=false}
  if(b.id==='execute')return confirm()
  if(b.id==='back')run.undo()
  if(b.id==='reset')run.reset()
  if(b.id==='compare'||b.id==='switchDemo'){release();viewPair=true}
  if(b.id==='manual')viewPair=false
  if(b.id==='rewind')return showPair()
  render()
  if(d.join!==undefined||b.id==='switchDemo')document.querySelector('nav').scrollIntoView()
})
const keys={ArrowLeft:'left',ArrowUp:'up',ArrowRight:'right',ArrowDown:'down',Space:'action',Enter:'action'}
let held={}
function release(){
  held={}
  run.step()
}
window.addEventListener('blur',release)
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||!Object.hasOwn(keys,e.code))return
  if(viewPair){
    if(keys[e.code]!=='action'){
      e.preventDefault()
      const side=Number(['right','down'].includes(keys[e.code]))
      $(side?'rightBoth':'leftBoth').focus()
    }else if(document.activeElement?.dataset.tap!==undefined){
      e.preventDefault()
      if(!e.repeat)showPair(+document.activeElement.dataset.tap)
    }
    return
  }
  if(keys[e.code]==='action'&&e.target.closest?.('button:not([data-side]):not(#execute)'))return
  if(e.repeat){e.preventDefault();return}
  if(run.read().state.status!=='playing')return
  e.preventDefault()
  held[keys[e.code]]=true
  run.step(held);manual()
  $('execute').focus({preventScroll:true})
})
window.addEventListener('keyup',e=>{
  if(!Object.hasOwn(keys,e.code)||!held[keys[e.code]])return
  delete held[keys[e.code]]
  run.step(held)
})
render()