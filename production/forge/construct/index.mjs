// 掌心礼岛 · 仅使用本局配置、固定步长和五个布尔输入。
export function createScene(config){
  const {engine,pattern,seed,feel,difficulty,target,world}=config||{}
  const tier=['easy','normal','hard'].indexOf(difficulty)
  const touch=['snap','flow','weight'].indexOf(feel)
  if(engine!=='construct'||tier<0||touch<0||!Number.isInteger(seed)||seed<1||seed>9999||
     ![3,5,7].includes(target)||!['sweep','switch','pulse'].includes(pattern)||
     !['alpine','dusk','ink','neon'].includes(world))throw new TypeError('礼岛配置不完整')
  const bridges=pattern==='sweep',garden=pattern==='switch',pond=pattern==='pulse'
  const cols=7,rows=5,N=cols*rows,home=14,first=15,all=Array.from({length:N},(_,i)=>i)
  const col=i=>i%cols,row=i=>Math.floor(i/cols),inside=i=>col(i)>0&&col(i)<6&&row(i)>0&&row(i)<4
  const near=all.map(i=>[i-1,i+1,i-cols,i+cols].filter(j=>j>=0&&j<N&&Math.abs(col(i)-col(j))<=1))
  const [repeatDelay,repeatGap,ease]=[[10,6,.75],[19,10,.36],[29,14,.18]][touch]
  const maxLives=4-tier,capacity=(bridges?5:garden?6:10)-tier
  const spot=i=>[76+100*col(i),88+81*row(i)]
  const {sin,cos,PI,min,max,abs,floor,round}=Math,TAU=2*PI
  const material=bridges?'桥板':garden?'草地':'堤石'
  const rotate=shape=>shape.map(([x,y])=>[-y||0,x])
  const pinShape=(pin,shape)=>shape.map(([dx,dy])=>{
    const x=col(pin)+dx,y=row(pin)+dy
    return x>=0&&x<cols&&y>=0&&y<rows?y*cols+x:-1
  })
  // The bow on the plan is the origin. Adjacent blades must form the
  // whole requested footprint. Disconnected islands are allowed to remain.
  const motifs=[
    [[0,0],[1,0],[0,1]],[[0,0],[1,0],[-1,0]],
    [[0,0],[1,0],[-1,0],[0,1]],[[0,0],[1,0],[0,1],[1,1]],
    [[0,0],[1,0],[2,0],[0,1]],[[0,0],[1,0],[0,1],[-1,1]],
    [[0,0],[1,0],[-1,0],[0,1],[0,-1]],
    [[0,0],[1,0],[2,0],[0,1],[0,2]],
    [[0,0],[-1,0],[1,0],[-1,1],[1,1]]
  ]
  const around=points=>[...new Set(points.flatMap(i=>near[i]))].filter(i=>!points.includes(i))
  function grow(start,allow){
    const list=[start],seen=new Set(list)
    for(const i of list)for(const v of near[i])if(!seen.has(v)&&allow(v)){
      seen.add(v);list.push(v)
    }
    return list
  }
  let s
  function design(){
    let rng=(Math.imul(seed,2654435761)^0xf1ea5eed)>>>0
    function choose(a){
      rng=(Math.imul(rng,1664525)+1013904223)>>>0
      return a[floor(rng/4294967296*a.length)]
    }
    // Keep an accessible landing to the right of the post house. All
    // permanent rocks also leave a connected field for the cursor.
    const rocks=[]
    for(let n=0;n<tier+2;n++){
      const options=all.filter(i=>i!==home&&i!==first&&!rocks.includes(i)&&
        grow(home,v=>v!==i&&!rocks.includes(v)).length===N-1-rocks.length)
      if(options.length)rocks.push(choose(options))
    }
    if(bridges){
      const stops=[home]
      for(let n=0;n<target;n++){
        const distances=Array(N).fill(Infinity),queue=stops.slice()
        for(const id of queue)distances[id]=0
        for(const id of queue)for(const j of near[id])if(!rocks.includes(j)&&distances[j]===Infinity){
          distances[j]=distances[id]+1;queue.push(j)
        }
        const sites=all.filter(i=>(col(i)+row(i))%2===0&&distances[i]>0&&distances[i]<=capacity+1)
        // Connected bipartite grid: every next even tile is two hops from
        // another even tile. Favour at least one long span when available.
        const far=sites.filter(i=>distances[i]>=4)
        stops.push(choose(far.length&&n%2===0?far:sites))
      }
      return {rocks,houses:stops.slice(1),orders:[]}
    }
    const orders=[]
    for(let n=0;n<target;n++){
      const previous=orders.at(-1)
      const zones=all.filter(i=>inside(i)&&!rocks.includes(i)&&i!==previous?.pin&&(n||i!==first))
      if(garden){
        const limit=n===0?[2,5,6][tier]:[6,8,9][tier]
        const options=[]
        for(let k=0;k<limit;k++)if(k!==previous?.motif){
          const sites=zones.filter(i=>{
            let a=motifs[k]
            for(let turn=0;turn<4;turn++,a=rotate(a)){
              if(pinShape(i,a).every(j=>j>=0&&!rocks.includes(j)))return true
            }
            return false
          })
          if(sites.length)options.push({k,sites})
        }
        const {k,sites}=choose(options)
        orders.push({pin:choose(sites),motif:k,shape:motifs[k]})
      }else{
        // Certify an enclosed connected basin of this size can fit. Do not
        // retain its perimeter or use it to steer the player.
        function fits(zone,quota){
          const rim=around(zone).filter(i=>!rocks.includes(i))
          if(zone.length===quota)return rim.length<=capacity
          return rim.some(i=>inside(i)&&fits([...zone,i],quota))
        }
        const quota=n===0?2+tier:choose([2,3,4].filter(q=>q!==previous.quota))
        const pins=zones.filter(i=>fits([i],quota))
        orders.push({pin:choose(pins),quota})
      }
    }
    return {rocks,houses:[],orders}
  }
  function stage(){
    const order=s.orders[s.score]
    s.pin=order?.pin??-1
    s.shape=order?.shape||[]
    s.quota=order?.quota??0
    if(s.built.delete(s.pin))s.refunds++
    check()
  }
  function check(){
    const {pin,built,rocks,houses,done}=s
    s.ready=[];s.connected=[];s.water=[];s.open=false
    if(bridges){
      const queue=[home,...done],prev=Array(N)
      for(const i of queue)prev[i]=-1
      for(const i of queue)for(const j of near[i]){
        if(prev[j]!==undefined)continue
        if(built.has(j)){prev[j]=i;queue.push(j)}
        else if(houses.includes(j)){
          s.ready.push(j);prev[j]=i
        }
      }
      s.connected=queue
    }else if(garden){
      s.connected=grow(pin,i=>built.has(i))
      if(s.connected.length===s.shape.length){
        let a=s.shape
        for(let k=0;k<4;k++,a=rotate(a)){
          if(pinShape(pin,a).every(i=>s.connected.includes(i))){s.ready.push(pin);break}
        }
      }
    }else{
      s.water=grow(pin,i=>!rocks.includes(i)&&!built.has(i))
      s.open=s.water.some(i=>!inside(i))
      if(!s.open&&s.water.length===s.quota)s.ready.push(pin)
    }
  }
  // Reserve a connected house, then stamp a real origin. An edit releases
  // the reservation: a parcel cannot follow a bridge that has been lifted.
  function reserve(id){
    s.pickup=id;s.departures={}
    if(id<0)return
    const fifo=[[id]],seen=new Set([id])
    for(const path of fifo)for(const j of near[path[0]]){
      if(seen.has(j))continue
      seen.add(j)
      if(j===home||s.done.includes(j))s.departures[j]=[j,...path]
      else if(s.built.has(j))fifo.push([j,...path])
    }
  }
  function reset(){
    s={...design(),status:'playing',score:0,tick:0,held:0,dir:0,hold:0,selected:first,
      lives:maxLives,armed:-1,built:new Set(),done:[],placed:0,removed:0,refunds:0,
      serial:0,event:'',message:'',age:999,lastCell:-1,route:[],travel:0,remaining:0,
      fx:[],ghostX:col(first),ghostY:row(first),last:null,pickup:-1,departures:{}}
    stage()
  }
  function type(i){
    if(s.rocks.includes(i))return 'rock'
    if(bridges&&i===home)return 'home'
    if(s.done.includes(i))return 'dock'
    if(i===s.pin||s.houses.includes(i))return 'goal'
    return s.built.has(i)?'built':'sea'
  }
  function goalHint(){
    if(bridges)return '用桥板把邮局和礼屋连起来'
    if(garden)return '照图拼草地，蝴蝶结对准花心'
    return '围住花，池水共'+s.quota+'格，花也算'
  }
  function problem(){
    if(bridges)return '桥还没连通'
    if(garden){
      const d=s.shape.length-s.connected.length
      return d>0?'还缺'+d+'格相连草地':d<0?'多连了'+(-d)+'格草地':'形状不合，试试旋转'
    }
    return s.open?'池水仍与外海相通':s.water.length>s.quota?'池子太大，往里填':'池子太小，往外扩'
  }
  function hint(){
    if(s.status==='won')return '礼物送达，小岛落成！'
    if(s.status==='lost')return '试送机会用完了，重开再试'
    if(s.remaining)return bridges?'礼物正沿桥送往小屋':'正在为小岛系上缎带'
    if(s.armed>=0)return '再按一次会扣心，移开可取消'
    if(s.age<55&&s.message)return s.message
    const kind=type(s.selected)
    if(s.pickup>=0)return '点亮起的码头，礼物沿桥出发'
    if(kind==='goal')return s.ready.includes(s.selected)?(bridges?'选这间礼屋，再点发光码头':'这里已就绪，确认送礼'):problem()
    if(s.ready.length)return bridges?'先选发光礼屋，再点亮码头':'点发光的蝴蝶结送礼'
    if(kind==='built')return '再点一次，拆回一块'+material
    if(s.built.size===capacity)return '材料用完，点已搭的格子拆回'
    return goalHint()
  }
  function event(name,id,message=''){
    s.serial++;s.event=name;s.message=message;s.lastCell=id;s.age=0
  }
  function burst(id,color,n=10){
    const [x,y]=spot(id)
    for(let k=0;k<n;k++){
      const a=k*2.4+s.serial,b=1.3+k%4*.38
      s.fx.push({x,y,vx:cos(a)*b,vy:sin(a)*b-2.5,t:0,color})
    }
    if(s.fx.length>70)s.fx.splice(0,s.fx.length-70)
  }
  function act(){
    const i=s.selected,kind=type(i)
    if(bridges&&s.pickup>=0){
      if(s.departures[i]){
        const path=s.departures[i]
        reserve(-1)
        s.route=path;s.remaining=s.travel=20+9*(path.length-1)
        event('send',i);return
      }
      if(i===s.pickup){reserve(-1);event('cancel',i,'已取消，可继续搭桥');return}
      reserve(-1)
    }
    if(kind==='goal'){
      if(!s.ready.includes(i)){
        if(s.armed===i){
          s.lives--;s.armed=-1
          event('miss',i,'试送失败，先改好再送')
          burst(i,'#ff8175')
          if(!s.lives)s.status='lost'
        }else{
          s.armed=i;event('warn',i,problem())
        }
        return
      }
      s.armed=-1
      if(bridges){reserve(i);event('reserve',i);return}
      s.route=[i]
      s.remaining=s.travel=32
      event('send',i)
      return
    }
    if(kind==='rock'||kind==='home'||kind==='dock'){
      event('fixed',i,kind==='rock'?(pond?'礁石也能挡水':'这里有礁石，换个位置'):'从这里也能向外搭桥')
      return
    }
    if(kind==='built'){
      s.built.delete(i);s.removed++
      burst(i,'#caf8ff',6);event('remove',i)
    }else{
      if(s.built.size>=capacity){event('empty',i,'材料不够，拆一块就能再搭');return}
      s.placed++;s.built.add(i)
      burst(i,'#fff4b0',6);event('place',i)
    }
    check()
  }
  function arrive(){
    const id=s.route.at(-1)
    if(bridges)s.done.push(id)
    s.last={id,route:[...s.route],tiles:[...s.built],area:s.water.length,quota:s.quota}
    s.score++;s.travel=0;s.route=[]
    burst(id,'#ffe671',23)
    if(s.score===target){
      s.status='won';s.ready=[]
      event('won',id)
    }else{
      stage()
      event('gift',id,bridges?'新码头落成，也能从这里出发':'新花心已到，旧材料可拆回')
    }
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.tick++;s.age++
    for(const p of s.fx){p.x+=p.vx;p.y+=p.vy;p.vy+=.17;p.t++}
    s.fx=s.fx.filter(p=>p.t<32)
    const bits=(input.left?1:0)|(input.right?2:0)|(input.up?4:0)|(input.down?8:0)|(input.action?16:0)
    const fresh=bits&~s.held;s.held=bits
    const x=Number(!!input.right)-Number(!!input.left),y=Number(!!input.down)-Number(!!input.up)
    const dir=(fresh&12&&y)?y*cols:x||y*cols
    s.hold=dir&&dir===s.dir?s.hold+1:0;s.dir=dir
    if(s.remaining>0){
      if(!--s.remaining)arrive()
    }else{
      if(dir&&((fresh&15)||s.hold>=repeatDelay&&(s.hold-repeatDelay)%repeatGap===0)){
        const dest=s.selected+dir
        if(near[s.selected].includes(dest)){
          s.selected=dest;s.armed=-1;s.message=''
        }
      }
      if(fresh&16)act()
    }
    s.ghostX+=(col(s.selected)-s.ghostX)*ease
    s.ghostY+=(row(s.selected)-s.ghostY)*ease
  }
  function snapshot(){
    const {tick,status,score,held,selected,lives,armed,pin,quota,open,placed,removed,refunds,event,serial,age,remaining,travel,lastCell}=s
    return {engine,world,pattern,seed,feel,difficulty,status,score,target,tick,held,selected,
      hint:hint(),cols,rows,lives,maxLives,armed,capacity,stock:capacity-s.built.size,
      material,placed,removed,refunds,event,serial,age,lastCell,repeatDelay,repeatGap,
      grid:all.map(type),built:[...s.built],rocks:[...s.rocks],houses:[...s.houses],
      home:bridges?home:-1,pickup:s.pickup,origins:Object.keys(s.departures).map(Number),docks:[...s.done],ready:[...s.ready],connected:[...s.connected],
      pin,shape:s.shape.map(a=>a.slice()),quota,water:[...s.water],openSea:open,
      remaining,travel,route:[...s.route],last:s.last&&{...s.last,route:[...s.last.route],tiles:[...s.last.tiles]},
      cursorX:s.ghostX,cursorY:s.ghostY}
  }
  reset()

  // Cut-paper seascapes and a shallow toy diorama. All interaction centres
  // use the same projection as the cursor, including the foreshortened rows.
  let c,backdrop
  const snow=world==='alpine',sand=world==='dusk',city=world==='neon',ink=world==='ink'
  const [skyA,skyB,deep,isle,foam,stone,pine,leaf,roof,lit]={
    alpine:['#5484bc','#fce5c6','#183e77','#298bc2','#acfff7','#7187ac','#275f7c','#7ec4ce','#db4b54','#f0ffff'],
    dusk:['#db685f','#ffdc88','#17415c','#148e9e','#95f6da','#b96643','#1a7066','#87bf61','#e65839','#fff0c0'],
    ink:['#5995a9','#ffedc6','#164858','#208b86','#bef7ca','#596b73','#176254','#97b95a','#345664','#fff4d0'],
    neon:['#241955','#cf629a','#141542','#36388b','#64dfe2','#504381','#185f8e','#3abcc0','#b03488','#fff2cb']
  }[world]
  const edge='#1a263f',cream='#fff5d8',gold='#ffbd39',aqua='#7ffff0',red='#eb4851',brown='#7d3f36'
  function grad(y,h,...colors){
    const a=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a
  }
  function fill(f,l,w){
    if(f){c.fillStyle=f;c.fill()}
    if(l){c.strokeStyle=l;c.lineWidth=w??2;c.stroke()}
  }
  function box(f,x,y,w,h,r=0,l=null,b=2){
    c.beginPath()
    if(r)c.roundRect(x,y,w,h,r)
    else c.rect(x,y,w,h)
    fill(f,l,b)
  }
  function oval(f,x,y,a,b=a,l=null,w=2,rot=0){
    c.beginPath();c.ellipse(x,y,a,b,rot,0,TAU);fill(f,l,w)
  }
  function line(l,w,...pts){
    c.beginPath();c.moveTo(pts[0],pts[1])
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
    fill(null,l,w)
  }
  function poly(f,...pts){
    c.beginPath();c.moveTo(pts[0],pts[1])
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
    c.closePath();fill(f)
  }
  function local(x,y,k,fn,angle=0){
    c.save();c.translate(x,y);c.scale(k,k);c.rotate(angle);fn();c.restore()
  }
  function word(v,x,y,h,col,width){
    c.font='900 '+h+'px "Microsoft YaHei UI","Microsoft YaHei",sans-serif'
    c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(String(v),x,y,width)
  }
  function star(x,y,k,color=cream){
    poly(color,x-k,y,x-.23*k,y-.23*k,x,y-1.4*k,x+.23*k,y-.23*k,x+k,y,x+.23*k,y+.23*k,x,y+1.4*k,x-.23*k,y+.23*k)
  }
  function pineTree(x,y,k){
    local(x,y,k,()=>{
      box(brown,-2,-23,5,24)
      for(let i=0;i<3;i++){
        const w=15-3*i,j=-4-9*i
        poly(pine,-w,j,0,j-21,w,j)
        poly(snow?'#fffdf3':leaf,-w,j,0,j-21,w*.4,j-6,-2,j-8)
      }
    })
  }
  function bow(x,y,k=1,color=red){
    local(x,y,k,()=>{
      for(let sign of [-1,1]){
        c.save();c.scale(sign,1)
        poly('#ac293e',0,2,10,4,17,18,10,16,7,22)
        oval(color,10,-3,12,9,'#8a2a36',2,-.42)
        oval('#ad2942',9,-1,7,4,null,0,-.35)
        oval('#fff2c9',14,-9,4,1.5,null,0,-.38)
        c.restore()
      }
      box(gold,-5,-6,10,13,4,'#953d38',2)
      oval('#fff1b9',-1,-3,2)
    })
  }
  function parcel(x,y,k){
    local(x,y,k,()=>{
      box('#ef9235',-23,-13,46,40,6,brown,3)
      box('#ffdc73',-26,-17,52,15,4,brown,3)
      box(red,-6,-16,12,42,2)
      line('#ff9180',2,-4,-10,-4,20)
      bow(0,-18,.9)
    })
  }
  function skyline(){
    box(grad(0,147,skyA,skyB),0,0,960,540)
    oval(city?'#ed96ff':'#fff0ad',619,50,40)
    if(snow){
      for(let j=0;j<11;j++){
        const x=j*98-9,y=4+(j*47)%39
        poly('#47699b',x-90,134,x,y,x+112,134)
        poly('#8cc7e1',x,y,x+112,134,x+6,128)
        poly('#fffbff',x-37,y+52,x,y,x+43,y+49,x+11,y+32,x+2,y+43,x-13,y+31)
      }
      for(let i=0;i<25;i++)pineTree(i*43,111+sin(i)*8,1.4)
      line(edge,3,0,11,199,32,433,20,622,-12)
      for(let x of [101,361]){
        line(edge,3,x,24,x,39);box(red,x-21,36,42,29,8,edge,2);box('#def8ff',x-16,40,32,13,3)
      }
    }else if(sand){
      for(let j=0;j<6;j++){
        const x=20+170*j,y=13+(j*31)%37
        poly('#ce6b43',x-44,110,x,y+27,x+9,y,x+66,y,x+79,y+39,x+128,110)
        poly('#97474a',x+42,y,x+66,y,x+79,y+39,x+128,110,x+49,110)
        for(let k=0;k<3;k++)line('#ffba6f',4,x+10-k*3,y+6+9*k,x+40,y+6+9*k)
      }
      for(let j=0;j<8;j++)oval(j%2?'#f4a04a':'#e78446',j*156,106+sin(j*2)*21,160,49)
      for(let j=0;j<5;j++){
        const x=j*36+450
        box('#81424a',x,42,10,78);box('#ffda90',x+2,44,5,66)
      }
      line('#75363c',7,449,37,603,37);line('#ffcf75',3,449,33,603,33)
    }else if(ink){
      for(let k=0;k<13;k++){
        const x=k*80,y=6+(k*37)%42
        oval(k%2?'#567d83':'#799d99',x,y+90,70,89)
        oval('#98b7a8',x-10,y+25,26,21)
        pineTree(x,y+12,.65)
      }
      for(let i=0;i<6;i++)oval('#fff1cd99',i*144+12,36+i%2*18,118,6)
      for(let j=0;j<3;j++){
        const w=25+j*8,y=21+j*22
        box('#aa4439',430-w/2,y,w,31);poly(edge,430-w-9,y-5,430-w*.45,y-2,430,y-17,430+w*.45,y-2,430+w+9,y-5,430+w-4,y+6,430-w+4,y+6)
        line('#efb151',3,430-w+1,y+5,430+w-1,y+5)
      }
    }else{
      for(let i=0;i<27;i++){
        const x=i*38,y=9+(i*23)%52
        box(i%2?'#343474':'#24204e',x,y,36,100,4)
        line(i%2?aqua:'#ff7ce3',3,x+4,y,x+31,y)
        for(let j=0;j<3;j++)for(let k=0;k<4;k++)if((j*3+k+i)%3)box(k%2?'#97a5ff':'#f9c790',x+5+7*k,y+9+j*13,4,7)
      }
      oval(null,285,72,62,62,'#fda9f5',4)
      for(let i=0;i<16;i++){
        const a=i*PI/8,x=285+62*cos(a),y=72+62*sin(a)
        line('#dd83c6',2,285,72,x,y);box(i%2?aqua:'#ffd87a',x-7,y-3,14,9,3)
      }
    }
    box(grad(86,454,isle,deep),0,86,960,454)
    for(let j=0;j<22;j++){
      const x=17+((j*263)%954),y=88+((j*93)%400)
      oval(foam+'3a',x,y,24+8*sin(j),2.5)
    }
    // Shallow, transparent pockets with a continuous waterline below.
    box('#0b21385c',16,52,720,421,35)
    box(grad(40,421,isle,deep),17,38,718,422,34,edge,5)
    c.save()
    box(null,20,41,712,415,31)
    c.clip()
    if(ink){
      // A winding branch of the river, its banks and paired carp.
      for(const [x,y,w,h] of [[16,80,257,91],[622,489,345,86],[15,389,95,131],[728,39,150,178]]){
        oval('#95c47d',x,y,w,h)
        oval('#397e65',x-4,y-7,w-9,h-6)
        oval('#17464a',x-9,y-9,w-19,h-12)
      }
      for(const [x,y,k] of [[336,170,1],[465,287,-1]]){
        local(x,y,1,()=>{
          c.scale(k,k)
          poly('#f5ddae',-17,8,-90,-24,-67,6,-85,27)
          oval('#ffdfa2',0,0,53,19)
          oval('#d26b37',30,-4,20,14);oval('#e49247',-14,7,18,10)
          oval('#4d5554',-27,-5,10,7)
          poly('#fff4c2',14,12,-21,43,-8,8)
          oval('#3e4644',42,-5,3)
        },-.32)
      }
      for(const [x,y,r] of [[74,143,41],[128,88,37],[176,132,20],[597,374,35],[534,418,27],[682,104,39],[361,397,19],[83,346,26]]){
        oval('#144d48',x,y+6,r,r*.69)
        oval('#6fb769',x,y,r,r*.69)
        poly('#265e52',x,y,x+r,y-8,x+r,y+11)
        for(const a of [1.1,2.4,3.4,4.5,5.4])line('#ace39a',2,x,y,x+.85*r*cos(a),y+r*.55*sin(a))
      }
    }else if(snow){
      // Broken floes arranged in a diagonal inlet.
      for(const [x,y,k] of [[78,71,1.3],[258,32,.65],[513,17,.74],[727,79,1.6],[659,215,.77],
        [501,175,.47],[109,270,.68],[31,433,1.78],[267,469,1.3],[419,368,.42],[728,421,1.43]]){
        local(x,y,k,()=>{
          poly('#428fc7',-98,13,-82,-52,0,-72,88,-23,70,47,-29,78)
          poly('#def7ff',-98,-1,-82,-62,0,-77,88,-37,70,33,-29,64)
          poly('#9cdce8',-98,-1,0,-77,-20,-6,-29,64)
          poly('#9dccea',-29,64,5,7,88,-37,70,33)
          line('#478bba',3,5,7,2,-17,11,-24,0,-77)
        },sin(x)*1.2)
      }
      for(let k=0;k<12;k++)poly('#90d8fd',k*75,41,k*75+11,73+k%3*7,k*75+26,41)
    }else if(sand){
      // Terraced sandstone around a turquoise oasis.
      for(const [x,y,r] of [[10,32,210],[258,4,121],[755,229,116],[701,410,232],[80,439,114],[509,31,69]]){
        for(const [k,tone] of [[1,'#74dec3'],[.86,'#ffe2a0'],[.76,'#e09457'],[.66,'#f8c975'],[.48,'#ce7641']])
          oval(tone,x,y,r*k,r*.7*k)
      }
      for(const [x,y,r] of [[104,105,1],[193,52,.65],[598,384,.9],[686,350,.75],[107,425,.8]]){
        local(x,y,r,()=>{
          for(let j=0;j<7;j++){
            const a=j*TAU/7+x
            local(0,0,1,()=>{
              poly('#194e45',0,0,24,-18,58,-16,78,0,48,-8,45,-3,33,-7,27,1)
              poly('#50a65d',0,0,24,-18,55,-16,24,-9)
            },a)
          }
        })
      }
    }else{
      // Port lights, reflections and raised train tracks.
      for(let j=0;j<17;j++){
        const x=24+j*43,y=448-45-65*(1+sin(j*2))
        box('#120d46',x,y,38,460-y,5)
        const color=j%2?'#fc7ac7':aqua
        line(color,4,x,y,x+37,y)
        for(let k=0;k<4;k++)for(let q=0;q<6;q++)if((q*7+j+k)%4)box(color,x+4+k*8,y+10+q*15,4,8,1)
        for(let k=0;k<9;k++)box(color+'88',x+8+4*sin(k),55+k*12+15*(j%3),27-k*2,5)
      }
      for(const d of [-1,1]){
        const y=188+d*10
        line('#120e4a',17,30,y,216,y,396,y+90,536,y+90,725,y-16)
        line(d===1?aqua:'#fa80e5',5,30,y,216,y,396,y+90,536,y+90,725,y-16)
      }
    }
    c.restore()
    box(null,20,41,712,415,31,city?'#76e7ff':snow?'#d2f8ff':'#fff4b9',4)
    for(const i of all){
      const [x,y]=spot(i)
      const rad=snow?9:city?6:sand?22:16
      box('#101e431f',x-48,y-38,96,79,rad)
      box(grad(y-37,81,isle+'60',deep+'77'),x-47,y-36,94,74,rad,foam+'bf',2)
      line(foam+'7d',2,x-29,y-31,x+4,y-31)
      if(snow){
        poly('#d8faff54',x-45,y-24,x-24,y-34,x+28,y-34,x-45,y+18)
        line('#cef7ff99',2,x+18,y+32,x+31,y+21,x+36,y+22,x+42,y+14)
      }else if(city){
        line('#d7c8ff',3,x-45,y-24,x-45,y-34,x-35,y-34)
        line('#63fff1',3,x+44,y+18,x+44,y+33,x+26,y+33)
      }else{
        const u=(i*17%39-16),v=i%2?13:-13
        line(foam+'98',2,x+u-14,y+v,x+u-6,y+v-2,x+u+2,y+v,x+u+9,y+v-1)
      }
      oval('#1026427a',x,y+1,4,3)
      oval('#c5fff6',x,y,2.6,2.1)
    }
  }
  function background(){
    if(!backdrop){
      let el
      if(typeof OffscreenCanvas==='function')el=new OffscreenCanvas(960,540)
      else if(c.canvas?.ownerDocument){el=c.canvas.ownerDocument.createElement('canvas');el.width=960;el.height=540}
      if(el){
        const old=c
        try{c=el.getContext('2d');c.lineJoin='round';c.lineCap='round';skyline();backdrop=el}
        finally{c=old}
      }
    }
    if(backdrop)c.drawImage(backdrop,0,0)
    else skyline()
    for(let i=0;i<9;i++){
      const t=s.tick*.035+i
      const j=(i*17+11)%35
      if(type(j)==='sea'){
        const [x,y]=spot(j)
        star(x+21*cos(i*4),y+13*sin(i),2.7+sin(t)*2.5,foam)
      }
    }
  }
  function terrain(ground,top,side){
    oval('#07183066',2,15,47,27)
    box(side,-43,-19,86,52,17,edge,3)
    for(let j=0;j<4;j++)box('#0000002b',j*17-31,14,6,16,3)
    box(top,-44,-31,88,52,17,edge,2.8)
    box(ground,-41,-28,82,43,14)
    line('#fffbd6a0',3,-25,-24,19,-24)
  }
  function rock(id){
    oval('#12203f99',0,13,40,17)
    oval(null,0,12,40,17,foam+'87',2)
    if(snow){pineTree(2,9,1.26);pineTree(17,13,.94)}
    if(sand){
      line('#155d46',11,9,4,9,-34);line('#19805e',8,-2,-24,-2,-15,21,-15,21,-28)
      oval('#ef5772',9,-40,5,4)
    }
    if(city){
      box('#323054',-16,-39,30,50,5,edge,3);box('#2660b4',14,-24,14,40,3,edge)
      for(let j=0;j<4;j++)line(j%2?aqua:'#ff7cde',4,-10,-33+j*9,9,-33+j*9)
    }
    for(const [x,y,k] of [[0,11,1.15],[-21,17,.59],[24,16,.55]]){
      local(x,y,(ink?1:.65)*k,()=>{
        poly(edge,-19,4,-23,-5,-11,-31,4,-37,15,-26,22,3,4,9)
        poly(stone,-17,2,-20,-5,-10,-29,4,-34,13,-24,19,1,4,6)
        poly('#ffffff50',-20,-5,-10,-29,4,-34,-4,-1)
        poly('#0e193652',4,-34,13,-24,19,1,-4,-1)
        poly(snow?'#f7ffff':sand?'#ffbc72':city?'#f477d6':leaf,-13,-21,-10,-29,4,-34,10,-27,3,-23,-5,-25)
      },sin(id)*.1)
    }
  }
  function wall(){
    terrain(snow?'#d7ecf1':sand?'#deb078':city?'#9587c6':'#93a796','#b1c6cd','#5b676f')
    for(let j=0;j<2;j++)for(const k of [-1,1]){
      const x=k*18,y=-16+j*19
      box(stone,x-17,y-9,34,19,5,edge,2)
      box(snow?'#daedff':sand?'#ffb36e':city?'#b4a0f0':'#bacbb8',x-16,y-8,32,13,4)
      line('#fffff580',2,x-12,y-5,x+3,y-5)
    }
  }
  function lawn(active){
    terrain(active?'#a5d85f':'#83b84b','#509451','#946246')
    for(let n=0;n<3;n++){
      const x=n*21-22,y=n%2?0:-9
      line(pine,3,x,y+8,x,y,x-5,y-3)
      oval(n===1?'#fff4de':'#ffbc4d',x+2,y-2,n===1?6:4)
      oval(red,x+3,y-2,2.4)
    }
  }
  function bridge(live,dir=false){
    const darker=live?'#9e542b':'#75443a',light=live?'#ffce75':'#bd9468'
    box(darker,-32,-26,64,57,9,edge,3)
    for(let k=0;k<4;k++){
      const y=k*13-26
      box(light,-31,y,62,12,3,brown,1.6)
      line('#ffefb080',1.8,-23,y+3,7,y+3)
      line('#7b3f2d66',1.6,-2,y+9,14,y+9)
    }
    for(const x of [-25,25])for(const y of [-21,20]){
      oval(brown,x,y,5);oval('#ffeaab',x,y-2,3)
    }
    if(live)star(0,0,7,'#fff5ab')
  }
  function links(){
    for(const i of s.built){
      const [x,y]=spot(i)
      for(const j of near[i]){
        if(s.built.has(j)&&i>j)continue
        if(type(j)==='sea'||type(j)==='rock'&&!pond||pond&&type(j)==='goal')continue
        const [u,v]=spot(j)
        line(edge,bridges?39:42,x,y+6,u,v+6)
        line(bridges?'#c48a4e':garden?'#8fbd4c':'#98a6a3',bridges?31:34,x,y,u,v)
        if(bridges){
          for(const d of [-1,1]){
            const dx=y===v?0:d*13,dy=u===x?0:d*13
            line('#ffdf8a',3,x+dx,y+dy,u+dx,v+dy)
          }
        }
      }
    }
  }

  function hut(depot,base){
    terrain(snow?'#e1f8ff':sand?'#ffd482':city?'#947cca':'#9acc68',lit,'#995847')
    box(cream,-24,-26,48,36,5,brown,3)
    box('#d89c5a',12,-24,12,33,2)
    box('#6c4541',-8,-10,16,22,7)
    box('#ffed8b',-20,-12,8,9,2,brown,2)
    poly(edge,-34,-19,0,-49,34,-19,30,-13,-31,-13)
    poly(depot?'#008c8b':city?'#ea57ab':red,-30,-19,0,-45,30,-19)
    poly(depot?'#87edb7':'#ff9961',-30,-19,0,-45,7,-39,-10,-19)
    line(snow?'#ffffff':gold,3,-29,-17,30,-17)
    if(depot){
      box('#fff0b9',-18,-36,36,22,5,edge,2)
      line(brown,2,-17,-34,0,-22,17,-34)
      if(base){
        line(edge,3,21,-22,21,-53)
        poly(red,21,-54,43,-49,34,-42,43,-37,21,-39)
      }else{
        oval('#048975',22,0,13,13,cream,2)
        line(cream,4,15,-1,20,5,29,-6)
      }
    }else bow(0,-29,.84)
    oval(leaf,-25,7,11,6,pine,2);oval(leaf,26,8,9,6,pine,2)
  }
  function bloom(){
    if(garden)terrain('#99d463','#438c51','#886042')
    else{
      oval(null,0,5,39,22,cream,2.5);oval(pine,0,2,34,20)
      oval(leaf,0,-2,33,18);poly(isle,1,0,28,7,30,15)
    }
    for(let j=0;j<6;j++){
      const a=j*TAU/6+s.tick*.007
      oval(j%2?'#ffe6ad':'#fffde2',16*cos(a),13*sin(a)-7,13,13,'#b47348',2)
    }
    bow(0,-10,.89)
  }
  function tile(id){
    const kind=type(id),[x,y]=spot(id)
    const pop=id===s.lastCell&&s.event==='place'&&s.age<14?sin(s.age*PI/14):0
    const ready=s.pickup>=0?!!s.departures[id]:s.ready.includes(id)
    const reserved=id===s.pickup
    if(pond&&(kind==='sea'||kind==='goal')&&s.water.includes(id)){
      if(!s.open){
        box('#47e4c3a8',x-45,y-34,90,70,13,aqua,3)
        if(kind==='sea')oval(null,x,y,17,9,cream,3)
      }else if(!inside(id)){
        const a=row(id)===0?-PI/2:row(id)===4?PI/2:col(id)===0?PI:0
        local(x,y,1,()=>{
          const p=5*sin(s.tick*.07)
          line('#c3f9ffbb',4,p-6,-8,p+3,0,p-6,8)
        },a)
      }
    }
    if(ready||reserved){
      box(ready?'#ffc42991':'#77fff3a0',x-46,y-36,92,73,15,ready?'#ffdf60':aqua,5)
    }
    local(x,y-pop*8,1+.05*pop,()=>{
      if(kind==='rock')rock(id)
      if(kind==='home'||kind==='dock')hut(true,id===home)
      if(kind==='goal')bridges?hut(false,false):bloom()
      if(kind==='built'){
        if(bridges)bridge(s.connected.includes(id))
        else if(garden)lawn(s.connected.includes(id))
        else wall()
      }
      if(ready){
        star(33,-26+5*sin(s.tick*.1),10,'#fff896')
        oval('#0a795c',29,15,14,14,'#fff7be',2.5)
        line('#fff',4,22,14,27,20,36,9)
      }
      if(reserved)parcel(19,-17,.69)
      if(s.armed===id){
        oval('#bc313d',29,15,15,15,cream,2.5)
        word('!',29,16,23,cream,16)
      }
    })
  }
  function cursor(){
    const [x,y]=spot(s.selected),blink=sin(s.tick*.085)
    const warn=s.armed===s.selected,col=warn?'#ff5d58':'#ffdb54'
    if(s.remaining)return
    if(abs(s.ghostX-s.selected%7)+abs(s.ghostY-row(s.selected))>.04){
      const a=76+100*s.ghostX,b=88+81*s.ghostY
      box(null,a-43,b-33,86,66,14,'#fff8bd88',4)
    }
    box(null,x-46,y-37,92,74,14,edge,7)
    box(null,x-46,y-37,92,74,14,col,4)
    for(let u of [-1,1])for(let v of [-1,1]){
      line(cream,5,x+u*28,y+v*37,x+u*39,y+v*37,x+u*46,y+v*30,x+u*46,y+v*23)
    }
    const a=y-38+blink*3
    poly(edge,x-15,a-8,x+15,a-8,x,a+8)
    poly(col,x-11,a-6,x+11,a-6,x,a+5)
    if(type(s.selected)==='sea'&&s.built.size<capacity){
      oval(edge,x,y,16);oval(col,x,y,13)
      line(edge,4,x-7,y,x+7,y);line(edge,4,x,y-7,x,y+7)
    }
  }
  function ribbons(){
    if(!s.remaining)return
    const t=1-s.remaining/s.travel,p=s.route,k=t*(p.length-1),j=floor(k),u=k-j
    const [x,y]=spot(p[j]),[a,b]=spot(p[min(j+1,p.length-1)])
    if(bridges){
      const points=p.flatMap(i=>spot(i))
      line('#fff1a1',5,...points)
      parcel(x+(a-x)*u,y+(b-y)*u-9-22*sin(u*PI),.87)
    }else{
      oval(null,x,y,26+16*t,26+10*t,'#ffe581',6)
      parcel(x,y-15*sin(PI*t),1+.23*sin(PI*t))
    }
  }
  function heart(x,y,k,color){
    local(x,y,k,()=>{
      c.beginPath();c.moveTo(0,14)
      c.bezierCurveTo(-31,-3,-12,-22,0,-10)
      c.bezierCurveTo(12,-22,31,-3,0,14)
      fill(color,'#863d43',2.5);oval('#ffffffa6',-7,-7,4,2.5)
    })
  }
  function courier(){
    const a=sin(s.tick*.055)
    local(844,83+a*2,.93,()=>{
      for(const d of [-1,1]){
        oval('#c75e37',d*47,-36,21,23,edge,4)
        oval('#ffe2ad',d*47,-36,12,14)
      }
      oval(grad(-51,88,'#ffd37c','#dc6e3e','#b34538'),0,1,65,52,edge,4)
      for(const d of [-1,1]){
        oval('#fff0cf',d*23,12,33,26)
        oval('#813f30',d*25,0,14,17,null,0,d*.3)
        const blink=s.tick%214>207
        oval(edge,d*23,-1,8,blink?1.5:10)
        if(!blink)oval('#fff',d*23-2,-5,3.4)
        oval('#fba478',d*41,15,9,4)
      }
      oval(cream,0,16,26,15)
      oval(edge,0,10,7,5)
      line(edge,3,-9,17,-5,20,0,16,5,20,9,17)
      if(ink){
        poly(edge,-58,-39,0,-65,58,-39,52,-31,-51,-31)
        poly(gold,-53,-38,0,-62,54,-38)
        line('#ffe8a3',4,-47,-36,47,-36)
      }else if(snow){
        oval('#cd4056',0,-47,32,17,brown,3)
        oval('#ffffff',0,-65,8,8,brown,2)
        box('#e0fff9',-37,-46,74,13,5,brown,3)
      }else if(sand){
        line('#7f4932',8,-39,-26,0,-39,39,-26)
        for(const d of [-1,1]){oval('#105964',d*15,-36,14,12,edge,5);oval('#b0ffff',d*15-3,-40,7,3)}
      }else local(-6,-42,1,()=>{
        box('#237374',-33,-10,66,22,12,edge,3)
        box('#113b49',-33,2,66,10,4,edge,2)
        box('#ffeaa3',-9,-6,18,12,3,brown,2);line(brown,1.5,-7,-5,0,0,7,-5)
      },-.08)
      box('#e53a41',-45,34,90,20,10,edge,3)
      box('#ff8053',-38,35,76,7,5)
    })
  }
  function placard(){
    box('#0922398c',742,111,205,352,32)
    box(grad(118,340,'#ffeab0','#b55b3b'),740,107,205,349,28,edge,4)
    box(grad(108,315,'#fffbdc','#ffe6b2'),746,111,193,337,24,brown,2)
    courier()
    for(const d of [-1,1])oval('#fff0c4',841+d*63,135,16,10,brown,3)
    const stock=capacity-s.built.size
    word(material+' '+stock+'/'+capacity,842,169,35,stock?edge:'#ae3442',175)
    const frame=bridges?'#16576d':garden?'#266449':'#17556c'
    box(frame,755,196,175,181,19,brown,3)
    box(null,759,200,167,173,15,'#ffffff44',2)
    if(garden){
      word('可旋转',842,221,30,'#fff4c6',154)
      const ax=s.shape.map(p=>p[0]),ay=s.shape.map(p=>p[1])
      const cx=(min(...ax)+max(...ax))*.5,cy=(min(...ay)+max(...ay))*.5
      const unit=38
      for(const [x,y] of s.shape){
        const u=842+(x-cx)*unit,v=304+(y-cy)*unit
        box('#457036',u-17,v-15,34,35,7)
        box('#bde570',u-17,v-18,34,33,7,cream,1.8)
        if(!x&&!y)bow(u,v-3,.67)
        else{oval('#fff2b2',u,v-1,6);oval('#f4a03a',u,v-2,3)}
      }
    }else if(bridges){
      word(s.pickup>=0?'点码头':'连礼屋',842,224,32,cream,156)
      local(842,284,.94,()=>{
        line('#ffdb7b',8,-42,12,39,12)
        local(-41,9,.69,()=>hut(true,true))
        local(41,9,.69,()=>hut(false,false))
        star(0,-6,6,'#fff9a7')
      })
      word('可送 '+s.ready.length,842,346,32,s.ready.length?aqua:cream,148)
    }else{
      word('花也算',842,222,31,cream,152)
      word('围 '+s.quota+' 格',842,272,38,'#ffe777',161)
      line('#9edbd4',2,773,301,911,301)
      word(s.open?'还通海':'池水 '+s.water.length,842,338,33,s.open?'#ffdbb0':aqua,154)
    }
    for(let i=0;i<maxLives;i++)heart(842+40*(i-(maxLives-1)/2),412,1.01,i<s.lives?red:'#bb967f')
  }
  function caption(){
    const full=s.built.size===capacity
    const fail=s.armed>=0||s.event==='miss'&&s.age<55
    let title
    if(s.status!=='playing'||s.remaining)title=hint()
    else if(s.armed>=0)title=problem()+' · 再按扣心'
    else if(s.age<55&&s.message)title=s.message
    else if(s.pickup>=0)title='点亮起的码头发货 · 再点礼屋取消'
    else if(s.ready.length)title=bridges?'选亮起的礼屋，再点码头':'已完成，点蝴蝶结送礼'
    else if(full)title='点已搭的格子，拆回材料'
    else if(bridges)title='横竖搭桥连礼屋 · 再点拆回'
    else if(garden)title='以蝴蝶结为中心照图拼 · 再点拆'
    else title='封住出海口 · 礁石也挡水 · 再点拆'
    box(fail?'#862c43':'#122841',22,473,916,58,25,fail?'#ffba80':'#ffdc92',3)
    star(55,501,10,gold);star(905,501,10,gold)
    word(title,480,502,34,cream,803)
  }
  function picture(){
    background()
    links()
    for(const i of all)tile(i)
    cursor();ribbons()
    for(const p of s.fx){
      c.globalAlpha=1-p.t/32
      star(p.x,p.y,3+3*sin(p.t*.3)**2,p.color)
    }
    c.globalAlpha=1
    placard();caption()
  }

  function draw(ctx){
    c=ctx;c.save()
    try{c.lineJoin="round";c.lineCap="round";picture()}finally{c.restore();c=null}
  }
  return {step,draw,snapshot,reset}
}
