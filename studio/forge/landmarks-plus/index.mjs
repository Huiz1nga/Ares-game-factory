// Static, locally painted streets. Bind the stock scene for correct occlusion.
// Standalone draw on a transparent surface is a backwards (destination-over) pass.
export function supports(config){
  const {engine,world,pattern='sweep',target=5}=typeof config==='string'?{engine:config}:config||{}
  return ['logic','collect','stealth','sport','quest','duel'].includes(engine)&&
    (world===undefined||['ink','alpine','dusk','neon'].includes(world))&&
    ['sweep','switch','pulse'].includes(pattern)&&[3,5,7].includes(target)
}
export function worldLayer(config,boundScene=null){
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
