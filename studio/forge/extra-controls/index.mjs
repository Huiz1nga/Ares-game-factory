// 仅做画面点位到公开按键的翻译。一次点按最多发一次业务指令。
export function createGestures(config){
  const {engine,pattern,world,difficulty,target,seed,feel}=config||{}
  const dispatch=engine==='dispatch'
  const valid=(x,values)=>x==null||values.includes(x)
  const integer=Number.isSafeInteger
  const index=i=>integer(i)&&i>=0&&i<3
  const list=(a,n)=>Array.isArray(a)&&a.length===n
  if((!dispatch&&engine!=='deduce')||!['sweep','switch','pulse'].includes(pattern)||
    !valid(world,['ink','dusk','alpine','neon'])||!valid(feel,['snap','flow','weight'])||
    !valid(difficulty,['normal','easy','hard'])||!valid(target,[3,5,7])||
    (seed!=null&&(!integer(seed)||seed<1||seed>9999)))return null
  let job=null
  function clear(){job=null}
  function pending(){return !!job}

  function playable(s){
    if(!s||s.status!=='playing'||(s.mode!=null&&s.mode!=='playing')||
      s.pending||s.settling||s.confirming||s.animating||
      !integer(s.tick)||s.tick<0||!integer(s.held)||s.held<0||s.held>31||
      !index(s.selected)||s.pattern!==pattern||!integer(s.score)||s.score<0||
      ![3,5,7].includes(s.target)||s.score>=s.target||target!=null&&s.target!==target||
      world!=null&&s.world!==world||difficulty!=null&&s.difficulty!==difficulty||
      feel!=null&&s.feel!==feel||s.engine!=null&&engine!==s.engine||
      seed!=null&&s.seed!=null&&seed!==s.seed)return false
    if(!dispatch)return index(s.phase)&&s.settling===0&&integer(s.errors)&&
      integer(s.lives)&&s.lives>0&&list(s.options,3)&&s.options.every(o=>!!o?.town)&&
      list(s.proof,2)&&s.proof.every(p=>p===-1||index(p))&&!!s.clue&&list(s.notes,2)
    if(s.engine!==engine||!integer(s.serial)||!integer(s.move)||s.move<0||
      ![4,8,13].includes(s.travel)||s.move>s.travel||!index(s.available)||
      !list(s.lanes,3)||!list(s.crew,2)||s.remaining!=null&&!(s.remaining>1/60))return false
    return s.lanes.every((l,i)=>l?.id===i&&typeof l.ready==='boolean'&&index(l.assigned)&&index(l.workers))&&
      s.crew.every((p,i)=>p?.id===i&&integer(p.eta)&&p.eta>=0&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&
        (p.line===-1||index(p.line))&&p.mode===(p.line===-1?(p.eta?'return':'idle'):p.eta?'flight':'docked'))&&
      s.crew.filter(p=>p.mode==='idle').length===s.available
  }

  function hit(s,x,y){
    const {abs}=Math
    function box(cx,cy,w,h,r=0){
      const u=abs(x-cx),v=abs(y-cy)
      return u<=w&&v<=h&&(!r||u<=w-r||v<=h-r||(u-w+r)**2+(v-h+r)**2<=r*r)
    }
    if(dispatch){
      // 以牌面和屋身为目标，避开指针、地形、旗杆、底栏和航迹。
      for(let id=0;id<3;id++){
        const a=157+323*id,b=id===1?206:224
        // The dock and its nameplate form a single touch target. Do not leave
        // a narrow dead strip between the building and its sign on phones.
        if(!box(a,b+17,134,40,14)&&!box(a-6,b-48,72,53,10))continue
        if(!s.lanes[id].ready)return null
        if(s.available)return {id,key:'action'}
        // 没有闲艇时，先让玩家在岛上核对借调来源，只有点已选岛才改派。
        if(id!==s.selected)return {id,key:null}
        if(!index(s.transferFrom)||s.transferFrom===id||s.crew.some(p=>p.mode==='return'))return null
        return {id,key:'down'}
      }
      for(const p of s.crew){
        if(p.mode!=='docked'||!box(p.x,p.y,33,36,22))continue
        // 上键撤的是这一岛的一艘。还有艇在飞入时，上键会优先撤在途艇。
        if(s.lanes[p.line].incoming)return null
        return {id:p.line,key:'up'}
      }
      return null
    }

    // 三张票上下浮动 12 像素，只取全程可见的交集。任何一张都能提交，判定归原场景。
    for(let id=0;id<3;id++)if(box(170+310*id,430,136,82,17))return {id,key:'action'}
    // 笔记两行对准前两步。金箭头只向后换一步，不会盖章。
    for(let i=0;i<2;i++)if(box(480,132+i*69,198,28,10))
      return i===s.phase?null:{id:s.selected,key:(i-s.phase+3)%3===1?'down':'up'}
    if(box(731,286,24,23,10))return {id:s.selected,key:'down'}
    return null
  }

  // 只放过时间、行进动画和预期的换位。题面、人员归属、物资和改派来源改变就作废。
  function identity(s,task){
    const state=dispatch?[s.serial,s.stock,s.misses,s.available,s.dispatches,s.recalls,s.transfers,
      s.lanes.map(l=>[l.ready,l.due,l.need,l.assigned]),
      s.crew.map(p=>p.line),task.key==='down'?s.transferFrom:null]:
      [s.phase,s.proof,s.lives,s.errors,s.options,s.clue,s.notes]
    return JSON.stringify([s.pattern,s.target,s.score,s.seed,s.world,s.difficulty,s.feel,state])
  }
  function tap(x,y,s){
    clear()
    if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=960||y>=540||!playable(s))return false
    const task=hit(s,x,y)
    if(!task)return false
    job={...task,stamp:identity(s,task),tick:s.tick,selected:s.selected,age:0,
      held:s.held,move:s.move,release:true}
    return true
  }
  function step(s){
    const t=job
    if(!t)return null
    if(!playable(s)||t.age>=20||s.tick!==t.tick+Number(t.age>0)||
      s.selected!==t.selected||s.held!==t.held||dispatch&&s.move!==t.move||
      identity(s,t)!==t.stamp){
      clear()
      return null
    }
    t.tick=s.tick;t.age++;t.held=0
    if(dispatch)t.move=Math.max(0,t.move-1)
    if(t.release){t.release=false;return null}
    if(t.selected!==t.id){
      const right=(t.id-t.selected+3)%3===1
      t.selected=t.id
      t.held=right?2:1
      if(dispatch)t.move=s.travel
      if(!t.key)clear()
      else t.release=true
      return right?{right:true}:{left:true}
    }
    // 不往场景自己的缓存塞确认。未发出的指令可随时由新点按、键盘、暂停或重置取消。
    if(dispatch&&s.move)return null
    clear()
    if(dispatch&&t.key==='up'&&(!s.lanes[t.id].workers||s.lanes[t.id].incoming))return null
    return {[t.key]:true}
  }
  return {tap,step,clear,pending}
}
