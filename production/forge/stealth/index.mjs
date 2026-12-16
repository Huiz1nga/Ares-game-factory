// 月邮猫 · fixed 60 Hz. Board coordinates describe the centres of the roof tiles.
export function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='stealth'||!['alpine','dusk','neon','ink'].includes(world)||
    !['flow','snap','weight'].includes(feel)||!['sweep','switch','pulse'].includes(pattern)||
    !['easy','normal','hard'].includes(difficulty)||![3,5,7].includes(target)||
    !Number.isInteger(seed)||seed<1||seed>9999)throw new TypeError('夜邮配置有误')
  const {PI,sin,cos,floor,ceil,min,max,abs,sign,atan2}=Math,tau=2*PI
  const clamp=(v,a,b)=>max(a,min(b,v))
  const snow=world==='alpine',sand=world==='dusk',city=world==='neon'
  const roam=pattern==='sweep',stamp=pattern==='switch'
  const [duration,buffer,cadence]={flow:[12,7,1],snap:[10,4,0],weight:[15,9,2]}[feel]
  const [lives,limit,night,day,rest]={
    easy:[4,9,133,77,13],normal:[3,7,113,89,18],hard:[2,5,93,101,23]
  }[difficulty]
  function random(salt){
    let z=Math.imul(seed^salt,0x9e3779b1)>>>0
    return ()=>{z=(Math.imul(z,1664525)+1013904223)>>>0;return z/4294967296}
  }
  const r=random(81863),flip=r()<.5?1:-1,phase=floor(r()*50)
  const same=(a,b)=>a.x===b.x&&a.y===b.y
  const id=(x,y)=>y*9+x
  const blocks=[],pads=[],addresses=[]
  const tiles=Array.from({length:45},(_,i)=>({x:i%9,y:floor(i/9)}))
  const period=day+night
  const fixtures=[2,6].map((column,i)=>{
    const side=i?-flip:flip
    if(roam)for(let y=1;y<=3;y++)blocks.push({x:column,y})
    else if(stamp){
      blocks.push({x:column,y:2})
      pads.push({x:column,y:2+side})
    }
    return {column,side,y:side===1?-.85:4.85,width:roam?.24:stamp?.397:.378,
      offset:(phase+i*floor(period*.51)+floor(r()*15))%period,
      blocks:blocks.filter(b=>b.x===column)}
  })
  if(!roam&&!stamp)for(const y of [0,1,3,4])blocks.push({x:4,y})
  for(const b of blocks)tiles[id(b.x,b.y)].wall=true
  for(let i=0;i<target;i++){
    const row=floor(r()*5)
    addresses.push({x:i%2?0:8,y:i&&row===addresses[i-1].y?(row+2)%5:row})
  }
  const home={x:0,y:2}
  // A moonbeam is a fan cut short at the first raised tile. The renderer and
  // the tile illumination test share the exact same depth function.
  function depth(l,slope){
    let far=5.35
    for(const b of l.blocks){
      const a=abs(b.y-l.y)-.5,z=a+1
      if(!slope){
        if(abs(l.x-b.x)<=.5)far=min(a,far)
        continue
      }
      const t=(b.x-.5-l.x)/slope,u=(b.x+.5-l.x)/slope
      const open=max(a,min(t,u))
      if(open<=min(z,max(t,u)))far=min(open,far)
    }
    return far
  }
  function light(f,tick){
    const t=(tick+f.offset)%period
    let x=f.column,state='steady',openFor=0,remaining=0
    if(roam){
      const span=night+18,start=period-span,edge=ceil(span*Math.asin(.85*f.width/.58)/PI)
      const u=max(0,t-start)
      // A drifting lantern leaves the near arch dark in mid-swing.
      if(u>0)x+=.58*(floor((tick+f.offset)/period)%2?-1:1)*sin(PI*u/span)
      const clear=abs(x-f.column)>.85*f.width
      if(clear)openFor=max(0,span-u-edge+1)
      state=clear?'away':'over'
      remaining=clear?openFor:(start+edge-t+period)%period
    }else if(!stamp){
      const off=t>=day
      openFor=off?period-t:0
      remaining=off?openFor:day-t
      state=!off?'lit':openFor<=29?'warning':'dark'
    }
    return {...f,x,openFor,remaining,state,active:roam||stamp||t<day}
  }
  function field(lamps){
    return tiles.map(tile=>{
      if(tile.wall)return 'wall'
      for(const l of lamps){
        const d=(tile.y-l.y)*l.side,a=(tile.x-l.x)/d
        if(abs(a)>l.width)continue
        if(depth(l,a)<d)return 'shadow'
        if(l.active)return 'lit'
        return l.state==='warning'?'warning':'dark'
      }
      return 'safe'
    })
  }
  let s
  function refresh(){
    s.lamps=fixtures.map(f=>light(f,s.tick))
    s.cells=field(s.lamps)
  }
  function reset(){
    s={tick:0,time:0,status:'playing',score:0,x:0,y:2,face:1,step:null,steps:0,wait:0,
      anchor:home,alarm:0,lives,paused:0,post:false,held:'',queue:'',until:-1,stamps:0,rest:0,
      event:'start',eventTick:-999,photons:0,idle:0,tail:[],returnFrom:null}
    refresh()
  }
  reset()
  const at=()=>s.step&&s.step.frame>=duration*.5?s.step:s
  const current=()=>s.cells[id(at().x,at().y)]
  const goal=()=>addresses[min(s.score,target-1)]
  const canPost=()=>s.status==='playing'&&!s.paused&&!s.step&&same(s,goal())&&(!stamp||s.stamps===3)
  function emit(name){s.event=name;s.eventTick=s.tick}
  function send(){
    if(!canPost()){
      emit(same(s,goal())&&stamp?'missing':'far')
      return
    }
    emit('mail')
    s.anchor=goal()
    s.score++
    s.rest=0
    if(s.score===target)s.status='won'
    else s.stamps=0
  }
  function wake(){
    s.lives--
    s.returnFrom={x:at().x,y:at().y}
    s.step=null;s.queue='';s.rest=0;s.wait=0
    if(!s.lives){
      s.x=s.returnFrom.x;s.y=s.returnFrom.y
      s.status='lost';emit('lost')
      return
    }
    s.x=s.anchor.x;s.y=s.anchor.y;s.tail=[]
    s.paused=18;s.alarm=0
    emit('wake')
  }
  function start(dir){
    const dx=dir==='left'?-1:dir==='right'?1:0,dy=dir==='up'?-1:dir==='down'?1:0
    const x=s.x+dx,y=s.y+dy
    if(dx)s.face=dx
    if(x<0||x>8||y<0||y>4||s.cells[id(x,y)]==='wall')return
    s.step={x,y,frame:0}
    s.idle=0
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    const press=input.action&&!s.post
    s.post=!!input.action
    s.tick++;s.time+=dt
    refresh()
    if(s.paused){s.paused--;s.held='';return}
    const dx=Number(!!input.right)-Number(!!input.left),dy=Number(!!input.down)-Number(!!input.up)
    const dir=dx?(dx>0?'right':'left'):dy?(dy>0?'down':'up'):''
    if(dir&&dir!==s.held){s.queue=dir;s.until=s.tick+buffer}
    s.held=dir
    if(s.until<s.tick)s.queue=''
    if(press&&canPost()){
      send();s.queue='';return
    }
    if(press)send()
    if(s.wait)s.wait--
    else if(!s.step&&(s.queue||dir)){start(s.queue||dir);s.queue=''}
    if(s.step){
      s.step.frame++
      if(s.step.frame===duration){
        s.tail.push({x:s.x,y:s.y,tick:s.tick})
        if(s.tail.length>4)s.tail.shift()
        s.x=s.step.x;s.y=s.step.y;s.steps++
        s.step=null;s.wait=cadence
      }
    }
    if(current()==='lit'){
      s.photons++
      if(++s.alarm>=limit){wake();return}
    }else s.alarm=max(0,s.alarm-2)
    const still=!s.step&&!dir
    s.idle=still?s.idle+1:0
    const ix=pads.findIndex(p=>same(p,s))
    if(stamp&&still&&ix>=0&&!(s.stamps&(1<<ix))){
      if(++s.rest===rest){
        s.stamps|=1<<ix;s.rest=0;s.anchor=pads[ix]
        emit('stamp')
      }
    }else s.rest=0
  }
  function hint(){
    if(s.status==='won')return '夜邮全部送达！'
    if(s.status==='lost')return '小猫困了，重来吧'
    if(s.paused)return '梦灯亮了，回到落脚处'
    if(s.alarm)return '快离开亮格'
    if(canPost())return '信箱到了，按一下投信'
    if(stamp&&s.stamps!==3){
      if(s.rest)return '停稳，收集月光爪印'
      return s.stamps?'再找一枚青色爪印':'在两枚青色爪印上停步'
    }
    if(s.event==='mail'&&s.tick-s.eventTick<42)return '送达！去另一侧的信箱'
    if(same(s,goal())||s.event==='far'&&s.tick-s.eventTick<34)return '走到金色信箱上再投信'
    if(roam)return '绕开屋脊，避开亮格去投信'
    if(stamp)return '爪印齐了，去金色信箱'
    if(current()==='warning')return '黄格即将亮起，快离开'
    return '等灯暗了再走，途中可停步'
  }
  function snapshot(){
    return {status:s.status,score:s.score,target,hint:hint(),tick:s.tick,time:s.time,pattern,
      x:s.x,y:s.y,position:{x:at().x,y:at().y},moving:!!s.step,next:s.step?{...s.step}:null,
      steps:s.steps,stepFrames:duration,repeatPause:cadence,buffer,wait:s.wait,stunned:s.paused,
      lives:s.lives,maxLives:lives,alarm:s.alarm,limit,exposed:s.photons,current:current(),
      mail:{...goal()},canPost:canPost(),anchor:{...s.anchor},idle:s.idle,event:s.event,eventTick:s.eventTick,
      cols:9,rows:5,cells:s.cells.slice(),covers:blocks.map(b=>({...b})),
      lamps:s.lamps.map(({blocks,offset,...l})=>({...l})),
      pads:pads.map((a,i)=>({...a,marked:!!(s.stamps&(1<<i))})),rest:s.rest,restFrames:rest}
  }
  // Hand-drawn details in logical pixels. Roof tops are the walkable plane.
  let p,back
  const px=x=>104+94*x,py=y=>170+64*y
  const butter='#ffdf79',cream='#fff4c2',white='#fffbf4',jade='#52ffcf',ink='#0c142e',red='#ff715d'
  const [sky,glowSky,far,close,roof,tile,trim,shine]={
    alpine:['#0c1847','#3679ac','#374d83','#17294c','#173259','#22446c','#7299b4','#8beaff'],
    dusk:['#25194c','#f5825a','#813e65','#3c2347','#30264c','#413563','#a87973','#ffc394'],
    neon:['#100e36','#852b98','#472175','#211448','#211e52','#2c2a64','#6669b5','#43ecff'],
    ink:['#09273e','#73b5aa','#296065','#163944','#0e2a3e','#173e52','#428382','#86ddd5']
  }[world]
  function grad(y,h,...colors){
    const g=p.createLinearGradient(0,y,0,h)
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
    return g
  }
  function haze(x,y,h,c){
    const g=p.createRadialGradient(x,y,0,x,y,h)
    g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');return g
  }
  function fill(c,b,w=1){
    if(c){p.fillStyle=c;p.fill()}
    if(b){p.strokeStyle=b;p.lineWidth=w;p.stroke()}
  }
  function rect(c,x,y,w,h){p.fillStyle=c;p.fillRect(x,y,w,h)}
  function box(c,x,y,w,h,r,b,n){p.beginPath();p.roundRect(x,y,w,h,r);fill(c,b,n)}
  function oval(c,x,y,w,h=w,a=0,b,n){
    p.beginPath();p.ellipse(x,y,w,h,a,0,tau);fill(c,b,n)
  }
  function path(c,b,w,x,y,...points){
    p.beginPath();p.moveTo(x,y)
    for(const a of points){
      if(a.length===2)p.lineTo(...a)
      else if(a.length===4)p.quadraticCurveTo(...a)
      else p.bezierCurveTo(...a)
    }
    if(c)p.closePath()
    fill(c,b,w)
  }
  const line=(b,w,x,y,...a)=>path(null,b,w,x,y,...a)
  function arc(b,w,x,y,r,a,d){
    p.beginPath();p.arc(x,y,r,a,d);fill(null,b,w)
  }
  function star(x,y,r,c,b){
    const a=r*.21
    path(c,b,1,x,y-r,[x+a,y-a,x+r*.82,y],[x+a,y+a,x,y+r],[x-a,y+a,x-r*.82,y],[x-a,y-a,x,y-r])
  }
  function local(x,y,k,fn,a=0,f=1){
    p.save();p.translate(x,y);p.rotate(a);p.scale(k*f,k);fn();p.restore()
  }
  const glow=(x,y,h,c)=>oval(haze(x,y,h,c),x,y,h)
  function heart(x,y,k,c){
    local(x,y,k,()=>path(c,'#612c48',1.6,0,12,[-24,-2,-10,-16,0,-7],[10,-16,24,-2,0,12]))
  }
  function pine(x,y,h,c){
    rect(c,x-.04*h,y-h*.52,.08*h,h*.55)
    for(let i=0;i<3;i++){
      const w=h*(.18+.065*i),a=y-h*(1-i*.225)
      path(c,null,0,x,a,[x-w*.45,a+h*.35,x-w,a+h*.48],[x,a+h*.41],[x+w,a+h*.48],[x+w*.45,a+h*.35,x,a])
    }
  }
  function landscape(){
    const rng=random(62378)
    rect(grad(0,172,sky,glowSky,close),0,0,960,540)
    for(let i=0;i<120;i++){
      const x=rng()*960,y=rng()*132
      if(i%11)oval('#fbf8d8a6',x,y,.7+rng())
      else star(x,y,2+rng()*4,white)
    }
    const mx=snow?203:sand?711:city?178:760,my=sand?57:55
    glow(mx,my,146,shine+'83')
    oval(grad(21,92,white,shine),mx,my,36)
    if(!sand&&!city)oval(snow?'#477da6':'#49898f',mx+13,my-10,31)
    for(let i=0;i<8;i++){
      const x=rng()*960,y=24+rng()*71
      path('#fffad423',null,0,x-76,y,[x-5,y-12,x+8,y-5],[x+51,y-4,x+84,y+1])
    }
    if(snow){
      for(let x=-10;x<962;x+=2){
        const y=65+18*cos(x*.012)+12*sin(.022*x)
        rect(grad(y-78,y,'#5df8dd00','#5df8dd59'),x,y-78,2,78)
      }
      for(let i=0;i<12;i++){
        const x=92*i+10,y=35+43*rng()
        path(far,null,0,x-93,141,[x,y],[x+86,133])
        path(close,null,0,x,y,[x+3,y+38],[x-18,150],[x-81,147])
        path('#b3d3e3',null,0,x-32,y+36,[x,y],[x+29,y+30],[x+13,y+24],[x+10,y+34],[x-4,y+18])
      }
      for(let i=0;i<86;i++)pine(i*12,157,29+rng()*56,close)
      for(const side of [18,944])for(let i=0;i<11;i++)pine(side+rng()*23,139+i*42,89+71*rng(),i%2?close:ink)
    }else if(city){
      for(let i=0;i<5;i++)rect('#783479a3',mx-36,my+1+i*6,72,i+1)
      for(let k=0;k<2;k++){
        for(let x=-17;x<972;){
          const y=28+33*k+rng()*54,w=13+33*rng(),c=k?close:far
          rect(c,x,y,w,171-y)
          rect(k?'#d865f9':shine,x,y,w,2)
          if(rng()<.6){rect(c,x+6,y-18,2,18);oval(red,x+7,y-20,2)}
          for(let j=5;j<w-3;j+=9)for(let t=y+6;t<143;t+=11)
            if(rng()<.4)rect(rng()<.5?'#ab5bea':'#6396e3',x+j,t,4,5)
          x+=w+4
        }
      }
      for(const x of [1,923]){
        rect(ink,x,58,43,470)
        for(let k=0;k<40;k++)rect(k%3?'#6a397c':'#ea56ae',x+7,79+11*k,23,4)
        box('#262351',x+3,210,32,121,9,'#48f6ff',3)
        for(let j=0;j<3;j++)star(x+19,234+j*35,13,'#fe90ee')
      }
    }else if(sand){
      for(let i=0;i<14;i++){
        const x=i*79,y=35+41*rng()
        path(far,null,0,x-90,150,[x-32,y+49],[x-20,y],[x+17,y],[x+33,y+69],[x+67,147])
        path('#cb615b',null,0,x-20,y,[x+17,y],[x+33,y+69],[x+12,y+41],[x+8,y+7])
      }
      for(let j=0;j<3;j++)path(j%2?'#b4525a':close,null,0,0,83+16*j,
        [305,44+23*j,518,132,960,71+17*j],[960,189],[0,189])
      for(const x of [24,938]){
        rect(ink,x-17,48,34,430)
        for(let j=0;j<9;j++)rect('#79405b',x-16,71+44*j,32,3)
        path(ink,null,0,x-33,65,[x,19],[x+33,65])
        oval('#ffbd72',x,48,5)
        for(let j=0;j<5;j++){
          box('#f28b57',x-6,105+76*j,12,31,6)
          glow(x,121+76*j,25,'#ff845883')
        }
      }
    }else{
      for(let i=0;i<12;i++){
        const x=i*86+11,y=35+51*rng()
        path(grad(y,151,far,glowSky),null,0,x-89,143,[x-29,y+47,x-42,y,x,y],[x+35,y+6,x+23,y+87,x+99,150])
        for(let j=0;j<9;j++)oval('#0c4554a3',x+rng()*48-35,y+rng()*14,9,5)
      }
      for(let i=0;i<20;i++)oval('#b7e9d542',rng()*960,78+rng()*31,99*rng(),3+rng()*5)
      for(const x of [103,848]){
        line(ink,3,x,24,[x,55])
        for(let i=0;i<3;i++){
          const w=28+i*8,y=49+i*26
          rect(close,x-w*.63,y,1.26*w,27)
          path(ink,null,0,x-w,y,[x-w-7,y-10],[x-12,y-6,x,y-25],[x+8,y-6,x+w+6,y-10],[x+w,y])
          for(let k=-1;k<=1;k++)rect('#ffc583',x+11*k-3,y+7,6,14)
        }
      }
      for(const x of [13,952])for(let i=0;i<8;i++){
        const u=x+9*cos(i),v=170+49*i
        line(ink,8,u,540,[u-9,v+56,u+8,v-28])
        for(let k=0;k<19;k++)oval(k%3?'#4e3653':'#d4808c',u+rng()*50-25,v+rng()*45-34,8,4,k)
      }
    }
    for(let i=0;i<11;i++){
      const x=i*97-8,y=111+floor(rng()*15)
      rect(ink,x-40,y,80,56)
      path(close,null,0,x-47,y,[x,y-27],[x+47,y])
      for(let j=-1;j<=1;j++){
        rect(cream,x+16*j-4,y+4,8,10);glow(x+16*j,y+8,19,'#ffac478c')
      }
    }
    // The playable roof and the ledge below it.
    box('#090f27',41,118,878,370,24,trim,4)
    box(close,45,120,870,355,20,shine+'89',2.5)
    rect(ink,47,468,866,25)
    for(let i=0;i<36;i++){
      const x=51+24*i
      box(roof,x,467,21,17,5,trim,1)
      if(snow)path('#b9edff',null,0,x,482,[x+6,490+21*rng()],[x+13,482])
      else if(city)rect(i%3?shine:'#ed78c6',x,481,16,3)
      else if(i%4===0){
        line('#b19564',2,x,484,[x,511]);oval(red,x,510,9,13);oval(cream,x,510,5,8)
        glow(x,510,33,'#ffac535e')
      }
    }
    for(const a of tiles){
      const x=px(a.x),y=py(a.y),c=(a.x+a.y)%2?roof:tile
      box(ink,x-46,y-32,92,65,9)
      box(grad(y-30,y+32,c,roof),x-45,y-32,90,62,8,trim+'82',1.5)
      if(snow||sand){
        for(let j=0;j<3;j++)line(trim+'54',1,x-37,y-20+19*j,[x-20+rng()*55,y-20+19*j])
        for(let j=0;j<3;j++)oval(shine+'40',x-34+rng()*65,y-25+rng()*45,1.6)
      }else if(city){
        line(shine+'44',2,x-39,y+10,[x-39,y+18],[x-31,y+23],[x-14,y+23])
        rect('#eb67ed4b',x+26,y-25,11,3)
      }else{
        for(let k=0;k<3;k++)arc(trim+'5c',1.5,x-25+26*k,y+10,13,PI,2*PI)
      }
      if(!a.wall){
        path('#93c1df58',null,0,x,y-4,[x+5,y],[x,y+4],[x-5,y])
      }
    }
    for(let j=0;j<3;j++)for(const x of [47,913])oval(cream,x,152+j*139,3)
  }
  function paw(x,y,k,c){
    local(x,y,k,()=>{
      oval(c,0,5,10,7)
      for(let i=0;i<4;i++)oval(c,(i-1.5)*7,abs(i-1.5)*6-10,3.2,4.6,(i-1.5)*.38)
    })
  }
  function stampPad(a,i){
    const x=px(a.x),y=py(a.y),ok=s.stamps&(1<<i)
    glow(x,y,60,'#20f4be60')
    box(ok?'#164452':'#106457',x-42,y-30,84,59,14,ok?'#5ec6b7':jade,3)
    if(ok)line(jade,6,x-14,y,[x-3,y+11],[x+16,y-12])
    else{
      paw(x,y,1.87+.09*sin(5*s.time),jade)
      star(x-31,y-14,7,cream);star(x+32,y+15,6,white)
    }
  }
  function moonlight(l){
    const x=px(l.x),y=py(l.y)
    if(l.active||l.state==='warning'){
      const beam=grad(y,py(l.y+l.side*5.35),'#fff5a6e8','#ffc96693','#ff886842')
      p.save()
      if(!l.active)p.globalAlpha=.15+.11*sin(17*s.time)
      p.beginPath();p.moveTo(x,y)
      for(let i=0;i<=80;i++){
        const angle=l.width*(i/40-1),d=depth(l,angle)
        p.lineTo(px(l.x+d*angle),py(l.y+d*l.side))
      }
      p.closePath()
      fill(beam,l.active?'#ffda8491':'#ffb435',2)
      p.restore()
    }
    // The centre of the tile decides whether the whole step counts.
    for(const a of tiles){
      if(abs(a.x-l.column)>1)continue
      const code=s.cells[id(a.x,a.y)],x=px(a.x),y=py(a.y)
      if(code==='lit'||code==='warning'||code==='dark'){
        const hot=code==='lit',warn=code==='warning'
        const edge=hot?'#ffd593':warn?'#ffb44e':jade
        if(!hot)p.setLineDash(warn?[10,7]:[5,9])
        box(hot?'#ff8c3282':warn?'#db92212e':'#3af5b71c',x-42,y-29,84,56,8,edge,hot?3:2)
        p.setLineDash([])
        if(hot){
          path(cream,'#81432d',2,x-13,y,[x,y-15,x+13,y],[x,y+15,x-13,y])
          oval('#65344d',x,y,5);oval(white,x+1,y-2,1.6)
        }else if(warn){
          box(butter,x-3,y-11,6,15,3)
          oval(butter,x,y+10,3.4)
        }
      }else if(code==='shadow'){
        box('#05102e78',x-43,y-30,86,59,9,'#56839385',1)
        line('#74afbf99',2,x-11,y-3,[x,y+9,x+11,y-3])
        for(let j=-1;j<=1;j++)line('#74afbf99',2,x+j*7,y+3-abs(j)*2,[x+j*10,y+8-abs(j)*2])
      }
    }
  }
  function lantern(l){
    const x=px(l.x),y=py(l.y)-l.side*2,k=l.active?1:.91
    if(roam)line('#a78660',5,px(l.column)-58,y,[px(l.column)+58,y])
    const c=l.active?butter:l.state==='warning'?'#ff924a':jade
    glow(x,y,69,c+'a1')
    local(x,y,k,()=>{
      for(const f of [-1,1]){
        path('#7e6098',ink,2,18*f,2,[f*37,-15,f*44,-4],[f*42,9,f*30,11],[f*36,16],[f*27,22,f*14,6])
        path('#efb96b',ink,2,7*f,-15,[25*f,-26],[23*f,-5])
      }
      oval(l.active?'#c87545':'#456896',0,0,27,24,0,ink,3)
      oval(c,0,1,24,20)
      oval(l.active?'#fff2bd':'#c6f6fc',0,2,20,15)
      for(const f of [-1,1]){
        if(l.active){
          oval(ink,9*f,1,4.3,6);oval(white,9*f+1,-1,1.6)
        }else line(ink,3,f*9-4,0,[f*9,5,f*9+4,0])
        oval('#f7806b',f*14,7,4,2.4)
      }
      path('#ad603d',null,0,-4,5,[0,10],[4,5])
      star(0,-16,6,white)
      if(!stamp){
        const span=l.state==='over'?day:l.state==='away'?night:l.active?day:night
        arc(ink,6,0,0,31,0,tau)
        arc(c,4,0,0,31,-PI/2,-PI/2+tau*clamp(l.remaining/span,.01,1))
      }
    })
  }
  function obstacle(a){
    const x=px(a.x),y=py(a.y)
    local(x,y,1,()=>{
      box('#070d24',-45,-34,90,69,11)
      box(grad(-35,22,trim,close),-43,-33,86,59,9,trim,2)
      if(snow){
        box('#799fc1',-41,-31,82,49,10,'#c4edff',3)
        for(const f of [-1,1]){
          const u=f*19
          pine(u,19,54,'#123552')
          for(let j=0;j<3;j++){
            const w=10+j*3,v=-33+12*j
            path('#daf6ff',null,0,u,v,[u-w,v+21],[u-4,v+15],[u,v+19],[u+w,v+20])
          }
        }
        path('#bae6fa',null,0,-44,20,[-27,10,3,21,16,12],[26,18,37,9,44,19],[41,24],[-40,24])
      }else if(sand){
        box('#a85551',-39,-32,78,48,7,'#e68f5b',3)
        path('#653452','#eb9766',2,-21,17,[-21,-2,-23,-10,0,-22],[22,-9,21,-3,21,17])
        star(0,-1,11,cream)
        for(const q of [-28,28]){rect('#6b3445',q-4,-24,8,39);rect('#f3af68',q-6,-24,12,5)}
        rect('#f5aa61',-41,13,82,4)
      }else if(city){
        box('#252151',-39,-31,78,48,8,'#ae7bef',3)
        box('#423b86',-31,-23,62,32,7,'#5983dd',2)
        for(let i=0;i<4;i++)line('#53daec',4,-23+12*i,2,[-12+12*i,-16])
        rect('#f869cd',-36,18,72,4)
      }else{
        box('#49354b',-34,-14,68,34,3,'#87645a',1)
        for(let i=0;i<8;i++)rect('#dd9071',-28+8*i,-9,3,24)
        path('#112534',ink,2,-44,-5,[-36,-16,-12,-7,0,-37],[12,-7,36,-16,44,-5],[32,0],[-32,0])
        line('#8fc1b8',3,-43,-8,[-11,-14,0,-32],[11,-14,43,-8])
        for(let i=-2;i<=2;i++)oval('#6d8697',16*i,-4,4)
      }
    })
  }
  function letter(x,y,k,angle=0){
    local(x,y,k,()=>{
      box('#fff4c9',-18,-12,36,24,3,ink,2.8)
      line('#bd7743',1.7,-16,-9,[0,3],[16,-9])
      heart(0,2,.35,'#ff6556')
    },angle)
  }
  function mailbox(){
    const a=goal(),x=px(a.x),y=py(a.y)
    glow(x,y,75,'#ffb630b3')
    box('#b9673857',x-43,y-29,86,57,9,cream,3)
    local(x,y,1,()=>{
      oval('#311c3f99',0,22,32,7)
      rect('#ffab62',-6,1,12,22)
      box('#be3f4d',-25,-27,50,40,10,ink,3)
      box('#ff7b49',-22,-25,44,33,8,'#feb55f',3)
      box('#551a3c',-16,-15,32,7,3)
      box('#ffe580',-10,0,20,4,2)
      line('#ffdd86',4,23,-8,[23,-38])
      path(butter,ink,1.5,23,-42,[39,-36],[23,-30])
      letter(0,-33+sin(4*s.time)*3,1.06)
      star(-28,-22,9,cream)
      star(35,8,8,cream)
    })
  }
  function cat(){
    const q=s.step?s.step.frame/duration:0
    const k=feel==='snap'?q:feel==='weight'?q*q*(3-2*q):q*.54+q*q*(3-2*q)*.46
    const x=px(s.x+(s.step?s.step.x-s.x:0)*k),y=py(s.y+(s.step?s.step.y-s.y:0)*k)
    const hop=sin(q*PI),t=s.time
    const sit=s.idle>14&&current()!=='lit'
    const step=sin(q*PI*2)*9
    if(s.paused&&s.returnFrom){
      const m=s.paused/18
      arc(cream,3,px(s.returnFrom.x),py(s.returnFrom.y),57-39*m,0,tau)
    }
    for(const f of s.tail){
      const a=1-(s.tick-f.tick)/43
      if(a>0){
        p.save();p.globalAlpha=.51*a;paw(px(f.x),py(f.y),.64,cream);p.restore()
      }
    }
    oval('#080a22b5',x,y+20,31,10)
    oval(null,x,y+18,33,10,0,s.alarm?red:jade,2.4)
    local(x,y-4-7*hop+(sit?3:0),1,()=>{
      const fur='#263450',outer='#081129',apron='#ffedc9',apricot='#ef9152'
      const tail=[-40,25,-43,-18+sin(5*t)*7,-28,-10+sin(4*t)*6]
      line(outer,12,-11,16,tail);line(apron,8,-11,16,tail)
      line(apricot,7,-30,-10+sin(t*4)*6,[-35,-10+sin(4*t)*6])
      for(const f of [-1,1])oval(apron,10*f+step*f,22-hop*3*f,8.7,5,.1*f,outer,2)
      oval(fur,-2,8,19,16,0,apron,2)
      oval(apron,4,10,11,12)
      path('#ef604a',outer,2,-11,-4,[-38,-7-hop*4],[-29,2],[-36,8],[-9,4])
      line('#f25d4f',8,-16,3,[0,12,17,1])
      oval(butter,3,10,5,5,0,outer,1.5)
      local(1,-10+(sit?2:0)+1.1*sin(3*t),1,()=>{
        path(apron,outer,3,-24,1,[-25,-29,-21,-29],[-6,-19],[11,-18],[24,-26],[25,0],[26,19,1,19],[-24,19,-24,1])
        path(apricot,null,0,-22,2,[-23,-26],[-7,-17],[2,-17],[-3,-5,-14,-2,-22,2])
        path(fur,null,0,23,-2,[23,-23],[11,-16],[15,-6,23,-2])
        path('#f89384',null,0,-19,-11,[-20,-21],[-11,-14])
        path('#ef927c',null,0,14,-14,[21,-20],[21,-10])
        for(const f of [-1,1]){
          const u=f*10+3
          if((t%4.2>4.03&&sit)||s.paused)line(outer,3,u-4,1,[u,5,u+4,1])
          else{oval(outer,u,0,3.8,5.6);oval(white,u+1,-2,1.55)}
          oval('#f29980',f*16+2,6,4,2)
          line(apron,1.6,22*f,4,[31*f,1]);line(apron,1.6,22*f,7,[30*f,9])
        }
        path(outer,null,0,1,4,[7,4],[4,7])
        line(outer,1.5,0,8,[2,10,4,7],[6,10,9,8])
      },.08*step/9-.03)
      letter(-15,12,.58,-.18)
    },hop*.07,s.face)
    const locked=canPost()
    if(s.alarm||s.rest||locked||s.event==='stamp'&&s.tick-s.eventTick<26){
      const u=y-55-6*hop
      if(s.alarm){
        oval(red,x,u,15,15,0,cream,2);box(white,x-2.5,u-10,5,12,2);oval(white,x,u+7,2.7)
      }else if(locked)letter(x,u,.87)
      else{
        oval(ink,x,u,17)
        arc(jade,4,x,u,17,-PI/2,-PI/2+tau*(s.rest/rest||1))
        paw(x,u,.83,jade)
      }
    }
  }
  function feedback(){
    const age=s.tick-s.eventTick
    if(s.event==='mail'&&age<53){
      const k=age/53
      const x=px(s.anchor.x)+(s.anchor.x?-1:1)*(38+74*k),y=py(s.anchor.y)-34-127*k
      glow(x,y,63,'#ffda7886')
      letter(x,y,1.35,-.25*sin(k*PI))
      for(let i=0;i<10;i++)star(x+cos(tau*i/10)*(31+46*k),y+sin(tau*i/10)*(30+44*k),8*(1-k),butter)
    }
    box('#0d1231e8',392,478,176,50,19,trim,2)
    for(let i=0;i<lives;i++)heart(480+(i-(lives-1)/2)*36,503,1.11,i<s.lives?'#ff7977':'#51465f')
    if(stamp){
      box('#0d1231e8',56,478,147,50,19,trim,2)
      letter(84,503,.85)
      for(let i=0;i<2;i++)paw(128+44*i,504,1.27,s.stamps&(1<<i)?jade:'#716e92')
    }
    if(s.alarm||s.paused){
      const a=s.alarm?s.alarm/limit:s.paused/18
      p.save();p.globalAlpha=a
      box(null,6,6,948,528,23,'#ff6d6385',12)
      p.restore()
    }
  }
  function draw(ctx){
    p=ctx;p.save()
    p.lineJoin='round';p.lineCap='round'
    if(!back&&typeof OffscreenCanvas!=='undefined'){
      const canvas=new OffscreenCanvas(960,540),art=canvas.getContext('2d')
      if(art){
        p=art;p.lineJoin='round';p.lineCap='round'
        landscape();p=ctx;back=canvas
      }
    }
    if(back)p.drawImage(back,0,0)
    else landscape()
    for(const l of s.lamps)moonlight(l)
    for(const a of blocks)obstacle(a)
    for(const [i,a] of pads.entries())stampPad(a,i)
    for(const l of s.lamps)lantern(l)
    mailbox()
    for(let i=1;i<53;i++){
      const x=(i*211.91+9*sin(s.time+i)+(city?0:6*s.time))%960
      const y=(i*137.37+s.time*(snow?25:city?89:sand?9:11))%549
      if(city)line('#88cee35c',1.4,x,y,[x-4,y+11])
      else if(snow)oval('#effeffa9',x,y,i%3+1.1)
      else if(sand)star(x,y,1.7+sin(i+s.time*2),'#ffd788b0')
      else oval('#ffafa99e',x,y,4.1,2.1,i+s.time*2)
    }
    cat();feedback()
    p.restore()
  }
  return {step,draw,snapshot,reset}
}
