'use strict'
// MODEL
const id=k=>document.getElementById(k)
const sign=v=>v>0?'+'+v:String(v)
let key,path=[],pages={}
const choice=(label,fn,attrs={})=>{
  const b=document.createElement('button')
  b.textContent=label
  Object.assign(b.dataset,attrs)
  b.onclick=fn
  return b
}
function aim(){
  const r=gateAt(+id('range').value)
  id('label').textContent=sign(r.ms)+' 毫秒'
  id('range').setAttribute('aria-valuetext',id('label').textContent)
  id('dot').style.left=(r.ms+180)/3.6+'%'
  id('pos').textContent='预览位置　门心'+(r.cm===0?'正中':(r.cm<0?'左侧 ':'右侧 ')+Math.abs(r.cm)+' 厘米')+'。按下方按钮判定。'
}
function setup(next){
  if(key)pages[key]={path,aim:id('range').value}
  key=next
  path=pages[key]?.path||[]
  const item=experiments[key]
  for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-pressed',String(b.dataset.key===key))
  for(const field of ['heading','intro','note'])id(field).textContent=item[field]
  id('places').innerHTML=key==='proof'?Object.entries(stations).map(([s,attr])=>'<div class="station"><b>'+item.actions[s]+'</b>'+attr[0]+'印 · '+attr[1]+'班</div>').join(''):''
  id('track').hidden=key!=='gate'
  id('range').value=pages[key]?.aim??0
  aim()
  id('demos').replaceChildren('重放示例',...item.demos.map(([name,inputs],i)=>choice(name,()=>{
    path=inputs.slice()
    if(key==='gate'){id('range').value=path[0];aim()}
    paint()
  },{demo:i})))
  id('actions').className='actions '+key
  id('actions').replaceChildren(...Object.entries(item.actions).map(([code,text])=>choice(text,()=>{
    path.push(key==='gate'?Number(id('range').value):code)
    paint()
  },{act:code})))
  paint()
}
const slot=(txt,c='')=>'<span class="'+c+'">'+txt+'</span>'
function panel({state:s,log,won},j){
  const last=log.at(-1)
  let title,slots
  if(key==='stock'){
    title=s.coins+' 币 · '+s.units+' 份'
    slots=slot(s.small?'小单 ✓':'待交小单',s.small?'ok':'')+slot(s.large?'大单 ✓':'待交大单',s.large?'ok':'')
  }else if(key==='proof'){
    title=won?'已签收':'已查 '+(+s.seal+Number(s.ticket))+' / 2'
    slots=slot(s.seal?'蓝印':'未查印',s.seal?'ok':'')+slot(s.ticket?'晚班':'未查票',s.ticket?'ok':'')
  }else{
    title=s?sign(s.ms)+' 毫秒':'等待试按'
    slots=slot(s?s.time?'拍内':'拍外':'时差',s?.time?'ok':'')+slot(j?(s?s.space?'门内':'门外':'位置'):'忽略位置',j&&s?.space?'ok':'')
  }
  const msg=won&&key!=='gate'?(key==='stock'?'两单已交齐':'退件已签收'):last?.why||'等你操作'
  return '<article class="card"><h2><b>'+('AB'[j])+'</b>'+experiments[key].pairs[j]+'</h2><div class="big">'+title+'</div><div class="state">'+slots+'</div><div class="reason '+(won?'good':last&&!last.ok?'bad':'')+'">'+msg+'</div></article>'
}
function paint(){
  const results=replay(key,path)
  id('panels').innerHTML=results.map(panel).join('')
  id('back').disabled=!path.length
  for(const b of id('actions').children)b.disabled=(key!=='gate'&&results.every(r=>r.won))||path.length>=64
  id('count').textContent='操作记录 · '+path.length+' / 64'+(path.length===64?'　请撤一步或重开':'')
  id('log').innerHTML=path.length?'<div class="log"><b>动作</b><b>A</b><b>B</b></div>'+path.map((x,i)=>'<div class="log"><span>'+(i+1)+'　'+(key==='gate'?sign(x)+' ms':experiments[key].actions[x])+'</span>'+results.map(row=>slot(row.log[i].why,row.log[i].ok||row.log[i].locked?'':'refuse')).join('')+'</div>').reverse().join(''):'<small>试一次动作，记录会列出两边各自的结果，最近一次在上方。</small>'
}
for(const [k,item] of Object.entries(experiments))document.querySelector('nav').append(choice(item.title,()=>setup(k),{key:k}))
id('range').oninput=aim
id('reset').onclick=()=>{path=[];id('range').value='0';aim();paint()}
id('back').onclick=()=>{path.pop();if(key==='gate'){id('range').value=path.at(-1)??0;aim()}paint()}
const entry=new URLSearchParams(location.search).get('case')
setup(Object.hasOwn(experiments,entry)?entry:'stock')
