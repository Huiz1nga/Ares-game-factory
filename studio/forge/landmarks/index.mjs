// Bind the stock scene once: worldLayer(config, scene).draw(ctx, snapshot, seconds).
// With no bound scene, draw() paints behind transparent pixels only; drawScene()
// is the equivalent explicit entry for compositing an existing scene.
export function worldLayer(config,boundScene=null){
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
