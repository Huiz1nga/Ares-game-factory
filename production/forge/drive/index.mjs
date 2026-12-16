// 云脊巡回。路程以米计，时间以秒计。道路几何、车辆和景物都在实例内。
export function createScene(config) {
  const {engine,world,feel,pattern,difficulty,seed,target}=config
  const {PI,sin,cos,abs,min,max,floor,round,exp}=Math
  const clamp=(x,l,h)=>max(l,min(h,x))
  const mix=(a,b,t)=>a+(b-a)*t
  const follow=(v,goal,dt,tau)=>mix(v,goal,1-exp(-dt/tau))
  const snow=world==='alpine',sand=world==='dusk',night=world==='neon',ink=world==='ink'
  const index=snow?0:sand?1:night?2:3
  const choose=(...v)=>v[index]
  const [wheelTime,returnTime,gripTime,steerPower]={
    flow:[.145,.105,.30,.34],snap:[.068,.055,.238,.41],weight:[.205,.16,.40,.35]
  }[feel]||[]
  const [cruise,half,grace]={
    easy:[24,5.95,1.48],normal:[29,5.38,1.08],hard:[34,4.95,.84]
  }[difficulty]||[]
  if(engine!=='drive'||!(snow||sand||night||ink)||!wheelTime||!cruise||
    !['sweep','switch','pulse'].includes(pattern)||!Number.isInteger(seed)||seed<1||seed>9999||
    ![3,5,7].includes(target))throw new TypeError('驾驶配置不在允许范围内')
  // 每处细节按编号取样，不共享随机流。重开、缩略图和高帧率绘制均不改变路线。
  function noise(i){
    let v=Math.imul(i+seed*7919,0x45d9f3b)
    v=Math.imul(v^(v>>>16),0x45d9f3b)
    return ((v^(v>>>16))>>>0)/4294967296
  }
  const sign=seed%2?1:-1
  const bends=[],gates=[],track=[]
  let finish=0,angle=-.47*sign
  for(let i=0;i<target+4;i++){
    const dir=sign*(i%2?-1:1)
    const length=round((pattern==='sweep'?142:pattern==='switch'?100:i%2?158:92)+noise(31+i)*16)
    const next=dir*(.43+noise(71+i)*.14)
    const end=finish+length
    bends.push({start:finish,end,length,angle,change:next-angle})
    if(i<target)gates.push(end)
    angle=next
    finish=end
  }
  const finalGate=gates[target-1],start=-18
  let X=0,Z=0
  const height=s=>choose(1.8,1.25,.42,1.1)*sin(s*.019+noise(519)*PI)+.38*sin(s*.047)
  for(let i=start,b=0;i<=finalGate+300;i++){
    if(i>=bends[b].end)b++
    const {start:a,length,change,angle:h}=bends[b]
    const u=clamp((i-a)/length,0,1)*PI
    const t=h+change*(1-cos(u))*.5
    track.push({x:X,z:Z,y:height(i),h:t,k:change*.5*PI*sin(u)/length})
    X+=sin(t)
    Z+=cos(t)
  }
  function road(s){
    const n=floor(s)-start,t=s-floor(s),a=track[n],b=track[n+1]
    return {x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y,b.y,t),h:mix(a.h,b.h,t),k:mix(a.k,b.k,t)}
  }

  const tyre=1.20,limit=half-tyre,warningTime=grace+(feel==='flow'?.22:0)
  let distance,speed,offset,slip,wheel,boost,accelerating,status,score,time,rough,flash,loss
  function reset(){
    distance=offset=slip=wheel=boost=time=rough=flash=score=0
    speed=cruise*.69
    accelerating=false
    status='playing'
    loss=''
  }
  reset()
  const off=()=>abs(offset)>limit
  function step(dt,input={}){
    if(status!=='playing'||!(dt>0)||!Number.isFinite(dt))return
    dt=min(dt,.05)
    const command=Number(!!input.right)-Number(!!input.left)
    accelerating=!!input.action
    time+=dt
    flash=max(0,flash-dt)
    const dirt=off()
    wheel=follow(wheel,command,dt,command?wheelTime:returnTime)
    boost=follow(boost,accelerating&&!dirt?1:0,dt,.20)
    speed=follow(speed,cruise*(dirt?.58:1+boost*.47),dt,dirt?.35:.79)
    // 道路切线转过的角度从车头方向扣除。抓地使相对航向逐步追上前轮。
    const curve=road(distance).k
    const lateralGrip=gripTime*(dirt?1.16:1)
    const travel=speed*dt
    slip=follow(slip,wheel*steerPower*(dirt?.88:1),dt,lateralGrip)
    const ds=travel*cos(slip)/max(.65,1-curve*offset)
    slip=clamp(slip-ds*curve,-.73,.73)
    offset+=travel*sin(slip)
    distance+=ds
    rough=off()?rough+dt:max(0,rough-2.6*dt)
    if(rough>=warningTime||abs(offset)>half+2.3)loss='offroad'
    if(distance>=gates[score]){
      if(off())loss='missed'
      else {score++;flash=.52}
    }
    if(loss)status='lost'
    else if(score===target)status='won'
  }
  function snapshot(){
    const k=road(distance).k
    const turn=road(distance+min(14,max(0,gates[score]-distance)||14)).k
    const side=turn>0?'右':'左'
    const hint=status==='won'?'全部检查点已通过':loss==='missed'?'在路外错过检查点，请沿铺装路面通过':
      loss?'驶离赛道，试着提前松开方向键':off()?'松开加速，向'+(offset>0?'左':'右')+'回到路面':
      '前方'+side+'弯，左右转向，松手回正。按住动作键加速'
    return {status,score,target,hint,distance,speed,kmh:round(speed*3.6),offset,roadLimit:limit,
      steering:wheel,slip,lateralSpeed:speed*sin(slip),curvature:k,offRoad:off(),offTime:rough,
      nextGate:max(0,(gates[score]??finalGate)-distance),boost,time,reason:loss}
  }
  // 图形原语。所有尺寸使用 960 × 540 逻辑坐标。
  let c
  function grad(x,y,X,Y,...stops){
    const g=c.createLinearGradient(x,y,X,Y)
    stops.forEach((v,i)=>g.addColorStop(i/(stops.length-1),v))
    return g
  }
  const vert=(a,b,...colors)=>grad(0,a,0,b,...colors)
  function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
  function oval(x,y,w,h,col){
    c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fillStyle=col;c.fill()
  }
  function shape(col,p){
    c.fillStyle=col;c.beginPath();c.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
    c.closePath();c.fill()
  }
  function line(col,w,...points){
    c.beginPath();c.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.lineWidth=w;c.strokeStyle=col;c.stroke()
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
    box(x-r,y-r,2*r,2*r,g)
  }
  function local(x,y,sx,sy,draw){
    c.save();c.translate(x,y);c.scale(sx,sy);draw();c.restore()
  }
  const light=choose('#fff5cf','#fff1ba','#52faff','#ffe5ba')
  const dark=choose('#283951','#391e36','#130f32','#253338')
  const horizon=212
  const shift=(x,span)=>((x%span)+span)%span

  function sky(pan){
    const skyColor=choose(['#2c78be','#73c7f1','#ffecd5'],['#883d77','#f56e65','#ffbb72'],
      ['#0e1238','#39347c','#d6549c'],['#d8cfba','#eee6d6','#fff8e7'])
    box(0,0,960,290,vert(0,235,...skyColor))
    const sx=choose(708,652,678,685)-pan*53,sy=choose(72,110,76,81)
    const radius=choose(27,68,35,41)
    glow(sx,sy,radius*3.6,choose('#fff3bcbb','#ffb141cc','#9c84ffd5','#fffce844'))
    oval(sx,sy,radius,radius,choose('#fffbe2','#fff0ab','#ebeaff','#ca4835'))
    if(night){
      for(let i=0;i<140;i++){
        const r=.28+noise(i+119)*.94
        oval(shift(noise(i)*960-pan*25,960),noise(100+i)*153,r,r,'#e7f1ff99')
      }
      for(let j=0;j<4;j++){
        line('#998fea33',1.5,0,35+j*18,960,-115+j*30)
      }
    }else{
      for(let i=0;i<22;i++){
        const x=shift(noise(i*23)*1450-pan*(76+i),1450)-248
        const y=12+noise(400+i)*157,w=35+noise(i+50)*155,h=(ink?2:sand?3:6)*noise(i+30)+1
        const col=choose('#fff9e994','#ffde916c',null,'#fffbeeaf')
        shape(col,[x-w,y+3,x-w*.49,y-h*.3,x-w*.4,y-h,x-w*.21,y-h*.78,x-w*.08,y-h*1.9,
          x+w*.16,y-h*1.3,x+w*.34,y-h*.4,x+w,y+1,x+w*.15,y+1.3,x-w*.12,y+2])
        line(col,.85,x-w*.3,y+h+3,x+w*.56,y+h+1)
      }
      if(sand)for(let j=0;j<6;j++){
        const yy=sy+11+j*10
        box(sx-75,yy,150,1+j*.9,'#ff906a99')
      }
      if(ink)for(let j=0;j<7;j++){
        const x=328+j*22-pan*70,y=61+sin(j*.7)*9+noise(j)*15
        line('#3a4142',1.3,x-6,y-2,x-2,y-1,x,y+1,x+2,y-2,x+5,y-4)
      }
    }
  }
  function peak(x,y,w,h,layer,i){
    local(x,y,w/100*(i%2?1:-1),h/100,()=>{
      const a=layer?'#466887':'#819cb4',b=layer?'#294c70':'#6687a5'
      shape(a,[-109,106,-99,78,-74,56,-57,30,-48,35,-15,6,-10,11,0,0,7,6,12,5,43,38,57,31,93,73,110,106])
      c.clip()
      shape(b,[0,0,-17,43,-8,41,-27,75,-3,59,-21,102,98,102,57,31,43,39,10,5])
      shape('#c7d9ed',[-99,78,-74,56,-57,30,-48,35,-15,6,-10,11,0,0,-16,34,-12,32,-44,68,-42,45,-62,62,-66,55])
      shape('#fff4e2',[-89,71,-57,30,-48,35,-15,6,-10,11,0,0,-16,26,-15,17,-33,37,-30,23,-52,48,-54,39,-66,55,-64,47])
      shape(layer?'#b3d2ef':'#d6e5ef',[0,0,15,30,7,24,18,43,10,36,3,33,-14,56,1,22,-9,27])
      shape('#e8f3fb',[12,5,43,38,57,31,79,57,58,41,63,55,54,43,42,56,44,44,30,40,29,32,22,28])
      for(let j=0;j<14;j++){
        const t=noise(i*53+j),px=-80+152*t,py=41+abs(px)*.53+noise(17*j)*11
        shape('#c4e7ff80',[px,py,px-5,py+9,px+2,py+4,px-11-noise(j)*8,py+21])
      }
      box(-97,68,194,44,vert(68,105,'#c1dff000','#adcee9'))
    })
  }
  function mesa(x,y,w,h,layer,i){
    local(x,y,w/100,h/100,()=>{
      const lit=layer?'#d86a42':'#ed8755',shade=layer?'#8b3b46':'#bd5051'
      shape(shade,[-104,109,-72,77,-69,62,-48,56,-42,17,-32,14,-29,3,0,0,5,4,27,4,29,13,
        35,13,41,50,56,55,57,64,75,70,88,90,107,109])
      shape(lit,[-29,3,0,0,6,4,27,4,29,13,35,13,41,50,56,55,57,64,75,70,88,90,
        42,81,9,61,0,41,-1,13,-29,9])
      shape('#ffb059',[-29,3,0,0,6,4,27,4,28,8,3,6,8,28,0,22,-1,7])
      for(let j=1;j<9;j++){
        const v=noise(i+j)*70-35
        shape('#6b25343a',[v,16,v+2,15,v+9,68,v+1,51])
        const q=j*7.5+12
        box(-34,q,68,noise(10+j)*2+.6,j%2?'#77273455':'#ffad5b66')
      }
      shape(shade,[-76,84,-62,47,-54,46,-51,66,-30,77,14,86,27,102,-75,106])
      shape(lit,[-57,47,-54,46,-51,66,-28,79,-56,74])
    })
  }
  function pine(x,y,size,col,cap){
    local(x,y,size,size,()=>{
      box(-.025,-.42,.05,.43,col)
      for(let j=0;j<4;j++){
        const a=.09+j*.047,base=-.52+j*.131,top=-1+j*.143
        shape(col,[0,top,-a*.66,base-.16,-a*.52,base-.17,-a,base,-.035,base-.04,
          -.01,base+.014,a*.64,base-.02,a,base-.052,a*.54,base-.18,a*.72,base-.17])
        if(cap){
          shape(cap,[0,top+.012,-a*.86,base-.071,-a*.32,base-.125,-a*.38,base-.052,
            a*.2,base-.157,a*.61,base-.116,a*.29,base-.227,a*.39,base-.208])
          shape('#648eaf',[0,top+.012,-a*.86,base-.071,-a*.32,base-.125,-a*.38,base-.052,
            a*.2,base-.157,-a*.18,base-.14,.009,base-.196,-a*.26,base-.163])
          shape('#b9dbe2',[-a*.9,base-.015,-a*.24,base-.052,-a*.11,base-.065,-a*.3,base-.028])
          shape('#f8fcff',[0,top+.01,a*.61,base-.116,a*.28,base-.23,a*.4,base-.19])
        }
      }
    })
  }
  function pinnacle(x,y,w,h,layer,i){
    local(x,y,w/100,h/100,()=>{
      const shade=layer?'#4c625e':'#92a29b',fill=layer?'#84958b':'#b4bcb1'
      shape(fill,[-86,104,-66,65,-60,23,-53,32,-44,12,-30,8,-29,5,-13,6,-3,2,9,3,19,10,24,7,37,19,48,52,63,66,87,105])
      c.clip()
      shape(shade,[-86,104,-65,65,-60,23,-52,34,-42,13,-28,6,-24,10,-7,5,-12,21,-14,12,-22,33,-31,30,-28,48,-46,77,-58,91])
      for(let j=0;j<28;j++){
        const xx=noise(i*35+j)*90-51,yy=noise(i*71+j)*54+10+abs(xx)*.38
        line('#263d3e47',.6+noise(j)*2,xx,yy,xx+1,yy+6,xx-noise(j+5)*4,yy+22)
      }
      for(let j=-6;j<6;j++)oval(j*5,6+abs(j)*.7,6,2+noise(i+j)*1.8,shade)
      box(-88,25,176,85,vert(25,105,'#f7f0e300','#f7f0e3'))
    })
  }
  function pagoda(x,y,h,col){
    local(x,y,h/100,h/100,()=>{
      line(col,1,0,-102,0,-68)
      for(let k=0;k<5;k++){
        const b=-77+k*15,w=13+k*3
        box(-w*.53,b,w*1.06,16,col)
        for(let j=-1;j<=1;j++)box(j*6-1,b+5,2,5,'#f5c788')
        shape(col,[-w-5,b-4,-w+1,b-2,-w*.56,b-5,0,b-13,w*.55,b-5,w-1,b-2,w+5,b-4,w,b+.4,w*.74,b+3,-w*.74,b+3,-w,b+.4])
      }
    })
  }
  function tower(x,y,w,h,i,layer){
    const col=layer?'#262359':'#55548e',wall=layer?'#151738':'#414177'
    const neon=noise(i)>.48?'#36dffe':'#ff52be'
    box(x,y,w,h,col)
    box(x+w*.67,y,w*.33,h,wall)
    box(x+w*.12,y-6,w*.61,7,wall)
    if(noise(i*57)<.44){
      line(neon,1,x+w*.37,y-7,x+w*.37,y-24)
      box(x+w*.37-1,y-24,3,3,'#ffc4f9')
    }
    for(let a=4;a<w-2;a+=5)for(let b=5;b<h-2;b+=6){
      const n=noise(i*567+a*51+b)
      if(n>.49)box(x+a,y+b,2.3,2,n>.92?'#ffdfab':n>.72?'#ff8eda88':'#81baff88')
    }
    if(layer){
      box(x+1,y,2,h*.79,neon)
      if(i%3)box(x,y+9,w,2,neon)
      if(i%4===0){
        box(x+w*.5,y+9,10,h*.53,wall)
        for(let j=0;j<4;j++)box(x+w*.5+3,y+14+j*h*.11,4,h*.075,neon)
      }
    }
  }
  const span=1480
  function skyline(layer){
    const y=263
    if(night){
      for(let i=0;i<42;i++){
        const w=layer?49:42
        const x=i*36,h=(layer?55:78)+noise(522+i*17+layer)*(layer?88:104)
        tower(x,y-h,w,h,i+layer*55,layer)
      }
      if(layer){
        const x=577
        box(x-11,69,22,178,'#171639')
        box(x-7,65,3,158,'#49f1ff')
        line('#ff8bce',2,x,70,x,8)
        glow(x,8,8,'#ff61cbee')
        shape('#232655',[x-8,67,x-29,48,x+29,48,x+8,67])
        oval(x,47,29,6,'#e170dc')
        oval(x,45,25,4,'#65edea')
        for(let j=0;j<3;j++)box(x-17,70+j*5,34,1.5,'#df87eb')
        for(let i=0;i<9;i++)box(i*193,178,7,75,'#281e40')
        box(0,170,span,10,'#281e40')
        box(0,173,span,2,'#e168ac')
      }
    }else{
      const count=snow?9:sand?8:12
      for(let j=-1;j<=count;j++){
        const i=(j+count)%count,n=noise(i*31+layer)
        const x=(j+.36)*span/count
        if(snow){
          const h=layer?(i===2?219:i===6?170:100+n*70):90+n*126
          peak(x,y-h,135+n*65,h,layer,i)
        }else if(sand){
          const h=layer?(i===2?179:i===6?137:69+n*44):62+n*71
          mesa(x,y-h,54+n*96,h,layer,i)
        }else{
          const h=layer?(i===3?200:i===8?161:68+n*91):80+n*133
          pinnacle(x,y-h,78+n*88,h,layer,i)
        }
      }
      if(layer&&ink){
        shape('#6d8278',[450,210,481,189,502,185,527,167,555,157,586,164,609,179,638,202,676,217])
        for(let j=0;j<13;j++)oval(514+j*6,163+abs(j-7)*2,9,5+noise(j)*5,'#43584d')
        pagoda(554,165,71,'#374c4a')
      }
    }
    if(layer){
      for(let j=0;j<(sand?4:2);j++){
        const pts=[0,275]
        for(let i=0;i<=span;i+=4){
          const h=187+j*(sand?13:20)+sin(i*.008+j*3)*10+cos(i*.017+j)*4
          pts.push(i,h)
          if(snow&&i%8===0)pine(i,h+3,4+noise(i+j)*17,j?'#314f62':'#45637a')
        }
        pts.push(span,275)
        shape(sand?['#e88747','#ffc065','#cf613e','#ffa257'][j]:
          choose(j?'#6086a2':'#51758e',null,j?'#25203b':'#323265',j?'#9eaaa1':'#6e807a'),pts)
      }
    }
    box(0,135,span,128,vert(135,249,'#ffffff00',choose('#d4eaffc9','#ffc47190','#df61bb58','#fff8e5cf')))
  }
  // 静态景深分两层缓存。无离屏画布时使用同一组矢量绘制函数。
  const backdrops=[]
  function scenery(pan){
    sky(pan)
    for(let i=0;i<2;i++){
      if(!backdrops[i] && typeof OffscreenCanvas==='function'){
        const layer=new OffscreenCanvas(span,275)
        const buffer=layer.getContext('2d',{willReadFrequently:true})
        if(buffer){
          const original=c
          c=buffer
          try{skyline(i);backdrops[i]=layer}finally{c=original}
        }
      }
      const dx=-shift(250+pan*(i?228:108),span)
      for(let at=dx;at<960;at+=span){
        if(backdrops[i])c.drawImage(backdrops[i],floor(at),0)
        else local(at,0,1,1,()=>skyline(i))
      }
    }
  }

  // 以车尾轮轴所在里程为投影基准。横断面按各自的法向量投影，内外弯宽度自然变化。
  const asphalt=choose(['#758398','#30394b'],['#ac7770','#362d41'],['#422f64','#101229'],['#777875','#32383c'])
  const ground=choose(['#f8fcff','#a8c9e4'],['#fdb757','#c66b32'],['#37264b','#141023'],['#e4dfbe','#778277'])
  const shoulder=choose('#526a80','#924734','#4a4470','#384949')
  const rail=choose('#b5d3e0','#ffd598','#9281d4','#867568')
  const stripe=choose('#fa493b','#e94e27','#19d7fc','#a0372e')
  const paint=choose('#fff9e4','#ffe194','#ff71ca','#eee4cd')
  function camera(){
    const p=road(distance)
    const bearing=p.h+slip*.13+clamp((road(distance+26).h-p.h)*.44,-.17,.17)
    const C=cos(bearing),S=sin(bearing)
    const focal=548-boost*38
    const depth=7.43
    const camH=3.36+(off()?.034*sin(distance*4.4):.005*sin(distance))
    const cx=p.x+offset*.77*cos(p.h)-depth*S,cz=p.z-offset*.77*sin(p.h)-depth*C
    function frame(row){
      const x=(row.x-cx)*C-(row.z-cz)*S,z=(row.z-cz)*C+(row.x-cx)*S
      const h=camH+p.y-row.y
      const cross=cos(row.h-bearing),forward=sin(row.h-bearing)
      return (edge=0,up=0)=>{
        const scale=focal/max(.9,z-edge*forward)
        return [480+(x+edge*cross)*scale,horizon+(h-up)*scale,scale]
      }
    }
    return {frame,bearing,car:frame(p)(offset)}
  }
  function quad(a,b,d,e,col,seam=false){
    c.beginPath()
    c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.lineTo(d[0],d[1]);c.lineTo(e[0],e[1])
    c.closePath();c.fillStyle=col;c.fill()
    if(seam){c.lineWidth=.75;c.strokeStyle=col;c.stroke()}
  }
  function ribbon(a,b,left,right,col,up=0,stitch=true){
    quad(a(left,up),a(right,up),b(right,up),b(left,up),col,stitch)
  }
  function surface(i,a,b,roadColor){
    const near=i-distance
    const center=a(),prev=b()
    const y=center[1]
    if(y>670)return
    if(near<82){
      const tint=choose('#5b82b21f','#ffdd9240','#cf6df119','#efe6c336')
      const dx=(noise(i)*.74+.05)*960
      box(dx,y,center[2]*(1.2+noise(i+64)),max(1,(y-prev[1])*.36),tint)
      for(let j=0;j<4;j++){
        const dir=j%2?-1:1
        const pos=dir*(half+1+noise(i*49+j*3)*11)
        const p=a(pos),q=b(pos)
        const width=p[2]*noise(i*91+j)*.54
        shape(dir>0?tint:'#20123721',[p[0],p[1],q[0]+width*.25,q[1],p[0]+width,p[1]])
      }
    }
    ribbon(a,b,-half-.75,half+.75,shoulder)
    ribbon(a,b,-half,half,roadColor)
    for(const dir of [-1,1]){
      const side=half*dir
      ribbon(a,b,side,side+dir*.48,floor(i/3)%2?stripe:'#eef0e9')
      if(near<116){
        ribbon(a,b,side-dir*.24,side-dir*.13,night?'#b5faff':paint)
        ribbon(a,b,side-dir*.10,side,'#211b3244',0,false)
        if(near<53){
          ribbon(a,b,dir*1.42,dir*1.8,'#110d2218',0,false)
          ribbon(a,b,dir*3.27,dir*3.68,'#110d2219',0,false)
          ribbon(a,b,dir*2.15,dir*2.95,night?'#a77ff015':'#edebfc08',0,false)
        }
      }
    }
    if(shift(i,9)<4)ribbon(a,b,-.092,.092,paint)
    if(near<46){
      for(let j=0;j<11;j++){
        const pos=(noise(i*311+j)-.5)*half*1.91
        const p=a(pos)
        const size=noise(i*555+j)*p[2]
        box(p[0],p[1],size*.05+.42,size*.016+.26,j%3?'#1216263a':'#eef7ff35')
      }
      if(night){
        for(let j=-1;j<=1;j+=2){
          const pos=j*(half-.6-noise(i*9)*.83)
          ribbon(a,b,pos,pos+j*noise(i+1)*.42,j<0?'#fa37982e':'#43deff35',0,false)
        }
      }
    }
    if(near>30&&near<120&&i%3===0)ribbon(a,b,-half*.98,half*.98,'#fafaff09',0,false)
  }
  function fencing(i,a,b){
    if(i-distance>97)return
    for(const dir of [-1,1]){
      const t=dir*(half+.95)
      const p=a(t),top=a(t,.72),width=p[2]
      if(i%4===0){
        line(dark,width*.14,p[0],p[1],top[0],top[1])
        line(rail,width*.046,p[0]+width*.05,p[1],top[0]+width*.05,top[1])
      }
      if(ink||sand){
        line(ink?'#493e36':'#502739',max(.7,width*.055),top[0],top[1],b(t,.72)[0],b(t,.72)[1])
        const t1=a(t,.52),t2=b(t,.52)
        line(ink?'#483329':'#472438',max(.45,width*.047),t1[0],t1[1],t2[0],t2[1])
      }else{
        quad(a(t,.32),a(t,.72),b(t,.72),b(t,.32),night?'#211d46':'#567187',true)
        quad(a(t,.57),a(t,.69),b(t,.69),b(t,.57),night?(dir<0?'#ff3ea6':'#3cdfff'):rail,true)
        ribbon(a,b,t,t-dir*.11,night?'#e6b3fa':'#edfbff',.72)
      }
      if(i%8===0){
        box(top[0]-width*.058,top[1]-width*.20,width*.116,width*.2,dark)
        box(top[0]-width*.06,top[1]-width*.17,width*.12,width*.098,light)
      }
    }
  }
  function chevron(x,y,s,dir){
    local(x,y,s*dir,s,()=>{
      box(-.063,-2.22,.126,2.22,dark)
      box(-.65,-2.48,1.30,1.05,dark)
      box(-.59,-2.42,1.18,.92,night?'#e336a8':ink?'#fff0cd':'#ffcd49')
      shape(night?'#fffbca':dark,[-.33,-2.37,0,-2.37,.37,-1.95,0,-1.56,-.33,-1.56,.015,-1.95])
      box(-.05,-1.12,.10,.21,light)
    })
  }
  function cactus(x,y,s,flip){
    local(x,y,s*flip,s,()=>{
      line('#543740',.47,0,0,-.04,-3.5)
      line('#543740',.34,0,-1.1,.76,-1.4,.83,-2.65)
      line('#543740',.37,0,-2.29,-.66,-2.5,-.74,-3.01)
      line('#ffaa57',.065,.19,-3.5,.24,-.3)
      line('#ffbd68',.053,.92,-2.71,.9,-1.44)
      for(let j=0;j<4;j++)line('#80403a',.08,0,0,j*.4-.61,-.4-noise(j)*.68)
    })
  }
  function crookedTree(x,y,s,dir){
    local(x,y,s*dir,s,()=>{
      shape('#2f3933',[-.25,0,-.09,-1.5,-.78,-2.08,-.35,-3.11,-.52,-3.45,-.15,-3.03,-.56,-2.13,.36,-1.56,.19,0])
      for(let j=0;j<4;j++){
        const xx=[-1.38,.59,1.1,-.33][j],yy=[-2.24,-2.65,-1.96,-3.39][j]
        line('#313831',.10,-.55,-2.05,xx*.75,yy+.21,xx,yy)
        for(let k=0;k<9;k++){
          const t=noise(k*43+j)
          oval(xx+t*1.34-.68,yy-.13+noise(j*7+k)*.3,.35+t*.14,.092+t*.10,k%3?'#243a36':'#3e5146')
        }
      }
    })
  }
  function lamp(x,y,s,dir){
    local(x,y,s*dir,s,()=>{
      const col=dir<0?'#ff54ae':'#32ecff'
      line('#181634',.16,0,0,0,-5.8,-.74,-6.48,-2.21,-6.48)
      line(col,.045,-.08,-.05,-.08,-5.78,-.78,-6.4,-2.14,-6.4)
      box(-2.2,-6.52,1.25,.16,'#f3e9fc')
      glow(-1.57,-6.44,1.5,col+'89')
      box(.02,-5,.98,2.71,'#130f33')
      box(.11,-4.92,.81,2.55,col)
      for(let i=0;i<3;i++)shape('#26174a',[.19,-4.04+i*.74,.48,-4.69+i*.74,.84,-4.69+i*.74,.54,-4.04+i*.74])
    })
  }
  // 复用近景建筑窗格与树冠，回退路径只依赖外壳的 2D 画布。
  const sprites=new Map()
  function sprite(key,x,y,scale,w,h,paintSprite){
    if(typeof OffscreenCanvas==='function'&&!sprites.has(key)){
      const layer=new OffscreenCanvas(w,h)
      const buffer=layer.getContext('2d',{willReadFrequently:true})
      if(buffer){
        const original=c
        c=buffer
        try{
          c.lineJoin='round';c.lineCap='round'
          local(w*.5,h,1,1,paintSprite)
          sprites.set(key,layer)
        }finally{c=original}
      }
    }
    if(sprites.has(key))c.drawImage(sprites.get(key),x-w*.5*scale,y-h*scale,w*scale,h*scale)
    else local(x,y,scale,scale,paintSprite)
  }
  function verge(i,a){
    const d=i-distance
    if(d>129||i<0)return
    if(i%4===0){
      for(const dir of [-1,1]){
        const n=abs(i*17+dir)
        const side=half+2.15+noise(n)*7
        const p=a(dir*side)
        if(p[0]<-220||p[0]>1180||p[1]>690)continue
        const [x,y,k]=p
        const s=k*(.69+noise(3*n)*.79)
        if(d<60)oval(x,y,s*1.26,k*.1,'#17152f36')
        if(snow){
          pine(x,y,s*(3.4+noise(n+11)*4.8),'#12394b','#c9e4ed')
          if(d<70)pine(x+dir*k*2.9,y,s*3.9,'#21485a','#e3f4fb')
        }else if(sand){
          if(noise(n+8)>.56)cactus(x,y,s,dir)
          else local(x,y,s,s,()=>{
            shape('#963d32',[-1.18,0,-.31,-.56,.52,-.47,1.05,.03])
            shape('#dc6335',[-.31,-.56,.52,-.47,1.05,.03,.24,-.10])
          })
        }else if(ink){
          if(noise(n+4)>.43)sprite('pine'+dir,x,y,s/44,224,178,()=>crookedTree(0,0,44,dir))
          else local(x,y,s*dir,s,()=>{
            const h=.6+noise(n*24)*.85
            shape('#465853',[-1,.01,-.73,-h*.54,-.42,-h,-.1,-h*1.07,.15,-h*.93,.18,-h*.63,.46,-h*.47,.71,0])
            shape('#778478',[-1,0,-.7,-h*.56,-.42,-h,-.12,-h*1.07,-.53,-h*.38,-.45,-h*.49,-.66,-.04])
            shape('#31463f',[-.32,.01,.24,-.45,.65,-.48,.94,-.11,1.02,0])
            line('#ebebd5',.035,-1.34,.04,.93,.04)
          })
        }else if(i%16===0)lamp(x,y,k,dir)
        else if(i%8===0){
          const g=a(dir*(half+11))
          if(g[0]>-250&&g[0]<1200){
            const id=n%13
            sprite(id,g[0],g[1],g[2]*.0395,160,380,()=>local(0,0,2,2,()=>tower(-39,-163,78,163,id,true)))
          }
        }
      }
    }
    if(i%13===0&&abs(track[i-start].k)>.006){
      const dir=Math.sign(track[i-start].k)
      const [x,y,s]=a(-dir*(half+1.04))
      if(x>-64&&x<1024)chevron(x,y,s,dir)
    }
    if(ink&&i%15===0)for(const dir of [-1,1]){
      const [x,y,s]=a(dir*(half+1.38))
      local(x,y,s*dir,s,()=>{
        box(-.06,-3.1,.12,3.11,'#2c3130')
        box(-.8,-2.95,.9,.10,'#2c3130')
        box(-.61,-2.9,.07,1.61,'#86342e')
        oval(-.58,-2.2,.32,.47,'#c33d2c')
        oval(-.67,-2.22,.1,.33,'#ef7351')
      })
    }
  }
  function gate(i,a){
    const last=i===finalGate
    const pos=half+.38
    const shade=last?'#ffc441':night?'#54ffff':'#5dffcf'
    // 横跨检查线的两根路标与计分用同一里程和轮胎边界。
    for(const dir of [-1,1]){
      const [x,y,s]=a(dir*pos)
      local(x,y,s*dir,s,()=>{
        shape(dark,[-.22,0,-.17,-4.8,.10,-5.29,.28,-5.29,.28,0])
        box(-.14,-4.68,.115,4.68,shade)
        shape(shade,[.27,-5.28,1.33,-4.92,1.3,-1.95,.27,-2.34])
        shape(dark,[.46,-4.88,1.18,-4.62,1.14,-4.26,.47,-4.52])
        if(last)for(let j=0;j<6;j++)box(.27+(j%2)*.48,-4.72+j*.37,.48,.37,dark)
        glow(0,-4.75,.88,shade+'ad')
      })
    }
    const center=a()
    if(center[2]>105)return
    const upper=5.07
    quad(a(-pos,upper),a(pos,upper),a(pos,upper-.63),a(-pos,upper-.63),dark)
    quad(a(-pos,upper-.51),a(pos,upper-.51),a(pos,upper-.6),a(-pos,upper-.6),shade)
    for(let j=-2;j<=2;j++){
      const [x,y,s]=a(j*.68,upper-.25)
      shape(shade,[x-s*.28,y-s*.15,x,y,x+s*.28,y-s*.15,x,y+s*.18])
    }
  }
  function groundDetails(){
    if(sand){
      for(let i=0;i<3;i++){
        const dir=i%2?-1:1,crest=205+i*8
        const drift=sin(distance*.012+i*2)*68
        const x=(dir>0?765:120)+drift
        skin(i%2?'#ffcb73':'#ec8d45',[x-470,crest+18],[x-250,crest+29,x-70,crest-15,x,crest-7],
          [x+43,crest-6,x+129,crest+27,x+326,crest+26],[x-110,crest+30])
        skin(i%2?'#dd773e':'#ffb356',[x-5,crest-7],[x+54,crest-6,x+94,crest+18,x+228,crest+25],
          [x+114,crest+26,x+32,crest+6,x-5,crest-7])
      }
    }
    if(ink){
      box(0,209,960,83,vert(209,292,'#fff7dc','#b1c8bc','#c0cfbb','#c8c6a9'))
      for(let i=0;i<124;i++){
        const y=209+shift(noise(i*21)*80+distance*.31,80)
        const x=shift(noise(100+i)*1030+sin(distance*.022)*71,1030)-70
        box(x,y,6+noise(i+42)*81,.65,i%2?'#fff8dbad':'#364d413b')
      }
    }
    if(night)box(0,209,960,120,vert(209,329,'#a843913b','#44207a08'))
    if(snow)box(0,209,960,48,vert(209,257,'#85b4dd99','#d3e6f500'))
  }
  function drawRoad(view){
    const end=floor(distance)+192
    const frames=[]
    const from=floor(distance)-4
    for(let i=from;i<=end+2;i++)frames.push(view.frame(track[i-start]))
    box(0,horizon-3,960,331,vert(horizon,540,...ground))
    groundDetails()
    const color=vert(horizon-8,515,...asphalt)
    // 远处单米路段不足一像素，沿整米标记合并，门线仍单独投影。
    for(let i=end;i>=from;){
      const stride=i-distance>65&&i%3===2?3:1
      surface(i-stride+1,frames[i-stride+1-from],frames[i+1-from],color)
      i-=stride
    }
    for(const i of gates){
      if(i<from||i>end)continue
      const a=frames[i-from],b=frames[i+1-from]
      const last=i===finalGate
      const w=half*2/20
      for(let k=0;k<20;k++){
        const p=-half+w*k
        ribbon(a,b,p,p+w,k%2?dark:last?'#ffe598':'#eafcf8')
      }
    }
    for(let i=end;i>=from;i--){
      const a=frames[i-from],b=frames[i+1-from]
      verge(i,a)
      fencing(i,a,b)
      if(gates.includes(i))gate(i,a)
    }
  }

  // 后视双座跑车。车顶、肩线、尾翼、尾灯和下扩散器各自接受环境光。
  function skin(color,start,...steps){
    c.beginPath();c.moveTo(...start)
    for(const part of steps){
      if(part.length===6)c.bezierCurveTo(...part)
      else if(part.length===4)c.quadraticCurveTo(...part)
      else c.lineTo(...part)
    }
    c.closePath();c.fillStyle=color;c.fill()
  }
  const body=choose(['#601627','#c52024','#f63c1c','#ff7838','#ffda9c'],
    ['#10364b','#126676','#1b9ea8','#48e3d9','#dbfff3'],
    ['#8b3235','#ec5c16','#fc9516','#ffe133','#fffcb9'],
    ['#521622','#a41c23','#de271d','#ef5032','#ffe5b9'])
  function sportsCar(view){
    const [x,y,s]=view.car
    const [shade,deep,main,bright,shine]=body
    const blink=off()&&sin(time*16)>.15
    const black='#0b101e',rubber='#111323'
    const metal=vert(-23,-9,'#181c27','#ced6e1','#555361','#121222')
    const sweep=grad(-98,-12,100,-63,shade,deep,main,main,bright)
    const lens=choose('#a5def9','#ffe1a3','#ad76ee','#d8e2d9')
    local(x,y,s/74,s/74,()=>{
      // 环境遮蔽、尾光落地和车轮扬起的尘雾。
      oval(-11,-15,124,27,'#080b1a49')
      oval(0,-13,109,23,'#080b1a8c')
      oval(0,-9,92,17,'#040818cf')
      if(night){
        oval(0,2,86,11,'#28eaff38')
        for(const dir of [-1,1])glow(dir*74,0,51,'#ff337c49')
      }
      if(off()||abs(slip)>.236){
        for(let i=0;i<22;i++){
          const t=shift(distance*.11+i*.151,1)
          const dir=i%2?-1:1
          c.globalAlpha=(1-t)*(off()?.49:.20)
          oval(dir*(78+noise(i+71)*65*t)-slip*120*t,2+t*(55-noise(i)*74),5+t*25,4+t*14,
            off()?choose('#d9f5ff','#ffc37b','#efc8ff','#e6dbb4'):'#b3c0c9')
        }
        c.globalAlpha=1
      }
      for(const dir of [-1,1])local(0,0,dir,1,()=>{
        skin(rubber,[62,-45],[99,-47],[103,-14,98,-1],[96,3,65,2],[61,-3])
        for(let i=0;i<3;i++)line('#34303b',1,73+8*i,-14,73+8*i,-2)
        line('#060b15',2,66,0,95,0)
      })
      c.save()
      c.translate(0,off()?sin(distance*3.7)*1.8:sin(distance*.7)*.24)
      c.transform(1,-wheel*.029,-slip*.39,1,0,0)
      // 轮廓、后窗与车顶。玻璃内的立柱和格栅保留深色。
      skin(shade,[-101,-58],[-90,-85,-74,-83,-62,-94],[-39,-121,38,-121,61,-95],
        [75,-81,95,-80,101,-58],[98,-14],[73,-8],[-76,-8],[-99,-18])
      skin(vert(-114,-66,shine,bright,deep),[-88,-69],[-76,-87,-59,-106,-46,-109],
        [-21,-115,24,-114,47,-109],[65,-103,79,-82,90,-68])
      skin(black,[-79,-71],[-66,-89,-60,-102,-47,-105],[-20,-109,20,-109,47,-105],
        [61,-101,68,-84,80,-71])
      skin(vert(-105,-71,lens,'#505771','#1b253e','#0c111d'),[-70,-74],[-60,-91,-56,-102,-44,-102],
        [-13,-105,21,-105,44,-102],[56,-101,64,-83,70,-74])
      for(const dir of [-1,1])local(0,0,dir,1,()=>{
        shape('#0c1423bb',[15,-74,18,-90,22,-92,36,-92,40,-90,44,-74])
        line('#77647766',1,20,-89,22,-91,36,-91,38,-88)
        shape('#d2efff39',[6,-102,35,-102,16,-76,-9,-76])
        shape('#a9d8f544',[48,-100,56,-95,67,-76,58,-76])
        line('#f5e7c296',1.4,54,-102,65,-95,77,-80)
        shape(black,[74,-72,86,-78,101,-78,101,-73,90,-72,85,-68])
        skin(main,[87,-76],[89,-81,101,-80,104,-77],[103,-74],[89,-73])
        line(shine,1.2,89,-78,97,-79,101,-78)
      })
      for(let j=0;j<4;j++)line('#aeb2ce44',.7,-54-j*2,-94+5*j,54+j*2,-94+5*j)
      box(-18,-78,36,2,blink?'#fff9c6':'#fe4039')
      // 宽车肩和中央进气盖板。
      skin(vert(-80,-17,bright,main,main,deep,shade),[-104,-59],
        [-102,-70,-83,-77,-62,-77],[-32,-75,38,-75,61,-77],[83,-79,103,-69,104,-59],
        [106,-50,101,-26,98,-17],[78,-12,53,-13,0,-10],[-72,-12,-98,-17],[-106,-44,-104,-59])
      for(const dir of [-1,1])local(0,0,dir,1,()=>{
        shape(sweep,[45,-75,78,-76,98,-67,102,-60,89,-57,58,-61])
        skin(shine,[54,-76],[74,-80,96,-72,99,-65],[87,-71,70,-75,54,-73])
        shape('#ffedbf86',[82,-70,94,-67,99,-61,92,-65])
        shape(black,[9,-73,55,-74,62,-65,9,-65])
        for(let i=0;i<3;i++)line('#646274',.9,11,-72+i*2.5,54+2*i,-72+i*2.5)
        shape('#152033',[51,-57,59,-67,64,-67,63,-57])
        line('#ffe8cf',1.2,58,-61,88,-61,99,-57)
      })
      // 悬浮式窄尾翼及一体灯带。
      skin('#111626',[-97,-64],[-99,-70],[-86,-69],[-34,-66,35,-66,86,-69],[99,-70],[96,-64],[0,-61])
      line('#ffdeae',1.1,-97,-69,-63,-67,0,-66,63,-67,97,-69)
      line(shade,1.4,-98,-61,-35,-58,38,-58,98,-61)
      skin(vert(-61,-33,'#080c16','#27202c','#0b0e1a'),[-100,-55],[-75,-61,-47,-56,0,-54],
        [44,-56,77,-61,100,-55],[98,-37],[67,-34],[40,-36],[0,-33],[-47,-36],[-96,-37])
      for(let j=0;j<2;j++)for(let i=-9;i<=9;i++)box(i*4-1,-43+j*3,2.6,1.4,'#615868')
      line('#830c2f',5,-93,-51,-44,-51,-32,-49,32,-49,44,-51,93,-51)
      line('#ff473d',1.6,-93,-51,-42,-51,-31,-49,31,-49,42,-51,93,-51)
      for(const dir of [-1,1])local(0,0,dir,1,()=>{
        glow(70,-47,32,blink?'#ffbf38de':'#ff142588')
        shape('#850422',[37,-51,53,-55,95,-54,91,-41,49,-41,42,-45,84,-46,86,-50])
        line(blink?'#ffda62':'#ff3035',4,40,-51,56,-54,94,-53,90,-42,52,-42)
        line(blink?'#fff4bc':'#ffc48b',1.8,43,-52,57,-54,94,-53,91,-43,55,-43)
        for(let j=0;j<5;j++)line('#ff6545',1.5,58+j*5,-50,56+j*5,-46)
        line(shine,1.5,46,-34,85,-35,99,-39)
        shape(shade,[55,-32,95,-32,81,-20,58,-21])
        shape('#141420',[60,-30,91,-30,76,-22,63,-22])
        for(let j=0;j<4;j++)line('#4d4251',1,65+j*5,-29,64+j*4,-24)
        line(shine,1.1,99,-53,102,-56,99,-42,100,-34)
        line(shade,2,83,-14,98,-18,102,-38)
      })
      shape('#e8eced',[-12,-45,-4,-45,0,-40,4,-45,12,-45,0,-36])
      shape('#303342',[-8,-24,-31,-26,-37,-33,-8,-33,0,-31,8,-33,37,-33,31,-26,8,-24])
      shape(sweep,[-97,-17,-68,-19,-38,-28,-26,-20,26,-20,38,-28,68,-19,97,-17,75,-10,-74,-10])
      shape('#090d17',[-96,-16,-64,-22,-40,-20,-32,-27,32,-27,40,-20,64,-22,96,-16,
        92,-8,55,-6,40,-3,-40,-3,-55,-6,-92,-8])
      box(-20,-31,40,13,'#090e1d')
      box(-17,-29,34,9,'#747f8c')
      box(-16,-28,32,7,'#263143')
      for(let j=-1;j<=1;j++)line(shine,1.8,6*j-3,-23,6*j,-27,6*j+2,-27)
      for(let j=-4;j<=4;j++)shape('#464752',[j*8-1,-14,j*8+1,-14,j*9+2,-3,j*9-1,-3])
      for(const dir of [-1,1])local(0,0,dir,1,()=>{
        line(main,2.3,43,-6,85,-11,94,-15)
        for(let j=0;j<2;j++){
          const px=51+j*15
          oval(px,-15,7.7,6.5,metal)
          oval(px,-15,6,4.8,'#050917')
          if(boost>.02){
            const plume=boost*(12+7*sin(distance*1.83+j))
            shape('#63ccffae',[px-5,-14,px+4,-14,px+1,-12+plume])
            glow(px,-14,boost*14,'#70daffb8')
            oval(px,-14,boost*4,boost*3,'#ddffff')
          }
        }
      })
      c.restore()
    })
  }
  function draw(ctx){
    c=ctx
    c.save()
    try{
      c.beginPath();c.rect(0,0,960,540);c.clip()
      c.lineJoin='round';c.lineCap='round'
      const view=camera()
      scenery(view.bearing-bends[0].angle)
      drawRoad(view)
      if(boost>.1){
        c.globalAlpha=.38*boost
        for(let i=0;i<31;i++){
          const k=shift(distance*.04+noise(i+808),1),dir=i%2?1:-1
          const x=480+dir*(310+k*220),y=225+(noise(i*35+262)-.23)*358*(.5+k)
          line('#fff5ed',1.7*k+.25,x,y,x+dir*56*k,y+(y-225)*.12*k)
        }
        c.globalAlpha=1
      }
      sportsCar(view)
      if(flash>0||off()){
        const color=off()?'#ff633e':'#6dffd0'
        c.globalAlpha=off()?.32+rough*.15:flash*.45
        box(0,0,960,540,grad(0,0,960,0,color,color+'00',color+'00',color+'00',color))
      }
    }finally{c.restore();c=null}
  }
  return {step,draw,snapshot,reset}
}
