const data=JSON.parse(document.getElementById('data').textContent)
const $=id=>document.getElementById(id)
const escapeText=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const link=(url,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+escapeText(url)+'">'+escapeText(label)+'</a>'
const pair=(a,b)=>'<dt>'+a+'</dt><dd>'+b+'</dd>'
const arg=new URLSearchParams(location.search||location.hash.slice(1))
const isDark=arg.get('theme')==='dark'||(arg.get('theme')!=='light'&&matchMedia('(prefers-color-scheme:dark)').matches)
function setTheme(on){document.documentElement.classList.toggle('dark',on);$('theme').textContent=on?'浅色':'深色'}
setTheme(isDark)
$('theme').onclick=()=>setTheme(!document.documentElement.classList.contains('dark'))
const allCards=cardsFor(data,{limit:99})
const preferred=cardsFor(data,{engine:arg.get('play')||undefined,operation:arg.get('operation')||undefined})[0]||allCards[0]
function choose(id){
 const c=allCards.find(x=>x.id===id)
 for(const b of $('picks').children)b.setAttribute('aria-pressed',String(b.dataset.op===id))
 $('focus').innerHTML='<div><h2>'+escapeText(c.title)+'</h2><p>'+escapeText(c.principle)+'</p><dl>'+
  pair('已验证',escapeText(c.verified))+pair('仍待验证',escapeText(c.unverified))+
  '</dl><div class="links">'+c.sources.map(s=>link(s.href,s.name+' ↗')).join('')+'</div></div>'+
  '<aside><p class="kicker">本地独立实验</p><h3>'+escapeText(c.example)+'</h3><p>'+escapeText(c.step)+'</p><a class="cta" href="'+escapeText(c.href)+'">亲手对照 →</a></aside>'
 $('focus').dataset.op=id
}
for(const c of allCards){
 const b=document.createElement('button');b.dataset.op=c.id;b.textContent=c.title
 b.onclick=()=>choose(c.id);$('picks').append(b)
}
choose(preferred.id)
const summary=data.summary
$('counts').textContent=summary.total+' 个主仓 · '+summary.entries+' 条机制或线索'
$('scope').textContent='本批新增 '+summary.new+' 个主仓。工程用途按原始记录保留，包含工具与模拟器。已验证只指本地条件，不代表实玩上游游戏。'
const records=data.rows.flatMap(r=>r.entries)
const fields=['q','topic','stage','family','role','engine','group']
for(const k of fields){
 const input=$(k)
 if(k!=='q'){
   input.add(new Option('不限',''))
   const options=k==='stage'?Object.entries(stageNames):[...new Set(records.map(e=>e[k]))].map(v=>[v,v==='ab'?'AB · 本批':v])
   for(const [v,t] of options)input.add(new Option(t,v))
 }
 const val=arg.get(k)
 if(val!==null&&(k==='q'||[...input.options].some(o=>o.value===val)))input.value=val
 input.addEventListener(k==='q'?'input':'change',()=>{page=0;render()})
}
function makeEntry(e){
 const upstream=link(e.upstream,e.kind==='有源码出处'?'固定源码 ↗':'上游线索 ↗')
 const license=e.licenseUrl?link(e.licenseUrl,e.license+' 许可 ↗'):escapeText(e.license)+' · 无直接许可链接'
 const checked=e.tested?link(e.tested[1],e.tested[0]):'暂无本地对照记录'
 const demos=e.demo.map(i=>data.demos[i]).map(d=>link(d.href,d.name)+'　'+escapeText(d.step)).join('<br>')
 return '<article><p class="kicker">'+escapeText(e.group+' / '+e.engine+' / '+e.topic)+'</p><h3>'+escapeText(e.title)+'</h3><dl>'+
  pair('工程用途',escapeText(e.role+' · '+(e.projectKind||'原记录未详')))+
  pair('上游所见',escapeText(e.observation))+pair('建议复测',escapeText(e.check||'未记录'))+
  pair('验证范围',checked)+(demos?pair('本地样例',demos):'')+
  (e.adoption?pair('采用记录',link(e.adoption[2],e.adoption[0])+'　'+escapeText(e.adoption[1])):'')+
  pair('使用边界',escapeText(e.boundary))+(e.scope&&e.scope!==e.boundary?pair('资源范围',escapeText(e.scope)):'')+
  '</dl><div class="links">'+[upstream,license,link(e.archive,'原始数据'),link(e.report,'研究记录')].join('')+'</div></article>'
}
let page=0
function render(){
 const filters=Object.fromEntries(fields.map(k=>[k,$(k).value]))
 const rows=searchAtlas(data,filters),n=rows.length,pages=Math.max(1,Math.ceil(n/9))
 page=Math.min(Math.max(0,page),pages-1)
 $('found').textContent=n+' 个主仓 · '+rows.reduce((sum,r)=>sum+r.entries.length,0)+' 条匹配'
 $('found').dataset.total=n
 $('hits').innerHTML=rows.slice(page*9,page*9+9).map(r=>{
   const first=r.entries[0]
   const facts=[first.role,first.topic,first.license,first.engine,stageNames[stagesOf(first).at(-1)]]
   return '<details><summary>'+escapeText(r.name)+(r.entries.length>1?'　'+r.entries.length+' 条':'')+'<small>'+escapeText(facts.join(' · '))+'</small></summary>'+r.entries.map(makeEntry).join('')+'</details>'
 }).join('')||'<p class="box">没有一条机制同时满足这些条件。试着去掉一个筛选条件。</p>'
 $('page').textContent=(page+1)+' / '+pages
 $('prev').disabled=!page;$('next').disabled=page>=pages-1
}
$('clear').onclick=()=>{for(const k of fields)$(k).value='';page=0;render()}
for(const [id,step] of [['prev',-1],['next',1]])$(id).onclick=()=>{page+=step;render();$('found').scrollIntoView()}
render()
