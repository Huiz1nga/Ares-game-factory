// Mechanics only. Every transition uses seconds supplied by the host.
// No wall clock, renderer, storage, remote assets or catalogue dependencies.
export function createHarvest(config={}) {
  const target=config.target??5
  const difficulty=config.difficulty??'normal'
  const strikes={easy:4,normal:3,hard:2}
  if (![3,5,7].includes(target)) throw RangeError('交付目标须为 3、5 或 7 瓶')
  if (typeof difficulty!=='string' || !Object.hasOwn(strikes,difficulty)) throw RangeError('未知的采收难度')
  const maxFailures=strikes[difficulty]
  const initialPress=config.press!==false
  const reducedMotion=config.reducedMotion===true
  const names={
    pull:'按住拉枝，松手卸力，在 40% 到 75% 累计 0.9 秒。',
    water:'给选中的地块浇水，每轮一次。',
    advance:'换轮。浇过的幼苗会长一阶，留意成熟果实。',
    harvest:'把选中地块上的成熟果实收入果袋。',
    plant:'在空地或枯苗处补种，预浇的水可以保留。',
    process:'用压榨器把两枚果实制成一瓶汁。',
    deliver:'交付成品架上的一瓶汁，收入 8 币。',
    sell:'回售袋中鲜果，每枚 3 币。',
    expand:'花 10 币把果袋从 4 格扩到 7 格。',
    buyPress:'花 6 币购入一件可反复使用的压榨器。'
  }
  const modes=Object.keys(names)
  const plotModes=['water','harvest','plant']
  const band=[0.4,0.75], danger=0.95, need=0.9, limit=0.25
  const rate=0.8, release=1.2, eps=1e-10
  const ms=s=>Math.round(s*1e6)/1000
  const meter=()=>({phase:'idle',force:0,progress:0,overload:0})
  const seedling=watered=>({state:'growing',stage:0,watered,dry:0,age:0,wetUntil:0,reason:null})
  // Deliberate duplicate requirement. Reserve the sum before consuming anything.
  const recipe=[['fruit',1],['press',1],['fruit',1]]
  const required=new Map()
  for (const [item,n] of recipe) required.set(item,(required.get(item)||0)+n)

  let status,score,round,coins,capacity,fruit,juice,press,branches,plots
  let mode,branch,plot,pull,failures,held,needsRelease,seq,last,hint,feedback,batch,crop

  function reset() {
    status='playing'
    score=round=coins=failures=branch=plot=batch=crop=seq=0
    capacity=4
    fruit=[]
    juice=null
    press=initialPress
    branches=Array.from({length:12},(_,i)=>'branch-'+(i+1))
    plots=Array.from({length:3},()=>seedling(false))
    mode='pull'
    pull=meter()
    held={}
    needsRelease=false
    feedback=last=null
    hint=names.pull
  }

  function note(type,message,details={}) {
    last={seq:++seq,type,...details}
    hint=message
    return type
  }

  function full() {
    return note('full','果袋已满。请先回售或加工，果实仍留在原处。')
  }

  function store(id) {
    if (fruit.length>=capacity) return full()
    fruit.push(id)
    if (!reducedMotion) feedback={id,age:0}
    return note('collected',fruit.length===capacity?'果袋已满，请回售或加工。':'已入袋。选择下一枚果实再采收。',{id})
  }

  // Compute the exact portion of this step in each force range. Crossing a
  // threshold halfway through a frame cannot buy an entire frame of progress.
  function tension(dt,down,pressed) {
    if (pressed && pull.phase!=='pulling') {
      if (!branches[branch]) return note('empty','这枚果实已经采过，请左右换枝。')
      if (fruit.length>=capacity) return full()
      pull=meter()
      pull.phase='pulling'
    }
    if (pull.phase!=='pulling') return null
    const start=pull.force
    const velocity=down?rate:-release
    const end=Math.max(0,start+velocity*dt)
    const crossing=value=>Math.max(0,Math.min(dt,(value-start)/velocity))
    const low=crossing(band[0]), high=crossing(band[1])
    const safe=Math.abs(high-low)
    const hot=down?dt-crossing(danger):crossing(danger)
    const success=pull.progress+safe>=need-eps
    const failed=pull.overload+hot>=limit-eps
    // On release the danger zone is crossed first. When pulling it is last.
    if (failed && (!success || !down)) {
      pull={...meter(),phase:'failed'}
      failures++
      if (failures>=maxFailures) {
        status='lost'
        return note('lost','连续拉得太紧，本轮结束。重开可再试。')
      }
      return note('overload','拉得太紧，进度已清零。松手后重新按下可再试，果实还在。')
    }
    if (success) {
      const id=branches[branch]
      const event=store(id)
      if (event==='collected') {
        branches[branch]=null
        pull={...meter(),phase:'collected',progress:need}
        failures=0
      }
      return event
    }
    pull.force=end
    pull.progress+=safe
    pull.overload=end>danger?pull.overload+hot:0
    hint=end>band[1]?'松手卸力，超过 95% 持续 0.25 秒会失败。':
      end<band[0]?'按住加力，进入 40% 到 75% 的采收区。':'力度合适，交替按住和松手保持。'
    return null
  }

  function water() {
    const p=plots[plot]
    if (p.state==='ripe') return note('ripe','这格已成熟，请直接采收。')
    if (p.state==='withered') return note('withered','这格已枯萎，请重新播种。')
    if (p.watered || p.wetUntil===round+2) return note('wateredAlready','本轮已浇过，重复浇水不会加速。')
    if (p.state==='empty') p.wetUntil=round+2
    else p.watered=true
    return note('watered',p.state==='empty'?'已预浇，本轮和下一轮播种均可用。':'已浇水，换轮时长一阶。',{plot})
  }

  function advance() {
    round++
    const ripened=[],withered=[]
    for (const [index,p] of plots.entries()) {
      if (p.state==='growing') {
        if (p.watered) {
          p.watered=false
          p.dry=0
          if (++p.stage===2) {
            p.state='ripe'
            ripened.push(index)
          }
        } else if (++p.dry>=2) p.reason='dry'
      } else if (p.state==='ripe' && ++p.age>=2) p.reason='overripe'
      if (p.reason && p.state!=='withered') {
        p.state='withered'
        withered.push(index)
      }
    }
    return note('advanced',`第 ${round} 轮。新成熟 ${ripened.length} 格，枯萎 ${withered.length} 格。`,{ripened,withered})
  }

  function harvest() {
    const p=plots[plot]
    if (p.state!=='ripe') return note('notRipe',p.state==='growing'?'还没成熟，请浇水后换轮。':'这格没有成熟果实，请播种。')
    const event=store('crop-'+(crop+1))
    if (event==='collected') {
      crop++
      plots[plot]={...seedling(false),state:'empty'}
    }
    return event
  }

  function plant() {
    const p=plots[plot]
    if (p.state!=='empty' && p.state!=='withered') return note('occupied','地里已有作物。')
    plots[plot]=seedling(round<p.wetUntil)
    return note('planted',plots[plot].watered?'已播种，保留了预浇的水。':'已播种，本轮记得浇水。',{plot})
  }

  function processFruit() {
    if (Number(press)<required.get('press')) return note('noPress','缺少压榨器，可花 6 币购入。')
    const count=required.get('fruit')
    if (fruit.length<count) return note('short','两枚果实才能压一瓶汁。')
    if (juice) return note('rackFull','成品架已满，请先交付。原料已保留。')
    const used=fruit.splice(0,count)
    juice='juice-'+(++batch)
    return note('processed','果汁已上架，压榨器可继续使用。',{id:juice,used})
  }

  function sell(id) {
    const sold=id===undefined?[...fruit]:fruit.filter(item=>item===id)
    if (!sold.length) return note('noFruit','这批果实已售出或不在袋中。')
    fruit=fruit.filter(item=>!sold.includes(item))
    const income=3*sold.length
    coins+=income
    return note('sold',`回售 ${sold.length} 枚，收入 ${income} 币。`,{sold,income})
  }

  function deliver(id) {
    if (!juice || (id!==undefined && id!==juice)) return note('noJuice','成品架上没有这瓶果汁。')
    const bottle=juice
    juice=null
    coins+=8
    if (++score===target) status='won'
    return note('delivered',status==='won'?'已完成全部交付。':`已交付 ${score} 瓶，收入 8 币。`,{id:bottle,income:8})
  }

  function execute(id) {
    switch(mode) {
      case 'plant': return plant()
      case 'water': return water()
      case 'advance': return advance()
      case 'harvest': return harvest()
      case 'process': return processFruit()
      case 'sell': return sell(id)
      case 'deliver': return deliver(id)
      case 'expand':
        if (capacity===7) return note('expandedAlready','果袋已经有 7 格。')
        if (coins<10) return note('shortCoins','扩容需要 10 币。')
        coins-=10
        capacity=7
        return note('expanded','果袋已扩到 7 格。')
      case 'buyPress':
        if (press) return note('owned','已经有压榨器了。')
        if (coins<6) return note('shortCoins','购买压榨器需要 6 币。')
        coins-=6
        press=true
        return note('bought','压榨器已就位。')
    }
  }

  // Five-button input and explicit UI selections use the same press edge.
  function step(dt,input={}) {
    if (!Number.isFinite(dt) || dt<0) throw RangeError('dt 须为非负秒数')
    if (status!=='playing') return null
    if (input.blur===true || input.paused===true) {
      held={}
      needsRelease=true
      return null
    }
    const keys={left:input.left===true,right:input.right===true,up:input.up===true,
      down:input.down===true,action:input.action===true}
    if (needsRelease) {
      if (!Object.values(keys).some(Boolean)) needsRelease=false
      return null
    }
    const edge=key=>keys[key] && !held[key]
    const shift=Number(edge('right'))-Number(edge('left'))
    const turn=Number(edge('down'))-Number(edge('up'))
    const pressed=edge('action')
    held=keys
    if (feedback && (feedback.age+=dt)>=0.280-eps) feedback=null

    const next=input.mode===undefined?modes[(modes.indexOf(mode)+turn+modes.length)%modes.length]:input.mode
    if (!modes.includes(next)) return note('invalid','这个操作不可用。')
    const count=next==='pull'?branches.length:plotModes.includes(next)?plots.length:0
    const current=next==='pull'?branch:plot
    const index=input.index===undefined?(count?(current+shift+count)%count:0):input.index
    if (count && (!Number.isInteger(index) || index<0 || index>=count))
      return note('invalid','请选择有效的果枝或地块。')
    if (next!==mode || (count && index!==current)) {
      pull=meter()
      mode=next
      if (next==='pull') branch=index
      else if (count) plot=index
      hint=names[mode]
    }
    if (mode==='pull') return tension(dt,keys.action,pressed)
    return pressed?execute(input.id):null
  }

  function snapshot() {
    const age=feedback?ms(feedback.age):0
    return {
      status,score,target,hint,round,coins,capacity,failures,maxFailures,
      mode,modes:[...modes],branch,plot,needsRelease,
      branches:[...branches],
      tension:{phase:pull.phase,force:pull.force,progressMs:ms(pull.progress),overloadMs:ms(pull.overload),
        band:[...band],goalMs:ms(need),danger,limitMs:ms(limit)},
      plots:plots.map(p=>({
        state:p.state,stage:p.stage,watered:p.watered,dryRounds:p.dry,ripeRounds:p.age,
        moistureRounds:Math.max(0,p.wetUntil-round),reason:p.reason
      })),
      inventory:{fruit:[...fruit],juice,press},
      feedback:feedback?{id:feedback.id,ageMs:age,flight:Math.min(1,age/280),
        pulse:Math.max(0,age<60?0.25+0.75*age/60:(180-age)/120)}:null,
      last:last?Object.fromEntries(Object.entries(last).map(([key,value])=>
        [key,Array.isArray(value)?[...value]:value])):null
    }
  }

  reset()
  return {step,snapshot,reset}
}
