// 仅供本地试片。原场景函数直接取自对应交付版本，未重写玩法。
const islandGames={construct:function createScene(config){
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
},
expedition:function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  const tier=['easy','normal','hard'].indexOf(difficulty),f=['snap','flow','weight'].indexOf(feel)
  const pairs=pattern==='switch',tide=pattern==='pulse',haul=pattern==='sweep'
  if(engine!=='expedition'||!['alpine','ink','neon','dusk'].includes(world)||tier<0||f<0||
    !(pairs||tide||haul)||!Number.isInteger(seed)||seed<1||seed>9999||![3,5,7].includes(target))
    throw new TypeError('潜湾归航配置有误')
  const {cos,sin,PI,hypot,min,max,abs,round,floor,ceil}=Math,tau=PI*2
  const clamp=(v,a,b)=>min(b,max(a,v)),dist=(a,b)=>hypot(a.x-b.x,a.y-b.y)
  function hash(n){
    let x=seed^Math.imul(n+1,0x9e3779b9)
    x=Math.imul(x^(x>>>16),0x7feb352d)
    x=Math.imul(x^(x>>>15),0x846ca68b)
    return ((x^(x>>>16))>>>0)/4294967296
  }
  const unloadFrames=48
  const home={x:480,y:148,r:56},bounds={left:32,right:928,top:143,bottom:438}
  const reach=49,response=[.36,.18,.085][f],speed=[212,194,181][f],brake=[.48,.24,.115][f]
  const tank=[8.6,7.3,6.4][tier],period=[255,215,179][tier],pry=[1.6,2,2.4][tier]
  const seconds=[19,15,11][tier]+target*(pairs?[12,10,8]:[9,7,6])[tier]
  const reefs=[-1,1].map((sign,i)=>({x:480+sign*176,y:297+round(15*hash(503+i)),r:65}))
  const swing=hash(501)>.5?1:-1
  function field(roundNo){
    const sites=[]
    const offset=roundNo*33
    const colors=[0,1].map(j=>hash(offset+12+j)<.5?0:1)
    for(const side of [-1,1]){
      for(const [i,[dx,y]] of [[183,193],[368,223],[310,404],[83,391]].entries()){
        const id=sites.length,deep=i>=2
        const flip=Number((i===1||i===2)?colors[1]:colors[0])^Number(side===1)^Number(deep)
        const kind=pairs?(flip?'sun':'moon'):tide?'shell':deep?'amber':'pearl'
        sites.push({id,side,kind,deep,x:480+side*(dx+round(hash(offset+id*2+15)*36-18)),
          y:y+round(hash(offset+id*2+16)*26-13),state:'ready'})
      }
    }
    return sites
  }
  let s
  function reset(){
    s={status:'playing',tick:0,score:0,held:0,x:home.x,y:home.y,vx:0,vy:0,face:1,
      air:tank,dock:0,spent:0,airUsed:0,atCamp:true,upgraded:false,sites:field(0),round:0,
      cargo:[],stock:{sun:0,moon:0},vents:[66,894].map(x=>({x,y:328,r:43,used:false})),
      rescues:0,saved:0,dropped:0,returns:0,bubbles:0,dives:0,collisions:0,touching:false,
      openPicks:0,pried:0,history:[],event:'ready',message:'',serial:0,last:-100,
      marker:null,trail:[],flash:0}
  }
  reset()
  const cap=()=>Number(s.upgraded)+(tide?1:2)
  const maxAir=()=>tank+(s.upgraded?1.6:0)
  const load=()=>s.cargo.reduce((n,a)=>n+a.mass,0)
  const left=()=>max(0,seconds-s.spent-s.tick/60)
  const open=()=>swing*(floor(s.tick/period)%2?-1:1)
  const windowLeft=()=>(period-s.tick%period)/60
  function item(p){
    const shut=tide&&p.side!==open()
    return {mass:haul&&p.deep?2:1,value:haul&&p.deep||tide&&!shut?2:1,cost:shut?pry:haul&&p.deep?.55:0,shut}
  }
  function nearest(){
    let best=null,r=reach
    for(const p of s.sites)if(p.state==='ready'){
      const d=dist(s,p)
      if(d<=r){best=p;r=d}
    }
    return best
  }
  function message(event,text,point=null){
    s.event=event;s.serial++;s.last=s.tick;s.message=text
    s.marker=point?{x:point.x,y:point.y}:null
  }
  function collect(){
    const p=nearest()
    if(!p){message('far',s.atCamp?'游到发光的贝边再采':'靠近贝壳，亮圈内按采集');return}
    const {mass,value,cost,shut}=item(p)
    if(load()+mass>cap()){message('full','背包放不下，回船卸货');return}
    s.air-=cost;s.airUsed+=cost
    if(tide){if(shut)s.pried++;else s.openPicks++}
    p.state='carried'
    s.cargo.push({id:p.id,kind:p.kind,mass,value,cost})
    const label=pairs?(p.kind==='sun'?'日':'月')+'贝':shut?'撬贝 −'+pry+' 秒氧':value+' 珠'
    message('pick',label+(load()===cap()?' · 回灯船':' · 可再采'),p)
  }
  function newDive(){
    s.atCamp=true;s.air=maxAir();s.vents.forEach(v=>v.used=false)
  }
  function deliver(){
    const first=!s.upgraded
    let points=0
    for(const c of s.cargo){
      s.sites[c.id].state='spent'
      if(pairs)s.stock[c.kind]++
      else points+=c.value
    }
    if(pairs){
      points=min(s.stock.sun,s.stock.moon)
      s.stock.sun-=points;s.stock.moon-=points
    }
    s.history.push({tick:s.tick,air:s.air,points,items:s.cargo.map(c=>c.kind)})
    s.dock=0;s.saved+=s.cargo.length;s.cargo=[];s.returns++;s.upgraded=true;s.flash=55
    s.score=min(target,s.score+points)
    const text=points?'入库 +'+points:'已寄存，去找'+(s.stock.sun?'月':'日')+'贝'
    if(s.score===target)s.status='won'
    else if(s.sites.every(p=>p.state==='spent'))s.sites=field(++s.round)
    newDive()
    message('bank',text+(first?' · 扩包增氧':''),home)
  }
  function rescue(){
    s.rescues++;s.spent+=4;s.dropped+=s.cargo.length
    for(const c of s.cargo)s.sites[c.id].state='ready'
    s.cargo=[];s.x=home.x;s.y=home.y;s.vx=s.vy=0;s.trail=[]
    newDive()
    message('rescue','缺氧救回 · 货落原处，扣 4 秒')
  }
  const rate=()=>1+.17*load()+.28*clamp((s.y-265)/137,0,1)
  const drift=()=>tide?open()*[25,38,50][tier]*clamp((s.y-207)/87,0,1):0
  function move(input){
    const x=Number(!!input.right)-Number(!!input.left),y=Number(!!input.down)-Number(!!input.up)
    const pace=speed/(1+load()*.085),factor=pace/max(1,hypot(x,y))
    s.vx+=(x*factor+drift()-s.vx)*(x?response:brake)
    s.vy+=(y*factor-s.vy)*(y?response:brake)
    if(x)s.face=x
    s.x+=s.vx/60;s.y+=s.vy/60
    let hit=false
    for(const p of reefs){
      const d=dist(s,p)
      if(d>=p.r)continue
      const nx=(s.x-p.x)/d,ny=(s.y-p.y)/d
      const inside=min(0,s.vx*nx+s.vy*ny)
      s.x=p.x+nx*p.r;s.y=p.y+ny*p.r;s.vx-=inside*nx;s.vy-=inside*ny
      hit=true
    }
    if(hit&&!s.touching)s.collisions++
    s.touching=hit
    const bx=clamp(s.x,bounds.left,bounds.right),by=clamp(s.y,bounds.top,bounds.bottom)
    if(bx!==s.x)s.vx=0
    if(by!==s.y)s.vy=0
    s.x=bx;s.y=by
    if(s.tick%4===0){
      s.trail.push({x:s.x,y:s.y})
      if(s.trail.length>11)s.trail.shift()
    }
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!(dt>0))return
    const held=(input.left?1:0)|(input.right?2:0)|(input.up?4:0)|(input.down?8:0)|(input.action?16:0)
    const tap=(held&16)&&!(s.held&16)
    s.held=held;s.tick++;if(s.flash)s.flash--
    move(input)
    if(dist(s,home)<=home.r){
      if(!s.atCamp){
        if(!s.cargo.length)message('refill','氧气已补满')
        newDive()
      }
      // 擦过锚圈能补氧。吊篮需连续停靠，离开仍带着原货。
      if(s.cargo.length&&++s.dock>=unloadFrames)deliver()
    }else{
      if(s.atCamp){s.atCamp=false;s.dives++;s.dock=0}
      const burn=rate()/60
      s.air-=burn;s.airUsed+=burn
      for(const v of s.vents)if(!v.used&&dist(s,v)<=v.r){
        v.used=true;s.air=min(maxAir(),s.air+3);s.bubbles++
        message('bubble','气泉补氧，回船后再生',v)
      }
      if(tap)collect()
      if(s.air<=0)rescue()
    }
    if(!left()&&s.status==='playing')s.status='lost'
  }
  const direction=()=>open()===1?'右':'左'
  function hint(){
    if(s.status==='won')return '收获已送达 · 共返船 '+s.returns+' 次'
    if(s.status==='lost')return '天黑收船 · 下次早点返航'
    if(s.dock)return '停在船边卸货 · 等金环合拢'
    if(!s.atCamp&&s.air<2.6)return '氧少！回灯船或找两侧气泉'
    if(s.tick-s.last<75)return s.message
    if(load()===cap())return '满包了，游回上方灯船'
    const p=nearest()
    if(p){
      const a=item(p)
      return load()+a.mass>cap()?'这颗要两格，先回船':a.shut?'等亮起，或耗 '+pry+' 秒氧撬开':'按采集，再游回上方灯船'
    }
    if(s.touching)return '绕过礁柱，走中间或两侧'
    if(pairs){
      const sun=s.stock.sun+s.cargo.filter(c=>c.kind==='sun').length
      const moon=s.stock.moon+s.cargo.filter(c=>c.kind==='moon').length
      return sun===moon?sun?'已配对，游回灯船':'采日和月，回灯船配一对':'去找'+(sun>moon?'月':'日')+'贝，可先回船寄存'
    }
    if(tide)return direction()+'边亮贝值两珠 · 采后回船'
    return s.cargo.length?'继续采或回船，别耗光氧气':'浅贝一珠，深贝两珠 · 采后回船'
  }
  function snapshot(){
    const p=nearest()
    return {engine,world,feel,pattern,difficulty,seed,target,status:s.status,score:s.score,hint:hint(),
      tick:s.tick,held:s.held,x:s.x,y:s.y,vx:s.vx,vy:s.vy,atCamp:s.atCamp,dock:s.dock,unloadFrames,home:{...home},reach,
      bounds:{...bounds},speed,response,brake,remaining:left(),seconds,air:s.air,maxAir:maxAir(),airRate:rate(),
      airUsed:s.airUsed,capacity:cap(),load:load(),upgraded:s.upgraded,stock:{...s.stock},current:drift(),
      openSide:tide?open():0,window:tide?windowLeft():0,period:tide?period/60:0,near:p?.id??-1,
      reefs:reefs.map(p=>({...p})),vents:s.vents.map(p=>({...p})),cargo:s.cargo.map(a=>({...a})),
      sites:s.sites.map(p=>({...p,...item(p)})),round:s.round,dives:s.dives,returns:s.returns,
      rescues:s.rescues,penalty:s.spent,bubbles:s.bubbles,collisions:s.collisions,saved:s.saved,
      dropped:s.dropped,openPicks:s.openPicks,pried:s.pried,event:s.event,serial:s.serial,message:s.message,
      history:s.history.map(a=>({...a,items:[...a.items]}))}
  }
  return {step,draw,snapshot,reset}

  function draw(ctx){
    const c=ctx,t=s.tick/60,ink=world==='ink',city=world==='neon',sand=world==='dusk',ice=world==='alpine'
    const stops=ice?['#678acf','#fff5ea','#54d7e2','#216999','#12305e','#b6f6ff','#507ea6']:
      city?['#190f52','#ff789c','#3875b0','#222168','#100d38','#ff69ab','#674794']:
      ink?['#79aca4','#fff4c9','#49bfb5','#176170','#0a3348','#c1eb9a','#488678']:
      ['#ee6465','#ffe89a','#21c4cd','#156088','#132c50','#fcb876','#b46451']
    const [sky,sun,sea,mid,deep,top,stone]=stops
    function blend(x,y,b,h,...colors){
      const g=c.createLinearGradient(x,y,b,h)
      colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
    }
    const rect=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)}
    function box(x,y,w,h,r,k){c.fillStyle=k;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
    function oval(x,y,w,h,k,a=0,border=null,n=1){
      c.fillStyle=k;c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fill()
      if(border){c.strokeStyle=border;c.lineWidth=n;c.stroke()}
    }
    function glow(x,y,r,k){
      const g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,k);g.addColorStop(1,k.slice(0,7)+'00')
      rect(x-r,y-r,r*2,r*2,g)
    }
    function path(k,pts,width=0){
      c.beginPath();c.moveTo(pts[0],pts[1])
      for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
      if(width){c.strokeStyle=k;c.lineWidth=width;c.stroke()}
      else{c.closePath();c.fillStyle=k;c.fill()}
    }
    function txt(x,y,str,size,color='#ffffff',align='center'){
      c.fillStyle=color;c.textAlign=align;c.textBaseline='middle'
      c.font='800 '+size+'px "Microsoft YaHei",system-ui,sans-serif'
      c.fillText(str,x,y)
    }
    function place(x,y,a=0,z=1){c.save();c.translate(x,y);c.rotate(a);c.scale(z,z)}
    function arc(x,y,r,k,width,end=1){
      c.beginPath();c.arc(x,y,r,-PI/2,tau*end-PI/2);c.strokeStyle=k;c.lineWidth=width;c.stroke()
    }
    function sprig(x,y,h,k){
      path(k,[x,y,x+1,y-h],h*.07)
      for(let i=0;i<4;i++){
        const a=y-h+i*h*.175,w=h*(.12+i*.043)
        path(k,[x,a,x-w,a+h*.39,x,a+h*.32,x+w,a+h*.39])
      }
    }
    c.save();c.lineCap='round';c.lineJoin='round'
    rect(0,0,960,125,blend(0,0,0,120,sky,sun))
    const light=ink?210:ice?592:city?318:298
    glow(light,60,108,'#fffbc69a');oval(light,60,35,35,ink?'#f47955':'#fff6bd')
    if(city||ice)for(let i=0;i<33;i++)oval(960*hash(810+i),hash(851+i)*86,1,1,'#ffffff99')
    if(ice){
      for(const a of [0,26]){
        const k=a?'#5180a9':'#95b3d0'
        for(let i=0;i<8;i++){
          const x=i*148-23+a*3,h=35+hash(i+617+a)*(a?48:76),y=123-h
          path(k,[x-117,122,x-60,y+h*.56,x,y,x+88,122])
          path('#e2fbff',[x-64,y+h*.59,x,y,x+86,122,x+12,y+h*.37,x+4,y+h*.56,x-12,y+h*.35])
          path('#ffffff',[x,y,x+4,y+h*.56,x-12,y+h*.35,x-36,y+h*.41])
        }
      }
      for(let i=0;i<47;i++)sprig(i*22-3,122,10+hash(937+i)*36,'#254570')
    }else if(ink){
      for(const a of [0,1]){
        for(let i=0;i<11;i++){
          const x=110*i+43*a,h=(30+hash(640+i+16*a)*79)*(a?.7:1)
          const k=blend(0,120-h,0,121,a?'#316763':'#64918a','#ccdfbe')
          c.fillStyle=k;c.beginPath();c.moveTo(x-80,122)
          c.bezierCurveTo(x-15,118,x-45,121-h,x-5,121-h)
          c.bezierCurveTo(x+28,121-h,x+30,119,x+80,122);c.fill()
          for(let j=0;j<4;j++)oval(x-4+j*4,120-h-j%2*4,7,3,'#3158568a')
        }
      }
      for(const x of [120,730]){
        path('#274947',[x-58,125,x-12,95,x+23,104,x+57,124])
        for(let i=0;i<3;i++){
          const y=64+13*i,w=15+i*5
          rect(x-w/2,y,w,18,'#1a484f')
          path('#153e46',[x,y-9,x+w*.75,y,x+w,y-2,x+w*.75,y+4,x-w*.76,y+4,x-w,y-2,x-w*.76,y])
          rect(x-3,y+5,6,5,'#ffd67f')
        }
      }
      for(let i=0;i<3;i++)path('#305661',[284+i*24,51+i%2*11,291+i*24,54+i%2*11,299+i*24,49+i%2*11],1.8)
    }else if(sand){
      for(let i=0;i<6;i++){
        const x=183*i+48,h=28+65*hash(i+703)
        path('#c86854',[x-100,123,x-37,105,x-27,117-h,x+29,117-h,x+36,104,x+88,123])
        path('#974060',[x-37,105,x-27,117-h,x-3,117-h,x-5,107,x+18,123,x-57,123])
        rect(x-31,117-h,64,6,'#f5935a')
      }
      for(let i=0;i<5;i++)oval(243*i,125,164,29,i%2?'#ffb75a':'#e98642',i%2?.06:-.08)
      for(const x of [94,668,718]){
        path('#702849',[x,127,x,96,x+5,74],5)
        for(let i=-2;i<3;i++)oval(x+6+i*9,75+abs(i)*4,16,4,'#702849',i*.26)
      }
    }else{
      for(let i=0;i<35;i++){
        const x=31*i,h=21+hash(i+900)*83,y=120-h
        rect(x,y,32,h+4,i%2?'#672968':'#352b67')
        if(i%4===0)rect(x+12,y-18,3,22,'#281747')
        const neon=i%3?'#ffc8a5':'#67fadb'
        rect(x+5,y+3,23,3,neon)
        for(let j=0;j<6&&j*12<h-20;j++)rect(x+5,y+12+j*12,13,3,'#fd8ab5')
      }
      rect(0,92,960,10,'#21164c')
      rect(0,92,960,2,'#84fcfd')
      for(let i=0;i<12;i++)rect(i*88,98,8,25,'#191a48')
      const train=(t*90+90)%1300-100
      for(let i=0;i<4;i++){box(train+54*i,79,52,12,4,'#271951');rect(train+54*i+4,82,43,4,'#ffc669')}
    }
    rect(0,118,960,422,blend(0,118,0,468,sea,mid,deep))
    for(let i=0;i<11;i++){
      const x=93*i+sin(i+t*.4)*10
      path(i%2?'#b5fbff0d':'#e3ffff14',[x,120,x+hash(40+i)*59+15,120,x-74,469,x-151,469])
    }
    for(let i=0;i<78;i++){
      const x=hash(84+i)*955,y=118+hash(170+i)*35
      rect(x+sin(i+t*1.8)*7,y,11+29*hash(243+i),2,'#d5fcff65')
    }
    rect(0,116,960,4,'#cdfff7')
    // 水下剪影和前景分层，礁柱的亮边对应真实障碍。
    for(let i=0;i<14;i++){
      const x=i*78,y=268+hash(250+i)*169
      if(city){
        rect(x,y,60,470-y,'#120f4580')
        for(let j=0;j<7;j++)rect(x+9,y+13*j+7,33,4,'#ad84ff40')
      }else path('#082c4d46',[x-75,470,x-34,y+40,x,y,x+24,y+11,x+88,470])
    }
    for(let i=0;i<32;i++){
      const x=(hash(750+i)*1040+t*(i%2?24:12))%1040-40,y=171+264*hash(350+i)+7*cos(t+i)
      const a=i%5===0?1.2:.75
      oval(x,y,9*a,4*a,'#04254872')
      path('#04254872',[x-6*a,y,x-14*a,y-5*a,x-13*a,y+5*a])
    }
    for(let i=0;i<80;i++){
      const x=hash(367+i)*950+6*sin(t+i),y=469-(t*12+hash(480+i)*350)%350
      oval(x,y,1.5,1.5,'#f0fffaaa')
    }
    if(tide){
      const dir=open()
      for(let i=0;i<10;i++){
        const x=(i*113+dir*t*75+12000)%1120-80,y=265+(i%3)*40+sin(t*2+i)*6
        path('#c7fff389',[x-25*dir,y,x+9*dir,y],3)
        path('#c7fff3ab',[x,y-8,x+10*dir,y,x,y+8],3)
      }
    }

    function coral(x,y,z,k){
      place(x,y,0,z)
      path(k,[-1,1,-4,-15,2,-23,2,-43],5)
      path(k,[0,-24,-13,-31,-15,-43],4)
      path(k,[-4,-13,11,-23,12,-35],4)
      path(k,[10,-23,22,-27,22,-36],4)
      for(const [a,b] of [[2,-43],[-15,-43],[12,-35],[22,-36]])oval(a,b,3,3,'#ffd297')
      c.restore()
    }
    for(let i=0;i<32;i++){
      const x=i*32,y=454+15*sin(i*2.3)
      if(i%3===0)coral(x,y+16,.6+hash(670+i)*.4,i%2?'#f07471':'#65bca7')
      path(deep,[x-25,477,x-20,y+6,x+3,y-4,x+20,y+4,x+35,477])
      path(stone,[x-20,y+6,x+3,y-4,x+19,y+4,x-2,y])
      for(let j=0;j<3;j++)oval(x+j*7,y+10,3,3,j%2?'#578ea9':'#32677a')
    }
    for(const side of [-1,1]){
      place(side===1?0:960,0);c.scale(side,1)
      for(let i=0;i<10;i++){
        const y=170+i*35
        path(deep,[0,y-32,22+18*hash(601+i),y,12,y+36,0,y+42])
        path(stone,[0,y-32,22+18*hash(601+i),y,15,y,0,y-17])
      }
      coral(24,257,.86,'#f78071');coral(22,435,1.2,'#f5b360')
      c.restore()
    }
    for(const p of reefs){
      place(p.x,p.y)
      oval(4,8,56,59,'#0620337a')
      if(ice){
        path('#225584',[-46,4,-37,-26,-8,-56,14,-28,38,-39,48,16,14,54,-21,36])
        path('#61cced',[-45,4,-37,-26,-8,-56,1,-4,-11,24,-32,-7])
        path('#e7fbfb',[-37,-26,-8,-56,-21,2])
        path('#4881d1',[-11,23,14,-28,38,-39,14,54])
        path('#c4fff5',[4,-11,14,-28,38,-39,22,-4])
      }else if(city){
        path('#151233',[-48,17,-48,-24,-19,-48,30,-48,49,-17,47,19,22,47,-27,47])
        path('#7956ab',[-48,17,-48,-24,-19,-48,30,-48,43,-24,-21,-24,-21,39])
        path('#44edea',[-45,-18,-24,-35,36,-35],4)
        path('#e986cf',[-15,26,25,26,42,5],4)
        for(let i=0;i<3;i++)rect(-8+i*13,-11,6,22,'#9286ff')
      }else{
        path(deep,[-50,-18,-36,-38,30,-39,51,-18,40,23,12,52,-21,42,-39,24])
        path(stone,[-50,-18,-36,-38,29,-39,44,-23,14,-11,-12,20,-27,37])
        path('#09234082',[-24,1,15,-14,40,-18,26,29,3,42,6,11])
        path(top,[-50,-18,-36,-38,30,-39,44,-23,14,-27,-28,-16])
        path('#fff4bc',[-45,-25,-36,-38,25,-39,2,-36])
        if(sand){
          path('#b67264',[-40,8,-12,1,18,4,42,-7,40,3,11,9,-33,14])
          coral(4,-33,.68,'#fe8e79')
        }else{
          coral(-10,-35,.65,'#76dab5')
          for(let i=0;i<5;i++)oval(14+i*5,-41,4,12,'#9bc89c',i*.32)
        }
      }
      c.restore()
    }
    // 气泉。一次潜水内只能各用一次。
    for(const p of s.vents){
      place(p.x,p.y)
      if(!p.used){
        glow(0,0,54,'#20eddfb0')
        for(let j=0;j<9;j++){
          const u=(j*.21+t*.45)%1
          oval(15*sin(j+u*5),30-u*91,4+j%4,4+j%4,'#7cecf955',0,'#c4ffff91',1.5)
        }
        oval(0,0,25,25,'#116779',0,'#8dfdff',3)
        rect(-14,-4,28,8,'#bdfbfa');rect(-4,-14,8,28,'#bdfbfa')
      }
      oval(0,29,23,9,'#255264',0,p.used?'#56829a':'#84e7ed',3)
      c.restore()
    }
    // 灯船和锚点。水面上方留给外壳的计分与操作提示。
    glow(480,150,82,'#fff19784')
    place(480,118+sin(t*2)*2,.015*sin(t*2))
    path('#ffd16a',[0,-19,0,-93],5)
    path('#f75b43',[1,-93,40,-85,23,-78,1,-76])
    path('#64344b',[-67,-12,-57,-37,38,-37,52,-14])
    rect(-49,-49,75,37,'#ae5840');rect(-54,-52,85,6,'#ffd68e')
    for(let j=0;j<3;j++)box(-42+22*j,-43,16,23,3,'#fff795')
    path('#663442',[-65,-52,-50,-67,23,-67,36,-52])
    path('#f68656',[-65,-52,-50,-67,23,-67,36,-52,10,-57,-48,-57])
    rect(47,-56,9,48,'#503045');rect(39,-53,25,5,'#533642')
    rect(42,-47,20,18,'#fffca6');glow(52,-38,42,'#ffda5fbf')
    path('#72343f',[-89,-20,94,-20,57,4,-64,4])
    path('#d47a45',[-89,-20,78,-20,56,-6,-74,-6])
    path('#ffe393',[-86,-20,91,-20],5)
    for(let j=0;j<4;j++)oval(-53+j*30,-11,4,4,'#693346')
    arc(56,-10,11,'#e95e39',6);arc(56,-10,11,'#ffffff',5,.23)
    c.restore()
    for(let i=0;i<3;i++){
      const a=(t*.6+i/3)%1
      oval(480,148,home.r*a,35*a,'#ffffed05',0,'rgba(255,244,154,'+(1-a)+')',3)
    }
    if(!s.atCamp){
      arc(480,148,home.r-4,'#fff6bc87',2)
      box(446,130,68,34,12,'#15314ad9')
      txt(480,147,'回船',25,'#ffef9e')
    }
    if(s.dock){
      arc(480,148,home.r,'#144154bf',8)
      arc(480,148,home.r,'#fff084',8,s.dock/unloadFrames)
      path('#ffe497',[480,112,s.x,s.y-13],3)
    }
    if(s.flash){
      for(let j=0;j<15;j++){
        const u=1-s.flash/55
        oval(480+cos(j*5)*u*112,141+sin(j*5)*u*74-u*46,4*(1-u),4*(1-u),'#fff7a3')
      }
    }
    function badge(kind,x,y,r){
      const a=kind==='sun'
      oval(x,y,r,r,a?'#ffcf50':'#9ae6ff',0,'#fff5c7',2)
      if(a){
        for(let i=0;i<8;i++)path('#9c452c',[x+cos(i*PI/4)*r*.58,y+sin(i*PI/4)*r*.58,x+cos(i*PI/4)*r*.8,y+sin(i*PI/4)*r*.8],2)
        oval(x,y,r*.4,r*.4,'#a94625')
      }else{
        oval(x,y,r*.68,r*.68,'#2755a5')
        oval(x+r*.29,y-r*.21,r*.55,r*.55,'#9ae6ff')
      }
    }
    for(const p of s.sites){
      const a=item(p),active=p.state==='ready'
      place(p.x,p.y+sin(2*t+p.id)*2)
      oval(0,24,34,9,'#06213978')
      const k=a.shut?'#638699':pairs?(p.kind==='moon'?'#78bdfa':'#ffba38'):a.value===2?'#ffb740':'#f7bdb7'
      if(active&&!a.shut)glow(0,-3,60,k+'bc')
      if(active){
        if(dist(s,p)<=reach)arc(0,0,42,load()+a.mass>cap()?'#ff8d74':'#aeffe3',5)
        if(!a.shut){
          for(let i=-3;i<=3;i++){
            const w=i*.39
            oval(sin(w)*20,4-cos(w)*19,8,21,k,w,'#623d5b',1.4)
            oval(sin(w)*23,4-cos(w)*23,2,12,'#fff3c291',w)
          }
        }
      }
      path(active?'#713b5d':'#3b5871',[-31,5,31,5,24,21,11,27,-9,27,-24,20])
      path(active?k:'#538592',[-31,5,31,5,16,17,-14,17])
      path(active?'#fff1b2':'#618b98',[-31,5,-15,7,0,5,16,7,31,5],3)
      if(active){
        if(pairs)badge(p.kind,0,-6,21)
        else{
          oval(0,-5,21,21,a.shut?'#2b526f':a.value===2?'#ffe37a':'#fff4df',0,a.shut?'#9cb4c4':'#fffcdd',3)
          txt(0,-6,String(a.value),29,a.shut?'#cfdfeb':'#6e3441')
        }
      }
      c.restore()
    }
    // 浮潜小狸。转身时尾巴、灯、脚蹼和耳朵随速度偏转。
    s.trail.forEach((p,i)=>{
      const a=i/s.trail.length
      oval(p.x-23*s.face,p.y-14*(1-a)+8*sin(i*8+t*5),1+a*3,1+a*3,'#d7ffff3d',0,'#baffff9c',1)
    })
    const loaded=load(),safe=s.air>=2.6,low=safe?'#89fae9':'#ff8d72'
    glow(s.x,s.y,76,'#aaf9ed80')
    place(s.x,s.y+1.8*cos(t*3),s.vy/920*s.face)
    c.scale(s.face,1)
    const kick=sin(t*(hypot(s.vx,s.vy)>15?14:4))
    path('#532a3e',[-19,7,-38,10+6*kick,-44,-1+6*kick],14)
    path('#ff9950',[-19,7,-38,10+6*kick,-44,-1+6*kick],9)
    oval(-17,24,16,6,'#ed6448',-.1+kick*.5,'#402441',3)
    oval(14,23,16,6,'#fd8552',.27-kick*.5,'#402441',3)
    box(-29,-5,17,27,6,'#553553');box(-26,-3,12,22,4,'#6dd3cb')
    oval(-2,13,20,16,'#e78c36',0,'#452342',3)
    path('#dd4732',[-15,14,-33,18,-36,25,-13,20])
    oval(3,13,19,10,'#ffcc59')
    oval(3,-6,30,28,'#fff2b9',0,'#372344',4)
    oval(3,-6,26,24,blend(0,-31,0,23,'#dffffe','#4699c2','#325276'))
    for(const side of [-1,1]){
      const x=3+side*15
      path('#6b3341',[x-10,-10,x+side*5,-26,x+9,-7])
      path('#ff9954',[x-7,-9,x+side*4,-23,x+7,-8])
    }
    oval(4,-4,23,18,'#ff9e5b')
    oval(6,1,20,13,'#fff8d5')
    for(const x of [-4,16]){
      oval(x,-5,3.6,5,'#341f36');oval(x+.8,-7,1.4,1.4,'#ffffff')
      oval(x,2,4,2.6,'#f08d6f')
    }
    path('#5a2939',[3,-1,10,-1,6,3])
    path('#5a2939',[2,4,6,3,9,5,13,3],1.7)
    oval(-11,-22,10,3.1,'#ffffffc7',-.6)
    oval(29,13,9,6,'#fff4ba',-.54,'#7b3b43',2)
    glow(36,6,29,'#fff7ae89')
    c.restore()
    if(!s.atCamp&&!safe)arc(s.x,s.y,38,low,4,s.air/maxAir())
    if(s.tick-s.last<34&&s.marker){
      const u=(s.tick-s.last)/34
      arc(s.marker.x,s.marker.y,26+30*u,'rgba(255,249,175,'+(1-u)+')',3)
    }
    if(loaded&&!s.dock){
      place(clamp(s.x,65,895),s.y<190?s.y+47:s.y-52)
      box(-10-13*loaded,-14,20+26*loaded,28,14,'#0b253ee6')
      if(pairs)s.cargo.forEach((p,i)=>badge(p.kind,26*i-13*(loaded-1),0,10))
      else txt(0,0,'+'+s.cargo.reduce((n,p)=>n+p.value,0),23,'#ffe083')
      c.restore()
    }
    rect(0,468,960,72,'#071d31');rect(0,467,960,3,'#8bddcc')
    arc(36,503,17,'#ffddac',4);path('#ffddac',[36,492,36,503,45,508],3)
    txt(66,504,ceil(left())+'秒',28,left()<10?'#ff866b':'#fff8e9','left')
    txt(173,503,'氧',27,low)
    box(200,488,143,30,15,'#20445a')
    box(200,488,143*s.air/maxAir(),30,15,low)
    box(245,488,54,30,10,'#0b2944')
    txt(272,503,s.air.toFixed(1),24,'#ffffff')
    txt(392,503,'包',27,'#ffda9a')
    for(let i=0;i<cap();i++){
      const x=419+i*34
      box(x,488,28,31,6,'#315166')
      if(i<loaded){
        if(pairs)badge(s.cargo[i].kind,x+14,503,12)
        else box(x+2,490,24,27,4,'#ffd372')
      }
    }
    if(pairs){
      txt(601,503,'船存',27)
      badge('sun',683,504,17);txt(721,504,''+s.stock.sun,30,'#ffd67d')
      badge('moon',792,504,17);txt(830,504,''+s.stock.moon,30,'#a5e5ff')
      txt(899,503,'配对',24,'#bbe1e1')
    }else if(tide){
      txt(632,503,direction()+'开贝',28,'#ffd980')
      const sign=open()
      path('#b4f8ff',[746-sign*27,503,746+sign*26,503,746+sign*14,492],4)
      path('#b4f8ff',[746+sign*26,503,746+sign*14,514],4)
      txt(862,503,windowLeft().toFixed(1)+' 秒',29)
    }else{
      txt(736,504,s.upgraded?'已扩包 · 氧上限 +1.6':'带货返船 · 扩包增氧',26,'#ffe7b8')
    }
    c.restore()
  }
}}
const islandClips=[{"clip":{"id":"clip-59","author":"mail","caption":"刚签收的那家，转头就当上了发货站","tag":"作者改编","challenge":"从刚收过礼的码头发第二件，别退回邮局。","prompt":"光标下就是新码头，按确认发货。","main":"从新码头出发","other":"退回邮局试送","result":"礼物沿桥送到顶上那间屋，变成 2 分。","alternative":"邮局够不到这段新桥，没发出去。","engine":"construct","pattern":"sweep","config":{"engine":"construct","pattern":"sweep","world":"dusk","feel":"flow","difficulty":"normal","seed":42,"target":5},"sourceKeys":["construct.sweep","dusk.base","flow.standard"],"video":"./reels/clip-59.mp4","poster":"./reels/clip-59.jpg","firstTick":24,"lastTick":406,"frames":192,"duration":6.4,"hero":{"tick":344,"frame":160,"seconds":5.333333333333333,"seek":5.35,"image":"./stills/clip-59.png"},"handoff":{"tick":290,"frame":133,"seconds":4.433333333333334,"seek":4.45,"image":"./stills/clip-59-play.png","prompt":"光标下就是新码头，按确认发货。"},"topic":"顺路捎件","recipe":{"version":1,"ids":["console-zelda-echoes-of-wisdom","F2","G7"],"options":{"difficulty":"normal","seed":42,"target":5,"picks":["construct.sweep","dusk.base","flow.standard"]}},"note":"造场出品 · 作者改编。玩法特征由编辑部手动确认。不代表参考作品的原有规则。"},"author":"查无此猫","timeline":{"firstTick":24,"lastTick":406,"frames":192,"stride":2,"ids":["console-zelda-echoes-of-wisdom","F2","G7"],"sig":"construct/dusk/flow/sweep/normal/42/5","runs":[[16,1],[0,15],[4,1],[0,10],[16,1],[0,13],[1,1],[0,10],[8,1],[0,10],[16,1],[0,58],[2,1],[0,9],[2,1],[0,9],[4,1],[0,9],[16,1],[0,15],[2,1],[0,9],[16,1],[0,15],[2,1],[0,9],[16,1],[0,15],[4,1],[0,10],[16,1],[0,13],[1,1],[0,10],[1,1],[0,10],[1,1],[0,10],[8,1],[0,31],[16,1],[0,77],[2,1],[0,10],[2,1],[0,6]]},"otherRuns":[[0,20],[1,1],[0,10],[8,1],[0,10],[16,1],[0,75]]},{"clip":{"id":"clip-60","author":"release","caption":"手欠多铺一格，拆了反倒能交差","tag":"作者改编","challenge":"先避开扣心提示，拆掉方块右边多出的草地。","prompt":"向右拆一格，向左回花心确认。","main":"拆掉多的一格","other":"原地再按一次","result":"方形草地合上，三颗心都在。","alternative":"多连了一格，试送扣一颗心。","engine":"construct","pattern":"switch","config":{"engine":"construct","pattern":"switch","world":"ink","feel":"snap","difficulty":"normal","seed":42,"target":5},"sourceKeys":["construct.switch","ink.base","snap.standard"],"video":"./reels/clip-60.mp4","poster":"./reels/clip-60.jpg","firstTick":16,"lastTick":338,"frames":162,"duration":5.4,"hero":{"tick":294,"frame":139,"seconds":4.633333333333334,"seek":4.65,"image":"./stills/clip-60.png"},"handoff":{"tick":186,"frame":85,"seconds":2.8333333333333335,"seek":2.85,"image":"./stills/clip-60-play.png","prompt":"向右拆一格，向左回花心确认。"},"topic":"少即是好","recipe":{"version":1,"ids":["lore-astroneer","E5","A1"],"options":{"difficulty":"normal","seed":42,"target":5,"picks":["construct.switch","ink.base","snap.standard"]}},"note":"造场出品 · 作者改编。玩法特征由编辑部手动确认。不代表参考作品的原有规则。"},"author":"松手研究所","timeline":{"firstTick":16,"lastTick":338,"frames":162,"stride":2,"ids":["lore-astroneer","E5","A1"],"sig":"construct/ink/snap/switch/normal/42/5","runs":[[2,1],[0,13],[16,1],[0,15],[4,1],[0,13],[16,1],[0,15],[2,1],[0,13],[2,1],[0,13],[16,1],[0,15],[1,1],[0,13],[8,1],[0,13],[16,1],[0,15],[4,1],[0,10],[16,1],[0,47],[2,1],[0,18],[16,1],[0,27],[1,1],[0,18],[16,1],[0,64]]},"otherRuns":[[0,21],[16,1],[0,75]]},{"clip":{"id":"clip-61","author":"scenery","caption":"池子挖大了，挪一块堤石就能缩水","tag":"作者改编","challenge":"把最右边的堤石往左挪一格，围出含花的三格水。","prompt":"拆下脚边的堤石，左移一格放好，再回花心确认。","main":"拆一块往里挪","other":"直接再加一块","result":"花也算一格，三格池正好送礼。","alternative":"堤石已用完，池里还是四格水。","engine":"construct","pattern":"pulse","config":{"engine":"construct","pattern":"pulse","world":"alpine","feel":"flow","difficulty":"normal","seed":42,"target":5},"sourceKeys":["~construct.pulse","alpine.base","flow.standard"],"video":"./reels/clip-61.mp4","poster":"./reels/clip-61.jpg","firstTick":144,"lastTick":540,"frames":199,"duration":6.633333333333334,"hero":{"tick":492,"frame":174,"seconds":5.8,"seek":5.816666666666666,"image":"./stills/clip-61.png"},"handoff":{"tick":354,"frame":105,"seconds":3.5,"seek":3.5166666666666666,"image":"./stills/clip-61-play.png","prompt":"拆下脚边的堤石，左移一格放好，再回花心确认。"},"topic":"寸土寸金","recipe":{"version":1,"ids":["lore-astroneer","steam-892970","G7"],"options":{"difficulty":"normal","seed":42,"target":5,"picks":["~construct.pulse","alpine.base","flow.standard"]}},"note":"造场出品 · 作者改编。玩法由编辑部自行设计。不代表参考作品的原有规则。"},"author":"风景受害者","timeline":{"firstTick":144,"lastTick":540,"frames":199,"stride":2,"ids":["lore-astroneer","steam-892970","G7"],"sig":"construct/alpine/flow/pulse/normal/42/5","runs":[[2,1],[0,10],[16,1],[0,15],[2,1],[0,10],[16,1],[0,15],[2,1],[0,10],[16,1],[0,15],[2,1],[0,10],[16,1],[0,15],[2,1],[0,10],[8,1],[0,10],[16,1],[0,15],[1,1],[0,10],[8,1],[0,10],[16,1],[0,15],[1,1],[0,10],[16,1],[0,15],[1,1],[0,10],[16,1],[0,15],[1,1],[0,10],[16,1],[0,15],[4,1],[0,10],[16,1],[0,21],[2,1],[0,13],[2,1],[0,13],[2,1],[0,13],[2,1],[0,29],[16,1],[0,23],[1,1],[0,19],[16,1],[0,23],[1,1],[0,12],[1,1],[0,12],[1,1],[0,12],[16,1],[0,62]]},"otherRuns":[[0,16],[1,1],[0,19],[16,1],[0,73]]},{"clip":{"id":"clip-62","author":"tower","caption":"空着一格，为啥这颗就是塞不进包？","tag":"作者改编","challenge":"先回灯船卸完浅贝，扩包后再潜回原处取深贝。","prompt":"往右上游回船，等金环合拢，再往左下潜。","main":"在船边等卸完","other":"刚碰到船就折返","result":"先存一珠再送两珠，合计三珠。","alternative":"补满了氧，货还在身上，依然装不下。","engine":"expedition","pattern":"sweep","config":{"engine":"expedition","pattern":"sweep","world":"dusk","feel":"snap","difficulty":"normal","seed":42,"target":5},"sourceKeys":["expedition.sweep","dusk.base","snap.standard"],"video":"./reels/clip-62.mp4","poster":"./reels/clip-62.jpg","firstTick":76,"lastTick":510,"frames":218,"duration":7.266666666666667,"hero":{"tick":372,"frame":148,"seconds":4.933333333333334,"seek":4.95,"image":"./stills/clip-62.png"},"handoff":{"tick":164,"frame":44,"seconds":1.4666666666666666,"seek":1.4833333333333334,"image":"./stills/clip-62-play.png","prompt":"往右上游回船，等金环合拢，再往左下潜。"},"topic":"满载误会","recipe":{"version":1,"ids":["B7","F2","A1"],"options":{"difficulty":"normal","seed":42,"target":5,"picks":["expedition.sweep","dusk.base","snap.standard"]}},"note":"造场出品 · 作者改编。玩法特征由编辑部手动确认。不代表参考作品的原有规则。"},"author":"散装塔台","timeline":{"firstTick":76,"lastTick":510,"frames":218,"stride":2,"ids":["B7","F2","A1"],"sig":"expedition/dusk/snap/sweep/normal/42/5","runs":[[9,16],[1,33],[16,1],[0,8],[10,4],[2,24],[8,52],[16,1],[0,37],[6,30],[4,39],[0,53],[9,28],[8,36],[16,1],[0,8],[6,32],[4,43],[0,64]]},"otherRuns":[[0,12],[6,30],[4,39],[0,6],[9,30],[8,39],[16,1],[0,63]]},{"clip":{"id":"clip-63","author":"ledger","caption":"两枚日贝交上去，账上怎么还是个零","tag":"作者改编","challenge":"右边浅水有两枚月贝，带回去配掉船上的两枚日贝。","prompt":"沿浅水向右，见到两枚月贝各采一次，再回船。","main":"带回两枚月贝","other":"只带一枚就回船","result":"日月凑成两对，入账两分。","alternative":"入账一分，船上还存着一枚日贝。","engine":"expedition","pattern":"switch","config":{"engine":"expedition","pattern":"switch","world":"ink","feel":"flow","difficulty":"normal","seed":42,"target":5},"sourceKeys":["~expedition.switch","ink.base","flow.standard"],"video":"./reels/clip-63.mp4","poster":"./reels/clip-63.jpg","firstTick":236,"lastTick":700,"frames":233,"duration":7.766666666666667,"hero":{"tick":496,"frame":130,"seconds":4.333333333333333,"seek":4.35,"image":"./stills/clip-63.png"},"handoff":{"tick":334,"frame":49,"seconds":1.6333333333333333,"seek":1.65,"image":"./stills/clip-63-play.png","prompt":"沿浅水向右，见到两枚月贝各采一次，再回船。"},"topic":"日月配对","recipe":{"version":1,"ids":["B7","E5","G7"],"options":{"difficulty":"normal","seed":42,"target":5,"picks":["~expedition.switch","ink.base","flow.standard"]}},"note":"造场出品 · 作者改编。玩法由编辑部自行设计。不代表参考作品的原有规则。"},"author":"小店对账单","timeline":{"firstTick":236,"lastTick":700,"frames":233,"stride":2,"ids":["B7","E5","G7"],"sig":"expedition/ink/flow/switch/normal/42/5","runs":[[9,20],[1,36],[16,1],[0,8],[9,12],[1,60],[16,1],[0,8],[6,35],[2,101],[0,65],[10,17],[2,47],[16,1],[0,8],[10,17],[2,50],[16,1],[0,8],[5,37],[1,98],[0,69]]},"otherRuns":[[0,13],[10,17],[2,47],[16,1],[0,8],[5,19],[1,41],[0,90]]},{"clip":{"id":"clip-64","author":"copilot","caption":"手都伸到贝壳边了，忍一下，能多拿一珠","tag":"作者改编","challenge":"等左边贝壳亮起再采，路过左侧气泉，绕礁回船。","prompt":"先停一下，贝壳一亮就采，从左边的气泉往上走。","main":"等潮换边再采","other":"趁没亮直接撬","result":"亮贝值两珠，回船拿两分。","alternative":"多花两秒氧气撬开，只带回一珠。","engine":"expedition","pattern":"pulse","config":{"engine":"expedition","pattern":"pulse","world":"neon","feel":"flow","difficulty":"normal","seed":42,"target":5},"sourceKeys":["~expedition.pulse","neon.base","flow.standard"],"video":"./reels/clip-64.mp4","poster":"./reels/clip-64.jpg","firstTick":42,"lastTick":514,"frames":237,"duration":7.9,"hero":{"tick":242,"frame":100,"seconds":3.3333333333333335,"seek":3.35,"image":"./stills/clip-64.png"},"handoff":{"tick":180,"frame":69,"seconds":2.3,"seek":2.316666666666667,"image":"./stills/clip-64-play.png","prompt":"先停一下，贝壳一亮就采，从左边的气泉往上走。"},"topic":"等等潮水","recipe":{"version":1,"ids":["B7","steam-1139900","G7"],"options":{"difficulty":"normal","seed":42,"target":5,"picks":["~expedition.pulse","neon.base","flow.standard"]}},"note":"造场出品 · 作者改编。玩法由编辑部自行设计。不代表参考作品的原有规则。"},"author":"副驾闭嘴","timeline":{"firstTick":42,"lastTick":514,"frames":237,"stride":2,"ids":["B7","steam-1139900","G7"],"sig":"expedition/neon/flow/pulse/normal/42/5","runs":[[9,24],[1,88],[9,10],[8,29],[9,3],[8,4],[9,2],[10,13],[8,6],[0,49],[9,1],[16,1],[0,8],[5,32],[1,4],[6,36],[4,13],[6,30],[2,98],[0,63]]},"otherRuns":[[0,2],[16,1],[0,8],[5,31],[1,14],[6,36],[4,13],[6,31],[2,97],[0,89]]}]
