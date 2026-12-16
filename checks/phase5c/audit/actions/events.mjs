import {ensure} from './contracts.mjs'
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const stock=['oil','rope','fox','owl']
const positive=n=>Number.isFinite(n)&&n>0
const d=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const material=(p,q)=>p.some((v,i)=>v!==q[i])||p.length!==q.length

// Reconstruct the source bitsets by traversing mutually connected ports, ignoring reported lit / power.
export function circuitScore({tiles,cols,rows}){
  ensure(tiles.length===cols*rows&&cols>1&&rows>1,'board')
  const reach=tiles.map(t=>t.source)
  const queue=reach.flatMap((p,i)=>p?[i]:[])
  for(const i of queue){
    const x=i%cols,y=Math.floor(i/cols)
    for(const [ok,j,out,back] of [[y>0,i-cols,1,4],[x<cols-1,i+1,2,8],[y<rows-1,i+cols,4,1],[x>0,i-1,8,2]]){
      if(!ok||!(tiles[i].ports&out)||!(tiles[j].ports&back))continue
      const mix=reach[j]|reach[i]
      if(mix!==reach[j]){reach[j]=mix;queue.push(j)}
    }
  }
  return tiles.filter((t,i)=>t.goal&&t.goal===reach[i]).length
}
function checkBoard(a,b){
  const ports=t=>[t.source,t.goal,t.ports]
  const spin=(v,n)=>((v<<n)|(v>>(4-n)))&15
  const expected=a.tiles.map(ports)
  const k=b.cursor,t=a.tiles[k]
  if(a.pattern==='pulse'){
    for(let i=k%a.cols;i<a.tiles.length;i+=a.cols)
      expected[(i+a.cols)%a.tiles.length]=ports(a.tiles[i])
  }else{
    expected[k][2]=spin(t.ports,1)
    if(t.partner>=0)expected[t.partner][2]=spin(a.tiles[t.partner].ports,3)
  }
  ensure(eq(expected,b.tiles.map(ports)),'illegal port edit')
}

// Events are calculated from pre/post conditions. Input is a five-bit mask with action at bit 4.
export function change(engine,a,b,ctx){
  const gain=b.score-a.score,edge=ctx.edge,active=ctx.action,events=[]
  const put=name=>events.push(name)
  let authorized=false
  switch(engine){
    case 'story':{
      const committed=b.history.length-a.history.length
      if(a.phase==='choice'&&b.phase==='reply'){
        ensure(edge&&!gain&&!committed&&stock.every(k=>a.committed[k]===b.committed[k]),'premature commit')
        put('preview')
      }
      if(b.revisions<a.revisions){
        ensure(edge&&!gain&&!committed&&a.phase==='reply'&&b.phase==='choice'&&eq(a.committed,b.committed),'rollback')
        put('undo')
      }
      if(committed){
        const entry=b.history.at(-1)
        ensure(edge&&a.phase==='reply'&&committed===1&&entry.actor===a.actor&&
          stock.every(k=>a.committed[k]+entry.delta[k]===b.committed[k]&&b.committed[k]===a.stock[k]),'story ledger')
        ensure(gain===Number(b.status!=='lost'),'story credit')
        if(entry.correct!==null){put('infer');ensure(b.clues===a.clues,'clue pending')}
        if(entry.delta.rope)put('allocate')
        if(entry.delta.fox<0||entry.delta.owl<0)put('tradeoff')
        ensure(stock.some(k=>entry.delta[k]!==0),'empty choice')
        put('commit');authorized=true
      }else ensure(stock.every(k=>b.committed[k]===a.committed[k]),'phantom stock')
      break
    }
    case 'tactics':{
      if(a.turn!==b.turn){
        const k=b.cursor,last=b.last
        ensure(edge&&b.turn===a.turn+1&&last.cell===k&&last.turn===b.turn&&last.earned===gain&&gain>=0,'turn')
        if(k===a.waitCell)put('wait')
        else{
          ensure(a.legal.includes(k),'illegal command')
          if(!a.land.includes(k)&&(b.land.includes(k)||
              (last.faded>0&&a.land.length+1-b.land.length===last.faded&&b.shadow.length!==a.shadow.length))){
            ensure(gain===Number(a.buds.includes(k)&&!b.buds.includes(k)),'unearned bud')
            put('claim')
          }else if(b.unit===k&&a.unit!==b.unit)put('relocate')
          else if(b.lamps.some(o=>o.cell===k)||last.lit.includes(k))put('place')
          else throw Error('cursor only')
        }
        if(gain>0&&!a.buds.length){
          const removed=a.foes.filter(o=>!b.foes.some(t=>t.id===o.id))
          const valid=removed.filter(o=>o.next.some(cell=>cell===b.unit||
            [...a.lamps.map(t=>t.cell),k].some(v=>Math.abs(v%a.cols-cell%a.cols)+Math.abs(Math.floor(v/a.cols)-Math.floor(cell/a.cols))===1)))
          ensure(valid.length>=gain,'unearned interception')
        }
        authorized=true
      }
      break
    }
    case 'circuit':{
      ensure(circuitScore(b)===b.score,'unpowered score')
      if(b.moves!==a.moves){
        ensure(edge&&b.moves===a.moves+1&&b.moves<=a.limit,'move count')
        checkBoard(a,b)
        if(!eq(a.tiles,b.tiles))put(a.pattern==='pulse'?'shift':a.tiles[b.cursor].partner>=0?'couple':'rotate')
        authorized=true
      }else ensure(eq(a.tiles,b.tiles),'spontaneous rewiring')
      break
    }
    case 'workshop':{
      const obtained=b.picked-a.picked,made=b.produced-a.produced,sent=b.shipped-a.shipped
      const upgrade=b.level-a.level,paid=b.spent-a.spent,investment=b.upgrade.invested-a.upgrade.invested,earned=b.revenue-a.revenue
      ensure([obtained,made,sent,upgrade,paid,investment,earned].every(x=>Number.isInteger(x)&&x>=0),'negative flow')
      ensure(b.raw===a.raw+obtained-made*a.recipe-upgrade*a.upgrade.wood&&b.raw>=0&&
        b.goods===a.goods+made-sent&&b.goods>=0&&b.coins===a.coins+earned-paid-investment&&b.coins>=0,'inventory conservation')
      if(obtained||made||sent||upgrade||earned||paid||investment){
        ensure((edge||a.pending)&&[obtained,made,sent,upgrade].filter(positive).length===1,'uncommanded trade')
        const slot=[obtained,made,sent,upgrade].findIndex(positive)
        ensure(b.selected===slot,'wrong station')
        if(obtained)put(paid?'purchase':'gather')
        if(made)put('produce')
        if(upgrade){ensure(investment===a.upgrade.price,'upgrade price');put('build')}
        if(sent){
          ensure(a.order.accepted&&sent===a.order.units&&earned===a.order.reward&&gain===1,'invalid sale')
          put('deliver');authorized=true
        }else ensure(!earned,'free payout')
      }
      break
    }
    case 'drive':
      if(gain){ensure(b.distance>=a.distance+a.nextGate-1e-7&&!b.offRoad&&Math.abs(b.offset)<=b.roadLimit+1e-7,'gate');put('gate');authorized=true}
      break
    case 'fly':
      if(gain){
        const gate=a.gate,t=(gate.z-a.z)/(b.z-a.z)
        ensure(t>=0&&t<=1&&Math.hypot(a.x+(b.x-a.x)*t-gate.x,a.y+(b.y-a.y)*t-gate.y)<=gate.radius+1e-7,'aperture')
        put('gate');authorized=true
      }
      break
    case 'jump':
      if(gain){ensure(b.jumps>0&&Math.abs(b.x-a.nextX)<=39&&Math.abs(b.y-a.nextY+13)<=40,'star');put('pickup');authorized=true}
      break
    case 'traverse':
      if(gain){ensure(a.charging>=.28&&b.speed<.36&&Math.hypot(b.x-a.next.goal.x,b.z-a.next.goal.z)<=b.capture,'stop');put('stop');authorized=true}
      break
    case 'survive':
      if(gain){
        const core=a.cores.find(t=>d(t,b)<=Math.max(a.radius,b.radius)+1e-7)
        ensure(core&&b.gold+b.wind===a.gold+a.wind+1&&(core.kind==='gold'?b.gold>a.gold:b.wind>a.wind),'core')
        put('pickup');authorized=true
      }
      break
    // Prospective contracts use auditable pre/post conditions; animation names are ignored.
    case 'duel':
      if(b.jumps>a.jumps)ctx.laneChosen=true
      if(b.dodges>a.dodges){
        ensure(ctx.laneChosen&&a.phase==='cue'&&!b.airborne&&b.lane===a.goal&&b.charge===a.charge+1&&b.jumps>0,'no dodge')
        ctx.laneChosen=false
        put('avoid')
      }
      if(b.phase==='return'&&a.phase!=='return'){
        ensure((edge||a.buffered)&&a.charge>=a.requiredCharge&&Number.isFinite(b.beatOffset)&&b.beatOffset>=-a.earlyWindow&&
          b.beatOffset<=a.lateWindow&&(!a.requiredAim||b.aim===a.requiredAim),'bad return')
        ctx.rebound=b.round;put('return')
      }
      if(gain){
        ensure(ctx.rebound===a.round&&a.phase==='return'&&b.charge===0&&b.hp===a.hp,'unearned avoidance')
        delete ctx.rebound;put('resolve');authorized=true
      }
      break
    case 'deck':{
      const pool=s=>[...s.hand,...s.drawPile,...s.discard].map(t=>t.id).sort((x,y)=>x-y)
      const previous=pool(a),next=pool(b)
      ensure(new Set(next).size===b.deckSize&&next.length===b.deckSize,'duplicate card')
      if(b.plays!==a.plays){
        const card=a.hand[b.selected],cost=b.spent-a.spent,refund=b.recovered-a.recovered
        const glow=b.generated-a.generated,overflow=b.overflow-a.overflow
        ensure((edge||a.pending)&&a.phase==='play'&&b.plays===a.plays+1&&eq(previous,next)&&
          b.discard.at(-1)?.id===card.id&&b.last.id===card.id&&b.hand[b.selected].id!==card.id&&
          b.energy===a.energy-cost+refund&&b.energy>=0&&cost>=0&&refund>=0&&glow>=0&&
          (cost===card.cost||(!cost&&!glow))&&b.light===a.light+glow-a.need*gain-overflow&&
          gain===Number(a.light+glow>=a.need),'invalid play')
        put(glow?'spend':'recycle');authorized=true
      }else if(!eq(previous,next)){
        ensure((edge||a.pending)&&a.phase==='draft'&&b.phase==='play'&&b.swaps+b.additions===a.swaps+a.additions+1&&
          next.filter(k=>!previous.includes(k)).length===1&&b.deckSize===a.deckSize+b.additions-a.additions,'draft')
        put(b.additions>a.additions?'add':'replace')
      }
      break
    }
    case 'aim':
      if(gain){
        ensure(edge&&a.visible&&a.aligned&&a.ready&&a.focus>=1&&d(a,a.subject)<=a.radius&&
          b.clicks===a.clicks+1&&b.captured.length===a.captured.length+1&&d(b.captured.at(-1),a.subject)<1e-6&&
          b.captured.at(-1).tick===a.tick,'invisible or early capture')
        put('capture');authorized=true
      }
      break
    case 'collect':{
      if(!eq(a.board,b.board)||gain){
        const i=a.selected,j=b.cursor,expected=a.board.slice()
        ensure(edge&&b.turn===a.turn+1&&a.available.includes(j),'illegal placement')
        if(a.request){
          const k=a.request.at,cols=a.cols
          const adjacent=Math.abs(j%cols-k%cols)+Math.abs(Math.floor(j/cols)-Math.floor(k/cols))===1
          ensure(!a.board[j],'occupied')
          if(a.loose!=null)expected[a.loose]=null
          expected[j]=a.request.kind
          if(a.adjust!=null){
            ensure(!gain&&adjacent&&b.decor.length===a.decor.length&&b.decor[a.adjust].cell===j,'edit scored')
            expected[a.decor[a.adjust].cell]=null;put('adjust')
          }else if(!adjacent){
            ensure(!gain&&b.hp===a.hp-1&&b.loose===j&&a.decor.length===b.decor.length,'invalid adjacency')
            put('misplaced')
          }else{
            ensure(b.decor.length===a.decor.length+1&&b.decor.at(-1).cell===j&&gain===1,'invalid placement')
            put('place')
          }
        }else if(b.album.length>a.album.length){
          ensure(i!==null&&i!==j&&a.board[i]===a.board[j]&&b.album.at(-1)===a.board[i]&&gain===1,'invalid pair')
          expected[i]=expected[j]=null;put('pair')
        }else{
          ensure(i!==null&&i!==j&&a.board[i]===a.samples[j%a.cols]&&b.done.length-a.done.length===gain,'invalid sort')
          expected[i]=a.board[j];expected[j]=a.board[i]
          for(const k of b.done.filter(k=>!a.done.includes(k))){
            ensure(expected[k]===a.samples[k]&&expected[k+a.cols]===a.samples[k],'wrong column')
            expected[k]=expected[k+a.cols]=null
          }
          put('sort')
        }
        ensure(eq(expected,b.board),'unrelated change')
        authorized=true
      }
      break
    }
    case 'pulse':
      if(gain){
        ensure(edge&&a.beatIndex!==ctx.lastBeat&&Math.abs(ctx.tick-a.beatFrame)<=a.inputWindow&&
          b.lane===a.cueLane&&b.hits===a.hits+1&&b.combo===a.combo+1,'off beat')
        ctx.lastBeat=a.beatIndex;put('beat');authorized=true
      }
      break
    default:throw Error('unsupported action')
  }
  if(gain)ensure(authorized&&(['circuit','tactics','collect'].includes(engine)||gain===1),'unattributed score')
  return events
}
