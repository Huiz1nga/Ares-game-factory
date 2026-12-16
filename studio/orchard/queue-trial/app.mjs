export function openShop(delay,modules,css){
  const [,makeLunch,replay,orchardArt,packageLunch]=modules
  let game=makeLunch(delay)
  const art=orchardArt()
  const style=document.createElement('style')
  style.textContent=css
  document.head.append(style)
  const icons={
    undo:'M9 4L3 10l6 6M4 10h10a6 6 0 010 12h-1',
    restart:'M4 5v6h6M4 11a8.5 8.5 0 118 10',
    save:'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5',
    settings:'M3 7h7m4 0h7M3 17h11m4 0h3M10 4v6m6 4v6',
    book:'M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6M9 13h6',
    clock:'M12 3a9 9 0 100 18 9 9 0 000-18M12 7v5l4 2',
    check:'M4 12l5 5L20 6',
    coin:'M12 3a9 9 0 100 18 9 9 0 000-18M12 8l3 4-3 4-3-4Z',
    basket:'M3 10h18l-2 10H5ZM6 10l4-6m8 6-4-6M9 14v2m6-2v2',
    shipment:'M2 6h12v11H8m-4 0H2V6m12 4h4l4 4v3h-2m-4 0h-2M4 18a2 2 0 104 0 2 2 0 10-4 0m12 0a2 2 0 104 0 2 2 0 10-4 0'
  }
  const icon=k=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[k]}"/></svg>`
  const stamp=(id,view)=>`<svg class="stamp" viewBox="${view}" aria-hidden="true"><use href="#${id}"/></svg>`
  const fruit=stamp('orange','-22 -26 44 45')
  const $=q=>document.querySelector(q)
  const set=(q,html)=>{$(q).innerHTML=html}
  const button=(id,k,label)=>`<button id="${id}" title="${label}">${icon(k)}${label}</button>`
  const act=(k,content)=>`<button type="button" data-key="${k}">${content}</button>`
  const cmd=(name,label,primary=false)=>`<button data-do="${name}" class="${primary?'primary':''}">${label}</button>`
  const keycap=k=>`<kbd>${k==='-'?'W':k.toUpperCase()}</kbd>`
  const tag=(t,cls='')=>`<span class="tag ${cls}">${t}</span>`
  const level=d=>['','快车','班车','慢车'][d]
  const title=d=>'橘子山午市-'+level(d)+'-'+d+'步到货.html'
  document.body.insertAdjacentHTML('afterbegin',`<main>
    <header><h1>${fruit}橘子山午市</h1>
    <div class="toolbar"><button id="help">玩法</button>${button('restart','restart','重开')+button('edit','settings','改规则')+button('save','save','下载')}</div></header>
    <section class="goals"><strong>九步打烊</strong><span>准时交够 <b>5 单</b>，留下 <b>15 币</b> 周转金</span></section>
    <div class="shop">
      <section class="visual">
        <div class="scene">${art.base}<span id="stage"></span></div>
        <div id="metrics"></div>
        <div class="route"><div id="timing"></div><div id="steps"></div></div>
      </section>
      <section class="till">
        <div class="head"><h2>窗口点单</h2><span>点客人出餐 · 每步一次操作</span></div>
        <div id="counters"></div>
        <div id="pickup"></div>
        <div class="head supplies"><h2>果园备货</h2><span id="eta"></span></div>
        <div id="actions"></div>
        <div id="notice" role="status" aria-live="polite"></div>
        <div class="foot">${button('undo','undo','撤回一步')}${button('book','book','看账本')}</div>
      </section>
    </div>
    <dialog aria-labelledby="heading"></dialog>
  </main>`)
  const dialog=$('dialog')
  const balance=(n,g)=>`<b>${n}</b> / ${g}${n>=g?icon('check'):''}`
  function notify(text,bad=false){
    const n=$('#notice')
    n.textContent=text
    n.classList.toggle('warn',bad)
  }
  function summary(h){
    const notes=[h.info]
    if(h.pickup!==null)notes.push(h.pickup?'自提 +3 币':'自提缺货，漏 1 单')
    if(h.missed)notes.push(h.missed+'已离开')
    if(h.arrival)notes.push('到货 '+h.arrival+' 颗')
    return notes.join(' · ')
  }
  function render(custom){
    const s=game.snapshot(),done=s.status!=='playing',step=s.step
    const nextPickup=3*Math.ceil(step/3),now=step===nextPickup
    const last=s.history.at(-1)
    set('#stage',icon('clock')+(done?'已打烊':'第 '+step+' / 9 步'))
    set('#actors',art.actors(s))
    set('#metrics',`<div>${fruit}<span>现有橘子</span><strong><b>${s.fruit}</b> / 6</strong></div>
      <div>${icon('coin')}<span>周转金</span><strong>${balance(s.funds,15)}</strong></div>
      <div>${stamp('glass','-18 -48 38 54')}<span>准时交付</span><strong>${balance(s.sold,5)}</strong></div>`)
    set('#timing',icon('shipment')+(s.van?'运送中 · 第 '+s.van.due+' 步开始送到 '+s.van.amount+' 颗':
      done?'今日收工':level(delay)+' · 下单后 '+delay+' 步到货')+'<small>橙点为自提日程</small>')
    set('#steps',Array.from({length:9},(_,i)=>{
      const n=i+1,h=s.history[i]
      const note=h?h.action+(h.pickup===true?' · 自提成功':h.pickup===false?' · 漏自提':''):n%3?'可操作':'操作后自提'
      return `<span class="${n%3?'':'pick'} ${h?'past':n===step?'current':''} ${h?.pickup===false?'missed':''} ${n===s.van?.due?'due':''}" title="${note}">${n}</span>`
    }).join(''))
    s.counters.forEach((g,i)=>{
      let el=$('[data-key="'+(i+1)+'"]')
      if(!el){
        $('#counters').insertAdjacentHTML('beforeend',act(i+1,''))
        el=$('[data-key="'+(i+1)+'"]')
      }
      if(!g||!g.ready){
        el.className='empty'
        el.innerHTML=keycap(String(i+1))+'<span>'+(!g?'本窗已收摊':'下一位 · 第 '+g.from+' 步来订'+g.dish+'，需 '+g.need+' 果')+'</span>'
      }else{
        const short=g.need>s.fruit
        el.className=short?'short':''
        el.innerHTML=`${keycap(String(i+1))}${art.portrait(g.face)}
          <span class="dish"><b>${g.dish}</b><small>${g.name} · ${g.due===step?'本步截止':'第 '+g.due+' 步截止'}</small></span>
          <span class="cost">${fruit}×${g.need}<b>+${g.pay} 币</b></span>
          ${tag(short?'缺 '+(g.need-s.fruit)+' 果':'出餐',short?'low':g.due===step?'urgent':'')}`
        if(g.due===step)el.classList.add('urgent')
      }
    })
    set('#pickup',icon('basket')+`<span><b>自提单</b>　每逢 3、6、9 步结束<br>自动取 1 果，付 3 币，算 1 单</span>`+
      tag(done?'已结束':now?'本步取':'第 '+nextPickup+' 步',now?'urgent':''))
    $('#pickup').classList.toggle('now',now&&!done)
    $('#eta').textContent=done?'已打烊':s.van?'车在路上，卸完才能再订':step+delay>9?'新货赶不上打烊':'现在订，第 '+(step+delay)+' 步可用'
    if(!$('#actions').children.length)set('#actions',Object.entries(s.supplies).map(([k,b])=>
      act(k,keycap(k)+`<span>${b.name} +${b.amount} 果<small>花 ${b.price} 币</small></span>`)).join('')+
      act('-',keycap('-')+'<span>等一步<small>不花钱</small></span>'))
    for(const el of document.querySelectorAll('[data-key]')){
      const why=s.reasons[el.dataset.key]
      el.disabled=done
      el.classList.toggle('blocked',!!why)
      el.title=why
      if(why)el.setAttribute('aria-description',why)
      else el.removeAttribute('aria-description')
    }
    $('#undo').disabled=!last
    $('#book').textContent=done?'结算与复算':'看账本'
    $('#book').insertAdjacentHTML('afterbegin',icon('book'))
    const start=delay===3?'现在订，第 4 步才到。要给第 3 步自提留 1 果吗？':'先接急单赚币，还是先备货赶上第 3 步自提？'
    notify(custom||(last?summary(last):start))
    if(done)ledger()
  }
  function popup(heading,body,buttons){
    dialog.innerHTML=`<h2 id="heading">${heading}</h2>${body}<footer>${buttons}</footer>`
    if(!dialog.open)dialog.showModal()
  }
  function edit(){
    popup('改补货时间',`<p>同样的订单、价格与开局材料，只改运输要走几步。</p>
      <fieldset><legend>订货后多久能用？</legend>${[1,2,3].map(n=>`<label><input type="radio" name="speed" value="${n}" ${n===delay?'checked':''}><span>${level(n)}<br>${n} 步</span></label>`).join('')}</fieldset>
      <p>应用会从头开市。只下载会保留当前局，文件从第 1 步开始。</p>
      <p id="downloaded" role="status"></p>`,cmd('close','取消')+cmd('copy','只下载')+cmd('apply','应用并重开',true))
  }
  function help(){
    popup('午市怎么开？',`<ol>
      <li>开局 2 果、4 币。每步只做一件事，不限思考时间。打烊时交够 5 单，留足 15 币。</li>
      <li>按 1 或 2 给对应客人出餐，立即扣果收钱。截止这一步也能交，过期客人离开。</li>
      <li>A 订小篮，S 订大筐。先付钱，下单后 ${delay} 步到货。果架最多 6 颗，一次只运一批。W 等一步。</li>
      <li>第 3、6、9 步，先做你的操作，再自动从余货取 1 果。成功加 3 币、记 1 单，没货就错过。</li>
      <li>点灰色选项可看原因，不消耗步数。Z 撤回。账本可试算对调两步的结果。</li></ol>`,cmd('close','去开店',true))
  }
  function ledger(){
    const s=game.snapshot(),done=s.status!=='playing',h=s.history
    const receipt=h.map(x=>`<tr><td>${x.step}</td><td>${x.action}${x.missed?'<small>'+x.missed+'离开</small>':''}</td>
      <td>${x.pickup===null?'—':x.pickup?'已取':'缺货'}</td><td>${x.fruit}${x.arrival?'<small>下步 +'+x.arrival+'</small>':''}</td><td>${x.funds}</td><td>${x.sold}</td></tr>`).join('')
    const reason=[s.sold<5?'还差 '+(5-s.sold)+' 单':'',s.funds<15?'周转金还差 '+(15-s.funds)+' 币':''].filter(Boolean).join('，')
    const pick=(n,id)=>`<select aria-label="第${n}项操作" id="${id}">${h.map(x=>`<option value="${x.step-1}" ${x.step===n?'selected':''}>${x.step}. ${x.action.split(' · ')[0]}</option>`).join('')}</select>`
    popup(!done?'今日账本':reason?'打烊了，再试一局':'订单交齐，周转金够了',
      `<p class="total">准时 ${s.sold} 单 · 余额 ${s.funds} 币 · 余 ${s.fruit} 果</p>
      ${done&&reason?'<p class="warn">'+reason+'。</p>':''}
      ${h.length>=2?`<div class="compare"><b>对调两步试算</b><small>其余按键不变，不改本局</small>
      <div>${pick(1,'left')}⇄${pick(2,'right')}</div><p id="compare" role="status"></p></div>`:''}
      ${h.length?`<table><thead><tr><th>步</th><th>操作</th><th>自提</th><th>余果</th><th>余额</th><th>准时</th></tr></thead><tbody>${receipt}</tbody></table>`:'<p>完成两步后，可在这里交换顺序试算。</p>'}`,
      cmd('close','返回')+cmd('edit','改规则')+(done?cmd('reset','再开一局',true):''))
    if(h.length<2)return
    function compare(){
      const a=Number($('#left').value),b=Number($('#right').value),keys=h.map(x=>x.key)
      if(keys[a]===keys[b]){$('#compare').textContent='两步操作相同，试试不同的两项。';return}
      ;[keys[a],keys[b]]=[keys[b],keys[a]]
      const alt=replay(makeLunch,delay,keys)
      const missed=alt.history.find((x,i)=>x.pickup!==h[i].pickup)
      const note=missed?'第 '+missed.step+' 步自提'+(missed.pickup?'补上了':'没赶上')+'。':''
      $('#compare').textContent=alt.rejected?'第 '+alt.at+' 步无法照做。'+alt.rejected:
        note+'改后 '+alt.sold+' 单、'+alt.funds+' 币、余 '+alt.fruit+' 果'+(done?(alt.status==='won'?'，达标。':'，未达标。'):'。')
    }
    $('#left').onchange=$('#right').onchange=compare
    compare()
  }
  function save(d){
    const text=packageLunch(d,modules,css)
    const url=URL.createObjectURL(new Blob([text],{type:'text/html;charset=utf-8'}))
    const link=document.createElement('a')
    link.href=url;link.download=title(d)
    document.body.append(link)
    try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
    const msg='已请求下载「'+title(d)+'」，只带规则，不带账本。'
    if(dialog.open)$('#downloaded').textContent=msg
    else notify(msg)
  }
  function action(key){
    if(dialog.open)return
    if(key==='z'){game.undo();render('已撤回一步，订单和余额一并恢复。');return}
    if(game.snapshot().status!=='playing'){ledger();return}
    const event=game.act(key)
    if(event.ok)render()
    else notify(event.why+' 不耗步。',true)
  }
  $('main').addEventListener('click',e=>{
    const el=e.target.closest('[data-key]')
    if(el)action(el.dataset.key)
  })
  $('#help').onclick=help
  $('#book').onclick=ledger
  $('#edit').onclick=edit
  $('#undo').onclick=()=>action('z')
  $('#restart').onclick=()=>{
    if(!game.snapshot().history.length){game.reset();render();return}
    popup('重新开市？','<p>清空本局账本，保留当前运输规则。</p>',cmd('close','取消')+cmd('reset','重开',true))
  }
  $('#save').onclick=()=>save(delay)
  dialog.onclick=e=>{
    const name=e.target.closest('[data-do]')?.dataset.do
    if(!name)return
    if(name==='edit')return edit()
    if(name==='copy')return save(Number($('[name=speed]:checked').value))
    if(name==='apply')delay=Number($('[name=speed]:checked').value)
    dialog.close()
    if(name==='apply'||name==='reset'){game=makeLunch(delay);render()}
  }
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||dialog.open)return
    const k=e.key.toLowerCase()
    if(['1','2','a','s','w','z'].includes(k)){
      e.preventDefault()
      if(k!=='z'||!$('#undo').disabled)action(k==='w'?'-':k)
    }
  })
  render()
}
