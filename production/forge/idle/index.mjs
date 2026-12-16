// 云港生长。以 60 Hz 推进，有界的运输队列与模拟内的工坊时钟。
export function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='idle'||!['ink','alpine','dusk','neon'].includes(world)||
    !['pulse','switch','sweep'].includes(pattern)||!['flow','weight','snap'].includes(feel)||
    !['easy','normal','hard'].includes(difficulty)||![3,5,7].includes(target)||
    !Number.isInteger(seed)||seed<1||seed>9999)throw new TypeError('云港配置有误')
  const {sin,cos,floor,ceil,min,max,PI}=Math,tau=PI*2
  const pulse=pattern==='pulse',market=pattern==='switch',factory=pattern==='sweep'
  const [slide,delay,repeat]=({flow:[10,22,15],snap:[4,14,9],weight:[17,31,22]})[feel]
  const [speed,seconds]=({easy:[1.12,32+14*target],normal:[1,26+10*target],hard:[.93,17+8*target]})[difficulty]
  const actions=pulse?['蓄力','爆发','升仓','建楼']:['升矿','升炉',factory?'双产':'出售','建楼']
  const rawLimit=8,initialCoins=5,chargeLimit=5
  function hash(i){
    let h=seed+Math.imul(i+1,0x9e3779b9)
    h=Math.imul(h^(h>>>16),0x7feb352d)
    h=Math.imul(h^(h>>>15),0x846ca68b)
    return (h^(h>>>16))>>>0
  }
  const bias=(hash(63)%17-8)/100, quoteOffset=hash(21)%6
  let s
  function reset(){
    s={status:'playing',time:0,remaining:seconds,score:0,coins:initialCoins,ore:0,crystals:0,
      quarry:0,furnace:0,warehouse:0,double:false,power:0,heat:0,charge:0,chain:0,best:0,
      chainLeft:0,boost:1,burst:0,bursts:0,taps:0,highest:0,
      extraction:0,smelt:0,rent:0,cargo:[],mined:0,refined:0,produced:0,passive:0,
      income:0,sold:0,invested:0,builtCost:0,consumed:0,oreArrived:0,crystalArrived:0,
      lastOre:10,lastCrystal:10,lastCoin:10,lastBuild:10,
      event:'',serial:0,age:10,at:0,error:'',amount:0,
      selected:0,dir:0,held:0,slide:0,from:0,x:0,pending:false,down:false,up:false,pressed:false}
  }
  reset()
  const capacity=()=>2+2*(s.warehouse+s.quarry+s.furnace+Number(s.double))
  const buildCrystals=()=>2+min(s.score,target-1)
  const buildCash=()=>market?4+floor(min(s.score,target-1)/2):0
  const band=()=>floor((s.time+1e-8)/4)
  const nextQuote=()=>min(4,(band()+1)*4-s.time)
  const quote=()=>[3,5,6,4,3,6][(band()+quoteOffset)%6]
  const unitPrice=i=>pulse?3+s.warehouse:3+2*(i===0?s.quarry:s.furnace)
  const millPrice=8
  const multiple=()=>1+min(4,s.best)
  const duration=()=>1.3+.52*s.charge
  const pace=()=>speed*(pulse?.64:1)*(s.burst>0?s.boost:1)
  const mineRate=()=>pace()*(1+bias)*(1+.56*s.quarry)*(s.power===1?1.65:s.power===-1?.6:1)
  const forgeRate=()=>pace()*(.70-bias)*(1+.58*s.furnace)*(s.power===-1?1.65:s.power===1?.6:1)
  const rentRate=()=>speed*(1+.14*s.score)/3
  function transit(type){
    let sum=0
    for(const a of s.cargo)if(a.type===type)sum+=a.units
    return sum
  }
  function dispatch(type,units,duration){
    s.cargo.push({type,units,progress:0,duration})
  }
  function idle(dt){
    s.lastCrystal+=dt;s.lastOre+=dt;s.lastBuild+=dt;s.lastCoin+=dt
    s.rent+=dt*rentRate()
    if(s.rent>=1-1e-9){s.rent=max(0,s.rent-1);s.coins++;s.passive++;s.lastCoin=0}
    for(let i=s.cargo.length-1;i>=0;i--){
      const a=s.cargo[i]
      a.progress+=dt/a.duration
      if(a.progress>=1-1e-9){
        if(a.type==='ore'){s.ore+=a.units;s.oreArrived+=a.units;s.lastOre=0}
        else{s.crystals+=a.units;s.crystalArrived+=a.units;s.lastCrystal=0}
        s.cargo.splice(i,1)
      }
    }
    if(s.ore+transit('ore')<rawLimit){
      s.extraction+=dt*mineRate()
      if(s.extraction>=1-1e-9){
        s.extraction=max(0,s.extraction-1);s.mined++
        dispatch('ore',1,.7)
      }
    }
    const space=capacity()-s.crystals-transit('crystal')
    if(s.ore>=2&&space>0){
      s.smelt+=dt*forgeRate()
      if(s.smelt>=1-1e-9){
        const n=min(space,s.double?2:1)
        s.smelt=max(0,s.smelt-1);s.ore-=2;s.refined++;s.produced+=n
        dispatch('crystal',n,.75)
      }
    }
    s.burst=max(0,s.burst-dt)
    if(s.burst<1e-8){s.burst=0;s.boost=1}
    s.chainLeft=max(0,s.chainLeft-dt)
    if(s.chainLeft<1e-8){s.chainLeft=0;s.chain=0}
  }
  function reason(i){
    if(i===3){
      if(capacity()<buildCrystals())return pulse?'先升仓，增加晶石容量':'升级设备，晶仓再加两格'
      if(s.crystals<buildCrystals())return '还差'+(buildCrystals()-s.crystals)+'晶，等货送到'
      if(s.coins<buildCash())return '差'+(buildCash()-s.coins)+'币，可卖晶或等租金'
      return ''
    }
    if(market&&i===2)return s.crystals?'':'等晶石送到再卖'
    if(pulse){
      if(i===0)return s.charge>=chargeLimit?'已经蓄满，去爆发':''
      if(i===1)return s.charge<2?'至少蓄力两次':s.burst>0?'等这次爆发结束':''
      if(s.warehouse>=3)return '晶仓已升满'
      if(!s.heat)return '先爆发获得热芯'
    }else if(i<2){
      if((i===0?s.quarry:s.furnace)>=2)return '这台设备已升满'
    }else if(s.double)return '已经开启双产'
    const cost=i===2&&factory?millPrice:unitPrice(i)
    return s.coins<cost?'还差'+(cost-s.coins)+'币，等租金到账':''
  }
  function mark(event,amount=0,error=''){
    s.event=event;s.amount=amount;s.at=s.selected;s.serial++;s.age=0;s.error=error
  }
  function activate(){
    const i=s.selected,err=reason(i)
    if(err){mark('blocked',0,err);return}
    if(i===3){
      const qty=buildCrystals(),cash=buildCash()
      s.crystals-=qty;s.consumed+=qty;s.coins-=cash;s.builtCost+=cash
      s.score++;s.lastBuild=0;mark('build',s.score)
      if(s.score===target)s.status='won'
    }else if(pulse&&i===0){
      s.taps++;s.charge++;s.chain++;s.chainLeft=1.05
      s.best=max(s.best,s.chain);s.highest=max(s.highest,s.best)
      mark('charge',s.charge)
    }else if(pulse&&i===1){
      s.boost=multiple();s.burst=duration();s.heat++;s.bursts++
      s.charge=s.chain=s.best=s.chainLeft=0
      mark('burst',s.boost)
    }else if(market&&i===2){
      const n=quote()
      s.crystals--;s.sold++;s.income+=n;s.coins+=n
      mark('sell',n)
    }else{
      const cost=factory&&i===2?millPrice:unitPrice(i)
      s.coins-=cost;s.invested+=cost
      if(pulse){s.heat--;s.warehouse++}
      else if(i===0)s.quarry++
      else if(i===1)s.furnace++
      else s.double=true
      mark(pulse?'warehouse':i===0?'quarry':i===1?'furnace':'double',cost)
    }
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.time+=dt;s.remaining=max(0,seconds-s.time);s.age+=dt
    if(s.remaining<1e-8){
      s.remaining=0;s.status='lost';s.pending=false;mark('closed');return
    }
    idle(dt)
    if(market&&!!input.up!==!!input.down&&((input.up&&!s.up)||(input.down&&!s.down))){
      const p=input.up?1:-1
      s.power=s.power===p?0:p
      mark('power',s.power)
    }
    s.up=!!input.up;s.down=!!input.down
    const dir=Number(!!input.right)-Number(!!input.left)
    if(s.dir!==dir){s.dir=dir;s.held=0}
    if(dir){
      const n=s.held++
      if(!n||n>=delay&&(n-delay)%repeat===0){
        s.from=s.x;s.selected=(s.selected+dir+4)%4;s.slide=slide;s.pending=false
      }
    }
    if(s.slide){
      s.slide--
      const t=1-s.slide/slide,easing=feel==='weight'?t*t*(3-2*t):1-(1-t)**2
      s.x=s.from+(s.selected-s.from)*easing
    }
    if(input.action&&!s.pressed)s.pending=true
    s.pressed=!!input.action
    if(s.pending&&!s.slide){s.pending=false;activate()}
  }
  function hint(){
    if(s.status==='won')return '新楼落成，云港建成'
    if(s.status==='lost')return '天黑了，还差'+(target-s.score)+'座楼'
    if(s.pending)return '到位后'+actions[s.selected]
    if(s.age<1.1&&s.selected===s.at){
      if(s.error)return s.error
      if(s.event==='build')return '新楼落成，租金涨了'
      if(s.event==='power')return s.power===1?'矿井优先，再按↑还原':s.power===-1?'熔炉优先，再按↓还原':'两线均分动力'
      if(s.event==='sell')return '售出一晶，收入'+s.amount+'币'
      if(s.event==='burst')return '产速×'+s.amount+'，获得1热芯'
      if(s.event==='double')return '两份矿石炼两晶'
      if(['quarry','furnace','warehouse'].includes(s.event))return '晶仓已扩至'+capacity()+'格'
    }
    if(!reason(3))return '晶石就绪，去建楼收租'
    if(pulse){
      if(s.selected===0)return s.charge===5?'已蓄满，向右爆发':'连按蓄力，向右爆发'
      if(s.selected===1)return s.burst>0?'爆发中，可提前蓄力':'至少蓄两次，连按倍率高'
      if(s.selected===2)return '花1热芯和金币扩两格'
    }
    if(s.selected===3)return reason(3)
    if(market&&s.selected===2)return '卖1晶换'+quote()+'币，'+ceil(nextQuote())+'秒后变价'
    if(factory&&s.selected===2)return s.double?'双产已开，注意晶仓容量':'同样两矿，改炼两晶'
    if(market&&s.power)return s.power===1?'矿井优先，↑恢复均分':'熔炉优先，↓恢复均分'
    if(!s.serial&&s.time<4)return '自动采炼，建楼得分'
    if(market&&s.coins<buildCash()&&s.crystals)return '可先卖一晶换建楼钱'
    if(market&&!s.power&&s.selected<2)return '↑优先挖矿，↓优先熔炼'
    if(capacity()<buildCrystals())return '升矿或升炉可扩晶仓'
    return s.selected===0?'提高采矿速度，扩仓两格':'加快熔炼速度，扩仓两格'
  }
  function snapshot(){
    const {status,score,remaining,time,coins,ore,crystals,quarry,furnace,warehouse,double,power,
      heat,charge,chain,best,chainLeft,boost,burst,bursts,taps,highest,extraction,smelt,rent,
      mined,refined,produced,passive,income,sold,invested,builtCost,consumed,oreArrived,crystalArrived,
      selected,pending,event,age,serial,amount,error}=s
    return {status,score,target,hint:hint(),time,remaining,seconds,pattern,world,feel,difficulty,seed,
      selected,station:actions[selected],move:s.slide,travel:slide,delay,repeat,pending,event,age,serial,amount,error,
      available:actions.map((_,i)=>!reason(i)),actions:[...actions],coins,ore,crystals,rawLimit,capacity:capacity(),
      buildCrystals:buildCrystals(),buildCash:buildCash(),quarry,furnace,warehouse,double,power,
      mineRate:mineRate(),forgeRate:forgeRate(),rentRate:rentRate(),extraction,smelt,rent,
      mineCost:pulse?0:unitPrice(0),forgeCost:pulse?0:unitPrice(1),doubleCost:millPrice,storageCost:pulse?unitPrice(2):0,
      heat,charge,chargeLimit,chain,best,chainLeft,boost,burst,bursts,taps,highest,multiplier:multiple(),
      price:market?quote():0,nextPriceIn:market?nextQuote():0,
      mined,refined,produced,passive,income,sold,invested,builtCost,consumed,oreArrived,crystalArrived,
      cargo:s.cargo.map(a=>({...a}))}
  }

  let c,land
  const ice=world==='alpine',sea=world==='dusk',metro=world==='neon',ink=world==='ink'
  const navy='#132c42',ivory='#fff7da',honey='#ffca48',iron='#315263',copper='#be6637',dark='#522f32'
  const turf=ice?'#eaffff':sea?'#ffce70':metro?'#56e6cd':'#aad963'
  const rim=ice?'#7fbcda':sea?'#b9744d':metro?'#448bb1':'#548e53'
  const rnd=i=>hash(1000+i)%10000/10000
  function shade(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((f,i)=>g.addColorStop(i/(colors.length-1),f))
    return g
  }
  function paint(f,b,w=2){
    if(f){c.fillStyle=f;c.fill()}
    if(b){c.strokeStyle=b;c.lineWidth=w;c.stroke()}
  }
  function box(f,x,y,w,h,r=0,b,z){
    if(!r&&!b){c.fillStyle=f;c.fillRect(x,y,w,h);return}
    c.beginPath();c.roundRect(x,y,w,h,r);paint(f,b,z)
  }
  function oval(f,x,y,w,h=w,b,z){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);paint(f,b,z)
  }
  function path(...a){
    c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1])
  }
  function shape(f,...a){path(...a);c.closePath();paint(f)}
  function line(f,w,...a){path(...a);paint(null,f,w)}
  function curve(f,w,x,y,u,v,a,b){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(u,v,a,b);paint(null,f,w)
  }
  function group(x,y,k,r,fn){
    c.save();c.translate(x,y);c.rotate(r);c.scale(k,k);fn();c.restore()
  }
  function star(x,y,k,f=ivory){
    shape(f,x,y-k,x+k*.2,y-k*.26,x+k*.82,y,x+k*.2,y+k*.2,x,y+k,x-k*.2,y+k*.2,x-k*.82,y,x-k*.2,y-k*.26)
  }
  function text(value,x,y,size,color=navy,width=214){
    c.font='bold '+size+'px "Microsoft YaHei UI","PingFang SC",system-ui,sans-serif'
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=color
    c.fillText(String(value),x,y,width)
  }
  function bloom(x,y,k,f){
    const g=c.createRadialGradient(x,y,0,x,y,k)
    g.addColorStop(0,f);g.addColorStop(1,f.slice(0,7)+'00')
    oval(g,x,y,k)
  }
  function icon(type,x,y,k=1,angle=0){
    group(x,y,k,angle,()=>{
      if(type==='coin'){
        oval('#c56328',0,3,21,20,dark,2)
        oval('#ffe893',0,-1,21,20)
        oval('#ffaf25',0,-1,15,15,'#df6e22',2.5)
        star(0,0,12,'#fffad4')
      }else if(type==='ore'){
        shape('#154478',-23,4,-14,-14,9,-20,24,-2,15,16,-10,21)
        shape('#65f1fa',-21,3,-12,-12,9,-17,21,-2,13,13,-9,18)
        shape('#2395da',-21,3,-4,-2,13,13,-9,18)
        shape('#197ac3',-4,-2,9,-17,21,-2,13,13)
        shape('#d0fbff',-12,-12,9,-17,-4,-2,-21,3)
      }else if(type==='crystal'){
        shape('#591d63',-24,-2,-14,-18,12,-18,24,-2,0,24)
        shape('#ff95cd',-21,-2,-12,-15,11,-15,21,-2,0,20)
        shape('#e83e89',-21,-2,-7,-2,0,20)
        shape('#b32275',7,-2,21,-2,0,20)
        shape('#ff6db0',-7,-2,7,-2,0,20)
        shape('#fff6ed',-7,-2,0,-15,7,-2)
        line('#ffd9de',2,-20,-2,20,-2)
        star(11,-12,8,'#ffffeb')
      }else if(type==='spark'){
        shape('#9a5027',-5,-25,16,-25,6,-6,19,-6,-10,25,-5,6,-17,6)
        shape('#ffec86',-2,-21,11,-21,1,-3,12,-3,-6,16,0,2,-12,2)
      }else if(type==='heat'){
        c.beginPath();c.moveTo(-4,-24)
        c.bezierCurveTo(32,0,13,23,0,21)
        c.bezierCurveTo(-21,20,-25,3,-13,-8)
        c.lineTo(-8,1);c.quadraticCurveTo(1,-10,-4,-24)
        paint('#f65d32','#9c3332',2)
        oval('#ffd855',0,9,8,11)
        star(0,11,6,'#fff6df')
      }else{
        box('#efaa32',-8,-24,16,9,4)
        oval(ivory,0,1,19,19,'#f5a440',4)
        line(navy,4,0,-10,0,1,8,6)
      }
    })
  }
  function tree(x,y,k,style=world){
    group(x,y,k,0,()=>{
      box('#654232',-5,-37,10,37,2)
      if(style==='alpine'){
        for(let i=0;i<3;i++){
          const a=34-i*6,h=-12-24*i
          shape('#256072',-a,h,0,h-48,a,h)
          shape('#e8fdff',-a*.87,h-6,0,h-49,a*.85,h-6,5,h-13,-4,h-10,-8,h-19)
        }
      }else if(style==='dusk'){
        for(let j=0;j<6;j++)group(0,-38,1,(j-2.5)*.57,()=>{
          shape('#17604d',0,0,-14,-29,2,-53,15,-25)
          shape('#4aae62',0,0,2,-53,15,-25)
        })
      }else if(style==='neon'){
        line('#564b86',8,0,-11,0,-66)
        for(let j=0;j<3;j++)box('#5feaed',-23+4*j,-39-j*17,46-j*8,14,6,'#284462',3)
      }else{
        for(const [a,b,w] of [[2,-48,33],[-24,-32,27],[21,-27,24]]){
          oval('#20584d',a,b,w,w*.69)
          oval('#538c4a',a-3,b-w*.21,w*.95,w*.6)
          oval('#96bd54',a-6,b-w*.39,w*.72,w*.37)
        }
      }
    })
  }
  function cloud(x,y,k){
    group(x,y,k,0,()=>{
      for(const [a,b,r] of [[-65,-7,16],[-30,-16,30],[4,-28,42],[45,-13,24],[73,-6,13]])
        oval(ivory,a,b,r,r*.78)
      box(ivory,-88,-10,180,13,7)
      box(ivory,-130,-4,34,5,3)
    })
  }
  function paintLand(){
    const sky=ice?['#3b87bc','#b6eff5','#ffedcd','#7bc6d0']:
      metro?['#111944','#524491','#ee88bf','#315880']:
      sea?['#d45640','#ffad56','#ffec9a','#88d9d3']:['#548087','#93bab3','#f8eec8','#78aaa5']
    box(shade(0,415,...sky),0,0,960,540)
    const sx=ice?317:sea?641:metro?337:613,sy=98
    bloom(sx,sy,165,metro?'#ff78bba3':'#fff6b978')
    oval(ink?'#f47b59':metro?'#ffa7bd':'#fff7cb',sx,sy,58)
    if(!metro){
      c.save();c.globalAlpha=ink?.55:.83
      cloud(99,69,.95);cloud(403,35,.74);cloud(813,70,.89);cloud(533,88,.45)
      c.restore()
    }
    if(ice){
      for(let i=0;i<11;i++){
        const x=i*107-65,y=87+69*rnd(i+10)
        shape('#779ec5',x-181,302,x,y,x+175,302)
        shape('#fff9ef',x-96,y+(302-y)*.53,x,y,x+92,y+(302-y)*.53,x+17,y+53,x+6,y+74,x-5,y+44,x-23,y+61)
      }
      for(const [x,y,w] of [[32,116,130],[280,60,197],[602,71,192],[919,103,164]]){
        shape('#487a9f',x-w,315,x,y,x+w,315)
        shape('#70b4d0',x-w,315,x,y,x-16,201,x+12,232,x-14,315)
        shape('#f6ffff',x-w*.65,y+(315-y)*.65,x,y,x+w*.47,y+(315-y)*.47,x+31,y+56,x+14,y+70,x-5,y+38,x-26,y+90,x-38,y+74)
        shape('#cde9f1',x,y,x+w*.47,y+(315-y)*.47,x+31,y+56,x+14,y+70)
      }
      for(let i=0;i<28;i++)tree(i*37,364,.6+rnd(i+44)*.62)
    }else if(sea){
      for(let j=0;j<2;j++)for(let i=0;i<9;i++){
        const x=i*128+44*j-31,y=110+j*65+82*rnd(i+j*17)
        shape(j?'#b15a4b':'#d9744c',x-98,363,x-43,y+33,x-40,y,x+34,y,x+62,257,x+99,363)
        shape('#fcab5b',x-98,363,x-43,y+33,x-40,y,x-9,y,x-19,y+74)
        line('#ffdb84',5,x-39,y,x+35,y)
        line('#ffc572',3,x-40,y+17,x+19,y+17)
      }
      for(let i=0;i<7;i++)oval(i%2?'#ffc46b':'#ffa84d',i*157,362,212,59+rnd(i+127)*48)
    }else if(ink){
      for(let j=0;j<3;j++)for(let i=0;i<9;i++){
        const x=i*142-83+37*j,y=68+57*j+80*rnd(51+j*21+i)
        c.beginPath();c.moveTo(x-167,361)
        c.bezierCurveTo(x-37,290,x-61,y+29,x-5,y)
        c.bezierCurveTo(x+57,y-14,x+38,250,x+128,361)
        paint(shade(y,158,['#57858a','#315d68','#204a54'][j],'#d8e2c7'))
      }
      for(const x of [62,876]){
        line('#223949',5,x,85,x,159)
        for(let i=0;i<4;i++){
          const y=116+i*22,w=22+5*i
          box('#223949',x-w*.56,y,w*1.12,26)
          shape('#152e40',x-w,y-6,x-13,y-4,x,y-20,x+13,y-4,x+w,y-6,x+w-6,y+3,x-w+4,y+3)
          box('#efc668',x-4,y+5,8,12)
        }
      }
      for(let i=0;i<36;i++)tree(i*29,383,.47+rnd(i+88)*.9)
    }else{
      for(let j=0;j<5;j++)box('#9860ab',sx-58,sy+4+j*12,116,3+j)
      for(let i=0;i<60;i++)star(rnd(i+61)*960,rnd(140+i)*123,1.5+2*rnd(i),'#fff6bc')
      for(let j=0;j<2;j++)for(let i=0;i<18;i++){
        const x=i*58-16*j,y=69+88*j+102*rnd(151+j*23+i),w=43+21*rnd(112+i)
        box(j?'#253260':'#4f4a94',x,y,w,290)
        const glow=i%2?'#79ffe5':'#ff8ec6'
        line(glow,3,x,y,x+w,y,x+w,y+55)
        if(i%3===0){box('#45609a',x+8,y-33,6,34);oval(glow,x+11,y-32,3)}
        for(let m=0;m<11;m++)if(rnd(i*24+m)>.35)box(glow,x+6,y+11+m*12,w*.55,3,1)
      }
      curve('#333252',17,-80,93,457,283,1040,60)
      curve('#7ffaf2',3,-80,83,457,273,1040,50)
    }
    box(shade(311,122,'#e4f9ed00',metro?'#6266aa':'#bfe9de',metro?'#1e3459':'#5ca2ab'),0,311,960,220)
    for(let j=0;j<4;j++)for(let i=0;i<7;i++)
      oval(metro?'#40549bb7':'#f8fff760',i*193-49*j,374+23*j,184,22+29*rnd(i+7*j))
  }
  function balloon(x,y,k){
    group(x,y,k,0,()=>{
      for(const d of [-1,1])line(dark,2,d*20,4,d*12,43)
      box('#925331',-11,40,22,13,3,dark)
      oval('#e74e54',0,-9,37,44,dark,2)
      oval(ivory,0,-9,24,44)
      oval('#fda436',0,-9,10,44)
      box('#815034',-14,28,28,9,3)
    })
  }
  function panorama(){
    if(!land&&typeof OffscreenCanvas==='function'){
      const off=new OffscreenCanvas(960,540),ctx=off.getContext('2d')
      if(ctx){
        const prev=c;c=ctx;c.lineCap='round';c.lineJoin='round'
        try{paintLand();land=off}finally{c=prev}
      }
    }
    if(land)c.drawImage(land,0,0);else paintLand()
    if(sea||ice)balloon(130+(s.time*9+135)%690,61+8*sin(s.time*.8),.67)
    if(metro){
      const x=1010-(s.time*68+226)%1160
      group(x,165-(x-437)**2*.00034,.85,(437-x)*.00068,()=>{
        box('#ede7ff',-68,-17,141,22,10,navy)
        for(let i=0;i<6;i++)box('#474886',-53+19*i,-13,14,10,3)
      })
    }
    if(ink)for(let i=0;i<5;i++){
      const x=129+(s.time*14+42*i)%680,y=67+16*cos(i)
      curve(navy,2.6,x-15,y+6*sin(s.time*3+i),x-8,y-6,x,y+5)
      curve(navy,2.6,x,y+5,x+8,y-6,x+15,y+6*sin(s.time*3+i))
    }
  }
  function rock(x,y,w,h){
    group(x,y,1,0,()=>{
      shape('#3c3849',-w,0,-w+24,h*.61,-45,h*.82,10,h+10,48,h*.71,w-25,h*.6,w,0)
      for(let j=0;j<9;j++){
        const a=-w+j*2*w/9,b=a+2*w/9+1
        const len=(.75+.26*rnd(1510+j+x))*(h-abs(a/w)*25)
        shape(['#6c5562','#856155','#a47355','#55485c'][j%4],a,-3,b,-3,b*.81,len-16,(a+b)*.42,len,a*.81,len-12)
        shape('#2f304652',a,-2,(a+b)*.5,16,(a+b)*.42,len,a*.81,len-12)
      }
      oval(rim,0,6,w,34,navy,3)
      oval(turf,0,-6,w-1,31)
      oval(ice?'#d2f0fe':metro?'#278d9c':sea?'#e5ac52':'#91c458',6,-4,w*.78,21)
      for(let i=0;i<8;i++){
        const a=PI*(i+.6)/8
        const ax=w*.94*cos(a),ay=26*sin(a)
        line(rim,7,ax,ay,ax-6,ay+10+13*rnd(i+x+323))
        oval(turf,ax,ay-3,12,6)
      }
      for(let i=0;i<3;i++)icon('ore',(i-1)*31,61+(i%2)*16,.4,i)
    })
  }
  const abs=Math.abs
  function gear(x,y,r,turn,metal='#f2ad46'){
    group(x,y,r/36,turn,()=>{
      for(let i=0;i<10;i++)group(0,0,1,tau*i/10,()=>box(navy,-6,-39,12,21,2))
      oval(metal,0,0,32,32,navy,4);oval(iron,0,0,22)
      for(let i=0;i<5;i++)group(0,0,1,tau*i/5,()=>box(metal,-4,-25,8,23,1))
      oval(ivory,0,0,8,8,dark,2.5)
    })
  }
  function crate(x,y,k){
    group(x,y,k,0,()=>{
      box('#a65e3a',-20,-33,40,34,3,dark,3)
      for(const h of [-31,-19,-8])box('#eda755',-18,h,36,6,1)
      line('#ffdc83',5,-15,-28,15,-5)
    })
  }
  function flag(x,y,k,color){
    group(x,y,k,0,()=>{
      line(navy,5,0,0,0,-57)
      oval(honey,0,-59,5,5,dark,2)
      shape(color,0,-57,38,-53+5*sin(s.time*3),28,-40+3*sin(s.time*3),38,-30,0,-34)
      star(14,-44,8)
    })
  }
  function mine(){
    tree(59,286,.78)
    tree(191,286,.9)
    oval('#2443455c',130,305,89,16)
    const busy=s.ore+transit('ore')<rawLimit
    const swing=sin(s.extraction*PI),scale=s.quarry*.11+1
    group(96,300,scale,0,()=>{
      for(const [x,y,k,r] of [[-23,-41,.83,-.55],[24,-37,.75,.36],[-2,-56,1.09,.12]]){
        group(x,y,k,r,()=>{
          shape('#194b70',-21,33,-21,-29,0,-57,21,-29,21,33,0,49)
          shape('#74f9ff',-17,30,-17,-29,0,-51,18,-28,18,30,0,44)
          shape('#29b9ea',0,-19,18,-28,18,30,0,44)
          shape('#1a83cb',0,-19,-17,-29,-17,30,0,44)
          shape('#ecffff',-17,-29,0,-51,0,-19)
        })
      }
      star(-5,-89,10+4*sin(3*s.time));star(34,-43,7)
      icon('ore',-29,-10,.72);icon('ore',23,-13,.78,.27)
    })
    line(navy,14,161,292,171,175,193,292)
    line('#ce8748',6,161,292,171,175,193,292)
    line(navy,17,102,191,200,175)
    line('#ffbb44',11,102,191,200,175)
    line('#8b4932',4,171,180,164,239,179,231,190,267)
    box('#2d5864',135,247,69,53,9,navy,4)
    box('#fcac38',131,282,78,16,5,navy,3)
    gear(174,263,28,(s.extraction+s.mined)*tau/5)
    group(123,190+24*swing,1,0,()=>{
      line(navy,6,0,-6,0,40)
      box('#f49b39',-14,20,28,25,6,navy,3)
      shape('#384a59',-11,45,12,45,0,65)
      line('#abc5c8',3,-7,47,7,49,-3,56,3,57)
    })
    const walk=busy?sin(tau*s.extraction):0
    oval('#30293f55',205,314,27,6)
    group(205+walk*7,292-abs(walk)*3,.77,0,()=>{
      for(const d of [-1,1]){
        oval(navy,d*12,23+walk*d*5,10,7)
        line(iron,7,d*13,11,d*29,15+walk*d*5)
        oval(ice?'#e8feff':'#fff0c8',d*30,14+walk*d*5,6,6,navy,2)
      }
      box('#f5b143',-17,1,34,19,6,navy,3)
      box('#fff4d5',-24,-23,48,32,11,navy,3)
      box('#143449',-19,-17,38,21,8)
      for(const d of [-1,1])oval('#8ff8f1',d*9+2,-7,3,s.time%3.2>3?1:6)
      oval('#ffac23',0,-22,23,12,navy,3)
      box('#ffdf70',-28,-24,56,8,3,navy,2.5)
      box('#ffebad',-4,-35,9,13,3)
    })
    if(s.quarry)flag(190,191,.65,'#e74649')
    if(s.quarry>1)gear(211,280,18,-(s.extraction+s.mined)*tau/5)
    if(busy&&swing>.78)for(let j=0;j<4;j++)star(86+j*19,277-36*sin(j*3+s.time*9),6,'#fff2ac')
  }
  function furnace(){
    const t=s.refined+s.smelt,active=s.ore>=2&&s.crystals+transit('crystal')<capacity()
    oval('#23263550',420,309,100,19)
    for(const j of [0,1]){
      const x=j?471:401,y=(j?202:182)-6*s.furnace
      box('#8d4734',x-15,y,30,70,7,dark,4)
      box('#db8142',x-10,y,10,64,3)
      for(let i=0;i<3;i++)box(i%2?'#f1a054':'#3d4a54',x-19,y+i*19,38,8,2)
      for(let p=0;p<4;p++){
        const v=(s.time*(active?.86:.37)+p/4+j*.2)%1
        c.save();c.globalAlpha=(1-v)*(active?.75:.41)
        oval(ivory,x+12*sin(v*4-j)+v*25,y-4-v*73,7+v*14)
        c.restore()
      }
    }
    box('#245665',342,212,154,97,17,navy,5)
    box('#ed9743',334,201,164,27,10,dark,4)
    box('#ffd879',340,206,149,7,4)
    box('#132739',353,235,99,68,15,navy,3)
    box(shade(240,54,active?'#dc3a1f':'#673039',active?'#ffba3d':'#d05321'),361,242,83,50,12)
    if(active){
      bloom(400,266,68,'#ffbb416b')
      for(let i=0;i<3;i++)icon('heat',379+i*23,271, .55+.25*sin(s.time*9+i))
    }
    for(let i=0;i<3;i++)line('#5a383a',5,382+21*i,244,382+21*i,292)
    gear(478,260,40,t*tau/6)
    if(s.furnace||s.warehouse)gear(506,294,22,-t*tau/4)
    if(s.furnace>1||s.warehouse>1)gear(459,308,16,t*tau/3)
    if(s.double||s.warehouse>=3){
      box('#259079',340,163,113,41,9,navy,4)
      for(let j=0;j<3;j++)box('#adf4d5',351+j*34,171,23,24,5,iron,3)
      icon('crystal',380,183,.6);icon('crystal',408,183,.6)
    }
    if(s.burst>0)for(let i=0;i<14;i++){
      const h=(s.time*96+12*i)%113
      star(354+144*rnd(510+i),264-h,5+2*sin(i*6+s.time),honey)
    }
    for(let i=0;i<s.ore;i++)icon('ore',333+i%4*19,307-floor(i/4)*15,.46,i*.43)
  }
  function mill(x,y){
    group(x,y,.91,0,()=>{
      shape(navy,-22,0,-13,-92,13,-92,28,0)
      shape('#ffe2a5',-18,-1,-10,-88,10,-88,23,-1)
      shape('#d88741',5,-88,10,-88,23,-1,15,-1)
      box(iron,-5,-26,13,26,4)
      shape('#dd5635',-29,-76,0,-112,29,-76)
      for(let j=0;j<4;j++)group(0,-76,1,(s.passive+s.rent)*1.8+j*PI/2,()=>{
        line(navy,5,0,0,0,-61)
        box(ivory,0,-61,15,42,2,'#76523b',2)
        for(let i=0;i<3;i++)line('#efab5f',2,1,-30-i*10,14,-30-i*10)
      })
      oval('#ee9e37',0,-76,9,9,dark,3)
      if(s.lastCoin<.95)icon('coin',-27,-50-44*s.lastCoin,.73)
    })
  }
  function home(x,y,k,j){
    const age=j===s.score-1?s.lastBuild:8
    const lift=age<.5?sin(PI*age/.5):0
    const roof=[metro?'#fc5287':'#e35132','#31a79b','#ee9e36','#4183c5'][j%4]
    group(x,y,k*(.96+lift*.12),0,()=>{
      oval('#23334455',3,-1,45,11)
      const h=j===6?74:45
      box('#ffebbe',-26,-h,52,h,4,dark,3)
      shape('#b67446',26,-h,39,-h-9,39,-9,26,0)
      shape(dark,-38,-h+2,0,-h-32,39,-h+2)
      shape(roof,-38,-h-2,0,-h-37,39,-h-2)
      shape('#b75839',0,-h-37,16,-h-42,48,-h-11,39,-h-2)
      line(ice?'#fff':'#ffdfa1',4,-34,-h-4,0,-h-35,34,-h-4)
      box('#814c32',-6,-23,14,23,4)
      for(const d of [-1,1])box('#fff689',d*16-5,-h+12,10,13,2,navy,2)
      if(j===6)flag(9,-h-36,.71,'#fd3b47')
      if(lift)for(let a=0;a<9;a++)star(56*cos(a*tau/9),-40+48*sin(a*tau/9),10*lift)
    })
  }
  function village(){
    for(const [x,y,k] of [[673,280,.66],[724,259,.61],[907,277,.9],[878,284,.48]])tree(x,y,k)
    mill(810,287)
    if(s.score<3){
      crate(724,283,.83);crate(759,282,.86);crate(739,259,.72)
      flag(700,278,1,metro?'#f067a4':'#ff704c')
    }
    const sites=[[692,307,.82],[869,303,.84],[756,268,.79],[745,319,.83],[904,322,.62],[847,328,.7],[796,333,.88]]
    sites.slice(0,s.score).map(([x,y,k],j)=>({x,y,k,j})).sort((a,b)=>a.y-b.y).forEach(p=>home(p.x,p.y,p.k,p.j))
    for(let j=0;j<s.crystals;j++)icon('crystal',662+j*21,321,.52,.1*sin(s.time+j))
    if(!reason(3)){
      const pulse=sin(s.time*4)
      star(689,210+6*pulse,19,honey)
      star(714,202-8*pulse,10)
    }
  }
  function lineway(left,right,y){
    const m=(left+right)/2
    for(const x of [left,right]){
      line(navy,8,x,y-2,x,y+54)
      line('#de8a50',3,x-1,y,x-1,y+51)
      oval('#ffe192',x,y,9,9,navy,3)
    }
    curve(navy,5,left,y,m,y+25,right,y)
    curve('#e9b574',2,left,y+4,m,y+29,right,y+4)
  }
  function shipment(a){
    const ore=a.type==='ore',p=a.progress
    const x=(ore?218:523)+p*(ore?102:123),y=(ore?239:242)+50*p*(1-p)
    group(x,y,1,.09*sin(PI*2*p),()=>{
      oval(navy,0,0,6);line(navy,4,0,3,0,16,-16,31,16,31,0,16)
      box(iron,-20,27,40,21,6,navy,3)
      box('#dda15a',-21,29,42,6,2)
      if(a.units===2){icon('crystal',-10,22,.55);icon('crystal',10,22,.55)}
      else icon(a.type,0,22,.75)
    })
  }
  function meter(x,y,frac,kind){
    const live=kind===0?s.ore+transit('ore')<rawLimit:s.ore>=2&&s.crystals+transit('crystal')<capacity()
    const boosted=kind===0?s.power===1:s.power===-1
    box(navy,x-61,y,122,17,9,boosted?honey:ivory,2)
    box(live?(kind?'#ff83c3':'#59f3fc'):'#799497',x-57,y+4,max(5,114*frac),9,5)
    if(boosted)text('+',x+79,y+10,37,honey)
  }
  function islands(){
    rock(132,302,128,86)
    rock(423,310,135,82)
    rock(789,303,165,91)
    lineway(218,320,239);lineway(523,646,242)
    mine();furnace();village()
    for(const a of s.cargo)shipment(a)
    meter(135,329,s.extraction,0);meter(427,336,s.smelt,1)
    if(s.lastOre<.25)star(332,299,15*(1-s.lastOre*4))
    if(s.lastCrystal<.36)star(652,311,21*(1-s.lastCrystal/.36))
    if(s.age<.73&&s.event&&!s.error&&s.event!=='power'){
      const x= s.event==='build'?788:s.event==='sell'?698:s.event==='quarry'||s.event==='charge'?163:427
      const msg=s.event==='charge'?s.charge+'/5':s.event==='burst'?'×'+s.boost:
        s.event==='build'?'新楼':s.event==='sell'?'+'+s.amount:'升级'
      group(x,208-31*s.age,1,0,()=>{
        c.globalAlpha=min(1,(.73-s.age)*5)
        box('#105852',-51,-22,102,46,18,ivory,3);text(msg,0,1,30,ivory)
      })
    }
  }
  function actionTile(i){
    const selected=s.selected===i,enabled=!reason(i),x=132+i*232,y=selected?464:470
    const complete=i===2?factory&&s.double||pulse&&s.warehouse===3:
      !pulse&&(i===0&&s.quarry===2||i===1&&s.furnace===2)
    const col=selected?navy:enabled?'#143d49':'#624933'
    const bg=selected?'#ffcf53':enabled?'#ffefca':'#ddc6a4'
    box('#71442f',x-111,y-50,222,110,18,dark,4)
    box(bg,x-111,y-54,222,106,17,selected?ivory:dark,selected?4:3)
    box('#ffffff62',x-102,y-48,204,6,3)
    if(selected)shape(bg,x-18,y-53,x,y-67,x+18,y-53)
    text(actions[i],x,y-21,35,col)
    if(i===3){
      const n=buildCrystals()
      if(market){
        icon('crystal',x-70,y+22,.79);text(n,x-34,y+21,35,col)
        icon('coin',x+23,y+23,.77);text(buildCash(),x+64,y+21,35,col)
      }else{
        icon('crystal',x-41,y+22,.8);text('×'+n,x+23,y+21,35,col)
      }
      if(enabled){
        oval('#146b55',x+78,y-18,18,18,ivory,2)
        line(ivory,4,x+69,y-18,x+75,y-12,x+87,y-25)
      }
    }else if(complete)text(i===2&&factory?'已开启':'已升满',x,y+21,30,col)
    else if(pulse&&i===0){
      icon('spark',x-49,y+20,.75)
      text(s.charge+'/5',x+21,y+20,34,col)
      if(s.chainLeft>0)box('#ef5729',x-89,y+41,178*s.chainLeft/1.05,6,3)
    }else if(pulse&&i===1){
      text(s.burst>0?'×'+s.boost+' '+ceil(s.burst)+'秒':'×'+multiple(),x,y+21,34,col)
    }else if(pulse&&i===2){
      icon('heat',x-64,y+21,.76);text('1',x-33,y+22,33,col)
      icon('coin',x+21,y+21,.76);text(unitPrice(i),x+60,y+22,34,col)
    }else{
      icon('coin',x-42,y+21,.79)
      const price=i===2?market?'+'+quote():'−'+millPrice:'−'+unitPrice(i)
      text(price,x+21,y+21,35,col)
    }
  }
  function panel(){
    const stats=[['clock',ceil(s.remaining)+'秒'],['coin',s.coins],['ore',s.ore+'/'+rawLimit],['crystal',s.crystals+'/'+capacity()]]
    for(let i=0;i<4;i++){
      const x=132+232*i
      const elapsed=[5,s.lastCoin,s.lastOre,s.lastCrystal][i]
      const t=elapsed<.43?sin(PI*elapsed/.43):0
      box('#112d41ef',x-103,92,206,61,24,t||i===3&&!reason(3)?honey:'#d7f1ed',2.5)
      icon(stats[i][0],x-64,122,1+.16*t)
      text(stats[i][1],x+23,122,38,i===0&&s.remaining<11?'#ff9480':i===1?'#ffdd73':ivory,128)
    }
    if(pulse){
      box(navy,533,345,99,46,21,s.heat?ivory:'#ff9874',2)
      icon('heat',559,367,.8);text(s.heat,600,368,32,ivory)
    }
    box(shade(407,133,'#954e31','#733f2e'),0,414,960,126)
    box('#fdcc79',0,413,960,8)
    for(let i=0;i<4;i++)actionTile(i)
    const cursor=132+232*s.x
    box(s.pending?ivory:'#ffdb6c',cursor-47,525,94,8,4)
  }
  function draw(ctx){
    c=ctx;c.save()
    try{
      c.beginPath();c.rect(0,0,960,540);c.clip()
      c.lineJoin='round';c.lineCap='round'
      panorama()
      islands()
      panel()
    }finally{c.restore();c=null}
  }
  return {step,draw,snapshot,reset}
}
