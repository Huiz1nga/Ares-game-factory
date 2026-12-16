import {feedback} from './damagehud.js'
import {Run} from './rules.js'
import {Race,laps} from './race.js'
import {garage,driverNo} from './garage.js'
import {names,basin} from './course.js'
import {View} from './view.js'
import {step,validate} from './config.js'
import {Motor} from './audio.js'
const $=id=>document.getElementById(id)
const url=new URLSearchParams(location.search)
window.run=function(){
  const embedded=window.parent!==window
  const rules=validate(window.gameConfig||Object.fromEntries(['goal','acceleration','trafficSpeed'].map(k=>[k,Number(url.get(k))])))
  function post(type,fields={}){if(embedded)parent.postMessage({type:'ZAOCHANG_'+type,slug:'echo-crash',rules,...fields},'*')}
  const events=new AbortController(),keys=new Set(),audio=new Motor()
  const on=(el,name,fn)=>el.addEventListener(name,fn,{signal:events.signal})
  let rolling=url.has('pack')||document.body.hasAttribute('data-pack')
  let dock=rolling||url.has('dock')||document.body.hasAttribute('data-yard')
  let model=garage.findIndex(s=>s.key===url.get('car'))
  if(model<0)model=rolling&&url.has('classic')?3:dock?1:url.has('rush')||document.body.hasAttribute('data-rush')?2:0
  let rush=!dock&&(url.has('rush')||document.body.hasAttribute('data-rush')),race=dock||rush||url.has('race')||document.body.hasAttribute('data-mud')
  const make=()=>race?new Race(rules,rush,model,dock&&rolling&&!url.has('classic')?2:dock,rolling):new Run(rules)
  let run=make(),view
  try{view=new View($('view'),run)}catch(e){
    $('card').hidden=false;$('title').textContent='无法启动三维场景';$('detail').textContent='请在启用硬件加速的 WebGL 2 浏览器中打开。';throw e
  }
  let state='drive',free=false,raf,prior=0,acc=0,replayTime=0,start=0,prevT=0,began=false,destroyed=false
  const key=k=>keys.has(k)
  const pressed=(a,b)=>key(a)||key(b)
  const input=()=>({gas:pressed('KeyW','ArrowUp'),brake:pressed('KeyS','ArrowDown'),steer:+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft'),drift:key('Space')})
  const shortcut=(text,k)=>text+' <kbd>'+k+'</kbd>'
  const guide=$('guide').innerHTML
  let assist=true,setup=0
  const format=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')+'.'+Math.floor(t*10)%10
  function curve(s,d){
    let path=''
    for(let i=0;i<=90;i++){const p=(run.road||basin).at(s+i*d/90);path+=(i?'L':'M')+(32-p.z).toFixed(1)+' '+p.x.toFixed(1)}
    return path
  }
  $('garage').innerHTML=garage.map((s,i)=>'<button data-car="'+i+'"><kbd>'+(i+1)+'</kbd>'+s.name+'</button>').join('')
  $('dots').innerHTML='<circle r="2.8"/>'.repeat(7)+'<circle r="4.1"/>'
  function labels(){
    $('hud').classList.toggle('racing',race)
    $('ring').setAttribute('d',curve(0,(run.road||basin).length))
    $('dock').hidden=!race
    $('dock').innerHTML=shortcut(dock?'泥湾':'货场','N')
    $('garage').hidden=!race||run.ready
    for(const el of $('garage').children)el.classList.toggle('selected',Number(el.dataset.car)===model)
    $('rush').hidden=!race
    $('rush').innerHTML=shortcut(dock?(rolling?'静止发车':'弯道激斗'):rush?'标准赛':'交叉冲撞','B')
    $('setup').innerHTML=shortcut(setup?'长挡后驱':'均衡四驱','T')
    $('setup').hidden=!race||run.ready
    $('tow').hidden=$('route').hidden=$('gear').hidden=!race
    $('race').innerHTML=shortcut(race?'泄洪谷':'泥地赛','G')
    $('mode').innerHTML=race?shortcut(assist?'辅助开':'直控','F'):shortcut(free?'连锁挑战':'自由驾驶','F')
    $('guide').innerHTML=race?'<span><kbd>W</kbd> 起跑</span><span><kbd>A</kbd><kbd>D</kbd> 转向</span><span><kbd>S</kbd> 刹车</span><span><kbd>空格</kbd> 手刹</span><span><kbd>V</kbd> 回放</span><span><kbd>K</kbd> 换视角</span>':guide
  }
  function clear(){
    keys.clear();document.querySelectorAll('.pressed').forEach(el=>el.classList.remove('pressed'))
  }
  function switchTo(next){
    state=next
    const paused=next==='pause',end=next==='end'
    $('card').hidden=!(end||paused)
    $('touch').hidden=next!=='drive'
    $('replay').hidden=next!=='replay'
    $('pause').hidden=end||next==='replay'
    labels()
    $('feed').textContent=''
    if(next!=='drive')clear()
    if(paused){
      $('eyebrow').textContent='ECHO CRASH　 /　 暂停'
      $('title').textContent=free?'自由驾驶':'连锁挑战'
      $('detail').textContent=free?'自由探索，碰撞后仍可继续开。\n按 F 返回挑战。':'选准时机切入靶车队，连撞 '+rules.goal+' 辆达标。\n重撞护栏会结束本轮。'
      if(race){
        $('title').textContent=dock?(rolling?'弯道激斗赛':'货场折返赛'):rush?'交叉冲撞':'泥湾八字赛'
        $('detail').textContent='跑满三圈，前三名达标。红轮卡死，红叉为掉轮。\nF 切换辅助。持续给油受困时可自动归位。\nE 归位罚停 2 秒。K 换视角，V 回看。'
      }
      $('primary').innerHTML=shortcut('继续','P');$('secondary').innerHTML=shortcut('重开','R')
    }
    if(end){
      const win=run.count>=rules.goal
      $('eyebrow').textContent='试验 01　 /　 '+(win?'达标':'未达标')
      $('title').textContent=run.count+' 辆连锁'
      $('detail').textContent=run.score.toLocaleString('en-US')+' 分　 ·　目标 '+rules.goal+' 辆\n'+(win?'试试换个入场角度，刷新得分。':'等车队靠拢，再从侧面切入。')
      if(race){
        const done=run.hero.win!=null
        $('eyebrow').textContent=(dock?(rolling?'弯道激斗赛':'货场折返赛'):rush?'交叉冲撞':'泥湾八字赛')+'　 /　 '+(done?run.rank<=3?'登上领奖台':'完赛':run.hero.retired?'机械故障':'超时')
        $('title').textContent=done?'第 '+run.rank+' 名':run.hero.retired?'退赛':'未完赛'
        $('detail').textContent=format(run.time)+'　·　车况 '+Math.round(run.hero.health*100)+'%　·　碰撞 '+run.count+' 次\n'+(run.split.length?'最快圈 '+format(Math.min(...run.split))+'　·　归位 '+run.hero.rescues+' 次':'通过检查点，三圈内冲进前三。')
        if(run.hero.retired)$('detail').textContent=run.hero.reason+'　·　碰撞 '+run.count+' 次'
        $('detail').dataset.result=JSON.stringify({
          time:run.time,splits:run.split,peak:run.bestSpeed*3.6,hits:run.count,side:run.sideHits,chain:run.chain,rank:run.rank,
          cars:run.cars.map((m,i)=>({no:driverNo[i],type:m.spec.key,health:m.health,panels:m.loss,hubs:m.hubs,lastWheel:m.hubEvent,
          passes:m.decisions.pass,lean:m.decisions.lean,reverse:m.reverses,tows:m.rescues,retired:m.retired,finish:m.win,rolls:m.rollCount||0}))
        })
        if(run.brawl)$('detail').textContent+='\n侧撞 '+run.sideHits+' 次　·　'+(run.chain?'连撞 '+run.chain+' 车　·　':'')+'峰值 '+Math.round(run.bestSpeed*3.6)+' km/h'
      }
      $('primary').innerHTML=shortcut('重开','R');$('secondary').innerHTML=shortcut('慢放','V')
    }
    audio.update(run.sample(),false,paused||end,false)
  }
  function reset(){
    run=make();if(race){run.help=assist;run.hero.setup=setup}run.free=free;acc=0;prevT=0;began=false;view.yaw=null
    switchTo('drive')
  }
  function pause(value){
    if(state==='drive'||state==='pause'){
      switchTo(value?'pause':'drive');post('PAUSED',{paused:value})
      prior=performance.now()
    }
  }
  function leaveReview(){
    prevT=run.t;switchTo(run.finished?'end':'drive')
  }
  function review(){
    if(state!=='end'&&!(state==='drive'&&race&&run.t>2.05))return
    $('skip').textContent=run.finished?'返回成绩':'返回驾驶'
    prevT=start=replayTime=Math.max(run.tape[0].t,run.finished?run.crash-1.26:Math.max(1.64,run.t-5.7))
    switchTo('replay')
  }
  function command(code){
    if(code==='KeyR')reset()
    if(code==='KeyK'&&race)view.mode=((view.mode||0)+1)%3
    const swap=code==='KeyB'&&race&&dock
    if(code==='KeyB'&&race&&!dock){rush=!rush;reset();return}
    if(race&&/^Digit[1-4]$/.test(code)&&!run.ready&&state==='drive'){
      const next=+code.slice(-1)-1
      if(next!==model){model=next;reset();view.changeCars(run);prior=performance.now()}
      return
    }
    if(swap||code==='KeyG'||code==='KeyN'&&race){
      clear();free=false
      if(swap)rolling=!rolling
      else if(code==='KeyN'){dock=!dock;rush=false}else race=!race
      const old=$('view'),fresh=old.cloneNode(false)
      view.dispose();old.replaceWith(fresh)
      run=make();if(race){run.help=assist;run.hero.setup=setup}
      view=new View(fresh,run);view.resize()
      prevT=acc=0;began=false;prior=performance.now();switchTo('drive')
      return
    }
    if(code==='KeyT'&&race&&!run.ready){setup=1-setup;run.hero.setup=setup;labels()}
    if(code==='KeyE'&&race&&state==='drive')run.recover()
    if(code==='KeyF'){
      if(race){run.help=assist=!assist;labels()}
      else{free=!free;reset()}
    }
    if(code==='KeyM'){$('sound').classList.toggle('muted',audio.muted=!audio.muted)}
    if(['KeyP','Escape'].includes(code))state==='replay'?leaveReview():pause(state!=='pause')
    if(code==='KeyV')state==='replay'?leaveReview():review()
  }
  on(window,'keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||!/^(Digit[1-4]|(Key[WASDCPRFMVGETBKN])|Arrow(Up|Down|Left|Right)|Space|Escape)$/.test(e.code))return
    e.preventDefault()
    if(!e.repeat){audio.start();command(e.code);if(state==='drive')keys.add(e.code)}
  })
  on(window,'keyup',e=>keys.delete(e.code))
  for(const el of $('garage').children)on(el,'click',()=>{command('Digit'+(1+Number(el.dataset.car)));el.blur()})
  for(const [id,fn] of Object.entries({dock:()=>command('KeyN'),rush:()=>command('KeyB'),setup:()=>command('KeyT'),race:()=>command('KeyG'),tow:()=>command('KeyE'),mode:()=>command('KeyF'),retry:reset,sound:()=>command('KeyM'),pause:()=>command('KeyP'),
    primary:()=>state==='pause'?pause(false):reset(),secondary:()=>state==='pause'?reset():review(),skip:leaveReview})){
    on($(id),'click',()=>{audio.start();fn();$(id).blur()})
  }
  for(const el of document.querySelectorAll('[data-key]')){
    on(el,'pointerdown',e=>{
      e.preventDefault();audio.start();keys.add(el.dataset.key);el.setPointerCapture(e.pointerId);el.classList.add('pressed')
    })
    const release=()=>{keys.delete(el.dataset.key);el.classList.remove('pressed')}
    for(const k of ['pointerup','pointercancel','lostpointercapture'])on(el,k,release)
  }
  on(window,'contextmenu',e=>e.preventDefault())
  on(window,'blur',clear)
  on(document,'visibilitychange',()=>{
    if(document.hidden){clear();if(state==='drive')pause(true);if(state==='replay'){leaveReview();if(!run.finished)pause(true)}}
  })
  on(window,'resize',()=>view.resize())
  on(window,'message',e=>{
    if(!embedded||e.source!==window.parent)return
    const cmd=e.data?.type
    if(cmd==='ZAOCHANG_PAUSE')pause(true)
    if(cmd==='ZAOCHANG_RESUME')pause(false)
    if(cmd==='ZAOCHANG_RESTART'){clear();reset()}
    if(cmd==='ZAOCHANG_DISPOSE')destroy()
  })
  function hud(f){
    $('km').textContent=String(Math.round(f.speed*3.6)).padStart(3,'0')
    $('bar').style.setProperty('--value',Math.min(100,f.speed*2.63)+'%')
    $('guide').hidden=state!=='drive'||f.speed>3||!!run.crash
    $('wear').hidden=!race||!run.ready||state==='end'||state==='pause'
    $('radar').hidden=!race||state!=='drive'||!run.ready||f.light>0
    if(race){
      const {at,length}=run.road
      $('garage').hidden=state!=='drive'||run.ready
      const fault=feedback(f,$('wear'))
      const p=f.cars[0],time=Math.max(0,f.t-1.65)
      $('setup').hidden=state!=='drive'||run.ready
      $('guide').hidden=state!=='drive'||run.ready
      $('route').hidden=state==='end'||state==='pause'
      $('site').textContent=(dock?(rolling?'弯道激斗　':'货场　'):rush?'冲撞　':'泥湾　')+f.lap+' / '+laps+' 圈'
      $('track').hidden=false;$('track').style.setProperty('--value',Math.min(100,Math.max(0,p.progress/length/laps*100))+'%')
      const place='<em>'+f.rank+'</em> / 8 名'
      if($('target').innerHTML!==place)$('target').innerHTML=place
      $('gear').textContent=!run.ready?garage[model].name+'　'+(garage[model].kg/1000).toFixed(2)+' t　'+(garage[model].hubs.length/2)+' 轴　车况 100%':p.gear+' 挡　'+(p.air>.08?'离地':names[p.surface])+'　车况 '+Math.round(p.health*100)+'%'+(p.bed>.014?'　辙深 '+Math.round(p.bed*100)+'cm':'')
      $('gear').style.color=p.health<.45?'#ff8953':'#ffca6f'
      $('clock').textContent=format(time)
      const flank=['',''],closest=[99,99]
      for(let i=1;i<f.cars.length;i++){
        const o=f.cars[i],dx=o.x-p.x,dz=o.z-p.z
        const x=dx*Math.cos(p.a)+dz*Math.sin(p.a),z=-dx*Math.sin(p.a)+dz*Math.cos(p.a)
        const side=+(x>0),d=Math.hypot(x,z)
        if(d<closest[side]&&Math.abs(x)>1.2&&Math.abs(x)<4.25&&z>-.94&&z<5.7&&Math.abs(o.y-p.y)<1.88){
          closest[side]=d;flank[side]=driverNo[i]
        }
      }
      for(const i of [0,1]){
        const el=$('radar').children[i]
        el.hidden=!flank[i]
        el.textContent=i?flank[i]+' ▸':'◂ '+flank[i]
        el.style.color=closest[i]<2.8?'#ff7749':'#ffcd76'
      }
      const turn=at(p.s+21).a-at(p.s+4).a
      const dir=Math.atan2(Math.sin(turn),Math.cos(turn))
      const exit=at(p.s+12)
      const crest=(run.brawl?[22,length/2+20]:dock?[39]:[31.5,194.5]).some(s=>(s-p.s+length*5)%length<19)
      $('next').textContent=crest?'飞坡 ↑':p.wrong?'逆行 · 调头':Math.hypot(exit.x,exit.z-32)<14?'直穿水坑':Math.abs(dir)<.42?'直道':(dir>0?'右弯 ↱':'↰ 左弯')+(Math.abs(dir)>.89?' · 减速':'')
      const dots=$('dots').children
      f.cars.forEach((o,i)=>dots[(i+7)%8].setAttribute('transform',o.retired?'translate(500 500)':'translate('+(32-o.z).toFixed(2)+' '+o.x.toFixed(2)+')'))
      $('way').setAttribute('d',curve(p.s,35))
      const hit=run.hits.findLast(h=>h.direct&&h.t<=f.t&&h.j>2400)
      $('feed').textContent=state!=='drive'?'':!run.ready?(rush?'交叉冲撞　·　按住油门飞越水坑':(dock?(rolling?'弯道激斗赛':'货场折返赛'):'泥湾八字赛')+'　·　按住油门起跑'):f.light>0?Math.ceil(f.light/.55):time<.54?'出发':run.cool>0?'归位　'+run.cool.toFixed(1):p.flipped?'翻滚　·　E 归位':fault?fault:p.air>.16?'腾空　'+p.air.toFixed(2)+' 秒':run.hero.dropped.some(d=>d&&f.t>=d.t&&f.t-d.t<1.1)?'车件脱落':p.back>0?'倒车脱困':p.stall>11?'受困　·　即将归位':p.stuck>1.85?'受困　·　尝试倒车':p.wrong?'调整车头':hit&&f.t-hit.t<.52?hit.type:(f.skid&&f.speed>7?'侧滑':'')
      return
    }
    $('site').textContent=free?'01　/　泄洪谷':f.score?f.score.toLocaleString('en-US')+' 分':'01　/　泄洪谷'
    const text=free?'自由驾驶':'连撞 <em>'+f.count+'</em> / '+rules.goal+' 辆'
    if($('target').innerHTML!==text)$('target').innerHTML=text
    $('track').hidden=free;$('track').style.setProperty('--value',Math.min(100,100*f.count/rules.goal)+'%')
    const h=run.hits.findLast(h=>h.t<=f.t&&h.j>650)
    $('feed').textContent=state==='drive'&&h&&f.t-h.t<.69?h.type+(f.count>1?'　× '+f.count:''):state==='drive'&&f.skid?'漂移':''
  }
  function loop(now){
    const dt=Math.min(.077,Math.max(0,(now-(prior||now))/1000));prior=now
    const i=input()
    if(state==='drive'){
      if(!began&&(i.gas||i.brake||i.steer||i.drift)){began=true;post('STARTED')}
      acc+=dt*(run.crash&&run.t-run.crash<.91?.61:1)
      while(acc>=step){run.advance(i);acc-=step}
      if(run.finished){
        switchTo('end')
        post('END',{win:race?!!run.hero.win&&run.rank<=3:run.count>=rules.goal,score:run.score,timeMs:Math.round(run.t*1000),passed:run.count})
      }
    }else if(state==='replay'){
      replayTime+=dt*.38
      $('replay').style.setProperty('--value',(replayTime-start)*100/(run.t-start)+'%')
      if(replayTime>=run.t)leaveReview()
    }
    const replay=state==='replay',f=run.sample(replay?replayTime:null)
    if(race&&state==='drive'&&run.ready&&audio.ctx&&!audio.muted){
      for(const t of [.01,.55,1.1,1.65])if(t>prevT&&t<=f.t)audio.tone(t<1.65?522:893,t<1.65?515:900,t<1.65?.091:.39,.19)
    }
    for(const h of run.hits)if(h.t>prevT&&h.t<=f.t&&(!race||h.direct||Math.hypot(h.x-f.cars[0].x,h.z-f.cars[0].z)<17))audio.impact(h,replay)
    prevT=f.t
    audio.update(f,race?f.pedal:i.gas&&!run.crash,state==='pause'||state==='end',replay)
    view.draw(f,run,replay,dt,key('KeyC')&&!run.crash)
    hud(f)
    if(!destroyed)raf=requestAnimationFrame(loop)
  }
  function destroy(){
    if(destroyed)return
    destroyed=true;cancelAnimationFrame(raf);events.abort();audio.close();view.dispose();post('DISPOSED')
  }
  $('hud').hidden=url.has('clean')||url.has('clay')||url.has('draft')||url.has('shot')
  switchTo('drive')
  const launch=()=>{
    if(destroyed)return
    if(innerWidth<4||innerHeight<4){raf=requestAnimationFrame(launch);return}
    view.resize();loop(performance.now());document.body.dataset.ready='1';post('READY')
  }
  raf=requestAnimationFrame(launch)
  return {ready:Promise.resolve(),destroy}
}
