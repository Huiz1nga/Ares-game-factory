export function openShop(initial,modules,css){
  document.getElementById('launch')?.remove()
  const [,marketEngine,orchardArt,packageMarket]=modules
  const {marketConfig,createMarket,describe,replay}=marketEngine()
  let config=marketConfig(initial),game=createMarket(config),draft=0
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
  const title=c=>{const spec=describe(c);return '橘子山果铺-'+spec.name+'-'+level(c.delay)+'-'+spec.goal.name+'.html'}
  const rate=v=>v?'加 2 币':'原价'
  const span=i=>(1+i*3)+'–'+(3+i*3)+' 步'
  const exact=c=>c.crowd==='fair'&&c.delay===3&&c.goal==='capital'
  document.body.insertAdjacentHTML('afterbegin',`<main>
    <header><h1>${fruit}橘子山果铺</h1>
    <div class="toolbar"><button id="help">玩法</button>${button('restart','restart','重开')+button('edit','settings','改版')+button('save','save','下载')}</div></header>
    <section class="goals"></section>
    <div class="shop">
      <section class="visual">
        <div class="scene">${art.base}<span id="stage"></span></div>
        <div id="metrics"></div>
        <div class="route"><div id="timing"></div><div id="steps"></div></div>
      </section>
      <section class="till">
        <div class="head"><h2>给这一轮定价</h2><button id="list">看客流 <span>›</span></button></div>
        <div id="price" role="group" aria-label="本轮定价">
          <button data-mark="0"><kbd>Q</kbd> 原价</button>
          <button data-mark="2"><kbd>E</kbd> 每单 +2</button>
          <div id="period"></div>
        </div>
        <div class="head ordering"><h2>点客人出餐</h2><span id="promise"></span></div>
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
    if(h.refused)notes.push(h.refused+'嫌贵离开')
    if(h.missed)notes.push(h.missed+'已过期')
    if(h.arrival)notes.push('到货 '+h.arrival+' 颗')
    return notes.join(' · ')
  }
  function render(custom){
    const s=game.snapshot(draft),done=s.status!=='playing',step=s.step
    const {delay}=config,spec=describe(config),round=Math.floor((step-1)/3)
    const nextPickup=3*Math.ceil(step/3),now=step===nextPickup
    const last=s.history.at(-1)
    set('.goals',`<strong>${spec.name} · ${s.goal.name}</strong><span>九步交够 <b>${s.goal.orders} 单</b>，留 <b>${s.goal.funds} 币</b></span>`)
    for(const btn of document.querySelectorAll('[data-mark]')){
      btn.setAttribute('aria-pressed',String(Number(btn.dataset.mark)===draft))
      btn.disabled=!s.canPrice
    }
    set('#period',`<b>${span(round)}</b><small>${done?'已打烊':s.canPrice?'行动后锁价':step<7?'第 '+(nextPickup+1)+' 步可改':'已锁价'}</small>`)
    const refused=s.counters.filter(g=>g?.ready&&g.refuses).map(g=>g.name).join('、')
    $('#promise').textContent=refused?'超预算会走，点「不买」也用一步':'先看预算 · 每步一次操作'
    $('#promise').classList.toggle('warn',!!refused)
    set('#stage',icon('clock')+(done?'已打烊':'第 '+step+' / 9 步'))
    set('#actors',art.actors(s))
    set('#metrics',`<div>${fruit}<span>现有橘子</span><strong><b>${s.fruit}</b> / 6</strong></div>
      <div>${icon('coin')}<span>周转金</span><strong>${balance(s.funds,s.goal.funds)}</strong></div>
      <div>${stamp('glass','-18 -48 38 54')}<span>准时交付</span><strong>${balance(s.sold,s.goal.orders)}</strong></div>`)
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
        const short=!g.refuses&&g.need>s.fruit
        el.className=g.refuses?'refused':short?'short':''
        el.innerHTML=`${keycap(String(i+1))}${art.portrait(g.face)}
          <span class="dish"><b>${g.dish}</b><small>${g.name} · ${g.due===step?'本步截止':'第 '+g.due+' 步截止'}</small></span>
          <span class="cost">${fruit}×${g.need} · <b>${g.pay} 币</b><small>预算 ${g.budget} 币</small></span>
          ${tag(g.refuses?'不买':short?'缺 '+(g.need-s.fruit)+' 果':'出餐',g.refuses?'no':short?'low':g.due===step?'urgent':'')}`
        if(g.due===step)el.classList.add('urgent')
      }
    })
    set('#pickup',icon('basket')+`<span><b>自提</b> · 3 / 6 / 9 步末取 1 果，付 3 币</span>`+
      tag(done?'已结束':now?'本步取':'第 '+nextPickup+' 步',now?'urgent':''))
    $('#pickup').classList.toggle('now',now&&!done)
    $('#eta').textContent=done?'已打烊':s.van?'第 '+s.van.due+' 步卸货后再订':step+delay>9?'新货赶不上打烊':'现在订，第 '+(step+delay)+' 步可用'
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
    const start=exact(config)?'极限局，只有一种走法。先看客流，再决定报价。':delay===3?'第 4 步才到货。先给第 3 步自提留一果？':'选价不耗步。先出餐回款，还是先订货保自提？'
    notify(custom||(last?summary(last):start),!custom&&!!(last?.refused||last?.pickup===false))
    if(done)ledger()
  }
  function popup(heading,body,buttons){
    dialog.innerHTML=`<h2 id="heading">${heading}</h2>${body}<footer>${buttons}</footer>`
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
  }
  function selected(){
    const pick=name=>$('[name='+name+']:checked').value
    return marketConfig({crowd:pick('crowd'),goal:pick('goal'),delay:Number(pick('delay'))})
  }
  function edit(){
    function choices(prop,legend,items){
      return `<fieldset><legend>${legend}</legend>${items.map(([key,label,detail])=>`<label>
        <input type="radio" name="${prop}" value="${key}" ${config[prop]===key?'checked':''}>
        <span>${label}<small>${detail}</small></span></label>`).join('')}</fieldset>`
    }
    popup('改一版果铺',
      choices('crowd','客流',['fair','school'].map(c=>{const spec=describe({crowd:c});return [c,spec.name,spec.description]}))+
      choices('delay','预付后多久到货？',[1,2,3].map(n=>[n,level(n),n+' 步']))+
      choices('goal','九步打烊时要达成什么？',['lunch','volume','capital'].map(key=>{
        const g=describe({goal:key}).goal
        return [key,g.name,g.orders+' 单 / '+g.funds+' 币']
      }))+
      `<p class="total" id="start"></p><p>应用会重开。只下载会保留当前局，新文件从第 1 步开始，也能再改版。</p>
      <p id="downloaded" role="status"></p>`,cmd('close','取消')+cmd('copy','只下载')+cmd('apply','应用并重开',true))
    function preview(){
      const c=selected(),g=describe(c).guests
      $('#start').textContent=(exact(c)?'极限局，仅一种走法能达标。':'')+'开局两位客人各要 '+g[0].need+'、'+g[1].need+' 果。首步订货，第 '+(1+c.delay)+' 步可用。'
      $('#downloaded').textContent=''
    }
    dialog.querySelectorAll('input').forEach(i=>i.onchange=preview)
    preview()
  }
  function list(){
    const spec=describe(config)
    popup(spec.name+' · 今日客流',`<p>列出全天排班，含已离场的客人。首尾两步都能交付。</p>
      <table><thead><tr><th>窗口</th><th>客人</th><th>在店步数</th><th>用果</th><th>原价</th><th>预算</th></tr></thead><tbody>
      ${spec.guests.map(g=>`<tr><td>${g.slot}</td><td>${g.name}</td><td>${g.from===g.due?g.due:g.from+'–'+g.due}</td><td>${g.need}</td><td>${g.base}</td><td>${g.budget} 币</td></tr>`).join('')}</tbody></table>
      <p>另有三笔固定自提，在第 3、6、9 步末各用 1 果换 3 币，不受定价影响。</p>`,cmd('close','返回',true))
  }
  function help(){
    const g=game.snapshot().goal
    popup('九步开店',`<ol>
      <li>开局 2 果、4 币。每步一次操作，不限思考时间。打烊时交够 ${g.orders} 单，留下 ${g.funds} 币。</li>
      <li>第 1、4、7 步先定价。Q 原价，E 每单加 2 币。默认沿用上轮，操作后锁三步。</li>
      <li>点客人或按 1、2 出餐。报价超过预算，客人本步离开，即使你先忙别的。点「不买」会花一步报价，不消耗果子。其他人等到截止步结束。</li>
      <li>A 订小篮，S 订大筐，先付钱，${config.delay} 步后到货。果架最多 6 颗，一次只运一批。W 等一步。</li>
      <li>第 3、6、9 步操作后，自动卖 1 果收 3 币，记 1 单。没货就漏单。</li>
      <li>灰色项可点看原因，不消耗步数。Z 撤回。账本能试算换价、对调备货顺序。</li></ol>`,cmd('close','去开店',true))
  }
  function ledger(){
    const s=game.snapshot(),done=s.status!=='playing',h=s.history
    const rows=h.map(x=>`<tr><td>${x.step}</td><td>${x.markup?'+2':'原价'}</td><td>${x.action}${x.refused?'<small>'+x.refused+'嫌贵</small>':''}${x.missed?'<small>'+x.missed+'超时</small>':''}</td>
      <td>${x.pickup===null?'—':x.pickup?'已取':'缺货'}</td><td>${x.fruit}${x.arrival?'<small>下步 +'+x.arrival+'</small>':''}</td><td>${x.funds}</td><td>${x.sold}</td></tr>`).join('')
    const goal=s.goal
    const reason=[s.sold<goal.orders?'差 '+(goal.orders-s.sold)+' 单':'',s.funds<goal.funds?'差 '+(goal.funds-s.funds)+' 币':''].filter(Boolean).join('，')
    const prices=[0,3,6].map(i=>h[i]?.markup??0)
    const options=[]
    for(let n=0;n<h.length;n+=3)options.push(`<option value="p${n/3}">${span(n/3)}改为${rate(2-h[n].markup)}</option>`)
    for(let i=0;i+1<h.length;i++)if(!!h[i].prepaid!==!!h[i+1].prepaid)
      options.push(`<option value="s${i}">对调第 ${i+1}、${i+2} 步备货顺序</option>`)
    popup(!done?'今日账本':reason?'打烊 · '+reason:'准时交够，周转金达标',
      `<p class="total">准时 ${s.sold} 单 · 余额 ${s.funds} 币 · 余 ${s.fruit} 果</p>
      ${h.length?`<div class="compare"><b>只试算，不改本局</b><select id="choice" aria-label="只改一处试算">${options.join('')}</select><p id="compare" role="status"></p></div>
      <table><thead><tr><th>步</th><th>定价</th><th>操作</th><th>自提</th><th>余果</th><th>余额</th><th>单</th></tr></thead><tbody>${rows}</tbody></table>`:'<p>完成一步后，可在这里按相同操作换价试算。</p>'}`,
      cmd('close','返回')+cmd('edit','改版')+(done?cmd('reset','再开一局',true):''))
    if(!h.length)return
    function compare(){
      const value=$('#choice').value,i=Number(value.slice(1)),keys=h.map(x=>x.key),rates=[...prices]
      if(value[0]==='p')rates[i]=2-rates[i]
      else [keys[i],keys[i+1]]=[keys[i+1],keys[i]]
      const alt=replay(config,keys,rates)
      const change=alt.history.find((x,j)=>x.pickup!==h[j].pickup)
      const order=alt.history.find((x,j)=>x.buyer&&x.buyer===h[j].buyer&&x.paid!==h[j].paid)
      let note=''
      if(change)note='第 '+change.step+' 步自提'+(change.pickup?'补上':'漏单')+'。'
      else if(order){
        const was=h[order.step-1].paid
        note=order.buyer+(!order.paid?'嫌贵不买':!was?'改为成交':order.paid>was?'多付 2 币':'少付 2 币')+'。'
      }
      $('#compare').textContent=alt.rejected?'第 '+alt.at+' 步无法照做。'+alt.rejected:
        note+'改后 '+alt.sold+' 单、'+alt.funds+' 币、余 '+alt.fruit+' 果'+(done?(alt.status==='won'?'，达标。':'，未达标。'):'。')
    }
    $('#choice').onchange=compare
    compare()
  }
  function save(d){
    const text=packageMarket(d,modules,css)
    const url=URL.createObjectURL(new Blob([text],{type:'text/html;charset=utf-8'}))
    const link=document.createElement('a')
    link.href=url;link.download=title(d)
    document.body.append(link)
    try{link.click()}finally{link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
    const msg='已请求下载「'+title(d)+'」，只带规则，不带账本。'
    if(dialog.open)$('#downloaded').textContent=msg
    else notify(msg)
  }
  function price(v){
    if(!game.snapshot().canPrice){notify('本轮已锁价。第 1、4、7 步行动前可以改。');return}
    draft=v
    const decline=game.snapshot(v).counters.filter(g=>g?.ready&&g.refuses).map(g=>g.name).join('、')
    render(decline?decline+'会嫌贵离开。行动前仍可改回原价。':'已预览'+rate(v)+'。行动后本轮锁价。')
  }
  function restart(){
    game=createMarket(config);draft=0;render()
  }
  function action(key){
    if(dialog.open)return
    if(key==='z'){game.undo();draft=game.snapshot().markup;render('已撤回一步，订单和余额一并恢复。');return}
    if(game.snapshot().status!=='playing'){ledger();return}
    const event=game.act(key,draft)
    if(event.ok)render()
    else notify(event.why+' 不耗步。',true)
  }
  $('main').addEventListener('click',e=>{
    const el=e.target.closest('[data-key]')
    if(el)action(el.dataset.key)
    const mark=e.target.closest('[data-mark]')
    if(mark)price(Number(mark.dataset.mark))
  })
  $('#help').onclick=help
  $('#list').onclick=list
  $('#book').onclick=ledger
  $('#edit').onclick=edit
  $('#undo').onclick=()=>action('z')
  $('#restart').onclick=()=>{
    if(!game.snapshot().history.length){restart();return}
    popup('重新开市？','<p>清空本局账本，保留当前规则。</p>',cmd('close','取消')+cmd('reset','重开',true))
  }
  $('#save').onclick=()=>save(config)
  dialog.onclick=e=>{
    const name=e.target.closest('[data-do]')?.dataset.do
    if(!name)return
    if(name==='edit')return edit()
    if(name==='copy')return save(selected())
    if(name==='apply')config=selected()
    dialog.close()
    if(name==='apply'||name==='reset')restart()
  }
  document.addEventListener('keydown',e=>{
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||dialog.open)return
    const k=e.key.toLowerCase()
    if(k==='q'||k==='e'){e.preventDefault();price(k==='q'?0:2);return}
    if(['1','2','a','s','w','z'].includes(k)){
      e.preventDefault()
      if(k!=='z'||!$('#undo').disabled)action(k==='w'?'-':k)
    }
  })
  render()
}
