import {
  MAX_TEXT, categories, choices, samples, empty, chosen, choose, setPick,
  titles, check, preview, prompts, handoff, count, getPick, compose
} from './guide.mjs'

import {snapshot,hasWork,readDraft,saveDraft,eraseDraft} from './draft.mjs'
import {findReferences,readyGame,startsDeck,roleForMoment,alternativeFor,replaceReference,roleOf,candidateHint,selectedHint,exclusions,selectionSummary} from './references.mjs'

const $=q=>document.querySelector(q)
const stage=$('#stage'), dialog=$('#dialog'), notice=$('#notice')
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const lines={
  next:'M4 12h16m-7-7 7 7-7 7', back:'M20 12H4m7-7-7 7 7 7',
  plus:'M5 12h14M12 5v14', close:'m6 6 12 12M6 18 18 6', check:'m4 12 5 5L20 6',
  route:'M3 17l9-14 8 14H3ZM12 4v13M3 20q2 2 4 0t4 0t4 0t4 0',
  garden:'M12 21V11M12 16C4 16 3 13 3 8c5 0 9 1 9 8ZM12 12c0-6 3-9 9-9 0 6-3 9-9 9ZM5 21h14',
  deck:'M9 4h11v16H9zM5 5l-3 1 3 14 2-1M14.5 8l3 4-3 4-3-4z',
  grid:'M3 3h7v7H3zM14 14h7v7h-7zM3 14h7v7H3zM17.5 2l4.5 4.5-4.5 4.5L13 6.5z',
  more:'M5 12h.1M12 12h.1M19 12h.1', star:'m10 3 2.1 6.9L19 12l-6.9 2.1L10 21l-2.1-6.9L1 12l6.9-2.1ZM19 2v6m-3-3h6',
  search:'M17 17l5 5M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0',
  edit:'m4 16 12-12 4 4-12 12-5 1Zm10-10 4 4',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14',
  warning:'M12 3 2 21h20ZM12 10v4m0 3v.1', arrow:'M8 5l7 7-7 7',
  feather:'M4 21 16 9M8 17l-3-2 1-5 6-6c5-5 12 2 7 7l-6 6H8ZM5 21h15',
  reload:'M3 11a9 9 0 1 1 1 6m-1-6V4m0 7h7',
  empty:'M3 6l9-4 9 4-9 4zM3 11l9 4 9-4M3 16l9 4 9-4'
}
const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${lines[name]}"/></svg>`
const btn=(cmd,label,cls='',attrs='')=>`<button type="button" class="${cls}" data-do="${cmd}" ${attrs}>${label}</button>`
const text=(id,label,value,rows,example)=>`<textarea id="${id}" aria-label="${esc(label)}" rows="${rows}" placeholder="${esc(example)}" autocomplete="off" spellcheck="false">${esc(value)}</textarea>`
const labels=['写下想法','挑选细节','核对需求']
let state=empty(), step=0, initial=null, toastTimer, modal='', lastSearch='', results=[], limit=8
const gameCount=()=>count(state.picks)
const visiblePick=(g,m)=>state.picks.find(p=>p.gameId===g.id&&p.momentId===m.id)
const selectionTitle=()=>gameCount()?`管理参考 · ${gameCount()} / 3 款`:'添加游戏参考'
const chosenCategory=()=>categories.find(([id])=>id===chosen(state,'genre'))
const genreButton=([id,label],field='genre')=>btn('choice',icon(id)+label,'chip',`data-field="${field}" data-id="${id}" aria-pressed="${chosen(state,field)===id}"`)
const group=(field,suffix='')=>choices[field].map(([id,label])=>btn('choice',
  (field==='palette'?`<i class="swatch ${id}"></i>`:'')+esc(label+suffix),'chip',
  `data-field="${field}" data-id="${id}" aria-pressed="${chosen(state,field)===id}"`)).join('')
const refButton=()=>btn('references',icon('book')+`<span>${selectionTitle()}</span>`,'ref-btn')
const previous=()=>btn('back',icon('back')+'上一步','quiet')
const controls=button=>`<div class="actions">
    <button type="button" data-do="scope" id="scope" hidden></button>
    <div class="row between">${previous()}${button}</div></div>`
const meter=()=>'<span class="meter" aria-live="off"></span>'
const messages=()=>'<p class="error" id="error" role="alert" hidden></p>'
function tell(message){
  const box=dialog.open?$('#dialog-note'):notice
  box.textContent=message
  box.hidden=false
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>{box.hidden=true},4700)
}
function updateCount(){
  const n=compose(state).length
  for(const el of document.querySelectorAll('.meter')){
    el.textContent=`${n} / ${MAX_TEXT}`
    el.classList.toggle('bad',n>MAX_TEXT)
    el.title='原话和补充要求的合计长度'
  }
  const error=$('#error')
  if(error){
    const message=check(state)
    error.textContent=message
    error.hidden= !message || (!step && !n) || (step===1 && !n)
  }
}
// 恢复到上次填写的步骤，让顶部恢复提示可见，避免浏览器回到旧弹窗的滚动位置。
history.scrollRestoration='manual'
let draftStatus='empty', readBlocked=false, sent=false
const currentDraft=()=>snapshot(state,step,initial)
function draftNotice(kind){
  draftStatus=kind
  const status=$('#draft-status')
  const warning=kind==='unavailable'||kind==='invalid'
  const message={
    empty:'仅在本标签页自动暂存', saved:'本标签页已暂存', restored:'已恢复本页草稿',
    invalid:'原暂存内容或参考失效，已保留旧数据。放弃前可手动复制本页。',
    unavailable:'暂存不可用，刷新可能丢失更改。可以继续填写或手动复制。'
  }[kind]
  status.dataset.kind=kind
  if(status.textContent!==message)status.textContent=message
  $('[data-do="draft-copy"]').hidden=!warning
  $('[data-do="draft-read"]').hidden=kind==='empty'
  $('[data-do="draft-discard"]').hidden=kind==='empty'
}
function checkpoint(){
  if(sent||readBlocked)return
  draftNotice(saveDraft(currentDraft()))
}
function installDraft(data){
  const {idea,notes,picks}=data
  state={idea,notes,picks}
  initial=data.initial
  lastSearch=''
  results=[]
  readBlocked=false
  draftNotice('restored')
  showStep(data.step,false)
}
function boot(){
  sent=false
  const stored=readDraft()
  if(stored.data)return installDraft(stored.data)
  readBlocked=stored.kind!=='empty'
  state=empty()
  initial=null
  lastSearch=''
  results=[]
  draftNotice(stored.kind)
  showStep(0,false)
}
function copyText(data){
  return [compose(data),...data.picks.map(p=>{
    const {game,moment}=getPick(p)
    return titles[p.priority]+'《'+game.title+'》的“'+moment.label+'”'
  })].filter(Boolean).join('\n')
}
function readAgain(){
  const stored=readDraft()
  if(!stored.data){
    if(stored.kind==='empty'){
      readBlocked=false
      checkpoint()
      tell(hasWork(currentDraft())&&draftStatus==='saved'?'已重新暂存本页内容。':'没有可重读的草稿，当前填写的内容还在。')
    }else{
      readBlocked=true
      draftNotice(stored.kind)
      tell(stored.kind==='invalid'?'原暂存无法安全读取，没有替换本页内容。':'仍然无法读取，当前填写的内容还在。')
    }
    return
  }
  const data=stored.data
  const changed=JSON.stringify(data)!==JSON.stringify(currentDraft())
  const warning=changed?'这份暂存与当前页面不同。载入后会替换本页内容。':'这份草稿与当前页面一致。'
  openDialog('draft','重读草稿',`<p class="hint">${warning}将回到“${labels[data.step]}”。</p>
    <blockquote class="draft-review">${esc(copyText(data))}</blockquote>
    ${data.initial&&data.initial!==data.idea?`<p>最初的想法</p><blockquote class="draft-review">${esc(data.initial)}</blockquote>`:''}`,
    `<div class="row between">${btn('close','继续编辑','quiet')}${btn('draft-load',changed?'替换并载入':'载入草稿','primary')}</div>`)
  $('[data-do="draft-load"]').onclick=()=>installDraft(data)
}
function showStep(index,save=true){
  step=index
  if(dialog.open)dialog.close()
  notice.hidden=true
  document.body.classList.toggle('first',!step)
  $('#steps').innerHTML=labels.map((label,i)=>btn('step',
    `<i>${i<step?icon('check'):i+1}</i>${label}`,i===step?'active':i<step?'past':'',
    `data-index="${i}" ${step===i?'aria-current="step"':''} ${i>=step?'disabled':''}`)).join('')
  stage.innerHTML=[welcome,details,review][step]()
  // Set .value as well, so a leading newline in the original survives HTML parsing.
  if($('#idea'))$('#idea').value=state.idea
  if($('#notes'))$('#notes').value=state.notes
  updateCount()
  if(step)updatePlan()
  if(save)checkpoint()
  stage.focus({preventScroll:true})
  window.scrollTo(0,0)
}
function welcome(){
  const other=categories.slice(4).find(([id])=>id===chosen(state,'genre'))
  return `<section class="welcome">
    <div class="eyebrow">${icon('feather')}从一句话开始</div>
    <h1>想做个<span>什么游戏</span>？</h1>
    <p class="lead">写一句想法，或选个玩法就能继续。</p>
    <div class="composer">
      ${text('idea','你的游戏想法',state.idea,4,'比如，我想亲手摘果子，按客人的订单配货，忙不过来也能再试。')}
      <div class="row between">${btn('examples',icon('star')+'看看例句','plain')}
        ${initial!==null&&initial!==state.idea?btn('restore','还原最初的想法','quiet'):''}
        ${meter()}
      </div>
    </div>
    <fieldset class="genres"><legend>玩法分类 <small>选填，点已选项可取消</small></legend>
      <div class="options">${categories.slice(0,4).map(item=>genreButton(item)).join('')}
      ${btn('categories',other?esc(other[1])+icon('edit'):icon('more')+'更多','chip',`aria-pressed="${!!other}"`)}</div>
      <p class="hint" id="genre-hint">${categoryHint()}</p>
    </fieldset>
    <div id="mini-picks">${miniPicks()}</div>
    ${messages()}
    <div class="row between home-actions">${refButton()}${btn('next','继续挑细节'+icon('next'),'primary')}</div>
    <div class="hesitate">${btn('unsure','还没想好，带我选一选','quiet')}</div>
  </section>`
}
function categoryHint(){
  const item=chosenCategory()
  return item?(categories.indexOf(item)>3?'先记入需求，当前不能直接试玩。':item[3]+'。'):''
}
function miniPicks(){
  return [...new Set(state.picks.map(p=>getPick(p).game.title))].map(title=>
    btn('references',icon('check')+esc(title),'mini')).join('')
}
function question(q){
  const prompt=esc(q.title)
  if(q.kind==='scope'){
    const selected=chosen(state,'action')
    return `<ul class="scope-limits">${q.limits.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>
      <p class="question">${prompt}</p>
      <div class="options">${btn('keep-design',selected?'核对设计单':'保留设计单','chip')}
        ${q.offerAction?'':btn('edit-source','修改原话','chip')}</div>
      ${q.offerAction?`<details class="trial-actions" ${selected?'open':''}>
        <summary>另选可试动作</summary>
        <p class="hint">只增加一段单人试玩，原来的要求都会保留。再次点选可以取消。</p>
        <div class="options">${choices.action.map(item=>genreButton(item,'action')).join('')}</div>
      </details>`:''}`
  }
  if(q.kind==='issue'){
    return `<p class="question">${prompt}</p>
      <p class="hint">可以修改原话或参考，也可以保留要求，稍后再做决定。</p>
      <div class="options">${btn('edit-source','修改原话','chip')}${refButton()}</div>`
  }
  if(q.kind==='boundary'){
    return `<p class="question"><label for="notes">${prompt}</label></p>
      <p class="hint">目标已有了。可以直接编辑下面的补充要求。</p>
      ${text('notes','补充要求',state.notes,2,'比如，不要倒计时。')}`
  }
  if(q.kind==='action'){
    return `<p class="question">${prompt}</p>
      <p class="hint">可以先试其中一小段。原来的想法都会保留。</p>
      <div class="options">${choices.action.map(item=>genreButton(item,'action')).join('')}</div>`
  }
  if(q.kind==='target'){
    return `<p class="question">${prompt}</p><div class="options">${group('target')}</div>`
  }
  if(q.kind==='mood'){
    return `<p class="question">${prompt}</p><div class="options" role="group" aria-label="画面配色">${group('palette')}</div>
      <div class="options" role="group" aria-label="节奏">${group('pace')}</div>`
  }
  return `<p class="question">${prompt}</p><div class="options">${group('retry')}</div>`
}
function renderGuidance(plan){
  const pane=$('#guidance')
  if(!pane)return
  const kind=plan.kind||'standard'
  const lead=kind==='choice'?(plan.canSelect?'带入创作室后再二选一。原话和参考都会保留。':'请先澄清两种玩法和共同要求，暂不生成试玩。'):
    (plan.playable?'每站先选路线，再出牌投递。送达后挑一张牌加入牌组。':'组牌要求暂时无法全部满足。原话和参考都会保留。')
  if(pane.dataset.kind===kind){
    if(kind!=='standard')pane.querySelector('.lead').textContent=lead
    return
  }
  // 改参考或补充要求也会改变玩法。切换时撤掉上一种玩法的快捷问题。
  const editing=pane.querySelector('#notes:focus')
  const selection=editing&&[editing.selectionStart,editing.selectionEnd]
  pane.dataset.kind=kind
  if(kind==='deck'||kind==='choice'){
    const dual=kind==='choice'
    pane.innerHTML=`<h1>${dual?'两种玩法待选':'核对组牌玩法'}</h1>
      <p class="lead">${lead}</p>
      ${state.idea.trim()?`<blockquote class="guide-source">${esc(state.idea)}</blockquote>`:''}
      <div class="subheading"><h2><label for="notes">补充要求</label></h2>${btn('edit-source','修改原话','plain')}</div>
      ${text('notes','补充要求',state.notes,2,'可以留空，或补充想保留的要求。')}`
  }else{
    pane.innerHTML=`<h1>挑几个在意的细节</h1>
      <p class="lead">都能跳过，点已选项即可取消。以试玩范围为准。</p>
      <div class="prompts">${prompts(state,plan).map((q,i)=>`<div class="prompt"><span class="num">0${i+1}</span><div>${question(q)}</div></div>`).join('')}</div>`
  }
  const notes=pane.querySelector('#notes')
  if(notes){
    notes.value=state.notes
    if(selection){notes.focus({preventScroll:true});notes.setSelectionRange(...selection)}
  }
}
function details(){
  return `<div class="layout">
    <section class="edit-pane">
      <div id="guidance"></div>
      <div class="row between ref-row">${refButton()}${meter()}</div>
      ${messages()}
      ${controls(btn('next','核对需求'+icon('next'),'primary'))}
    </section>
    <aside id="plan" aria-label="当前方案"></aside>
  </div>`
}
function roleLabel(game,moment){
  const role=roleOf(game,moment)
  return `<span class="ref-role" data-role="${role}">${role}</span>`
}
const shortNames={grid:'方格寻路',route:'选路控速',garden:'采收配货',mint:'薄荷色',ink:'黑白墨线',neon:'霓虹色',calm:'舒缓节奏',brisk:'明快节奏'}
function replacement(game,raw,pick){
  const next=alternativeFor(game,raw)
  if(!next)return ''
  const name=esc(shortNames[next.tag]||next.label)
  const other=visiblePick(game,next)
  const info=`<small class="alternate">原标签仅记入需求。可试${name}。</small>`
  if(!pick)return info
  if(pick.priority==='exclude')return '<small class="alternate">已排除原标签，不替换为简化项。</small>'
  if(other)return `<small class="alternate">${name}已设为“${titles[other.priority]}”。请单独核对原标签。</small>`
  const attrs=`data-game="${esc(game.id)}" data-moment="${esc(raw.id)}" data-target="${esc(next.id)}" data-priority="${pick.priority}"`
  return `<details class="swap">
    <summary>改用${name}</summary>
    <small>将“${esc(raw.label)}”换为“${esc(next.label)}”，保留“${titles[pick.priority]}”。${esc(candidateHint(game,next))}</small>
    ${btn('swap-confirm','确认改用','mini',attrs)}${btn('swap-cancel','取消','plain')}
  </details>`
}
function pickedRows(){
  if(!state.picks.length)return '<p class="hint">没有参考，只用你写的内容。</p>'
  return state.picks.map((p,i)=>{
    const {game,moment}=getPick(p)
    return `<div class="pick-row">
      <div><b>${roleLabel(game,moment)}${esc(game.title)}</b><small>${esc(moment.label)}</small><small data-source-index="${i}"></small>${replacement(game,moment,p)}</div>
      ${priority(game,moment,p.priority)}
      ${btn('remove',icon('close'),'circle',`data-index="${i}" aria-label="移除${esc(moment.label)}"`)}
    </div>`
  }).join('')
}
function review(){
  return `<div class="layout">
    <section class="edit-pane">
      <h1>核对你的游戏需求</h1>
      <p class="lead">可以修改文字和参考，确认后一起带入创作室。</p>
      <div class="subheading"><h2>你的原话</h2>${btn('edit-source',icon('edit')+'修改原话','plain')}</div>
      ${state.idea.trim()?`<blockquote>${esc(state.idea)}</blockquote>`:'<p class="hint">还没写原话，有分类或参考也可以。</p>'}
      <div class="subheading"><h2><label for="notes">补充要求</label></h2>${meter()}</div>
      ${text('notes','补充要求',state.notes,5,'可以直接修改，或写下最想保留和不想要的部分。')}
      <div class="subheading"><h2>游戏参考 <small id="pick-count">${gameCount()} / 3 款</small></h2>${btn('references',icon('plus')+'挑选参考','plain')}</div>
      <div id="review-picks">${pickedRows()}</div>
      ${messages()}
      ${controls(btn('send','带入创作室'+icon('next'),'primary','id="send"'))}
      <p class="hint note">有旧稿时，可继续原稿或先保存再打开。</p>
    </section>
    <aside id="plan" aria-label="试玩范围与缺口"></aside>
  </div>`
}
function updatePlan(){
  const root=$('#plan')
  if(!root)return
  const expanded=new Set([...root.querySelectorAll('details[open]')].map(d=>d.querySelector('summary').textContent.split(' · ')[0]))
  const p=preview(state)
  renderGuidance(p)
  for(const label of root.parentElement.querySelectorAll('[data-source-index]')){
    const pick=state.picks[+label.dataset.sourceIndex]
    label.textContent=selectedHint(pick,p,state)
    label.classList.toggle('can',p.playable&&pick.priority!=='exclude'&&!/仅记录|未采用/.test(label.textContent))
  }
  const list=(title,items,cls='')=>items.length?`<div class="report ${cls}"><h3>${esc(title)}</h3>
    <ul>${items.map(item=>`<li>${esc(item)}</li>`).join('')}</ul></div>`:''
  let status=p.playable?(p.gaps.length?'只能先试一部分':'已有可试的玩法'):'需要再确认'
  if(p.kind==='choice')status=p.canSelect?'等待你选择':'需要先澄清'
  if(p.kind==='deck')status=p.playable?'可试玩组牌投递':'组牌要求待确认'
  if(!compose(state)&&!state.picks.length)status='还在构思'
  root.innerHTML=`<div class="summary">
    <div class="eyebrow ${p.playable?'':'amber'}" role="status">${icon(p.playable?'check':'empty')}${status}</div>
    <h2>${esc(p.title)}</h2>
    <p>${esc(p.summary)}</p>
    ${list('本版已排除',exclusions(p))}
    ${list('有冲突的要求',p.conflicts,'warning')}
    ${list('保留在需求里，暂未做到',p.gaps,'warning')}
    ${p.kind==='deck'&&!p.playable?list('需要确认',p.questions,'warning'):''}
    ${p.applied.length?`<details><summary>查看采用的内容 · ${p.applied.length}</summary>${list('判断依据',p.applied)}</details>`:''}
    ${step===1?`<details><summary>查看当前文字</summary><blockquote>${esc(compose(state)||'还没有文字。')}</blockquote></details>`:''}
    <small>${p.kind==='choice'?'选定玩法前不会生成试玩。':'只根据本机已有规则整理。没选的设置沿用试玩默认值。'}</small>
  </div>`
  for(const d of root.querySelectorAll('details'))d.open=expanded.has(d.querySelector('summary').textContent.split(' · ')[0])
  const scope=$('#scope')
  if(scope){
    const conflict=p.conflicts.length
    scope.hidden=!conflict&&!p.gaps.length
    scope.innerHTML=icon('warning')+(conflict?conflict+' 处冲突需确认':p.gaps.length+' 项暂未做到')+' · 查看'+icon('arrow')
  }
  if($('#send'))$('#send').disabled=!!check(state)
}

function openDialog(kind,title,body,foot=''){
  modal=kind
  notice.hidden=true
  dialog.innerHTML=`<div class="dialog-head row between"><h2 id="dialog-heading">${esc(title)}</h2>
    ${btn('close',icon('close'),'circle','aria-label="关闭"')}</div>
    <div class="dialog-body">${body}</div>
    <div class="dialog-footer"><p id="dialog-note" role="status" hidden></p>${foot}</div>`
  dialog.showModal()
}
function openReferences(){
  openDialog('references','挑一处喜欢的体验',`
    <p class="hint">可从 3 款作品分别选玩法、画风和手感，最多 24 项。“必须”锁定，“想要”偏好，“不要”排除。浏览不会选中。</p>
    <label class="searchbox">${icon('search')}<input type="search" id="query" maxlength="160"
      autocomplete="off" aria-label="搜索游戏或玩法" placeholder="输入游戏名、拼音或玩法" value="${esc(lastSearch)}"></label>
    <div class="row between"><span id="result-count" role="status"></span>
      <label class="tick"><input type="checkbox" id="ready-only">有可试的变化</label></div>
    <div id="results"></div>`,`<p id="ref-summary" role="status" hidden></p><div id="pinned"></div><div class="row between"><span id="picked-total"></span>${btn('close','完成','primary')}</div>`)
  searchGames()
  $('#query').focus({preventScroll:true})
}
function priority(game,moment,value){
  return `<select aria-label="${esc(game.title+' · '+moment.label)}" data-game="${esc(game.id)}" data-moment="${esc(moment.id)}">
    <option value="">不选</option>${Object.entries(titles).map(([id,label])=>`<option value="${id}" ${id===value?'selected':''}>${label}</option>`).join('')}</select>`
}
function resultCard(g){
  const ready=readyGame(g)
  const sub = g.moments.some(m=>startsDeck(g,m))?'可用于组牌送货':ready?'有可试的变化':'仅记入需求'
  const ordered=[...g.moments].sort((a,b)=>Number(!!roleForMoment(g,b))-Number(!!roleForMoment(g,a)))
  return `<details class="game"><summary><span><b>${esc(g.title)}</b><small>${esc(g.year)} · ${esc(g.genre)}</small></span>
    <small class="${ready?'can':''}">${sub}</small>${icon('arrow')}</summary>
    <p>${esc(g.summary)}</p>
    ${ordered.map(m=>`<div class="moment">
      <div><span>${roleLabel(g,m)}${esc(m.label)}</span>
      ${m.basis?`<small class="alternate">可试简化项 · 取自“${esc(m.basis)}”</small>`:''}
      <small class="moment-hint">${esc(candidateHint(g,m))}</small>
      ${alternativeFor(g,m)?'<div class="substitute"></div>':''}</div>
      ${priority(g,m,visiblePick(g,m)?.priority)}
    </div>`).join('')||'<p>暂无可选项目，可在原话里写下喜欢的部分。</p>'}</details>`
}
function searchGames(){
  lastSearch=$('#query').value
  results=findReferences(lastSearch,$('#ready-only').checked)
  limit=8
  $('#result-count').textContent=lastSearch.trim()?`找到 ${results.length} 条`:'浏览作品'
  $('#results').innerHTML=''
  paintNext(0)
  if(!results.length)$('#results').innerHTML='<p class="empty">没找到合适的游戏。可以换个简称，或直接把喜欢的部分写进原话。</p>'
  if(results.length===1)$('#results details').open=true
}
function paintNext(start){
  $('#results').insertAdjacentHTML('beforeend',results.slice(start,limit).map(resultCard).join('')+
    (limit<results.length?btn('more','再看 8 条','plain more'):''))
  paintRefs()
}
function paintRefs(){
  if(!dialog.open||modal!=='references')return
  const plan=state.picks.length?preview(state):null
  const summary=$('#ref-summary')
  summary.textContent=plan?selectionSummary(plan):''
  summary.hidden=!summary.textContent
  summary.classList.toggle('can',!!plan?.playable)
  $('#picked-total').textContent=`已选 ${gameCount()} / 3 款 · ${state.picks.length} 项`
  $('#pinned').innerHTML=state.picks.map((p,i)=>{
    const {game,moment}=getPick(p)
    const label=roleOf(game,moment)+' · '+game.title+' · '+titles[p.priority]+' · '+moment.label
    return btn('remove',esc(label)+icon('close'),'mini',`aria-label="移除${esc(label)}" data-index="${i}"`)
  }).join('')
  for(const el of dialog.querySelectorAll('select[data-game]')){
    const p=state.picks.find(p=>p.gameId===el.dataset.game&&p.momentId===el.dataset.moment)
    el.value=p?.priority||''
    const row=el.closest('.moment')
    const slot=row.querySelector('.substitute')
    if(slot){
      const {game,moment}=getPick({gameId:el.dataset.game,momentId:el.dataset.moment})
      slot.innerHTML=replacement(game,moment,p)
    }
    const hint=row.querySelector('.moment-hint')
    hint.dataset.original??=hint.textContent
    hint.textContent=p?selectedHint(p,plan,state):slot?'':hint.dataset.original
    hint.classList.toggle('can',!!p&&plan.playable&&p.priority!=='exclude'&&!/仅记录|未采用/.test(hint.textContent))
  }
}
function refresh(){
  checkpoint()
  updateCount()
  if($('#mini-picks'))$('#mini-picks').innerHTML=miniPicks()
  for(const el of stage.querySelectorAll('.ref-btn span'))el.textContent=selectionTitle()
  if($('#pick-count'))$('#pick-count').textContent=gameCount()+' / 3 款'
  if($('#review-picks'))$('#review-picks').innerHTML=pickedRows()
  updatePlan()
  paintRefs()
}
function applyChoice(field,id){
  state=choose(state,field,id)
  if(field==='genre' && chosen(state,'action') && categories.slice(0,4).some(c=>c[0]===chosen(state,'genre'))){
    state=choose(state,'action',chosen(state,'action'))
  }
  if($('#notes'))$('#notes').value=state.notes
  const keep=$('[data-do="keep-design"]')
  if(keep)keep.textContent=chosen(state,'action')?'核对设计单':'保留设计单'
  for(const el of stage.querySelectorAll('[data-field]')){
    el.setAttribute('aria-pressed',String(chosen(state,el.dataset.field)===el.dataset.id))
  }
  if(!step){
    const more=$('[data-do="categories"]')
    const other=categories.slice(4).find(([key])=>key===chosen(state,'genre'))
    more.innerHTML=other?esc(other[1])+icon('edit'):icon('more')+'更多'
    more.setAttribute('aria-pressed',String(!!other))
    $('#genre-hint').textContent=categoryHint()
  }
  refresh()
}
function showHelp(){
  openDialog('help','从一句话到需求单',`
    <ol>
      <li><strong>写下想法</strong><p>可以只说想在游戏里做的事，或先选一类玩法。点击例句会把它加在已有文字后面。</p></li>
      <li><strong>挑几处细节</strong><p>选择配色、节奏或失误规则。添加参考时，只带入你明确选中的部分。想排除一项，就把它改成“不要”。</p></li>
      <li><strong>核对后再带入</strong><p>原话始终单列。补充栏可以改写、删除，也能写下还做不到的要求。只在最后点击“带入创作室”才会交接并跳转。</p></li>
    </ol>
    <p class="hint">本页自动暂存在当前标签页，刷新可恢复。关闭标签页可能丢失草稿。重读可核对暂存内容，放弃或带入后清除本页草稿。存储受限时可手动复制。</p>`,btn('close','知道了','primary'))
}
function handle(cmd,data,el){
  switch(cmd){
    case 'help':return showHelp()
    case 'draft-read':return readAgain()
    case 'draft-copy':{
      openDialog('copy','手动复制需求','<p>请复制下方内容留存，已附上你选择的参考。</p><textarea readonly id="copy-text" aria-label="可复制的需求" rows="8"></textarea>',
        btn('close','返回编辑','primary'))
      $('#copy-text').value=copyText(state)
      $('#copy-text').select()
      return
    }
    case 'draft-discard':
      return openDialog('discard','放弃这份引导草稿？','<p>将清除本页原话、补充和参考选择，无法撤销。创作室的原稿与作品不会变动。</p>',
        `<div class="row between">${btn('close','继续编辑','primary')}${btn('draft-confirm','确认放弃','discard')}</div>`)
    case 'draft-confirm':{
      if(!eraseDraft()){
        state=empty()
        initial=null
        lastSearch=''
        results=[]
        readBlocked=true
        draftNotice('unavailable')
        showStep(0,false)
        tell('已清空当前页面，浏览器未允许清除暂存。请勿在此设备上留下隐私内容。')
        return
      }
      boot()
      tell('已放弃本页草稿。')
      return
    }
    case 'scope':{
      const warning=$('#plan .warning')||$('#plan')
      warning.tabIndex=-1
      warning.focus({preventScroll:true})
      warning.scrollIntoView({block:'start'})
      return
    }
    case 'step':if(+data.index<step)showStep(+data.index);return
    case 'next':
    case 'unsure':
      if(!step && cmd==='next' && !compose(state) && !state.picks.length) {
        tell('先写一句、挑个玩法，或点“还没想好”继续。')
        $('#idea').focus()
        return
      }
      if(!step&&state.idea.trim()&&initial===null)initial=state.idea
      if(step<2)showStep(step+1)
      return
    case 'keep-design':showStep(2);return
    case 'edit-source':showStep(0);$('#idea').focus();return
    case 'restore':
      if(initial!==null){state.idea=initial; showStep(0); $('#idea').focus()}
      return
    case 'back': if(step>0)showStep(step-1);return
    case 'close': return dialog.close()
    case 'examples':
      openDialog('examples','选一句当起点',`<p class="hint">点一下加入原话，不会覆盖已经写下的内容。</p>
        <div class="examples">${samples.map((s,i)=>btn('example',esc(s)+icon('plus'),'example',`data-index="${i}"`)).join('')}</div>`)
      return
    case 'example':
      state.idea=[state.idea,samples[+data.index]].filter(Boolean).join('\n')
      dialog.close()
      $('#idea').value=state.idea
      $('#idea').focus()
      $('#idea').setSelectionRange(state.idea.length,state.idea.length)
      checkpoint()
      return updateCount()
    case 'categories':{
      const current=chosen(state,'genre')
      const rows=categories.slice(4).map(([id,label,,desc])=>btn('extra',`<span><strong>${esc(label)}</strong><small>${esc(desc)}</small></span>${icon(current===id?'check':'plus')}`,'example',`data-id="${id}" aria-pressed="${current===id}"`)).join('')
      return openDialog('categories','更多玩法',`<p class="hint">这些玩法可以记入需求，目前还不能直接试玩。再次点击已选分类可以取消。</p><div class="examples">${rows}</div>`)
    }
    case 'extra':dialog.close();return applyChoice('genre',data.id)
    case 'choice':return applyChoice(data.field,data.id)
    case 'references':return openReferences()
    case 'more':{
      const start=limit
      el.remove()
      limit+=8
      paintNext(start)
      $('#results').querySelectorAll('.game>summary')[start]?.focus()
      return
    }
    case 'swap-cancel':{
      const parent=el.closest('.swap')
      parent.open=false
      parent.querySelector('summary').focus()
      return
    }
    case 'swap-confirm':{
      state=replaceReference(state,{gameId:data.game,momentId:data.moment,priority:data.priority,target:data.target})
      refresh()
      const root=dialog.open?dialog:stage
      const changed=[...root.querySelectorAll('select[data-game]')].find(s=>s.dataset.game===data.game&&s.dataset.moment===data.target)
      changed?.focus()
      tell('已改用简化项，保留“'+titles[data.priority]+'”。')
      return
    }
    case 'remove':{
      const p=state.picks[+data.index]
      if(p)state=setPick(state,p.gameId,p.momentId,null)
      const parent=el.parentElement.id==='pinned'?'#pinned':'#review-picks'
      refresh()
      const available=document.querySelectorAll(parent+' [data-do="remove"]')
      const fallback=dialog.open?$('#query'):$('[data-do="references"]')
      ;(available[Math.min(+data.index,available.length-1)]||fallback)?.focus({preventScroll:true})
      return
    }
    case 'send':
      if(step!==2||dialog.open||el.disabled)return
      try{
        handoff(state,(key,value)=>window.sessionStorage.setItem(key,value),url=>{
          window.location.assign(url)
          sent=true
          eraseDraft()
        })
      }catch(err){
        draftNotice('unavailable')
        tell(err.message)
      }
      return
  }
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button[data-do]')
  if(!el||el.disabled)return
  try {handle(el.dataset.do,el.dataset,el)} catch(err){tell(err.message)}
})
document.addEventListener('input',e=>{
  const id=e.target.id
  if(id==='query'&&!e.isComposing)return searchGames()
  if(id!=='idea'&&id!=='notes')return
  state[id]=e.target.value
  checkpoint()
  if(id==='notes'&&step===1){
    for(const btn of stage.querySelectorAll('[data-field]')){
      btn.setAttribute('aria-pressed',String(chosen(state,btn.dataset.field)===btn.dataset.id))
    }
  }
  updateCount()
  if(step)updatePlan()
})
document.addEventListener('compositionend',e=>{if(e.target.id==='query')searchGames()})
document.addEventListener('change',e=>{
  const el=e.target
  if(el.id==='ready-only')return searchGames()
  if(!el.matches('select[data-game]'))return
  const {game,moment}=el.dataset
  try{
    state=setPick(state,game,moment,el.value||null)
    const inside=dialog.open
    refresh()
    if(!inside){
      const replacement=[...stage.querySelectorAll('select')].find(s=>s.dataset.game===game&&s.dataset.moment===moment)
      ;(replacement||$('[data-do="references"]')).focus({preventScroll:true})
    }
  }catch(err){
    paintRefs()
    tell(err.message)
  }
})
dialog.addEventListener('close',()=>{if(!dialog.open){modal='';dialog.replaceChildren()}})
// 浏览器后退可能直接复用旧页面，已转交或已在新页面放弃的稿件不能随之复活。
window.addEventListener('pageshow',e=>{
  if(e.persisted&&(sent||draftStatus==='saved'||draftStatus==='restored'))boot()
})
boot()
