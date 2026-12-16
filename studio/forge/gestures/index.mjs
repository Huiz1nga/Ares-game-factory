// One physical tap owns at most one confirmation. No DOM, timers, solver or scene references.
export function createGestures(config){
  const {engine,pattern,target,seed,world,feel,difficulty}=config||{}
  const bars=['workshop','idle','deck','story']
  const grid=['collect','merge','circuit','tactics']
  const city=engine==='settle',logic=engine==='logic',quest=engine==='quest'
  if(![...bars,...grid,'settle','logic','quest'].includes(engine)||!['sweep','switch','pulse'].includes(pattern))return null

  const panel=bars.includes(engine),story=engine==='story',deck=engine==='deck'
  const merging=engine==='merge',circuit=engine==='circuit'
  const path=merging&&pattern==='pulse',column=circuit&&pattern==='pulse'
  const count=story?2:deck?3:4
  const integer=Number.isInteger
  const index=(v,n)=>integer(v)&&v>=0&&v<n
  const list=(a,n)=>Array.isArray(a)&&a.length===n
  const {abs,min,ceil,floor,round,cos,sin}=Math
  const tools=s=>city&&s.mode==='choose'
  const pos=s=>panel||quest?s.selected:tools(s)?s.tool:logic?s.player:s.cursor
  const clock=s=>integer(s.tick)?s.tick:round(s.time*60)
  const adjacent=(i,j,c)=>abs(i%c-j%c)+abs(floor(i/c)-floor(j/c))===1
  let job=null

  // Each engine has distinct screen-space art. Work in its own logical pixels
  // and leave gutters, outlines, counters and decorative artwork untappable.
  function hit(s,x,y){
    function box(a,b,w,h,r=0){
      const u=abs(x-a),v=abs(y-b)
      if(u>w||v>h)return false
      return !r||u<=w-r||v<=h-r||(u-w+r)**2+(v-h+r)**2<=r*r
    }
    if(city){
      if(tools(s)){
        const h=s.options.length===4?61:81
        if(box(859,490,51,20))return 'left' // Explicit ←取消 label.
        return s.options.findIndex((_,i)=>box(814.5,212+h*(i+.5),116,h/2-5,12))
      }
      for(let j=0;j<3;j++)for(let i=0;i<5;i++){
        if(box(338+(i-2)*(108+j*7),189+j*104+j*j*3,43+j*3,41,10))return j*5+i
      }
      return -1
    }
    if(logic){
      if(box(494,508,87,21))return 'action' // Undo only, never hold for reset.
      for(const m of s.previews){
        if(m?.block!==null||!index(m.to,45)||!['left','right','up','down'].includes(m.key))continue
        const u=152+82*(m.to%9),v=140+72*floor(m.to/9)
        if(box(u,v,37,30,8))return m.key
        // The gold push chevron straddles the seam between player and crate.
        if(pattern==='sweep'&&m.pushTo!=null){
          const dx=m.to%9-s.player%9,dy=floor(m.to/9)-floor(s.player/9)
          if(box(u-43*dx,v-39*dy,11,11,6))return m.key
        }
      }
      return -1
    }
    if(quest){
      if(s.phase==='pair'){
        for(const d of [-1,1])if((x-480-391*d)**2+(y-462)**2<=32**2)return d<0?'left':'right'
        return -1
      }
      return [247,713].findIndex((a,i)=>box(a,i===s.selected?461.5:469.5,217,57,21))
    }
    if(story)return [247,713].findIndex(a=>box(a,474,216,46,18))
    if(deck){
      for(let i=0;i<3;i++){
        const a=199+281*i
        // While sliding, only the region shared by all card poses is certain.
        if(s.move){if(box(a,336,100,102,15))return i;continue}
        const focused=i===s.selected
        const flip=s.phase==='draft'||s.last?.slot===i?Math.max(0,1-s.age/.38):0
        const b=332-(focused?17:0)+sin(s.time*1.9+i*1.4)*1.7+15*flip
        const scale=1+(focused?.039:0)-.09*flip,angle=focused?0:(i-1)*.041
        const u=abs((x-a)*cos(angle)+(y-b)*sin(angle))/scale
        const v=abs((y-b)*cos(angle)-(x-a)*sin(angle))/scale
        if(u<=116&&v<=133&&y>158&&y<478)return i
      }
      return -1
    }
    if(engine==='workshop')return [130,362,598,830].findIndex((a,i)=>
      box(a,i===s.selected?389:397,105,32,15))
    if(engine==='idle')return [132,364,596,828].findIndex((a,i)=>
      box(a,i===s.selected?463:469,105,48,14))

    const {cols,rows}=s
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const id=j*cols+i
      if(merging){
        if(box(275+82*i,125+82*j,37,37,14))return id
      }else if(circuit){
        const k=pattern==='switch'?92:column&&cols===7?111:119
        if(box(480+(i-(cols-1)/2)*k,269+(j-(rows-1)/2)*k,.435*k,.435*k,.11*k))
          return column?cols+i:id
      }else if(engine==='tactics'){
        if(box(480+(i-3)*(92+1.8*j),132+78*j,39+.9*j,31,9))return id
      }else{
        const sorted=pattern==='switch',room=pattern==='sweep'
        const pitch=sorted?min(169,746/cols):room?106:135
        const a=480+(i-(cols-1)/2)*pitch*(sorted?1:.95+.042*j)
        if(room){
          if(box(a,173+j*103+(s.board[id]?0:7),40,38,15))return id
        }else if(sorted){
          if(box(a,181+109*j,min(145,pitch-9)/2-10,41,10))return id
        }else{
          const b=rows===4?151+j*70:rows===3?157+j*93:189+j*135
          const w=rows===4?36:rows===3?43:49
          if(box(a,b-(s.selected===id?10:3),w,min(43,w-6),18))return id
        }
      }
    }
    return -1
  }

  function playable(s){
    if(!s||s.status!=='playing'||s.pending||s.confirming||s.animating||
      !integer(s.score)||!integer(s.target)||s.score<0||s.score>=s.target||
      !Number.isFinite(s.time)||s.time<0||!Number.isSafeInteger(clock(s)))return false
    if(target!=null&&s.target!==target||s.engine!=null&&s.engine!==engine)return false
    if(s.pattern!==pattern&&(!(story||quest)||s.pattern!=null))return false
    if((seed!=null&&s.seed!=null&&s.seed!==seed)||(feel&&s.feel&&feel!==s.feel)||
      (world&&s.world&&world!==s.world)||(difficulty&&s.difficulty&&difficulty!==s.difficulty))return false
    if(city){
      if(s.cols!==5||s.rows!==3||!list(s.tiles,15)||!index(s.cursor,15)||!integer(s.serial)||
        s.pending!==false||!integer(s.move)||s.move<0||s.mode!==s.phase||!(s.remaining>1/60))return false
      if(s.mode==='map')return s.preview===null
      const old=s.tiles[s.cursor]
      return tools(s)&&!s.move&&old!=='rock'&&list(s.options,old==='empty'?3:4)&&
        index(s.tool,s.options.length)&&!!s.costs&&integer(s.money)&&!!s.preview&&s.preview.kind===s.options[s.tool]&&
        s.preview.cost===s.costs[s.preview.kind]-s.costs[old]
    }
    if(logic)return s.cols===9&&s.rows===5&&integer(s.tick)&&index(s.player,45)&&
      s.motionFrames===0&&s.resetHold===0&&integer(s.turn)&&s.remaining>0&&list(s.previews,4)
    if(quest){
      if(!integer(s.tick)||!integer(s.phaseTick)||!integer(s.serial)||!Array.isArray(s.options)||
        !index(s.selected,s.options.length))return false
      if(s.phase==='pair')return pattern==='switch'&&[3,6].includes(s.options.length)
      return s.phase===({sweep:'contract',switch:'recruit',pulse:'supply'})[pattern]&&s.options.length===2
    }
    if(panel){
      if(!index(s.selected,count)||!integer(s.serial))return false
      if(story)return ['choice','reply'].includes(s.phase)&&list(s.options,2)&&
        Number.isFinite(s.settling)&&s.confirming===false&&s.pendingSelection===null
      if(!integer(s.move)||s.move<0||s.pending!==false||!(s.remaining>1/60))return false
      if(deck)return ['play','draft'].includes(s.phase)&&list(s.hand,3)&&
        Array.isArray(s.offers)&&Number.isFinite(s.age)&&(s.phase!=='draft'||s.offers.length===3)
      return list(s.available,4)&&(engine==='idle'?list(s.actions,4):!!s.order)
    }
    const {rows,cols}=s,n=rows*cols
    if(!integer(s.tick)||!integer(rows)||!integer(cols)||!index(s.cursor,n))return false
    if(merging)return cols===6&&rows===5&&list(s.board,n)&&Array.isArray(s.selection)&&
      integer(s.moves)&&integer(s.serial)&&s.animating===false&&s.remaining>0
    if(circuit)return rows===(pattern==='switch'?4:3)&&list(s.tiles,n)&&integer(s.serial)&&
      cols===(column?(s.target+7)/2:pattern==='switch'||s.target===3?5:6)&&
      (!column||floor(s.cursor/cols)===1)&&s.animating===false&&s.remaining>0
    if(!integer(s.turn))return false
    if(engine==='tactics')return cols===7&&rows===5&&Array.isArray(s.legal)
    if(!list(s.board,n)||!Array.isArray(s.available)||!Array.isArray(s.decor))return false
    return pattern==='sweep'?cols===7&&rows===3:pattern==='switch'?cols===s.target&&rows===2:
      [4,5].includes(cols)&&rows===ceil(2*s.target/cols)
  }

  function accepts(s,i){
    if(city){
      if(!tools(s))return index(i,15)&&s.tiles[i]!=='rock'&&!!s.tiles[i]
      if(i==='left')return true
      if(!index(i,s.options.length))return false
      const cost=s.costs[s.options[i]]-s.costs[s.tiles[s.cursor]]
      return cost<=s.money&&(s.tool!==i||s.preview.legal===true)
    }
    if(logic){
      if(i==='action')return s.canUndo===true&&s.turn>0
      const d=['left','right','up','down'].indexOf(i)
      if(d<0)return false
      const m=s.previews.find(v=>v?.key===i)
      return !!m&&m.block===null&&m.from===s.player&&index(m.to,45)&&integer(m.tiles)&&
        m.tiles>=1&&(pattern==='pulse'||m.tiles===1)&&m.to-s.player===m.tiles*[-1,1,-9,9][d]&&
        (d>=2||floor(m.to/9)===floor(s.player/9))
    }
    if(quest){
      if(s.phase==='pair')return i==='left'||i==='right'
      if(!index(i,2))return false
      const option=s.options[i]
      return !!option?.label&&!option.disabled&&(option.cost==null||s.experience>=option.cost)
    }
    if(!index(i,panel?count:s.rows*s.cols))return false
    if(story)return !!s.options[i]?.label&&!s.options[i].disabled
    if(deck)return s.phase==='draft'?!!s.offers[i]?.name:
      s.hand[i]?.playable===true&&s.resting!==i
    // A tap on the processor can ask why its ingredients are short. Only
    // forward this blocked case to the normal confirmation path. A change
    // to stock or availability while travelling cancels it via identity().
    if(engine==='workshop'&&i===1&&s.available[i]===false){
      return integer(s.recipe)&&integer(s.raw)&&s.raw>=0&&s.raw<s.recipe&&
        integer(s.goodLimit)&&integer(s.goods)&&s.goods>=0&&s.goods<s.goodLimit
    }
    if(panel)return s.available[i]===true
    if(circuit){
      const t=s.tiles[i]
      return column?i%s.cols!==0:!!t&&integer(t.ports)&&t.ports>0&&t.ports<15&&!t.source
    }
    if(merging){
      const sel=s.selection,v=s.board[i]
      if(!integer(v)||v<=0||v>10)return false
      if(!sel.length)return true
      if(sel.some(j=>!index(j,30)))return false
      const last=sel.at(-1)
      if(path&&last!==s.cursor)return false
      if(i===last)return true
      if(!adjacent(i,last,6))return false
      if(pattern==='sweep')return true
      return v===s.board[last]&&(!path||!sel.includes(i)||i===sel.at(-2))
    }
    if(engine==='tactics')return s.legal.includes(i)&&i!==s.waitCell
    if(pattern!=='sweep')return s.available.includes(i)
    if(s.adjust!==null){
      const obj=s.decor[s.adjust]
      return !!obj&&(i===obj.cell||s.available.includes(i)&&adjacent(i,obj.at,s.cols))
    }
    return s.available.includes(i)||s.loose===null&&s.decor.some(d=>d.cell===i)
  }

  // Ignore only the clock, cosmetic interpolation and the expected cursor
  // motion. Resource, price, phase, board or selection changes invalidate a tap.
  function identity(s,goal){
    let details
    switch(engine){
      case 'settle':details=[s.tiles,s.money,s.costs,tools(s)?[s.cursor,s.options]:null];break
      case 'logic':details=[s.previews,s.canUndo,s.presses,s.rewinds,s.boxes,s.lit,s.walls,s.goals,s.closed,s.remaining];break
      case 'quest':details=[s.tick-s.phaseTick,s.options,s.team,s.active,s.experience,s.stamina,s.bonds];break
      case 'workshop':details=[s.available[goal],s.raw,s.goods,s.coins,s.level,s.order,s.upgrade,s.rejected];break
      case 'idle':{
        // Passive deliveries and other stations' quotes keep changing during a
        // slide. Guard the clicked transaction, not an unrelated conveyor.
        const pulse=pattern==='pulse',sale=goal===2&&pattern==='switch'
        const terms=goal===3?[s.crystals,s.buildCrystals,s.buildCash,s.buildCash?s.coins:0]:
          sale?[s.price,s.crystals]:pulse&&goal<2?[s.charge,s.burst>0,s.chain,s.multiplier]:
          [s.coins,[s.mineCost,s.forgeCost,pulse?s.storageCost:s.doubleCost][goal],s.heat]
        details=[s.actions,s.available[goal],s.power,s.warehouse,s.quarry,s.furnace,s.double,terms]
        break
      }
      case 'deck':details=[s.hand,s.offers,s.resting,s.energy,s.light,s.chain,s.recycle,s.add,s.denied];break
      case 'story':details=[s.route,s.context,s.prompt,s.options,s.revisions,s.stock,s.actor,s.history];break
      case 'circuit':details=[s.tiles,s.moves,s.remaining];break
      case 'merge':details=[s.board,s.selection,s.moves,s.remaining,s.wanted];break
      case 'collect':details=[s.board,s.selected,s.available,s.adjust,s.loose,s.request,s.decor,s.samples,s.done];break
      case 'tactics':details=[s.legal,s.waitCell,s.unit,s.foes,s.land,s.buds,s.lamps,s.cool,s.intent];break
    }
    return JSON.stringify([s.phase,s.score,s.target,s.turn,s.hp,s.pattern,s.cols,s.rows,details])
  }
  function clear(){job=null}
  function pending(){return job!==null}
  function tap(x,y,s){
    // A newer tap replaces the outstanding one, including a tap in a gutter.
    clear()
    if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>=960||y<0||y>=540||!playable(s))return false
    const goal=hit(s,x,y)
    if(!accepts(s,goal))return false
    job={goal,signature:identity(s,goal),expected:pos(s),serial:s.serial,tick:clock(s),age:0,release:true,
      previewOnly:tools(s)&&s.tiles[s.cursor]!=='empty'&&goal!==s.tool,
      extend:path&&s.selection.length>0&&goal!==s.cursor}
    return true
  }
  function step(s){
    if(!job)return null
    const task=job
    const dt=playable(s)?clock(s)-task.tick:-1
    if((dt!==1&&(task.age||dt!==0))||task.age>=36||pos(s)!==task.expected||s.serial!==task.serial||
      !accepts(s,task.goal)||identity(s,task.goal)!==task.signature){
      clear();return null
    }
    task.tick=clock(s);task.age++
    // Release stale keys and give each rising edge a separate frame.
    if(task.release){task.release=false;return null}
    const from=task.expected,to=task.goal
    // A visible arrow, puzzle step or explicit cancel/undo is already a complete gesture.
    if(typeof to==='string'){clear();return {[to]:true}}
    if(from!==to){
      let key
      if(quest||tools(s)){
        const n=s.options.length,forward=n===2?to===1:(to-from+n)%n<=n/2
        key=quest?(forward?'right':'left'):(forward?'down':'up')
        task.expected=(from+(forward?1:-1)+n)%n
        // Both engines publish an extra select event for each menu arrow.
        task.serial++
      }else if(panel){
        const right=story?to===1:(to-from+count)%count<=count/2
        key=right?'right':'left'
        task.expected=story?to:(from+(right?1:-1)+count)%count
      }else{
        const dx=to%s.cols-from%s.cols
        key=dx?dx>0?'right':'left':to>from?'down':'up'
        task.expected+=dx?Math.sign(dx):Math.sign(to-from)*s.cols
      }
      // Only preview a change to an existing building. A second tap on the
      // highlighted row is required before replacing or removing it.
      if(task.extend||task.previewOnly&&task.expected===to)clear()
      else task.release=true
      return {[key]:true}
    }
    // Avoid leaving an engine-owned buffered action when the user cancels.
    if((panel||city)&&(story?s.settling:s.move)>0)return null
    clear()
    if(engine==='idle'&&pattern==='switch'&&to===2&&!(s.nextPriceIn>1/60+1e-8))return null
    return {action:true}
  }
  return {tap,step,clear,pending}
}
