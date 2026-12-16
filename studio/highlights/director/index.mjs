// 无 I/O 与外部依赖。逻辑 60 Hz，输出 30 fps，T0 是初态，输入 i 产生 T(i+1)。
// 选段不读取节目编号、文案、作者、人工切点或历史人气。
const hz=60, fps=30, stride=2
const continuous=['drive','fly','jump','traverse','survive']
const discrete=['story','workshop','circuit','tactics']
const validEngine=e=>continuous.includes(e)||discrete.includes(e)
const ensure=(ok,message)=>{if(!ok)throw new TypeError(message)}
const round=x=>Math.round(x*1000)/1000
const clamp=x=>Math.max(0,Math.min(1,x))
const maxTicks=3600 // 现有 takeOver 的上限
const bits=m=>({left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)})

export function replayTrace({config,runs,createScene}){
  ensure(validEngine(config?.engine)&&typeof createScene==='function','需要受支持的场景工厂与配方')
  ensure(Array.isArray(runs),'需要连续输入区间')
  const masks=[]
  for(const pair of runs){
    ensure(Array.isArray(pair)&&pair.length===2,'输入区间应为 [mask, count]')
    const [m,n]=pair
    ensure(Number.isInteger(m)&&m>=0&&m<=31&&Number.isInteger(n)&&n>0&&masks.length+n<=maxTicks,'输入无效或超过接手范围')
    for(let i=0;i<n;i++)masks.push(m)
  }
  const game=createScene({...config})
  // 部分场景会复用嵌套列表，立即复制可防止后续动作改写过去的快照。
  const states=[structuredClone(game.snapshot())]
  for(const m of masks){
    game.step(1/hz,bits(m))
    states.push(structuredClone(game.snapshot()))
  }
  return {engine:config.engine,states,masks}
}

// 数值是可复核的剪辑偏好，不表示用户评价。离散局以结算变化为准，忽略光标、预览分和无效确认。
export function discreteChange(engine,a,b){
  if(engine==='story'){
    if(b.history.length>a.history.length)return ['commit','确认剧情选择',3]
    if(b.revisions<a.revisions)return ['revise','撤回并另选',5]
    if(a.phase==='choice'&&b.phase==='reply'&&b.serial>a.serial)return ['reply','查看选择后果',1]
  }
  if(engine==='workshop'&&b.serial>a.serial){
    const name={collected:'采收入库',bought:'补入材料',made:'完成加工',expanded:'升级工位',sold:'交付订单'}[b.event]
    if(name)return [b.event,name,b.event==='expanded'?5:2]
  }
  if(engine==='circuit'&&b.moves>a.moves){
    if(b.score<a.score)return ['dim','回路变暗',1]
    return ['rotate',b.score>a.score?'操作后接通回路':'改变线路布局',2]
  }
  if(engine==='tactics'&&b.turn>a.turn&&b.last?.turn===b.turn){
    const r=b.last
    if(r.kind==='wait'&&!r.earned&&!r.damage&&!r.cut&&!r.denied&&!r.faded)return null
    return ['round',r.earned?'回合结算得分':r.damage?'回合结算受损':'完成有效回合',r.earned?3:1]
  }
  return null
}

function ready(engine,s,mask){
  if(s.status!=='playing'||s.score<=0)return false
  if(discrete.includes(engine)){
    if(mask)return false
    if(engine==='story')return s.phase==='choice'&&!s.settling&&!s.held
    if(engine==='workshop')return !s.move&&!s.pending&&s.remaining>1&&s.available.some(Boolean)
    if(engine==='circuit')return !s.animating&&s.remaining>0
    return !s.held&&s.hp>0&&s.legal.length>0
  }
  if(engine==='drive')return !s.offRoad&&Math.abs(s.offset)<s.roadLimit*.85
  if(engine==='fly')return s.distance>3||s.aligned
  if(engine==='jump'){
    if(!s.grounded)return s.vy>-200
    const pad=s.platforms[s.platform]
    if(!pad)return false
    // 留出减速距离，避免接手时惯性已经要把角色带下平台。
    const margin=s.vx>=0?pad.x+pad.width-s.x:s.x-pad.x
    return margin>=8+Math.abs(s.vx)*.16
  }
  if(engine==='traverse')return s.fuel>Math.max(5,s.capacity*.12)&&!s.blocked&&!s.dash&&!s.charging
  return s.hp>0&&!s.dash&&(s.shield>0||s.inv>.16||s.foes.every(f=>
    f.state==='stun'||f.state==='arrive'||Math.hypot(s.x-f.x,s.y-f.y)>(f.state==='rush'?96:52)))
}

function observe({engine,states,masks}){
  ensure(validEngine(engine),'没有该玩法的公开快照转换规则')
  ensure(Array.isArray(states)&&Array.isArray(masks)&&states.length===masks.length+1&&masks.length<=maxTicks,'快照数应为输入步数加一且不超过接手上限')
  ensure(masks.every(m=>Number.isInteger(m)&&m>=0&&m<=31),'按键掩码无效')
  ensure(states.every(s=>s&&Number.isFinite(s.score)&&['playing','won','lost'].includes(s.status)),'无效分数或场景状态')
  const stop=states.findIndex(s=>s.status!=='playing')
  const end=stop<0?masks.length:stop-1
  const events=[],available=[],active=[0],pressed=[0],nextChoice=[]
  const board=discrete.includes(engine)
  const meaningful=m=>!!(m&16)||[1,2].includes(m&3)||
    (engine!=='drive'&&[4,8].includes(m&12))
  let sign=0,lastTurn=-50,blocked=null,past=null,off=null,miss=null,dim=null
  const axis={drive:['curvature',.002],fly:['vx',1.5],jump:['vx',50],survive:['vx',35],traverse:['vx',.8]}[engine]
  const moved=(s,b)=>['x','y','z','distance'].some(k=>Number.isFinite(s[k])&&Math.abs(s[k]-b[k])>.001)
  for(let t=1;t<=end;t++){
    const a=states[t-1],s=states[t],mask=masks[t-1]
    const add=(kind,label,weight,from=t)=>events.push({tick:t,kind,label,weight,from})
    const gained=s.score>a.score
    if(gained)add('score','得分 '+a.score+' → '+s.score,0)
    const change=board?discreteChange(engine,a,s):null
    if(change)add(...change)
    if(engine==='circuit'){
      if(s.score<a.score)dim=t
      if(gained&&dim!==null){add('recover','线路熄灭后重新接通',6,dim);dim=null}
    }
    if(!board){
      // 只认运动方向跨过死区或赛道反弯，过滤控制器短促的左右修正。
      const [field,min]=axis
      const dir=Math.abs(s[field])>=min?Math.sign(s[field]):0
      if(dir&&sign&&dir!==sign&&t-lastTurn>=15){
        add('turn',engine==='drive'?'跨入反向弯道':dir>0?'改向右侧':'改向左侧',2)
        lastTurn=t
      }
      if(dir)sign=dir
      if(s.dashes>a.dashes)add('dash',engine==='traverse'?'起步冲刺':'发动闪避',1)
    }
    if(engine==='drive'){
      if(s.boost>=.5&&a.boost<.5)add('boost','加速抬升',1)
      if(s.offRoad&&!a.offRoad)off=t
      if(off!==null&&!s.offRoad){add('recover','从路外回到路面',7,off);off=null}
    }
    if(engine==='jump'){
      if(s.jumps>a.jumps)add('jump','离台起跳',1)
      if(s.landings>a.landings&&s.grounded)add('land','落到台上',2)
    }
    if(engine==='fly'){
      if(s.gateIndex===a.gateIndex&&s.aligned&&!a.aligned)add('align','瞄准下一环',2)
      if(s.misses>a.misses)miss=t
      if(gained&&miss!==null){add('recover','漏环后重新穿过目标',6,miss);miss=null}
    }
    if(engine==='survive'){
      if(s.dodges>a.dodges)add('dodge','闪避穿过影兽',4)
      if(s.blocks>a.blocks)add('block','护盾挡住追击',5)
      if(s.hits>a.hits)add('hit','受击后剩 '+s.hp+' 心',0)
      if(s.gold>a.gold)add('gold','取得护盾',1)
      if(s.wind>a.wind)add('wind','提速生效',1)
      if(s.foes.some((f,i)=>f.state==='aim'&&a.foes[i]?.state!=='aim'))add('warning','出现预警线',1)
    }
    if(engine==='traverse'){
      if(!blocked&&s.blocked)blocked={t,x:s.x,z:s.z}
      if(blocked&&!s.blocked&&Math.hypot(s.x-blocked.x,s.z-blocked.z)>1){
        add('recover','受阻后绕出',7,blocked.t);blocked=null
      }
      if(s.next&&s.z>s.next.goal.z+s.capture&&past===null)past=t
      if(gained&&past!==null){add('recover','跑过灯站后折返点亮',8,past);past=null}
      if(s.visited>a.visited&&s.fuel>a.fuel){
        if(a.fuel<a.capacity*.2)add('recover','低油补给 '+round(a.fuel)+' → '+round(s.fuel),8)
        else add('spring','蓝泉补油',3)
      }
      if(!a.charging&&s.charging)add('hold','停步点灯',2)
    }
    available[t]=ready(engine,s,mask)
    pressed[t]=pressed[t-1]+Number(meaningful(mask))
    active[t]=active[t-1]+Number(board?!!change:moved(s,a))
  }
  // 交接后应仍有真实输入；离散局要求后面确有另一次操作，不能靠静置凑时长。
  let next=Infinity,settlement=Infinity
  for(let t=end;t>=0;t--){
    if(meaningful(masks[t]||0))next=t+1
    if(board&&states[t+1]&&discreteChange(engine,states[t],states[t+1]))settlement=t+1
    nextChoice[t]=board&&next>settlement ? Infinity : next
    if(board&&!Number.isFinite(settlement))available[t]=false
  }
  return {engine,states,masks,events,available,active,pressed,nextChoice,board,end}
}

const reasons={
  short:'可操作轨迹不足三秒', range:'帧界、时长或采样间隔无效', terminal:'片段包含终局或越过记录',
  tail:'片尾之后不足 0.30 秒有效轨迹', score:'片中没有净增分', input:'没有有效按键或场景动作',
  action:'只有计分，没有可辨动作转折', feedback:'最后一次增分后不足 0.30 秒展示',
  aftermath:'补给、脱险或受击后不足 0.30 秒展示',
  takeover:'没有带分、可操作且能续打的片中交接点', rank:'合格，但综合排序靠后',
}
const relief=new Set(['block','dodge','recover'])
const nameOf=kind=>reasons[kind]||kind

function evaluate(data,firstTick,lastTick){
  const {engine,events,available,active,pressed,nextChoice,states,end,board}=data
  const frames=(lastTick-firstTick)/stride+1
  const cut={firstTick,lastTick,frames,stride,seconds:frames/fps,
    firstFrame:Math.floor(firstTick/stride),lastFrame:Math.floor(lastTick/stride),phase:firstTick%stride}
  const reject=[]
  const fail=code=>reject.push(code)
  const result={cut,ok:false,reject}
  if(!Number.isInteger(firstTick)||firstTick<0||!Number.isInteger(frames)||frames<1||lastTick>=states.length){
    fail('range');return result
  }
  if(frames<90||frames>240)fail('range')
  if(lastTick>end)fail('terminal')
  else if(end-lastTick<18)fail('tail')
  const start=states[firstTick],finish=states[lastTick]
  const net=finish.score-start.score
  if(net<=0)fail('score')
  const inside=events.filter(e=>e.tick>firstTick&&e.tick<=lastTick&&e.from>=firstTick)
  const scores=inside.filter(e=>e.kind==='score')
  const acts=inside.filter(e=>!['score','warning','hit','dim'].includes(e.kind))
  const latest=scores.at(-1)?.tick
  const feedback=latest===undefined?0:lastTick-latest
  const consequences=inside.filter(e=>relief.has(e.kind)||e.kind==='spring'||e.kind==='hit')
  const aftermath=lastTick-(consequences.at(-1)?.tick??firstTick)
  const recovery=consequences.findLast(e=>e.kind==='recover')
  const danger=consequences.filter(e=>e.kind==='hit'||e.kind==='block')
  const lead=(scores[0]?.tick??firstTick)-firstTick
  const count=active[Math.min(end,lastTick)]-active[firstTick]
  if(firstTick>end||pressed[Math.min(end,lastTick)]===pressed[firstTick]||count<(board?1:12))fail('input')
  if(!acts.length)fail('action')
  if(feedback<18)fail('feedback')
  if(aftermath<18)fail('aftermath')
  const turns=acts.filter(e=>e.kind==='turn')
  const escapes=acts.filter(e=>relief.has(e.kind))
  // 用落在视频采样栅格上的帧交棒。为读懂反馈和继续操作留时间。
  let eligible=0,best=null,bestFit=-Infinity
  const decisionStart=firstTick+Math.floor(frames*.25)*stride
  let previousScore=firstTick-60,index=0
  for(let t=firstTick;t<=lastTick;t+=stride){
    while(index<scores.length&&scores[index].tick<=t)previousScore=scores[index++].tick
    if(!available[t]||!Number.isFinite(nextChoice[t])||nextChoice[t]-t>180||
       t-previousScore<(engine==='jump'?4:9)||end-t<36||danger.some(e=>e.tick>t&&e.tick-t<=24))continue
    eligible++
    if(t<decisionStart||lastTick-t<24)continue
    const s=states[t],frame=(t-firstTick)/stride
    const after=escapes.some(e=>e.tick<=t-6&&t-e.tick<=75)
    const pad=engine==='jump'&&s.grounded?s.platforms[s.platform]:null
    const footing=pad ? .85-Math.abs(s.x-pad.cx)/pad.width : 0
    const fit=1-Math.abs(frame/frames-.6)*1.6+(after ? .38 : 0)+
      (recovery&&t>=recovery.tick+10 ? 1 : 0)+
      (scores.length&&t>=scores[0].tick+9 ? .18 : 0)+footing+
      Math.min(1,(end-t)/120)*.22
    if(fit>bestFit){
      bestFit=fit
      best={frame,tick:t,seconds:frame/fps,score:s.score,remainingTicks:end-t,
        afterSeconds:round((lastTick-t)/hz),nextInputTick:nextChoice[t]}
    }
  }
  if(!best)fail('takeover')
  const metrics={startScore:start.score,endScore:finish.score,net,actions:acts.length,
    turns:turns.length,escapes:escapes.length,feedbackTicks:feedback,aftermathTicks:aftermath,tailTicks:Math.max(0,end-lastTick),
    eligibleFrames:eligible,eligibleSeconds:round(eligible/fps)}
  Object.assign(result,{metrics,takeover:best})
  if(reject.length)return result

  // 各维度单独封顶，快速刷分、连续点按或高频闪避不能单独支配排序。
  const distinct=new Set(acts.map(e=>e.kind))
  const firstBeat=inside.find(e=>e.weight>0||e.kind==='score')
  const turnGap=turns.slice(1).filter((e,i)=>e.tick-turns[i].tick>=24).length
  const peak=acts.reduce((a,b)=>b.weight>a.weight?b:a)
  const springs=acts.filter(e=>e.kind==='spring')
  const chain=springs.length>1&&scores.some(s=>s.tick>springs[0].tick&&s.tick<springs.at(-1).tick)
  const resolved=escapes.some(e=>scores.some(s=>s.tick>e.tick&&s.tick-e.tick<=300))
  const parts={
    progress:Math.min(12,net*5)*(.35+.65*clamp(lead/24)),
    rescue:Math.min(24,escapes.reduce((n,e)=>n+e.weight*2,0)),
    sequence:chain ? 9 : resolved ? 5 : 0,
    rhythm:Math.min(16,distinct.size*2+Math.min(4,turns.length*2)+Math.min(2,turnGap)+Math.min(4,acts.length*.7)),
    opening:8*clamp(1-Math.abs(firstBeat.tick-firstTick-30)/90)*clamp(lead/20),
    feedback:8*clamp(Math.min(feedback,aftermath)/40)*clamp((160-Math.min(feedback,aftermath))/80),
    room:8*clamp((end-lastTick)/75),
    control:12*eligible/frames+4*clamp(bestFit/1.5)+(best.tick>scores[0].tick ? 2 : 0)+
      (recovery&&best.tick>recovery.tick ? 6 : 0),
    pace:6*clamp(1-Math.abs(cut.seconds-5.6)/3),
  }
  const rating=round(Object.values(parts).reduce((a,b)=>a+b,0))
  const evidence=[
    '片中 '+start.score+' → '+finish.score+' 分',
    chain?'两次补给之间成功点灯':'T'+peak.tick+' '+peak.label,
    '有效改向 '+turns.length+' 次，脱险反馈 '+escapes.length+' 次',
    '末次增分后 '+round(feedback/hz)+' 秒，片尾仍有 '+round((end-lastTick)/hz)+' 秒可操作轨迹',
    'T'+best.tick+' 带 '+best.score+' 分接手，之后仍有按键输入',
  ]
  return {...result,ok:true,rating,parts:Object.fromEntries(Object.entries(parts).map(([k,v])=>[k,round(v)])),
    reasons:evidence,events:inside,peak}
}

// 人工切点与自动切点同一套规则。原片奇数步起采时 phase=1，以 tick 为准。
export function assessCut(trace,cut){
  const r=evaluate(observe(trace),cut.firstTick,cut.lastTick)
  if((cut.stride!==undefined&&cut.stride!==stride)||(cut.frames!==undefined&&cut.frames!==r.cut.frames)){
    r.ok=false
    if(!r.reject.includes('range'))r.reject.push('range')
  }
  return {...r,issues:r.reject.map(nameOf)}
}

export function selectHighlight(trace){
  const data=observe(trace)
  let selected=null,runner=null,total=0,qualified=0
  const drops=new Map()
  function discard(code,cut){
    const r=drops.get(code)||{code,reason:nameOf(code),count:0,example:cut}
    r.count++
    drops.set(code,r)
  }
  // 每 0.1 秒试一个入口，时长每 0.5 秒一档。含失败、终局与片尾余量不足的反例。
  for(let start=0;start+178<trace.states.length;start+=6){
    for(let span=178;span<=478&&start+span<trace.states.length;span+=30){
      const c=evaluate(data,start,start+span)
      total++
      if(!c.ok){discard(c.reject[0],c.cut);continue}
      qualified++
      if(!selected||c.rating>selected.rating){runner=selected;selected=c}
      else if(!runner||c.rating>runner.rating)runner=c
    }
  }
  if(runner)drops.set('rank',{code:'rank',reason:reasons.rank,count:qualified-1,example:runner.cut,rating:runner.rating})
  const review={tested:total,qualified,discarded:[...drops.values()]}
  if(!selected)return {ok:false,engine:trace.engine,review,issues:total?[...drops.keys()].map(nameOf):[reasons.short]}
  return {...selected,engine:trace.engine,review}
}


// 生产器入口。保留完整输入，不把高光首帧错当成开局。
export function direct({id,ids,author,config,runs,createScene}){
  const pick=selectHighlight(replayTrace({config,runs,createScene}))
  const {engine,world,feel,pattern,difficulty,seed,target}=config
  const record={id,author,world,pattern,...pick}
  if(!pick.ok)return record
  ensure(Array.isArray(ids)&&ids.length===3&&new Set(ids).size===3,'需要有序的三参考 ID')
  const {firstTick,lastTick,frames,stride}=pick.cut
  const timeline={firstTick,lastTick,frames,stride,ids:[...ids],
    sig:[engine,world,feel,pattern,difficulty,seed,target].join('/'),runs:runs.map(r=>[...r])}
  return {...record,timeline}
}

// 素材少时允许相邻重复；有得选时先避同玩法和同景，再轮换栏目。
// 候选在删除后不再重复；同分保持输入顺序，编号仅作关联。
export function arrangeHighlights(items){
  const remaining=items.filter(x=>x.ok)
  const order=[]
  const used=new Map(),counts=new Map()
  for(const c of remaining){
    ensure(Number.isFinite(c.rating)&&c.engine,'合格项需要剪辑分和玩法')
    counts.set(c.engine,(counts.get(c.engine)||0)+1)
  }
  while(remaining.length){
    const last=order.at(-1),prev=order.at(-2)
    const recentWorlds=order.slice(-3).map(c=>c.world)
    let top=-Infinity,best=-1,why
    for(const [i,c] of remaining.entries()){
      const repeat=!!last&&c.engine===last.engine
      const sameWorld=!!last&&!!c.world&&c.world===last.world
      const sameAuthor=!!last&&!!c.author&&c.author===last.author
      const recent=!!prev&&prev.engine===c.engine
      // 排完这一条后，余下同类若超过间隔数，优先消化积压的玩法。
      const debt=Math.max(0,...[...counts].map(([e,n])=>2*n-remaining.length-Number(e===c.engine)))
      const rating=c.rating-500*debt-300*Number(repeat)-55*Number(sameWorld)-
        25*Number(sameAuthor)-14*Number(recent)-13*Number(recentWorlds.includes(c.world))-
        52*Math.min(2,used.get(c.engine)||0)
      if(rating>top){
        best=i;top=rating
        why=!last?'合格片段中优先展示动作与反馈清楚的开场':
          [repeat?'玩法延续':'切换玩法',sameWorld?'保留场景':'切换场景',
            sameAuthor?'同栏目':'轮换栏目'].join('，')
      }
    }
    const [item]=remaining.splice(best,1)
    counts.set(item.engine,counts.get(item.engine)-1)
    order.push({...item,position:order.length+1,orderReason:why})
    used.set(item.engine,(used.get(item.engine)||0)+1)
  }
  return order
}
