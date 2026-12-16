// Inlined as a module at build time. Exports embed only timing decisions.
// Reopening starts with a clean interface and recomputes both outcomes.
const $=id=>document.getElementById(id)
const base='<!DOCTYPE html>\n'+document.documentElement.outerHTML
const {begin,run,validate,length,hz,cut,start}=createTrials(createScene,episode.config)
const bundle=JSON.parse($('takes').textContent)
const original={a:validate(bundle.a),b:bundle.b===null?null:validate(bundle.b)}
const ctx=document.querySelector('canvas').getContext('2d')
const ms=n=>Math.round(n*1000/hz)+' ms'
const when=n=>n===null?'未闪':ms(n)+' 闪'
const turn=n=>n===length?'一直向上':ms(n)+' 转左'
const direction=m=>(m&2?'→ 右':m&4?'↑ 上':'← 左')+(m&16?' + 闪':'')
const events={hit:'掉心',dash:'闪避发动',dodge:'避开追兵',pickup:'拾取',block:'护盾抵挡',lost:'失败',won:'通关'}
const bonus=(n,unit)=>n===0?'':(n>0?'多':'少')+Math.abs(n)+unit
const report=t=>run(t).report()
const txt=(id,s)=>$(id).textContent=s
const add=(node,s,tag)=>{const child=document.createElement(tag);child.textContent=s;node.append(child)}
const same=(a,b)=>b&&a.flash===b.flash&&a.up===b.up
let a,b,selected,ra,rb,track,live,rate=.25,mode='ready',frame=0,origin=0,offset=0,owner=null
const current=()=>selected==='a'?a:b
function lane(id,t,r){
  const el=$(id),plan=el.querySelector('.plan'),result=el.querySelector('strong')
  el.disabled=!t||mode==='live'
  el.setAttribute('aria-pressed',String(id===selected))
  plan.replaceChildren()
  result.textContent=''
  result.dataset.hurt=String(!!r?.hits)
  if(!t){
    plan.textContent='等你出手'
    add(plan,'按住上行，或在下方提前闪避','small')
    return
  }
  plan.textContent=when(t.flash)
  add(plan,turn(t.up),'small')
  result.textContent=r.status==='lost'?'失败 · 0 心':r.hp+' 心'
  add(result,r.score+' / '+start.target+' 枚','small')
}
function describe(){
  if(!b)return a.flash===null?'A 没有闪避。可点「加回闪避」再试。':a.flash===0?'A 一上来就闪。试试推迟几步。':'A 在第 '+(a.flash+1)+' 步闪避。试试只改闪避时机，其他按法都保留。'
  const delta=b.flash!==null&&a.flash!==null?a.flash-b.flash:0
  const changed=[
    delta?'闪避'+(delta>0?'提前':'推后')+ms(Math.abs(delta)):a.flash===b.flash?'':b.flash===null?'取消闪避':'加上闪避',
    a.up!==b.up?'上行'+(b.up>a.up?'多':'少')+ms(Math.abs(a.up-b.up)):''
  ].filter(Boolean)
  if(!changed.length)return '两次按法相同，结果一致。试试移动下方的闪避时间。'
  const diff=[bonus(rb.hp-ra.hp,' 心'),bonus(rb.score-ra.score,' 枚')].filter(Boolean)
  const result=diff.length?diff.join('，')+(rb.score===ra.score?'，得分相同':rb.hp===ra.hp?'，剩余心数相同':''):'心数和得分都没变'
  return 'B '+changed.join('、')+'。'+result+'。'+(rb.status==='lost'?'这次被追上了。':'')
}
function explain(id,t,r){
  if(!t)return
  const inputs=r.runs.slice(1).map(([mask,n])=>direction(mask)+' × '+n)
  const seen=r.events.map(e=>e.tick+' 步'+events[e.name])
  add($('records'),id.toUpperCase()+'　'+inputs.join('，')+'。'+(seen.length?seen.join('，')+'。':'这段没有发生接触或拾取。'),'p')
}
function update(){
  const busy=mode==='live',t=b||a
  lane('a',a,ra);lane('b',b,rb)
  txt('diff',busy?'这一次正由你操作。松开上行就会转左，按闪避可以穿过追兵。':describe())
  $('records').replaceChildren()
  explain('a',a,ra);explain('b',b,rb)
  $('cancel').hidden=!busy
  $('pin').disabled=busy||!b||same(a,b)
  $('flash').value=t.flash??0
  $('upTime').value=t.up
  $('omit').setAttribute('aria-pressed',String(t.flash===null))
  txt('omit',t.flash===null?'加回闪避':'这次不闪')
  txt('flashTime',t.flash===null?'不闪':ms(t.flash)+' · '+t.flash+' 步后')
  txt('turnTime',t.up===length?'全程上行':ms(t.up)+' · '+t.up+' 步后')
  for(const id of ['save','trace','speed','restore','omit','upTime','play','seek'])$(id).disabled=busy
  $('flash').disabled=busy||t.flash===null
  $('flashLess').disabled=busy||!t.flash
  $('flashMore').disabled=busy||t.flash===null||t.flash===length-1
  $('upLess').disabled=busy||t.up===0
  $('upMore').disabled=busy||t.up===length
  $('earlier').disabled=busy||t.flash===null||t.flash===0
  txt('earlier',t.flash?'提前 '+Math.min(7,t.flash)+' 步闪':'提前闪避')
}
function paint(){
  track.draw(ctx)
  const s=track.state,r=track.report(),t=track.tick
  const playing=mode==='live'||mode==='replay'
  txt('mode',mode==='live'?'B　你在操作':selected.toUpperCase()+'　'+(mode==='ready'?'转弯处':mode==='replay'?'回看中':mode==='paused'?'停在这里':s.status==='lost'?'挑战失败':'片段结束'))
  txt('life','♥ '+s.hp+' 心')
  txt('score',s.score+' / '+s.target+' 枚')
  $('seek').value=t
  txt('time',t+' / '+length+' 步')
  txt('pressed',t?direction(r.mask):'→ 转弯前')
  const e=r.events.at(-1)
  let msg=t===0?'从这里接手，向上闪过追兵':e?'第 '+e.tick+' 步'+events[e.name]:'追兵靠近，准备闪避'
  if(mode==='live'&&live.flash===null&&!e)msg='现在可按闪避'
  if(mode==='done'){
    const hit=r.events.find(v=>v.name==='hit')
    msg=s.status==='lost'?'两心耗尽，再试一次':hit?'第 '+hit.tick+' 步掉心 · '+(s.score>start.score?'拿到风能':'未拿到风能'):s.score>start.score?'保住两心，拿到风能':'保住两心，错过风能'
  }
  txt('cue',msg)
  txt('play',mode==='live'?'操作中':mode==='replay'?'Ⅱ 暂停':mode==='paused'?'▶ 继续':mode==='ready'&&!b?'▶ 看示范':'▶ 重播 '+selected.toUpperCase())
  $('up').classList.toggle('active',playing&&!!(r.mask&4))
  $('dash').classList.toggle('active',playing&&!!(r.mask&16))
}
function stop(){
  cancelAnimationFrame(frame)
  owner=null
}
function reset(){
  stop()
  a=original.a;b=original.b
  ra=report(a);rb=b?report(b):null
  selected=b?'b':'a'
  mode='ready';track=begin()
  txt('saved','')
  update();paint()
}
function finish(){
  stop()
  if(mode==='live'){
    const saved=validate(live)
    // Do not turn a dropped animation frame or abandoned press into a result.
    const result=report(saved)
    if(JSON.stringify(result)!==JSON.stringify(track.report()))throw Error('输入未能复算')
    b=saved;rb=result
    selected='b'
  }
  mode='done'
  update();paint()
}
function advance(now){
  const target=Math.min(length,offset+Math.floor(Math.max(0,now-origin)*rate*hz/1000))
  const plan=mode==='live'?live:current()
  while(track.tick<target&&track.state.status==='playing')track.step(plan)
  if(track.tick===length||track.state.status!=='playing')finish()
  else paint()
}
function animate(now){
  if(mode!=='live'&&mode!=='replay')return
  advance(now)
  if(mode==='live'||mode==='replay')frame=requestAnimationFrame(animate)
}
function play(next){
  mode=next
  offset=track.tick;origin=performance.now()
  update();paint()
  frame=requestAnimationFrame(animate)
}
function watch(id){
  if(mode==='live')return
  const stage=document.querySelector('.stage')
  if(stage.getBoundingClientRect().top<0)stage.scrollIntoView({block:'start'})
  stop();selected=id;track=begin()
  play('replay')
}
function pause(){
  stop();mode='paused';paint()
}
$('play').onclick=()=>{
  if(mode==='replay')pause()
  else if(mode==='paused'&&track.tick<length&&track.state.status==='playing')play('replay')
  else watch(selected)
}
$('seek').oninput=()=>{
  if(mode==='live')return
  stop()
  track=run(current(),Number($('seek').value))
  mode=track.tick>=length||track.state.status!=='playing'?'done':'paused'
  paint()
}
$('speed').onclick=()=>{
  if(mode==='replay'){offset=track.tick;origin=performance.now()}
  rate=rate===.25?1:.25
  txt('speed',rate===.25?'¼ 倍慢放':'1 倍原速')
}
$('a').onclick=()=>watch('a')
$('b').onclick=()=>watch('b')
function change(patch,replay=false){
  if(mode==='live')return
  stop()
  b=validate({...(b||a),...patch});rb=report(b);selected='b'
  txt('saved','')
  if(replay)watch('b')
  else{mode='done';track=run(b);update();paint()}
}
$('earlier').onclick=()=>change({flash:Math.max(0,(b||a).flash-7)},true)
$('omit').onclick=()=>change({flash:(b||a).flash===null?a.flash??9:null})
$('pin').onclick=()=>{
  if(mode==='live'||!b)return
  stop()
  a=b;ra=rb;b=null;rb=null;selected='a'
  mode='ready';track=begin();update();paint()
  txt('diff','刚才的 B 已成为 A。现在可只改一个时机再试。')
  txt('saved','')
}
$('restore').onclick=reset
for(const field of ['up','flash']){
  const el=$(field==='up'?'upTime':'flash')
  el.oninput=()=>change({[field]:Number(el.value)})
  for(const [suffix,step] of [['Less',-1],['More',1]])$(field+suffix).onclick=()=>change({[field]:Number(el.value)+step})
}
function launch(source){
  if(mode==='live')return
  stop()
  live={up:length,flash:null}
  track=begin();owner=source;selected='b'
  txt('saved','')
  play('live')
}
function release(source){
  if(mode!=='live'||owner!==source)return
  advance(performance.now())
  if(mode==='live'){live.up=track.tick;owner=null}
}
function flash(){
  if(mode!=='live'){txt('cue','先按住上行，再点闪避');return}
  if(live.flash!==null)return
  advance(performance.now())
  if(mode==='live')live.flash=track.tick
}
function abort(){
  if(mode==='replay')pause()
  else if(mode==='live'){
    stop();selected=b?'b':'a';mode='ready';track=begin();update();paint()
    txt('cue','本次已取消，先前结果保留')
  }
}
$('cancel').onclick=abort
for(const id of ['up','dash']){
  const el=$(id)
  el.oncontextmenu=e=>e.preventDefault()
  el.onpointerdown=e=>{
    if(e.button!==0)return
    e.preventDefault()
    el.setPointerCapture(e.pointerId)
    if(id==='up')launch(e.pointerId)
    else flash()
  }
  el.onpointerup=e=>{if(id==='up')release(e.pointerId)}
  el.onpointercancel=el.onlostpointercapture=e=>{if(id==='up'&&owner===e.pointerId)abort()}
}
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='Escape'){abort();return}
  if(e.target.type==='range'&&mode!=='live'&&e.code!=='KeyW')return
  if(e.code==='ArrowUp'||e.code==='KeyW'){
    e.preventDefault()
    if(!e.repeat)launch(e.code)
  }
  if(e.code==='Space'&&mode==='live'){e.preventDefault();if(!e.repeat)flash()}
})
window.addEventListener('keyup',e=>release(e.code))
window.addEventListener('blur',abort)
document.addEventListener('visibilitychange',()=>{if(document.hidden)abort()})
function download(filename,type,data){
  const url=URL.createObjectURL(new Blob([data],{type}))
  const link=document.createElement('a')
  link.href=url;link.download=filename
  document.body.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
$('save').onclick=()=>{
  const copy={a:validate(a),b:b&&validate(b)}
  const marker=/<script type="application\/json" id="takes">[^<]*<\/script>/
  if(!marker.test(base))throw Error('找不到按键记录')
  const html=base.replace(marker,()=>'<script type="application/json" id="takes">'+JSON.stringify(copy)+'<\/script>')
  download('night-run-091.html','text/html;charset=utf-8',html)
  txt('saved','已请求下载。打开新文件可从同一弯道再改。')
}
$('trace').onclick=()=>{
  const record=t=>t?{input:t,...report(t)}:null
  download('night-run-091.json','application/json',JSON.stringify({
    format:'zaochang/turn/1',...episode,hz,cut,length,keys:{left:1,right:2,up:4,action:16},a:record(a),b:record(b)
  },null,2))
}
reset()
