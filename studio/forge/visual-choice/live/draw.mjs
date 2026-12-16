// Adapted from the two quest backgrounds in scene-selection. Serialize the
// function alone. Wrap the raw game BEFORE decorate, never a finished image.
export function withQuestArt(create,options={}){
  return function make(config){
    const {world,composition}=config
    const requested=config.engine==='quest'&&(
      (world==='ink'&&composition==='waterwheel')||(world==='neon'&&composition==='station'))
    const core={...config}
    delete core.composition
    const scene=create(core)
    if(!requested)return scene
    if(options.quality==='off'||typeof OffscreenCanvas!=='function'||typeof Path2D!=='function'||typeof Proxy!=='function'){
      options.onFallback?.()
      return scene
    }
    const ratio=options.quality==='low'?.625:options.quality==='high'?1.5:1
    const still=!!(config.reducedMotion||options.still||ratio<1)
    const H=388,pad=still?0:104,span=960+2*pad
    const {sin,cos,PI}=Math
    let g,cache,time=0
    function put(x,y,k,fn,angle=0,ky=k){
      g.save();g.translate(x,y);g.rotate(angle);g.scale(k,ky);fn();g.restore()
    }
    function fill(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
    function shape(c,d){g.fillStyle=c;g.fill(new Path2D(d))}
    function line(c,w,d){g.strokeStyle=c;g.lineWidth=w;g.stroke(new Path2D(d))}
    function oval(c,x,y,w,h,a=0){
      g.beginPath();g.ellipse(x,y,w,h,a,0,2*PI);g.fillStyle=c;g.fill()
    }
    function band(y,h,...colors){
      const ramp=g.createLinearGradient(0,y,0,y+h)
      colors.forEach((c,i)=>ramp.addColorStop(i/(colors.length-1),c))
      return ramp
    }
    function light(x,y,r,c){
      const ramp=g.createRadialGradient(x,y,0,x,y,r)
      ramp.addColorStop(0,c);ramp.addColorStop(1,c.slice(0,7)+'00')
      fill(ramp,x-r,y-r,2*r,2*r)
    }
    function sky(...colors){fill(band(0,H,...colors),-pad,0,span,H)}
    function shore(y,col,glint,x){
      fill(col,-pad,y,span,H-y)
      for(let i=0;i<15;i++){
        const v=i*4+i*i*.34
        fill(glint,x-46+40*sin(i*5.8)-i*3,y+v,76+cos(i*2.4)*54+i*5,1+i*.24)
      }
    }
    function bamboo(x,y,a,k){
      put(x,y,k,()=>{
        for(let i=0;i<6;i++){
          const b=-i*77
          fill('#163e41',-9,b-74,18,76)
          fill('#346558',2,b-73,5,75)
          fill('#558367',-11,b-78,22,5)
          if(i<2)continue
          const d=i%2?1:-1
          put(0,b,d,()=>{
            line('#153842',3,'M0 0Q47 -48 102 -36')
            shape('#19504c','M22 -15Q39 -2 75 -1Q59 -17 22 -15M46 -26Q44 -49 75 -74Q72 -47 46 -26M60 -33Q102 -36 113 4Q83 -6 60 -33M84 -36Q115 -62 152 -47Q111 -34 84 -36')
          },0,1)
        }
      },a)
    }
    let wheel
    function rotor(){
        for(let i=0;i<14;i++){
          put(0,0,1,()=>{
            shape('#874539','M-4 2L-6 -87L4 -87L4 2Z')
            fill('#efb376',0,-80,2,72)
            shape('#824438','M-7 -77L-13 -87L13 -93L13 -84L7 -77Z')
            shape('#ffc975','M-14 -88L13 -94L14 -90L-12 -84Z')
          },i*PI/7)
        }
        for(const [rad,w,c] of [[79,10,'#753e31'],[81,3,'#ffd189'],[65,6,'#874732'],[16,9,'#6b3a31']]){
          g.beginPath();g.arc(0,0,rad,0,2*PI);g.strokeStyle=c;g.lineWidth=w;g.stroke()
        }
    }
    function scaffold(){
      shape('#603631','M-8 0L-39 131H-22L1 38L20 131H37L7 0Z')
      shape('#b16a40','M-8 0L-39 131H-31L-3 0ZM4 0L22 118H29Z')
      shape('#754435','M-22 65H21V73H-22Z')
      oval('#ffc476',0,0,12,12);oval('#694134',0,0,6,6)
      shape('#3d5144','M-88 134L-67 126L-20 120L68 124L86 131L47 135Z')
      fill('#7d4835',-52,114,102,14);fill('#e5995b',-58,113,116,5)
      fill('#ffedadb0',-87,136,120,2)
    }
    function mill(){
      const x=208,y=107,r=84
      sky('#358790','#b7dfbd','#fff1c9','#69bbc1')
      light(547,82,194,'#fff2b5bf')
      oval('#fff3cd',544,82,44,44)
      shape('#719f8e85','M-110 180L-110 76Q26 -74 108 120Q190 24 296 136Q345 -20 397 64Q463 160 563 133Q623 28 687 116Q818 -20 868 84Q985 -26 1070 84V253H-110Z')

      shape(band(36,180,'#347f7e','#9cc5a5'),'M-110 40L83 131L237 128L341 196L521 207L663 149L735 134L800 85L857 121L943 58L1070 12V270H-110Z')
      for(const [xx,yy,k] of [[-38,192,1.3],[656,183,.85],[844,147,1]]){
        put(xx,yy,k,()=>{
          shape('#276365','M-118 0L-78 -22H20L60 -32L180 -29V101H-92Z')
          shape('#699b57','M-129 -2L-75 -31H19L75 -42L165 -39L178 -29L31 -17H-75Z')
          shape('#b9cf6b','M-90 -25L-76 -32L16 -34L98 -43L29 -26Z')
          shape(band(-18,116,'#eaffd1','#66bfc1','#f7ffce'),'M-47 -19H-10Q-28 39 -8 90H-82Q-38 43 -47 -19')
          line('#ffffddae',3,'M-60 63Q-44 32 -43 -1M-30 71Q-25 8 -26 -2')
          oval('#b6e2c6',-47,90,56,6)
        })
      }
      const h=226
      shore(h,band(h,H-h,'#afddac','#469fa0','#246b73'),'#ffe8a4a1',523)

      put(x,y,r/85,()=>{
        shape('#235d58','M-369 38L-150 66L-99 67L-70 122L-88 133H-369Z')
        shape('#88ac66','M-318 19L-186 41L-162 30L-95 59L-123 72L-305 63Z')
        shape('#734534','M-290 -77L-73 -57L-67 -46L-280 -59Z')
        shape('#72dfd0','M-294 -82L-66 -65Q-42 -38 -48 113L-80 130Q-28 -50 -67 -54L-267 -72Z')
        shape('#beddb5','M-294 -87L-66 -68L-59 -61L-300 -78Z')
        shape('#d9fff4','M-285 -85L-64 -65Q-25 -31 -43 117Q-40 -26 -67 -63Z')
        oval('#ccf3d8',-62,124,33,8)
      })

      put(x,y,r/85,()=>{
        if(still)rotor()
        else{
          wheel={x,y,k:r/85}
          const back=g
          wheel.canvas=new OffscreenCanvas(192*ratio,192*ratio)
          g=wheel.canvas.getContext('2d',{willReadFrequently:true})
          if(!g)throw Error()
          g.scale(ratio,ratio);g.translate(96,96)
          rotor()
          g=back
        }
        if(still)scaffold()
      })
      for(const [u,k] of [[-55,1],[720,.7],[899,1]]){
        put(u,h,k,()=>{
          fill('#fff3cb',-75,-54,150,54)
          for(let j=-60;j<=54;j+=32){fill('#7d4430',j,-48,18,28);fill('#f0b45c',j+2,-45,8,17)}
          shape('#164447','M-95 -73Q-42 -57 -12 -96H12Q46 -56 92 -73L78 -49H-82Z')
          line('#5fa78b',6,'M-95 -75Q-40 -59 -13 -96H14Q42 -62 91 -74')
        })
      }
      for(const a of [[-30,402,.28,1.1],[23,415,-.16,.88],[959,412,-.26,.97],[999,408,-.02,1.15]])bamboo(...a)
    }
    function metropolis(){
      sky('#171542','#5043a0','#df63aa','#282265')
      light(391,133,221,'#4eddf684')
      light(731,96,152,'#ff5e91a8')

      for(let i=0;i<13;i++){
        const x=-117+99*i,y=86+sin(i*3.71)*38
        fill('#35246185',x,y,86,235)
        fill('#34225577',x+8,y-15,38,17)
        for(let j=0;j<4;j++)fill('#f5ade65a',x+8,y+11+j*10,53,3)
      }
      const x=484
      put(x,0,1.14,()=>{
        shape('#221846','M-88 315L-19 -30H17L78 315Z')
        shape('#463082','M-43 318L-12 -18H2L26 315Z')
        fill('#8ba3df',-9,0,4,305)


        for(const [y,a,k] of [[57,-.19,1],[107,-.19,.77]]){
          put(0,y,k,()=>{
            shape('#1a1745','M-147 0C-95 20 95 20 147 0L142 12Q119 49 0 44Q-119 49 -142 12Z')
            shape('#316ab4','M-148 0C-115 32 123 24 147 0Q94 43 -95 33 -148 0')
            line('#5eecff',6,'M-147 0C-110 35 129 26 147 0')
            line('#ff86cc',4,'M-129 22Q-60 62 111 31')
            for(let i=-5;i<=5;i++)fill('#a7ebfc',i*18,34-i*i*.32,11,4)
            shape('#6159aa','M-149 0Q-106 -49 145 -19L147 0Q95 23 -146 0Z')
            shape('#66dbe9','M-135 0Q-94 -39 139 -16Q90 15 -135 0')
            shape('#292358','M-113 1Q-86 -29 103 -14Q64 3 -113 1')
            shape('#302061','M-59 -2L-36 -39H48L67 -6Z')
            line('#ff80b4',4,'M-35 -33L45 -33')
          },a)
        }
      },0,.78)
      for(const side of [-1,1]){
        put(480,0,side,()=>{
          for(const [u,y,w,col] of [[204,21,81,'#403080'],[287,77,102,'#281856'],[365,-37,159,'#201747']]){
            shape(col,'M'+u+' '+y+'l'+w+' -44v410l-'+w+' 30Z')
            fill('#241744',u+6,y-36,13,37)
            for(let i=0;i<9;i++){
              const z=y+22+i*22
              shape(i%3?'#5084c4':'#9c72eb','M'+(u+11)+' '+z+'l'+(w-22)+' -19v5l-'+(w-22)+' 20Z')
            }
            fill('#fc8dcb',u+2,y-1,4,125)
          }
          shape('#161541','M449 0H588V411H506L487 287L451 191Z')
          shape('#34234e','M334 34L388 21V145L334 138Z')
          shape('#2cbfda','M337 38L383 28V141L337 134Z')
          shape('#1e164b','M343 43L378 32V133L343 127Z')
          fill('#d77dcd',354,48,11,65)
        },0,1)
      }
      const h=244
      fill('#241953',-114,h,1198,10);fill('#62dde1',-114,h+1,1198,2)
      shore(h+10,band(h+10,H-h,'#191444','#5f4194','#301b56'),'#ce8fdc66',566)
      for(const [u,c] of [[15,'#a963ce'],[299,'#49c5e0'],[754,'#eb709c']]){
        for(let i=0;i<7;i++)fill(c,u+13*sin(i),h+14+i*10,86-9*i,3)
      }
    }
    function prepare(){
      cache=new OffscreenCanvas(Math.ceil(span*ratio),Math.ceil(H*ratio))
      g=cache.getContext('2d',{willReadFrequently:true})
      g.scale(cache.width/span,cache.height/H)
      g.translate(pad,0);g.lineCap='round';g.lineJoin='round'
      if(world==='ink')mill()
      else metropolis()
      const fog=world==='ink'?'#c1ead2':'#18183f'
      fill(band(76,309,fog+'00',fog+'58',fog+'80',fog+'2f'),-pad,76,span,312)
    }
    let dest,proxy,waiting,first,start,applied,off=false
    function abandon(){
      cache=wheel=dest=proxy=null
      off=true
      options.onFallback?.()
    }
    function bind(ctx){
      // In the studio this calls the native background first. Install only
      // after a complete 1540x415 sky, before the actors and targets.
      function drawImage(image,...args){
        ctx.drawImage(image,...args)
        if(!waiting)return
        waiting=false
        const [x,y]=args
        if(args.length!==2||!Number.isInteger(x)||y!==0||image.width!==1540||image.height!==415)return
        if(first){
          if(first!==image||x!==start+1540)return
        }else{
          if(x>0||x< -1540)return
          start=x
          if(x+1540<960){waiting=true;first=image;return}
        }
        const dx=pad?Math.round(pad*sin(start*PI/770)):0
        ctx.drawImage(cache,dx-pad,0,span,H)
        if(wheel){
          g=ctx
          try{
            put(wheel.x+dx,wheel.y,wheel.k,()=>{
              put(0,0,1,()=>g.drawImage(wheel.canvas,-96,-96,192,192),-.18*time)
              scaffold()
            })
          }finally{g=null}
        }
        applied=true
      }
      return new Proxy({drawImage},{
        get(o,k){
          if(Object.hasOwn(o,k))return o[k]
          const v=ctx[k]
          return typeof v==='function'?(o[k]=v.bind(ctx)):v
        },
        set(_,k,v){ctx[k]=v;return true}
      })
    }
    return {...scene,
      step(dt,input){time+=dt;return scene.step(dt,input)},
      reset(){time=0;return scene.reset()},
      draw(ctx){
        if(off||options.enabled&&!options.enabled())return scene.draw(ctx)
        if(!cache){
          try{prepare()}catch{abandon();return scene.draw(ctx)}finally{g=null}
        }
        if(dest!==ctx){dest=ctx;proxy=bind(ctx)}
        waiting=true;first=null;applied=false
        try{scene.draw(proxy)}finally{waiting=false;first=null}
        if(applied)options.onDraw?.()
        else abandon()
      }
    }
  }
}
