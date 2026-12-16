// 仅供本地试片。原场景函数直接取自对应交付版本，未重写玩法。
const rescueGames={workshop:function createScene(config) {
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='workshop'||!['alpine','dusk','ink','neon'].includes(world)||
    !['weight','flow','snap'].includes(feel)||!['pulse','switch','sweep'].includes(pattern)||
    !['normal','easy','hard'].includes(difficulty)||![3,5,7].includes(target)||
    !Number.isInteger(seed)||seed<1||seed>9999) throw new TypeError('工坊配置有误')
  const {min,max,sin,cos,PI,floor,ceil}=Math, tau=2*PI
  const orchard=pattern==='pulse',shop=pattern==='switch',base=pattern==='sweep'
  const names=orchard?['采果','榨汁','交单','精酿']:shop?['进货','烤糕','出售','添炉']:['伐木','锯板','发货','建仓']
  const rawName=shop?'面粉':base?'木料':'苹果',goodName=shop?'蛋糕':base?'木板':'果汁'
  const [travel,repeatDelay,repeatGap]={flow:[11,23,15],snap:[5,15,9],weight:[18,32,24]}[feel]
  const seconds={easy:35+20*target,normal:24+13*target,hard:8+8*target}[difficulty]
  const initial=5, price=base?5:6, maxLevel=base?2:1, recipe=shop?1:2
  const pads=[130,362,598,830]
  function roll(i) {
    let n=seed+Math.imul(0x9e3779b9,i+1)
    n=Math.imul(n^(n>>>16),0x7feb352d)
    n=Math.imul(n^(n>>>15),0x846ca68b)
    return (n^(n>>>16))>>>0
  }
  let s
  function reset(){
    s={status:'playing',score:0,time:0,remaining:seconds,coins:initial,raw:0,goods:0,level:0,
      premium:false,spent:0,invested:0,bonus:0,revenue:0,picked:0,produced:0,shipped:0,
      batches:0,rejected:0,penalty:0,regrow:0,
      selected:0,x:pads[0],from:pads[0],move:0,dir:0,held:0,press:false,pending:false,
      event:'',serial:0,age:10,at:0,amount:0,error:''}
  }
  reset()
  const levelMax=()=>s.level===maxLevel
  const rawLimit=()=>base?4+2*s.level:6
  const goodLimit=()=>base?2+s.level:4
  const gated=()=>base&&s.level<2&&s.score>=2+2*s.level
  const restock=()=>shop?3+roll(70+s.batches)%3:0
  const crop=()=>orchard?(s.batches===0?2+roll(51)%2:1+roll(51+s.batches)%3):base?2+s.level:2
  const batch=()=>s.level===maxLevel?2:1
  const upgradeName=()=>base&&s.level>=1?'建厂':names[3]
  function order(){
    const ticket=s.score+s.rejected
    const budget=shop?(((ticket+roll(17))%2)?7:4):null
    const units=s.premium&&!shop?2:1
    const low=shop?4:4+roll(30+ticket)%2
    const high=shop?7:low*2+1+roll(90+ticket)%2
    const listed=s.premium?high:low,extra=2*s.level*units
    return {units,listed,budget,low,high,extra,reward:listed+extra,
      accepted:!shop||listed<=budget,blocked:gated(),premium:s.premium}
  }
  function blocked(i){
    if(i===0){
      if(s.raw>=rawLimit())return '原料已满，去加工'
      if(shop&&rawLimit()-s.raw<crop())return '进货要两格，先烤糕'
      if(s.coins<restock())return '钱不够，先卖现货'
      if(s.regrow>0)return '果树再生中，稍等一下'
    }else if(i===1){
      if(s.goods===goodLimit())return '成品已满，先交单'
      if(s.raw<recipe)return '还缺'+(recipe-s.raw)+'份'+rawName+'，去'+names[0]
    }else if(i===2){
      if(gated())return '先到右边'+upgradeName()+'再发货'
      if(s.goods<order().units)return '还缺'+(order().units-s.goods)+'份'+goodName+'，去'+names[1]
    }else{
      if(levelMax())return s.bonus<s.invested?'已升满，还差'+(s.invested-s.bonus)+'币回本':'已满级且已回本'
      if(s.coins<price)return '还缺'+(price-s.coins)+'币，先交单'
      if(base&&s.raw<2)return '扩建还缺'+(2-s.raw)+'木，先伐木'
      if(shop&&!s.raw&&!s.goods&&s.coins-price<restock())return '留够进货钱，先进货'
    }
    return ''
  }
  function recommend(){
    if(gated())return s.raw>=2?3:0
    if(s.goods>=order().units)return 2
    return s.raw>=recipe?1:0
  }
  function hint(){
    if(s.status==='won')return '订单完成，结余'+s.coins+'币'
    if(s.status==='lost')return '收市了，还差'+(target-s.score)+'单'
    if(s.error&&s.age<1.45)return s.error
    if(s.pending)return '到位后'+(s.selected===3?upgradeName():names[s.selected])
    if(s.age<1.28&&s.at===s.selected){
      if(s.event==='expanded')return (base?'产能提升':'一次最多两份')+'，每件多赚'+(2*s.level)+'币'
      if(s.event==='sold'&&!s.premium&&!s.invested)return '到账'+s.amount+'币，'+(s.coins>=price?'可去'+upgradeName():'接着备货')
      if(s.event==='sold'&&!s.premium&&s.invested){
        const gap=s.invested-s.bonus
        return '到账'+s.amount+'币，'+(gap>0?'升级还差'+gap+'币回本':'升级已回本')
      }
    }
    if(gated())return s.raw<2?'先伐木，再'+upgradeName()+'解锁订单':'耗2木、5币'+upgradeName()+'解锁订单'
    const o=order()
    if(s.selected===3)return levelMax()?(s.bonus<s.invested?'每件多赚'+(2*s.level)+'，还差'+(s.invested-s.bonus)+'币回本':'已回本，多赚'+(s.bonus-s.invested)+'币'):
      (base?'耗2木，':'一次最多两份，')+'每件多赚2币'
    if(s.selected===2){
      if(shop)return '上限'+o.budget+'，↑报7 ↓报4'+(s.level?'，另奖2币':'')
      return (s.premium?'↓接小单':'↑接大单')+'，交'+o.units+'份得'+o.reward+'币'
    }
    if(shop&&s.selected===0&&!s.raw&&!s.goods&&s.serial)return '进2袋面粉，花'+restock()+'币'
    if(s.selected===1&&s.raw>=recipe)return recipe+'份'+rawName+'做1份'+goodName
    if(!s.serial&&s.selected===0)return shop?'确认进2袋，左右换工位':'确认'+names[0]+'，左右换工位'
    if(recommend()===2)return '货已备好，去'+names[2]+(shop?'，留意预算':s.premium?'，↓接小单':'，↑接大单')
    if(recommend()===1)return '原料够了，去'+names[1]
    if(s.regrow>0)return '果树再生，等'+ceil(s.regrow)+'秒可采'
    return '去'+names[0]+'，凑齐'+recipe+'份再加工'
  }
  function mark(event,n=0,error=''){
    s.event=event;s.at=s.selected;s.age=0;s.amount=n;s.serial++;s.error=error
  }
  function execute(){
    const i=s.selected,reason=blocked(i)
    if(reason){mark('blocked',0,reason);return}
    if(i===0){
      const n=min(crop(),rawLimit()-s.raw),cost=restock()
      s.coins-=cost;s.spent+=cost;s.batches++;s.picked+=n;s.raw+=n
      if(orchard)s.regrow=1.95
      mark(shop?'bought':'collected',n)
    }else if(i===1){
      const n=min(batch(),floor(s.raw/recipe),goodLimit()-s.goods)
      s.raw-=recipe*n;s.goods+=n;s.produced+=n;mark('made',n)
    }else if(i===2){
      const o=order()
      if(!o.accepted){
        s.premium=false;s.rejected++;s.penalty+=4;s.remaining=max(0,s.remaining-4)
        mark('rejected',0,'报价太高，换客扣4秒')
        if(!s.remaining)s.status='lost'
        return
      }
      s.goods-=o.units;s.shipped+=o.units;s.score++
      s.revenue+=o.reward;s.bonus+=o.extra;s.coins+=o.reward;s.premium=false
      mark('sold',o.reward)
      if(s.score===target)s.status='won'
    }else{
      s.coins-=price;s.invested+=price;s.level++
      if(base)s.raw-=2
      mark('expanded',price)
    }
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.time+=dt;s.age+=dt
    s.remaining=max(0,seconds-s.time-s.penalty)
    if(s.remaining<1e-8){
      s.status='lost';s.pending=false;s.remaining=0;mark('closed');return
    }
    s.regrow=max(0,s.regrow-dt)
    if(s.regrow<1e-8)s.regrow=0
    const dir=Number(!!input.right)-Number(!!input.left)
    if(dir!==s.dir){s.held=0;s.dir=dir}
    if(dir){
      const n=s.held++
      if(!n||(n>=repeatDelay&&(n-repeatDelay)%repeatGap===0)){
        s.selected=(s.selected+dir+4)%4
        s.pending=false;s.from=s.x;s.move=travel;s.error=''
      }
    }
    if(!!input.up!==!!input.down&&s.premium!==!!input.up){
      s.premium=!!input.up;s.error=''
    }
    if(s.move>0){
      s.move--
      const u=1-s.move/travel
      const t=feel==='weight'?u*u*(3-2*u):1-(1-u)**2
      s.x=s.from+(pads[s.selected]-s.from)*t
    }
    if(input.action&&!s.press)s.pending=true
    s.press=!!input.action
    if(!s.move&&s.pending){s.pending=false;execute()}
  }
  function snapshot(){
    const {status,score,time,remaining,coins,raw,goods,level,spent,invested,bonus,revenue,picked,
      produced,shipped,batches,rejected,penalty,regrow,selected,x,move,pending,event,serial,amount,age}=s
    return {status,score,target,hint:hint(),pattern,world,feel,difficulty,seed,time,remaining,seconds,
      selected,x,move,pending,travel,repeatDelay,repeatGap,event,serial,amount,age,error:s.error,
      station:selected===3?upgradeName():names[selected],recommended:recommend(),order:order(),raw,rawName,goods,goodName,
      rawLimit:rawLimit(),goodLimit:goodLimit(),recipe,batch:batch(),crop:crop(),regrow,restock:restock(),
      level,maxLevel,upgrade:{name:upgradeName(),price,wood:base?2:0,available:!blocked(3),
        invested,bonus,balance:bonus-invested,paidBack:invested>0&&bonus>=invested},
      coins,revenue,spent,profit:coins-initial,picked,batches,produced,shipped,rejected,penalty,
      available:[0,1,2,3].map(i=>!blocked(i))}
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
  return {step,draw,snapshot,reset}
},
traverse:function createScene(config){
  const {world='alpine',feel='flow',pattern='sweep',difficulty='normal',seed=1,target=5}=config
  const {sin,cos,abs,min,max,floor,ceil,round,hypot,PI,atan2}=Math,TAU=PI*2
  const alpine=world==='alpine',sand=world==='dusk',city=world==='neon',ink=world==='ink'
  const clamp=(n,a,b)=>max(a,min(b,n)),mix=(a,b,t)=>a+(b-a)*t
  function stream(n){
    let v=n>>>0
    return ()=>{v=(Math.imul(v,1664525)+1013904223)>>>0;return v/4294967296}
  }
  const hard={easy:-1,normal:0,hard:1}[difficulty]
  const [ramp,stop]=({flow:[12,8],snap:[6,4],weight:[20,16]})[feel]
  const run=3.75,walk=1.75,sprint=6.5,cap=66-hard*14
  const capture=1.52-.19*hard,chargeRadius=1.45-.12*hard
  const terrain=stream(Math.imul(seed,4517)+377)
  const legs=[]
  let start={x:0,z:0}
  for(let i=0;i<target;i++){
    const d=(pattern==='pulse'?(i%2?20:12.6):15.5)+terrain()*1.4
    const bend=pattern==='switch'?(i%2?-1:1)*3:pattern==='sweep'?3.5*sin((i+1)*.83):cos(2.1*i)*2.35
    const end={x:bend+terrain()*.84-.42,z:start.z+d}
    const mid={x:(start.x+end.x)/2,z:start.z+d/2}
    const side=terrain()<.5?-1:1
    const near={x:mid.x-side*(3.07+terrain()*.29),z:mid.z}
    const spring={x:mid.x+side*(5.32+terrain()*.42),z:mid.z}
    legs.push({start,end,mid,near,spring,side,radius:1.8+terrain()*.14+hard*.085})
    start=end
  }
  const far=start.z
  function center(leg,t,name){
    return mix(leg.start.x,leg.end.x,t)+(leg[name].x-leg.mid.x)*sin(PI*t)
  }
  function road(px,pz){
    const leg=legs.find(l=>l.end.z>=pz)||legs[target-1]
    const t=clamp((pz-leg.start.z)/(leg.end.z-leg.start.z),0,1)
    const err=min(abs(px-center(leg,t,'near')),abs(px-center(leg,t,'spring')))
    return err<=1.56-.12*hard
  }
  const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
  let x,z,vx,vz,yaw,speed,phase,time,tick,score,status,fuel,spent,travel
  let dash,rest,held,dashes,charging,contact,onPath,branches,springs,visited
  let camX,camZ,arm,flash,burstAt,footprints,lastPrint
  function reset(){
    x=z=vx=vz=yaw=speed=phase=time=tick=score=spent=travel=0
    dash=rest=dashes=charging=0;held=contact=false;onPath=true
    status='playing';fuel=cap;branches=Array(target).fill('')
    springs=Array(target).fill(false);visited=0
    arm=6.55;camX=0;camZ=-arm;flash=-5;burstAt=null
    footprints=[];lastPrint=-1
  }
  reset()
  // Separate braking and acceleration. A reversal first spends its braking steps.
  function velocity(v,goal,dt){
    if(v*goal<0)goal=0
    const dv=goal-v, rate=abs(goal)>abs(v)?run/ramp:run/stop
    return v+clamp(dv,-rate*60*dt,rate*60*dt)
  }
  function pulse(where,type){
    burstAt={...where,type};flash=time
  }
  function move(dt,input){
    const dx=Number(!!input.right)-Number(!!input.left)
    const dz=Number(!!input.up)-Number(!!input.down)
    const len=hypot(dx,dz)
    if(input.action&&!held&&len&&rest<=0){
      dash=.82;rest=2.1;dashes++
    }
    held=!!input.action
    // A single action edge starts a short burst. Releasing movement cancels it.
    if(!len)dash=0
    const boost=dash>0
    const maxSpeed=(boost?sprint:dz<0?walk:run)*(onPath?1:.74)
    dash=max(0,dash-dt);rest=max(0,rest-dt)
    const scale=maxSpeed/(len||1)
    const oldX=x,oldZ=z,oldVx=vx,oldVz=vz
    vx=velocity(vx,dx*scale,dt);vz=velocity(vz,dz*scale,dt)
    x+=(vx+oldVx)*dt*.5;z+=(vz+oldVz)*dt*.5
    contact=false
    // Each fork has a solid central outcrop. Preserve tangential velocity on contact.
    for(const leg of legs){
      const a=x-leg.mid.x,b=z-leg.mid.z,r=hypot(a,b)
      if(r>=leg.radius)continue
      const nx=a/(r||1),nz=r?b/r:-1
      x=leg.mid.x+nx*leg.radius;z=leg.mid.z+nz*leg.radius
      const inward=min(0,vx*nx+vz*nz)
      vx-=nx*inward;vz-=nz*inward
      contact=true
    }
    if(abs(x)>10.4){x=clamp(x,-10.4,10.4);vx=0;contact=true}
    if(z< -2.7||z>far+3){z=clamp(z,-2.7,far+3);vz=0;contact=true}
    const stepLength=hypot(x-oldX,z-oldZ)
    speed=stepLength/dt
    travel+=stepLength
    onPath=road(x,z)
    const cost=stepLength*(onPath?1:1.43)+(boost?max(0,speed-run)*dt*1.78:0)
    spent+=cost;fuel=max(0,fuel-cost)
    if(len){
      const turn=atan2(dx,dz)-yaw
      yaw+=clamp(atan2(sin(turn),cos(turn)),-dt*12,dt*12)
    }
    phase+=stepLength*(speed>run+.1?3.15:4.05)
    if(travel-lastPrint>.57&&stepLength>.003){
      lastPrint=travel
      const s=sin(phase)>0?.12:-.12
      footprints.push({x:x+s*cos(yaw),z:z-s*sin(yaw),yaw,age:time,dash:boost})
      if(footprints.length>14)footprints.shift()
    }
  }
  function step(dt,input={}){
    if(status!=='playing'||dt<=0)return
    dt=min(dt,1/30);tick++;time+=dt
    move(dt,input)
    const leg=legs[score],here={x,z}
    if(!branches[score]&&z>=leg.mid.z){
      branches[score]=(x-leg.mid.x)*leg.side>0?'spring':'near'
    }
    if(!springs[score]&&dist(here,leg.spring)<=chargeRadius){
      springs[score]=true;visited++
      fuel=min(cap,fuel+34)
      pulse(leg.spring,'spring')
    }
    if(dist(here,leg.end)<=capture&&speed<.36)charging+=dt
    else charging=0
    if(charging>=.30-1e-7){
      pulse(leg.end,'camp')
      score++;charging=0
      fuel=min(cap,fuel+4)
      if(score===target)status='won'
    }
    if(!fuel&&status==='playing')status='lost'
    const blend=1-Math.pow(.95,dt*60)
    arm=mix(arm,6.55*(1+.12*clamp(speed/sprint,0,1)),blend)
    camX=mix(camX,x*.88+vx*.065,1-Math.exp(-7*dt))
    camZ=z-arm
  }
  function prompt(){
    if(status==='won')return '沿途营灯已全部点亮。'
    if(status==='lost')return '行灯燃尽了，绕去蓝泉补给再出发。'
    const leg=legs[score],side=leg.side>0?'右':'左'
    const meter=' · 灯油 '+ceil(fuel)
    if(dist({x,z},leg.end)<=capture)return (charging?'正在点亮，稍候…':'松开方向，停步点亮营灯')+meter
    if(z>leg.end.z+.5)return '回头找金灯，靠近后停步'+meter
    if(burstAt?.type==='spring'&&time-flash<1.12)return '已补灯油，去金灯旁停步'+meter
    if(contact)return '换个方向，沿小径绕行'+meter
    if(springs[score]||z>=leg.mid.z+.3)return '靠近金灯后松开方向'+meter
    if(fuel<18)return '灯油将尽，去'+side+'侧蓝泉补给'+meter
    return '向前走 · '+side+'蓝泉补给，'+(side==='左'?'右':'左')+'近路'+meter
  }
  function snapshot(){
    const l=legs[score]
    return {status,score,target,hint:prompt(),tick,x,z,vx,vz,speed,yaw,
      fuel,capacity:cap,spent,travel,dash,cooldown:rest,dashes,blocked:contact,onPath,
      charging,chargeRadius,capture,visited,branches:branches.slice(),springs:springs.slice(),
      cameraX:camX,cameraZ:camZ,arm,
      next:l?{goal:{...l.end},spring:{...l.spring},near:{...l.near},rock:{...l.mid,radius:l.radius}}:null}
  }
  // A perspective painter. Background randomness is deliberately disjoint from route generation.
  const horizon=133,focal=611
  const blue=city?'#42ffff':'#22d6eb',gold='#ffc453',ivory='#fff5be',outline='#212439'
  const rng=stream(seed*7871+291)
  const pollen=Array.from({length:city?96:54},()=>[rng(),rng(),rng(),rng()])
  const surface=alpine?['#e5f4f6','#9dbed9','#86aecd','#557fa8']:
    sand?['#ffd584','#df8942','#c25a30','#a94632']:
    city?['#454873','#20254a','#343559','#12192c']:['#c7d8a2','#9aaf85','#6f9982','#40665e']
  const tint=alpine?'#c3edf9':sand?'#ffc67b':city?'#725eae':'#e9e7cd'
  const shade=city?'#081338':ink?'#213838':sand?'#66273b':'#204263'
  let c,skyLayer,baseY
  function box(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function oval(color,x,y,w,h=w,angle=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,TAU);c.fill()
  }
  function poly(color,...xy){
    c.fillStyle=color;c.beginPath();c.moveTo(xy[0],xy[1])
    for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
    c.closePath();c.fill()
  }
  function line(color,width,...xy){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(xy[0],xy[1])
    for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
    c.stroke()
  }
  function curve(color,w,...xy){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(xy[0],xy[1])
    for(let i=2;i<xy.length;i+=6)c.bezierCurveTo(...xy.slice(i,i+6))
    c.stroke()
  }
  function arc(color,w,x,y,r,a=0,b=TAU){
    c.beginPath();c.lineWidth=w;c.strokeStyle=color;c.arc(x,y,r,a,b);c.stroke()
  }
  function grad(y,b,...colors){
    const gr=c.createLinearGradient(0,y,0,b)
    colors.forEach((color,i)=>gr.addColorStop(i/(colors.length-1),color))
    return gr
  }
  function halo(x,y,r,color){
    const gr=c.createRadialGradient(x,y,0,x,y,r)
    gr.addColorStop(0,color);gr.addColorStop(1,color.slice(0,7)+'00')
    box(gr,x-r,y-r,r*2,r*2)
  }
  function star(x,y,w,color){
    poly(color,x,y-w,x+.2*w,y-.24*w,x+.72*w,y,x+.2*w,y+.24*w,x,y+w,x-.2*w,y+.24*w,x-.72*w,y,x-.2*w,y-.24*w)
  }
  function pine(rx,ry,h,color,light){
    c.save();c.translate(rx,ry);c.scale(h/100,h/100)
    line(color,3,0,0,0,-90)
    for(let i=0;i<7;i++){
      const w=21-2.38*i,b=-8-i*11
      poly(color,-w,b,-w*.62,b-10,-w*.46,b-10,0,b-30,w*.67,b-9,w,b-2,w*.5,b-4,3,b+1,-5,b-3)
      if(light)poly(light,0,b-30,w*.72,b-10,w,b-2,w*.5,b-5,2,b-7,5,b-10,-4,b-9)
    }
    c.restore()
  }
  function cloud(r,x,y,w,col){
    c.save();c.translate(x,y);c.scale(w/190,w/190)
    for(let j=0;j<7;j++){
      const a=r()*140
      oval(col,a,-sin(a*.023)*r()*13,15+r()*34,3+r()*5,-.06)
    }
    poly(col,-58,9,105,-5,198,-6,94,3)
    c.restore()
  }
  function snowyPeak(r,x,y,w,h){
    c.save();c.translate(x,y);c.scale(w/180,h/180)
    const path=[]
    for(let i=-18;i<=18;i++){
      const b=i?abs(i)*8.15+6+sin(i*2.1)*6+r()*8:0
      path.push(i*10,b)
    }
    poly(grad(0,180,'#fffadc','#c2ddec','#9dccdf'),...path,185,216,-185,216)
    c.save();c.clip()
    poly(grad(0,192,'#71afd1','#477cb6','#6aa4c6'),-200,-21,6,-12,-13,32,5,47,-11,44,-31,77,-49,93,-45,103,-28,89,-46,136,-96,211,-200,218)
    poly('#6593be',16,39,61,66,97,116,65,91,74,118)
    poly('#fffdf4',-37,11,-50,53,-68,74,-78,109,-65,75,-47,56,-45,42,-6,0)
    for(let i=0;i<39;i++){
      const u=r()*270-135,b=abs(u)*.9+17+r()*47,a=r()*34
      poly(u<0?'#ffffff59':'#6487a546',u,b,u+a*.6,b+a*.9,u+a,b+a,u+6,b)
    }
    c.restore();c.restore()
  }
  function butte(r,x,y,w,h){
    const dark='#98504f',light='#e97848'
    poly(dark,x-w*.86,y+h,x-.56*w,y+h*.6,x-.45*w,y+5,x-.3*w,y+5,x-.28*w,y,
      x+.31*w,y,x+.31*w,y+8,x+.48*w,y+8,x+w*.53,y+h*.49,x+.88*w,y+h)
    c.save();c.clip()
    poly(light,x-.21*w,y,x-.12*w,y+h*.38,x-.19*w,y+h*.7,x-.08*w,y+h,x+w,y+h,x+w,y)
    for(let j=0;j<10;j++)box('#6b343b48',x-w*.5+r()*w,y+5,r()*9+1,r()*h)
    for(let j=0;j<8;j++)box('#ffd47c4f',x-w,y+10+j*12,2*w,r()*3)
    c.restore()
  }
  function tower(r,x,y,w,h,dark){
    box(dark,x,y,w,h)
    box('#15112f55',x,y,w*.28,h)
    box('#f2a6ff8c',x+w-2,y,2,h)
    box(dark,x+w*.19,y-6,w*.63,6)
    if(r()>.5){
      line(dark,1.4,x+4,y,x+4,y-21)
      oval('#ff9378',x+4,y-21,1.4)
    }
    for(let i=3;i<w-4;i+=6)for(let b=5;b<h-7;b+=7)
      if(r()>.56)box(r()>.72?'#ffba72c7':'#72e5ff99',x+i,y+b,2+r()*2,2)
    if(w>40)box('#d746bf',x+w*.28,y+2,3,h*.6)
  }
  function karst(r,x,y,w,h,dark){
    const pts=[]
    for(let i=-20;i<=20;i++){
      const t=i/20
      const a=x+w*(t+sin(i*.7)*.024)
      const b=y+h*(1-(1-t*t)**3+sin(i)*.04+r()*.033)
      pts.push(a,b)
      if(i%4===0&&abs(i)<11)pine(a,b+1,5+r()*13,dark)
    }
    poly(grad(y,y+h,dark,'#e0e5d3'),...pts,x+w,y+h+45,x-w,y+h+45)
    for(let j=5;j<35;j++){
      const a=pts[j*2],b=pts[j*2+1]
      poly(j%3?'#24474620':'#f0f7d438',a,b+1,a+4,b+6,a-3,b+h*.14,a-7,b+h*.54*r())
    }
  }
  function skyline(){
    const r=stream(seed*19+777)
    const colors=alpine?['#1763a6','#43aed7','#b4ecf2','#ffefd2']:
      sand?['#763566','#e76541','#ffb655','#ffe698']:
      city?['#0b1236','#2d2359','#793fa1','#ff878d']:['#b7cdbf','#ece6c9','#fff3d1','#f6ead2']
    box(grad(0,194,...colors),0,0,1180,285)
    const a=city?735:alpine?722:749,b=city?83:alpine?68:94,sun=alpine?28:sand?66:city?50:38
    halo(a,b,sun*3,city?'#c974ffab':ink?'#ffecb856':'#ffe3a1ee')
    oval(ink?'#cc5033':city?'#ade6ff':ivory,a,b,sun)
    if(!ink)arc(city?'#e7a6ff73':'#fff4d979',1,a,b,sun+9)
    if(alpine)arc('#f1fcff42',1,a,b,sun*2.3)
    if(city){
      for(let j=0;j<137;j++)oval('#e3f9ffc7',r()*1180,r()*153,r()*.83)
      oval('#2d225c',a+13,b-4,sun*.86)
      for(let k=0;k<2;k++)for(let x=0;x<1180;){
        const w=12+r()*45,y=43+r()*99+k*48+44*cos(x*.01)
        tower(r,x,y,w,260-y,k?'#322c68':'#594589')
        x+=w+1
      }
      poly('#232953',355,236,376,74,385,55,389,15,395,55,404,73,425,236)
      for(let j=0;j<4;j++){
        oval('#392159',390,66+j*6,30-j*3,5)
        box(j%2?'#7294ea':'#f7abff',364+j*3,67+j*6,52-j*6,1.4)
      }
      line('#ff8cdb',2,389,19,389,44);halo(389,19,10,'#ff3f94')
      box(grad(93,212,'#ab52dd00','#ff80bf63','#7466a0'),0,93,1180,192)
    }else{
      for(let j=0;j<13;j++)cloud(r,r()*1180-66,r()*124,120+r()*210,ink?'#fffef139':sand?'#ffb86166':'#fffee382')
      for(let j=0;j<28;j++){
        const sx=r()*1180,sy=r()*136
        poly('#fffcdd6d',sx,sy,sx+32,sy-3,sx+r()*162+48,sy-8,sx+46,sy-1)
      }
      if(alpine){
        for(let i=0;i<9;i++)snowyPeak(r,i*166,79+r()*47,142,131)
        snowyPeak(r,228,26,238,205);snowyPeak(r,507,74,178,150)
        snowyPeak(r,866,52,184,179);snowyPeak(r,1086,31,197,196)
        box(grad(76,209,'#bfeafd00','#b6deee','#f1eed3'),0,76,1180,201)
        for(let u=0;u<1170;u+=r()*8+4)pine(u,199,24+r()*34+23*sin(u*.013),'#6c9eb2','#a1c7d1')
      }else if(sand){
        for(let i=0;i<13;i++)butte(r,i*106,99+r()*37,53+r()*52,105)
        butte(r,205,55,84,148);butte(r,291,92,41,106)
        butte(r,887,71,96,140);butte(r,978,48,48,159)
        box(grad(103,199,'#ffb06200','#ffb457cc'),0,103,1180,154)
        for(let j=0;j<4;j++){
          const pts=[]
          for(let i=0;i<1190;i+=14)pts.push(i,141+j*15+13*cos(i*.013+j*2)+sin(i*.019)*5)
          poly(grad(133+j*16,187+j*15,'#ffd57e','#cd5430'),...pts,1190,257,0,257)
        }
      }else{
        for(let i=0;i<12;i++)karst(r,i*106,68+r()*69,85+r()*65,115,'#9eb8ac')
        box(grad(80,158,'#efe8c500','#fff6da'),0,80,1180,170)
        for(const [x,y,w,h] of [[56,52,125,159],[237,28,126,190],[387,114,97,92],[842,89,94,139],[932,35,118,187],[1127,69,165,129]])
          karst(r,x,y,w,h,'#497578')
        for(let i=0;i<4;i++){
          const w=19-i*2,y=130-i*14
          box('#335450',403-w*.44,y-11,w*.88,13)
          poly('#344a47',404-w,y-17,396,y-14,403,y-24,410,y-14,403+w,y-17,402+w-5,y-9,410-w,y-9)
          box('#dfaf6a',401,y-7,3,5)
        }
        for(let j=0;j<7404;j++)box(r()>.4?'#23332411':'#fff8e46a',r()*1180,r()*223,1+r()*2,r()+.4)
        box(grad(109,208,'#f7f1dd00','#efefdcec'),0,109,1180,163)
      }
    }
  }

  // Geometry is sampled in world space. A zero elevation at the centre does
  // not flatten the shoulders, which have different silhouettes per setting.
  function ground(a,b){
    if(city)return 0
    const k=clamp((abs(a)-8)*.17,0,1)
    const n=.5+.29*cos(b*.53+seed)+.21*sin(a*.64+seed*3)
    const ridge=alpine?3.4*n*n:sand?1.8*n*n*(3-2*n):2.7*(1-abs(2*n-1))
    return k*ridge+.16*sin(.39*b+seed)+.068*sin(.62*a+.32*b)
  }
  function project(a,b,h=0){
    const sc=focal/max(.35,b-camZ)
    return [480+(a-camX)*sc,horizon+(baseY-ground(a,b)-h)*sc,sc]
  }
  function flat(a,b,offset=0){
    const p=project(a,b,offset)
    return [p[0],p[1]]
  }
  function stoneDisk(ax,az,rx,rz,color){
    const v=[]
    for(let i=0;i<18;i++)v.push(...flat(ax+rx*cos(TAU*i/18),az+rz*sin(TAU*i/18),.016))
    poly(color,...v)
  }
  function land(){
    const left=floor(camX/2)*2
    box(grad(186,512,...surface),0,198,960,360)
    const r=stream(seed+279)
    for(let b=floor(camZ)+36;b>camZ+2;b--){
      const spread=ceil((b-camZ)*.82)+3
      for(let a=left-spread-(spread%2);a<left+spread;a+=2){
        const A=flat(a,b+1),B=flat(a+2,b+1),C=flat(a+2,b),D=flat(a,b)
        const light=(sin(a*42+b*77+seed)+1)*.5
        const i=light<.29?0:light<.74?1:2
        const edge=abs(a)>9
        const tile=surface[edge?2+(i%2):1]
        poly(tile,...A,...B,...C,...D)
        line(tile,1.2,...A,...B,...C,...D,...A)
        if(city){
          line('#6571a28c',1,...D,...A,...B)
          if((b+80)%3===0)line('#9265c650',1.6,...A,...B)
          if(i===0)poly('#819eff0e',...A,...B,...C,...D)
        }else{
          if(i!==1)poly(i===0?'#fff8c52a':'#21385f18',...A,...B,...C)
          if(!edge&&light>.56)poly('#fff6d81d',...A,...C,...D)
        }
      }
    }
    if(!city){
      for(let j=0;j<225;j++){
        const a=r()*34-17,b=r()*(far+12)-4
        if(b<camZ+4||b>camZ+30)continue
        const [u,v,s]=project(a,b)
        if(u<0||u>970)continue
        const size=s*(.1+r()*.42)
        poly(j%2?'#fff3cb59':'#2a3a5829',u,v,u+size,v-s*.047,u+size*.65,v+s*.021,u+size*.25,v+s*.029)
      }
    }
  }
  const trails=legs.flatMap((l,i)=>['spring','near'].map(name=>{
    const points=[]
    for(let k=0;k<=40;k++){
      const t=k/40
      points.push({u:center(l,t,name),b:mix(l.start.z,l.end.z,t),w:1.24-hard*.105+.24*cos(PI*2*t)**6})
    }
    return {points,i,name}
  }))
  function tread(track){
    const {points,name,i}=track
    const wet=name==='spring'
    const trail=city?'#29365b':ink?'#ccb883':sand?'#f9bc67':'#e6f4f4'
    const rim=city?(wet?'#209dac':'#dc8057'):ink?'#a79867':sand?'#d58b4a':'#c3dce6'
    const side=wet?(city?'#6afafa':'#087f98'):(city?'#ffd161':'#b25418')
    const low=points.findIndex(o=>o.b>=camZ+2)
    if(low<0||low>38||points[0].b>camZ+37)return
    const visible=points.slice(low)
    function strip(left,right,color,h){
      const L=[],R=[]
      for(const p of visible){
        L.push(...flat(p.u+p.w*left,p.b,h))
        R.unshift(...flat(p.u+p.w*right,p.b,h))
      }
      poly(color,...L,...R)
    }
    strip(-1.12,1.12,rim,.022)
    strip(-1,1,trail,.026)
    if(city){strip(-.98,-.94,side,.033);strip(.94,.98,side,.033)}
    for(let k=low+1;k<40;k++){
      const {u,b,w}=points[k],s=focal/(b-camZ)
      const [xx,yy]=flat(u,b,.03)
      if(xx< -195||xx>1155)continue
      const sign=k%2?1:-1
      const mag=sin(455*k+i*19)*.29+.58
      if(city&&k%4===0){
        line('#0f1737',1.7,...flat(u-w,b,.04),...flat(u+w,b,.04))
        line('#696e9d',1,...flat(u-w,b-.06,.04),...flat(u+w,b-.06,.04))
      }else if(!city){
        const p=flat(u+w*sign*mag,b,.036)
        oval(k%3===1?'#fff3c658':'#37446426',...p,.1*s*(1+mag),.026*s,.04*sign)
        if(k%3===0)oval('#ffface69',p[0]+s*.16,p[1]+s*.064,.08*s,.012*s)
      }
      if(i===score&&(k===7||k===11||k===15||k===27||k===32||k===36)){
        const dx=(points[k+1].u-points[k-1].u)*.34
        line(side,max(1,.051*s),...flat(u-.23-dx,b-.135,.047),xx,yy-s*.093,...flat(u+.23-dx,b-.135,.047))
      }
    }
  }
  const wear=stream(seed*97+43)
  const flecks=Array.from({length:135*target},()=>({
    a:wear()*19-9.5,b:wear()*(far+7)-3,w:.026+wear()*.128,lit:wear()>.46
  }))
  function surfaceDetails(){
    for(const f of flecks){
      if(f.b<camZ+4.2||f.b>camZ+23)continue
      const [x,y,s]=project(f.a,f.b,.043)
      if(x<0||x>960)continue
      const w=s*f.w
      if(city){
        if(f.lit)box('#9ddcfa44',x,y,w,.91)
        else box('#20193544',x,y,w,w*.14)
      }else{
        const color=f.lit?'#fffbe977':'#42365727'
        poly(color,x-w,y,x+w*.6,y-w*.22,x+w,y,x+.25*w,y+w*.18)
        if(f.lit&&w>5)oval('#fff9e58c',x+w*1.46,y+w*.22,.16*w,.094*w)
      }
    }
  }
  function terrainPass(){
    land()
    if(z<4)poly(city?'#29365b':ink?'#ccb883':sand?'#f9bc67':'#e6f4f4',...flat(-1.48,0),...flat(1.48,0),...flat(2.15,-4),...flat(-2.15,-4))
    for(const t of trails)tread(t)
    surfaceDetails()
    for(const p of footprints){
      const age=time-p.age
      if(age>2.7||p.z<camZ+2.3)continue
      const [a,b,s]=project(p.x,p.z,.045)
      c.save();c.globalAlpha=.56*(1-age/2.7)
      c.translate(a,b);c.scale(1,.54);c.rotate(p.yaw)
      oval(p.dash?gold:shade,0,0,.061*s,.115*s)
      box(p.dash?gold:shade,-.049*s,.134*s,.098*s,.054*s)
      c.restore()
    }
    for(let i=0;i<legs.length;i++){
      const leg=legs[i]
      if(leg.end.z>camZ+38||leg.end.z<camZ+3)continue
      const {x:a,z:b}=leg.end
      stoneDisk(a,b,capture+.25,capture+.25,'#1a284467')
      stoneDisk(a,b,capture+.15,capture+.15,i<=score?'#ffc767':'#86918c')
      stoneDisk(a,b,capture,capture,city?'#27335d':ink?'#7e8a70':sand?'#af6641':'#628398')
      const r=.83
      poly('#eedcab58',...flat(a-r,b,.027),...flat(a,b+r,.027),...flat(a+r,b,.027),...flat(a,b-r,.027))
      poly('#45283399',...flat(a-.49,b,.03),...flat(a,b+.49,.03),...flat(a+.49,b,.03),...flat(a,b-.49,.03))
      if(i===score&&charging>0)stoneDisk(a,b,capture*charging/.30,capture*charging/.30,'#fff1b8ad')
    }
    box(grad(158,248,tint+'00',tint+'c3',tint+'00'),0,158,960,90)
  }
  const items=[]
  const decor=stream(seed*29089+155)
  function add(type,a,b,scale,variant){
    items.push({type,x:a,z:b,size:scale,variant,key:floor(decor()*1e6)})
  }
  for(let b=-3;b<=far+36;b+=1.75){
    for(const side of [-1,1]){
      const a=side*(10.9+decor()*1.25)
      if(city){
        if(floor(b*2)%7===1)add('skyblock',side*(13.4+decor()*3),b,4+decor()*7)
        if(floor(b*2)%4===0)add('light',a,b,2.65+decor()*.96)
      }else{
        add('border',a,b,1.9+decor()*4.6)
        add('border',a*1.45,b+.6,5+decor()*4.7)
      }
      add('rock',a,b-.4,.78+decor()*1.23)
    }
  }
  for(const [i,l] of legs.entries()){
    add('islet',l.mid.x,l.mid.z,l.radius,i)
    add('sign',l.mid.x,l.mid.z-l.radius-.11,1,i)
    add('water',l.spring.x,l.spring.z,1,i)
    add('camp',l.end.x,l.end.z+.62,1,i)
    for(let k=0;k<54;k++){
      const b=mix(l.start.z,l.end.z,decor())
      const a=decor()*20-10
      if(road(a,b)||hypot(a-l.mid.x,b-l.mid.z)<l.radius||dist({x:a,z:b},l.end)<2.4)continue
      add(k%5===2?'rock':'grass',a,b,k%5===2?.18+decor()*.36:.14+decor()*.33)
    }
    for(const side of [-1,1]){
      const name=l.side===side?'spring':'near'
      for(let k=0;k<4;k++){
        const t=.15+k*.232
        const a=center(l,t,name)+side*2.15
        const b=mix(l.start.z,l.end.z,t)
        if(city)add('light',a,b,.73+decor()*.28)
        else if(k===1||k===2)add('border',a+side*.6,b,1.27+decor()*2.09)
        else add('rock',a,b,.44+decor()*.58)
      }
    }
  }
  for(const side of [-1,1]){
    add('border',side*4.73,.91,3.7)
    add('light',side*3.29,1.09,1.74)
    add('rock',side*3.38,-.48,1.15)
    add('grass',side*2.71,-.93,.64)
  }

  function boulder(r,high){
    const dark=shade,mid=alpine?'#627e9d':sand?'#b04b35':ink?'#557160':'#273257'
    const light=alpine?'#adcbe2':sand?'#fc9b47':ink?'#839680':'#555294'
    const cap=alpine?'#fbffff':sand?'#ffd57b':ink?'#c9cb82':'#a4caff'
    const h=high?100:69
    const path=[-84,0,-91,-.28*h,-72,-.61*h,-36,-.93*h,-4,-h,43,-.81*h,78,-.52*h,88,-.13*h,66,2,20,7,-43,4]
    poly(mid,...path)
    c.save();c.clip()
    poly(dark,-91,4,-91,-h*.84,-45,-h*.67,-8,-h*.44,-14,6)
    poly(light,-6,-h,47,-h*.88,81,-h*.59,88,-h*.14,66,-.06*h,17,-.69*h)
    poly('#091f383d',-15,-h*.24,14,-h*.59,36,-h*.12,71,-h*.3,87,6,-36,10)
    for(let k=0;k<12;k++){
      const a=r()*166-83,b=-r()*h
      if(sand)line('#f5ae6842',1+r()*4,-91,b,11,b+4,86,b-3)
      else poly('#ceeaf32a',a,b,a+5,b+8,a-7,b+h*.43)
    }
    if(alpine||ink)poly(cap,-91,-h*1.2,87,-h*1.2,87,-h*.46,63,-h*.53,53,-h*.48,32,-h*.65,23,-h*.56,2,-h*.64,-24,-h*.71,-53,-h*.54,-78,-h*.6)
    c.restore()
  }
  function palm(r){
    const trunk='#622f33'
    line(trunk,6,0,0,6,-34,2,-63,8,-89)
    line('#f6a058',1.6,4,-3,8,-33,4,-65,10,-85)
    for(let i=0;i<10;i++){
      const off=i%2?-1:1
      const a=off*(19+r()*23),b=-83+(r()-.5)*41
      const col=['#4b2f37','#873e34','#5d3f34','#bf5d2e'][i%4]
      poly(col,6,-82,a*.44,-97+r()*6,a*.83,b-7,a,b,a*.72,b-3,a*.76,b+2,a*.43,-86)
    }
  }
  function bamboo(r){
    for(let k=0;k<4;k++){
      const dx=r()*43-22,h=60+r()*51,base=r()*16-8
      const col=k%2?'#294f45':'#163d39'
      line(col,2.3,base,1,dx,-h)
      for(let i=2;i<=6;i++){
        const a=mix(base,dx,i/7),b=-h*i/7
        line('#859868',1.5,a-1.3,b,a+1.3,b)
        const f=(k+i)%2?-1:1
        line(col,.8,a,b,a+4*f,b-6,a+13*f,b-10)
        poly(col,a+4*f,b-5,a+9*f,b-14,a+22*f,b-18)
        poly(col,a+9*f,b-9,a+19*f,b-9,a+29*f,b-3)
        poly(col,a+10*f,b-10,a+19*f,b-3,a+22*f,b+8)
      }
    }
  }
  function light(high){
    if(city){
      box('#151831',-9,0,18,-83)
      box('#355580',-7,-78,3,74)
      box('#151831',-14,-7,28,8)
      box('#242649',-13,-97,26,38)
      box('#90f2ff',-9,-93,18,27)
      box('#55c7fc',-9,-85,18,4)
      box('#0b2341',-15,-101,30,7)
      halo(0,-82,39,'#6ce3ffc2')
      return
    }
    const c1=ink?'#701f1c':'#603228'
    box(c1,-4,-81,8,81)
    box('#e99f59',1,-81,2,81)
    box(shade,-7,-10,14,11)
    halo(0,-80,47,'#ffbb55c9')
    if(ink){
      oval('#b83222',0,-78,15,19)
      oval('#ff6943',3,-79,10,17)
      for(let k=0;k<4;k++)box('#952f2095',-13,-89+k*6,26,1)
      box('#402923',-11,-98,22,4);line('#be3b20',2,0,-60,0,-46)
    }else{
      box(c1,-13,-91,26,26)
      box('#ffa639',-10,-89,20,20)
      box('#fff4ae',-7,-86,14,13)
      box(c1,-15,-70,30,5)
      poly(c1,-18,-91,0,-105,18,-91)
      poly(high?'#fffdf5':'#ffc565',-19,-93,0,-106,19,-93,10,-95,-4,-93)
    }
  }
  function prop(o){
    const r=stream(o.key),i=o.variant
    switch(o.type){
      case 'border':
        if(alpine)pine(0,0,100,'#184563','#dff6f6')
        if(ink)bamboo(r)
        if(sand)palm(r)
        if(city)tower(r,-23,-108,46,108,'#151a3a')
        return
      case 'skyblock':
        tower(r,-32,-99,64,99,'#171d46')
        poly('#1b1838',32,-99,45,-89,45,0,32,0)
        box('#6b57eb',32,-99,1.4,99)
        return
      case 'grass':
        if(city){
          box('#172441',-20,-36,40,36);box('#65608b',-17,-32,34,2)
          box('#54ede8',-11,-22,22,7)
          return
        }
        for(let j=0;j<10;j++){
          const u=r()*126-63,tip=-25-r()*67
          poly(j%2?shade:ink?'#819443':sand?'#d85a21':'#4f8490',-4,1,u*.65,tip*.78,u+sin(time+u)*6,tip,5,0)
          if(j===7)oval(ink?'#c0391c':gold,u,tip,8,6)
        }
        return
      case 'light':light(alpine);return
      case 'rock':boulder(r,false);return
      case 'islet':
        if(city){
          poly('#162041',-96,0,-80,-69,-40,-92,41,-92,80,-69,96,0)
          box('#392862',-60,-77,120,74)
          for(let k=0;k<7;k++)box('#192149',-48+k*16,-69,8,67)
          line(blue,2,-81,-11,-71,-58,-38,-80,35,-80,71,-58,81,-11)
          box('#42faff',-36,-76,72,2)
          box('#f170c5',-32,-67,64,2)
          halo(0,-69,39,'#985ffe7b')
        }else{
          boulder(r,true)
          c.save();c.translate(-48,-4);c.scale(.45,.53);boulder(r,true);c.restore()
          c.save();c.translate(44,-1);c.scale(.51,.48);boulder(r,true);c.restore()
          if(alpine)pine(-39,-60,62,'#1c4962','#c8ebfa')
          if(ink){c.save();c.translate(-31,-65);c.scale(.43,.48);bamboo(r);c.restore()}
        }
        return
      case 'sign':
        c.scale(1.19,1.19)
        box(outline,-5,-117,10,118);box('#c38b55',-1,-96,4,96)
        oval('#ffd393',0,-121,6)
        for(const side of [-1,1]){
          c.save();c.scale(side,1)
          const wet=side===legs[i].side
          const a=wet?blue:gold
          const col=wet?'#075265':'#894022'
          poly(outline,1,-112,46,-112,63,-94,46,-76,1,-76)
          poly(col,5,-108,44,-108,57,-94,44,-80,5,-80)
          line(a,3,39,-102,47,-94,39,-86)
          if(wet)drop(21,-93,9,blue)
          else bolt(21,-94,11)
          c.restore()
        }
        return
      case 'water':{
        const empty=springs[i]
        oval('#163351',0,1,79,21)
        oval('#509ba0',0,-6,79,20)
        oval(empty?'#345664':blue,0,-9,65,16)
        if(!empty){
          for(let k=0;k<3;k++){
            const t=(time*.74+k/3)%1
            oval('#defdff8f',0,-14-53*t,47*(1-t),7*(1-t))
          }
          halo(0,-59,97,'#48ffffd8')
          drop(0,-74+sin(time*2.9)*5,24,'#042d43')
          drop(0,-74+sin(time*2.9)*5,19,blue)
        }
        return
      }
      case 'camp':camp(i)
    }
  }
  function drop(a,b,s,color){
    poly(color,a-s,b,a,b-1.76*s,a+s,b)
    oval(color,a,b,s,s)
    oval('#ebffff',a-.41*s,b+.12*s,s*.16,s*.42,-.3)
  }
  function bolt(x,y,s){
    poly('#ffdf74',x+s*.68,y-s,x-s*.59,y+s*.09,x-s*.13,y+s*.09,x-s*.6,y+s,x+s*.61,y-s*.13,x+s*.16,y-s*.13)
  }
  function camp(i){
    const active=i===score,done=i<score
    const pole=city?'#20203c':'#5e3927'
    const h=242
    if(active){
      box(grad(-415,-80,'#ffe88a00','#fff5b082','#ffc04d77'),-9,-415,18,339)
      halo(0,-157,132,'#ffd9667a')
    }
    oval(shade,0,-5,55,12)
    box(pole,-31,-28,62,22)
    box('#cca574',-25,-35,50,10)
    box(pole,-5,-h,10,h-31)
    box('#deaa65',2,-h,3,h-31)
    const flying=done||active
    if(flying){
      const b=sin(time*3.9+i)*7
      poly(done?'#13867a':'#ba3923',3,-232,77,-234+b,62,-209,79,-187+b,33,-185,3,-189)
      poly(done?'#67e2c0':'#ff8336',3,-232,33,-226,76,-234+b,32,-217,3,-221)
      star(31,-207,15,ivory)
    }
    oval(gold,0,-h,6)
    const color=done?blue:active?'#ffaf28':'#9f917c'
    poly(shade,-28,-119,0,-135,28,-119,24,-61,-24,-61)
    box(color,-18,-113,36,44)
    box('#ffefbc',-12,-108,24,33)
    box(pole,-29,-72,58,9)
    if(flying)halo(0,-93,70,done?'#64fffac9':'#ffc54dec')
    if(active){
      const b=-272+sin(time*3.6)*7
      halo(0,b,52,'#ffc259cd')
      poly('#753617',0,b-30,23,b-2,0,b+34,-23,b-2)
      poly('#ffcf42',0,b-24,18,b-2,0,b+26,-18,b-2)
      star(0,b,17,ivory)
    }
  }

  // A local 3D skeleton drives a painted coat, boots, lantern pack and travelling hat.
  // All joints turn together. The far arm and equipment change draw order with yaw.
  function walker(){
    const sn=sin(yaw),cs=cos(yaw),motion=clamp(speed/run,0,1.4)
    const bob=.034*motion*abs(cos(phase))+.008*sin(time*3)
    const lean=.083*motion+.09*charging, shift=.023*sin(phase)*motion
    const foot=ground(x,z)
    function joint(l,h,f=0){
      const a=x+cs*l+sn*f,b=z-sn*l+cs*f
      const d=focal/(b-camZ)
      return [480+(a-camX)*d,horizon+(baseY-foot-h)*d]
    }
    const unit=focal/arm
    const cloth=ink?'#1d5c5e':city?'#2161a1':'#16767c'
    const light=ink?'#599787':'#38afb3'
    const edge='#191f34',boot='#713e31'
    const [a,b]=joint(shift,1.44+bob,lean)
    const spine=joint(shift,1.12+bob,lean*.56)
    const radius=unit*.191
    function limb(A,B,w,col,shine){
      line(edge,unit*(w+.044),...A,...B)
      line(col,unit*w,...A,...B)
      line(shine,unit*.023,A[0]+unit*w*.31,A[1],B[0]+unit*w*.31,B[1])
    }
    function leg(sign){
      const advance=sin(phase)*sign, lift=max(0,cos(phase)*sign)*motion
      const thigh=joint(sign*.116,.818+bob,0)
      const knee=joint(sign*.129,.447+.113*lift,.074+.15*advance*motion)
      const h=.086+.19*lift,f=advance*motion*.346
      const ankle=joint(sign*.139,h,f)
      const toe=joint(sign*.139,h-.025,f+.138)
      limb(thigh,knee,.185,'#35445a','#667188')
      limb(knee,ankle,.127,'#29334a','#69554d')
      const shin=joint(sign*.139,h+.176,f*.66+.028)
      limb(shin,ankle,.166,boot,'#c28856')
      limb(ankle,toe,.174,'#442c2c','#a5684a')
      line('#edac52',.036*unit,shin[0]-.081*unit,shin[1],shin[0]+.078*unit,shin[1])
    }
    function armSide(sign){
      const swing=-sign*sin(phase)*motion
      const shoulder=joint(shift+sign*.226,1.35+bob,lean)
      const elbow=joint(sign*(.324+abs(swing)*.052),1.078+bob+.072*abs(swing),lean+swing*.25)
      const wrist=joint(sign*.337,.907+bob+max(0,swing)*.304+charging*.66,.10+lean+.40*swing)
      limb(shoulder,elbow,.188,cloth,light)
      limb(elbow,wrist,.141,'#c47737','#ffd473')
      oval(edge,...wrist,.093*unit,.104*unit)
      oval('#55362c',...wrist,.069*unit,.085*unit)
      oval('#ecb065',wrist[0]+.02*unit,wrist[1]-.042*unit,.032*unit,.018*unit)
    }
    function pack(){
      const [px,py]=joint(shift,1.196+bob,lean*.45-.24)
      c.save();c.translate(px,py);c.scale(unit*max(.34,abs(cs))*.01,.01*unit)
      c.rotate(sin(phase)*motion*.04)
      box(edge,-23,-18,46,49)
      box('#7a3f25',-20,-16,40,44);box('#aa592a',-18,-16,36,22)
      for(const s of [-1,1]){
        box('#4a2b27',s*15-2,-16,4,43);box('#ffcf72',s*15-2,16,4,5)
      }
      line(edge,16,-22,-18,23,-18)
      line('#d89c4d',12,-22,-18,23,-18)
      line('#ffd97d',2,-20,-21,22,-21)
      for(const s of [-1,1])box('#62372b',s*15-2,-25,5,14)
      oval(edge,0,6,14)
      arc('#efb950',1.8,0,6,12)
      const lamp=fuel/cap,lit=lamp>.25?'#ffd44b':'#ff492c'
      box('#352a2d',-7,-2,14,17)
      box(lit,-6,14-16*lamp,12,16*lamp)
      halo(0,6,25,lit+'ba')
      star(0,5,7,'#fff3bf')
      box('#241d29',-11,22,22,4)
      box(blue,-10,23,20*(1-rest/2.1),2)
      c.restore()
    }
    function ribbon(){
      const A=joint(-.14,1.419+bob,lean-.145)
      const tip=joint(-.32+.145*sin(phase*.6+time*2),.97+bob+motion*.155,-.35-.305*motion)
      const w=unit*.077
      const bend=sin(time*4+phase*.5)*unit*.103
      const path=[...A,A[0]-.19*unit,A[1]+unit*.08,tip[0]+bend,tip[1]-.23*unit,...tip]
      curve('#8d2417',w*1.53,...path)
      curve('#f55320',w*1.2,...path)
      poly('#ff7437',tip[0]-w*.56,tip[1]-3,tip[0]+w*.67,tip[1]-3,tip[0]+w*.76,tip[1]+w*1.42,tip[0],tip[1]+w,tip[0]-w*.55,tip[1]+w*1.84)
    }
    const away=sn>0?-1:1
    leg(sin(phase)*cs-sn*.45>0?1:-1);leg(sin(phase)*cs-sn*.45>0?-1:1)
    if(cs<0){ribbon();pack()}
    armSide(away)
    // Shoulder to waist taper with split coat tails.
    const waist=joint(shift,.86+bob,0),w=unit*(.22+.036*abs(cs))
    const hem=waist[1]+unit*.14
    poly(edge,a-w*.74,b,a+w*.74,b,spine[0]+w*1.1,spine[1]-6,waist[0]+w*1.15,hem,
      waist[0],hem+5,waist[0]-w*1.15,hem,spine[0]-w,spine[1]-6)
    poly(grad(b,hem,light,cloth,'#0a444f'),a-w*.65,b+2,a+w*.65,b+2,spine[0]+w*.92,spine[1],waist[0]+w,hem-3,
      waist[0],hem+2,waist[0]-w,hem-3,spine[0]-w*.89,spine[1])
    line('#e5b75a',unit*.033,waist[0]-w,hem-6,waist[0],hem-3,waist[0]+w,hem-6)
    if(cs<0)line('#4f3329',unit*.071,a-w*.6,b+7,waist[0]+w*.73,waist[1])
    line(edge,unit*.083,waist[0]-w*.93,waist[1],waist[0]+w*.88,waist[1])
    line('#bb753c',unit*.037,waist[0]-w*.93,waist[1],waist[0]+w*.88,waist[1])
    if(cs>=0)pack()
    armSide(-away)
    oval('#842821',a,b+unit*.065,radius*1.42,radius*.48)
    oval('#f45824',a,b+unit*.035,radius*1.46,radius*.44)
    if(cs>=0)ribbon()
    const [hx,hy]=joint(shift,1.603+bob,lean*1.16)
    c.save();c.translate(hx,hy);c.scale(unit*.01,unit*.01)
    c.rotate(sn*.076+sin(phase)*motion*.023)
    oval(edge,0,1,21,21)
    oval('#4d3031',0,2,19,17)
    if(cs<.45){
      oval('#c97844',sn*13,4,14,13)
      oval('#352933',sn*13,2,15,7)
      for(const j of [-1,1])oval('#c5ffff',sn*13+j*6*abs(cs),3,1.8,2.3)
    }
    for(let j=-1;j<=1;j+=2){
      oval(edge,j*17,6,4,8)
      oval('#e7973b',j*17,4,3,5)
    }
    oval(edge,0,-8,37,10)
    oval('#ceb375',0,-10,35,8)
    poly(edge,-36,-9,-18,-19,-6,-27,5,-27,17,-19,36,-9,30,-6,-28,-6)
    poly(grad(-26,-3,'#ffe1a0','#e59938','#bc6326'),-35,-9,-18,-18,-5,-25,5,-25,17,-18,35,-9,28,-6,-6,-4,-28,-6)
    for(let j=-4;j<=4;j++)line('#ffedb661',.85,j*.9,-23,j*7,-7.3-j*j*.13)
    curve('#653327',3,-22,-15,-10,-12,10,-12,22,-15)
    curve('#f7ce67',1.5,-32,-9,-15,-4,15,-4,32,-9)
    oval('#703922',0,-25,5,3)
    line('#57241d',1.7,11,-15,18,-30)
    poly('#e8441a',13,-19,14,-29,23,-36,21,-27,16,-22)
    c.restore()
  }

  function actors(){
    const visible=[]
    for(const o of items){
      const d=o.z-camZ
      if(d>37||d<=2.1)continue
      const [u,v,scale]=project(o.x,o.z)
      const size=scale*o.size
      if(u<-size||u>960+size)continue
      visible.push({o,u,v,size,d})
    }
    const [sx,sy,p]=project(x,z)
    visible.push({o:{type:'hero',x,z},d:arm,u:sx,v:sy,size:p*1.84})
    visible.sort((a,b)=>b.d-a.d)
    // Cast contact shadows first, then paint all silhouettes from back to front.
    for(const {o,u,v,size} of visible){
      const wide=o.type==='hero'?.22:o.type==='islet'?.94:o.type==='border'?.27:.51
      oval(sand?'#591e3b55':'#111e4149',u-size*(sand?.42:.12),v+size*.021,
        size*(wide+(sand?.43:.1)),size*.104,-.055)
    }
    oval('#0814286a',sx,sy+2,p*.384,p*.107)
    for(const {o,u,v,size,d} of visible){
      if(o.type==='hero'){walker();continue}
      c.save()
      if(d>16)c.globalAlpha=clamp(1-(d-16)/21,.07,1)
      // Nearby foliage and spent markers between the lens and walker turn translucent.
      if(d<arm+.02){
        const r=(o.type==='camp'?1.1:o.type==='border'?.43:.96)*size+p*.38
        if(abs(u-sx)<r&&v-size*(o.type==='camp'?3:1.5)<sy){
          c.globalAlpha*=.13+.87*clamp((abs(u-sx)/r-.66)/.34,0,1)
        }
      }
      c.translate(u,v);c.scale(size*.01,size*.01);prop(o)
      c.restore()
    }
    const leg=legs[score]
    if(leg){
      const [a,b]=project(leg.end.x,max(leg.end.z,camZ+.5),2.65)
      if(a<22||a>938||b<50||b>486||leg.end.z<z-.25){
        const d=atan2(z-leg.end.z,leg.end.x-x)
        c.save();c.translate(clamp(a,39,921),leg.end.z<z-.25?478:clamp(b,71,471))
        c.rotate(d);oval('#22213ca3',0,0,20)
        poly(gold,-9,-9,14,0,-9,9,-4,0);c.restore()
      }
    }
  }
  function atmosphere(){
    const d=time-flash
    if(d<.93&&burstAt){
      c.save();c.globalAlpha=1-(d/.93)**2
      const [a,b,s]=project(burstAt.x,burstAt.z,.6+d*1.84)
      halo(a,b,1.5*s,burstAt.type==='spring'?'#53fcff8d':'#ffbf5a9a')
      for(let j=0;j<18;j++){
        const f=j*2.39+time*.55,h=(.18+d*.97)*s
        star(a+sin(f)*h,b+h*cos(f)-s*(j%4)*.17,s*(.033+j%3*.022),j%2?ivory:burstAt.type==='spring'?blue:gold)
      }
      c.restore()
    }
    for(const [a,b,k,w] of pollen){
      const u=((a*1000-time*(city?77:21)*(k+.56)-camX*21)%1000+1000)%1000-15
      const v=((b*560+time*(city?244:sand?6:23)*(k+.61)+z*7)%560+560)%560-8
      if(city)line('#b4e1ff54',.9,u,v,u-4,v+8*k+8)
      else if(ink)oval('#bd3524ad',u,v,2+k*2,1.3,time+w*TAU)
      else if(alpine)oval('#ffffffbc',u,v,.48+k*1.75)
      else line('#ffdf9a7f',1.35,u,v,u+8+6*w,v-1)
    }
    if(!city)for(let i=0;i<5;i++){
      const a=232+i*21+time*7-camX*7,b=79+abs(i-2)*8+4*sin(time*.5)
      const flap=sin(time*5+i)*3
      curve('#22344bb3',1.6,a-8,b+flap,a-5,b+flap,a-2,b,a,b+2,a+2,b,a+4,b+flap,a+8,b+flap)
    }
    if(dash>0&&speed>run){
      for(const [a,b,k] of pollen.slice(0,17)){
        const u=a<.5?a*274:960-(1-a)*274,v=190+b*331
        line('#ffe9ab9c',1.7,u,v,mix(u,480,.06+k*.11),mix(v,174,.06+k*.11))
      }
    }
  }
  function render(ctx){
    c=ctx;c.lineCap=c.lineJoin='round'
    baseY=3.24+ground(x,z)
    const offset=-round(110+camX*7)
    if(typeof OffscreenCanvas!=='undefined'){
      if(!skyLayer){
        skyLayer=new OffscreenCanvas(1180,284)
        c=skyLayer.getContext('2d');c.lineCap=c.lineJoin='round';skyline()
        c=ctx
      }
      c.drawImage(skyLayer,offset,0)
    }else{
      c.save();c.translate(offset,0);skyline();c.restore()
    }
    terrainPass()
    actors()
    atmosphere()
    c=null
  }
  function draw(ctx){
    ctx.save()
    render(ctx)
    ctx.restore()
  }
  return {step,draw,snapshot,reset}
},
survive:function createScene(config) {
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='survive'||!['alpine','dusk','neon','ink'].includes(world)||
    !['flow','snap','weight'].includes(feel)||!['sweep','switch','pulse'].includes(pattern)||
    !['easy','normal','hard'].includes(difficulty)||![3,5,7].includes(target)||
    !Number.isInteger(seed)||seed<1||seed>9999)throw new TypeError('生存配置有误')
  const {PI,sin,cos,exp,abs,min,max,hypot,floor,atan2}=Math,tau=PI*2
  const clamp=(n,a,b)=>max(a,min(b,n)),mix=(a,b,k)=>a+(b-a)*k
  const near=(a,b)=>hypot(a.x-b.x,a.y-b.y)
  const snow=world==='alpine',sand=world==='dusk',city=world==='neon',ink=world==='ink'
  const [pace,response,brake,burst,windowTime,delay,reach]={
    flow:[166,9,13,595,.32,1.62,42],
    snap:[187,30,31,680,.26,1.42,35],
    weight:[177,4.8,4.1,790,.30,1.76,38]
  }[feel]
  const [hearts,pursuit,population,warning]={
    easy:[4,56,3,.88],normal:[3,75,4,.72],hard:[2,93,5,.58]
  }[difficulty]
  function random(salt){
    let n=Math.imul(seed,0x85ebca6b)^salt
    return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
  }
  let s
  const radius=()=>reach+5*s.gold
  const speed=()=>pace*(1+s.wind*.065)
  const recharge=()=>delay*(1-s.wind*.065)
  function place() {
    const i=s.score,r=random(9741+i*671),spread=n=>n*(r()*2-1)
    const side=s.x>480?1:-1
    let a,b
    if(!i){
      const rise=spread(39)
      a=[270+spread(17),273-rise]
      b=[690+spread(17),273+rise]
    }else if(pattern==='sweep'&&i%2){
      // 每跨过一个侧边都切换到下一段长弧，起手选左或右决定环行方向。
      const y=i%4===1?143:407
      a=[354+spread(15),y+spread(10)]
      b=[606+spread(15),y+spread(10)]
    }else{
      const x=pattern==='sweep'?480+305*s.first*(i%4===2?-1:1):
        pattern==='switch'?480-310*side:480+(i%2?67:-307)*side
      a=[x+spread(17),178+spread(22)]
      b=[x+spread(17),370+spread(22)]
    }
    const pair=r()<.5?[a,b]:[b,a]
    s.cores=pair.map(([x,y],k)=>({x,y,kind:k?'wind':'gold'}))
  }
  function addFoe(first=false) {
    const id=s.foes.length,r=random(281+id*97)
    const slots=[[108,161],[855,397],[842,137],[166,419],[485,102]]
    const [x,y]=first?slots[id]:[s.x<480?875:85,134+275*r()]
    const swift=id%3===2
    s.foes.push({id,x:x+30*r()-15,y:y+25*r()-12,vx:0,vy:0,
      type:swift?'swift':'shade',state:first?'chase':'arrive',timer:first?0:.64,
      next:1.8+r()*1.3,dx:0,dy:0,rate:.92+.16*r()})
  }
  function reset(){
    s={status:'playing',time:0,score:0,hp:hearts,shield:0,gold:0,wind:0,first:0,
      x:480,y:275,vx:0,vy:0,fx:0,fy:1,action:false,dash:0,cd:0,wait:delay,
      recovery:0,dodgeWindow:0,inv:0,hurt:0,dashes:0,hits:0,blocks:0,dodges:0,
      event:'',serial:0,foes:[],cores:[],trail:[],flashes:[],age:10}
    place()
    for(let i=0;i<population;i++)addFoe(true)
  }
  reset()
  function signal(type,x,y){
    s.event=type;s.serial++;s.age=0
    s.flashes.push({x,y,type,t:0})
  }
  function collect(core){
    s.score++
    if(s.score===1)s.first=core.x>480?1:-1
    if(core.kind==='gold'){s.gold++;s.shield=1}
    else s.wind++
    signal(core.kind,core.x,core.y)
    // 入账后才退场，另一枚也同时熄灭。结算帧不结算第二次碰撞。
    s.cores=[]
    if(s.score===target){s.status='won';return}
    place()
    if(s.foes.length<9&&(pattern==='pulse'?s.score%2===0:s.score%2===1)) {
      addFoe()
      if(pattern==='pulse'&&s.foes.length<9)addFoe()
    }
  }
  function move(dt,input){
    let ax=Number(!!input.right)-Number(!!input.left),ay=Number(!!input.down)-Number(!!input.up)
    const mag=hypot(ax,ay)
    if(mag){ax/=mag;ay/=mag}
    if(!s.dash&&mag){s.fx=ax;s.fy=ay}
    if(input.action&&!s.action&&!s.cd) {
      s.dodgeWindow=windowTime
      for(const foe of s.foes)foe.avoided=false
      s.dash=10/60;s.inv=max(s.inv,windowTime);s.cd=s.wait=recharge()
      s.dashes++
      signal('dash',s.x,s.y)
    }
    s.action=!!input.action
    if(s.dash){
      s.vx=s.fx*burst;s.vy=s.fy*burst
      s.dash=s.dash<=dt+1e-9?0:s.dash-dt
    }else{
      const t=1-exp(-(mag?response:brake)*dt)
      s.vx=mix(s.vx,ax*speed(),t);s.vy=mix(s.vy,ay*speed(),t)
    }
    s.x=clamp(s.x+s.vx*dt,78,882)
    s.y=clamp(s.y+s.vy*dt,102,453)
    if(s.x===78||s.x===882)s.vx=0
    if(s.y===102||s.y===453)s.vy=0
    if(s.cd>0&&s.dash===0&&hypot(s.vx,s.vy)>speed()*1.01){
      s.vx*=.24;s.vy*=.24
    }
    s.trail.push({x:s.x,y:s.y,fast:s.dash>0})
    if(s.trail.length>15)s.trail.shift()
  }
  function chase(e,dt){
    e.timer=max(0,e.timer-dt)
    if(e.state==='arrive'||e.state==='stun'){
      if(e.timer>0)return
      e.state='chase'
    }
    const dx=s.x-e.x,dy=s.y-e.y,d=hypot(dx,dy)||1
    if(e.state==='chase'){
      e.next-=dt
      if(e.type==='swift'&&e.next<=0&&d<380&&d>58){
        e.state='aim';e.timer=warning;e.dx=dx/d;e.dy=dy/d;e.vx=e.vy=0
        return
      }
      const v=(pursuit+s.score*4+min(22,s.time*.6))*e.rate*(e.type==='swift'?.8:1)
      let ux=dx/d*v,uy=dy/d*v
      for(const other of s.foes) {
        if(other===e)continue
        const gap=near(other,e)
        if(gap>=49||gap<.001)continue
        const force=(49-gap)*1.95/gap
        ux+=(e.x-other.x)*force;uy+=(e.y-other.y)*force
      }
      e.vx=mix(e.vx,ux,1-exp(-6*dt));e.vy=mix(e.vy,uy,1-exp(-6*dt))
    }else if(e.state==='aim'){
      if(e.timer>0)return
      e.state='rush';e.timer=.48
      e.vx=e.dx*480;e.vy=e.dy*480
    }else if(!e.timer){
      e.state='stun';e.timer=.48;e.next=2.48;e.vx=e.vy=0
      return
    }
    e.x=clamp(e.x+e.vx*dt,71,889)
    e.y=clamp(e.y+e.vy*dt,95,461)
  }
  function contact(e){
    if(e.state==='arrive'||e.state==='stun'||near(s,e)>32)return
    if(s.inv>0){
      if(s.dodgeWindow>0&&s.recovery===0&&!e.avoided){s.dodges++;e.avoided=true}
      return
    }
    s.inv=s.recovery=1.18;s.hurt=.46
    if(s.shield){s.shield=0;s.blocks++;signal('block',s.x,s.y)}
    else{s.hp--;s.hits++;signal('hit',s.x,s.y)}
    const d=near(s,e)||1
    e.x=clamp(e.x+(e.x-s.x)*54/d,71,889)
    e.y=clamp(e.y+(e.y-s.y)*54/d,95,461)
    e.state='stun';e.timer=.87;e.next=1.7;e.vx=e.vy=0
    if(s.hp===0)s.status='lost'
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.time+=dt;s.age+=dt
    for(const key of ['inv','cd','hurt','dodgeWindow','recovery'])s[key]=max(0,s[key]-dt)
    for(const p of s.flashes)p.t+=dt
    s.flashes=s.flashes.filter(p=>p.t<.56)
    move(dt,input)
    const core=s.cores.find(o=>near(o,s)<=radius())
    if(core)collect(core)
    if(s.status!=='playing')return
    for(const e of s.foes){
      chase(e,dt)
      contact(e)
      if(s.status!=='playing')return
    }
  }
  function hint(){
    if(s.status==='lost')return '被影兽追上了，按闪避穿过它们。'
    if(s.status==='won')return '能量集齐了！'
    if(s.hurt>0)return s.event==='block'?'护盾挡住了影兽！':'拉开距离，避开影兽！'
    if(s.foes.some(f=>f.state==='aim'))return '侧移，躲开带箭头的冲刺路线！'
    if(s.age<1&&s.event==='gold')return '护盾可挡一次，吸收范围扩大。'
    if(s.age<1&&s.event==='wind')return '移速提升，闪避恢复更快。'
    return s.cd>0?'靠近拾取，盾牌防护，双箭头提速。':'拿盾牌或双箭头，闪避能穿过追兵。'
  }
  function snapshot(){
    const {status,score,x,y,vx,vy,time,hp,shield,gold,wind,cd,dash,inv,event,serial,dashes,hits,blocks,dodges}=s
    return {status,score,target,hint:hint(),x,y,vx,vy,time,hp,maxHp:hearts,shield,gold,wind,
      speed:speed(),radius:radius(),cooldown:cd,recharge:recharge(),dash,inv,event,serial,dashes,hits,blocks,dodges,
      cores:s.cores.map(p=>({...p})),foes:s.foes.map(({id,x,y,vx,vy,type,state,timer,dx,dy})=>({id,x,y,vx,vy,type,state,timer,dx,dy}))}
  }

  // 静态地貌在实例内缓存。美术的伪随机序列与追逐、刷点完全独立。
  let c,land
  const charcoal='#132337',honey='#ffb72f',jade='#06e7ce'
  function grad(x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v)
    colors.forEach((p,i)=>g.addColorStop(i/(colors.length-1),p))
    return g
  }
  function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function paint(fill,stroke,w){
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
  }
  function path(coords){
    c.beginPath();c.moveTo(coords[0],coords[1])
    for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
  }
  function poly(fill,...coords){path(coords);c.closePath();paint(fill)}
  function line(col,w,...coords){path(coords);paint(null,col,w)}
  function oval(col,x,y,w,h=w,a=0,stroke=null,t=1){
    c.beginPath();c.ellipse(x,y,w,h,a,0,tau);paint(col,stroke,t)
  }
  function arc(col,t,x,y,r,a=0,b=tau){
    c.beginPath();c.arc(x,y,r,a,b);paint(null,col,t)
  }
  function glow(x,y,r,color,alpha=1){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,color+'00')
    c.save();c.globalAlpha*=alpha;rect(g,x-r,y-r,r*2,r*2);c.restore()
  }
  function sparkle(x,y,r,color,k=1){
    poly(color,x,y-r,x+r*.24*k,y-r*.23,x+r*.83*k,y,x+r*.24*k,y+r*.23,
      x,y+r,x-r*.24*k,y+r*.23,x-r*.83*k,y,x-r*.24*k,y-r*.23)
  }
  function pine(x,y,z,r){
    c.save();c.translate(x,y);c.scale(z,z)
    oval('#173b573c',8,2,26,8)
    poly('#4b4141',-5,2,-2,-66,3,-51,6,1)
    for(let i=0;i<4;i++){
      const h=-4-i*15,w=29-i*4
      poly('#19546b',-w,h,1,h-41,w,h-1,6,h-3,1,h+2,-11,h-4)
      poly('#88bed5',-w-2,h-3,1,h-47,w+1,h-3,w*.31,h-8,-4,h-4,-9,h-8)
      poly('#efffff',-w-3,h-5,1,h-47,w*.76,h-11,3,h-16,-5,h-10,-5,h-14)
      for(let j=0;j<6;j++)oval('#ffffffe8',(r()-.5)*w,h-15-r()*6,1.5,1)
    }
    c.restore()
  }
  function wall(x,y,w,h,r){
    // 折面石柱和冰棱
    const edge=ink?'#273932':snow?'#35799c':'#762b39'
    c.save();c.translate(x,y)
    oval('#26122f3a',0,0,w*1.26,w*.38)
    poly(edge,-w,-h*.72,-w*.44,-h,w*.65,-h*.9,w,-h*.8,w*.83,-3,0,6,-w*.85,1)
    poly(snow?'#68b1cd':'#cd5e3d',-w,-h*.72,-w*.44,-h,-w*.06,-h*.7,-w*.23,1,-w*.85,1)
    poly(snow?'#abdfee':'#fa9b4e',-w,-h*.72,-w*.44,-h,w*.65,-h*.9,w,-h*.8,-w*.06,-h*.62)
    poly(snow?'#f3ffff':'#ffcb77',-w,-h*.72,-w*.44,-h,w*.65,-h*.9,-w*.24,-h*.82)
    if(!snow)for(let i=0;i<3;i++){
      const t=-(.23+.18*i)*h
      line('#ffad5d7e',2+r()*2,-w*.87,t,-w*.1,t+4,w*.89,t-2)
    }
    c.restore()
  }
  function palm(x,y,z){
    c.save();c.translate(x,y);c.scale(z,z)
    oval('#751d4340',20,4,39,11,.24)
    poly('#662c38',-7,0,0,-35,14,-79,18,-77,10,-35,6,2)
    line('#fbb76a',2,-4,0,2,-35,15,-79)
    c.translate(16,-73)
    for(let i=0;i<10;i++){
      c.save();c.rotate(PI*.2*i)
      const len=29+14*sin(3*i)
      poly(i%2?'#116063':'#204247',0,0,len*.65,-10,len,-6,len+7,4,len*.78,0,len*.85,5,len*.5,1,len*.56,4)
      line('#ccdf77',1.3,0,0,len*.7,-6,len,-4)
      c.restore()
    }
    c.restore()
  }
  function bough(x,y,scale,flip,r){
    c.save();c.translate(x,y);c.scale(scale*flip,scale)
    const dark='#152b30'
    poly(dark,-15,0,13,-56,1,-71,43,-104,92,-117,55,-97,21,-69,31,-53,16,0)
    line('#728178',2,9,0,21,-56,13,-66,33,-90)
    for(let i=0;i<8;i++){
      const u=15+r()*118,v=-34-r()*83
      line(dark,3.5,22,-58,u*.78,v+5,u,v)
      for(let j=0;j<56;j++){
        const a=u+(r()-.5)*43,b=v-r()*9+abs(a-u)*.18
        oval(j%5?dark:'#4b6761',a,b,1+r()*5,1+r()*2,r()-.5)
      }
    }
    c.restore()
  }
  function tower(x,y,w,h,r){
    const lamp=r()<.5?'#78f5ff':'#f773be'
    rect('#080e23',x,y,w,h)
    poly('#243056',x,y,x+12,y-8,x+w+10,y-8,x+w,y)
    poly('#141731',x+w,y,x+w+10,y-8,x+w+10,y+h-6,x+w,y+h)
    rect(lamp,x+4,y,w-8,1.5)
    for(let i=6;i<w-6;i+=7)for(let j=9;j<h-6;j+=7){
      rect(r()<.29?lamp+'be':'#263359',x+i,y+j,4,2)
    }
    if(r()>.55){line('#7183b6',1,x+w*.45,y-5,x+w*.45,y-27);oval(lamp,x+w*.45,y-27,1.8)}
  }
  function terrain(r){
    const palette=snow?['#5392ba','#99e0eb','#166589']:sand?['#b14545','#fcb65b','#9d3b45']:
      city?['#221949','#56306e','#10203d']:['#98aba0','#f3efda','#779a97']
    rect(grad(0,0,0,550,...palette),0,0,960,540)
    if(city){
      for(let j=0;j<3;j++)for(let i=-60;i<960;i+=52){
        tower(i+r()*8,10+r()*53+j*23,42+r()*29,550,r)
      }
      for(let i=0;i<960;i+=73)tower(i,486+r()*39,65,88,r)
      glow(611,31,260,'#dc37a6',.46)
      glow(145,522,224,'#20daff',.4)
      return
    }
    if(ink||snow){
      for(let i=-50;i<1040;i+=61){
        const top=-28+r()*77
        poly(ink?'#334c4b84':'#32789f',i-71,105,i-10,top+6,i,top,i+11,top+10,i+63,105)
        poly(ink?'#f3efdaac':'#e7fbffcd',i-19,top+20,i,top,i+31,top+46,i+4,top+26,i+12,top+39)
      }
      rect(grad(0,0,0,120,'#f6fff900','#f6fff9b5'),0,0,960,120)
      if(ink){
        glow(689,29,104,'#ffc894',.75)
        oval('#cc513e',689,29,24)
        for(let i=0;i<7;i++)line('#2c3a37',1.5,582+i*10,32-i*2,587+i*10,35-i*2,592+i*10,30-i*2)
      }
      for(let i=0;i<580;i++){
        const x=r()*960,y=r()*540
        line(ink?'#fffbd876':'#efffff68',1+r(),x,y,x+r()*39,y-1)
      }
    }else{
      for(let i=0;i<28;i++){
        const y=i*21-20
        for(let j=0;j<5;j++){
          c.beginPath();c.moveTo(-4,y+j*4);c.bezierCurveTo(300,y-64+j*4,600,y+64+j*4,965,y-24+j*4)
          paint(null,j?'#ffda821d':'#9d26362a',j?2:8)
        }
      }
      for(let i=0;i<17;i++)wall(80*i,100+r()*15,22+r()*56,35+r()*83,r)
    }
    for(let i=0;i<22;i++){
      if(ink)break
      const x=i*49+r()*32
      if(snow&&i%7!==3&&i%11!==5)pine(x,103,.37+r()*1.08,r)
      else if(sand&&i%5===0)palm(x,98,.7+r()*.48)
    }
  }
  function platform(inset,y=0){
    const l=48+inset,t=70+inset+y,b=483-inset+y,w=960-l
    const cut=city?34:26
    path([l,t+cut,l+cut,t,w-cut,t,w,t+cut,w,b-cut,w-cut,b,l+cut,b,l,b-cut])
    c.closePath()
  }
  function floorArt(r){
    const ground=snow?['#f7fffe','#c2e8f3','#96cce2']:sand?['#ffe197','#ffc56c','#ec8751']:
      city?['#182443','#202946','#10182e']:['#fffbeb','#f4f0da','#d5dcce']
    const rim=snow?'#468aa6':sand?'#a34034':city?'#43d6ee':'#577575'
    platform(-5,22);paint('#081a36b3')
    platform(-4,15);paint(city?'#060e22':ink?'#324944':snow?'#205477':'#732c36')
    for(let i=88;i<882;i+=21)rect(city?(i%3?'#7181ef':'#fb58b0'):'#ffffff4c',i,485,15,4+r()*9)
    platform(-3,6);paint(rim)
    platform(0)
    paint(grad(220,55,615,540,...ground),city?'#7183b4':'#fff9db',3)
    c.save();c.clip()
    if(city){
      for(let x=48;x<=920;x+=54)line('#607b9c39',1,x,67,x,490)
      for(let y=69;y<485;y+=46)line('#607b9c39',1,46,y,916,y)
      for(const side of [-1,1]){
        c.save();c.translate(480,275);c.scale(side,1)
        const light=side>0?'#f34ea7':'#37eafe'
        glow(391,-43,235,light,.21)
        for(let i=-1;i<=1;i+=2){
          c.save();c.scale(1,i)
          line('#091429',10,430,43,342,43,303,82,303,217)
          line(light+'8c',1.8,430,43,342,43,303,82,303,217)
          oval(light,303,82,3)
          for(let k=0;k<7;k++)line('#a4ddff28',4,363+10*k,154,346+10*k,171)
          c.restore()
        }
        c.restore()
      }
      for(let i=0;i<49;i++)rect(i%2?'#746eea0e':'#25d7f50e',50+r()*820,74+r()*360,45,29)
    }else if(snow){
      for(let i=0;i<70;i++){
        const x=r()*926,y=r()*520,a=r()*PI
        const w=24+r()*132
        poly(i%2?'#67c3cd1a':'#ffffff42',x,y,x+w*cos(a),y+w*sin(a),x+w*.97,y+w*.52,x+w*.62,y-w*.32)
      }
      for(let i=0;i<16;i++){
        let x=r()*900,y=i%2?73:482
        for(let j=0;j<4;j++){
          const u=x+(r()-.5)*85,v=y+(i%2?1:-1)*r()*42
          line('#60b7d14e',2,x,y,u,v);line('#ffffffac',1,x+1,y,u+1,v)
          x=u;y=v
        }
      }
    }else if(sand){
      for(let y=73;y<560;y+=72)for(let x=-80;x<970;x+=113){
        const u=x+(y%144>72?56:0)
        c.beginPath();c.roundRect(u,y,111,70,6);paint(r()>.5?'#ffebb510':'#d0663810','#aa5e2c1a',1)
      }
      for(let i=0;i<8;i++){
        const y=90+r()*382,x=i%2?80:780
        for(let j=0;j<7;j++)oval('#ffe8a53b',x+18*j,y+j*j*.7,83-j*9,3, .05*j)
      }
    }else{
      for(let i=0;i<28;i++){
        const x=80+r()*826,y=80+r()*400
        for(let j=0;j<6;j++)oval('#6684750b',x+(r()-.5)*56,y+r()*13,25+r()*118,8+r()*23,-.36)
      }
      for(let i=0;i<36;i++){
        const x=60+r()*820,y=74+r()*399
        for(let j=0;j<3;j++)oval(null,x,y,j*6+9,j*2+3,0,'#60796226',.85)
      }
    }
    const stamp=city?'#78d9ff37':sand?'#ad572838':ink?'#4058522c':'#4983ae38'
    c.save();c.translate(480,275)
    if(ink){
      for(let i=0;i<27;i++){
        const u=r()*17
        arc('#233d3814',.5+r()*3,r()*4,r()*5,86+u,-1.68+.29*r(),4.17-.064*u)
      }
      for(let j=0;j<32;j++)oval('#233f3757',-43+r()*41,-98+r()*23,.7+r()*2,.9+r()*2)
      c.strokeStyle='#b6352a82';c.lineWidth=2;c.strokeRect(85,61,14,23)
      line('#b6352a82',1.5,88,65,95,65,95,72,89,72,89,80,95,80)
    }else if(city){
      for(let i=0;i<8;i++){
        c.save();c.rotate(i*PI/4)
        line(stamp,1,-38,-91,38,-91)
        line(i%2?'#f975d34a':'#5ce9ff4a',3,-21,-84,21,-84)
        for(let j=0;j<4;j++)line(stamp,3,4*j+17,-109,4*j+20,-103)
        c.restore()
      }
      for(const u of [-1,1])line(stamp,3,-27*u,-33,4*u,0,-27*u,33)
    }else if(snow){
      arc('#ffffff8e',2,0,0,103)
      for(let i=0;i<6;i++){
        c.rotate(PI/3)
        line(stamp,6,0,-32,0,-113)
        line('#ffffff97',1.8,-1,-32,-1,-113)
        for(let j=0;j<2;j++){
          const y=30*j-69
          line(stamp,4,-25,y-19,0,y,25,y-19)
          line('#ffffffba',1.4,-25,y-20,0,y-1,25,y-20)
        }
      }
    }else{
      for(const rad of [72,98,103])arc(stamp,rad===98?2:1,0,0,rad)
      for(let i=0;i<24;i++){
        c.rotate(PI/12)
        if(!(i%3))poly(stamp,-12,-72,0,-27,12,-72,0,-94)
        line(stamp,2,0,-104,0,-(i%3?109:121))
      }
    }
    c.restore()
    for(let i=0;i<(ink?9300:1250);i++){
      const x=48+864*r(),y=69+r()*420
      rect(i%2?'#ffffff43':ink?'#46391e1f':'#08143b17',x,y,ink?r()*2:r()*4,r()*1.65)
    }
    if(!city){
      const sheen=grad(60,77,900,420,'#ffffff67','#ffffff03','#ffffff00')
      for(let i=0;i<5;i++){
        const x=115+i*132
        poly(sheen,x,-10,x+87,-10,x+436,546,x+271,546)
      }
    }
    platform(5);paint(null,rim,city?2:1.8)
    platform(12);paint(null,city?'#759ada8c':'#ffffff9d',1.5)
    for(const side of [0,1]){
      c.save();if(side){c.translate(960,0);c.scale(-1,1)}
      for(const y of [90,465]){
        line(rim,2,67,y<100?123:430,67,y<100?104:451,83,y,115,y)
        sparkle(83,y,6,city?'#f48bff':rim)
      }
      c.restore()
    }
    c.restore()
  }

  function edges(r){
    if(ink){
      bough(0,150,.72,1,r);bough(958,130,.76,-1,r)
      bough(8,563,1.1,1,r);bough(948,574,1.22,-1,r)
      for(let i=0;i<42;i++){
        const x=r()*950,y=i%2?500+r()*56:49+r()*22
        oval('#243c3fb8',x,y,r()*32+8,3+r()*10)
        oval('#728f85',x-2,y-3,r()*14+2,4)
      }
      for(let i=0;i<230;i++){
        const x=i%2?r()*68:960-r()*68,y=r()*560
        oval(i%5?'#395550':'#921e21',x,y,2+r()*6,1+r()*1.8,r()*3)
      }
    }else if(city){
      for(let i=0;i<2;i++){
        c.save()
        if(i){c.translate(960,540);c.rotate(PI)}
        const hue=i?'#fa66c0':'#40f6ef'
        for(let j=0;j<3;j++){
          const y=90+j*144
          rect('#171942',23,y,35,95);rect('#535586',24,y,31,3)
          rect('#0c1533',28,y+6,22,76)
          rect(hue,50,y+14,4,76)
          for(let k=0;k<8;k++)rect('#535d88',28,y+9+k*9,19,3)
          glow(49,y+48,44,hue,.36)
        }
        for(let j=0;j<4;j++){
          const x=90+204*j
          rect('#182749',x,54,173,21);rect('#555881',x,55,168,4)
          rect(hue,x+5,64,158,4);glow(x+86,67,54,hue,.29)
        }
        c.restore()
      }
    }else{
      for(let j=0;j<2;j++)for(let i=0;i<9;i++){
        const x=j?936+r()*16:12+r()*15,y=72+i*61+r()*15
        wall(x,y,20+r()*22,33+r()*57,r)
        if(i%3===1)(snow?pine:palm)(x,y+4,.87+r()*.23,r)
      }
      for(let i=0;i<26;i++){
        const x=i*39+r()*27
        if(i%8!==6)wall(x,562,20+r()*27,24+r()*45,r)
        if(snow&&[1,2,6,12,14,19,20,22].includes(i))pine(x,574,.52+r()*.58,r)
        if(!snow&&(i===2||i===20))palm(x,566,.98)
      }
    }
    if(!city){
      for(let i=0;i<210;i++){
        const x=78+r()*804,y=i%2?78+r()*18:481-r()*16
        oval(ink?'#79957e66':sand?'#a233214a':'#ffffffd8',x,y,r()*6+1,r()*2+.4,-.24)
      }
    }
  }
  function landscape(){
    if(!land){
      const surface=typeof OffscreenCanvas==='function'?new OffscreenCanvas(960,540):c.canvas.ownerDocument.createElement('canvas')
      surface.width=960;surface.height=540
      const output=c
      try{
        c=surface.getContext('2d')
        c.lineJoin='round';c.lineCap='round'
        terrain(random(379));floorArt(random(138));edges(random(763))
        land=typeof surface.transferToImageBitmap==='function'?surface.transferToImageBitmap():surface
      }finally{c=output}
    }
    c.drawImage(land,0,0)
    const r=random(872)
    for(let i=0;i<52;i++){
      const t=s.time,m=r()*13+9,x=(r()*1040+t*m+15*sin(t+3*i))%1040-40
      const y=(r()*640+(city?640-(t*m*1.6)%640:t*m*.68))%640-50
      if(ink)oval(i%4?'#b943357a':'#8e3b30ce',x,y,2.4+r()*3,1.5,2*t+i)
      else if(city)line(i%2?'#f791fa55':'#98ffff6a',1,x,y,x,y-4-r()*9)
      else if(snow)oval('#ffffffcd',x,y,1+r()*2)
      else line('#ffedb38a',1.8,x,y,x+4+r()*14,y-2)
    }
  }
  function core(o){
    const gold=o.kind==='gold',col=gold?honey:jade,deep=gold?'#98401a':'#006167'
    const t=s.time*3+(gold?0:1.8),h=sin(t)*3.5
    c.save();c.translate(o.x,o.y)
    oval('#1225393a',0,6,30,10)
    glow(0,-9,68,col,city?.48:.64)
    oval(null,0,2,28+sin(t)*3,10+sin(t)*2,0,deep,1.8)
    oval(null,0,1,27+sin(t)*3,9+sin(t)*2,0,'#fffadc',1.5)
    for(let i=0;i<9;i++){
      const a=i*tau/9+t*.4,k=i%2?28:35
      sparkle(cos(a)*k,sin(a)*k-12,3+2*sin(i+t),i%3?'#ffffff':col)
    }
    c.save();c.translate(0,-14+h)
    for(const d of [-1,1]){
      c.save();c.scale(d,1)
      for(let i=0;i<3;i++){
        const a=i*5+sin(t*2)*4
        poly(deep,11,-3+i*6,36-i*5,-16+a+i*5,27-i*3,1+i*6,14,9+i*3)
        poly(i===0?'#fffddc':col,11,-2+i*6,33-i*5,-13+a+i*5,24-i*3,i*6,13,7+i*3)
      }
      c.restore()
    }
    oval(charcoal,0,0,23)
    oval(grad(-7,-21,6,19,'#fffac5',col,deep),0,0,20)
    oval(deep,0,0,15.5)
    if(gold){
      poly('#fff8c8',0,-12,11,-8,9,4,0,13,-9,4,-11,-8)
      poly(honey,0,-8,7,-5,6,2,0,9)
      sparkle(-3,-3,4,'#ffffff')
    }else{
      for(const x of [-8,1])poly('#d8fff4',x-4,-8,x+3,-8,x+10,0,x+3,8,x-4,8,x+3,0)
    }
    arc('#ffffdc',2,0,0,19,3.65,5.1)
    c.restore()
    // 就地标注两个可拾取效果。外壳单独负责计分、标题和结算。
    c.beginPath();c.roundRect(-28,17,56,24,9);paint('#101e32f5',col,1.5)
    c.font='bold 16px "Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle'
    c.fillStyle=gold?'#ffdd83':'#8cffe8'
    c.fillText(gold?'护盾':'提速',0,29)
    c.restore()
  }
  function warningLine(e){
    c.save();c.translate(e.x,e.y)
    c.rotate(atan2(e.dy,e.dx))
    const n=1-e.timer/warning
    rect('#cd173439',0,-16,230,32)
    rect('#ff234854',0,-14,230*n,28)
    for(const d of [-1,1])line('#ff3045',1.9,0,d*16,230,d*16)
    for(let i=0;i<5;i++){
      const x=26+i*41+(s.time*45)%23
      line('#fff9e8',3,x,-8,x+9,0,x,8)
    }
    c.restore()
  }
  function foe(e){
    const t=s.time*5.5+e.id*2.4
    const swift=e.type==='swift',aim=e.state==='aim',stun=e.state==='stun',rush=e.state==='rush'
    const red=swift?'#ff5b47':'#ff3680'
    const z=e.state==='arrive'?1-e.timer/.64:stun?.82:1
    c.save();c.translate(e.x,e.y)
    oval('#0e172948',0,5,23,9)
    if(e.state==='arrive')arc(red,2.5,0,0,24+19*(1-z))
    if(aim)arc('#ff2d4c',3,0,-5,32,-PI*.5,tau*(1-e.timer/warning)-PI*.5)
    c.scale(z,z)
    const a=atan2(e.vy,e.vx)
    if(!stun&&!aim)for(let i=0;i<5;i++){
      const l=13+i*(rush?15:4)
      oval(i%2?red+'88':'#38204787',-cos(a)*l,-sin(a)*l+sin(t+i)*4-10,8-i,7-i)
    }
    c.translate(0,-10+sin(t)*3)
    c.rotate(aim?sin(t*7)*.12:stun?.32:sin(t)*.09)
    if(aim||rush)glow(0,0,46,'#ff425e',.93)
    else if(city)glow(0,0,42,'#ff649b',.52)
    for(const d of [-1,1]){
      c.save();c.scale(d,1)
      if(swift){
        const h=sin(2*t)*10
        poly('#3f1536',8,-13,22,-19+h,40,-24+h,33,-6+h,36,-4+h,23,5,12,8)
        poly('#ff7758',13,-11,38,-22+h,27,-12+h,21,-1)
      }else{
        const h=sin(t+.5)*5
        poly('#281d43',7,-13,22,-27+h,20,-11,24,-5,10,-1)
        poly(red,13,-13,20,-21+h,17,-12)
      }
      c.restore()
    }
    const body=grad(0,-21,0,21,aim?'#ff633a':swift?'#a23352':'#763981','#311d4c','#160f2d')
    c.beginPath();c.moveTo(-21,6)
    c.bezierCurveTo(-26,-25,17,-31,21,-5)
    c.quadraticCurveTo(23,0,24,13)
    c.lineTo(14,12);c.quadraticCurveTo(11,23,3,15)
    c.quadraticCurveTo(-5,25,-10,14);c.lineTo(-21,17);c.closePath()
    paint(body,'#28152f',2.4)
    arc('#ff96ac99',1.7,-1,0,18,3.68,4.88)
    oval('#190d29',0,2,17,10)
    if(stun){
      for(const d of [-7,7]){
        line('#ffa0b3',2,d-3,-2,d+3,4);line('#ffa0b3',2,d+3,-2,d-3,4)
      }
      sparkle(12,-22,6,honey)
    }else{
      for(const d of [-1,1]){
        const px=clamp((s.x-e.x)/70,-1.6,1.6)
        glow(d*8,1,11,red,.74)
        oval(aim?'#fffac1':red,d*7+px,1,6.2,3.9,-d*.39)
        oval('#fffadc',d*6+px,0,2.1,2.1)
      }
      poly('#fff9df',-6,7,-3,11,-2,7)
      poly('#fff9df',6,7,3,11,2,7)
    }
    c.restore()
  }
  function wake(){
    if(!s.trail.length)return
    for(let i=0;i<s.trail.length;i++){
      const p=s.trail[i],t=i/s.trail.length
      if(near(s,p)<9)continue
      c.save();c.globalAlpha=t*(p.fast?.84:.5)
      if(p.fast){
        oval('#00d3c9',p.x,p.y-11,13*t+6)
        oval('#f4ffed',p.x,p.y-11,10*t)
      }else oval('#217f8a',p.x,p.y,4*t,2*t)
      c.restore()
    }
  }
  function hero(){
    const t=s.time*14,run=min(1,hypot(s.vx,s.vy)/speed())
    const h=sin(s.time*3)*1.5-abs(cos(t))*run*4
    c.save();c.translate(s.x,s.y)
    oval('#14263f55',0,5,28,10)
    if(s.gold){
      c.save();c.setLineDash([3,8]);arc('#a958266e',1,0,0,radius());c.restore()
    }
    if(s.shield||s.inv>0){
      const col=s.shield?honey:jade
      oval(s.hurt?'#ff49502c':col+'22',0,-12,35,37,0,col,2.4)
      arc('#ffffe7',3,0,-12,34,3.29,4.8)
      for(let i=0;i<4;i++)sparkle(35*cos(t*.23+i*PI/2),-12+36*sin(t*.23+i*PI/2),5,'#ffffff')
    }
    // 足下蓄能弧，恢复后点亮。角色与边缘 HUD 保持分离。
    c.save();c.scale(1,.58)
    arc('#0b304b',5,0,0,31,.1,PI-.1)
    arc(s.cd?'#a2e4f2':jade,3,0,0,31,.1,.1+(PI-.2)*(1-s.cd/s.wait))
    c.restore()
    c.save();c.translate(0,h);c.rotate(clamp(s.vx*.00078,-.36,.36))
    const d=s.fx<0?-1:1
    c.scale(d,1)
    // 叉尾披巾和跑动的足。
    for(let i=0;i<2;i++){
      const dy=sin(t*.6+i)*5-10+i*9
      poly(i?'#e54837':'#ff972b',-8,-17,-25,-17+i*5,-37-run*9,dy,-24,dy+4,-17,-6,-10,-9)
    }
    for(const k of [-1,1]){
      const f=k*(7+sin(t)*4*run)
      oval(charcoal,f,2+cos(t)*3*k*run,6,5)
      oval('#fff4d5',f+1,1+cos(t)*3*k*run,4,3)
    }
    oval('#089c97',0,-8,15,12,0,charcoal,2.5)
    oval('#fff1be',2,-7,8,8)
    oval('#ff7134',0,-15,17,5,0,charcoal,2)
    oval('#ffca58',-12,-13,6,6,0,charcoal,1.7)
    c.translate(0,-28)
    const cream=s.hurt>0?'#ffcaab':'#fffde7'
    for(const k of [-1,1]){
      c.save();c.scale(k,1)
      c.rotate(.055*sin(t*.47))
      c.beginPath();c.moveTo(4,-11);c.quadraticCurveTo(21,-34,24,-25)
      c.quadraticCurveTo(28,-13,18,4);c.closePath();paint(cream,charcoal,2.8)
      poly('#ff8062',10,-10,21,-23,19,-10,15,-4)
      c.restore()
    }
    c.beginPath();c.moveTo(-22,0)
    c.bezierCurveTo(-21,-22,20,-24,22,0)
    c.lineTo(25,5);c.quadraticCurveTo(22,16,1,16)
    c.quadraticCurveTo(-19,16,-24,6);c.closePath()
    paint(cream,charcoal,2.6)
    poly('#ff923e',-13,-13,-2,-17,9,-15,4,-12,0,-7,-6,-11)
    const look=s.fx*3*d
    for(const k of [-1,1]){
      const ex=look+9*k
      oval('#ff9e78',14*k+look,7,4,2)
      oval(charcoal,ex,1,3.5,s.time%3.25>3.14?1:5)
      if(s.time%3.25<3.14)oval('#ffffff',ex+1,-1,1.35)
    }
    line(charcoal,1.6,look-3,6,look,8,look+3,6)
    oval(charcoal,look,5,2,1.5)
    c.restore()
    for(let i=0;i<hearts;i++){
      const x=(i-(hearts-1)/2)*13
      c.beginPath();c.moveTo(x,35)
      c.bezierCurveTo(x-14,26,x-4,20,x,25)
      c.bezierCurveTo(x+4,20,x+14,26,x,35)
      paint(i<s.hp?'#ff4a65':'#55667a',charcoal,1.7)
    }
    c.restore()
  }
  function sparks(){
    for(const p of s.flashes){
      const u=p.t/.56,col=p.type==='hit'?'#ff3c5f':p.type==='gold'||p.type==='block'?honey:jade
      c.save();c.globalAlpha=1-u
      arc(col,3-2*u,p.x,p.y,14+u*62)
      for(let i=0;i<14;i++){
        const a=tau*i/14+u*.4,r=(14+Math.sqrt(u)*56)*(1+i%3*.25)
        sparkle(p.x+r*cos(a),p.y+r*sin(a)-u*18,7-6*u,i%2?'#ffffff':col)
      }
      c.restore()
    }
    if(s.hurt>0){
      const edge=c.createRadialGradient(480,270,237,480,270,550)
      edge.addColorStop(0,'#ff345100');edge.addColorStop(1,s.event==='block'?'#ffbf2f8c':'#ff3451ad')
      c.save();c.globalAlpha=s.hurt/.46;rect(edge,0,0,960,540);c.restore()
    }
  }
  function draw(ctx){
    c=ctx;c.save()
    try{
      c.beginPath();c.rect(0,0,960,540);c.clip()
      c.lineJoin='round';c.lineCap='round';c.globalAlpha=1
      landscape()
      c.save();platform(0);c.clip()
      for(const e of s.foes)if(e.state==='aim')warningLine(e)
      c.restore()
      for(const o of s.cores)core(o)
      wake()
      for(const e of s.foes)foe(e)
      hero()
      sparks()
    }finally{c.restore();c=null}
  }
  return {step,draw,snapshot,reset}
},
settle:function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='settle'||!['alpine','ink','dusk','neon'].includes(world)||
    !['flow','snap','weight'].includes(feel)||!['sweep','switch','pulse'].includes(pattern)||
    !['easy','normal','hard'].includes(difficulty)||![3,5,7].includes(target)||
    !Number.isInteger(seed)||seed<1||seed>9999)throw new TypeError('营造配置有误')
  const {PI,min,max,abs,sin,cos,ceil,floor}=Math,tau=2*PI
  const city=pattern==='sweep',base=pattern==='switch',street=pattern==='pulse'
  const [travel,delay,repeat]={snap:[4,15,8],flow:[9,23,14],weight:[15,31,20]}[feel]
  const [rocks,extra,seconds]={easy:[1,6,45+19*target],normal:[2,3,30+14*target],hard:[3,0,15+11*target]}[difficulty]
  const funds=2*target+(base?5*ceil(target/4):6)+extra
  const cols=5,rows=3,area=cols*rows
  const kinds=city?['water','home','park']:base?['power','mine','mill']:['tree','home','pond']
  const names={water:'水塔',home:'住宅',park:'公园',power:'风塔',mine:'矿场',mill:'工坊',tree:'花树',pond:'池塘',empty:'空地',rock:'山岩',remove:'拆除'}
  const costs={water:2,home:2,park:1,power:3,mine:2,mill:2,tree:1,pond:1,empty:0,rock:0,remove:0}
  const col=i=>i%cols,row=i=>floor(i/cols)
  const near=Array.from({length:area},(_,i)=>[i-1,i+1,i-cols,i+cols].filter(
    j=>j>=0&&j<area&&abs(col(j)-col(i))+abs(row(j)-row(i))===1))
  function hash(i){
    let x=seed+Math.imul(i+1,0x9e3779b9)
    x=Math.imul(x^(x>>>16),0x7feb352d)
    x=Math.imul(x^(x>>>15),0x846ca68b)
    return (x^(x>>>16))>>>0
  }
  const stone=[0,1,3,4,10,11,13,14].sort((a,b)=>hash(a)-hash(b)).slice(0,rocks)
  function evaluate(tiles){
    const cells=tiles.map((kind,id)=>({id,kind,people:0,active:false,net:-1,water:false,park:false,blossom:false,pool:false}))
    const links=[],networks=[]
    let population=0,output=0,homes=0,streets=0,power=0,ore=0
    const connect=(from,to,type)=>links.push({from,to,type})
    if(base){
      // 仅共享边界的建筑交换电力与矿石。每个独立电网先供矿场，再按落点编号供工坊。
      const built=i=>tiles[i]!=='rock'&&tiles[i]!=='empty'
      for(let id=0;id<area;id++){
        if(!built(id)||cells[id].net>=0)continue
        const ids=[id],net=networks.length
        cells[id].net=net
        for(const i of ids)for(const j of near[i]){
          if(!built(j))continue
          if(i<j)connect(i,j,'grid')
          if(cells[j].net<0){cells[j].net=net;ids.push(j)}
        }
        ids.sort((a,b)=>a-b)
        const of=type=>ids.filter(i=>tiles[i]===type)
        const towers=of('power'),mines=of('mine'),mills=of('mill')
        const supply=towers.length*5,miners=min(supply,mines.length)
        const working=min(mills.length,supply-miners,miners*4)
        for(const i of towers)cells[i].active=true
        for(const i of mines.slice(0,miners)){cells[i].active=true;cells[i].people=1}
        for(const i of mills.slice(0,working)){cells[i].active=true;cells[i].people=2}
        const free=supply-miners-working,stock=miners*4-working
        networks.push({ids,supply,miners,working,free,stock,unpowered:mines.length-miners,waiting:mills.length-working})
        output+=working;power+=free;ore+=stock;population+=miners+2*working
      }
    }else{
      for(const a of cells)if(a.kind==='home'){
        const i=a.id
        for(const j of near[i]){
          const k=tiles[j]
          if(city&&k==='water')a.water=true
          else if(city&&k==='park')a.park=true
          else if(street&&k==='tree'&&row(j)===row(i))a.blossom=true
          else if(street&&k==='pond'&&col(j)===col(i))a.pool=true
          else continue
          connect(j,i,k);cells[j].active=true
        }
        a.people=city?(a.water?1+Number(a.park):0):Number(a.blossom)+Number(a.pool)
        a.active=a.people>0
        if(a.active)homes++
        population+=a.people
      }
      if(street)for(const a of cells)if(a.kind==='home'&&a.active){
        for(const j of near[a.id])if(j>a.id&&cells[j].kind==='home'&&cells[j].active){
          streets++;connect(a.id,j,'street')
        }
      }
    }
    const value=city?population:base?output:homes+streets
    return {cells,links,networks,population,output,power,ore,homes,streets,value,score:min(target,value)}
  }
  let s
  function reset(){
    const tiles=Array.from({length:area},(_,i)=>stone.includes(i)?'rock':'empty')
    s={tiles,town:evaluate(tiles),time:0,remaining:seconds,status:'playing',mode:'map',money:funds,
      cursor:7,x:2,y:1,fromX:2,fromY:1,move:0,held:0,axis:0,press:false,pending:false,
      tool:0,prior:0,serial:0,event:'',message:'',age:9,last:null,placed:0,replaced:0,removed:0,
      builtAt:Array(area).fill(-10),goods:0,progress:0,preview:null}
  }
  reset()
  const occupied=()=>!['empty','rock'].includes(s.tiles[s.cursor])
  const choice=()=>s.tool===3?'remove':kinds[s.tool]
  function project(){
    if(s.mode!=='choose'){s.preview=null;return}
    const i=s.cursor,kind=choice(),old=s.tiles[i],cost=costs[kind]-costs[old]
    const tiles=s.tiles.slice()
    tiles[i]=kind==='remove'?'empty':kind
    const town=evaluate(tiles)
    const affected=town.cells.filter((a,id)=>a.active!==s.town.cells[id].active||a.people!==s.town.cells[id].people).map(a=>a.id)
    s.preview={kind,cost,legal:cost<=s.money,changed:kind!==old,town,affected,
      delta:town.value-s.town.value,people:town.population-s.town.population}
  }
  function note(event,msg=''){
    s.event=event;s.serial++;s.age=0;s.message=msg
  }
  function activate(){
    const i=s.cursor,old=s.tiles[i]
    if(s.mode==='map'){
      if(old==='rock'){note('blocked','山岩不能建造，请换地');return}
      s.mode='choose';s.tool=occupied()?kinds.indexOf(old):s.prior
      note('open');project();return
    }
    const p=s.preview
    if(!p.legal){note('blocked','缺'+(p.cost-s.money)+'份材料，可改建或拆除');return}
    if(!p.changed){s.mode='map';note('cancel','保留原建筑');project();return}
    const id=p.kind==='remove'?'empty':p.kind
    const event=id==='empty'?'remove':occupied()?'replace':'place'
    s.money-=p.cost
    if(event==='place')s.placed++
    if(event==='replace')s.replaced++
    if(event==='remove')s.removed++
    if(s.tool<3)s.prior=s.tool
    s.last={id:i,before:old,after:id,delta:p.delta,people:p.people,cost:p.cost,affected:p.affected.slice()}
    s.tiles[i]=id;s.town=p.town;s.builtAt[i]=s.time
    s.mode='map';s.preview=null
    note(event)
    if(s.town.score>=target)s.status='won'
  }
  function move(dir){
    if(s.mode==='choose'){
      if(dir===-1){
        s.mode='map';note('cancel');project()
      }else{
        const n=occupied()?4:3
        s.tool=(s.tool+(dir===-cols?-1:1)+n)%n
        note('select');project()
      }
      return
    }
    const to=s.cursor+dir
    if(!near[s.cursor].includes(to))return
    s.fromX=s.x;s.fromY=s.y;s.cursor=to;s.move=travel
    s.pending=false;s.message=''
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.time+=dt;s.age+=dt
    s.remaining=max(0,seconds-s.time)
    if(s.remaining<1e-8){
      s.remaining=0;s.status='lost';s.pending=false;note('closed');return
    }
    if(base&&s.town.output){
      s.progress+=dt*s.town.output
      const delivered=floor(s.progress+1e-8)
      s.goods+=delivered;s.progress=max(0,s.progress-delivered)
    }
    const dx=Number(!!input.right)-Number(!!input.left)
    const dy=Number(!!input.down)-Number(!!input.up)
    const dir=dy*cols||dx
    if(dir!==s.axis){s.held=0;s.axis=dir}
    if(dir){
      const n=s.held++
      if(n===0||n>=delay&&(n-delay)%repeat===0)move(dir)
    }
    if(s.move>0){
      s.move--
      const t=1-s.move/travel,k=feel==='weight'?t*t*(3-2*t):1-(1-t)**2
      s.x=s.fromX+(col(s.cursor)-s.fromX)*k
      s.y=s.fromY+(row(s.cursor)-s.fromY)*k
    }
    if(input.action&&!s.press)s.pending=true
    s.press=!!input.action
    if(s.pending&&!s.move){s.pending=false;activate()}
  }
  function hint(){
    if(s.status==='won')return '小城建成了'
    if(s.status==='lost')return '工期结束，还差'+(target-s.town.score)
    if(s.message&&s.age<1.3)return s.message
    if(s.mode==='choose'){
      const p=s.preview
      if(!p.legal)return '材料不足，换一座或返回'
      if(!p.changed)return '↑↓改建，选拆除可退材料'
      if(p.kind==='remove')return '拆除退回'+(-p.cost)+'份材料'
      if(p.delta>0)return '确认建'+names[p.kind]+'，'+(base?'开工':city?'入住':'街景')+'+'+p.delta
      if(p.delta<0)return '改建会减'+(-p.delta)+'分，←取消'
      return '确认建'+names[p.kind]+' · '+({water:'邻格供水',home:city?'需紧邻水塔':'需紧邻景观',park:'有水再住1人',
        power:'提供5电',mine:'耗1电产4矿',mill:'需同网1电1矿',tree:'美化左右',pond:'美化上下'})[p.kind]
    }
    if(s.tiles[s.cursor]==='rock')return '山岩不能建，方向键换地'
    if(s.last&&s.age<1.1&&s.last.id===s.cursor){
      if(s.last.people>0)return '新增'+s.last.people+'人，方向键换地'
      if(s.last.people<0)return '迁出'+(-s.last.people)+'人，可再改建'
    }
    if(!s.placed)return '方向键选地，确认挑建筑'
    if(occupied()){
      const cell=s.town.cells[s.cursor]
      if(cell.kind==='home'&&!cell.active)return city?'空房，紧邻水塔才有人住':'空房，左右添花树或上下添池塘'
      if(base&&!cell.active)return s.town.networks[cell.net].free?'缺矿，请紧邻建矿场':'缺电，请紧邻建风塔'
      return '方向键换地，确认可改建'
    }
    if(base)return '建筑相邻联网，连上矿和电'
    return city?'住宅挨水塔，旁加公园':'小屋挨景，相邻再连街'
  }
  function snapshot(){
    const {status,time,remaining,mode,money,cursor,x,y,move,pending,tool,serial,event,placed,replaced,removed,age,goods,progress}=s
    const {score,value,population,output,power,ore,homes,streets,cells,links,networks}=s.town,p=s.preview
    return {status,score,target,hint:hint(),time,remaining,seconds,world,pattern,feel,difficulty,seed,cols,rows,phase:mode,
      mode,money,funds,cursor,x,y,move,pending,travel,delay,repeat,tool,serial,event,age,placed,replaced,removed,
      tiles:s.tiles.slice(),options:[...kinds,...(occupied()?['remove']:[])],costs:{...costs},value,population,
      output,power,ore,homes,streets,goods,progress,cells:cells.map(a=>({...a})),links:links.map(a=>({...a})),
      networks:networks.map(n=>({...n,ids:n.ids.slice()})),last:s.last&&{...s.last,affected:s.last.affected.slice()},
      preview:p&&{kind:p.kind,cost:p.cost,legal:p.legal,changed:p.changed,delta:p.delta,people:p.people,
        score:p.town.score,affected:p.affected.slice(),output:p.town.output,power:p.town.power,ore:p.town.ore}}
  }

  // 棋盘是向远处收窄的三排露台。所有输入用格号，绘制只读取状态。
  let c,horizon
  const blue=world==='alpine',red=world==='dusk',night=world==='neon',mist=world==='ink'
  const navy='#173249',paper='#fff5d6',honey='#ffca45',timber='#734533'
  const rnd=i=>(hash(i+2230)%10000)/10000
  function gradient(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((f,i)=>g.addColorStop(i/(colors.length-1),f))
    return g
  }
  function paint(f,b,w=2){
    if(f){c.fillStyle=f;c.fill()}
    if(b){c.lineWidth=w;c.strokeStyle=b;c.stroke()}
  }
  function rect(f,x,y,w,h,r=0,b,t){
    if(!r&&!b){c.fillStyle=f;c.fillRect(x,y,w,h);return}
    c.beginPath();c.roundRect(x,y,w,h,r);paint(f,b,t)
  }
  function dot(f,x,y,w,h=w,b,t){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);paint(f,b,t)
  }
  function begin(points){
    c.beginPath();c.moveTo(points[0],points[1])
    for(let j=2;j<points.length;j+=2)c.lineTo(points[j],points[j+1])
  }
  function poly(f,...p){begin(p);c.closePath();paint(f)}
  function line(f,w,...p){begin(p);paint(null,f,w)}
  function curve(f,w,x,y,u,v,a,b){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,a,b);paint(null,f,w)
  }
  function group(x,y,k,angle,fn){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);fn();c.restore()
  }
  function text(value,x,y,size,color=navy,width=210){
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=color
    c.font='bold '+size+'px "Microsoft YaHei UI","PingFang SC",system-ui,sans-serif'
    c.fillText(String(value),x,y,width)
  }
  function star(x,y,r,f=paper){
    poly(f,x,y-r,x+r*.23,y-r*.2,x+r*.83,y,x+r*.23,y+r*.2,x,y+r,x-r*.23,y+r*.2,x-r*.83,y,x-r*.23,y-r*.2)
  }
  function cloud(x,y,k){
    group(x,y,k,0,()=>{
      for(const [a,b,r] of [[-51,-9,21],[-20,-13,28],[13,-18,37],[56,-9,19]])dot('#fff9df',a,b,r,r*.75)
      rect('#fff9df',-74,-9,165,13,7)
    })
  }
  function pine(x,y,k,snow){
    group(x,y,k,0,()=>{
      rect(timber,-3,-30,7,30)
      for(let i=0;i<3;i++){
        const w=23-4*i,v=-10-16*i
        poly(i===0?'#18584b':i===1?'#268561':'#57a553',-w,v,0,v-35,w,v)
        if(snow)poly('#f3ffff',-w*.81,v-6,0,v-35,w*.83,v-5,4,v-12,-4,v-8,-6,v-15)
      }
    })
  }
  function terrain(){
    const sky=blue?['#368ed0','#9be1ee','#fef8da']:red?['#d95040','#fc9b52','#ffe499']:
      night?['#201750','#6643aa','#e87cb5']:['#83a9a3','#d7e2ca','#fff1ca']
    rect(gradient(0,173,...sky),0,0,960,540)
    const sun=night?494:red?627:blue?427:257
    for(let j=3;j>0;j--)dot(night?'#fec5ff2a':'#fff5b530',sun,68,39+j*19)
    dot(night?'#f398be':mist?'#ff9167':'#fff5c3',sun,68,42)
    if(!night){
      c.save();c.globalAlpha=.68;cloud(125,58,.8);cloud(386,71,.53);cloud(724,58,1.04);c.restore()
    }
    if(blue){
      for(let i=0;i<10;i++){
        const x=i*117-26,y=34+58*rnd(i)
        poly('#5883b2',x-126,197,x,y,x+116,197)
        poly('#88b4ce',x,y,x+116,197,x+15,197)
        poly('#f3fbff',x-69,y+(197-y)*.55,x,y,x+58,y+(197-y)*.5,x+18,y+39,x+10,y+57,x-6,y+38,x-18,y+59,x-33,y+46)
      }
      for(let i=0;i<39;i++)pine(i*26,174,.41+.61*rnd(i+28),true)
    }else if(red){
      for(let i=0;i<7;i++){
        const x=i*178-60,y=60+48*rnd(i+68)
        poly('#ca6f48',x-118,200,x-49,y+55,x-39,y,x+59,y,x+80,y+68,x+125,200)
        poly('#ef9348',x-118,200,x-49,y+55,x-39,y,x+22,y,x-16,200)
        line('#ffcb65',5,x-42,y,x+60,y)
        line('#ffa867',4,x-39,y+17,x+18,y+17)
      }
      for(let i=0;i<6;i++)dot(i%2?'#fac456':'#f59643',i*186,209,201,117*rnd(77+i))
    }else if(night){
      for(let i=0;i<4;i++)rect('#b565bc',sun-42,74+9*i,84,3+i)
      for(let i=0;i<65;i++)star(rnd(i+222)*960,rnd(i+310)*104,1.5+1.7*rnd(i+18))
      for(let j=0;j<2;j++)for(let i=0;i<23;i++){
        const x=47*i-16*j,w=34+20*rnd(i+376),y=31+51*j+75*rnd(i+100*j)
        const neon=i%3?'#9f95ff':'#75ffeb'
        rect(j?'#222855':'#453678',x,y,w,213)
        line(neon,2,x,y,x+w,y,x+w,y+47)
        if(i%5===0)line('#ec89ce',3,x+20,y,x+20,y-23)
        for(let k=0;k<9;k++)if(rnd(j*32+k+i*9)>.35)rect(neon,x+6,y+8+k*11,w*.62,3)
      }
    }else{
      for(let j=0;j<3;j++)for(let i=0;i<11;i++){
        const x=96*i-j*22,y=23+24*j+46*rnd(i+j*24)
        c.beginPath();c.moveTo(x-70,185)
        c.bezierCurveTo(x-13,117,x-56,y+13,x,y)
        c.bezierCurveTo(x+41,y+1,x+10,121,x+106,185)
        paint(gradient(y,99,['#638484','#426d6e','#26545b'][j],'#dfe6d0'))
      }
      const x=581
      line('#123748',4,x,21,x,63)
      for(let i=0;i<3;i++){
        const y=46+i*24,w=i*6+24
        rect('#123748',x-w*.6,y,w*1.2,29)
        poly('#123748',x-w,y-4,x-11,y-5,x,y-15,x+11,y-5,x+w,y-4,x+w-5,y+3,x-w+4,y+3)
        rect('#ffd685',x-4,y+7,8,10)
      }
      for(let i=0;i<4;i++){
        const x=172+i*42,y=45+9*sin(i*2)
        curve('#243d4a',2,x-14,y-5,x-3,y-7,x,y+3)
        curve('#243d4a',2,x,y+3,x+6,y-6,x+14,y-4)
      }
    }
    const sea=night?['#4465a6','#243973','#172c50']:red?['#5ad5be','#239d9d','#116a7f']:['#84d5ca','#52adc0','#277396']
    rect(gradient(148,390,...sea),0,148,960,392)
    for(let j=0;j<110;j++)rect(night?'#8ab9ff40':'#fff9cf52',rnd(j+1220)*960,154+rnd(j+1412)*401,11+42*rnd(j+900),2.4,2)
    for(const [x,y,k] of [[15,210,.7],[666,280,.56],[22,330,.52],[691,181,.42]]){
      dot('#12395674',x,y+9,41*k,10*k)
      dot(blue?'#c5e4f5':night?'#5777a1':'#d4b584',x,y,32*k,14*k)
      pine(x,y-6,k,blue)
    }
  }
  function point(x,y){
    const size=108+7*y
    return [338+(x-2)*size,189+104*y+3*y*y]
  }
  const center=i=>point(col(i),row(i))
  function corners(x,y,pad=0){
    const list=[]
    for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const [a,b]=point(x+dx*.5,y+dy*.5)
      list.push(a-dx*pad,b-dy*pad)
    }
    return list
  }
  function landscape(){
    if(!horizon&&typeof OffscreenCanvas==='function'){
      const off=new OffscreenCanvas(960,540),g=off.getContext('2d')
      if(g){
        const old=c;c=g;c.lineCap='round';c.lineJoin='round'
        try{terrain();horizon=off}finally{c=old}
      }
    }
    if(horizon)c.drawImage(horizon,0,0)
    else terrain()
    for(let i=0;i<26;i++){
      const y=154+353*rnd(411+i),x=(rnd(664+i)*950+7*s.time)%970
      star(x,y,3+2*sin(s.time*1.8+i))
    }
    const border=night?'#365d83':blue?'#71a6ba':red?'#b77a51':'#6f9561'
    const [x1,y1]=point(-.5,-.5),[x2,y2]=point(4.5,2.5),x3=676-x2
    poly('#122f4899',x1-6,y1+16,676-x1+8,y1+16,x2+15,y2+35,x3-14,y2+35)
    poly(border,x3-6,y2,x2+6,y2,x2+3,y2+26,x3-2,y2+26)
    for(let k=0;k<18;k++)rect('#3d404756',x3+10+k*34,y2+5,18,10+6*rnd(963+k),3)
    const soil=night?'#2f5071':red?'#c58a51':blue?'#b2d3da':'#a3b068'
    poly(soil,x1-4,y1-5,676-x1+4,y1-5,x2+7,y2+4,x3-7,y2+4)
    const plots=blue?['#e4fafa','#cfeced']:mist?['#acd577','#c4e18f']:red?['#ffd479','#f6c374']:['#5586a4','#497a99']
    for(let i=0;i<area;i++){
      const [x,y]=center(i),p=corners(col(i),row(i),4)
      begin(p);c.closePath();paint(plots[i%2],night?'#7cc8cd':'#ffffddaa',2)
      for(let j=0;j<6;j++){
        const k=i*6+j,a=x-38+76*rnd(502+k),b=y-30+69*rnd(190+k)
        if(j%2===0)line(night?'#9ed9ff62':'#9a994f51',2,a-3,b-3,a,b,a+4,b-4)
        else dot(night?'#adfff5ae':'#fffbe88f',a,b,2.4)
      }
      if(s.tiles[i]==='empty'){
        line('#0f374f40',3,x-7,y,x+7,y)
        line('#0f374f40',3,x,y-7,x,y+7)
      }
    }
  }

  function structure(kind,on,x,y,k){
    group(x,y,k,0,()=>{
      const t=s.time,lit=on?'#ffe45e':'#446784'
      const wall=night?'#6c85ce':red?'#fff3c2':'#fff1cc',eave=mist?'#205568':night?'#4b429b':'#b0462f'
      const roof=mist?'#478d90':night?'#ac74ed':blue?'#ef6450':'#f47336'
      const plank=(...p)=>{line('#654033',9,...p);line('#c88345',4,...p)}
      const smoke=(x,y)=>{
        for(let j=0;j<3&&on;j++){
          const a=(t*.55+j/3)%1
          c.save();c.globalAlpha*=1-a
          dot('#fffbea',x+11*a,y-26*a,4+5*a);c.restore()
        }
      }
      dot('#19384b4a',3,0,42,13)
      if(kind==='rock'){
        pine(24,-5,.71,blue)
        poly('#536477',-42,-1,-23,-44,-4,-56,21,-37,32,-2,4,8)
        poly('#8796a5',-42,-1,-23,-44,-3,-49,-11,-12,3,7)
        poly(blue?'#fafdf2':'#bdc8c8',-31,-27,-22,-48,-4,-57,15,-45,-4,-34,-12,-29,-16,-34)
        poly('#76889a',1,4,13,-18,31,-20,43,3,16,10)
        poly('#d4dcd0',6,-5,13,-18,31,-20,35,-14,20,-11)
        return
      }
      if(kind==='home'){
        rect(wall,-33,-43,67,44,3,navy,3)
        rect(night?'#44538d':'#de985d',10,-42,23,42)
        rect('#844639',-23,-24,18,25,6,navy,2)
        rect(lit,-19,-19,10,9,2)
        rect(lit,15,-28,13,16,2,navy,3)
        rect(timber,13,-10,17,3)
        if(night){
          rect('#543886',-36,-66,73,25,5,navy,3)
          line('#6fffff',5,-36,-45,37,-45)
          for(let j=-25;j<30;j+=16)rect(on?'#ff98c6':navy,j,-60,10,9,2)
          line('#74e4fb',4,18,-67,18,-80)
          dot('#ffbeea',18,-80,4)
        }else if(red){
          rect('#f3b460',-37,-48,75,10,3,timber,3)
          c.beginPath();c.arc(-5,-48,25,PI,tau);paint('#21a199',navy,3)
          curve('#7aeee0',4,-22,-55,-18,-65,-9,-65)
          dot(honey,-5,-76,5)
          rect('#faf3d7',18,-66,12,18,3,timber)
        }else{
          rect('#ab5637',18,-68,11,34,1,timber)
          smoke(23,-69)
          poly(eave,-43,-35,-18,-72,15,-72,43,-35,40,-30,-42,-30)
          poly(roof,-42,-37,-18,-73,17,-73,42,-37)
          for(let j=-9;j<17;j+=9)line(eave,2,j,-69,j+23,-38)
          poly(wall,-38,-34,-17,-64,5,-34)
          line(eave,5,-42,-33,-18,-70,9,-35)
          if(mist){
            line(eave,5,-49,-43,-41,-35,-18,-72,16,-72,43,-36,49,-43)
            dot('#ec5c4a',34,-24,5,9)
          }else line('#fffef2',7,-42,-35,-18,-71,17,-71,41,-37,9,-37,-18,-71)
          dot(lit,-17,-42,5,5,navy,3)
        }
        rect('#6a9249',-39,-10,10,12,4)
        dot('#97c83b',-35,-11,8)
        line('#c68750',4,-30,2,33,2)
      }else if(kind==='water'){
        plank(-29,0,-17,-49);plank(29,0,17,-49)
        plank(-21,-4,21,-32);plank(21,-4,-21,-32)
        rect('#1d79a1',-30,-63,60,35,5,navy,3)
        dot('#135775',0,-30,31,6)
        rect('#31b6db',-26,-58,39,28,4)
        rect('#89edff',-22,-58,5,25,3)
        poly('#f05e34',-37,-61,0,-85,37,-61)
        poly('#ff9e45',-37,-61,0,-85,8,-61)
        line(navy,4,-36,-61,36,-61)
        dot(honey,0,-84,4)
        poly('#f4ffff',-8,-43,0,-57,8,-43)
        dot('#f4ffff',0,-43,8)
        line('#4aacd2',4,30,-44,36,-44,36,-18)
        if(on)dot('#3fd3ff',36,-14+15*(t*1.6%1),3,5)
      }else if(kind==='tree'||kind==='park'){
        if(kind==='park'){
          pine(-20,0,.99,blue);pine(9,-13,.73,blue)
          line(timber,5,0,2,0,-21);line(timber,5,30,2,30,-21)
          rect('#f47c34',-5,-24,41,10,2,timber)
          rect('#ffb237',-7,-11,46,7,2,timber)
        }else{
          plank(0,0,-4,-47);plank(-3,-11,23,-42);plank(-1,-17,-26,-36)
          for(const [a,b,r] of [[-20,-44,21],[20,-40,19],[0,-61,23],[4,-39,17]]){
            dot('#c83c68',a,b+4,r)
            dot('#ff81a3',a,b-2,r)
            dot('#ffbdd0',a-6,b-9,r*.53)
            star(a+6,b-2,7)
          }
          for(let i=0;i<3;i++){
            const d=(t*.4+i*.32)%1
            dot('#fff0f5',22+i*5-12*sin(d*7),-41+47*d,4,3)
          }
        }
        for(let i=0;i<4;i++)dot(i%2?'#89c046':'#579d4b',-32+i*8,0,7)
      }else if(kind==='pond'){
        dot('#866041',0,-7,45,28)
        dot('#efe3ae',0,-10,46,27)
        dot('#239dae',0,-10,41,22)
        dot('#4bdbdb',0,-9,35,18)
        dot('#1e9365',-18,-15,11,6);dot('#a9ce47',15,-3,13,6)
        dot('#ff749a',15,-8,7,5)
        line('#fff7f2',3,-16,-2,-8,-2)
        curve('#9d4238',6,-38,-21,-9,-45,28,-30)
        for(let j=0;j<4;j++)line('#a14136',4,-38+22*j,-23-9*sin(j*.9),-38+22*j,-33-9*sin(j*.9))
        curve('#ef6144',5,-38,-33,-9,-57,28,-42)
      }else if(kind==='power'){
        poly('#3c6177',-13,1,-6,-55,6,-55,14,1)
        poly('#f7f7e4',-10,0,-6,-55,1,-55,4,0)
        line(navy,4,-16,0,16,0)
        group(0,-51,1,t*1.8,()=>{
          for(let j=0;j<3;j++){
            c.rotate(tau/3)
            poly(navy,-6,0,-8,-26,0,-46,5,-46,6,-2)
            poly('#ecf9ff',-3,0,-5,-26,2,-43,3,0)
            poly('#fc7837',-5,-29,2,-43,3,-29)
          }
        })
        dot('#ea8a33',0,-51,10,10,navy,3);dot('#ffd86b',0,-51,5)
      }else if(kind==='mine'){
        poly('#49536a',-44,1,-32,-46,-16,-64,8,-58,25,-32,42,0)
        poly('#8a8b9a',-44,1,-32,-46,-16,-64,-4,-48,-16,-6)
        poly('#c4b09d',-31,-45,-16,-64,8,-58,-4,-47)
        rect(navy,-26,-36,45,37,5)
        plank(-26,0,-21,-39,19,-39,24,0)
        line('#ffc765',5,-31,-38,27,-38)
        dot(lit,-5,-27,6)
        for(let j=0;j<3;j++)poly(j===1?'#f89a2c':'#fff16a',6+j*10,0,3+j*10,-14-j*4,12+j*10,-20-j*5,16+j*10,-8)
        rect('#88473a',1,-8,34,12,2,navy)
        dot(navy,7,4,4);dot(navy,29,4,4)
      }else if(kind==='mill'){
        rect('#b44e3e',15,-70,14,41,3,navy,3)
        rect(paper,15,-63,14,9);smoke(22,-70)
        rect('#d68038',-33,-38,67,39,4,navy,3)
        poly('#e95935',-38,-38,-16,-58,-16,-42,8,-58,8,-42,18,-50,39,-38)
        line(navy,4,-36,-37,-16,-56,-16,-41,8,-56,8,-41,17,-49,38,-37,-36,-37)
        for(let j=0;j<2;j++)rect(lit,8+j*11,-29,9,15,2,navy)
        group(-15,-19,1,on?t*1.7:0,()=>{
          for(let i=0;i<8;i++){c.rotate(PI/4);rect(navy,-4,-19,8,14)}
          dot(lit,0,0,14,14,navy,4);dot(navy,0,0,6)
        })
      }
    })
  }
  function buildings(){
    const t=s.time,p=s.preview,town=p?.town||s.town,focus=town.cells[s.cursor]
    const route={water:'#2eadef',park:'#8ee637',street:'#ffd144',tree:'#fd73a5',pond:'#1bdecd',grid:honey}
    if(!s.move&&focus.kind!=='rock'){
      for(const j of near[s.cursor]){
        const kind=focus.kind
        if(kind==='empty'||kind==='tree'&&row(j)!==row(s.cursor)||kind==='pond'&&col(j)!==col(s.cursor))continue
        if(town.cells[j].kind!=='empty')continue
        begin(corners(col(j),row(j),9));c.closePath();paint('#fefab540','#fff7bf',4)
      }
    }
    const warn=focus.kind==='rock'||(p&&!p.legal)||p?.kind==='remove',gold=warn?'#ff715c':honey
    const frame=corners(s.x,s.y,4)
    begin(frame);c.closePath();paint(warn?'#ff817a66':'#ffde7877',navy,11)
    paint(null,gold,7.5+sin(t*5))
    if(focus.kind==='empty'&&!p){
      const [x,y]=point(s.x,s.y)
      const j=y-4+sin(t*4)*3
      dot('#66431755',x,y+17,24,9)
      dot(honey,x,j,27,27,navy,4)
      line(navy,7,x-11,j,x+11,j);line(navy,7,x,j-11,x,j+11)
    }
    for(const {from,to,type} of town.links){
      const [x,y]=center(from),[a,b]=center(to),net=town.cells[from].net
      const working=base?town.networks[net].supply>0:town.cells[to].active
      line(navy,17,x,y+16,a,b+16)
      line(working?route[type]:'#858397',10,x,y+16,a,b+16)
      if(working){
        const f=.5+.29*sin(3.6*t+from)
        dot('#ffffe1',x+f*(a-x),y+16+f*(b-y),5)
      }
    }
    for(const v of town.cells){
      const i=v.id,[x,y]=center(i),elapsed=t-s.builtAt[i]
      const ghost=p&&p.changed&&s.cursor===i
      const k=.89+.06*row(i)
      if(ghost&&p.kind==='remove'){
        c.save();c.globalAlpha=.35;structure(s.tiles[i],false,x,y+22,k);c.restore()
        line(navy,12,x-18,y-18,x+18,y+18);line(navy,12,x+18,y-18,x-18,y+18)
        line('#ff876b',8,x-18,y-18,x+18,y+18);line('#ff876b',8,x+18,y-18,x-18,y+18)
      }
      if(v.kind==='empty')continue
      if(v.active)dot('#fff88e73',x,y+13,46,27)
      const bounce=elapsed<.44?sin(elapsed*19)*.25*(1-elapsed/.44):0
      c.save()
      if(ghost)c.globalAlpha=p.legal?.82:.5
      if(!v.active&&(v.kind==='home'||v.net!==-1))c.globalAlpha*=.72
      structure(v.kind,v.active,x,y+22+(ghost?3*sin(t*5)-6:0),k*(1+bounce))
      c.restore()
      if(v.people){
        for(let j=0;j<v.people;j++){
          const a=x+22+j*14,b=y+32+2*sin(t*6+i+j)
          dot('#253c5377',a,y+34,9,4)
          dot(j?'#db5d43':'#44c8de',a,b-5,6,7,navy,2)
          dot('#ffd391',a,b-15,7,7,navy,2)
          line(navy,4,a-6,b-19,a+5,b-20)
        }
      }else if(v.net>=0&&!v.active||v.kind==='home'){
        dot(navy,x+27,y+14,16,16,'#fff2ca',2)
        text('!',x+27,y+14,28,'#ffbf58')
      }
      if(elapsed<.65||p?.affected.includes(i)){
        const q=elapsed<.65?1-elapsed/.65:1
        for(let j=0;j<4;j++){
          const theta=j*1.6+.3+q*.72
          star(x+44*sin(theta),y-10+41*cos(theta),q*(7+3*sin(t*9+j)))
        }
      }
    }
    const [a,b]=point(s.x,s.y)
    if(focus.kind!=='empty'||p){
      const y=b-49+sin(t*5)*3
      poly(navy,a-22,y-11,a+22,y-11,a,y+10)
      poly(gold,a-15,y-8,a+15,y-8,a,y+5)
    }
  }
  function palette(){
    const p=s.preview,unit=city?'入住':base?'开工':'街景'
    const n=occupied()?4:3,selected=s.tiles[s.cursor]
    const board='#122e43',cream='#fff7dc',cool='#99f4dd',salmon='#ff9676'
    rect('#10263b88',689,98,263,437,24)
    rect(board,683,91,263,437,24,'#ffeecc',4)
    const left=ceil(s.remaining)
    dot(cream,717,125,17)
    line(navy,4,717,115,717,125,724,129)
    text(left,769,126,35,left<=12?salmon:cream)
    for(let j=0;j<3;j++)rect('#ffae57',828+j%2*21-(j===2?0:10),126-floor(j/2)*15,20,13,2)
    text(s.money,899,126,36,honey)
    const delta=p?.legal&&p.changed?p.delta:0
    const change=delta>0?'+'+delta:delta?String(delta):''
    const total=base?s.town.output:city?s.town.population:s.town.value
    rect('#23485b',696,155,237,53,14)
    text(unit+' '+total,delta?773:815,182,34,cream)
    if(delta)text(change,888,182,35,delta>0?cool:salmon)
    const h=n===4?61:81
    for(let i=0;i<n;i++){
      const y=212+h*(i+.5),kind=kinds[i]||'remove'
      const active=p&&s.tool===i
      const refund=occupied()&&kind==='remove'
      const value=refund?'+'+costs[selected]:costs[kind]
      const short=costs[kind]-costs[selected]>s.money
      const shade=active?navy:short?salmon:cream
      rect(active?(short||refund?'#fd9c7c':honey):'#1b3b50',696,y-h*.5+3,237,h-6,13)
      if(refund){
        line(shade,6,718,y-11,740,y+11);line(shade,6,718,y+11,740,y-11)
      }else structure(kind,true,732,y+(n===4?18:24),n===4?.52:.68)
      text(names[kind],813,y+1,35,shade)
      text(value,894,y+1,33,active?navy:short?salmon:refund?cool:honey,61)
    }
    const note=p?'↑↓选  ←取消':selected==='rock'?'山岩禁建':occupied()?'确认改建':'确认选址'
    text(note,815,490,33,p?honey:cream,231)
    const under=base?s.town.networks[s.town.cells[s.cursor].net]:null
    let guide
    if(city)guide='住宅挨水塔住 1 人，挨公园再加 1'
    else if(street)guide='屋旁左右种花，上下造池，连屋加分'
    else if(under&&!p)guide='本网余电 '+under.free+'   余矿 '+under.stock+'   总产 '+s.goods
    else guide='相邻联网，风塔供电，矿场供矿，开工得分'
    if(base&&p&&p.kind!=='remove')guide='风塔供 5 电，矿用 1 电，工坊耗 1 电 1 矿'
    if(p&&p.kind==='remove')guide='拆除退 '+(-p.cost)+' 份材料，确认拆除或按左返回'
    if(p&&!p.legal)guide='还缺 '+(p.cost-s.money)+' 份材料，拆除旧建筑可回收'
    if(s.status==='won')guide='小城建成，共有 '+s.town.population+' 位居民'
    if(s.status==='lost')guide='工期结束，距目标还差 '+(target-s.town.score)
    rect(board,21,474,640,55,18,cream,3)
    text(guide,341,502,33,cream,612)
  }
  function draw(ctx){
    c=ctx
    c.save()
    try{
      c.beginPath();c.rect(0,0,960,540);c.clip()
      c.lineCap='round';c.lineJoin='round'
      landscape();buildings();palette()
    }finally{c.restore();c=null}
  }
  return {step,draw,snapshot,reset}
},
construct:function createScene(config){
  const {engine,pattern,seed,feel,difficulty,target,world}=config||{}
  const tier=['easy','normal','hard'].indexOf(difficulty)
  const touch=['snap','flow','weight'].indexOf(feel)
  if(engine!=='construct'||tier<0||touch<0||!Number.isInteger(seed)||seed<1||seed>9999||
     ![3,5,7].includes(target)||!['sweep','switch','pulse'].includes(pattern)||
     !['alpine','dusk','ink','neon'].includes(world))throw new TypeError('礼岛配置不完整')
  const bridges=pattern==='sweep',garden=pattern==='switch',pond=pattern==='pulse'
  const cols=7,rows=5,N=cols*rows,home=14,first=15,all=Array.from({length:N},(_,i)=>i)
  const col=i=>i%cols,row=i=>Math.floor(i/cols),inside=i=>col(i)>0&&col(i)<6&&row(i)>0&&row(i)<4
  const near=all.map(i=>[i-1,i+1,i-cols,i+cols].filter(j=>j>=0&&j<N&&Math.abs(col(i)-col(j))<=1))
  const [repeatDelay,repeatGap,ease]=[[10,6,.75],[19,10,.36],[29,14,.18]][touch]
  const maxLives=4-tier,capacity=(bridges?5:garden?6:10)-tier
  const spot=i=>[76+100*col(i),88+81*row(i)]
  const {sin,cos,PI,min,max,abs,floor,round}=Math,TAU=2*PI
  const material=bridges?'桥板':garden?'草地':'堤石'
  const rotate=shape=>shape.map(([x,y])=>[-y||0,x])
  const pinShape=(pin,shape)=>shape.map(([dx,dy])=>{
    const x=col(pin)+dx,y=row(pin)+dy
    return x>=0&&x<cols&&y>=0&&y<rows?y*cols+x:-1
  })
  // The bow on the plan is the origin. Adjacent blades must form the
  // whole requested footprint. Disconnected islands are allowed to remain.
  const motifs=[
    [[0,0],[1,0],[0,1]],[[0,0],[1,0],[-1,0]],
    [[0,0],[1,0],[-1,0],[0,1]],[[0,0],[1,0],[0,1],[1,1]],
    [[0,0],[1,0],[2,0],[0,1]],[[0,0],[1,0],[0,1],[-1,1]],
    [[0,0],[1,0],[-1,0],[0,1],[0,-1]],
    [[0,0],[1,0],[2,0],[0,1],[0,2]],
    [[0,0],[-1,0],[1,0],[-1,1],[1,1]]
  ]
  const around=points=>[...new Set(points.flatMap(i=>near[i]))].filter(i=>!points.includes(i))
  function grow(start,allow){
    const list=[start],seen=new Set(list)
    for(const i of list)for(const v of near[i])if(!seen.has(v)&&allow(v)){
      seen.add(v);list.push(v)
    }
    return list
  }
  let s
  function design(){
    let rng=(Math.imul(seed,2654435761)^0xf1ea5eed)>>>0
    function choose(a){
      rng=(Math.imul(rng,1664525)+1013904223)>>>0
      return a[floor(rng/4294967296*a.length)]
    }
    // Keep an accessible landing to the right of the post house. All
    // permanent rocks also leave a connected field for the cursor.
    const rocks=[]
    for(let n=0;n<tier+2;n++){
      const options=all.filter(i=>i!==home&&i!==first&&!rocks.includes(i)&&
        grow(home,v=>v!==i&&!rocks.includes(v)).length===N-1-rocks.length)
      if(options.length)rocks.push(choose(options))
    }
    if(bridges){
      const stops=[home]
      for(let n=0;n<target;n++){
        const distances=Array(N).fill(Infinity),queue=stops.slice()
        for(const id of queue)distances[id]=0
        for(const id of queue)for(const j of near[id])if(!rocks.includes(j)&&distances[j]===Infinity){
          distances[j]=distances[id]+1;queue.push(j)
        }
        const sites=all.filter(i=>(col(i)+row(i))%2===0&&distances[i]>0&&distances[i]<=capacity+1)
        // Connected bipartite grid: every next even tile is two hops from
        // another even tile. Favour at least one long span when available.
        const far=sites.filter(i=>distances[i]>=4)
        stops.push(choose(far.length&&n%2===0?far:sites))
      }
      return {rocks,houses:stops.slice(1),orders:[]}
    }
    const orders=[]
    for(let n=0;n<target;n++){
      const previous=orders.at(-1)
      const zones=all.filter(i=>inside(i)&&!rocks.includes(i)&&i!==previous?.pin&&(n||i!==first))
      if(garden){
        const limit=n===0?[2,5,6][tier]:[6,8,9][tier]
        const options=[]
        for(let k=0;k<limit;k++)if(k!==previous?.motif){
          const sites=zones.filter(i=>{
            let a=motifs[k]
            for(let turn=0;turn<4;turn++,a=rotate(a)){
              if(pinShape(i,a).every(j=>j>=0&&!rocks.includes(j)))return true
            }
            return false
          })
          if(sites.length)options.push({k,sites})
        }
        const {k,sites}=choose(options)
        orders.push({pin:choose(sites),motif:k,shape:motifs[k]})
      }else{
        // Certify an enclosed connected basin of this size can fit. Do not
        // retain its perimeter or use it to steer the player.
        function fits(zone,quota){
          const rim=around(zone).filter(i=>!rocks.includes(i))
          if(zone.length===quota)return rim.length<=capacity
          return rim.some(i=>inside(i)&&fits([...zone,i],quota))
        }
        const quota=n===0?2+tier:choose([2,3,4].filter(q=>q!==previous.quota))
        const pins=zones.filter(i=>fits([i],quota))
        orders.push({pin:choose(pins),quota})
      }
    }
    return {rocks,houses:[],orders}
  }
  function stage(){
    const order=s.orders[s.score]
    s.pin=order?.pin??-1
    s.shape=order?.shape||[]
    s.quota=order?.quota??0
    if(s.built.delete(s.pin))s.refunds++
    check()
  }
  function check(){
    const {pin,built,rocks,houses,done}=s
    s.ready=[];s.connected=[];s.water=[];s.open=false
    if(bridges){
      const queue=[home,...done],prev=Array(N)
      for(const i of queue)prev[i]=-1
      for(const i of queue)for(const j of near[i]){
        if(prev[j]!==undefined)continue
        if(built.has(j)){prev[j]=i;queue.push(j)}
        else if(houses.includes(j)){
          s.ready.push(j);prev[j]=i
        }
      }
      s.connected=queue
    }else if(garden){
      s.connected=grow(pin,i=>built.has(i))
      if(s.connected.length===s.shape.length){
        let a=s.shape
        for(let k=0;k<4;k++,a=rotate(a)){
          if(pinShape(pin,a).every(i=>s.connected.includes(i))){s.ready.push(pin);break}
        }
      }
    }else{
      s.water=grow(pin,i=>!rocks.includes(i)&&!built.has(i))
      s.open=s.water.some(i=>!inside(i))
      if(!s.open&&s.water.length===s.quota)s.ready.push(pin)
    }
  }
  // Reserve a connected house, then stamp a real origin. An edit releases
  // the reservation: a parcel cannot follow a bridge that has been lifted.
  function reserve(id){
    s.pickup=id;s.departures={}
    if(id<0)return
    const fifo=[[id]],seen=new Set([id])
    for(const path of fifo)for(const j of near[path[0]]){
      if(seen.has(j))continue
      seen.add(j)
      if(j===home||s.done.includes(j))s.departures[j]=[j,...path]
      else if(s.built.has(j))fifo.push([j,...path])
    }
  }
  function reset(){
    s={...design(),status:'playing',score:0,tick:0,held:0,dir:0,hold:0,selected:first,
      lives:maxLives,armed:-1,built:new Set(),done:[],placed:0,removed:0,refunds:0,
      serial:0,event:'',message:'',age:999,lastCell:-1,route:[],travel:0,remaining:0,
      fx:[],ghostX:col(first),ghostY:row(first),last:null,pickup:-1,departures:{}}
    stage()
  }
  function type(i){
    if(s.rocks.includes(i))return 'rock'
    if(bridges&&i===home)return 'home'
    if(s.done.includes(i))return 'dock'
    if(i===s.pin||s.houses.includes(i))return 'goal'
    return s.built.has(i)?'built':'sea'
  }
  function goalHint(){
    if(bridges)return '用桥板把邮局和礼屋连起来'
    if(garden)return '照图拼草地，蝴蝶结对准花心'
    return '围住花，池水共'+s.quota+'格，花也算'
  }
  function problem(){
    if(bridges)return '桥还没连通'
    if(garden){
      const d=s.shape.length-s.connected.length
      return d>0?'还缺'+d+'格相连草地':d<0?'多连了'+(-d)+'格草地':'形状不合，试试旋转'
    }
    return s.open?'池水仍与外海相通':s.water.length>s.quota?'池子太大，往里填':'池子太小，往外扩'
  }
  function hint(){
    if(s.status==='won')return '礼物送达，小岛落成！'
    if(s.status==='lost')return '试送机会用完了，重开再试'
    if(s.remaining)return bridges?'礼物正沿桥送往小屋':'正在为小岛系上缎带'
    if(s.armed>=0)return '再按一次会扣心，移开可取消'
    if(s.age<55&&s.message)return s.message
    const kind=type(s.selected)
    if(s.pickup>=0)return '点亮起的码头，礼物沿桥出发'
    if(kind==='goal')return s.ready.includes(s.selected)?(bridges?'选这间礼屋，再点发光码头':'这里已就绪，确认送礼'):problem()
    if(s.ready.length)return bridges?'先选发光礼屋，再点亮码头':'点发光的蝴蝶结送礼'
    if(kind==='built')return '再点一次，拆回一块'+material
    if(s.built.size===capacity)return '材料用完，点已搭的格子拆回'
    return goalHint()
  }
  function event(name,id,message=''){
    s.serial++;s.event=name;s.message=message;s.lastCell=id;s.age=0
  }
  function burst(id,color,n=10){
    const [x,y]=spot(id)
    for(let k=0;k<n;k++){
      const a=k*2.4+s.serial,b=1.3+k%4*.38
      s.fx.push({x,y,vx:cos(a)*b,vy:sin(a)*b-2.5,t:0,color})
    }
    if(s.fx.length>70)s.fx.splice(0,s.fx.length-70)
  }
  function act(){
    const i=s.selected,kind=type(i)
    if(bridges&&s.pickup>=0){
      if(s.departures[i]){
        const path=s.departures[i]
        reserve(-1)
        s.route=path;s.remaining=s.travel=20+9*(path.length-1)
        event('send',i);return
      }
      if(i===s.pickup){reserve(-1);event('cancel',i,'已取消，可继续搭桥');return}
      reserve(-1)
    }
    if(kind==='goal'){
      if(!s.ready.includes(i)){
        if(s.armed===i){
          s.lives--;s.armed=-1
          event('miss',i,'试送失败，先改好再送')
          burst(i,'#ff8175')
          if(!s.lives)s.status='lost'
        }else{
          s.armed=i;event('warn',i,problem())
        }
        return
      }
      s.armed=-1
      if(bridges){reserve(i);event('reserve',i);return}
      s.route=[i]
      s.remaining=s.travel=32
      event('send',i)
      return
    }
    if(kind==='rock'||kind==='home'||kind==='dock'){
      event('fixed',i,kind==='rock'?(pond?'礁石也能挡水':'这里有礁石，换个位置'):'从这里也能向外搭桥')
      return
    }
    if(kind==='built'){
      s.built.delete(i);s.removed++
      burst(i,'#caf8ff',6);event('remove',i)
    }else{
      if(s.built.size>=capacity){event('empty',i,'材料不够，拆一块就能再搭');return}
      s.placed++;s.built.add(i)
      burst(i,'#fff4b0',6);event('place',i)
    }
    check()
  }
  function arrive(){
    const id=s.route.at(-1)
    if(bridges)s.done.push(id)
    s.last={id,route:[...s.route],tiles:[...s.built],area:s.water.length,quota:s.quota}
    s.score++;s.travel=0;s.route=[]
    burst(id,'#ffe671',23)
    if(s.score===target){
      s.status='won';s.ready=[]
      event('won',id)
    }else{
      stage()
      event('gift',id,bridges?'新码头落成，也能从这里出发':'新花心已到，旧材料可拆回')
    }
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.tick++;s.age++
    for(const p of s.fx){p.x+=p.vx;p.y+=p.vy;p.vy+=.17;p.t++}
    s.fx=s.fx.filter(p=>p.t<32)
    const bits=(input.left?1:0)|(input.right?2:0)|(input.up?4:0)|(input.down?8:0)|(input.action?16:0)
    const fresh=bits&~s.held;s.held=bits
    const x=Number(!!input.right)-Number(!!input.left),y=Number(!!input.down)-Number(!!input.up)
    const dir=(fresh&12&&y)?y*cols:x||y*cols
    s.hold=dir&&dir===s.dir?s.hold+1:0;s.dir=dir
    if(s.remaining>0){
      if(!--s.remaining)arrive()
    }else{
      if(dir&&((fresh&15)||s.hold>=repeatDelay&&(s.hold-repeatDelay)%repeatGap===0)){
        const dest=s.selected+dir
        if(near[s.selected].includes(dest)){
          s.selected=dest;s.armed=-1;s.message=''
        }
      }
      if(fresh&16)act()
    }
    s.ghostX+=(col(s.selected)-s.ghostX)*ease
    s.ghostY+=(row(s.selected)-s.ghostY)*ease
  }
  function snapshot(){
    const {tick,status,score,held,selected,lives,armed,pin,quota,open,placed,removed,refunds,event,serial,age,remaining,travel,lastCell}=s
    return {engine,world,pattern,seed,feel,difficulty,status,score,target,tick,held,selected,
      hint:hint(),cols,rows,lives,maxLives,armed,capacity,stock:capacity-s.built.size,
      material,placed,removed,refunds,event,serial,age,lastCell,repeatDelay,repeatGap,
      grid:all.map(type),built:[...s.built],rocks:[...s.rocks],houses:[...s.houses],
      home:bridges?home:-1,pickup:s.pickup,origins:Object.keys(s.departures).map(Number),docks:[...s.done],ready:[...s.ready],connected:[...s.connected],
      pin,shape:s.shape.map(a=>a.slice()),quota,water:[...s.water],openSea:open,
      remaining,travel,route:[...s.route],last:s.last&&{...s.last,route:[...s.last.route],tiles:[...s.last.tiles]},
      cursorX:s.ghostX,cursorY:s.ghostY}
  }
  reset()

  // Cut-paper seascapes and a shallow toy diorama. All interaction centres
  // use the same projection as the cursor, including the foreshortened rows.
  let c,backdrop
  const snow=world==='alpine',sand=world==='dusk',city=world==='neon',ink=world==='ink'
  const [skyA,skyB,deep,isle,foam,stone,pine,leaf,roof,lit]={
    alpine:['#5484bc','#fce5c6','#183e77','#298bc2','#acfff7','#7187ac','#275f7c','#7ec4ce','#db4b54','#f0ffff'],
    dusk:['#db685f','#ffdc88','#17415c','#148e9e','#95f6da','#b96643','#1a7066','#87bf61','#e65839','#fff0c0'],
    ink:['#5995a9','#ffedc6','#164858','#208b86','#bef7ca','#596b73','#176254','#97b95a','#345664','#fff4d0'],
    neon:['#241955','#cf629a','#141542','#36388b','#64dfe2','#504381','#185f8e','#3abcc0','#b03488','#fff2cb']
  }[world]
  const edge='#1a263f',cream='#fff5d8',gold='#ffbd39',aqua='#7ffff0',red='#eb4851',brown='#7d3f36'
  function grad(y,h,...colors){
    const a=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a
  }
  function fill(f,l,w){
    if(f){c.fillStyle=f;c.fill()}
    if(l){c.strokeStyle=l;c.lineWidth=w??2;c.stroke()}
  }
  function box(f,x,y,w,h,r=0,l=null,b=2){
    c.beginPath()
    if(r)c.roundRect(x,y,w,h,r)
    else c.rect(x,y,w,h)
    fill(f,l,b)
  }
  function oval(f,x,y,a,b=a,l=null,w=2,rot=0){
    c.beginPath();c.ellipse(x,y,a,b,rot,0,TAU);fill(f,l,w)
  }
  function line(l,w,...pts){
    c.beginPath();c.moveTo(pts[0],pts[1])
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
    fill(null,l,w)
  }
  function poly(f,...pts){
    c.beginPath();c.moveTo(pts[0],pts[1])
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
    c.closePath();fill(f)
  }
  function local(x,y,k,fn,angle=0){
    c.save();c.translate(x,y);c.scale(k,k);c.rotate(angle);fn();c.restore()
  }
  function word(v,x,y,h,col,width){
    c.font='900 '+h+'px "Microsoft YaHei UI","Microsoft YaHei",sans-serif'
    c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(String(v),x,y,width)
  }
  function star(x,y,k,color=cream){
    poly(color,x-k,y,x-.23*k,y-.23*k,x,y-1.4*k,x+.23*k,y-.23*k,x+k,y,x+.23*k,y+.23*k,x,y+1.4*k,x-.23*k,y+.23*k)
  }
  function pineTree(x,y,k){
    local(x,y,k,()=>{
      box(brown,-2,-23,5,24)
      for(let i=0;i<3;i++){
        const w=15-3*i,j=-4-9*i
        poly(pine,-w,j,0,j-21,w,j)
        poly(snow?'#fffdf3':leaf,-w,j,0,j-21,w*.4,j-6,-2,j-8)
      }
    })
  }
  function bow(x,y,k=1,color=red){
    local(x,y,k,()=>{
      for(let sign of [-1,1]){
        c.save();c.scale(sign,1)
        poly('#ac293e',0,2,10,4,17,18,10,16,7,22)
        oval(color,10,-3,12,9,'#8a2a36',2,-.42)
        oval('#ad2942',9,-1,7,4,null,0,-.35)
        oval('#fff2c9',14,-9,4,1.5,null,0,-.38)
        c.restore()
      }
      box(gold,-5,-6,10,13,4,'#953d38',2)
      oval('#fff1b9',-1,-3,2)
    })
  }
  function parcel(x,y,k){
    local(x,y,k,()=>{
      box('#ef9235',-23,-13,46,40,6,brown,3)
      box('#ffdc73',-26,-17,52,15,4,brown,3)
      box(red,-6,-16,12,42,2)
      line('#ff9180',2,-4,-10,-4,20)
      bow(0,-18,.9)
    })
  }
  function skyline(){
    box(grad(0,147,skyA,skyB),0,0,960,540)
    oval(city?'#ed96ff':'#fff0ad',619,50,40)
    if(snow){
      for(let j=0;j<11;j++){
        const x=j*98-9,y=4+(j*47)%39
        poly('#47699b',x-90,134,x,y,x+112,134)
        poly('#8cc7e1',x,y,x+112,134,x+6,128)
        poly('#fffbff',x-37,y+52,x,y,x+43,y+49,x+11,y+32,x+2,y+43,x-13,y+31)
      }
      for(let i=0;i<25;i++)pineTree(i*43,111+sin(i)*8,1.4)
      line(edge,3,0,11,199,32,433,20,622,-12)
      for(let x of [101,361]){
        line(edge,3,x,24,x,39);box(red,x-21,36,42,29,8,edge,2);box('#def8ff',x-16,40,32,13,3)
      }
    }else if(sand){
      for(let j=0;j<6;j++){
        const x=20+170*j,y=13+(j*31)%37
        poly('#ce6b43',x-44,110,x,y+27,x+9,y,x+66,y,x+79,y+39,x+128,110)
        poly('#97474a',x+42,y,x+66,y,x+79,y+39,x+128,110,x+49,110)
        for(let k=0;k<3;k++)line('#ffba6f',4,x+10-k*3,y+6+9*k,x+40,y+6+9*k)
      }
      for(let j=0;j<8;j++)oval(j%2?'#f4a04a':'#e78446',j*156,106+sin(j*2)*21,160,49)
      for(let j=0;j<5;j++){
        const x=j*36+450
        box('#81424a',x,42,10,78);box('#ffda90',x+2,44,5,66)
      }
      line('#75363c',7,449,37,603,37);line('#ffcf75',3,449,33,603,33)
    }else if(ink){
      for(let k=0;k<13;k++){
        const x=k*80,y=6+(k*37)%42
        oval(k%2?'#567d83':'#799d99',x,y+90,70,89)
        oval('#98b7a8',x-10,y+25,26,21)
        pineTree(x,y+12,.65)
      }
      for(let i=0;i<6;i++)oval('#fff1cd99',i*144+12,36+i%2*18,118,6)
      for(let j=0;j<3;j++){
        const w=25+j*8,y=21+j*22
        box('#aa4439',430-w/2,y,w,31);poly(edge,430-w-9,y-5,430-w*.45,y-2,430,y-17,430+w*.45,y-2,430+w+9,y-5,430+w-4,y+6,430-w+4,y+6)
        line('#efb151',3,430-w+1,y+5,430+w-1,y+5)
      }
    }else{
      for(let i=0;i<27;i++){
        const x=i*38,y=9+(i*23)%52
        box(i%2?'#343474':'#24204e',x,y,36,100,4)
        line(i%2?aqua:'#ff7ce3',3,x+4,y,x+31,y)
        for(let j=0;j<3;j++)for(let k=0;k<4;k++)if((j*3+k+i)%3)box(k%2?'#97a5ff':'#f9c790',x+5+7*k,y+9+j*13,4,7)
      }
      oval(null,285,72,62,62,'#fda9f5',4)
      for(let i=0;i<16;i++){
        const a=i*PI/8,x=285+62*cos(a),y=72+62*sin(a)
        line('#dd83c6',2,285,72,x,y);box(i%2?aqua:'#ffd87a',x-7,y-3,14,9,3)
      }
    }
    box(grad(86,454,isle,deep),0,86,960,454)
    for(let j=0;j<22;j++){
      const x=17+((j*263)%954),y=88+((j*93)%400)
      oval(foam+'3a',x,y,24+8*sin(j),2.5)
    }
    // Shallow, transparent pockets with a continuous waterline below.
    box('#0b21385c',16,52,720,421,35)
    box(grad(40,421,isle,deep),17,38,718,422,34,edge,5)
    c.save()
    box(null,20,41,712,415,31)
    c.clip()
    if(ink){
      // A winding branch of the river, its banks and paired carp.
      for(const [x,y,w,h] of [[16,80,257,91],[622,489,345,86],[15,389,95,131],[728,39,150,178]]){
        oval('#95c47d',x,y,w,h)
        oval('#397e65',x-4,y-7,w-9,h-6)
        oval('#17464a',x-9,y-9,w-19,h-12)
      }
      for(const [x,y,k] of [[336,170,1],[465,287,-1]]){
        local(x,y,1,()=>{
          c.scale(k,k)
          poly('#f5ddae',-17,8,-90,-24,-67,6,-85,27)
          oval('#ffdfa2',0,0,53,19)
          oval('#d26b37',30,-4,20,14);oval('#e49247',-14,7,18,10)
          oval('#4d5554',-27,-5,10,7)
          poly('#fff4c2',14,12,-21,43,-8,8)
          oval('#3e4644',42,-5,3)
        },-.32)
      }
      for(const [x,y,r] of [[74,143,41],[128,88,37],[176,132,20],[597,374,35],[534,418,27],[682,104,39],[361,397,19],[83,346,26]]){
        oval('#144d48',x,y+6,r,r*.69)
        oval('#6fb769',x,y,r,r*.69)
        poly('#265e52',x,y,x+r,y-8,x+r,y+11)
        for(const a of [1.1,2.4,3.4,4.5,5.4])line('#ace39a',2,x,y,x+.85*r*cos(a),y+r*.55*sin(a))
      }
    }else if(snow){
      // Broken floes arranged in a diagonal inlet.
      for(const [x,y,k] of [[78,71,1.3],[258,32,.65],[513,17,.74],[727,79,1.6],[659,215,.77],
        [501,175,.47],[109,270,.68],[31,433,1.78],[267,469,1.3],[419,368,.42],[728,421,1.43]]){
        local(x,y,k,()=>{
          poly('#428fc7',-98,13,-82,-52,0,-72,88,-23,70,47,-29,78)
          poly('#def7ff',-98,-1,-82,-62,0,-77,88,-37,70,33,-29,64)
          poly('#9cdce8',-98,-1,0,-77,-20,-6,-29,64)
          poly('#9dccea',-29,64,5,7,88,-37,70,33)
          line('#478bba',3,5,7,2,-17,11,-24,0,-77)
        },sin(x)*1.2)
      }
      for(let k=0;k<12;k++)poly('#90d8fd',k*75,41,k*75+11,73+k%3*7,k*75+26,41)
    }else if(sand){
      // Terraced sandstone around a turquoise oasis.
      for(const [x,y,r] of [[10,32,210],[258,4,121],[755,229,116],[701,410,232],[80,439,114],[509,31,69]]){
        for(const [k,tone] of [[1,'#74dec3'],[.86,'#ffe2a0'],[.76,'#e09457'],[.66,'#f8c975'],[.48,'#ce7641']])
          oval(tone,x,y,r*k,r*.7*k)
      }
      for(const [x,y,r] of [[104,105,1],[193,52,.65],[598,384,.9],[686,350,.75],[107,425,.8]]){
        local(x,y,r,()=>{
          for(let j=0;j<7;j++){
            const a=j*TAU/7+x
            local(0,0,1,()=>{
              poly('#194e45',0,0,24,-18,58,-16,78,0,48,-8,45,-3,33,-7,27,1)
              poly('#50a65d',0,0,24,-18,55,-16,24,-9)
            },a)
          }
        })
      }
    }else{
      // Port lights, reflections and raised train tracks.
      for(let j=0;j<17;j++){
        const x=24+j*43,y=448-45-65*(1+sin(j*2))
        box('#120d46',x,y,38,460-y,5)
        const color=j%2?'#fc7ac7':aqua
        line(color,4,x,y,x+37,y)
        for(let k=0;k<4;k++)for(let q=0;q<6;q++)if((q*7+j+k)%4)box(color,x+4+k*8,y+10+q*15,4,8,1)
        for(let k=0;k<9;k++)box(color+'88',x+8+4*sin(k),55+k*12+15*(j%3),27-k*2,5)
      }
      for(const d of [-1,1]){
        const y=188+d*10
        line('#120e4a',17,30,y,216,y,396,y+90,536,y+90,725,y-16)
        line(d===1?aqua:'#fa80e5',5,30,y,216,y,396,y+90,536,y+90,725,y-16)
      }
    }
    c.restore()
    box(null,20,41,712,415,31,city?'#76e7ff':snow?'#d2f8ff':'#fff4b9',4)
    for(const i of all){
      const [x,y]=spot(i)
      const rad=snow?9:city?6:sand?22:16
      box('#101e431f',x-48,y-38,96,79,rad)
      box(grad(y-37,81,isle+'60',deep+'77'),x-47,y-36,94,74,rad,foam+'bf',2)
      line(foam+'7d',2,x-29,y-31,x+4,y-31)
      if(snow){
        poly('#d8faff54',x-45,y-24,x-24,y-34,x+28,y-34,x-45,y+18)
        line('#cef7ff99',2,x+18,y+32,x+31,y+21,x+36,y+22,x+42,y+14)
      }else if(city){
        line('#d7c8ff',3,x-45,y-24,x-45,y-34,x-35,y-34)
        line('#63fff1',3,x+44,y+18,x+44,y+33,x+26,y+33)
      }else{
        const u=(i*17%39-16),v=i%2?13:-13
        line(foam+'98',2,x+u-14,y+v,x+u-6,y+v-2,x+u+2,y+v,x+u+9,y+v-1)
      }
      oval('#1026427a',x,y+1,4,3)
      oval('#c5fff6',x,y,2.6,2.1)
    }
  }
  function background(){
    if(!backdrop){
      let el
      if(typeof OffscreenCanvas==='function')el=new OffscreenCanvas(960,540)
      else if(c.canvas?.ownerDocument){el=c.canvas.ownerDocument.createElement('canvas');el.width=960;el.height=540}
      if(el){
        const old=c
        try{c=el.getContext('2d');c.lineJoin='round';c.lineCap='round';skyline();backdrop=el}
        finally{c=old}
      }
    }
    if(backdrop)c.drawImage(backdrop,0,0)
    else skyline()
    for(let i=0;i<9;i++){
      const t=s.tick*.035+i
      const j=(i*17+11)%35
      if(type(j)==='sea'){
        const [x,y]=spot(j)
        star(x+21*cos(i*4),y+13*sin(i),2.7+sin(t)*2.5,foam)
      }
    }
  }
  function terrain(ground,top,side){
    oval('#07183066',2,15,47,27)
    box(side,-43,-19,86,52,17,edge,3)
    for(let j=0;j<4;j++)box('#0000002b',j*17-31,14,6,16,3)
    box(top,-44,-31,88,52,17,edge,2.8)
    box(ground,-41,-28,82,43,14)
    line('#fffbd6a0',3,-25,-24,19,-24)
  }
  function rock(id){
    oval('#12203f99',0,13,40,17)
    oval(null,0,12,40,17,foam+'87',2)
    if(snow){pineTree(2,9,1.26);pineTree(17,13,.94)}
    if(sand){
      line('#155d46',11,9,4,9,-34);line('#19805e',8,-2,-24,-2,-15,21,-15,21,-28)
      oval('#ef5772',9,-40,5,4)
    }
    if(city){
      box('#323054',-16,-39,30,50,5,edge,3);box('#2660b4',14,-24,14,40,3,edge)
      for(let j=0;j<4;j++)line(j%2?aqua:'#ff7cde',4,-10,-33+j*9,9,-33+j*9)
    }
    for(const [x,y,k] of [[0,11,1.15],[-21,17,.59],[24,16,.55]]){
      local(x,y,(ink?1:.65)*k,()=>{
        poly(edge,-19,4,-23,-5,-11,-31,4,-37,15,-26,22,3,4,9)
        poly(stone,-17,2,-20,-5,-10,-29,4,-34,13,-24,19,1,4,6)
        poly('#ffffff50',-20,-5,-10,-29,4,-34,-4,-1)
        poly('#0e193652',4,-34,13,-24,19,1,-4,-1)
        poly(snow?'#f7ffff':sand?'#ffbc72':city?'#f477d6':leaf,-13,-21,-10,-29,4,-34,10,-27,3,-23,-5,-25)
      },sin(id)*.1)
    }
  }
  function wall(){
    terrain(snow?'#d7ecf1':sand?'#deb078':city?'#9587c6':'#93a796','#b1c6cd','#5b676f')
    for(let j=0;j<2;j++)for(const k of [-1,1]){
      const x=k*18,y=-16+j*19
      box(stone,x-17,y-9,34,19,5,edge,2)
      box(snow?'#daedff':sand?'#ffb36e':city?'#b4a0f0':'#bacbb8',x-16,y-8,32,13,4)
      line('#fffff580',2,x-12,y-5,x+3,y-5)
    }
  }
  function lawn(active){
    terrain(active?'#a5d85f':'#83b84b','#509451','#946246')
    for(let n=0;n<3;n++){
      const x=n*21-22,y=n%2?0:-9
      line(pine,3,x,y+8,x,y,x-5,y-3)
      oval(n===1?'#fff4de':'#ffbc4d',x+2,y-2,n===1?6:4)
      oval(red,x+3,y-2,2.4)
    }
  }
  function bridge(live,dir=false){
    const darker=live?'#9e542b':'#75443a',light=live?'#ffce75':'#bd9468'
    box(darker,-32,-26,64,57,9,edge,3)
    for(let k=0;k<4;k++){
      const y=k*13-26
      box(light,-31,y,62,12,3,brown,1.6)
      line('#ffefb080',1.8,-23,y+3,7,y+3)
      line('#7b3f2d66',1.6,-2,y+9,14,y+9)
    }
    for(const x of [-25,25])for(const y of [-21,20]){
      oval(brown,x,y,5);oval('#ffeaab',x,y-2,3)
    }
    if(live)star(0,0,7,'#fff5ab')
  }
  function links(){
    for(const i of s.built){
      const [x,y]=spot(i)
      for(const j of near[i]){
        if(s.built.has(j)&&i>j)continue
        if(type(j)==='sea'||type(j)==='rock'&&!pond||pond&&type(j)==='goal')continue
        const [u,v]=spot(j)
        line(edge,bridges?39:42,x,y+6,u,v+6)
        line(bridges?'#c48a4e':garden?'#8fbd4c':'#98a6a3',bridges?31:34,x,y,u,v)
        if(bridges){
          for(const d of [-1,1]){
            const dx=y===v?0:d*13,dy=u===x?0:d*13
            line('#ffdf8a',3,x+dx,y+dy,u+dx,v+dy)
          }
        }
      }
    }
  }

  function hut(depot,base){
    terrain(snow?'#e1f8ff':sand?'#ffd482':city?'#947cca':'#9acc68',lit,'#995847')
    box(cream,-24,-26,48,36,5,brown,3)
    box('#d89c5a',12,-24,12,33,2)
    box('#6c4541',-8,-10,16,22,7)
    box('#ffed8b',-20,-12,8,9,2,brown,2)
    poly(edge,-34,-19,0,-49,34,-19,30,-13,-31,-13)
    poly(depot?'#008c8b':city?'#ea57ab':red,-30,-19,0,-45,30,-19)
    poly(depot?'#87edb7':'#ff9961',-30,-19,0,-45,7,-39,-10,-19)
    line(snow?'#ffffff':gold,3,-29,-17,30,-17)
    if(depot){
      box('#fff0b9',-18,-36,36,22,5,edge,2)
      line(brown,2,-17,-34,0,-22,17,-34)
      if(base){
        line(edge,3,21,-22,21,-53)
        poly(red,21,-54,43,-49,34,-42,43,-37,21,-39)
      }else{
        oval('#048975',22,0,13,13,cream,2)
        line(cream,4,15,-1,20,5,29,-6)
      }
    }else bow(0,-29,.84)
    oval(leaf,-25,7,11,6,pine,2);oval(leaf,26,8,9,6,pine,2)
  }
  function bloom(){
    if(garden)terrain('#99d463','#438c51','#886042')
    else{
      oval(null,0,5,39,22,cream,2.5);oval(pine,0,2,34,20)
      oval(leaf,0,-2,33,18);poly(isle,1,0,28,7,30,15)
    }
    for(let j=0;j<6;j++){
      const a=j*TAU/6+s.tick*.007
      oval(j%2?'#ffe6ad':'#fffde2',16*cos(a),13*sin(a)-7,13,13,'#b47348',2)
    }
    bow(0,-10,.89)
  }
  function tile(id){
    const kind=type(id),[x,y]=spot(id)
    const pop=id===s.lastCell&&s.event==='place'&&s.age<14?sin(s.age*PI/14):0
    const ready=s.pickup>=0?!!s.departures[id]:s.ready.includes(id)
    const reserved=id===s.pickup
    if(pond&&(kind==='sea'||kind==='goal')&&s.water.includes(id)){
      if(!s.open){
        box('#47e4c3a8',x-45,y-34,90,70,13,aqua,3)
        if(kind==='sea')oval(null,x,y,17,9,cream,3)
      }else if(!inside(id)){
        const a=row(id)===0?-PI/2:row(id)===4?PI/2:col(id)===0?PI:0
        local(x,y,1,()=>{
          const p=5*sin(s.tick*.07)
          line('#c3f9ffbb',4,p-6,-8,p+3,0,p-6,8)
        },a)
      }
    }
    if(ready||reserved){
      box(ready?'#ffc42991':'#77fff3a0',x-46,y-36,92,73,15,ready?'#ffdf60':aqua,5)
    }
    local(x,y-pop*8,1+.05*pop,()=>{
      if(kind==='rock')rock(id)
      if(kind==='home'||kind==='dock')hut(true,id===home)
      if(kind==='goal')bridges?hut(false,false):bloom()
      if(kind==='built'){
        if(bridges)bridge(s.connected.includes(id))
        else if(garden)lawn(s.connected.includes(id))
        else wall()
      }
      if(ready){
        star(33,-26+5*sin(s.tick*.1),10,'#fff896')
        oval('#0a795c',29,15,14,14,'#fff7be',2.5)
        line('#fff',4,22,14,27,20,36,9)
      }
      if(reserved)parcel(19,-17,.69)
      if(s.armed===id){
        oval('#bc313d',29,15,15,15,cream,2.5)
        word('!',29,16,23,cream,16)
      }
    })
  }
  function cursor(){
    const [x,y]=spot(s.selected),blink=sin(s.tick*.085)
    const warn=s.armed===s.selected,col=warn?'#ff5d58':'#ffdb54'
    if(s.remaining)return
    if(abs(s.ghostX-s.selected%7)+abs(s.ghostY-row(s.selected))>.04){
      const a=76+100*s.ghostX,b=88+81*s.ghostY
      box(null,a-43,b-33,86,66,14,'#fff8bd88',4)
    }
    box(null,x-46,y-37,92,74,14,edge,7)
    box(null,x-46,y-37,92,74,14,col,4)
    for(let u of [-1,1])for(let v of [-1,1]){
      line(cream,5,x+u*28,y+v*37,x+u*39,y+v*37,x+u*46,y+v*30,x+u*46,y+v*23)
    }
    const a=y-38+blink*3
    poly(edge,x-15,a-8,x+15,a-8,x,a+8)
    poly(col,x-11,a-6,x+11,a-6,x,a+5)
    if(type(s.selected)==='sea'&&s.built.size<capacity){
      oval(edge,x,y,16);oval(col,x,y,13)
      line(edge,4,x-7,y,x+7,y);line(edge,4,x,y-7,x,y+7)
    }
  }
  function ribbons(){
    if(!s.remaining)return
    const t=1-s.remaining/s.travel,p=s.route,k=t*(p.length-1),j=floor(k),u=k-j
    const [x,y]=spot(p[j]),[a,b]=spot(p[min(j+1,p.length-1)])
    if(bridges){
      const points=p.flatMap(i=>spot(i))
      line('#fff1a1',5,...points)
      parcel(x+(a-x)*u,y+(b-y)*u-9-22*sin(u*PI),.87)
    }else{
      oval(null,x,y,26+16*t,26+10*t,'#ffe581',6)
      parcel(x,y-15*sin(PI*t),1+.23*sin(PI*t))
    }
  }
  function heart(x,y,k,color){
    local(x,y,k,()=>{
      c.beginPath();c.moveTo(0,14)
      c.bezierCurveTo(-31,-3,-12,-22,0,-10)
      c.bezierCurveTo(12,-22,31,-3,0,14)
      fill(color,'#863d43',2.5);oval('#ffffffa6',-7,-7,4,2.5)
    })
  }
  function courier(){
    const a=sin(s.tick*.055)
    local(844,83+a*2,.93,()=>{
      for(const d of [-1,1]){
        oval('#c75e37',d*47,-36,21,23,edge,4)
        oval('#ffe2ad',d*47,-36,12,14)
      }
      oval(grad(-51,88,'#ffd37c','#dc6e3e','#b34538'),0,1,65,52,edge,4)
      for(const d of [-1,1]){
        oval('#fff0cf',d*23,12,33,26)
        oval('#813f30',d*25,0,14,17,null,0,d*.3)
        const blink=s.tick%214>207
        oval(edge,d*23,-1,8,blink?1.5:10)
        if(!blink)oval('#fff',d*23-2,-5,3.4)
        oval('#fba478',d*41,15,9,4)
      }
      oval(cream,0,16,26,15)
      oval(edge,0,10,7,5)
      line(edge,3,-9,17,-5,20,0,16,5,20,9,17)
      if(ink){
        poly(edge,-58,-39,0,-65,58,-39,52,-31,-51,-31)
        poly(gold,-53,-38,0,-62,54,-38)
        line('#ffe8a3',4,-47,-36,47,-36)
      }else if(snow){
        oval('#cd4056',0,-47,32,17,brown,3)
        oval('#ffffff',0,-65,8,8,brown,2)
        box('#e0fff9',-37,-46,74,13,5,brown,3)
      }else if(sand){
        line('#7f4932',8,-39,-26,0,-39,39,-26)
        for(const d of [-1,1]){oval('#105964',d*15,-36,14,12,edge,5);oval('#b0ffff',d*15-3,-40,7,3)}
      }else local(-6,-42,1,()=>{
        box('#237374',-33,-10,66,22,12,edge,3)
        box('#113b49',-33,2,66,10,4,edge,2)
        box('#ffeaa3',-9,-6,18,12,3,brown,2);line(brown,1.5,-7,-5,0,0,7,-5)
      },-.08)
      box('#e53a41',-45,34,90,20,10,edge,3)
      box('#ff8053',-38,35,76,7,5)
    })
  }
  function placard(){
    box('#0922398c',742,111,205,352,32)
    box(grad(118,340,'#ffeab0','#b55b3b'),740,107,205,349,28,edge,4)
    box(grad(108,315,'#fffbdc','#ffe6b2'),746,111,193,337,24,brown,2)
    courier()
    for(const d of [-1,1])oval('#fff0c4',841+d*63,135,16,10,brown,3)
    const stock=capacity-s.built.size
    word(material+' '+stock+'/'+capacity,842,169,35,stock?edge:'#ae3442',175)
    const frame=bridges?'#16576d':garden?'#266449':'#17556c'
    box(frame,755,196,175,181,19,brown,3)
    box(null,759,200,167,173,15,'#ffffff44',2)
    if(garden){
      word('可旋转',842,221,30,'#fff4c6',154)
      const ax=s.shape.map(p=>p[0]),ay=s.shape.map(p=>p[1])
      const cx=(min(...ax)+max(...ax))*.5,cy=(min(...ay)+max(...ay))*.5
      const unit=38
      for(const [x,y] of s.shape){
        const u=842+(x-cx)*unit,v=304+(y-cy)*unit
        box('#457036',u-17,v-15,34,35,7)
        box('#bde570',u-17,v-18,34,33,7,cream,1.8)
        if(!x&&!y)bow(u,v-3,.67)
        else{oval('#fff2b2',u,v-1,6);oval('#f4a03a',u,v-2,3)}
      }
    }else if(bridges){
      word(s.pickup>=0?'点码头':'连礼屋',842,224,32,cream,156)
      local(842,284,.94,()=>{
        line('#ffdb7b',8,-42,12,39,12)
        local(-41,9,.69,()=>hut(true,true))
        local(41,9,.69,()=>hut(false,false))
        star(0,-6,6,'#fff9a7')
      })
      word('可送 '+s.ready.length,842,346,32,s.ready.length?aqua:cream,148)
    }else{
      word('花也算',842,222,31,cream,152)
      word('围 '+s.quota+' 格',842,272,38,'#ffe777',161)
      line('#9edbd4',2,773,301,911,301)
      word(s.open?'还通海':'池水 '+s.water.length,842,338,33,s.open?'#ffdbb0':aqua,154)
    }
    for(let i=0;i<maxLives;i++)heart(842+40*(i-(maxLives-1)/2),412,1.01,i<s.lives?red:'#bb967f')
  }
  function caption(){
    const full=s.built.size===capacity
    const fail=s.armed>=0||s.event==='miss'&&s.age<55
    let title
    if(s.status!=='playing'||s.remaining)title=hint()
    else if(s.armed>=0)title=problem()+' · 再按扣心'
    else if(s.age<55&&s.message)title=s.message
    else if(s.pickup>=0)title='点亮起的码头发货 · 再点礼屋取消'
    else if(s.ready.length)title=bridges?'选亮起的礼屋，再点码头':'已完成，点蝴蝶结送礼'
    else if(full)title='点已搭的格子，拆回材料'
    else if(bridges)title='横竖搭桥连礼屋 · 再点拆回'
    else if(garden)title='以蝴蝶结为中心照图拼 · 再点拆'
    else title='封住出海口 · 礁石也挡水 · 再点拆'
    box(fail?'#862c43':'#122841',22,473,916,58,25,fail?'#ffba80':'#ffdc92',3)
    star(55,501,10,gold);star(905,501,10,gold)
    word(title,480,502,34,cream,803)
  }
  function picture(){
    background()
    links()
    for(const i of all)tile(i)
    cursor();ribbons()
    for(const p of s.fx){
      c.globalAlpha=1-p.t/32
      star(p.x,p.y,3+3*sin(p.t*.3)**2,p.color)
    }
    c.globalAlpha=1
    placard();caption()
  }

  function draw(ctx){
    c=ctx;c.save()
    try{c.lineJoin="round";c.lineCap="round";picture()}finally{c.restore();c=null}
  }
  return {step,draw,snapshot,reset}
},
merge:function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='merge'||!['ink','alpine','dusk','neon'].includes(world)||
    !['flow','weight','snap'].includes(feel)||!['sweep','switch','pulse'].includes(pattern)||
    !['easy','normal','hard'].includes(difficulty)||![3,5,7].includes(target)||
    !Number.isInteger(seed)||seed<1||seed>9999)throw new TypeError('果铺配置有误')
  const {PI,sin,cos,floor,ceil,abs,max,min,hypot}=Math,tau=PI*2
  const swap=pattern==='sweep',grow=pattern==='switch',link=pattern==='pulse'
  const snow=world==='alpine',sand=world==='dusk',city=world==='neon'
  const [delay,rate,frames]={snap:[11,4,6],flow:[18,7,10],weight:[25,11,14]}[feel]
  const [extra,help,colors]={easy:[6,115,4],normal:[3,172,grow?4:5],hard:[1,228,5]}[difficulty]
  const limit=target*(grow?2:1)+extra
  const names=['','桃子','柠檬','青梨','蓝莓','葡萄']
  const clamp=(x,a,b)=>max(a,min(b,x))
  const row=i=>floor(i/6),col=i=>i%6,type=v=>v>5?v-5:v
  const ids=Array.from({length:30},(_,i)=>i)
  const neighbors=ids.map(i=>[i-6,i+1,i+6,i-1].map((j,d)=>
    j<0||j>=30||d===1&&col(i)===5||d===3&&!col(i)?-1:j))
  const near=neighbors.map(a=>a.filter(i=>i>=0))
  function random(salt){
    let n=Math.imul(seed^salt,0x9e3779b1)>>>0
    return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
  }
  let s,rng
  const sample=a=>a[floor(rng()*a.length)]
  const fruit=()=>1+floor(rng()*colors)
  function exchange(a,i,j){const t=a[i];a[i]=a[j];a[j]=t}
  function run(a,i){
    const v=a[i]
    for(let d=0;d<2;d++){
      const l=neighbors[i][d],r=neighbors[i][d+2]
      if(l>=0&&a[l]===v&&(a[r]===v||a[neighbors[l][d]]===v))return true
      if(r>=0&&a[r]===v&&a[neighbors[r][d+2]]===v)return true
    }
    return false
  }
  // Enumerate productive choices from the public board. The hint waits until
  // the cursor is idle. Potential swaps are undone before returning.
  function plans(a){
    const list=[]
    for(const i of ids){
      const v=a[i]
      if(!v||v===11)continue
      for(const j of near[i]){
        if(swap){
          if(j<i||v===a[j])continue
          exchange(a,i,j)
          if(run(a,j))list.push([v,i,j])
          if(run(a,i))list.push([a[i],i,j])
          exchange(a,i,j)
        }else if(a[j]===v){
          if(link){
            for(const k of near[j])if(k!==i&&a[k]===v)list.push([v,i,j,k])
          }else if(v>5)list.unshift([11,i,j])
          else if(near[j].some(k=>a[k]===v+5))list.push([11,i,j])
        }
      }
    }
    return list
  }
  // Ten connected patches, reflected and interlocked in pairs. Steering
  // toward the ripe end makes the next merge possible without a redeal.
  function orchard(){
    const a=Array(30).fill(0),sets=[]
    const mirrorX=rng()<.5,mirrorY=rng()<.5
    const at=(x,y)=>(mirrorY?4-y:y)*6+(mirrorX?5-x:x)
    for(const x of [0,3]){
      for(const y of [0,2]){
        const top=[0,1,2].map(dx=>at(x+dx,y)),low=[0,1,2].map(dx=>at(x+dx,y+1))
        if(rng()<.5){top.reverse();low.reverse()}
        if(rng()<.72)sets.push([low[0],top[0],top[1]],[top[2],low[2],low[1]])
        else sets.push(top,low)
      }
      sets.push([0,1,2].map(dx=>at(x+dx,4)))
    }
    for(const set of sets){
      const adjacent=new Set(set.flatMap(i=>near[i].map(j=>type(a[j]))))
      const choices=[1,2,3,4,5].slice(0,colors).filter(v=>!adjacent.has(v))
      const v=choices.length?sample(choices):fruit()
      for(const i of set)a[i]=v
      a[rng()<.5?set[0]:set[2]]+=5
    }
    return a
  }
  function deal(wanted){
    const old=s.board
    if(grow&&!old.length){
      s.board=orchard()
      return plans(s.board)
    }
    for(let attempt=0;attempt<36;attempt++){
      const a=[]
      for(const i of ids){
        let v=fruit()
        if(swap){
          // Seed a guaranteed switch in the first two rows on the final try.
          if(attempt===35){
            const main=wanted||1
            if(i===0||i===2||i===7)v=main
            if(i===1)v=main%colors+1
          }
          while(col(i)>1&&v===a[i-1]&&v===a[i-2]||i>=12&&v===a[i-6]&&v===a[i-12])
            v=v%colors+1
        }else if(link){
          if(attempt===35&&i<3)v=wanted||1
        }else if(old[i]===11)v=11
        else if(rng()<.23&&!near[i].some(k=>a[k]===v+5))v+=5
        a.push(v)
      }
      if(grow&&attempt===35){
        // At most seven crowns can be fixed on this thirty-cell board.
        const i=ids.find(i=>a[i]!==11&&near[i].some(k=>a[k]!==11))
        a[i]=a[near[i].find(k=>a[k]!==11)]=5+fruit()
      }
      const options=plans(a)
      if(options.some(q=>!wanted||q[0]===wanted)){
        s.board=a
        return options
      }
    }
    throw Error('未找到可用果盘')
  }
  function assign(options,keep){
    const available=[...new Set(options.map(q=>q[0]))]
    const other=available.filter(v=>v!==s.wanted)
    if(!keep)s.wanted=grow?11:sample(other.length?other:available)
    const valid=options.filter(q=>q[0]===s.wanted)
    s.possible=valid.length
    s.guide=(grow?valid[0]:sample(valid)).slice(1)
  }
  function reset(){
    rng=random(swap?4801:grow?15609:9263)
    s={board:[],status:'playing',score:0,moves:0,tick:0,time:0,wanted:0,chain:0,best:0,
      chosen:[],cursor:0,dir:-1,age:0,held:false,queue:-1,event:'ready',eventAt:-999,
      guided:false,previousWant:0,lastInput:0,animation:[],duration:0,start:-999,cleared:0,refills:0,earned:0,
      waves:[],serial:0,previous:0,moveAt:-999,lastPick:[],dest:-1}
    assign(deal(0),false)
    s.cursor=s.previous=s.guide[0]
  }
  reset()
  function note(event){s.event=event;s.eventAt=s.tick}
  function frame(kind,ticks,data={}){
    s.animation.push({kind,at:s.duration,ticks,board:s.board.slice(),...data})
    s.duration+=ticks
  }
  function begin(){
    s.guided=false;s.previousWant=s.wanted
    s.animation=[];s.start=s.tick;s.duration=0
    s.lastPick=s.chosen.slice()
  }
  function reject(reason){
    s.guided=false;s.chosen=[]
    note(reason)
  }
  function fall(remove){
    const a=s.board,drop=Array(30).fill(0)
    for(let x=0;x<6;x++){
      let dest=24+x
      for(let i=24+x;i>=0;i-=6)if(!remove.has(i)){
        drop[dest]=(dest-i)/6;a[dest]=a[i];dest-=6
      }
      const n=row(dest)+1
      while(dest>=0){
        a[dest]=fruit();drop[dest]=n;dest-=6
      }
    }
    frame('fall',frames+4,{drop})
  }
  function settle(){
    const [i,j]=s.chosen,a=s.board
    begin()
    s.dest=grow?j:s.cursor
    s.chain=0;s.earned=0;s.waves=[]
    if(grow){
      frame('grow',frames+2,{i,j})
      const v=a[j]
      a[i]=0
      a[j]=v>5?11:v+5
      s.earned=Number(a[j]===11)
      frame('bloom',frames+2,{i:j})
      s.chain=s.earned
    }else{
      if(swap){
        frame('swap',frames,{i,j})
        exchange(a,i,j)
      }
      let removed=swap?ids.filter(k=>run(a,k)):s.chosen.slice()
      let hit=false
      while(removed.length){
        if(removed.some(k=>a[k]===s.wanted))hit=true
        s.chain++
        s.cleared+=removed.length
        s.waves.push(removed.map(k=>({index:k,fruit:a[k]})))
        frame('pop',frames+2,{removed})
        fall(new Set(removed))
        if(link||s.chain>=12)break
        removed=ids.filter(k=>run(a,k))
      }
      if(hit)s.earned=1+Number(swap?s.chain>1:s.chosen.length>=5)
    }
    s.chosen=[]
    s.serial++;s.moves++;s.best=max(s.best,s.chain)
    s.earned=min(target-s.score,s.earned);s.score+=s.earned
    note(s.earned?'harvest':grow?'grown':'other')
    if(s.score===target)s.status='won'
    else if(s.moves>=limit)s.status='lost'
    if(s.status!=='playing'){
      s.possible=0;s.guide=[];s.duration=0;s.animation=[]
      return
    }
    // An unfinished request survives a miss. Re-deal only when it cannot be
    // met from the current board. Crowns remain fixed through a re-deal.
    const keep=!s.earned
    let options=swap&&s.chain>=12?[]:plans(a)
    if(!options.some(q=>!keep||q[0]===s.wanted)){
      const old=a.slice()
      options=deal(keep?s.wanted:0)
      s.refills++
      frame('refresh',frames+6,{old})
      note('refresh')
    }
    assign(options,keep)
  }
  function act(){
    const a=s.board,j=s.cursor,i=s.chosen[0]
    if(i===undefined){
      if(grow&&(!a[j]||a[j]===11))return reject('fixed')
      s.chosen=[j];s.guided=s.guided&&s.guide[0]===j;note('picked');return
    }
    if(link){
      if(s.chosen.length<3)return reject(s.chosen.length===1?'cancel':'short')
      settle();return
    }
    if(j===i)return reject('cancel')
    if(!near[i].includes(j))return reject('far')
    if(grow&&a[j]!==a[i])return reject('different')
    if(swap){
      exchange(a,i,j)
      const ok=run(a,i)||run(a,j)
      exchange(a,i,j)
      if(!ok){
        begin()
        frame('rebound',frames+4,{i,j})
        reject('noMatch');return
      }
    }
    s.chosen.push(j)
    settle()
  }
  function move(d){
    const next=neighbors[s.cursor][d]
    if(next<0)return
    if(link&&s.chosen.length){
      if(next===s.chosen.at(-2))s.chosen.pop()
      else if(s.board[next]!==s.board[s.cursor]||s.chosen.includes(next)){
        note('blocked');return
      }else s.chosen.push(next)
      if(s.guided&&s.chosen.some((v,k)=>s.guide[k]!==v))s.guided=false
      note('thread')
    }
    s.previous=s.cursor;s.cursor=next;s.moveAt=s.tick
  }
  const busy=()=>s.tick<s.start+s.duration
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.time+=dt;s.tick++
    const dx=Number(!!input.right)-Number(!!input.left)
    const dy=Number(!!input.down)-Number(!!input.up)
    const d=dx?(dx>0?1:3):dy?(dy>0?2:0):-1
    s.age=s.dir===d?s.age+1:0;s.dir=d
    const pressed=input.action&&!s.held
    s.held=!!input.action
    const arrow=d>=0&&(!s.age||(s.age>=delay&&(s.age-delay)%rate===0))
    if(busy()){
      if(arrow&&s.start+s.duration-s.tick<=5)s.queue=d
      return
    }
    if(!s.chosen.length&&s.tick-s.lastInput>=help)s.guided=true
    if(arrow||s.queue>=0||pressed)s.lastInput=s.tick
    if(arrow||s.queue>=0)move(arrow?d:s.queue)
    s.queue=-1
    if(pressed)act()
  }
  const coaching=()=>s.guided&&!busy()&&s.status==='playing'
  function hint(){
    if(s.status==='won')return '果篮装满了！'
    if(s.status==='lost')return '步数用尽，重开再试'
    if(s.tick-s.eventAt<68){
      const msg={different:'同种同级才能合并，不扣步',noMatch:'没连成三枚，已退回不扣步',
        blocked:'沿同种果子走，原路可退',far:'只选上下左右相邻格',short:'至少三枚，已取消不扣步',
        fixed:'空位和皇冠不能合并',refresh:'已补盘，可继续完成目标'}[s.event]
      if(msg)return msg
    }
    if(busy())return s.earned>1?'额外收获一份！':s.earned?'收到啦！':'再试试左边的目标'
    if(s.chosen.length){
      if(link)return s.chosen.length>=3?'可以确认，连五枚有奖励':'沿同种果子走，至少三枚'
      return grow?'第二格是落点，选同种同级':'再选相邻格，横竖凑三枚'
    }
    if(coaching())return grow?'按标记先后合并，第二格升级':'跟着数字标记试一手'
    return grow?'合并同种同级，两个 2 合成皇冠':link?'选中'+names[s.wanted]+'，沿相邻同种果连线':'交换相邻果，消掉'+names[s.wanted]
  }
  function snapshot(){
    return {status:s.status,score:s.score,target,hint:hint(),tick:s.tick,time:s.time,pattern,
      cols:6,rows:5,board:s.board.slice(),cursor:s.cursor,x:col(s.cursor),y:row(s.cursor),
      selection:s.chosen.slice(),wanted:s.wanted,wantedName:grow?'皇冠':names[s.wanted],
      moves:s.moves,limit,remaining:limit-s.moves,chain:s.chain,best:s.best,cleared:s.cleared,
      refills:s.refills,earned:s.earned,serial:s.serial,event:s.event,eventTick:s.eventAt,
      lastPick:s.lastPick.slice(),destination:s.dest,waves:s.waves.map(w=>w.map(t=>({...t}))),
      animating:busy(),animationLeft:max(0,s.start+s.duration-s.tick),
      turnFrames:frames,repeatDelay:delay,repeatInterval:rate,helpAfter:help,
      suggested:coaching()?s.guide.slice():[],productive:s.possible}
  }
  // Original orchard illustrations and the animated serving tray.
  let p,vista
  const ink='#151938',plum='#311e49',cream='#fff4cc',white='#ffffff',mint='#8affe3',gold='#ffcf4d'
  const [night,sky,horizon,hills,leaf,wood,edge,light]={
    alpine:['#17336c','#539bda','#ffc396','#42588f','#183e65','#193c63','#71cce7','#bcf8ff'],
    neon:['#160e51','#7739ba','#fe8aba','#362569','#28235e','#33226e','#f15eaf','#7bf8ff'],
    ink:['#184f61','#70b6ae','#ffe7be','#427978','#103f49','#163845','#488478','#a0f7d5'],
    dusk:['#6e315e','#ee7467','#ffd493','#ae4950','#59294c','#5a2942','#e98b50','#ffe679']
  }[world]
  function gr(y,h,...colors){
    const g=p.createLinearGradient(0,y,0,h)
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
    return g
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
    const k=r*.22
    path(c,b,1,x,y-r,[x+k,y-k,x+r*.8,y],[x+k,y+k,x,y+r],[x-k,y+k,x-r*.8,y],[x-k,y-k,x,y-r])
  }
  function local(x,y,k,fn,a=0,f=1){
    p.save();p.translate(x,y);p.rotate(a);p.scale(k*f,k);fn();p.restore()
  }
  function glow(x,y,r,c){
    const g=p.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');oval(g,x,y,r)
  }
  function txt(str,x,y,size,c,b){
    p.font='900 '+size+'px "Microsoft YaHei",sans-serif'
    p.textAlign='center';p.textBaseline='middle'
    if(b){p.lineWidth=5;p.strokeStyle=b;p.strokeText(str,x,y)}
    p.fillStyle=c;p.fillText(str,x,y)
  }
  function bud(x,y,k,a){
    local(x,y,k,()=>{
      path(gr(-13,2,'#caff67','#43be4d'),'#195447',2,0,0,[7,-17,22,-11,27,-15],[24,2,10,6,0,0])
      line('#d6fb89',1.5,2,-1,[15,-6,22,-10])
    },a)
  }
  function crown(){
    glow(0,0,38,'#fff4a98e')
    path(gr(-23,22,'#fffa8f','#ffbe24','#f48512'),'#603439',3,-29,-15,[-13,-3],[0,-25],[14,-3],[29,-15],[21,17],[-21,17])
    for(const x of [-28,0,28])oval(cream,x,x? -15:-25,5,5,0,'#8c4826',2)
    box(gold,-23,14,46,10,5,'#8c4826',2)
    path('#fa496b',cream,2,0,-10,[8,0],[0,11],[-8,0])
    star(-14,0,5,white)
  }
  function icon(v,x,y,k=1,rank=false,angle=0){
    if(!v||k<.001)return
    local(x,y,k,()=>{
      if(v===11){crown();return}
      const f=type(v)
      oval('#060b2d66',0,23,26,8)
      if(f===1){
        line('#612b31',5,-2,-9,[2,-28])
        bud(1,-20,1,.03)
        path(gr(-22,27,'#ffb38c','#ff5965','#e92258','#a5184a'),'#641538',2.4,
          0,-16,[-22,-34,-40,-5,-22,16],[-11,28,-5,22,0,29],[11,25,28,19,28,-1],[29,-18,15,-27,0,-16])
        path('#ff8a73',null,0,-1,-16,[13,-13,15,12,0,24],[7,10,6,-5,-1,-16])
        oval('#fff4c5',-14,-11,8,4,-.71)
        oval('#ffffcc',-20,-1,2.7)
      }else if(f===2){
        bud(10,-16,.84,-.08)
        local(0,3,1,()=>{
          path(gr(-21,22,'#fffba9','#ffe334','#ffbd18','#ee7915'),'#7b4124',2.4,
            -32,-4,[-26,-6,-24,-21,0,-22],[23,-23,24,-6,32,-4],[35,3,30,4],
            [21,8,23,22,-1,22],[-23,22,-22,7,-32,5],[-35,2,-32,-4])
          oval('#fffdd4',-8,-12,10,4,-.32)
          for(const u of [-8,1,9])oval('#dc8114',u+7,12-u*.22,2.2)
        },-.5)
      }else if(f===3){
        line('#754132',4,0,-19,[-5,-26,-2,-32]);bud(-2,-23,.87,.24)
        path(gr(-24,30,'#d4fb7d','#9eeb45','#60cd39','#178d53'),'#104c44',2.5,
          -13,-14,[-9,-30,10,-30,14,-13],[18,-4,34,7,20,23],[10,31,-11,31,-21,23],
          [-34,6,-15,-2,-13,-14])
        oval('#f6ffb5',-9,-8,4,9,.37)
        oval('#f9ffbf',-15,4,4,3)
        for(const u of [-1,5,11])oval('#319f4b',u+2,14-u*.22,1.8)
      }else if(f===4){
        oval(gr(-26,29,'#99f8ff','#3bc3ff','#3187ff','#5548cc'),0,1,28,27,0,'#20306c',2.6)
        arc('#5ce0ff',3,0,0,23,.65,2.34)
        local(5,-10,.95,()=>{
          path('#2d3991','#76ddff',1.5,-14,-2,[-5,-5],[-2,-14],[4,-7],[14,-8],[10,0],[14,6],[4,5],[0,12],[-4,6],[-15,8],[-10,1])
          oval('#17285f',0,0,5,4)
        },.2)
        oval(white,-15,-8,4,8,.48)
        oval('#88dfff',8,9,3)
      }else{
        bud(0,-18,.9,-.06)
        line('#5f353f',4,0,-14,[-5,-28])
        for(const [u,b] of [[0,20],[-10,7],[12,7],[-17,-8],[17,-8],[0,-10]]){
          oval(gr(b-12,b+11,'#f6bbff','#c968f7','#893bd4'),u,b,11.7,11.5,0,'#492474',2)
          oval('#fff1fd',u-3,b-4,3.5,2.7,-.46)
        }
      }
      if(rank){
        oval(v>5?gold:ink,23,21,14,14,0,v>5?cream:'#b7d1e8',2.4)
        txt(v>5?'2':'1',23,22,23,v>5?plum:white)
      }
    },angle)
  }
  const cx=i=>275+col(i)*82,cy=i=>125+row(i)*82
  function worldView(){
    const r=random(81603)
    rect(gr(0,418,night,sky,horizon,hills),0,0,960,540)
    const x0=sand?807:156
    glow(x0,85,173,light+'8c');oval(sand?'#ffdb95':cream,x0,85,50)
    for(let i=0;i<75;i++){
      const x=r()*960,y=r()*152
      if(i%7)oval('#fffde38c',x,y,r()*2+.6)
      else star(x,y,4+r()*3,cream)
    }
    if(snow){
      for(let i=0;i<11;i++){
        const x=i*97,y=64+r()*84
        path(hills,null,0,x-128,273,[x,y],[x+138,273])
        path('#304271',null,0,x-111,252,[x,y],[x-11,y+53],[x+4,245])
        path('#d3f2fd',null,0,x-48,y+78,[x,y],[x+39,y+55],[x+9,y+36],[x+17,y+64],[x-13,y+42],[x-12,y+56])
      }
      for(let j=0;j<34;j++){
        const x=j*29,y=168+r()*124
        for(let k=0;k<4;k++){
          const a=y+k*27,w=21+k*9
          path(leaf,null,0,x-w,a+64,[x,a],[x+w,a+64])
          path('#8dbdda',null,0,x-w,a+64,[x,a],[x-6,a+41])
        }
      }
    }else if(city){
      for(let i=0;i<7;i++)rect('#ac50bd75',x0-50,80+i*7,100,i+1)
      for(let j=0;j<2;j++){
        for(let x=0;x<976;){
          const y=82+r()*95+j*81,w=21+r()*53
          rect(j?leaf:hills,x,y,w,338)
          rect(j?'#ee80d8':'#a0bfff',x,y,w,4)
          for(let n=x+5;n<x+w-4;n+=10)for(let a=y+11;a<425;a+=15){
            if(r()<.51)rect(r()<.5?'#a680ed':'#54d8ff',n,a,5,7)
          }
          x+=w+4
        }
      }
      for(let i=0;i<5;i++)line('#93d0fd5c',2,0,321+12*i,[960,332+18*i])
    }else if(sand){
      for(let i=0;i<13;i++){
        const x=79*i,y=127+r()*91
        path(hills,null,0,x-41,314,[x-23,y+9],[x+15,y],[x+48,310])
        path('#d36551',null,0,x-22,y+8,[x+15,y],[x+27,y+75],[x+1,y+33])
      }
      for(let i=0;i<4;i++)path(i%2?'#dd6c47':'#ffa55e',null,0,0,264+i*52,
        [244,128+66*i,487,388,960,188+56*i],[960,527],[0,527])
      for(const x of [4,961]){
        line('#522547',13,x,438,[x+40,230,x,191])
        for(let j=-2;j<3;j++)local(x,191,1,()=>{
          path('#511d49',null,0,0,0,[88,-66,136,28],[71,-5,0,0])
        },j*.65,x>400?-1:1)
      }
    }else{
      for(let i=0;i<13;i++){
        const x=83*i,y=95+r()*102
        path(gr(y,333,hills,horizon),null,0,x-89,339,[x-33,y+98,x-37,y,x,y],[x+42,y,x+16,263,x+97,350])
        for(let j=0;j<18;j++)oval('#1d53683f',x-33+r()*55,y+17*r(),12,6)
      }
      for(let j=0;j<21;j++)oval('#edffef48',r()*960,150+r()*142,41+r()*120,7)
      for(const x of [38,929]){
        for(let i=0;i<4;i++){
          const w=43+i*11,y=157+42*i
          rect(leaf,x-w*.5,y,w,52)
          for(let k=-1;k<=1;k++)rect('#ffe3a4',x+17*k-5,y+10,10,23)
          path(ink,null,0,x-w,y,[x-w-7,y-16],[x-17,y-3,x,y-32],[x+22,y-6,x+w+7,y-16],[x+w,y])
        }
      }
    }
    rect(gr(341,530,'#16183000',night),0,341,960,199)
    for(let i=0;i<79;i++){
      const x=r()*960,y=487+42*r()
      oval(i%2?leaf:wood,x,y,14+r()*46,14+r()*27,.15)
      if(i%3===0)star(x,y,7,light)
    }
    for(let i=0;i<14;i++){
      const x=i*80-41,y=42+10*cos(i*1.4)
      line(ink,4,x-40,y,[x,y+19,x+42,42+10*cos((i+1)*1.4)])
      line(ink,3,x,y+9,[x,y+18])
      glow(x,y+22,41,light+'90')
      oval(i%2?cream:light,x,y+24,7,10)
    }
    for(let i=0;i<36;i++){
      const x=i*28-9,y=7+r()*16
      path(wood,ink,2,x-32,0,[x,y+11,x+34,0])
      if(!city)local(x,y,.9,()=>bud(0,0,1.27,.57),0,i%2?1:-1)
      else path(i%2?edge:sky,ink,2,x-11,0,[x+11,0],[x,y+9])
    }
    // A shallow lacquered tray with rounded inlaid sockets.
    box(ink,217,71,526,444,28,ink,6)
    box(gr(65,501,light,edge,wood),217,66,526,442,28,ink,5)
    box(wood,224,73,512,426,23,cream,2.4)
    for(const i of ids){
      const x=cx(i),y=cy(i)
      const tint=(col(i)+row(i))%2
      box(tint?'#142443':'#1a2b51',x-39,y-39,78,78,16,edge+'74',1.6)
      box(tint?'#21355a':'#293d66',x-36,y-32,72,68,14)
      oval('#16294b',x,y+8,23,18)
      star(x,y+7,8,'#556899')
    }
    for(const x of [227,733])for(const y of [77,495])star(x,y,9,cream)
  }
  function rabbit(){
    const t=s.time
    const joy=s.earned&&s.tick-s.eventAt<46
    const lift=joy?11*abs(sin((s.tick-s.eventAt)*.17)):0
    local(110,373+3*sin(t*3)-lift,1,()=>{
      const fur='#fff0d2',inner='#ffac94'
      for(const d of [-1,1])local(24*d,-32,.95,()=>{
        oval(fur,0,-22,18,45,0,ink,4)
        oval(inner,0,-23,10,33)
      },d*(.28+.07*sin(t*3)))
      oval(fur,0,42,48,61,0,ink,5)
      box('#2eaf9f',-40,32,80,61,17,ink,4)
      oval(fur,0,-4,64,50,0,ink,5)
      path('#64cd85',ink,3,-49,-31,[-30,-71,40,-65,49,-28],[11,-42,-40,-22,-49,-31])
      bud(0,-50,1.23,-.54)
      star(-7,-43,9,cream)
      for(const d of [-1,1]){
        if(joy||t%4>3.82)line(ink,5,22*d-7,-3,[22*d,-12,22*d+7,-3])
        else{
          oval(ink,22*d,-3,7,10)
          oval(white,22*d+2,-6,3)
        }
        oval(inner,37*d,9,12,6)
      }
      path(plum,null,0,-6,3,[6,3],[0,9])
      line(plum,3,-11,10,[-8,20,0,10],[7,20,12,10])
      path('#e3753b',ink,4,-67,52,[-49,103],[51,103],[67,52])
      for(let i=-2;i<=2;i++)line('#ffbc5c',6,i*22,58,[i*18,97])
      box('#ffbd58',-70,45,140,17,8,ink,4)
      for(const d of [-1,1])oval(fur,45*d,47,15,13,0,ink,3.5)
      star(0,80,16,cream,plum)
    })
    if(joy)for(let i=0;i<6;i++)star(110+cos(i*tau/6+t)*77,379+sin(i*tau/6+t)*83,12,cream)
  }
  function cards(){
    // The request stays visible independently of the shell score.
    const x=111,u=849,request=busy()?s.previousWant:s.wanted
    box(ink,27,105,168,160,30)
    path(cream,ink,4,92,244,[126,244],[105,278])
    box(gr(101,251,white,'#ffedbb'),27,100,168,156,30,ink,4)
    box(null,35,107,152,141,23,'#d89755',2)
    txt(grow?'合成皇冠':'收'+names[request],x,137,31,plum)
    icon(request,x,198,1.55+.035*sin(s.time*4))
    rabbit()
    box(ink,764,110,170,144,27)
    box(gr(105,251,wood,ink),764,104,170,142,27,light,3)
    txt('剩余步数',u,139,30,cream)
    txt(String(limit-s.moves),u,198,67,limit-s.moves<=2?'#ff9285':white)
    const active=s.chosen.length>0
    const selected=active?s.board[s.chosen[0]]:request
    box('#101934ec',764,283,170,175,27,edge,3)
    const n=busy()&&s.chain>1?s.animation.filter(k=>k.kind==='pop'&&k.at<=s.tick-s.start).length:0
    if(n>1)txt(n+' 连消',u,328,34,gold)
    else if(grow){
      const a=active?selected:s.board[s.cursor]
      const v=a>0&&a<11?a:6
      icon(v,792,328,.53,true);icon(v,846,328,.53,true)
      txt('＋',819,326,20,cream)
      txt('›',874,326,31,gold)
      icon(v>5?11:v+5,905,326,v>5?.7:.58,true)
    }else if(swap){
      icon(selected,807,326,.72)
      icon(selected%colors+1,890,326,.72)
      line(cream,4,835,321,[861,321],[855,315])
      line(cream,4,861,334,[835,334],[841,340])
    }else{
      line(mint,6,802,332,[849,316],[896,332])
      for(let i=0;i<3;i++)icon(selected,802+i*47,i===1?316:332,.66)
    }
    let a=grow?'同种同级':link?'同种连线':'横竖三枚'
    let b=grow?'后选落点':link?'至少三枚':'相邻互换'
    if(active){
      a=link?'已连 '+s.chosen.length+' 枚':'再选一枚'
      b=grow?'选定落点':link?s.chosen.length>=3?'点按收果':'原路可退':'相邻互换'
    }
    if(busy()&&s.earned){
      a=s.earned>1?'额外奖励':grow?'拿到皇冠':'果子入篮'
      b='＋'+s.earned
    }else if(busy()&&s.event==='noMatch'){a='没凑齐';b='不扣步'}
    else if(busy()&&s.event==='refresh'){a='补充果子';b='目标可做'}
    txt(a,u,382,30,mint)
    txt(b,u,422,30,white)
  }
  function corners(i,color,scale=1,inset=0){
    local(cx(i),cy(i),scale,()=>{
      for(let a=0;a<4;a++)local(0,0,1,()=>{
        const u=38-inset
        for(const [c,w] of [[ink,11],[color,6]])line(c,w,-u,-u+19,[-u,-u+7,-u+8,-u],[-u+19,-u])
      },a*PI/2)
    })
  }
  function tether(route,color){
    if(route.length<2)return
    for(let j=1;j<route.length;j++){
      const a=route[j-1],b=route[j]
      line(ink,14,cx(a),cy(a),[cx(b),cy(b)])
      line(color,8,cx(a),cy(a),[cx(b),cy(b)])
    }
  }
  function board(){
    const t=s.tick-s.start
    const stage=busy()?s.animation.find(k=>t>=k.at&&t<k.at+k.ticks):null
    const mode=stage?.kind||''
    const a=stage?stage.board:s.board,q=stage?(t-stage.at)/stage.ticks:0
    const ease=q*q*(3-2*q)
    const guide=coaching()?s.guide:[]
    for(const i of s.chosen){
      box('#086761',cx(i)-38,cy(i)-38,76,76,15,mint,4)
    }
    if(guide.length){
      for(const i of guide)box('#72441c',cx(i)-37,cy(i)-37,74,74,14,gold,4)
      tether(guide,gold)
    }
    if(link)tether(s.chosen,mint)
    if(!stage)box('#ffffff23',cx(s.cursor)-39,cy(s.cursor)-39,78,78,15)
    for(const i of ids){
      let x=cx(i),y=cy(i),k=1,angle=0,v=a[i]
      if((mode==='swap'||mode==='rebound'||mode==='grow')&&
        (i===stage.i||i===stage.j&&mode!=='grow')){
        const dst=i===stage.i?stage.j:stage.i
        const u=mode==='rebound'?sin(q*PI)*.7:ease
        x+=(cx(dst)-x)*u
        y+=(cy(dst)-y)*u
        if(cx(i)===cx(dst))x+=sin(q*PI)*(i===stage.i?-14:14)
        else y+=sin(q*PI)*(i===stage.i?-14:14)
        if(mode==='grow')k=1-u*.8
      }else if(mode==='fall'){
        const h=stage.drop[i]
        if(h){
          y-=82*h*max(0,1-1.37*q*q)
          if(q>.86)y-=6*sin((q-.86)*PI/.14)
        }
      }else if(mode==='bloom'&&i===stage.i){
        glow(x,y,56,'#ffce46ee')
        k=1+.25*sin(PI*q)
      }else if(mode==='pop'&&stage.removed.includes(i)){
        k=(1-q*q)*(1+.28*sin(q*PI))
        angle=-q*.46
        for(let j=0;j<7;j++){
          const d=40*(.43+q),u=j*tau/7
          star(x+d*cos(u),y+d*sin(u),12*sin(PI*q),j%2?cream:gold)
        }
      }else if(mode==='refresh'&&a[i]!==stage.old[i]){
        if(q<.5)v=stage.old[i]
        k=abs(2*q-1)
      }else if(!stage&&s.chosen.includes(i)){
        k=1.04
        y-=2
      }
      if(y>42)icon(v,x,y,k,grow,angle)
    }
    if(link)for(let j=1;j<s.chosen.length;j++){
      const a=s.chosen[j-1],b=s.chosen[j]
      oval(mint,(cx(a)+cx(b))*.5,(cy(a)+cy(b))*.5,6)
    }
    if(!stage&&s.status==='playing'){
      const chosen=s.chosen.includes(s.cursor)
      corners(s.cursor,chosen?mint:white,1+.045*sin(4*s.time))
      if(chosen||s.chosen.length&&!link){
        const i=s.chosen[0]
        star(cx(i)-22,cy(i)-23,12,cream,ink)
      }
      for(const [j,i] of guide.entries()){
        oval(gold,cx(i)-22,cy(i)-21,15,15,0,ink,3)
        txt(String(j+1),cx(i)-22,cy(i)-20,24,plum)
      }
    }

  }
  function reward(){
    const elapsed=s.tick-s.eventAt
    if(s.status==='won'){
      for(let i=0;i<37;i++){
        const a=i*2.4
        star(480+cos(a)*(248+i%7*20),267+sin(a)*(190+i%4*27),7+i%4*2,i%2?gold:cream,plum)
      }
    }
    if(s.status!=='playing'||elapsed>=38||!s.earned)return
    const k=elapsed/38
    const i=s.dest,x=cx(i)*(1-k)+110*k,y=cy(i)*(1-k)+423*k-89*sin(PI*k)
    glow(x,y,44,'#ffcc427f')
    star(x,y,24,gold,plum)
    for(let j=0;j<5;j++)star(x+cos(j+elapsed*.1)*29,y+sin(j+elapsed*.1)*26,7,cream)
  }
  function draw(ctx){
    p=ctx;p.save();p.lineJoin='round';p.lineCap='round'
    if(!vista&&typeof OffscreenCanvas!=='undefined'){
      const canvas=new OffscreenCanvas(960,540),layer=canvas.getContext('2d')
      if(layer){
        p=layer;p.lineJoin='round';p.lineCap='round'
        worldView()
        vista=canvas;p=ctx
      }
    }
    if(vista)p.drawImage(vista,0,0)
    else worldView()
    for(let i=0;i<63;i++){
      const x=(i*121.79+sin(i*3+s.time)*14+s.time*(city?0:12))%960
      const y=(i*145.37+s.time*(snow?21:city?119:10))%553
      if(x>212&&x<748)continue
      if(city)line('#80edff75',2,x,y,[x-6,y+13])
      else if(snow)oval('#fffef2da',x,y,1.4+i%3)
      else if(sand)star(x,y,4+sin(i+4*s.time),cream)
      else oval('#ffb2c5c7',x,y,7,3,i+s.time*2)
    }
    cards()
    p.save();p.beginPath();p.roundRect(226,75,508,422,20);p.clip()
    board()
    p.restore()
    reward()
    p.restore()
  }
  return {step,draw,snapshot,reset}
}}
const rescueClips=[{"clip":{"id":"clip-77","author":"ledger","caption":"等苹果长齐了，这回敢接大单了","challenge":"等树上再长出苹果，采第二轮。往右榨两次，再往右按上接大单，确认交货。","prompt":"先等果子长回来，再按确认。","main":"等熟再摘","other":"提前伸手","result":"四颗苹果榨了两杯，九币到账。现在往右能升精酿。","alternative":"采早了只够榨一杯，大单交不了。","tag":"再等一茬","name":"果园工坊","button":"确认","engine":"workshop","pattern":"pulse","config":{"engine":"workshop","pattern":"pulse","world":"alpine","feel":"flow","difficulty":"normal","seed":61,"target":5},"sourceKeys":["workshop.pulse","alpine.base","flow.standard"],"video":"./reels/clip-77.mp4","poster":"./reels/clip-77.jpg","firstTick":12,"lastTick":482,"frames":236,"duration":7.866666666666666,"hero":{"tick":398,"frame":193,"seconds":6.433333333333334,"seek":6.45,"image":"./stills/clip-77.png"},"handoff":{"tick":118,"frame":53,"seconds":1.7666666666666666,"seek":1.7833333333333334,"image":"./stills/clip-77-play.png","prompt":"先等果子长回来，再按确认。"},"topic":"再等一茬","recipe":{"version":1,"ids":["E2","steam-892970","G7"],"options":{"difficulty":"normal","seed":61,"target":5,"picks":["workshop.pulse","alpine.base","flow.standard"]}},"note":"造场出品 · 编辑部脚本操作。玩法按造场配方生成。"},"author":"小店对账单","timeline":{"firstTick":12,"lastTick":482,"frames":236,"stride":2,"ids":["E2","steam-892970","G7"],"sig":"workshop/alpine/flow/pulse/normal/61/5","runs":[[0,30],[16,3],[0,145],[16,3],[0,31],[2,3],[0,31],[16,3],[0,31],[16,3],[0,31],[2,3],[0,31],[4,3],[0,31],[16,3],[0,97]]},"otherRuns":[[0,18],[16,3],[0,73],[2,3],[0,31],[16,3],[0,31],[16,3],[0,31],[2,3],[0,31],[4,3],[0,31],[16,3],[0,97]]},{"clip":{"id":"clip-78","author":"wick","caption":"进圈还不松手，想把金灯甩身后？","challenge":"按住上，跑进金灯圈就松开，站稳再去找下一盏。","prompt":"按 ↑ 跑进灯圈，松手站稳。","main":"圈里停","other":"再跑几步","result":"灯亮了，下一盏在前面。","alternative":"冲过了头，得先回去把第一盏点亮。","tag":"到站松手","name":"灯火巡山","button":"冲刺","engine":"traverse","pattern":"switch","config":{"engine":"traverse","pattern":"switch","world":"dusk","feel":"flow","difficulty":"normal","seed":118,"target":5},"sourceKeys":["traverse.switch","dusk.base","flow.standard"],"video":"./reels/clip-78.mp4","poster":"./reels/clip-78.jpg","firstTick":24,"lastTick":484,"frames":231,"duration":7.7,"hero":{"tick":402,"frame":189,"seconds":6.3,"seek":6.316666666666666,"image":"./stills/clip-78.png"},"handoff":{"tick":304,"frame":140,"seconds":4.666666666666667,"seek":4.683333333333334,"image":"./stills/clip-78-play.png","prompt":"按 ↑ 跑进灯圈，松手站稳。"},"topic":"到站松手","recipe":{"version":1,"ids":["steam-270880","F2","G7"],"options":{"difficulty":"normal","seed":118,"target":5,"picks":["traverse.switch","dusk.base","flow.standard"]}},"note":"造场出品 · 编辑部脚本操作。玩法按造场配方生成。"},"author":"灯油报销处","timeline":{"firstTick":24,"lastTick":484,"frames":231,"stride":2,"ids":["steam-270880","F2","G7"],"sig":"traverse/dusk/flow/switch/normal/118/5","runs":[[6,148],[4,21],[5,94],[4,108],[0,113]]},"otherRuns":[[4,117],[0,63]]},{"clip":{"id":"clip-79","author":"chase","caption":"掉头才知道，这面盾真没白捡","challenge":"按住左下奔向盾牌，再向左。拿到盾后掉头往右，保住最后一颗心。","prompt":"往左下拿盾，再向右折返。","main":"左下拿盾","other":"左上提速","result":"掉头撞上追兵，盾碎了，最后一颗心还在。","alternative":"双箭头能提速。这次往右折返时，最后一颗心没保住。","tag":"掉头见分晓","name":"逐光","button":"闪避","engine":"survive","pattern":"switch","config":{"engine":"survive","pattern":"switch","world":"ink","feel":"flow","difficulty":"normal","seed":118,"target":5},"sourceKeys":["survive.switch","ink.base","flow.standard"],"video":"./reels/clip-79.mp4","poster":"./reels/clip-79.jpg","firstTick":58,"lastTick":518,"frames":231,"duration":7.7,"hero":{"tick":486,"frame":214,"seconds":7.133333333333334,"seek":7.15,"image":"./stills/clip-79.png"},"handoff":{"tick":286,"frame":114,"seconds":3.8,"seek":3.816666666666667,"image":"./stills/clip-79-play.png","prompt":"往左下拿盾，再向右折返。"},"topic":"掉头见分晓","recipe":{"version":1,"ids":["steam-268910","E5","G7"],"options":{"difficulty":"normal","seed":118,"target":5,"picks":["survive.switch","ink.base","flow.standard"]}},"note":"造场出品 · 编辑部脚本操作。玩法按造场配方生成。"},"author":"尾巴别跟了","timeline":{"firstTick":58,"lastTick":518,"frames":231,"stride":2,"ids":["steam-268910","E5","G7"],"sig":"survive/ink/flow/switch/normal/118/5","runs":[[2,88],[0,94],[17,3],[1,89],[0,55],[1,1],[9,47],[1,64],[0,8],[2,69]]},"otherRuns":[[0,43],[1,1],[5,47],[1,64],[0,8],[2,28]]},{"clip":{"id":"clip-80","author":"move","caption":"两间工坊等开张，就差中间这口风","challenge":"正中间按下选风塔，确认。看看隔壁两间工坊能不能一起开工。","prompt":"按 ↓ 选风塔，再确认。","main":"补风塔","other":"再开矿","result":"通上电，两间工坊一起干活。再等一秒还能多出两件货。","alternative":"矿场又添一座，还是没电，两间工坊都停着。","tag":"开工大吉","name":"街区供电","button":"确认","engine":"settle","pattern":"switch","config":{"engine":"settle","pattern":"switch","world":"neon","feel":"flow","difficulty":"normal","seed":118,"target":5},"sourceKeys":["settle.switch","neon.base","flow.standard"],"video":"./reels/clip-80.mp4","poster":"./reels/clip-80.jpg","firstTick":314,"lastTick":786,"frames":237,"duration":7.9,"hero":{"tick":732,"frame":209,"seconds":6.966666666666667,"seek":6.983333333333333,"image":"./stills/clip-80.png"},"handoff":{"tick":556,"frame":121,"seconds":4.033333333333333,"seek":4.05,"image":"./stills/clip-80-play.png","prompt":"按 ↓ 选风塔，再确认。"},"topic":"开工大吉","recipe":{"version":1,"ids":["B7","steam-1139900","G7"],"options":{"difficulty":"normal","seed":118,"target":5,"picks":["settle.switch","neon.base","flow.standard"]}},"note":"造场出品 · 编辑部脚本操作。玩法按造场配方生成。"},"author":"就差这格","timeline":{"firstTick":314,"lastTick":786,"frames":237,"stride":2,"ids":["B7","steam-1139900","G7"],"sig":"settle/neon/flow/switch/normal/118/5","runs":[[0,26],[1,3],[0,31],[16,3],[0,31],[8,3],[0,31],[16,3],[0,31],[2,3],[0,31],[2,3],[0,31],[16,3],[0,31],[8,3],[0,31],[16,3],[0,31],[2,3],[0,31],[16,3],[0,31],[16,3],[0,31],[1,3],[0,31],[1,3],[0,31],[16,3],[0,103],[8,3],[0,45],[16,3],[0,127]]},"otherRuns":[[0,52],[4,3],[0,45],[16,3],[0,127]]},{"clip":{"id":"clip-81","author":"pack","caption":"这家刚签收，转头就成了下一站的码头","challenge":"先按搭拆送第一份。向右三格补桥，右一格选礼屋，左两格回新码头再发。","prompt":"先按搭拆发船，再往右搭第二座桥。","main":"先送再搭","other":"先搭后送","result":"第一间礼屋成了码头，第二份直接从这里出发。","alternative":"桥板铺了两块，第一份还得回邮局发。","tag":"礼物接力","name":"掌心礼岛","button":"搭拆","engine":"construct","pattern":"sweep","config":{"engine":"construct","pattern":"sweep","world":"alpine","feel":"flow","difficulty":"normal","seed":211,"target":5},"sourceKeys":["construct.sweep","alpine.base","flow.standard"],"video":"./reels/clip-81.mp4","poster":"./reels/clip-81.jpg","firstTick":68,"lastTick":538,"frames":236,"duration":7.866666666666666,"hero":{"tick":470,"frame":201,"seconds":6.7,"seek":6.716666666666667,"image":"./stills/clip-81.png"},"handoff":{"tick":200,"frame":66,"seconds":2.2,"seek":2.216666666666667,"image":"./stills/clip-81-play.png","prompt":"先按搭拆发船，再往右搭第二座桥。"},"topic":"礼物接力","recipe":{"version":1,"ids":["console-zelda-echoes-of-wisdom","steam-892970","G7"],"options":{"difficulty":"normal","seed":211,"target":5,"picks":["construct.sweep","alpine.base","flow.standard"]}},"note":"造场出品 · 编辑部手选改编。该玩法需要手动确认。"},"author":"摆件打包站","timeline":{"firstTick":68,"lastTick":538,"frames":236,"stride":2,"ids":["console-zelda-echoes-of-wisdom","steam-892970","G7"],"sig":"construct/alpine/flow/sweep/normal/211/5","runs":[[0,24],[16,3],[0,31],[2,3],[0,31],[16,3],[0,31],[1,3],[0,31],[1,3],[0,79],[16,3],[0,54],[2,3],[0,16],[2,3],[0,16],[2,3],[0,16],[16,3],[0,16],[2,3],[0,16],[16,3],[0,16],[1,3],[0,16],[1,3],[0,16],[16,3],[0,84]]},"otherRuns":[[0,99],[2,3],[0,16],[2,3],[0,16],[2,3],[0,16],[16,3],[0,16],[2,3],[0,16],[16,3],[0,16],[1,3],[0,16],[1,3],[0,16],[16,3],[0,84]]},{"clip":{"id":"clip-82","author":"hand","caption":"多串一颗葡萄，下一单连水果都换了","challenge":"再往左串一颗，确认五连。看看下一单要梨还是柠檬。","prompt":"往左多连一颗葡萄，再确认。","main":"五颗再收","other":"四颗就收","result":"五颗拿两分，接下来找青梨。","alternative":"四颗拿一分，下一单换成了柠檬。","tag":"多串一个","name":"果篮连线","button":"确认","engine":"merge","pattern":"pulse","config":{"engine":"merge","pattern":"pulse","world":"dusk","feel":"flow","difficulty":"normal","seed":153,"target":5},"sourceKeys":["merge.pulse","dusk.base","flow.standard"],"video":"./reels/clip-82.mp4","poster":"./reels/clip-82.jpg","firstTick":24,"lastTick":454,"frames":216,"duration":7.2,"hero":{"tick":368,"frame":172,"seconds":5.733333333333333,"seek":5.75,"image":"./stills/clip-82.png"},"handoff":{"tick":242,"frame":109,"seconds":3.6333333333333333,"seek":3.65,"image":"./stills/clip-82-play.png","prompt":"往左多连一颗葡萄，再确认。"},"topic":"多串一个","recipe":{"version":1,"ids":["east-puzzle-dragons","F2","G7"],"options":{"difficulty":"normal","seed":153,"target":5,"picks":["merge.pulse","dusk.base","flow.standard"]}},"note":"造场出品 · 编辑部脚本操作。玩法按造场配方生成。"},"author":"这招留着","timeline":{"firstTick":24,"lastTick":454,"frames":216,"stride":2,"ids":["east-puzzle-dragons","F2","G7"],"sig":"merge/dusk/flow/pulse/normal/153/5","runs":[[0,34],[4,3],[0,31],[16,3],[0,31],[8,3],[0,31],[8,3],[0,31],[1,3],[0,123],[1,3],[0,55],[16,3],[0,97]]},"otherRuns":[[0,112],[16,3],[0,97]]}]
