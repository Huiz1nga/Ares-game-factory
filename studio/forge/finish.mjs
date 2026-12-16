// Each instance has its own clock and art cache. Painting has no access to game inputs or scoring.
// This file also travels inside self-contained downloads, with no remote fonts or artwork.
export function decorate(create,layered=true){
  return function createDecorated(config){
    const {look,grade,tempo,...core}=config
    const scene=create(core)
    const vista=placesFor(core,layered)
    if(!look&&!vista)return scene
    const guard=layered===true?protect(config,()=>scene.snapshot()):null
    let elapsed=0,brush,lighting
    return {
      step(dt,input){elapsed+=dt;return scene.step(dt,input)},
      snapshot:()=>scene.snapshot(),
      ...(scene.audio?{audio:(ctx,on)=>scene.audio(ctx,on)}:{}),
      reset(){elapsed=0;return scene.reset()},
      draw(ctx){
        if(vista?.drawScene)vista.drawScene(ctx,scene,elapsed)
        else {
          scene.draw(ctx)
          if(vista)vista.draw(ctx,scene.snapshot())
        }
        if(!look)return
        guard?.capture(ctx)
        if(grade&&look!=='spectrum'){
          lighting??=brushes('spectrum',core.engine,grade,.68)
          lighting(ctx,elapsed)
        }
        if(!brush)brush=brushes(look,core.engine,grade)
        brush(ctx,elapsed)
        guard?.finish(ctx)
      }
    }
  }
}
function brushes(kind,engine,grade,intensity=1){
  const W=960,H=540,{PI,sin,cos}=Math,TAU=PI*2
  const board=!['drive','fly','traverse','jump','survive'].includes(engine)
  const canvas=(w=W,h=H)=>{const e=document.createElement('canvas');e.width=w;e.height=h;return e}
  const layer=canvas(),g=layer.getContext('2d')
  let k=471355
  const rnd=()=>((k=(1664525*k+1013904223)>>>0)/4294967296)
  const blend=(c,method,color,alpha=1)=>{
    c.save();c.globalCompositeOperation=method;c.globalAlpha=alpha;c.fillStyle=color;c.fillRect(0,0,W,H);c.restore()
  }
  function polygon(c,col,points){
    c.fillStyle=col;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()
  }
  function circle(c,col,x,y,r){
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
  }
  function line(c,col,x,y,u,v,l=1){
    c.strokeStyle=col;c.lineWidth=l;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  function gradient(c,x,y,r,color){
    const f=c.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,color);f.addColorStop(1,color.slice(0,7)+'00')
    c.fillStyle=f;c.fillRect(x-r,y-r,2*r,2*r)
  }
  function stray(c,color,x,y,s){
    c.beginPath();c.moveTo(x,y-s);c.quadraticCurveTo(x+s*.1,y-s*.07,x+s*.8,y)
    c.quadraticCurveTo(x+s*.1,y+s*.08,x,y+s);c.quadraticCurveTo(x-s*.1,y+s*.08,x-s*.8,y)
    c.quadraticCurveTo(x-s*.1,y-s*.05,x,y-s);c.fillStyle=color;c.fill()
  }
  function grain(n,color){
    for(let i=0;i<n;i++){
      g.fillStyle=i%2?color:'#fff2';g.globalAlpha=.1+rnd()*.38
      g.fillRect(rnd()*W,rnd()*H,1+rnd()*1.5,1+rnd()*.75)
    }
    g.globalAlpha=1
  }
  function shades(top,base,opacity=1){
    const f=g.createLinearGradient(0,0,0,H)
    f.addColorStop(0,top);f.addColorStop(.54,top.slice(0,7)+'00');f.addColorStop(1,base)
    blend(g,'source-over',f,opacity)
  }
  function haze(col){
    const f=g.createRadialGradient(480,254,140,480,250,540)
    f.addColorStop(0,col.slice(0,7)+'00');f.addColorStop(1,col)
    g.fillStyle=f;g.fillRect(0,0,W,H)
  }
  const stars=(count,ratio)=>{
    for(let i=0;i<count;i++){
      const x=rnd()*W,y=rnd()*H*ratio,r=rnd()*1.6
      if(i%17===0)stray(g,'#c8e9ffe3',x,y,2+r*3)
      else circle(g,'#eefcffb0',x,y,r*.75)
    }
  }
  const shade={
    anime:['screen','#ed7bbb',.16],gallery:['saturation','#b9a893',.31],mystic:['color','#5c40a3',.19],
    violet:['color','#ce52ef',.29],deep:['multiply','#4e669b',.49],candy:['screen','#ffa4ad',.23],
    duskfilm:['color','#bf8245',.31],ember:['multiply','#f18055',.31],pastel:['screen','#ffd19d',.18],
    ocean:['color','#158baf',.4],aurora:['color','#52afc5',.19],clean:['saturation','#ffb935',.25],
    vintage:['color','#a27a4c',.48],paper:['multiply','#f5e6ca',.38],manga:['saturation','#ef6417',.28],
    field:['color','#73af55',.32],noir:['multiply','#536293',.36],cosmos:['color','#45469c',.37],
    tech:['color','#0fb1d7',.21],mono:['saturation','#808080',.89]
  }[kind]
  const block=kind==='pixel'?(board?1.5:3):kind==='clean'?(board?1.25:2):0
  const low=block?canvas(Math.round(W/block),Math.round(H/block)):null
  const small=low?.getContext('2d')
  let transfer
  switch(kind){
    case 'spectrum':{
      const [shadow,mid,high,light,chroma,contrast,temperature]=grade
      // Relight original geometry through a split tone and a directional key.
      // No readback, resampling of the input art or replacement of the player's canvas.
      const key=temperature<0?.73:.31
      const band=g.createLinearGradient(W*key,0,W*(1-key),H)
      band.addColorStop(0,high);band.addColorStop(.44,mid);band.addColorStop(1,shadow)
      blend(g,'source-over',band)
      const power=(board?.83:1)*intensity
      transfer=c=>{
        c.save()
        c.globalCompositeOperation='color'
        c.globalAlpha=power*(.23+Math.min(.32,chroma/130))
        c.drawImage(layer,0,0)
        c.globalCompositeOperation='soft-light'
        c.globalAlpha=power*(.22+Math.min(.28,contrast/150))
        c.drawImage(layer,0,0)
        c.restore()
        if(light<43)blend(c,'multiply',shadow,power*Math.min(.26,(43-light)/145))
        if(light>52)blend(c,'screen',high,power*Math.min(.24,(light-52)/132))
        if(chroma<19)blend(c,'saturation','#808080',power*(19-chroma)/36)
        if(contrast>29)blend(c,'overlay',mid,power*Math.min(.12,(contrast-29)/350))
      }
      break
    }
    case 'pixel':
      for(let j=0;j<H;j+=3){g.fillStyle='#14264a24';g.fillRect(0,j,W,1)}
      haze('#1a174589');break
    case 'mono':
      shades('#fcfcfc30','#06151c59');grain(10000,'#02132755');haze('#00040b77');break
    case 'paper':
      grain(25000,'#67380d52')
      for(let n=0;n<1800;n++){
        const x=rnd()*W,y=rnd()*H
        line(g,n%3?'#6d512119':'#fffeee4a',x,y,x+8*rnd()-4,y+4*rnd()-2,.6)
      }
      for(let j=0;j<160;j++){
        const x=rnd()*W,y=j%2?6:534
        circle(g,j%3?'#4e433713':'#6f552520',x,y+rnd()*14-7,rnd()*11)
      }
      haze('#4c35162b');break
    case 'manga':
      for(let y=0;y<H;y+=7)for(let x=y%2?0:3.5;x<W;x+=7){
        const a=Math.max(Math.abs(x-480)/480,Math.abs(y-270)/270)
        if(a>.55)circle(g,'#280b3b58',x,y,(a-.55)*5.1)
      }
      for(let i=0;i<105;i++){
        const x=rnd()*W,y=(i%2?0:H),n=.015+rnd()**3*.21
        polygon(g,i%3?'#371b4845':'#fff9e098',[[x,y],[x+1+4*rnd(),y],[x+(480-x)*n,y+(270-y)*n]])
      }
      break
    case 'anime':
      shades('#e43e994f','#39245947');gradient(g,140,10,375,'#fff2cbad')
      for(let i=0;i<10;i++)line(g,'#fff6e54a',110+i*6,0,-55+i*6,250,1+rnd()*4)
      break
    case 'vintage':
      shades('#f9b95932','#3e173954');grain(12000,'#391b0e49');haze('#3a1d0f7c')
      for(const x of [0,W])for(const y of [0,H]){
        g.save();g.translate(x,y);g.scale(x?-1:1,y?-1:1)
        for(let i=0;i<11;i++)line(g,'#ffd585aa',5,54-i*4,12+i*5,4,1.3)
        line(g,'#f8c66da6',5,75,5,5);line(g,'#f8c66da6',5,5,78,5);g.restore()
      }
      break
    case 'gallery':
      shades('#aacbd019','#201f3059');gradient(g,673,-150,377,'#ffe9b753');haze('#040d2047');grain(6500,'#1c355538');break
    case 'duskfilm':
      shades('#f5b14e21','#33111b5b');haze('#301f2674');grain(19000,'#3d2b2f88')
      for(let i=0;i<12;i++)line(g,'#fff4cb29',i*82+15,0,i*82+16,H,.65)
      gradient(g,953,328,186,'#ff70492e');break
    case 'ocean':
      shades('#53eadd56','#08266080')
      for(let i=0;i<43;i++){
        const x=rnd()*1400-200
        polygon(g,'#b4fff716',[[x,0],[x+16*rnd(),0],[x-160-rnd()*40,H*.44]])
      }
      break
    case 'tech':
      shades('#0620505e','#00408040')
      for(const x of [0,W]){
        g.save();g.translate(x,0);g.scale(x?-1:1,1)
        for(let i=0;i<13;i++){
          const h=50+i*32+rnd()*16,t=8+rnd()*55,v=h+(rnd()>.5?-15:15)
          line(g,'#8eefffa6',0,h,t,h);line(g,'#8eefffa6',t,h,t+15,v)
          circle(g,'#01f3fcbd',t+15,v,rnd()*2+1)
        }
        g.restore()
      }
      haze('#1f16495d');break
    case 'cosmos':
      shades('#100e4b91','#25166555');stars(240,.36)
      g.save();g.translate(774,77);g.rotate(-.21)
      gradient(g,0,0,103,'#db72d94f')
      g.beginPath();g.ellipse(0,0,79,12,0,PI,TAU);g.strokeStyle='#e4dafb91';g.lineWidth=4;g.stroke()
      let grad=g.createLinearGradient(-27,-29,23,31)
      grad.addColorStop(0,'#f1bcdd');grad.addColorStop(.42,'#9171b8');grad.addColorStop(1,'#282150')
      circle(g,grad,0,0,37)
      g.beginPath();g.ellipse(0,0,79,12,0,0,PI);g.strokeStyle='#f7dffbbc';g.lineWidth=4;g.stroke();g.restore()
      break
    case 'aurora':
      shades('#06458866','#c7f7ff41')
      for(let i=0;i<W;i+=3){
        const b=85+45*sin(.011*i)+5*cos(.027*i)
        let f=g.createLinearGradient(0,-25,0,b)
        f.addColorStop(0,'#44c2f600');f.addColorStop(.8,'#76fff888');f.addColorStop(1,'#62fee500')
        g.fillStyle=f;g.fillRect(i,0,3,b)
      }
      break
    case 'field':
      shades('#87b83e54','#04351e5f')
      for(let j=0;j<2;j++){
        g.save();if(j){g.translate(W,0);g.scale(-1,1)}
        for(let i=0;i<5;i++){
          const x=46+rnd()*144,y=46+rnd()*64
          line(g,'#173b2769',-18,0,x,y,2)
          for(let n=0;n<12;n++){
            g.save();g.translate(x*n/12,y*n/12);g.rotate(rnd()*PI)
            g.fillStyle=n%3?'#36642ba0':'#618f44a4';g.beginPath();g.ellipse(0,1,17,5,0,0,TAU);g.fill();g.restore()
          }
        }
        g.restore()
      }
      gradient(g,362,1,230,'#fff7a77d');break
    case 'deep':
      shades('#04122662','#070d2152');haze('#07081bc2');grain(9000,'#1120374a');break
    case 'noir':
      shades('#18173a58','#07082777');haze('#00093474')
      gradient(g,902,114,164,'#e36ab54d');gradient(g,68,215,200,'#5ff7fd4b');break
    case 'clean':
      for(let i=0;i<28;i++){
        const x=rnd()*W,y=i%2?0:H
        polygon(g,i%3?'#b8e8ff33':'#ffefaa36',[[x,y],[x+4+rnd()*145,y],[x-60+rnd()*200,y+(y?-1:1)*rnd()*84]])
      }
      break
    case 'mystic':
      shades('#753ab33d','#0b1e4855');gradient(g,112,11,180,'#9885fd84')
      for(let i=0;i<12;i++){
        const x=i%2?rnd()*90:W-rnd()*90,y=H-rnd()*155,r=6+16*rnd()
        polygon(g,'#8bf5ff7d',[[x,y-r*1.7],[x-6,y],[x,y+r],[x+6,y]])
        polygon(g,'#fcf9ffc2',[[x,y-r*1.7],[x-6,y],[x,y+r]])
      }
      break
    case 'violet':
      shades('#5f25885e','#2c38a44c');stars(120,.32)
      for(let i=0;i<5;i++){
        g.strokeStyle=['#ff669e67','#ffb12c67','#fff4bd67','#6ce9d567','#92bbff67'][i]
        g.lineWidth=8;g.beginPath();g.arc(718,-152,307+i*8,0,PI);g.stroke()
      }
      break
    case 'pastel':
    case 'candy':
      for(let i=0;i<38;i++){
        const x=rnd()*W,y=i%2?rnd()*123:H-rnd()*70
        circle(g,i%3?'#fff7c63c':'#f0809970',x,y,rnd()*33)
      }
      gradient(g,285,14,207,'#fff19447');break
  }
  const particles=Array.from({length:82},()=>[rnd(),rnd(),rnd(),rnd()])
  const reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches
  return (c,clock)=>{
    if(transfer){transfer(c);return}
    const t=reduce?0:clock
    c.save()
    if(low){
      small.imageSmoothingEnabled=true;small.drawImage(c.canvas,0,0,low.width,low.height)
      c.imageSmoothingEnabled=false;c.drawImage(low,0,0,W,H)
    }
    if(shade)blend(c,...shade)
    c.globalAlpha=board?.67:1
    c.drawImage(layer,0,0)
    for(let i=0;i<particles.length;i++){
      const [a,b,d,e]=particles[i]
      const speed=.04+.09*d
      const x=(a*1120-t*(12+d*17)%1120+1120)%1120-80
      const y=((b+t*speed)%1)*594-27
      const r=1+d*3,amp=.6+.35*sin(4*t+a*65)
      if(board&&x>80&&x<880&&y>70&&y<486)continue
      if(kind==='noir')line(c,'#b6e6ff68',x,y,x-4,y+20,r*.27)
      else if(kind==='aurora')circle(c,'#ffffffa6',x+sin(t*2+i)*10,y,r*.74)
      else if(kind==='ember'&&i<41){line(c,'#ffe296bf',x,H-y,x+3,H-y+3,1.1);circle(c,'#ff8d12a0',x,H-y,r*.76)}
      else if((kind==='anime'||kind==='field')&&i<20){
        c.save();c.translate(x+sin(2*t+d*7)*22,y);c.rotate(sin(t*1.5+i)*1.9)
        c.beginPath();c.ellipse(0,0,2.3*r,r*(.3+Math.abs(cos(t+i))*.73),0,0,TAU)
        c.fillStyle=kind==='anime'?(e>.5?'#ff94bace':'#ffdce9e6'):'#98bf4acc';c.fill();c.restore()
      }else if(kind==='mystic'&&i<38){
        circle(c,'#fff49e4d',x,H-y,r*2.3*amp);circle(c,'#fcffb4e6',x,H-y,r*.62)
      }else if(kind==='ocean'&&i<20){
        c.strokeStyle='#ceffff8d';c.lineWidth=1;c.beginPath();c.arc(x,H-y,r*1.75,0,TAU);c.stroke()
        circle(c,'#cdfbffc2',x-r*.6,H-y-r*.6,1)
      }else if((kind==='cosmos'||kind==='violet')&&i<6){
        const p=(t*.27+d*4)%1
        if(p<.24)line(c,'#fff0ffa8',a*W-520*p,30+340*p,a*W-520*p+42,30+340*p-27,1.3)
      }else if((kind==='candy'||kind==='pastel')&&i<17){
        const h=H-y
        if(kind==='pastel'||i%2===0)stray(c,'#fffad3d9',x,h,amp*r*2.7)
        else{
          const rr=r*1.65
          c.beginPath();c.moveTo(x,h);c.bezierCurveTo(x-rr,h-rr*1.6,x-2.8*rr,h,x,h+1.6*rr)
          c.bezierCurveTo(x+2.8*rr,h,x+rr,h-rr*1.6,x,h);c.fillStyle='#ff7691cb';c.fill()
        }
      }else if(kind==='pixel'&&i<18){
        c.fillStyle=i%2?'#b7fffea9':'#ffda7aa9'
        c.fillRect(3*Math.floor(x/3),3*Math.floor((H-y)/3),3,3)
      }
    }
    if(kind==='tech'){
      const y=(t*54+120)%H
      line(c,'#bdffff40',0,y,W,y,1.8)
    }
    if(kind==='deep'){
      for(let i=0;i<4;i++)gradient(c,144+273*i+100*sin(i+t*.28),540+34*sin(t*.29+i),220,'#95b9df52')
    }
    c.restore()
  }
}

// Embedded from vista/index.mjs. Refresh with node checks/phase5c/compile-visual.mjs --write.
// 原画之上、工作台调色之前。960 × 540 逻辑坐标。只缓存实际用到的远景切片。
function vistaFor(config) {
  const {engine,world,pattern}=config||{}
  const board=engine==='tactics', puzzle=engine==='logic'
  const green=engine==='sport' && pattern==='pulse'
  const windowView=engine==='collect' && (world==='ink'||pattern==='pulse')
  if(!(board||puzzle||green||windowView) ||
     !['sweep','switch','pulse'].includes(pattern) ||
     !['alpine','dusk','neon','ink'].includes(world))return null

  // 战棋只在单侧加纵深，另一侧保留原来的光源。推杆留出旗顶及整个推杆区。
  const mirror=board && (world==='alpine'||world==='dusk')
  const x=mirror?864:windowView?(world==='ink'?192:160):0
  const width=board?96:windowView?(world==='ink'?576:640):960
  // 两排展柜在最上层也有额外空间，其余尺寸避开选中摆件抬起时的灯晕。
  const twoRows=config.target===3||config.target===5&&config.difficulty!=='hard'
  const windowHeight=pattern!=='pulse'?44:twoRows?68:54
  const height=board?488:windowView?windowHeight:green?94:78
  const summary=windowView?{
    ink:'窗外山谷的飞檐缆车',alpine:'窗外雪坡上的索道',neon:'灯串下的城际列车',dusk:'棚外的沙海拱渠'
  }[world]:(board?{
    ink:'梯田边的悬泉与山居',alpine:'冰崖上的缆车站',dusk:'砂岩拱门下的阶梯古城',neon:'临空车站与悬挂列车'
  }:green?{
    ink:'松岭上的小镇与茶楼',alpine:'雪峰间的高山索道',dusk:'穿过红岩的长拱水道',neon:'球场远处的弯道天轨'
  }:{
    ink:'云海上的廊桥山城',alpine:'冰川谷地与双向缆车',dusk:'荒漠台地上的引水桥',neon:'楼群上空的高架列车'
  })[world]

  let layer
  function paint(ctx){
    const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(width,height):
      ctx.canvas?.ownerDocument?.createElement('canvas')
    if(!canvas)return null
    if(canvas.width!==width)canvas.width=width
    if(canvas.height!==height)canvas.height=height
    const c=canvas.getContext('2d')
    if(!c)return null
    c.lineCap='round';c.lineJoin='round'
    if(mirror){c.translate(width,0);c.scale(-1,1)}
    const rect=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
    function path(p){
      c.beginPath();c.moveTo(p[0],p[1])
      for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
    }
    const poly=(col,...p)=>{path(p);c.closePath();c.fillStyle=col;c.fill()}
    const line=(col,w,...p)=>{path(p);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
    function shape(col,commands){
      c.fillStyle=col;c.fill(new Path2D(commands))
    }
    function oval(col,x,y,rx,ry){
      c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill()
    }
    function grad(y,b,...colors){
      const g=c.createLinearGradient(0,y,0,b)
      colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
      return g
    }
    function at(x,y,k,draw){
      c.save();c.translate(x,y);c.scale(k,k);draw();c.restore()
    }

    // 水镇：白墙、挑檐、桥洞留空。砖瓦、灯窗的尺度随岸线缩小。
    function house(x,y,k,loft=false){
      at(x,y,k,()=>{
        if(loft){
          rect('#384c49',-15,-29,32,24)
          rect('#fcdfa7',-11,-28,24,9)
          for(let i=-10;i<=12;i+=5)rect('#734939',i,-28,2.6,11)
          shape('#253939','M-27 -26 Q-17 -24 -6 -36 L7 -36 Q15 -26 28 -27 L23 -22 L-22 -22 Z')
          line('#e7cda0',1.3,-26,-26,-17,-26,-9,-32)
          line('#293d39',1.8,0,-34,0,-43)
        }
        rect('#e7e0c0',-20,-10,39,21)
        poly('#75908a',10,-12,20,-10,20,12,10,11)
        rect('#707c69',-19,-10,36,4)
        for(let i=-16;i<9;i+=6)rect('#465552',i,-4,3,7)
        rect('#a34732',-5,-4,6,15)
        shape('#253c3c','M-29 -9 Q-18 -11 -11 -21 L10 -21 Q19 -11 28 -12 L24 -8 L-21 -6 Z')
        poly('#476360',-22,-10,-10,-20,3,-20,10,-10)
        line('#f5db9d',1,-23,-10,10,-11)
        for(const u of [-20,18])oval('#d95634',u,-4,2.6,3.5)
      })
    }
    function pine(x,y,k){
      at(x,y,k,()=>{
        poly('#233b37',-4,4,1,-15,-6,-30,3,-46,-1,-30,5,-15,1,4)
        line('#273c39',2,2,-13,11,-26,22,-28,2,-18,-18,-21,-24,-25)
        for(const [a,b,w] of [[-21,-25,11],[16,-31,13],[-6,-38,12],[5,-45,10]]){
          oval('#203f3c',a,b,w,4)
          oval('#497368',a+2,b-2,w*.82,3.4)
          oval('#a2ad86',a-1,b-4,w*.56,1)
        }
      })
    }
    function waterTown(){
      shape(grad(30,101,'#7c988b','#5a7467','#334d49'),'M-50 56 L15 45 L55 59 L76 46 L102 55 L125 52 L163 65 L227 66 L259 103 L349 108 L420 65 L471 51 L522 44 L571 37 L607 56 V125 H-50Z')
      for(const u of [4,33,79,105,130,142,189,444,473,515]){
        poly('#425950',u,62,u+14,58,u+8,76,u-8,110)
        line('#d0d8a660',2,u+11,62,u,89)
      }
      poly('#6d8882ac',-42,79,15,42,63,43,86,33,124,46,165,50,204,37,244,54,361,80,433,63,494,38,540,32,600,24,600,114,-42,112)
      for(const [u,v,k] of [[66,58,.67],[133,58,.44],[179,59,.7],[219,62,.47],[447,61,.68],[511,53,.57]]){
        house(u,v,k)
      }
      shape(grad(48,95,'#435d52','#6e937d'),'M-40 47 L22 45 L81 53 L137 52 L172 61 L226 59 L276 82 L384 87 L428 62 L471 52 L545 47 L610 42 V120 H-40 Z')
      house(23,43,.94,true);house(90,56,.88);house(133,52,.81,true)
      house(469,53,.92);house(529,44,.86,true)
      pine(64,55,.73);pine(177,65,.54);pine(441,68,.61);pine(497,57,.48)
      // 石桥的主拱和桥面弧度不同，桥下透出引擎原来的山色。
      shape('#344944','M175 62 Q300 27 435 61 L452 100 H375 Q312 16 239 100 H171 Z')
      shape('#b8b59b','M175 64 Q307 26 434 64 L432 77 L367 74 Q303 27 241 74 L177 80 Z')
      for(let i=0;i<=20;i++){
        const u=178+12.65*i,v=61-18*(1-((i-10)/10)**2)
        line('#334c47',2,u,v,u,v-6)
        line('#42514d',1.5,u-6.3,v-4-(i-10)*.17,u+6.3,v-4+(i-10)*.17)
      }
      line('#fff0bf',1.1,219,55,259,47,304,44,347,46,391,54)
      for(const u of [14,43,118,142,186,397,462,524,551]){
        poly('#40594f',u,69,u+16,61,u+42,64,u+30,72,u+19,111,u+6,115)
        line('#a9b993',1.9,u+32,65,u+13,98)
      }
      for(const u of [21,70,156,428,493]){
        oval('#21433c',u,72,44,8);oval('#789869',u+18,66,32,6)
      }
    }

    // 雪岭：蓝冰断面、锯齿状逆光脊线、悬索与红色吊厢。
    function glacier(x,y,k){
      at(x,y,k,()=>{
        poly('#244e72',-87,84,-42,39,-27,35,-6,3,0,0,22,30,36,29,91,85)
        poly('#81b9d8',-80,84,-12,19,-17,57,13,30,-4,80)
        poly('#c6e2ee',0,0,22,30,36,29,91,85,61,77,25,41,40,68,12,45)
        poly('#ffffff',-52,50,-27,30,-6,3,0,0,18,23,34,27,60,52,31,37,28,46,4,12,3,30,-5,12,-25,47,-23,36)
        poly('#376887',9,22,32,71,20,57,16,70)
        poly('#e9faff',-47,68,-16,28,-33,62,-26,56,-45,80)
      })
    }
    function cabin(x,y,k){
      at(x,y,k,()=>{
        line('#183951',2,-4,0,4,0,1,7,1,11)
        poly('#1f3a50',-11,10,11,10,14,27,9,33,-9,33,-14,27)
        poly('#ef5231',-12,21,12,21,12,27,8,31,-8,31,-12,27)
        poly('#902d2e',5,21,12,21,12,27,8,31,5,31)
        poly('#f4ebcc',-9,13,4,13,4,20,-11,20)
        line('#35516b',1.4,-3,13,-3,20)
        rect('#82bfd5',6,13,4,7);rect('#ffb260',-10,23,14,2)
      })
    }
    function pass(){
      for(const [u,v,k] of [[82,26,1.1],[165,9,.98],[239,36,.8],[390,33,.83],[469,18,1.22],[574,38,.88]])glacier(u,v,k)
      poly('#346487',-9,61,48,36,141,86,231,76,320,97,459,74,524,46,680,97,680,116,-10,116)
      poly('#b4dfec',-8,58,46,33,123,74,36,51,2,73)
      poly('#e8fdff',425,82,522,44,575,61,523,54)
      c.beginPath();c.moveTo(-10,10);c.quadraticCurveTo(246,61,655,13)
      c.strokeStyle='#20394c';c.lineWidth=2;c.stroke()
      // 使用同一抛物线参数，吊厢永远挂在索上。
      for(const [t,k] of [[.2,1.12],[.49,.83],[.72,.68],[.84,.58]]){
        const a=1-t
        cabin(-10*a*a+492*a*t+655*t*t,10*a*a+122*a*t+13*t*t,k)
      }
      for(const u of [43,587]){
        const y=u===43?18:21
        poly('#203c56',u-14,94,u-3,y,u+4,y,u+16,94,u+9,94,u,y+12,u-8,94)
        line('#203c56',3,u-12,y,u+12,y)
        line('#effaff',2,u-10,y-2,u+10,y-2)
        line('#203c56',2,u-5,56,u+8,76,u-8,76,u+5,56)
      }
    }

    // 沙海：砂岩分层、朝阳的石塔与向消失点缩窄的拱渠。
    function tower(x,y,k){
      at(x,y,k,()=>{
        poly('#7e3841',-20,51,-17,-9,15,-11,22,51)
        poly('#f39d52',-20,51,-17,-9,4,-9,8,51)
        for(const u of [-12,-4,10])rect('#612e3a',u,3,3.5,12)
        rect('#b74e35',-20,-8,39,6);rect('#ffcb76',-21,-10,41,4)
        rect('#713344',-15,-19,30,9)
        for(const u of [-12,-5,2,9])rect('#ffd785',u,-18,3.5,7)
        shape('#ad4938','M-17 -19 Q-14 -30 0 -34 Q14 -30 17 -19Z')
        shape('#ffce72','M-17 -19 Q-14 -30 0 -34 Q-7 -30 -8 -19 Z')
        line('#812d35',1.8,0,-34,0,-40)
        line('#722f37',2.5,-18,-19,18,-19)
        line('#ffc96b',2,-18,20,5,20)
      })
    }
    function viaduct(){
      poly('#9c4040',-20,29,46,23,70,29,84,54,145,69,181,92,-20,99)
      poly('#ce6738',-14,63,19,48,28,26,42,24,52,42,46,47,53,67,137,95,-20,95)
      poly('#ffc771',-14,26,47,20,67,29,16,28,-18,39)
      tower(66,38,.84);tower(122,48,.56);tower(322,57,.39)
      // 阴面、近侧石条、拱洞内壁；孔洞保持真实透景。
      let x=49,k=1.05
      for(let j=0;j<16;j++,k*=.88){
        const y=73-k*36
        at(x,y,k,()=>{
          shape('#773442','M0 0 L70 4 V80 H53 V48 C53 10 12 8 12 45 V80 H0 Z')
          shape('#d26938','M-1 0 L69 4 V80 H61 V45 C61 4 12 6 7 39 V80 H-1 Z')
          shape('#ffb255','M2 45 C2 3 65 4 65 49 L61 49 C61 9 7 6 7 45Z')
          line('#782e2e',4,0,7,69,11)
          line('#ffcf77',3,0,0,69,4)
          line('#f19447',2,0,3,69,7)
          rect('#ffcf77',-6,37,15,3)
          for(let i=0;i<4;i++)rect('#8d3b32',i*17.2,-4+i,4,5)
        })
        x+=69*k
      }
      poly('#b0533b',450,99,474,83,497,72,519,59,567,55,606,94)
      poly('#febb71',476,82,520,56,567,55,561,59,524,62)
      poly('#683544',-10,52,39,46,46,56,94,62,186,108,-10,108)
      for(let i=0;i<3;i++)line('#e78841',2,-9,59+9*i,25,55+9*i,42,58+9*i,65,61+9*i)
    }

    // 夜城：高架轨道向地平线收束。每节车身、天窗、墩柱都跟随轨面。
    function vehicle(x,y,k,angle=0){
      at(x,y,k,()=>{
        c.rotate(angle)
        shape('#221d46','M-3 -14 L80 -14 Q91 -14 101 -2 L96 0 H-5 Z')
        poly('#87f4f9',-2,-14,81,-14,89,-10,3,-10)
        poly('#f184bb',-3,-5,90,-5,100,-2,-5,-2)
        poly('#e8f3ff',79,-10,90,-10,95,-6,86,-6)
        for(let i=0;i<8;i++)rect(i%3===2?'#ffce88':'#57d9f2',2+i*9,-9,6.6,3.3)
        rect('#e0ffff',93,-3.8,5,2.5)
      })
    }
    function rail(){
      for(const [x,y,k] of [[40,7,1.2],[110,33,.72],[195,47,.53],[230,12,.86],[293,40,.58]]){
        at(x,y,k,()=>{
          poly('#292350',0,0,24,0,24,105,-3,105)
          poly('#533374',24,0,39,14,39,105,24,105)
          line('#9bdbfc',1.5,22,9,22,0,0,0)
          for(let j=0;j<7;j++){
            rect(j%2?'#397cbd':'#705daf',5,5+j*7,10,2.5)
            rect('#f590bf',26,20+j*6,3,2)
          }
        })
      }
      const top=z=>11+z*.167-z*z*.000119
      for(const x of [27,212,373,518,643]){
        const y=top(x),k=1.35-x*.0016
        at(x,y,k,()=>{
          poly('#292448',-23,4,23,6,7,23,5,78,-5,78,-7,21)
          poly('#684591',-23,7,-18,8,-2,23,-2,70,-6,70,-6,22)
          line('#ff79af',1.6,16,10,5,22,4,60)
        })
      }
      // 轨道向后穿过塔间的换乘厅，避免画成悬空的细线。
      poly('#2e2954',540,42,581,28,627,40,647,107,539,105)
      poly('#4b3f80',581,28,626,40,638,91,582,91)
      for(let i=0;i<3;i++)line('#8bdde5',2,546,45+5*i,580,36+5*i,627,48+5*i)
      for(let n=0;n<3;n++){
        const p=[]
        for(let x=-12;x<=736;x+=11)p.push(x,top(x)+[6,11,0][n]*(1-x*.00078))
        line(['#242344','#c74f9b','#81f5ff'][n],[10,2.6,2][n],...p)
      }
      for(const u of [102,194,278,355,425,489]){
        vehicle(u,top(u)-1,.96-u*.00086,.156-u*.000238)
      }
      poly('#39204b',-4,8,30,12,62,25,53,26,-4,22)
      line('#f999ca',2,-4,9,30,13,62,25)
    }

    // 窗棂上方的山间客索。让出雁阵和红日；由近至远压缩厢间距和檐口。
    function skyFerry(){
      const sag=t=>-1+37*t*(1-t)
      for(const [dy,w,col] of [[0,1.6,'#283b38'],[-3,1,'#4f635b']]){
        c.beginPath();c.moveTo(0,sag(0)+dy)
        c.quadraticCurveTo(288,17.5+dy,576,sag(1)+dy)
        c.strokeStyle=col;c.lineWidth=w;c.stroke()
      }
      for(const [t,k] of [[.105,.82],[.5,1.15],[.673,.88],[.814,.62],[.937,.43]]){
        at(t*576,sag(t),k*(pattern==='pulse'?1:.87),()=>{
          line('#213836',1.9,-4,0,4,0,0,8,-4,0)
          rect('#3c433c',-14,12,28,16)
          rect('#f5dea5',-12,13,24,8)
          for(let u=-8;u<9;u+=5)rect('#725240',u,13,2,9)
          poly('#af4330',-14,22,13,22,10,28,-10,28)
          shape('#274443','M-20 10 Q-14 13 -7 6 L7 6 Q14 13 20 10 L16 14 H-16 Z')
          line('#dcb768',1.4,-13,13,13,13)
          line('#333b32',1.6,-12,28,12,28)
          for(const x of [-16,16])oval('#bf482a',x,17,2.5,3.4)
        })
      }
    }
    function horizon(){
      if(windowView){
        if(world==='ink')skyFerry()
        if(world==='dusk'){
          at(319,23,twoRows ? .54 : .43,viaduct)
          poly('#ad4637',282,68,327,34,351,34,372,46,413,68)
          poly('#ffbe69',282,68,326,34,354,34,345,37,327,38)
        }
        if(world==='alpine'){
          // 灯串下方，后方的山脊撑起较远的一端。
          at(635,21,.62,glacier);at(453,38,.59,glacier)
          line('#294968',2,625,18,605,44,616,25,635,45,625,18)
          line('#26425c',2,617,19,634,18)
          line('#274359',1.6,452,39,640,16)
          cabin(598,21,twoRows ? .94 : .73);cabin(541,28,twoRows ? .68 : .53);cabin(493,34,twoRows ? .46 : .35)
        }
        if(world==='neon'){
          rect('#372856',189,42,33,27);rect('#272754',218,46,11,22)
          line('#fca977',1,188,42,221,42)
          rect('#241a47',0,23,26,52)
          for(const u of [8,14,20,193,199,205,211,217])rect('#88e2ff',u,49,3,2)
          const y=u=>29+u*.102
          for(const u of [14,102,169]){
            poly('#342254',u,y(u),u+18,y(u)+1,u+10,63,u+5,63)
            line('#ec66a2',2,u,y(u),u+7,y(u)+8,u+7,63)
          }
          line('#352154',6,0,32,217,54)
          line('#67f8f6',1.5,0,29,220,51)
          line('#eb82ba',1,0,35,218,57)
          for(const [u,k] of [[3,.62],[69,.48],[120,.41],[164,.31]])vehicle(u,y(u)-1,k,.102)
        }
      }else if(world==='ink'){
        if(green)at(411,5,1.03,waterTown)
        else at(449,4,.87,waterTown)
      }else if(world==='alpine'){
        if(!green){c.translate(960,0);c.scale(-1,1)}
        at(0,3,green?1.05:.95,pass)
      }else if(world==='dusk'){
        if(green){c.translate(960,0);c.scale(-1,1)}
        at(0,3,green?1.17:1,viaduct)
      }else{
        if(!green){c.translate(960,0);c.scale(-1,1)}
        at(0,4,green?1.12:1,rail)
      }
    }

    function terraces(){
      // 瀑布从山居下方跌进梯田，各层池面随着视点逐级展开。
      poly(grad(48,390,'#507a70','#214c48','#19383b'),-8,39,15,53,34,112,66,143,77,190,68,245,87,280,72,346,92,430,0,493)
      poly('#24433e',5,93,34,120,49,169,16,156,38,250,7,277,0,202)
      for(let i=0;i<4;i++){
        const y=174+i*39
        poly('#75977a',0,y,55-i*5,y+11,61-i*4,y+18,36,y+17,11,y+13,0,y+14)
      }
      shape(grad(140,369,'#e5f4cf','#65b3a9','#d1efc6'),'M41 147 Q58 170 52 219 L60 231 Q55 274 65 337 H28 Q45 290 48 233 L40 223 Q46 184 29 149 Z')
      line('#eaf4dc',3,37,157,46,190,43,221,52,232,48,300)
      for(let j=0;j<4;j++){
        const u=5+j*8
        line('#385f53',2,u,195+j*4,u+2,209+j*8,u+1,214+j*7)
      }
      pine(18,107,1.4);house(34,133,1.04,true);house(12,151,.85);pine(66,168,.82)
      poly('#324d40',-5,147,64,147,79,151,62,155,-3,157)
      line('#ccca79',2,0,146,62,146,77,150)
      pine(8,293,1.6)
      for(let j=0;j<5;j++){
        const y=329+j*26+j*j*2,w=[83,67,92,77,90][j]
        oval('#25443e',8,y+11,w-8,19+j*3)
        oval('#88a44f',8,y+4,w-8,15+j*3)
        oval('#b6cc74',9,y,w-10,12+j*3)
        oval('#527967',8,y,w-19,10+j*3)
        oval('#94c5ab',4,y+1,w-20,9+j*3)
        line('#e7eabd',1.8,18,y+3,w-29,y+3)
        oval('#33563e',12,y-4,26,7)
      }
      pine(11,456,1.42)
    }
    function icefall(){
      poly(grad(70,435,'#aacde7','#3b73a0','#194264'),0,19,29,77,40,111,33,163,66,191,63,216,44,241,55,294,84,326,89,380,66,416,78,489,0,488)
      poly('#36658a',0,70,28,192,9,180,33,294,1,304)
      poly('#b7eeff',0,65,20,80,38,112,21,106,47,168,29,150,15,123,19,145)
      poly('#fffeef',0,7,38,91,37,115,24,79,27,112,0,48)
      poly('#294f77',0,215,61,203,33,250,51,307,21,288)
      poly('#d5f7ff',0,191,53,182,79,192,71,202,13,211,24,204,0,206)
      for(const [u,y] of [[26,254],[31,240],[47,223],[55,272],[62,239],[69,226]]){
        poly('#a8dfef',u-5,202,u+4,199,u,y)
        line('#f6ffff',1.6,u+3,200,u,y-8)
      }
      poly('#73abcf',0,229,57,304,91,323,38,319,50,363,14,335,0,347)
      poly('#f9fffa',0,250,56,300,86,305,93,328,56,311,61,333,21,286,38,315)
      poly('#235075',0,264,46,376,19,349,42,410,7,470,0,440)
      poly('#29506f',-2,163,26,140,59,152,62,188,0,192)
      poly('#ae4937',0,151,26,139,35,186,0,189)
      poly('#effbff',0,146,25,130,73,148,66,158,24,140,0,156)
      for(let i=0;i<4;i++)rect('#ffda83',4+i*14,161,8,13)
      line('#142b4e',2,51,164,95,228)
      line('#182f4a',1,54,163,95,220)
      cabin(81,207,1.04)
      for(const [u,y,k] of [[67,396,.92],[38,414,1.5],[6,445,2.2]]){
        at(u,y,k,()=>{
          rect('#224563',-1,-39,3,47)
          for(let i=0;i<3;i++){
            const a=i*12,b=9+i*4
            poly('#1a415f',-b,-27+a,0,-50+a,b,-27+a)
            poly('#e2f9ff',-b-1,-30+a,0,-52+a,b,-30+a,1,-37+a,-4,-33+a)
          }
        })
      }
    }
    function cliff(){
      // 高耸的天然拱门，脚下是依岩壁兴建的台阶。
      shape(grad(95,414,'#a2413e','#783044','#552f45'),'M0 65 L31 58 L52 78 L53 106 L71 118 L82 190 L74 221 L88 297 L59 330 L68 262 L59 235 L57 185 Q37 138 13 183 L8 206 L21 260 L14 278 L0 283Z')
      poly('#e57939',0,71,25,61,42,109,70,118,78,172,47,149,20,149,36,131,0,132)
      poly('#feaf56',0,64,32,55,47,71,28,66,40,89,19,75,0,88)
      poly('#d25333',5,140,62,140,75,163,42,147,27,151,9,192,0,192)
      poly('#f88e3e',74,138,84,194,74,208,77,227,64,210,69,183)
      for(const y of [104,113,134,141])line('#ffd07580',1.7,0,y,39,y-3,70,y+3)
      poly('#873434',0,252,26,269,56,258,88,287,89,377,71,393,96,427,86,493,0,493)
      tower(14,270,.87);tower(47,299,.53)
      poly('#e0783b',-2,306,64,302,75,318,60,340,-2,362)
      line('#ffb852',6,0,301,65,299,79,317)
      for(let i=0;i<12;i++){
        const u=i*5,y=312+i*7
        rect('#83333b',u,y,26,12)
        rect('#ffb854',u,y,26,3)
        rect('#ce5430',u+17,y+3,9,9)
      }
      tower(8,382,1.15)
      poly('#522a3b',0,405,72,394,92,429,62,419,32,432,0,446)
      line('#f2914e',4,0,402,71,394,86,418)
    }
    function terminal(){
      poly('#172047',0,34,13,54,33,59,57,109,63,265,36,298,70,377,54,490,0,492)
      for(let i=0;i<6;i++){
        const y=80+20*i,w=37+i*5
        poly('#393677',0,y,w,y+7,w-5,y+14,0,y+9)
        line(i===4?'#ff7aa9':'#68f8f6',1.7,0,y,w,y+7)
        rect('#f8aa6d',9,y+12,12,3)
      }
      line('#87c5ef',2,17,39,17,96)
      line('#fa659d',4,17,34,17,45)
      poly('#522769',0,210,66,214,89,234,52,247,13,313,4,385,0,404)
      poly('#112141',0,238,86,230,69,249,0,285)
      poly('#304576',0,208,56,202,89,229,23,218,0,219)
      line('#db6da2',4,0,212,57,203,87,228)
      line('#79e0f9',3,0,238,85,231)
      for(let j=0;j<4;j++)line('#eeb49a',2,3+j*13,248-j*2,9+j*13,247-j*2)
      // 单轨从站台向下方观者延伸，转入左下区原有的楼群。
      poly('#211d48',35,257,57,250,79,344,38,483,-16,483,47,340)
      line('#5befff',3,54,255,77,344,36,483)
      line('#b652ae',4,37,256,50,342,-7,475)
      poly('#753672',40,273,55,267,82,318,76,361,42,358,36,324)
      poly('#ab77ba',38,275,54,266,77,318,42,322)
      poly('#132348',40,324,79,319,76,346,41,346)
      poly('#5ad2e6',48,328,75,324,73,340,62,340)
      line('#f466a3',4,41,348,74,348)
      line('#ffc59b',4,44,354,51,354,53,354)
      line('#ffc59b',4,68,354,74,354)
      for(let j=0;j<4;j++)line('#222452',3,41+j,283+8*j,55+4*j,280+8*j)
    }
    if(board)({ink:terraces,alpine:icefall,dusk:cliff,neon:terminal})[world]()
    else horizon()

    // 远景在雾带内退隐。合成只作用于透明的私有切片，不碰原画布。
    c.setTransform(1,0,0,1,0,0)
    c.globalCompositeOperation='destination-in'
    const falloff=c.createLinearGradient(0,0,0,height)
    falloff.addColorStop(0,'#fff')
    falloff.addColorStop(board ? .79 : windowView ? .88 : world==='ink' ? .85 : .78,'#fff')
    falloff.addColorStop(1,'#fff0')
    rect(falloff,0,0,width,height)
    if(!board){
      const fade=c.createLinearGradient(0,0,width,0)
      const [a,b,d,e]=windowView?(world==='ink'?[0,0,1,1]:[0,.036,.968,1]):
        world==='ink'?(green?[.39,.448,.963,1]:[.42,.473,.96,1]):
        world==='neon'?(green?[0,0,.655,.79]:[.298,.416,1,1]):
        (world==='alpine')===green?[0,0,.61,.74]:[.32,.44,1,1]
      for(const [p,col] of [[a,'#fff0'],[b,'#fff'],[d,'#fff'],[e,'#fff0']])fade.addColorStop(p,col)
      rect(fade,0,0,width,height)
    }
    return canvas
  }

  function draw(ctx,snapshot){
    // 原引擎在庆祝时会撒出全屏彩纸。整帧保留，不盖住任何彩纸。
    if(!snapshot||snapshot.pattern!==pattern||puzzle&&snapshot.status==='won'||
       green&&snapshot.phase==='result'&&snapshot.last?.ok)return
    if(!layer)layer=paint(ctx)
    if(!layer)return
    ctx.save()
    try{
      ctx.globalAlpha=board ? .97 : windowView ? .88 : .92
      ctx.globalCompositeOperation='source-over'
      // 顶排点亮时飞出的星星可能进入山脊。在原图上为每一枚星光留出孔洞。
      if(puzzle){
        const last=snapshot.last,a=(snapshot.tick-last?.tick)/42
        if(last?.activated!=null&&last.activated<snapshot.cols&&a>0&&a<1){
          for(let j=0;j<12;j++){
            const angle=j*Math.PI/6+a,r=24+a*(36+j%3*12)
            const v=140+Math.sin(angle)*r-a*28
            if(v>height+12)continue
            const u=152+82*last.activated+Math.cos(angle)*r
            const clip=new Path2D()
            clip.rect(0,0,width,height);clip.moveTo(u+12,v);clip.arc(u,v,12,0,Math.PI*2)
            ctx.clip(clip,'evenodd')
          }
        }
      }
      ctx.drawImage(layer,x,0)
    }finally{ctx.restore()}
  }
  return {summary,draw}
}

// Bind the stock scene once: worldLayer(config, scene).draw(ctx, snapshot, seconds).
// With no bound scene, draw() paints behind transparent pixels only; drawScene()
// is the equivalent explicit entry for compositing an existing scene.
function worldLayer(config,boundScene=null){
  const {engine,world,pattern='sweep',target=5}=config||{}
  const story=engine==='story',shop=engine==='workshop',idle=engine==='idle'
  const city=engine==='settle',deck=engine==='deck',fruit=engine==='merge'
  const tactics=engine==='tactics',circuit=engine==='circuit'
  if(!(story||shop||idle||city||deck||fruit||tactics||circuit))return null
  if(!['sweep','switch','pulse'].includes(pattern)||![3,5,7].includes(target))return null
  const ink=world==='ink',ice=world==='alpine',sand=world==='dusk',night=world==='neon'
  if(!(ink||ice||sand||night))return null
  const H=story?340:540,W=960,side=tactics||circuit
  const gap=tactics?128:pattern==='switch'?218:pattern==='pulse'&&target===7?68:target===3?154:104
  // The large objects sit in the openings of each composition. All coordinates
  // are in scene space, independent of deviceScaleFactor and canvas transforms.
  // waterline, far peak height, principal building x, scale, secondary building x
  const [h,relief,x,k,r]=story?[230,171,363,1,580]:
    shop?[217,163,388,1.06,826]:idle?[287,219,295,1.16,571]:
    city?[139,118,243,.81,544]:deck?[143,134,703,.86,260]:
    fruit?[166,155,339,1.12,775]:[334,278,gap*.45,gap>165?1.64:1.22,W-gap*.51]
  const caption=fruit?(ink?'烟水渡 · 青山渡船':ice?'冰湾站 · 缆车与雪橇':sand?'风帆港 · 砂岩码头':'夜潮市 · 悬浮舱站'):
    ink?(deck?'烟水渡 · 青松楼阁':'烟水渡 · 月桥与水碓'):ice?'冰湾站 · 雪峰与灯塔':
    sand?'风帆港 · 砂岩拱门与帆船':'夜潮市 · 摩天轮与高架'
  const tau=Math.PI*2,{sin,cos,abs,min,max}=Math
  let c
  function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function fill(color,edge,width=1){
    if(color){c.fillStyle=color;c.fill()}
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
  }
  function oval(color,x,y,a,b=a,edge,width=1,angle=0){
    c.beginPath();c.ellipse(x,y,a,b,angle,0,tau);fill(color,edge,width)
  }
  function shape(color,...points){
    c.beginPath();c.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.closePath();fill(color)
  }
  function line(color,w,...p){
    c.beginPath();c.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
    fill(null,color,w)
  }
  function path(color,d,edge,w=1){
    const p=new Path2D(d)
    if(color){c.fillStyle=color;c.fill(p)}
    if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke(p)}
  }
  function gradient(a,b,...colors){
    const g=c.createLinearGradient(0,a,0,b)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  function glow(x,y,size,hex){
    const g=c.createRadialGradient(x,y,0,x,y,size)
    g.addColorStop(0,hex);g.addColorStop(1,hex.slice(0,7)+'00')
    rect(g,x-size,y-size,size*2,size*2)
  }
  function at(x,y,z,fn,flip=false){
    c.save();c.translate(x,y);c.scale(flip?-z:z,z);fn();c.restore()
  }
  function clouds(y,u,color){
    for(let i=0;i<5;i++){
      const t=85+203*i
      at(t,y+u*(.24+.11*sin(i*2+1)),min(u/185,1.15),()=>{
        path(color,'M-139 7 Q-118 2 -77 1 Q-60 -9 -40 -5 C-23 -18 -4 -19 8 -6 Q16 -5 28 0 L106 5 Z')
        rect(color,-100,10,54,1.7);rect(color,2,12,116,1)
      })
    }
  }
  function water(top,a,b,shine,sx){
    rect(gradient(top,H,a,b),0,top,W,H-top)
    // Receding bands. Reflections stay on the water behind the bank.
    for(let j=0;j<16;j++){
      const y=top+3+j*(1.65+j*.64)
      if(y>=H)break
      const span=12+j*1.5+14*cos(j*2.75)
      if(j%4!==3)line(shine,1.3+j*.12,sx-span+sin(j*2.12)*25,y,sx+span+cos(j*2.7)*19,y)
      for(let i=-1;i<5;i++){
        const a=79+227*i+58*cos(j*2+i)
        rect('#fff6da35',a,y+2,33+23*sin(i+j),1+j*.067)
      }
    }
  }
  function sun(px,py,size,tint,mist){
    glow(px,py,size*2.4,mist)
    oval(tint,px,py,size)
    line('#fffaddb0',2,px-size*1.42,py+size*.43,px+size*1.62,py+size*.43)
  }
  function arcBridge(x,y,z,stone,rim){
    at(x,y,z,()=>{
      path(stone,'M-165 5 L-165 -19 C-98 -17 -72 -87 0 -87 C72 -87 94 -20 165 -19 V5 H64 A64 64 0 0 0 -64 5 Z')
      path(null,'M-164 -21 C-98 -19 -72 -89 0 -89 C72 -89 94 -22 164 -21',rim,5)
      path(null,'M-67 4 A67 67 0 0 1 67 4',rim,3)
      for(let i=1;i<14;i++){
        const a=i*Math.PI/14
        line(rim,1.8,cos(a)*69,5-sin(a)*69,cos(a)*75,5-sin(a)*75)
      }
      for(let j=-6;j<=6;j++){
        const x=j*23,y=-84+65*(1-cos(x/157*Math.PI))*.5
        line(stone,3,x,y,x,y-22);oval(rim,x,y-22,2.8)
      }
      path(null,'M-140 -47 C-86 -54 -60 -107 0 -107 C60 -107 86 -54 140 -47',stone,3)
    })
  }
  function mill(px,py,z){
    at(px,py,z,()=>{
      const tile='#19494b'
      rect('#633f31',-30,-53,60,53);rect('#ffe4ae',-27,-55,47,40)
      rect('#8b4b31',-25,-44,33,19)
      for(let j=0;j<4;j++)rect('#ffbd5c',-22+j*8,-42,5,14)
      for(let j=0;j<3;j++){
        const y=-47-j*39,w=1-j*.16
        at(0,y,w,()=>{
          if(j<2){
            rect('#4f3932',-22,-58,44,42)
            rect('#eb9561',-21,-55,42,18)
            for(let n=-2;n<=2;n++)rect(n%2?'#6a422f':'#ffe4a7',n*8-2,-51,4,14)
          }
          path(tile,'M-55 -16 Q-29 -12 -6 -37 L0 -42 L6 -37 Q29 -12 55 -16 Q47 -6 24 -5 H-24 Q-47 -6 -55 -16')
          path(null,'M-55 -16 Q-43 -6 0 -9 Q43 -6 55 -16','#fdcd87',2.4)
          rect('#7e3f31',-32,-6,64,5);rect(tile,-24,-2,48,3)
          for(const b of [-40,40]){
            line('#573525',1.4,b,-8,b,7);oval('#d84b30',b,2,4,6)
          }
        })
      }
      line(tile,3,0,-148,0,-177);oval('#f6aa47',0,-165,3.5)
      at(50,-27,1,()=>{
        for(let j=0;j<14;j++){
          c.rotate(tau/14);line('#663c29',2.4,0,0,38,0)
          rect('#e89042',32,-4,11,7);rect('#7a3e25',33,-3,10,2)
        }
        oval(null,0,0,34,34,'#643420',4);oval(null,0,0,32,32,'#ffc376',2)
        oval('#ffe097',0,0,6,6,'#793620',3)
      })
    })
  }
  function inkPine(px,py,z,flip){
    at(px,py,z,()=>{
      path('#253e3c','M-12 2 Q3 -28 -5 -60 Q-10 -100 19 -126 L7 -102 Q3 -83 8 -54 Q17 -17 11 3 Z')
      for(const [a,b,w] of [[-25,-49,47],[48,-69,57],[-12,-90,36],[29,-119,40],[63,-102,21]]){
        line('#2c443e',5,3,b+32,a*.58,b+5,a,b)
        oval('#164549',a,b,w,9);oval('#2c625b',a-3,b-4,w*.84,12)
        oval('#588263',a-w*.15,b-12,w*.5,7);oval('#93a565',a-w*.25,b-15,w*.28,3)
      }
    },flip)
  }
  function ferry(){
    const red=side?847:story?556:shop?710:deck?351:fruit?658:352
    rect(gradient(0,h,'#8abbb2','#f1e8c7','#ffedba'),0,0,W,h)
    sun(red,relief*.24,relief*.19,'#ef6143','#fff5c9')
    clouds(5,relief,'#ffffe382')
    for(let j=0;j<2;j++){
      const floor=h-(j?16:33)
      for(let i=-1;i<=10;i++){
        const u=i*105+j*49+31
        const ht=relief*(.58+.20*sin(i*2+j*3.1)+.11*cos(i*.9)-j*.12)
        c.save();c.translate(u,floor);c.scale(.8+abs(cos(i))*.62,ht/144)
        path(gradient(-144,0,...(j?['#396260','#799780','#d9d7a6']:['#66928c','#acc4ab','#ede3bd'])),
          'M-76 0 C-44 -43 -38 -124 -16 -137 Q-9 -145 3 -144 C50 -139 27 -44 76 0Z')
        path('#ffefbe55','M-53 -32 L-24 -130 L-13 -137 L-20 -99 L-27 -88 L-19 -92 Z')
        path('#17384430','M11 -138 L22 -114 L22 -88 L38 -58 L32 -102 L48 -49 L44 -64 L59 -26 L32 -45 Z')
        c.restore()
      }
      rect(gradient(floor-39,floor,'#ffedb900','#f9e5b9bd'),0,floor-39,W,40)
    }
    water(h,'#9bc3a6','#134e55','#f9e9ae',red)
    for(const [u,v] of [[x-80,1],[r,.8],[90,.88],[780,1.16]]){
      for(let n=0;n<5;n++){
        const px=u+n*32,py=h-22-8*cos(n*2)
        rect('#fcdfa8',px,py,28,22)
        rect('#54372c',px+17,py+4,6,15)
        shape('#345150',px-6,py+2,px+6,py-10,px+26,py-10,px+35,py+2)
      }
      oval('#346255',u+51,h-3,108*v,9)
    }
    const bx=side?885:story?505:idle?594:city?436:deck?491:shop?658:764
    arcBridge(bx,h,.88*k,'#375955','#dfba89')
    if(shop||fruit)mill(r,h-7,.68*k)
    mill(story?340:x,h-6,min((h-15)/177,story?.84:k))
    if(side){
      // The far bank reads through the open bridge, the willows hang over its arch.
      at(W,h,1,()=>{
        path('#2c4d3b','M2 -215 L-44 -207 Q-60 -228 -98 -205 Q-73 -220 -52 -197 L-79 -180 L-65 -183 Q-49 -193 -37 -196 L4 -191Z')
        for(let j=0;j<10;j++){
          const x=-7-j*8,top=-206+cos(j)*6,len=44+46*cos(j*.6)+j*7
          line('#3b6248',1.8,x,top,x-5,top+len*.58,x+1,top+len)
          for(let i=0;i<9;i++)oval(i%3?'#426842':'#85955b',x-5+sin(i)*3,top+i*len/9,3.7,11,null,1,i%2?.36:-.41)
        }
      })
    }
    if(!side){
      inkPine(48,h+11,.92*k,false);inkPine(918,h+11,1.15*k,true)
    }
    for(const v of side?[870]:[153,598,837]){
      const b=h+(side?78:24)
      at(v,b,side?.87:.55,()=>{
        shape('#5a412e',-44,-11,42,-11,32,0,-31,0)
        line('#6e4538',3,-6,-11,-6,-83)
        path('#fff6d5','M-4 -82 Q27 -53 29 -19 L-4 -13Z')
        path('#e6874e','M-9 -62 Q-32 -43 -29 -16 L-9 -16Z')
        rect('#fff0c5',-47,4,94,2)
      })
    }
    if(side||fruit){
      for(const d of [0,1]){
        const u=d?926:34
        oval('#163d43',u,552,125,82)
        inkPine(u,509,side?1:1.13,!!d)
      }
    }
  }

  function fir(px,py,z){
    at(px,py,z,()=>{
      rect('#3e3851',-4,-61,8,65)
      for(let i=0;i<4;i++){
        const y=-i*25-12,w=31-i*4.4
        shape('#194165',-w,y,0,y-51,w,y,8,y-6,0,y+1,-13,y-7)
        shape('#8ac6db',-w,y-5,0,y-51,w,y-5,w*.38,y-12,1,y-4,-w*.45,y-11)
        shape('#fff6e6',-w,y-5,0,y-51,5,y-31,-4,y-14,-10,y-18)
      }
    })
  }
  function beacon(px,py,z){
    at(px,py,z,()=>{
      const slate='#192d53'
      shape('#fff6d4',-27,0,-14,-130,14,-130,27,0)
      for(const j of [1,3,5]){
        const y=-21*j,w=27+y*.099
        shape('#d44030',-w,y,-w+2,y-20,w-2,y-20,w,y)
      }
      shape('#29365a66',6,-129,14,-129,27,0,7,0)
      rect(slate,-23,-132,46,10);rect('#fb9943',-15,-156,30,24)
      for(const i of [-15,0,15])line(slate,3,i,-160,i,-132)
      shape(slate,-23,-155,0,-177,23,-155)
      line(slate,2.5,0,-174,0,-194)
      shape('#ef4c2b',1,-192,29,-189,1,-179)
      for(const i of [-27,-16,16,27])line(slate,2,i,-124,i,-140)
      line(slate,2,-27,-139,27,-139)
      glow(-4,-144,40,'#ffcc62');oval('#ffface',-5,-144,6)
      rect(slate,-6,-22,12,23)
      for(let j=0;j<3;j++)rect(slate,-3,-38-j*31,6,9)
    })
  }
  function chalet(px,py,z){
    at(px,py,z,()=>{
      rect('#8a3940',-26,-32,55,32)
      shape('#da5633',-29,-31,-4,-63,18,-31,17,-1,-29,0)
      shape('#314565',-4,-64,25,-62,49,-26,16,-26)
      shape('#fffdf4',-39,-27,-8,-68,26,-68,51,-29,19,-30,-5,-58,-32,-23)
      for(let j=0;j<3;j++){
        rect('#422d35',-23+j*16,-26,13,16)
        rect('#ffda67',-21+j*16,-24,9,12)
      }
      rect('#ffec92',-10,-44,9,9)
    })
  }
  function glacier(){
    rect(gradient(0,h,'#244d86','#5cb3d7','#ffdcba'),0,0,W,h)
    const sy=relief*.19, sx=side?680:story?414:shop?624:city?368:99
    path(gradient(0,88,'#a3ffe6b8','#85fff300'),'M-20 36 Q225 -48 418 40 T987 -24 L972 38 Q682 159 407 69 T-20 98 Z')
    sun(sx,sy,relief*.135,'#fff9d8','#fde8b3e8')
    clouds(19,relief,'#e9f5ff73')
    function peak(a,b,w,z,far){
      c.save();c.translate(a,b);c.scale(w/140,z/160)
      shape(far?'#90b9d5':'#345381',-146,160,-100,101,-62,73,-55,40,-26,49,0,0,19,14,48,67,88,81,123,133,142,160)
      shape(far?'#dbedff':'#7fb0cf',-146,160,-62,73,-58,60,-31,80,0,0,-3,49,25,79,-15,71,-35,121,-57,117,-100,157)
      shape(far?'#ebfaff':'#fff2dc',-131,147,-54,41,-26,49,0,0,-19,58,-9,55,-57,113,-40,76,-71,101,-55,74,-85,86)
      shape('#f2fdff',0,0,19,14,48,67,88,81,123,133,73,91,80,112,28,62,28,68,11,49,8,73,-6,53)
      shape('#bedff1',-6,52,9,87,-41,157,-19,81)
      shape('#ffe4ca',1,0,-3,35,-29,58)
      c.restore()
    }
    for(let i=0;i<9;i++){
      const z=relief*(.44+.17*cos(i*2))
      peak(i*120,h-z-17,132,z,true)
    }
    for(const [a,b,w] of [[10,.89,150],[215,.75,173],[312,.98,142],[498,.66,196],[711,.96,220],[868,.78,123],[957,.9,148]])
      peak(a,h-relief*b,side?w*1.35:w,relief*b,false)
    rect(gradient(h-71,h,'#e7f2ff00','#cfe8ff'),0,h-71,W,71)
    water(h,'#67c6e8','#142f5a','#d6ffff',sx)
    for(const i of side?[3,0]:[1,2,3,0]){
      const px=[shop?818:x,91,807,shop?421:r][i],b=h-i*3+11
      if(i===2&&shop)continue
      const scale=i===0?min(k,(h-16)/202):i===3?k*.77:.51
      at(px,b,scale,()=>{
        shape('#27567d',-124,-6,-85,-40,-14,-56,87,-41,126,4,59,31,-47,24)
        shape('#529ac9',-121,-5,-79,-20,-69,16,-100,13,-39,27,-56,-24,34,-26,27,21,49,-28,69,-15,77,16,112,-7,124,6,54,33,-47,28)
        shape('#e4f9fc',-126,-5,-86,-44,-5,-60,91,-42,123,-3,87,-12,78,11,69,-11,54,-9,48,8,42,-21,-3,-12,-57,-17,-85,1)
        fir(-79,-33,.58);fir(-55,-38,.46)
        if(i===0)beacon(0,-39,.84)
        else if(i===3){fir(54,-30,.86);chalet(-34,-39,.82)}
        chalet(38,-22,.75);chalet(-32,-23,.51)
      })
    }
    if(circuit)path(null,'M-37 128 C270 314 702 314 1021 103','#183854',3)
    else if(story)line('#1b344d',2.7,0,20.37,960,172.05)
    else if(!shop){
      path(null,'M-25 -22 Q425 161 991 13','#233e5d',2.8)
      for(const t of [.18,.5,.875]){
        const a=-25*(1-t)**2+850*t*(1-t)+991*t*t
        const b=-22*(1-t)**2+322*t*(1-t)+13*t*t
        at(a,b,side?.88:.69,()=>{
          line('#1c3451',4,0,0,0,20)
          rect('#192c4e',-25,19,50,32);rect('#e84036',-22,22,44,28)
          for(let i=-1;i<=1;i++)rect(i? '#ffde9e':'#fff5dd',-5+i*13,23,10,13)
          rect('#fffbef',-24,17,48,5)
        })
      }
    }
    if(side){
      at(0,h+78,1,()=>{
        for(let i=-1;i<13;i++){
          const a=i*88
          line('#632f42',8,a,0,a+44,36,a+88,0)
          line('#f07944',3,a,0,a+44,36,a+88,0)
          rect('#244469',a+37,32,14,84)
        }
        rect('#752939',0,-5,W,10);rect('#ffefe8',0,-9,W,5);rect('#884740',0,32,W,6)
      })
    }
    for(let j=0;j<9;j++){
      const y=h+43+j*16,a=((j*187+20)%945)
      shape('#c8eeff',a-26,y,a+23,y-5,a+53,y,a+11,y+6)
    }
    if(side||fruit){
      path('#41749e','M0 344 L81 387 L196 500 L780 540 L864 444 L960 368 V540 H0Z')
      path('#e1f6fc','M0 332 L86 373 L195 484 L669 531 L797 511 L860 428 L960 348 V540 H0Z')
      for(let i=0;i<6;i++){
        fir(i*37+6,389+i*24,.6+.31*(i%3))
        fir(958-i*38,425+i*20,.9+.23*(i%2))
      }
    }
  }

  function cutter(px,py,z,flip){
    at(px,py,z,()=>{
      path('#50253b','M-80 -24 Q-33 -8 85 -32 L54 -1 L-38 1 Q-68 -1 -80 -24')
      path(null,'M-76 -21 Q-13 -7 81 -29','#ffd680',3)
      shape('#8b3b2b',-15,-26,-9,-198,-6,-198,-9,-24)
      line('#62353c',2,-74,-31,34,-185,-53,-68,74,-34)
      path('#fff1b4','M26 -173 Q-36 -140 -81 -37 L-20 -27 Q-32 -102 26 -173')
      path('#ffca72','M20 -163 Q-15 -94 -14 -33 L57 -43 Q14 -78 20 -163')
      path('#da5136','M21 -160 Q11 -96 30 -67 L-9 -62 Q1 -111 21 -160')
      path('#bc3529','M-76 -48 Q-56 -92 -33 -115 Q-49 -81 -48 -40 Z')
      shape('#a63839',-8,-197,60,-215,18,-187,-8,-182)
      line('#703443',3,-9,-22,-9,-197)
      line('#552b35',3,-77,-36,27,-176)
      rect('#692936',-50,-5,110,5)
      rect('#fff0b3',-82,4,151,2)
    },flip)
  }
  function palm(px,py,z,flip){
    at(px,py,z,()=>{
      path('#572640','M-10 0 Q-23 -73 4 -122 Q-9 -62 7 -4 Z')
      for(let i=1;i<7;i++)line('#aa5446',3,-12,-14*i,-6,-14*i+1)
      for(let i=0;i<7;i++){
        c.save();c.translate(2,-114);c.rotate(i*.66-1.93)
        path(i%2?'#843d4d':'#442141','M-1 3 Q-22 -33 -4 -55 L-4 -45 Q12 -69 29 -72 L11 -57 L28 -58 L8 -48 L16 -48 L1 -37 L9 -36 L-2 -25 Z')
        c.restore()
      }
    },flip)
  }
  function medina(px,py,z){
    at(px,py,z,()=>{
      shape('#9d403f',-98,4,-86,-46,-38,-49,-42,-68,37,-72,39,-39,62,-46,76,-8,105,6)
      rect('#ffd073',-31,-93,54,89);rect('#b05643',5,-92,18,90)
      path('#53807b','M-36 -92 Q-40 -112 -5 -134 Q24 -116 27 -92Z')
      path('#265062','M-5 -134 Q16 -105 -4 -91 H27 Q25 -116 -5 -134')
      line('#7f3637',3,-4,-129,-4,-145)
      oval('#fff08a',-4,-140,4)
      for(let n=0;n<3;n++)rect('#743041',-26+11*n,-84,5,17)
      rect('#853e3f',-40,-98,71,7)
      rect('#f5a553',-79,-49,69,43)
      for(let n=0;n<3;n++){
        rect('#713242',-72+n*19,-31,13,25)
        oval('#713242',-65.5+n*19,-31,6.5,9)
      }
      shape('#e1713d',23,-2,30,-123,53,-123,60,-1)
      shape('#8a3840',45,-119,53,-119,60,-2,48,-2)
      rect('#a03d30',26,-121,33,11);rect('#ffcb65',25,-123,34,4)
      rect('#723144',34,-109,5,19)
      line('#884537',2,45,-124,45,-155)
      shape('#ce302d',44,-154,77,-149,58,-143,44,-141)
      path('#fed784','M-100 -15 Q-18 -21 136 2 L136 16 L-99 14Z')
    })
  }
  function harbour(){
    const sx=side?186:story?520:city?477:deck?574:shop?228:744
    rect(gradient(0,h,'#a44155','#ff9751','#ffe091'),0,0,W,h)
    sun(sx,relief*.34,relief*.306,'#fff4bc','#ffc664')
    clouds(-3,relief,'#ffe09298')
    for(let i=0;i<9;i++){
      const a=i*124-17,b=h-relief*(.31+.1*cos(4*i)+.16*sin(3.7*i))
      shape('#ae423a90',a-96,h,a-46,b+27,a-38,b+18,a-29,b,a+34,b+2,a+39,b+18,a+50,b+23,a+73,h)
      shape('#ffe08c7a',a-49,b+31,a-33,b,a+34,b+2,a-28,b+6,a-38,b+29)
    }
    const bx=story?470:city?377:deck?435:side?876:shop?726:522
    at(bx,h,side?1.38:min(k,(h-14)/208),()=>{
      path(gradient(-204,0,'#bf4640','#e77443','#943747'),
        'M-222 0 Q-125 -53 -110 -142 L-68 -178 L4 -186 L28 -208 L88 -207 L96 -172 L104 -169 L153 5 H72 Q33 -175 -47 -60 L-80 4Z')
      path('#773144','M28 -208 L88 -207 L98 -172 L105 -164 L148 0 H79 L66 -63 L61 -131 L84 -112 L55 -172 L57 -154Z')
      path('#ffc163','M-206 -9 L-130 -78 L-109 -142 L-31 -169 L-89 -131 L-135 -43 L-91 -71Z')
      path(null,'M-83 0 Q-17 -185 70 -64','#fa9b50',8)
      for(let j=0;j<4;j++)line('#feab614d',5,-95+j*10,-119-j*12,45+j*2,-151-j*12)
    })
    rect(gradient(h-44,h,'#ffbc6d00','#ffc568'),0,h-44,W,44)
    water(h,'#44b7ad','#193e64','#ffef99',sx)
    medina(shop?213:x,h,shop?.84:k)
    medina(888,h+2,k*.61)
    if(!side)palm(32,h+22,k*.78,false)
    const sailX=side?W-gap*.44:story?610:city?588:idle?582:shop?882:deck?176:808
    cutter(sailX,h+16,side?1.05:min(k*.85,h/216),!story)
    if(!side&&!shop)medina(82,h+9,k*.72)
    if(fruit||side){
      path('#db7040','M0 382 Q184 493 444 460 Q745 431 960 367 V540 H0Z')
      path('#ffb749','M0 428 Q387 552 682 468 Q850 403 960 397 Q694 446 609 540 H0Z')
      path('#813347','M0 484 Q428 560 681 502 Q808 507 960 471 V540 H0Z')
      palm(15,489,.88,false);palm(953,491,1.26,true)
      if(side)cutter(76,h+78,.57,false)
    }else{
      path('#f7bd64','M-8 374 Q268 248 644 382 Q870 280 980 256 V540 H-8Z')
    }
  }

  function orbit(px,py,z){
    at(px,py,z,()=>{
      line('#221636',20,-57,153,0,-3,57,153)
      line('#ff5589',4,-57,153,0,-3,57,153)
      for(let j=0;j<24;j++){
        c.rotate(tau/24)
        line(j%2?'#dc7dc0':'#ffbc8f',1.35,4,0,106,0)
        line('#f47e9a',2,74,20,101,-5)
      }
      for(const a of [86,96,105])oval(null,0,0,a,a,'#ff86b7',3)
      oval(null,0,0,106,106,'#ffedb1',2)
      for(let j=0;j<12;j++){
        const a=j*tau/12,u=109*cos(a),v=109*sin(a)
        rect('#2f2152',u-11,v-7,22,17)
        rect(j%2?'#fff6ba':'#67faff',u-8,v-6,16,8)
        rect('#fb478f',u-12,v-9,24,3)
      }
      glow(0,0,40,'#ff68c9');oval('#ffdfac',0,0,15,15,'#592a68',3)
      oval('#ff6a95',0,0,7)
    })
  }
  function highrise(px,py,w,z,i){
    const mint=i%3===1?'#fe5c9b':'#60f7fa'
    const v=py-z
    rect('#171b47',px,v,w,z)
    rect('#28295b',px+w*.6,v,w*.4,z)
    rect(mint,px,v,w,2.6)
    if(i%3===0){
      rect('#30245a',px+w*.1,v-19,w*.68,19)
      rect('#8ca3ff',px+w*.66,v-44,2,28)
      oval(mint,px+w*.66,v-46,3)
    }
    for(let t=0;t<z/13-1;t++){
      const u=v+7+t*13
      if((t+i)%3!==0)rect((t+i)%5?'#aa97ee77':'#fbc081',px+3,u,w*.49,4)
      rect(mint+'8c',px+w*.65,u,w*.3,1.5)
    }
    if(i%2){
      rect(mint,px-2,v+12,4,z*.53)
      rect('#c5ffff',px+8,v+13,1.5,z*.44)
    }
  }
  function tide(){
    const wheel=side?W-gap*.44:story?563:shop?213:deck?324:city?393:idle?590:835
    const scale=side?(gap>165?1.16:.79):fruit?.72:story?.68:k*.77
    const wy=side?193:fruit?101:story?111:deck?82:city?82:h*.52
    rect(gradient(0,h,'#161846','#5a398d','#ec658f','#f8c494'),0,0,W,h)
    const sunX=side?244:story?419:city?190:710
    sun(sunX,.33*relief,.26*relief,'#ffc4a2','#ff78abbe')
    for(let i=0;i<28;i++){
      const a=i*37,b=h-relief*(.44+.17*sin(i*5)+.089*cos(i*3))
      rect('#62377695',a,b,37,h-b)
      rect('#ff8ca4',a,b,26,2)
      for(let j=0;j<4;j++)rect('#ffcb9877',a+5,b+12+j*9,12,3)
    }
    water(h,'#883f83','#0d2149','#ff7ca8',wheel)
    for(let i=0;i<15;i++){
      const a=i*70-10,z=relief*(.34+.20*sin(i*4)+.46*abs(sin(i*.53)))
      if(abs(a+30-wheel)<145*scale)continue
      highrise(a,h,64,z,i)
      rect(gradient(h,h+84,'#171744ad','#45286300'),a,h,59,81)
      for(let j=0;j<6;j++)rect(i%2?'#ff6a9266':'#54d8ef77',a+19+sin(j)*7,h+3+j*10,13+cos(j+i)*11,4)
    }
    orbit(wheel,wy,scale)
    const tower=side?59:story?340:shop?778:idle?271:city?225:fruit?129:631
    const cap=side?69:fruit||deck||city?34:54
    shape('#161944',tower-28,h,tower-7,cap,tower+7,cap,tower+28,h)
    line('#4ae9fa',3,tower-18,h,tower-5,cap)
    line('#ee66b1',3,tower+18,h,tower+5,cap)
    rect('#262050',tower-2,cap-39,4,44);oval('#ff6fc3',tower,cap-40,3)
    for(let j=1;j>=0;j--){
      oval('#1f204f',tower,cap+14*j,42+14*j,12,'#6bdffc',3)
      oval(j?'#ff779e':'#a4ffff',tower,cap+14*j-4,37+13*j,6)
    }
    const track=a=>idle?172-(a-437)**2*.00034:shop?162-(a-490)**2*.00025:
      story?213:city?92+sin(a*.005)*19:deck?110:fruit?55+23*sin((a-120)*.007):287-a*.10
    for(let j=0;j<9;j++){
      const u=56+112*j,b=track(u)
      shape('#161439',u-14,b,u+13,b,u+7,h+14,u-4,h+14)
      rect('#ec547e',u-3,b+14,2,Math.max(2,h-b-3))
    }
    for(const [z,col,off] of [[14,'#18183d',6],[3,'#f870ac',0],[2,'#56edff',12]]){
      c.beginPath();c.moveTo(0,track(0)+off)
      for(let a=8;a<=960;a+=8)c.lineTo(a,track(a)+off)
      fill(null,col,z)
    }
    if(side||fruit){
      for(let j=0;j<3;j++){
        const y=340+j*68
        line('#0d1734',24,0,y+14,960,y+14-960*.098)
        line(j===1?'#ff68b6':'#56dbf9',3,0,y+5,960,y+5-960*.098)
      }
      const a=fruit?454:426
      for(let j=0;j<9;j++){
        const u=j*126-19
        highrise(u,554,117,555-a+56*sin(j*4),j)
      }
    }
  }

  // These are the two engines whose stationary board is baked into their landscape.
  // The other six render all controls (including raised buildings) afterwards.
  function cutout(){
    const mask=new Path2D()
    mask.rect(0,0,W,shop?240:deck?228:H)
    if(fruit)mask.roundRect(212,61,536,460,29)
    if(tactics)mask.addPath(new Path2D('M125 99 Q126 80 146 87 L157 76 H803 L814 87 Q833 80 835 99 Q835 109 826 112 L845 466 Q857 471 855 484 L845 498 L823 521 H137 L115 498 L105 484 Q103 471 115 466 L134 112 Q125 109 125 99 Z'))
    c.clip(mask,'evenodd')
  }
  function paint(g){
    c=g
    c.save()
    try{
      c.lineJoin='round';c.lineCap='round'
      cutout()
      if(ink)ferry()
      else if(ice)glacier()
      else if(sand)harbour()
      else tide()
      if(story||shop||idle||city)rect(gradient(0,h,'#fff3cf00',night?'#73509118':'#ffedce28'),0,0,W,h)
      if(deck){
        rect(gradient(80,228,'#10153200','#11153584','#11152e'),0,80,W,148)
        c.globalCompositeOperation='destination-in'
        rect(gradient(155,228,'#ffffff','#ffffff00'),0,0,W,229)
      }
      if(fruit){
        // A boat, a sleigh, a dock and a transit pod support the courier.
        if(ink){
          path('#153c45','M-10 459 Q96 501 245 448 L190 515 H21Z')
          path('#b6643b','M-5 469 Q105 507 233 460 L189 506 L29 508Z')
          path(null,'M-7 458 Q111 501 243 446','#ffcc7d',6)
          path(null,'M17 528 Q109 518 201 523','#ebecbe',3)
          rect('#faebc9',32,534,77,2)
          inkPine(930,517,.84,true)
        }else if(ice){
          path('#effbff','M-10 531 Q125 481 232 522 L250 548 H-10Z')
          rect('#9c2439',18,473,181,14)
          for(const a of [58,163])line('#8f3826',8,a,485,a-13,509)
          path(null,'M4 494 Q9 513 27 513 H195 Q211 509 212 487','#65273d',7)
          rect('#ffae50',22,476,162,4)
        }else if(sand){
          shape('#76344a',0,479,235,465,223,542,0,542)
          for(let j=0;j<8;j++)rect('#ffc66c',j*32,476,30,13)
          for(let j=0;j<5;j++)rect('#9a4340',j*52,489,15,54)
          path(null,'M-9 505 Q122 463 207 521','#f78343',6)
        }else{
          path('#232450','M-8 454 Q115 493 225 454 L189 511 L56 515 Z','#7af2ec',5)
          path(null,'M14 473 Q102 504 203 472','#ff6592',7)
          for(let j=0;j<8;j++)rect('#5ddffe',47+j*18,501,8,3)
          glow(110,521,83,'#50ebed8e')
        }
      }
    }finally{
      c.restore();c=null
    }
  }
  // On a separate transparent canvas. Nothing is read back from the player's pixels.
  let sheet
  const supported=()=>typeof OffscreenCanvas==='function'&&typeof Path2D==='function'&&
    (!fruit||typeof Path2D.prototype.roundRect==='function')&&(!tactics||typeof Path2D.prototype.addPath==='function')
  function place(ctx){
    if(!sheet){
      if(!supported())return false
      const bg=new OffscreenCanvas(W,H)
      const g=bg.getContext('2d',story?{willReadFrequently:true}:undefined)
      if(!g)return false
      paint(g)
      // Antialiased clips can leave fractional coverage on the fence or tabletop.
      if(shop)g.clearRect(0,240,W,H-240)
      if(deck)g.clearRect(0,228,W,H-228)
      sheet=bg
    }
    ctx.drawImage(sheet,0,0)
    return true
  }

  function draw(ctx,snapshot,time=0){
    if(boundScene)return drawScene(ctx,boundScene,time)
    if(!supported())return false
    ctx.save()
    try{
      ctx.globalCompositeOperation='destination-over'
      return place(ctx)
    }finally{ctx.restore()}
  }

  // Give only this scene a forwarding view of its context. Do not reassign a method
  // on the real context, patch the engine or use readback to locate the foreground.
  // If there is no cached background (older devices), leave the original intact.
  let native,view,waiting=false,applied=false
  function drawScene(ctx,scene,time=0){
    if(!supported()||typeof Proxy!=='function'){
      scene.draw(ctx);return false
    }
    if(ctx!==native){
      native=ctx
      const pass={
        drawImage(image,...args){
          ctx.drawImage(image,...args)
          if(!waiting)return
          waiting=false
          if(args.length===2&&args[0]===0&&args[1]===0&&image.width===W&&image.height===H)
            applied=place(ctx)
        }
      }
      view=new Proxy(pass,{
        get(obj,key){
          if(Object.hasOwn(obj,key))return obj[key]
          const value=ctx[key]
          return typeof value==='function'?(obj[key]=value.bind(ctx)):value
        },
        set(obj,key,value){ctx[key]=value;return true}
      })
    }
    waiting=true;applied=false
    try{scene.draw(view);return applied}finally{waiting=false}
  }
  return {summary:caption,draw,drawScene}
}

// A close foreground stays with the game. One backdrop at most, always below the pieces.
function placesFor(config,layered=true){
  if(!layered)return null
  // The old illustrated terraces provide a more legible edge for the tactics board.
  const distance=layered===true&&horizon(config)
  if(distance)return distance
  const landscape=layered!=='legacy'&&config.engine!=='tactics'?worldLayer(config):null
  return landscape||(layered!=='legacy'&&secondary(config))||vistaFor(config)
}

// Protect the legibility of game information in the native 960 × 540 renderer. Optional
// readSnapshot() supplies public item positions only for survive. No
// text parsing, network, frame readback or second scene draw. The caller invokes
// capture just before grading, then finish after BOTH the grade and the brush.
function protect(config,readSnapshot){
  const {engine,look,grade}=config||{}
  if(!look)return null
  // Already subtle without a grade. Do not lighten away their whole identity.
  if(!grade&&['paper','manga','clean'].includes(look))return null
  // These are groups of UI surfaces across variants. They deliberately never
  // depend on a reference title, answer, seed, score or current selection.
  const strip=(y,end=540)=>[0,y,960,end-y]
  const moving=engine==='survive'
  const trust=config.pattern==='sweep'
  // Stay within solid plaque faces. The line at 315 / 358 / 414 starts
  // an actual opaque panel; feather into its lip instead of into scenery.
  const labels={
    deduce:[[233,57,494,216],strip(246)],
    dispatch:[
      ...[157,480,803].map(x=>[x-135,x===480?200:218,270,61,17,6]),
      [28,407,219,63,23,5],[712,407,220,63,23,5],[83,482,794,50,19,6],
      ...config.pattern==='switch'?[[154,12,652,54,22,5]]:[]
    ],
    deck:[
      [49,94,248,58,25,5],[314,94,343,58,25,5],[679,94,231,58,25,5],
      ...[199,480,761].flatMap(x=>[[x-109,192,74,61,16,17],[x-93,361,186,92,20,29]]),
      strip(482)
    ],
    merge:[[0,79,203,195],[749,62,211,423]],
    story:[
      [75,258,212,50,24,3],[673,258,212,50,24,3],
      [trust?384:328,258,trust?192:304,50,24,3],
      [0,317,960,223,1,2]
    ],
    settle:[[676,70,284,470],strip(455)],
    // The order bubble floats ±2 vertically. This inset fits both extrema.
    workshop:[[491,98,204,54,18,4],[0,360,960,180,1,2]],
    idle:[
      ...[132,364,596,828].map(x=>[x-101,94,202,57,23,3]),
      ...(config.pattern==='pulse'?[[535,347,95,42,19,3]]:[]),
      [0,415,960,125,1,2]
    ],
    logic:[strip(478)],circuit:[strip(458)],collect:[strip(461)],
    duel:[[291,5,378,105],strip(451)],quest:[strip(375)],
    pulse:[[0,72,206,84],[730,70,230,88],[325,459,310,81]],
    sport:[strip(440)],aim:[[614,455,346,85]],stealth:[strip(472)]
  }[engine]||[]
  // Only the color-dependent boards need strong hue recovery. Preserve the
  // silhouette and light character of the rest of a monochrome picture.
  const signals={
    merge:[191,65,577,449],circuit:[92,64,776,411],tactics:[102,67,756,450],
    logic:[88,85,784,393],stealth:[40,108,880,375],collect:[65,93,830,371],
    pulse:[248,70,461,409],sport:[115,114,724,337],duel:[0,281,960,188]
  }[engine]
  const dim=look==='deep'||look==='noir'
  const hue=look==='mono'||grade&&(grade[4]<19||grade[4]>47)
  const strong=dim||hue||look==='pixel'||look==='clean'||look==='cosmos'||look==='field'
  const darkGrade=grade&&grade[3]<32
  const ambient=dim?(darkGrade?.44:.31):darkGrade?.12:0
  const ui=look==='spectrum'&&!darkGrade?.35:strong?.88:.68
  const color=hue?.53:dim?.38:.08
  if(!labels.length&&!signals&&!ambient&&!moving)return null
  let plate,mask
  function surface(ctx){
    let surface
    if(typeof OffscreenCanvas==='function')surface=new OffscreenCanvas(960,540)
    else if(ctx.canvas.ownerDocument){
      surface=ctx.canvas.ownerDocument.createElement('canvas')
      surface.width=960;surface.height=540
    }
    return surface?.getContext('2d')
  }
  // Item positions only change on pick-up or reset. Reuse the same mask
  // surface until those coordinates actually change, including disappearance.
  let buffer,lastX,lastY,otherX,otherY
  function maskFor(ctx,snapshot){
    if(!moving&&mask)return mask
    const cores=moving?(snapshot??(typeof readSnapshot==='function'?readSnapshot():null))?.cores:null
    const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&p.x>=0&&p.x<960&&p.y>=0&&p.y<540
    const a=Array.isArray(cores)&&valid(cores[0])?cores[0]:null
    const b=Array.isArray(cores)&&valid(cores[1])?cores[1]:null
    if(moving&&!ambient&&!a&&!b)return null
    if(mask&&lastX===a?.x&&lastY===a?.y&&otherX===b?.x&&otherY===b?.y)return mask
    buffer??=surface(ctx)
    if(!buffer)return null
    lastX=a?.x;lastY=a?.y;otherX=b?.x;otherY=b?.y
    const m=buffer
    m.clearRect(0,0,960,540)
    m.fillStyle='#fff'
    m.globalAlpha=ambient
    m.fillRect(0,0,960,540)
    // Feather the original panel silhouettes, not an opaque straight band
    // across a live object. Cached once when the recipe is first drawn.
    function panel([x,y,w,h,corner=12,spread=0],alpha,r){
      const steps=12
      for(let i=steps;i>=0;i--){
        const d=(spread||r)*i/steps
        const smooth=t=>t*t*(3-2*t)
        const from=smooth((steps-i)/(steps+1))*alpha
        const to=smooth((steps-i+1)/(steps+1))*alpha
        m.globalAlpha=(to-from)/(1-from)
        m.beginPath()
        if(m.roundRect)m.roundRect(x-d,y-d,w+2*d,h+2*d,corner+d)
        else m.rect(x-d,y-d,w+2*d,h+2*d)
        m.fill()
      }
    }
    if(signals)panel(signals,color,21)
    for(const box of labels)panel(box,ui,19)
    // Recover just the existing label, never redraw another copy over
    // the player or a foreground effect. Its local centre is (0,29).
    for(const p of [a,b])if(p)panel([p.x-26,p.y+18,52,22,8,3],.995,3)
    return m.canvas
  }
  let pending=null
  function capture(ctx,snapshot){
    pending=null
    if(!ctx?.canvas||ctx.canvas.width!==960||ctx.canvas.height!==540)return false
    mask=maskFor(ctx,snapshot)
    if(!mask)return false
    plate??=surface(ctx)
    if(!plate)return false
    plate.globalCompositeOperation='copy'
    plate.drawImage(ctx.canvas,0,0)
    plate.globalCompositeOperation='destination-in'
    plate.drawImage(mask,0,0)
    pending=ctx
    return true
  }
  function finish(ctx){
    if(!ctx||ctx!==pending){pending=null;return false}
    pending=null
    ctx.save()
    try{
      ctx.setTransform(1,0,0,1,0,0)
      ctx.globalAlpha=1
      // Keep intentional monochrome on non-color puzzles and portraits.
      ctx.globalCompositeOperation=look==='mono'&&!signals?'luminosity':'source-over'
      ctx.drawImage(plate.canvas,0,0)
    }finally{ctx.restore()}
    return true
  }
  return {capture,finish}
}

const secondary=(()=>{
// Static, locally painted streets. Bind the stock scene for correct occlusion.
// Standalone draw on a transparent surface is a backwards (destination-over) pass.
function supports(config){
  const {engine,world,pattern='sweep',target=5}=typeof config==='string'?{engine:config}:config||{}
  return ['logic','collect','stealth','sport','quest','duel'].includes(engine)&&
    (world===undefined||['ink','alpine','dusk','neon'].includes(world))&&
    ['sweep','switch','pulse'].includes(pattern)&&[3,5,7].includes(target)
}
function worldLayer(config,boundScene=null){
  if(!supports(config)||!config.world)return null
  const {engine,world,pattern='sweep'}=config
  const board=engine==='logic',desk=engine==='collect',cat=engine==='stealth'
  const sport=engine==='sport',quest=engine==='quest',duel=engine==='duel'
  const ink=world==='ink',ice=world==='alpine',sand=world==='dusk',neon=world==='neon'
  const W=quest?1540:960,H=quest?415:duel?472:540
  // Last painted scanline + 1. Leave the spectators, playable roof, clouds,
  // moving gondolas, pitch, arena fence, furniture and active pieces untouched.
  const bottom=cat?114:sport?(pattern==='switch'?113:pattern==='pulse'?145:131):
    duel?(ink?204:238):quest?351:desk?431:485
  const horizon=board?87:desk?109:cat?111:sport||duel?bottom:317
  const [key,second,sun]=board?[598,194,368]:desk?[354,777,590]:cat?[481,808,150]:
    sport?[701,151,378]:duel?[193,810,692]:[ink?444:608,1160,ice||sand?208:765]
  const summary=ink?'鲤灯埠 · 马头墙与游鱼灯':ice?'白松谷 · 雪檐钟楼':
    sand?'赤陶坡 · 风车与布市':'弧光街 · 双拱电车站'
  const ground=ink?'#274a4c':ice?'#344266':sand?'#843b4b':'#211e4c'
  const tau=Math.PI*2,{sin,cos,abs}=Math
  let c
  function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function fill(color,edge,width=1){
    if(color){c.fillStyle=color;c.fill()}
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
  }
  function oval(color,x,y,a,b=a,edge,width=1,angle=0){
    c.beginPath();c.ellipse(x,y,a,b,angle,0,tau);fill(color,edge,width)
  }
  function shape(color,...points){
    c.beginPath();c.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    c.closePath();fill(color)
  }
  function line(color,w,...p){
    c.beginPath();c.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
    fill(null,color,w)
  }
  function path(color,d,edge,w=1){
    const p=new Path2D(d)
    if(color){c.fillStyle=color;c.fill(p)}
    if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke(p)}
  }
  function gradient(a,b,...colors){
    const g=c.createLinearGradient(0,a,0,b)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  function glow(x,y,size,hex){
    const g=c.createRadialGradient(x,y,0,x,y,size)
    g.addColorStop(0,hex);g.addColorStop(1,hex.slice(0,7)+'00')
    rect(g,x-size,y-size,size*2,size*2)
  }
  function at(x,y,z,fn,flip=false){
    c.save();c.translate(x,y);c.scale(flip?-z:z,z);fn();c.restore()
  }
  function localTile(x,y,k,fn){
    at(x,y,k,fn)
    if(!quest)return
    if(x<360*k)at(x+W,y,k,fn)
    if(x>W-360*k)at(x-W,y,k,fn)
  }
  function distance(){
    const h=horizon
    rect(cat?gradient(0,h,'#0a173a',ink?'#33818b':ice?'#6491c2':sand?'#b56762':'#6f418e','#fdb291'):
      ink?gradient(0,h,'#79a7ae','#fff0cb','#d4c9ab'):
      ice?gradient(0,h,'#538fc6','#ffe0c3','#e5f6fc'):
      sand?gradient(0,h,'#ae496d','#ffad63','#ffe9a2'):
      gradient(0,h,'#130e46','#723588','#f489a4'),0,0,W,bottom)
    const m=cat?.25:.31
    glow(sun,h*m,h*.69,neon?'#f074dca8':'#ffec90aa')
    oval(cat?'#fff4c5':ink?'#e8674a':neon?'#ff9da7':'#ffefac',sun,h*m,h*.223)
    if(neon){
      for(let i=0;i<3;i++)rect('#7d487c',sun-h*.23,h*(.33+i*.061),h*.46,h*.012*(i+1))
    }else{
      for(const x of [sun-h*.36,sun+h*.54,second+157,key-107]){
        localTile(x,h*(.31+.08*sin(x)),h/172,()=>{
          path('#fff4dd83','M-121 10 Q-54 3 -28 5 Q-24 -6 3 -4 C22 -26 56 -16 72 1 L151 8 Q25 16 -121 10Z')
          oval('#fff2d38c',56,18,31,1.8)
        })
      }
    }
    for(let layer=0;layer<2;layer++){
      const n=quest?9+4*layer:duel?7+3*layer:11+4*layer
      for(let j=0;j<n;j++){
        const x=(j+.65*layer)*W/n,u=.5+.5*sin(8*j+2.4*layer)
        const size=(W/n)/120
        localTile(x,h,h/180,()=>{
          const a=size*180/h,d=88+50*u-layer*36
          c.scale(a,d/100)
          if(ink){
            path(layer?'#588283':'#86a6a1','M-100 0 L-60 -38 Q-49 -94 -29 -82 C-26 -94 -28 -105 -10 -100 L2 -85 C23 -75 10 -50 22 -42 Q31 -71 43 -64 L85 0Z')
            path('#27485540','M-20 -96 Q-29 -89 -28 -74 L-44 -38 L-32 -32 L-60 0 H-22 L-12 -44Z')
          }else if(ice){
            shape(layer?'#5777a0':'#90a7c5',-110,0,-49,-66,-25,-59,-1,-100,29,-66,46,-63,101,0)
            shape('#f2f8ff',-33,-47,-1,-100,29,-66,46,-63,73,-33,40,-47,15,-44,4,-57,-8,-47,0,-82)
            shape('#ffd8ba',-70,-42,-49,-66,-25,-59,-52,-57)
          }else if(sand){
            shape(layer?'#b45650':'#d17a58',-101,0,-40,-44,-27,-89,-21,-96,16,-100,26,-92,40,-52,48,-52,58,-24,92,0)
            shape('#ffbd71',-101,0,-40,-44,-27,-89,-21,-96,16,-100,-10,-89,-10,-67,-27,-40)
            shape('#a14549aa',20,-71,30,-63,40,-32,16,-44)
          }else{
            const shade=layer?'#302054':'#552974'
            rect(shade,-55,-81,118,81)
            rect(shade,-37,-100,70,24)
            rect('#bc75c6',-37,-100,4,85)
            rect('#ff898f',9,-114,2,16)
            for(let r=0;r<4;r++){
              rect(r%2?'#f666af':'#958ce2',-24,-74+r*13,22,3)
              rect('#7895c6',19,-74+r*13,25,3)
            }
          }
        })
      }
      rect(gradient(h*.33,h,(neon?'#936db8':'#fff5cf')+'00',neon?'#8166b877':'#ffecccb9'),0,0,W,h)
    }
  }
  // Lantern makers' quay. Dark fired tiles cap the stepped white end walls.
  function lamp(x,y,k){
    at(x,y,k,()=>{
      line('#503334',2,0,-20,0,19)
      oval('#be3423',0,0,11,14)
      oval('#ff7435',-2,0,7,13)
      oval('#ffda6a',-4,-1,2,10)
      rect('#692829',-5,-15,10,3)
      rect('#a92e21',-2,13,4,12)
      glow(0,-1,23,'#ffcc5563')
    })
  }
  function shop(){
    rect('#315053',-60,-68,120,70)
    rect(gradient(-68,-22,'#ffeec6','#c3b697'),-57,-75,77,71)
    path('#fff2cc','M-57 -58 V-86 H-45 V-99 H-14 V-88 H3 V-74 H20 V-58Z')
    path(null,'M-60 -87 H-45 V-99 H-12 V-88 H5 V-74 H22','#1d3942',6)
    path('#24494e','M-17 -96 Q9 -89 53 -96 L75 -64 Q53 -58 19 -65 L1 -86 H-14Z')
    for(let j=0;j<5;j++)line('#4b6970',2,8+j*10,-91,23+j*10,-68)
    rect('#6e3b30',-50,-57,99,57)
    for(let j=0;j<6;j++){
      const x=-47+j*16
      rect(j===3?'#fab352':'#ffd896',x,-52,12,20)
      rect('#64352b',x+5,-52,2,20)
      rect('#824738',x,-44,12,2)
    }
    path('#1c3538','M-65 -35 Q0 -29 60 -38 L67 -21 Q4 -16 -68 -21Z')
    path(null,'M-68 -21 Q4 -16 67 -21','#b7b69a',2)
    rect('#23383a',-35,-19,69,19)
    lamp(-42,-16,.78);lamp(45,-17,.78)
  }
  function carp(){
    path('#b72b2c','M41 0 Q77 -6 88 -26 Q86 -7 78 -1 Q93 8 92 26 Q72 10 41 5Z')
    path('#ef7752','M-39 -19 Q-8 -49 27 -17 L41 -8 Q18 -9 -39 -19Z')
    path('#ce4532','M-65 5 C-73 -33 -15 -41 47 -5 L63 -1 Q39 0 12 18 Q-47 41 -65 5Z','#80362c',2)
    path('#ffe8ac','M-63 7 Q-23 20 35 5 Q-32 41 -63 7Z')
    for(let i=0;i<4;i++)for(let j=-1;j<=1;j++){
      const x=-20+i*14,y=j*(11-i*1.7)
      path(null,'M'+x+' '+(y-5)+' q12 6 0 11','#ffb355',2.7)
    }
    path('#e79d43','M-28 7 Q4 17 12 33 Q-20 33 -28 7Z')
    oval('#fff0bc',-47,-5,9);oval('#3e2d31',-48,-5,5);oval('#fff',-50,-7,1.8)
    path(null,'M-62 5 Q-78 17 -89 5 M-28 -25 Q-16 -8 -32 14','#ffd180',3)
    glow(-22,-4,49,'#ffc84464')
  }
  function chalet(){
    rect(gradient(-62,0,'#aa5145','#51283b'),-47,-62,94,65)
    shape('#a45242',-46,-60,0,-97,46,-60)
    rect('#542e40',-37,-94,13,29);rect('#fff8f0',-40,-96,19,7)
    line('#3b304a',12,-56,-56,0,-100,56,-56)
    line('#fff7e2',11,-56,-63,0,-107,56,-63)
    for(const x of [-37,-21,-5,11,27]){
      rect('#ffcb79',x,-55,10,18)
      rect('#713944',x,-47,10,2)
      rect('#ffbc69',x,-22,10,19)
    }
    rect('#361f3a',-54,-35,108,10)
    rect('#d3e8f6',-54,-37,108,6)
    line('#713548',5,0,-83,0,-60)
    oval('#ffbf73',0,-73,7,'#572f45',3)
  }
  function fir(){
    rect('#2d364c',-4,-40,8,40)
    for(let i=0;i<4;i++)at(0,-6-i*22,1-i*.17,()=>{
      path('#1e425f','M-40 0 Q-15 -24 0 -68 Q20 -24 40 0 L24 -4 L26 0 Q2 -4 1 2 L-18 -3Z')
      path('#a9d8ef','M-40 -6 Q-15 -25 0 -68 Q14 -30 38 -6 L20 -13 L8 -12 L-6 -18 L-10 -9 L-17 -13Z')
      path('#fffdeb','M-40 -6 Q-12 -29 0 -68 L-4 -34 L-14 -29 L-15 -20Z')
    })
  }
  function tower(){
    shape('#733b49',-37,0,-35,-102,0,-138,36,-98,40,0)
    rect('#cb624d',-29,-103,45,101)
    rect('#fff5d5',-37,-103,7,103)
    rect('#472e45',-42,-54,84,11)
    rect('#d9edf9',-46,-59,92,8)
    for(const x of [-22,-5,12]){
      oval('#412943',x+5,-32,7)
      rect('#412943',x-2,-32,14,21)
      rect('#fed781',x+2,-32,6,16)
    }
    path('#354067','M-48 -100 Q-25 -120 -21 -142 L0 -181 L21 -142 Q24 -120 48 -100Z')
    path('#749dbd','M0 -181 L-5 -135 L-28 -103 H-46 Q-25 -121 -21 -142Z')
    path(null,'M-46 -107 Q-22 -124 -19 -143 L0 -180 L20 -143 Q22 -122 46 -107','#fff7f0',6)
    line('#253450',3,0,-187,0,-170)
    oval('#fdb950',0,-183,6)
    oval('#ffdc8a',0,-85,30,'#47263a',5)
    oval('#fff9d8',0,-85,25)
    for(let j=0;j<12;j++){
      const a=j*tau/12
      line('#4c2942',j%3===0?4:2,cos(a)*21,-85+sin(a)*21,cos(a)*24,-85+sin(a)*24)
    }
    line('#34283e',4,-14,-95,0,-85,14,-100)
    oval('#cb523a',0,-85,4)
  }
  function adobe(){
    rect('#a4413d',-53,-59,106,60)
    rect(gradient(-62,0,'#fcab5d','#df6743'),-51,-62,72,64)
    rect('#ffd78b',-56,-67,113,8)
    rect('#a3453d',-16,-85,56,20)
    rect('#fbaa60',-16,-87,38,20)
    rect('#ffde91',-19,-90,62,6)
    for(const x of [-43,-22,1,31]){
      oval('#6b3043',x+5,-39,7)
      rect('#6b3043',x-2,-40,14,17)
      rect('#ffc269',x+1,-40,5,14)
    }
    for(let j=0;j<7;j++)rect('#6b3043',-49+j*16,-62,5,8)
    rect('#713241',-46,-17,57,17)
    for(let j=0;j<7;j++){
      const x=-54+j*10,col=j%2?'#ffe6a1':'#c63231'
      shape(col,x+7,-26,x+16,-26,x+10,-11,x,-11)
      oval(col,x+5,-11,5,4)
    }
  }
  function mill(){
    shape('#9b3f40',-41,0,-32,-102,28,-102,46,0)
    shape('#ffe29c',-41,0,-32,-102,7,-102,15,0)
    shape('#df8147',-34,-85,-32,-102,28,-102,31,-79,-19,-93)
    path('#973038','M-39 -94 Q-31 -122 0 -133 Q31 -118 39 -94Z')
    rect('#6e2c3e',-40,-98,80,7)
    oval('#612b3a',-10,-24,9)
    rect('#612b3a',-19,-25,18,25)
    for(let i=0;i<4;i++){
      c.save();c.translate(0,-95);c.rotate(i*tau/4-.51)
      line('#85323a',6,0,0,0,-99)
      path('#ffebb6','M0 -94 L25 -94 Q28 -65 9 -23 L0 -20Z','#933834',3)
      shape('#c34034',1,-93,24,-93,24,-78,1,-78)
      line('#d48045',2,0,-56,19,-56)
      c.restore()
    }
    oval('#692236',0,-95,12)
    oval('#ffb844',0,-95,6)
  }
  function palm(){
    path('#592741','M-9 0 Q15 -51 -1 -95 Q24 -57 4 1Z')
    for(let j=0;j<7;j++){
      c.save();c.translate(0,-87);c.rotate(j*.77-.7)
      path('#513247','M0 0 Q44 -41 66 4 Q44 -7 37 -2 L34 -11 L31 -4 L25 -9 L26 -3Z')
      path(null,'M1 0 Q29 -26 57 -6','#b2654d',2)
      c.restore()
    }
    oval('#d86639',0,-78,5,8)
  }
  // Slabs and the bowed glazed platform roof have very different silhouettes.
  function towerBlock(){
    rect('#26174b',-55,-81,109,84)
    rect('#422571',-48,-119,78,119)
    rect('#211942',-39,-132,36,19)
    rect('#94ecff',-31,-146,2,16)
    rect('#ff5995',-50,-122,82,5)
    rect('#261542',5,-116,25,115)
    for(const x of [-42,-27,-12,10,39])for(let i=0;i<4;i++){
      if(x===39&&i<2)continue
      rect(x===10?'#f780a9':'#72dbe8',x,-107+19*i,9,9)
    }
    rect('#201339',-54,-45,75,10)
    rect('#fa56ab',-54,-43,75,5)
    rect('#60e6e6',-57,-33,93,5)
    rect('#9559a6',-37,-21,21,21)
    rect('#fa95b8',-34,-19,6,19)
    rect('#412674',15,-22,14,22)
  }
  function station(){
    for(const z of [-1,1])at(0,0,1,()=>{
      line('#24194d',12,170,-62,145,4)
      line('#66aaff',4,163,-60,138,2)
      line('#ff72aa',5,182,-62,151,1)
    },z===-1)
    path('#241f52','M-226 -57 Q-77 -237 230 -87 L159 -56Z')
    path('#5753a1','M-208 -62 Q-72 -216 205 -86 L78 -75Z')
    path(null,'M-226 -57 Q-77 -237 230 -87','#39ecff',8)
    path(null,'M-183 -58 Q-68 -191 187 -72','#fc67b4',6)
    for(let j=0;j<12;j++){
      const s=(j+1)/13,x=-226+298*s+158*s*s,y=-57-360*s+330*s*s
      line('#a4e2ff',3,x,y,x*.82+10,-57-25*s)
    }
    path('#2e1956','M-301 -60 L247 -96 L247 -72 L-301 -45Z')
    line('#64dcff',6,-301,-59,247,-96)
    if(!quest){
      path('#ff6fa9','M-162 -54 L92 -71 Q130 -71 148 -39 L-164 -22Z')
      for(let j=0;j<9;j++)rect('#1c2357',-150+29*j,-46-j*1.9,24,15)
      line('#ffecab',3,-157,-26,140,-44)
      glow(126,-45,31,'#ffc19ab8')
    }
  }
  function street(){
    const h=horizon,large=duel||quest
    const house=ink?shop:ice?chalet:sand?adobe:towerBlock
    const n=large?(duel?10:13):17,step=W/n
    // A continuous row of receding shopfronts, wrapping on the long quest tile.
    for(let j=0;j<n;j++){
      const x=j*step
      // Open the street into a visible valley. Clusters of houses recede along
      // its two banks instead of filling the entire skyline with repeated roofs.
      const space=abs(x-sun)
      if(space<(large?150:114)&&!neon){
        if(ice&&space>56)localTile(x,h,h*(.002+.001*sin(j)),fir)
        if(sand&&space>88)localTile(x,h,h*.0026,palm)
        continue
      }
      const s=step/104*(.95+.15*sin(j*1.9))
      const dz=(neon?.49:.35)+.115*sin(j*2)+.085*cos(j*.8)
      localTile(x,h,s,()=>{c.scale(1,h*dz/(s*(neon?142:101)));house()})
    }
    rect(gradient(h*.4,h,neon?'#6931ad00':'#ffe6c700',neon?'#7256b784':'#ffe6c75c'),0,h*.4,W,h*.6)
    const z=h/208
    if(!neon){
      const width=large?152:103
      at(sun,h,1,()=>{
        c.scale(width/113,h/205)
        if(ink){
          path('#f9e2a5ae','M-135 0 Q-85 -17 -31 -14 L29 -30 Q69 -36 80 -31 L18 -15 L75 -12 L-20 0Z')
          for(const j of [-1,0,1])at(j*30,-102+sin(j*2)*9,.84,()=>{
            path(null,'M-11 -4 Q-3 -3 0 3 Q1 -3 12 -6','#374f52',3)
          })
        }else if(ice){
          path('#fff6de','M-138 0 Q-106 -36 -19 -20 Q31 -36 137 -20 V0Z')
          path('#acd6ec','M-88 0 Q-36 -19 76 -28 Q14 -15 31 0Z')
        }else{
          path('#dc8356','M-123 -40 Q-97 -66 12 -33 T136 -21 V0 H-126Z')
          path('#ffcb72','M-129 0 Q-37 -26 25 -24 Q99 -54 136 -53 Q53 -16 20 0Z')
        }
      })
    }
    if(ink){
      localTile(second,h,z*1.52,shop)
      localTile(second+z*103,h,z,shop)
      localTile(key-115*z,h,z*1.24,shop)
      localTile(key+146*z,h,z*.99,shop)
      at(key,h*.285,z*(quest?1.07:1.35),()=>{
        c.rotate(.10)
        path(null,'M-187 -96 Q-86 -20 2 -39 T196 -106','#683f37',1.5)
        line('#683f37',1.6,-25,-38,-28,-22)
        carp()
      })
    }else if(ice){
      for(const j of [-1,1]){
        localTile(key+j*83*z,h,z*(j<0?.76:1.17),chalet)
        localTile(key+j*130*z,h,z*.83,fir)
        localTile(second+j*47*z,h,z*(j<0?1.39:.81),fir)
      }
      localTile(second,h,z*1.2,chalet)
      localTile(key,h,z,tower)
    }else if(sand){
      localTile(second,h,z*1.26,adobe)
      localTile(second-46*z,h,z*1.46,palm)
      localTile(second+61*z,h,z*.9,palm)
      localTile(key+82*z,h,z*1.1,adobe)
      localTile(key,h,z,mill)
    }else{
      localTile(second,h,z*1.32,towerBlock)
      localTile(second+62*z,h,z*.93,towerBlock)
      localTile(key,h,z*1.14,station)
    }
    if(quest){
      // Foreground movement and pickups need a quiet backing at sprite height.
      rect(gradient(95,317,neon?'#8559a200':'#e9ddcb00',neon?'#ac76b34a':'#e9ddcb67',
        neon?'#b591dbd1':sand?'#ffcc80cf':ice?'#def3ffcc':'#c7ded3c9'),0,95,W,222)
      const mist=neon?'#9475b7':ice?'#d0ebfc':ink?'#cdd7b6':'#fbbd72'
      rect(gradient(299,332,mist+'00',mist),0,299,W,55)
    }
    if(duel){
      rect(gradient(65,225,'#25315c00','#1b2b506d'),0,65,W,160)
      // Cable cars in this scene remain live, but their wire was in the old sky.
      if(ice)line('#303250',2,-45,9,997,179)
    }
    if(cat){
      rect(gradient(0,h,'#1014381e','#12193758','#0c0e32ba'),0,0,W,bottom)
      glow(sun,h*.25,h*.36,'#fff6a773')
      if(!neon){
        for(const x of [key,second]){
          glow(x,h*.61,h*.25,ice?'#ffda8663':'#ffba563d')
        }
      }
    }
  }
  // The near stand looks across the field from the western end. It stops
  // above the actual spectators, flags, net and field painted by the engine.
  function stand(){
    at(0,bottom,bottom/140,()=>{
      if(ink){
        rect('#543132',-6,-58,161,67)
        rect('#b54b33',10,-71,11,76)
        rect('#b54b33',131,-54,10,56)
        path('#1b434a','M-8 -129 Q85 -35 220 -79 Q202 -46 159 -40 H-8Z')
        path('#2a5b5e','M-8 -133 Q88 -34 230 -83 L222 -75 Q81 -21 -8 -100Z')
        path(null,'M-12 -115 Q92 -19 215 -67','#debb74',3)
        line('#dd984a',5,-2,-44,159,-44)
        for(const x of [38,85,174])lamp(x,-26,1.32)
      }else if(ice){
        path('#344667','M-1 -43 L156 -80 L193 -73 L144 -49 L119 -2 H100 L110 -48 L-3 -13Z')
        path('#e9f9ff','M-8 -43 Q39 -63 87 -64 Q130 -85 172 -80 L193 -73 L-8 -30Z')
        line('#944149',7,2,-7,92,-52,141,-64)
        for(const x of [20,50,80,110,140]){
          rect('#344667',x,-33-x*.24,22,12)
          rect('#ffe597',x+3,-30-x*.24,16,6)
          glow(x+7,-25-x*.24,20,'#ffbd4c73')
        }
        at(12,-2,1.27,fir)
      }else if(sand){
        for(const x of [29,174])line('#643148',4,x,-115,x,4)
        path('#f49c4c','M-6 -47 Q9 -64 28 -105 Q102 -38 174 -90 Q183 -55 227 -39 Q117 -21 -6 -47Z')
        path('#ffe792','M29 -105 Q94 -40 177 -92 L155 -45 Q82 -26 29 -105Z')
        path('#b53535','M29 -115 L82 -106 L29 -95Z M174 -114 L214 -107 L174 -99Z')
        path('#a44838','M-6 -47 Q127 -27 227 -39 Q136 -2 -6 -47Z')
      }else{
        path('#271845','M-3 -116 L226 -64 L183 -44 L54 -39 L47 0 H-3Z')
        path('#5945a2','M-3 -112 L219 -65 L141 -61 L-3 -84Z')
        line('#f857ad',5,-3,-109,226,-64,182,-44)
        line('#6dfff7',4,-2,-77,184,-52)
        for(let j=0;j<8;j++){
          const x=10+j*18,y=-63+2*j
          rect('#d3fff4',x,y,13,7)
          glow(x+3,y+4,23,'#6dd0ff94')
        }
      }
    })
  }
  function nearby(){
    // Two storefronts facing each other across the street (outside the board).
    rect(gradient(horizon,bottom,ground,'#151d36'),0,horizon-1,W,bottom)
    for(const flip of [false,true])at(flip?W:0,0,1,()=>{
      const base=flip?16:0
      if(ink){
        at(-10,257+base,2.06,shop)
        at(24,435+base,2.12,shop)
        path(null,'M-5 53 Q25 75 103 2','#432536',3)
        lamp(37,87,1.63);lamp(68,75,1.03);lamp(7,298,1.28)
      }else if(ice){
        at(-19,261+base,1.68,chalet)
        at(17,426,1.96,chalet)
        at(36,227+base,1.31,fir)
        at(-5,446,1.53,fir)
        path('#d6f6ff','M-6 431 Q32 410 81 430 V457 H-6Z')
      }else if(sand){
        at(-17,229+base,1.68,adobe)
        at(38,348,1.79,adobe)
        at(12,433,1.77,adobe)
        at(29,170+base,1.21,palm)
        path('#773143','M-17 406 Q-37 373 -6 347 H14 Q45 378 22 406Z')
        rect('#ed9952',-8,342,26,8)
        line('#e3673d',7,-5,370,26,370)
      }else{
        at(-3,217+base,1.32,towerBlock)
        at(45,366+base,1.35,towerBlock)
        at(-11,440,1.42,towerBlock)
        rect('#151e53',15,96,38,110)
        path(null,'M16 95 H53 V206 H16Z','#fe4896',4)
        oval('#89fff7',34,119,10,10,'#37274b',2)
        rect('#eb9af0',24,139,20,5);rect('#ef8cf2',24,152,20,5)
        oval(null,34,180,10,10,'#89fff7',4)
        glow(28,149,88,'#f343b955')
      }
    },flip)
  }
  function paint(ctx){
    c=ctx;c.save()
    try{
      c.lineJoin='round';c.lineCap='round'
      distance();street()
      if(sport&&pattern!=='pulse')stand()
      if(desk||board){
        nearby()
        rect(gradient(95,456,'#15223800','#18233d41','#1721347d'),0,95,W,370)
      }
      // Feather the join to the existing foreground instead of clipping trees
      // or leaving a horizontal seam at the foot of the street.
      const feather=cat?19:quest?27:duel?32:sport?(pattern==='pulse'?40:11):desk?31:57
      c.globalCompositeOperation='destination-out'
      rect(gradient(bottom-feather,bottom,'#00000000','#000000ff'),0,bottom-feather,W,feather)
      if(board){
        const cut=new Path2D()
        cut.roundRect(92,87,776,397,20)
        c.fillStyle='#000';c.fill(cut)
        for(const x of [78,864])for(let j=0;j<5;j++)c.clearRect(x,109+73*j,18,49)
      }
      if(desk){
        // Preserve the two plants whose leaves cross the table edge. Their
        // silhouettes are stored in the same cache as the whole display case.
        for(const flip of [false,true])at(flip?929:30,365,1,()=>{
          for(let i=0;i<12;i++){
            const a=.7+.16*i
            oval('#000',cos(a)*54,-19-sin(a)*81,44.5,10.5,null,0,-a)
          }
          path('#000','M-41 -36 H32 V-14 L23 31 H-35Z','#000',1)
        },flip)
        // The display tray widens towards the bottom, including two rounded shoulders.
        path('#000','M111 107 H849 Q863 107 867 121 L922 435 H38 L93 121 Q97 107 111 107Z')
      }
    }finally{c.restore();c=null}
  }
  let sheet
  const canPaint=()=>typeof OffscreenCanvas==='function'&&typeof Path2D==='function'&&
    (!board||typeof Path2D.prototype.roundRect==='function')
  function place(ctx,x=0){
    if(!sheet){
      if(!canPaint())return false
      const bg=new OffscreenCanvas(W,bottom)
      const g=bg.getContext('2d',(quest||duel)?{willReadFrequently:true}:undefined)
      if(!g)return false
      paint(g)
      sheet=bg
    }
    ctx.drawImage(sheet,x,0)
    return true
  }
  function draw(ctx,snapshot,time=0){
    if(boundScene)return drawScene(ctx,boundScene,time)
    if(!canPaint())return false
    ctx.save()
    try{
      ctx.globalCompositeOperation='destination-over'
      return place(ctx)
    }finally{ctx.restore()}
  }
  // Only the known first background blit is eligible, plus the matching
  // wraparound tile for quest. Anything else passes through unmodified.
  let native,view,waiting=false,applied=false,previous,offset
  function drawScene(ctx,scene,time=0){
    if(!canPaint()||typeof Proxy!=='function'){scene.draw(ctx);return false}
    if(ctx!==native){
      native=ctx
      const pass={
        drawImage(image,...args){
          ctx.drawImage(image,...args)
          if(!waiting)return
          waiting=false
          const [x,y]=args
          if(args.length!==2||y!==0||image.width!==W||image.height!==H)return
          if(previous){
            if(image!==previous||x!==offset+W)return
          }else if(quest?(!Number.isInteger(x)||x>0||x< -W):x!==0)return
          applied=place(ctx,x)
          if(quest&&!previous&&applied&&x+W<960){
            previous=image;offset=x;waiting=true
          }
        }
      }
      view=new Proxy(pass,{
        get(obj,key){
          if(Object.hasOwn(obj,key))return obj[key]
          const value=ctx[key]
          return typeof value==='function'?(obj[key]=value.bind(ctx)):value
        },
        set(obj,key,value){ctx[key]=value;return true}
      })
    }
    waiting=true;applied=false
    try{scene.draw(view);return applied}finally{waiting=false;previous=null}
  }
  return {summary,draw,drawScene}
}

return worldLayer
})()

const horizon=(()=>{
// Insert one illustrated shore at the engine's cached sky draw. All actors,
// prompts, weather, interactive objects, ground and HUD paint after it.
function worldLayer(config,boundScene=null){
  const {engine,world,pattern='sweep',target=5}=config||{}
  const story=engine==='story',quest=engine==='quest',walk=engine==='traverse'
  const ink=world==='ink',ice=world==='alpine',sand=world==='dusk',night=world==='neon'
  if(!(story||quest||walk)||!(ink||ice||sand||night)||
    !['sweep','switch','pulse'].includes(pattern)||![3,5,7].includes(target))return null
  const summary=ink?'涧上茶阁 · 飞檐与双瀑':ice?'雪顶观星台 · 铜穹与冰谷':
    sand?'风帆磨坊 · 岩拱与绿洲':'鲸游星港 · 云鲸与灯塔'
  const W=story?960:quest?1540:1180,H=story?340:quest?415:284
  const bottom=story?328:quest?351:187
  const h=story?230:quest?295:163
  const cycle=quest?770:W,n=quest?2:1
  const {PI,cos,sin}=Math
  const motion=config.reducedMotion!==true
  let g,bg
  const pal=(a,b,c,d)=>ink?a:ice?b:sand?c:d
  function at(x,y,s,draw,r=0,sy=s){
    g.save()
    g.translate(x,y);g.rotate(r);g.scale(s,sy)
    draw()
    g.restore()
  }
  function gradient(x,y,X,Y,...colors){
    const a=g.createLinearGradient(x,y,X,Y)
    colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v))
    return a
  }
  const sky=(y,b,...v)=>gradient(0,y,0,b,...v)
  function halo(x,y,r,col){
    const a=g.createRadialGradient(x,y,0,x,y,r)
    a.addColorStop(0,col);a.addColorStop(1,col.slice(0,7)+'00')
    rect(a,x-r,y-r,2*r,2*r)
  }
  function rect(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function oval(c,x,y,w,b=w,a=0){
    g.beginPath();g.ellipse(x,y,w,b,a,0,2*PI);g.fillStyle=c;g.fill()
  }
  function line(c,w,x,y,...v){
    g.beginPath();g.moveTo(x,y)
    for(let i=0;i<v.length;i+=2)g.lineTo(v[i],v[i+1])
    g.strokeStyle=c;g.lineWidth=w;g.stroke()
  }
  function form(c,d){g.fillStyle=c;g.fill(new Path2D(d))}
  function poly(c,x,y,...v){
    g.beginPath();g.moveTo(x,y)
    for(let i=0;i<v.length;i+=2)g.lineTo(v[i],v[i+1])
    g.closePath();g.fillStyle=c;g.fill()
  }
  function rounded(c,x,y,w,b,r){g.beginPath();g.roundRect(x,y,w,b,r);g.fillStyle=c;g.fill()}

  // Horizons repeat in world coordinates on the long scrolling scene.
  // The original mountain trail retains its entire sky and near terrain.
  function light(){
    const colors=pal(['#629a9a','#d6dcbc','#ffedbe','#d7ddbb'],
      ['#305495','#70c2ee','#ffefcb','#dee9f2'],['#863060','#e56747','#ffd486','#ffe4a3'],
      ['#111337','#40205e','#a64591','#fc978d'])
    rect(sky(0,h,...colors),0,0,W,bottom)
    for(let j=-1;j<=n;j++){
      const q=cycle*j,x=q+cycle*pal(.618,.36,.50,.68),y=h*pal(.24,.16,.40,.28)
      if(quest&&j%2)continue
      const rad=pal(37,25,73,53)*(quest?1.16:1)
      halo(x,y,rad*2.7,pal('#ffe2b697','#fffed9da','#ffce5fef','#787ff6ba'))
      oval(pal(sky(y-rad,y+rad,'#dc4832','#fe9761'),'#fffddb',
        sky(y-rad,y+rad,'#fff5be','#ffa555'),sky(y-rad,y+rad,'#90f2f5','#7470d8')),x,y,rad)
      if(night){
        oval('#40205e',x-18,y-10,rad*.90)
        at(x,y,1,()=>{
          form('#d0fafe','M-85 0 Q-88 -12 -40 -13 Q-70 -10 -74 -3 Q-65 12 41 8 Q81 6 84 -3 Q82 15 0 14 Q-78 13 -85 0Z')
        },-.29)
      }
      if(!night){
        for(const [a,b,l] of [[.21,.09,102],[.69,.28,128],[.14,.47,189],[.42,.20,76],[.93,.16,97]]){
          at(q+cycle*a,h*b,l/100,()=>{
            form(sand?'#ffe2a76e':'#ffffe77a','M-120 0 Q-46 -4 -18 -3 Q7 -12 25 -5 L100 -3 Q73 0 32 1 L46 2 Q-14 4 -120 0Z')
          },ice?-.092:-.015)
        }
      }
    }
  }
  function pine(x,y,z){
    at(x,y,z,()=>{
      form('#385050','M-4 1 Q2 -19 -14 -34 L-22 -44 L-16 -46 L-6 -34 L4 -51 L7 -46 L-3 -28 L3 -22 L15 -38 L18 -36 L6 -17 L6 2Z')
      for(const [a,b,r] of [[-21,-44,19],[9,-53,20],[22,-39,12],[-5,-35,12]]){
        oval('#20444c',a,b,r,r*.38)
        oval('#326461',a+3,b-3,r*.87,r*.34)
        oval('#8aa567',a+6,b-5,r*.65,r*.22)
      }
    })
  }
  function fir(x,y,z){
    at(x,y,z,()=>{
      poly('#365178',-3,0,-5,-30,3,-30,3,0)
      for(let i=0;i<3;i++){
        const b=-5-i*16,r=20-i*4
        poly('#375c86',-r,b,0,b-37,r,b,3,b-5,6,b,-9,b-4)
        poly('#dff9ff',-r-2,b-3,0,b-36,4,b-23,0,b-16,6,b-18,0,b-7,-7,b-9)
        poly('#97b9dd',1,b-33,r,b-5,4,b-9,1,b-14,5,b-18)
      }
    })
  }
  function palm(x,y,z){
    at(x,y,z,()=>{
      form('#623447','M-5 1 Q5 -32 -9 -63 L-5 -68 Q9 -35 5 1Z')
      for(const a of [-.8,-.22,.43,1.21,2.16,2.87,3.55]){
        at(-6,-63,1,()=>{
          form('#663349','M0 1 Q14 -20 37 -2 Q24 -8 23 -4 L17 -9 L19 -5 L10 -7Z')
          form('#d66944','M0 0 Q14 -20 37 -2 Q15 -15 0 0Z')
        },a)
      }
    })
  }
  function ridge(x,y,s,c){
    at(x,y,s,()=>{
      form(c,'M-82 18 Q-48 -5 -38 -87 Q-24 -146 -8 -138 Q11 -176 30 -81 Q30 -41 83 22Z')
      form('#efdfae47','M-9 -136 Q-15 -93 7 -84 L3 -51 L34 -24 L54 -5 Q30 -56 28 -95 Q10 -168 -9 -136Z')
    })
  }
  function peak(x,y,z){
    at(x,y,z,()=>{
      poly('#7596c4',-137,6,-94,-52,-68,-66,-14,-145,0,-172,37,-116,58,-101,97,-40,144,6)
      poly('#325784',0,-172,37,-116,58,-101,97,-40,121,-18,33,-43,-13,-84,9,-126)
      poly('#fffbec',-110,-32,-68,-66,-14,-145,0,-172,4,-131,-14,-115,-12,-102,-39,-80,-29,-106,-49,-76,-55,-83)
      poly('#b1ddfb',0,-172,38,-114,56,-102,80,-62,53,-85,49,-81,36,-104,30,-98,15,-136,8,-124)
    })
  }
  function distance(){
    for(let j=-1;j<=n;j++){
      const x=cycle*j
      if(ink){
        for(const [u,s] of [[0,1.37],[.12,1.06],[.42,.72],[.52,.61],[.79,1.28],[.86,.87],[.94,1.13]])
          ridge(x+u*cycle,h-39,s*(quest?1.3:1),'#669999')
      }else if(ice){
        for(const [u,z] of [[-.05,1.36],[.13,1.03],[.33,.75],[.54,1.23],[.77,1.09],[.88,1.38]])
          peak(x+cycle*u,h,z*(quest?1.21:.92))
      }else if(sand){
        for(const [a,b] of [[0,.37],[.2,.54],[.36,.31],[.54,.21],[.61,.33],[.79,.68],[.88,.63]]){
          const u=x+a*cycle,y=h-h*b
          poly('#bd5956',u-85,h,u-49,y+48,u-42,y+48,u-38,y,u+19,y,u+38,y+52,u+57,y+62,u+86,h)
          poly('#ffad63',u-37,y,u+17,y,u+23,y+21,u-36,y+17)
        }
      }else{
        for(let i=0;i<11;i++){
          const u=x+i*cycle/11,y=h*(.46+.18*cos(3.8*i))
          rect('#522367',u-8,y,73,h-y)
          rect('#673486',u+5,y-13,44,14)
          rect('#f69bd179',u+7,y-13,22,2)
          for(let k=0;k<6;k++)rect('#ea86bc8a',u+18,y+13*k,22,3)
        }
      }
    }
    rect(sky(h*.35,h,pal('#ffeab900','#e7fbff00','#ffc96c00','#703f9800'),
      pal('#fff0cdd1','#e2f8ffd9','#ffb965ec','#f987b2d4')),0,0,W,h)
  }

  // Low shoreline is separate from the masonry, so the foreground river
  // sends a reflection under the letter boat, not through the courier.
  function shore(){
    const sea=pal(['#9bb29a','#467d7b','#315761'],['#edf8ec','#78bddd','#438ab4'],
      ['#ffe1a3','#ea7740','#a73a48'],['#995188','#47225d','#211939'])
    rect(sky(h,bottom,...sea),0,h,W,bottom-h)
    for(let j=-1;j<=n;j++){
      const x=j*cycle
      if(ink){
        for(const [a,b,z] of [[0,0,1.1],[.11,0,.67],[.78,0,.78],[.91,0,1.03]]){
          const px=x+a*cycle
          ridge(px,h+b-22,z,'#3a6969');pine(px-12,h-135*z,.43)
        }
        at(x+cycle*.568,h,quest?1.12:1,()=>{
          form('#366963','M-149 0 L-120 -7 Q9 -104 125 -5 L161 -2 V4 H91 Q-3 -75 -94 3Z')
          form('#a8ae7e','M-150 -5 L-120 -11 Q10 -109 128 -7 L160 -4 L156 0 L122 -3 Q-2 -101 -120 -5Z')
          for(let k=-5;k<=5;k++){
            const u=k*22,b=-58+.0036*u*u
            rect('#47595a',u,b-10,4,15)
            oval('#d58248',u+2,b-11,4)
          }
        })
      }else if(ice){
        for(let i=0;i<9;i++)fir(x+i*cycle/9,h-2,.5+.22*sin(1.85*i))
        for(let i=0;i<6;i++){
          const u=x+i*cycle/6
          at(u,h,cycle/6/125,()=>{
            form('#466492','M0 -59 H130 V0 H115 C115 -62 16 -62 16 0 H0Z')
            rect('#97bbdc',-1,-61,130,8)
            rect('#f2ffff',-1,-63,130,6)
            poly('#364971',0,-51,23,-51,10,-23,10,0,0,0)
          })
        }
        for(let v=0;v<7;v++){
          const u=x+v*cycle/7
          poly('#c9eefc',u-56,h+4,u-6,h-8,u+37,h+1,u+4,h+11)
          poly('#f2fbff',u-56,h+4,u-6,h-13,u+37,h+1,u+10,h-4)
        }
      }else if(sand){
        at(x,h,cycle/770,()=>{
          form('#ca6041','M-30 0 Q116 -34 250 -20 Q379 -5 592 -66 L815 -4 V3 H-30Z')
          form('#ffae58','M-23 0 Q158 -63 250 -22 Q400 5 590 -69 Q542 -27 405 -15 Q286 -2 242 -15 Q112 -45 -23 0Z')
        },0,1)
        for(let i=0;i<10;i++){
          const u=x+i*cycle/10,front=i%3===2
          const y=h-(front?41:27)-8*sin(4*i)
          rect('#b45742',u,y,81,h-y);rect('#eb9054',u+5,y,49,h-y)
          rect('#ffe097',u+5,y-3,52,5)
          rounded('#763951',u+14,y+8,16,h-y-8,7)
          if(front){
            oval('#366976',u+28,y-4,26,23,0)
            rect('#e89451',u,y,65,h-y)
            rect('#ffe095',u-2,y-2,69,6)
            for(let m=0;m<3;m++)rounded('#943d43',u+9+17*m,y+13,10,21,5)
            palm(u+65,h,.96)
          }
        }
      }else{
        for(let i=0;i<8;i++){
          const a=x+i*cycle/8,y=h-55+28*sin(i*2.6)
          rect('#252453',a-7,y,121,h-y)
          rect('#3b2863',a+10,y-21,60,h-y+21)
          rect('#ff6fa1',a+11,y-20,6,26)
          for(let v=0;v<3;v++)rect('#73b0fc',a+30,y-9+v*9,33,4)
        }
        at(x+cycle*.63,h,quest?1.14:.91,()=>{
          form('#332154','M-148 -62 L-31 -90 L-16 -154 L-2 -179 L13 -158 L27 -94 L191 -7 H163 L23 -70 L12 0 H-18 L-33 -70 L-150 -51Z')
          form('#3e4082','M-16 -148 L-3 -176 L-6 0 H-30Z')
          for(let i=0;i<3;i++){
            oval('#241947',0,-132+i*14,51-i*8,15)
            oval(i===1?'#ff93bd':'#89f2ff',0,-138+i*14,49-i*8,9)
            oval('#46296a',0,-140+i*14,41-i*8,7)
          }
          rect('#f58dcc',0,-181,2,40)
          halo(0,-180,18,'#ff659acf')
        })
      }
      // The story monorail and cable cars belong to the engine.
      if(night&&story){
        for(let i=0;i<8;i++)rect('#1c173d',x+120*i,214,13,22)
        rect('#2d1644',x,211,cycle,8);rect('#79f3f5',x,212,cycle,3)
      }
        const shine=pal('#ffedc7a3','#ffffd9e8','#ffe2adcf','#ff93c88c')
      for(let i=0;i<6;i++){
        const u=x+cycle*pal(.61,.36,.52,.67)+sin(i*1.34)*23
        oval(shine,u,h+5+i*9,48+cos(4*i)*19,1.9)
        if(night)oval('#86eaff79',u-293,h+3+i*9,29,2)
      }
    }
  }
  function foothill(){
    if(ink){
      form('#43756b','M-236 6 Q-169 -25 -125 -73 L-92 -71 L-85 -107 L-48 -104 L-22 -86 L21 -92 Q56 -101 83 -62 Q121 -53 200 6Z')
      form('#92a877','M-193 -16 Q-131 -63 -92 -68 L-69 -52 L9 -25 L-81 -38Z')
      for(let i=0;i<4;i++)pine(-145+i*46,-53+sin(i)*15,.79)
    }else if(ice){
      form('#476b9a','M-280 0 L-206 -21 L-146 -85 L-116 -67 L-61 -89 L48 -89 L107 -53 L160 -64 L221 -9 L280 6Z')
      poly('#acdaef',-260,0,-144,-83,-126,-54,-98,-39,-109,-37,-89,-9,-145,-39,-177,-31)
      form('#ecf7fa','M-217 -23 Q-162 -86 -147 -90 L-121 -63 L-78 -73 L-94 -61 L-78 -45 L-132 -50 L-141 -71 Q-161 -55 -217 -23Z M34 -84 Q95 -78 109 -52 L160 -68 L199 -34 L157 -53 L131 -34 L120 -51 L96 -33Z')
      for(let i=0;i<13;i++)fir(-180+i*30,-18+sin(i*3.6)*12,.52+sin(i*4.7)*.26)
    }else if(sand){
      form('#b95443','M-230 0 Q-149 -66 -84 -41 Q-40 -61 104 -25 Q172 -11 201 -20 L300 0Z')
      form('#ffae52','M-172 -28 Q-106 -31 -63 -49 Q-10 -82 113 -21 Q7 -54 -38 -28Z')
    }else{
      form('#382154','M-290 -6 L-122 -58 H91 L247 -17 V-9 L98 -35 L64 0 H-155 V-24 L-312 0Z')
      form('#ea7bae','M-281 -8 L-122 -58 H91 L247 -17 L247 -14 L88 -53 H-120Z')
    }
  }
  function neighbourhood(){
    for(let j=-1;j<=n;j++){
      const u=cycle*j
      if(ink){
        // Tiny white boathouses give the temple a scale reference.
        for(const [a,k] of [[.04,.94],[.09,.85],[.14,.72],[.84,.77],[.91,.97],[.97,.69]]){
          at(u+a*cycle,h-1,k,()=>{
            rect('#183a42',-29,-34,54,35)
            rect('#f4dbaa',-24,-34,41,28)
            for(const x of [-21,-9,3])rect('#7d4841',x,-27,9,18)
            form('#273e45','M-37 -46 Q-22 -39 -9 -56 L21 -53 L38 -36 L-28 -35Z')
            form('#6b8c85','M-29 -43 Q-21 -42 -8 -55 L21 -52 L27 -46Z')
            oval('#ff7732',25,-22,5,8)
          })
        }
      }else if(ice){
        for(const a of [.015,.095,.16,.9]){
          at(u+a*cycle,h-8,.81+sin(5*a)*.13,()=>{
            rect('#9b3a36',-37,-33,68,33)
            poly('#d86339',-29,-36,-4,-63,23,-39,23,0,-29,0)
            rect('#582e48',-13,-20,14,21)
            for(const d of [-1,1])rect('#ffdb73',d*22-5,-26,11,13)
            poly('#43608a',-50,-32,-7,-77,44,-29,28,-22,-7,-59,-38,-24)
            form('#fffcf4','M-53 -29 Q-13 -81 -7 -81 Q2 -81 47 -29 L18 -39 L15 -52 L1 -55 L-7 -68 L-27 -43Z')
          })
        }
      }else if(night){
        for(const [a,y,scale] of [[.13,.28,.64],[.88,.18,.79],[.03,.36,.86]]){
          at(u+a*cycle,h*y,scale,()=>{
            const foot=h*(1-y)/scale
            poly('#2d235e',-39,foot,-28,9,0,-30,21,6,36,foot)
            rect('#513373',-27,92,14,foot-92)
            if(foot>176)rect('#b95cbb',-13,128,4,41)
            poly('#53347a',-24,103,-28,10,0,-30,-6,foot)
            rect('#ff8baa',-14,6,4,89)
            for(let i=0;i<6;i++)rect('#81eae6',4,26+i*13,14,5)
            oval('#29163c',0,22,45,11)
            oval('#eb79be',0,17,45,10)
            oval('#4f387b',0,14,42,9)
            halo(0,-28,24,'#f25886ba')
          })
        }
      }
    }
  }
  // Site coordinates are local to the architectural anchor, water at y=0.
  function cliff(){
    form('#244e55','M-178 0 L-130 -22 L-117 -41 L-77 -48 L-66 -76 L-44 -74 L-42 -99 L34 -107 L67 -88 L59 -65 L99 -51 L95 -23 L146 0Z')
    form('#4e8270','M-63 -75 L-30 -75 L-34 -46 L-59 -23 L-42 -55 L-67 -33 L-78 -33Z M-14 -98 L56 -85 L60 -73 L-32 -68Z M-28 -56 L63 -66 L92 -48 L43 -26 L51 -46Z')
    for(const [x,y,z] of [[-98,-39,.6],[-52,-62,.9],[62,-73,.93],[83,-46,.65],[-112,-17,.68]])pine(x,y,z)
    for(const [x,y,w] of [[33,-74,18],[56,-70,11],[-43,-35,12]]){
      poly(sky(y,0,'#fff9cc','#a4dbd5','#6acace'),x,y,x+w,y,x+w+10,0,x-4,0)
      poly('#fbffdbcc',x+4,y,x+10,y,x+3,-14)
      oval('#edf7cf',x+w*.5,0,w+6,3)
    }
    for(const [x,y,w] of [[-39,-96,92],[-65,-80,84],[-74,-47,75],[18,-71,65],[-120,-22,77]]){
      oval('#7e9b55',x+w*.5,y,w*.6,7)
      oval('#d7c665',x+w*.45,y-2,w*.54,3)
    }
  }
  function pavilion(){
    cliff()
    rect('#532e36',-32,-153,70,52)
    rect('#b75030',-29,-149,51,52)
    rect('#ffb45b',-20,-143,19,37)
    for(const [cy,r] of [[-97,59],[-126,50],[-153,38]]){
      at(0,cy,r/59,()=>{
        rect('#80332c',-45,-19,90,21)
        rect('#ffd781',-37,-19,72,16)
        for(const x of [-36,-24,-11,3,17,30])rect('#a1432d',x,-25,4,24)
        rect('#e18843',-47,-3,95,5)
        form('#143a42','M-65 -37 Q-34 -17 -3 -52 Q35 -18 65 -37 Q58 -17 27 -17 L-24 -17 Q-55 -18 -65 -37Z')
        form('#34655f','M-62 -35 Q-33 -16 -3 -51 L14 -24 L-38 -23Z')
        form('#febb59','M-66 -38 Q-25 -19 -3 -53 Q-32 -14 -64 -32Z M-3 -53 Q34 -19 66 -38 Q31 -13 -3 -53Z')
        for(const d of [-1,1]){
          rect('#442833',d*54,-29,2,16)
          oval('#fc5932',d*54,-14,5,7);rect('#ffd467',d*54-3,-17,6,7)
        }
      })
    }
    poly('#30534c',-6,-183,0,-208,5,-180)
    oval('#ec8939',0,-195,4)
    rect('#543f32',-53,-95,106,5)
  }
  function observatory(){
    form('#485a93','M-178 0 L-143 -24 L-100 -19 L-67 -84 L-43 -81 L-12 -117 L25 -87 L64 -88 L93 -38 L159 0Z')
    poly('#b2e1fc',-161,-8,-147,-28,-90,-31,-68,-84,-37,-90,-61,-53,-53,-59,-88,-8)
    form('#eaf8ff','M-151 -25 Q-124 -34 -104 -29 L-73 -85 L-53 -81 L-78 -57 L-83 -27 L-110 -20Z')
    for(const x of [-101,-79,87,110])fir(x,-16,.85+sin(x)*.25)
    for(let i=0;i<5;i++){
      const x=-60+27*i,y=-49-sin(i*4)*14
      poly('#67c5df',x,0,x+7,y,x+19,y-14,x+28,0)
      poly('#b1f5fc',x+7,y,x+19,y-14,x+16,-14)
    }
    rounded('#2f3558',-48,-129,96,55,11)
    rect('#c85734',-42,-129,49,51)
    rect('#ffba54',-39,-129,9,48)
    for(let i=0;i<5;i++)rounded(i<3?'#ffe787':'#ffb14b',-37+i*15,-115,8,24,4)
    oval('#332e58',0,-126,61,12)
    oval('#ffda83',0,-133,60,10)
    form(gradient(-42,-158,38,-176,'#ffab31','#ffdc7b','#ed6931','#853945'),'M-51 -132 A51 51 0 0 1 51 -132 Q0 -122 -51 -132')
    form('#413558','M-22 -128 Q-14 -193 22 -178 Q2 -171 1 -128Z')
    form('#ffffbc','M-46 -147 Q-40 -170 -6 -179 Q-31 -171 -46 -147Z')
    oval('#fff5df',-31,-156,4)
    // Fixed pivot, the moving brass tube is seated inside its opening.
    oval('#723456',-10,-148,17)
    oval('#ffe8ab',-10,-148,12)
    rect('#edfaff',-51,-87,109,9)
    poly('#f1fcff',-52,-82,-31,-82,-38,-65)
  }
  function tube(time){
    at(-10,-148,1,()=>{
      rect('#382d58',1,-10,40,22)
      poly('#364476',22,-15,78,-20,78,19,22,15)
      poly('#4d9cac',22,-13,78,-18,78,-9,22,-6)
      for(const x of [24,49,70]){
        rect('#e68c31',x,-17,6,35);rect('#ffeb9c',x,-17,6,13)
      }
      rounded('#56304d',73,-24,14,48,5)
      rect('#f2a04d',78,-23,8,45)
      oval('#97ffff',87,0,6,19)
      oval('#ffffff',88,-4,3,9)
    },-.57+.15*sin(time*.48))
  }

  function mill(){
    form('#9b3940','M-153 0 L-96 -16 L-76 -42 L-22 -49 L85 -27 L119 -5 L151 0Z')
    form('#ed8041','M-88 -31 Q-11 -78 92 -24 L23 -30 L-53 -15Z')
    for(const x of [-84,81,-69])palm(x,-19,x===-84?0.84:x===81?0.86:0.57)
    poly('#ffbb60',-48,-43,-26,-132,26,-132,43,-43)
    poly('#ba4940',-5,-127,28,-129,43,-43,9,-43)
    rounded('#803048',-17,-69,21,25,9)
    rect('#f4903d',-14,-61,8,17)
    for(let i=0;i<2;i++)rect('#9f4141',-34-i*3,-92+i*17,71+i*5,5)
    form('#703145','M-36 -123 Q-27 -150 0 -165 Q31 -144 36 -123Z')
    form('#207980','M-36 -129 Q-13 -156 1 -165 L-3 -129Z')
    rect('#e9923b',-34,-129,65,6)
    for(const x of [-42,42]){rect('#823440',x,-82,4,19);rect('#783745',x-6,-82,14,4)}
    at(0,-122,1,()=>{oval('#64324b',0,0,19);oval('#efb752',0,0,12)})
  }
  function sail(t){
    at(0,-122,1,()=>{
      for(let i=0;i<4;i++)at(0,0,1,()=>{
        poly('#803049',7,-2,86,-5,86,3,7,2)
        form(i%2?'#268391':'#f9edd0','M24 0 L82 0 Q83 15 76 26 L21 13Z')
        poly(i%2?'#97ddd6':'#ed5c35',58,0,67,0,63,23,54,21)
        form('#38244c31','M23 9 Q40 16 81 9 L76 26 L21 13Z')
        rect('#e39742',11,-3,77,3)
      },i*PI/2)
      oval('#893949',0,0,12)
      oval('#ffbf47',0,0,8)
      oval('#fff4a3',-2,-2,4)
    },-.44+t*.69)
  }
  function whale(t){
    // A single animal-shaped ferry, with a passenger cabin and a moving fluke.
    const sway=sin(t*1.5)
    at(0,0,1,()=>{
      at(71,-1,1,()=>{
        form('#19326c','M-13 7 Q14 13 32 -12 Q27 -34 46 -45 Q60 -23 42 -14 Q57 -24 77 -11 Q55 6 36 -3 Q13 27 -15 24Z')
        form('#65cfdd','M34 -8 Q37 -26 46 -44 Q30 -39 32 -13Z M37 -8 Q54 -24 77 -11 Q58 -16 37 -8Z')
      },sway*.24)
      form(sky(-55,47,'#51d2f3','#2864a9','#252761'),'M-110 2 C-107 -59 -4 -71 52 -17 Q71 4 92 0 L96 13 Q54 53 -25 54 Q-117 50 -110 2')
      form('#9cdef1','M-110 4 C-86 23 -11 41 69 23 Q23 63 -49 52 Q-105 48 -110 4Z')
      form('#e6fcfd','M-109 7 Q-76 32 -12 35 Q12 41 56 29 Q-30 58 -96 29Z')
      form('#9df8fc','M-100 -21 Q-61 -80 26 -35 Q-58 -65 -100 -21Z')
      for(const x of [-91,-79,-66])oval('#228bb0',x,30+(x+75)*.47,1.6,6,-.55)
      oval('#163359',-71,-3,8);oval('#fffac0',-72,-6,3.5)
      for(let j=0;j<5;j++){
        const u=-42+j*17
        rounded('#24336a',u,-14,13,18,6)
        rounded(j%2?'#ffde84':'#fff7ab',u+2,-12,9,12,4)
      }
      at(-32,14,1,()=>{
        form('#163465','M0 0 Q31 -8 61 34 Q19 34 0 0Z')
        form('#3487b4','M2 0 Q27 -12 59 33 Q16 8 2 0Z')
      },.14*sway)
      rect('#703663',-42,-61,39,14)
      rect('#ffcf80',-39,-59,28,8)
      rounded('#ff78a7',-48,-65,52,6,3)
      rect('#e88bc7',-12,-84,3,18)
      poly('#ff7099',-11,-83,15,-76,-11,-71)
      halo(-13,-84,13,'#fff7acac')
    },.05*sway)
  }
  function ravine(){
    // Cut stone arch with the same sunlit plane passing around the opening.
    form('#913744','M-127 0 L-104 -52 L-88 -141 L-77 -171 L-34 -176 L-21 -165 L44 -166 L61 -145 L72 -59 L104 0 H27 L34 -81 Q7 -143 -40 -106 L-51 -77 L-45 -47 L-25 0Z')
    form('#dd6440','M-120 0 L-95 -54 L-88 -140 L-78 -145 L-67 -174 L-34 -176 L-26 -152 L3 -149 L18 -120 Q-43 -130 -55 -75 L-40 0Z')
    form('#ffb951','M-91 -113 L-88 -149 L-75 -174 L-34 -176 L-20 -166 L44 -166 L-47 -158 L-39 -124 L-69 -152Z')
    form('#ef7141','M-3 -122 Q32 -120 32 -81 L27 0 L58 0 L50 -33 L65 -27 L43 -107Z')
    poly('#f99345',-104,-46,-93,-90,-68,-95,-78,-74,-57,-69,-91,-59)
  }
  function harbour(){
    form('#212351','M-149 0 L-122 -19 L-105 -19 L-76 -59 L-61 -59 L-44 -13 L43 -13 L73 -40 L116 -40 L132 0Z')
    for(let j=0;j<3;j++){
      const u=j*67-65
      rect('#292753',u-26,-50,55,53)
      rect('#513479',u-19,-37,41,34)
      rect('#ff7eab',u-19,-40,41,4)
      for(let k=0;k<4;k++)rect('#7df1ea',u-13+k*9,-28,4,15)
    }
    poly('#3f3a77',-114,-46,-83,-63,86,-63,109,-47,87,-42,-89,-42)
    rect('#67ebfd',-93,-49,182,4)
    for(const x of [-79,83]){
      rect('#27315e',x,-97,5,40)
      oval('#f7c088',x+3,-96,5)
      halo(x+3,-96,15,'#ffe57faa')
    }
  }
  function sites(fn){
    const scale=quest?1.24:story?1:pal(.66,.61,.67,.65)
    const base=quest?pal(366,646,358,284):story?pal(352,585,366,354):pal(481,476,470,486)
    for(let i=quest&&ice?-1:0;i<n;i++){
      const phase=(i+n)%n
      const size=scale*(phase?0.80:1)
      at(base+i*cycle,h,size,()=>fn(phase))
    }
  }
  function paint(c){
    g=c
    g.lineCap=g.lineJoin='round'
    if(!walk){light();distance()}
    if(sand){
      for(let i=quest?-1:0;i<n;i++){
        at((story?633:quest?662:727)+cycle*i,h,walk?0.77:quest?1.41:1.02,ravine)
      }
    }
    if(!walk)shore()
    if(!walk)neighbourhood()
    if(walk)sites(foothill)
    sites(ink?pavilion:ice?observatory:sand?mill:harbour)
    if(walk){
      // Atmospheric perspective is confined to the new mountain below the site.
      g.globalCompositeOperation='source-atop'
      rect(sky(58,168,'#ffffff00',pal('#eae7c78b','#bbe5ff9c','#ffbf7666','#d08aca53')),0,49,W,126)
      g.globalCompositeOperation='source-over'
    }
    if(!walk){
      // Blend the bottom of the water into the engine's existing ground.
      g.globalCompositeOperation='destination-out'
      rect(sky(bottom-28,bottom,'#00000000','#000000ff'),0,bottom-28,W,28)
      g.globalCompositeOperation='source-over'
    }else{
      g.globalCompositeOperation='destination-out'
      rect(sky(133,164,'#00000000','#000000ff'),0,133,W,55)
      g.globalCompositeOperation='source-over'
    }
    g=null
  }
  // Rasterize the rotating gradient once in local coordinates. Drawing it
  // directly through both translated views of the long tile can change its
  // antialiasing across the wrap. The two animals reuse this small surface.
  let ferry
  function crossing(u,i){
    const cx=(i?124:172)+sin(u*.47)*28,cy=-172+sin(u*1.5)*4
    const k=i?0.63:0.72
    ferry??=new OffscreenCanvas(320,225).getContext('2d',{willReadFrequently:true})
    if(!ferry){at(cx,cy,k,()=>whale(u));return}
    const main=g
    g=ferry
    g.clearRect(0,0,320,225)
    at(134,123,k*1.5,()=>whale(u))
    g=main
    g.drawImage(ferry.canvas,cx-134/1.5,cy-123/1.5,320/1.5,225/1.5)
  }
  function animate(c,t){
    g=c
    sites(i=>{
      const u=t+i*1.77
      if(ink){
        for(const [x,y,z] of [[38,-66,1],[61,-65,.68],[-40,-30,.59]]){
          for(let j=0;j<3;j++){
            const p=((u*.54+j/3)%1+1)%1
            oval('#fffeedc9',x+sin(j*4)*4,y*(1-p),z*1.55,1+sin(p*PI)*10*z)
          }
          oval('#ffffd0a1',x+5,1,10+5*sin(u*3),2)
        }
        // Moving silk from the tea loft, carried away from the centre.
        at(0,-195,.84,()=>{
          const v=sin(u*2.05)*5
          form('#cd452e','M0 0 Q-20 '+(-12+v)+' -35 -4 T-68 '+(v-3)+' L-59 '+(v+4)+' L-69 '+(v+11)+' Q-54 '+(v+8)+' -33 5 T0 7Z')
        },.07*sin(u*2.7))
      }else if(ice)tube(u)
      else if(sand)sail(u)
      else if(quest)crossing(u,i)
      else at((story?112:28)+sin(u*.47)*(story?38:28),(story?-148:-136)+sin(u*1.5)*6,story?0.81:.90,()=>whale(u))
    })
    if(ice&&story)line('#303647',2.2,-2,20.05,962,172.35)
    g=null
  }

  function available(){
    return typeof Proxy==='function'&&typeof OffscreenCanvas==='function'&&typeof Path2D==='function'
  }
  function place(ctx,x,seconds){
    if(!bg){
      const plate=new OffscreenCanvas(W,bottom)
      const layer=plate.getContext('2d',walk?undefined:{willReadFrequently:true})
      if(!layer||!layer.roundRect)return false
      paint(layer);bg=plate
    }
    ctx.save()
    try{
      ctx.translate(x,0)
      if(walk)ctx.globalAlpha*=.85
      ctx.drawImage(bg,0,0)
      animate(ctx,motion&&Number.isFinite(seconds)?seconds:0)
    }finally{ctx.restore()}
    return true
  }
  let native,view,stamp,remaining,applied,last,stampX
  function drawScene(ctx,scene,seconds=0){
    if(!available()){scene.draw(ctx);return false}
    if(native!==ctx){
      native=ctx
      view=new Proxy({
        drawImage(image,...args){
          ctx.drawImage(image,...args)
          if(!remaining)return
          remaining=false
          const [x,y]=args
          if(args.length!==2||!Number.isInteger(x)||y!==0||image.width!==W||image.height!==H)return
          if(last){
            if(last!==image||stampX+W!==x)return
          }else if(story?x!==0:x>0||x<-(walk?W-960:W))return
          applied=place(ctx,x,stamp)
          if(!last&&applied&&quest&&x+W<960){
            last=image;stampX=x;remaining=true
          }
        }
      },{
        get(o,k){
          if(Object.hasOwn(o,k))return o[k]
          const f=ctx[k]
          return typeof f==='function'?(o[k]=f.bind(ctx)):f
        },
        set(_,k,v){ctx[k]=v;return true}
      })
      // The perspective trail submits thousands of small polygons per frame.
      // Bind its common methods once; uncommon operations still pass through.
      if(walk){
        const fast=Object.create(view)
        for(const k of ['beginPath','moveTo','lineTo','closePath','fill','stroke','fillRect',
          'arc','ellipse','save','restore','rotate','translate','scale','quadraticCurveTo']){
          if(typeof ctx[k]==='function')Object.defineProperty(fast,k,{value:ctx[k].bind(ctx)})
        }
        for(const k of ['fillStyle','strokeStyle','lineWidth','globalAlpha']){
          Object.defineProperty(fast,k,{get(){return ctx[k]},set(v){ctx[k]=v}})
        }
        view=fast
      }
    }
    stamp=seconds;remaining=true;applied=false;last=null
    try{scene.draw(view);return applied}
    finally{remaining=false;last=null}
  }
  // Without a bound scene a completed canvas has no safe insertion point.
  function draw(ctx,snapshot,seconds=0){
    return boundScene?drawScene(ctx,boundScene,seconds):false
  }
  return {summary,drawScene,draw}
}

return worldLayer
})()
