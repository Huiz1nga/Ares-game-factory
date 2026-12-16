// 换个规矩。由 node build.mjs --write 生成，修改 guest.template 后重建。
const guestLayers=(()=>{
// budget · 24ab74ef38abd5116c862874c91cb12694e0f83d4b7aad7a4748ee7181fff6d3
// 行动预算。只读取已完成的业务动作，不接管按键、计时、得分或绘制。
// 可去掉 export 后将整个文件嵌入独立 HTML。只有 challenge === 'budget' 时启用。
function budgetFor(config){
  const {engine,pattern,target=5}=config||{}
  if(typeof engine!=='string'||typeof pattern!=='string'||![3,5,7].includes(target))return null
  const key=engine+'.'+pattern
  function rule(title,limit,description,tip){
    return {key,title,limit,unit:'格',description,tip,
      conditions:['完成原局 '+target+' 分目标','累计花费不超过 '+limit+' 格']}
  }
  if(key==='workshop.pulse')return rule('合批榨汁',target===3?8:2*target+4,
    '开机榨汁一次 2 格，精酿升级和交单各 1 格。采果免费。',
    '先做一杯交首单，花 6 币精酿。攒四份果再开机，一次出两杯，分两单卖。')
  if(key==='settle.sweep')return rule('先园后宅',target+2,
    '住宅落地时紧邻公园花 1 格，否则花 3 格。水塔、公园、拆除各 1 格，改建按新建筑收。',
    '水塔和公园放在斜对角，两者之间的住宅既有水又省工。拆退材料不退预算。')
  if(key==='dispatch.switch')return rule('少跑空程',target+1,
    '派出、召回、改派每艘各 1 格。驻岛生产和装箱自动进行，不额外收费。',
    '先给果园和纸坊各一艇。攒满两仓，用 ↓ 调一艘去装箱，再看下单补料。')
  return null
}

function wrapBudget(createScene){
  return function createBudgetScene(config){
    if(config?.challenge!=='budget')return createScene(config)
    const rule=budgetFor(config)
    if(!rule)throw new RangeError('此玩法没有可用的行动预算')
    const {challenge,...core}=config
    const scene=createScene(core)
    const work=core.engine==='workshop',town=core.engine==='settle'
    const expected=work?['produced','level','score']:town?['placed','replaced','removed']:['dispatches','transfers','recalls']
    const names=work?{press:'榨汁',upgrade:'精酿',deliver:'交单'}:town?
      {water:'水塔',park:'公园',near:'园边住宅',home:'普通住宅',remove:'拆除'}:
      {send:'派出',recall:'召回',transfer:'改派'}
    let spent,tick,last,counts,firstOver,previous
    function read(){
      const s=scene.snapshot()
      if(s.pattern!==core.pattern||s.target!==core.target||expected.some(k=>!Number.isSafeInteger(s[k])||s[k]<0)||
        (s.engine&&s.engine!==core.engine))throw new Error('场景公开状态与预算规则不匹配')
      return s
    }
    function start(){
      previous=read();spent=0;tick=0;last=null;firstOver=null
      if(previous.status!=='playing'||expected.some(k=>previous[k]))throw new Error('请从未操作的新局开始预算')
      counts=Object.fromEntries(Object.keys(names).map(k=>[k,0]))
    }
    start()
    function price(code){return code==='home'?3:code==='press'?2:1}
    function quote(code){return {code,label:names[code],cost:price(code)}}
    function building(s,id,kind){
      if(kind==='remove'||kind==='empty')return 'remove'
      if(kind!=='home')return kind
      const row=Math.floor(id/s.cols),col=id%s.cols
      const park=s.tiles.some((v,i)=>v==='park'&&Math.abs(i%s.cols-col)+Math.abs(Math.floor(i/s.cols)-row)===1)
      return park?'near':'home'
    }
    function next(s){
      if(s.status!=='playing')return null
      if(work)return s.selected?quote(['','press','deliver','upgrade'][s.selected]):{code:'fruit',label:'采果',cost:0}
      if(town){
        if(s.phase!=='choose'||!s.preview?.changed||!s.preview.legal)return null
        return quote(building(s,s.cursor,s.preview.kind))
      }
      return s.pending?quote(s.pending):null
    }
    function pay(code){
      if(!Object.hasOwn(names,code))throw Error('未识别的计费动作')
      const entry=quote(code)
      counts[code]++;spent+=entry.cost
      last={tick,...entry,total:spent}
      if(spent>rule.limit&&!firstOver)firstOver=last
    }
    function step(dt,input){
      const a=previous
      scene.step(dt,input)
      const b=read()
      if(a.status==='playing'){
        if(Number.isFinite(dt)&&dt>0)tick++
        if(expected.some(k=>b[k]<a[k]))throw Error('累计动作倒退，请用 reset 重开')
        if(work){
          // 一次开机可能产两杯，按开机动作收费。订单用分差，避免最后一单漏算。
          if(b.produced>a.produced)pay('press')
          if(b.level>a.level)pay('upgrade')
          if(b.score>a.score)pay('deliver')
        }else if(town){
          if(b.placed+b.removed+b.replaced>a.placed+a.removed+a.replaced)
            pay(building(a,b.last.id,b.last.after))
        }else{
          // 同一帧可能有送达、收成或多条排队命令。只按实际执行的计数器差额。
          for(const [k,code] of [['dispatches','send'],['transfers','transfer'],['recalls','recall']])
            for(let i=a[k];i<b[k];i++)pay(code)
        }
      }
      previous=b
    }
    function snapshot(){
      const s=read(),left=rule.limit-spent,over=Math.max(0,-left)
      const baseStatus=s.status,complete=!over&&baseStatus==='won'
      const incoming=next(s)
      const summary=rule.title+' · '+rule.limit+' 格'
      const now=over?'超出 '+over+' 格':'余 '+left+' 格'
      const detail=over?'可重开':complete?'预算达成':baseStatus==='lost'?'原局未完成':
        town&&!incoming?'园边住宅 1，其他住宅 3':!work&&!town?'派、调、撤各 1':incoming.label+' '+incoming.cost
      const progress=now+' · '+detail
      const budget={key:rule.key,limit:rule.limit,spent,left,over,tick,counts:{...counts},
        last:last&&{...last},firstOver:firstOver&&{...firstOver},next:incoming,baseStatus,baseHint:s.hint,complete}
      const goal={summary,progress,complete,baseStatus}
      if(baseStatus==='won'&&over)return {...s,status:'lost',hint:'已完成原局，预算超出 '+over+' 格 · 重开再试',budget,goal}
      return {...s,budget,goal}
    }
    return {...scene,step,snapshot,reset(){scene.reset();start()}}
  }
}
// consequence · 3706493ec4271c43571038f8074da3151dd5633fa284a299be94c2ab126156bc
// Single-file decorator. The underlying scene owns motion, options, timing and endings.
// Opt in via withConsequence(createScene)(config). Passing false preserves the old factory.
function withConsequence(createScene, enabled=true) {
  if(typeof createScene!=='function'||typeof enabled!=='boolean')throw new TypeError('需要场景工厂和布尔开关')
  if(!enabled)return createScene
  return function createVariant(config){
    const story=config?.engine==='story'
    if(config?.pattern!=='sweep'||(!story&&config?.engine!=='quest'))
      throw new RangeError('连选券仅适配 story.sweep 和 quest.sweep')
    const game=createScene(config)
    const choosing=story?'choice':'contract'
    const change=story?'换人':'换单'
    const repeat=story?'连选同伴':'连做同类'
    let last, balance, ledger, muted, rejected, shake, frame, preview

    function identity(o) {
      if(story){
        if(o.actor!==0&&o.actor!==1)throw new Error('缺同行者身份')
        return o.actor
      }
      if(!['fruit','star'].includes(o.kind))throw new Error('缺委托种类')
      return o.kind
    }
    function validate(s){
      if(!Array.isArray(s.history)||!Array.isArray(s.options)||s.options.length!==2 ||
        identity(s.options[0])===identity(s.options[1])||![0,1].includes(s.selected)||
        !Number.isInteger(s.held) || (story&&(!Array.isArray(s.people)||s.people.length!==2||
        s.options.some(o=>typeof o.warning!=='string'))))throw new Error('场景缺少决策字段')
    }
    function begin(){
      frame=game.snapshot()
      if(frame.status!=='playing'||frame.phase!==choosing||frame.history?.length!==0)
        throw new Error('需从第一幕开始')
      validate(frame)
      last=null;preview=null;balance=1;ledger=[];muted=false;rejected=0;shake=0
    }
    begin()
    function reset(){game.reset();begin()}

    // Keys follow people or contract types, never card positions, screen side or prose.
    function terms(s){
      if(s.phase!==choosing||s.status!=='playing')return []
      validate(s)
      return s.options.map((o,i)=>{
        const key=identity(o)
        const name=story?s.people[key]:o.label
        const same=last?.key===key
        // If changing sides would end the voyage, never seal the only safe choice.
        const mercy=Boolean(story&&same&&!balance&&!o.warning&&s.options[1-i].warning)
        const cost=Number(same&&!mercy)
        const gain=Number(!same&&!balance)
        const allowed=balance>=cost
        const label=!last?'首选免费':mercy?'救急免券':!allowed?'缺券 · 锁定':
          cost?'连选 −1 券':gain?change+' +1 券':change+' 免费'
        return {key,name,cost,gain,allowed,mercy,label}
      })
    }
    function commit(t){
      if(!t?.allowed)throw new Error('不接受未授权的连选')
      const before=balance
      balance+=t.gain-t.cost
      last={key:t.key,name:t.name}
      ledger.push({...last,before,after:balance,cost:t.cost,gain:t.gain,mercy:t.mercy})
      shake=0
    }
    function step(dt,input={}){
      if(frame.status!=='playing'||!(dt>0)||!Number.isFinite(dt))return
      const s=frame,actions=terms(s)
      if(!input.action)muted=false
      shake=Math.max(0,shake-dt)
      // Only a new confirm edge may be rejected. Direction and confirm may arrive
      // together. Blocking just the action keeps the native focus and repeat timings.
      if(actions.length&&input.action&&!muted&&!(s.held&4)&&!s.confirming){
        const l=!!(input.left||story&&input.up),r=!!(input.right||story&&input.down)
        const dirs=Number(l)+2*Number(r)
        const index=l!==r&&(!story||(dirs&~s.held))?Number(r):s.selected
        if(!actions[index].allowed){muted=true;shake=.75;rejected++}
      }
      game.step(dt,muted?{...input,action:false}:input)
      frame=game.snapshot()
      if(story){
        if(s.phase==='choice'&&frame.phase==='reply'){
          preview=actions.find(x=>x.key===frame.actor)
          if(!preview?.allowed)throw new Error('预览选择与本幕不一致')
        }
        if(s.phase==='reply'&&frame.phase!=='reply'){
          if(frame.history.length===s.history.length+1){
            if(preview?.key!==frame.history.at(-1).actor)throw new Error('交付对象变动')
            commit(preview)
          }
          preview=null // Backing out costs a native revision but no stamp.
        }
      }else if(s.phase==='contract'&&frame.phase==='run'){
        commit(actions.find(t=>t.key===frame.mission.decision))
      }
    }
    function snapshot(){
      const s=game.snapshot()
      const entries=terms(s)
      if(entries.length){
        const t=entries[s.selected]
        s.options=s.options.map((o,i)=>({...o,consequence:{...entries[i]}}))
        if(!s.confirming&&!s.cancelled){
          const side=s.selected?'向左':'向右'
          s.hint=!last?'左右选，确认。'+repeat+'花券':
            !t.allowed?'券用完了，'+side+change+'补券':
            t.mercy?'另一边有险，本次免券':
            (story?'上次帮':'上单')+last.name+' · '+t.label
          if(story&&t.allowed&&s.options[s.selected].warning)s.hint='有风险，'+s.options[s.selected].warning
        }
      }else if(story&&s.phase==='reply'&&preview&&!s.confirming&&!s.ending){
        s.hint=s.selected===0?(s.revisions?'改口不计券':'改口已用完，向右继续'):
          preview.cost?(s.revisions?'确认用 1 券，改口不扣':'确认用 1 券'):preview.gain?'确认补 1 券':'确认继续，不扣券'
      }
      return {...s,consequence:{balance,last:last&&{...last},entries,preview:preview&&{...preview},
        ledger:ledger.map(e=>({...e})),rejected,notice:shake>0}}
    }

    function draw(c){
      game.draw(c)
      const s=frame,entries=terms(s)
      if(!entries.length)return
      // The two original option rectangles, status, names and touch targets are unchanged.
      const box=(x,y,w,h,r,fill,border)=>{
        c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
        if(border){c.lineWidth=2;c.strokeStyle=border;c.stroke()}
      }
      const text=(t,x,y,size,color,width)=>{
        c.font='700 '+size+'px "Microsoft YaHei UI","PingFang SC",sans-serif'
        c.fillStyle=color;c.fillText(t,x,y,width)
      }
      c.save()
      try{
        c.textAlign='center';c.textBaseline='middle'
        const gold='#ffe495',cream='#fff9e8',mint='#a7f4ce'
        box(26,15,908,65,24,'#102139f7','#749797')
        box(39,24,144,47,11,balance?gold:'#c0ccdb')
        // Perforated ticket silhouette.
        for(const x of [39,183]){
          c.beginPath();c.arc(x,47,6,0,Math.PI*2);c.fillStyle='#102139';c.fill()
        }
        text('券 × '+balance,111,48,33,'#1a3040',119)
        if(!last){
          text(repeat+'花 1 券，'+change+'补满',555,48,34,cream,704)
        }else{
          for(let i=0;i<2;i++){
            const item=entries[i],selected=i===s.selected
            const x=196+i*365
            const shakeX=!item.allowed&&shake>0?Math.sin(shake*45)*shake*5:0
            const color=!item.allowed?'#ffb49a':item.cost?gold:mint
            box(x+shakeX,23,356,49,16,selected?color:'#22374f',selected?cream:null)
            text((i?'右  ':'左  ')+item.label,x+178+shakeX,49,32,selected?'#12243a':color,323)
            if(!item.allowed){
              // A second cue sits on the disabled option, away from its text.
              const cx=78+466*i,cy=story?467:452
              box(cx-23,cy-25,46,51,13,'#552436','#ffae97')
              c.lineWidth=4;c.beginPath();c.arc(cx,cy-4,10,Math.PI,Math.PI*2);c.strokeStyle=cream;c.stroke()
              box(cx-13,cy-4,26,18,4,cream)
              box(cx-2,cy,4,9,2,'#552436')
            }
          }
        }
      }finally{c.restore()}
    }
    return {step,draw,snapshot,reset}
  }
}
return {budgetFor,wrapBudget,withConsequence}
})()
// 只在访客明确启用时挂载。预览可只给引擎与分支，创建场景仍需完整的原生配置。
function guestSpec(c,full=false){
  if(!c||typeof c!=='object'||Array.isArray(c))return null
  const {engine,pattern,target=5,seed,world,difficulty,feel}=c
  if(![3,5,7].includes(target)||full&&c.target===undefined||
    (full||seed!==undefined)&&(!Number.isInteger(seed)||seed<1||seed>9999)||
    (full||world!==undefined)&&!['alpine','ink','dusk','neon'].includes(world)||
    (full||feel!==undefined)&&!['snap','flow','weight'].includes(feel)||
    (full||difficulty!==undefined)&&!['easy','normal','hard'].includes(difficulty))return null
  if(engine==='story'&&pattern==='sweep')return {
    title:'送信连选券',summary:'连选同伴花 1 券',
    description:'开局有 1 张券。连选同一人花 1 张，换人补满。回信确认才记账。没券时，若换人会失败而原路安全，原路免券。'
  }
  const town=engine==='settle'&&pattern==='sweep'
  if(!town&&!(engine==='workshop'&&pattern==='pulse'))return null
  const {title,limit}=guestLayers.budgetFor({engine,pattern,target})
  const summary=limit+' 格内'+(town?'建成小城':'完成交单')
  const help=town?
    '先建水塔和公园，再在两者之间建住宅。住宅紧挨已有公园花 1 格，否则 3 格。其他建筑和拆除各 1 格，改建按新建筑收费。':
    '榨汁每次 2 格，精酿和交单各 1 格，采果免费。先交一杯再花 6 币升级。攒四份果榨两杯，分两单交。'
  return {title,summary,description:summary+'。'+help}
}
export function guestFor(config){
  const rule=guestSpec(config)
  if(!rule)return null
  const {title,description,summary}=rule
  const extra=config.engine==='story'?summary+'，换人补满。缺券时唯一安全选项免券':summary
  return {title,description,conditions:['完成原局 '+(config.target??5)+' 分目标',extra]}
}

// 以下仅整理展示。花费仍由原账本记录，预览和改口不产生费用。
function guestBudgetView(s,town,rule){
  const b=s.budget,action=b.next,remaining='余 '+b.left+' 格'
  let hint=s.hint,progress=remaining
  const paid=b.last
  if(b.over){
    progress='超出 '+b.over+' 格 · 重来可重置'
    hint=b.baseStatus==='won'?'原局完成，超出 '+b.over+' 格 · 重来再试':
      b.baseStatus==='lost'?'时间到，预算也超出 '+b.over+' 格':
      '已超支，继续可完成原局，重来才能过关'
  }else if(b.baseStatus==='lost'){
    progress+=' · 已超时'
  }else if(b.complete){
    progress+=' · 预算达成'
  }else{
    const next=action&&action.label+' '+action.cost+' 格'
    const more=action&&action.cost-b.left
    if(town){
      if(!b.left){
        hint='预算用完，重来后先建公园再建住宅'
        progress='余 0 格 · 已不能再建'
      }else if(more>0){
        progress+=' · '+action.label+'需 '+action.cost+' 格'
        hint='确认会超出 '+more+' 格，换建筑或向左退回'
      }else if(action){
        progress+=' · '+next
        if(action.code==='remove')hint='拆除退材料，花 1 格预算'
        if(action.code==='home')hint='这里没有相邻公园，住宅花 3 格'
        if(action.code==='near'&&!s.tiles.some((v,i)=>v==='water'&&
          Math.abs(i%s.cols-s.cursor%s.cols)+Math.abs(Math.floor(i/s.cols)-Math.floor(s.cursor/s.cols))===1))
          hint='紧邻公园，住宅还需相邻水塔'
      }else{
        progress+=paid?' · 刚花 '+paid.cost+' 格':' · 园边住宅 1 格'
        if(s.phase==='map'&&!paid&&s.tiles[s.cursor]!=='rock')hint='选地后确认，水塔和公园放斜对角'
      }
    }else{
      // 忽略时间，用一次交一杯算最省开支。若还没钱升级，必须先单榨一杯。
      const due=s.target-s.score,missing=Math.max(0,due-s.goods)
      const first=Number(missing>0&&!s.goods&&s.coins<s.upgrade.price)
      const cost=due+(s.level?2*Math.ceil(missing/2):
        Math.min(2*missing,1+2*(first+Math.ceil((missing-first)/2))))
      const double=Math.min(due,2)*s.recipe
      if(cost>b.left){
        progress+=' · 至少还需 '+cost+' 格'
        hint='预算已不够交完，重来时交首单后升级'
      }else{
        progress+=' · '+(s.selected===3&&s.level?'精酿已升级':action.cost?next:'采果免费')
        if(!s.pending&&!(s.error&&s.age<1.45)){
          if(s.order.premium)hint='按 ↓ 换小单，一杯也能交一单'
          else if(s.goods)hint='到交单处确认，每单交一杯'
          else if(!s.level&&due>1&&s.upgrade.available)hint='去精酿，花 6 币升级后能一次榨两杯'
          else if(!s.level&&due===1)hint=s.raw>=s.recipe?'只差一单，直接榨汁交单':'只差一单，凑两份果再榨汁'
          else if(!s.serial)hint='先确认采果，凑两份榨汁交首单'
          else if(s.level&&s.raw<double)hint=s.regrow>0&&s.selected===0?
            '等果树再生，凑满 '+double+' 份再榨':'继续采果，攒 '+double+' 份再开机'
          else if(s.level)hint=due===1?'最后一杯，榨汁再交单':'开机一次榨两杯，分两单交'
        }
      }
    }
  }
  return {...s,hint,goal:{summary:rule.summary,progress,complete:b.complete,baseStatus:b.baseStatus}}
}

function guestStoryView(s,rule){
  const k=s.consequence
  const ticket='余 '+k.balance+' 券'
  let hint=s.hint,progress=ticket
  if(s.status!=='playing'){
    progress+=s.status==='won'?' · 已送达':' · 送信中断'
  }else if(s.phase==='choice'){
    const i=s.selected,other=1-i,side=i?'左':'右'
    const entry=k.entries[i],risk=s.options[i].warning,both=risk&&s.options[other].warning
    const waived=k.entries.find(e=>e.mercy)
    if(both){
      progress+=' · 两边都有风险'
      hint='两条路都会失败，重来时留油并照顾两人'
    }else if(!entry.allowed){
      progress+=' · 选'+k.entries[other].name+'补券'
      hint='缺券，选'+side+'边的'+k.entries[other].name+'再确认'
    }else if(waived){
      progress+=' · '+waived.name+'救急免券'
      if(!s.confirming)hint=risk?'这条有险，选'+side+'边可免券':entry.name+'是安全选择，本次免券'
    }else{
      progress+=' · '+(!k.last?'换人补满':entry.label)
      if(!s.confirming&&!s.cancelled&&!risk&&!k.last)hint='左右选人，确认看后果，保住两人的心'
    }
  }else if(s.phase==='reply'){
    const p=k.preview
    progress+=' · '+(!s.selected&&s.revisions?'改口不扣券':p.cost?'继续花 1 券':p.gain?'继续补 1 券':p.mercy?'救急免券':'继续不扣券')
    if(!s.confirming&&s.ending&&!s.ending.won)hint=s.revisions?'收下结局会失败，向左可改口':'改口已用完，即将结束本局'
  }
  return {...s,hint,goal:{summary:rule.summary,progress,complete:s.status==='won',baseStatus:s.status}}
}

export function wrapGuest(createScene){
  if(typeof createScene!=='function')throw TypeError('换个规矩需要场景工厂')
  return function createGuest(config){
    if(config?.challenge!=='guest')return createScene(config)
    const {challenge,...base}=config
    const rule=guestSpec(base,true)
    if(!rule||Array.isArray(config))throw RangeError('换个规矩仅支持先园后宅、合批榨汁和送信连选券，请检查配置')
    const story=base.engine==='story',town=base.engine==='settle'
    const raw=createScene(base)
    if(!['step','draw','snapshot','reset'].every(k=>typeof raw?.[k]==='function'))
      throw TypeError('场景缺少操作、绘制、快照或重开接口')
    const original=raw.snapshot()
    if(original.target!==base.target||original.goal||original.budget||original.consequence||
       story&&(!original.committed||!original.people||original.phase!=='choice'))
      throw Error('需要匹配的原始场景，请勿叠加挑战')
    const get=()=>raw
    const layer=story?guestLayers.withConsequence(get)(base):
      guestLayers.wrapBudget(get)({...base,challenge:'budget'})
    const view=story?s=>guestStoryView(s,rule):s=>guestBudgetView(s,town,rule)
    return {...raw,...layer,
      ...(typeof raw.audio==='function'?{audio:(...args)=>raw.audio(...args)}:{}),
      snapshot(){return view(layer.snapshot())}
    }
  }
}
