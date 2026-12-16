// The same small input codec is bundled into the sender and the offline recipient.
// No state injection. No input events, free text, catalogue data or identifiers travel.
export function batonKit(){
  const supported=c=>c?.engine==='relay'?['sweep','switch','pulse'].includes(c.pattern):['roster','promise'].includes(c?.engine)?c.pattern==='sweep':['story','deduce','workshop','settle','survive','traverse','merge','logic','dispatch','tactics','deck','construct','stealth','idle','collect','circuit','expedition','quest','sport','jump','fly','drive','aim','duel','pulse'].includes(c?.engine)
  const names=['left','right','up','down','action']
  const max=3600,dt=1/60
  function hash(obj){
    let n=2166136261
    for(const ch of JSON.stringify(obj,(_,v)=>typeof v==='number'?Math.round(v*1e5)/1e5:v)){
      n=Math.imul(n^ch.charCodeAt(0),16777619)
    }
    return (n>>>0).toString(16).padStart(8,'0')
  }
  // This is an accidental mix-up check, not a cryptographic signature.
  function tag(c){
    return hash(['zc-pass-1',...['engine','pattern','difficulty','seed','target','world','feel','look','grade','tempo','composition','challenge'].map(k=>c[k]??null)])
  }
  const frame=m=>({left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)})
  function valid(runs){
    if(!Array.isArray(runs)||!runs.length||runs.length>max)return 0
    let count=0,action=false,last=-1
    for(const pair of runs){
      if(!Array.isArray(pair)||pair.length!==2)return 0
      const [m,n]=pair
      if(!Number.isInteger(m)||m<0||m>31||m===last||!Number.isInteger(n)||n<1||n>max-count)return 0
      action||=m!==0;last=m;count+=n
    }
    return action?count:0
  }
  function clean(point,c){
    if(!point||!supported(c)||Object.keys(point).sort().join('|')!=='code|end|runs|v'||point.v!==1||
       point.code!==tag(c)||typeof point.end!=='string'||!/^[0-9a-f]{8}$/.test(point.end)||!valid(point.runs))return null
    return {v:1,code:tag(c),runs:point.runs.map(([m,n])=>[m,n]),end:point.end}
  }
  function play(create,c,runs,guard=0){
    if(!supported(c)||!valid(runs))return null
    const scene=create({...c})
    for(const [mask,n] of runs){
      const input=frame(mask)
      for(let j=0;j<n;j++)scene.step(dt,input)
    }
    const s=scene.snapshot()
    if(s.status!=='playing'||!Number.isInteger(s.score)||s.score<0||s.score>=s.target)return null
    const end=hash(s)
    if(guard){
      for(let i=0;i<guard;i++)scene.step(dt,frame(0))
      if(scene.snapshot().status!=='playing')return null
    }
    return {scene,s,end}
  }
  function open(create,c,raw){
    const point=clean(raw,c)
    if(!point)return null
    const result=play(create,c,point.runs)
    if(!result||point.end!==result.end)return null
    return {...result,count:valid(point.runs),point}
  }
  function pack(bits,n){
    const runs=[]
    for(let i=0;i<n;i++){
      const p=runs.at(-1),mask=bits[i]
      if(p&&p[0]===mask)p[1]++
      else runs.push([mask,1])
    }
    return runs
  }
  function seal(create,c,runs,guard=0){
    const result=play(create,c,runs,guard)
    if(!result)return null
    return {v:1,code:tag(c),runs: runs.map(([m,n])=>[m,n]),end:result.end}
  }
  // Give a recipient an optional earlier handover if a short neutral tail would
  // otherwise end in under 900 ms. Never remove a real command or grant health.
  function earlier(create,c,point){
    if(c.engine!=='survive'||!point)return null
    const before=open(create,c,point)
    if(!before||seal(create,c,point.runs,54))return null
    const runs=point.runs.map(r=>r.slice()),last=runs.at(-1)
    if(last[0]||last[1]<=12)return null
    last[1]-=12
    const candidate=seal(create,c,runs,54)
    if(!candidate)return null
    const after=open(create,c,candidate)
    return after?.s.score===before.s.score&&after.s.hp===before.s.hp?candidate:null
  }
  // The only buffered data are five normalized game commands per logical tick.
  // Memory stays bounded, is discarded on a reset, and is never stored by default.
  function track(scene,{inherited=false,reset=()=>{},temporary=null,owned=null,official=false}={}){
    const bits=new Uint8Array(max)
    let n=0,active=false,bad=false,firstLocal=Infinity
    // Only a copy explicitly opened inside the workbench can resume locally.
    // Pinning still rejects inherited commands. This buffer is never serialized.
    let prefixed=!!owned
    const prefix=inherited?temporary:owned
    if(prefix)for(const [mask,count] of prefix){
      if(!Number.isInteger(count)||count<1||n+count>max){bad=true;break}
      bits.fill(mask,n,n+count);n+=count
      active||=!!mask
    }
    let floor=official&&owned&&!inherited?n:0
    if(!inherited&&owned)active=false
    const recorded={
      ...scene,
      step(delta,input={}){
        if((!inherited||temporary)&&!bad&&n<=max){
          if(n===max)n++
          else{
            let mask=0
            for(let i=0;i<5;i++)if(input[names[i]])mask|=1<<i
            if(Math.abs(delta-dt)>1e-8||Object.keys(input).some(k=>!names.includes(k)&&input[k]))bad=true
            if(mask&&!active)firstLocal=n
            bits[n++]=mask;active||=!!mask
          }
        }
        return scene.step(delta,input)
      },
      reset(){
        inherited=false;prefixed=false;floor=0;bits.fill(0);n=0;active=false;bad=false;firstLocal=Infinity
        const r=scene.reset();reset();return r
      }
    }
    function reason(){
      if(inherited)return '收到的操作不会再转发。从头玩或改版后可以留新的一步。'
      if(bad)return '这次操作无法完整重现，请从头再试。'
      if(n>max)return '这一局太长了。请重开，在前 60 秒游戏时间内留一步。'
      return active?'':'先操作一下，再把这一步留给朋友。'
    }
    function pin(create,c){
      if(reason())return null
      const live=scene.snapshot()
      if(live.status==='playing'){
        const check=play(create,c,pack(bits,n))
        if(!check||hash(live)!==check.end)return null
      }
      // For time-critical play keep room to move. Never award a point or resume a finished scene.
      const guard=c.engine==='survive'?54:['jump','drive','fly','duel','pulse','stealth','aim'].includes(c.engine)?27:0
      for(const back of [0,18,36,60,90,120,180]){
        if(n-back<=firstLocal)continue
        const runs=pack(bits,n-back)
        if(!valid(runs))continue
        // A synthesized release can win or lose a held note. This game
        // waits for a real action after a saved hold instead of inserting one.
        const held=c.engine==='pulse'&&(runs.at(-1)[0]&16)&&play(create,c,runs)?.s.holding
        if(!held&&runs.at(-1)[0]&&n-back<max)runs.push([0,1])
        const point=seal(create,c,runs,held?0:guard)
        if(!point)continue
        const rebuilt=open(create,c,point)
        if(!rebuilt)continue
        if(!back&&live.status==='playing'&&live.score!==rebuilt.s.score)continue
        return {point,back,count:rebuilt.count,s:rebuilt.s}
      }
      return null
    }
    function localResume(create,c){
      if(!temporary||bad||!active||n>max)return null
      const s=scene.snapshot()
      if(s.status!=='playing')return null
      const point=seal(create,c,pack(bits,n))
      if(!point||point.end!==hash(s))return null
      return {point,score:s.score,target:s.target}
    }
    // A published prefix can only reconstruct the starting point. The
    // visible cut must be entirely local. No incoming tape is forwarded.
    function takeReason(){
      if(inherited||prefixed&&!floor)return '从头玩或改版后，才能剪自己的操作。'
      return reason()
    }
    function capture(){
      return takeReason()?null:{runs:pack(bits,n),end:hash(scene.snapshot()),floor}
    }
    return {scene:recorded,reason,pin,localResume,takeReason,capture,afterPrefix(){active=false;firstLocal=Infinity}}
  }
  return {supported,tag,clean,open,seal,track,valid,earlier,frame,hash,pack}
}

// Keep a single mounted simulation. Captures and retry previews use a new deterministic scene.
export function mountBaton(el,create,config,gestures,opening,mount,kit,options={}){
  if(!kit.supported(config))return mount(el,create,config,gestures,null,opening)
  const {received=null,source=null,carried=null,download}=options
  let replay=null,take=null,player,tracker,pinned=null,loaded=null,bar,caption,pin,again,fresh,clear,send,origin,mark
  if(options.take)try{take=options.choice?.takes?.read(create,config,kit,options.take)}catch{}
  let renew=null,session=null,prior=options.retrace||null,restoredChoice=null,lastPoint
  let invitation=null,selectedGoal=null,firstTicket=options.ticket||null
  let progressLabel='',attached=null,originName='',unlinked=false
  let examplePoint=null,actedAfterPin=false,lastDecision=''
  function moment(s){
    if(!s)return ''
    if(config.engine==='deck'){
      if(s.phase==='draft')return '升级前'
      if(['swap','add'].includes(s.last?.event))return (s.last.event==='swap'?'换入':'加入')+s.last.name+'后'
      if(s.phase==='play')return '出牌前，能量 '+s.energy
    }
    if(config.engine==='workshop')return '库存 '+s.goods+' · '+s.coins+' 币'
    if(config.engine==='survive')return '余心 '+s.hp+' · 盾 '+s.shield
    if(config.engine==='tactics'||config.engine==='collect')return '第 '+(s.turn+1)+' 回合前'
    if(config.engine==='traverse')return '灯油 '+Math.ceil(s.fuel)
    return ''
  }
  function change(s){
    if(!pinned||!s||!actedAfterPin)return ''
    // Re-evaluate after decisions, never after every repaint or animation tick.
    return [s.serial,s.eventTick,s.turn,s.phase,s.status,s.lives,s.hp,s.shield,s.goods,s.coins].join('|')
  }
  function newOrigin(){
    examplePoint=null
    if(!prior)return
    prior=null;bar?.querySelector('[data-baton=retrace]')?.remove()
  }
  let sourcePoint=null,earlierPoint=null,problem='',recent='',lastReason,soften,privacy
  function onReset(){
    replay?.reset()
    selectedGoal=null;firstTicket=null;actedAfterPin=false
    bar?.querySelector('[data-baton=attach-retrace]')?.remove()
    loaded=null
    restoredChoice=null;newOrigin();renew?.()
    recent=pinned?'已从头开始，仍附上次留的接力点。':''
    problem=''
    refresh()
  }
  function describe(s){
    if(!s)return ''
    const score=s.score+' / '+s.target
    if(config.engine==='pulse'&&s.holding)return '进度 '+score+'。先按住接长音，等尾环到圈再松手。'
    if(config.engine==='survive')return '已收集 '+score+'，剩 '+s.hp+' 心。按方向或点接手即开始。'
    if(config.engine==='traverse')return '营灯 '+score+'。松开方向，停稳才能点亮。'
    if(config.engine==='workshop'&&s.raw!==undefined)return '已交 '+score+' 单。确认或移动即可接手。'
    const where=moment(s)
    return '进度 '+score+(where?' · '+where:'')+'。按方向或点接手才开始。'
  }
  function refresh(live=null){
    if(!bar||!tracker)return
    if(pinned!==lastPoint){
      lastPoint=pinned
      attached=pinned?kit.open(create,config,pinned)?.s:null
      const clips=options.choice?.data?.examples||[]
      originName=pinned&&clips.some(t=>t.tag===pinned.code&&t.end===pinned.end&&JSON.stringify(t.tape[0])===JSON.stringify(pinned.runs))?'片中':'已留'
      actedAfterPin=false
      options.onPoint?.(!!pinned,moment(attached))
    }
    const reason=tracker.reason()
    lastReason=reason
    replay?.update(tracker.takeReason(),!!loaded?.started)
    pin.disabled=!!reason
    pin.hidden=!!loaded&&!!reason
    const now=live||player?.snapshot()
    progressLabel=now?now.score+'/'+now.target:''
    const at=attached?attached.score+'/'+attached.target:''
    lastDecision=change(now)
    const before=moment(attached),after=moment(now),moved=before&&after&&before!==after
    const ahead=!!(pinned&&now&&!reason&&now.status==='playing'&&
      (now.score!==attached?.score||loaded?.started||actedAfterPin))
    pin.textContent=ahead?'更新到当前 '+progressLabel+(moved?' · '+after:''):pinned?'更新接力点':'留给朋友这一步'
    send.textContent=at?'导出接力版 · '+originName+' '+at+(before?' · '+before:'')+' ↓':'导出接力版 ↓'
    again.hidden=!loaded&&!pinned
    again.textContent=loaded?.fromClip&&loaded.offset?'重试这一刻':loaded?'回到接力点':'试接这一刻'
    fresh.hidden=!loaded
    clear.hidden=!pinned
    send.hidden=!pinned||!download
    origin.hidden=!sourcePoint||!!loaded||!!pinned
    soften.hidden=!earlierPoint||!pinned||pinned.end!==sourcePoint?.end||!!loaded?.incoming
    privacy.textContent=loaded?.incoming?'再次下载不会转发收到的操作。从头玩或改版后，可自己留一步。':
      pinned?'只附这局的方向与动作记录。更改设置会移除接力点。':'只在你选择留一步后附上局内操作。改设置会清除接力点。'
    mark.textContent=loaded?(loaded.point.end===restoredChoice?.point.end?'原路复演':loaded.incoming?'收到的接力点':'接力预览'):pinned?'已附接力点':'接力挑战'
    if(loaded&&examplePoint&&examplePoint===loaded.point.end){
      mark.textContent='示例接手'
      privacy.textContent=pinned?'仍只分享之前留的接力点，示例和之后的尝试都不会附上。':'下载会从头开始。示例和接手后的尝试不会随文件转发。'
    }
    if(loaded&&loaded.point.end===restoredChoice?.point.end)privacy.textContent=pinned?'只附已核对的起点，不会附加之后的尝试。':restoredChoice.share?'这里只预览。要在文件里保留这一步，请单独选择附上。':'收到的操作只在本页复演，不会随文件转发。'
    caption.textContent=problem||recent||(loaded?(loaded.started?'接手时 '+loaded.s.score+' / '+loaded.s.target+'。可回到同一步换个选择。':describe(loaded.s)):
      pinned?'朋友打开后会停在你留的这一步。':reason&&sourcePoint?'用片中的原局，或玩出你自己的局面。':reason||'停在这个局面，让朋友决定下一步。')
    if(ahead){
      caption.textContent=(problem?problem+' ':'')+'当前 '+progressLabel+(moved?' · '+after:'')+'，尚未更新。朋友将从'+originName+'的 '+at+(before?' · '+before:'')+' 接手。'
      privacy.textContent='更新后才会带上你的操作。点「移除」可保留本局，下载时改为从头玩。'
    }
    if(!tracker.takeReason()&&replay&&!pinned&&!loaded?.incoming)privacy.textContent='剪片段可让朋友先看再接手。普通下载不会带走操作。'
    if(unlinked&&!pinned)privacy.textContent='操作只留在本页。可继续玩，或重新留一步。'
    bar.classList.toggle('with-point',!!loaded||!!pinned)
  }
  function mountScene(raw,incoming=false,focus=false,wish=null,fromClip=false,checkpoint=null){
    replay?.destroy();replay=null
    selectedGoal=wish;unlinked=false;actedAfterPin=false;lastDecision=''
    invitation?.destroy();invitation=null
    let restored=fromClip?(checkpoint||take.branch(0)):null
    if(raw)try{restored=kit.open(create,config,raw)}catch{}
    if(raw&&!restored)problem='接力点与此版本不符，已从头开始。'
    if(raw&&!restored&&!incoming)pinned=null
    loaded=restored?{...restored,incoming,fromClip}:null
    session?.destroy();session=null
    player?.destroy()
    bar=null
    // Only the author's own attached tape can be extended. Received inputs
    // remain read-only even when they happen to match an editorial example.
    const editable=!!restored&&!incoming&&!!pinned&&restored.point.end===pinned.end&&
      JSON.stringify(restored.point.runs)===JSON.stringify(pinned.runs)
    const matches=runs=>JSON.stringify(runs)===JSON.stringify(restored?.point?.runs)
    const official=editable&&(sourcePoint&&sourcePoint.end===restored.point.end&&matches(sourcePoint.runs)||
      options.choice?.data?.examples?.some(q=>q.tag===kit.tag(config)&&q.end===restored.point.end&&matches(q.tape?.[0])))
    tracker=kit.track(restored?.scene||create({...config}),{official,inherited:!!restored&&!editable&&(!fromClip||restored.count>0),reset:onReset,
      owned:editable?restored.point.runs:null,temporary:options.localResume?(restored?.point.runs||[]):null})
    const join=restored?{onStart(){
      if(loaded)loaded.started=true
      el.querySelector('[data-start]')?.removeAttribute('aria-description')
      recent=''
      refresh()
    },firstMove:config.engine==='survive'?'先朝空处移动，必要时点闪避。':''}:null
    const scene=tracker.scene
    // Check immediately after a real input tick. Rendering can coalesce several
    // ticks, which would otherwise settle the assignment against a later stock.
    let played=0
    const attended={...scene,step(dt,input){
      if(pinned&&!actedAfterPin&&input&&(input.left||input.right||input.up||input.down||input.action))actedAfterPin=true
      const result=scene.step(dt,input)
      if(loaded?.fromClip&&played<loaded.remaining){
        const s=scene.snapshot()
        if(++played===loaded.remaining||s.status!=='playing'){
          replay?.race(s,played)
          played=loaded.remaining
        }
      }
      if(invitation?.observing())invitation.step(scene.snapshot(),input)
      return result
    }}
    player=mount(el,()=>attended,config,gestures,join,opening,s=>{
      if(bar&&(tracker.reason()!==lastReason||progressLabel!==s.score+'/'+s.target||change(s)!==lastDecision))refresh(s)
    })
    if(restored){
      const start=el.querySelector('[data-start]')
      if(!restored.s.holding){
        start.textContent='接手这一步'
        start.setAttribute('aria-description',describe(restored.s))
      }
    }
    bar=document.createElement('section')
    bar.className='zc-baton'
    bar.setAttribute('aria-label','把游戏中的一步交给朋友')
    bar.innerHTML='<div><b data-mark></b><span data-caption role="status"></span></div><div class="zc-baton-tools"></div><small></small>'
    mark=bar.querySelector('[data-mark]');caption=bar.querySelector('[data-caption]');privacy=bar.querySelector('small')
    function tool(name,title,run){
      const b=document.createElement('button')
      b.type='button';b.dataset.baton=name;b.textContent=title;b.onclick=run
      bar.querySelector('.zc-baton-tools').append(b)
      return b
    }
    if(options.edit)tool('edit','改成我的版本',()=>{player.pause();options.edit()})
    origin=tool('source','附上片中这一步',()=>{
      if(!sourcePoint)return
      recent=earlierPoint?'片中这一刻很紧。可提前 0.2 秒让朋友接手。':'已附片中原局。试接后，仍会导出这一刻。';problem=''
      newOrigin();pinned=sourcePoint;mountScene(pinned,false,true)
    })
    soften=tool('earlier','多留 0.2 秒',()=>{
      if(!earlierPoint)return
      pinned=earlierPoint
      recent='已提前 0.2 秒交接，血量和进度不变。移除后可重新选原局。';problem=''
      mountScene(pinned,false,true)
    })
    pin=tool('pin','留给朋友这一步',()=>{
      player.pause()
      let found
      try{found=tracker.pin(create,config)}catch{}
      problem='';recent=''
      if(!found)problem='没有找到可继续的时刻。'+(pinned?'仍保留上一次。':'请再玩几步，或从头重试。')
      else{
        newOrigin();pinned=found.point;unlinked=false;loaded=null;selectedGoal=null
        recent=(found.back?'已回退 '+(found.back/60).toFixed(1)+' 秒，':'已截取，')+'进度 '+found.s.score+' / '+found.s.target+'。朋友可直接接手。'
      }
      if(found)renew?.()
      refresh()
    })
    again=tool('again','回到接力点',()=>{
      if(loaded?.fromClip)return restartClip(loaded.offset)
      const r=loaded?.point||pinned
      if(!r)return
      recent='';problem=''
      mountScene(r,!!loaded?.incoming,true)
    })
    fresh=tool('fresh','从头玩',()=>{restoredChoice=null;problem='';recent=pinned?'已从头开始，仍附上次留的接力点。':'';mountScene(null,false,true)})
    clear=tool('clear','移除',()=>{
      newOrigin();restoredChoice=null;pinned=null;problem='';recent='接力点已移除，分享版会从头开始。'
      if(loaded?.started&&editable){
        // Removing an attachment is not consent to erase a run in progress.
        player.pause();unlinked=true;loaded=null;selectedGoal=null
        recent='已移除接力点，保留当前局面。下载的版本从头开始。'
        invitation?.destroy();invitation=null
        session?.destroy();session=null;refresh()
      }else if(loaded)mountScene(null,false,true)
      else{renew?.();refresh()}
    })
    send=tool('send','导出接力版 ↓',()=>download?.())
    el.append(bar)
    function restartClip(offset=0){
      const next=take?.branch(offset)
      if(!next)return false
      newOrigin();pinned=null;restoredChoice=null;problem=''
      recent=(offset?'已停在片中 '+(offset/60).toFixed(2)+' 秒。':'已回到片头。')+
        (next.s.holding?'按住接长音，等尾环到圈再松手。':'按方向或点接手，再试一种走法。')
      mountScene(null,true,true,null,true,next)
      el.querySelector('.zcplay')?.scrollIntoView({block:'nearest'})
      return true
    }
    if(options.choice?.replay&&(options.exportTake||take)){
      replay=options.choice.replay({root:el,player,c:config,reel:restartClip,received:take,explain:options.choice.explain,marks:options.choice.fork?.marks,
        offset:restored?.offset||0,compare:options.choice.compare,
        send:options.exportTake,begin(){
          problem=''
          try{
            const book=options.choice.takes.prepare(create,config,kit,tracker.capture())
            if(book)return book
          }catch{}
          problem=tracker.takeReason()||'这段操作无法完整重放，本局仍然保留。'
          refresh()
          return null
        }})
    }
    if(options.choice){
      const {fork,room,data}=options.choice
      function prepareChoice(){
        session?.destroy();session=null
        invitation?.destroy();invitation=null
        bar.querySelector('[data-no-task]')?.remove()
        if(prior||loaded?.fromClip)return
        const baseline=loaded?.point||pinned
        let turn
        try{turn=fork.pick(create,config,kit,data,baseline)}catch{} // Optional hints cannot block actual play.
        const {goals,invite}=options.choice
        // Pinning in mid-play must not judge the still-moving scene as if it
        // had just started at the saved point. Re-enter that point first.
        if(goals&&invite){
          const point=pinned||loaded?.point||null
          const staged=!!pinned&&(!loaded||loaded.point.end!==pinned.end||loaded.incoming)
          const provided=goals.clean(firstTicket,kit,config,point)
          const book=goals.list({create,c:config,kit,fork,turn,point,extra:data.extra})
          if(book.length||provided){
            const incoming=!!point&&(!pinned||!!loaded?.incoming)
            invitation=invite({root:el,book,goals,point,incoming,staged,received:staged?null:provided,selected:staged?null:selectedGoal,
              official:!staged&&!!point&&turn?.here&&turn.kind==='example',pause:()=>player.pause(),
              retry(key){
                recent='';problem=''
                mountScene(point,incoming,true,key)
                el.querySelector('.zc-invite')?.scrollIntoView({block:'nearest'})
              },
              deliver:!incoming&&options.invite?ticket=>{
                const live=pinned||null
                if(!goals.clean(ticket,kit,config,live))return false
                return options.invite(ticket)
              }:null})
          }else if(pinned){
            const why=document.createElement('small')
            why.dataset.noTask=''
            why.textContent='这一步还没验证出可完成的题目。可以只发进度，或移除接力点后查看开局题。'
            bar.append(why)
          }
        }
        if(turn){
          session=room({root:el,fork,turn,pause:()=>player.pause(),config,restore:!!baseline,
            enter(q){
              if(q.here&&loaded?.point)mountScene(loaded.point,!!loaded.incoming,true)
              else if(q.here&&pinned)mountScene(pinned,false,true)
              else{
                newOrigin();restoredChoice=null;examplePoint=q.point?.end||null
                problem='';recent=q.point?'回到预演前的局面。两种结果都不计入这局。':'从头开始，预演不计分。'
                if(pinned&&!q.here)recent+=' 分享仍附原来留的那一步。'
                mountScene(q.point,!!q.point,true)
              }
              el.querySelector('.zcplay')?.scrollIntoView({block:'start'})
            }
          })
        }
      }
      renew=prepareChoice
      prepareChoice()
      if(prior){
        const before=prior
        const use=tool('retrace','用原选择试新规则',()=>{
          player.pause()
          let trial
          try{trial=fork.retrace(create,kit,before,config)}catch{}
          if(!trial?.ok){
            problem=(trial?.why||'这一步不能完整复现')+'。已保留新开局，不会附上原来的操作。'
            prior=null;use.hidden=true;renew?.();refresh()
            return
          }
          prior=null
          const publicCut=data.examples?.find(row=>row.tag===kit.tag(config)&&row.end===trial.point.end&&JSON.stringify(row.tape[0])===JSON.stringify(trial.point.runs))
          const sample=publicCut?kit.seal(create,config,publicCut.tape[0]):null
          // A recipient's own commands stay local. The only reusable sources
          // are this author's own attached point or the published editorial sample.
          restoredChoice={point:trial.point,share:sample||(before.own?trial.point:null),team:!!sample}
          const state=trial.state,lead=state.history?.[0]?.actor
          const first=config.engine==='story'&&state.people?.[lead]?'首幕由'+state.people[lead]+'带路。':''
          problem=''
          recent='原选择已逐步核对，进度 '+state.score+' / '+state.target+'。'+first+'本次尚未附上接力点。'
          mountScene(trial.point,true,true)
          el.querySelector('.zcplay')?.scrollIntoView({block:'start'})
        })
        bar.querySelector('.zc-baton-tools').prepend(use)
      }
      if(loaded&&restoredChoice?.share&&loaded.point.end===restoredChoice.point.end&&!pinned){
        const use=tool('attach-retrace',restoredChoice.team?'附上团队的这一步':'附上复演的这一步',()=>{
          pinned=kit.clean(restoredChoice.share,config)
          if(!pinned)return
          use.remove();loaded.incoming=false
          recent='已附上核对过的这一步。朋友会用新规则接手。'
          refresh()
        })
        bar.querySelector('.zc-baton-tools').prepend(use)
      }
    }
    refresh()
    if(focus)el.querySelector('[data-start]')?.focus({preventScroll:true})
  }
  if(source)try{sourcePoint=kit.seal(create,config,source);earlierPoint=kit.earlier(create,config,sourcePoint)}catch{}
  if(options.take&&!take)problem='这段操作和当前版本不符，已从头开始。'
  if(take){
    const first=options.firstTick?take.branch(options.firstTick):null
    if(first)recent='已停在片中 '+(first.offset/60).toFixed(2)+' 秒。按方向或点接手才开始。'
    mountScene(null,true,false,null,true,first)
  }else if(carried){
    pinned=kit.clean(carried,config)
    recent='已带入接力点。改设置会重新开局。'
    mountScene(carried,false)
  }else mountScene(received,!!received)
  return {pause:()=>player.pause(),snapshot:()=>player.snapshot(),destroy:()=>{replay?.destroy();invitation?.destroy();session?.destroy();player.destroy()},baton:()=>kit.clean(pinned,config),
    preview:index=>session?.open(index),
    previous:()=>{
      const point=kit.clean(loaded?.fromClip?null:loaded?.point||pinned,config)
      if(!point)return null
      return {config:{...config},point,own:!loaded?.incoming&&pinned?.end===point.end}
    },
    localResume:()=>options.localResume?tracker.localResume(create,config):null}
}
