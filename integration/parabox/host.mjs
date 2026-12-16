import {catalog,allowManifest,validateConfig,validatePlay,acceptEvent,check,maxCompressed,maxExpanded} from './catalog.mjs'

// Both variables are supplied by build.mjs. The HTTP edition fetches only the selected player.
const $=id=>document.getElementById(id)
let current, game=catalog[0], mode=game.modes[0], busy=false, seq=0, disposed=0
const status=s=>{$('status').textContent=s}
function event(label) {
  const li=document.createElement('li'),list=$('events')
  li.textContent=String(seq).padStart(2,'0')+'  '+label
  list.append(li)
  while(list.children.length>10)list.firstElementChild.remove()
  list.scrollTop=list.scrollHeight
}
function controls(){
  for(const choice of document.querySelectorAll('button[data-choice]')){
    choice.disabled=busy
    choice.setAttribute('aria-pressed',String(choice.id===game.id||choice.id===mode.id))
  }
  $('pause').disabled=busy||!current?.started||current.ended||current.waiting
  $('pause').textContent=current?.paused?'继续':'暂停'
  $('restart').disabled=busy||!current?.ready||current.waiting
  $('quit').disabled=busy||!current
  $('counter').textContent='当前 '+Number(!!current)+' 个实例　·　已释放 '+disposed+' 个'
}
function option(box,item,fn){
  const button=document.createElement('button')
  button.dataset.choice='true'
  button.id=item.id
  button.textContent=item.label||item.title
  button.onclick=fn
  $(box).append(button)
}
async function readLimit(stream,limit){
  const reader=stream.getReader(),parts=[]
  let size=0
  try {
    while(true){
      const {done,value}=await reader.read()
      if(done)break
      size+=value.byteLength
      check(size<=limit,'数据超出限制')
      parts.push(value)
    }
  }finally{await reader.cancel().catch(()=>{})}
  return new Uint8Array(await new Blob(parts).arrayBuffer())
}
async function fetchBytes(path,limit) {
  const r=await fetch(path,{credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(16000)})
  check(r.ok&&r.body,'未能读取玩家包或清单')
  return readLimit(r.body,limit)
}
async function load(g) {
  const row=releases.find(x=>x.manifest.gameId===g.id)
  const manifest=embedded?row.manifest:JSON.parse(new TextDecoder().decode(await fetchBytes('manifests/'+g.id+'.json',8192)))
  allowManifest(g,manifest)
  check(manifest.artifact.sha256===row.manifest.artifact.sha256,'清单与本次发布版本不符')
  const bytes=embedded?Uint8Array.from(atob(embedded[g.id]),c=>c.charCodeAt(0)):await fetchBytes(manifest.artifact.path,maxCompressed)
  check(bytes.length===row.bytes && bytes.length<=maxCompressed,'玩家包长度不符，请检查压缩包是否被服务器自动解压')
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
  check(digest===manifest.artifact.sha256,'玩家包校验失败')
  const data=await readLimit(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),maxExpanded)
  check(data.length===row.expanded,'展开长度不符')
  const play=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(data))
  validatePlay(g,play)
  $('digest').textContent='校验通过 · SHA-256 '+digest.slice(0,12)+'…'
  $('size').textContent=(bytes.length/1048576).toFixed(2)+' MB　/　'+manifest.adapter
  return play
}

// Local audition only. Keep per-entry preferences in this page, never in a platform account.
const preferences=new Map()
function srcdoc(play,g,m){
  const config={...play.game_config,...m.config}
  validateConfig(g.id,config)
  const safe=v=>JSON.stringify(v).replaceAll('<','\\u003c')
  let prelude='window.gameConfig='+safe(config)+';'
  if(g.id==='alpine-line'){
    prelude+='const values='+safe(preferences.get(m.id)||{})+';'+
      'window.gameStorage={read:key=>values[key],write:(key,value)=>{'+
      'if(!["alpine.musicOff","alpine.audioOff"].includes(key)||typeof value!=="boolean")return false;'+
      'values[key]=value;parent.postMessage({type:"ARES_PREF",key,value},"*");return true}};'
  }
  const race=g.id==='echo-crash'&&m.id==='race'
  const boot='<script>'+(race?'document.body.dataset.pack="";':'')+'window.run("play")<\/script>'
  // Insert before any module reads its initial settings. Never patch the stored artifact.
  const html=play.game_code.replace(/<head\b[^>]*>/i,head=>head+'<script>'+prelude+'<\/script>')
  check(html!==play.game_code,'缺少 head 元素')
  return html.replace(/<\/body>\s*<\/html>\s*$/i,()=>boot+'</body></html>')
}
function waitFor(a,key,ms) {
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{a[key]=null;reject(Error('游戏未按时响应，请重试'))},ms)
    a[key]=()=>{clearTimeout(timer);a[key]=null;resolve()}
  })
}
function send(action){current?.frame.contentWindow.postMessage({type:'ZAOCHANG_'+action},'*')}
window.addEventListener('message',e=>{
  const a=current,v=e.data
  if(!a||e.source!==a.frame.contentWindow||e.origin!=='null')return
  if(a.game.id==='alpine-line'&&!a.closing&&v?.type==='ARES_PREF'&&typeof v.value==='boolean'&&
     ['alpine.musicOff','alpine.audioOff'].includes(v.key)){
    preferences.set(a.mode.id,{...preferences.get(a.mode.id),[v.key]:v.value})
    return
  }
  const code=acceptEvent(a.game,v)
  if(!code)return
  if(a.closing){
    if(code==='DISPOSED'&&a.release){event(code);disposed++;a.release()}
    return
  }
  if(code==='READY'){
    if(!a.ready){a.ready=true;event(code);status('已就绪，等待操作');a.boot?.()}
  }else if(!a.ready)return
  else if(code==='STARTED'){
    a.started=true;a.ended=false;a.paused=false;event(code);status('正在游玩')
  }else if(code==='PAUSED'&&a.started&&!a.ended){
    a.paused=v.paused;event(code+' '+a.paused);status(a.paused?'已暂停':'正在游玩')
    if(a.waiting&&a.expected===a.paused)a.ack?.()
  }else if(code==='END'&&a.started&&!a.ended){
    a.ended=true;event(code+' '+(v.win?'WIN':'LOSS'));status(v.win?'本局达标':'本局结束')
  }
  controls()
})
async function release(){
  const a=current
  if(!a)return
  a.closing=true;a.ack?.()
  const done=waitFor(a,'release',5000)
  send('DISPOSE')
  try{await done}finally{a.frame.remove();current=null}
}
async function select(g,m) {
  if(busy)return
  busy=true;$('retry').hidden=true;controls()
  try{
    await release()
    if(!g){status('已退出');$('message').textContent='选择上方游戏重新进入';return}
    game=g;mode=m;seq++
    $('modes').replaceChildren()
    for(const next of g.modes)option('modes',next,()=>select(g,next))
    $('title').textContent=g.title;$('version').textContent=g.version+'　/　'+g.id
    const touchHelp={
      free:'点击出发，左下方转向，轻点换装备。',
      tour:'左右转向，按住蓄力，松开起跳。穿过 21 道检查点。',
      race:'按住油门起跑，左下方转向。三圈内争进前三。',
      crash:'按住油门驶向车队，一次连撞 4 辆目标车。',
      road:'点击出击，左摇杆移动，右侧攻击或格挡。',
      north:'点击出击，左摇杆走位，冲刺靠近后按住攻击。'
    }
    $('digest').textContent='';$('size').textContent=''
    $('help').textContent=matchMedia('(pointer:coarse)').matches?touchHelp[m.id]:m.help
    $('message').textContent='正在校验游戏…';status('正在加载');controls()
    const play=await load(g)
    const frame=document.createElement('iframe')
    frame.title=g.title+' · '+m.label
    frame.setAttribute('sandbox','allow-scripts')
    frame.srcdoc=srcdoc(play,g,m)
    current={frame,game:g,mode:m,waiting:false}
    event('LOAD '+m.id)
    const boot=waitFor(current,'boot',45000)
    $('stage').append(frame)
    await boot;frame.focus()
  }catch(err){
    current?.frame.remove();current=null;status('加载失败');event('ERROR')
    $('message').textContent=err.message;$('retry').hidden=false
  }finally{busy=false;controls()}
}
$('pause').onclick=async()=>{
  const a=current
  a.waiting=true;a.expected=!a.paused;controls()
  const wait=waitFor(a,'ack',4200)
  send(a.expected?'PAUSE':'RESUME');a.frame.focus()
  try{await wait}catch{if(current===a){status('未收到暂停或继续回执');event('ACK TIMEOUT');$('retry').hidden=false}}
  finally{a.waiting=false;controls()}
}
$('restart').onclick=()=>{
  current.paused=false;current.started=false;current.ended=false
  event('RESTART SENT');status('已请求重开');send('RESTART');current.frame.focus();controls()
}
$('quit').onclick=()=>select(null)
$('retry').onclick=()=>select(game,mode)
$('source').textContent=embedded?'离线试玩 · 单文件':'按需加载 · 每次一个玩家包'
for(const g of catalog)option('games',g,()=>select(g,g.modes[0]))
select(game,mode)
