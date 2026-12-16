import {feed,lookup,labels,toPath as studioPath,href as studioHref,shelf,bookmarks,saveBookmarks,putLocal} from './model.mjs'
import {decorate} from '../forge/finish.mjs'
import {questScreen} from '../forge/visual-choice/screen.mjs'
import {withQuestArt} from '../forge/visual-choice/live/draw.mjs'
import {mountPlayer} from '../forge/host-player.mjs'
import {openingPrompt} from '../forge/first-prompt/index.mjs'
import {createGestures} from '../forge/controls.mjs'
import {editsFor} from './quick-edits.mjs'
import {moments,momentTime} from './moments.mjs'
import {takeOver} from './takeover.mjs'
import {starts as filmStages} from './portable/choice/start.mjs'
import {liveCapture} from './portable/transfer.mjs'
import {installDecisions} from './decisions.mjs'
import {installCardPeek} from './peek.mjs'
import {clipFile} from './series.mjs'
import {goalUnit} from './portable/notice.mjs'
import {clipCode,installFinder} from './finder.mjs'
import {tideFeature} from './tide-feature.mjs'
const kit=location.protocol==='file:'?globalThis.__ZC_OFFLINE__:undefined
const href=id=>kit?'?clip='+encodeURIComponent(id):studioHref(id)
const toPath=(recipe,id)=>kit?studioPath(recipe,id).replace('/studio/forge/','./editor.html'):studioPath(recipe,id)
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const escape=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const signs={
  pause:'M8 5v14M16 5v14',play:'M6 4l13 8-13 8z',plus:'M12 4v16M4 12h16',
  prev:'M14.5 5 7 12l7.5 7',next:'M9.5 5 17 12l-7.5 7',
  expand:'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5',
  mark:'M6 4q0-1 2-1h8q2 0 2 1v17l-6-4-6 4z',
  moon:'M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  case:'M3 7h18v13H3zM9 7V4h6v3M3 12l9 2 9-2',
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+signs[k]+'"/></svg>'
// Original channel marks. They represent editorial series, never third party people.
const marks={
  court:'<circle cx="32" cy="32" r="22"/><path d="M11 32h42M31 10v44M16 15q19 16 0 34m32-34q-19 16 0 34" stroke="currentColor" stroke-width="3" fill="none"/>',
  ledger:'<path d="m14 9 6 5 6-5 6 5 6-5 6 5 6-5v46l-6-5-6 5-6-5-6 5-6-5-6 5Z"/><path d="M21 23h22M21 32h22M31 41h12" stroke="currentColor" stroke-width="4"/>',
  mail:'<path d="M10 23 13 9l14 10h10L51 9l3 14v25H10Z"/><path d="m11 27 21 12 21-12" fill="none" stroke="currentColor" stroke-width="4"/>',
  rhythm:'<path d="M7 26h12l7-13 7 26 7-16 7 7 10-1v6H44l-3-4-10 23-7-26-2 4H7Z"/>',
  hand:'<path d="M7 19 28 9l5 10H18v30L7 19Z"/><rect x="22" y="13" width="32" height="42" rx="6"/><path d="m38 21 9 13-9 13-9-13Z" fill="currentColor"/>',
  beat:'<path d="M28 15 49 10V40H44V20L32 23V43H27Z"/><ellipse cx="22" cy="44" rx="9" ry="7"/><ellipse cx="42" cy="40" rx="9" ry="7"/>',
  wait:'<path d="M10 23H20L25 16H40L44 23H54V48H10Z"/><circle cx="32" cy="35" r="10" fill="currentColor"/><circle cx="32" cy="35" r="6"/>',
  pack:'<path d="M9 21 31 10 55 21 32 31ZM10 25 30 35V55L10 44ZM54 25 34 35V55L54 44Z"/>',
  move:'<path d="M11 11H30V30H11ZM34 11H53V30H34ZM11 34H30V53H11Z"/><circle cx="44" cy="44" r="10"/>',
  chase:'<path d="M10 15 22 22Q32 17 42 22L54 15 51 37Q50 50 32 50T13 37Z"/><circle cx="24" cy="33" r="3" fill="currentColor"/><circle cx="40" cy="33" r="3" fill="currentColor"/><path d="m28 39 4 3 4-3" stroke="currentColor" fill="none" stroke-width="2"/>',
  wick:'<path d="M12 22 32 11 52 22H12Zm6 4h28l3 16-8 6H23l-8-6Zm10 25h8v5h-8Z"/><path d="M33 27q-14 15-1 15 9 0 1-15" fill="currentColor"/>',
  copilot:'<rect x="9" y="20" width="46" height="23" rx="11"/><path d="M19 14h26l9 17H10z"/><path d="M10 43h44" stroke-width="4" stroke="currentColor"/>',
  steps:'<path d="M7 44h9v-9h9v-9h10v-9h9V8h10v44H7Z"/><circle cx="17" cy="19" r="7"/>',
  tower:'<path d="M7 35 57 8 41 55l-9-18-14 12 3-13Z"/><path d="m21 36 30-22-19 23" fill="none" stroke="currentColor" stroke-width="2"/>',
  scenery:'<circle cx="42" cy="18" r="10"/><path d="M4 50 22 17l11 21 8-10 19 22Z"/>',
  stars:'<path d="m32 4 7 17 20 1-15 13 5 21-17-11-18 11 6-21L4 22l20-1Z"/>',
  release:'<rect x="10" y="19" width="44" height="28" rx="13"/><path d="M24 19V9h16v10Z"/><path d="M25 39h14" stroke="currentColor" stroke-width="3"/>'
}
const avatar=c=>'<svg viewBox="0 0 64 64" class="face" style="color:'+c.color+'" aria-hidden="true"><rect width="64" height="64" rx="20" fill="currentColor"/><g fill="#101c22">'+marks[c.id]+([ 'copilot','release','stars'].includes(c.id)?'<g fill="currentColor"><ellipse cx="25" cy="31" rx="3" ry="4"/><ellipse cx="39" cy="31" rx="3" ry="4"/></g>':'')+'</g></svg>'
const tag=(s)=>'<span>'+escape(s)+'</span>'
const line=c=>avatar(c)+'<div><b>'+escape(c.name)+'</b><small>造场出品</small></div>'
const film=$('#film'),media=$('#media'),grid=$('#grid')
installCardPeek({grid,film})
let kind='all',active,queue=feed,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
let heroVisible=true,auto=false,wanted,instance,serial=0,timer,likes=bookmarks()
const tkey='zaochang.studio.v1.theme'
function theme(light){
  document.documentElement.dataset.theme=light?'paper':'night'
  $('meta[name=theme-color]').content=light?'#f5f3eb':'#0b1119'
  $('#theme').innerHTML=icon(light?'moon':'sun')
}
try{theme(JSON.parse(localStorage.getItem(tkey))==='paper')}catch{theme(false)}
$('#theme').onclick=()=>{theme(document.documentElement.dataset.theme!=='paper');try{localStorage.setItem(tkey,JSON.stringify(document.documentElement.dataset.theme))}catch{}}
for(const id of ['prev','next','expand'])$('#'+id).innerHTML=icon(id)
$('#mine').innerHTML=icon('case')+'我的改版'
$('#favorite').innerHTML=icon('mark')
$('#play').innerHTML=icon('play')+'从头试玩'
$('#orchard').hidden=!!kit
$('#mine').hidden=!!kit
function toast(message){
  clearTimeout(timer)
  $('#toast').textContent=message;$('#toast').hidden=false
  timer=setTimeout(()=>$('#toast').hidden=true,2400)
}
function clock(time){return !Number.isFinite(time)?'0:00':Math.floor(time/60)+':'+String(Math.floor(time%60)).padStart(2,'0')}
function progress(){
  $('#elapsed').textContent=clock(media.currentTime)
  $('#duration').textContent=clock(media.duration)
  const pct=media.duration?media.currentTime/media.duration:0
  $('#scrub').value=Math.round(pct*1000)
  $('#scrub').style.setProperty('--played',pct*100+'%')
}
function sync(){
  const p=media.paused
  $('#toggle').innerHTML=icon(p?'play':'pause')
  $('#toggle').setAttribute('aria-label',p?'播放片段':'暂停片段')
}
const spotlight=!kit&&['127.0.0.1','localhost','[::1]'].includes(location.hostname)?tideFeature({onFocus:pauseClip,release:()=>resume()}):null
const able=()=>active&&!spotlight?.busy()&&kind!=='mine'&&heroVisible&&!document.hidden&&!document.querySelector('dialog[open]')
async function resume(){
  if(!able()||paused||!media.getAttribute('src'))return
  try{await media.play()}catch(e){if(e.name!=='AbortError'&&able())$('#restart').hidden=false}
}
function pauseClip(){media.pause();sync()}
function toggle(){
  paused=!media.paused
  if(!paused)spotlight?.relinquish()
  if(paused)pauseClip()
  else {$('#restart').hidden=true;resume()}
}
$('#toggle').onclick=media.onclick=$('#restart').onclick=toggle
media.onplay=()=>{$('#restart').hidden=true;sync()}
media.onpause=sync
media.onloadedmetadata=media.ontimeupdate=progress
media.onended=()=>{if(auto&&active&&queue.length>1&&able())step(1)}
media.onerror=()=>{if(media.getAttribute('src')){film.classList.add('no-film');$('.flag').textContent='画面预览';$('#restart').hidden=true}}
$('#scrub').oninput=e=>{if(media.duration)media.currentTime=Number(e.target.value)*media.duration/1000}
$('#expand').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen()
    else if(film.requestFullscreen)await film.requestFullscreen()
    else if(media.webkitEnterFullscreen)media.webkitEnterFullscreen()
    else toast('可将手机横过来观看')}
  catch{toast('浏览器暂不支持全屏')}
}
$('#continuous').onclick=()=>{
  auto=!auto;$('#continuous').setAttribute('aria-pressed',String(auto))
  media.loop=!auto||queue.length<2
  if(auto){paused=false;resume()}
}
document.addEventListener('visibilitychange',()=>document.hidden?pauseClip():resume())
new IntersectionObserver(([entry])=>{
  heroVisible=entry.isIntersecting&&entry.intersectionRatio>.23
  if(!heroVisible)pauseClip();else resume()
},{threshold:[0,.25,.5]}).observe(film)
function favorite(){
  if(!active)return
  const on=likes.has(active.id)
  $('#favorite').setAttribute('aria-pressed',String(on))
  $('#favorite').setAttribute('aria-label',on?'取消收藏':'收藏此片段')
  $('#favorite').title=on?'取消收藏':'收藏此片段'
}
$('#favorite').onclick=()=>{
  const list=new Set(likes)
  if(list.has(active.id))list.delete(active.id);else list.add(active.id)
  if(!saveBookmarks(list))return toast('本机无法存储，请检查浏览器设置')
  likes=list;favorite();toast(likes.has(active.id)?'已收藏到当前浏览器':'已取消收藏')
  if(kind==='favorites')select('favorites')
}
function card(p){
  return '<button class="card" data-id="'+p.id+'"><div class="thumb"><img src="'+clipFile(p.id)+'.jpg" alt="" loading="lazy">'+
    '<span>'+icon('play')+escape(labels[p.config.engine])+'</span></div><div class="info">'+avatar(p.channel)+
    '<div><h3>'+escape(p.caption)+'</h3><small>'+escape(p.channel.name)+' · 造场出品 · '+clipCode(p.id)+'</small></div></div></button>'
}
// Offer real one-step edits. The same validated link preserves the source,
// author choices and undo path when opened in the independent editor.
function showEdits(id){
  const buttons=$('#edit-examples')
  buttons.replaceChildren()
  for(const item of editsFor(lookup.get(id))){
    const a=document.createElement('a'),tag=document.createElement('small'),label=document.createElement('strong')
    tag.textContent=item.label;label.textContent=item.action
    a.dataset.variant=item.key;a.title=item.tip
    a.href=toPath(item.recipe,id)
    a.append(tag,label)
    buttons.append(a)
  }
  $('#fast-edits').hidden=!buttons.childElementCount
}
function show(item,scroll=false){
  if(!item)return
  if(active&&item!==active)spotlight?.show(false)
  active=item
  const {id,config,recipe,channel,caption,challenge,title}=item
  document.title=title+' · 造场发现'
  media.pause();film.classList.remove('no-film')
  media.poster=clipFile(id)+'.jpg';media.src=clipFile(id)+'.mp4'
  media.muted=true;media.loop=!auto||queue.length<2
  $('#restart').hidden=!paused
  $('.flag').innerHTML='<i></i> 实机片段 · 自动回放'
  $('#byline').innerHTML=line(channel)+icon('next')
  $('#byline small').innerHTML='造场出品 · <span>片号 </span>'+clipCode(id)
  $('#byline').setAttribute('aria-label','查看造场栏目 '+channel.name+'，片号 '+clipCode(id))
  $('#topic').textContent='# '+item.tag
  $('#caption').replaceChildren()
  for(const line of caption.match(/[^，！。！？、]+[，！。！？、]?/gu)||[caption]){
    const fragment=document.createElement('span');fragment.textContent=line;$('#caption').append(fragment)
  }
  const moment=moments.get(id)
  $('#challenge').textContent=moment?.tease??challenge
  $('#clutch').hidden=!moment
  const canIssue=Object.hasOwn(filmStages,id)
  $('#decide').href=(kit?'./choose.html':'./decide/')+(canIssue?'?piece='+id:'')
  $('#clutch b').textContent=moment?(moment.frame/30).toFixed(2)+' s':''
  $('#features').innerHTML=[config.engine,config.world,config.feel].map(k=>tag(labels[k])).join('')
  $('#remix').href=toPath(recipe,id)
  // The offline bundle can finish loading after the shell is painted.
  // Offer controls only after we know which clip their actions belong to.
  $('#feature').removeAttribute('inert')
  $('#feature').removeAttribute('aria-busy')
  promptDecision(item)
  showEdits(id)
  $('#quote-route').hidden=$('#price-route').hidden=$('#market-route').hidden=config.engine!=='workshop'
  $('#position').textContent=String(queue.indexOf(item)+1).padStart(2,'0')+' / '+String(queue.length).padStart(2,'0')
  $('#position').title='当前列表中的播放顺序。固定片号是 '+clipCode(id)
  for(const id of ['prev','next','continuous'])$('#'+id).disabled=queue.length<=1
  favorite();progress();sync()
  $('#feature').hidden=false;$('.empty').hidden=true
  const idx=queue.indexOf(item), rest=queue.slice(idx+1).concat(queue.slice(0,idx))
  grid.innerHTML=rest.map(card).join('')
  $('.row').hidden=!rest.length
  $('#more-title').textContent=kind==='favorites'?'更多收藏':'接着刷'
  $('#scope').textContent='点开看实机，也能接着改'
  if(!spotlight?.visible())history.replaceState(null,'',href(id)+(kind==='all'?'':'&kind='+kind))
  else {history.replaceState(null,'',location.pathname);document.title='发现 · 造场'}
  if(scroll)window.scrollTo({top:0,behavior:'instant'})
  resume()
}
function step(dir){
  if(!active||queue.length<2)return
  show(queue[(queue.indexOf(active)+dir+queue.length)%queue.length],!document.fullscreenElement)
}
$('#prev').onclick=()=>step(-1)
$('#next').onclick=()=>step(1)
function hideOffers(){
  for(const id of ['decision','fast-edits','market-route','price-route','quote-route'])$('#'+id).hidden=true
}
function empty(title,desc){
  hideOffers()
  active=null;pauseClip();media.removeAttribute('src');media.load()
  $('#feature').hidden=$('.row').hidden=true;grid.replaceChildren()
  $('.empty').hidden=false;$('.empty h2').textContent=title;$('.empty p').textContent=desc
}
function personal(){
  hideOffers()
  active=null;pauseClip();$('#feature').hidden=true
  history.replaceState(null,'','?kind=mine');document.title='我的改版 · 造场'
  const rows=shelf()
  if(!rows.length)return empty('还没存下你的第一版','选一段喜欢的片段，点「做我的版本」，改一个地方就能保存。')
  $('.empty').hidden=true;$('.row').hidden=false;$('#more-title').textContent='我的改版'
  $('#scope').textContent='仅此浏览器可见'
  grid.innerHTML=rows.map((row,i)=>'<article class="edit-card"><a href="'+escape(row.path)+'"><div class="thumb"><canvas width="960" height="540" data-still="'+i+'"></canvas><span>继续编辑 ↗</span></div><h3>'+escape(row.title)+'</h3></a><small>已改 '+row.changes.join('、')+' · 来自 '+escape(lookup.get(row.postId).channel.name)+'</small><div class="tools"><button data-try="'+i+'">试玩</button><button data-remove="'+i+'">移出列表</button></div></article>').join('')
  const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){
    const c=e.target,row=rows[Number(c.dataset.still)];observer.unobserve(c)
    import('../../production/forge/'+row.config.engine+'/index.mjs').then(({createScene})=>{if(c.isConnected)decorate(withQuestArt(createScene),!!row.layered)(row.config).draw(c.getContext('2d'))})
  }},{rootMargin:'150px'})
  for(const c of $$('[data-still]'))observer.observe(c)
  for(const b of $$('[data-try]'))b.onclick=()=>{
    const row=rows[+b.dataset.try];begin({...row,id:row.postId,challenge:'你的改版 · '+row.changes.join('、')})
  }
  for(const b of $$('[data-remove]'))b.onclick=()=>{
    const target=rows[+b.dataset.remove]
    if(b.dataset.confirm!=='true'){b.textContent='确认移出？';b.dataset.confirm='true';return}
    if(putLocal('edits',shelf().filter(x=>x.path!==target.path).map(({path})=>({path}))))personal()
    else toast('本机保存失败')
  }
}
function select(next,id){
  kind=next
  spotlight?.show(next==='all'&&!id)
  for(const b of $$('[data-kind],#mine'))b.setAttribute('aria-pressed',String(b.id==='mine'?next==='mine':next===b.dataset.kind))
  if(kind==='mine')return personal()
  queue=feed.filter(p=>kind==='all'||(kind==='favorites'?likes.has(p.id):p.config.engine===kind))
  if(!queue.length){
    history.replaceState(null,'','?kind=favorites')
    return empty('有意思的片段，先攒在这儿','点画面右上角的收藏图标，下次回来继续玩。收藏只保存在这台设备上。')
  }
  show(queue.find(p=>p.id===id)??queue[0])
}
$('#mine').onclick=()=>select('mine')
$('#go').onclick=()=>select('all')
const favTab=$('[data-kind="favorites"]')
const shortNames={sport:'球场',merge:'消除',logic:'机关',settle:'建城',pulse:'节拍',quest:'组队',stealth:'潜行',idle:'工厂',story:'剧情',workshop:'开店',deck:'卡牌',aim:'摄影',duel:'对招',tactics:'棋盘',collect:'整理',circuit:'解谜'}
for(const engine of new Set(feed.map(p=>p.config.engine))){
  if($('[data-kind="'+engine+'"]'))continue
  const b=document.createElement('button')
  b.dataset.kind=engine;b.textContent=shortNames[engine]||labels[engine]
  favTab.before(b)
}
installFinder({feed,labels,shortNames,moments,clipFile,active:()=>active,pause:pauseClip,onPick:id=>{
  expandKinds(false)
  if(active?.id!==id||spotlight?.visible()){
    if(kind!=='mine'&&queue.some(p=>p.id===id))select(kind,id)
    else select('all',id)
  }
  window.scrollTo({top:0,behavior:'instant'})
}})
const expand=$('#show-genres')
function expandKinds(open){
  $('.top').classList.toggle('show-all',open)
  expand.textContent=open?'收起分类 ⌃':'全部分类 ⌄'
  expand.setAttribute('aria-expanded',String(open))
}
expand.onclick=()=>expandKinds(expand.getAttribute('aria-expanded')!=='true')
for(const b of $$('[data-kind]'))b.onclick=()=>{
  expandKinds(false);select(b.dataset.kind)
  b.scrollIntoView({block:'nearest',inline:'center'})
}
function pickCard(e){
  const b=e.target.closest('[data-id]')
  if(!b)return
  if($('#bio').open)$('#bio').close()
  if(!queue.some(p=>p.id===b.dataset.id))select('all',b.dataset.id)
  else show(lookup.get(b.dataset.id),true)
  window.scrollTo({top:0,behavior:'instant'})
}
grid.addEventListener('click',pickCard)
$('#other').onclick=pickCard
$('#byline').onclick=()=>{
  pauseClip()
  const c=active.channel
  $('#who').innerHTML=line(c)
  $('#bio p').textContent=c.bio
  $('#other').innerHTML=feed.filter(p=>p.author===c.id).map(card).join('')
  $('#bio').showModal()
}
const timelines=new Map(Object.entries(kit?.timelines||{}))
async function begin(p,seek,moment=null,checkpoint=null){
  const token=++serial
  pauseClip()
  if(instance){instance.destroy();instance=null}
  const retry=$('#retry-cut')
  retry.hidden=true;retry.onclick=null
  delete $('#stage').dataset.tick
  $('#play-title').textContent=p.title
  // Clip captions describe a particular recorded position. After takeover the
  // live player's hint follows the next move, even when the deck reshuffles.
  const [task,unit]=goalUnit(p.config)
  const playingGoal=()=>{$('#goal').textContent='本局目标 '+(unit==='分'?'':task+' ')+p.config.target+' '+unit+' · 带进度时只用最近可接手的一步'}
  playingGoal()
  $('#after').href=toPath(p.recipe,p.id)
  const carry=$('#carry-play'),fromCut=$('#from-cut'),pass=$('#pass-cut')
  pass.hidden=true;pass.onclick=null
  fromCut.textContent='用推荐起点出题 ↗'
  const stage=filmStages[p.id]
  fromCut.hidden=!stage
  if(stage)fromCut.href=(kit?'./editor.html':'/studio/forge/')+'?stage='+p.id
  else fromCut.removeAttribute('href')
  carry.hidden=true;carry.onclick=null
  $('#stage').textContent='正在准备游戏…';if(!$('#playbox').open)$('#playbox').showModal()
  try{
    const {createScene}=await import('../../production/forge/'+p.config.engine+'/index.mjs')
    if(token!==serial||!$('#playbox').open)return
    const capture=liveCapture(decorate(withQuestArt(createScene,questScreen()),!!p.layered),p.config,
      $('#after'),carry,$('#goal'),()=>instance?.pause())
    if(seek!==undefined){
      if(!timelines.has(p.base)){
        const response=await fetch(p.base+'timeline.json')
        if(!response.ok)throw Error('缺少录制轨迹')
        timelines.set(p.base,await response.json())
      }
      const timeline=timelines.get(p.base)
      if(token!==serial||!$('#playbox').open)return
      const {scene,tick}=takeOver(capture.create,p,timeline,seek)
      const s=scene.snapshot()
      if(checkpoint&&(checkpoint.tick!==tick||checkpoint.state!==JSON.stringify(s)))throw Error('无法还原之前的局面')
      if(moment&&moment.tick!==tick)throw Error('这一刻的录制已更新')
      if(s.status==='playing'){
        const picked=capture.offer?.(pass,stage?.point)
        if(stage&&picked?.fallback){
          const goal=picked.fallback
          fromCut.textContent=(picked.same?'这一步出题':'推荐起点')+' · '+goal.score+'/'+goal.target+' ↗'
          fromCut.title='回到团队推荐的一步，在创作室出题'
          if(picked.same)pass.hidden=true
        }
        const firstMove=moment?.lead&&p.config.engine==='survive'?moment.lead:''
        let restoreDirections
        instance=mountPlayer($('#stage'),()=>scene,p.config,createGestures,{action:moment?.begin,firstMove,onStart:()=>{
          restoreDirections?.()
          pass.hidden=true
          if(stage)fromCut.textContent='用推荐起点出题 ↗'
          playingGoal()
        }},null,capture.follow())
        const start=$('#stage [data-start]')
        if(p.config.engine==='traverse'){
          const hints=$('#stage [data-instructions]'),normal=hints.textContent
          hints.textContent='拖动画面选方向，进灯圈松手。键盘用方向键，空格冲刺。'
          restoreDirections=()=>{hints.textContent=normal}
        }
        start.textContent=moment?.begin??'接手游戏'
        if(firstMove){
          const instructions=$('#stage [data-instructions]')
          const ready='按方向就能接手。点绿色按钮也会开始计时。'
          const normal=instructions.textContent
          instructions.textContent=ready
          start.setAttribute('aria-description',ready+firstMove)
          restoreDirections=()=>{instructions.textContent=normal;start.removeAttribute('aria-description')}
        }
        if(moment?.begin==='按住蓄力'){
          const hint=$('#stage [data-instructions]')
          hint.textContent='直接按住这个绿色按钮，或按住空格。'+(moment.lead.includes('折返')?'等指针折返再松手。':'指针第一次进入绿区就松手。')
          start.setAttribute('aria-description',hint.textContent)
          const resetHint=()=>{hint.textContent='看力度条，进绿区再松手。左右调整方向。'}
          start.addEventListener('pointerdown',resetHint,{once:true})
          start.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter')resetHint()})
        }
        $('#stage').dataset.tick=tick
        $('#goal').textContent='已接到 '+s.score+' / '+s.target+' '+unit+' · '+(moment?.lead??s.hint)
        const saved={tick,state:JSON.stringify(s)}
        retry.hidden=false;retry.onclick=()=>begin(p,seek,moment,saved)
        start.focus({preventScroll:true})
        return
      }
      $('#goal').textContent='片段中这一局已结束，重新开一局。'
    }
    $('#stage').dataset.tick=0
    const live=capture.create(p.config)
    instance=mountPlayer($('#stage'),()=>live,p.config,createGestures,null,openingPrompt,capture.follow())
    $('#stage [data-start]').click()
  }catch{$('#stage').textContent='场景未载入，请关闭后重试。'}
}
const promptDecision=installDecisions({pauseClip,begin,resume})
$('#play').onclick=()=>begin(active)
$('#clutch').onclick=()=>{
  const m=moments.get(active?.id)
  if(m)begin(active,momentTime(m),m)
}
$('#take').onclick=()=>{
  const t=media.currentTime
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  begin(active,t)
}
for(const b of $$('[data-close]'))b.onclick=()=>b.closest('dialog').close()
for(const d of $$('dialog')){
  if(d.id!=='crossroads')d.addEventListener('close',()=>{
    if(d.id==='playbox'){serial++;instance?.destroy();instance=null}
    resume()
  })
  d.addEventListener('click',e=>{if(e.target===d){
    const rect=d.getBoundingClientRect()
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)d.close()
  }})
}
let start
media.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true})
media.addEventListener('touchend',e=>{
  if(!start||!e.changedTouches.length)return
  const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY
  if(Math.abs(dx)>55&&Math.abs(dx)>1.5*Math.abs(dy)){if(e.cancelable)e.preventDefault();step(dx<0?1:-1)}
  start=null
},{passive:false})
document.addEventListener('keydown',e=>{
  if(!active||document.querySelector('dialog[open]')||e.target.matches('input,textarea,select')||e.ctrlKey||e.metaKey||e.altKey)return
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
})
window.addEventListener('pageshow',e=>{if(e.persisted){likes=bookmarks();select(kind,active?.id)}})
window.addEventListener('pagehide',()=>{instance?.pause();pauseClip()})
const params=new URLSearchParams(location.search),initial=kit&&params.get('kind')==='mine'?'all':params.get('kind')
select(['mine','favorites',...feed.map(p=>p.config.engine)].includes(initial)?initial:'all',params.get('clip'))
if(params.get('fork')==='1'&&params.get('clip')===active?.id&&!$('#decision').hidden)$('#decision').click()
