// The runner is shared verbatim by the studio and the offline game.
export function advanceClock(debt,elapsed,step) {
  const h=1/60
  let t=debt+Math.min(.10,Math.max(0,elapsed)), count=0
  while(t+1e-10>=h && count<6){step(h); t-=h; count++}
  return Math.max(0,t)
}
export function padInput(pad,previous={}){
  const at=i=>Boolean(pad?.buttons?.[i]?.pressed)
  const axis=(i,sign,key)=>sign*(pad?.axes?.[i]||0)>(previous[key] ? .20 : .32)
  return {left:at(14)||axis(0,-1,'left'),right:at(15)||axis(0,1,'right'),
    up:at(12)||axis(1,-1,'up'),down:at(13)||axis(1,1,'down'),action:at(0)||at(7)}
}
// Floating eight-way steering for continuous movement. Keep the original digital
// bindings, so the same input resolves through the same 60 Hz simulation on all devices.
export function dragAxes(dx,dy,radius,previous=0){
  if(!Number.isFinite(dx)||!Number.isFinite(dy)||!Number.isFinite(radius)||radius<=0)return 0
  const distance=Math.hypot(dx,dy)
  const threshold=Math.max(9,Math.min(14,radius*.23))*(previous ? .70 : 1)
  if(distance<threshold)return 0
  const x=dx/distance,y=dy/distance
  const on=(axis,bit)=>axis>((previous&bit) ? .31 : .41)?bit:0
  return on(-x,1)|on(x,2)|on(-y,4)|on(y,8)
}
export function tempoRate(tempo,active,awardMs=0){
  switch(tempo){
    case 'think':return active?1:.38
    case 'watch':return active?1:.64
    case 'relaxed':return .82
    case 'quick':return 1.12
    case 'strike':return awardMs>0?.44:1
    default:return 1
  }
}
// A beat track has a fixed musical timebase. It expresses feel via its judgement windows.
export function clockRate(c,active,awardMs){
  return c.engine==='pulse'?1:tempoRate(c.tempo,active,awardMs)
}
export function controlScheme({engine,pattern}){
  const column=pattern==='pulse',dual=pattern==='switch'
  return ({
    promise:['确认','左右选择，空格确认。留油能点灯，送油能请船'],
    roster:['出场','左右选人，空格出场。上场后休一轮，先看下轮需要谁'],
    drive:['加速','左右控制转向，空格加速'],
    jump:['跳跃','左右移动，空格跳跃，长按跳得更高'],
    fly:['加速','方向键控制飞行，空格加速',true],
    survive:['闪避','方向键移动，盾牌防护、双箭头提速，空格闪避',true],
    traverse:['冲刺','方向键移动，空格冲刺，金灯旁停步，去蓝泉补给',true],
    stealth:['投信','方向键走屋顶，'+(dual?'在两枚青爪印上停步盖印':'避开睁眼的亮格')+'，到信箱按空格投信',true],
    quest:['行动','左右选队伍或移动，空格确认或跳跃。向右走，跳起摘星'],
    idle:['确认',column?'左右换工位，多次点按蓄力，爆发后建楼':dual?'左右选项，↑ 优先挖矿，↓ 优先熔炼，空格确认':'左右选设施，空格升级矿炉或建楼',dual],
    sport:dual?['回击','左右移动到圆圈，亮绿时按空格回击']:['蓄力','左右瞄准，按住空格，力度到绿区后松开'],
    merge:['确认',dual?'方向键选同种同级的相邻果子，空格合并':column?'空格选起点，方向键连同色，再按空格消除':'方向键选格，空格选相邻的两格，交换凑三枚',true],
    settle:['确认','方向键选地，空格看方案，上下选建筑，空格建造，左键退回',true],
    logic:['撤销',(dual?'按编号踩机关':column?'滑到尽头才会停':'把箱子推进金圈')+'。方向键移动，空格撤销',true],
    construct:['搭拆',(dual?'照图种草，点花心交付':column?'围出指定大小的池水，点花心交付':'铺桥接通礼屋，点礼屋再点亮起的码头')+'。再点原格拆回。方向键选格，空格操作',true],
    expedition:['采集','点贝采集，点船返航，停稳等金环合拢再离开。方向键游动，空格采贝',true],
    dispatch:['派艇','点岛派艇，没闲艇时再点改派，点驻艇召回。左右选岛，空格派艇，↑ 召回，↓ 改派',true],
    deduce:['核对','点票核对，点上方笔记换步。左右选票，上下换步，空格核对',true],
    aim:['拍摄','方向键移动星标，绿环亮时按一下空格拍摄',true],
    story:['确认','左右选信笺，空格看后果，再按确认。回信时选左可改口'],
    tactics:['确认','方向键选青点，空格确认。'+(column?'在路边放灯守芽':dual?'站到红圈截住影兽':'沿青地摘花，抢红圈断藤'),true],
    deck:['确认',dual?'左右选牌，空格确认。出牌时 ↓ 回收、↑ 出牌，升级时 ↓ 加牌、↑ 替换':'左右选牌，空格确认。↓ 回收换能，↑ 恢复出牌',true],
    circuit:column?['移列','左右选列，空格下移一格，接通金蓝两路']:['转动','方向键选格，空格转动，点亮所有灯',true],
    workshop:['确认','左右换工位，上下选订单或报价，空格确认',true],
    collect:['确认','方向键选位置，空格拿取或放下，再选原位可取消',true],
    duel:['回弹','左右换台躲波纹，金圈亮时空格回弹'+(dual?'，看箭头选方向':'')],
    pulse:dual?[null,'星点落入光环时，按对应的左键或右键']:['打拍',column?'星点落入光环时，轻按一次空格':'光带到达圆环时按住空格，尾端到达时松开',false,true]
  })[engine]||['确认','方向键选择，空格确认',true]
}
// Preserve real input transitions across render frames with no simulation tick.
// Chords sampled together stay together. A second tap needs its own release.
// The cap is deliberate: never replay a stale stream after pausing or a long stall.
export function edgeBuffer(){
  const pending=[]
  let last=0,read=0
  const push=value=>{
    if(value===last)return
    if(pending.length===10)pending.splice(0,8)
    pending.push(value)
    last=value
  }
  return {push,again(bit,raw){if((last&bit)&&!(raw&bit))push(raw)},
    clear(){last=0;read=0;pending.length=0},
    take(){if(pending.length)read=pending.shift();return read},
    pending:()=>pending.length>0}
}
const bits={left:1,right:2,up:4,down:8,action:16}
function fromBits(m){return {left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)}}
// A pickup event reports what was just taken. The player also needs the
// entire carried value and occupied slots. Keep captured timelines immutable.
export function playableHint(s){
  if(s.engine!=='expedition'||s.event!=='pick'||s.message!==s.hint||!s.cargo?.length)return s.hint
  const last=s.cargo.at(-1)
  const count=s.pattern==='switch'?s.cargo.map(c=>c.kind==='sun'?'日':'月').join('')+'贝':
    '共 '+s.cargo.reduce((total,c)=>total+c.value,0)+' 珠'
  const oxygen=s.pattern==='pulse'&&last.cost>0?'耗氧 '+last.cost+' 秒 · ':''
  return oxygen+count+' · '+s.load+'/'+s.capacity+' 格'+(s.load===s.capacity?' · 回船':'')
}
const localCoach=null
export function mountPlayer(el,createScene,config,createGestures,join=null,openingPrompt=null,observe=null,scheme=controlScheme,coach=localCoach) {
  const gestures=createGestures?.(config),edges=edgeBuffer()
  let pointer=null
  const scene=createScene(config), type=config.engine
  const fly=type==='fly'
  const steerResume=type==='survive'||type==='traverse'
  // A near-hit takeover can end before a player reads the first generic tip.
  // Clear the recorded direction on actual movement, reset, pause or outcome.
  let firstMove=join?.firstMove||'',cueSeconds=1
  const canSteer=!gestures&&['fly','survive','traverse','aim'].includes(type)
  let stick=null,stickMask=0,marker
  function releaseStick(){
    const id=stick?.id
    stick=null;stickMask=0
    if(marker)marker.hidden=true
    if(id!=null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
  }
  const [action,controls,four,actionOnly]=scheme(config)
  const btn=(key,label,aria)=>'<button type="button" data-key="'+key+'" aria-label="'+aria+'">'+label+'</button>'
  el.innerHTML='<div class="zcplay" data-state="ready" tabindex="0"><div class="zcscreen">'+
  '<div class="zc-visual-surface"><canvas width="960" height="540" aria-label="游戏实景"></canvas><i class="zctap" aria-hidden="true"></i></div><div class="zchud"><b data-score></b><span data-hint></span></div>'+
  '<div class="zccurtain"><strong aria-live="polite"></strong><button type="button" data-start>开始试玩</button></div></div>'+
  '<div class="zcline"><span data-instructions></span><button type="button" data-pause disabled>暂停</button><button type="button" data-reset>重来</button><button type="button" data-audio aria-pressed="false">音效关</button><button type="button" data-full>全屏</button></div>'+
  '<div class="zcpad">'+(actionOnly?'':btn('left','←','向左')+btn('right','→','向右'))+(four?btn('up','↑','向上')+btn('down','↓','向下'):'')+(action?btn('action',action,action):'')+'</div></div>'
  const $=q=>el.querySelector(q), root=$('.zcplay'),canvas=$('canvas'), ctx=canvas.getContext('2d',{alpha:false})
  if(join){root.dataset.join='';root.dataset.joinLayout=''}
  const start=$('[data-start]'),pause=$('[data-pause]'), score=$('[data-score]'), hint=$('[data-hint]'), text=$('strong')
  const health=config.engine==='survive'?document.createElement('small'):null
  if(health){health.className='zc-life';score.after(health)}
  // A read-only hint for a fresh start. Never alter a cut, its clock or the answer.
  const opening=openingPrompt?document.createElement('div'):null
  if(opening){
    opening.className='zc-opening'
    root.append(opening)
  }
  function prepareOpening(){
    if(!opening)return
    opening.replaceChildren()
    opening.hidden=true
    if(join)return
    const info=openingPrompt(config,scene.snapshot())
    if(!info)return
    const question=document.createElement('b'),how=document.createElement('span'),cost=document.createElement('span')
    question.textContent=info.question
    how.textContent=info.check
    cost.textContent=info.limit
    opening.append(question,how,cost)
    opening.hidden=false
  }
  const goal=config.challenge?document.createElement('div'):null
  if(goal){
    goal.className='zc-goal'
    $('.zcline').before(goal)
  }
  const keys=new Set(),touch=new Map(), taps=new Set(), controller=new AbortController()
  const on=(node,event,cb,opts={})=>node.addEventListener(event,cb,{...opts,signal:controller.signal})
  // A restored score is the baseline. Showing it must not fire onAward or add
  // a new 124 ms slow-motion window before the first real input.
  let state='ready', frame=0, prev=0,debt=0, audio, sound=false, gamepad={},lastScore=scene.snapshot().score,flash,awardMs=0
  // Missing input is not a release. Stop the musical clock until the
  // recipient (or a player resuming from blur) deliberately aligns the hold.
  const holdingNote=()=>type==='pulse'&&scene.snapshot().holding===true
  let awaitingHold=false
  function alignNote(){
    awaitingHold=holdingNote()
    if(!awaitingHold){delete root.dataset.align;return}
    root.dataset.align='action'
    start.textContent='按住接长音'
    hint.textContent='按住接长音或空格。尾环到圈再松手。'
    start.setAttribute('aria-description',hint.textContent)
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  function onAward(value){
    awardMs=124
    if(!scene.audio)tone(570+value*42)
    if(reduced.matches||!score.animate)return
    flash?.cancel()
    flash=score.animate([{transform:'scale(1)'},{offset:1/3,transform:'scale(1.16)',color:'#bcf693'},{transform:'scale(1)'}],{duration:180})
  }
  const controlsByKey={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'action'}
  function currentMask(){
    let mask=0
    for(const k of keys)mask|=bits[controlsByKey[k]]
    for(const v of touch.values())mask|=bits[v]
    for(const v in gamepad)if(gamepad[v])mask|=bits[v]
    if(!(mask&15))mask|=stickMask
    return mask
  }
  function press(v){
    taps.add(v);edges.again(bits[v],currentMask())
    gestures?.clear();pointer=null
  }
  function lift(v){
    if(taps.has(v)){edges.push(currentMask());taps.delete(v)}
  }
  const clear=()=>{
    keys.clear();delete controlsByKey.Enter;touch.clear();taps.clear();gamepad={};edges.clear();gestures?.clear();pointer=null
    releaseStick()
    root.querySelectorAll('[data-held]').forEach(b=>b.removeAttribute('data-held'))
  }
  if(canSteer){
    canvas.dataset.steer=''
    marker=document.createElement('i')
    marker.className='zc-steer'
    marker.hidden=true;marker.setAttribute('aria-hidden','true')
    const knob=document.createElement('i')
    marker.append(knob);canvas.parentElement.append(marker)
    on(canvas,'pointerdown',e=>{
      if(stick||e.button!==0||(state!=='playing'&&!(join&&state==='ready')))return
      const r=canvas.getBoundingClientRect()
      const radius=Math.max(34,Math.min(54,r.width*.14))
      stick={id:e.pointerId,x:e.clientX,y:e.clientY,radius}
      canvas.setPointerCapture(e.pointerId)
      marker.style.left=(e.clientX-r.left)+'px'
      marker.style.top=(e.clientY-r.top)+'px'
      marker.style.width=marker.style.height=radius*2+'px'
      knob.style.transform=''
      marker.hidden=false
      e.preventDefault()
    })
    on(canvas,'pointermove',e=>{
      if(e.pointerId!==stick?.id)return
      const dx=e.clientX-stick.x,dy=e.clientY-stick.y,d=Math.hypot(dx,dy)
      stickMask=dragAxes(dx,dy,stick.radius,stickMask)
      const zoom=Math.min(1,(stick.radius-10)/Math.max(1,d))
      knob.style.transform='translate('+dx*zoom+'px,'+dy*zoom+'px)'
      if(stickMask&&state==='ready'&&join)play()
    })
    for(const evt of ['lostpointercapture','pointercancel','pointerup'])on(canvas,evt,e=>{
      if(e.pointerId===stick?.id)releaseStick()
    })
    on(window,'resize',releaseStick)
    on(document,'fullscreenchange',releaseStick)
  }
  if(gestures){
    canvas.dataset.direct='true'
    on(canvas,'pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||state!=='playing'||currentMask()){pointer=null;return}
      pointer={id:e.pointerId,x:e.clientX,y:e.clientY,start:performance.now()}
      canvas.setPointerCapture(e.pointerId)
    })
    on(canvas,'pointermove',e=>{
      if(pointer?.id===e.pointerId&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)>12)pointer=null
    })
    for(const event of ['pointercancel','lostpointercapture'])on(canvas,event,()=>{pointer=null})
    on(canvas,'pointerup',e=>{
      const spot=pointer;pointer=null
      if(!spot||e.pointerId!==spot.id||state!=='playing'||currentMask()||edges.pending()||
        Math.hypot(e.clientX-spot.x,e.clientY-spot.y)>12||performance.now()-spot.start>750)return
      const r=canvas.getBoundingClientRect()
      const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
      if(!gestures.tap(x*960,y*540,scene.snapshot()))return
      if(reduced.matches)return
      const dot=$('.zctap')
      dot.style.left=x*100+'%';dot.style.top=y*100+'%'
      dot.animate?.([{opacity:1,transform:'scale(.48)'},{opacity:0,transform:'scale(1.65)'}],{duration:285,easing:'ease-out'})
    })
  }
  function tone(hz,offset=0){
    if(!sound||!audio)return
    const time=audio.currentTime+offset, osc=audio.createOscillator(), gain=audio.createGain()
    osc.type='sine';osc.frequency.value=hz;gain.gain.setValueAtTime(.001,time);gain.gain.exponentialRampToValueAtTime(.095,time+.01)
    gain.gain.exponentialRampToValueAtTime(.0001,time+.21);osc.connect(gain);gain.connect(audio.destination);osc.start(time);osc.stop(time+.22)
  }
  function update(next){
    state=next;root.dataset.state=next
    pause.disabled=next!=='playing'
    text.textContent=({paused:'已暂停',won:'挑战完成',lost:'再试一次'})[next]||''
    start.textContent=next==='ready'?'开始试玩':next==='paused'?'继续游戏':'再来一局'
    if(next!=='playing'){cancelAnimationFrame(frame);clear();scene.audio?.(audio,false)}
    if(next==='paused'){
      firstMove=''
      hint.removeAttribute('data-advice')
      hint.textContent=steerResume?'已暂停，按方向继续。':'已暂停，点继续游戏。'
      alignNote()
    }
  }
  const directionButtons=[...root.querySelectorAll('[data-key]:not([data-key=action])')]
  function guide(s){
    if(!fly)return
    const need=s.aligned||s.status!=='playing'?null:
      {left:s.dx<0,right:s.dx>0,up:s.dy>0,down:s.dy<0}
    const threshold=.55*(s.gate?.radius??6)
    for(const b of directionButtons){
      const k=b.dataset.key,delta=k==='left'||k==='right'?s.dx:s.dy
      const next=Boolean(need?.[k]&&Math.abs(delta)>threshold)
      if(b.hasAttribute('data-guide')!==next)b.toggleAttribute('data-guide',next)
    }
  }
  function render(){
    scene.draw(ctx)
    const s=scene.snapshot()
    guide(s)
    observe?.(s,state)
    if(s.score!==lastScore){if(s.score>lastScore)onAward(s.score);lastScore=s.score}
    if(goal&&s.goal){
      const progress=(s.goal.complete?'✓ ':'进阶 · ')+s.goal.summary+'　'+s.goal.progress
      if(goal.textContent!==progress)goal.textContent=progress
      goal.toggleAttribute('data-met',Boolean(s.goal.complete))
    }
    const points=s.score+' / '+s.target
    if(score.textContent!==points)score.textContent=points
    if(health&&Number.isInteger(s.hp)){
      const value='♥ '+s.hp+(s.shield?' · 盾 '+s.shield:'')
      if(health.textContent!==value){
        health.textContent=value
        health.setAttribute('aria-label','剩 '+s.hp+' 颗心'+(s.shield?'，护盾 '+s.shield:''))
      }
    }
    // A party can miss the star by jumping either too early or too late.
    // Use the on-screen cue without altering the recorded simulation.
    if(s.status!=='playing')firstMove=''
    const advice=firstMove&&state==='playing'?{text:firstMove,kind:'first-move'}:
      coach?.(config,s,state,!!opening&&!opening.hidden)
    const message=config.engine==='quest'&&s.status==='lost'&&s.reason==='stars'?
      '星星不够，跑到黄标再跳':advice?.text||playableHint(s)
    if(advice){
      if(hint.dataset.advice!==advice.kind)hint.dataset.advice=advice.kind
    }else if(hint.hasAttribute('data-advice'))hint.removeAttribute('data-advice')
    if(hint.textContent!==message)hint.textContent=message
    if(opening&&!opening.hidden&&(s.score>0||s.status!=='playing'))opening.hidden=true
    if(state==='playing'&&(s.status==='won'||s.status==='lost')){
      update(s.status);if(s.status==='lost')text.textContent=message||'再试一次';tone(s.status==='won'?880:200,.12)
    }
  }
  function tick(now){
    if(state!=='playing')return
    let pad
    try{pad=navigator.getGamepads?.()[0]}catch{}
    gamepad=padInput(pad,gamepad)
    const raw=currentMask()
    if(raw)gestures?.clear()
    edges.push(raw);taps.clear()
    const active=!!raw||!!gestures?.pending?.()
    const elapsed=Math.max(0,now-prev),rate=clockRate(config,active,awardMs)
    awardMs=Math.max(0,awardMs-elapsed)
    debt=advanceClock(debt,elapsed*rate/1000,dt=>{
      const mask=edges.take()
      if(firstMove){
        cueSeconds-=dt
        if((mask&15)||cueSeconds<=0)firstMove=''
      }
      const tap=!mask&&gestures&&(!gestures.pending||gestures.pending())?gestures.step(scene.snapshot()):null
      if(opening&&!opening.hidden&&(tap||mask))opening.hidden=true
      scene.step(dt,tap||fromBits(mask))
    })
    prev=now;render()
    if(state==='playing')frame=requestAnimationFrame(tick)
  }
  function reset(){firstMove='';join?.onStart?.();join=null;delete root.dataset.join;delete root.dataset.joinLayout;update('ready');flash?.cancel();scene.reset();debt=0;lastScore=scene.snapshot().score;awardMs=0;prepareOpening();render();alignNote()}
  function play(align=false){
    if(state==='playing'||(awaitingHold&&!align))return
    if(awaitingHold){awaitingHold=false;delete root.dataset.align;start.removeAttribute('aria-description')}
    if(state==='won'||state==='lost')reset()
    const onJoin=join
    join=null;delete root.dataset.join
    update('playing');onJoin?.onStart();prev=performance.now();root.focus({preventScroll:true});audio?.resume().catch(()=>{})
    if(sound)scene.audio?.(audio,true)
    frame=requestAnimationFrame(tick)
  }
  const stop=()=>{if(state==='playing')update('paused')}
  // A second tap on Start may land on a different surface after fullscreen reflows.
  // Protect only a close repeat at the same point. Other pads and rapid play remain live.
  let lastStart=null
  on(start,'pointerup',e=>{
    if(e.pointerType==='touch')lastStart={x:e.clientX,y:e.clientY,time:performance.now()}
  })
  on(root,'pointerdown',e=>{
    if(!lastStart||e.pointerType!=='touch')return
    const prior=lastStart;lastStart=null
    if(state==='playing'&&performance.now()-prior.time<235&&Math.hypot(e.clientX-prior.x,e.clientY-prior.y)<12){
      e.preventDefault();e.stopPropagation()
    }
  },{capture:true})
  // A highlighted first move is an actual button press. Capture on the
  // persistent player so a hidden start screen cannot swallow the release.
  const lostHold=(event,id)=>{
    if(event!=='pointerup'&&touch.get(id)==='action'&&holdingNote()){stop();return true}
    return false
  }
  if(join?.action||type==='pulse'){
    on(start,'pointerdown',e=>{
      if(!(join?.action||awaitingHold)||!e.isPrimary||e.button!==0)return
      e.preventDefault()
      root.setPointerCapture(e.pointerId)
      const aligning=awaitingHold
      play(aligning)
      if(!aligning)press('action')
      touch.set(e.pointerId,'action')
    })
    for(const event of ['lostpointercapture','pointercancel','pointerup'])on(root,event,e=>{
      if(e.target!==root||!touch.has(e.pointerId)||lostHold(event,e.pointerId))return
      lift('action');touch.delete(e.pointerId)
    })
  }
  on(start,'click',()=>{
    if(awaitingHold){start.focus({preventScroll:true});return}
    if(join?.action){play();press('action');edges.push(bits.action);taps.delete('action')}
    else play()
  })
  on(pause,'click',()=>{stop();if(steerResume)start.focus({preventScroll:true})})
  on($('[data-reset]'),'click',()=>{reset();play()})
  on(window,'blur',stop);on(document,'visibilitychange',()=>{if(document.hidden)stop()})
  on(document,'focusin',e=>{if(!root.contains(e.target))stop()})
  on(window,'keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey)return
    // Some clips have only a few simulation ticks to react. The first
    // intentional move both starts the clock and reaches the very first tick.
    if(awaitingHold){
      if(e.target!==start&&e.target!==root&&e.target!==pause)return
      if(e.code!=='Space'&&!(e.code==='Enter'&&e.target===start))return
      e.preventDefault()
      if(e.repeat)return
      if(e.code==='Enter')controlsByKey.Enter='action'
      play(true);keys.add(e.code);return
    }
    if(join?.action&&e.target===start&&e.code==='Enter')controlsByKey.Enter='action'
    const resumeByKey=state==='paused'&&steerResume&&controlsByKey[e.code]!=='action'
    if(((join&&state==='ready')||resumeByKey)&&controlsByKey[e.code]&&!e.repeat&&(e.target===start||e.target===root||e.target===pause))play()
    if(state!=='playing')return
    if(e.code==='KeyP'||e.code==='Escape'){stop();return}
    if(controlsByKey[e.code]){
      e.preventDefault()
      if(!keys.has(e.code)&&!e.repeat){press(controlsByKey[e.code]);keys.add(e.code)}
    }
  })
  on(window,'keyup',e=>{if(keys.has(e.code)){lift(controlsByKey[e.code]);keys.delete(e.code);if(e.code==='Enter')delete controlsByKey.Enter}})
  for(const b of root.querySelectorAll('[data-key]')){
    on(b,'pointerdown',e=>{
      if(awaitingHold){
        if(!e.isPrimary||e.button!==0||b.dataset.key!=='action')return
        e.preventDefault();b.setPointerCapture(e.pointerId)
        play(true);touch.set(e.pointerId,'action');b.dataset.held=''
        return
      }
      const resumeByPad=steerResume&&state==='paused'&&b.dataset.key!=='action'
      if(((join&&state==='ready')||resumeByPad)&&e.isPrimary&&e.button===0)play()
      if(state!=='playing')return
      e.preventDefault();b.setPointerCapture(e.pointerId);press(b.dataset.key);touch.set(e.pointerId,b.dataset.key);b.dataset.held=''
    })
    for(const event of ['lostpointercapture','pointercancel','pointerup'])on(b,event,e=>{if(touch.has(e.pointerId)&&!lostHold(event,e.pointerId)){lift(b.dataset.key);touch.delete(e.pointerId);b.removeAttribute('data-held')}})
    on(b,'contextmenu',e=>e.preventDefault())
  }
  on($('[data-full]'),'click',async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else if(root.requestFullscreen)await root.requestFullscreen()
      else root.classList.toggle('zcmobile')
    }catch{root.classList.toggle('zcmobile')}
    syncFullscreen()
  })
  function syncFullscreen(){$('[data-full]').textContent=document.fullscreenElement===root||root.classList.contains('zcmobile')?'退出':'全屏'}
  on(document,'fullscreenchange',syncFullscreen)
  on($('[data-audio]'),'click',e=>{
    try{audio??=new AudioContext();audio.resume().catch(()=>{});sound=!sound;if(scene.audio)scene.audio(audio,sound&&state==='playing');else tone(690)
      e.currentTarget.textContent=sound?'音效开':'音效关';e.currentTarget.setAttribute('aria-pressed',String(sound))
    }catch{e.currentTarget.textContent='静音'}
  })
  const message=matchMedia('(pointer:coarse)').matches&&action?controls
    .replaceAll('空格'+action,'点「'+action+'」').replaceAll('空格','点「'+action+'」')
    .replaceAll('左键退回','点左箭头退回').replace(/(按住|轻按一次|按一下|按)点「/g,'$1「'):controls
  $('[data-instructions]').textContent=(gestures?'可直接点选画面。':canSteer?'也可拖动画面控制方向。':'')+message
  prepareOpening()
  render()
  alignNote()
  return {snapshot:()=>({...scene.snapshot(),mode:state}),pause:stop,destroy(){
    stop();releaseStick();flash?.cancel();controller.abort();audio?.close().catch(()=>{});el.replaceChildren()
  }}
}
