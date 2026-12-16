export function renderShifts(engine,artwork,twoShifts,css){
  const shop=twoShifts(engine),art=artwork()
  let draft=0
  const $=q=>document.querySelector(q)
  const fill=(q,s)=>{$(q).innerHTML=s}
  const stamp=(id,box)=>`<svg aria-hidden="true" viewBox="${box}"><use href="#${id}"/></svg>`
  const orange=stamp('orange','-22 -26 44 45')
  const coin=`<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" stroke="#b98121" stroke-width="3" fill="#ffda67"/><path d="M20 9L28 20L20 31L12 20Z" fill="#c18121"/></svg>`
  const glass=stamp('glass','-18 -48 38 54')
  const kbd=k=>`<kbd>${k}</kbd>`
  const btn=(id,t,cls='')=>`<button type="button" class="${cls}" data-cmd="${id}">${t}</button>`
  const style=document.createElement('style')
  style.textContent=css
  document.head.append(style)
  $('#fallback')?.remove()
  document.body.insertAdjacentHTML('afterbegin',`<main>
    <header><h1>${orange}回头客</h1>
      <nav>${btn('help','玩法')+btn('restart','重新开局')+btn('log','账本','dark')}</nav></header>
    <div class="grid">
      <article><div class="card view"><div class="scene">${art.base}<div id="stage"></div></div>
        <div id="stats"></div></div><div id="after" role="status" aria-live="polite"></div></article>
      <section class="card panel" id="play"></section>
    </div>
    <dialog aria-labelledby="heading"></dialog></main>`)
  const dialog=$('dialog')
  const priceLabel=price=>price?'每单加 2 币':'原价'
  const tally=s=>s.sold+' 单 · 留 '+s.funds+' 币'
  const transport=delay=>delay===1?'快车 · 1 步到货':'班车 · 2 步到货'
  const pickup=h=>h.pickup===null?'':h.pickup?'自提成功':'自提缺果'
  const misses=s=>s.history.filter(h=>h.pickup===false).map(h=>h.step)
  const gap=s=>[s.goal.orders-s.sold>0?'差 '+(s.goal.orders-s.sold)+' 单':'',
    s.goal.funds-s.funds>0?'差 '+(s.goal.funds-s.funds)+' 币':''].filter(Boolean).join('、')
  const showState=s=>s.status==='won'?'达标':gap(s)
  const dayTag=n=>n===1?'第一天':'第二天'
  const action=k=>({'1':'一号窗','2':'二号窗',a:'小篮',s:'大筐','-':'等一步'})[k]
  const explain=t=>t.why+' 不耗步。'
  function popup(title,body,buttons=btn('close','返回','dark')){
    fill('dialog',`<h2 id="heading">${title}</h2>${body}<footer>${buttons}</footer>`)
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
  }
  function flow(){
    const guests=shop.guests()
    popup('今日客流',`<p>按到店顺序，截止步仍能交。两组各有熟客，没带队的也可能稍后单独来。</p>
      <table><tr><th>窗口</th><th>客人</th><th>在店步数</th><th>用果</th><th>原价</th><th>预算</th></tr>
      ${guests.map(g=>`<tr><td>${g.slot}</td><td>${g.name}</td><td>${g.from===g.due?g.due:g.from+'–'+g.due}</td><td>${g.need}</td><td>${g.base}</td><td>${g.budget}</td></tr>`).join('')}</table>
      <p>另有 3 次自提，分别在第 3、6、9 步末。</p>`)
  }
  function help(){
    popup('两天经营，一次夜间报价',`<ol>
      <li>各开 9 步，不限时。第一天交 5 单、留 16 币，第二天补货只等一步。没达标也能继续，等两步。</li>
      <li>晚上只给老客小满报次日小杯价。3 币她带同学来。5 币超过预算，早班让给候补松糕。C 改一次，N 确认开门。</li>
      <li>每天独立备 2 果、4 币。第二天交够 6 单并留 15 币就赢。早班守预订价，不预收钱，要手动出餐。</li>
      <li>点 1 或 2 号窗口出餐。A 小篮、S 大筐预付订货，W 等一步，Z 撤回。只有一辆车，最多存 6 果。灰色项可点看原因。</li>
      <li>每三步可调价，Q 原价、E 每单加 2。动手后锁价。价高客人就走，点「不买」也会耗一步。第二天从第 4 步起能调价。</li>
      <li>第 3、6、9 步操作后，自动用 1 果换 3 币和一单。没果就漏单。</li></ol>`)
  }
  function ledger(s,title){
    return `<h3>${title} · ${tally(s)}</h3><table><tr><th>步</th><th>操作</th><th>离店</th><th>自提</th><th>余果</th><th>余额</th></tr>
      ${s.history.map(h=>`<tr><td>${h.step}</td><td>${h.action}</td><td>${[h.missed&&h.missed+'超时',h.refused&&h.refused+'嫌贵'].filter(Boolean).join('、')||'—'}</td><td>${h.pickup===null?'—':h.pickup?'已取':'缺果'}</td><td>${h.fruit}</td><td>${h.funds}</td></tr>`).join('')}</table>`
  }
  function log(){
    const {s,day,yesterday,original,quote,revised}=shop.view()
    const night=quote?`<p>夜间给小满报 ${original} 币${revised?'，改报 '+quote+' 币':''}。</p>`:''
    popup('两日账本',`<p>余果按步末记，到货在下一步开始。</p>${ledger(s,dayTag(day))+night+(yesterday?ledger(yesterday,'第一天'):'')}`)
  }
  function evening(){
    return `<b class="badge">第一天 · 收摊前</b><h2>明早，谁带队回来？</h2>
      <p>二号窗只接一组。小满来问小杯价，预算 <b>3 币</b>。她不订，就由候补松糕带队。</p>
      <div class="offers">${btn('q',kbd('Q')+'<span><b>小杯报 3 币</b><small>小满带同学来 · 多是小单</small></span><i>›</i>','tea')}
      ${btn('e',kbd('E')+'<span><b>小杯报 5 币</b><small>小满不订 · 松糕带游客来</small></span><i>›</i>','sun')}</div>
      <p class="aside">今晚只预订。明天用 2 果、4 币开张，交够 6 单并留 15 币。</p>`
  }
  function review({booking:b,revised}){
    const g=b.lead
    return `<b class="badge">今晚报了 ${b.price} 币</b><h2>${b.accepted?'小满订下早班':'小满嫌贵，松糕补位'}</h2>
      <div class="booked">${art.portrait(g.face)}<span><b>${g.name} · ${g.dish}</b><small>${g.need} 果卖 ${g.base} 币 · 第 ${g.due} 步截止</small></span></div>
      <p>${b.accepted?'明早小满带同学，全天共 8 位客人。松糕第 3 步单独来。':'松糕另订鲜榨汁，全天共 6 位客人。小满第 6 步单独来。'}二号窗要亲自出餐。</p>
      <div class="again">${btn('advance','继续 · 开第二天 '+kbd('N'),'dark')}
        ${revised?'<small>已改过一次，以当前预订为准。</small>':btn('change',kbd('C')+'改报 '+(8-b.price)+' 币 · 仅一次','edit')}</div>`
  }
  function lastMove(h){
    const news=[h.info]
    if(h.refused)news.push(h.refused+'嫌贵离开')
    if(h.missed)news.push(h.missed+'等到超时')
    if(h.pickup!==null)news.push(h.pickup?'自提 +3 币':'自提缺货，漏一单')
    if(h.arrival)news.push('到货 '+h.arrival+' 果')
    return news.join(' · ')
  }
  function gamePanel(s,day){
    const n=s.step,round=Math.ceil(n/3),pickup=round*3
    const slot=(g,i)=>{
      const key=String(i+1)
      if(!g?.ready)return `<div class="empty">${kbd(key)}${g?'第 '+g.from+' 步 · '+g.name+'来买，需 '+g.need+' 果':'本窗已收摊'}</div>`
      const short=s.reasons[key]
      return btn(key,kbd(key)+art.portrait(g.face)+
        `<span><b>${g.name} · ${g.need} 果</b><small>${g.due===n?'本步截止':'第 '+g.due+' 步截止'}</small></span>
        <span><b>报价 ${g.pay} 币</b><small>预算 ${g.budget} 币</small></span>
        <em>${g.refuses?'不买':short?'差 '+(g.need-s.fruit)+' 果':'出餐'}</em>`,
        'diner '+(g.refuses?'over':short?'short':g.due===n?'last':''))
    }
    const change=s.canPrice?`<div class="line price"><strong>换价机会</strong>${btn('q',kbd('Q')+'原价',draft===0?'dark':'')+btn('e',kbd('E')+'加 2 币',draft===2?'dark':'')}</div>`:
      `<div class="line price"><b>本轮 · ${day===2&&n<=3?'预订原价':priceLabel(s.markup)}</b><small>${round===3?'已锁价':'第 '+(pickup+1)+' 步可再改价'}</small></div>`
    const van=s.van?'第 '+s.van.due+' 步到 '+s.van.amount+' 果':n+s.delay<=9?'现在订，第 '+(n+s.delay)+' 步可用':'新货赶不上打烊'
    const top=`<div class="line"><b class="badge">${day===1?'争取快车':'今日目标'}</b><strong>${s.goal.orders} 单 · 留 ${s.goal.funds} 币</strong></div>`
    return top+change+`<div class="windows">${s.counters.map(slot).join('')}</div>
      <div class="take ${n===pickup?'now':''}">${n===pickup?'本步':'第 '+pickup+' 步'}末自提 · 留 1 果收 3 币</div>
      <div class="line dispatch"><b>预付备货</b><span>${van}</span></div>
      <div class="supplies">${Object.entries(s.supplies).map(([k,b])=>btn(k,kbd(k.toUpperCase())+`<span>${b.name} +${b.amount} 果<small>付 ${b.price} 币</small></span>`,s.reasons[k]?'short':'sun')).join('')}
      ${btn('-',kbd('W')+'等一步')}</div>
      <div class="foot">${btn('flow','客流')+btn('undo','撤回')+(day===1?btn('tips','两天怎么玩','strong'):btn('contrast','换价对照','strong'))}</div>`
  }
  function closeReason(blocked){
    return '换价后第 '+blocked.step+' 步无法照做「'+action(blocked.key)+'」。'+blocked.reason
  }
  function compare(){
    const result=shop.compare()
    if(!result)return
    const {pairs,blocked,instead,alternate}=result
    const s=shop.view()
    const show=h=>`${h.action}<small>余 ${h.fruit} 果 · ${h.funds} 币${h.pickup===null?'':' · '+pickup(h)}</small>`
    popup('昨晚换个价，会怎样？',`<p>只换夜价，仍用同一班车、同样的操作和调价时点。窗口里的客人会变。</p>
      <table class="pair"><tr><th>步</th><th>你报 ${s.quote} · ${s.booking.lead.name}带队</th><th>若报 ${instead.price} · ${instead.lead.name}带队</th></tr>
      ${pairs.map(({actual:a,alternate:b})=>`<tr class="${a.pickup!==b.pickup?'flip':''}"><td>${a.step}</td><td>${show(a)}</td><td>${show(b)}</td></tr>`).join('')}</table>
      <p>${!pairs.length&&!blocked?'你还没出餐。二号窗会从'+s.booking.lead.need+' 果换成 '+instead.lead.need+' 果。':
        blocked?closeReason(blocked):'本局 '+tally(s.s)+'，改后 '+tally(alternate)+'。'}</p>
      <small>按每步结束计数，新货在下一步开始送到。试算不改本局。</small>`)
  }
  function follow(v){
    const {s,booking:b,other}=v
    const t=s.history.at(-1)
    if(!t)return `<b>昨晚报 ${v.quote} 币，${b.lead.name}带队</b>
      <p>二号窗用 ${b.lead.need} 果卖 ${b.lead.base} 币。若改报 ${other.price} 币，${other.lead.name}来买，需 ${other.lead.need} 果。${transport(s.delay)}。</p>`
    const r=shop.compare()
    if(r.blocked)return `<b>${lastMove(t)}</b><p>${closeReason(r.blocked)}</p>`
    const x=r.pairs.at(-1).alternate
    return `<b>${lastMove(t)}</b><p>若昨晚报 ${other.price} 币 → ${x.action}${x.pickup===null?'':' · '+pickup(x)}，步末余 ${x.fruit} 果、${x.funds} 币。</p>`
  }
  function conclusion({s,quote,booking:b}){
    const {blocked,alternate:alt,instead}=shop.compare()
    const note=x=>misses(x).length?'第 '+misses(x).join('、')+' 步自提缺果。':'三次自提都交了。'
    const altNote=blocked?closeReason(blocked):`${tally(alt)}，${showState(alt)}。${note(alt)}`
    return `<b class="badge">第二天 · ${b.lead.name}带队</b><h2>${s.status==='won'?'收摊，目标达成！':'打烊了，'+gap(s)}</h2>
      <p>昨晚报 ${quote} 币，${tally(s)}。${note(s)}</p>
      <div class="counter"><b>若报 ${instead.price} 币 · ${instead.lead.name}带队</b><p>${altNote}</p>${btn('contrast','查看逐步对照 ›','strong')}</div>
      <div class="again">${btn('retry','原预订再试第二天','dark')+btn('undo','撤回一步')+btn('reset','重开两天')}</div>`
  }
  function difference(){
    const pair=shop.compare().pairs.findLast(({actual:a,alternate:b})=>a.paid&&b.paid&&a.paid!==b.paid)
    if(!pair)return ''
    const describe=h=>h.buyer+'用 '+(h.fruitBefore-h.fruit-Number(h.pickup===true))+' 果付 '+h.paid+' 币'
    return '<p>第 '+pair.actual.step+' 步同点'+action(pair.actual.key)+'，本局'+describe(pair.actual)+'。换价后'+describe(pair.alternate)+'。</p>'
  }
  function paint(note=''){
    const v=shop.view(draft),{s,day,phase}=v,night=phase==='evening'||phase==='review',done=phase==='closed'
    $('main').className=night?'night begin':done?'done':'active'
    const label=night?'第一天 · 晚间预订':done?'第二天 · 收摊':dayTag(day)+' · 第 '+s.step+' / 9 步'
    fill('#stage',label)
    const scene=night?{...s,counters:v.tonight.filter(g=>!v.booking||g.name===v.booking.lead.name).map(g=>({...g,ready:true}))}:s
    fill('#actors',art.actors(scene))
    fill('#stats',[[orange,'现有橘子',s.fruit,6],[coin,'周转金',s.funds,s.goal.funds],[glass,'准时交付',s.sold,s.goal.orders]]
      .map(([ico,t,num,max])=>`<div>${ico}<span>${t}<strong><b>${num}</b> / ${max}</strong></span></div>`).join(''))
    const last=s.history.at(-1)
    let info
    if(night){
      info=`<b>${s.status==='won'?'达标，明天开快车':'未达标，仍可按班车继续'} · ${s.status==='won'?'1':'2'} 步到货</b>
        <p>${v.tonight.map(g=>g.name+'今天'+g.today).join('，')}。</p>`
    }else if(done){
      info=`<b>前一天 · ${tally(v.yesterday)}</b><p>${v.original===v.quote?'':'从 '+v.original+' 币改到 '+v.quote+' 币。'}${transport(s.delay)}，${v.booking.group}共 ${v.booking.visitors} 位客人。</p>${difference()}`
    }else if(day===1){
      info=last?`<b>第 ${last.step} 步 · ${lastMove(last)}</b><p>${s.step===9?'下一步是晚间预订。':'今天达标，明天补货只等 1 步。'}</p>`:
        '<b>今天达标，明天补货从 2 步缩到 1 步。</b><p>点一位客人出餐，或先订货。收摊前给小满报价，决定明早谁带队回来。</p>'
    }else info=follow(v)
    fill('#after',`<div class="last-action">${note?'<b class="warning">'+note+'</b>':info}</div>`)
    fill('#play',night?(v.booking?review(v):evening(v)):done?conclusion(v):gamePanel(s,day))
  }
  function key(k){
    if(dialog.open){
      dialog.close()
      if(k!=='confirm')return
      k='reset'
    }
    const {phase,s}=shop.view()
    if(k==='help'||k==='tips')return help()
    if(k==='flow')return flow()
    if(k==='contrast')return compare()
    if(k==='log')return log()
    if(k==='restart')return popup('从第一天重新开局？','<p>会清空两天账本、订价和快车资格。</p>',btn('close','继续当前局')+btn('confirm','重开两天','dark'))
    if(k==='reset'){shop.reset();draft=0;paint();return}
    if(k==='retry'&&shop.retry()){draft=0;paint();return}
    if(k==='undo'&&shop.undo()){draft=shop.view().s.markup;paint();return}
    if(phase==='evening'){
      if(k==='e'||k==='q'){shop.decide(k==='e'?5:3);paint()}
      return
    }
    if(phase==='review'){
      if(k==='change'&&shop.change())paint()
      if(k==='advance'&&shop.advance()){draft=0;paint()}
      return
    }
    if(phase==='closed')return
    if(k==='q'||k==='e'){
      if(!s.canPrice)return paint('本轮已锁价。第 4、7 步行动前可调价。')
      draft=k==='e'?2:0
      return paint('选了'+priceLabel(draft)+'，开始行动后锁价三步。')
    }
    if(k==='undo')return paint('本日还没有操作可以撤回。')
    if(!['1','2','a','s','-'].includes(k))return
    const r=shop.act(k,draft)
    paint(r.ok?'':explain(r))
  }
  $('main').addEventListener('click',e=>{
    const b=e.target.closest('button[data-cmd]')
    if(b)key(b.dataset.cmd)
  })
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||dialog.open)return
    const k=e.key.toLowerCase()
    if(['1','2','a','s','q','e','w','z','n','c'].includes(k)){
      e.preventDefault()
      key(({w:'-',z:'undo',n:'advance',c:'change'})[k]||k)
    }
  })
  paint()
}
