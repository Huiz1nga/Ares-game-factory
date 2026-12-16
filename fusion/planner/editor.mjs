import {
  evaluate, inspect, without, alternatives, firstActions, adjust, mapping, needsReview, readiness, settings,
  sample, pull, blank, transfer, INTAKE, labels, MAX_TEXT, MAX_PICKS, capacity, search, findGame
} from './planner.mjs'
import {explain,overall,describe,differences} from './effects.mjs'
import {canSend,isDeck,isSplit,restrictions,catalogAction} from './decision.mjs'
import {editOptions,previewEdit,editNotice} from './revision.mjs'
import {scope,roles,orderSources} from './sources.mjs'
import {confirmation} from './confirmation.mjs'

const $ = selector => document.querySelector(selector)
const el = $('#modal')
const idea = $('#idea')
const esc = value => String(value ?? '').replace(/[<>&'"]/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;',"'":'&#39;','"':'&quot;'})[c])
const paths = {
  undo:'M9 4 3 10l6 6M3 10h11a6 6 0 0 1 0 12h-1',
  exit:'M5 19 19 5M6 5h13v13', stack:'M12 2 2 7l10 5 10-5-10-5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
  plus:'M4 12h16M12 4v16', down:'m5 9 7 7 7-7', next:'M3 12h17m-6-6 6 6-6 6',
  close:'M6 6l12 12M6 18 18 6', back:'M21 12H4m6-6-6 6 6 6',
  compare:'M4 7h16l-4-4M20 17H4l4 4', check:'M3 12l6 6L21 6',
  lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3m-4 5v2', ban:'M21 12A9 9 0 1 1 3 12a9 9 0 1 1 18 0M6 6l12 12'
}
const icon = key => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[key]}"/></svg>`
const btn = (act, content, cls='text',attrs='') => `<button class="${cls}" data-act="${act}" ${attrs}>${content}</button>`
const ids = (g,m) => `data-g="${esc(g.id)}"` + (m ? ` data-m="${esc(m.id)}"` : '')
const asList = list => '<ul>'+list.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>'
const number = i => (i+1).toString().padStart(2,'0')
const priorities = {prefer:'check',must:'lock',exclude:'ban'}
const fields = {conflicts:'冲突', gaps:'未进入试玩', questions:'还需决定', applied:'采用依据'}
const filled = value => !!(value.picks.length || value.text.trim())
const show = id => $(id).scrollIntoView({block:'start'})
let input = blank(), plan, query='', limit=10, editing=false, toastTimer
const history = []

function toast(message) {
  clearTimeout(toastTimer)
  $('#toast').textContent = message
  $('#toast').hidden=false
  toastTimer = setTimeout(()=>$('#toast').hidden=true,3200)
}

function commit(next, message) {
  if (input.text===next.text && JSON.stringify(input.picks)===JSON.stringify(next.picks)) return
  history.push(input)
  if (history.length>60) history.shift()
  editing=false
  input=next
  render()
  if (message) toast(message)
}

function priorityButtons(g,m,priority,impact) {
  if (!impact) return '<p>已达 24 项，请先移除一项。</p>'
  return `<div class="priorities" role="group" aria-label="${esc(m.label)} 的取舍">${
    Object.entries(labels).map(([key,label])=>{
      const choice=impact.choices[key]
      const text=`<span>${icon(priorities[key])}${label}</span><small>${esc(choice.preview)}</small>`
      return btn('pick',text,'',ids(g,m)+` data-priority="${key}" data-effect="${choice.code}" aria-pressed="${priority===key}"`)
    }).join('')
  }</div>`
}

const badge = effect => `<span class="flag ${effect.tone}" data-effect="${effect.code}">${effect.label}</span>`
const clue = effect => effect.hint?`<small class="clue">${esc(effect.hint)}</small>`:''
function changesSummary() {
  const comparison=overall(input,plan)
  if (!comparison) return ''
  const diffs=comparison.changes
  return `<div class="overall"><b>${comparison.label} → 原话和参考</b><span>${esc(diffs.length?describe(diffs):'玩法和试玩参数不变')}</span></div>`
}

function entry(g,{pick,moment:m,reason,effect,scope:use}) {
  return `<div class="entry" ${ids(g,m)}>
    <div class="between"><span class="kind">${esc(use.label)}</span>${badge(effect)}</div>
    <h4>${esc(m.label)}</h4>
    <div class="effect">${icon('next')}${esc(effect.detail)}</div>
    ${clue(effect)}
    ${use.detail && use.detail!==effect.detail?'<small class="boundary">'+esc(use.detail)+'</small>':''}
    ${priorityButtons(g,m,pick.priority,effect)}
    <div class="between details-row"><details><summary>提取说明</summary>
      <p>${esc(explanation(g,m))}</p>${reason?'<p>'+esc(reason)+'</p>':''}</details>
      ${btn('drop','移除','small-link',ids(g,m)+` aria-label="预览移除${esc(m.label)}"`)}
    </div>
    ${effect.code==='conflict' ? '<p class="danger">'+esc(reason)+'</p>' : ''}
  </div>`
}

function book({game:g,entries},i) {
  const diff=without(input,g.id)
  return `<article>
    <div class="cap cap${i}">
      <div class="between"><span class="no">${number(i)} <b>/</b> ${esc(g.year||'—')}</span>${btn('more',icon('plus')+'再选时刻','small-link',ids(g))}</div>
      <h3>${esc(g.title)}</h3><p>${esc(g.en || g.genre)}</p>
    </div>
    ${entries.map(row=>entry(g,row)).join('')}
    ${btn('drop',`<span><b>移除整款会怎样</b><span>${esc(diff.changes.join('，'))}</span>${diff.edits.map(e=>'<span class="edit-limit">'+esc(editNotice(e))+'</span>').join('')}</span>${icon('compare')}`,'impact',ids(g))}
  </article>`
}

function vacancy(i) {
  return btn('search',`<span class="no">${number(i)}</span><span class="add">${icon('plus')}</span>添加第${['一','二','三'][i]}款参考`,'vacancy')
}

function flag(p) {
  return `<span class="flag ${isSplit(p)?'warn':!p.playable?'bad':needsReview(p)?'warn':'ok'}">${readiness(p)}</span>`
}

function deckFacts(p) {
  const values=settings(p)
  const facts=['配色','投递目标','风阻','失误后'].map(key=>values[key])
  const requirements=restrictions(p)
  return `<div class="deck-facts">
    <b>${esc(facts.join(' · '))}</b>
    <p>首站风力需求 · 近岸 ${values.首站近岸风力} / 跨岭 ${values.首站跨岭风力}　全程至少赚 ${values.金币目标} 金币</p>
    ${requirements.length?`<small>${esc(requirements.join(' · '))}</small>`:''}
  </div>`
}

function choiceCards(p) {
  return `<div class="paths">${p.branches.map(({key,retryChange,plan:branch})=>`
    <section data-path="${key}"><b>${key==='deck'?'组牌送货':'航道竞速'}</b> ${flag(branch)}
      <p>${esc(branch.summary || '请先调整以下要求。')}</p>
      ${retryChange?'<strong>选航道需另行确认改为两次重试。</strong>':''}
      ${[...branch.conflicts,...branch.gaps].map(x=>'<p class="danger">'+esc(x)+'</p>').join('')}
    </section>`).join('')}</div>`
}

function overview(p) {
  return `<div class="overview"><h3>${esc(p.title)}${isDeck(p)?' · 组牌送货':''} ${flag(p)}</h3>
    ${isDeck(p) && p.playable ? deckFacts(p) : `<p>${esc(p.summary||'请先处理未满足的要求，再核对试玩。')}</p>`}
    ${isSplit(p)?choiceCards(p):''}</div>`
}

function available(g,m) {
  const card=catalogAction(g,m,isDeck(plan))
  if (card!==undefined) return card
  return m.tag==='unsupported'?null:mapping(m)
}

function explanation(g,m) {
  const card=catalogAction(g,m,isDeck(plan))
  if (card) return '组牌送货 · '+card+'。'
  return card===null?'组牌送货暂不支持这个时刻。':m.description
}

function report(p, includeApplied=true) {
  return Object.entries(fields).map(([key,name])=>{
    if (!p[key].length || (!includeApplied && key==='applied')) return ''
    const heading = name+' · '+p[key].length
    return key==='applied'
      ? `<details class="notes"><summary>${heading}</summary>${asList(p[key])}</details>`
      : `<div class="notes ${key}"><strong>${heading}</strong>${asList(p[key])}</div>`
  }).join('')
}

function render() {
  if (idea.value!==input.text) idea.value=input.text
  $('#meter').textContent=input.text.length+' / '+MAX_TEXT
  $('#undo').disabled=!history.length
  const active=filled(input)
  if (input.picks.length || (active && document.activeElement!==idea)) $('#intro').hidden=true
  if (!active && document.activeElement!==idea) $('#intro').hidden=false
  $('#example').hidden=!$('#intro').hidden
  plan=evaluate(input)
  const books=annotate()
  $('#recipe').hidden=!$('#intro').hidden
  $('#recipe').innerHTML=$('#recipe').hidden?'':recipe(books)
  $('#count').textContent=books.length+' / 3 款 · '+input.picks.length+' / '+MAX_PICKS+' 项'
  $('#books').innerHTML=books.map(book).join('')+Array.from({length:3-books.length},(_,i)=>vacancy(books.length+i)).join('')
  $('#dock').hidden=$('#out').hidden=!active
  $('#live').innerHTML=flag(plan)+'<b>'+esc(plan.title)+'</b>'
  $('#out').innerHTML=(capacity(input)?'<p class="danger">'+capacity(input)+'</p>':'')+overview(plan)+changesSummary()+report(plan)+actionChoices()+tradeoffs()+(!canSend(plan) ?
    `<div class="actions">${btn('edit','修改原话','outline')}${btn('reviews','调整参考','outline')}</div>` : '')
  $('#next').innerHTML=(capacity(input)?'调整数量':isSplit(plan)?'到创作室二选一':plan.playable?'核对设计单':'查看取舍')+icon('next')
  $('#dock [data-act=report]').hidden=!plan.playable
}

function modal(title,body,foot='',lead='',summary='') {
  el.innerHTML=`<div class="modal-head">${lead}<h2 id="modal-title">${esc(title)}</h2>${btn('close',icon('close'),'close','aria-label="关闭"')}</div>
    <div class="modal-body">${body}<p id="error" role="alert" hidden></p></div>
    ${summary}${foot?`<div class="modal-foot">${foot}</div>`:''}`
  if (!el.open) el.showModal()
  el.querySelector('input[type=search],button[data-act=close]').focus()
}

function results() {
  const hits=search(query).filter(g=>g.moments.length)
  $('#matches').innerHTML=`<p>找到 ${hits.length} 款有参考时刻的游戏</p>`+
    hits.slice(0,limit).map(g=>{
      const chosen=input.picks.some(p=>p.gameId===g.id)
      const mapped=[...new Set(g.moments.map(m=>available(g,m)).filter(Boolean))]
      return btn('game',`<span><b>${esc(g.title)}</b><small>${esc([g.year,g.en].filter(Boolean).join(' · '))}</small>${mapped.length?'<small class="available">可借用 · '+esc(mapped.join('、'))+'</small>':''}</span>
        <span class="flag ${mapped.length?'ok':'dim'}">${chosen?'已选':mapped.length?'有可选规则':isDeck(plan)?'组牌未支持':'仅设计单'}</span>${icon('next')}`,'hit',ids(g))
    }).join('')+(hits.length>limit?btn('expand','显示更多','outline'):hits.length?'':'<p>可以试试中英文名、系列名或玩法。</p>')
}

function catalogue() {
  modal('从百科挑选参考',`<input type="search" id="query" placeholder="搜游戏、系列或玩法" aria-label="搜索百科" value="${esc(query)}">
    <div id="matches"></div>`)
  results()
}

function moments(g,back) {
  const selected=input.picks.filter(p=>p.gameId===g.id)
  const rows=g.moments.filter(m=>!selected.some(p=>p.momentId===m.id))
    .sort((a,b)=>Number(!!available(g,b))-Number(!!available(g,a)))
  modal(g.title,
    `<p>${rows.length?'先看“想要”的结果。每个按钮下面是选它之后的变化。':'这款作品的时刻都已选中。'}</p>`+
    rows.map(m=>{
      const effect=explain(input,g,m,plan)
      return `<div class="choice" ${ids(g,m)}>
        <div class="between"><small>${roles[m.kind]}</small>${effect?badge(effect):''}</div>
        <h3>${esc(m.label)}</h3>
        ${!m.sourceTag?'<p>'+esc(explanation(g,m))+'</p>':''}
        ${effect?`<div class="effect">${icon('next')}${esc(effect.detail)}</div>`:''}
        ${priorityButtons(g,m,null,effect)}
      </div>`
    }).join(''),'',back?btn('back',icon('back'),'close','aria-label="返回搜索"'):'')
}

const cancel = () => btn('close','取消','outline')
function removal(g,mid) {
  const m=g.moments.find(m=>m.id===mid)
  const diff=without(input,g.id,mid)
  const changes=Object.entries(fields).map(([key,name])=>{
    const both=diff.notes[key]
    const list=(items,prefix)=>items.length?`<b>${prefix}${name}</b>${asList(items)}`:''
    return list(both.removed,'减少的')+list(both.added,'新增的')
  }).join('')
  const before=settings(diff.before), after=settings(diff.after)
  for (const {key,from,to} of differences(diff.before,diff.after)) {
    before[key]=from
    after[key]=to
  }
  const keys=[...new Set([...Object.keys(before),...Object.keys(after)])]
  const table=keys.length?`<table><thead><tr><th>试玩项</th><th>现在</th><th>移除后</th></tr></thead>
    <tbody>${keys.map(k=>`<tr class="${before[k]===after[k]?'':'changed'}"><th>${k}</th><td>${before[k]??'—'}</td><td>${after[k]??'—'}</td></tr>`).join('')}</tbody></table>`:''
  modal('移除后会怎样',`<p>移除《${esc(g.title)}》${m?'的「'+esc(m.label)+'」':'的全部 '+diff.removed+' 项'}，保留原话和其余参考。</p>
    <div id="delta">${esc(diff.changes.join('，'))}</div>${editTable(diff.edits)}${table}
    <h4>移除后的方案</h4>${overview(diff.after)}
    ${report(diff.after,false)}
    ${changes?`<details class="notes"><summary>逐条对照依据变化</summary>${changes}</details>`:''}`,
    cancel()+btn('remove',m?'确认移除这一项':'确认移除整款','primary',ids(g,m)))
}

function confirmationStrip(books) {
  const summary=confirmation(input,plan,books.flatMap(b=>b.entries))
  if (!summary) return ''
  const {counts,other,pace}=summary
  const names={enabled:'开启玩法',changed:'改变参数',default:'与默认一致',design:'仅供设计',
    shared:'已有相同依据',excluded:'已排除',miss:'未采用'}
  const items=Object.entries(counts).map(([key,n])=>
    `<span data-count="${key}">${names[key]} <b>${n}</b> 项</span>`).join('')
  const rest=Object.entries(other).filter(([,n])=>n).map(([key,n])=>`${names[key]} ${n} 项`).join(' · ')
  return `<section class="confirm-impact" aria-label="参考对试玩的影响">
    <div>${items}</div>${rest?`<small>${rest}</small>`:''}${pace?`<strong>${pace}</strong>`:''}
  </section>`
}

function checkout() {
  if (!canSend(plan) || capacity(input)) return show('#out')
  const pending=sessionStorage.getItem(INTAKE)!==null
  const books=annotate()
  const lines=books.map(({game,entries})=>
    `<div class="review"><b>${esc(game.title)}</b>${entries.map(({pick,moment:m,effect,scope:use})=>{
      return btn('jump',`<span><span class="item-title">${use.label} · ${labels[pick.priority]} · ${esc(m.label)} ${badge(effect)}</span>
        <span class="item-change">${esc(effect.detail)}</span>${use.detail && use.detail!==effect.detail?'<small class="boundary">'+esc(use.detail)+'</small>':''}${clue(effect)}</span>${icon('next')}`,
        'review-item',ids(game,m)+` aria-label="返回调整${esc(m.label)}"`)
    }).join('')}</div>`).join('')
  modal(isSplit(plan)?'到创作室再选玩法':'带到工作台前，请核对',overview(plan)+changesSummary()+revisionLink()+
    `<div class="review"><b>我的原话</b><p>${esc(input.text||'未填写')}</p></div>${lines}
    ${report(plan,false)}
    <p>仅传递原话和参考选择。本页不改工作台旧稿，也不会自动开始试玩。</p>
    ${needsReview(plan)?'<label class="consent"><input type="checkbox" id="accept">我已核对未采用项和待选项，同意按上面的范围先试，保留原要求。</label>':''}
    ${pending?'<label class="consent"><input type="checkbox" id="replace">已有一份待接收的设计单。我确认用这份替换它。</label>':''}`,
    btn('close','返回调整','outline')+btn('send',(isSplit(plan)?'确认带去二选一':'确认带入工作台')+icon('next'),'primary'),'',confirmationStrip(books))
  syncConsent()
}

function syncConsent() {
  const send=$('[data-act=send]')
  if (send) send.disabled=!!el.querySelector('input[type=checkbox]:not(:checked)')
}

function loadSample() {
  el.close()
  commit(sample(),'已加载示例，可随时撤销')
  window.scrollTo(0,0)
}

function handle(button) {
  const {act,g,m,priority}=button.dataset
  switch (act) {
    case 'close': el.close(); break
    case 'sample':
      if (!filled(input)) return loadSample()
      modal('临时换成三款示例？','<p>会替换这一页的原话和选择。可以点撤销回到现在的对照，来源设计单不变。</p>',
        cancel()+btn('load','加载示例','primary'))
      break
    case 'load': loadSample(); break
    case 'undo':
      if (history.length) {
        editing=false
        input=history.pop()
        render()
        toast('已撤销上一次修改')
      }
      break
    case 'search': query=''; limit=10; catalogue(); break
    case 'expand': limit+=15; results(); break
    case 'game': moments(findGame(g),true); break
    case 'back': catalogue(); break
    case 'more': moments(findGame(g),false); break
    case 'pick': {
      const next=adjust(input,g,m,priority)
      const added=el.open
      if (added) el.close()
      commit(next)
      const current=[...document.querySelectorAll('#books [data-act=pick]')].find(b=>b.dataset.m===m && b.dataset.g===g && b.dataset.priority===priority)
      if (current) {
        current.focus({preventScroll:true})
        if (added) current.closest('.entry').scrollIntoView({block:'center'})
      }
      break
    }
    case 'revision': showRevision(el.open); break
    case 'review-again': checkout(); break
    case 'test-value': testValue(button); break
    case 'focus-source':
    case 'jump': {
      if (el.open) el.close()
      const card=[...document.querySelectorAll('.entry')].find(b=>b.dataset.g===g&&b.dataset.m===m)
      card?.scrollIntoView({block:'center'})
      card?.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
      break
    }
    case 'drop': removal(findGame(g),m); break
    case 'consider': consider(g,m,priority); break
    case 'first': addAction(button.dataset.key,false); break
    case 'append': addAction(button.dataset.key,true); break
    case 'apply':
      el.close()
      commit(adjust(input,g,m,priority),'只改了这一项，可撤销')
      show('#out')
      break
    case 'remove': {
      const next=without(input,g,m).next
      el.close()
      commit(next,'已移除，可撤销')
      break
    }
    case 'edit': idea.focus(); show('.intent'); break
    case 'reviews': show('.heading'); break
    case 'report': show('#out'); break
    case 'next': checkout(); break
    case 'send': {
      const destination=transfer(input,sessionStorage,{
        confirmed:true,accepted:$('#accept')?.checked,replace:$('#replace')?.checked
      })
      location.assign(destination)
      break
    }
  }
}

function feedback(error) {
  const panel=el.open?$('#error'):$('#notice')
  panel.textContent=error instanceof DOMException?'浏览器无法读写本次会话。请允许会话存储后重试，当前选择仍在此页。':error.message
  panel.hidden=false
  panel.scrollIntoView({block:'nearest'})
}

document.querySelectorAll('[data-icon]').forEach(span=>span.innerHTML=icon(span.dataset.icon))
try { input=pull(sessionStorage) }
catch { $('#notice').hidden=false; $('#notice').textContent='没有完整读到传入的设计单。来源未改动，可返回工作台核对，或在这里重新选择。' }
document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-act]')
  if (!button || button.disabled) return
  try { handle(button) } catch (error) { feedback(error) }
})
el.addEventListener('input',e=>{
  if (e.target.id==='query') { query=e.target.value; limit=10; results() }
  if (e.target.type==='checkbox') syncConsent()
})
idea.maxLength=MAX_TEXT
idea.addEventListener('input',()=>{
  if (!editing) {
    history.push(input)
    if (history.length>60) history.shift()
    editing=true
  }
  input={text:idea.value,picks:input.picks}
  render()
})
idea.addEventListener('blur',()=>editing=false)
idea.disabled=false
document.querySelectorAll('#intro button').forEach(button=>button.disabled=false)
render()


// The author can compare a few individual edits before applying anything.
function tradeoffs() {
  const items=alternatives(input,plan)
  if (!items.length) return ''
  return `<details class="notes options" ${plan.playable?'':'open'}>
    <summary>试着只改一项 · ${items.length} 种改法</summary>
    <p>每种改法都从当前设计单单独计算。点开先看结果，再决定是否修改。</p>
    ${items.map(({game,moment,priority,mode,result})=>{
      const choice=mode?'从“'+labels[priority]+'”改为“'+labels[mode]+'”':'移除这一项'
      return btn(mode?'consider':'drop',
        `<span><small>${esc(game.title)} · ${esc(moment.label)}</small><b>${choice}</b></span>
          ${flag(result)}${icon('next')}`,'hit',ids(game,moment)+(mode?' data-priority="'+mode+'"':''))
    }).join('')}
  </details>`
}

function consider(g,m,priority) {
  const row=alternatives(input,plan).find(o=>o.game.id===g && o.moment.id===m && o.mode===priority)
  if (!row) return
  modal('如果只改这一项',
    `<p>《${esc(row.game.title)}》 · ${esc(row.moment.label)}</p>
      <div id="delta">${labels[row.priority]} → ${labels[row.mode]}</div>
      ${overview(row.result)}${report(row.result)}
      <p>原话和其他参考不变。确认修改后，仍需单独核对才能交给工作台。</p>`,
      cancel()+btn('apply','确认改为'+labels[row.mode],'primary',ids(row.game,row.moment)+' data-priority="'+priority+'"'))
}

function actionChoices() {
  const items=firstActions(input,plan)
  if (!items.length) return ''
  return `<div class="notes first">
    <strong>给这一局选个动作</strong>
    <p>选择一个动作预览。确认后才会补到原话末尾。</p>
    <div class="actions">${items.map(({key,phrase})=>btn('first',icon('plus')+esc(phrase),'outline','data-key="'+key+'"')).join('')}</div>
  </div>`
}

function addAction(key,confirmed) {
  const option=firstActions(input,plan).find(x=>x.key===key)
  if (!option) return
  if (confirmed) {
    el.close()
    commit(option.next,'已补充动作，可撤销')
    show('#out')
    return
  }
  modal('把这个动作补到原话末尾？',
    `<div class="review"><b>修改后的原话</b><p>${esc(option.next.text)}</p></div>
    ${overview(option.result)}${report(option.result)}`,
    cancel()+btn('append','确认补充','primary','data-key="'+key+'"'))
}

function annotate() {
  return inspect(input,plan).map(({game,entries})=>({
    game,entries:entries.map(row=>{
      const effect=explain(input,game,row.moment,plan)
      return {...row,game,effect,scope:scope(plan,row,effect)}
    })
  }))
}

function recipe(books) {
  const rows=orderSources(books.flatMap(book=>book.entries))
  const line=({game,moment,scope:use,effect})=>btn('focus-source',
    `<span class="source-role">${use.label}</span><span class="source-data"><b>${esc(game.title)}</b><span>${esc(use.summary)}</span></span>${icon('next')}`,
    'source-line',ids(game,moment)+` data-kind="${use.kind}" data-state="${effect.code}"`)
  return `<div class="between"><h1 id="recipe-title">${plan.playable?esc(plan.title)+(books.length?' · 首版参考来源':' · 首版'):esc(plan.title)}</h1>
    ${plan.playable?btn('revision',icon('compare')+'预演改版','text'):flag(plan)}</div>
    ${rows.length?`<div class="source-list">${rows.slice(0,3).map(line).join('')}</div>`:''}
    ${rows.length>3?`<details><summary>还有 ${rows.length-3} 项参考</summary><div class="source-list">${rows.slice(3).map(line).join('')}</div></details>`:''}`
}

function editTable(edits) {
  if (!edits.length) return ''
  return `<div class="edit-table"><h4>改版时可选的范围</h4>
    ${edits.map(row=>`<p>${esc(editNotice(row))}</p>`).join('')}
    <table><thead><tr><th>改版项</th><th>现在可选</th><th>移除后可选</th></tr></thead>
      <tbody>${edits.map(row=>`<tr><th>${esc(row.name)}</th><td>${esc(row.previous.join('、'))}</td><td>${esc(row.future.join('、'))}</td></tr>`).join('')}</tbody>
    </table></div>`
}

function revisionLink() {
  if (!plan.playable) return ''
  const denied=editOptions(input,plan).flatMap(({name,choices})=>{
    const allowed=choices.filter(c=>!c.reason)
    const denied=choices.filter(c=>c.reason)
    if (!denied.length) return []
    return [allowed.length===1?name+'只能选'+allowed[0].label:name+'不能选 '+denied.map(c=>c.label).join('、')]
  })
  return `<div class="revision-link">${btn('revision',icon('compare')+'预演改版','text')}
    <small>${esc(denied.length?denied.join('。'):'可对比配色、目标和规则的变化。')}</small></div>`
}

function showRevision(fromReview) {
  if (!plan.playable) return
  const controls=editOptions(input,plan).map(({name,field,choices})=>{
    const reasons=[...new Set(choices.map(c=>c.reason).filter(Boolean))]
    return `<fieldset><legend>${esc(name)}</legend>
      <div>${choices.map((c,i)=>btn('test-value',esc(c.label),'',
        `data-field="${field}" data-i="${i}" data-current="${c.active}" aria-pressed="${c.active}" ${c.reason?'disabled':''}`)).join('')}</div>
      ${reasons.length?`<small>${esc(reasons.join('。'))}</small>`:''}
    </fieldset>`
  }).join('')
  modal('预演一次改动',
    `<p>每次和首版比较一项。这里只做预演，实际改动在创作室的试玩中应用。</p>
      <div id="revision-options">${controls}</div>
      <div id="revision-delta" role="status">选择另一个值，查看它和首版的差异。</div>`,
    fromReview?btn('review-again','返回核对','primary'):btn('close','返回对照','primary'))
}

function testValue(button) {
  const {field,i}=button.dataset
  const choice=editOptions(input,plan).find(item=>item.field===field).choices[i]
  const after=previewEdit(input,plan,field,choice.value)
  el.querySelectorAll('[data-act=test-value]').forEach(b=>{
    b.setAttribute('aria-pressed',String(b.dataset.field===field ? b===button : b.dataset.current==='true'))
  })
  const diff=differences(plan,after)
  const note={
    palette:'只换配色，场景和角色不变。',
    pace:{route:'只改变过环时间，按整段同速计算。',grid:'只调整步数预算，没有倒计时。',garden:'只调整每单倒计时。',deck:'只改变所需风力，不给出牌计时。'}[plan.engine]
  }[field]
  $('#revision-delta').innerHTML=diff.length
    ? `<b>${esc(describe(diff))}</b>${note?'<p>'+esc(note)+'</p>':''}`
    :'已回到当前设置。'
}
