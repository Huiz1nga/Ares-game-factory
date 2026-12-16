// 云端信使. All world-space positions use logical pixels; the player's origin is the soles.
export function createScene(config) {
  const {world='alpine',feel='flow',pattern='sweep',difficulty='normal',seed=1,target=5}=config
  const alpine=world==='alpine', desert=world==='dusk', city=world==='neon', ink=world==='ink'
  const {sin,cos,PI,abs,max,min,floor,round,sqrt}=Math, tau=PI*2
  const clamp=(x,a,b)=>max(a,min(b,x))
  const approach=(x,y,delta)=>x+clamp(y-x,-delta,delta)
  function random(initial) {
    let s=initial>>>0
    return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
  }
  // Layout, decorative painting and transient effects never share a random stream.
  const layout=random(Math.imul(seed,293693)+54629)
  const hard={easy:-1,normal:0,hard:1}[difficulty]
  const zig=pattern==='switch'
  const pads=[]
  const first=zig?236:159
  const base=zig?395:367
  for(let i=0;i<=target;i++){
    const prev=pads[i-1]
    const long=pattern==='pulse'&&i%2===0
    const width=i===0?(zig?228:318):round(184-hard*23+layout()*20+(long?-16:0))
    let x=zig?first-114:-56, y=base
    if(i){
      const jitter=round(layout()*13)-6
      if(zig){
        const center=first+(i%2?262:0)+i*9+jitter+(i%2?1:-1)*hard*7
        x=round(center-width/2)
        y=prev.y-80-hard*5-jitter
      }else{
        const gap=pattern==='pulse'?(long?121:53):77+round(14*sin(i*1.25))
        x=prev.x+prev.width+gap+hard*15+jitter
        y=pattern==='pulse'?base-(long?5:59)+jitter:base-round(92*sin(i*.745))+jitter
      }
    }
    pads.push({x,y,width,cx:i?x+width/2:first})
  }
  const tuning={
    flow:  {speed:306,run:2260,air:1690,brake:2260,drag:1120,gravity:1490,lift:662,grace:.145,buffer:.155},
    snap:  {speed:332,run:4380,air:3180,brake:4700,drag:2820,gravity:1760,lift:716,grace:.102,buffer:.117},
    weight:{speed:319,run:1170,air:930,brake:1050,drag:730,gravity:1450,lift:655,grace:.108,buffer:.133}
  }[feel]
  const grace=tuning.grace-hard*.018, windowTime=tuning.buffer-hard*.018
  const edge=7-hard*2, initialCam=zig?-74:0
  let x,y,vx,vy,on,last,face,clock,stride,buffer,coyote,pressed,status,score,camX,camY
  let effects,streak,fx,landed,jumped,lit,jumps,landings,jumpKind,launchTick,tick,landingX
  function reset(){
    x=first; y=base; vx=vy=0; on=last=0; face=1
    clock=stride=buffer=coyote=0; pressed=false; status='playing'; score=0
    camX=initialCam; camY=0; effects=[]; streak=[]; fx=random(seed+9947)
    landingX=x; landed=jumped=lit=-5; jumps=landings=tick=0; jumpKind=''; launchTick=-99
  }
  reset()
  const sparkColor=ink?'#df4828':city?'#78faff':desert?'#ffe8b4':'#f5ffff'
  function burst(px,py,n,kind){
    for(let i=0;i<n;i++){
      const a=fx()*tau, s=kind===2?64+fx()*176:32+fx()*123, life=.26+fx()*.32
      const dx=cos(a)*s, dy=kind===2?sin(a)*s-64:-abs(sin(a))*s*.63
      effects.push({x:px+dx*.046,y:py+dy*.046,dx,dy,life,left:life,kind,size:2+fx()*4})
    }
  }
  function launch(type,held){
    vy=-tuning.lift*(held?1:.54)
    jumps++; jumpKind=type; jumped=clock; on=-1; coyote=buffer=0
    burst(x,y,8,0)
  }
  function step(dt,input={}){
    if(status!=='playing'||dt<=0)return
    dt=min(1/30,dt)
    tick++;clock+=dt
    const held=!!(input.action||input.up)
    const axis=Number(!!input.right)-Number(!!input.left)
    if(held&&!pressed){buffer=windowTime;launchTick=tick}
    if(!held&&pressed&&vy<-234)vy*=.51
    pressed=held
    if(on>=0)coyote=grace
    if(buffer>0&&coyote>0)launch(on<0?'coyote':'ground',held)
    const force=axis?(on>=0?tuning.run:tuning.air):(on>=0?tuning.brake:tuning.drag)
    vx=approach(vx,axis*tuning.speed,force*dt)
    if(axis)face=axis
    x+=vx*dt
    if(on>=0){
      const p=pads[on]
      if(x<p.x-edge||x>p.x+p.width+edge)on=-1
      else stride+=abs(vx)*dt*.068
    }
    if(on<0){
      const old=y
      vy=min(973,vy+tuning.gravity*dt*(held&&abs(vy)<94?.72:1))
      y+=vy*dt
      // One-way platforms. Find the first surface crossed, even on a fast descent.
      let hit=-1
      if(vy>0)for(let i=0;i<pads.length;i++){
        const p=pads[i]
        if(old<=p.y&&p.y<=y&&x>=p.x-edge&&x<=p.x+p.width+edge&&
          (hit<0||p.y<pads[hit].y))hit=i
      }
      if(hit>=0){
        on=last=hit; landingX=x; y=pads[on].y; vy=0; landed=clock; landings++
        burst(x,y,12,1)
        if(buffer>0)launch('buffer',held)
      }
    }
    coyote=max(0,coyote-dt); buffer=max(0,buffer-dt)
    const next=pads[score+1]
    if(next&&abs(x-next.cx)<=39-hard*4&&abs(y-next.y+13)<=40){
      score++;lit=clock
      burst(next.cx,next.y-49,22,2)
      if(score===target)status='won'
    }
    // Follow the last safe ledge, never the full downward fall.
    const follow=zig?initialCam+last*9:max(0,x-262+vx*.113)
    camX+=(follow-camX)*(1-Math.exp(-5.8*dt))
    camY+=(pads[last].y-base-camY)*(1-Math.exp(-5.2*dt))
    if(y>camY+604||x<camX-52||x>camX+1012)status='lost'
    if(on<0&&abs(vx)>90)streak.push({x,y,left:.15})
    for(const s of streak)s.left-=dt
    while(streak.length&&streak[0].left<=0)streak.shift()
    for(const p of effects){
      p.left-=dt;p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=dt*(p.kind===2?402:311)
    }
    effects=effects.filter(p=>p.left>0)
  }
  function snapshot(){
    const p=pads[score+1], dir=p&&x>p.cx?'左':'右'
    const hint=status==='won'?'星印收齐了！':status==='lost'?'跌出云层，重开再试。':
      on<0?'空中可左右修正，松开跳跃可降低高度。':
      on===score+1?'向'+dir+'走近星印。':'向'+dir+'助跑，按住跳跃跨过缺口，收集星印。'
    return {status,score,target,hint,x,y,vx,vy,grounded:on>=0,platform:on,lastPlatform:last,
      cameraX:camX,cameraY:camY,tick,jumps,landings,jumpKind,coyote,buffer,
      nextX:p?.cx??null,nextY:p?.y??null,lastPress:launchTick,
      platforms:pads.map((a,i)=>({...a,collected:i>0&&i<=score}))}
  }

  // Painter's units match the physics coordinates. Cache just the two large
  // scenic washes; their offsets are independent of the collision surfaces.
  let g
  const layers=[]
  const white='#fffdf1', dark='#122039'
  const shade=alpine?'#173654':desert?'#422034':ink?'#203334':'#10152f'
  const accent=city?'#64fdff':ink?'#e34a37':desert?'#ffe0a2':'#eaffff'
  const air=random(seed*93+523)
  const dust=Array.from({length:city?84:47},()=>[air()*1010,air()*580,air(),air()])
  function rect(color,x,y,w,h){
    g.fillStyle=color;g.fillRect(x,y,w,h)
  }
  function oval(color,x,y,w,h=w,angle=0){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,angle,0,tau);g.fill()
  }
  function polygon(color,...p){
    g.fillStyle=color;g.beginPath();g.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
    g.closePath();g.fill()
  }
  function stroke(color,width,...p){
    g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
    g.stroke()
  }
  function arc(color,width,x,y,r,a=0,b=tau){
    g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.arc(x,y,r,a,b);g.stroke()
  }
  function curve(color,width,...p){
    g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=6)g.bezierCurveTo(...p.slice(i,i+6))
    g.stroke()
  }
  function wash(y0,y1,...colors){
    const grad=g.createLinearGradient(0,y0,0,y1)
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c))
    return grad
  }
  function glow(x,y,r,color){
    const gradient=g.createRadialGradient(x,y,0,x,y,r)
    gradient.addColorStop(0,color);gradient.addColorStop(1,color.slice(0,7)+'00')
    rect(gradient,x-r,y-r,2*r,2*r)
  }
  function layer(id,w,h,top,scroll,render){
    const dx=round(max(0,camX-initialCam)*scroll),dy=round(camY*scroll)
    const r=random(seed*941+103*id)
    if(typeof OffscreenCanvas!=='undefined'){
      if(!layers[id]){
        const baseCtx=g,canvas=new OffscreenCanvas(w,h)
        g=canvas.getContext('2d')
        g.lineCap=g.lineJoin='round'
        g.translate(0,top);render(r,w)
        layers[id]=canvas;g=baseCtx
      }
      g.drawImage(layers[id],-dx,-top-dy)
    }else{
      g.save();g.translate(-dx,-dy);render(r,w);g.restore()
    }
  }
  function cloud(r,x,y,w,c){
    g.save();g.translate(x,y);g.scale(w/160,w/160)
    for(let i=0;i<11;i++){
      const b=r()*136
      oval(c,b,-r()*13*sin(PI*b/136),10+r()*25,2+r()*6,-.055)
    }
    polygon(c,-45,8,134,-8,191,-6,90,3)
    g.restore()
  }
  function fir(x,y,h,c,tint){
    g.save();g.translate(x,y);g.scale(h/100,h/100)
    stroke(c,4,0,0,1,-91)
    for(let i=0;i<7;i++){
      const w=24-i*2.83,b=-7-i*11
      polygon(c,-w,b,-w*.6,b-9,0,b-32,w*.65,b-9,w,b-3,5,b-5,3,b-2,-3,b-5)
      if(tint)polygon(tint,-w,b,-w*.6,b-9,0,b-32,-2,b-13,4,b-10,-6,b-11,-9,b-6)
    }
    g.restore()
  }
  // Broken skylines, folded facets and glacier streaks instead of repeated cones.
  function glacier(r,x,y,w,h,far){
    g.save();g.translate(x,y);g.scale(w/200,h/200)
    const light=far?'#e9f6f3':'#fff8e6',mid=far?'#a0cddc':'#94ccdc'
    const shadow=far?'#81b3cd':'#538bb2'
    const rim=[-213,200,-171,130,-130,112,-91,69,-80,76,-54,35,-43,40,-12,11,0,0,
      19,21,27,17,62,57,88,78,101,78,163,151,181,151,224,200]
    const points=[]
    for(let i=0;i<rim.length;i+=2){
      if(i)points.push((rim[i-2]+rim[i])*.5+r()*6,(rim[i-1]+rim[i+1])*.5-r()*8)
      points.push(rim[i],rim[i+1])
    }
    polygon(wash(0,221,light,mid,shadow),...points)
    polygon(wash(0,188,mid,shadow),0,0,27,24,61,62,99,87,147,145,203,199,-73,213,-28,154,-8,108,-27,87,-10,65,-15,48,-1,32,-6,22)
    polygon(light,0,0,-4,31,5,43,-4,45,-30,80,-11,71,-21,100,-80,149,-48,89,-76,104,-51,68,-59,69)
    polygon(mid,-54,38,-44,53,-101,124,-115,129,-76,86,-87,84)
    polygon(light,26,18,41,43,48,48,60,78,48,64,49,78,31,56,35,52,16,32)
    polygon(light,100,78,114,111,111,100,141,142,126,112)
    for(let j=0;j<32;j++){
      const a=(r()-.5)*220,b=abs(a)*.75+15+r()*83
      const side=a>0?1:-1, length=3+r()*43
      polygon(a>0?'#e5fffc40':'#5284a53f',a,b,a+length*side*.45,b+length*.6,a+length*side,b+length,a+side*2,b)
    }
    g.restore()
  }
  function alps(r,w){
    for(let i=0;i<9;i++)glacier(r,i*165-5,118+r()*85,128+r()*76,189,true)
    rect(wash(125,320,'#c9f9ff00','#c7edf2bd'),0,125,w,400)
    glacier(r,104,78,259,271,false)
    glacier(r,329,157,194,229,false)
    glacier(r,555,94,278,274,false)
    glacier(r,914,133,236,241,false)
    glacier(r,1124,71,244,264,false)
    rect(wash(165,340,'#a5daec00','#a0dae5','#d7eef0'),0,165,w,445)
    for(let i=0;i<9;i++)cloud(r,r()*1190-60,184+r()*88,120+r()*212,'#fffef52d')
  }
  function mesa(r,x,y,w,height,c,d){
    g.save();g.translate(x,y);g.scale(w/120,height/180)
    polygon(c,-54,5,-31,4,-28,0,35,0,39,7,52,7,55,67,62,91,64,116,94,157,155,180,-164,180,-72,136,-57,69)
    polygon(d,-53,6,-7,2,-9,17,-14,23,-14,87,-28,103,-54,159,-115,169,-68,127,-56,61)
    for(let j=0;j<12;j++){
      const u=r()*99-50
      rect(j%3===1?'#ffe7a323':'#60233732',u,9+r()*34,2+r()*5,20+r()*72)
    }
    for(let j=0;j<6;j++)rect('#ffc17a40',-53,9+j*11,105,1+r()*2)
    g.restore()
  }
  function sands(r,w){
    for(let i=0;i<11;i++)mesa(r,i*131,185+r()*69,39+r()*136,140,'#d37960','#ffa468')
    rect(wash(156,310,'#ffc57800','#ffb961aa'),0,156,w,420)
    mesa(r,69,109,130,224,'#8e4758','#de7053')
    mesa(r,202,181,48,173,'#984b51','#ed8653')
    mesa(r,493,209,91,155,'#a65352','#ea7f4f')
    mesa(r,549,187,32,166,'#a55459','#e07c51')
    mesa(r,1006,129,125,199,'#874159','#d6644d')
    // Wind-cut natural sandstone arch.
    g.save();g.translate(851,192)
    g.beginPath();g.moveTo(-103,152);g.lineTo(-60,31)
    g.bezierCurveTo(-45,-4,67,-29,92,19);g.lineTo(126,155)
    g.lineTo(63,152);g.bezierCurveTo(65,-38,-43,3,-43,145)
    g.closePath();g.fillStyle='#a74b49';g.fill()
    curve('#ed8351',8,-89,126,-62,71,-82,13,22,1)
    g.restore()
    rect(wash(217,389,'#f6935f00','#ef925a','#ffc378'),0,217,w,390)
  }
  function tower(r,x,y,w,h,base,lit,detail){
    const side=round(w*.29)
    rect(base,x,y,w,h)
    rect('#0a10344d',x,y,side,h)
    rect(lit,x+w-2,y,2,h)
    if(r()>.48){
      rect(base,x+w*.27,y-11,w*.46,11)
      stroke(base,2,x+w*.55,y,x+w*.55,y-43)
      oval('#ff8e96',x+w*.55,y-43,2)
    }
    if(!detail)return
    for(let u=side+4;u<w-4;u+=7){
      if(r()<.26)rect('#120b322e',x+u,y,3,h)
      for(let b=6;b<h-8;b+=9){
        if(r()<.37)rect(r()>.6?'#ffb4ae7f':lit,x+u,y+b,3.6,2+r()*2)
      }
    }
    if(w>51){
      rect('#10112d99',x+side-6,y+11,8,74)
      rect('#f875e9',x+side-5,y+12,5,67)
      for(let j=0;j<5;j++)rect('#17143a',x+side-6,y+16+j*12,7,4)
    }
  }
  function skyline(r,w){
    for(let i=0;i<206;i++)oval('#b6eefb8c',r()*w,r()*249,r()*.92)
    for(let i=0;i<3;i++)for(let x=-18;x<w;){
      const bw=13+r()*47,py=165+45*i+r()*97
      tower(r,x,py,bw,313,['#69549e','#534986','#44447e'][i],'#c294ff78',i>0)
      x+=bw-3
    }
    const spire=(x,y)=>{
      polygon('#342955',x-32,362,x-14,y+94,x-9,y+53,x-2,y,x+5,y+53,x+13,y+85,x+19,362)
      for(let j=0;j<4;j++){
        oval('#4d3b7e',x,y+70+j*6,29-j*2,8)
        arc(j%2?'#97f8ff':'#ff86cd',2,x,y+34,44+j*5,1.17,1.99)
      }
      stroke('#92eaff',2,x-2,y+16,x-3,y+60)
      oval('#ff99af',x-1,y,3)
      glow(x-1,y,25,'#ff599dca')
    }
    spire(474,42);spire(1059,73)
    for(const a of [[42,118,78],[121,185,46],[522,177,39],[864,129,71],[938,198,52]]){
      tower(r,...a,356,'#222151','#5d8ed6c7',true)
    }
    rect(wash(176,393,'#f857d500','#f869af6b','#423578'),0,176,w,441)
  }

  function pine(r,x,y,h,c){
    g.save();g.translate(x,y);g.scale(h/100,h/100)
    const side=r()>.5?1:-1
    g.scale(side,1)
    polygon(c,-5,1,3,-26,-9,-47,-3,-62,-8,-74,5,-95,0,-75,4,-61,-2,-44,10,-28,4,0)
    for(let i=0;i<4;i++){
      const j=i%2?1:-1,dx=(i===3?12:24+r()*17)*j,dy=-40-i*18
      stroke(c,3,-1,dy+11,dx*.77,dy+7,dx,dy)
      for(let k=0;k<7;k++)oval(c,dx+(r()-.5)*38,dy-r()*10,9+r()*8,3+r()*5)
    }
    g.restore()
  }
  function crag(r,x,y,w,h,c,low){
    const points=[]
    for(let i=0;i<=56;i++){
      const u=i/28-1
      const cut=sin(u*13)*.058+sin(u*29)*.019+r()*.032
      const a=x+u*w+cut*w,b=y+h*(1-Math.pow(1-u*u,3.3)+cut+.10*cos(u*7))
      points.push(a,b)
      if(i%5===0&&i>5&&i<48&&r()>.26)pine(r,a,b+4,10+r()*17,c)
    }
    polygon(wash(y,y+h,c,low),...points,x+w,y+h+130,x-w,y+h+130)
    for(let j=6;j<51;j++){
      const a=points[j*2],b=points[j*2+1]
      polygon(j%2?'#182f3216':'#cce5db22',a,b,a+r()*6,b+h*.28,a-w*.09,b+h*.47*r(),a-5,b+4)
    }
  }
  function pagoda(x,y,s,c){
    g.save();g.translate(x,y);g.scale(s,s)
    stroke(c,3,0,-55,0,-124)
    for(let i=0;i<4;i++){
      const w=24-3*i,b=-i*22
      rect(c,-w*.71,b-19,w*1.42,24)
      for(let j=-1;j<=1;j++)rect('#ebc192',j*6-1.35,b-14,2.7,8)
      polygon(c,-w-12,b-25,-w+1,b-22,-3,b-33,0,b-39,3,b-33,w-1,b-22,w+12,b-25,w+4,b-18,-w-4,b-18)
    }
    g.restore()
  }
  function karst(r,w){
    for(let i=0;i<10;i++)crag(r,-17+i*132,101+r()*92,96+r()*115,225,'#99b4ab','#dfdfcd')
    rect(wash(114,276,'#faf2d300','#f7f1d9d9'),0,114,w,502)
    crag(r,45,62,182,273,'#4c7375','#eee8cf')
    crag(r,180,165,83,178,'#789b8f','#d3dbcc')
    crag(r,472,146,192,210,'#72928c','#dbddc9')
    crag(r,534,172,83,221,'#516e69','#d6d9c1')
    crag(r,886,105,136,245,'#547e79','#e9e6cd')
    crag(r,951,113,96,202,'#527877','#dee1cb')
    crag(r,1070,167,154,255,'#458182','#efeacc')
    stroke('#f9f6da9c',4,482,184,484,237,471,326)
    stroke('#f9f6da8a',1,489,187,488,237,475,321)
    pagoda(530,199,.68,'#354f4a')
    for(let i=0;i<14;i++)cloud(r,r()*w,165+r()*125,162+r()*313,'#fcf9e338')
    rect(wash(206,335,'#fbf7de00','#ecebd7'),0,206,w,420)
  }
  function sky(r,w){
    const colors=alpine?['#166297','#298dc0','#85d6ec','#ffdba9','#ededce']:
      city?['#070d23','#171c48','#393578','#9e4f9b','#f28aae']:
      desert?['#552c61','#924466','#e86a50','#ffb755','#ffe4a1']:
      ['#c6d1be','#e3dfc9','#f3ecd1','#fff5db','#f2ead4']
    rect(wash(-91,294,...colors),0,-110,w,740)
    const a=city?701:ink?675:desert?694:716,b=city?113:ink?93:desert?155:107
    const radius=alpine?42:desert?98:city?75:50
    glow(a,b,radius*3,ink?'#fff7dda9':city?'#fb76d87f':'#fff9b5f3')
    if(ink)oval('#d6593d',a,b,radius)
    else{
      const disc=city?wash(b-radius,b+radius,'#d6fcff','#bb9ff5','#db68ee'):
        desert?wash(b-radius,b+radius,'#fffbc2','#ffdb66'):white
      oval(disc,a,b,radius)
      arc(city?'#8bdbff74':'#fff7d977',1.6,a,b,radius+12)
      if(city){
        arc('#48f2ff88',2,a,b,92,.1,2.95)
        arc('#48f2ff88',2,a,b,92,3.4,5.92)
        for(let i=0;i<10;i++){
          const d=2+i*7
          const rw=sqrt(radius*radius-d*d)
          rect('#45316c',a-rw,b+d,rw*2,1+i*.28)
        }
      }
      if(alpine){
        arc('#ffffff29',1,a,b,88)
        polygon('#fffbe42a',a+5,b,a-74,268,a-180,273)
        polygon('#fffbe432',a,b,a-192,280,a-253,257)
      }
    }
    if(!city){
      for(let i=0;i<14;i++)cloud(r,r()*w-113,r()*164-12,61+r()*215,ink?'#fcf7e244':desert?'#ffcb8952':'#fffdf979')
      for(let i=0;i<32;i++){
        const xx=r()*w,yy=15+r()*182
        polygon(ink?'#fffceb58':'#fff9e457',xx,yy,xx+30,yy-2,xx+45+r()*162,yy-7,xx+50,yy-1)
      }
    }
    if(alpine)alps(r,w)
    else if(city)skyline(r,w)
    else if(desert)sands(r,w)
    else karst(r,w)
    if(ink)for(let i=0;i<10046;i++)rect(i%2?'#45410d0f':'#fffff038',r()*w,r()*605-82,r()*3,r()+.4)
  }
  function woods(r,w,front){
    const top=front?392:284
    const c=front?'#22546b':'#467f96'
    const h=x=>top-46*sin(x*.008+1)-31*cos(x*.014+front*2)+11*sin(x*.0407)
    const p=[]
    for(let x=-8;x<w+25;x+=18)p.push(x,h(x))
    polygon(wash(top-48,top+171,c,front?'#123553':'#84b7bf'),...p,w,670,-10,670)
    for(let x=-20;x<w+20;x+=3+r()*16){
      const y=h(x)
      const s=front?21+r()*65:12+r()*41
      fir(x,y+16,s,c,front?'#39748a':'#699fb2')
    }
  }
  function dunes(r,w){
    for(let j=0;j<5;j++){
      const points=[]
      const top=x=>287+54*j+sin(x*.009+2*j)*31+sin(x*.018+j)*12+8*cos(.004*x)
      for(let x=-12;x<w+17;x+=12)points.push(x,top(x))
      polygon(wash(263+j*53,373+j*55,['#ffd284','#ffae55','#f78340','#c45338','#703348'][j],
        ['#dc663d','#c9593c','#a53934','#772535','#391e35'][j]),...points,w,693,-10,693)
      for(let x=-270+j*145;x<w;x+=480){
        const px=x+276,py=top(px)
        g.beginPath();g.moveTo(px,py)
        g.bezierCurveTo(px-79,py+6,px-56,py+62,px-200,py+103)
        g.bezierCurveTo(px-40,py+91,px-21,py+23,px+120,py+44)
        g.closePath();g.fillStyle='#9a233853';g.fill()
      }
      for(let i=0;i<38;i++){
        const x=r()*w,b=top(x)+5+r()*43
        stroke('#ffc7794d',1,x,b,x+r()*45,b-2)
      }
    }
  }
  function viaduct(r,w){
    for(let x=-10;x<w;){
      const bw=30+r()*86
      tower(r,x,298+r()*115,bw,363,'#192248','#4e6dd5',true);x+=bw+5
    }
    // Rear suspended rail and two luminous tracks.
    g.save();g.globalAlpha=.57;g.translate(0,360);g.rotate(-.14)
    for(let x=-90;x<w+90;x+=320){
      stroke('#26244d',4,x,-146,x,5,x+322,4,x+322,-145)
      curve('#372451',2,x,-143,x+95,8,x+220,8,x+320,-143)
      for(let i=1;i<16;i++){
        const t=i/16
        rect('#372451',x+t*320,-142+449*t*(1-t),1.5,143-449*t*(1-t))
      }
      rect('#1c2148',x-9,-142,18,505)
      rect('#3f467b',x-7,-135,6,490)
      rect('#f87dc0',x-7,-133,4,68)
      oval('#ffc9d9',x,-145,3)
    }
    rect('#131e44',-35,0,w+100,14)
    rect('#9285dd',-35,0,w+100,1.5)
    rect('#a63e81',-35,8,w+100,1)
    for(let i=0;i<w/17;i++)rect('#85edfe96',i*17,11,9,3)
    g.restore()
    rect(wash(268,571,'#1b163200','#483066ae','#14152f'),0,268,w,422)
    for(let x=-10;x<w;){
      const bw=24+r()*70
      tower(r,x,444+r()*108,bw,222,'#121433','#3961a8b2',true)
      x+=bw+6
    }
    rect(wash(447,588,'#0d153000','#0b1126c4'),0,447,w,220)
  }
  function middle(r,w){
    if(alpine){
      woods(r,w,0)
      rect(wash(282,402,'#e9fafe00','#b2e0ebd3'),0,282,w,355)
      woods(r,w,1)
      rect(wash(388,613,'#2a526000','#132949'),0,388,w,277)
    }else if(desert)dunes(r,w)
    else if(city)viaduct(r,w)
    else{
      crag(r,-14,185,217,293,'#26464b','#98aba1')
      crag(r,1041,174,283,290,'#1b4049','#aec0af')
      crag(r,646,282,215,147,'#618c89','#bfd8c5')
      crag(r,1380,229,178,284,'#203b49','#bdd1b9')
      rect(wash(262,418,'#eee7c800','#faf3db','#bbc8b7'),0,262,w,411)
      for(let i=0;i<58;i++){
        const xx=r()*w,yy=388+r()*187
        polygon('#f7f6d787',xx,yy,xx+67,yy-1,xx+84+r()*94,yy,xx+r()*47,yy+2)
      }
      // A little sail leaves a broken reflection on the paper wash.
      for(const sx of [573,1126]){
        const sy=439+(sx%13)
        polygon('#49645f',sx-16,sy,sx+15,sy,sx+7,sy+5,sx-9,sy+5)
        stroke('#536763',1,sx,sy,sx,sy-30)
        polygon('#9b5b47',sx-1,sy-29,sx-10,sy-6,sx-1,sy-5)
        polygon('#577069',sx+1,sy-25,sx+12,sy-7,sx+1,sy-6)
        for(let i=0;i<10;i++)stroke('#46666659',.9,sx-10+r()*10,sy+9+i*2,sx+9-i*.7,sy+9+i*2)
        stroke('#fff8d8',1,sx-29,sy+6,sx+17,sy+6)
      }
      pine(r,0,466,277,'#123736')
      pine(r,w*.84,551,276,'#163231')
      for(let j=0;j<8;j++){
        const x=r()*w,y=491+r()*116
        crag(r,x,y,162+r()*63,194,'#2d5151','#111b2a')
      }
    }
  }

  function cactus(x,y,h){
    g.save();g.translate(x,y);g.scale(h/65,h/65)
    stroke('#592c41',12,0,1,0,-62)
    stroke('#793846',7,1,0,1,-60)
    stroke('#51293e',8,-16,-48,-16,-33,-13,-29,0,-29)
    stroke('#51293e',9,14,-39,14,-22,11,-18,0,-18)
    stroke('#ec9563',1.6,17,-37,17,-20,13,-18)
    stroke('#f49660',2,4,-60,4,-30)
    oval('#fb463e',-16,-53,4,6,-.5)
    oval('#ff9a4f',-13,-54,2,4,.5)
    g.restore()
  }
  function flag(px,py,h,dir){
    g.save();g.translate(px,py);g.scale(dir,1)
    stroke(shade,4,0,2,0,-h)
    stroke(accent,1.3,-1,1,-1,-h)
    oval('#fa9537',0,-h,4)
    const wave=sin(clock*4)*4
    polygon('#ad2b37',1,-h+8,47,-h+6+wave,39,-h+16+wave,48,-h+24+wave,15,-h+27,1,-h+24)
    polygon('#ff5a37',1,-h+5,14,-h+9,43,-h+5+wave,34,-h+14+wave,40,-h+21+wave,15,-h+24,1,-h+21)
    polygon('#fff0ac',7,-h+14,15,-h+11,21,-h+15,14,-h+19)
    g.restore()
  }
  function tuft(r,x,y,c){
    for(let t=0;t<6;t++){
      polygon(c,x-2,y,x+(r()-.5)*23,y-r()*13-2,x+2,y)
    }
  }
  function rock(w,depth,r){
    const mid=alpine?'#367491':ink?'#476053':'#9e4542'
    const bright=alpine?'#79b7c5':ink?'#8f9d7f':'#ed7840'
    const low=alpine?'#14273f':ink?'#13282b':'#4c203a'
    const edgePath=[0,1,w,1,w-2,16,w-11,27,w-14,26,w-18,depth*.49]
    for(let i=9;i>=1;i--){
      const d=depth*(.43+sin(i*.314)*.38+.23*r())
      edgePath.push(w*i/10+4,d,w*i/10-4,d-6-r()*6)
    }
    edgePath.push(12,depth*.47,7,16,3,17)
    polygon(wash(6,depth,mid,shade,low),...edgePath)
    g.save();g.clip()
    for(let j=0;j<w+30;j+=14+r()*11){
      const h=(.23+r()*.83)*depth
      polygon(r()>.48?mid:low,j,6,j+24,13,j+21,h*.56,j+5,h,j-7,h*.49)
      polygon(r()>.55?bright:'#d2faff31',j,6,j+10,10,j,h*.5,j+6,h,j-9,h*.36)
      stroke('#0c112e53',1.4,j+13,15,j+12,h*.54,j+4,h*.7)
    }
    if(desert){
      for(let j=18;j<depth;j+=6+r()*12){
        const dy=r()*9
        polygon('#ff9b5248',0,j+dy,w*.72,j,w,j-3,w,j+2,0,j+dy+2+r()*7)
        stroke('#45163294',1,0,j-2,w,j-6)
      }
    }else if(ink){
      for(let j=0;j<35;j++){
        const u=r()*w
        stroke('#101f2390',r()*3,u,10,u-7,19+r()*35)
      }
    }
    rect(wash(9,30,'#0c12276e','#0c122700'),0,9,w,20)
    g.restore()
    polygon(shade,0,2,w,2,w-3,16,w-35,19,w-73,14,59,19,5,16)
    if(alpine)for(let j=6;j<w-9;j+=7+r()*29){
      const bottom=zig?17+r()*15:19+r()*44
      polygon('#77ceed',j,10,j+12,10,j+4,bottom)
      polygon('#dcfcff',j,11,j+5,11,j+4,bottom)
    }
    const lip=desert?'#ffb04b':ink?'#849b56':'#9bddf5'
    const surface=desert?'#ffe097':ink?'#e1dc9c':'#fbffff'
    polygon(lip,-1,0,w+1,0,w+2,8,w-3,13,w*.72,11,w*.58,16,w*.49,13,17,14,-2,11)
    polygon(surface,-1,0,w+1,0,w,5,w*.86,8,w*.73,5,w*.48,7,w*.32,5,w*.12,10,-2,6)
    for(let j=2;j<w-8;j+=7+r()*17){
      if(alpine)oval('#f9ffff',j+5,3,5+r()*7,3+r()*2)
      else stroke(desert?'#b8552d':'#587140',1.5,j,7,j+6,7)
    }
  }
  function gantry(w,r){
    const depth=zig?34:48
    polygon('#080f24',0,0,w,0,w-1,18,w-10,19,w-21,depth,18,depth,8,22,0,19)
    for(let k=12;k<w-20;k+=26){
      polygon('#243460',k,13,k+22,13,k+15,depth-7,k+7,depth-7)
      stroke('#635592',2,k+4,19,k+17,19,k+9,depth-9)
      if(r()>.5)rect('#6de9f5',k+8,20,8,2)
    }
    if(!zig){
      curve('#13102c',4,17,35,31,72,w-35,94,w-27,29)
      curve('#29204f',2,47,38,72,89,w-46,79,w-29,36)
    }
    rect('#413868',9,depth-5,w-18,5)
    rect('#f85ac7',23,depth-2,w-46,2)
    rect('#324675',-2,0,w+4,15)
    rect('#0b1943',2,4,w-4,9)
    for(let j=7;j<w-5;j+=14)rect('#5ffaff',j,6,9,3)
    for(let i=0;i<3;i++)polygon('#ffb645',w*.5-24+14*i,11,w*.5-17+14*i,4,w*.5-10+14*i,4,w*.5-17+14*i,11)
    rect('#c3ffff',-1,0,w+2,4)
    glow(6,5,27,'#39eaff9c');glow(w-6,5,27,'#39eaff9c')
    for(const k of [26,w-26]){
      rect('#090f2a',k-10,depth,20,5)
      rect('#ffc4f7',k-7,depth+5,14,3)
      glow(k,depth+9,26,'#f72dfea5')
    }
  }
  function platform(p,i){
    const r=random(seed*61+i*805)
    const w=p.width
    g.save();g.translate(p.x,p.y)
    if(i===last){
      const t=clock-landed
      g.translate(0,5*sin(t*28)*Math.exp(-t*12))
    }
    const west=zig&&i%2
    const side=west?w-27:27
    if(!i){
      if(alpine){
        fir(68,4,135,'#183553','#badfed');fir(107,3,81,'#285374','#e5fcff')
      }else if(desert){
        cactus(74,4,88);cactus(109,5,47)
      }else if(ink)pine(r,61,9,126,'#132f31')
      else{
        rect('#151939',69,-105,11,106);rect('#3c4578',70,-105,5,105)
        for(let j=0;j<3;j++){
          const b=-99+j*20
          polygon('#5cfbff',63,b,84,b,84,b+3,63,b+3)
        }
        stroke('#101533',4,104,0,104,-45,66,-45)
        rect('#e753b0',82,-39,21,6)
      }
      flag(zig?37:137,0,73,1)
    }else if(i===target)flag(side,0,zig?63:79,west?-1:1)
    else if(!zig){
      if(alpine)fir(side,2,38+r()*48,'#205071','#d6f0fa')
      if(desert)cactus(side,1,32+r()*24)
      if(ink&&i%2===1)pine(r,side,4,47+r()*22,'#26423e')
      if(city){
        stroke('#171636',4,side,0,side,-28)
        oval('#72ffff',side,-28,4)
        glow(side,-28,14,'#64faffb2')
      }
    }
    if(!city){
      for(let k=0;k<7;k++){
        const u=r()>.5?r()*29+2:w-3-r()*31
        if(ink||desert)tuft(r,u,2,ink?'#577151':'#cc542c')
        else oval('#e6fbff',u,2,7+r()*6,3+r()*4)
      }
      rock(w,zig?43:(!i?245:92+r()*54),r)
    }else gantry(w,r)
    if(i<target){
      const exit=zig&&i%2?-1:1
      g.save();g.translate(exit>0?w-18:18,9);g.scale(exit,1)
      for(const a of [-11,-3])stroke(city?'#fff8a9':ink?'#a73b29':'#733441',2.7,a,-3,a+3,0,a,3)
      g.restore()
    }
    g.restore()
  }

  function star(x,y,r,c){
    polygon(c,x,y-r,x+r*.29,y-r*.29,x+r*.78,y,x+r*.29,y+r*.29,
      x,y+r,x-r*.29,y+r*.29,x-r*.78,y,x-r*.29,y-r*.29)
  }
  function mark(p,i){
    const active=i===score+1
    const px=p.cx,py=p.y-49+sin(clock*3.9+i)*4
    if(i<=score){
      const t=clock-lit
      oval('#23344d6b',px,p.y-1,14,3)
      oval('#fff6a3',px,p.y-2,9,2)
      if(i===score&&t<.53){
        g.save();g.globalAlpha=1-t/.53
        arc('#fffac5',3,px,py,16+t*112)
        arc('#ffb835',1,px,py,10+t*92)
        g.restore()
      }
      return
    }
    g.save();g.translate(px,py)
    const pulse=sin(clock*4+i)
    const size=(active?1.02:.78)+pulse*.04
    g.scale(size,size)
    if(active){
      glow(0,0,58,'#ffed73d0')
      glow(0,0,30,'#fff3a6ef')
      for(let j=0;j<3;j++){
        const a=j*tau/3+clock*.96
        arc('#fff8cc',1.6,0,0,26,a,a+1.49)
        oval('#ffdc5e',cos(a)*26,sin(a)*26,2.2)
      }
    }
    oval('#553248',0,0,15)
    arc('#ffc137',3,0,0,15)
    star(0,0,22,'#6e4035')
    star(0,0,19,'#ffbe22')
    polygon('#fff3ac',0,-19,5,-5,0,0,-15,0,-5,-5)
    polygon('#e76c15',0,19,5,5,15,0,0,0)
    star(0,0,8,'#ffffed')
    star(14,-17,active?5:3,white)
    g.restore()
  }
  function courier(){
    const grounded=on>=0, speed=abs(vx)/tuning.speed
    const run=grounded?speed:0, walk=sin(stride)
    const bounce=clock-landed, lift=clock-jumped
    const settle=grounded?sin(bounce*33)*Math.exp(-bounce*13):0
    const spring=grounded?5*sin(bounce*28)*Math.exp(-bounce*12):0
    const stretch=1-.32*settle+.14*Math.exp(-lift*10)
    const sway=grounded?sin(clock*3.3)*1.12-abs(walk)*run*3:0
    const lean=clamp(vx*face/2200,-.16,.17)
    let shadow
    for(const p of pads)if(x>=p.x&&x<=p.x+p.width&&p.y>=y-1&&(!shadow||shadow.y>p.y))shadow=p
    if(shadow){
      const d=shadow.y-y
      g.save();g.globalAlpha=clamp(1-d/220,0,1)
      oval('#15223a71',x,shadow.y+2+spring,26,4)
      oval('#0f1a39a6',x,shadow.y+1+spring,15,2)
      g.restore()
    }
    g.save();g.translate(x,y+spring)
    g.scale(face*(2-stretch),stretch)
    const t=clock*7
    // Far boot, satchel and scarf are drawn behind the coat.
    function boot(sign){
      const dx=grounded?sign*(7+walk*12*run):sign*(11+(vy>0?4:0))
      const y1=grounded?-4-min(1,max(0,cos(stride)*sign))*run*9:(sign===1?-6:-15)
      stroke(dark,8,sign*4,-16+sway,dx,y1)
      oval(dark,dx+1,y1,8,5)
      oval(sign>0?'#b4532a':'#7e3533',dx+1,y1-1,6,3.3)
      stroke('#ffc262',1.7,dx-4,y1+2,dx+6,y1+2)
    }
    boot(-1)
    g.save();g.translate(0,sway)
    g.rotate(lean)
    const tail=22+speed*23
    const band=-34+sin(t)*3+clamp(-vy*.029,-17,17)
    curve('#781e33',10,-8,-34,-24,-43,-tail+7,band-6,-tail-6,band-1)
    curve('#f03d28',8,-8,-35,-24,-44,-tail+7,band-7,-tail-6,band-2)
    polygon('#ff6230',-tail-3,band-7,-tail-16,band-6,-tail-11,band-3,-tail-14,band+2,-tail-3,band+1)
    curve('#ffad41',2,-9,-38,-19,-44,-tail+1,band-8,-tail-8,band-5)
    curve('#d22d2e',4,-9,-34,-24,-36,-tail+7,band+14,-tail-5,band+9)
    oval('#192238',-13,-23,9,13,.19)
    oval('#99502a',-14,-23,7,10,.19)
    stroke('#ffd182',2,-19,-25,-14,-21,-8,-24)
    // Cropped jacket and crossbody strap.
    oval(dark,0,-23,15,16)
    oval('#108e96',0,-23,13,13)
    oval('#7fe1cf',7,-22,5,10)
    stroke('#23304a',4,-7,-31,9,-15)
    stroke('#ffb453',1.7,-8,-31,8,-15)
    polygon('#f45725',-12,-36,15,-35,11,-29,-10,-30)
    const armX=grounded?-12-walk*10*speed:-21,armY=grounded?-19+cos(stride)*speed*5:-30+vy*.009
    stroke(dark,10,-7,-29,armX,armY)
    stroke('#14757c',6,-7,-29,armX,armY)
    oval(dark,armX,armY,5.8,6)
    oval('#fff0cc',armX,armY-1,4.1,4.4)
    const hand=grounded?14+walk*8*speed:21
    oval(dark,hand,grounded?-24:-31,5,6)
    oval('#ffe9b3',hand,grounded?-25:-32,3.6,4)
    // Two flexible ears, a cream flight cap and a single curved blue visor.
    g.save();g.translate(2,-47);g.rotate(-lean*.4+(grounded?0:vy*.00023))
    for(let i=0;i<2;i++){
      const a=(i?-.12:-.57)-speed*.29+sin(t+i)*.048+(grounded?0:vy*.00028)
      g.save();g.translate(i?6:-8,-10);g.rotate(a)
      oval(dark,0,-10,6.1,i?14:15)
      oval('#fff1c8',0,-10,4.3,i?12:13)
      oval('#ee7842',1,-9,1.9,8)
      g.restore()
    }
    oval(dark,0,0,22,19)
    oval('#ffd287',0,-.5,19.5,16.5)
    oval('#fff6da',0,-3,19.4,14)
    polygon('#fff6da',-17,2,-24,3,-17,7,-21,9,-12,11)
    stroke('#ee652b',3,-7,-14,-11,-4,-9,8)
    oval(dark,6,1,16.7,12)
    oval('#126270',6,0,14.6,9.8)
    oval('#103448',7,2,14,8)
    curve('#4ad7de',1.8,-5,-3,0,-9,11,-9,16,-5)
    const eye=clock%4.7>4.53?.7:3.5
    oval('#c6fffa',4,1,2.1,eye);oval('#c6fffa',15,1,1.7,eye)
    oval(dark,-13,3,7)
    oval('#ef7037',-13,3,5.2)
    oval('#ffdba0',-12,2,2.4)
    g.restore();g.restore()
    boot(1)
    g.restore()
  }
  function particles(){
    for(const s of streak){
      g.save();g.globalAlpha=s.left*2
      stroke('#ffae4d',2,s.x-face*19,s.y-32,s.x-face*32,s.y-32)
      g.restore()
    }
    for(const p of effects){
      const f=p.left/p.life
      g.save();g.globalAlpha=min(1,f*2)
      if(p.kind===2)star(p.x,p.y,p.size*f*1.5,p.size>4?'#ffbf23':'#fffce6')
      else oval(sparkColor,p.x,p.y,p.size*f,p.size*.66*f)
      g.restore()
    }
    if(landings&&clock-landed<.28){
      const u=(clock-landed)/.28
      g.save();g.globalAlpha=1-u
      g.translate(landingX,pads[last].y);g.scale(1,.23)
      arc(sparkColor,3.5,0,0,8+34*u);g.restore()
    }
  }

  function weather(){
    if(!city){
      for(let i=0;i<6;i++){
        const a=i%2?1:-1
        const px=235+((clock*17-camX*.13+4800)%600)+i*22,py=110+sin(clock*.55+i)*4+abs(i-3)*9-camY*.11
        const flap=sin(clock*5+i)*4
        curve(ink?'#2b3f41':'#354257a5',1.7,px-8,py+flap,px-4,py+flap,px-2,py,px,py+2,
              px+2,py+a,px+5,py+flap-2,px+8,py+flap-1)
      }
    }else{
      for(let i=0;i<8;i++){
        const xx=(i*317+clock*(24+i*7)+1750-camX*.21)%1300-140
        const yy=105+i*14-camY*.21
        stroke('#f9bad680',1,xx-28,yy,xx,yy)
        stroke(i%2?'#7afff8':'#ff617e',2,xx-4,yy,xx,yy)
      }
    }
    for(const [px,py,u,v] of dust){
      const drift=city?112:desert?110:18
      const speed=city?294:desert?2:19
      const a=((px-clock*drift*(1+u)-camX*.53)%1010+1010)%1010-20+sin(clock*2+v*tau)*7
      const b=((py+clock*speed*(1+u)-camY*.51)%580+580)%580-16
      if(city)stroke('#a6dfff52',.9,a,b,a-4,b+9+u*6)
      if(alpine)oval('#ffffffb0',a,b,.6+u*1.6)
      if(ink)oval('#c03627ae',a,b,2.8+u*1.6,1.6,clock*2+v*tau)
      if(desert)stroke('#ffdf9a81',1.3,a,b,a+3+v*14,b-1)
    }
  }
  // Fast parallax at the bottom lip, kept below every reachable landing surface.
  function foreground(){
    const offset=(camX-initialCam)*.74, chunk=floor(offset/330)
    for(let j=chunk;j<=chunk+3;j++){
      const r=random(seed*11+j*121)
      const px=330*j-offset+26
      if(city){
        for(let i=0;i<4;i++){
          const tx=px+r()*235,ty=502+r()*55
          const c=i%2?'#f949b756':'#58c3eb47'
          glow(tx,ty,16,c);oval(c,tx,ty,3+r()*3)
        }
      }
      if(alpine){
        for(let i=0;i<5;i++)fir(px+r()*107,578,50+r()*52,'#122f49','#285475')
      }
      if(desert){
        polygon('#51233b',px-145,549,px-13,514,px+77,526,px+197,553)
        g.save();g.translate(px-5,520);g.scale(1.7,2.4)
        tuft(r,0,2,'#51233b');tuft(r,8,3,'#51233b');g.restore()
      }
      if(ink){
        for(let i=0;i<6;i++){
          const x=px-r()*57,b=502+r()*30
          stroke('#1a3938',1.4,x+27,552,x,b)
          polygon('#1a3938',x+12,b+20,x-8,b-11,x+6,b+2)
          polygon('#27483d',x+15,b+26,x+9,b-7,x+17,b+10)
        }
      }
    }
  }
  function paint(ctx){
    g=ctx
    g.lineCap=g.lineJoin='round'
    layer(0,1216,728,100,.087,sky)
    layer(1,1568,864,206,.217,middle)
    weather()
    g.save();g.translate(-camX,-camY)
    for(let i=0;i<pads.length;i++){
      const p=pads[i]
      if(p.x-camX>1007||p.x+p.width-camX<-48||p.y-camY>680||p.y-camY<-284)continue
      platform(p,i)
    }
    for(let i=1;i<pads.length;i++){
      const p=pads[i]
      if(p.cx-camX>=-70&&p.cx-camX<=1030&&p.y-camY>=-12&&p.y-camY<=670)mark(p,i)
    }
    particles();courier()
    g.restore()
    foreground()
    // Show where an off-screen missed stamp is, without duplicating the shell HUD.
    const next=pads[score+1]
    if(next){
      const a=next.cx-camX,b=next.y-48-camY
      const xx=clamp(a,32,928),yy=clamp(b,32,508)
      if(a!==xx||b!==yy){
        g.save();g.translate(xx,yy);g.rotate(Math.atan2(b-yy,a-xx))
        oval(shade,0,0,13);star(0,0,11,'#ffcc4a')
        polygon('#ffe7a4',14,-7,24,0,14,7)
        g.restore()
      }
    }
    g=null
  }
  function draw(ctx){
    ctx.save()
    paint(ctx)
    ctx.restore()
  }
  return {step,draw,snapshot,reset}
}
