const by=id=>document.getElementById(id)
const esc=v=>String(v).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))
const option=(value,title)=>'<option value="'+esc(value)+'">'+esc(title)+'</option>'
const names=['mechanism','device','status','licenseStatus','license','engine','role','topic']
let index=createIndex(catalog),offset=0,token=0
const batch=6
function fill(id,dict,all){
  const old=by(id).value
  by(id).innerHTML=option('',all)+Object.entries(dict).map(([val,desc])=>option(val,desc)).join('')
  by(id).value=Object.hasOwn(dict,old)?old:''
}
const mapLabels=items=>Object.fromEntries(items.map(s=>[s,s]))
function initialize(){
  const f=index.facets,n=index.summary
  by('total').textContent=n.repos+' 个去重仓库 · '+n.fixed+' 个有固定实现 · '+n.leadOnly+' 个只有线索'+(n.external?' · '+n.external+' 个含扩展':'')+'。含工具与示例，仓库数不代表可运行组件数。'
  fill('mechanism',{...topics,...mapLabels(f.tags)},'所有机制')
  fill('device',devices,'所有设备')
  fill('status',evidence,'所有证据')
  fill('licenseStatus',approvals,'所有状态')
  for(const [id,key] of [['license','licenses'],['engine','engines'],['role','roles'],['topic','topics']])fill(id,mapLabels(f[key]),'全部')
}
const tag=(s,w=false)=>'<span class="label'+(w?' warning':'')+'">'+esc(s)+'</span>'
const link=(url,label)=>'<a href="'+esc(url)+'" rel="noreferrer">'+esc(label)+'</a>'
const field=(title,text)=>'<dt>'+esc(title)+'</dt><dd>'+esc(text)+'</dd>'
const warn=e=>['pending','reported','review'].includes(e.licenseStatus)
function renderEntry(e){
  const lead=e.status==='lead',supplied=e.status==='external'
  const unit=e.symbol?e.symbol+' · ':''
  const info=lead?field('线索',e.observation):field('原场景',unit+e.observation)
  const item=e.refs.map(url=>link(url,url.split('/').slice(7).join('/')||'仓库入口')).join('')
  const rights=e.licenseUrl?link(e.licenseUrl,'许可出处'):'缺许可出处'
  return '<section><div class="meta">'+tag(evidence[e.status],lead||supplied)+tag(e.engine)+tag(e.role)+e.devices.map(k=>tag(devices[k])).join('')+'</div>'+
    '<h3>'+esc(e.principle)+'</h3><dl>'+info+field(lead?'待核':'怎么试',e.parameter)+field('风险',e.risk)+'</dl>'+
    '<div class="links">'+tag(e.license,warn(e))+tag(approvals[e.licenseStatus],warn(e))+link(e.source,lead?'查看线索':'实现位置')+rights+'</div>'+
    '<details><summary>版本、适用范围与复测</summary>'+
    '<div class="code">'+esc(e.commit)+'</div>'+
    (e.check&&e.check!==e.parameter?'<p>复测建议　'+esc(e.check)+'</p>':'')+
    '<p>'+esc(e.scope)+'</p><p>'+esc(e.topic+' · '+e.tags.join(' / '))+'</p>'+
    '<div class="sources">'+item+'</div>'+
    (e.digest?'<p class="code">文件摘要　'+esc(e.digest)+'</p>':'')+
    (e.licenseDigest?'<p class="code">许可摘要　'+esc(e.licenseDigest)+'</p>':'')+
    '<p class="code">'+esc(e.id)+'</p></details></section>'
}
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
  const focus=filters.mechanism||plan.intents[0]||''
  for(const btn of by('tabs').querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn.dataset.track===focus))
  const model=Object.hasOwn(experiments,focus)?experiments[focus]:null
  const all=items.flatMap(x=>x.entries)
  const example=model?all.find(e=>e.id===model.source):null
  showExperiment(focus,example)
  by('n').textContent=n.repos+' 仓 · '+n.entries+' 条依据'
  by('breakdown').textContent='固定实现 '+n.fixed+'　含线索 '+n.lead+'　许可待核 '+n.pending+(n.external?'　含扩展 '+n.external:'')
  const translated=[...plan.intents.map(k=>topics[k]),...plan.devices.map(k=>devices[k])]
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
  if(params.has(k))by(k).value=params.get(k)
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
  const nextIndex=createIndex(catalog,patch)
  index=nextIndex
  initialize()
  by('remove').disabled=!patch
  by('patchInfo').textContent=patch?'已载入 '+index.summary.external+' 个扩展仓。请在来源证据选「扩展声明」。':'已移除扩展。'
  reset()
  if(patch){by('status').value='external';render()}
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
