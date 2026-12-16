export function renderDay(initial,parts,css){
  const [,engine,artwork,decisionDay,single]=parts
  const {start,spec,other}=decisionDay(engine)
  let goal=initial,day=goal?start(goal):null,draft=0,rewind=0
  const art=artwork(),guests=spec('volume').guests
  const $=q=>document.querySelector(q)
  const fill=(q,s)=>{$(q).innerHTML=s}
  const stamp=(id,box)=>`<svg aria-hidden="true" viewBox="${box}"><use href="#${id}"/></svg>`
  const orange=stamp('orange','-22 -26 44 45')
  const coin=`<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" stroke="#b98121" stroke-width="3" fill="#ffda67"/><path d="M20 9L28 20L20 31L12 20Z" fill="#c18121"/></svg>`
  const glass=stamp('glass','-18 -48 38 54')
  const kbd=k=>`<kbd>${k}</kbd>`
  const btn=(id,t,cls='')=>`<button type="button" class="${cls}" data-cmd="${id}">${t}</button>`
  const need=g=>`${g.orders} 单 · 留 ${g.funds} 币`
  const rate=p=>p?'加 2 币':'原价'
  const priceName=p=>p?'加价':'原价'
  const style=document.createElement('style')
  style.textContent=css;document.head.append(style)
  $('#fallback')?.remove()
  document.body.insertAdjacentHTML('afterbegin',`<main>
    <header><h1>${orange}橘子山果铺</h1><nav>${btn('help','玩法')}<span id="tools"></span>${btn('save','导出','dark')}</nav></header>
    <div class="grid">
      <article><div class="card view"><div class="scene">${art.base}<div id="stage"></div></div>
        <div id="stats"></div></div><div id="after"></div></article>
      <section class="card panel" id="play"></section>
    </div>
    <div id="note" role="status" aria-live="polite"></div>
    <dialog aria-labelledby="heading"></dialog></main>`)
  const dialog=$('dialog')
  const say=t=>{$('#note').textContent=t}
  function popup(title,body,buttons=btn('close','返回','dark')){
    fill('dialog',`<h2 id="heading">${title}</h2>${body}<footer>${buttons}</footer>`)
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
  }
  const flow=()=>popup('今日客流',`<p>原价按份量定，加价时每单多 2 币。超预算的客人当步离开。</p>
    <table><tr><th>窗口</th><th>客人</th><th>在店步数</th><th>用果</th><th>原价</th><th>预算</th></tr>
    ${guests.map(g=>`<tr><td>${g.slot}</td><td>${g.name}</td><td>${g.from===g.due?g.due:g.from+'–'+g.due}</td><td>${g.need}</td><td>${g.base}</td><td>${g.budget}</td></tr>`).join('')}</table>
    <p>自提另算。第 3、6、9 步末，余下 1 果就能多交 1 单，收 3 币。</p>`)
  function help(){
    popup('九步打烊',`<ol>
      <li>挑一个目标。先给团子报价，Q 报 3 币，E 报 5 币。不买也用掉第 1 步。两种目标只改达标条件。</li>
      <li>第 4、7 步行动前能再用 Q 选原价、E 选每单加 2 币。沿用上轮也行。报价超过预算，客人当步离开。其他客人等到截止步结束。</li>
      <li>每步点一位客人出餐（1、2），或预付订小篮（A）、大筐（S），或等一步（W）。每次一车，两步后可用，最多存 6 果。</li>
      <li>第 3、6、9 步操作后，有余货就自动卖 1 果收 3 币，记一单。缺货就错过。</li>
      <li>Z 撤回一步。「找补救」只给提示，需要退回时由你确认。导出只带目标，朋友从第一步开始。</li></ol>`)
  }
  function openers(){
    return `<div class="duo">${guests.slice(0,2).map(g=>`<div>${art.portrait(g.face)}<span><b>${g.name} · ${g.need} 果</b><small>预算 ${g.budget} 币 · 第 ${g.due} 步截止</small></span></div>`).join('')}</div>`
  }
  function comparison(){
    const {here,there}=day.compare()
    const row=(r,current)=>`<div class="case ${current?'mine':''}"><div><b>${current?'你报':'若报'} ${r.quote} 币</b><span>${r.paid?'团子买了':'团子没买'}</span></div>
      <div><b>${r.fruit} 果 · ${r.funds} 币</b><span>${r.crate?'够订大筐':'大筐差 1 币'}</span></div>
      <div><b>松糕 ${r.bearPrice} 币</b><span>${r.sale?'可以出餐':'还差 1 果'}</span></div></div>`
    return `<section class="compare"><h3>换个开价，第二步能做什么？</h3>${row(here,true)+row(there,false)}</section>`
  }
  function goalPick(){
    return `<small class="badge">九步午市</small><h2>今天先顾哪头？</h2>
      <p>都是 2 果、4 币开张，客人也一样。<br>先选打烊目标，再亲自给团子报价。</p>
      <div class="goals">${['capital','volume'].map((id,i)=>{
        const g=spec(id)
        return btn(id,(i?glass:coin)+`<span><b>${g.title}</b><em>${i?'初次推荐':'进阶'}</em><small>${i?'至少交 6 单，留 15 币':'至少留 24 币，交 5 单'}</small></span><i>›</i>`,i?'tea':'sun')
      }).join('')}</div>
      <div class="foot">${btn('flow','看今天的客人 ›')}<small>单人 · 不限思考时间</small></div>`
  }
  function goalLine(s){
    return `<div class="line"><b class="badge">${spec(goal).title}</b><strong>${need(s.goal)}</strong></div>`
  }
  function quote(s){
    return goalLine(s)+`<h2>第一杯，给团子报多少？</h2>
      <p>团子只有 <b>3 币</b>，这步就走。松糕预算 <b>7 币</b>，要两颗果。头三步共用一档价格。</p>
      <div class="offers">${btn('q',kbd('Q')+'<span><b>报 3 币</b><small>团子买一杯，用 1 果</small></span><i>›</i>','tea')}
      ${btn('e',kbd('E')+'<span><b>报 5 币</b><small>团子不买，留 2 果给松糕</small></span><i>›</i>','sun')}</div>
      <div class="foot">${btn('flow','看客流 ›')}<small>报价就用掉第 1 步</small></div>`
  }
  function lastMove(h){
    const news=[h.info]
    if(h.refused)news.push(h.refused+'嫌贵离开')
    if(h.missed)news.push(h.missed+'等到超时')
    if(h.pickup!==null)news.push(h.pickup?'自提 +3 币':'自提缺货，漏一单')
    if(h.arrival)news.push('到货 '+h.arrival+' 果')
    return news.join(' · ')
  }
  function gamePanel(s){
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
      `<div class="line price"><b>本轮 · ${rate(s.markup)}</b><small>${round===3?'已锁价':'第 '+(pickup+1)+' 步可再改价'}</small></div>`
    const van=s.van?'第 '+s.van.due+' 步到 '+s.van.amount+' 果':n<=7?'现在订，第 '+(n+2)+' 步可用':'新货赶不上打烊'
    return goalLine(s)+change+`<div class="windows">${s.counters.map(slot).join('')}</div>
      <div class="take ${n===pickup?'now':''}">${n===pickup?'本步':'第 '+pickup+' 步'}末自提 · 留 1 果收 3 币</div>
      <div class="line dispatch"><b>预付备货</b><span>${van}</span></div>
      <div class="supplies">${Object.entries(s.supplies).map(([k,b])=>btn(k,kbd(k.toUpperCase())+`<span>${b.name} +${b.amount} 果<small>付 ${b.price} 币</small></span>`,s.reasons[k]?'short':'sun')).join('')}
      ${btn('-',kbd('W')+'等一步')}</div>
      <div class="foot">${btn('flow','客流')+btn('undo','撤回')+btn('rescue','找补救','strong')}</div>`
  }
  function ending(s){
    const {blocked,alternate:alt}=day.compare()
    const ok=s.status==='won'
    const fails=[s.sold<s.goal.orders?'差 '+(s.goal.orders-s.sold)+' 单':'',s.funds<s.goal.funds?'差 '+(s.goal.funds-s.funds)+' 币':''].filter(Boolean).join('、')
    const same=alt.sold===s.sold&&alt.funds===s.funds
    const note=blocked?'第 '+blocked.step+' 步不能照做「'+blocked.action+'」。'+blocked.reason:
      (same?'结果相同，':'会')+'交 '+alt.sold+' 单、留 '+alt.funds+' 币，'+(alt.status==='won'?'能达标。':'没有达标。')
    return goalLine(s)+`<h2>${ok?'收摊，目标达成！':'打烊了，'+fails}</h2>
      <p>交了 ${s.sold} 单，留下 ${s.funds} 币。</p>
      <div class="counter"><b>只换开局价，后面按键照旧</b><p>${note}</p></div>
      <div class="again">${btn('other','换成「'+spec(other(goal)).title+'」再玩','dark')}
        ${btn('reset','原目标重开')+btn(ok?'flow':'rescue',ok?'看客流':'找补救')}</div>`
  }
  function ledger(s){
    return `<details><summary>看九步账本</summary><table>
      <tr><th>步</th><th>操作</th><th>错过</th><th>自提</th><th>余额</th><th>单</th></tr>
      ${s.history.map(h=>`<tr><td>${h.step}</td><td>${h.action}</td><td>${h.refused?h.refused+'嫌贵':h.missed?h.missed+'超时':'—'}</td><td>${h.pickup===null?'—':h.pickup?'已取':'缺货'}</td><td>${h.funds}</td><td>${h.sold}</td></tr>`).join('')}</table></details>`
  }
  function paint(message=''){
    const s=day?day.view(draft):start('volume').view(),done=s.status!=='playing'
    const count=s.history.length,opening=!goal||!count
    $('main').className=opening?'begin':done?'done':'active'
    fill('#tools',goal?btn('switch','换目标')+(count?btn('restart','重开'):''):'')
    fill('#actors',art.actors(s))
    fill('#stage',goal?(done?'已打烊':'第 '+s.step+' / 9 步'):'游园会 · 开市前')
    fill('#stats',[[orange,'现有橘子',s.fruit,6],[coin,'周转金',s.funds,s.goal.funds],[glass,'准时交付',s.sold,s.goal.orders]]
      .map(([ico,label,num,total])=>`<div>${ico}<span>${label}<strong><b>${num}</b>${goal?' / '+total:''}</strong></span></div>`).join(''))
    fill('#after',opening?openers():done?ledger(s):count===1?comparison():
      `<div class="last-action"><b>第 ${count} 步</b> ${lastMove(s.history.at(-1))}</div>`)
    fill('#play',!goal?goalPick():!count?quote(s):done?ending(s):gamePanel(s))
    say(message)
  }
  function reset(v){
    goal=v
    day=goal?start(goal):null
    draft=rewind=0
    paint()
    window.scrollTo(0,0)
  }
  function rescue(){
    const r=day.rescue()
    if(!r||r.won)return
    rewind=r.removed
    const tip=r.step===1?'试着给团子报 '+(r.price+3)+' 币。':
      '第 '+r.step+' 步按'+priceName(r.price)+'，试试「'+r.action+'」。'
    popup(rewind?'回到第 '+r.step+' 步还有机会':'还有机会',
      `<p>${rewind?'当前走法已无法达标。退回 '+rewind+' 步能再试。':'保留刚才的操作。'}${tip}</p>`,
      btn('close','返回')+(rewind?btn('rewind','退回 '+rewind+' 步','dark'):''))
  }
  function save(){
    const url=URL.createObjectURL(new Blob([single(goal,parts,css)],{type:'text/html;charset=utf-8'}))
    const a=document.createElement('a')
    a.download='第一口价-'+(goal?spec(goal).title:'两个目标自选')+'.html'
    a.href=url;document.body.append(a)
    try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
    say('已请求下载。朋友从开局开始，可再换目标。')
  }
  function command(k){
    if(dialog.open){
      dialog.close()
      if(k==='rewind'){
        for(let i=0;i<rewind;i++)day.undo()
        draft=day.view().markup
        paint('已退回，还没做新决定。')
      }
      if(k==='confirmSwitch')reset(null)
      if(k==='confirmReset')reset(goal)
      return
    }
    if(k==='flow')return flow()
    if(k==='help')return help()
    if(k==='save')return save()
    if(!goal){
      if(k==='capital'||k==='volume')reset(k)
      return
    }
    const s=day.view()
    if(k==='reset')return reset(goal)
    if(k==='other')return reset(other(goal))
    if(k==='switch'||k==='restart'){
      const change=k==='switch'
      if(!s.history.length||s.status!=='playing')return reset(change?null:goal)
      return popup(change?'重新选目标？':'从头再试？','<p>会清空当前操作，回到 2 果、4 币的开局。</p>',
        btn('close','保留当前局')+btn(change?'confirmSwitch':'confirmReset',change?'去选目标':'重开','dark'))
    }
    if(k==='rescue'&&s.history.length)return rescue()
    if(k==='undo'&&s.history.length){day.undo();draft=day.view().markup;return paint('已撤回上一步。')}
    if(s.status!=='playing')return
    const quoting=k==='q'||k==='e'
    if(!s.history.length&&!quoting)return say('先选 3 币或 5 币给团子报价。')
    if(quoting){
      if(!s.canPrice)return say('已锁价。第 4、7 步行动前可以调价。')
      draft=k==='q'?0:2
      if(s.history.length)return paint('本轮选了'+rate(draft)+'。还没用掉这一步。')
      k='1'
    }
    const event=day.choose(k,draft)
    if(!event.ok)return say(event.why+' 没有消耗步数。')
    paint()
  }
  $('main').addEventListener('click',e=>{
    const b=e.target.closest('button[data-cmd]')
    if(b)command(b.dataset.cmd)
  })
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||dialog.open||!goal)return
    const k=e.key.toLowerCase()
    if(['1','2','a','s','q','e','w','z'].includes(k)){
      e.preventDefault()
      command(k==='w'?'-':k==='z'?'undo':k)
    }
  })
  paint()
}
