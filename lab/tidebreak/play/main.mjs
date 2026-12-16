import {dt,docks,createRun,perks,options} from './loop.mjs'
import {createStage} from './pixel-stage.mjs'
import {controls,touch} from './controls.mjs'
import {makeAudio} from './sound.mjs'
import {el,show,say,resetInfo,inform,renderInfo} from './display.mjs'
import {bootRules,bridge,download,canExit,sourceView} from './bridge.mjs'
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches
const lite=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches||Math.min(innerWidth,innerHeight)<520
const sound=makeAudio()
const menu=k=>k==='intro'||k==='editor'
const play=k=>k==='play'||k==='paused'
function bootError(e){
  console.error(e);show('loading',true)
  el('loading').querySelector('span').textContent='画面未能启动，请使用支持 WebGL 2 的浏览器重新打开。'
}
async function open(){
  let rules=await bootRules(),draft={...rules},game=createRun(rules),view='boot'
  const stage=createStage(el('sea'),{lite,reduced})
  const input=controls({screen:()=>view,pause,start,upgrade,position:()=>stage.project(game.s.hero,1.34)})
  const entries=[...document.querySelectorAll('[data-pick]')],lights=[...document.querySelectorAll('[data-sky]')],modes=[...document.querySelectorAll('[data-mode]')]
  const skyName=k=>k==='sunrise'?'晴昼':'暮霞'
  let retired=false,at=0,t=0,acc=0,raf=0,redraw=true,prevW=0,prevH=0,info,finishAfter=null
  const pack=()=>[rules.hull+' 耐久',rules.chargeMs+' ms 蓄满',skyName(rules.sky)].join('　·　')
  function chooseView(next){
    input.allUp();view=next;redraw=true;acc=0
    const intro=view==='intro',inGame=play(view)
    show('intro',intro);show('shade',menu(view));show('home',intro&&canExit)
    show('overlay',!intro&&view!=='play')
    show('hud',view==='play');show('pause',view==='play')
    el('overlay').classList.toggle('editing',view==='editor')
    if(intro){
      const duel=rules.mode==='duel'
      say('start-text',duel?'开始对决':'开始行动')
      say('duel',duel?'三站救援':'机甲对决')
      el('synopsis').innerHTML=duel?'驾驶海燕，与绯鸢正面交锋。<br>侧移躲开红线，回潮反送强光。':'驾驶海燕，穿过樱林与溪流。<br>蓄能折射，夺回三座信标。'
      const changed=Object.keys(options).some(k=>k!=='mode'&&rules[k]!==options[k])
      say('intro-rules',changed?'我的版本　'+pack():'')
    }
    if(menu(view))resetInfo()
    if(view==='play')el('sea').focus({preventScroll:true})
    if(!inGame)el('edge').style.boxShadow=''
    sound.mute(view==='paused')
    el('surface').dataset.view=view
    el('overlay').scrollTop=0
  }
  function fresh(){
    finishAfter=null;stage.reset();resetInfo();game=createRun(rules)
  }
  function intro(){
    fresh();chooseView('intro')
  }
  function start(){
    fresh();chooseView('play');sound.event({type:'wave'})
  }
  const item=(name,amount)=>'<span><b>'+amount+'</b>'+name+'</span>'
  function dialog(next){
    const s=game.s,edit=next==='editor',up=next==='upgrade',paused=next==='paused',won=next==='won',ended=won||next==='lost'
    const duel=s.rules.mode==='duel'
    const g=next==='lost'?'机体失去动力':won?duel?'对决胜利':'三站重启':up?docks[s.stage].name+'已通电':paused?'行动暂停':'做我的版本'
    const subtitle=edit?'选行动模式，再调整机甲和山谷光线。':duel?(paused?'绯鸢会在蓄力后锁定红线，侧移或开启回潮。':won?'绯鸢解除战斗姿态，樱谷对决结束。':'绯线收拢时开启回潮，或向侧面折跃。遇到紫环，记得蓄满松手。'):up?'选一项升级，然后前往'+docks[s.stage+1].name+'。':paused?
      docks[s.stage].name+' · '+(s.phase==='dock'?'进入绿圈，保持到信标重启。':'清除干扰，再进入发光信标。'):
      won?'电流接通，樱谷的三处信标重新连通。':'红线出现时先移动。能量靠近机体时开启回潮，可将它反送。'
    const prefix=edit?'造场  /  改版工坊':paused&&duel?'VALLEY UNIT   /   DUEL':paused?'VALLEY UNIT   /   0'+(s.stage+1):up?'信标 0'+(s.stage+1)+'  /  03':'行动记录  /  '+Math.round(s.elapsed)+' 秒'
    say('prefix',prefix);say('dialog-title',g);say('sub',subtitle)
    for(const [id,v]of Object.entries({manual:paused,choices:up,tuning:edit,outcome:ended,continue:!up,again:paused,swap:ended,download:edit||ended,'edit-again':ended,cancel:!up}))show(id,v)
    say('continue',edit?'用这版试玩':paused?'继续行动':'再来一局')
    say('swap',duel?'三站救援':'机甲对决')
    say('cancel',edit?'返回':'回到首页');say('result','')
    el('continue').parentElement.hidden=up;el('again').parentElement.hidden=up
    if(ended){
      el('outcome').innerHTML=item('得分',s.score)+(duel?item('破环',s.breaks)+item('满能',s.full):item('信标',s.beacons+'/3')+item('最强折射',s.chains))+item('回潮',s.parries)
    }
    if(paused){
      el('manual').innerHTML=(touch()?'左下摇杆移动，右下长按连发，蓄满后松开折射。<br>点回潮反送来袭能量，点折跃闪避，长按滑翔。':
        'WASD / 方向键移动，长按 J 或鼠标左键连发，松开折射。<br>K / 右键开启回潮，空格折跃或长按滑翔，Esc 继续。')+
        '<br>橙条攒满后，下次折射会引发过载。<br>'+pack()+((rules.hull!==s.hero.max||rules.mode!==s.rules.mode)?'（耐久和模式重开生效）':'')
    }
    if(up)entries.forEach((o,i)=>{
      const perk=perks[s.stage*2+i]
      o.innerHTML='<b><strong>0'+(i+1)+'</strong>'+perk.title+'</b><small>'+perk.desc+'</small>'
    })
    if(edit){
      draft={...rules}
      el('hull').value=draft.hull;el('chargeMs').value=draft.chargeMs
      tune()
    }
    chooseView(next)
  }
  function tune(){
    draft.hull=Number(el('hull').value);draft.chargeMs=Number(el('chargeMs').value)
    lights.forEach(b=>b.setAttribute('aria-pressed',b.dataset.sky===draft.sky))
    modes.forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===draft.mode))
    say('hull-value',String(draft.hull));say('charge-value',(draft.chargeMs/1000).toFixed(2)+' 秒')
    say('tune-hint',(draft.hull>100?'更耐打':draft.hull<100?'更考验走位':'标准耐久')+'，'+(draft.chargeMs<850?'更快打出连锁':draft.chargeMs>850?'需要更长的蓄能窗口':'标准聚能速度')+'。导出后可离线玩。')
    say('result','');redraw=true
  }
  function editor(){
    if(view!=='intro')fresh()
    dialog('editor')
  }
  function pause(){
    if(view==='play'&&!finishAfter)dialog('paused')
    else if(view==='paused')resume()
    else if(view==='editor')intro()
  }
  function resume(){if(view==='paused')chooseView('play')}
  function upgrade(i){
    if(view!=='upgrade'||!game.choose(i))return
    finishAfter=null;chooseView('play')
  }
  el('start').onclick=start
  el('duel').onclick=el('swap').onclick=()=>{rules={...rules,mode:rules.mode==='duel'?'valley':'duel'};start()}
  el('remix').onclick=el('edit-again').onclick=editor
  el('pause').onclick=pause
  el('continue').onclick=()=>{
    if(view==='paused')resume()
    else if(view==='editor'){rules={...draft};start()}
    else start()
  }
  el('again').onclick=start;el('cancel').onclick=intro
  entries.forEach((b,i)=>b.onclick=()=>upgrade(i))
  lights.forEach(b=>b.onclick=()=>{draft.sky=b.dataset.sky;tune()})
  modes.forEach(b=>b.onclick=()=>{draft.mode=b.dataset.mode;tune()})
  el('hull').oninput=el('chargeMs').oninput=tune
  el('download').onclick=async()=>{
    el('download').disabled=true
    try{await download(view==='editor'?draft:rules);say('result','已请求下载，打开 HTML 即可试玩。')}
    catch(e){say('result','导出失败，请重新打开游戏再试。');console.error(e)}
    finally{el('download').disabled=false}
  }
  el('audio').onclick=async()=>{
    const on=await sound.toggle()
    const label=on?'关闭声音':'开启声音'
    el('audio').title=label;el('audio').setAttribute('aria-label',label)
    el('audio').querySelector('path').setAttribute('d','M4 10v4h3l5 4V6L7 10zm12-2q4 4 0 8m3-11q7 7 0 14'+(on?'':'M4 4l16 16'))
    el('audio').style.color=on?'var(--ice)':''
  }
  show('expand',!!document.fullscreenEnabled)
  el('expand').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await el('surface').requestFullscreen()}
    catch{show('expand',false)}
  }
  document.addEventListener('fullscreenchange',()=>{
    const label=document.fullscreenElement?'退出全屏':'全屏'
    el('expand').title=label;el('expand').setAttribute('aria-label',label)
  })
  if(canExit)el('home').href=sourceView?'../../../studio/highlights/':'../../studio/highlights/'
  el('sea').addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    if(view==='play')pause()
    show('loading',true)
    el('loading').querySelector('span').textContent='图形连接中断，请刷新重试。'
  })
  function frame(now){
    if(retired)return
    const prev=at||now
    if(!redraw&&now-prev<(menu(view)?(lite?31:19):lite?16:7.75)){raf=requestAnimationFrame(frame);return}
    const delta=Math.min(.097,(now-prev)*.001)
    at=now
    if(innerWidth!==prevW||innerHeight!==prevH){prevW=innerWidth;prevH=innerHeight;redraw=true}
    if(view==='play'||menu(view)||redraw){
      let events=[]
      const s=game.s
      if(view==='play'){
        acc+=delta
        while(acc>=dt){game.step(s.freeze>0?{}:input.read());acc-=dt}
        events=s.events.splice(0)
        for(const e of events){inform(s,e);sound.event(e)}
        if(['upgrade','won','lost'].includes(s.phase)){
          if(!finishAfter)finishAfter=now+(s.phase==='upgrade'?420:760)
          if(now>=finishAfter){
            finishAfter=null
            if(s.phase!=='upgrade')info.receipt(s)
            dialog(s.phase)
          }
        }
      }
      t+=delta
      stage.draw(s,t,delta,events,menu(view),view==='editor',view==='editor'?draft.sky:rules.sky)
      if(view==='play')renderInfo(s,stage)
      redraw=false
    }
    raf=requestAnimationFrame(frame)
  }
  function shutdown(){
    retired=true;cancelAnimationFrame(raf);input.allUp();stage.dispose();sound.dispose()
    el('surface').inert=true
  }
  intro();frame(performance.now())
  info=bridge({state:()=>game.s,rules:()=>rules,isActive:()=>!menu(view),
    apply(next){
      rules=next
      if(menu(view)){if(view==='editor')dialog('editor');else intro()}
      else{
        const s=game.s
        s.rules.sky=next.sky;s.rules.chargeMs=next.chargeMs
        if(view==='paused')dialog('paused')
        redraw=true
      }
    },
    pause(){if(view==='play')pause()},resume,restart:start,dispose:shutdown})
  show('loading',false)
  if(new URLSearchParams(location.search).get('make')==='1')editor()
}
open().catch(bootError)
