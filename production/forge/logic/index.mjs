// 浮灯小径 · 所有格号从左上零开始，按行递增。状态推进只来自按键。
export function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='logic'||!['ink','alpine','neon','dusk'].includes(world)||
    !['weight','flow','snap'].includes(feel)||!['pulse','switch','sweep'].includes(pattern)||
    !['easy','normal','hard'].includes(difficulty)||!Number.isInteger(seed)||seed<1||seed>9999||
    ![3,5,7].includes(target))throw new TypeError('空间机关配置有误')
  const {sin,cos,PI,min,max,floor,abs,hypot}=Math,tau=2*PI
  const mix=(a,b,t)=>a+(b-a)*t,limit=t=>min(1,max(0,t))
  const push=pattern==='sweep',plate=pattern==='switch',ice=pattern==='pulse'
  const snowy=world==='alpine',city=world==='neon',sand=world==='dusk',ink=world==='ink'
  const level=difficulty==='easy'?0:difficulty==='hard'?2:1
  const [delay,rate,duration]={flow:[20,10,7],snap:[14,7,4],weight:[27,15,11]}[feel]
  const cols=9,rows=5,all=Array.from({length:rows*cols},(_,i)=>i)
  const col=i=>i%cols,row=i=>floor(i/cols),id=(x,y)=>x+y*cols
  const distance=(a,b)=>abs(col(a)-col(b))+abs(row(a)-row(b))
  const dirs=['left','right','up','down'],deltas=[-1,1,-cols,cols]
  const next=(i,d)=>i+d<0||i+d>=all.length||distance(i,i+d)!==1?-1:i+d
  const span=(a,b)=>col(a)===col(b)?Math.sign(b-a)*cols:row(a)===row(b)?Math.sign(b-a):0
  function random(k){
    let n=(Math.imul(seed,0x85ebca6b)^Math.imul(k,0x9e3779b1))>>>0
    return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}
  }
  function shuffle(list,r){
    const out=list.slice()
    for(let i=out.length-1;i>0;i--){
      const j=floor(r()*(i+1)),v=out[i]
      out[i]=out[j];out[j]=v
    }
    return out
  }
  function stop(i,d,solid,slide){
    let to=i
    for(;;){
      const j=next(to,d)
      if(j<0||solid.has(j))return to
      to=j
      if(!slide)return to
    }
  }
  function distances(start,solid,slide=false){
    const dist=all.map(()=>Infinity),queue=[start]
    dist[start]=0
    for(let n=0;n<queue.length;n++){
      const i=queue[n]
      for(const d of deltas){
        const j=stop(i,d,solid,slide)
        if(dist[j]!==Infinity)continue
        dist[j]=dist[i]+1
        queue.push(j)
      }
    }
    return dist
  }
  // 生成时只接受存在一套不借助撤销的直推顺序的布局。游玩时任意箱都可以交给任意空灯座。
  function estimate(home,blocks,goals,walls){
    const pending=blocks.map((box,i)=>({box,goal:goals[i]}))
    let at=home,total=0
    while(pending.length){
      const solid=new Set([...walls,...pending.map(a=>a.box)])
      const dist=distances(at,solid)
      let best=null,cost=Infinity
      for(const p of pending){
        const d=span(p.box,p.goal),behind=next(p.box,-d)
        if(behind<0||!Number.isFinite(dist[behind]))continue
        if(stop(p.box,d,solid,true)!==p.goal)continue
        const steps=dist[behind]+distance(p.box,p.goal)
        if(steps<cost){best=p;cost=steps}
      }
      if(!best)return Infinity
      total+=cost
      at=best.goal-span(best.box,best.goal)
      pending.splice(pending.indexOf(best),1)
    }
    return total
  }
  function garden(r,simple){
    const boxes=[],goals=[]
    const sign=r()<.5?1:-1
    const border=sign>0?[0,8]:[8,0]
    for(const x of border.slice(0,target===3?1:2)){
      const y=1+floor(3*r())
      boxes.push(id(x?7:1,y));goals.push(id(x,y))
    }
    const xs=shuffle([2,3,4,5,6],r).slice(0,target-boxes.length)
    for(let j=0;j<xs.length;j++){
      const y=j<2?((j===0)===(sign===1)?4:0):(r()<.5?0:4)
      const gap=simple?2:1+floor(3*r())
      goals.push(id(xs[j],y))
      boxes.push(id(xs[j],y?4-gap:gap))
    }
    const reserved=new Set([...boxes,...goals])
    for(let i=0;i<boxes.length;i++){
      const d=span(boxes[i],goals[i])
      for(let j=boxes[i]-d;j!==goals[i];j+=d)reserved.add(j)
    }
    const open=shuffle(all.filter(i=>!reserved.has(i)),r)
    const walls=simple?[]:open.slice(0,2+2*level)
    const home=shuffle(all.filter(i=>!walls.includes(i)&&!boxes.includes(i)&&!goals.includes(i)),r)[0]
    const cost=estimate(home,boxes,goals,walls)
    return Number.isFinite(cost)?{home,boxes,goals,walls,gates:[],cost}:null
  }
  function doors(r,simple){
    const gates=shuffle([id(4,1),id(4,3)],r),divider=[id(4,0),id(4,2),id(4,4)]
    const field=all.filter(i=>col(i)!==4),a=shuffle(field,r)
    const walls=divider.concat(simple?[]:a.splice(0,1+2*level))
    const home=a.shift(),goals=[]
    let at=home,cost=0
    for(let i=0;i<target;i++){
      const dist=distances(at,new Set([...walls,gates[i%2]]))
      const candidates=shuffle(a.filter(j=>!goals.includes(j)&&dist[j]>=2&&dist[j]<=9&&
        ((col(at)>4)===(col(j)>4))===(i===0)),r)
      if(!candidates.length)return null
      at=candidates[0];goals.push(at)
    }
    at=home
    // 未轮到的踏板封闭，开启一个会立即切换山谷中的两座桥。
    for(let i=0;i<target;i++){
      const solid=new Set([...walls,gates[i%2],...goals.slice(i+1)])
      const dist=distances(at,solid)[goals[i]]
      if(!Number.isFinite(dist))return null
      cost+=dist;at=goals[i]
    }
    return {home,goals,walls,gates,boxes:[],cost}
  }
  function glade(r,simple){
    const cells=shuffle(all,r),walls=simple?[10,15,20,23,31,34]:cells.slice(0,5+2*level)
    const solid=new Set(walls)
    const home=cells.find(i=>!solid.has(i)&&col(i)>0&&col(i)<8&&row(i)>0&&row(i)<4)
    const goals=[]
    let at=home,cost=0
    for(let k=0;k<target;k++){
      const dist=distances(at,solid,true)
      const available=all.filter(j=>!goals.includes(j)&&j!==home&&dist[j]>=1&&dist[j]<=4)
      const preferred=available.filter(j=>dist[j]>=min(3,level+1)&&dist[j]<=2+level)
      const pool=preferred.length?preferred:available
      if(!pool.length)return null
      at=pool[floor(r()*pool.length)]
      cost+=dist[at];goals.push(at)
    }
    return {home,walls,goals,boxes:[],gates:[],cost}
  }
  function generate(){
    const make=push?garden:plate?doors:glade
    const r=random(push?139:plate?677:349)
    for(let i=0;i<192;i++){
      const plan=make(r,i>=160)
      if(plan)return plan
    }
    throw Error('未生成可行的机关路径')
  }
  const board=generate()
  const {home,walls,goals,gates}=board,stones=new Set(walls)
  const allowance=(ice?[9,5,2]:push?[20,12,7]:[16,9,4])[level]
  const budget=board.cost+allowance
  // 从每个灯座反推空棋盘上能进来的位置，保留能让余箱与余座一一配对的推法。
  function reach(targetCell){
    const q=[targetCell],seen=new Set(q)
    for(let i=0;i<q.length;i++)for(const d of deltas){
      const box=next(q[i],d)
      if(box<0||stones.has(box)||seen.has(box))continue
      const behind=next(box,d)
      if(behind<0||stones.has(behind))continue
      seen.add(box);q.push(box)
    }
    return seen
  }
  const pull=push?goals.map(reach):[]
  function assign(boxes,lit){
    const used=new Map()
    function pair(box,seen){
      for(let i=0;i<goals.length;i++){
        if(lit.includes(goals[i])||seen.has(i)||!pull[i].has(box))continue
        seen.add(i)
        if(!used.has(i)||pair(used.get(i),seen)){used.set(i,box);return true}
      }
      return false
    }
    return boxes.every(box=>pair(box,new Set()))
  }


  // 箱子各自可达，不保证角色还能走到下一推的背面。只接受至少有一次可继续推进的站位。
  function canContinue(at,boxes,lit){
    if(!boxes.length)return true
    const solid=new Set([...walls,...boxes]),dist=distances(at,solid)
    for(const box of boxes)for(const d of deltas){
      const start=next(box,-d),dest=next(box,d)
      if(!Number.isFinite(dist[start])||dest<0||solid.has(dest))continue
      const delivered=goals.includes(dest)&&!lit.includes(dest)
      const other=boxes.filter(i=>i!==box)
      if(!delivered)other.push(dest)
      if(assign(other,delivered?[...lit,dest]:lit))return true
    }
    return false
  }
  // 每一段的终点固定。对开关和滑道做反向广搜，区分绕远与完全回不去。
  function incomingCosts(){
    if(push)return []
    const stages=[]
    for(let k=target-1;k>=0;k--){
      const solid=new Set([...walls,...(plate?[gates[k%2],...goals.slice(k+1)]:[])])
      const incoming=all.map(()=>[])
      for(const i of all)if(!solid.has(i))for(const d of deltas){
        const j=stop(i,d,solid,ice)
        if(j!==i)incoming[j].push(i)
      }
      const q=[goals[k]],cost=all.map(()=>Infinity)
      cost[goals[k]]=stages[k+1]?.[goals[k]]??0
      for(let i=0;i<q.length;i++)for(const prev of incoming[q[i]]){
        if(cost[prev]!==Infinity)continue
        cost[prev]=cost[q[i]]+1;q.push(prev)
      }
      stages[k]=cost
    }
    return stages
  }
  const costs=incomingCosts()
  let s
  function needed(){
    if(push)return null
    return s.lit.length===target?0:costs[s.lit.length][s.player]
  }
  function reset(){
    s={status:'playing',tick:0,time:0,player:home,boxes:board.boxes.slice(),lit:[],history:[],
       event:null,notice:'',lastTick:-100,held:0,key:'',action:0,facing:'down',motion:null,presses:0,rewinds:0}
  }
  reset()
  const gate=()=>plate?gates[s.lit.length%2]:-1
  function preview(key){
    const d=deltas[dirs.indexOf(key)],from=s.player
    const to=stop(from,d,stones,ice)
    const answer={key,from,to,tiles:distance(from,to),pushTo:null,activate:null,block:null}
    const deny=why=>({...answer,block:why})
    if(to===from)return deny('wall')
    if(plate){
      if(to===gate())return deny('gate')
      const number=goals.indexOf(to)
      if(number>s.lit.length)return deny('order')
    }
    if(push&&s.boxes.includes(to)){
      const dest=next(to,d)
      if(dest<0||stones.has(dest)||s.boxes.includes(dest))return deny('occupied')
      const delivered=goals.includes(dest)&&!s.lit.includes(dest)
      answer.pushTo=dest
      if(delivered)answer.activate=dest
      const left=s.boxes.filter(k=>k!==to)
      if(!delivered)left.push(dest)
      const lit=delivered?[...s.lit,dest]:s.lit
      if(!assign(left,lit))return deny('corner')
      if(!canContinue(to,left,lit))return deny('trapped')
    }
    if(!push&&to===goals[s.lit.length])answer.activate=to
    return answer
  }
  const messages={wall:'前面没路，换个方向。',gate:'桥关着，走青色桥。',order:'踏板有顺序，先踩金色数字。',
    occupied:'只能推一个，先绕到另一侧。',corner:'会卡死，已挡住。换个方向推。',trapped:'会堵住余箱，换一侧推。',undo:'已撤回，步数也还给你了。',empty:'还没走过，方向键移动。',reset:'本局已重来。'}
  function record(type,move){
    s.lastTick=s.tick
    s.notice=messages[type]||''
    s.event={type,tick:s.tick,turn:s.history.length,score:s.lit.length,remaining:budget-s.history.length,
      key:move?.key??null,from:move?.from??s.player,to:s.player,tiles:move?.tiles??0,
      pushed:move?.pushTo??null,activated:move?.activate??null,closed:gate()}
  }
  function undo(){
    const prev=s.history.pop()
    if(!prev){record('empty');return}
    const from=s.player
    s.player=prev.player;s.boxes=prev.boxes;s.lit=prev.lit;s.facing=prev.facing;s.rewinds++
    s.motion={from,to:s.player,at:s.tick,frames:duration,undo:true}
    record('undo',{from,tiles:distance(from,s.player)})
  }
  function move(key){
    const m=preview(key)
    s.presses++
    if(m.block){s.facing=key;record(m.block,{key});return}
    s.history.push({player:s.player,boxes:s.boxes.slice(),lit:s.lit.slice(),facing:s.facing})
    s.player=m.to;s.facing=key
    if(m.pushTo!=null){
      const index=s.boxes.indexOf(m.to)
      if(m.activate!=null)s.boxes.splice(index,1)
      else s.boxes[index]=m.pushTo
    }
    if(m.activate!=null){s.lit.push(m.activate);s.held=0}
    s.motion={...m,at:s.tick,frames:duration+(ice?min(6,m.tiles-1):0)}
    record(m.activate!=null?'light':m.pushTo!=null?'push':ice?'slide':'move',m)
    if(s.lit.length===target)s.status='won'
    else if(s.history.length===budget)s.status='lost'
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.time+=dt;s.tick++
    if(input.action){
      s.action++;s.key='';s.held=0
      if(s.action===1)undo()
      if(s.action===48){
        const {tick,time}=s
        reset();s.tick=tick;s.time=time;s.action=48;record('reset')
      }
      return
    }
    s.action=0
    const key=dirs.find((k,i)=>input[k]&&!input[dirs[i^1]])||''
    if(key&&key===s.key)s.held++
    else{s.held=0;s.key=key}
    if(key&&(s.held===0||s.held>=delay&&(s.held-delay)%(rate+(ice?5:0))===0))move(key)
  }
  function hint(){
    if(s.status==='lost')return '步数用完，点重来换条路。'
    if(s.status==='won')return '灯全亮了！'
    if(s.action>12&&s.action<48)return '继续按住，重开本局。'
    if(s.notice&&s.tick-s.lastTick<77)return s.notice
    if(needed()===Infinity)return '到不了金圈，轻按撤销。'
    if(!push&&needed()>budget-s.history.length)return '步数不够了，轻按撤销换路。'
    if(budget-s.history.length<=2)return '只剩 '+(budget-s.history.length)+' 步，按撤销可回退。'
    if(push)return '推蓝箱入金圈，卡住按撤销。'
    if(plate)return '先踩 '+(s.lit.length+1)+' 号，桥会交替开。'
    return '滑到头才停，停在金圈上。'
  }
  function snapshot(){
    const {tick,time,status,player,facing,presses,rewinds}=s
    const turn=s.history.length,score=s.lit.length
    return {status,score,target,hint:hint(),tick,time,pattern,turn,presses,rewinds,player,home,facing,
      cols,rows,budget,remaining:budget-turn,minimumRemaining:needed()===Infinity?-1:needed(),canUndo:turn>0&&status==='playing',resetHold:s.action,
      boxes:s.boxes.slice(),goals:goals.slice(),walls:walls.slice(),lit:s.lit.slice(),
      gates:gates.slice(),closed:gate(),current:push?null:goals[score]??null,
      previews:status==='playing'?dirs.map(preview):[],last:s.event?{...s.event}:null,
      motionFrames:s.motion&&status==='playing'?max(0,s.motion.at+s.motion.frames-tick):0,
      repeatDelay:delay,repeatEvery:rate+(ice?5:0)}
  }


  // 场景和棋盘底纹只绘制一次。棋子、桥面和角色均按格号投影。
  const X=i=>152+82*col(i),Y=i=>140+72*row(i)
  const dark='#112736',cream='#fff8d8',gold='#ffce44',fresh='#70ffc6',rose='#ff6653'
  const tint=city?'#73f9ff':sand?'#fee9aa':ink?'#e6f5d4':'#d8ffff'
  let c,bg
  function grad(x,y,u,v,...stops){
    const g=c.createLinearGradient(x,y,u,v)
    stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color))
    return g
  }
  const vert=(top,bottom,...stops)=>grad(0,top,0,bottom,...stops)
  function fill(a,b,w=1){
    if(a){c.fillStyle=a;c.fill()}
    if(b){c.strokeStyle=b;c.lineWidth=w;c.stroke()}
  }
  function rect(z,x,y,w,h){c.fillStyle=z;c.fillRect(x,y,w,h)}
  function box(z,x,y,w,h,r,edge=null,t=1){
    c.beginPath();c.roundRect(x,y,w,h,r);fill(z,edge,t)
  }
  function oval(z,x,y,w,h=w,angle=0,edge=null,t=1){
    c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);fill(z,edge,t)
  }
  function points(p){
    c.beginPath();c.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  }
  function line(z,w,...p){points(p);fill(null,z,w)}
  function poly(z,...p){points(p);c.closePath();fill(z)}
  function arc(z,w,x,y,r,a,b){
    c.beginPath();c.arc(x,y,r,a,b);fill(null,z,w)
  }
  function star(z,x,y,r){
    poly(z,x,y-r,x+r*.28,y-r*.27,x+r,y,x+r*.27,y+r*.26,
      x,y+r,x-r*.27,y+r*.25,x-r,y,x-r*.25,y-r*.27)
  }
  function text(str,x,y,size,color,width=460){
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
    c.font='bold '+size+'px "Microsoft YaHei UI",sans-serif'
    c.fillText(str,x,y,width)
  }
  function halo(z,x,y,r,alpha=.64){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,z);g.addColorStop(1,z+'00')
    c.save();c.globalAlpha*=alpha;rect(g,x-r,y-r,2*r,2*r);c.restore()
  }
  function fir(x,y,size){
    c.save();c.translate(x,y);c.scale(size,size)
    line('#234358',7,0,0,0,-54)
    for(let j=0;j<4;j++){
      const w=34-j*5,y=-13-j*17
      poly('#16455a',0,y-34,-w,y,-w*.48,y-2,-.76*w,y+3,0,y+9,w,y,w*.53,y-7,w*.74,y-5)
      poly('#337892',0,y-34,-w,y,0,y+6)
      poly('#ebfdff',0,y-36,-w*.92,y-3,-w*.43,y-8,-w*.53,y-3,0,y-6,w*.58,y-1,w*.4,y-10,w*.82,y-5)
    }
    c.restore()
  }
  function pine(x,y,size){
    c.save();c.translate(x,y);c.scale(size,size)
    line('#183639',10,0,0,-6,-32,6,-62,1,-84)
    for(let j=0;j<4;j++){
      const x=(j%2?1:-1)*(j===3?5:23),y=-36-j*16
      line('#173333',4,0,y+13,x,y)
      oval('#213d40',x,y,30,9)
      for(let k=0;k<9;k++)oval(k%3?'#23484a':'#47726a',x+cos(k*2.7)*22,y+sin(k*4)*6-5,10,5)
    }
    c.restore()
  }
  function palm(x,y,size){
    c.save();c.translate(x,y);c.scale(size,size)
    line('#704139',10,0,0,6,-30,-1,-75)
    for(let j=0;j<6;j++)line('#dd8c53',4,2+j%4,-11*j,6+j%4,-11*j-7)
    for(let j=0;j<10;j++){
      const a=j*tau/10,b=cos(a)*43,k=sin(a)*31-75
      poly(j%3?'#1a5a4f':'#61994b',0,-70,b*.58,k-14,b,k+12,b*.59,k-1,b*.43,k+1)
      line('#96b84f',1.6,0,-70,b*.58,k-10,b,k+9)
    }
    c.restore()
  }
  function tower(x,y,w,h,r){
    const neon=r()<.5?'#eb63df':'#60f7ff'
    rect(grad(x,y,x+w,y,'#283a74','#111938'),x,y,w,h)
    rect('#11152d',x+w*.68,y,w*.32,h)
    for(let i=6;i<h;i+=11)for(let k=5;k<w-2;k+=7){
      if(r()<.42)rect(r()<.7?neon:'#ffc47c',x+k,y+i,3,5)
    }
    line(neon,2.3,x+w*.52,y+h,x+w*.52,y+1,x,y+1)
    if(r()>.6){
      line('#18325e',4,x+10,y,x+10,y-23)
      oval('#ffe0d5',x+10,y-23,2.4)
      halo('#fc609e',x+10,y-23,13)
    }
  }
  function landscape(){
    const r=random(4207)
    const sky=city?['#111238','#903b9e','#132750','#060f29']:snowy?['#489ccc','#f8eed4','#75bed9','#165379']:
      sand?['#d35151','#ffdf83','#df704b','#813949']:['#afc5b6','#fff6dd','#ccd3b8','#537674']
    rect(vert(0,490,...sky),0,0,960,540)
    const x=city?560:ink?314:sand?445:650,y=city?54:ink?47:55
    halo(ink?'#ffb87d':'#ffee98',x,y,133,.7)
    oval(ink?'#df523b':city?'#ffc3af':'#fffbd5',x,y,city?51:sand?47:34)
    if(city){
      for(let i=0;i<9;i++)rect('#8f4193',x-51,y+3+5*i,102,2+i*.17)
      for(let j=0;j<200;j++)oval('#ffdcff',r()*960,r()*204,.2+r()*.89)
      for(let i=0;i<38;i++){
        const x=i*27,y=21+r()*104
        tower(x,y,25+r()*26,173,r)
      }
      for(let i=0;i<7;i++)for(const side of [0,1])tower(side?859+r()*34:-12+r()*40,139+i*61,43+r()*41,200,r)
      for(const d of [1,-1]){
        line('#54ffff',4,480+420*d,100,480+259*d,0)
        line('#fe48db',5,480+422*d,540,480+422*d,340,480+500*d,240)
      }
    }else{
      for(let k=0;k<3;k++){
        const tone=(ink?['#738c8668','#64817ca4','#325859']:snowy?['#669aca71','#488db8','#286388']:['#d4754a','#b35248','#833947'])[k]
        for(let i=-96;i<1100;i+=sand?122:75){
          const a=i+r()*70,b=9+k*42+r()*72,w=52+r()*70
          if(snowy){
            poly(tone,a-w,b+142,a-w*.36,b+48,a,b,a+w*.23,b+34,a+w,b+142)
            poly('#edf9ff',a-w*.43,b+59,a,b,a+w*.48,b+68,a+w*.16,b+41,a+w*.2,b+51,a,b+22,a-12,b+42,a-16,b+32)
            poly('#a0cbe4',a,b,a+w*.23,b+34,a+w*.44,b+61,a+w*.11,b+30)
          }else if(ink){
            const edges=[]
            for(let j=-10;j<=10;j++){
              const t=j/10
              edges.push(a+t*w,b+abs(t)**1.24*158+sin(j*1.5)*9+r()*7)
            }
            poly(tone,...edges)
            for(let j=0;j<17;j++){
              const u=r()*21-10
              line('#203f432a',r()*4,a+u,b+13+r()*18,a+u*5,b+66+r()*47)
            }
          }else{
            poly(tone,a-w,b+169,a-w*.56,b+67,a-w*.41,b,a+w*.19,b-3,a+w*.36,b+37,a+w*.51,b+52,a+w,b+169)
            poly('#ffb36284',a-w*.41,b,a+w*.19,b-3,a-w*.14,b+5,a-w*.56,b+67)
            for(let j=0;j<10;j++)line('#ffde8a42',r()*3,a-w*.4,b+7*j+12,a+w*.19,b+7*j+10)
          }
        }
      }
      for(let i=0;i<18;i++){
        const x=r()*960,y=r()*210
        oval('#fff6cf43',x,y,30+r()*128,1+r()*5)
      }
      for(let j=0;j<210;j++){
        const x=r()*960,y=212+r()*330
        line('#ffffff38',.8+r()*1.7,x,y,x+6+r()*42,y)
      }
      for(let j=0;j<4;j++)for(const side of [0,1]){
        const x=side?880+r()*70:13+r()*65,y=222+101*j+r()*35
        oval(ink?'#345d56':sand?'#a94540':'#327695',x,y+17,66,29)
        oval(ink?'#658574':sand?'#ed9860':'#f1ffff',x,y+5,65,20)
        ;(ink?pine:sand?palm:fir)(x,y,.75+r()*.81)
      }
      if(ink)for(let i=0;i<11500;i++)rect(i%3?'#15282315':'#fffaef52',r()*960,r()*540,.3+r()*2,r()*1.7)
    }
  }


  function slab(i,r){
    const x=X(i),y=Y(i),odd=(col(i)+row(i))%2
    const colors=city?['#374b86','#192f5c','#182343']:sand?['#e6ae70','#c88150','#714032']:
      ink?['#bac5a6','#859e87','#48655b']:['#b6e2ee','#7cc2cf','#34758b']
    const light=city?'#7ecffc7b':'#fff6cf82'
    box(colors[2],x-40,y-32,80,68,8)
    box(vert(y-34,y+33,colors[0],colors[1]),x-40,y-35,80,65,8)
    if(odd)box('#081e3d10',x-40,y-35,80,65,8)
    if(ice){
      box(city?'#21c6ff3a':'#b4f7ff66',x-39,y-34,78,64,8)
      poly('#e2ffff3a',x-38,y+15,x+8,y-34,x+29,y-34,x-27,y+28,x-38,y+28)
      line('#efffff4a',2,x-13,y+27,x+36,y-24)
    }
    line(light,2,x-38,y-23,x-38,y-28,x-32,y-33,x+30,y-33)
    line('#10253b38',2,x-33,y+27,x+27,y+27,x+37,y+20)
    for(let k=0;k<8;k++)oval(k%2?'#09373f22':'#fcfff532',x+r()*67-33,y+r()*48-24,r()*2+.7,.6+r())
    if(!ice&&r()<.24){
      line('#002c3c25',1.5,x+22,y+29,x+10,y+20,x+11,y+16,x+6,y+11)
      line(light,1,x+20,y+29,x+8,y+20,x+9,y+16)
    }
  }
  function pillar(i){
    const x=X(i),y=Y(i)
    const stone=city?'#132038':ink?'#20403f':sand?'#733943':'#255570'
    const top=city?'#4d5c8e':ink?'#577469':sand?'#b26045':'#488eae'
    oval('#111f334d',x+3,y+19,39,15)
    box(stone,x-35,y-26,70,53,9,dark,2.7)
    box(vert(y-36,y+8,top,stone),x-35,y-35,70,47,8,stone,2)
    line('#ffffff54',2,x-30,y-24,x-27,y-31,x+21,y-31)
    line('#ffffff21',3,x-27,y+17,x+22,y+17)
    if(snowy){
      for(const [a,h] of [[-16,25],[14,29],[1,42]]){
        const u=x+a
        poly('#66cdfe',u-11,y-5,u-9,y-h+11,u,y-h,u+9,y-h+11,u+12,y-6,u,y+2)
        poly('#e5ffff',u-9,y-h+11,u,y-h,u+1,y-3,u-11,y-5)
        poly('#358bca',u+1,y-3,u+9,y-h+11,u+12,y-6)
      }
      oval('#defaff',x-8,y+4,21,4)
    }else if(ink){
      poly('#17323a',x-21,y+1,x-17,y-16,x-9,y-24,x-1,y-34,x+16,y-23,x+22,y,x+4,y+4)
      poly('#849c8c',x-21,y+1,x-17,y-16,x-1,y-34,x+5,y-20,x-7,y-6)
      line('#f1ebc7',2,x-17,y-12,x-11,y-21,x-4,y-25)
      for(let k=0;k<7;k++)oval(k%2?'#91b36a':'#426352',x-17+6*k,y+sin(k)*4,7,4)
    }else if(sand){
      for(let k=0;k<3;k++){
        const u=25-k*6,v=y+6-k*10
        poly('#8d493a',x-u,v,x-u+4,v-12,x+u-4,v-12,x+u,v)
        poly('#f6b967',x-u,v,x-u+4,v-12,x+u-4,v-12,x-u+9,v-7)
      }
      poly('#ffcb75',x-12,y-23,x,y-38,x+11,y-23)
      poly('#a64b36',x,y-38,x+11,y-23,x+3,y-23)
    }else{
      box('#101739',x-24,y-27,48,32,6,'#c15ce6',2.5)
      for(let j=-1;j<=1;j++)line('#f988fb',4,x+j*11-3,y-3,x+j*11+3,y-20)
      line('#fcc4ff',2,x-23,y+21,x+7,y+21)
      halo('#f157ff',x,y-12,27,.31)
    }
  }
  function paintBoard(){
    landscape()
    box('#05152553',90,99,780,391,31)
    box(city?'#181531':sand?'#733c37':ink?'#284842':'#1d4a69',94,95,772,385,25,dark,3)
    box(vert(90,445,city?'#4562a2':sand?'#e4ae65':ink?'#899e7d':'#86d9ef',dark),94,89,772,381,22,tint,2)
    box(city?'#0a102d':sand?'#6f3c32':ink?'#2e504c':'#225670',105,99,750,370,14,dark,2)
    const r=random(3371)
    for(const i of all)slab(i,r)
    for(const i of walls)pillar(i)
    for(const x of [102,858])for(let j=0;j<6;j++){
      oval(dark,x,108+j*69,5)
      oval(tint,x-1,107+j*69,3.2)
    }
    for(let k=0;k<5;k++)for(const side of [0,1]){
      const x=side?873:87,y=130+73*k
      box(dark,x-7,y-19,14,45,7)
      box(tint,x-4,y-16,8,33,4)
      box(city?'#84fffc':sand?'#e94f36':'#339e9a',x-5,y-7,10,17,3)
    }
  }
  function background(){
    if(!bg){
      const surface=typeof OffscreenCanvas==='function'?new OffscreenCanvas(960,540):c.canvas?.ownerDocument?.createElement('canvas')
      if(!surface){paintBoard();return}
      surface.width=960;surface.height=540
      const canvas=c
      try{
        c=surface.getContext('2d');c.lineCap='round';c.lineJoin='round'
        paintBoard()
        bg=surface.transferToImageBitmap?.()||surface
      }finally{c=canvas}
    }
    c.drawImage(bg,0,0)
    for(let j=0;j<44;j++){
      const v=((j*89+s.time*(city?-32:17))%540+540)%540
      const x=(j*43+5)%960+8*sin(j+s.time)
      if(x>96&&x<864&&v>87&&v<483)continue
      if(city)line('#9ffefb99',1.5,x,v,x,v-8)
      else if(snowy)oval('#f2ffffdd',x,v,1+j%3)
      else oval(ink?'#bc493cc4':'#ffdc88',x,v,2,5,s.time+j*.5)
    }
  }
  function bridge(i){
    const x=X(i),y=Y(i),open=i!==gate()
    box('#0c2942',x-39,y-34,78,67,8)
    for(let j=0;j<6;j++){
      const a=x-36+j*12
      box(open?'#2a8278':'#653445',a,y-27,10,51,3)
    }
    for(const d of [-1,1]){
      const v=y+25*d
      line(open?fresh:'#ff9673',3,x-35,v,x+35,v)
      for(const b of [-1,1])oval(open?fresh:rose,x+31*b,v,4)
    }
    if(open){
      for(const d of [-1,1]){
        line(fresh,5,x+13*d,y-12,x+25*d,y,x+13*d,y+12)
        line(fresh,4,x,y,x+22*d,y)
      }
    }else{
      for(let j=-1;j<=1;j++)line('#421f32',7,x+17*j,y-22,x+17*j,y+22)
      for(const d of [-1,1]){
        line('#290b21',12,x-13,y-14*d,x+13,y+14*d)
        line(rose,7,x-13,y-14*d,x+13,y+14*d)
      }
    }
  }


  function beacon(i,k,lit){
    const x=X(i),y=Y(i)-1,isNext=push||k===s.lit.length
    const pulse=sin(4*s.time+k*.54)
    if(lit){
      halo(fresh,x,y,45,.67)
      oval('#143e41',x,y,29,25,0,fresh,3)
      for(let j=0;j<8;j++){
        const a=j*PI/4+s.time*.2
        oval('#30bca0',x+cos(a)*18,y+sin(a)*15,7.8,4.3,a)
      }
      line('#edffd7',6,x-10,y,x-1,y+8,x+12,y-9)
      return
    }
    if(ice&&!isNext){
      // 未激活的滑点只留下菱形印记，路过不触发。
      poly('#142e4b8a',x,y-14,x+16,y,x,y+14,x-16,y)
      poly('#e4efff',x,y-9,x+11,y,x,y+9,x-11,y)
      return
    }
    if(isNext){
      halo('#fff35b',x,y,51,.64+.19*pulse)
      oval('#78402a',x,y+4,31,27,0,dark,2.3)
      oval('#ffd03e',x,y,31,26,0,cream,3)
      oval(plate?'#ffdb53':'#78432e',x,y,24,20,0,'#dd791e',2)
      if(plate)text(String(k+1),x,y,35,dark)
      else{
        star('#ffca39',x,y,16+pulse*2)
        star(cream,x,y,9)
      }
      star(cream,x+21,y-21-pulse*2,6.8)
    }else{
      oval('#1a3447',x,y+4,27,24)
      oval('#466077',x,y,27,23,0,'#e6f1dd',2)
      text(String(k+1),x,y,30,'#ebf8ff')
    }
  }
  function cube(x,y){
    oval('#0c23375b',x+4,y+17,33,12)
    box('#144586',x-28,y-24,56,48,8,'#0d2240',3)
    box(vert(y-31,y+12,'#6bfaff','#1b7fea'),x-28,y-31,56,46,8,'#14355a',3)
    box('#2183d9',x-21,y-25,42,35,5,'#9dfaff',2.6)
    line('#cfedff',2,x-21,y-27,x+18,y-27)
    for(const d of [-1,1]){
      rect('#5ed4ff',x+d*19-3,y+15,6,7)
      for(const f of [-1,1])oval('#d6ffff',x+d*22,y-8+f*16,2)
    }
    poly('#0a4a8e',x,y-22,x+15,y-7,x,y+7,x-15,y-7)
    star('#cbfcff',x,y-8,12.5)
  }
  function fox(x,y,move,progress,won){
    const dir=s.facing==='left'?-1:s.facing==='right'?1:0
    const moving=progress<1
    const bob=(won?9:moving?sin(progress*PI)*6:sin(s.time*3)*1.4)
    c.save();c.translate(x,y)
    oval('#11253369',0,16,27,10)
    oval('#1026398a',0,16,17,5)
    c.translate(0,-bob)
    if(moving&&!ice)c.rotate(sin(PI*2*progress)*.059)
    const tail=dir||1
    // 围巾和蓬尾随行进方向偏摆。
    c.save();c.scale(tail,1)
    const flip=sin(s.time*6)*2
    oval('#ff7d35',-18,8,16,9,-.37,dark,2)
    oval('#fff0c9',-28,12,6,6,-.36)
    poly('#943335',-12,-8,-32,-6+flip,-37,3+flip,-15,2)
    poly('#fa4041',-12,-12,-29,-10+flip,-36,-3+flip,-13,-4)
    c.restore()
    for(const d of [-1,1]){
      const step=moving&&!ice?sin(progress*tau)*3.5*d:0
      oval('#443042',d*8,16+step,6,5,0,dark,1.7)
      if(ice)line('#efffff',3,d*8-6,21+step,d*8+8,19+step)
    }
    oval('#ff883b',0,2,16,14,0,dark,2.5)
    oval('#ffe9bd',0,4,9,10)
    for(const d of [-1,1]){
      const v=won?-9:(move?.pushTo!=null&&moving?-4:3)
      oval('#fff3c9',d*15,v,5,7,d*.21,dark,2)
    }
    box('#ed3c37',-18,-9,36,9,4,'#8d2133',1.6)
    oval('#ffd136',0,0,4,4,0,'#9c3f25',1.5)
    c.translate(1.6*dir,s.facing==='up'?-2:0)
    for(const d of [-1,1]){
      const ear=d*21
      const p=[d*6,-29,ear,-40,d*20,-18]
      poly('#fc9337',...p);line(dark,2.7,...p)
      poly('#af3638',d*11,-27,d*18,-35,d*18,-23)
    }
    oval(vert(-32,-2,'#ffb749','#f26b23'),0,-18,22,17,0,dark,2.4)
    oval('#fff1cc',-9,-12,12,8,.29)
    oval('#fff1cc',9,-12,12,8,-.29)
    oval('#fff1cc',0,-10,10,8)
    const blink=!moving&&s.time%4.6>4.43
    for(const d of [-1,1]){
      const a=d*9+dir*3,b=s.facing==='up'?-21:-16
      if(blink||won)line(dark,2.7,a-3,b,a,b-2,a+3,b)
      else{oval(dark,a,b,3.2,4.2);oval('#ffffee',a-1,b-1.4,1.1)}
      oval('#ff9773',d*14,-11,3.2,1.7)
    }
    oval('#3e2434',dir*4,s.facing==='up'?-15:-10,3.3,2.3)
    star(cream,dir,-26,5)
    c.restore()
  }


  function trail(){
    const start=s.player
    for(const k of dirs){
      const m=preview(k)
      if(m.block)continue
      const x=X(m.to),y=Y(m.to)-1
      const d=dirs.indexOf(k),a=[PI,0,-PI/2,PI/2][d]
      if(ice){
        for(let j=1;j<m.tiles*5;j++){
          const u=j/(m.tiles*5)
          const px=mix(X(start),x,u),py=mix(Y(start),y,u)
          oval(cream,px,py,3.1,3.1,0,dark,1.9)
        }
        oval(null,x,y,31,27,0,dark,5.3)
        oval(null,x,y,31,27,0,m.activate!=null?gold:'#a1fffb',3)
        c.save();c.translate(x,y);c.rotate(a)
        if(m.activate==null)for(const [color,w] of [[dark,10],['#c5fffc',5]])line(color,w,-5,-10,6,0,-5,10)
        c.restore()
      }else if(m.pushTo!=null){
        c.save();c.translate(X(start)+cos(a)*39,Y(start)+sin(a)*33);c.rotate(a)
        for(const [color,w] of [[dark,8],[gold,4]])line(color,w,-3,-7,4,0,-3,7)
        c.restore()
      }
    }
  }
  function shimmer(){
    const won=s.status==='won',age=s.tick-s.lastTick
    if(!won&&(!s.event||s.event.activated==null||age>42))return
    const a=won?.55:limit(age/42),x=X(s.event.activated),y=Y(s.event.activated)
    c.save();c.globalAlpha=won?1:sin(a*PI)
    for(let j=0;j<12;j++){
      const b=j*PI/6+a,r=24+a*(36+j%3*12)
      star(j%3?cream:gold,x+cos(b)*r,y+sin(b)*r-a*28,j%2?7:10)
    }
    if(won){
      const r=random(33)
      for(let j=0;j<100;j++){
        const a=r()*960,b=r()*540
        if(a>115&&a<845&&b>100&&b<465&&j%3)continue
        const z=[cream,gold,fresh,rose][j%4]
        if(j%5)line(z,5,a,b,a+sin(j)*7,b+cos(j)*9)
        else star(z,a,b,9)
      }
      for(const i of s.lit)star(cream,X(i)+24,Y(i)-25,10)
    }
    c.restore()
  }
  function legend(){
    const left=budget-s.history.length
    const warn=left<=3&&s.status!=='won'
    box('#0b2237f2',187,481,586,53,25,'#effcff88',1.6)
    const z=warn?'#ff8b70':gold
    oval(z,220,513,6,9,.5)
    for(let i=0;i<3;i++)oval(z,219+i*5,502+abs(i-1)*1.7,2.3)
    text('余 '+left+' 步',308,509,30,z,135)
    line('#a9c3bf88',2,391,494,391,522)
    if(s.action>=12&&s.action<48){
      box('#344e5b',424,513,299,7,3)
      box(fresh,424,513,299*(s.action/48),7,3)
      text('长按重来',569,499,24,cream)
    }else{
      arc(fresh,3.8,433,508,11,PI+.33,PI*2.8)
      poly(fresh,416,503,428,505,426,494)
      text('轻按撤销 · 长按重来',596,509,28,cream,288)
    }
  }
  function draw(ctx){
    c=ctx;c.save()
    try{
      c.beginPath();c.rect(0,0,960,540);c.clip()
      c.globalAlpha=1;c.lineJoin='round';c.lineCap='round'
      background()
      for(const i of gates)bridge(i)
      const m=s.motion
      const raw=m&&s.status==='playing'?limit((s.tick-m.at)/m.frames):1
      const u=feel==='snap'?1-(1-raw)**3:feel==='weight'?raw*raw*(3-2*raw):1-(1-raw)**2
      if(s.status==='won'){
        const p=s.lit.flatMap(i=>[X(i),Y(i)])
        line('#10364673',9,...p);line(fresh,4,...p)
      }
      for(let k=0;k<goals.length;k++){
        const i=goals[k]
        beacon(i,k,s.lit.includes(i))
      }
      if(ice&&raw===1&&s.status==='playing')trail()
      for(const i of s.boxes){
        if(i===m?.pushTo&&raw<1)continue
        cube(X(i),Y(i))
      }
      if(m?.pushTo!=null&&raw<1)cube(mix(X(m.to),X(m.pushTo),u),mix(Y(m.to),Y(m.pushTo),u))
      if(push&&raw===1&&s.status==='playing')trail()
      const x=raw===1?X(s.player):mix(X(m.from),X(m.to),u)
      const y=raw===1?Y(s.player):mix(Y(m.from),Y(m.to),u)
      if(raw<1){
        for(let j=0;j<5;j++){
          const d=limit(u-j*.067)
          oval(m.undo?'#7bffdcaa':'#fff3c599',mix(X(m.from),x,d)+cos(j)*7,
            mix(Y(m.from),y,d)+15+sin(j*3)*7,3+j%3)
        }
      }
      fox(x,y,m,raw,s.status==='won')
      if(raw===1&&s.lit.includes(s.player)){
        oval('#16564c',x+21,y+14,11,11,0,fresh,2)
        line(cream,3,x+16,y+13,x+20,y+17,x+26,y+10)
      }
      shimmer();legend()
    }finally{ctx.restore();c=null}
  }
  return {step,draw,snapshot,reset}
}
