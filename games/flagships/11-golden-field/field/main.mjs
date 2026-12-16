import {mission,tick,levels,upgrade} from './game.mjs'
import {controls} from '../play/controls.mjs'
import {makeAudio} from '../play/sound.mjs'
import {scene} from './view.mjs'
let salvoKey=false,beamKey=false
const $=id=>document.getElementById(id)
const template=document.documentElement.outerHTML
const raw=JSON.parse($('config').textContent)
let route=raw.route===1?1:0,hp=[80,100,140].includes(raw.hp)?raw.hp:100
let state=mission(route,hp),screen='intro',reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,sound=false
const audio=makeAudio(),ctl=controls({latch:true,upgrade:choose,depthScale:1/.6,screen:()=>screen,pause,start,position:()=>view.position(state.p)})
let view
try{view=scene($('world'),$('fx'),document.body.classList.contains('tap'))}catch(e){$('hint').textContent=e.message;throw e}
function show(mode){
 screen=mode;ctl.allUp();salvoKey=beamKey=false
 state.intro=mode==='intro'
 state.showcase=mode==='showcase'
 $('kit').hidden=mode!=='play'
 document.body.classList.toggle('play',mode==='play')
 $('intro').hidden=mode!=='intro';$('modal').hidden=['intro','play','showcase'].includes(mode)
 $('bay').hidden=!state.showcase
 document.body.classList.toggle('inspecting',state.showcase)
 $('pause').hidden=!['play','paused'].includes(mode)
 $('editor').hidden=mode!=='edit';$('retry').hidden=mode!=='paused'
 $('label').textContent=levels[route]+'　/　0'+state.wave
 $('back').hidden=mode==='upgrade'
 $('choice').hidden=mode!=='upgrade'
 $('go').textContent=mode==='upgrade'?'1　破阵':mode==='paused'?'继续':mode==='edit'?'应用并出击':'再来一次 R'
 $('title').textContent={upgrade:'选择强化',won:'区域肃清',lost:'机体离线',paused:'暂停',edit:'改装白隼'}[mode]||''
 $('detail').textContent=mode==='upgrade'?'破阵　冲刺撞击造成伤害，降低推进消耗。\n镜返　格挡冷却缩短，完美判定延长。\n选定后修复 14 点耐久，继续迎击后两队。':mode==='paused'?'WASD / 方向键 移动　J / 左键 攻击\n空格冲刺，长按滑翔　K / 右键 格挡\nQ 六弹齐射　E 贯穿肩炮\n突刺贴身时格挡可反制。按住格挡蓄势，松开即换位。\n反击后按住攻击，快速追斩三次。':mode==='edit'?'保留当前路线和耐久，导出可再次编辑的离线版。':
 '肩炮 '+state.rails+'　齐射 '+state.volleys+'　斩击 '+state.swings+'　连斩 '+state.links+'\n击破 '+state.kills+'　格挡 '+state.blocks+'　反制 '+state.counters+'　冲刺 '+state.dashes+'\n用时 '+state.elapsed.toFixed(1)+' 秒　剩余耐久 '+state.p.hp
 $('routeName').textContent='潮 汐 回 路　/　TIDEBREAK　　0'+(route+1)
 $('route').textContent=levels[route]+'　⇄'
 $('message').textContent=''
 audio.mute(mode==='paused')
}
function choose(i){if(screen==='upgrade'){upgrade(state,i);show('play')}}
$('choice').onclick=()=>choose(1)
function start(){acc=0;state=mission(route,hp);show('play')}
function pause(){if(screen==='play')show('paused');else if(screen==='paused')show('play');else if(screen==='edit')show('intro');else if(screen==='showcase')$('back').click()}
$('armor').value=hp
$('audio').onclick=async()=>{sound=await audio.toggle();$('audio').setAttribute('aria-label',sound?'关闭声音':'打开声音');$('audio').textContent='音效 '+(sound?'开':'关')}
function flash(){$('flash').textContent='减闪 '+(reduce?'开':'关')}
$('flash').onclick=()=>{reduce=!reduce;flash()}
$('pause').onclick=pause;$('retry').onclick=$('start').onclick=start
$('back').onclick=()=>{state=mission(route,hp);show('intro')}
$('go').onclick=()=>{if(screen==='upgrade')choose(0);else if(screen==='paused')pause();else start()}
$('route').onclick=()=>{route=1-route;state=mission(route,hp);show('intro')}
const parts=[
 ['六联追踪弹','Q　依次出舱，追击最近的三名敌人。',.49],
 ['贯穿肩炮','E　展开蓄能，对准一列敌人贯穿射击。',-.87],
 ['弧光刃','J　近身三连斩，全部命中重火力冷却减 1 秒。',.57],
 ['脉冲步枪','J　远程连射，按住鼠标左键可指定方向。',-.71],
 ['双联推进器','空格　短按突进，长按滑翔，松开滑行落地，反向可刹停。',2.53],
 ['折叠臂盾','K　迎击近身突刺，压准时机触发裂隙。',-.85]
]
let dragPart=null
function inspect(i){
 state=mission(route,hp);state.mobs=[];state.trees=[]
 const n=(i+parts.length)%parts.length
 state.part=n;state.p.a=parts[n][2];dragPart=null
 $('serial').textContent='0'+(n+1)+' / 06　　装备检视'
 $('port').textContent=parts[n][0];$('usage').textContent=parts[n][1]
 show('showcase')
}
$('inspect').onclick=()=>inspect(0)
$('rigNext').onclick=()=>inspect(state.part+1)
$('rigPrev').onclick=()=>inspect(state.part-1)
$('exitBay').onclick=()=>$('back').click()
$('sortie').onclick=start
const deck=$('sea')
deck.addEventListener('pointerdown',e=>{
 if(!state.showcase)return
 deck.setPointerCapture(e.pointerId);dragPart={x:e.clientX,a:state.p.a,id:e.pointerId}
})
deck.addEventListener('pointermove',e=>{
 if(!state.showcase||dragPart?.id!==e.pointerId)return
 state.p.a=dragPart.a+8*(e.clientX-dragPart.x)/innerWidth
})
deck.addEventListener('lostpointercapture',()=>dragPart=null)
function preview(dt){
 const {p,part}=state
 state.t+=dt
 const u=state.t%3.6
 if(part===0)p.salvo=.3
 if(part===1){p.brace=1;p.focus=Math.max(0,.345-u*.54)}
 if(part===2){
  const j=Math.floor(u/1.2),age=u-j*1.2
  p.cut=age<.96?{age,life:.96,index:j,hitAt:j===2?.46:.4,trail:p.cut?.trail||[]}:null
 }
 if(part===4)p.y=.56+.116*Math.sin(u*2*Math.PI/3.6)
 if(part===5)p.guard=.42
}
window.addEventListener('keydown',e=>{
 if(!state.showcase||e.altKey||e.ctrlKey||e.metaKey)return
 if(e.code==='ArrowRight'||e.code==='ArrowLeft')inspect(state.part+(e.code==='ArrowRight'?1:-1))
 if(e.code==='KeyQ')inspect(0)
 if(e.code==='KeyE')inspect(1)
})
$('edit').onclick=()=>show('edit')
$('armor').onchange=()=>hp=Number($('armor').value)
$('export').onclick=()=>{
 const data=template.replace(/(<script id="config" type="application\/json">).*?(<\/script>)/,'$1'+JSON.stringify({route,hp})+'$2')
 const a=document.createElement('a');a.download='GoldenField-'+hp+'.html'
 a.href=URL.createObjectURL(new Blob(['<!doctype html>'+data],{type:'text/html;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
if(document.body.classList.contains('tap'))$('hint').textContent='左摇杆移动　攻击 / 格挡 / 冲刺　点击上方重火力键'
flash();show('intro')
let last=0,acc=0
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||screen!=='play')return
 if(e.code==='KeyQ')salvoKey=true
 if(e.code==='KeyE')beamKey=true
})
$('salvo').onpointerdown=e=>{e.preventDefault();salvoKey=true}
$('beam').onpointerdown=e=>{e.preventDefault();beamKey=true}
const cursor=$('cursor')
$('sea').addEventListener('pointermove',e=>{
 if(e.pointerType==='mouse'){
  cursor.style.left=e.clientX+'px';cursor.style.top=e.clientY+'px';cursor.hidden=false
 }
})
$('sea').addEventListener('pointerleave',()=>cursor.hidden=true)
const step=1/120
function run(now){
 const dt=Math.max(0,Math.min((now-last)/1000,.10));last=now
 if(screen==='play'){
  acc+=dt
  if(acc>=step){
   const input=ctl.read()
   input.rockets=salvoKey;input.rail=beamKey;salvoKey=beamKey=false
   while(acc>=step){
    tick(state,input,step);input.rail=input.rockets=input.guard=input.dash=false;acc-=step
   }
  }
  for(const e of state.sounds)audio.event(e)
  state.sounds.length=0
  if(state.phase!=='play')show(state.phase)
  const threat=state.mobs.find(m=>m.kind==='knight'&&m.alarm>0)
  $('message').textContent=screen!=='play'?'':state.combo?.pinned?'接住突刺　·　松开格挡反击':state.combo?'完美格挡　/　裂隙反制':state.p.riposteUntil>state.t?'按住攻击　·　追斩':state.next?state.wave===4?'肃清确认':'整备中　耐久 +14':state.wave===4&&state.waveTime<1.7?'终局　避开燃烧轨迹':threat?(threat.alarm<.32?'格挡！':'近战预警　准备格挡'):state.elapsed<4?'消灭四支编队　·　近身按住攻击连斩':''
 }else if(screen==='intro'){state.t+=dt;state.p.a=.58+.38*Math.sin(state.t*.51)}
 if(state.showcase)preview(dt)
 const p=state.p
 for(let [id,wait,total] of [['salvo',p.podCD,7.5],['beam',p.railCD,4.6]]){
  const b=$(id)
  b.style.setProperty('--ready',100*(1-wait/total)+'%')
  b.lastElementChild.textContent=wait>0?wait.toFixed(1):'就绪'
  b.classList.toggle('cooling',wait>0)
 }
 $('chain').textContent=state.t-state.bonus<1.06?'三连斩　重火力冷却 −1s':state.streak>0&&state.t-state.chainAt<.76?['','壹  横斩','贰  回斩','叁  破甲重劈'][state.streak]:''
 $('hp').style.transform='scaleX('+p.hp/p.max+')';$('fuel').style.transform='scaleX('+p.energy+')';$('shield').style.transform='scaleX('+(1-p.shieldCD/1.08)+')'
 $('guard').textContent=p.shieldCD>.03?p.shieldCD.toFixed(1)+'s':'格挡'
 $('dash').textContent=p.dashCD>.03?p.dashCD.toFixed(1)+'s':'冲刺'
 $('hull').textContent=p.hp+' / '+p.max
 $('count').textContent='编队 0'+state.wave+' / 04　击破 '+state.kills+'　反制 '+state.counters+(state.perk==='rush'?'　破阵':state.perk?'　镜返':'')
 view.draw(state,screen==='paused'?0:dt,reduce)
 requestAnimationFrame(run)
}
requestAnimationFrame(run)
