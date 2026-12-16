'use strict'
// MODEL
const $=id=>document.getElementById(id)
const put=(id,html)=>{$(id).innerHTML=html}
let playing=new URLSearchParams(location.search).get('case')!=='compare'
let actions=[],flat=false,example=0
const titleOf=k=>k==='wait'?'全队休整':label(k[0])+' → '+label(k[1])
const count=['一','二','三','四']
const why=r=>({kept:'守诺 +1',broken:r.key==='wait'?'失约，停运不计分':'失约 −1',free:'未承诺'})[r.verdict]||''
const badge=r=>r.success?'good':'bad'
const response=k=>k==='yes'?'答应让阿禾领航':'不承诺'
const delivery=r=>r.key==='wait'?'停运':r.success?'送达':'未送达'
const explanation=r=>r.key==='wait'?'全队休整':r.g+' + '+r.l+(r.bonus>0?' + 1':r.bonus<0?' − 1':'')+' = '+r.strength+' / '+r.need
function showGame(){
  const {state:s,log}=replay(actions,{flat})
  const rounds=log.flatMap(x=>x.round?[x.round]:[])
  const done=s.phase==='won'||s.phase==='lost'
  const win=s.phase==='won'
  $('now').textContent=done?(win?'夜邮完成':'未达目标'):s.phase==='pledge'?'第一夜 · 回信':'第'+count[s.night-1]+'夜 · 需 '+demand[s.night-1]+' 点'
  $('score').textContent='已送达 '+s.score+' 趟'
  put('track',demand.map((d,i)=>{
    const r=rounds[i]
    return '<div class="'+(r?badge(r):i===rounds.length?'current':'')+'">第'+count[i]+'夜<b>'+(r?r.strength+' / ':'需 ')+d+'</b>'+(r?delivery(r):i===3?'必达':'')+'</div>'
  }).join(''))
  put('crew',staff.map((p,i)=>{
    const v=s.energy[i],loss=v===1?1:0
    const power=v?'领 '+(p.guide-loss)+' · 灯 '+(p.light-loss):'需要休息'
    return '<article class="'+(v<=1?'low':'')+'"><b>'+p.name+' '+v+'</b><div class="bar">'+[1,2,3].map(n=>'<i class="'+(v>=n?'full':'')+'"></i>').join('')+'</div><b>'+power+'</b><br><small>连班 '+s.streak[i]+' 夜</small></article>'
  }).join(''))
  $('rest').textContent=flat?'对照规则 · 每歇一夜都回 2 格。':'歇一夜回 2 格，连续出勤至少两夜后只回 1 格。'
  const prompt=$('prompt')
  prompt.className='box'
  let menu=''
  if(done){
    prompt.classList.add(win?'good':'bad')
    prompt.textContent=win?'末夜准时送达，山谷收到了最后一封信。':!s.last?'末夜没有送达。撤一步换人，或提前让同伴歇一晚。':'总共少了 '+(3-s.score)+' 趟。撤回到失手的那晚再试。'
    menu='<button class="all primary" data-kind="show">查看六组排班对照</button>'
  }else if(s.phase==='pledge'){
    prompt.innerHTML='<b>阿禾来信</b>　明晚能让我领航吗？<br>答应后，第二夜兑现得 1 点加成，失约少 1 点。掌灯不算领航。不承诺就没有修正。'
    menu='<button class="primary" data-action="yes">答应阿禾</button><button data-action="no">不承诺</button>'
  }else{
    const recent=rounds.at(-1)
    const note=recent?'<b>上夜'+delivery(recent)+(recent.verdict?' · '+why(recent):'')+'</b>　':''
    prompt.innerHTML=note+(s.promise?'<b>已答应阿禾领航</b>，换人会失约。<br>':'')+'左领航 → 右掌灯。预估合力达到 '+demand[s.night-1]+' 点就能送达。'
    for(const pair of lineups){
      const {ok,round:r}=take(s,pair,{flat})
      menu+='<button data-action="'+pair+'" '+(ok?'class="'+badge(r)+'"':'disabled')+'><span>'+titleOf(pair)+'</span><b>'+(ok?r.strength+' 点 · '+(r.success?'可送':'不足'):'余力为 0')+'</b></button>'
    }
    menu+='<button data-action="wait" class="all">全队休整 <small>停运一夜'+(s.promise?' · 失约':'')+'</small></button>'
  }
  put('menu',menu)
  $('undo').disabled=!actions.length
  put('history',log.map(({key,round:r})=>{
    if(!r)return '<div class="step"><b>回信 · '+response(key)+'</b></div>'
    return '<div class="step"><div class="stats"><b>第'+count[r.night-1]+'夜 · '+delivery(r)+'</b><strong>'+why(r)+'</strong></div><div>'+titleOf(key)+'</div><small>合力 '+explanation(r)+'</small><small>余力 '+staff.map((p,i)=>p.name+' '+r.energy[i]).join(' · ')+'</small></div>'
  }).join('')||'<p class="step dim">每次排班后都能看到谁累了、谁恢复了。末夜需要 5 点，记得为它留人。</p>')
}
function showExamples(){
  put('tabs',scenarios.map((s,i)=>'<button data-case="'+i+'" aria-pressed="'+(example===i)+'">'+s.title+'</button>').join(''))
  const p=scenarios[example]
  $('notes').textContent=p.notes
  put('pair',['a','b'].map(key=>{
    const log=replay(p[key],{flat:key==='a'&&!!p.flatA})
    return '<div><h2>'+key.toUpperCase()+' · '+(log.state.phase==='won'?'完成':'未达标')+' '+log.state.score+' 趟</h2><small>'+response(p[key][1])+'<br>'+(key==='a'&&p.flatA?'休息固定回 2 格':'连班后回 1 格')+'</small>'+
      log.log.filter(x=>x.round).map(({round:r})=>'<div class="slot '+badge(r)+'"><span>'+r.strength+' / '+r.need+' · '+delivery(r)+'</span><b>第'+count[r.night-1]+'夜</b><div>'+titleOf(r.key)+'</div><small>余力 '+r.energy.join(' · ')+'</small>'+(r.verdict?'<b>'+why(r)+'</b>':'')+'</div>').join('')+
      '<button data-load="'+key+'">接手 '+key.toUpperCase()+' · 改末夜</button></div>'
  }).join(''))
}
function render(){
  $('play').setAttribute('aria-pressed',String(playing))
  $('compare').setAttribute('aria-pressed',String(!playing))
  $('game').hidden=!playing
  $('examples').hidden=playing
  if(playing)showGame()
  else showExamples()
}
document.addEventListener('click',event=>{
  const button=event.target.closest('button')
  if(!button||button.disabled)return
  const d=button.dataset
  const active=document.activeElement===button
  if(button.id==='play')playing=true
  if(button.id==='compare'||d.kind==='show')playing=false
  if(button.id==='undo')actions.pop()
  if(button.id==='restart'){actions=[];flat=false}
  if(d.case!==undefined)example=Number(d.case)
  if(d.load){
    const p=scenarios[example]
    actions=p[d.load].slice(0,-1)
    flat=!!p.flatA&&d.load==='a'
    playing=true
  }
  if(d.action&&replay(actions,{flat}).choices.includes(d.action))actions.push(d.action)
  render()
  if(d.load||d.kind==='show')document.querySelector('nav').scrollIntoView()
  if(active&&!button.isConnected){
    const next=playing?$('menu').querySelector('button:enabled'):$('tabs').querySelector('[aria-pressed="true"]')
    next?.focus({preventScroll:true})
  }
})
render()