// 晴屿营造。格子从左上起按行编号。建筑只在确认落地后改变人口与网络。
export function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='settle'||!['alpine','ink','dusk','neon'].includes(world)||
    !['flow','snap','weight'].includes(feel)||!['sweep','switch','pulse'].includes(pattern)||
    !['easy','normal','hard'].includes(difficulty)||![3,5,7].includes(target)||
    !Number.isInteger(seed)||seed<1||seed>9999)throw new TypeError('营造配置有误')
  const {PI,min,max,abs,sin,cos,ceil,floor}=Math,tau=2*PI
  const city=pattern==='sweep',base=pattern==='switch',street=pattern==='pulse'
  const [travel,delay,repeat]={snap:[4,15,8],flow:[9,23,14],weight:[15,31,20]}[feel]
  const [rocks,extra,seconds]={easy:[1,6,45+19*target],normal:[2,3,30+14*target],hard:[3,0,15+11*target]}[difficulty]
  const funds=2*target+(base?5*ceil(target/4):6)+extra
  const cols=5,rows=3,area=cols*rows
  const kinds=city?['water','home','park']:base?['power','mine','mill']:['tree','home','pond']
  const names={water:'水塔',home:'住宅',park:'公园',power:'风塔',mine:'矿场',mill:'工坊',tree:'花树',pond:'池塘',empty:'空地',rock:'山岩',remove:'拆除'}
  const costs={water:2,home:2,park:1,power:3,mine:2,mill:2,tree:1,pond:1,empty:0,rock:0,remove:0}
  const col=i=>i%cols,row=i=>floor(i/cols)
  const near=Array.from({length:area},(_,i)=>[i-1,i+1,i-cols,i+cols].filter(
    j=>j>=0&&j<area&&abs(col(j)-col(i))+abs(row(j)-row(i))===1))
  function hash(i){
    let x=seed+Math.imul(i+1,0x9e3779b9)
    x=Math.imul(x^(x>>>16),0x7feb352d)
    x=Math.imul(x^(x>>>15),0x846ca68b)
    return (x^(x>>>16))>>>0
  }
  const stone=[0,1,3,4,10,11,13,14].sort((a,b)=>hash(a)-hash(b)).slice(0,rocks)
  function evaluate(tiles){
    const cells=tiles.map((kind,id)=>({id,kind,people:0,active:false,net:-1,water:false,park:false,blossom:false,pool:false}))
    const links=[],networks=[]
    let population=0,output=0,homes=0,streets=0,power=0,ore=0
    const connect=(from,to,type)=>links.push({from,to,type})
    if(base){
      // 仅共享边界的建筑交换电力与矿石。每个独立电网先供矿场，再按落点编号供工坊。
      const built=i=>tiles[i]!=='rock'&&tiles[i]!=='empty'
      for(let id=0;id<area;id++){
        if(!built(id)||cells[id].net>=0)continue
        const ids=[id],net=networks.length
        cells[id].net=net
        for(const i of ids)for(const j of near[i]){
          if(!built(j))continue
          if(i<j)connect(i,j,'grid')
          if(cells[j].net<0){cells[j].net=net;ids.push(j)}
        }
        ids.sort((a,b)=>a-b)
        const of=type=>ids.filter(i=>tiles[i]===type)
        const towers=of('power'),mines=of('mine'),mills=of('mill')
        const supply=towers.length*5,miners=min(supply,mines.length)
        const working=min(mills.length,supply-miners,miners*4)
        for(const i of towers)cells[i].active=true
        for(const i of mines.slice(0,miners)){cells[i].active=true;cells[i].people=1}
        for(const i of mills.slice(0,working)){cells[i].active=true;cells[i].people=2}
        const free=supply-miners-working,stock=miners*4-working
        networks.push({ids,supply,miners,working,free,stock,unpowered:mines.length-miners,waiting:mills.length-working})
        output+=working;power+=free;ore+=stock;population+=miners+2*working
      }
    }else{
      for(const a of cells)if(a.kind==='home'){
        const i=a.id
        for(const j of near[i]){
          const k=tiles[j]
          if(city&&k==='water')a.water=true
          else if(city&&k==='park')a.park=true
          else if(street&&k==='tree'&&row(j)===row(i))a.blossom=true
          else if(street&&k==='pond'&&col(j)===col(i))a.pool=true
          else continue
          connect(j,i,k);cells[j].active=true
        }
        a.people=city?(a.water?1+Number(a.park):0):Number(a.blossom)+Number(a.pool)
        a.active=a.people>0
        if(a.active)homes++
        population+=a.people
      }
      if(street)for(const a of cells)if(a.kind==='home'&&a.active){
        for(const j of near[a.id])if(j>a.id&&cells[j].kind==='home'&&cells[j].active){
          streets++;connect(a.id,j,'street')
        }
      }
    }
    const value=city?population:base?output:homes+streets
    return {cells,links,networks,population,output,power,ore,homes,streets,value,score:min(target,value)}
  }
  let s
  function reset(){
    const tiles=Array.from({length:area},(_,i)=>stone.includes(i)?'rock':'empty')
    s={tiles,town:evaluate(tiles),time:0,remaining:seconds,status:'playing',mode:'map',money:funds,
      cursor:7,x:2,y:1,fromX:2,fromY:1,move:0,held:0,axis:0,press:false,pending:false,
      tool:0,prior:0,serial:0,event:'',message:'',age:9,last:null,placed:0,replaced:0,removed:0,
      builtAt:Array(area).fill(-10),goods:0,progress:0,preview:null}
  }
  reset()
  const occupied=()=>!['empty','rock'].includes(s.tiles[s.cursor])
  const choice=()=>s.tool===3?'remove':kinds[s.tool]
  function project(){
    if(s.mode!=='choose'){s.preview=null;return}
    const i=s.cursor,kind=choice(),old=s.tiles[i],cost=costs[kind]-costs[old]
    const tiles=s.tiles.slice()
    tiles[i]=kind==='remove'?'empty':kind
    const town=evaluate(tiles)
    const affected=town.cells.filter((a,id)=>a.active!==s.town.cells[id].active||a.people!==s.town.cells[id].people).map(a=>a.id)
    s.preview={kind,cost,legal:cost<=s.money,changed:kind!==old,town,affected,
      delta:town.value-s.town.value,people:town.population-s.town.population}
  }
  function note(event,msg=''){
    s.event=event;s.serial++;s.age=0;s.message=msg
  }
  function activate(){
    const i=s.cursor,old=s.tiles[i]
    if(s.mode==='map'){
      if(old==='rock'){note('blocked','山岩不能建造，请换地');return}
      s.mode='choose';s.tool=occupied()?kinds.indexOf(old):s.prior
      note('open');project();return
    }
    const p=s.preview
    if(!p.legal){note('blocked','缺'+(p.cost-s.money)+'份材料，可改建或拆除');return}
    if(!p.changed){s.mode='map';note('cancel','保留原建筑');project();return}
    const id=p.kind==='remove'?'empty':p.kind
    const event=id==='empty'?'remove':occupied()?'replace':'place'
    s.money-=p.cost
    if(event==='place')s.placed++
    if(event==='replace')s.replaced++
    if(event==='remove')s.removed++
    if(s.tool<3)s.prior=s.tool
    s.last={id:i,before:old,after:id,delta:p.delta,people:p.people,cost:p.cost,affected:p.affected.slice()}
    s.tiles[i]=id;s.town=p.town;s.builtAt[i]=s.time
    s.mode='map';s.preview=null
    note(event)
    if(s.town.score>=target)s.status='won'
  }
  function move(dir){
    if(s.mode==='choose'){
      if(dir===-1){
        s.mode='map';note('cancel');project()
      }else{
        const n=occupied()?4:3
        s.tool=(s.tool+(dir===-cols?-1:1)+n)%n
        note('select');project()
      }
      return
    }
    const to=s.cursor+dir
    if(!near[s.cursor].includes(to))return
    s.fromX=s.x;s.fromY=s.y;s.cursor=to;s.move=travel
    s.pending=false;s.message=''
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.time+=dt;s.age+=dt
    s.remaining=max(0,seconds-s.time)
    if(s.remaining<1e-8){
      s.remaining=0;s.status='lost';s.pending=false;note('closed');return
    }
    if(base&&s.town.output){
      s.progress+=dt*s.town.output
      const delivered=floor(s.progress+1e-8)
      s.goods+=delivered;s.progress=max(0,s.progress-delivered)
    }
    const dx=Number(!!input.right)-Number(!!input.left)
    const dy=Number(!!input.down)-Number(!!input.up)
    const dir=dy*cols||dx
    if(dir!==s.axis){s.held=0;s.axis=dir}
    if(dir){
      const n=s.held++
      if(n===0||n>=delay&&(n-delay)%repeat===0)move(dir)
    }
    if(s.move>0){
      s.move--
      const t=1-s.move/travel,k=feel==='weight'?t*t*(3-2*t):1-(1-t)**2
      s.x=s.fromX+(col(s.cursor)-s.fromX)*k
      s.y=s.fromY+(row(s.cursor)-s.fromY)*k
    }
    if(input.action&&!s.press)s.pending=true
    s.press=!!input.action
    if(s.pending&&!s.move){s.pending=false;activate()}
  }
  function hint(){
    if(s.status==='won')return '小城建成了'
    if(s.status==='lost')return '工期结束，还差'+(target-s.town.score)
    if(s.message&&s.age<1.3)return s.message
    if(s.mode==='choose'){
      const p=s.preview
      if(!p.legal)return '材料不足，换一座或返回'
      if(!p.changed)return '↑↓改建，选拆除可退材料'
      if(p.kind==='remove')return '拆除退回'+(-p.cost)+'份材料'
      if(p.delta>0)return '确认建'+names[p.kind]+'，'+(base?'开工':city?'入住':'街景')+'+'+p.delta
      if(p.delta<0)return '改建会减'+(-p.delta)+'分，←取消'
      return '确认建'+names[p.kind]+' · '+({water:'邻格供水',home:city?'需紧邻水塔':'需紧邻景观',park:'有水再住1人',
        power:'提供5电',mine:'耗1电产4矿',mill:'需同网1电1矿',tree:'美化左右',pond:'美化上下'})[p.kind]
    }
    if(s.tiles[s.cursor]==='rock')return '山岩不能建，方向键换地'
    if(s.last&&s.age<1.1&&s.last.id===s.cursor){
      if(s.last.people>0)return '新增'+s.last.people+'人，方向键换地'
      if(s.last.people<0)return '迁出'+(-s.last.people)+'人，可再改建'
    }
    if(!s.placed)return '方向键选地，确认挑建筑'
    if(occupied()){
      const cell=s.town.cells[s.cursor]
      if(cell.kind==='home'&&!cell.active)return city?'空房，紧邻水塔才有人住':'空房，左右添花树或上下添池塘'
      if(base&&!cell.active)return s.town.networks[cell.net].free?'缺矿，请紧邻建矿场':'缺电，请紧邻建风塔'
      return '方向键换地，确认可改建'
    }
    if(base)return '建筑相邻联网，连上矿和电'
    return city?'住宅挨水塔，旁加公园':'小屋挨景，相邻再连街'
  }
  function snapshot(){
    const {status,time,remaining,mode,money,cursor,x,y,move,pending,tool,serial,event,placed,replaced,removed,age,goods,progress}=s
    const {score,value,population,output,power,ore,homes,streets,cells,links,networks}=s.town,p=s.preview
    return {status,score,target,hint:hint(),time,remaining,seconds,world,pattern,feel,difficulty,seed,cols,rows,phase:mode,
      mode,money,funds,cursor,x,y,move,pending,travel,delay,repeat,tool,serial,event,age,placed,replaced,removed,
      tiles:s.tiles.slice(),options:[...kinds,...(occupied()?['remove']:[])],costs:{...costs},value,population,
      output,power,ore,homes,streets,goods,progress,cells:cells.map(a=>({...a})),links:links.map(a=>({...a})),
      networks:networks.map(n=>({...n,ids:n.ids.slice()})),last:s.last&&{...s.last,affected:s.last.affected.slice()},
      preview:p&&{kind:p.kind,cost:p.cost,legal:p.legal,changed:p.changed,delta:p.delta,people:p.people,
        score:p.town.score,affected:p.affected.slice(),output:p.town.output,power:p.town.power,ore:p.town.ore}}
  }

  // 棋盘是向远处收窄的三排露台。所有输入用格号，绘制只读取状态。
  let c,horizon
  const blue=world==='alpine',red=world==='dusk',night=world==='neon',mist=world==='ink'
  const navy='#173249',paper='#fff5d6',honey='#ffca45',timber='#734533'
  const rnd=i=>(hash(i+2230)%10000)/10000
  function gradient(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((f,i)=>g.addColorStop(i/(colors.length-1),f))
    return g
  }
  function paint(f,b,w=2){
    if(f){c.fillStyle=f;c.fill()}
    if(b){c.lineWidth=w;c.strokeStyle=b;c.stroke()}
  }
  function rect(f,x,y,w,h,r=0,b,t){
    if(!r&&!b){c.fillStyle=f;c.fillRect(x,y,w,h);return}
    c.beginPath();c.roundRect(x,y,w,h,r);paint(f,b,t)
  }
  function dot(f,x,y,w,h=w,b,t){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);paint(f,b,t)
  }
  function begin(points){
    c.beginPath();c.moveTo(points[0],points[1])
    for(let j=2;j<points.length;j+=2)c.lineTo(points[j],points[j+1])
  }
  function poly(f,...p){begin(p);c.closePath();paint(f)}
  function line(f,w,...p){begin(p);paint(null,f,w)}
  function curve(f,w,x,y,u,v,a,b){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,a,b);paint(null,f,w)
  }
  function group(x,y,k,angle,fn){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);fn();c.restore()
  }
  function text(value,x,y,size,color=navy,width=210){
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=color
    c.font='bold '+size+'px "Microsoft YaHei UI","PingFang SC",system-ui,sans-serif'
    c.fillText(String(value),x,y,width)
  }
  function star(x,y,r,f=paper){
    poly(f,x,y-r,x+r*.23,y-r*.2,x+r*.83,y,x+r*.23,y+r*.2,x,y+r,x-r*.23,y+r*.2,x-r*.83,y,x-r*.23,y-r*.2)
  }
  function cloud(x,y,k){
    group(x,y,k,0,()=>{
      for(const [a,b,r] of [[-51,-9,21],[-20,-13,28],[13,-18,37],[56,-9,19]])dot('#fff9df',a,b,r,r*.75)
      rect('#fff9df',-74,-9,165,13,7)
    })
  }
  function pine(x,y,k,snow){
    group(x,y,k,0,()=>{
      rect(timber,-3,-30,7,30)
      for(let i=0;i<3;i++){
        const w=23-4*i,v=-10-16*i
        poly(i===0?'#18584b':i===1?'#268561':'#57a553',-w,v,0,v-35,w,v)
        if(snow)poly('#f3ffff',-w*.81,v-6,0,v-35,w*.83,v-5,4,v-12,-4,v-8,-6,v-15)
      }
    })
  }
  function terrain(){
    const sky=blue?['#368ed0','#9be1ee','#fef8da']:red?['#d95040','#fc9b52','#ffe499']:
      night?['#201750','#6643aa','#e87cb5']:['#83a9a3','#d7e2ca','#fff1ca']
    rect(gradient(0,173,...sky),0,0,960,540)
    const sun=night?494:red?627:blue?427:257
    for(let j=3;j>0;j--)dot(night?'#fec5ff2a':'#fff5b530',sun,68,39+j*19)
    dot(night?'#f398be':mist?'#ff9167':'#fff5c3',sun,68,42)
    if(!night){
      c.save();c.globalAlpha=.68;cloud(125,58,.8);cloud(386,71,.53);cloud(724,58,1.04);c.restore()
    }
    if(blue){
      for(let i=0;i<10;i++){
        const x=i*117-26,y=34+58*rnd(i)
        poly('#5883b2',x-126,197,x,y,x+116,197)
        poly('#88b4ce',x,y,x+116,197,x+15,197)
        poly('#f3fbff',x-69,y+(197-y)*.55,x,y,x+58,y+(197-y)*.5,x+18,y+39,x+10,y+57,x-6,y+38,x-18,y+59,x-33,y+46)
      }
      for(let i=0;i<39;i++)pine(i*26,174,.41+.61*rnd(i+28),true)
    }else if(red){
      for(let i=0;i<7;i++){
        const x=i*178-60,y=60+48*rnd(i+68)
        poly('#ca6f48',x-118,200,x-49,y+55,x-39,y,x+59,y,x+80,y+68,x+125,200)
        poly('#ef9348',x-118,200,x-49,y+55,x-39,y,x+22,y,x-16,200)
        line('#ffcb65',5,x-42,y,x+60,y)
        line('#ffa867',4,x-39,y+17,x+18,y+17)
      }
      for(let i=0;i<6;i++)dot(i%2?'#fac456':'#f59643',i*186,209,201,117*rnd(77+i))
    }else if(night){
      for(let i=0;i<4;i++)rect('#b565bc',sun-42,74+9*i,84,3+i)
      for(let i=0;i<65;i++)star(rnd(i+222)*960,rnd(i+310)*104,1.5+1.7*rnd(i+18))
      for(let j=0;j<2;j++)for(let i=0;i<23;i++){
        const x=47*i-16*j,w=34+20*rnd(i+376),y=31+51*j+75*rnd(i+100*j)
        const neon=i%3?'#9f95ff':'#75ffeb'
        rect(j?'#222855':'#453678',x,y,w,213)
        line(neon,2,x,y,x+w,y,x+w,y+47)
        if(i%5===0)line('#ec89ce',3,x+20,y,x+20,y-23)
        for(let k=0;k<9;k++)if(rnd(j*32+k+i*9)>.35)rect(neon,x+6,y+8+k*11,w*.62,3)
      }
    }else{
      for(let j=0;j<3;j++)for(let i=0;i<11;i++){
        const x=96*i-j*22,y=23+24*j+46*rnd(i+j*24)
        c.beginPath();c.moveTo(x-70,185)
        c.bezierCurveTo(x-13,117,x-56,y+13,x,y)
        c.bezierCurveTo(x+41,y+1,x+10,121,x+106,185)
        paint(gradient(y,99,['#638484','#426d6e','#26545b'][j],'#dfe6d0'))
      }
      const x=581
      line('#123748',4,x,21,x,63)
      for(let i=0;i<3;i++){
        const y=46+i*24,w=i*6+24
        rect('#123748',x-w*.6,y,w*1.2,29)
        poly('#123748',x-w,y-4,x-11,y-5,x,y-15,x+11,y-5,x+w,y-4,x+w-5,y+3,x-w+4,y+3)
        rect('#ffd685',x-4,y+7,8,10)
      }
      for(let i=0;i<4;i++){
        const x=172+i*42,y=45+9*sin(i*2)
        curve('#243d4a',2,x-14,y-5,x-3,y-7,x,y+3)
        curve('#243d4a',2,x,y+3,x+6,y-6,x+14,y-4)
      }
    }
    const sea=night?['#4465a6','#243973','#172c50']:red?['#5ad5be','#239d9d','#116a7f']:['#84d5ca','#52adc0','#277396']
    rect(gradient(148,390,...sea),0,148,960,392)
    for(let j=0;j<110;j++)rect(night?'#8ab9ff40':'#fff9cf52',rnd(j+1220)*960,154+rnd(j+1412)*401,11+42*rnd(j+900),2.4,2)
    for(const [x,y,k] of [[15,210,.7],[666,280,.56],[22,330,.52],[691,181,.42]]){
      dot('#12395674',x,y+9,41*k,10*k)
      dot(blue?'#c5e4f5':night?'#5777a1':'#d4b584',x,y,32*k,14*k)
      pine(x,y-6,k,blue)
    }
  }
  function point(x,y){
    const size=108+7*y
    return [338+(x-2)*size,189+104*y+3*y*y]
  }
  const center=i=>point(col(i),row(i))
  function corners(x,y,pad=0){
    const list=[]
    for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const [a,b]=point(x+dx*.5,y+dy*.5)
      list.push(a-dx*pad,b-dy*pad)
    }
    return list
  }
  function landscape(){
    if(!horizon&&typeof OffscreenCanvas==='function'){
      const off=new OffscreenCanvas(960,540),g=off.getContext('2d')
      if(g){
        const old=c;c=g;c.lineCap='round';c.lineJoin='round'
        try{terrain();horizon=off}finally{c=old}
      }
    }
    if(horizon)c.drawImage(horizon,0,0)
    else terrain()
    for(let i=0;i<26;i++){
      const y=154+353*rnd(411+i),x=(rnd(664+i)*950+7*s.time)%970
      star(x,y,3+2*sin(s.time*1.8+i))
    }
    const border=night?'#365d83':blue?'#71a6ba':red?'#b77a51':'#6f9561'
    const [x1,y1]=point(-.5,-.5),[x2,y2]=point(4.5,2.5),x3=676-x2
    poly('#122f4899',x1-6,y1+16,676-x1+8,y1+16,x2+15,y2+35,x3-14,y2+35)
    poly(border,x3-6,y2,x2+6,y2,x2+3,y2+26,x3-2,y2+26)
    for(let k=0;k<18;k++)rect('#3d404756',x3+10+k*34,y2+5,18,10+6*rnd(963+k),3)
    const soil=night?'#2f5071':red?'#c58a51':blue?'#b2d3da':'#a3b068'
    poly(soil,x1-4,y1-5,676-x1+4,y1-5,x2+7,y2+4,x3-7,y2+4)
    const plots=blue?['#e4fafa','#cfeced']:mist?['#acd577','#c4e18f']:red?['#ffd479','#f6c374']:['#5586a4','#497a99']
    for(let i=0;i<area;i++){
      const [x,y]=center(i),p=corners(col(i),row(i),4)
      begin(p);c.closePath();paint(plots[i%2],night?'#7cc8cd':'#ffffddaa',2)
      for(let j=0;j<6;j++){
        const k=i*6+j,a=x-38+76*rnd(502+k),b=y-30+69*rnd(190+k)
        if(j%2===0)line(night?'#9ed9ff62':'#9a994f51',2,a-3,b-3,a,b,a+4,b-4)
        else dot(night?'#adfff5ae':'#fffbe88f',a,b,2.4)
      }
      if(s.tiles[i]==='empty'){
        line('#0f374f40',3,x-7,y,x+7,y)
        line('#0f374f40',3,x,y-7,x,y+7)
      }
    }
  }

  function structure(kind,on,x,y,k){
    group(x,y,k,0,()=>{
      const t=s.time,lit=on?'#ffe45e':'#446784'
      const wall=night?'#6c85ce':red?'#fff3c2':'#fff1cc',eave=mist?'#205568':night?'#4b429b':'#b0462f'
      const roof=mist?'#478d90':night?'#ac74ed':blue?'#ef6450':'#f47336'
      const plank=(...p)=>{line('#654033',9,...p);line('#c88345',4,...p)}
      const smoke=(x,y)=>{
        for(let j=0;j<3&&on;j++){
          const a=(t*.55+j/3)%1
          c.save();c.globalAlpha*=1-a
          dot('#fffbea',x+11*a,y-26*a,4+5*a);c.restore()
        }
      }
      dot('#19384b4a',3,0,42,13)
      if(kind==='rock'){
        pine(24,-5,.71,blue)
        poly('#536477',-42,-1,-23,-44,-4,-56,21,-37,32,-2,4,8)
        poly('#8796a5',-42,-1,-23,-44,-3,-49,-11,-12,3,7)
        poly(blue?'#fafdf2':'#bdc8c8',-31,-27,-22,-48,-4,-57,15,-45,-4,-34,-12,-29,-16,-34)
        poly('#76889a',1,4,13,-18,31,-20,43,3,16,10)
        poly('#d4dcd0',6,-5,13,-18,31,-20,35,-14,20,-11)
        return
      }
      if(kind==='home'){
        rect(wall,-33,-43,67,44,3,navy,3)
        rect(night?'#44538d':'#de985d',10,-42,23,42)
        rect('#844639',-23,-24,18,25,6,navy,2)
        rect(lit,-19,-19,10,9,2)
        rect(lit,15,-28,13,16,2,navy,3)
        rect(timber,13,-10,17,3)
        if(night){
          rect('#543886',-36,-66,73,25,5,navy,3)
          line('#6fffff',5,-36,-45,37,-45)
          for(let j=-25;j<30;j+=16)rect(on?'#ff98c6':navy,j,-60,10,9,2)
          line('#74e4fb',4,18,-67,18,-80)
          dot('#ffbeea',18,-80,4)
        }else if(red){
          rect('#f3b460',-37,-48,75,10,3,timber,3)
          c.beginPath();c.arc(-5,-48,25,PI,tau);paint('#21a199',navy,3)
          curve('#7aeee0',4,-22,-55,-18,-65,-9,-65)
          dot(honey,-5,-76,5)
          rect('#faf3d7',18,-66,12,18,3,timber)
        }else{
          rect('#ab5637',18,-68,11,34,1,timber)
          smoke(23,-69)
          poly(eave,-43,-35,-18,-72,15,-72,43,-35,40,-30,-42,-30)
          poly(roof,-42,-37,-18,-73,17,-73,42,-37)
          for(let j=-9;j<17;j+=9)line(eave,2,j,-69,j+23,-38)
          poly(wall,-38,-34,-17,-64,5,-34)
          line(eave,5,-42,-33,-18,-70,9,-35)
          if(mist){
            line(eave,5,-49,-43,-41,-35,-18,-72,16,-72,43,-36,49,-43)
            dot('#ec5c4a',34,-24,5,9)
          }else line('#fffef2',7,-42,-35,-18,-71,17,-71,41,-37,9,-37,-18,-71)
          dot(lit,-17,-42,5,5,navy,3)
        }
        rect('#6a9249',-39,-10,10,12,4)
        dot('#97c83b',-35,-11,8)
        line('#c68750',4,-30,2,33,2)
      }else if(kind==='water'){
        plank(-29,0,-17,-49);plank(29,0,17,-49)
        plank(-21,-4,21,-32);plank(21,-4,-21,-32)
        rect('#1d79a1',-30,-63,60,35,5,navy,3)
        dot('#135775',0,-30,31,6)
        rect('#31b6db',-26,-58,39,28,4)
        rect('#89edff',-22,-58,5,25,3)
        poly('#f05e34',-37,-61,0,-85,37,-61)
        poly('#ff9e45',-37,-61,0,-85,8,-61)
        line(navy,4,-36,-61,36,-61)
        dot(honey,0,-84,4)
        poly('#f4ffff',-8,-43,0,-57,8,-43)
        dot('#f4ffff',0,-43,8)
        line('#4aacd2',4,30,-44,36,-44,36,-18)
        if(on)dot('#3fd3ff',36,-14+15*(t*1.6%1),3,5)
      }else if(kind==='tree'||kind==='park'){
        if(kind==='park'){
          pine(-20,0,.99,blue);pine(9,-13,.73,blue)
          line(timber,5,0,2,0,-21);line(timber,5,30,2,30,-21)
          rect('#f47c34',-5,-24,41,10,2,timber)
          rect('#ffb237',-7,-11,46,7,2,timber)
        }else{
          plank(0,0,-4,-47);plank(-3,-11,23,-42);plank(-1,-17,-26,-36)
          for(const [a,b,r] of [[-20,-44,21],[20,-40,19],[0,-61,23],[4,-39,17]]){
            dot('#c83c68',a,b+4,r)
            dot('#ff81a3',a,b-2,r)
            dot('#ffbdd0',a-6,b-9,r*.53)
            star(a+6,b-2,7)
          }
          for(let i=0;i<3;i++){
            const d=(t*.4+i*.32)%1
            dot('#fff0f5',22+i*5-12*sin(d*7),-41+47*d,4,3)
          }
        }
        for(let i=0;i<4;i++)dot(i%2?'#89c046':'#579d4b',-32+i*8,0,7)
      }else if(kind==='pond'){
        dot('#866041',0,-7,45,28)
        dot('#efe3ae',0,-10,46,27)
        dot('#239dae',0,-10,41,22)
        dot('#4bdbdb',0,-9,35,18)
        dot('#1e9365',-18,-15,11,6);dot('#a9ce47',15,-3,13,6)
        dot('#ff749a',15,-8,7,5)
        line('#fff7f2',3,-16,-2,-8,-2)
        curve('#9d4238',6,-38,-21,-9,-45,28,-30)
        for(let j=0;j<4;j++)line('#a14136',4,-38+22*j,-23-9*sin(j*.9),-38+22*j,-33-9*sin(j*.9))
        curve('#ef6144',5,-38,-33,-9,-57,28,-42)
      }else if(kind==='power'){
        poly('#3c6177',-13,1,-6,-55,6,-55,14,1)
        poly('#f7f7e4',-10,0,-6,-55,1,-55,4,0)
        line(navy,4,-16,0,16,0)
        group(0,-51,1,t*1.8,()=>{
          for(let j=0;j<3;j++){
            c.rotate(tau/3)
            poly(navy,-6,0,-8,-26,0,-46,5,-46,6,-2)
            poly('#ecf9ff',-3,0,-5,-26,2,-43,3,0)
            poly('#fc7837',-5,-29,2,-43,3,-29)
          }
        })
        dot('#ea8a33',0,-51,10,10,navy,3);dot('#ffd86b',0,-51,5)
      }else if(kind==='mine'){
        poly('#49536a',-44,1,-32,-46,-16,-64,8,-58,25,-32,42,0)
        poly('#8a8b9a',-44,1,-32,-46,-16,-64,-4,-48,-16,-6)
        poly('#c4b09d',-31,-45,-16,-64,8,-58,-4,-47)
        rect(navy,-26,-36,45,37,5)
        plank(-26,0,-21,-39,19,-39,24,0)
        line('#ffc765',5,-31,-38,27,-38)
        dot(lit,-5,-27,6)
        for(let j=0;j<3;j++)poly(j===1?'#f89a2c':'#fff16a',6+j*10,0,3+j*10,-14-j*4,12+j*10,-20-j*5,16+j*10,-8)
        rect('#88473a',1,-8,34,12,2,navy)
        dot(navy,7,4,4);dot(navy,29,4,4)
      }else if(kind==='mill'){
        rect('#b44e3e',15,-70,14,41,3,navy,3)
        rect(paper,15,-63,14,9);smoke(22,-70)
        rect('#d68038',-33,-38,67,39,4,navy,3)
        poly('#e95935',-38,-38,-16,-58,-16,-42,8,-58,8,-42,18,-50,39,-38)
        line(navy,4,-36,-37,-16,-56,-16,-41,8,-56,8,-41,17,-49,38,-37,-36,-37)
        for(let j=0;j<2;j++)rect(lit,8+j*11,-29,9,15,2,navy)
        group(-15,-19,1,on?t*1.7:0,()=>{
          for(let i=0;i<8;i++){c.rotate(PI/4);rect(navy,-4,-19,8,14)}
          dot(lit,0,0,14,14,navy,4);dot(navy,0,0,6)
        })
      }
    })
  }
  function buildings(){
    const t=s.time,p=s.preview,town=p?.town||s.town,focus=town.cells[s.cursor]
    const route={water:'#2eadef',park:'#8ee637',street:'#ffd144',tree:'#fd73a5',pond:'#1bdecd',grid:honey}
    if(!s.move&&focus.kind!=='rock'){
      for(const j of near[s.cursor]){
        const kind=focus.kind
        if(kind==='empty'||kind==='tree'&&row(j)!==row(s.cursor)||kind==='pond'&&col(j)!==col(s.cursor))continue
        if(town.cells[j].kind!=='empty')continue
        begin(corners(col(j),row(j),9));c.closePath();paint('#fefab540','#fff7bf',4)
      }
    }
    const warn=focus.kind==='rock'||(p&&!p.legal)||p?.kind==='remove',gold=warn?'#ff715c':honey
    const frame=corners(s.x,s.y,4)
    begin(frame);c.closePath();paint(warn?'#ff817a66':'#ffde7877',navy,11)
    paint(null,gold,7.5+sin(t*5))
    if(focus.kind==='empty'&&!p){
      const [x,y]=point(s.x,s.y)
      const j=y-4+sin(t*4)*3
      dot('#66431755',x,y+17,24,9)
      dot(honey,x,j,27,27,navy,4)
      line(navy,7,x-11,j,x+11,j);line(navy,7,x,j-11,x,j+11)
    }
    for(const {from,to,type} of town.links){
      const [x,y]=center(from),[a,b]=center(to),net=town.cells[from].net
      const working=base?town.networks[net].supply>0:town.cells[to].active
      line(navy,17,x,y+16,a,b+16)
      line(working?route[type]:'#858397',10,x,y+16,a,b+16)
      if(working){
        const f=.5+.29*sin(3.6*t+from)
        dot('#ffffe1',x+f*(a-x),y+16+f*(b-y),5)
      }
    }
    for(const v of town.cells){
      const i=v.id,[x,y]=center(i),elapsed=t-s.builtAt[i]
      const ghost=p&&p.changed&&s.cursor===i
      const k=.89+.06*row(i)
      if(ghost&&p.kind==='remove'){
        c.save();c.globalAlpha=.35;structure(s.tiles[i],false,x,y+22,k);c.restore()
        line(navy,12,x-18,y-18,x+18,y+18);line(navy,12,x+18,y-18,x-18,y+18)
        line('#ff876b',8,x-18,y-18,x+18,y+18);line('#ff876b',8,x+18,y-18,x-18,y+18)
      }
      if(v.kind==='empty')continue
      if(v.active)dot('#fff88e73',x,y+13,46,27)
      const bounce=elapsed<.44?sin(elapsed*19)*.25*(1-elapsed/.44):0
      c.save()
      if(ghost)c.globalAlpha=p.legal?.82:.5
      if(!v.active&&(v.kind==='home'||v.net!==-1))c.globalAlpha*=.72
      structure(v.kind,v.active,x,y+22+(ghost?3*sin(t*5)-6:0),k*(1+bounce))
      c.restore()
      if(v.people){
        for(let j=0;j<v.people;j++){
          const a=x+22+j*14,b=y+32+2*sin(t*6+i+j)
          dot('#253c5377',a,y+34,9,4)
          dot(j?'#db5d43':'#44c8de',a,b-5,6,7,navy,2)
          dot('#ffd391',a,b-15,7,7,navy,2)
          line(navy,4,a-6,b-19,a+5,b-20)
        }
      }else if(v.net>=0&&!v.active||v.kind==='home'){
        dot(navy,x+27,y+14,16,16,'#fff2ca',2)
        text('!',x+27,y+14,28,'#ffbf58')
      }
      if(elapsed<.65||p?.affected.includes(i)){
        const q=elapsed<.65?1-elapsed/.65:1
        for(let j=0;j<4;j++){
          const theta=j*1.6+.3+q*.72
          star(x+44*sin(theta),y-10+41*cos(theta),q*(7+3*sin(t*9+j)))
        }
      }
    }
    const [a,b]=point(s.x,s.y)
    if(focus.kind!=='empty'||p){
      const y=b-49+sin(t*5)*3
      poly(navy,a-22,y-11,a+22,y-11,a,y+10)
      poly(gold,a-15,y-8,a+15,y-8,a,y+5)
    }
  }
  function palette(){
    const p=s.preview,unit=city?'入住':base?'开工':'街景'
    const n=occupied()?4:3,selected=s.tiles[s.cursor]
    const board='#122e43',cream='#fff7dc',cool='#99f4dd',salmon='#ff9676'
    rect('#10263b88',689,98,263,437,24)
    rect(board,683,91,263,437,24,'#ffeecc',4)
    const left=ceil(s.remaining)
    dot(cream,717,125,17)
    line(navy,4,717,115,717,125,724,129)
    text(left,769,126,35,left<=12?salmon:cream)
    for(let j=0;j<3;j++)rect('#ffae57',828+j%2*21-(j===2?0:10),126-floor(j/2)*15,20,13,2)
    text(s.money,899,126,36,honey)
    const delta=p?.legal&&p.changed?p.delta:0
    const change=delta>0?'+'+delta:delta?String(delta):''
    const total=base?s.town.output:city?s.town.population:s.town.value
    rect('#23485b',696,155,237,53,14)
    text(unit+' '+total,delta?773:815,182,34,cream)
    if(delta)text(change,888,182,35,delta>0?cool:salmon)
    const h=n===4?61:81
    for(let i=0;i<n;i++){
      const y=212+h*(i+.5),kind=kinds[i]||'remove'
      const active=p&&s.tool===i
      const refund=occupied()&&kind==='remove'
      const value=refund?'+'+costs[selected]:costs[kind]
      const short=costs[kind]-costs[selected]>s.money
      const shade=active?navy:short?salmon:cream
      rect(active?(short||refund?'#fd9c7c':honey):'#1b3b50',696,y-h*.5+3,237,h-6,13)
      if(refund){
        line(shade,6,718,y-11,740,y+11);line(shade,6,718,y+11,740,y-11)
      }else structure(kind,true,732,y+(n===4?18:24),n===4?.52:.68)
      text(names[kind],813,y+1,35,shade)
      text(value,894,y+1,33,active?navy:short?salmon:refund?cool:honey,61)
    }
    const note=p?'↑↓选  ←取消':selected==='rock'?'山岩禁建':occupied()?'确认改建':'确认选址'
    text(note,815,490,33,p?honey:cream,231)
    const under=base?s.town.networks[s.town.cells[s.cursor].net]:null
    let guide
    if(city)guide='住宅挨水塔住 1 人，挨公园再加 1'
    else if(street)guide='屋旁左右种花，上下造池，连屋加分'
    else if(under&&!p)guide='本网余电 '+under.free+'   余矿 '+under.stock+'   总产 '+s.goods
    else guide='相邻联网，风塔供电，矿场供矿，开工得分'
    if(base&&p&&p.kind!=='remove')guide='风塔供 5 电，矿用 1 电，工坊耗 1 电 1 矿'
    if(p&&p.kind==='remove')guide='拆除退 '+(-p.cost)+' 份材料，确认拆除或按左返回'
    if(p&&!p.legal)guide='还缺 '+(p.cost-s.money)+' 份材料，拆除旧建筑可回收'
    if(s.status==='won')guide='小城建成，共有 '+s.town.population+' 位居民'
    if(s.status==='lost')guide='工期结束，距目标还差 '+(target-s.town.score)
    rect(board,21,474,640,55,18,cream,3)
    text(guide,341,502,33,cream,612)
  }
  function draw(ctx){
    c=ctx
    c.save()
    try{
      c.beginPath();c.rect(0,0,960,540);c.clip()
      c.lineCap='round';c.lineJoin='round'
      landscape();buildings();palette()
    }finally{c.restore();c=null}
  }
  return {step,draw,snapshot,reset}
}
