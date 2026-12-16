'use strict'
const $=id=>document.getElementById(id)
const {summary:s,rows,demos,extras}=JSON.parse($('data').textContent)
const labels={topic:'全部玩法',tags:'全部机制',family:'全部许可',engine:'全部环境'}
const stages={
 all:['全部',()=>true,'同仓库只计一次。各阶段可重叠，数字随上方筛选变化。展开条目，查看适用条件和证据。'],
 source:['有源码出处',e=>e.kind==='有源码出处','固定提交下有实现文件和摘要记录，尚未执行上游工程。'],
 tested:['原理有验证',e=>!!e.tested,'仅表示本地规则或组合有合成算例、测试或对照记录。不能据此判断原作表现、设备手感或真人偏好。'],
 playable:['有独立试玩',e=>e.demo.length>0,'仅纳入实验明确引用的来源。多个来源可指向同一实验，标签会提示应打开的页签。'],
 adopted:['已局部采用',e=>!!e.adoption,'按生产清单核对。仅逻辑、播放器与局部玩法分别标明。制作单建议不计采用。'],
 lead:['文档或线索',e=>e.kind==='文档或线索','只收录资料链接、教程或说明，当前条目没有可确认的实现文件。']
}
const guides={
 harvest:{topic:'采收经营',key:'batch',title:'比较同价升级的出货量',body:'固定 4 秒。扩容每 4 秒做 4 件，提速每 3 秒做 2 件。原料从 2 件加到 4 件，哪种升级先交货？',sample:'2 件原料 → 扩容 0、提速 2　／　4 件原料 → 扩容 4、提速 2',limit:'只接整批，在制品不算成品。满仓时不扣料。',demo: ['另试共享仓位 · 备货','../constraints/lab.html']},
 third:{topic:'第三人称移动',key:'corners',title:'先固定行走轨迹，再测试镜头',body:'低梁只挡左上角，距离 1.7 格。跟随镜距设为 4 格，预留 0.2 格。只换探测点，比较遮挡和恢复。',sample:'仅中心 → 4 格　／　中心加四角 → 1.5 格',limit:'仅适用于透视相机。还要核对角色碰撞、转向和得分完全不变。'},
 survival:{topic:'俯视生存',key:'draft',title:'从同一存档分出三条升级路线',body:'固定地图、刷新顺序和后续输入。分别选加速、扩大拾取范围或延长保护，再测半秒位移、侧面光点和二次接触。',sample:'加速多走 24 像素　／　扩大拾取可收 36 像素外的光点　／　延长保护可挡第 36 步接触',limit:'选择时冻结关卡，连续升级不可漏选。以上是本地参数，尚待实机复测。'}
}
const enc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const link=(name,href)=>'<a rel="noopener noreferrer" target="_blank" href="'+enc(href)+'">'+enc(name)+(href.startsWith('https:')?' ↗':'')+'</a>'
const flags=e=>'<span class="tag">'+(e.kind==='有源码出处'?'源码定位':'线索')+'</span>'+
 (e.tested?'<span class="tag">有对照</span>':'')+(e.demo.length?'<span class="tag play">可试玩</span>':'')+
 (e.adoption?'<span class="tag live">'+enc(e.adoption[0]==='仅逻辑'?'采用 · 仅逻辑':e.adoption[0]==='播放器'?'播放器采用':'组件采用')+'</span>':'')+(e.license==='未确认'?'<span class="tag only">许可待核</span>':'')
for(const [key,title] of Object.entries(labels)){
 $(key).append(new Option(title,''))
 const options=new Set(rows.flatMap(r=>r.entries.flatMap(e=>e[key])))
 for(const value of [...options].sort((a,b)=>a.localeCompare(b,'zh-CN')))$(key).append(new Option(value,value))
}
$('lead').textContent=s.repositories+' 个公开仓库，'+s.experiments+' 项独立实验。先选一个问题，再看来源、对照与采用范围。'
$('method').innerHTML='<p>按仓库主名忽略大小写，合并 '+s.records+' 条仓库记录，得到 '+s.repositories+' 个主仓和 '+s.entries+' 条机制或线索。含游戏、示例、工具和组件。历史别名不重复计数。以下官方文档另列，未计入仓库。'+extras.map(x=>link(...x)).join(' · ')+'</p>'+
 '<p>玩法是推荐研究的方向，机制为检索标签。环境只按记录或可辨认的工程路径归类。检索时所有条件必须落在同一条机制上。一个仓库可能同时有多种证据。</p>'+
 '<p>代码许可按原记录归组，展开后核对具体版本和例外。'+s.unconfirmed+' 个仓库许可未确认。素材、商标、依赖和引擎条款单独核验。没有引入上游代码或素材。</p>'+
 '<p>独立实验仅供试验，不改变生产作品。采用状态以'+link('生产清单','../../../production/forge/study.mjs')+'为准，共 '+s.adopted+' 个仓库、'+s.mechanics+' 个局部机制。未列入不等于断言平台缺少类似能力。</p>'
const byId=key=>rows.flatMap(r=>r.entries).find(e=>e.group==='growth'&&e.id===key)
const size=15
let focus='',stage='all',page=0
function showGuide(){
 const g=guides[focus]
 for(const p of document.querySelectorAll('.pick'))p.setAttribute('aria-pressed',String(p.dataset.focus===focus))
 $('guide').hidden=!g
 if(!g)return
 const e=byId(g.key)
 $('guide').innerHTML='<div class="line"><h3>'+enc(g.title)+'</h3><button id="closeGuide">收起对照</button></div><p>'+enc(g.body)+'</p><p class="trial">'+enc(g.sample)+'</p><p>'+enc(g.limit)+'</p><div class="links">'+link('本地算例 · 成长与移动','../growth/RESULT.md')+link('固定实现',e.upstream)+(g.demo?link(...g.demo):'')+'</div>'
 $('closeGuide').onclick=()=>{focus='';showGuide();updateURL()}
}
function detail(e){
 const part=(label,value)=>value?'<p><strong>'+enc(label)+'</strong>'+enc(value)+'</p>':''
 let html='<article class="entry"><h3>'+enc(e.title)+'</h3><p class="tags">'+[e.topic,...e.tags,e.environment||e.engine,e.id].map(enc).join(' · ')+'</p>'
 html+=part(e.kind==='有源码出处'?'上游观察':'资料线索',e.observation)+part('建议复测',e.check)+part('适用边界',e.boundary)
 if(e.tested)html+='<p><strong>本地对照</strong>'+link(e.tested[0],e.tested[1])+'</p>'
 if(e.adoption)html+=part(e.adoption[0],e.adoption[1])+'<div class="links">'+link('本地实现',e.adoption[2])+link('核对采用范围','../../../production/forge/study.mjs')+'</div>'
 for(const index of e.demo){
  const d=demos[index]
  html+='<div class="demo">'+link('试玩 · '+d.name,d.href)+'<p>'+enc(d.step)+'</p></div>'
 }
 html+=part('许可记录',e.license+(e.scope&&e.scope!==e.boundary?' · '+e.scope:''))+
  '<div class="links">'+link(e.kind==='有源码出处'?'固定源码':'固定资料',e.upstream)+(e.licenseUrl?link('许可出处',e.licenseUrl):'')+link('本地记录',e.archive)+link('研究说明',e.report)+'</div>'
 return html+'</article>'
}
function rowTitle(e){
 if(!['loops','playbook','horizons','routes','choice-systems','constraints','modulators'].includes(e.group))return enc(e.title)
 const text=e.observation.split(/[。！？]/)[0]
 return enc(e.title+' · '+(text.length>24?text.slice(0,24)+'…':text))
}
function summaryRow(r){
 const e=r.entries[0]
 return '<details class="repo"><summary><span class="name"><b>'+enc(r.name)+'</b><small>'+enc(e.engine+' · '+e.license)+'</small></span><span class="desc"><b>'+rowTitle(e)+'</b><small>'+enc(e.topic+' · '+e.tags.slice(0,2).join(' / '))+(r.entries.length>1?' · 共 '+r.entries.length+' 条':'')+'</small></span><span class="flags">'+flags(e)+'</span></summary>'+r.entries.map(detail).join('')+'</details>'
}
function score(e){
 return (focus&&guides[focus].key===e.id&&e.group==='growth'?100:0)+(e.adoption?30:0)+(e.demo.length?20:0)+(e.tested?10:0)+(e.kind==='有源码出处'?1:0)
}
function updateURL(){
 const p=new URLSearchParams()
 if(focus)p.set('focus',focus)
 for(const k of ['q',...Object.keys(labels)])if($(k).value)p.set(k,$(k).value)
 if(stage!=='all')p.set('stage',stage)
 if(page)p.set('page',page+1)
 try{history.replaceState(null,'',location.pathname+(p.size?'#'+p:''))}catch{}
}
function render(){
 const words=$('q').value.trim().toLowerCase().split(/\s+/).filter(Boolean)
 const subsets=rows.map(row=>{
  const entries=row.entries.filter(e=>{
   if(!Object.keys(labels).every(k=>!$(k).value||(k==='tags'?e.tags.includes($(k).value):e[k]===$(k).value)))return false
   if(!words.length)return true
   const search=[row.name,e.id,e.title,e.topic,...e.tags,e.observation,e.check,e.boundary,e.engine,e.environment,e.license,...e.demo.map(i=>demos[i].name)].join(' ').toLowerCase()
   return words.every(w=>search.includes(w))
  })
  return {name:row.name,entries}
 }).filter(row=>row.entries.length)
 for(const [key,[,test]] of Object.entries(stages)){
  const btn=$('stage-'+key)
  btn.setAttribute('aria-pressed',String(stage===key))
  btn.querySelector('span').textContent=subsets.filter(r=>r.entries.some(test)).length
 }
 const matches=subsets.map(r=>({...r,entries:r.entries.filter(stages[stage][1]).sort((a,b)=>score(b)-score(a))})).filter(r=>r.entries.length).sort((a,b)=>score(b.entries[0])-score(a.entries[0]))
 const pages=Math.ceil(matches.length/size)
 page=Math.max(0,Math.min(page,pages-1))
 $('count').textContent=matches.length+' / '+s.repositories+' 个仓库'
 $('note').textContent=stages[stage][2]
 $('results').innerHTML=matches.length?matches.slice(page*size,(page+1)*size).map(summaryRow).join(''):'<div class="empty"><h3>没有同时符合这些条件的记录</h3><p>可放宽一个条件，或查看全部来源。</p><button class="reset">重置筛选</button></div>'
 $('page').textContent=(page+1)+' / '+pages
 $('prev').disabled=!page
 $('next').disabled=page+1>=pages
 document.querySelector('.pager').hidden=pages<=1
 updateURL()
}
function reset(next=''){
 focus=next;page=0;stage='all'
 for(const id of ['q',...Object.keys(labels)])$(id).value=''
 if(focus)$('topic').value=guides[focus].topic
 showGuide();render()
}
for(const [key,[label]] of Object.entries(stages)){
 const b=document.createElement('button')
 b.id='stage-'+key;b.textContent=label;b.append(document.createElement('span'))
 b.onclick=()=>{stage=key;page=0;render()}
 $('stages').append(b)
}
for(const k of ['q',...Object.keys(labels)])$(k).addEventListener(k==='q'?'input':'change',()=>{
 if(k==='topic'){focus='';showGuide()}
 page=0;render()
})
$('clear').onclick=()=>reset()
$('results').onclick=e=>{if(e.target.matches('.reset'))reset()}
for(const btn of document.querySelectorAll('.pick'))btn.onclick=()=>reset(focus===btn.dataset.focus?'':btn.dataset.focus)
for(const id of ['next','prev'])$(id).onclick=()=>{
 page+=id==='next'?1:-1;render()
 $('results').scrollIntoView({block:'start'})
 $('results').querySelector('summary')?.focus({preventScroll:true})
}
const initial=new URLSearchParams(location.hash.slice(1)||location.search)
if(Object.hasOwn(guides,initial.get('focus')))focus=initial.get('focus')
if(Object.hasOwn(stages,initial.get('stage')))stage=initial.get('stage')
for(const k of Object.keys(labels))if([...$(k).options].some(o=>o.value===initial.get(k)))$(k).value=initial.get(k)
if(focus)$('topic').value=guides[focus].topic
$('q').value=(initial.get('q')||'').slice(0,120)
page=Math.max(0,Math.trunc(Number(initial.get('page'))||1)-1)
showGuide();render()

