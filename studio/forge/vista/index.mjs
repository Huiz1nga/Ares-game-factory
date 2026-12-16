// 原画之上、工作台调色之前。960 × 540 逻辑坐标。只缓存实际用到的远景切片。
export function vistaFor(config) {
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
