import {downloadTitle} from '../lab/export.mjs'
import {tryMoment} from '../lab/compare.mjs'
import {chooseGame} from '../production/choice.mjs'
import {facets} from '../library/facets.mjs'
import {changeRole,undoRoles,clearRoles,chosenRole,weaveProfile,roleOptions,updateRoleDock} from './forge/atlas.mjs'
import {readyGame,roleForMoment,startsDeck} from '../library/support.mjs'
import {mountFrame,describeRules} from './actual/index.mjs'
import {mountMixer} from './mixer/index.mjs'
import {offerPartial} from './scope/index.mjs'
const roles={play:'玩法',art:'画风',feel:'手感'}
let stopFrame,stopMixer
function randomTrio(){
  openSheet('mixer','随机搭三款','<div id="trio"></div>')
  stopMixer=mountMixer($('#trio'),{games,onCancel:()=>sheet.close(),onAccept:({text,picks})=>{
    if ((draft.text.trim()||draft.picks.length) && !save()) return
    priorDraft=structuredClone(draft)
    draft={...project(),text,picks}
    plan=null
    go('preview')
  }})
}
let search, groups, chartDate
import {
  engines, controls, labels, kinds, MAX_TEXT, display, differences, resolve,
  count, change, project, makePlan, restore, limits, propose
} from './model.mjs'

const $ = (s, root=document) => root.querySelector(s)
const stage = $('#stage')
const sheet = $('#sheet')
const escape = s => String(s ?? '').replace(/[&<>"']/g, c=>({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[c])
const symbols = {
  download:'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',
  arrow:'M4 12h16m-7-7 7 7-7 7',
  back:'M20 12H4m7-7-7 7 7 7',
  next:'M9 5l7 7-7 7',
  close:'M6 6l12 12M6 18 18 6',
  folder:'M3 6q0-2 2-2h5l2.5 3H20q1 0 1 2v9q0 2-2 2H5q-2 0-2-2z M4 10h16',
  sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
  moon:'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z',
  plus:'M12 4v16M4 12h16',
  spark:'M10 4Q11 12 18 13Q11 14 10 22Q9 14 2 13Q9 12 10 4ZM19 2v6M16 5h6',
  search:'M16.8 16.8 22 22M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
  lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3m-4 5v2',
  tick:'m4 12 5 5L20 6',
  ban:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M6 6l12 12',
  reset:'M4 11a8 8 0 1 1 1.5 6M4 5v6h6',
  expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
  save:'M6 3h12v18l-6-4-6 4z',
  play:'M6 4l13 8-13 8z',
  refs:'M3 6l9-4 9 4-9 4zM3 11l9 4 9-4M3 16l9 4 9-4',
  edit:'M4 15l12-12 5 5L9 20l-6 1zM13 6l5 5'
}
const icon = id => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${symbols[id]}"/></svg>`
const action = (name, text, cls='', attrs='') => `<button type="button" class="${cls}" data-do="${name}" ${attrs}>${text}</button>`
const image = id => '../media/' + id + '.webp'
const entries = Object.entries(engines)
const NS = 'zaochang.studio.v1.'
let games = [], compile, mount, instance, watcher, observer, timeout, restrictions
let draft = project(), plan, pending, page, modal, backDetail, selection
let filters = {}, limit = 12, priorDraft, storageIssue = false
const theme = () => document.documentElement.dataset.theme
const refs = () => draft.picks.map(p=>resolve(games,p)).filter(Boolean)
const params = () => draft.editions[draft.current]
const refCount = () => count(draft.picks)
const selectedLabel = () => `经典单 ${refCount()} / 3 款`

function notify(text) {
  clearTimeout(timeout)
  const el = sheet.open ? $('#sheet-note') : $('#notice')
  const parent=document.fullscreenElement || document.body
  if (!sheet.open && el.parentElement!==parent) parent.append(el)
  el.textContent = text
  timeout = setTimeout(()=>{ el.textContent='' },3600)
}
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(NS+key)) ?? fallback }
  catch { return fallback }
}
function write(key, data) {
  try { localStorage.setItem(NS+key,JSON.stringify(data)); return true }
  catch { notify('浏览器无法保存，请检查本地存储空间和权限。'); return false }
}
function persist() {
  storageIssue = !write('draft',draft)
  if ($('#save-state')) $('#save-state').textContent = storageIssue ? '草稿未保存' : '草稿已存到本机'
}
function applyTheme(next) {
  const light = next==='paper'
  document.documentElement.dataset.theme = light ? 'paper' : 'night'
  $('meta[name="theme-color"]').content = light ? '#f6f3e9' : '#091321'
  const button = $('[data-do="theme"]')
  button.innerHTML = icon(light?'moon':'sun')
  button.title = light ? '切换到极光夜色' : '切换到象牙纸色'
  button.setAttribute('aria-label',button.title)
}
function invalidate() {
  if (draft.editions.length) priorDraft=structuredClone(draft)
  delete draft.choice
  draft.editions=[]
  draft.current=0
  draft.engine=null
  plan=null
}
function updateText(text) {
  if (text === draft.text) return
  invalidate()
  draft.text = text
  persist()
  if ($('#meter')) $('#meter').textContent = text.length ? text.length+' / '+MAX_TEXT : ''
  if ($('#undo')) $('#undo').hidden = !priorDraft
}
function suggest(key) {
  const idea = engines[key][1]
  if (draft.text.length + idea.length + 1 > MAX_TEXT) return notify('请先缩短原话，留出补充灵感的位置。')
  priorDraft=structuredClone(draft)
  updateText(draft.text ? draft.text + '\n' + idea : idea)
  draft.cover = key
  go('create')
  $('#idea').focus({preventScroll:true})
}
function switchCover(key) {
  draft.cover = key
  $('#landscape').src = image(key)
  $('#caption').textContent = engines[key][0]
  for (const el of document.querySelectorAll('[data-do="cover"]')) el.setAttribute('aria-pressed',el.dataset.key===key)
  persist()
}
function composer() {
  return `<div class="composer">
    <label class="sr" for="idea">用一句话说说你的游戏想法</label>
    <textarea id="idea" maxlength="${MAX_TEXT}" rows="3" placeholder="写一句游戏想法，也可以只选参考…">${escape(draft.text)}</textarea>
    <div id="chips"></div>
    <div class="actions">
      ${action('browse',icon('plus')+'选参考','ghost')}
      ${action('ideas',icon('spark')+'给我灵感','soft')}
      ${action('preview','融合预览'+icon('arrow'),'primary')}
    </div>
  </div>
  <div class="notes">
    <span id="save-state">${storageIssue?'草稿未保存':'草稿已存到本机'}</span>
    ${action('undo',icon('reset')+'撤销修改','link','id="undo" '+(priorDraft?'':'hidden'))}
    <a class="intake-link" href="/studio/intake/">需求引导 ↗</a>
    <span id="meter">${draft.text.length?draft.text.length+' / '+MAX_TEXT:''}</span>
  </div>`
}
function drawChips() {
  if (!$('#chips')) return
  $('#chips').innerHTML = [...new Set(draft.picks.map(p=>p.gameId))].map(id=>{
    const rows = refs().filter(r=>r.game.id===id)
    return action('detail',escape(rows[0].game.title)+' · '+rows.length,'chip',`data-id="${escape(id)}"`)
  }).join('') + (draft.picks.length ? action('chosen','管理已选','link') : '')
  $('#dock-count').textContent = selectedLabel()
  updateRoleDock([...new Set(draft.picks.filter(p=>p.priority!=='exclude').map(p=>p.gameId))])
}
const inputs={play:'玩法',art:'画风',platform:'平台',store:'商店'}
const catalogueNames=['动作过关','角色冒险','解谜益智','策略卡牌','模拟经营','竞速节奏','休闲创作','多人聚会']
function dynamicMenu(key){
 return `<select id="${key}" aria-label="按${inputs[key]}筛选"><option value="">全部${inputs[key]}</option></select>`
}
function refreshMenus(counts){
 for(const [key,label] of Object.entries(inputs)){
  const el=$('#'+key),value=filters[key]||''
  const sorted=[...counts[key]].sort((a,b)=>b[1]-a[1])
  const rows=sorted.slice(0,150)
  if(value&&!rows.some(([v])=>v===value))rows.unshift([value,counts[key].get(value)||0])
  const markup=`<option value="">全部${label}</option>`+rows.map(([v,n])=>`<option value="${escape(v)}" ${n?'':'disabled'}>${escape(v)} (${n.toLocaleString('en-US')})</option>`).join('')
  if(el._html!==markup){el.innerHTML=markup;el._html=markup}
  if(el.value!==value)el.value=value
 }
 for(const [kind,key] of [['genre','group'],['scope','scope'],['role','role']]){
  for(const b of document.querySelectorAll('[data-do="'+kind+'"]')){
   const v=b.dataset.key
   const name=kind==='genre'?groups['ABCDEFGH'.indexOf(v)]:v
   const active=v===(filters[key]||'')
   b.setAttribute('aria-pressed',String(active))
   const n=counts[key].get(name)||0
   b.disabled=!!v&&!active&&!n
   b.title=v?n+' 条':''
   if(kind==='role')b.textContent=roles[v]+' '+n.toLocaleString('en-US')
  }
 }
 const only=$('#momentsOnly')
 only.checked=!!filters.momentsOnly
 only.disabled=!only.checked&&!counts.momentsOnly.has(true)
 const names={...inputs,group:'类型',scope:'范围',series:'系列',line:'版本',role:'参考用途',momentsOnly:'参考依据'}
 const chips=Object.keys(names).filter(k=>filters[k]).map(k=>{
  const value=k==='group'?catalogueNames['ABCDEFGH'.indexOf(filters.group)]:k==='scope'?filters.scope==='chart'?'Steam 热玩':'编辑精选':k==='momentsOnly'?'有明确依据':k==='role'?roles[filters[k]]:filters[k]
  return action('drop-filter',escape(value)+' ×','remove-filter',`data-key="${k}" aria-label="移除${names[k]}筛选 ${escape(value)}"`)
 })
 $('#active-filters').innerHTML=chips.join('')
 $('#active-filters').hidden=!chips.length
}
const spotlights=[
 ['使命召唤','历代作品','cod-bo6','使命召唤'],
 ['极限竞速 地平线','开放道路','F2','极限竞速 地平线'],
 ['战锤','奇幻与 40K','lore-space-marine-ii','战锤'],
 ['地平线','机械荒野','console-horizon-forbidden-west','地平线'],
 ['无人深空','星际探索','lore-no-mans-sky','无人深空']
]
function featured(){
 return `<div id="atlas-covers" aria-label="本期选集">${spotlights.map(([name,label,id,term])=>action('spot',poster(id,name,'spotlight')+`<span class="series-caption"><small>${label}</small><strong>${name}</strong></span>`,'spot',`data-term="${term}"`)).join('')}</div>`
}
function alternativeFor(g,m){
 if(!m?.sourceTag||!m.label)return
 return g.moments.find(x=>x.basis===m.label&&roleForMoment(g,x))
}
function offerAlternative(g,m,picked){
 const other=alternativeFor(g,m)
 if(!other)return ''
 const chosen=draft.picks.some(p=>p.gameId===g.id&&p.momentId===other.id)
 if(chosen)return '<small class="alternate-note">已选简化项，原要求单独保留</small>'
 const label=picked?'改用':'查看'
 return action('alternative',label+'「'+escape(other.label)+'」','link alternate',
   `data-id="${escape(g.id)}" data-mid="${escape(m.id)}"`)
}
function alternative({id,mid},confirm=false){
 const g=games.find(row=>row.id===id),m=g?.moments.find(v=>v.id===mid)
 const other=alternativeFor(g,m)
 if(!other)return
 const existing=draft.picks.find(p=>p.gameId===id&&p.momentId===mid)
 if(!existing){
  const button=Array.from(sheet.querySelectorAll('.priority [data-mid]')).find(el=>el.dataset.mid===other.id)
  button?.focus({preventScroll:true})
  button?.closest('.moment')?.scrollIntoView({block:'center'})
  return
 }
 if(draft.picks.some(p=>p.gameId===id&&p.momentId===other.id))return
 if(!confirm){
  selection={id,mid,from:modal,priority:existing.priority}
  return openSheet('alternative','改用可试玩的简化项？',
    '<p>《'+escape(g.title)+'》的「'+escape(m.label)+'」将替换为「'+escape(other.label)+'」。</p>'+
    '<p>'+escape(other.description)+'</p><p>保留“'+labels[existing.priority]+'”及其他选择。'+
    (existing.priority==='exclude'?'这项变化仍会被排除。':'')+(draft.editions.length?'现有版本将重新生成，可返回创作室撤销。':'')+'</p>',
    action('cancel-unlock','保留原选择','soft')+action('confirm-alternative','确认替换','primary'))
 }
 if(existing.priority!==selection.priority)return
 const next=draft.picks.map(p=>p===existing?{...p,momentId:other.id}:p)
 // Preserve order and priority; do not silently substitute a second source.
 invalidate()
 draft.picks=next
 persist()
 if(page==='create'){
  drawChips()
  results()
  $('#undo').hidden=!priorDraft
 }
 if(selection.from==='chosen')chosen()
 else detail(id)
 $('#sheet-note').textContent='已改用「'+other.label+'」，保留“'+labels[existing.priority]+'”。'
}
function kitTags(g){
 return ['play','art'].map(kind=>`<div class="kit-row"><strong>${kind==='play'?'玩法':'画风与题材'}</strong><div>${g.moments.filter(m=>m.sourceTag&&m.kind===kind&&!roleForMoment(g,m)).map(m=>{
  const current=draft.picks.find(p=>p.gameId===g.id&&p.momentId===m.id)
  const item=action('pick',(current?icon(pickIcons[current.priority]):'')+escape(m.label),'kit-tag',`data-id="${escape(g.id)}" data-mid="${escape(m.id)}" data-key="${current?.priority||'prefer'}" aria-pressed="${!!current}"`)
  const alt=offerAlternative(g,m,current)
  return alt?'<span class="paired-source">'+item+alt+'</span>':item
 }).join('')}</div></div>`).join('')
}
let offered
async function brief(mode='start'){
 if(page==='play'&&differences(params(),pending).length)return notify('先用新版重玩或放弃调整，再下载设计单。')
 const selected=pathForDraft()
 const standard=selected.kind==='standard'
 const out=standard?makePlan(selected.input,games,compile):selected.plan||{questions:[selected.reason||'尚未选择玩法。']}
 const bundle={format:standard?'zaochang/reference-brief/1':'zaochang/intent-only/1',intent:standard?selected.input.text:draft.text,
 ...(selected.choice?{choice:selected.choice,original:selected.original}:{}),sourceCount:refCount(),references:refs().map(({game:g,moment:m,priority})=>({
   gameId:g.id,title:g.title,year:g.year,source:g.url,momentId:m.id,aspect:m.kind,label:m.label,priority,
   mapping:m.tag==='unsupported'?null:m.tag,scope:m.tag==='unsupported'?'design-only':'prototype-option'
 })),picks:draft.picks,prototype:{engine:standard&&out.playable?out.engine:null,params:standard&&out.playable?params()||out.params:null,applied:out.applied,conflicts:out.conflicts,questions:out.questions,gaps:out.gaps},
 note:'仅记录参考方向和玩法参数。未附带原作素材或相关使用许可。'}
 if(selected.kind==='deck')for(const ref of bundle.references){
  const actual=out.sources?.find(s=>s.gameId===ref.gameId&&s.momentId===ref.momentId)
  if(actual?.field==='deck'){ref.mapping='deck';ref.scope='prototype-option'}
 }
 const partial=standard&&out.playable&&out.gaps.length?offerPartial(bundle):null
 const key=JSON.stringify([bundle,draft.current])
 if(mode==='accept'&&(!partial||offered!==key))return notify('当前版本已变化，请返回重新核对。')
 if(mode==='start'&&partial){
   offered=key
   const omitted=partial.omitted.map(o=>bundle.references.find(r=>r.gameId===o.gameId&&r.momentId===o.momentId))
   return openSheet('scope','确认这次交付的范围',
     '<p>'+escape(describeRules({...bundle.prototype,chain:!!out.chain}))+'</p>'+
     list('只保留在设计单中的要求',omitted.map(x=>'《'+x.title+'》'+x.label),'alarm')+
     '<p>这些要求不会出现在本版试玩里。完整原稿和已选参考都会保留。</p>',
     action('close','返回修改','soft')+action('intent','只存原需求','soft')+action('accept-scope','接受本版范围并下载','primary'))
 }
 if(mode==='accept')bundle.partial=partial
 if(mode!=='start'){offered=null;sheet.close()}
 let filename='造场-仅需求.json'
 if(standard&&out.playable&&(!out.gaps.length||bundle.partial)) {
  const payload={engine:out.engine,chain:out.chain===true,params:{...bundle.prototype.params}}
  try{
   const {artifactName}=await import('../lab/export.mjs')
   filename=await artifactName(payload)+(out.gaps.length?'-部分试玩':'')+'.json'
  }catch{notify('当前无法核对试玩文件，先保存需求单。')}
 }
 const url=URL.createObjectURL(new Blob([JSON.stringify(bundle,null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.download=filename;a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
function jumpTo(term,exact=false){
 sheet.close()
 if(page!=='create')go('browse')
 filters=exact?{series:term}:{query:term}
 limit=12
 for(const el of document.querySelectorAll('.filters input,.filters select'))el.value=''
 $('#query').value=filters.query||''
 $('#momentsOnly').checked=false
 results()
 $('#library').scrollIntoView({block:'start'})
 $('#query').focus({preventScroll:true})
}
function create() {
  stage.innerHTML = `
    <section class="hero" aria-labelledby="headline">
      <div class="backdrop"><img id="landscape" src="${image(draft.cover)}" alt="" fetchpriority="high"></div>
      <div class="wrap vista">
        <div class="words">
          <h1 id="headline">把喜欢的瞬间<br>做成游戏<span>。</span></h1>
          ${composer()}
        </div>
        <div class="gallery">
          <div class="art-caption"><span>造场原创概念图</span><b id="caption">${engines[draft.cover][0]}</b></div>
          <div class="strip">${entries.map(([key,[title]])=>action('cover',`<img src="${image(key)}" alt="">`,'thumb',
            `aria-label="查看${title}概念图" title="${title}" data-key="${key}" aria-pressed="${key===draft.cover}"`)).join('')}</div>
        </div>
      </div>
    </section>
    <section class="wrap library" id="library" aria-labelledby="lib-title">
      <div class="library-head">
        <div class="atlas-title"><h2 id="lib-title">游戏百科 <em>${games.length.toLocaleString('en-US')}</em></h2>
        <p>点开一款，选你想借的玩法、画面或手感。每项用不同的作品。</p></div>
        <a class="zc-mix" href="/studio/highlights/tasting/">看两版实际差别  ↗</a>
      </div>
      <div class="filters">
        <label class="search">${icon('search')}<input type="search" id="query" aria-label="搜索游戏百科" placeholder="搜作品、系列、别名、拼音或标签" value="${escape(filters.query)}"></label>
        ${Object.keys(inputs).map(dynamicMenu).join('')}
      </div>
      <div id="outside-match" role="status" hidden></div>
      ${featured()}
      <div class="atlas-modes">
       ${[['','全部作品'],['chart','Steam 热玩'],['edited','编辑精选']].map(([key,t])=>action('scope',t,'mode',`data-key="${key}"`)).join('')}
       <span class="atlas-context" id="scope-note"></span>
      </div>
      <div class="zc-groups" aria-label="按类型筛选">${['全部类型','动作过关','角色冒险','解谜益智','策略卡牌','模拟经营','竞速节奏','休闲创作','多人聚会'].map((title,i)=>action('genre',title,'genre','data-key="'+(' ABCDEFGH'[i].trim())+'"')).join('')}</div>
      <div class="role-bar" aria-label="按三款造新游的用途筛选">
        <span>可借特征</span>
        ${Object.keys(roles).map(k=>action('role',roles[k],'branch','data-key="'+k+'" aria-pressed="false"')).join('')}
        ${action('random-trio',icon('spark')+'经典随机搭配','soft')}
        <a id="forge-guide" class="soft" href="/studio/forge/?guide=1">带我选三款 ↗</a>
        <a id="forge-entry" class="soft" href="/studio/forge/">进入工作台 ↗</a>
      </div>
      <div id="active-filters" hidden></div>
      <div id="facets" hidden></div>
      <div class="stats">
        <span id="total" aria-live="polite"></span>
        <label><input type="checkbox" id="momentsOnly" ${filters.momentsOnly?'checked':''}>至少一项有明确依据</label>
        ${action('clear','清空筛选','link')}
      </div>
      <div id="results"></div>
      <div class="more">${action('more','查看更多'+icon('plus'),'ghost')}</div>
      <div class="foot"><a href="/">${icon('back')}返回首页</a><a href="/library/capabilities/">能力库 ↗</a>${action('create','回到创作室','soft')}</div>
    </section>
    <div class="dock" hidden><div class="wrap" id="weave-dock" hidden></div><div class="wrap classic-dock">
      ${action('chosen',icon('refs')+'<span id="dock-count"></span>','soft')}
      ${action('create','写想法','soft')}
      ${action('preview','融合预览'+icon('arrow'),'primary')}
    </div></div>`
  $('#idea').value=draft.text
  drawChips()
  results()
  observer = new IntersectionObserver(([entry])=>{
    if (!$('.dock')) return
    const inLibrary = entry.boundingClientRect.bottom <= entry.rootBounds.top+1
    $('.dock').hidden = !inLibrary
    tab(inLibrary)
  },{rootMargin:'-'+$('.mast').offsetHeight+'px 0px 0px 0px'})
  observer.observe($('.actions'))
}
let coverSources=Object.create(null)
function poster(id,name,kind='list'){
 if(!Object.hasOwn(coverSources,id))return ''
 return `<img class="official-cover ${kind}" src="/covers/${encodeURIComponent(id)}.jpg" alt="" title="${escape(name)} · 官方发行图" loading="${kind==='detail'?'eager':'lazy'}" decoding="async" fetchpriority="${kind==='detail'?'high':'low'}" referrerpolicy="no-referrer">`
}
function official(g){
 const value=coverSources[g.id]
 if(!value)return ''
 const link=typeof value==='number'?'https://store.steampowered.com/app/'+value+'/':value
 return `<a class="publisher" href="${escape(link)}" target="_blank" rel="noopener noreferrer">${poster(g.id,g.title,'detail')}<span>查看官方发行页 ↗</span></a>`
}
document.addEventListener('error',event=>{
 const el=event.target
 if(el instanceof HTMLImageElement&&el.classList.contains('official-cover'))el.hidden=true
},true)
function results() {
  const activeGroup=groups['ABCDEFGH'.indexOf(filters.group||' ')]
  const f={...filters,group:activeGroup}
  const pool=search(filters.query||'')
  const {list,counts}=facets(pool,f,weaveProfile)
  if(filters.scope==='chart')list.sort((a,b)=>a.rank-b.rank)
  else if(filters.series==='使命召唤')list.sort((a,b)=>(a.sequence||999)-(b.sequence||999)||b.year-a.year)
  else if(filters.series)list.sort((a,b)=>b.year-a.year)
  refreshMenus(counts)
  $('#atlas-covers').hidden=!!(filters.series||filters.query||filters.scope||filters.group||filters.momentsOnly||filters.role||filters.play||filters.art||filters.store||filters.platform)
  // Keep filtering strict. A named work may still be used as the author's
  // inspiration even when it has no supported feature in this role.
  const outside=$('#outside-match')
  outside.hidden=true;outside.replaceChildren()
  if(filters.query?.trim()&&pool.length){
    const normalize=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[\s《》:：，·,。.！!？?-]/gu,'')
    const name=normalize(filters.query)
    const exact=pool.filter(g=>name&&[g.title,g.en,g.original,...(g.aliases||[])].some(s=>normalize(s)===name))
    const target=exact.length===1?exact[0]:!exact.length&&pool.length===1?pool[0]:null
    if(target&&!list.some(r=>r.id===target.id)){
      const role=roles[filters.role],canBorrow=role&&weaveProfile(target,{},filters).role.includes(filters.role)
      const copy=role&&!canBorrow?'这款没有符合条件的'+role+'。可以保留作品，到工作台自己定。':'这款在当前筛选范围外。可以直接查看，其他筛选会保留。'
      outside.innerHTML='<div><b>'+escape(target.title)+'</b><span>'+copy+'</span></div>'+
        action('detail',role?'仍用这款 ↗':'查看作品 ↗','soft','data-id="'+escape(target.id)+'"')
      outside.hidden=false
    }else if(!list.length&&pool.length>1){
      outside.innerHTML='<div><b>筛选后没有交集</b><span>全库有 '+pool.length.toLocaleString('zh-CN')+' 条关键词匹配。</span></div>'+
        action('keyword-only','只按关键词搜','soft')
      outside.hidden=false
    }
  }
  const region = $('#results')
  const note=$('#scope-note')
  note.textContent=filters.scope==='chart'?'Steam 玩家榜 · '+chartDate+' 快照中的已收录作品':filters.scope==='edited'?'含独立撰写的玩法简介':''
  const branches=filters.series?[filters.series]:filters.query?Array.from(new Set(list.slice(0,100).map(g=>g.series).filter(Boolean))).filter(s=>list.filter(g=>g.series===s).length>1).slice(0,6):[]
  $('#facets').innerHTML=branches.map(s=>action('series',escape(s),'branch',`data-term="${escape(s)}" aria-pressed="${filters.series===s}"`)).join('')
  const hasTimeline=filters.series==='使命召唤'||/^(使命召唤|cod|call\s*of\s*duty)$/i.test((filters.query||'').trim())
  if(hasTimeline)$('#facets').innerHTML=['','主系列','外传与版本'].map((line,i)=>action('line',['全部历代','主系列','外传与版本'][i],'branch',`data-key="${line}" ${line&&!counts.line.has(line)&&filters.line!==line?'disabled':''} aria-pressed="${(filters.line||'')===line}"`)).join('')
  $('#facets').hidden=!branches.length&&!hasTimeline
  $('#total').textContent = '共 '+list.length.toLocaleString('en-US')+' 条'
  $('[data-do="clear"]').hidden = !Object.values(filters).some(Boolean)
  $('[data-do="more"]').hidden = list.length<=limit
  region.innerHTML = list.slice(0,limit).map(g=>{
    const selected = draft.picks.filter(p=>p.gameId===g.id).length
    const assigned=chosenRole(g.id)
    return action('detail',`
      ${poster(g.id,g.title)}<span class="catalog-text"><b>${escape(g.title)}</b>
      <small>${g.rank&&filters.scope==='chart'?'#'+g.rank+' · ':''}${escape(g.year)} · ${escape(g.genre)}</small>
      <span class="mini-tags">${escape([...new Set([g.play.find(x=>x!==g.genre)||g.play[0],g.art[0]])].join('   /   '))}</span></span>
      ${assigned?`<span class="meta">${assigned}</span>`:selected?`<span class="meta">设计单 ${selected}</span>`:icon('next')}`, 'row'+(selected||assigned?' on':''),`data-id="${escape(g.id)}" title="${escape(g.en)}"`)
  }).join('') || (pool.length
    ? `<div class="empty"><h3>当前条件下没有交集</h3><p>${filters.query?'全库有 '+pool.length+' 条与「'+escape(filters.query)+'」匹配。':'当前选择的条件无法同时满足。'}可以点上方条件逐项移除。</p>
       ${action('keyword-only',filters.query?'仅保留关键词，查看 '+pool.length+' 条':'撤销筛选','ghost')}</div>`
    : `<div class="empty"><h3>暂时没搜到这款作品</h3><p>试试简短的游戏名、拼音或系列名，也可以直接带着原话去创作。</p>
       ${action('missing','带到创作室'+icon('arrow'),'ghost')}</div>`)
}
function openSheet(type, title, content, footer='', preserve=false) {
  const y = preserve ? $('.sheet-body')?.scrollTop : 0
  modal=type
  sheet.innerHTML = `<div class="sheet-top"><h2 id="sheet-title">${escape(title)}</h2>
    ${action('close',icon('close'),'round','aria-label="关闭" autofocus')}</div>
    <div class="sheet-body">${content}</div>
    <p id="sheet-note" role="status"></p>
    ${footer?`<div class="sheet-bottom">${footer}</div>`:''}`
  if (!sheet.open) sheet.showModal()
  else $('[data-do="close"]',sheet).focus({preventScroll:true})
  $('.sheet-body').scrollTop=y||0
}
function ideas() {
  openSheet('ideas','从哪一种玩法开始？',`
    <p>${draft.text?'选一句补到原话后面，原话会保留。':'挑一句放进创作室，想怎么改都行。'}</p>
    ${[...entries].sort(([a],[b])=>Number(b===draft.cover)-Number(a===draft.cover)).map(([key,[title,example]])=> action('inspire',
      `<img src="${image(key)}" alt=""><span><b>${title}</b><small>${example}</small></span>${icon('plus')}`,
      'sample',`data-key="${key}"`)).join('')}`)
}
const pickIcons = {prefer:'tick',must:'lock',exclude:'ban'}
function momentRow(game,moment) {
  const selected = draft.picks.find(p=>p.gameId===game.id && p.momentId===moment.id)?.priority
  const title = modal==='chosen' ? game.title+' · '+kinds[moment.kind] : kinds[moment.kind]
  return `<article class="moment"><span class="kind">${escape(title)}</span>
    <h3>${escape(moment.label)}</h3><p>${escape(startsDeck(game,moment)?'将组牌思路用于短局投递。':moment.description)}</p>
    ${startsDeck(game,moment)?'<p class="mix-note">可以开启原创组牌送货。选牌、判断风力并安排路线。</p>':moment.tag==='unsupported'?'<p class="warning">只记录要求，暂时无法试玩这一项。</p>':''}
    ${modal==='chosen'?offerAlternative(game,moment,selected):''}
    ${moment.tag!=='unsupported'?action('feel','▷  试玩这个变化','link try-one','data-id="'+escape(game.id)+'" data-mid="'+escape(moment.id)+'"'):''}
    <div class="priority" role="group" aria-label="${escape(moment.label)}">
      ${Object.entries(labels).map(([key,text])=>action('pick',icon(pickIcons[key])+text,'choice',
        `data-id="${escape(game.id)}" data-mid="${escape(moment.id)}" data-key="${key}" aria-pressed="${selected===key}"`)).join('')}
    </div></article>`
}
const help = '<p class="help">想要的时刻会尽量保留，锁定的必须满足，排除的不会采用。再点一次可取消。</p>'
function detail(id,preserve=false) {
  const g=games.find(row=>row.id===id)
  if (!g) return
  modal='detail'
  openSheet('detail',g.title,`
    <div class="about volume-head">${official(g)}
      <div class="volume-text">
      <p class="genre-line">${escape([g.en===g.title?'':g.en,g.year,g.genre].filter(Boolean).join(' · '))}</p>
      <p class="summary">${escape(g.summary)}</p>
      </div>
    </div>
    ${roleOptions(g.id)}
    ${readyGame(g)?`<div class="playable-options"><h3>经典创作室 · 可单独试玩</h3>
      ${g.moments.filter(m=>roleForMoment(g,m)).sort((a,b)=>Number(roleForMoment(g,b)===filters.role)-Number(roleForMoment(g,a)===filters.role)).map(m=>momentRow(g,m)).join('')}${help}</div>`:''}
    <div class="about reference-facts">
      <dl>${g.line?'<dt>系列</dt><dd>'+escape(g.line)+(g.sequence?' · 第 '+g.sequence+' 部':'')+'</dd>':''}<dt>平台</dt><dd>${escape(g.platforms.join('、')||'暂无记录')}</dd>
        <dt>商店</dt><dd>${escape(g.stores.join('、')||'暂无记录')}</dd>${g.aliases.length?'<dt>别称</dt><dd>'+escape(g.aliases.filter(x=>x!==g.title&&x!==g.en).slice(0,4).join(' · '))+'</dd>':''}</dl>
      <div class="edition">${g.series&&games.some(x=>x.id!==g.id&&x.series===g.series)?action('series','浏览系列 · '+escape(g.series),'link',`data-term="${escape(g.series)}"`):''}<small>${g.origin==='index'?'Steam 标签索引':'编辑条目'}</small></div>
      <p class="zc-question">${escape(g.question)}</p>
        ${g.url?`<details><summary>资料出处</summary><p class="source"><a href="${escape(g.url)}" target="_blank" rel="noopener noreferrer">打开作品资料 ↗</a></p></details>`:''}
    </div>
    <h3 class="kit-status">仅记入设计单</h3><div class="source-kit">${kitTags(g)}
    <p>在「已选」里可锁定或排除。这里的标签不会直接改变试玩，原作素材也不会导入。</p></div>
    ${g.moments.filter(m=>!m.sourceTag&&!roleForMoment(g,m)).map(m=>momentRow(g,m)).join('')}
    ${!readyGame(g)?'<p class="help">经典创作室暂未提供单项试玩。可用上方分工带到三款造新游。</p>':''}`,
    action('chosen',selectedLabel(),'link')+action('close','继续浏览','soft')+action('create','回到创作','primary'),preserve)
}
function chosen(preserve=false) {
  modal='chosen'
  openSheet('chosen',selectedLabel(),draft.picks.length
    ? action('planner','对照参考的影响 ↗','link')+action('brief','下载参考设计单 ↓','link')+help+refs().map(({game,moment})=>momentRow(game,moment)).join('')
    : '<p>还没有选参考。可以浏览百科，也可以只用一句话开始。</p>',
    action('browse','继续选参考','soft')+action('create','写想法','ghost')+action('preview','融合预览','primary'),preserve)
}
function pick({id,mid,key},confirmed=false) {
  const existing = draft.picks.find(p=>p.gameId===id && p.momentId===mid)
  const priority = existing?.priority===key ? null : key
  if (existing?.priority==='must' && !confirmed) {
    selection={id,mid,key,from:modal}
    const row = resolve(games,existing)
    return openSheet('unlock','解除锁定？',`<p>「${escape(row.moment.label)}」${priority?'将改为“'+labels[priority]+'”':'将从参考中移除'}。</p>`,
      action('cancel-unlock','保留锁定','soft')+action('unlock','确认解除','primary'))
  }
  let next
  try {
    next=change(draft.picks,id,mid,priority)
    if(next.length>24)throw Error('一张制作单最多 24 项，请先取消一项。')
  }
  catch (e) { $('#sheet-note').textContent=e.message; return }
  invalidate()
  draft.picks=next
  persist()
  if (page==='create') {
    drawChips()
    results()
    $('#undo').hidden=!priorDraft
  }
  if (modal==='chosen') chosen(true)
  else detail(id,true)
  const target=Array.from(sheet.querySelectorAll('[data-do="pick"]')).find(b=>
    b.dataset.id===id && b.dataset.mid===mid && b.dataset.key===key)
  target?.focus({preventScroll:true})
}
function list(title, lines, cls='') {
  if (!lines.length) return ''
  return `<section class="explain ${cls}"><h3>${title}</h3><ul>${lines.map(l=>`<li>${escape(l)}</li>`).join('')}</ul></section>`
}
function saveButton() {
  return action('save',icon('save')+'保存作品','ghost')
}
function choicesForPreview(){
  const suggestions=[['route','在岔道选方向，控制速度','我想选航道，控制速度。'],['garden','照着订单配出一篮水果','我想采摘水果，按订单配货。'],['grid','在方格里找齐晶石','我想走格子收集晶石。']]
  return suggestions.map(([key,label,step])=>{
    const text=draft.text+'\n'+step
    const check=makePlan({...draft,text},games,compile)
    if(text.length>MAX_TEXT||!check.playable||check.engine!==key)return ''
    return action('clarify','<img alt="" src="'+image(key)+'"><span>'+label+'</span>'+icon('next'),'sample','data-key="'+key+'" data-step="'+step+'"')
  }).join('')
}
function preview() {
  const selected=pathForDraft()
  if(selected.kind!=='standard')return deliveryPreview(selected)
  const canPlay=plan.playable
  const suggest=!canPlay&&!plan.conflicts.length?choicesForPreview():''
  const snippets=refs().map(({game,moment,priority})=>{
    let text=labels[priority]+' · '+game.title+' / '+moment.label
    if(!canPlay||priority==='exclude'||!['calm','brisk'].includes(moment.tag))return text
    if(params().pace!==moment.tag)return text+'（当前版已改为'+display('pace',params().pace)+'）'
    const input=selected.input
    const reduced=makePlan({...input,picks:input.picks.filter(p=>p.gameId!==game.id||p.momentId!==moment.id)},games,compile)
    if(reduced.playable&&reduced.params.pace===moment.tag){
      text+='（移除仍为'+display('pace',moment.tag)+(priority==='must'?'，锁定后不可改节奏':'，没有额外变化')+'）'
    }
    return text
  })
  const p=canPlay ? params() : null
  const current=canPlay?{engine:plan.engine,params:{...p},chain:plan.chain===true}:null
  stage.innerHTML=`<div class="wrap preview">
    <div class="bar">${action('create',icon('back')+'返回创作','soft')}<span>融合预览</span>${saveButton()}</div>
    <div class="spread">
      <div class="proof">
        ${canPlay?`<figure class="version-shot"><div id="actual-frame"></div><figcaption>第 ${draft.current+1} 版 · 实机首帧</figcaption></figure>`:''}
        <h1>${escape(plan.title || '再确定一下玩法')}</h1>
        <p class="lead">${escape(current?describeRules(current):plan.summary)}</p>
        ${current?'<small>离线作品名《'+escape(downloadTitle(current.engine))+'》</small>':''}
        ${suggest?`<section class="zc-answer"><h3>最想先玩哪一段？</h3><p>选中的动作会补到原话里，你可以再核对还有哪些要求没满足。</p>${suggest}</section>`:''}
        ${canPlay?`<div class="summary-params">${Object.keys(controls).map(k=>`<span>${controls[k][0]} <b>${display(k,p[k])}</b></span>`).join('')}</div>`:''}
        ${draft.current ? `<p>当前为第 ${draft.current+1} 版。相对初版，${differences(draft.editions[0],p).join('，') || '参数不变'}。</p>`:''}
      </div>
      <div class="details">
        ${selected.choice?action('choose-path',selected.retryChange?'航道可重试两次 · 重新选择玩法':'已选航道竞速 · 重新选择玩法','soft'):''}
        ${list('这些要求有冲突',plan.conflicts,'alarm')}
        ${list('还做不到的部分',plan.gaps,'alarm')}
        ${list('需要你决定',plan.questions,'ask')}
        ${!canPlay?'<p class="warning">请先调整原话或参考，再重新预览。</p>':''}
        <section class="explain">
          <h3>你的原话 ${action('edit',icon('edit')+'修改','link')}</h3>
          <p class="quote">${escape(draft.text)||'只用了参考时刻'}</p>
          ${snippets.length?snippets.map(s=>`<p>${escape(s)}</p>`).join(''):''}
          <div class="compare-line">${action('chosen',snippets.length?'调整参考时刻':'添加参考时刻','link')}${action('planner','对照参考的影响 ↗','link')}</div>
        </section>
        ${list('初版采用的内容',plan.applied)}
        <div class="next-step">
          ${canPlay?action('play',(plan.gaps.length?'只试玩已支持部分':'开始试玩')+icon('play'),'primary'):action('edit','修改原话'+icon('arrow'),'primary')}
          ${action('brief','下载参考设计单 ↓','soft')}
          ${action('ideas','看看其他灵感','soft')}
        </div>
      </div>
    </div></div>`
  if(current)stopFrame=mountFrame($('#actual-frame'),current)
}
function tuning() {
  const active=params()
  const edits=differences(active,pending)
  const reasons = new Set()
  const fields=Object.entries(controls).map(([key,[label,choices]])=>{
    return `<fieldset><legend>${label}</legend><div class="choices">
    ${choices.map(([v,name],i)=>{
      const lock=restrictions.get(key+':'+v)
      if (lock) reasons.add(lock)
      return action('tune',(key==='palette'?`<i class="swatch ${v}"></i>`:'')+name,
        'choice',`data-field="${key}" data-i="${i}" aria-pressed="${pending[key]===v}" ${lock?'disabled title="'+escape(lock)+'"':''}`)
    }).join('')}</div></fieldset>`
  }).join('')
  $('#panel').innerHTML=`
    <div class="panel-top"><h2>改一版</h2>${action('versions','第 '+(draft.current+1)+' 版 · 版本记录','link')}</div>
    ${fields}
    ${action('request',icon('spark')+'用一句话微调','link')}
    ${reasons.size?`<small>${escape([...reasons].join('，'))}。回到创作可调整。</small>`:''}
    <p class="changes" aria-live="polite">${edits.length?edits.join('，'):'调一个选项，保留当前版再开一局。'}</p>
    ${action('apply','用新版重玩'+icon('arrow'),'primary',edits.length?'':'disabled')}
    ${edits.length?action('revert','放弃这次调整','soft'):''}`
}
function request() {
  openSheet('request','这一局，你想改什么？',`
    <p>可以说“太飘了”“一局太长”或“换成水墨”。这里能改配色、节奏、失误处理和目标数。</p>
    <label for="tweak" class="sr">微调要求</label>
    <input id="tweak" maxlength="100" placeholder="说说刚才玩起来的感觉…" autocomplete="off">
    <div id="suggestion" aria-live="polite"></div>`,
    action('close','取消','soft')+action('use-tweak','带入调整','primary','disabled'))
  $('#tweak').focus()
}
function checkTweak() {
  const edit=$('#tweak').value.trim()
  const out=$('#suggestion')
  const use=$('[data-do="use-tweak"]')
  use.disabled=true
  out.replaceChildren()
  if (!edit) return
  const result=propose(edit,draft.engine,pending,restrictions,compile)
  if (result.error) {
    out.textContent=result.error
    return
  }
  const delta=differences(pending,result.params)
  out.innerHTML=list('建议调整',delta)+list('需要注意',result.notes,'alarm')
  if (!delta.length) out.insertAdjacentHTML('beforeend','<p>暂时没有可用的变化。试试换个说法。</p>')
  use.disabled=!delta.length
  return result.params
}
async function download(button) {
  if (differences(params(),pending).length) {
    notify('有未应用的调整。请先用新版重玩或放弃调整，再下载。')
    return
  }
  const game={engine:plan.engine,chain:plan.chain===true,params:{...params()}}
  button.disabled=true
  try {
    const {downloadGame}=await import('../lab/export.mjs')
    await downloadGame(game,plan.gaps.length?'-部分试玩':'')
    notify('已请求下载。保存后可直接打开离线 HTML 试玩。')
  } catch {
    notify('下载未能完成。请检查本地导出组件和浏览器下载权限。')
  } finally {
    button.disabled=false
  }
}
function versions() {
  openSheet('versions','版本记录',`<p>选择任一版本，按当时的设置重新开局。</p>`+
    draft.editions.map((p,i)=>action('version',`<span><b>第 ${i+1} 版${i===draft.current?' · 正在试玩':''}</b>
      <small>${Object.keys(controls).map(k=>controls[k][0]+' '+display(k,p[k])).join(' · ')}</small>
      ${i?`<small>与初版相比，${differences(draft.editions[0],p).join('，')||'参数相同'}</small>`:''}</span>${icon('play')}`,
      'saved',`data-i="${i}"`)).reverse().join(''))
}
function windowMode(on) {
  const arena=$('#arena')
  if (!arena) return
  arena.classList.toggle('windowed',on)
  for (const el of document.querySelectorAll('.mast,.playing>.bar,#panel,.skip')) el.inert=on
  $('[data-do="expand"]').innerHTML=icon('expand')+(on?'退出铺满':document.fullscreenEnabled?'全屏':'铺满窗口')
  if (!on) arena.scrollIntoView({block:'nearest'})
  focusGame()
}
async function expand() {
  const arena=$('#arena')
  if (arena.classList.contains('windowed')) return windowMode(false)
  if (document.fullscreenElement) return document.exitFullscreen()
  if (!document.fullscreenEnabled) return windowMode(true)
  try {
    await arena.requestFullscreen()
    focusGame()
  } catch {
    if (arena.isConnected) {
      windowMode(true)
      notify('浏览器未开放全屏，已铺满当前窗口。')
    }
  }
}
function dispose() {
  stopFrame?.();stopFrame=null
  if ($('#arena.windowed')) windowMode(false)
  if ($('#arena #notice')) document.body.append($('#notice'))
  clearInterval(watcher)
  observer?.disconnect()
  instance?.destroy()
  instance=null
}
function start() {
  dispose()
  const host=$('#game')
  host.replaceChildren()
  try {
    instance=mount(host,{...structuredClone(plan),params:{...params()}})
    $('#game-state').textContent='试玩中'
    $('#game-error').hidden=true
    watcher=setInterval(()=>{
      const text=({playing:'试玩中',won:'已过关',lost:'本局结束'})[instance.getState().status] || ''
      if ($('#game-state').textContent!==text) $('#game-state').textContent=text
    },400)
  } catch {
    $('#game-error').hidden=false
    $('#game-state').textContent='暂时无法试玩'
  }
}
function play() {
  pending={...params()}
  stage.innerHTML=`<div class="wrap playing">
    <div class="bar">${action('preview',icon('back')+'返回预览','soft')}<h1>${escape(plan.title)}</h1>${saveButton()}</div>
    <div class="work">
      <section id="arena" aria-label="游戏试玩">
        <div id="game"></div>
        <div id="game-error" hidden><p>试玩没有加载成功，原话和设置已保留。</p>${action('reload','重新加载','ghost')}</div>
        <div class="game-bar"><span id="game-state" role="status"></span>
          ${action('download',icon('download')+'下载试玩','soft','title="下载可直接打开的离线 HTML，只含已应用的游戏设置"')}
          ${action('brief','下载设计单','soft')}
          ${action('reset',icon('reset')+'重玩','soft')}
          ${action('expand',icon('expand')+(document.fullscreenEnabled?'全屏':'铺满窗口'),'soft')}
          ${action('adjust','改一版','ghost')}
        </div>
        <small class="export-caption">离线作品名《${escape(downloadTitle(plan.engine))}》${plan.gaps.length?' · 仅含已支持部分':''}</small>
      </section>
      <aside id="panel" tabindex="-1"></aside>
    </div>
  </div>`
  tuning()
  start()
}
const landscape=matchMedia('(max-height: 500px) and (orientation: landscape)')
function frameGame() {
  if (page==='play' && landscape.matches && !document.fullscreenElement) {
    $('#arena').scrollIntoView({block:'start'})
  }
}
function focusGame() {
  frameGame()
  $('#game [tabindex="0"]')?.focus({preventScroll:true})
}
function loadVersion(i) {
  draft.current = i
  pending={...params()}
  sheet.close()
  persist()
  tuning()
  start()
  $('#arena').scrollIntoView({block:'nearest'})
  focusGame()
}

function saved() {
  const rows = read('shelf',[])
  return Array.isArray(rows)?rows:[]
}
function save() {
  if (page==='play' && differences(params(),pending).length) {
    return notify('请先用新版重玩或放弃调整，再保存作品。')
  }
  const copy={time:Date.now(),title:plan?.title || draft.text.slice(0,24) || '创作草稿',data:draft}
  if (write('shelf',[copy,...saved()])) {
    notify('已保存到本机，可在“我的作品”中恢复。')
    return true
  }
}
function shelf() {
  const rows=saved(),cards=deckShelf()
  openSheet('shelf','我的作品',`
    <p>保存在当前浏览器，包含原话、参考和版本设置。恢复后从新一局开始。</p>
    ${cards}
    ${rows.map((row,i)=>{
      const data=restore(row?.data,games)
      if (!data) return '<p>有一份记录无法读取，已保留原数据。</p>'
      return action('restore',`<img alt="" src="${image(data.engine||data.cover)}"><span><b>${escape(row.title)}</b>
        <small>${escape(data.text.slice(0,42))}</small>
        <small>${new Date(row.time).toLocaleString('zh-CN')} · ${data.editions.length?'第 '+(data.current+1)+' 版':'草稿'}</small></span>${icon('next')}`,
        'saved',`data-i="${i}"`)
    }).join('')||(cards?'':'<div class="empty">还没有单独保存的作品。</div>')}`,
    action('fresh','新建创作','soft')+action('store','保存当前作品','primary',!draft.text.trim()&&!draft.picks.length?'disabled':''))
}
function swap(next) {
  if (!next) return notify('这份记录暂时无法恢复。')
  priorDraft=structuredClone(draft)
  draft=next
  plan=null
  go(next.editions.length?'preview':'create')
}
function tab(inLibrary) {
  for (const b of document.querySelectorAll('.mast nav button')) {
    if ((b.dataset.do==='browse')===inLibrary) b.setAttribute('aria-current','page')
    else b.removeAttribute('aria-current')
  }
}
function prepare() {
  const decision=pathForDraft()
  plan=decision.kind==='standard'?makePlan(decision.input,games,compile):{playable:false,title:decision.kind==='choice'?'待选玩法':'云港邮路 · 原稿'}
  if (!plan.playable) {
    draft.editions=[]
    draft.current=0
    draft.engine=null
    return
  }
  restrictions=limits(decision.input,games,compile,plan.params)
  if(plan.chain)restrictions.set('forgiving:false','连胜保护需要保留失误补救。想试严格模式，请先移除保护。')
  const stale=draft.editions.some(p=>Object.keys(controls).some(key=>restrictions.has(key+':'+p[key])))
  if (stale || draft.engine!==plan.engine || !params() || differences(draft.editions[0],plan.params).length) {
    if (draft.editions.length) notify('初版规则已更新，已按原话重新预览。')
    draft.engine=plan.engine
    draft.editions=[{...plan.params}]
    draft.current=0
  }
}
function go(dest,fromHistory=false) {
  backDetail=null
  sheet.close()
  if (dest==='preview'||dest==='play') {
    if (!draft.text.trim()&&!draft.picks.length) {
      if (!fromHistory && page==='create') return ideas()
      dest='create'
    } else {
      try {
        prepare()
        if (!plan.playable) dest='preview'
      } catch {
        notify('融合预览暂时无法生成，原话已保留。')
        dest='create'
      }
    }
  }
  const browse=dest==='browse'
  const target=browse?'create':dest
  if (page!=='create'||target!==page||!$('#idea')||$('#idea').value!==draft.text || $('#landscape').getAttribute('src')!==image(draft.cover)) {
    dispose()
    page=target
    document.body.dataset.page=page
    if (page==='play') play()
    else if (page==='preview') preview()
    else create()
  } else {
    drawChips()
    results()
    $('#undo').hidden=!priorDraft
  }
  document.title=({create:browse?'游戏百科':'创作室',preview:'融合预览',play:'试玩改版'})[page]+' · 造场'
  tab(browse)
  if (browse) {
    $('#library').scrollIntoView({block:'start'})
    if (matchMedia('(pointer:fine)').matches) $('#query').focus({preventScroll:true})
  } else {
    scrollTo(0,0)
    if (page==='play') focusGame()
    else stage.focus({preventScroll:true})
  }
  const hash=dest==='create'?'':'#'+dest
  if (!fromHistory && hash!==location.hash) history.pushState(null,'',location.pathname+location.search+hash)
  persist()
}
let atlasMix=false
function sampleMix(){
  const ref=atlasMix?[['F2','route'],['west-cyberpunk-2077','neon'],['cod-bo6','brisk']]:[['E2','garden'],['F1','neon'],['BAL','chain']]
  const picks=ref.map(([gameId,tag])=>({gameId,momentId:games.find(g=>g.id===gameId).moments.find(m=>m.tag===tag).id,priority:'must'}))
  priorDraft=structuredClone(draft)
  draft={...project(),cover:atlasMix?'route':'garden',text:'我想玩一小局，目标 3 个。',picks}
  go('preview')
}
const INTAKE='zaochang.intake.v1', PLAN_INPUT='zaochang.planner.v1'
let incoming
function pathForDraft(){
  return chooseGame(draft,draft.choice)
}
function deliveryPreview(decision) {
  const choosing=decision.kind==='choice'
  const deck=decision.plan
  const available=deck?.status==='ready'
  const split=choosing&&decision.canSelect
  const explain=split?'先做一款。另一种玩法会留在原稿里，随时可以回来换。':choosing?decision.reason:available?deck.summary:'保留原稿。修改下方条件后再开始，不会改成其他玩法。'
  const cards=split?['deck','route'].map(key=>{
    const branch=chooseGame(draft,key)
    const check=branch.plan||makePlan(branch.input,games,compile)
    return `<section class="deck-offer"><h3>${key==='deck'?'组牌送货':'航道竞速'}</h3><p>${escape(check.summary||check.gaps[0]||'确认后核对可用设置')}</p>${action('choose-path',key==='deck'?'选组牌送货':branch.retryChange?'选航道 · 接受两次重试':'选航道竞速','primary','data-key="'+key+'"')}</section>`
  }).join(''):''
  const details=refs().map(({game,moment,priority})=>labels[priority]+' · '+game.title+' / '+moment.label)
  stage.innerHTML=`<div class="wrap preview delivery-decision">
   <div class="bar">${action('create',icon('back')+'返回创作','soft')}<span>融合预览</span>${action('save',icon('save')+'保存原稿','ghost')}</div>
   <div class="spread">
   <div class="proof">
    <h1>${split?'先做哪一种玩法？':choosing?'请再确定一下范围':'云港邮路'}</h1>
    <p class="lead">${escape(explain)}</p>
    ${cards}
    ${available?'<section class="deck-offer"><h3>组牌送货</h3><p>选近岸或跨岭，出一张牌投递。每站选一张新牌加入下一手。送完最后一单时，金币也要达标。</p>'+action('check-deck','开始试玩与改版'+icon('play'),'primary')+'</section>':''}
    ${decision.choice?action('choose-path','重新选择玩法','link'):''}
   </div>
   <div class="details">
    ${deck?list('冲突',deck.conflicts,'alarm')+list('还做不到的部分',deck.gaps,'alarm')+list('需要你决定',deck.questions,'ask'):''}
    <section class="explain"><h3>你的原话 ${action('edit',icon('edit')+'修改','link')}</h3>
     <p class="quote">${escape(draft.text)||'只用了参考时刻'}</p>
     ${details.map(s=>'<p>'+escape(s)+'</p>').join('')}
     ${action('chosen',details.length?'调整参考时刻':'添加参考时刻','link')}
    </section>
    ${deck?list('采用的内容',deck.applied):''}
    <div class="next-step">${!available&&!split?action('edit','修改原话','primary'):''}
    ${action('brief','仅保存需求单 ↓','soft')}</div>
   </div></div></div>`
}
function checkDeck(){
 const selected=pathForDraft()
 if(selected.kind!=='deck'||!selected.plan?.playable)return notify('先确认本次可制作的内容。')
 try{
  sessionStorage.setItem('zaochang.deck.v1',JSON.stringify({...selected.input,original:selected.original,choice:selected.choice}))
  location.assign('/production/deck/?brief=1')
 }catch{notify('无法转交这份需求。原稿已保留。')}
}
function deckShelf(){
  try{
    const rows=JSON.parse(localStorage.getItem('zaochang.deck.shelf.v1')||'[]')
    if(!Array.isArray(rows))return ''
    return rows.filter(r=>typeof r?.id==='string'&&/^[A-Za-z0-9-]{1,96}$/.test(r.id)&&typeof r.brief?.original?.text==='string').map(row=>
      action('open-deck','<span><b>云港邮路 · 组牌送货</b><small>'+escape(row.brief.original.text.slice(0,42))+'</small><small>'+new Date(row.updatedAt).toLocaleString('zh-CN')+' · '+escape(row.brief.version?.id||'本机存档')+'</small></span>'+icon('next'),'saved','data-key="'+row.id+'"')
    ).join('')
  }catch{return ''}
}
function openPlanner(){
 try{
  const next=JSON.stringify({text:draft.text,picks:draft.picks})
  sessionStorage.setItem(PLAN_INPUT,next)
  location.assign('/fusion/planner/')
 }catch{notify('暂时无法将设计单带到对照页。你的草稿仍保留在本页。')}
}
function finishIntake(){
 try{sessionStorage.removeItem(INTAKE)}catch{}
 incoming=null
}
function acceptIntake(){
 if(!incoming)return
 const next=incoming
 const same=next.text===draft.text&&JSON.stringify(next.picks)===JSON.stringify(draft.picks)
 if(!same){
  if(!write('draft',next)){
    if(sheet.open)$('#sheet-note').textContent='浏览器无法保存设计单。请检查存储空间后重试。'
    else {route();notify('设计单尚未写入，请检查存储空间。')}
    return
  }
  priorDraft=structuredClone(draft)
  draft=next;plan=null
 }
 finishIntake()
 go('preview')
}
function receiveIntake(url){
 url.searchParams.delete('intake')
 url.hash=''
 history.replaceState(null,'',url)
 try{
  const packet=JSON.parse(sessionStorage.getItem(INTAKE))
  if(!Array.isArray(packet?.picks)||packet.picks.length>24)throw Error()
  incoming=restore({...project(),text:packet.text,picks:packet.picks},games)
  if(!incoming||(!incoming.text.trim()&&!incoming.picks.length))throw Error()
 }catch{
  incoming=null;route();notify('未找到有效的新需求，原稿已保留。请从引导或参考对照重新带入。')
  return
 }
 if((!draft.text.trim()&&!draft.picks.length)||(incoming.text===draft.text&&JSON.stringify(draft.picks)===JSON.stringify(incoming.picks)))return acceptIntake()
 route()
 openSheet('incoming','先保留当前草稿','<p>新设计单包含 '+count(incoming.picks)+' 款参考。打开前会把当前草稿保存到「我的作品」。</p><p class="summary">'+escape(incoming.text||'只选了参考作品')+'</p>',
  action('keep-current','继续原稿','soft')+action('use-incoming','保存原稿并打开','primary'))
}
function startup() {
  const url=new URL(location.href)
  if(url.searchParams.get('intake')==='1')return receiveIntake(url)
  atlasMix=url.searchParams.get('mix')==='atlas'
  if (atlasMix||url.searchParams.get('mix')==='1') {
    url.searchParams.delete('mix')
    history.replaceState(null,'',url)
    if(!draft.text.trim()&&!draft.picks.length)return sampleMix()
    route()
    return openSheet('mix','保留手上的草稿', '<p>三款融合示例将打开一个新项目，当前草稿可以先收进“我的作品”。</p>',action('close','继续原稿','soft')+action('sample-mix','存原稿并打开示例','primary'))
  }
  const key=url.searchParams.get('seed')
  const library=url.searchParams.get('view')==='library'
  if (!Object.hasOwn(engines,key) && !library) return route()
  // Consume entry hints once so refreshing cannot put back a replaced example.
  url.searchParams.delete('seed')
  url.searchParams.delete('view')
  if (library && url.searchParams.has('q')) {
    filters.query=url.searchParams.get('q').slice(0,160)
    url.searchParams.delete('q')
  }
  if (library && !url.hash) url.hash='browse'
  history.replaceState(null,'',url)
  if (library || url.hash) return route()
  if (!draft.text.trim() && !draft.picks.length) {
    draft.cover=key
    draft.text=engines[key][1]
  } else if (draft.text!==engines[key][1] || draft.picks.length) {
    route()
    openSheet('seed','已有一份本地草稿',`<p>要把下面的例句补到原话后面吗？已选参考会保留。</p>
      <p class="summary">${engines[key][1]}</p>`,
      action('close','继续原稿','soft')+action('inspire','追加例句','ghost',`data-key="${key}"`)+action('seed','存原稿再新建','primary',`data-key="${key}"`))
    return
  } else draft.cover=key
  route()
}
function route() {
  const key=location.hash.slice(1)
  go(['browse','preview','play'].includes(key)?key:'create',true)
}
function handle(b) {
  $('#notice').textContent=''
  const d=b.dataset
  const i=Number(d.i)
  switch (d.do) {
    case 'create': case 'preview': case 'play': case 'browse': return go(d.do)
    case 'edit': go('create'); $('#idea').focus({preventScroll:true}); break
    case 'ideas': ideas(); break
    case 'inspire': suggest(d.key); break
    case 'clarify':
      if(!Object.hasOwn(engines,d.key)||!d.step||draft.text.length+1+d.step.length>MAX_TEXT)return
      priorDraft=structuredClone(draft)
      draft.cover=d.key
      updateText(draft.text+'\n'+d.step)
      go('preview')
      break
    case 'undo': if (priorDraft) swap(priorDraft); break
    case 'theme': applyTheme(theme()==='paper'?'night':'paper');write('theme',theme()); break
    case 'cover': switchCover(d.key); break
    case 'spot': jumpTo(d.term,d.term==='地平线'||d.term==='极限竞速 地平线'); break
    case 'series': if(!sheet.open&&filters.series===d.term){delete filters.series;delete filters.line;limit=12;results()}else jumpTo(d.term,true);break
    case 'brief': brief(); break
    case 'accept-scope': brief('accept'); break
    case 'intent': brief('intent'); break
    case 'missing': {
      const add=(draft.text.trim()?'\n':'')+'想参考《'+(filters.query||'')+'》的'
      if(filters.query && draft.text.length+add.length<=MAX_TEXT) {priorDraft=structuredClone(draft);updateText(draft.text+add)}
      go('create');$('#idea').focus({preventScroll:true});break
    }
    case 'keyword-only':filters={query:filters.query||''};limit=12;results();break
    case 'drop-filter':
      delete filters[d.key]
      if(d.key==='series')delete filters.line
      limit=12;results();break
    case 'line': filters.line=d.key;filters.series='使命召唤';limit=12;results();break
    case 'use-forge':
      changeRole(d.id,i)
      sheet.close()
      drawChips()
      results()
      break
    case 'undo-role':undoRoles();drawChips();results();break
    case 'clear-roles':clearRoles();drawChips();results();break
    case 'find-role':
      filters={...filters,role:['play','art','feel'][i],query:''};limit=12
      // Keep the author's platform, genre and art filters. The query was the previous title.
      if(filters.series){filters.series='';notify('已移除上一款的系列限制，其余筛选保留。')}
      $('#query').value='';results();$('#query').focus();break
    case 'random-trio':return randomTrio()
    case 'role': filters.role=filters.role===d.key?'':d.key;limit=12;results();break
    case 'scope': filters.scope=d.key;limit=12;results();break
    case 'genre': filters.group=filters.group===d.key?'':d.key;limit=12;results();break
    case 'clear':
      filters={}; limit=12
      for (const el of document.querySelectorAll('.filters input,.filters select')) el.value=''
      $('#momentsOnly').checked=false
      results(); $('#query').focus(); break
    case 'more':
      limit+=12
      results()
      $('#results').children[limit-12]?.focus()
      break
    case 'feel': {
      const g=games.find(g=>g.id===d.id)
      const tag=g?.moments.find(m=>m.id===d.mid)?.tag
      const preferred=g?.moments.find(m=>Object.hasOwn(engines,m.tag))?.tag
      try{tryMoment(tag,preferred)}catch{notify('互动示意未能载入')}
      break
    }
    case 'detail': backDetail=d.id; detail(d.id); break
    case 'chosen': chosen(); break
    case 'alternative':alternative(d);break
    case 'confirm-alternative':alternative(selection,true);break
    case 'pick': pick(d); break
    case 'cancel-unlock': selection.from==='chosen'?chosen():detail(selection.id); break
    case 'unlock': modal=selection.from; pick(selection,true); break
    case 'close': sheet.close(); break
    case 'reload': location.reload(); break
    case 'save': save(); break
    case 'shelf': shelf(); break
    case 'store': sheet.close();save();break
    case 'restore': swap(restore(saved()[i]?.data,games)); break
    case 'fresh': swap(project()); break
    case 'choose-path':
      invalidate()
      if(['route','deck'].includes(d.key))draft.choice=d.key
      go('preview')
      break
    case 'open-deck': location.assign('/production/deck/?saved='+encodeURIComponent(d.key)); break
    case 'check-deck':checkDeck();break
    case 'planner':openPlanner();break
    case 'keep-current':finishIntake();sheet.close();break
    case 'use-incoming':if(incoming&&save())acceptIntake();break
    case 'sample-mix': if(save())sampleMix();break
    case 'seed': if (save()) swap({...project(),cover:d.key,text:engines[d.key][1]}); break
    case 'versions': versions(); break
    case 'version': loadVersion(i);break
    case 'adjust': $('#panel').focus();$('#panel').scrollIntoView({block:'start'});break
    case 'reset': instance?.reset();focusGame();break
    case 'request': request();break
    case 'download': download(b);break
    case 'use-tweak': {
      const next=checkTweak()
      if (next) { pending={...next};sheet.close();tuning();$('[data-do="apply"]').focus() }
      break
    }
    case 'expand': expand().catch(()=>notify('可按退出键离开全屏。'));break
    case 'tune':
      pending[d.field]=controls[d.field][1][i][0]
      tuning()
      $(`[data-field="${d.field}"][data-i="${i}"]`).focus({preventScroll:true})
      break
    case 'revert': pending={...params()};tuning();$('[data-do="request"]').focus({preventScroll:true});break
    case 'apply': draft.editions.push({...pending}); loadVersion(draft.editions.length-1);break
  }
}
async function boot() {
  applyTheme(read('theme','night'))
  $('[data-icon="folder"]').innerHTML=icon('folder')
  try {
    const modules=await Promise.all([
      import('../library/explore.mjs'),import('../production/index.mjs'),fetch('/covers/index.json').then(r=>r.ok?r.json():{}).catch(()=>({}))
    ])
    coverSources=Object.assign(Object.create(null),modules[2])
    games=modules[0].games
    ;({compile,search}=modules[0])
    groups=[...new Set(games.map(g=>g.group))]
    chartDate=modules[0].stats.chart
    mount=modules[1].mount
  } catch {
    stage.innerHTML='<div class="wrap empty"><h2>创作组件还没准备好</h2><p>请确认本地服务和创作文件完整，再重新打开。</p>'
      +action('reload','重新加载','ghost')+'</div>'
    $('[data-do="reload"]').onclick=()=>location.reload()
    return
  }
  const cached=read('draft',null)
  draft=restore(cached,games)
  if (!draft) {
    draft=project()
    if (cached) {
      const preserved=write('invalid-'+Date.now(),cached)
      if (typeof cached.text==='string') draft.text=cached.text.slice(0,MAX_TEXT)
      if (preserved) notify('旧版参考或设置无法读取，已保留备份。请核对原话。')
    }
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('button[data-do]')
    if (b && !b.closest('#game')) handle(b)
  })
  document.addEventListener('input',e=>{
    const el=e.target
    if (el.id==='idea') updateText(el.value)
    if (el.id==='tweak') checkTweak()
    if (['query','platform','store','momentsOnly','art','play'].includes(el.id)) {
      if(el.id==='query'){delete filters.series;delete filters.line}
      filters[el.id]=el.type==='checkbox'?el.checked:el.value
      limit=12
      results()
    }
  })
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape' && $('#arena.windowed')) windowMode(false)
    if (!e.isComposing && e.target.id==='idea' && (e.ctrlKey||e.metaKey) && e.key==='Enter') {
      e.preventDefault()
      go('preview')
    }
  })
  landscape.addEventListener('change',frameGame)
  document.addEventListener('fullscreenchange',()=>{
    if (!document.fullscreenElement) {
      if ($('#arena #notice')) document.body.append($('#notice'))
      frameGame()
    }
    const b=$('[data-do="expand"]')
    if (b) b.innerHTML=icon('expand')+(document.fullscreenElement?'退出全屏':'全屏')
  })
  sheet.addEventListener('close',()=>{
    if (sheet.open) return
    stopMixer?.();stopMixer=null;offered=null
    if (page==='preview' && !plan) go('preview')
    else if (page==='create' && backDetail && !document.activeElement?.closest('button')) {
      Array.from(document.querySelectorAll('.row')).find(el=>el.dataset.id===backDetail)?.focus({preventScroll:true})
    }
    backDetail=null
  })
  history.scrollRestoration='manual'
  window.addEventListener('popstate',route)
  window.addEventListener('pagehide',dispose)
  window.addEventListener('pageshow',e=>{if(e.persisted){page=null;route()}})
  startup()
}
boot()
