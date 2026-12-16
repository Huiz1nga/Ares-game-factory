// 测试用。只依赖当前公开快照。调用者每局新建，每个 60 Hz 逻辑帧调用一次。
const points = {
  'workshop.pulse':'budget', 'settle.sweep':'budget', 'dispatch.switch':'budget',
  'story.sweep':'consequence', 'quest.sweep':'consequence'
}
export function challengeFor(c) {
  return points[c?.engine+'.'+c?.pattern] ?? null
}

// 只看开局格子。找供水与公园都覆盖的住宅用地，先比较总落子数，再比较材料。
// 不创建候选场景，不读取未来快照。最多两座水塔和三座公园。
function layout(s, expensive) {
  const open=s.tiles.flatMap((k,i)=>k==='empty'?[i]:[])
  const need=Math.ceil(s.target/2), x=i=>i%s.cols, y=i=>Math.floor(i/s.cols)
  const near=(i,j)=>Math.abs(x(i)-x(j))+Math.abs(y(i)-y(j))===1
  const ring=new Map(open.map(i=>[i,open.filter(j=>near(i,j))]))
  const dist=i=>Math.abs(x(i)-x(s.cursor))+Math.abs(y(i)-y(s.cursor))
  open.sort((a,b)=>dist(a)-dist(b))
  function* pick(n,available,start=0) {
    if(!n){yield [];return}
    for(let j=start;j<=available.length-n;j++)
      for(const tail of pick(n-1,available,j+1))yield [available[j],...tail]
  }
  for(let total=2;total<=5;total++)for(let nw=1;nw<=Math.min(2,total-1);nw++) {
    const np=total-nw
    if(np>3||nw*s.costs.water+np*s.costs.park+need*s.costs.home>s.money)continue
    for(const water of pick(nw,open)) {
      const wet=open.filter(i=>!water.includes(i)&&ring.get(i).some(j=>water.includes(j)))
      if(wet.length<need)continue
      const places=open.filter(i=>!water.includes(i)&&ring.get(i).some(j=>wet.includes(j)))
      for(const parks of pick(np,places)) {
        const home=wet.filter(i=>!parks.includes(i)&&ring.get(i).some(j=>parks.includes(j))).slice(0,need)
        if(home.length<need)continue
        const items=(ids,kind)=>ids.map(i=>({i,kind}))
        const a=items(water,'water'),b=items(parks,'park'),h=items(home,'home')
        return expensive?[...a,...h,...b]:[...a,...b,...h]
      }
    }
  }
  throw new Error('可见地形未找到双邻接布局')
}

export function makeDriver(config, opts={}) {
  const type=challengeFor(config)
  if(!type)throw new RangeError('只支持五个动作挑战适配点')
  const {engine}=config
  const {mode='clear',gap=18,jumpLag=0,read=60}=opts
  for(const n of [gap,jumpLag,read])if(!Number.isInteger(n)||n<0||gap<2)throw new TypeError('帧间隔有误')
  const modes=['clear','idle','slip','repeat','recover','miss','left']
  if(!modes.includes(mode))throw new RangeError('未定义的对照走法')
  const slip=mode==='slip'
  let turn=0,plan,gate=0,phase,phaseSince=0,mark,readyAt,attempted=false,previousScore=0
  function init(){
    turn=gate=phaseSince=previousScore=0
    plan=phase=mark=readyAt=undefined
    attempted=false
  }
  function key(s){
    if(engine==='workshop'){
      if(s.pending||s.move)return
      const station=s.goods?2:(!slip&&s.upgrade.available)?3:
        s.raw>=s.recipe*Math.min(s.batch,s.target-s.score)?1:0
      if(s.selected!==station)return (station-s.selected+4)%4===3?'left':'right'
      if(s.available[station])return 'action'
    }else if(engine==='settle'){
      if(s.move||s.pending)return
      plan??=layout(s,slip)
      const job=plan.find(a=>s.tiles[a.i]!==a.kind)
      if(!job)return
      if(s.phase==='choose'){
        const n=s.options.indexOf(job.kind)
        if(n===s.tool)return 'action'
        return (n-s.tool+s.options.length)%s.options.length===1?'down':'up'
      }
      const dx=job.i%s.cols-s.cursor%s.cols
      if(dx)return dx>0?'right':'left'
      return s.cursor===job.i?'action':s.cursor<job.i?'down':'up'
    }else if(engine==='dispatch'){
      if(s.pending||s.move)return
      const send=(line,k)=>s.selected===line?k:((line-s.selected+3)%3===1?'right':'left')
      if(s.available)return send(s.lanes[1].assigned?0:1,'action')
      if(s.crew.some(p=>p.line<0))return
      // 一次不必要的撤回，再重新派出。仍然按原目标交完。
      if(slip&&!s.recalls)return send(1,'up')
      if(!s.lanes[2].assigned){
        if(s.stock.every(n=>n===s.capacity))return send(2,'down')
        return
      }
      const source=s.lanes[0].assigned?0:1, other=1-source
      if(s.stock[source]===s.capacity&&s.stock[other]<s.order[other])return send(other,'down')
    }else{
      if(s.confirming||s.settling||s.held)return
      if(s.phase==='report')return 'action'
      if(s.phase==='reply')return s.selected===1?'action':'right'
      const token=s.consequence
      const choose=(i)=>s.selected===i?'action':i?'right':'left'
      // 保持选同一身份，或在拒绝后再换。身份与左右位置无关。
      if(mode==='repeat'||mode==='recover'){
        const i=s.options.findIndex(o=>engine==='story'?o.actor===0:o.kind==='fruit')
        if(mode==='repeat'||(!attempted&&!s.options[i].warning)){
          if(s.selected===i&&s.options[i].consequence?.allowed===false)attempted=true
          return choose(i)
        }
      }
      if(mode==='left')return choose(0)
      const items=s.options.map((o,i)=>({o,i})).filter(({o})=>o.consequence?.allowed!==false)
      if(!items.length)throw new Error('当前没有可选项')
      if(engine==='quest')return choose((items.find(({o})=>o.kind==='fruit')||items[0]).i)
      // 送信先保两颗心和灯油，只有公开警告可用。遇到无安全选项仍走到实际结局。
      function value({o}){
        const oil=s.stock.oil+o.delta.oil, fox=s.stock.fox+o.delta.fox, owl=s.stock.owl+o.delta.owl
        if(mode==='miss')return -oil
        return (o.warning?-100:0)+8*Math.min(oil+1,fox,owl)+2*Math.min(fox,owl)+
          Math.min(2,oil)+(o.actor!==token?.last?.key ? .1 : 0)
      }
      return choose(items.sort((a,b)=>value(b)-value(a))[0].i)
    }
  }
  return function input(s,tick){
    if(tick===0)init()
    const now=turn++
    if(s.status!=='playing'||mode==='idle')return {}
    if(s.phase!==phase||previousScore!==s.score){
      phase=s.phase;phaseSince=now;previousScore=s.score;mark=readyAt=undefined
    }
    if(engine==='quest'&&s.phase==='run'){
      const out={right:true},demand=s.mission.stars-s.stars
      const high=demand>0&&(s.stamina>1||s.nodes.length-s.cursor<=demand)
      if(mark!==s.cursor){mark=s.cursor;readyAt=undefined}
      if(mode!=='miss'&&s.next&&high&&s.grounded&&s.next.x-s.x<=112){
        readyAt??=now+jumpLag
        if(now>=readyAt){out.action=true;readyAt=Infinity}
      }
      return out
    }
    if(now<gate||type==='consequence'&&now-phaseSince<read)return {}
    const k=key(s)
    if(!k)return {}
    gate=now+gap
    return {[k]:true}
  }
}
