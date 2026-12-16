// Insert one illustrated shore at the engine's cached sky draw. All actors,
// prompts, weather, interactive objects, ground and HUD paint after it.
export function worldLayer(config,boundScene=null){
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
