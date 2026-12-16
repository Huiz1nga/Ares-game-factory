'use strict'
// MODEL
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