// One cached paper theatre per instance. Insert at the public background
// pass, before interactive objects. Never paint over a completed game frame.
export function sceneCraft(config,options={}) {
  const {engine,world,look,pattern='sweep',target=5}=config||{}
  const story=engine==='story',camp=engine==='quest',desk=engine==='collect',sea=engine==='expedition'
  const jade=world==='ink',frost=world==='alpine',sand=world==='dusk',city=world==='neon'
  if(!(story||camp||desk||sea)||!(jade||frost||sand||city)||
    !['sweep','pulse','switch'].includes(pattern)||![3,5,7].includes(target)||
    options.quality==='off'||typeof OffscreenCanvas!=='function'||typeof Path2D!=='function'||typeof Proxy!=='function')return null
  const low=options.quality==='low',moving=!low&&options.still!==true&&!config.reducedMotion
  const resolution=low?.625:options.quality==='high'?1.5:1
  const print=['mono','paper','manga','vintage','gallery'].includes(look)
  const night=['neon','tech','deep','violet','cosmos','noir','aurora'].includes(look)
  const paper=print?'#fff6d8':'#ffefb2'
  const choose=(a,b,c,d)=>jade?a:frost?b:sand?c:d
  const summary=choose('花坞 · 飞鹤过莲汀','蓝冰峡 · 极光晶簇','日轮城 · 百孔引水渠','海月街 · 光伞巡游')
  const {sin,cos,PI}=Math
  const H=story?315:camp?388:desk?432:468
  const sky=story?315:camp?388:desk?108:118
  const horizon=desk?207:sea?201:220
  const pad=camp?140:0,W=960+2*pad
  const v=choose(
    ['#70a9a2','#d3e3c2','#fff0be','#749c84','#426b60','#142e37','#ffc978'],
    ['#173571','#438ccb','#a2eef4','#83bee2','#316598','#162957','#9dffff'],
    ['#bd3e64','#ff8550','#ffe587','#dc7051','#a04549','#5e2941','#fea040'],
    ['#151346','#45247d','#ee5986','#633477','#35286b','#141432','#56f5ed'])
  const [zen,mid,rim,far,mass,base,shine]=v
  let g,cache,disabled=false
  function grad(x,y,u,b,...cs){
    const a=g.createLinearGradient(x,y,u,b)
    cs.forEach((c,i)=>a.addColorStop(i/(cs.length-1),c))
    return a
  }
  const tint=(top,bot,...cs)=>grad(0,top,0,bot,...cs)
  function rect(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function path(c,d){g.fillStyle=c;g.fill(new Path2D(d))}
  function stroke(c,w,d){g.strokeStyle=c;g.lineWidth=w;g.stroke(new Path2D(d))}
  function oval(c,x,y,a,b=a,r=0){
    g.beginPath();g.ellipse(x,y,a,b,r,0,PI*2);g.fillStyle=c;g.fill()
  }
  function route(c,n,x,y,...p){
    g.beginPath();g.moveTo(x,y)
    for(let k=0;k<p.length;k+=2)g.lineTo(p[k],p[k+1])
    if(n){g.strokeStyle=c;g.lineWidth=n;g.stroke()}
    else{g.closePath();g.fillStyle=c;g.fill()}
  }
  function place(x,y,a,fn,angle=0,b=a){
    g.save();g.translate(x,y);g.rotate(angle);g.scale(a,b)
    try{fn()}finally{g.restore()}
  }
  function radiance(c,x,y,r){
    const a=g.createRadialGradient(x,y,0,x,y,r)
    a.addColorStop(0,c+'a6');a.addColorStop(1,c+'00')
    rect(a,x-r,y-r,r*2,r*2)
  }
  function blossom(x,y,k){
    place(x,y,k,()=>{
      for(let i=-3;i<=3;i++){
        place(0,0,1,()=>{
          path(tint(-51,1,i%2?'#ffdbbc':'#fff3df','#f88c89','#cb455d'),
            'M0 0 Q-27 -10 0 -51 Q27 -10 0 0')
          path('#fff8d7ac','M-1 -46 Q-17 -19 -1 -7 L-8 -20Z')
        },i*.42,1-Math.abs(i)*.105)
      }
      oval('#ffd98a',0,-4,11,5)
      path('#ae4254','M-32 -12 Q0 18 34 -12 Q9 -2 0 -10 Q-11 -1 -32 -12')
    })
  }
  function pool(){
    for(const [x,y,a] of [[15,134,1.7],[176,225,.92],[777,190,1.2],[962,187,2]]){
      place(x,y,a,()=>{
        path(tint(-135,40,'#246860','#78a381','#d8dcb1'),
          'M-97 43 C-51 -23 -67 -90 -22 -118 Q11 -139 25 -81 Q57 -61 60 -27 L97 43Z')
        path('#164f5752','M-94 31 Q-71 -16 -61 -53 L-24 -118 L-37 -14 L-12 -50 L-20 38Z')
        for(let i=0;i<4;i++)oval('#416959',-32+i*11,-111-6*sin(i),12,6)
      })
    }
    // A long single span with an open arch. Water remains visible through it.
    place(701,215,1,()=>{
      path('#43635a','M-189 2 Q0 -167 189 2 H130 Q0 -131 -130 2Z')
      stroke('#ffefbd',6,'M-189 -2 Q0 -174 189 -2')
      stroke('#85454a',4,'M-180 -28 Q0 -184 180 -28')
      for(let i=-5;i<=5;i++)rect('#984548',i*31-2,-105+i*i*2.27,5,20)
    })
    path(tint(86,242,'#fff5c800','#fff6c180'),'M0 160 Q420 209 960 143 V247 H0Z')
    // Pruned plum boughs. Blossoms grow in clumps at the joints.
    for(const side of [1,-1])place(side>0?-12:988,side>0?0:8,side>0?1.25:-.93,()=>{
      path('#2e393d','M-15 145 C20 122 29 36 126 32 L209 37 305 0 223 45 140 57 77 75 52 124 0 216Z')
      stroke('#49343c',6,'M147 48 L221 75 276 60 M37 63 L62 18 155 6 M204 40 L241 4')
      for(const [x,y,k] of [[39,17,36],[84,28,43],[157,30,30],[201,48,23],[239,72,19],[268,23,22],[224,10,28]]){
        for(let j=0;j<6;j++)oval(j<2?'#963f51':j%2?'#f29b91':'#f67a7b',x+k*.68*sin(j*2),y+k*.34*cos(j*2)-j*2,k*.75,k*.46)
        for(let j=0;j<3;j++)blossom(x-13+j*17,y-17+9*sin(j),.32)
      }
    },0,1)
  }
  function spire(x,y,h,w,lit){
    place(x,y,w,()=>{
      path(tint(-100,0,lit?'#dbffff':'#78dcfa','#46b7da','#2555aa'),'M-27 2 L-34 -63 0 -100 30 -75 29 2Z')
      path('#ffffffaa','M-34 -63 L0 -100 8 -70 -12 -50Z')
      path('#3454aaac','M8 -70 L0 -100 30 -75 29 2 -6 1Z')
      path('#eeffff7d','M-34 -63 L-12 -50 -7 -4 -26 -27Z')
      path('#7aebff','M8 -70 L30 -75 -6 1Z')
      path('#ffffffcf','M-32 -60 L-29 -29 -25 -55Z')
      if(lit)stroke('#c6ffff',1.7,'M-26 -68 L-1 -99 7 -72 1 -27')
    },.11*sin(x),h*.01)
  }
  function glacier(){
    for(let i=0;i<7;i++){
      const x=i*173-53,y=159-45*cos(i*3)
      route('#578ac1',0,x-164,232,x,y-22,x+138,230)
      route('#d0f6fd',0,x-122,202,x,y-22,x+80,y+33,x+10,y+14,x-17,y+31,x-6,y+12)
    }
    for(const x of [108,645,956]){
      const height=x===645?194:155
      for(let j=-2;j<=2;j++)spire(x+j*39,219,height-Math.abs(j)*43+14*sin(j*6+x),1.15,j<1)
      path('#214470','M'+(x-129)+' 205 q65 -55 117 -28 l41 -14 91 46 v16 h-249Z')
      for(let i=0;i<6;i++)spire(x-119+i*43,228,64+30*sin(x+i),.74,true)
    }
    for(let i=0;i<17;i++){
      const x=i*64-33,y=215+10*sin(i*3)
      const k=(i%5+1)*.13+(i<4||i>12?.8:.13)
      place(x,y,k,()=>{
        path('#163356','M-3 8 V-12 H-36 L-16 -32 H-27 L-9 -55 H-21 L0 -93 20 -56 H9 L27 -29 H15 L32 -14 H5 V8Z')
        path('#def8ff','M-20 -55 L0 -95 13 -70 -4 -74 -3 -64Z M-24 -33 L-8 -54 9 -41 -8 -45Z M-30 -15 L-12 -31 -13 -23Z')
      })
    }
    if(story)route('#162e57',2,-15,17,982,175)
  }
  function adobe(){
    path('#b14f4a','M-19 221 L64 161 108 73 204 73 232 156 452 225 534 157 678 90 959 62 V251Z')
    for(const x of [36,613,723,807]){
      const y=126+31*sin(x*1.7)
      rect('#99444a',x-42,y,69,95)
      rect('#ed8550',x-41,y,22,95)
      rect('#ffbd6c',x-47,y-6,82,9)
      for(let i=0;i<3;i++)rect('#632c41',x-8+12*i,y+12,6,20)
    }
    // The pierced solar face is built from overlapping masonry arcs.
    place(304,119,1,()=>{
      for(let i=0;i<24;i++)place(0,0,1,()=>{
        path(i%3?'#ffb45f':'#ffdc89','M-12 -78 L-10 -58 9 -58 10 -78 0 -93Z')
      },i*PI/12)
      for(const [r,c] of [[74,'#69243a'],[69,'#ed653c'],[62,'#ffc25b'],[57,'#b44441'],[48,'#6b2e43'],[41,'#ffe798']])oval(c,0,0,r)
      oval('#fff9b5',0,0,30)
      path('#ffd37e','M-83 50 L-51 28 H49 L82 50 V88 H-83Z')
    })
    for(let i=0;i<10;i++){
      place(i*112-33,132,1,()=>{
        path('#6d2b40','M0 87 V0 H112 V87 H97 V60 Q94 34 56 22 Q17 35 16 60 V87Z')
        path('#d2573d','M0 87 V0 H112 V87 H105 V60 Q99 26 62 17 Q28 23 23 60 V87Z')
        rect('#f5914f',0,0,8,87)
        rect('#ffc969',-5,-6,121,8)
        path('#b2333d','M-12 -4 H16 V31 L3 45 -12 30Z')
        path('#ffc658','M-4 11 L2 4 8 11 2 23Z')
      })
    }
    for(const x of [22,99,839,924]){
      place(x,212,1.3+sin(x)*.35,()=>{
        path('#552338','M-9 7 Q12 -36 -4 -102 Q21 -72 6 7Z')
        for(let j=-3;j<=3;j++)place(0,-90,1,()=>{
          path(j%2?'#673043':'#472136','M0 0 Q-3 -42 53 -52 L32 -40 42 -41 15 -23Z')
        },j*.62)
      })
    }
  }
  function port(){
    for(let j=0;j<23;j++){
      const x=j*48-25,y=110+46*cos(j*2.71)
      rect('#412d73',x,y,54,145)
      rect('#252456',x+15,y,39,146)
      rect(j%2?'#ec76b7':'#72d5e0',x,y,15,3)
      for(let k=0;k<4;k++)rect(j%3?'#6f65ba':'#c665a1',x+20,y+10+k*14,25,4)
    }
    for(const x of [38,197,829]){
      place(x,230,x===197?.73:1,()=>{
        path('#151f4d','M-42 0 L-33 -150 -10 -184 H6 L34 -144 46 0Z')
        path('#372957','M-42 0 L-33 -150 -10 -184 -7 0Z')
        rect('#95fceb',-6,-223,3,54)
        for(let i=0;i<4;i++){
          const y=-160+i*36
          oval('#141431',0,y,58,18)
          oval(i%2?'#fc69a1':'#4aeeff',0,y-5,56,15)
          oval('#453676',0,y-8,52,13)
          oval('#161a47',0,y-9,30,8)
        }
      })
    }
    if(story||camp){
      const y=story?210:205
      rect('#16163b',0,y,960,12);rect('#ffe097',0,y,960,2)
      for(let x=0;x<960;x+=78)rect('#452346',x,y+6,9,38)
    }
  }
  function skyArt(){
    // Scale independently in the two short windows. Keep the sky luminous
    // behind low-contrast scenery. Atmospheric shape varies by treatment.
    const top=night?base:print?mass:zen
    rect(tint(0,240,top,night?zen:mid,rim),-pad,0,W,390)
    const x=night?choose(553,478,608,435):choose(610,392,534,567),y=choose(77,83,94,92)
    if(!print)radiance(shine,x,y,175)
    const radius=desk||sea?37:print?74:night?70:56
    oval(jade?'#f8654b':frost?'#d4fff8':sand?'#ffefb4':'#ff89b4',x,y,radius,desk||sea?radius*horizon/sky:radius)
    if(night){
      oval(zen,x+radius*.42,y-radius*.38,radius*.94,desk||sea?.94*radius*horizon/sky:.94*radius)
      // Narrow weather fronts cross behind the trees. Dense shapes stay
      // high so the native moving objects still own the middle ground.
      path(base+'a8','M-144 58 Q-88 -2 42 42 Q56 6 183 23 Q174 -13 288 15 L405 1 H671 L721 29 Q831 8 862 34 Q979 11 1111 58 V-1 H-144Z')
      path(zen+'d9','M-143 49 Q46 83 154 37 L262 35 161 41 Q75 105 -143 66Z')
    }
    if(print){
      // A layered, opaque bank of cut-paper clouds.
      for(const [a,b,k] of [[-42,36,1.4],[424,78,1],[785,56,1.3],[277,137,1.2]]){
        place(a,b,k,()=>{
          path('#f6ebd8','M0 9 H61 C28 -4 78 -35 88 -10 Q103 -59 143 -22 Q187 -21 165 0 H240 V5 H158 Q125 15 0 9')
          rect('#faf6df',142,12,56,3)
        })
      }
    }else if(frost||night){
      for(let i=0;i<3;i++)place(0,i*21-27,1,()=>{
        path(tint(-9,123,'#44c8ff00',i===1?'#9cf0efa5':'#6ff5c35a','#b6e2ff00'),
          'M-185 20 Q81 49 231 -18 T573 3 T1180 -40 V5 Q913 174 615 86 T257 69 Q149 123 -185 91')
      })
    }else{
      for(const [a,b,k] of [[-65,59,1.3],[360,43,.9],[626,98,1.4]])place(a,b,k,()=>{
        path('#fff6cf64','M-147 8 Q0 0 32 -5 T67 -7 Q97 -5 100 -4 L280 -6 145 1Z')
      })
    }
    path(far+'74','M-152 207 V129 L-30 88 84 161 185 81 290 154 433 119 527 166 727 68 840 171 1035 62 1129 112 V238Z')
    path(mass+'72','M-160 129 Q52 71 249 181 Q405 113 553 175 T1110 146 V232 H-160Z')
    if(jade)pool()
    if(frost)glacier()
    if(sand)adobe()
    if(city)port()
    rect(tint(204,351,mid,far,base),-pad,204,W,187)
    for(let i=0;i<19;i++){
      const yy=206+i*6
      const a=70+sin(i*1.7)*38
      rect(i%3?rim+'5c':paper+'85',x-a/2+18*sin(i*7),yy,a,3)
      rect(base+'49',-pad+(i*173)%W,yy,135+55*cos(i),3+i/8)
      if(city)for(const t of [78,186,815])rect(i%3?'#f6a3d358':'#6cddff81',t+13*sin(i),yy,64*sin(i*3),6)
    }
    if(camp)rect(base,-pad,350,W,39)
    if(!desk&&!sea){
      for(const side of [1,-1]){
        place(side===1?-8:968,0,side*1.1,()=>{
          path(base,'M-150 178 Q-37 155 67 198 Q115 213 142 209 L279 267 350 345 368 370 H-152Z')
          if(jade){
            for(let j=0;j<7;j++){
              const x=31+j*48,y=223+j*16+31*cos(j)
              oval(j%2?'#337069':'#164748',x,y,63,23,.08)
              route('#81b27a',2,x-41,y+3,x,y-3,x+11,y-12)
              if(j%2===0)blossom(x,y-6,1.2)
            }
          }else if(frost){
            for(let j=0;j<8;j++)spire(1+j*42,293+j*9,187-j*11,1.65,j===4)
          }else if(sand){
            for(let j=0;j<4;j++)path(j%2?'#ae4643':'#7c3141','M-124 '+(181+j*37)+' q186 -22 387 84 L400 370 H-132Z')
          }else{
            for(let j=0;j<8;j++){
              const x=15+j*35,y=190+j*17+cos(j)*18
              rect('#141631',x,y,42,181);rect('#dd58b1',x,y,36,3)
              rect('#65e5ee',x+23,y+7,4,22)
            }
          }
        },0,1)
      }
    }
  }
  // The fabric is an inlay below the interactive items and shelves. Its
  // motifs are larger than one cell and never resemble an individual target.
  function fabric(){
    g.save()
    g.clip(new Path2D('M135 130 H825 Q838 130 840 144 L892 410 Q894 428 879 428 H81 Q65 428 68 411 L120 144 Q123 130 135 130Z'))
    rect(tint(117,437,mass,base),60,120,840,310)
    if(jade){
      for(const [x,y,k] of [[102,251,1.2],[298,414,1.4],[808,222,2.2],[159,387,1],[661,348,.8]]){
        place(x,y,k,()=>{
          path('#90b47556','M0 0 L83 -37 C46 -109 -114 -62 -94 13 Q-78 74 16 62 Q98 52 99 -13Z')
          for(let i=-3;i<4;i++)route('#ffe8a946',1,0,0,75*cos(i*.88),44*sin(i*.88))
        })
      }
      for(let i=0;i<3;i++)place(393+i*71,193+i*70,1,()=>{
        stroke('#bce9cf5d',3,'M-330 -12 C-96 123 63 -116 351 28')
      })
    }else if(frost){
      for(let j=0;j<4;j++)for(let i=0;i<8;i++){
        const x=23+i*124-27*j,y=121+j*83
        route((i+j)%2?'#9ceaff45':'#5689d650',0,x,y,x+122,y,x+96,y+83)
        route('#c9ecfb38',0,x,y,x+96,y+83,x-27,y+83)
      }
      path('#bdefff70','M758 123 L416 359 248 435 424 348 632 178 558 258Z')
      path('#99deff44','M404 344 L370 266 266 216 360 251 373 199 368 255Z')
    }else if(sand){
      for(let j=0;j<4;j++){
        const y=109+j*93
        rect(j%2?'#87353b':'#9f4346',64,y,845,94)
        rect('#f8ca7f57',64,y+5,845,3)
        rect('#f8ca7f41',64,y+10,845,2)
        for(let i=0;i<4;i++)place(65+i*285+(j%2?144:0),y+53,1,()=>{
          path('#d47d5159','M-126 0 L-90 -10 H-52 V-22 H-24 L0 -32 24 -22 H52 V-10 H90 L126 0 90 10 H52 V22 H24 L0 32 -24 22 H-52 V10 H-90Z')
          path('#68203c88','M-60 0 L0 -18 60 0 0 18Z')
        })
      }
    }else{
      path('#557cef35','M109 159 L364 126 740 433 534 440Z M412 116 L585 114 935 363 935 439 841 439Z')
      for(let j=0;j<5;j++){
        const x=157+165*j
        path(j%2?'#f574c229':'#65ffff2d','M'+x+' 130 h118 l-220 303 h-120Z')
        route('#d2cfff36',5,x+44,130,x-175,432)
      }
    }
    if(print)rect(tint(130,430,'#f3dfb02e','#fae9af00','#080f2030'),60,120,840,310)
    g.restore()
  }
  function seabed(){
    g.save()
    g.beginPath();g.rect(0,118,960,350);g.clip()
    g.globalAlpha=print?.32:.39
    const dim=city?'#5134a1':'#082c50'
    if(jade){
      for(const x of [165,487,860]){
        place(x,476,x===487?1.23:.76,()=>{
          path(dim,'M-75 0 L-69 -14 -44 -23 -32 -176 H19 L43 -25 68 -20 77 0Z')
          for(let i=0;i<4;i++){
            const y=-72-38*i
            place(0,y,1-i*.10,()=>{
              path(dim,'M-88 2 Q-61 4 -24 -28 H12 Q39 2 85 -3 L40 14 H-51Z')
              rect('#73cebc',-21,-11,4,17);rect('#73cebc',-10,-11,4,17)
            })
          }
          route(dim,5,-4,-212,-4,-254)
        },-.12)
      }
    }else if(frost){
      path('#16456f','M0 479 V315 Q173 166 337 291 T644 297 Q807 218 960 292 V487 H793 V397 Q721 268 539 396 V476 H425 Q370 210 94 384 V479Z')
      path('#80bfdd87','M0 316 Q173 166 337 291 L209 270 285 313 152 267 66 312Z M566 338 Q799 173 960 291 L788 255 701 321 745 282Z')
      for(let j=0;j<8;j++){
        const x=j*121+16,y=167+35*cos(j)
        route('#b4ffff5e',0,x,118,x+52,y+13,x+130,118)
        route('#deffff47',0,x,118,x+33,131,x+52,y+13)
      }
    }else if(sand){
      for(let i=0;i<4;i++)place(91+i*208,446-i*7,1.2,()=>{
        path(dim,'M-92 42 V-123 L-64 -136 V-166 H72 V-135 L100 -107 V44 H54 V-65 Q4 -161 -35 -65 V42Z')
        rect('#dfac7d',-64,-159,132,7)
        rect('#b4866c',-76,-120,12,109)
        path(dim,'M-31 -151 L7 -229 38 -155Z')
      },(i-1.7)*.12)
    }else{
      for(let j=0;j<4;j++)place(132+j*230,417,1,()=>{
        stroke('#8b56cc',22,'M-126 68 V-30 C-125 -219 118 -212 121 -63 V72')
        stroke('#75cfff',4,'M-126 68 V-30 C-125 -219 118 -212 121 -63 V72')
        rect('#322b79',-12,-159,20,220)
      })
    }
    g.restore()
  }
  function build(){
    const plate=new OffscreenCanvas(Math.ceil(W*resolution),Math.ceil(H*resolution))
    const c=plate.getContext('2d')
    if(!c)return false
    g=c;g.scale(plate.width/W,plate.height/H);g.translate(pad,0)
    g.lineJoin='round';g.lineCap='round'
    g.save();g.beginPath();g.rect(-pad,0,W,sky);g.clip()
    g.scale(1,desk||sea?sky/horizon:1);skyArt();g.restore()
    // Fade the two room recesses into the original curtains; never lay a
    // bright horizontal edge across them.
    if(desk){
      g.save();g.globalCompositeOperation='destination-out'
      const fade=tint(61,108,'#00000000','#000000ff')
      rect(fade,0,61,112,47);rect(fade,848,61,112,47)
      g.restore()
    }
    if(desk)fabric()
    if(sea)seabed()
    cache=plate
    g=null
    return true
  }
  function crane(k){
    // White folded wings with a second shadow fold.
    path('#364357','M-61 6 L13 -6 60 10 13 18Z')
    path('#fff9dc','M-71 -4 L-20 -2 39 -29 22 0 57 9 4 12 -18 7Z')
    path('#85aaa4','M-19 3 L39 -29 22 0 14 11Z')
    place(-5,5,1,()=>{
      path('#f8a77d','M-4 3 L-26 -52 26 -4Z')
      path('#fff8d9','M-4 3 L-63 -47 25 -10Z')
      path('#df6449','M-63 -47 L-43 -39 -34 -23Z')
    },0,k)
    path('#fff7d2','M6 6 L40 -21 51 -18 38 -15 26 5Z')
    path('#c94a36','M40 -22 L59 -14 48 -15Z')
  }
  function chime(t){
    for(let j=0;j<5;j++){
      const x=17*(j-2),y=52-11*Math.abs(j-2)
      const dx=x+6*sin(t+j)
      route('#ffe495',2,x,-21,dx,y)
      place(dx,y,.75,()=>{
        path('#264a97','M-11 -8 L0 -25 11 -8 0 15Z')
        path('#7ee4ff','M-9 -8 L0 -20 9 -8 0 11Z')
        path('#ffffff','M0 -20 L-9 -8 0 11Z')
      })
    }
    path('#295096','M-54 -16 L-32 -31 H32 L54 -16 32 -4 H-32Z')
    path('#ffd286','M-52 -16 H52 L32 -10 H-32Z')
    path('#fdf6de','M-33 -31 L0 -56 32 -31Z')
  }
  function glider(t){
    path('#702b3c','M-76 11 Q-13 -65 77 -12 L22 13 -8 10 -33 34Z')
    path('#fff1b1','M-76 11 Q-32 -67 77 -12 Q23 -27 -76 11')
    path('#d33c37','M-75 10 Q-17 -19 60 -17 Q-2 -1 -75 10')
    for(const b of [-1,1])route('#75273b',2,-13,7,-10+b*50,-12,-5+b*14,31)
    path('#713246','M-26 21 H14 L5 34 H-16Z')
    rect('#f9be5c',-22,24,28,4)
    stroke('#d33c37',5,'M-52 8 q-22 37 -62 '+(17+9*sin(t)))
  }
  function jelly(t){
    for(let i=-2;i<=2;i++){
      const dx=sin(t+i)*19
      stroke(i%2?'#52fff1':'#ff8eba',i%2?4:6,'M'+(i*19)+' 0 c-'+(15+i)+' 30 '+(29+dx)+' 39 '+(6+dx)+' '+(56+7*cos(i)))
    }
    path(tint(-58,10,'#fdf3ca','#ec78e0','#7657de'),'M-68 8 C-58 -81 46 -86 68 7 Q0 33 -68 8Z')
    path('#80f6fd','M-68 8 Q-47 -57 -8 -53 Q-42 -29 -34 14Z')
    path('#ffffffad','M-10 -53 Q26 -57 46 -29 Q7 -39 -10 -36Z')
    oval('#fff5cd',0,8,67,13)
    oval('#4f3379',0,9,58,9)
    oval('#9bffff',0,8,33,7)
  }
  // One moving subject in the middle distance. No flight direction, number
  // or cue corresponds to a correct answer. Inputs remain entirely private.
  function mobile(s,t){
    const progress=s.score/target
    const wide=desk||sea
    const stage=story&&s.phase==='reply'?.5:0
    const x=wide?164+progress*618:story?357+238*(s.score+stage)/target:
      s.phase==='run'?699-134*Math.min(1,s.x/(s.finish||1)):644+119*progress
    const y=wide?54:story?66:65
    const k=wide?.64:story?.94:1.04
    const a=moving?sin(t*.79)*15:0
    const b=moving?sin(t*1.26)*5:0
    g.save()
    try{
      g.beginPath();g.rect(0,0,960,sky);g.clip()
      if(night&&!low)radiance(shine,x+a,y+b,k*97)
      place(x+a,y+b,k,()=>{
        if(jade)crane(.78+.35*cos(t*2))
        if(frost)chime(t)
        if(sand)glider(t)
        if(city)jelly(t)
      },.04*sin(t*1.32))
    }finally{g.restore()}
    if(sea&&!low){
      const dx=s.atCamp?0:(s.x-480)*.25
      const z=s.load>0?1.23:.85
      place(466+(moving?sin(.45*t)*181:0)-dx,s.atCamp?365:300,z,()=>{
        const beat=12*sin(1.34*t)
        g.globalAlpha*=.38
        path('#16315d','M-118 51 Q-62 '+(-97+beat)+' 22 -21 Q56 -36 76 -23 Q128 -36 126 -66 Q154 -45 134 -9 Q102 17 31 11 Q-13 -3 -118 51')
        path('#86dadd','M-93 31 Q-53 -26 -6 -17 Q-39 -14 -93 31')
        stroke('#1c3561',4,'M112 -12 Q174 -34 215 '+(-61-beat))
      })
    }
  }
  function install(ctx,s,t){
    if(!cache){
      try{if(!build())disabled=true}
      catch{disabled=true;g=null}
      if(disabled)return false
    }
    g=ctx
    g.save()
    try{
      const drift=camp&&moving?Math.max(-pad,Math.min(pad,(s.phase==='run'?1-2*s.x/(s.finish||1):.5-s.score/target)*135)):0
      g.drawImage(cache,Math.round(drift)-pad,0,W,H)
      g.lineCap='round';g.lineJoin='round'
      mobile(s,moving&&Number.isFinite(t)?t:0)
    }finally{g.restore();g=null}
    return true
  }
  let dest,view,stage,applied,stamp,state,first,x0
  function drawScene(ctx,scene,seconds=0){
    if(disabled||typeof scene.snapshot!=='function'){scene.draw(ctx);return false}
    if(dest!==ctx){
      dest=ctx
      // Only one hook: a verified cached background, or the sea's base
      // gradient. A missing or unexpected boundary always passes through.
      const ops={
        drawImage(image,...args){
          ctx.drawImage(image,...args)
          if(!stage||sea)return
          const [x,y]=args
          stage=false
          if(args.length!==2||y!==0||image.width!==(camp?1540:960)||
            image.height!==(camp?415:story?340:540)||!Number.isInteger(x))return
          if(first){
            if(first!==image||x!==x0+1540)return
          }else{
            if(camp?x>0||x< -1540:x!==0)return
            if(camp&&x+1540<960){stage=true;first=image;x0=x;return}
          }
          applied=install(ctx,state,stamp)
        },
        fillRect(x,y,w,h){
          ctx.fillRect(x,y,w,h)
          if(!stage||!sea)return
          if(x===0&&y===0&&w===960&&h===125){first=true;return}
          if(first&&x===0&&y===118&&w===960&&h===422){
            stage=false
            applied=install(ctx,state,stamp)
          }
        }
      }
      view=new Proxy(ops,{
        get(o,k){
          if(Object.hasOwn(o,k))return o[k]
          const f=ctx[k]
          return typeof f==='function'?(o[k]=f.bind(ctx)):f
        },
        set(_,k,v){ctx[k]=v;return true}
      })
    }
    state=scene.snapshot();stamp=seconds;first=null;applied=false
    stage=Number.isInteger(state?.score)&&state.score>=0&&state.score<=target&&state.target===target
    try{scene.draw(view);return applied}
    finally{stage=false;first=null;state=null}
  }
  return {summary,drawScene}
}
