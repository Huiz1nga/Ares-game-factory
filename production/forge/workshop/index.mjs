// 风车集。所有经济变化由一次确认触发。时间只影响收市、果树再生与动画。
export function createScene(config) {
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
}
