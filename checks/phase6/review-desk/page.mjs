'use strict'
const $=q=>document.querySelector(q),make=(type,text,cls)=>{
  const el=document.createElement(type)
  if(text!==undefined)el.textContent=text
  if(cls)el.className=cls
  return el
}
const {books,files,fragments,drawHash,prompts,market,price}=JSON.parse($('#payload').textContent)
$('#payload').remove()
const pad=n=>String(n).padStart(3,'0')
const names={part:'局部依据',core:'核心依据',analogy:'玩法联想',dossier:'编辑指定',none:'玩法待补'}
const grouping=r=>r.partial?'partial':r.good?'good':r.played?'unsure':'missing'
const statusText=r=>r.partial?names[r.scope]:r.good?'三项有据 · '+names[r.scope]:r.played?'可试玩 · 待确认':'缺项 · 保留原题'
let book=books[0],selected=1,view=0,revision=0,opened,downloadBlob
const notes=new Map()
const key=n=>book.code+'-'+pad(n)
const active=()=>book.cards.find(r=>r.n===selected)
const pct=(a,b)=>b?Number((100*a/b).toFixed(2))+'%':'—'
const search=$('#search'),filter=$('#filter'),viewer=$('#viewer')
function filterList(){
  const q=search.value.normalize('NFKC').toLowerCase().trim()
  return book.cards.filter(r=>{
    const groups={all:true,partial:r.partial,core:r.core,good:r.good,unsure:r.played&&!r.good,missing:!r.played,
      changed:r.changed,peak:book.summary.rules.peak.includes(r.rule),marked:notes.has(key(r.n))}
    if(!groups[filter.value])return false
    if(!q)return true
    if(/^#?\d+$/.test(q))return r.n===Number(q.replace('#',''))
    const text=[...r.original,r.game,r.verb,r.choice,...(r.setting||[])].join(' ').toLowerCase()
    return q.split(/\s+/).every(t=>text.includes(t))
  })
}
function summary(){
  const s=book.summary,preset=book.code==='official'
  for(const button of $('#policies').children)button.setAttribute('aria-pressed',String(button.dataset.mode===book.code))
  $('#policy-help').textContent=book.help+(s.swapped?'　'+s.swapped+' 题换位，其中 '+s.changed+' 题换了玩法来源。':'')
  const entries=[
    ['技术可玩',s.played,s.total,s.blocked?'缺项 '+s.blocked+' 题，仍计入分母':'这组都能启动和复玩'],
    ['三项依据通过',s.primary,s.total,'可玩题内占 '+pct(s.primary,s.played)],
    ['玩法有局部或核心依据',s.partial,s.total,'其中核心 '+s.core+' 题'+(s.changed?' · 仍用 A 的 '+s.sourceA+' 题':'')],
    ['同一规则最多',s.rules.pct+'%',null,s.rules.n+' / '+s.rules.of+' 份可玩 · '+s.rules.different+' 种规则']
  ]
  $('#counts').replaceChildren(...entries.map(([title,n,total,tip])=>{
    const box=make('article'),big=make('strong',n)
    if(total)big.append(make('span',' / '+total))
    box.append(make('div',title),big,make('small',tip))
    return box
  }))
  $('#grid-title').textContent=preset?'团队预设 · 25 份':'固定 100 题'
  $('#detail-note').textContent=preset?'预设由团队挑选，和固定题分开统计。不同数字无法相加。':
    '相同规则在可玩题内最多 '+s.rules.n+'/'+s.played+'，只看三项有据的题则是 '+s.strictRules.n+'/'+s.primary+
    '（'+s.strictRules.pct+'%）。继续按相同输入的实际响应细分，最大组为 '+s.response.n+'/'+s.played+'（'+s.response.pct+'%）。手感能造成响应差异，不能当成新增玩法。'
  $('#draw').textContent=preset?'团队自选 · 独立统计':'固定题校验码 '+drawHash.slice(0,12)
}
function detail(){
  const r=active()
  $('.details').hidden=!r
  if(!r)return
  $('#num').textContent=(book.code==='official'?'预设 ':'第 ')+pad(r.n)+(book.code==='official'?'':' 题')+'  /  '+r.order.split('').join(' · ')
  $('#indicator').className=grouping(r)
  $('#indicator').textContent=statusText(r)
  $('#warning').hidden=!r.changed
  $('#warning').textContent=r.changed?'玩法来源已由 A 换成 '+r.order[0]+'，只供确认替代方向。':''
  const rows=filterList(),pos=rows.findIndex(x=>x.n===r.n)
  $('#prev').disabled=pos<=0
  $('#next').disabled=pos<0||pos===rows.length-1
  $('#name').textContent=r.played?r.verb:'还不能按这组三款开局'
  $('#question').textContent=r.played?r.choice:'缺项需要作者再选，原题留在分母里。'
  $('#source').textContent=r.order==='ABC'?(r.played?r.setting.join('　/　'):'仍按 A 玩法、B 画面、C 操控分工。'):'原始顺序　'+r.original.map((t,i)=>'ABC'[i]+' '+t).join('  ·  ')
  $('#roles').replaceChildren(...r.roles.map((v,i)=>{
    const el=make('article')
    const label=v.missing?'待补':v.pass?v.basis:'需确认'
    el.append(make('span',['玩法','画面','操控'][i]+' ← '+v.source),make('strong',v.name),make('b',label,v.missing?'missing':v.pass?'good':'unsure'))
    return el
  }))
  const reason=[r.explain,r.loss||r.limit].filter(Boolean).join(' ')
  $('#limit').textContent=reason||'需要明确这款作品中你最想保留的操作，才能判断原意。'
  $('#actions').hidden=!r.played
  $('#tip').textContent=r.changed?'本题换了玩法来源，试玩只代表查看备选。':r.played?
    '打开后可对照场景和操控。改版从头开始，可另存为单个网页。':'切换上方分工，可在同一题查看其他可能。'
  $('#text').value=notes.get(key(r.n))?.note||''
  renderPrompt()
  noteCount()
}
function moveBy(delta){
  const rows=filterList(),pos=rows.findIndex(x=>x.n===selected)
  if(pos>=0&&rows[pos+delta])select(rows[pos+delta].n)
}
$('#prev').onclick=()=>moveBy(-1)
$('#next').onclick=()=>moveBy(1)
$('#back').onclick=()=>$('#table').scrollIntoView({block:'start'})
const promptFor=r=>book.code==='official'||r.changed?null:prompts[r.n]
function renderPrompt(){
  const r=active(),draft=promptFor(r)
  $('#clarify').hidden=!draft
  if(!draft)return
  const choice=notes.get(key(r.n))?.choice
  $('#ask').textContent=draft.q[0]
  $('#market').hidden=!draft.trial
  $('#price').hidden=!draft.trial||price==null
  $('#switch-try').hidden=r.trySwitch==null||choice!==1
  const options=[draft.q[1],draft.q[2],'都不对，我来写']
  $('#answers').replaceChildren(...options.map((label,i)=>{
    const b=make('button',label)
    b.setAttribute('aria-pressed',String(i===choice))
    b.onclick=()=>{
      const value=i===choice?null:i
      record(value)
      renderPrompt()
      if(value===2)$('#text').focus()
    }
    return b
  }))
  $('#outcome').textContent=choice===2?'在下面写下你想保留的动作和后果。':draft.a[choice]||'选择一项，查看要在局内验证的动作。'
}
function noteCount(){
  $('#export').disabled=!notes.size
  $('#export').textContent=notes.size?'导出 '+notes.size+' 条批注':'导出批注'
  $('#saved').textContent=notes.has(key(selected))?'本页已记下':'仅供内部评审'
}
function grid(scroll=false){
  const rows=filterList()
  if(!rows.some(r=>r.n===selected))selected=rows[0]?.n
  const buttons=rows.map(r=>{
    const btn=make('button',String(r.n).padStart(2,'0'),grouping(r))
    btn.dataset.n=r.n
    btn.classList.toggle('marked',notes.has(key(r.n)))
    btn.setAttribute('aria-pressed',String(r.n===selected))
    btn.title=pad(r.n)+' · '+(r.verb||r.original[0])+' · '+statusText(r)
    btn.setAttribute('aria-label',btn.title)
    return btn
  })
  $('#cells').replaceChildren(...buttons)
  $('#empty').hidden=!!rows.length
  $('#pick').disabled=!rows.some(r=>r.played)
  $('#row-count').textContent='显示 '+rows.length+' / '+book.cards.length+' 题。绿色已含在三项有据里。'
  detail()
  if(scroll&&active()&&matchMedia('(max-width:800px)').matches)$('.details').scrollIntoView({block:'start'})
}
function select(n){
  selected=n
  for(const button of $('#cells').children)button.setAttribute('aria-pressed',String(Number(button.dataset.n)===n))
  detail()
  if(matchMedia('(max-width:800px)').matches)$('.details').scrollIntoView({block:'start'})
}
function resetFilters(){search.value='';filter.value='all';grid()}
for(const b of books){
  const btn=make('button',b.label)
  btn.dataset.mode=b.code
  btn.onclick=()=>{
    const swap=(book.code==='official')!==(b.code==='official')
    book=b
    if(swap||!selected)selected=1
    summary();resetFilters()
  }
  $('#policies').append(btn)
}
$('#cells').onclick=e=>{const btn=e.target.closest('[data-n]');if(btn)select(Number(btn.dataset.n))}
$('#reset').onclick=resetFilters
search.oninput=()=>grid()
filter.onchange=()=>grid()
$('#pick').onclick=()=>{
  const options=filterList().filter(r=>r.played)
  const others=options.filter(r=>r.n!==selected)
  const n=others.length?others[Math.floor(Math.random()*others.length)]?.n:options[0]?.n
  if(n)select(n)
}
function record(choice){
  const r=active(),note=$('#text').value.trim(),draft=promptFor(r)
  const answer=draft&&Number.isInteger(choice)?{question:draft.q[0],choice,answer:draft.q[choice+1]||'其他',check:draft.a[choice]||null}:null
  if(note||answer)notes.set(key(selected),{policy:book.code,case:r.n,original:r.original,roles:r.order,...answer,note})
  else notes.delete(key(selected))
  $('#cells [aria-pressed=true]')?.classList.toggle('marked',!!(note||answer))
  noteCount()
}
$('#text').oninput=()=>record(notes.get(key(selected))?.choice)
$('#text').onblur=()=>{if(filter.value==='marked'&&!notes.has(key(selected)))grid()}
function save(blob,filename){
  const link=document.createElement('a'),url=URL.createObjectURL(blob)
  link.download=filename;link.href=url;link.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
$('#export').onclick=()=>save(new Blob([JSON.stringify({format:'zaochang/internal-notes/1',humanEvidence:false,drawHash,notes:[...notes.values()]},null,2)],{type:'application/json'}),'造场-内部批注.json')
function release(){
  revision++
  $('#screen').replaceChildren()
  if(opened)URL.revokeObjectURL(opened)
  opened=null;downloadBlob=null;$('#save-game').disabled=true
}
async function show(mode){
  const r=active()
  if(!r)return
  if(mode===6){
    if(r.trySwitch==null||notes.get(key(r.n))?.choice!==1)return
  }else if((mode>=4?!promptFor(r)?.trial:!r.played)||mode===5&&price==null)return
  release()
  view=mode
  const current=revision
  $('#view-title').textContent=mode===6?'留人开桥 · 作者自选试作':mode===5?'橘子山果铺 · 独立经营试作':mode===4?'橘子山午市 · 独立经营试作':pad(r.n)+' · '+r.game
  $('#modes').hidden=mode>=4
  const labels=[
    '复验时打开的原文件。'+r.verb+'。'+(r.limit||''),
    '画面参考由「'+r.roles[1].name+'」换为「'+r.artName+'」。复验时，两版用相同操作得分一致。',
    '操控参考由「'+r.roles[2].name+'」换为「'+r.feelName+'」。同一步的反馈为 '+r.metric?.join(' 和 ')+'。',
    '改一项后会重新开局。要带走改后的设置，请点游戏里的“下载我的版本”。',
    '比较先备货和先出餐。这里只验证备货时机，未接入本题另外两项参考，不计入成绩。',
    '每三步可以重新定价。试试哪些客人会放弃下单。未接入本题画面与操控，不计入成绩。',
    '沿用本题的画面与操控，按你选的方式另开一局。留一人守住踏板，切换到另一人过桥。此局不计入原意兑现。'
  ]
  $('#explain').textContent=labels[mode]
  if(!viewer.open)viewer.showModal()
  Array.from($('#modes').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(mode===i)))
  $('#save-game').hidden=mode>=3
  $('#status').textContent='核对文件中…'
  const file=files[mode===6?r.trySwitch:mode===5?price:mode===4?market:r.views[mode]]
  try{
    const blob=new Blob(file.segments.map(n=>fragments[n]),{type:'text/html;charset=utf-8'})
    const raw=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())
    if(current!==revision)return
    const checked=Array.from(new Uint8Array(raw),b=>b.toString(16).padStart(2,'0')).join('')
    if(checked!==file.sha)throw Error('incorrect file')
    opened=URL.createObjectURL(blob)
    const frame=make('iframe')
    frame.title=mode===6?'留人开桥':mode===5?'橘子山果铺':mode===4?'橘子山午市':r.game
    frame.setAttribute('sandbox','allow-scripts allow-downloads')
    frame.allow='fullscreen'
    frame.src=opened
    $('#screen').replaceChildren(frame)
    downloadBlob=blob
    $('#status').textContent=(mode<2?'实测文件已核对':mode>=4?'独立试作已核对':'按配方另行生成 · 文件已核对')+' · '+file.sha.slice(0,10)
    $('#save-game').disabled=false
  }catch{
    if(current===revision)$('#status').textContent='文件校验未完成。请用新版桌面 Edge 或 Chrome 打开完整文件。'
  }
}
$('#save-game').onclick=()=>{
  if(downloadBlob&&view<3)save(downloadBlob,'造场-'+book.code+'-'+pad(selected)+'-'+['实测','换画面','换操控'][view]+'.html')
}
$('#switch-try').onclick=()=>show(6)
$('#market').onclick=()=>show(4)
$('#price').onclick=()=>show(5)
$('#play').onclick=()=>show(0)
$('#change').onclick=()=>show(3)
Array.from($('#modes').children).forEach((b,i)=>b.onclick=()=>show(i))
$('#close').onclick=()=>{release();viewer.close()}
// A queued close event must not tear down a newly opened comparison.
viewer.addEventListener('close',()=>{if(!viewer.open&&opened)release()})
summary();grid()
