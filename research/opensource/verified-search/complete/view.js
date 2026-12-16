const by=id=>document.getElementById(id)
const esc=v=>String(v).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))
const option=(value,title)=>'<option value="'+esc(value)+'">'+esc(title)+'</option>'
const names=['mechanism','device','status','licenseStatus','license','engine','role','topic']
let index=completeIndex(catalog),offset=0,token=0
const batch=6
function fill(id,dict,all){
  const old=by(id).value
  by(id).innerHTML=option('',all)+Object.entries(dict).map(([val,desc])=>option(val,desc)).join('')
  by(id).value=Object.hasOwn(dict,old)?old:''
}
const mapLabels=items=>Object.fromEntries(items.map(s=>[s,s]))
function initialize(){
  const f=index.facets,n=index.summary
  fill('mechanism',{...topics,...mapLabels(f.tags),'本批核验':'前批操控 8 仓'},'所有机制')
  fill('device',devices,'所有设备')
  fill('status',evidence,'所有证据')
  fill('licenseStatus',approvals,'所有状态')
  for(const [id,key] of [['license','licenses'],['engine','engines'],['role','roles'],['topic','topics']])fill(id,mapLabels(f[key]),'全部')
}
const tag=(s,w=false)=>'<span class="label'+(w?' warning':'')+'">'+esc(s)+'</span>'
const link=(url,label)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>'
const field=(title,text)=>'<dt>'+esc(title)+'</dt><dd>'+esc(text)+'</dd>'
const warn=e=>['pending','reported','review'].includes(e.licenseStatus)
function renderEntry(e){
  const lead=e.status==='lead'
  const more=(e.also?.length||0)>0?' · 合并 '+(e.also.length+1)+' 条':''
  return '<section><div class="meta">'+tag(evidence[e.status],e.status!=='fixed')+tag(e.engine)+tag(e.kind||e.role)+e.devices.map(k=>tag(devices[k])).join('')+'</div>'+
    '<h3>'+esc(e.principle)+'</h3><dl>'+field(lead?'线索':'原条件',e.observation)+field(lead?'待核':'怎么试',e.parameter)+field('限制',e.risk)+'</dl>'+
    '<div class="links">'+tag(e.license,warn(e))+tag(approvals[e.licenseStatus],warn(e))+'</div>'+
    '<div class="row proofRow"><button class="evidenceLink" data-ref="'+esc(e.id)+'">查依据'+more+'</button>'+
    (e.licenseUrl?link(e.licenseUrl,'许可原文'):'')+link(e.source,lead?'查看线索 ↗':'源码位置 ↗')+'</div></section>'
}
function openProof(id){
  const x=index.evidenceFor(id)
  if(!x){by('parsed').textContent='没有这个依据编号。可以按仓库名或文件名查询。';return}
  const fixed=x.status==='fixed',lead=x.status==='lead'
  const unknown=x.licenseStatus==='pending'
  const links=x.refs.map(url=>{
    const where=url.split('/').slice(7).join('/')||'仓库目录'
    const file=x.evidenceFiles?.find(f=>url.startsWith(f.url+'#'))
    return '<li>'+link(url,where+' ↗')+(file?'　'+tag(file.type):'')+'</li>'
  }).join('')
  const more=(x.also||[]).map(other=>'<h3>同一观察 · '+esc(other.id+' · '+other.topic)+'</h3><p>'+esc(other.principle)+'</p><p>'+esc(other.parameter)+'</p>'+(other.check&&other.check!==other.parameter?'<p>复测　'+esc(other.check)+'</p>':'')+'<p class="muted">'+esc(other.risk+' '+(other.scope===x.scope?'':other.scope))+'</p>'+link(other.source,'查看该批的主定位 ↗')+'<span class="code hash">'+esc(other.digest)+'</span>').join('')
  const files=x.evidenceFiles?.map(f=>'<li>'+esc(f.path)+' · '+f.lines+' 行<span class="code hash">'+esc(f.sha256)+'</span></li>').join('')||''
  const local=x.status!=='external'?'<p class="code">离线定位　?ref='+esc(encodeURIComponent(x.id))+'</p>':''
  const boundary=unknown?'未确定许可，保留为线索。':x.licenseStatus==='review'?'许可适用范围需单独核对。':x.licenseStatus==='reported'?'由本地扩展提供，未核对原文。':'仅用于核对原理，不能据此直接搬用工程和资源。'
  by('proofBody').innerHTML='<div class="meta">'+tag(evidence[x.status],!fixed)+tag(x.kind||x.role)+tag(x.engine)+tag(x.license,warn(x))+'</div>'+
    '<h2 id="proofTitle">'+esc(x.repo)+'</h2><p>'+esc(x.principle)+'</p><dl>'+
    field(lead?'说明':'原条件',(x.symbol?x.symbol+' · ':'')+x.observation)+field('建议',x.parameter)+
    (x.check&&x.check!==x.parameter?field('复测',x.check):'')+'</dl>'+
    '<div class="bounds"><b>不能直接照搬的部分</b><p>'+esc(x.risk)+'</p><p>'+esc(boundary+' '+x.scope)+'</p></div>'+
    '<h3>固定版本与定位</h3><span class="code">'+esc(x.commit)+'</span><p class="muted">'+esc(x.id+' · '+x.topic+' · '+x.tags.join(' / '))+'</p>'+
    '<ul>'+links+'</ul>'+
    (x.licenseUrl?link(x.licenseUrl,'核对代码许可 ↗'):'<b>没有确认的许可出处</b>')+
    (x.digest?'<details><summary>摘要与行数</summary>'+(files?'<ul>'+files+'</ul>':'<span class="code">主定位文件摘要　'+esc(x.digest)+'</span>')+(x.licenseDigest?'<span class="code">许可文件摘要　'+esc(x.licenseDigest)+'</span>':'')+'</details>':'')+
    more+local+'<p class="muted">本地只提供观察、建议和出处。链接指向 GitHub，联网后才可查看正文。</p>'
  if(!by('proof').open)by('proof').showModal()
  by('proof').scrollTop=0
}
by('dismiss').onclick=()=>by('proof').close()
document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-ref]')
  if(button)openProof(button.dataset.ref)
})
function showSchedule(){
  const choice=historyGrid.find(item=>item.sliceDue===Number(by('due').value)&&item.freshFrom===Number(by('arrival').value))
  by('paths').textContent=choice.wins+' 条达标操作序列'
  by('why').textContent=choice.wins?'先交双梨盏有 '+choice.early+' 条，先交蜜梨花有 '+choice.late+' 条。':'快单后赶不上蜜梨花，鲜梨露又只剩一步，无法完成合成和交付。'
}
by('due').onchange=by('arrival').onchange=showSchedule
showSchedule()
function showExperiment(mode,entry,value){
  const box=by('probe')
  box.hidden=!entry
  if(!entry){box.innerHTML='';return}
  const model=experiments[mode],v=value??model.start
  const result=probe(mode,v)
  box.innerHTML='<div class="row"><h3>'+esc(model.title)+'</h3><small>本地算例　'+link(entry.source,entry.repo)+'</small></div>'+
    '<p>'+esc(model.text)+'</p><div class="links"><span>'+esc(model.control)+'</span>'+
    model.values.map(k=>'<button aria-pressed="'+(v===k)+'" data-value="'+k+'">'+k+esc(model.unit)+'</button>').join('')+
    '</div><output aria-live="polite">'+esc(result.summary)+'</output><small>'+esc(model.note)+'</small>'
  for(const b of box.querySelectorAll('button'))b.onclick=()=>{
    showExperiment(mode,entry,Number(b.dataset.value))
    box.querySelector('[aria-pressed="true"]').focus({preventScroll:true})
  }
}
function render(reset=true){
  if(reset)offset=0
  const filters=Object.fromEntries(names.map(k=>[k,by(k).value]))
  const {summary:n,plan,items}=index.search({...filters,q:by('q').value.slice(0,240),literal:by('literal').checked,limit:batch,offset})
  const focus=filters.mechanism||plan.group||plan.intents[0]||''
  for(const btn of by('tabs').querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn.dataset.track===focus))
  const model=Object.hasOwn(experiments,focus)?experiments[focus]:null
  const all=items.flatMap(x=>x.entries)
  const example=model?all.find(e=>e.id===model.source):null
  showExperiment(focus,example)
  by('recipe').hidden=!all.some(e=>e.id.startsWith('coop-cooking/'))||focus!==cooking
  by('n').textContent=n.repos+' 仓 · '+n.entries+' 条依据'
  by('breakdown').textContent='固定实现 '+n.fixed+'　含线索 '+n.lead+'　许可待核 '+n.pending+(n.external?'　含扩展 '+n.external:'')
  const translated=[...plan.intents.map(k=>topics[k]),...plan.devices.map(k=>devices[k])]
  if(plan.rewrite)translated.push(plan.rewrite)
  const advanced=names.slice(4).map(k=>filters[k]).filter(Boolean)
  by('parsed').textContent=(translated.length?'识别为 '+translated.join(' / ')+'。可勾选原文匹配缩小范围。':'多项条件须在同一条记录中满足。按仓合并，证据层级可重叠。')+(advanced.length?' 附加筛选 '+advanced.join(' / '):'')
  by('results').innerHTML=items.map(({repo,entries})=>'<article><div class="row"><span class="repo">'+esc(repo)+'</span><small>'+entries.length+' 条</small></div>'+entries.map(renderEntry).join('')+'</article>').join('')
  by('empty').hidden=n.repos>0
  by('prev').disabled=offset===0
  by('next').disabled=offset+batch>=n.repos
  by('position').textContent=(n.repos?1+Math.floor(offset/batch):0)+' / '+Math.ceil(n.repos/batch)
}
function reset(track=''){
  for(const k of names)by(k).value=''
  by('q').value='';by('literal').checked=false;by('mechanism').value=track
  render()
}
initialize()
const params=new URLSearchParams(location.search)
for(const k of names){
  if(params.has(k))by(k).value=k==='mechanism'&&params.get(k)==='coop'?cooking:params.get(k)
  by(k).onchange=()=>render()
}
if(names.slice(4).some(k=>by(k).value))by('more').open=true
by('literal').checked=params.get('literal')==='1'
by('q').value=(params.get('q')||'').slice(0,240)
by('q').oninput=()=>render()
by('literal').onchange=()=>render()
by('reset').onclick=()=>reset()
for(const b of by('tabs').querySelectorAll('button'))b.onclick=()=>reset(b.dataset.track)
for(const [id,delta] of [['next',batch],['prev',-batch]])by(id).onclick=()=>{
  offset+=delta;render(false);by('counts').scrollIntoView()
}
function swap(patch){
  const nextIndex=completeIndex(catalog,patch)
  index=nextIndex
  initialize()
  by('remove').disabled=!patch
  by('patchInfo').textContent=patch?index.summary.external?'已载入 '+index.summary.external+' 个扩展仓。':'没有新增观察，已忽略重复记录。':'已移除扩展。'
  reset()
  if(patch&&index.summary.external){by('status').value='external';render()}
}
by('file').onchange=async function(){
  const seq=++token,f=this.files[0]
  this.value=''
  if(!f)return
  try{
    if(f.size>3*1024*1024)throw new Error('文件超过 3 MiB')
    const parsed=JSON.parse((await f.text()).replace(/^\uFEFF/,''))
    if(seq===token)swap(parsed)
  }catch(err){if(seq===token)by('patchInfo').textContent='未加载。'+(err instanceof SyntaxError?'JSON 格式有误。':err.message)}
}
by('remove').onclick=()=>{token++;swap()}
render()

if(params.has('ref'))openProof(params.get('ref'))
