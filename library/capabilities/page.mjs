import {mount} from '../../production/index.mjs'
import {describeOption} from './options.mjs'
import {palettes} from '../../production/scenery.mjs'
import {capabilities,coverage,variants,listVariants,findCapabilities} from './index.mjs'
import {choices,referenceIndex,fromURL,selected,withChoice,ruleOf,matchesDeck,sourceMatches} from './browse.mjs'

const $=id=>document.getElementById(id)
const phone=matchMedia('(max-width:850px)')
const titles={route:'航线',garden:'配货',grid:'方格'}
const units={route:'环',garden:'单',grid:'颗'}
const keys={
  route:'按 ← → 选道，↑ 快行，↓ 慢行。也可以点游戏下方的按钮。',
  garden:'按 1、2、3 采果，Z 放回，空格发货。也可以点水果和发货按钮。',
  grid:'用方向键或点相邻格移动，按 Z 退一步。'
}
const icons={
  chain:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5ZM8 11l3 3 5-6',
  forgiving:'M5 10a8 8 0 1 1 0 5M5 4v6h6',
  strict:'M12 3 3 12l9 9 9-9ZM12 8v5M12 16v.2',
  calm:'M3 9q2-4 8 0t10 0M3 15q2-4 8 0t10 0',
  brisk:'M4 5l7 7-7 7M13 5l7 7-7 7',
  design:'M3 7l9-5 9 5-9 5ZM3 12l9 5 9-5M3 17l9 5 9-5',
}
// 浏览器后退时恢复这一条历史记录，不写入创作室原稿，也不把检索词放进链接。
const returning=history.state?.deckReturn
let {tag,row,invalid}=fromURL(location.href)
let game, idea, designTab=false, designData, deckData, loading, failed=false, limit=40
let matches=[], variantGroup=[]

function el(name,cls,text){
  const n=document.createElement(name)
  if(cls)n.className=cls
  if(text!==undefined)n.textContent=text
  return n
}
function say(node,text){ node.textContent=text }
function action(label,handler,cls='secondary'){
  const b=el('button',cls,label)
  b.type='button'
  b.addEventListener('click',handler)
  return b
}
function pressed(node,value){node.setAttribute('aria-pressed',String(value))}
function tint(key){
  const colors=palettes[key]
  return 'linear-gradient(140deg,'+[...colors.sky,colors.light].join(',')+')'
}
function graphic(item,reference){
  if(!reference && item.field==='engine'){
    const picture=el('img')
    picture.alt=''
    picture.src='../../media/'+item.tag+'.webp'
    return picture
  }
  const box=el('span','symbol'+(reference?' design':item.category==='规则'?' rule':''))
  box.setAttribute('aria-hidden','true')
  const path=icons[reference?'design':item.tag]
  if(path){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('viewBox','0 0 24 24')
    const p=document.createElementNS(svg.namespaceURI,'path')
    p.setAttribute('d',path)
    svg.append(p)
    box.append(svg)
  }else if(item.field==='palette'){
    box.classList.add('art')
    box.style.background=tint(item.tag)
  }else box.textContent=item.short
  return box
}

function setOpen(isOpen) {
  $('rail').classList.toggle('open',isOpen)
  $('expand').setAttribute('aria-expanded',String(isOpen))
  say($('expand'),isOpen?'收起':'目录')
}
function focusDetail(node){
  if(!phone.matches)return
  setOpen(false)
  node.focus({preventScroll:true})
  node.scrollIntoView({block:'start'})
}
function setCategories(){
  const categories=designTab?[...new Set((designData||[]).map(item=>item.category))]:[...choices.map(([name])=>name),'组牌送货']
  $('category').replaceChildren(new Option('全部分类',''),...categories.map(c=>new Option(c,c)))
}
function showTab(design){
  designTab=design
  pressed($('liveTab'),!design)
  pressed($('ideaTab'),design)
  setCategories()
  if(design && !idea){
    idea={key:null}
    $('invalid').hidden=true
    release()
    $('live').hidden=true
    $('design').hidden=false
    $('problem').hidden=true
    say($('idea'),'设计标签')
    say($('ideaKind'),'从目录选择一项，查看哪些作品提到了这种体验。')
    $('exampleTitle').hidden=true
    $('simplified').replaceChildren()
    $('examples').replaceChildren()
  }else if(!design && idea)choose(row,tag)
  if(design && !loading && !designData)loadDesign()
  renderList()
}
async function loadDesign(){
  failed=false
  if(loading)return loading
  loading=import('./deck.mjs').then(module=>{
    deckData=module
    designData=referenceIndex(module.games,module.deckMoments)
  })
    .catch(()=>{failed=true})
  await loading
  loading=null
  if(designTab)setCategories()
  if(designTab||$('q').value)renderList()
}
function renderList(keep=false){
  const list=$('list'),cat=$('category').value,q=$('q').value.trim()
  if(!keep)limit=40
  const pos=keep?list.scrollTop:0
  list.replaceChildren()
  if(q&&!designData&&!loading&&!failed)loadDesign()
  const exact=deckData?.catalogOptions.lookup(q)||[]
  const deckOnly=exact.find(s=>s.deck)
  const hasDeck=!designTab && (matchesDeck(q,cat,deckData?.deckSources,designData) ||
    (!!deckOnly && (!cat || cat==='组牌送货' || cat==='玩法')))
  $('experiment').hidden=!hasDeck
  if(designTab && !designData){
    say($('found'),failed?'设计资料暂不可用':'读取本机设计标签…')
    if(failed)list.append(action('重新读取',()=>{loadDesign();renderList()}))
    return
  }
  const parts=q.normalize('NFKC').toLowerCase().split(/[\s,，、+]+/).filter(Boolean)
  matches=designTab?designData.filter(it=>(!cat||it.category===cat) &&
    parts.every(p=>it.label.normalize('NFKC').toLowerCase().includes(p))) : findCapabilities(q,cat)
  // 精确命中百科作品、时刻或简化依据时优先列出实际选项，参数不重复计为独立玩法。
  const mapped=new Map()
  if(!designTab && exact.length) {
    for(const s of exact)if(!s.deck && (!cat||cat===s.item.category))mapped.set(s.item,s)
    matches=[...mapped.keys()]
    if(deckOnly && hasDeck)list.append(el('p','empty','「'+deckOnly.label+'」需先选组牌送货，仅提供'+deckOnly.item.short+'参数，不能单独开局。'))
  }
  const count=matches.length
  say($('found'),designTab?count+' 项设计标签':hasDeck?
    (count?count+' 项复用 · ':'')+'1 项组牌':count+' 项'+(q?'相关能力':'可用能力'))
  if(!matches.length){
    const inDeck=designTab&&q&&deckData.deckSources.some(s=>sourceMatches(s,q))
    if(deckOnly && hasDeck)return
    const matched=hasDeck&&q&&deckData?.deckSources.find(s=>sourceMatches(s,q))
    const message=inDeck?'这个参考动作可用于组牌送货。':
      matched?'《'+matched.title+'》的「'+matched.label+'」能开启组牌送货。点「参考与条件」查看搭配和参数。':
      designTab?'没有找到这个设计标签。换个短词试试。':
      hasDeck?'可试玩独立样例，或去创作引导制作自己的版本。当前预览保留原配置。':
      loading?'正在核对参考动作…':
      '没有对应的可试玩能力。可以换个关键词，或查找仅供设计的标签。'
    list.append(el('p','empty',message))
    if(inDeck)list.append(action('查看组牌参考',()=>{showTab(false);modal('deck')}))
    if(!loading&&!designTab&&!hasDeck)list.append(action('查找设计标签',()=>showTab(true)))
    list.append(action('清空筛选',()=>{$('q').value='';$('category').value='';renderList();$('q').focus()}))
    return
  }
  const fragment=document.createDocumentFragment()
  for(const item of matches.slice(0,limit)){
    const ref=designTab
    const button=action('',()=>{
      if(ref)showIdea(item)
      else {
        const next=withChoice(row,item.tag)
        choose(next,item.tag)
        focusDetail($('title'))
      }
    },'row')
    const text=el('span')
    const subtitle=ref ? item.category+' · '+item.count+' 条参考' :
      item.category+' · '+listVariants([item.tag]).length+' 种变体'
    text.append(el('b','',item.label),el('small','',subtitle))
    const source=mapped.get(item)
    if(source)text.append(el('small','',source.label+' · '+describeOption(item)))
    button.append(graphic(item,ref),text)
    button.dataset.entry=ref?item.key:item.tag
    fragment.append(button)
  }
  if(matches.length>limit)fragment.append(action('再看 40 项',()=>{
    const before=limit
    limit+=40
    renderList(true)
    list.children[before]?.focus({preventScroll:true})
  }))
  list.append(fragment)
  list.scrollTop=pos
  highlight()
}
function highlight(){
  const active=idea?idea.key:invalid?null:tag
  for(const button of $('list').querySelectorAll('.row'))pressed(button,button.dataset.entry===active)
}

function showIdea(item){
  idea=item
  release()
  $('live').hidden=true
  $('design').hidden=false
  $('problem').hidden=true
  say($('idea'),item.label)
  say($('ideaKind'),item.category+'标签，在 '+item.count+' 条作品资料中出现。')
  $('exampleTitle').hidden=false
  say($('exampleTitle'),item.titles.length<item.count?'部分参考作品':'参考作品')
  $('examples').replaceChildren(...item.titles.map(t=>el('li','',t)))
  const alternatives=deckData.catalogOptions.lookup(item.label).filter(s=>s.basis===item.label&&s.basisCategory===item.category&&!s.deck)
  const links=new Map(alternatives.map(s=>[s.item,s]))
  $('simplified').replaceChildren(...[...links].map(([choice,s])=>action('试试简化项 · '+s.label,()=>{
    $('q').value=s.label
    showTab(false)
    choose(withChoice(row,choice.tag),choice.tag)
    focusDetail($('title'))
  })))
  highlight()
  focusDetail($('idea'))
}

function buildControls(){
  for(const [label,tags] of choices) {
    const group=el('div','control')
    group.setAttribute('role','group')
    group.setAttribute('aria-label',label)
    const controls=el('div','choices')
    for(const id of tags){
      const c=coverage[id]
      const button=action(c.short,()=>{
        const next=withChoice(row,id)
        if(next.id===row.id)return
        choose(next,next.tags.includes(tag)?tag:id)
      },'choice')
      button.dataset.choice=id
      button.setAttribute('aria-label',c.label)
      if(c.field==='palette'){
        const dot=el('i')
        dot.style.background=tint(id)
        button.prepend(dot)
      }
      controls.append(button)
    }
    group.append(el('span','',label),controls)
    $('controls').append(group)
  }
}
function pickLabel(){
  const {engine,params}=row.plan
  return [titles[engine],coverage[params.palette].short,coverage[params.pace].short,
    params.target+' '+units[engine],coverage[ruleOf(row)].short].join(' · ')
}
function updateURL(){
  const url=new URL(location.href)
  url.search=''
  url.hash=''
  url.searchParams.set('tag',tag)
  url.searchParams.set('variant',row.id)
  history.replaceState(null,'',url)
}
function release(){
  game?.destroy()
  game=null
  delete $('game').dataset.plan
}
function choose(next,focusTag){
  const unchanged=!idea && row.id===next.id && game
  idea=null
  invalid=false
  $('invalid').hidden=true
  row=next
  tag=focusTag
  const item=coverage[tag]
  $('live').hidden=false
  $('design').hidden=true
  $('problem').hidden=true
  say($('title'),item.label)
  const note=describeOption(item)
  const explanation=tag==='calm'?'与默认值相同。相比明快，航线和配货的可用时间更长，方格多 3 步。':
    item.effect+(note.includes('默认')||item.field==='palette'?note+'。':'')
  say($('effect'),explanation)
  say($('condition'),item.condition)
  say($('try'),item.test)
  say($('keys'),keys[row.plan.engine]+' 按 R 重玩。')
  say($('current'),pickLabel())
  variantGroup=listVariants([tag])
  say($('position'),'变体 '+(variantGroup.indexOf(next)+1)+' / '+variantGroup.length)
  for(const button of $('controls').querySelectorAll('button'))pressed(button,selected(row,button.dataset.choice))
  highlight()
  updateURL()
  if(!unchanged){
    release()
    say($('timing'),'等待载入')
    try {
      game=mount($('game'),row.plan)
      const state=game.getState()
      if(state.engine!==row.plan.engine || !!state.chain!==!!row.plan.chain ||
        Object.entries(row.plan.params).some(([k,v])=>state.params[k]!==v))throw new Error('配置不一致')
      const pace=state.engine==='route'?'慢行 '+state.slowMs/1000+' 秒，快行 '+state.fastMs/1000+' 秒':
        state.engine==='garden'?'每单 '+state.limitMs/1000+' 秒，从摘第一颗开始':'起始 '+state.steps+' 步'
      $('game').dataset.plan=row.id
      $('game').setAttribute('aria-label',pickLabel()+'，'+pace)
      say($('timing'),pace)
      $('reuse').disabled=false
      say($('badge'),'可试玩')
    }catch{
      release()
      $('reuse').disabled=true
      say($('badge'),'未载入')
      $('problem').hidden=false
      say($('problem'),'当前版本没有成功载入这组配置，暂时无法复用。请重新选择一个变体。')
    }
  }
}
function step(delta){
  const all=variantGroup
  choose(all[(all.indexOf(row)+delta+all.length)%all.length],tag)
}
function renderDeck(){
  const target=$('deckDemo')
  const source=deckData?.deckSources[$('deckSource').selectedIndex]
  try{
    const {input,sources,first,second}=deckData.inspectDeck(source)
    say($('deckSolo'),'原话留空，只选「'+source.label+'」为必须时，'+source.solo)
    const picks=el('ol')
    const effects=['每站选牌入组','薄荷配色，可改','失误即结束，已锁定']
    for(const [i,s] of sources.entries()){
      const label=s.priority==='must'?'必须':'想要'
      picks.append(el('li','',s.title+' · '+s.label+'（'+label+'） → '+effects[i]))
    }
    const summary=(label,value)=>{
      const line=el('div')
      line.append(el('b','',label),value)
      return line
    }
    target.replaceChildren(el('p','','原话示例　“'+input.text+'”'),picks,
      summary('首版',first.summary),summary('试改',second.summary),
      el('p','','暮色已排除。试改可以换掉薄荷，仍须保留失误即结束。'))
  }catch{
    say($('deckSolo'),'')
    say(target,'这个搭配暂时无法核验，请在引导中重新确认参考和要求。')
  }
}
async function loadDeck(){
  $('deckRules').open=false
  if(!deckData)await loadDesign()
  if(!deckData?.deckSources.length){
    say($('deckCount'),'参考资料暂不可用，请稍后再试。')
    return
  }
  const {deckSources,example}=deckData
  const count=new Set(deckSources.map(s=>s.gameId)).size
  say($('deckCount'),'换一个组牌动作 · '+count+' 款作品，'+deckSources.length+' 项可选')
  const select=$('deckSource')
  select.replaceChildren(...deckSources.map(s=>new Option(s.title+' · '+s.label,s.momentId)))
  const q=$('q').value.trim()
  const preferred=q&&deckSources.find(s=>sourceMatches(s,q))
  select.value=preferred?.momentId||example.picks[0].momentId
  if(select.selectedIndex<0)select.selectedIndex=0
  select.disabled=false
  renderDeck()
}
$('deckSource').onchange=renderDeck
function modal(mode){
  const proof=mode==='proof'
  $('verification').hidden=!proof
  $('config').hidden=mode!=='config'
  $('deckInfo').hidden=mode!=='deck'
  say($('dialogTitle'),proof?'核验范围':mode==='deck'?'组牌送货 · 参考与条件':'复用当前配置')
  if(proof){
    const lines=[
      '航线、配货、方格共 3 种玩法 × 4 套配色 × 2 档节奏 × 3 种目标 × 3 种失误规则，共 '+variants.length+' 组。',
      '本地规则测试逐组检查参数、获胜和失败。另测 '+listVariants(['chain']).length+' 组连胜保护，确认护盾先于重试次数消耗。',
      '第四种玩法「组牌送货」单独核验，不计入上述组合。可直接玩独立试样，或从创作引导制作、保存和下载指定版本。',
      '这些是预设规则的测试结果。未覆盖真人体验、所有设备或第三方素材授权。',
      '切换变体时，页面会重新调用造场原型并核对载入的参数。缩略图为本地原创概念图，试玩区由代码实时绘制。',
    ]
    $('verification').replaceChildren(...lines.map(line=>el('p','',line)))
  }else if(mode==='config'){
    say($('chosen'),pickLabel())
    $('bounds').open=false
    $('limits').replaceChildren()
    for(const [,tags] of choices){
      const c=coverage[tags.find(id=>selected(row,id))]
      $('limits').append(el('dt','',c.label+' · '+c.tag),el('dd','',c.condition))
    }
    say($('json'),JSON.stringify(row.plan,null,2))
    say($('feedback'),'本机链接仅用于当前电脑，需保持造场服务运行。')
  }
  if(mode==='deck')loadDeck()
  $('details').showModal()
  $('details').scrollTop=0
}
async function copy(text){
  try{
    await navigator.clipboard.writeText(text)
    say($('feedback'),'已复制。')
  }catch{
    const target=$('feedback')
    say(target,text)
    const selection=getSelection()
    selection.selectAllChildren(target)
    target.style.overflowWrap='anywhere'
    say($('chosen'),'浏览器没有开放剪贴板，请手动复制已选中的内容。')
  }
}
function save(){
  const url=URL.createObjectURL(new Blob([$('json').textContent+'\n'],{type:'application/json'}))
  const a=el('a')
  a.href=url
  a.download='zaochang-'+row.id+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1500)
  say($('feedback'),'已请求保存 JSON 配置，导入前请确认生产版本支持这组参数。')
}

$('q').addEventListener('input',()=>{setOpen(true);renderList()})
$('q').addEventListener('focus',()=>setOpen(true))
$('q').addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.isComposing){
    e.preventDefault()
    const first=$('list').querySelector('.row')
    if(first)first.focus()
    else if(!$('experiment').hidden)$('deckLink').focus()
  }
})
$('startDefault').onclick=()=>choose(row,tag)
$('expand').onclick=()=>setOpen(!$('rail').classList.contains('open'))
$('category').onchange=()=>renderList()
$('liveTab').onclick=()=>showTab(false)
$('ideaTab').onclick=()=>showTab(true)
$('prev').onclick=()=>step(-1)
$('next').onclick=()=>step(1)
$('proof').onclick=()=>modal('proof')
$('reuse').onclick=()=>modal('config')
$('deckScope').onclick=()=>modal('deck')
function rememberDirectory(event){
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
  if($('details').open)$('details').close()
  const deckReturn={q:$('q').value,category:$('category').value,open:$('rail').classList.contains('open')}
  history.replaceState({deckReturn},'')
}
for(const id of ['deckLink','deckStart','deckGuide','deckCreate'])$(id).addEventListener('click',rememberDirectory)
$('close').onclick=()=>$('details').close()
$('copy').onclick=()=>copy($('json').textContent)
$('link').onclick=()=>copy(location.href)
$('download').onclick=save
$('resume').onclick=()=>{
  $('q').value=''
  showTab(false)
  focusDetail($('title'))
}
document.addEventListener('keydown',e=>{
  if($('details').open || e.ctrlKey || e.metaKey || e.altKey || e.isComposing)return
  if(e.key==='/' && e.target!==$('q')){e.preventDefault();$('q').focus();$('q').select()}
  if(e.key==='Escape' && phone.matches && !$('q').value){setOpen(false);$('q').blur()}
})
window.addEventListener('pagehide',release)
window.addEventListener('pageshow',()=>{if(!game&&!idea&&!invalid)choose(row,tag)})
say($('proof'),capabilities.length+' 项复用能力 · '+variants.length+' 组配置')
buildControls()
showTab(false)
if(invalid){
  $('live').hidden=true
  $('invalid').hidden=false
}else choose(row,tag)
if(returning && typeof returning.q==='string'){
  $('q').value=returning.q.slice(0,96)
  if([...$('category').options].some(o=>o.value===returning.category))$('category').value=returning.category
  setOpen(returning.open===true)
  renderList()
}
