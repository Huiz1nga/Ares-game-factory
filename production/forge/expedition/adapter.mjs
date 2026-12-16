// 直点只决定一个目的地。按键也要绕礁，等潮、选货和回船都由玩家决定。
// 此函数可独立用 toString 交给离线外壳，内部没有对其他导出的引用。
export function createGestures(config){
  const {engine,pattern,world,feel,target,difficulty,seed}=config||{}
  if(engine!=='expedition'||!['sweep','switch','pulse'].includes(pattern))return null
  const {abs,min,max,hypot,sin,cos,PI}=Math
  const d=(a,b)=>hypot(a.x-b.x,a.y-b.y)
  let task=null
  function valid(s){
    return s&&s.status==='playing'&&(!s.mode||s.mode==='playing')&&s.engine===engine&&s.pattern===pattern&&
      Object.entries({seed,feel,target,difficulty,world}).every(([k,v])=>v==null||s[k]===v)&&
      Number.isInteger(s.tick)&&s.tick>=0&&Number.isFinite(s.x)&&Number.isFinite(s.y)&&
      s.home&&s.bounds&&s.reefs?.length===2&&s.sites?.length===8&&s.vents?.length===2
  }
  function clear(){task=null}
  function pending(){return !!task}
  function free(a,b,rocks){
    const dx=b.x-a.x,dy=b.y-a.y
    for(const r of rocks){
      const t=max(0,min(1,((r.x-a.x)*dx+(r.y-a.y)*dy)/(dx*dx+dy*dy||1)))
      if(hypot(r.x-a.x-t*dx,r.y-a.y-t*dy)<r.r-.01)return false
    }
    return true
  }
  // 仅在点按时对当前两根可见礁柱求折线路径，无场景推演。
  function route(s,p){
    if(free(s,p,s.reefs))return [p]
    const q=[{x:s.x,y:s.y},p]
    for(const r of s.reefs)for(let i=0;i<8;i++){
      const a=i*PI/4
      q.push({x:r.x+(r.r+16)*cos(a),y:r.y+(r.r+16)*sin(a)})
    }
    const cost=q.map(()=>Infinity),done=new Set(),prev=[]
    cost[0]=0
    for(;;){
      let i=-1
      for(let j=0;j<q.length;j++)if(!done.has(j)&&cost[j]<(i<0?Infinity:cost[i]))i=j
      if(i<0)return []
      if(i===1)break
      done.add(i)
      for(let j=1;j<q.length;j++){
        const v=cost[i]+d(q[i],q[j])
        if(!done.has(j)&&v<cost[j]&&free(q[i],q[j],s.reefs)){prev[j]=i;cost[j]=v}
      }
    }
    const path=[]
    for(let i=1;i;i=prev[i])path.unshift(q[i])
    return path
  }
  function tap(x,y,s){
    clear()
    if(!valid(s)||!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>=960||y<64||y>466)return false
    const at={x,y},home=d(s.home,at)<=61||(y<145&&abs(x-480)<68)
    const node=s.sites.find(v=>v.state==='ready'&&d(v,at)<=47)
    const vent=s.vents.find(v=>!v.used&&d(v,at)<=44)
    const {left,right,top,bottom}=s.bounds
    const goal=home?s.home:node||vent||{x:max(left,min(right,x)),y:max(top,min(bottom,y))}
    if(!home&&!node&&!vent&&s.reefs.some(r=>d(r,goal)<=r.r))return false
    const path=route(s,goal)
    if(!path.length)return false
    task={goal,path,home,vent,node,at:s.tick,start:s.tick,rescues:s.rescues,round:s.round,release:s.held&16}
    return true
  }
  function step(s){
    const t=task
    if(!t)return null
    if(!valid(s)||s.tick!==t.at||s.tick-t.start>=540||s.rescues!==t.rescues||s.round!==t.round||
      t.node&&s.sites[t.node.id].state!=='ready'){
      clear();return null
    }
    t.at++
    if(t.release){t.release=false;return null}
    if(t.node&&s.near===t.node.id){clear();return {action:true}}
    if(t.home?s.atCamp:t.vent?s.vents.some(v=>v.used&&v.x===t.vent.x):!t.node&&d(s,t.goal)<15){clear();return null}
    const path=t.path
    while(path.length>1&&(d(s,path[0])<17||free(s,path[1],s.reefs)))path.shift()
    const p=path[0],k=(1-s.brake)/(60*s.brake)
    const dx=p.x-s.x-(s.vx-s.current)*k,dy=p.y-s.y-s.vy*k
    const dead=path.length>1?5:7
    return {left:dx< -dead,right:dx>dead,up:dy< -dead,down:dy>dead,action:false}
  }
  return {tap,step,pending,clear}
}

export function controlScheme(c){
  if(c?.engine!=='expedition'||!['sweep','switch','pulse'].includes(c.pattern))return null
  return ['采集','方向键游泳，靠近按空格。点贝游过去采，点灯船停靠卸货，点两侧气泡补氧',true]
}
export function firstStep(c){
  if(!controlScheme(c))return null
  return ({
    sweep:'先点一颗浅贝，点上方灯船等金环合拢。深贝值两珠，占两格。两侧气泡能补氧。',
    switch:'采一枚日贝和一枚月贝，在灯船停稳才算一对。氧少就先送一枚，船会帮你留着。',
    pulse:'先点亮着的贝，再点灯船停稳。开贝值两珠，闭贝只值一珠，还会耗氧。潮流会推着你走。'
  })[c.pattern]
}
export function decisionFor(c){
  if(!controlScheme(c))return null
  const [prompt,move,cost,alternative]=({
    sweep:['第一趟去浅滩，还是直下深湾？','先采一颗浅贝就回船，扩包后再下潜。','第一趟只赚一珠。','从两礁之间下潜，深贝一次带回两珠，耗氧多且占两格。'],
    switch:['第一枚要先寄存吗？','带一枚就回船，扩包、补氧，再去找另一色。','只有一色不计分，还要多跑一趟。','一趟带齐日月直接配对，先看好氧气和返程。'],
    pulse:['正好遇上闭贝，要等吗？','先点贝旁的水，等发亮再点贝，采到两珠。','停在水下也耗氧，还会随潮漂移。','氧够时可以直接撬闭贝，少拿一珠，还会额外耗氧。']
  })[c.pattern]
  return {prompt,move,cost,alternative}
}
export function makeDemo(c){
  if(!controlScheme(c))return null
  return {name:'看潜水员滑行',frames:90,guide:'按住右键游开，再松手。看潜水员离船多远。',
    keys:t=>t>=7&&t<57?{right:true}:{},
    metric:s=>'向右 '+Math.round(s.x-s.home.x)+' 像素'}
}
export function explainFeel(c){
  const i=['snap','flow','weight'].indexOf(c?.feel)
  if(i<0||!controlScheme(c))return null
  const pace={quick:'整局加速。',relaxed:'整局减速。',watch:'松手后减速。',think:'停下来可多想一会。',strike:'入库得分后短暂减速。'}
  return {label:['灵敏转向','平顺换向','惯性游动'][i],how:'按右键游开后松手。'+
    ['立即起步，松手很快停下。','速度逐渐升降。','转向要提前，松手还会往前滑。'][i],
    limit:'只比较空包浅水。带货后游速会降低。'+(pace[c.tempo]||'')}
}

// 测试用。只选当前能看到的贝，不读取未来、种子或场景内部状态。
// 可将此导出留在测试端，交互模块不会主动调用。
export function makeDriver(c,{readTide=true}={}){
  const nav=createGestures(c)
  if(!nav)throw new TypeError('需要潜湾归航配置')
  let last=-1,wait=0
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  return (s,tick)=>{
    if(!s||s.status!=='playing')return {}
    if(s.tick!==last+1||!s.tick){nav.clear();wait=0}
    last=s.tick
    if(nav.pending())return nav.step(s)||{}
    if(s.dock||wait-->0)return {}
    wait=8
    const possible=s.sites.filter(p=>p.state==='ready'&&p.mass+s.load<=s.capacity)
    let goal
    if(s.pattern==='switch'){
      const delta=s.stock.sun-s.stock.moon+s.cargo.reduce((v,p)=>v+(p.kind==='sun'?1:-1),0)
      if(!s.load||delta&&s.air>4.5){
        const match=possible.filter(p=>!delta||p.kind===(delta>0?'moon':'sun'))
        const cost=p=>dist(s,p)+dist(p,s.home)*.5
        goal=match.sort((a,b)=>cost(a)-cost(b))[0]
        if(s.load&&goal){
          // 给负重、深水和绕行留氧，太远就先单独寄存。
          const need=(dist(s,goal)+dist(goal,s.home)+40)*1.56/s.speed+.35
          if(dist(s,goal)>335||s.air<need)goal=null
        }
      }
    }else if(!s.load){
      const cost=p=>{
        if(s.pattern==='pulse'&&readTide){
          // 比较剩余潮窗与大致航程。只读当前的距离、水流和潮钟。
          const far=dist(s,p),crossing=(far-20)/s.speed+.2
          const bright=p.shut?crossing>s.window:crossing<=s.window
          return far+(bright?0:490)
        }
        return dist(s,p)/(p.shut?0.35:p.value)
      }
      goal=possible.sort((a,b)=>cost(a)-cost(b))[0]
    }
    goal=goal||s.home
    nav.tap(goal.x,goal.y,s)
    return nav.step(s)||{}
  }
}
