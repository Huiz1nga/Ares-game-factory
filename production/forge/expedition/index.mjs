// 潜湾归航。行囊里的东西要送到灯船才会入账。逻辑固定每秒 60 步。
export function createScene(config){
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
}
