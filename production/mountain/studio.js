// All executable markup is from the pinned, reviewed game. Imported files may only contain the six rule values.
const get=id=>document.getElementById(id)
const {configure,courseFor,outfits,courses,baseConfig}=Alpine
const keys=Object.keys(baseConfig),json=v=>JSON.stringify(v).replaceAll('<','\\u003c')
const same=(a,b)=>a&&b&&keys.every(k=>a[k]===b[k])
const sport=c=>c.course==='glide'?'wing':c.sport
const desc=c=>outfits[sport(c)].name+' · '+courses[c.course].name
const valid=raw=>{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==keys.length||!keys.every(k=>Object.hasOwn(raw,k)))throw Error('需要本工坊导出的六项设置')
 return configure(raw)
}
const levels=[['easy','轻松',18,13],['default','标准',22,9],['fast','高手',28,7]]
let draft=configure(),applied=null,phase='preparing',frame=null,pack=null,busy=true,toastID,lastGround='summit',readyRules,abortTimer,releaseAck
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const action=get('make'),waitingPanel=get('wait'),viewer=get('viewer'),stage=get('stage')
const say=text=>{const t=get('toast');clearTimeout(toastID);t.hidden=false;t.textContent=text;toastID=setTimeout(()=>t.hidden=true,3100)}
function option(key,name,root,onClick,img){
 const el=document.createElement('button')
 el.type='button';el.dataset.key=key;el.setAttribute('aria-pressed','false')
 if(img){const shot=new Image();shot.src=img;shot.alt='';el.append(shot);el.insertAdjacentHTML('beforeend',icon('ok'))}
 el.append(document.createTextNode(name))
 el.onclick=onClick;get(root).append(el)
 return el
}
function patch(changes){draft=configure(changes,draft);render()}
for(const key of ['ski','board','bike','wing']){
 option(key,outfits[key].name,'sports',()=>{
   if(key==='wing'){
     if(draft.course!=='glide')lastGround=draft.course
     patch({course:'glide'})
   }else patch({sport:key,course:draft.course==='glide'?lastGround:draft.course})
 },stills[key])
}
for(const key of ['summit','dash','skyline','free','glide']){
 option(key,courses[key].name,'routes',()=>patch({course:key}))
}
for(const [id,name] of [['sunset','暮光'],['blue','蓝调夜场']])option(id,name,'light',()=>patch({scene:id}))
for(const [id,name,speed,gateWidth] of levels)option(id,name,'levels',()=>patch({speed,gateWidth}))
const units={speed:' m/s',gateWidth:' m',target:' 门'}
for(const k of Object.keys(units))get(k).oninput=e=>patch({[k]:e.currentTarget.valueAsNumber})
get('fine').ontoggle=()=>{get('fine').querySelector('summary b').textContent=get('fine').open?'收起':'微调'}
function sync(root,id){
 for(const btn of get(root).children)btn.setAttribute('aria-pressed',String(id===btn.dataset.key))
}
const descriptions={
 summit:'穿过林海和八个跳台，飞越冰谷，再落雪冲线。',
 dash:'从山顶短程抢秒，漏第 4 门出局。门数可在下方微调。',
 skyline:'从公园起跳，自动切翼装，飞过空中终点。',
 free:'无淘汰，自由换装备。进游戏后按 M 可选出发点。',
 glide:'从冰谷起飞，穿过至少 5 个光环。按住俯冲，松开拉平。'
}
function render(){
 sync('sports',sport(draft));sync('light',draft.scene);sync('routes',draft.course)
 const level=levels.find(([, ,s,w])=>s===draft.speed&&w===draft.gateWidth)
 sync('levels',level?.[0])
 for(const b of get('routes').children)b.hidden=(b.dataset.key==='glide')!==(draft.course==='glide')
 const dash=draft.course==='dash'
 get('story').textContent=descriptions[draft.course]
 get('targetRow').hidden=!dash
 for(const [k,unit] of Object.entries(units)){
   get(k).value=draft[k]
   get(k).parentElement.querySelector('output').textContent=draft[k]+unit
 }
 const c=courseFor(draft)
 const stats=[draft.speed+' m/s','门宽 '+draft.gateWidth+' m']
 if(dash)stats.push(draft.target+' 门')
 if(!level)stats.unshift('自定')
 get('readout').textContent=stats.join('　')
 get('distance').textContent=c.length>=1000?(c.length/1000).toFixed(2)+' km':c.length+' m'
 get('gates').textContent=String(c.gates.length)
 get('gateLabel').textContent=draft.course==='glide'?'光环':dash?'旗门':'检查点'
 get('secs').textContent='~'+Math.round(c.time)+' s'
 const dirty=!same(draft,applied)
 viewer.classList.toggle('dirty',dirty)
 const blocked=busy||!pack
 get('reset').disabled=blocked
 get('import').disabled=!pack
 const danger=phase==='error'
 action.disabled=blocked
 action.querySelector('span').textContent=busy?'正在准备雪场':danger?'重试生成':dirty?'生成新试玩':phase==='ready'?'开始试玩':phase==='playing'||phase==='paused'?'回到试玩':'重新试玩'
 get('json').disabled=get('download').disabled=blocked||dirty||danger
 get('name').textContent=desc(applied||draft)
 get('applyNote').textContent=dirty&&!busy?'生成新试玩后，就能导出这套设置。':'打开后可反复改规则，随时恢复原版。'
 get('fileHint').textContent=dirty&&!busy?'下次生成　'+desc(draft)+'　/　'+(draft.scene==='blue'?'蓝调夜场':'暮光')+'。上方预览仍保留上一次的设置。':'导出一个可离线玩的 HTML 文件。保存设置后，可在这里重新导入。'
 const captions={preparing:'载入雪场…',ready:'试玩已就绪',playing:'正在试玩',paused:'已暂停',finished:'已结算',error:'加载失败'}
 get('state').textContent=dirty&&!busy&&!danger?'已改设置，等待生成':captions[phase]
 get('keys').textContent=matchMedia('(pointer:coarse)').matches?'横滑转向　·　按住动作键':'左右转向　·　空格做动作　·　P 暂停'
}
function setPortrait(on){
 viewer.classList.toggle('tall',on)
 get('tall').setAttribute('aria-pressed',String(on))
 get('wide').setAttribute('aria-pressed',String(!on))
}
get('wide').onclick=()=>setPortrait(false)
get('tall').onclick=()=>setPortrait(true)
const small=matchMedia('(max-width:570px)')
setPortrait(small.matches)
small.addEventListener('change',e=>setPortrait(e.matches))
function expand(on){
 document.body.classList.toggle('big',on)
 document.querySelector('.side').inert=on
 document.querySelector('header').inert=on
 const title=on?'退出放大':'放大试玩'
 get('expand').setAttribute('aria-label',title);get('expand').title=title
 get('expand').innerHTML=icon(on?'close':'screen')
 if(!on)get('expand').focus({preventScroll:true})
}
get('expand').onclick=()=>expand(!document.body.classList.contains('big'))
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('big'))expand(false)})
function send(type){frame?.contentWindow?.postMessage({type:'ZAOCHANG_'+type},'*')}
function showGame(){
 if(!document.body.classList.contains('big')&&matchMedia('(max-width:920px)').matches)viewer.scrollIntoView({block:'start',behavior:'instant'})
 frame?.focus({preventScroll:true})
}
// The first READY message reports rules. Wait until the GPU has finished submitting the lobby too.
async function drawFirstFrame(){
 const report=type=>parent.postMessage({type,slug:'alpine-line'},'*')
 try{
   const api=window.run('play')
   await api.ready
   if(document.body.dataset.state!=='lobby'||!api.stats()?.frames)throw Error()
   const gl=document.getElementById('world').getContext('webgl2')
   if(!gl||gl.isContextLost())throw Error()
   const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
   if(fence){
     gl.flush()
     const until=performance.now()+12500
     while(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){
       if(performance.now()>until||gl.isContextLost())throw Error()
       await new Promise(ok=>setTimeout(ok,25))
     }
     gl.deleteSync(fence)
   }
   await Promise.race([new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))),new Promise(ok=>setTimeout(ok,240))])
   report('ALPINE_PAINTED')
 }catch{report('ALPINE_DID_FAIL')}
}
function launchCode(c){
 const snippet='window.gameConfig='+json(c)+';('+drawFirstFrame.toString()+')()'
 // Some desktop compositors initially rasterize backdrop-filter widgets as blank blocks inside a nested frame.
 const compatibility='<style>#global .icon,#garage button{backdrop-filter:none}#garage button:not([aria-pressed=true]){background:#0a1b31bd}</style>'
 return pack.game_code.replace('</head>',()=>compatibility+'</head>').replace('</body>',()=>'<script>'+snippet+'<\/script></body>')
}
function fail(msg){
 clearTimeout(abortTimer)
 phase='error';busy=false
 waitingPanel.hidden=false;waitingPanel.querySelector('span').textContent=msg
 render()
}
async function detach(){
 const old=frame
 if(!old)return
 const ok=await new Promise(resolve=>{
   const timer=setTimeout(()=>resolve(false),1700)
   releaseAck=()=>{clearTimeout(timer);resolve(true)}
   send('DISPOSE')
 })
 releaseAck=null
 old.remove();frame=null
 stage.dataset.lastDisposal=ok?'released':'timeout'
 if(!ok)say('上个试玩未响应，已关闭旧画面。')
}
function ask(){
 const dialog=get('confirm')
 return new Promise(resolve=>{
   dialog.returnValue='cancel'
   dialog.onclose=()=>resolve(dialog.returnValue==='apply')
   dialog.showModal()
 })
}
let requested=null,userInitiated=false
async function mount(c,fromUser=false){
 if(busy&&fromUser)return
 if(fromUser&&['playing','paused'].includes(phase)&&!await ask())return
 clearTimeout(abortTimer)
 requested=valid(c);draft=configure(requested);userInitiated=fromUser;readyRules=null
 waitingPanel.style.setProperty('--still','url("'+stills[sport(c)]+'")')
 busy=true;phase='preparing';render()
 get('result').hidden=true
 waitingPanel.hidden=false;waitingPanel.querySelector('span').textContent='正在搭建雪场…'
 await detach()
 frame=document.createElement('iframe')
 frame.title='燃雪山脊试玩'
 frame.setAttribute('sandbox','allow-scripts')
 frame.srcdoc=launchCode(requested)
 stage.append(frame)
 if(fromUser)showGame()
 abortTimer=setTimeout(()=>fail('雪场载入超时，请重试或检查硬件加速。'),22000)
}
addEventListener('message',e=>{
 if(!frame||e.source!==frame.contentWindow||e.origin!=='null'||e.data?.slug!=='alpine-line')return
 const m=e.data
 if(m.type==='ZAOCHANG_DISPOSED'){releaseAck?.();return}
 if(releaseAck)return
 if(m.type==='ALPINE_DID_FAIL'){fail('无法加载 3D 场景，请使用支持 WebGL 2 的浏览器。');return}
 if(m.type==='ALPINE_PAINTED'){
   if(!busy||!readyRules)return
   clearTimeout(abortTimer);busy=false;waitingPanel.hidden=true
   applied=readyRules;phase='ready'
   if(userInitiated)showGame()
 }else if(m.type==='ZAOCHANG_READY'||m.type==='ZAOCHANG_STARTED'){
   let checked
   try{checked=valid(m.rules)}catch{return fail('收到无效的游戏选项，请重试。')}
   if(busy&&!same(requested,checked))return fail('试玩设置和当前选择不一致，请重试。')
   if(busy){
     readyRules=checked
     waitingPanel.querySelector('span').textContent='正在绘制第一帧…'
     return
   }else if(same(draft,applied)){draft=checked}
   applied=checked;phase=m.type==='ZAOCHANG_READY'?'ready':'playing'
   get('result').hidden=true
 }else if(m.type==='ZAOCHANG_PAUSED')phase=m.paused?'paused':'playing'
 else if(m.type==='ZAOCHANG_END'){
   phase='finished'
   const result=get('result')
   result.hidden=false
   result.textContent=(m.win?'完成挑战':'本次未达标')+'　·　'+(m.timeMs/1000).toFixed(2)+' 秒　·　通过 '+m.passed+' 个检查点　·　花式 '+m.score+' 分'
 }else return
 render()
})

action.onclick=async()=>{
 if(busy||!pack)return
 if(!same(applied,draft)||phase==='error')return mount(draft,true)
 showGame()
 if(phase==='ready'||phase==='finished')send('RESTART')
 else if(phase==='paused')send('RESUME')
}
get('reset').onclick=()=>{
 if(!pack||busy)return
 lastGround='summit'
 return mount(pack.game_config,true)
}
get('import').onclick=()=>get('file').click()
get('file').onchange=async e=>{
 const f=e.target.files?.[0];e.target.value=''
 if(!f)return
 try{
   if(f.size>2048)throw Error()
   const c=valid(JSON.parse((await f.text()).replace(/^\uFEFF/,'')))
   draft=c
   if(c.course!=='glide')lastGround=c.course
   render()
   say(same(c,applied)?'已与当前试玩一致。':'设置已导入，点「生成新试玩」应用。')
 }catch{say('导入失败，请选择本工坊保存的设置 JSON。原设置已保留。')}
}
function download(kind,body,type){
 const a=document.createElement('a')
 const u=URL.createObjectURL(new Blob([body],{type}))
 const scene=applied.scene==='blue'?'夜场':'暮光'
 const title='燃雪山脊-'+desc(applied).replace(' · ','-')+'-'+scene
 a.download=title+(kind==='json'?'-设置.json':'.html')
 a.href=u;document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(u),45000)
}
get('json').onclick=()=>{
 if(!same(applied,draft)||busy||phase==='error')return
 download('json',JSON.stringify(valid(applied),null,2)+'\n','application/json;charset=utf-8')
}
get('download').onclick=()=>{
 if(!same(applied,draft)||busy||phase==='error')return
 const standalone=pack.game_code.replace('window.ALPINE_EMBED=true;',()=>'window.gameConfig=window.gameConfig||'+json(valid(applied))+';')
 download('html',standalone,'text/html;charset=utf-8')
 say('已请求下载，打开 HTML 文件即可离线玩。')
}
addEventListener('pagehide',e=>send(e.persisted?'PAUSE':'DISPOSE'))
async function init(){
 render()
 try{
   const chars=atob(get('payload').textContent.trim())
   const zipped=Uint8Array.from(chars,c=>c.charCodeAt(0))
   if(!window.DecompressionStream)throw Error()
   const raw=await new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
   if(raw.game_metadata.game_id!=='alpine-line'||raw.game_code.split('window.ALPINE_EMBED=true;').length!==2)throw Error()
   pack=raw;await mount(pack.game_config)
 }catch{pack=null;fail('载入失败，请用新版 Chrome 或 Edge 打开完整文件。')}
}
init()
