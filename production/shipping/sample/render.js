// 第 19 轮内嵌工坊画面、雪山远景与调色。只读取规则快照。
function createPainter(config,rules){
  const {world,seed,pattern,engine,look}=config
  const {min,max,sin,cos,PI,floor,ceil}=Math, tau=2*PI
  const orchard=pattern==='pulse',shop=pattern==='switch',base=pattern==='sweep'
  let s=rules.frame()
  const {names,pads,travel,recipe}=s,price=s.upgrade.price
  const levelMax=()=>s.level===s.maxLevel,rawLimit=()=>s.rawLimit,goodLimit=()=>s.goodLimit
  const restock=()=>s.restock,crop=()=>s.crop,upgradeName=()=>s.upgrade.name
  const order=()=>s.order,blocked=i=>!s.available[i],recommend=()=>s.recommended
  function roll(i) {
    let n=seed+Math.imul(0x9e3779b9,i+1)
    n=Math.imul(n^(n>>>16),0x7feb352d)
    n=Math.imul(n^(n>>>15),0x846ca68b)
    return (n^(n>>>16))>>>0
  }
  // 背景、建筑和道具都是几何绘制。装饰采用独立序号，绘制次数不影响订单。
  let c,backdrop
  const ice=world==='alpine',night=world==='neon',mist=world==='ink',desert=world==='dusk'
  const ink='#233742',cream='#fff4cf',wood='#78412f',pine='#155455',gold='#ffba27'
  const decor=i=>(roll(i+5300)%10000)/10000
  function paint(fill,stroke,w=3){
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
  }
  function group(x,y,k,rot,fn){
    c.save();c.translate(x,y);c.scale(k,k);c.rotate(rot);fn();c.restore()
  }
  function grad(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  function box(f,x,y,w,h,r=0,edge,b){
    if(!r&&!edge){c.fillStyle=f;c.fillRect(x,y,w,h);return}
    c.beginPath();c.roundRect(x,y,w,h,r);paint(f,edge,b)
  }
  function circle(f,x,y,r,t=r,edge,w){
    c.beginPath();c.ellipse(x,y,r,t,0,0,tau);paint(f,edge,w)
  }
  function poly(f,...pts){
    c.beginPath();c.moveTo(pts[0],pts[1])
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
    c.closePath();paint(f)
  }
  function line(f,w,...pts){
    c.beginPath();c.moveTo(pts[0],pts[1])
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
    paint(null,f,w)
  }
  function curve(f,w,x,y,u,v,a,b){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,a,b);paint(null,f,w)
  }
  function label(value,x,y,size=34,color=ink,width=216){
    c.font='900 '+size+'px "Microsoft YaHei UI","PingFang SC",system-ui,sans-serif'
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
    c.fillText(String(value),x,y,width)
  }
  function star(x,y,r,f=cream){
    poly(f,x,y-r,x+r*.23,y-r*.23,x+r*.78,y,x+r*.23,y+r*.23,x,y+r,x-r*.23,y+r*.23,x-r*.78,y,x-r*.23,y-r*.23)
  }
  function conifer(x,y,k,f,snow=false){
    group(x,y,k,0,()=>{
      box(f,-4,-50,8,50)
      for(let i=0;i<3;i++){
        const w=32-i*5,h=-14-24*i
        poly(f,-w,h,-w*.25,h-28,0,h-47,w*.64,h-14,w,h)
        if(snow)poly('#fffdf3',-w*.94,h-5,0,h-49,w*.85,h-6,6,h-16,-3,h-11,-9,h-15)
      }
    })
  }
  function cloud(x,y,k){
    group(x,y,k,0,()=>{
      for(const [a,b,r] of [[-53,-12,18],[-24,-18,28],[8,-25,38],[42,-11,22],[63,-5,12]])
        circle('#fffbea',a,b,r,r*.73)
      box('#fffbea',-88,-10,171,13,7)
      box('#fffbea',-135,-7,37,7,4)
    })
  }
  function sky(){
    const colors=ice?['#378ad1','#87e6f2','#fff8cc']:mist?['#6f9fad','#e1e6d7','#fff3d7']:
      night?['#121943','#6334a7','#f881ad']:['#e96c4c','#ffbc68','#fff0a7']
    box(grad(0,251,...colors),0,0,960,540)
    const sx=night?710:mist?265:ice?505:685,sy=mist?97:89
    if(night){
      for(let i=0;i<90;i++)star(decor(i)*960,decor(100+i)*159,1+decor(i*3)*3,'#fffbd8')
    }
    for(let i=3;i>0;i--)circle(night?'#fb79ce15':'#fff8b52e',sx,sy,51+i*22)
    circle(mist?'#f07558':night?'#ffcf92':'#fff8c7',sx,sy,51)
    if(night)for(let i=0;i<4;i++)box('#a951ab',sx-51,sy+6+11*i,102,1+1.4*i)
    if(!night){
      c.save();c.globalAlpha=mist?.47:.79
      cloud(108,78,.79);cloud(395,52,.66);cloud(874,88,1.12);cloud(616,102,.43)
      c.restore()
    }
    if(ice){
      for(let i=0;i<11;i++){
        const x=i*108-35,y=124-70*decor(321+i)
        poly('#9abacc',x-165,246,x,y,x+166,246)
        poly('#fffef9',x-105,y+115,x,y,x+92,y+102,x+4,y+56,x-12,y+74,x-21,y+56)
      }
      for(const [x,y,w] of [[88,82,149],[276,47,162],[455,99,150],[787,54,180],[925,109,170]]){
        poly('#4876a2',x-w,238,x,y,x+w,243)
        poly('#83b7d1',x-w,238,x,y,x-12,143,x+15,173,x-10,240)
        poly('#f7fcfc',x-w*.66,y+(238-y)*.66,x,y,x+w*.54,y+(238-y)*.54,
          x+15,y+42,x+27,y+64,x-4,y+43,x-19,y+76,x-21,y+49)
        poly('#d4eff4',x,y,x+w*.54,y+(238-y)*.54,x+15,y+42,x+27,y+64,x-4,y+43)
      }
      for(let i=0;i<38;i++)conifer(i*27,260+12*sin(i),.55+decor(254+i)*.56,'#316284',true)
    }else if(desert){
      for(let tier=0;tier<2;tier++)for(let i=0;i<10;i++){
        const x=i*127-82*tier,y=85+44*tier+decor(412+i+tier*9)*74,k=41+decor(13+i)*34
        poly(tier?'#b3644d':'#ce7b52',x-k*1.7,270,x-k,y+68,x-k*.68,y,x+k*.6,y,x+k,y+93,x+k*1.9,270)
        poly(tier?'#d88651':'#e99356',x-k*1.7,270,x-k,y+68,x-k*.68,y,x+k*.12,y,x+16,270)
        line('#ffc771',6,x-k*.7,y,x+k*.6,y)
        line('#ffbc65',3,x-k*.67,y+16,x-k*.3,y+16)
      }
      for(let i=0;i<6;i++)circle(i%2?'#eca14b':'#ffca67',i*190,261+i*3,235,52)
    }else if(mist){
      for(let tier=0;tier<3;tier++)for(let i=0;i<9;i++){
        const x=i*138+tier*28-75,y=45+tier*47+decor(123+tier*8+i)*68
        c.beginPath();c.moveTo(x-138,284)
        c.bezierCurveTo(x-32,227,x-66,y+9,x-8,y)
        c.bezierCurveTo(x+36,y-19,x+11,151,x+135,284)
        paint(grad(y,146,['#79959e','#527987','#295061'][tier],'#e9e8d5'))
        for(let j=0;j<6;j++)line('#f7f3d12f',2,x+j*4-47,y+35,x+j*4-63,y+102)
      }
      for(let i=0;i<3;i++){
        const y=108+31*i,w=30+8*i,x=746
        box('#284855',x-w*.52,y-12,w*1.04,35)
        poly('#162c38',x-w,y-8,x-15,y-6,x,y-23,x+15,y-6,x+w,y-8,x+w-10,y+3,x-w+10,y+3)
        box('#efc384',x-4,y+5,8,12)
      }
      line(ink,4,746,84,746,104)
      curve('#315664',10,351,254,456,136,557,254)
      curve('#315664',3,351,239,456,121,557,239)
    }else{
      for(let j=0;j<2;j++)for(let i=0;i<19;i++){
        const x=i*58-j*21,y=47+63*j+133*decor(i*7+12*j),w=38+30*decor(i+240)
        const edge=i%2?'#f9a2e9':'#54f4ed'
        box(j?'#191c4f':'#483988',x,y,w,250)
        box(edge,x,y,w,3)
        if(i%3===0){box(edge,x+6,y-20,3,20);circle('#ff6ef0',x+7,y-21,3)}
        for(let b=0;b<9;b++){
          if(decor(i*35+b)>.35)box(edge,x+6,y+13+b*15,w*.48,4)
          box('#9c82ee',x+w-11,y+13+b*15,4,7)
        }
      }
      curve('#252557',17,-24,113,500,253,991,102)
      curve('#51fcff',4,-24,105,500,245,991,94)
    }
    const water=ice?['#589eaf','#94ecec']:mist?['#75a49e','#d8dfc3']:night?['#602497','#312875']:['#1da3a0','#89e1b1']
    box(grad(232,76,...water),0,232,960,308)
    for(let i=0;i<65;i++)box(night?i%3?'#7c68c7':'#ff79cc':'#fffbc482',decor(725+i)*960,233+decor(834+i)*54,7+32*decor(415+i),2,1)
    if(desert){
      for(const [x,y] of [[39,178],[940,163],[684,216]]){
        curve('#7f4634',9,x-21,292,x-37,y+59,x,y)
        for(let j=0;j<7;j++)group(x,y,1,j*.58-3.1,()=>poly('#327151',0,0,27,-32,65,-26,84,-7,39,-19))
      }
    }
    if(mist)for(let i=0;i<3;i++){
      const x=i?949-i*16:5
      line('#1b5046',11,x,282,x-11,54+i*28)
      for(let j=0;j<11;j++)group(x-11,68+17*j,1,j%2?2.7:.33,()=>poly('#23574c',0,0,24,-19,58,-20,20,-7))
    }
    box(ice?'#a5c3d3':night?'#252544':'#674139',0,298,960,242)
    for(let i=0;i<18;i++){
      const x=i*58
      box(night?'#372c63':ice?'#7792a0':'#ae7245',x,244,13,62,4)
      box(ice?'#f9fdff':night?'#95fdff':'#ecb774',x-2,241,17,9,4)
    }
    box(night?'#7451b5':'#855441',0,260,960,11)
    box(night?'#7cfff4':cream,0,260,960,3)
    box(grad(282,130,...(night?['#866bbd','#453777']:ice?['#e7fbff','#90b6c5']:['#ffda88','#b67446'])),0,282,960,130)
    for(let i=0;i<29;i++)line('#5e302638',3,61+i*31,282,-104+i*42,415)
    for(let i=0;i<4;i++)box('#74484430',0,305+i*34,960,3)
  }
  function panorama(){
    if(!backdrop&&typeof OffscreenCanvas==='function'){
      const off=new OffscreenCanvas(960,540),g=off.getContext('2d')
      if(g){
        const prev=c;c=g;c.lineCap='round';c.lineJoin='round'
        try{sky();backdrop=off}finally{c=prev}
      }
    }
    if(backdrop)c.drawImage(backdrop,0,0)
    else sky()
    if(ice){
      curve(ink,3,-60,54,460,156,990,7)
      for(let i=0;i<3;i++){
        const t=(s.time*.034+.34*i+.42)%1
        const x=(1-t)**2*(-60)+2*(1-t)*t*460+t*t*990,y=(1-t)**2*54+2*(1-t)*t*156+t*t*7
        line(ink,4,x,y,x,y+17)
        box('#f95241',x-21,y+15,44,35,9,ink,3)
        box('#b3f3f0',x-16,y+21,32,14,5)
        line(ink,3,x,y+21,x,y+35)
      }
    }else if(night){
      const x=1050-s.time*62%1250
      group(x,156-((x-490)**2)*.00025,.74,(490-x)*.00051,()=>{
        box('#c2c9ff',-88,-22,175,28,14,ink)
        for(let i=0;i<7;i++)box('#453583',-74+22*i,-16,17,12,4)
        box('#ff78fa',-74,-3,147,4,1)
      })
    }else for(let i=0;i<4;i++){
      const x=230+(s.time*17+i*57)%650,y=79+19*sin(i*2)+3*sin(s.time+i)
      const dy=10*sin(3*s.time+i)
      curve('#374551',3,x-18,y-dy,x-8,y-8,x,y+4)
      curve('#374551',3,x,y+4,x+7,y-8,x+18,y-dy)
    }
  }
  // 所有材料、货架和底部账本使用同一组图形。
  function icon(what,x,y,k=1,rot=0){
    group(x,y,k,rot,()=>{
      if(what==='coin'){
        circle('#d4711e',0,2,21,21,'#874022',2.4)
        circle('#ffec88',0,-1,20,20)
        circle('#ffb225',0,-1,15,15,'#df7816',2)
        star(0,-1,12,'#fff9c6')
      }else if(what==='clock'){
        box('#ffd479',-6,-25,12,8,2)
        circle(cream,0,1,19,19,'#ee972f',4)
        line(ink,4,0,-10,0,2,8,6)
      }else if(what==='raw'){
        if(base){
          poly('#b95a28',-17,-9,6,-19,20,5,-5,19)
          line('#f6a654',6,-15,-7,7,-17)
          line('#77402e',4,-2,13,17,4)
          circle('#ffd693',-10,5,12,14,wood,3)
          circle(null,-10,5,6,8,'#c67e3a',3)
        }else if(shop){
          box('#ffedb0',-17,-12,34,31,8,wood,2.5)
          poly('#f7bc6b',-11,-9,-18,-20,15,-20,10,-9)
          line(wood,4,-13,-10,12,-10)
          circle('#ef8050',0,4,10)
          line(cream,2,0,-4,0,11,-5,6,0,9,5,2)
        }else{
          circle('#d93832',-6,3,13,16,'#7b302a',2)
          circle('#d93832',6,3,13,16,'#7b302a',2)
          circle('#ff5240',-5,1,13,14)
          circle('#ff6950',6,0,11,11)
          line(wood,4,0,-9,-3,-19)
          poly('#83dd49',0,-13,6,-23,21,-23,13,-15)
          circle('#fffad7',-9,-5,4,3)
        }
      }else if(what==='goods'){
        if(shop){
          box('#bc5e35',-21,-6,42,24,5,wood)
          box('#ff9d82',-20,2,40,9,2)
          box(cream,-21,-11,42,13,6)
          circle('#fff4e2',-11,-8,9);circle('#fff4e2',4,-9,10)
          circle('#ea4352',3,-17,7)
          line('#36743b',3,4,-21,9,-26)
        }else if(base){
          for(let j=0;j<3;j++) {
            const y=8-j*11
            box('#f7b355',-21,y,42,11,2,wood,2.6)
            box('#ffde8e',-18,y+2,12,7,1)
            line('#bb5f2d',2,-2,y+4,13,y+4)
          }
          box('#37716f',6,-16,7,38,1)
        }else{
          box('#ffd064',-8,-19,16,22,5,'#843d1e',2)
          box('#f58922',-14,-9,28,30,7,'#843d1e',2.5)
          box('#ffebc5',-14,-2,28,14,1)
          circle('#fb5934',0,4,6)
          box('#ef4733',-10,-23,20,8,2,wood,2)
          line('#fff4be',3,-8,-6,-8,13)
        }
      }
    })
  }
  function wheel(x,y,r,angle){
    group(x,y,r/40,angle,()=>{
      for(let i=0;i<10;i++)group(0,0,1,i*tau/10,()=>box('#704535',-6,-43,12,19,3))
      circle('#e69232',0,0,36,36,wood,5)
      circle('#633c35',0,0,25)
      for(let i=0;i<6;i++)group(0,0,1,i*tau/6,()=>box('#ffbc57',-4,-27,8,25))
      circle('#ffdf82',0,0,9,9,wood,2)
    })
  }
  function crate(x,y,w,h){
    box('#8b492e',x-w/2,y-h,w,h,6,wood,4)
    for(let j=0;j<2;j++)box(j?'#c0703c':'#ee9b43',x-w/2+3,y-h+j*h/2+2,w-6,h/2-4,2)
    for(const a of [-1,1]){
      box('#ffbd63',x+a*(w/2-10)-6,y-h,12,h,2)
      circle(wood,x+a*(w/2-10),y-h+6,2.5)
    }
  }
  function supply(){
    if(orchard){
      line(wood,35,103,299,103,197)
      line('#a5613c',15,99,296,98,200)
      line(wood,15,98,232,57,191,140,204,165,160)
      group(110,169,1,s.age<.36&&s.event==='collected'?.055*sin(s.age*40):.017*sin(s.time*2),()=>{
        for(const [x,y,r] of [[-40,15,55],[48,8,53],[0,-16,70],[1,31,41]]){
          circle('#1c5347',x,y+7,r)
          circle('#34824b',x,y,r)
          circle('#68af42',x-4,y-13,r*.9)
          circle('#a6cf46',x-8,y-28,r*.63,r*.49)
        }
        for(let i=0;i<26;i++)group(decor(1011+i)*139-66,decor(1064+i)*88-50,1,i,()=>circle(i%2?'#519140':'#a2d951',0,0,10,5))
        const m=1-s.regrow/1.95
        for(const [x,y] of [[-58,-7],[2,-45],[51,-9],[-12,6],[27,25],[-43,35]])
          icon('raw',x,y,.16+.76*m)
        if(s.regrow>0){
          box(ink,-70,6,140,20,9)
          box('#aff064',-66,10,max(3,m*132),12,6)
        }
      })
      crate(95,304,112,45)
      if(!s.regrow)for(let i=-1;i<=1;i++)icon('raw',95+i*28,253,.78,i*.16)
    }else if(shop){
      box('#fff5cd',56,159,103,129,17,wood,5)
      poly('#db6e3f',33,168,106,87,181,168)
      line(wood,6,33,168,106,87,181,168)
      for(let j=0;j<4;j++)group(106,163,1,s.time*.78+j*PI/2,()=>{
        box(wood,-3,-93,7,93)
        box(cream,0,-92,23,65,2,'#945237',3)
        for(let i=0;i<4;i++)box('#dda054',1,-38-i*14,20,3)
      })
      circle('#f9b12d',106,163,16,16,wood,5)
      icon('raw',64,259,1.48,-.22);icon('raw',112,257,1.64,.18)
      crate(95,309,146,37)
    }else{
      conifer(76,265,1.65,'#26634d',ice)
      conifer(144,272,1.25,'#38784c',ice)
      conifer(121,245,1.6,'#1a5944',ice)
      for(const [x,y] of [[57,279],[102,279],[147,279],[80,236],[124,236],[98,198]])
        icon('raw',x,y,1.58,.08)
      line('#ddb36b',8,55,265,89,218,101,213,148,256)
    }
  }
  function plant(){
    const active=s.at===1&&s.event==='made'&&s.age<.65
    const u=active?sin(PI*s.age/.65):0
    group(344,301,1,0,()=>{
      box(wood,14,-190,31,94,6)
      box('#bb6342',18,-190,18,93,4)
      box(wood,7,-192,44,17,5)
      box('#e88c48',8,-191,41,8,3)
      for(let j=0;j<3;j++){
        const v=(s.time*.56+j/3)%1
        circle('#fffdeaa6',30+v*18*sin(s.time*1.7+j),-198-61*v,7+v*14)
      }
      box('#724530',-94,-38,182,42,8,wood,5)
      box('#be7341',-96,-38,192,14,4)
      const fill=s.level?'#14786c':night?'#0f6677':'#246277'
      if(base){
        box(fill,-81,-158,136,115,14,ink,5)
        for(let j=0;j<3;j++)box('#358696',-77,-150+j*17,116,8,3)
        wheel(-5,-67,58,s.time*.36+u*6)
        box('#da8644',-90,-49,170,17,3,wood)
        if(s.level===2)wheel(68,-116,32,-s.time*.72-u*6)
      }else{
        box(fill,-77,-147+u*8,149,112-u*8,22,ink,6)
        box('#56aa99',-71,-147+u*8,18,94-u*8,8)
        box('#f5a843',-88,-164+u*8,169,26,9,wood,5)
        box('#ffe082',-83,-161+u*8,156,7,4)
        if(shop){
          box(wood,-60,-115,97,68,30,ink)
          box(grad(-108,56,'#fe5836','#ffdc51'),-52,-108,80,54,18)
          icon('goods',-10,-80,1.07,0)
        }else{
          box('#48372f',-56,-115,90,76,10,ink)
          box('#9e9b7b',-18,-130,20,32+u*35,2)
          box('#ffc459',-47,-107+u*27,77,18,3,wood)
          icon('raw',-8,-62,.92-.31*u)
        }
        wheel(59,-89,35,s.time*.35+u*5)
        if(s.level)wheel(-69,-119,27,-s.time*.48-u*6)
      }
      if(s.level){
        line('#e4a831',6,-73,-154,-73,-205)
        poly('#fc4658',-71,-206,-19,-193,-71,-177)
        star(-55,-192,9)
      }
      for(let i=0;i<min(4,s.goods);i++)icon('goods',-63+30*i,-8,.76)
    })
  }
  function face(x,y,k,chef){
    group(x,y,k,0,()=>{
      const fur=chef?'#fff3d8':(s.score+s.rejected)%2?'#ee9751':'#ffc97d'
      for(const d of [-1,1]){
        if(chef){
          poly(wood,d*34,0,d*31,-44,d*6,-23)
          poly(fur,d*31,-6,d*28,-37,d*6,-18)
          poly('#f39e86',d*27,-16,d*26,-30,d*15,-18)
        }else{
          circle(fur,d*25,-23,14,14,wood,4)
          circle('#c67451',d*25,-23,7)
        }
      }
      circle(fur,0,0,36,29,wood,3)
      if(chef){
        poly('#ef9550',-10,-26,2,-29,-3,-12)
        poly('#ef9550',4,-28,17,-25,8,-13)
      }
      circle('#fff5db',0,10,17,11)
      for(const d of [-1,1]){
        circle('#fc9584',d*24,9,7,4)
        circle(ink,d*15,0,4,s.time%3.1>3?1:6)
        if(s.time%3.1<=3)circle('#ffffff',d*15-1,-2,1.5)
        curve(ink,2,0,10,d*5,15,d*8,10)
      }
      circle(ink,0,6,4,3)
    })
  }
  function stall(){
    for(const a of [-1,1])box(wood,578+a*75-5,209,11,97,4)
    box('#96502c',494,255,168,49,7,wood,4)
    for(let j=0;j<9;j++)box(j%2?'#ffb34b':'#ffca72',498+j*18,259,17,41,3)
    const bump=s.at===2&&s.age<.5?12*sin(tau*s.age):0
    face(578,239-2*sin(s.time*2)-bump,.94,false)
    box('#9d5737',484,257,189,17,6,wood,4)
    box('#ffdd83',484,256,189,7,4)
    for(let j=0;j<7;j++){
      const x=475+j*29.5,y=512+j*19,f=j%2?'#fff5ce':night?'#fb458d':'#ef5143'
      poly(f,x,198,x+30,198,y+20,160,y,160)
      box(f,x,193,30,18,7)
    }
    line(wood,4,513,159,643,159)
    const o=order(),yy=125+2*sin(s.time*2.7)
    group(593,yy,1,0,()=>{
      poly(ink,-19,19,-2,44,14,19)
      box(o.blocked?'#ffcf98':cream,-105,-31,210,62,20,ink,4)
      poly(o.blocked?'#ffcf98':cream,-15,22,-2,37,8,22)
      if(o.blocked)label('先'+upgradeName(),0,0,35)
      else if(shop){
        label('预算',-58,0,31);icon('coin',7,0,.83);label(o.budget,59,0,39,o.accepted?ink:'#b4361c')
      }else{
        icon('goods',-77,0,.85)
        label('×'+o.units,-34,0,32)
        icon('coin',20,0,.76);label('+'+o.reward,65,0,33,'#167153')
      }
    })
  }
  function building(){
    const ready=s.level>0
    const pop=s.event==='expanded'&&s.age<.65?1+.09*sin(s.age*PI/.65):1
    group(810,302,pop,0,()=>{
      if(!ready){
        for(const x of [-70,54]){
          box('#965334',x,-127,17,126,4,wood,3)
          box('#f2b864',x+2,-125,6,122,2)
        }
        line(wood,15,-52,-84,52,-13)
        line('#ffbf70',9,-52,-84,52,-13)
        for(let i=0;i<2;i++)box('#eca65b',-84,-122+34*i,170,24,4,wood,4)
        for(let i=0;i<2;i++)crate(-43+i*70,2,71,47)
        circle(pine,0,-106,36,36,cream,5)
        line(cream,10,0,-124,0,-88);line(cream,10,-18,-106,18,-106)
        if(base){icon('raw',-42,-42,.87);label('2',-5,-46,32,cream)}
      }else{
        box(wood,-77,-120,147,121,8)
        for(let i=0;i<8;i++) box(i%2?'#e7a24d':'#fbc06a',-72+i*17,-116,16,110)
        box('#92502d',-33,-72,66,72,4,wood,4)
        line('#fac681',5,-29,-67,28,-6)
        if(s.level===2){
          box('#1a6570',-86,-176,159,64,7,ink,4)
          for(let i=-1;i<2;i++)box('#ffe790',i*43-19,-158,30,29,5,ink)
        }
        const ry=s.level===2?-177:-118
        line(wood,6,0,ry,0,ry-70)
        poly('#ee4c35',0,ry-69,47,ry-55,0,ry-40)
        poly(wood,-104,ry+16,-6,ry-46,97,ry+16)
        poly('#377777',-99,ry+9,-6,ry-48,92,ry+9)
        line('#74c5a6',6,-99,ry+9,-6,ry-48,92,ry+9)
        if(shop)icon('goods',-4,-82,1.2)
        else wheel(0,-88,32,-s.time*.57)
        for(let i=0;i<s.level;i++)crate(-57+i*63,4,62,32)
      }
    })
  }
  function courier(){
    const motion=sin(PI*s.move/travel)
    const hit=s.age<.35&&s.at===s.selected?sin(PI*s.age/.35):0
    const x=s.x+55, y=302-26*motion-7*hit+2*sin(s.time*3)
    circle('#44261a65',x,343,49-11*motion,10)
    group(x,y,1.03,(s.selected%2?1:-1)*motion*.16,()=>{
      curve(wood,15,14,25,52,41,46,11)
      curve('#fa953f',10,14,25,52,41,46,11)
      for(const d of [-1,1])circle(ink,d*14,33+motion*d*6,12,9)
      box('#0a8a82',-27,-6,54,41,15,ink,4)
      box('#fff0be',-12,8,24,20,7)
      for(const d of [-1,1])circle(cream,d*25,13-12*hit,9,10,wood,2)
      box('#ff5940',-26,-5,52,14,4)
      face(0,-19,1,true)
      if(s.raw||s.goods)icon(s.goods?'goods':'raw',0,16,.55)
    })
    const py=227-6*sin(s.time*4)-22*motion
    poly(ink,x-21,py-4,x+21,py-4,x,py+18)
    poly(gold,x-17,py-2,x+17,py-2,x,py+14)
  }
  function effects(){
    const a=s.age
    if(a>=.8||!s.event||s.event==='closed')return
    const x=pads[s.at],fail=s.event==='blocked'||s.event==='rejected'
    if(!fail)for(let j=0;j<9;j++){
      const t=j*tau/9,r=33+66*a
      star(x+r*cos(t),273+r*sin(t)-a*76,8*(1-a),j%2?'#fff':'#ffdc42')
    }
    if(s.event==='collected'||s.event==='bought'||s.event==='made'||s.event==='sold'){
      const kind=s.at===0?'raw':s.at===1?'goods':'coin'
      const u=min(1,a/.52),dest=s.at===0?535:s.at===1?767:300
      if(u<1)icon(kind,x+(dest-x)*u,252+231*u-133*sin(PI*u),1.26,-.5+u)
    }
    if(s.at!==2||fail||s.event==='sold'){
      group(x,(s.at===2?199:132)-29*a,1,0,()=>{
        c.globalAlpha=min(1,(.8-a)*4)
        box(fail?'#b43629':pine,-57,-26,114,52,19,cream,3)
        label(fail?(s.event==='rejected'?'−4秒':'!'):s.event==='expanded'?'升级':'+'+s.amount,0,0,31,'#fff')
      })
    }
  }
  function yard(){
    for(const x of pads)circle('#57372845',x-13,306,99,13)
    circle('#fff3a681',s.x,324,104,24)
    circle(null,s.x,324,105,24,cream,4)
    supply();plant();stall();building()
    for(let i=0;i<4;i++)if(ice)circle('#f1fbff',pads[i]-63,307,44,7)
    courier()
    effects()
  }
  function counters(){
    box('#6e3e2e',0,363,960,177)
    box('#fbd58a',0,358,960,9)
    box('#945231',0,367,960,78)
    const o=order()
    for(let i=0;i<4;i++){
      const selected=s.selected===i,x=pads[i],y=selected?389:397
      const available=!blocked(i),next=recommend()===i
      const bg=selected?(s.pending?'#ffdb76':'#ffca3f'):available?'#fff4d7':'#e2caa6'
      const color=selected||available?ink:'#705347'
      const labelName=i===3?(levelMax()?(s.bonus>=s.invested?'已回本':'已升级'):upgradeName()):names[i]
      box(wood,x-110,y-32,220,78,17,wood,4)
      box(bg,x-110,y-36,220,72,17,selected?cream:wood,selected?5:3)
      box(selected?'#ffe985':'#ffffff62',x-98,y-31,196,5,3)
      if(selected)poly(bg,x-16,y-34,x,y-49,x+16,y-34)
      if(next&&!selected&&s.status==='playing'){
        circle('#086657',x-94,y-28,14,14,cream,3)
        line('#e6ffe0',4,x-99,y-28,x-95,y-24,x-88,y-32)
      }
      if(i===0){
        label(labelName,x-51,y,36,color)
        if(s.regrow>0){icon('clock',x+15,y,.73);label(ceil(s.regrow),x+60,y,34,color)}
        else if(shop){icon('coin',x+13,y,.78);label('−'+restock(),x+61,y,32,color)}
        else label('+'+min(crop(),rawLimit()-s.raw),x+49,y,37,color)
      }else if(i===1){
        label(labelName,x-49,y,36,color)
        icon('raw',x+17,y,.8)
        label('×'+recipe,x+64,y,31,color)
      }else if(i===2&&shop){
        label(labelName,x-51,y,36,color)
        icon('coin',x+16,y,.77)
        label(''+o.listed,x+61,y,36,o.accepted?color:'#aa3021')
      }else if(i===2){
        label(o.blocked?'待扩建':o.premium?'交大单':labelName,x,y,36,color)
      }else if(levelMax())label(labelName,x,y,36,color)
      else{
        label(labelName,x-51,y,36,color)
        icon('coin',x+13,y,.78)
        label('−'+price,x+62,y,32,color)
      }
    }
    box(grad(441,95,'#163e46','#102b3b'),0,441,960,99)
    box('#f9bf62',0,441,960,4)
    const stats=[['clock',ceil(s.remaining)+'秒'],['coin',s.coins],['raw',s.raw+'/'+rawLimit()],['goods',s.goods+'/'+goodLimit()]]
    for(let i=0;i<4;i++){
      const x=120+i*240,hit=s.event!=='blocked'&&s.event!=='rejected'&&s.age<.34&&(i===1&&s.at>=2||i===2&&s.at===0||i===3&&s.at===1)
      if(i)box('#fcf3db40',x-120,462,3,55,2)
      icon(stats[i][0],x-60,491,1.23+(hit?.2*sin(PI*s.age/.34):0))
      label(stats[i][1],x+24,491,42,i===0&&s.remaining<11?'#ff8870':i===1?'#ffdf76':'#fffbed',130)
    }
  }
  function draw(ctx){
    c=ctx
    c.save()
    try{
      c.beginPath();c.rect(0,0,960,540);c.clip()
      c.lineCap='round';c.lineJoin='round'
      panorama()
      yard()
      counters()
    }finally{c.restore();c=null}
  }
  const vista=worldLayer(config),brush=brushes(look,engine),guard=protect(config,rules.snapshot)
  return ctx=>{
    s=rules.frame()
    vista.drawScene(ctx,{draw},s.time)
    guard?.capture(ctx);brush(ctx,s.time);guard?.finish(ctx)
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
