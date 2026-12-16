// 独立合成操作者。只读公开快照，回放时只需 [按键掩码,持续帧数]。
export function keys(m){
  return {left:!!(m&1),right:!!(m&2),up:!!(m&4),down:!!(m&8),action:!!(m&16)}
}
export function play(build,config,style){
  const scene=build(config),tape=[],events=[]
  const save=style==='save',over=style==='overdraw'
  let s=scene.snapshot(),tick=0
  function frame(m=0){
    if(s.status!=='playing')return
    if(++tick>9000)throw Error('replay frame limit')
    if(tape.at(-1)?.[0]===m)tape.at(-1)[1]++
    else tape.push([m,1])
    scene.step(1/60,keys(m))
    s=scene.snapshot()
    const {last}=s.aftermath
    if(last?.frame===tick)events.push({...last,score:s.score})
  }
  function tap(m){frame(m);frame()}
  function select(i){
    if(s.selected!==i){
      const mod=config.engine==='deck'?3:4,d=(i-s.selected+mod)%mod
      for(let j=0;j<Math.min(d,mod-d);j++)tap(d<=mod/2?2:1)
      while(s.move&&s.status==='playing')frame()
    }
  }
  function act(i,mode=0){select(i);tap(mode|16)}
  function cell(i){
    const dx=i%s.cols-s.cursor%s.cols,dy=Math.floor(i/s.cols)-Math.floor(s.cursor/s.cols)
    for(let j=0;j<Math.abs(dx);j++)tap(dx<0?1:2)
    for(let j=0;j<Math.abs(dy);j++)tap(dy<0?4:8)
    tap(16)
  }
  function steer(x,y,stop){
    for(let i=0;i<290&&s.status==='playing';i++){
      if(stop())return
      const dx=x-s.x,dy=y-s.y
      frame((Math.abs(dx)<13?0:dx>0?2:1)|(Math.abs(dy)<13?0:dy>0?8:4))
    }
    if(s.status==='playing'&&!stop())throw Error('navigation '+[x,y,s.x,s.y])
  }
  function fetch(id){
    const p=s.sites[id]
    steer(p.x,p.y,()=>s.near===id&&Math.hypot(p.x-s.x,p.y-s.y)<=38)
    tap(16)
  }
  function dock(){
    steer(s.home.x,s.home.y,()=>s.atCamp&&Math.hypot(s.x-s.home.x,s.y-s.home.y)<23)
    while(s.cargo.length&&s.status==='playing')frame()
  }
  function expedition(){
    const route=over?[3,7]:save?[0,4,7,3,5]:[3,0,7,4,1]
    for(const id of route){
      if(s.status!=='playing')break
      fetch(id)
      if(s.aftermath.blocked)break
      dock()
    }
  }
  function workshop(){
    while(s.status==='playing'&&s.score<config.target){
      if(!s.goods){
        if(s.raw<1)act(0)
        if(!s.raw&&s.status==='playing')break
        act(1)
      }
      const high=over||(!save||s.level)&&s.order.budget===7&&s.aftermath.balance
      act(2,high?4:8)
      if(s.aftermath.blocked||s.status!=='playing')break
      if((over||save&&s.aftermath.balance===2)&&s.upgrade.available){
        act(3)
        if(s.aftermath.blocked)break
      }
    }
  }
  function deck(){
    for(let turn=0;turn<155&&s.status==='playing';turn++){
      const b=s.aftermath.balance
      if(s.phase==='draft'){
        const swap=save&&b===2
        const ranks=[2,1,0].map(suit=>s.offers.findIndex(o=>o.suit===suit&&(!swap||o.replace)))
        act(ranks.find(i=>i>=0)??0,swap?4:8)
        continue
      }
      // 比较留两格换牌与立即打出重牌。缺能量时可回收，不能选择休息槽。
      const pool=s.hand.map((c,i)=>({...c,i})).filter(c=>c.playable)
      const best=fn=>[...pool].sort((a,b)=>fn(b)-fn(a))[0]
      if(save&&b<2){
        act(best(c=>c.cost-s.energy>0?7:-c.light-c.gain).i,8)
        continue
      }
      const value=c=>{
        if(c.preview.recycle)return -3
        if(c.cost>=2&&!b&&!over)return -8
        if(c.cost>=2&&over)return 20
        if(c.gain&&s.energy<2)return 5+c.gain
        return c.preview.light+.55*c.preview.gain+.1*c.cost
      }
      const c=best(value)
      if(!save&&!b&&value(c)<2&&!over)act(best(v=>v===c?-2:-v.light).i,8)
      else if(save&&s.phase==='play'&&pool.some(v=>v.cost<2&&v.preview.light&&v.preview.light+s.light>=s.need)){
        act(pool.find(v=>v.cost<2&&v.preview.light&&v.preview.light+s.light>=s.need).i,4)
      }else act(c.i,4)
      if(s.aftermath.blocked)break
    }
  }
  function tactics(){
    const distance=(a,b)=>Math.abs(a%s.cols-b%s.cols)+Math.abs(Math.floor(a/s.cols)-Math.floor(b/s.cols))
    const seen=new Map()
    for(let t=0;t<95&&s.status==='playing';t++){
      const b=s.aftermath.balance
      const legal=s.legal.filter(k=>b||over||!s.buds.includes(k))
      const remaining=s.vinePath.length-s.shadow.length
      const value=k=>{
        const flower=s.buds.includes(k)
        const branch=s.shadow.indexOf(k)
        if(remaining<=2&&branch>0)return 2000-branch
        if(remaining===1&&k===s.intent)return 1200
        const d=Math.min(...s.buds.map(j=>distance(k,j)))
        const side=Math.floor(k/s.cols)*(save?1:-1)
        if(save&&!t)return flower?-1:40+side
        if(flower)return 900+side
        if(remaining===3&&branch>0&&s.intent!==s.home)return 280-branch
        return 300-40*d+side+3*s.buds.filter(j=>distance(k,j)===1).length
      }
      const prior=[s.land.slice().sort((a,b)=>a-b),s.shadow.length,b,s.buds].join('|')
      const rate=k=>value(k)-((seen.get(prior+';'+k)||0)*1000)
      const next=legal.sort((a,b)=>rate(b)-rate(a))[0]
      seen.set(prior+';'+next,1+(seen.get(prior+';'+next)||0))
      cell(next??s.waitCell)
      if(s.aftermath.blocked)break
    }
  }
  ;({expedition,workshop,deck,tactics})[config.engine]()
  return {style,tape,events,tick,state:s}
}
export function replay(build,config,tape){
  const scene=build(config)
  for(const [m,n] of tape)for(let i=0;i<n;i++)scene.step(1/60,keys(m))
  return scene.snapshot()
}
