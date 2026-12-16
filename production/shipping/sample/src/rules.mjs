// 风车集。所有经济变化由一次确认触发。时间只影响收市、果树再生与动画。
export function createRules(config) {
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
  // 仅提供画面需要的快照副本，渲染端不能写入本局账本。
  function frame(){return {...snapshot(),at:s.at,bonus:s.bonus,invested:s.invested,names:[...names],pads:[...pads]}}
  return {step,snapshot,reset,frame}
}
