// Optional alternate background for two illustrated games. The scene still
// draws its own characters, scoring objects, foreground, controls and text.
export function selectScene(config,options={}){
  const {engine,world}=config||{}
  const party=engine==='quest',story=engine==='story'
  const titles={ink:'竹溪水碓',alpine:'冰洞望峰',dusk:'日落陶城',neon:'回旋星港'}
  if(!(party||story)||!Object.hasOwn(titles,world)||!['off','low','standard','high',undefined].includes(options.quality)
    ||options.quality==='off'||typeof OffscreenCanvas!=='function'||typeof Proxy!=='function'||typeof Path2D!=='function')return null
  const ratio=options.quality==='low'?.625:options.quality==='high'?1.5:1
  const still=!!(config.reducedMotion||options.still||ratio<1)
  const H=party?388:315,pad=party&&!still?104:0,span=960+pad*2
  const {sin,cos,PI}=Math
  let g,cache,failed=false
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
  let wheel,time=0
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
    const x=party?208:365,y=party?107:104,r=party?84:69
    sky('#358790','#b7dfbd','#fff1c9','#69bbc1')
    light(547,82,194,'#fff2b5bf')
    oval('#fff3cd',544,82,44,44)
    shape('#719f8e85','M-110 180L-110 76Q26 -74 108 120Q190 24 296 136Q345 -20 397 64Q463 160 563 133Q623 28 687 116Q818 -20 868 84Q985 -26 1070 84V253H-110Z')
    // Broad pools of mist, a raceway and staggered falls create a valley.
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
    const h=party?226:186
    shore(h,band(h,H-h,'#afddac','#469fa0','#246b73'),'#ffe8a4a1',523)
    // Feed chute, water spilling from the end and mossy footing.
    put(x,y,r/85,()=>{
      shape('#235d58','M-369 38L-150 66L-99 67L-70 122L-88 133H-369Z')
      shape('#88ac66','M-318 19L-186 41L-162 30L-95 59L-123 72L-305 63Z')
      shape('#734534','M-290 -77L-73 -57L-67 -46L-280 -59Z')
      shape('#72dfd0','M-294 -82L-66 -65Q-42 -38 -48 113L-80 130Q-28 -50 -67 -54L-267 -72Z')
      shape('#beddb5','M-294 -87L-66 -68L-59 -61L-300 -78Z')
      shape('#d9fff4','M-285 -85L-64 -65Q-25 -31 -43 117Q-40 -26 -67 -63Z')
      oval('#ccf3d8',-62,124,33,8)
    })
    // Banks under a wooden scoop wheel. The axle is set off the courier.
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
  function glacier(){
    sky('#225485','#6ac9e5','#e5faff','#5091c8')
    const x=party?686:550
    light(x+7,89,150,'#fff6cebd')
    shape('#b3e8ee','M-110 132L168 51L212 110L290 42L383 154L435 109L503 158L744 108L874 48L1080 164V311H-110Z')
    put(x,26,party?1.12:.89,()=>{
      shape('#4b79ab','M-168 184L-40 68L0 -16L73 82L96 76L194 186Z')
      shape('#7bc3da','M0 -16L39 98L10 75L53 159L-95 180L-34 54Z')
      shape('#fff7dc','M-184 194L-50 78L0 -16L-1 18L-25 74L-33 66L-74 121L-66 98Z')
      shape('#e0fcff','M0 -16L14 34L34 59L22 35L70 90L97 77L135 128L93 106L82 122L51 83L37 80Z')
      shape('#e8fcff','M-58 110L-26 66L-32 95L-5 70L-61 148L-44 108Z')
    })
    // A broken glacial tongue below the peak.
    shape('#78b2d3','M-115 201L74 141L236 206L426 215L628 186L920 161L1080 137V265H-115Z')
    shape('#f4fffb','M111 137L277 177L440 199L538 181L382 211L214 187Z')
    shape('#b4f4ff','M-110 189L162 165L355 217L483 208L283 226L64 170Z')
    const h=party?221:189
    shore(h,band(h,H-h,'#91c6db','#ddeef4','#638dc3'),'#fffff895',x)
    for(const [u,k] of [[192,.6],[231,1],[278,.63],[316,.91],[744,.8],[663,.55],[685,.72],[773,1]]){
      put(u,h,k,()=>{
        shape('#224d70','M-6 0V-16H-39L-18 -42L-31 -40L-12 -68H-21L0 -117L20 -68H10L35 -37L22 -40L42 -17H6V0Z')
        shape('#dcf9ff','M-25 -63L0 -117L10 -84L-1 -90L-4 -78ZM-32 -37L-10 -70L-11 -49ZM-39 -11L-12 -43L-14 -24Z')
      })
    }
    // Ice tunnel with a sunlit opening to the right. A negative silhouette,
    // not another row of mountains in the same horizon band.
    shape(band(0,340,'#122554','#2569a1','#73bbe0'),
      'M-115 409V-10H454L389 41L252 77L171 174L232 261L314 300L387 406ZM700 -10H1070V410H627L733 307L841 246L782 89Z')
    shape('#337cb8','M-26 126L192 -8L436 -8L284 54L190 103L171 174L105 183L70 290L51 201ZM787 78L938 130L842 249L861 148Z')
    shape('#57bad9','M-64 44L350 -15L187 86L216 31L45 88ZM710 -6L852 0L890 52L827 41L844 96Z')
    shape('#b5f2ff','M144 33L333 -5L183 76L221 29ZM686 0L802 11L820 63Z')
    for(const [xx,y,w,h] of [[180,50,29,92],[213,29,24,62],[257,41,37,118],[294,20,18,56],[322,10,27,82],[368,9,16,67],[393,-2,35,94],[417,3,13,38],[750,14,29,78],[792,30,20,75],[864,46,42,116]]){
      put(xx,y,w,()=>{
        shape('#4da6d4','M-.5 0L.5 0L0 1Z')
        shape('#c5f8ff','M.1 0L.5 0L0 1Z')
        shape('#86e6f9','M-.5 0L.06 .1L0 1Z')
      },0,h)
    }
    shape('#ebfaff','M-111 251L158 237L360 293L196 290L251 341L-111 317ZM728 296L912 202L1070 215L923 273L1040 267L839 331Z')
    shape('#4172aa','M-114 271L181 278L268 386H-114ZM729 302L954 278L1080 232V405H845Z')
  }
  function earthen(){
    sky('#c64a50','#ff9755','#ffcb75','#f59750')
    const center=party?566:519
    light(center,105,170,'#ffed92c0')
    oval('#fff1b0',center,105,82,82)
    shape('#ffd48187','M-104 48L231 32L12 53ZM503 67L892 33L813 57Z')
    shape('#da6950','M-107 140L16 144L82 92L144 95L162 143L267 167L667 162L742 116L811 110L817 134L1070 104V292H-107Z')
    // Stepped city. Bulbous domes, narrow recessed galleries, shaded awnings.
    function palace(x,y,k,roof){
      put(x,y,k,()=>{
        fill('#a03f49',-72,-24,144,139)
        fill('#f99453',-58,-24,77,120)
        fill('#ffc067',-52,-24,44,117)
        fill('#8e3641',-69,-37,138,15)
        fill('#ffd887',-76,-43,152,9)
        for(let j=-2;j<=2;j++){
          const u=24*j
          put(u,27,1,()=>{
            shape('#962e41','M-10 0V-29Q-9 -37 0 -42Q9 -37 10 -29V0Z')
            shape('#54253a','M-6 0V-28Q-4 -33 0 -37L4 -34L1 -31V0Z')
          })
        }
        fill('#99394d',-77,27,155,16)
        fill('#ffce77',-82,24,166,8)
        shape(roof,'M-56 -43C-95 -127 -27 -100 0 -161C24 -102 95 -125 56 -43Z')
        shape('#ffecad8c','M-58 -43C-96 -116 -23 -110 0 -161C-14 -113 -62 -104 -29 -43Z')
        shape('#36183469','M4 -157C28 -106 96 -122 56 -43H27Q57 -84 4 -157Z')
        line('#ffdb7f',6,'M-65 -76Q-17 -65 65 -76')
        fill('#963738',-2,-200,4,44)
        shape('#c4333d','M1 -202Q29 -208 65 -186Q55 -188 1 -181Z')
        oval('#ffda82',0,-161,7,7)
        fill('#8b3143',-76,-44,152,4)
      })
    }
    // Tall ventilation towers on the sheltered side of the dunes.
    for(const [bx,by] of [[121,95],[208,117],[312,123],[709,112],[770,92],[846,131]]){
      fill('#d26846',bx,by,25,86);fill('#ffb451',bx,by,9,86)
      fill('#943640',bx-3,by-4,31,7)
      for(let a=0;a<4;a++)fill('#742c41',bx+3+5*a,by+7,3,14)
    }
    const teal='#157379'
    palace(party?152:355,party?178:136,party?.91:.65,teal)
    palace(party?329:624,party?202:168,.49,'#d43e50')
    palace(829,199,.93,teal)
    palace(38,199,.57,'#9a3446')
    shape('#eb7644','M-110 191H304L374 213L774 194L987 145L1070 166V332H-110Z')
    shape('#ffc273','M-110 221Q84 154 333 220T730 221Q875 220 1070 137V396H-110Z')
    shape('#d85342','M-110 256Q213 163 492 249T1070 211V395H-110Z')
    shape('#a83947','M-110 222Q14 203 287 310Q506 365 733 258L1070 197V411H-110Z')
    shape('#ffae5e','M-110 358Q334 329 573 269Q776 208 1070 348V399H-110Z')
    for(const [u,y,k,a] of [[-7,294,1.1,.29],[75,292,.72,-.09],[983,271,1.15,-.39],[882,292,.72,.1]]){
      put(u,y,k,()=>{
        shape('#65273b','M-14 0Q-7 -111 -21 -175Q12 -99 9 0Z')
        for(let i=0;i<8;i++)put(-16,-156,1,()=>{
          shape(i%2?'#723040':'#512640','M-4 4Q36 -60 106 -20L71 -15L55 -14L63 -24L44 -13L32 -11L37 -20Z')
        },i*.73-1.4)
      },a)
    }
    if(story)shore(224,band(224,91,'#e37144','#ffbe69','#bc4e45'),'#fff3bc81',463)
  }
  function metropolis(){
    sky('#171542','#5043a0','#df63aa','#282265')
    light(391,133,221,'#4eddf684')
    light(731,96,152,'#ff5e91a8')
    // Dense, receding blocks and suspended curved tram platforms.
    for(let i=0;i<13;i++){
      const x=-117+99*i,y=86+sin(i*3.71)*38
      fill('#35246185',x,y,86,235)
      fill('#34225577',x+8,y-15,38,17)
      for(let j=0;j<4;j++)fill('#f5ade65a',x+8,y+11+j*10,53,3)
    }
    const x=party?484:438
    put(x,0,party?1.14:.95,()=>{
      shape('#221846','M-88 315L-19 -30H17L78 315Z')
      shape('#463082','M-43 318L-12 -18H2L26 315Z')
      fill('#8ba3df',-9,0,4,305)
      // A station spiralling around its central support, the rear overlaps
      // the distant blocks and the front runs in front of the support.
      for(const [y,a,k] of [[57,-.19,1],[107,-.19,.77],[157,-.19,.52]]){
        if(party&&y>120)continue // leave the star lane clear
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
    },0,party?.78:.72)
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
    const h=party?244:209
    fill('#241953',-114,h,1198,10);fill('#62dde1',-114,h+1,1198,2)
    shore(h+10,band(h+10,H-h,'#191444','#5f4194','#301b56'),'#ce8fdc66',566)
    for(const [u,c] of [[15,'#a963ce'],[299,'#49c5e0'],[754,'#eb709c']]){
      for(let i=0;i<7;i++)fill(c,u+13*sin(i),h+14+i*10,86-9*i,3)
    }
  }
  function build(){
    const bitmap=new OffscreenCanvas(Math.ceil(span*ratio),Math.ceil(H*ratio))
    g=bitmap.getContext('2d',{willReadFrequently:true})
    if(!g)return false
    g.scale(bitmap.width/span,bitmap.height/H)
    g.translate(pad,0)
    g.lineCap='round';g.lineJoin='round'
    ;({ink:mill,alpine:glacier,dusk:earthen,neon:metropolis})[world]()
    if(story&&world==='alpine')line('#273d5b',2,'M-15 18L977 174.736')
    // Broad atmospheric perspective softens the far terrain behind the
    // collectible rows. No foreground symbols or colour transformations.
    if(party){
      const haze={ink:'#c1ead2',alpine:'#bfe2fd',dusk:'#ffca8c',neon:'#18183f'}[world]
      fill(band(76,309,haze+'00',haze+'58',haze+'80',haze+'2f'),-pad,76,span,312)
    }
    cache=bitmap
    return true
  }
  let dest,view,waiting,first,start,applied
  function attach(ctx){
    function drawImage(img,...args){
      ctx.drawImage(img,...args)
      if(!waiting)return
      waiting=false
      const [x,y]=args
      if(args.length!==2||y!==0||!Number.isInteger(x)||img.width!==(party?1540:960)||img.height!==(party?415:340))return
      if(party){
        if(first){
          if(first!==img||x!==start+1540)return
        }else{
          if(x>0||x< -1540)return
          start=x
          if(x+1540<960){first=img;waiting=true;return}
        }
      }else if(x!==0)return
      // A periodic offset follows just the sky cache's native scroll. The
      // same cached texture can wrap with no jump at its tile boundary.
      const scroll=party&&pad?Math.round(pad*sin(start*PI/770)):0
      ctx.drawImage(cache,scroll-pad,0,span,H)
      if(wheel){
        g=ctx
        try{
          put(wheel.x+scroll,wheel.y,wheel.k,()=>{
            put(0,0,1,()=>g.drawImage(wheel.canvas,-96,-96,192,192),-.18*time)
            scaffold()
          })
        }finally{g=null}
      }
      applied=true
    }
    return new Proxy({drawImage},{
      get(obj,key){
        if(Object.hasOwn(obj,key))return obj[key]
        const v=ctx[key]
        return typeof v==='function'?(obj[key]=v.bind(ctx)):v
      },
      set(_,k,v){ctx[k]=v;return true}
    })
  }
  function drawScene(ctx,scene,seconds=0){
    time=Number.isFinite(seconds)?seconds:0
    if(!cache&&!failed){
      try{failed=!build()}catch{failed=true}finally{g=null}
    }
    if(failed){scene.draw(ctx);return false}
    if(dest!==ctx){view=attach(ctx);dest=ctx}
    applied=false;waiting=true;first=null
    try{scene.draw(view);return applied}
    finally{waiting=false;first=null}
  }
  return {summary:titles[world],drawScene}
}
