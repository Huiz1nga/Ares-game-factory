(()=>{
 'use strict'
 const $=id=>document.getElementById(id)
 const make=(tag,txt,klass)=>{const el=document.createElement(tag);if(txt!==undefined)el.textContent=txt;if(klass)el.className=klass;return el}
 const db=JSON.parse($('incoming').textContent)
 const by=(a,k)=>new Map(a.map(r=>[r[k],r]))
 const refs=by(db.refs,'n'),group=by(db.groups,'id'),parts=by(db.parts,'key'),links=by(db.links,'id'),examples=by(db.examples,'family')
 const choices=new Map()
 let current=refs.has(5)?5:db.refs[0].n,shown=[],timer
 const clean=s=>s.toLowerCase().normalize('NFKC').replace(/[\s._:·’‘'：！，-]/gu,'')
 const code=n=>String(n).padStart(3,'0')
 const message=text=>{
  $('message').textContent=text
  $('message').hidden=false
  clearTimeout(timer)
  timer=setTimeout(()=>$('message').hidden=true,3900)
 }
 for(const g of db.groups)$('family').add(new Option(g.name+'  '+g.ids.length,g.id))
 const index=new Map(db.refs.map(r=>[r.n,clean([r.title,r.en,...r.aliases,r.genre,...r.tags,...r.ordered.map(x=>x.title)].join(' '))]))
 const record=n=>choices.get(n)||{pick:null,note:''}
 function count(){
   $('count').textContent=choices.size+' / '+db.refs.length+' 已记录'
   $('save').disabled=!choices.size
   const another=shown.some(r=>r.n!==current&&!choices.has(r.n))
   $('advance').textContent=another?'下一条未记录 →':db.refs.some(r=>r.n!==current&&!choices.has(r.n))?'看其余未记录 →':choices.size===db.refs.length?'导出全部记录':'还剩这一条'
   $('advance').disabled=!another&&choices.size===db.refs.length-1&&!choices.has(current)
 }
 function list(keep=false){
  const query=clean($('find').value),id=$('family').value,filter=$('status').value
  shown=db.refs.filter(r=>{
    if(id&&r.family!==id)return false
    if(filter==='read'&&!choices.has(r.n)||filter==='unread'&&choices.has(r.n))return false
    if(filter==='hold'&&r.fit!=='gap')return false
    if(['none','analogy'].includes(filter)&&r.evidence!==filter)return false
    return !query||index.get(r.n).includes(query)||Number(query.replace(/^#/,''))===r.n
  })
  if(!shown.some(r=>r.n===current))current=shown[0]?.n||0
  $('num').textContent='找到 '+shown.length+' 组'
  const box=$('list'),sx=box.scrollLeft,sy=box.scrollTop
  box.replaceChildren()
  for(const row of shown){
    const wrap=make('div'),btn=make('button')
    wrap.setAttribute('role','listitem')
    btn.dataset.n=row.n
    btn.setAttribute('aria-current',String(row.n===current))
    btn.append(make('i',choices.has(row.n)?'✓':code(row.n)),make('b',row.title),make('small',group.get(row.family).name+' · '+(row.evidence==='none'?'缺少匹配':'类比')))
    btn.title=row.title
    btn.onclick=()=>go(row.n,true)
    wrap.append(btn);box.append(wrap)
  }
  if(keep){box.scrollLeft=sx;box.scrollTop=sy}
  reveal()
  count()
 }
 function reveal(){
   const chosen=$('list').querySelector('[aria-current=true]')
   if(chosen){
    const outer=$('list').getBoundingClientRect(),rect=chosen.getBoundingClientRect()
    if(rect.left<outer.left||rect.right>outer.right)$('list').scrollLeft+=rect.left-outer.left-5
    if(rect.top<outer.top||rect.bottom>outer.bottom)$('list').scrollTop+=rect.top-outer.top-5
   }
 }
 function go(n,focus=false){
   if(!refs.has(n))return
   current=n
   for(const b of $('list').querySelectorAll('button'))b.setAttribute('aria-current',String(Number(b.dataset.n)===current))
   reveal()
   entry();count()
   if(focus&&(innerWidth<811||$('review').getBoundingClientRect().top<0))$('review').scrollIntoView({block:'start',behavior:'instant'})
 }
 function dataLink(url,el){
   el.hidden=true;el.removeAttribute('href')
   try{const u=new URL(url);if(u.protocol==='https:'){el.href=u.href;el.hidden=false}}catch{}
 }
 function graph(r){
   const box=$('card'),asset=parts.get(r.use),sample=examples.get(r.family)
   box.replaceChildren()
   if(asset){
     box.append(make('h4','可讨论的机制 · '+asset.title),make('p','来自同组提案。选项可能需要另一套做法，下列数值仍待试玩。'))
     const dl=make('dl')
     for(const [name,property] of [['怎么操作','input'],['什么会变','state'],['何时获胜','win'],['何时失败','loss']]){
       dl.append(make('dt',name),make('dd',asset[property]))
     }
     box.append(dl)
   }else box.append(make('p','暂不归入已有玩法。把玩家愿意保留的部分记下来，再确定采用哪种机制。'))
   const g=group.get(r.family)
   $('risk').replaceChildren(make('p',g.name+'组的设计提醒'),make('p',g.focus))
   const area=$('samples');area.replaceChildren()
   if(sample){
     area.append(make('h4','同组算例 · '+sample.flag),make('small','用于比较一条规则，和本题的两个选项分开判断。'),make('p',sample.name),make('p',sample.premise))
     const tab=make('table'),th=make('tr')
     for(const s of sample.headings)th.append(make('th',s))
     tab.append(th)
     for(const cells of sample.rows){
       const tr=make('tr')
       for(const value of cells)tr.append(make('td',value))
       tab.append(tr)
     }
     area.append(tab,make('p',sample.outcome),make('p',sample.repair))
   }
   area.append(make('h4','同类机制的开发资料'),make('small','链接指向特定版本。下方文字是造场拟做的测试，测试参数由我们设定。未引入第三方代码或素材。'))
   for(const id of g.related){
    const e=links.get(id),a=make('a',e.repo+' · '+e.title+' ↗')
    dataLink(e.source,a);a.target='_blank';a.rel='noopener noreferrer'
    area.append(make('div'))
    area.lastElementChild.append(a,make('p',e.check))
   }
 }
 function response(){
   const state=record(current),r=refs.get(current)
   if(!r)return
   for(const [idx,id] of ['one','two','reject'].entries())$(id).setAttribute('aria-pressed',String(state.pick===idx))
   $('undo-choice').disabled=state.pick===null
   const o=$('outcome');o.hidden=state.pick===null
   o.replaceChildren()
   if(state.pick===2)o.append(make('b','保留原来的三款参考，重新提问'),make('p','想象一下你会反复玩的一幕。你做了什么，接着发生了什么？可以写进下方备注。'))
   else if(state.pick!==null){
    o.append(make('b','如果选「'+r.options[state.pick]+'」'),make('p',r.tests[state.pick]),make('small','试玩时按这句话检查。当前仅记下设计意图。'))
   }
 }
 function entry(){
  const r=refs.get(current)
  $('entry').hidden=!r;$('empty').hidden=!!r
  if(!r)return
  $('serial').textContent='#'+code(r.n)
  $('group').textContent=group.get(r.family).name
  $('title').textContent=r.title
  dataLink(r.url,$('origin'))
  $('tags').textContent=r.tags.join(' · ')
  $('level').textContent=r.evidence==='none'?'缺少匹配':'目前只能类比'
  $('level').dataset.kind=r.evidence
  $('refs').replaceChildren(...r.ordered.map((v,i)=>{
    const el=make('div'),t=make('b',v.title);t.title=v.title
    el.append(make('small',['A　玩法来源','B　画面来源','C　手感来源'][i]),t)
    return el
  }))
  $('scope').textContent={partial:'只借局部动作',ask:'需要确认方向',gap:'暂不归类'}[r.fit]
  $('question').textContent=r.question
  $('one').lastElementChild.textContent=r.options[0]
  $('two').lastElementChild.textContent=r.options[1]
  $('feedback').value=record(current).note
  $('detail').open=false
  $('next').disabled=$('prev').disabled=shown.length<2
  graph(r);response()
 }
 function apply(pick,note){
  if(!current)return
  if(pick===null&&!note.trim())choices.delete(current)
  else choices.set(current,{pick,note})
  if(($('status').value==='unread'&&choices.has(current))||($('status').value==='read'&&!choices.has(current))){
    $('status').value=''
    list(true)
    reveal()
    $('next').disabled=$('prev').disabled=shown.length<2
    message('记录状态已变化，已显示该范围内的所有状态。')
  }
  response();count()
  const old=$('list').querySelector('[aria-current=true] i')
  if(old)old.textContent=choices.has(current)?'✓':code(current)
 }
 const reset=()=>{$('find').value='';$('family').value='';$('status').value='';list();entry()}
 $('reset').onclick=$('reset-empty').onclick=reset
 for(const id of ['find','family','status'])$(id).oninput=()=>{list();entry()}
 for(const [k,id] of ['one','two','reject'].entries())$(id).onclick=()=>apply(k,$('feedback').value)
 $('undo-choice').onclick=()=>apply(null,$('feedback').value)
 $('feedback').oninput=()=>apply(record(current).pick,$('feedback').value)
 const move=d=>{
  if(!shown.length)return
  const i=shown.findIndex(r=>r.n===current)
  go(shown[(i+d+shown.length)%shown.length].n,true)
 }
 $('next').onclick=()=>move(1)
 $('prev').onclick=()=>move(-1)
 $('advance').onclick=()=>{
  const first=shown.findIndex(x=>x.n===current)
  const next=[...shown.slice(first+1),...shown.slice(0,first)].find(x=>!choices.has(x.n))
  if(!next){
    if(choices.size===db.refs.length){$('save').click();return}
    const other=db.refs.find(r=>r.n!==current&&!choices.has(r.n))
    if(other){
      $('find').value='';$('family').value='';$('status').value='unread'
      list();go(other.n,true);message('已切换到全部未记录样本。')
    }
    return
  }
  const n=next.n
  list(true);go(n,true)
 }
 $('save').onclick=()=>{
  const items=[...choices].sort((a,b)=>a[0]-b[0]).map(([n,state])=>{
    const r=refs.get(n)
    return {n,sourceIds:r.ordered.map(x=>x.id),playSource:r.gameplay,question:r.question,pick:state.pick,choice:state.pick===2?'两个都不贴切':r.options[state.pick]||null,acceptanceIdea:r.tests[state.pick]||null,needsRewording:state.pick===2,note:state.note}
  })
  const draft={format:'zaochang-intent-review/1',scope:'internal-draft',dataset:db.key,humanSample:false,changesSupport:false,items}
  const url=URL.createObjectURL(new Blob([JSON.stringify(draft,null,2)],{type:'application/json'}))
  const a=make('a');a.href=url;a.download='造场-追问评审草稿-'+items.length+'组.json';document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),2500)
 }
 $('restore').onclick=()=>$('input').click()
 $('input').onchange=async ev=>{
  const f=ev.target.files[0];ev.target.value=''
  if(!f)return
  try{
   if(f.size>450000)throw Error()
   const v=JSON.parse(await f.text())
   const previous=v.dataset===db.prior.key
   if(v.format!=='zaochang-intent-review/1'||v.scope!=='internal-draft'||(!previous&&v.dataset!==db.key)||v.humanSample!==false||v.changesSupport!==false||!Array.isArray(v.items)||v.items.length>db.refs.length||!v.items.length)throw Error()
   const mapped=new Map()
   for(const item of v.items){
    const r=refs.get(item.n)
    if(!r||item.playSource!==r.gameplay||item.question!==r.question||JSON.stringify(item.sourceIds)!==JSON.stringify(r.ordered.map(x=>x.id))||mapped.has(item.n)||![0,1,2,null].includes(item.pick)||typeof item.note!=='string'||item.note.length>220)throw Error()
    const savedTests=previous&&Object.hasOwn(db.prior.previous,item.n)?db.prior.previous[item.n]:r.tests
    if(item.choice!==(item.pick===2?'两个都不贴切':r.options[item.pick]||null)||item.acceptanceIdea!==(savedTests[item.pick]||null)||item.needsRewording!==(item.pick===2)||(item.pick===null&&!item.note.trim()))throw Error()
    mapped.set(item.n,{pick:item.pick,note:item.note})
   }
   let used=0
   for(const [n,x]of mapped)if(!choices.has(n)){choices.set(n,x);used++}
   reset();go(mapped.keys().next().value);message('恢复 '+used+' 组，已有记录保留。'+(previous?'第 020、058、069 题的试玩说明已更新。':''))
  }catch{message('无法恢复。请选用本版导出的评审 JSON，原记录已保留。')}
 }
 list();entry()
})()
