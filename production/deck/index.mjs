import {createGame,cards,routes,stops,preview,relay} from './rules.mjs'
import {landscape,art,icon} from './art.mjs'

export {createGame,cards,routes,stops,preview,relay,options,paramsOf} from './rules.mjs'
export {winningPath,replay,prove} from './replay.mjs'

const live=new WeakMap()
const styleURL=new URL('./deck.css',import.meta.url).href
const button=(act,cls,content,attributes='')=>`<button type="button" class="zd-${cls}" data-act="${act}" ${attributes}>${content}</button>`
const pressed=on=>'aria-pressed="'+on+'"'
const pair=(name,value)=>`<span class="zd-${name}">${icon(name)}${value}</span>`

function hand(s,draft) {
  return (draft?s.offers:s.hand).map((id,i)=>{
    const item=cards[id]
    const bonus=item.bonus+(draft?0:relay(s,id))
    const extras=(bonus?pair('coin','+'+bonus):'')+(item.fuel?pair('fuel','+'+item.fuel):'')
    return button((draft?'pick':'card')+(i+1),'card zd-'+item.art+'-art',
      `<small>${i+1}</small>${art(item.art)}<b>${item.title}</b><span class="zd-stats">${pair('wind',item.wind)}${extras}</span>`,
      (draft?'':pressed(s.card===i))+' aria-label="'+(draft?'选入':'出牌候选')+item.title+'，风力 '+item.wind+
      (item.fuel?'，燃料加 '+item.fuel:'')+(bonus?'，金币加 '+bonus:'')+'"')
  }).join('')
}
function panel(s) {
  if(s.phase==='ended') {
    const won=s.status==='won'
    const text=won?'全部送达':s.reason
    const hint=won?'邮袋已空，沿途的灯塔都亮了。':s.reason==='燃料不足'?'下次选近岸，或用补给牌先加燃料。':'试试多走跨岭，或用带金币的牌。'
    return `<div class="zd-end">${art(won?'mail':'fuel')}<h2>${text}</h2><p>${hint}</p>
      <p>成功投递 ${s.score} 单 · 赚到 ${s.coins} 金币 · 新增 ${s.added.length} 张牌</p>
      ${button('reset','go',icon('reset')+' 再跑一趟')}</div>`
  }
  if(s.phase==='draft') return `<div class="zd-draft">
    <p class="zd-income">${s.last}</p><h2>挑一张加入牌组</h2><p>下一站直接拿到这张牌</p>
    <div class="zd-hand">${hand(s,true)}</div></div>`
  const p=preview(s)
  const info=p?(p.reason?p.reason+' · '+(s.retries?'将用掉重选机会':'本局将失败'):
    `燃料 ${s.fuel} → ${p.fuel}　金币 ${s.coins} → ${p.coins}`):(s.last||'选一张牌，查看本次收支')
  return `<div class="zd-caption"><b>选航线 · ${stops[s.score]}</b><span>${s.retries?'可重选 1 次':'失误即结束'}</span></div>
    <div class="zd-routes">${routes(s).map(r=>button(r.id,'route',`<b>${icon(r.id)}${r.name}</b>${pair('wind','需 '+r.need)}${pair('coin','+'+r.coins)}`,
      pressed(s.route===r.id)+' aria-label="'+r.name+'，需要风力 '+r.need+'，金币加 '+r.coins+'"')).join('')}</div>
    <div class="zd-caption"><b>出一张牌</b><span>${s.hand.some(id=>relay(s,id))?'余风加成 · 邮袋牌已加 1 金币':icon('wind')+'风力不够，用'+icon('fuel')+'燃料补'}</span></div>
    <div class="zd-hand">${hand(s,false)}</div>
    <div class="zd-footer ${p?.reason?'zd-risk':''}"><span>${info}</span>${button('send','go',(p?.reason?'仍出发':'出发')+icon('next'),p?'':'disabled')}</div>`
}

function contents(s) {
  const list=ids=>ids.map(x=>cards[x].title).join('、')||'空'
  return `<div class="zd-log"><h2>我的牌组</h2>
    <p>手牌 · ${list(s.hand)}</p><p>待抽 · ${list(s.draw)}</p><p>弃牌 · ${list(s.discard)}</p>
    <p>途中加入 · ${list(s.added)}</p>
    <h2>投递账本</h2>${s.ledger.map(row=>`<p>${row.stop} · ${row.route==='far'?'跨岭':'近岸'} · ${cards[row.card].title} · +${row.profit} 金币${row.relay?'（含余风）':''}</p>`).join('')||'<p>还没有投递记录</p>'}
    ${button('deck','go','返回')}</div>`
}

// 可直接内嵌，无全局键盘事件。选择编译器时单独导入 compiler.mjs，纯预览无需载入参考库。
export function mount(el,plan) {
  if(el?.nodeType!==1||!el.ownerDocument?.defaultView) throw TypeError('需要可挂载的网页元素')
  if(plan?.engine!=='deck'||!plan.params||plan.playable===false||(plan.status&&plan.status!=='ready')) throw TypeError('仅支持可玩的组牌方案')
  const game=createGame(plan.params)
  live.get(el)?.destroy()
  const doc=el.ownerDocument,view=doc.defaultView
  const root=doc.createElement('section')
  root.tabIndex=0
  root.className='zd-game'
  root.setAttribute('aria-label','云港邮路，选航线出牌投递')
  const {params,target}=game.snapshot()
  root.dataset.palette=params.palette
  root.innerHTML=`<link rel="stylesheet" href="${styleURL}"><div class="zd-hud"></div>
    <div class="zd-sky" aria-hidden="true">${landscape(target)}</div>
    <div class="zd-panel" aria-live="polite"></div>`
  const hud=root.querySelector('.zd-hud'),body=root.querySelector('.zd-panel')
  const balloon=root.querySelector('.zd-balloon'),dots=root.querySelectorAll('.zd-line i')
  let destroyed=false,open=false,seq=0,round=1
  const getState=()=>({...game.snapshot(),seq,round,destroyed})
  function emit(type,action=null) {
    seq++
    const state=getState()
    if(!destroyed) {
      const s=state
      hud.innerHTML=`<b>${icon('letter')}投递 ${s.score}/${target}</b>
        <b class="zd-coin">${icon('coin')}金币 ${s.coins}/${s.goal}</b><b class="zd-fuel">${icon('fuel')}燃料 ${s.fuel}</b>
        ${button('deck','library',icon('stack')+(open?'收起':'牌组 '+(6+s.added.length)),pressed(open))}
        ${button('reset','reset',icon('reset'),'aria-label="重开本局" title="重开本局"')}`
      balloon.style.left=(8+83*s.score/target)+'%'
      dots.forEach((dot,i)=>dot.classList.toggle('zd-done',i<=s.score))
      body.innerHTML=open?contents(s):panel(s)
    }
    el.dispatchEvent(new view.CustomEvent('zc:state',{bubbles:true,composed:true,detail:{type,action,state}}))
  }
  function reset() {
    if(destroyed)return
    game.reset()
    round++
    open=false
    emit('reset','reset')
  }
  function input(action,keyboard=false) {
    if(destroyed)return
    if(action==='reset') reset()
    else if(action==='deck') {
      open=!open
      emit(open?'opened':'closed','deck')
    } else {
      if(open)return
      const type=game.input(action)
      if(!type)return
      emit(type,action)
    }
    const target=keyboard && [...root.querySelectorAll('button')].find(x=>x.dataset.act===action)
    ;(target||root).focus({preventScroll:true})
  }
  const click=e=>{
    const btn=e.target.closest('button[data-act]')
    if(btn && root.contains(btn)) input(btn.dataset.act,e.detail===0)
  }
  const key=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
    const k=e.key.toLowerCase()
    if(e.target!==root && ['enter',' '].includes(k))return
    const action=({a:'near',d:'far',arrowleft:'near',arrowright:'far',enter:'send',' ':'send',r:'reset',escape:open?'deck':null})[k]
      || (/^[123]$/.test(k)?(game.snapshot().phase==='draft'?'pick':'card')+k:null)
    if(action) {e.preventDefault();input(action)}
  }
  const api={reset,getState,destroy(){
    if(destroyed)return
    destroyed=true
    root.removeEventListener('click',click)
    root.removeEventListener('keydown',key)
    root.remove()
    live.delete(el)
    emit('destroy')
  }}
  root.addEventListener('click',click)
  root.addEventListener('keydown',key)
  el.append(root)
  live.set(el,api)
  emit('mount')
  return api
}
