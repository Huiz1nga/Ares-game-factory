// 星灯渡。每个实例拥有自己的牌组、弃牌堆和洗牌序列。
export function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='deck'||!['ink','dusk','neon','alpine'].includes(world)||
    !['flow','snap','weight'].includes(feel)||!['pulse','switch','sweep'].includes(pattern)||
    !['easy','normal','hard'].includes(difficulty)||![3,5,7].includes(target)||
    !Number.isInteger(seed)||seed<1||seed>9999)throw new TypeError('牌组配置有误')
  const {PI,min,max,sin,cos,floor,ceil}=Math, tau=2*PI
  const combo=pattern==='pulse',forge=pattern==='switch',cycle=pattern==='sweep'
  const [travel,initialDelay,repeat]=({flow:[9,23,14],snap:[4,14,8],weight:[16,31,21]})[feel]
  const [initialEnergy,baseLight,seconds]=({
    easy:[3,5,28+15*target],normal:[2,6,18+11*target],hard:[1,7,12+8*target]
  })[difficulty]
  const cap=5
  // 牌名、花色、消耗、回能、灯光。前六张是本局的起始牌。
  const types=[
    ['苔鹿',0,0,2,0],['露芽',0,0,1,1],
    ['潮鲸',1,1,0,2],['月贝',1,0,0,1],
    ['日隼',2,2,0,3],['星焰',2,3,0,5],
    ['森冠',0,0,3,1],['白鲲',1,1,0,4],['金羽',2,2,0,6]
  ].map(([name,suit,cost,gain,light],kind)=>({kind,name,suit,cost,gain,light,rare:kind>=6}))
  function hash(n){
    let x=seed+Math.imul(n+1,0x9e3779b9)
    x=Math.imul(x^(x>>>16),0x7feb352d)
    x=Math.imul(x^(x>>>15),0x846ca68b)
    return (x^(x>>>16))>>>0
  }
  function shuffled(list,salt){
    for(let i=list.length-1;i>0;i--){
      const j=hash(i+salt)%(i+1),temp=list[j]
      list[j]=list[i];list[i]=temp
    }
    return list
  }
  let s
  function fresh(kind){return {...types[kind],id:++s.uid}}
  function reset(){
    s={status:'playing',time:0,remaining:seconds,phase:'play',selected:1,score:0,light:0,
      energy:initialEnergy,chain:0,chains:0,refunds:0,bursts:0,bonus:0,generated:0,
      uid:0,hand:[],pile:[],discard:[],offers:[],recycle:false,add:false,
      resting:-1,denied:0,
      plays:0,spent:0,recovered:0,shuffles:0,additions:0,swaps:0,
      event:'',serial:0,age:10,last:null,overflow:0,arrow:0,held:0,
      down:false,up:false,action:false,move:0,pending:false,loc:1,start:1}
    const originals=types.slice(0,6).map(v=>fresh(v.kind))
    s.hand=shuffled([originals[0],originals[2],originals[4]],10)
    s.pile=shuffled([originals[1],originals[3],originals[5]],20)
    s.selected=s.loc=s.start=s.hand.findIndex(card=>card.suit===0)
  }
  reset()
  const need=()=>baseLight+(difficulty==='easy'?0:hash(300+min(s.score,target-1))%2)
  function drawOne(){
    if(!s.pile.length){
      s.pile=shuffled(s.discard,50+ ++s.shuffles*17)
      s.discard=[]
    }
    return s.pile.shift()
  }
  function projection(card,force=s.recycle){
    const {suit,cost,gain,light}=card
    if(force||cost>s.energy){
      return {recycle:true,cost:0,gain:min(1,cap-s.energy),light:0,bonus:0,chain:0,refund:0}
    }
    let chain=0,bonus=0,refund=0
    if(combo){
      if(suit===0)chain=1
      if(suit===1&&s.chain===1){chain=2;bonus=1}
      if(suit===2&&s.chain===2){chain=3;bonus=3}
    }
    if(cycle&&cost>0){
      if(s.energy===cap)bonus=3
      if(s.energy===cost)refund=2
    }
    return {recycle:false,cost,gain:min(gain,cap-s.energy+cost),light:light+bonus,bonus,chain,refund}
  }
  function offerList(){
    const deck=[...s.hand,...s.pile,...s.discard]
    const options=[6,7,8].map(kind=>{
      const card=types[kind]
      const old=deck.find(v=>v.kind===card.suit*2)||deck.find(v=>v.kind===card.suit*2+1)
      return {...card,replace:old?{id:old.id,name:old.name}:null}
    })
    return shuffled(options,410+s.score*7)
  }
  function record(event,card,details){
    s.event=event;s.age=0;s.serial++
    s.last={event,id:card.id,kind:card.kind,name:card.name,slot:s.selected,...details}
  }
  function choose(){
    const pick=s.offers[s.selected],newCard=fresh(pick.kind)
    const remove=s.add?null:pick.replace
    const slot=remove?s.hand.findIndex(card=>card.id===remove.id):-1
    // 换走手中的卡就原位入手。其余情况让新牌立即上手，被挤出的牌放回抽牌堆底。
    if(slot<0){
      if(remove){
        s.pile=s.pile.filter(card=>card.id!==remove.id)
        s.discard=s.discard.filter(card=>card.id!==remove.id)
      }
      s.pile.push(s.hand[s.selected])
      s.hand[s.selected]=newCard
    }else{
      s.selected=slot;s.hand[slot]=newCard
    }
    if(remove)s.swaps++
    else s.additions++
    s.start=s.loc=s.selected
    s.offers=[];s.add=false;s.phase='play';s.resting=-1
    record(remove?'swap':'add',newCard,{removedId:remove?.id??null,removed:remove?.name??null})
  }
  function use(){
    if(s.phase==='draft'){choose();return}
    const i=s.selected
    // 补入的牌先留在这一格明示。只有消耗另一张手牌，才会使上次补入的牌可用。
    if(s.resting===i){s.denied++;return}
    const card=s.hand[i],p=projection(card)
    s.energy+=p.gain+p.refund-p.cost
    s.spent+=p.cost;s.recovered+=p.gain+p.refund
    s.light+=p.light;s.generated+=p.light;s.bonus+=p.bonus
    if(p.chain===3)s.chains++
    if(p.refund)s.refunds++
    if(cycle&&p.bonus)s.bursts++
    s.chain=p.chain===3?0:p.chain
    s.plays++;s.recycle=false
    const goal=need()
    const lit=s.light>=goal
    if(lit){
      s.light-=goal;s.score++
      // 一张牌最多点亮一盏，溢出部分最多储存到下一盏还差一点。
      const excess=max(0,s.light-need()+1)
      s.overflow+=excess;s.light-=excess
    }
    // 抽牌先于弃置，保证刚打出的牌不会在同一手回到原位。
    s.hand[i]=drawOne()
    s.resting=difficulty==='easy'?-1:i
    s.discard.push(card)
    record(p.recycle?'recycle':lit?'lit':'play',card,{...p,goal,lit,drawn:s.hand[i].id})
    if(s.score>=target){s.status='won';return}
    if(lit&&(forge||s.score%2===0)){
      s.phase='draft';s.resting=-1;s.offers=offerList()
    }
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.time+=dt;s.age+=dt;s.remaining=max(0,seconds-s.time)
    if(s.remaining<1e-8){
      s.remaining=0;s.status='lost';s.pending=false;s.event='closed';s.serial++;s.age=0
      s.last={event:'closed'};return
    }
    const dx=Number(!!input.right)-Number(!!input.left)
    if(dx!==s.arrow){s.held=0;s.arrow=dx}
    if(dx){
      const n=s.held++
      if(n===0||n>=initialDelay&&(n-initialDelay)%repeat===0){
        s.start=s.loc;s.selected=(s.selected+dx+3)%3;s.move=travel;s.pending=false
      }
    }
    if(!!input.up!==!!input.down&&((input.down&&!s.down)||(input.up&&!s.up))){
      if(s.phase==='draft')s.add=!!input.down
      else s.recycle=!!input.down
    }
    s.up=!!input.up;s.down=!!input.down
    if(s.move>0){
      s.move--
      const t=1-s.move/travel
      const ease=feel==='weight'?t*t*(3-2*t):1-(1-t)**2
      s.loc=s.start+(s.selected-s.start)*ease
    }
    if(input.action&&!s.action)s.pending=true
    s.action=!!input.action
    if(!s.move&&s.pending){s.pending=false;use()}
  }
  function hint(){
    if(s.status==='won')return '星灯全亮了'
    if(s.status==='lost')return '天亮了，还差'+(target-s.score)+'盏'
    if(s.phase==='draft'){
      const old=s.offers[s.selected].replace
      if(!old)return '同色已升级，确认加牌'
      return s.add?'确认加牌，↑改为替换':'确认换走'+old.name+'，↓改为加牌'
    }
    if(s.resting===s.selected){
      if(s.last?.refund&&s.age<1.1)return '已返2能量，左右换牌'
      if(s.event==='lit'&&s.age<1.1)return '已点亮，左右换牌'
      return '左右换牌，另出一张后解锁'
    }
    const card=s.hand[s.selected],p=projection(card)
    if(s.recycle)return '确认回收换能，↑恢复出牌'
    if(s.age<.85&&s.last?.slot===s.selected&&s.last.refund)return '刚好用完，已返还2能量'
    if(p.recycle)return '能量不足，确认回收换能'
    if(!s.plays)return '左右选牌，确认出牌点灯'
    if(s.age<1&&s.last?.slot===s.selected){
      if(s.event==='swap')return s.last.name+'已替换'+s.last.removed
      if(s.event==='add')return s.last.name+'已加入牌组'
      if(s.event==='lit')return '点亮一盏，余光留给下一盏'
    }
    if(p.bonus)return '灯光已含'+p.bonus+'点奖励'
    if(p.refund)return '用尽能量，返还2点'
    if(combo&&s.chain)return s.chain===1?'接蓝牌多得1灯光':'接红牌多得3灯光'
    if(cycle&&s.energy===cap)return '能量已满，耗能牌多3灯光'
    return '左上是耗能，↓可回收换能'
  }
  function snapshot(){
    const {status,phase,time,score,remaining,energy,light,generated,selected,move,pending,
      chain,chains,bonus,refunds,bursts,serial,age,plays,spent,recovered,shuffles,swaps,additions,event}=s
    const hand=s.hand.map((card,i)=>({...card,playable:i!==s.resting,
      preview:i===s.resting?{cost:0,gain:0,light:0,bonus:0,refund:0,chain:0,recycle:false,blocked:true}:projection(card)}))
    const offers=s.offers.map(card=>({...card,replace:card.replace&&{...card.replace}}))
    return {status,score,target,hint:hint(),phase,pattern,world,feel,difficulty,seed,time,remaining,seconds,
      energy,cap,initialEnergy,light,need:need(),overflow:s.overflow,generated,spent,recovered,chain,chains,bonus,refunds,bursts,
      selected,move,pending,travel,repeat,initialDelay,plays,serial,event,age,last:s.last&&{...s.last},
      recycle:s.recycle,add:s.add,resting:s.resting,denied:s.denied,hand,offers,shuffles,swaps,additions,
      deckSize:s.hand.length+s.pile.length+s.discard.length,
      drawPile:s.pile.map(c=>({...c})),discard:s.discard.map(c=>({...c}))}
  }

  let c,back
  const ice=world==='alpine',hot=world==='dusk',city=world==='neon'
  const paper='#fff5cf',dark='#0d1830',gold='#ffce67'
  const X=i=>199+i*281
  const palettes=[
    ['#083c3d','#147558','#56dfa4','#bcff9e','#efef92'],
    ['#102964','#2951bb','#52ceff','#a4f4ff','#d0d9ff'],
    ['#711c42','#be304b','#ff773c','#ffb563','#ffef9e']
  ]
  function tint(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  function fill(f,b,w=2){
    if(f){c.fillStyle=f;c.fill()}
    if(b){c.lineWidth=w;c.strokeStyle=b;c.stroke()}
  }
  function box(f,x,y,w,h,r=0,b,z){
    if(!r&&!b){c.fillStyle=f;c.fillRect(x,y,w,h);return}
    c.beginPath();c.roundRect(x,y,w,h,r);fill(f,b,z)
  }
  function dot(f,x,y,r,h=r,b,w){
    c.beginPath();c.ellipse(x,y,r,h,0,0,tau);fill(f,b,w)
  }
  function path(...p){
    c.beginPath();c.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  }
  function poly(f,...p){path(...p);c.closePath();fill(f)}
  function line(f,w,...p){path(...p);fill(null,f,w)}
  function arc(f,w,x,y,r,a,b){c.beginPath();c.arc(x,y,r,a,b);fill(null,f,w)}
  function curve(f,w,a,b,x,y,u,v){
    c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(x,y,u,v);fill(null,f,w)
  }
  function group(x,y,k,r,fn){
    c.save();c.translate(x,y);c.scale(k,k);c.rotate(r);fn();c.restore()
  }
  function label(value,x,y,size,f=paper,width=245){
    c.font='bold '+size+'px "Microsoft YaHei UI","PingFang SC",system-ui,sans-serif'
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=f
    c.fillText(String(value),x,y,width)
  }
  function twinkle(x,y,r,f=paper){
    poly(f,x,y-r,x+r*.22,y-r*.23,x+r*.82,y,x+r*.22,y+r*.23,x,y+r,x-r*.22,y+r*.23,x-r*.82,y,x-r*.22,y-r*.23)
  }
  function gem(x,y,k,f){
    poly(f,x-k,y,x,y-k*1.38,x+k,y,x,y+k*1.38)
    poly('#ffffff80',x-k,y,x,y-k*1.38,x,y)
    poly('#32093444',x+k,y,x,y+k*1.38,x,y)
  }
  function glow(x,y,r,f){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,f);g.addColorStop(1,f.slice(0,7)+'00');dot(g,x,y,r)
  }
  function bolt(x,y,k=1){
    group(x,y,k,0,()=>{
      poly('#70daff',-2,-19,13,-19,4,-3,14,-3,-8,21,-3,4,-13,4)
      poly('#e5fbff',-1,-19,6,-19,-2,-1,10,-1,-7,17,-2,3,-10,3)
    })
  }
  function lantern(x,y,k){
    group(x,y,k,0,()=>{
      line(gold,3,0,-26,0,25)
      poly('#fea630',-16,-10,0,-22,16,-10,16,10,0,22,-16,10)
      poly('#fff1ad',0,-17,11,-8,11,9,0,17,-11,9,-11,-8)
      twinkle(0,0,11,'#ff9125')
      line('#f37323',3,-11,-17,11,-17);line('#f37323',3,-11,17,11,17)
    })
  }
  function fir(x,y,k,col){
    group(x,y,k,0,()=>{
      box(col,-4,-64,8,64)
      for(let i=0;i<3;i++){
        const a=37-i*7,b=-12-24*i
        poly(col,-a,b,0,b-56,a,b)
        poly('#c3e5ffba',-a*.75,b-13,0,b-56,a*.65,b-18,4,b-29,-6,b-21,-7,b-31)
      }
    })
  }
  const rnd=i=>(hash(5200+i)%10000)/10000
  function worldArt(){
    const sky=ice?['#182454','#4f7bb9','#deebec','#3b5482']:
      hot?['#542759','#e76b54','#ffcd72','#923d48']:
      city?['#171343','#60229b','#fc55a2','#381255']:['#194660','#578786','#ebebca','#1c5256']
    box(tint(0,330,...sky),0,0,960,540)
    const sx=city?736:hot?656:ice?358:243,sy=96
    glow(sx,sy,180,hot?'#ffe27bd3':'#f4eff875')
    dot(hot?'#fff5c2':city?'#fda0c3':ice?'#eef9ff':'#ffd9a4',sx,sy,52)
    dot(null,sx,sy,64,64,'#ffecaf88',1.8)
    if(ice){
      for(let j=0;j<3;j++){
        c.beginPath();c.moveTo(-10,j*24)
        c.bezierCurveTo(295,146,639,-127,971,76+20*j)
        c.lineTo(970,113+26*j)
        c.bezierCurveTo(632,-61,333,181,-10,13+j*37)
        fill(j%2?'#4aead946':'#9effbc28')
      }
      for(let i=0;i<10;i++){
        const x=i*118-64,y=56+100*rnd(i+8)
        poly('#335287',x-141,282,x,y,x+142,282)
        poly('#6e91c7',x,y,x+142,282,x+8,248,x+21,210)
        poly('#d9effb',x-76,y+(282-y)*.54,x,y,x+70,y+(282-y)*.5,x+13,y+52,x+19,y+82,x-13,y+35,x-26,y+79,x-34,y+65)
      }
      for(let i=0;i<45;i++)fir(i*23,301+rnd(i+52)*22,.6+rnd(i+117)*.93,'#152e53')
    }else if(hot){
      for(let i=0;i<7;i++){
        const x=i*177,y=93+68*rnd(i+113)
        poly('#b3494d',x-81,310,x-3,y,x+147,310)
        poly('#ffab54',x-81,310,x-3,y,x+12,310)
        poly('#ffe78e',x-10,y+22,x-3,y,x+16,y+22)
      }
      for(let i=0;i<7;i++)dot(i%2?'#ffb15a':'#e47643',i*179,287,215,60+51*rnd(i+29))
      for(const x of [55,921]){
        box('#742f3e',x-16,115,32,214)
        box('#9a4c44',x-16,115,11,214)
        for(let i=0;i<4;i++)box(i%2?'#ffc965':'#733440',x-21,109+i*9,42,10,3)
        poly('#853b41',x-20,108,x,64,x+20,108)
        gem(x,94,6,gold)
      }
    }else if(city){
      for(let i=0;i<6;i++)box('#8d41ae',sx-51,sy+4+8*i,102,2+i*.7)
      for(let i=0;i<23;i++){
        const x=i*46-12,y=47+floor(rnd(191+i)*146),w=32+rnd(i+85)*31
        const edge=i%3?'#23f9ec':'#ff84dd'
        box('#281e59',x,y,w,340)
        line(edge,2,x,y,x+w,y,x+w,y+119)
        box('#c047e8',x+8,y-19,3,19)
        for(let j=0;j<14;j++)if(rnd(i*28+j)>.32)box(edge,x+6,y+9+j*14,w*.58,3)
      }
      for(const edge of ['#f96de9','#79f8ff']){
        const r=edge==='#f96de9'?459:449
        arc(edge,4,480,414,r,PI,tau)
      }
    }else{
      for(let j=0;j<3;j++)for(let i=0;i<10;i++){
        const x=121*i-130+48*j,y=55+47*j+72*rnd(32*j+i)
        c.beginPath();c.moveTo(x-128,310)
        c.bezierCurveTo(x-29,211,x-77,y+12,x-6,y)
        c.bezierCurveTo(x+48,y-10,x+26,207,x+113,310)
        fill(tint(y,142,['#316169','#244a52','#153947'][j],'#bed5c1'))
      }
      const x=824
      line(dark,5,x,47,x,118)
      for(let i=0;i<4;i++){
        const w=29+i*9,y=75+29*i
        box('#103447',x-w*.62,y,w*1.24,32)
        poly('#103447',x-w,y-5,x-14,y-4,x,y-19,x+12,y-4,x+w,y-5,x+w-7,y+6,x-w+8,y+6)
        box('#ffcb82',x-4,y+7,8,11,1)
      }
      for(let i=0;i<11;i++){
        const x=72+i*38,y=46+35*sin(i*.37)
        curve('#0a3844',2.4,x-12,y-7,x-2,y-9,x,y)
        curve('#0a3844',2.4,x,y,x+5,y-10,x+13,y-6)
      }
    }
    box(tint(155,195,'#11122e00','#1416329e','#0c1027ee'),0,155,960,385)
    for(let i=0;i<81;i++)twinkle(rnd(620+i)*960,rnd(860+i)*139,1+2*rnd(440+i),'#ffe688ac')
    dot('#090f2688',480,462,761,169,'#e7be7259',3)
    for(let i=0;i<5;i++)dot(null,480,462,705-i*51,153-i*7,'#f9d78a27',2)
    for(let i=0;i<42;i++)line('#eccd8a24',1,480,462,480+690*cos(i*tau/42),462+152*sin(i*tau/42))
  }
  function background(){
    if(!back&&typeof OffscreenCanvas==='function'){
      const off=new OffscreenCanvas(960,540),ctx=off.getContext('2d')
      if(ctx){
        const main=c;c=ctx;c.lineCap='round';c.lineJoin='round'
        try{worldArt();back=off}finally{c=main}
      }
    }
    if(back)c.drawImage(back,0,0)
    else worldArt()
    for(let i=0;i<26;i++){
      const x=rnd(i+711)*960+12*sin(s.time*.74+i),y=(rnd(i+912)*530+s.time*(ice?17:-11)+5290)%529
      if(ice)dot('#efffffad',x,y,1.2+(i%3))
      else if(hot&&i%4===1)lantern(x,y,.34)
      else if(city)line('#77eaff8c',1.6,x,y,x+10,y-7)
      else twinkle(x,y,2+2*sin(s.time*2.4+i),'#fff7c4')
    }
  }
  // 六幅主图与三张进阶牌共用切面、星光和金箔边线。
  function deer(rare){
    const fur=rare?'#fff4cb':'#fbbb65'
    for(const side of [-1,1]){
      c.save();c.scale(side,1)
      line('#583324',9,14,-12,42,-39,55,-74)
      line('#ffe59e',5,14,-12,42,-39,55,-74)
      line('#ffedb2',5,43,-41,33,-62,33,-82)
      line('#ffedb2',5,48,-52,69,-56,82,-70)
      line('#ffedb2',4,34,-65,19,-74)
      for(const [x,y] of [[33,-82],[56,-76],[82,-70],[19,-74]])twinkle(x,y,rare?9:6)
      poly(fur,23,-14,66,-29,59,-5,31,9)
      poly('#b67550',29,-10,57,-21,48,-4,35,3)
      c.restore()
    }
    poly('#995642',-17,17,-48,76,46,76,18,15)
    poly(fur,0,11,-34,67,29,72,19,20)
    poly(fur,-35,-17,-7,-33,12,-31,36,-12,30,22,8,49,-9,49,-33,19)
    poly('#fff0cb',0,6,15,-11,34,-11,29,21,8,50,-7,50,-28,26,-35,-12,-16,-10)
    poly('#c88048',-17,-16,13,-17,0,15)
    for(const side of [-1,1]){
      dot(dark,side*19,7,4.8,7)
      dot('#fff',side*19-1,5,1.5)
      dot('#f79768',side*23,18,6,3)
    }
    poly('#402b32',-9,31,0,25,9,31,0,37)
    gem(0,-23,10,rare?'#38fff2':'#1b936a')
    if(rare)poly(gold,-29,-43,-23,-68,-11,-55,0,-79,12,-55,24,-68,29,-43)
  }
  function sprout(){
    const sway=3*sin(s.time*1.8)
    for(const [x,y,k,r] of [[-14,2,1,-.74],[9,-14,1.12,.8],[6,14,.62,1.1]]){
      group(x,y,k,r+sway*.019,()=>{
        poly('#dfff92',0,0,-28,-28,-21,-64,0,-84,25,-58,29,-30)
        poly('#51c889',0,0,-26,-30,-18,-61,0,-84)
        poly('#8edd54',0,0,5,-58,21,-36)
        line(paper,3,0,0,0,-63)
        line(paper,2,-16,-48,0,-31,17,-51)
      })
    }
    curve('#fbffd9',6,-8,48,-14,4,13,-35)
    poly('#bd7035',-51,33,50,33,28,73,-26,73)
    box('#ffcb61',-57,20,114,20,8,'#873e25',3)
    gem(0,34,12,'#3eeec7')
    twinkle(-58,-45,12);twinkle(50,-69,9)
  }
  function whale(rare){
    const body=rare?'#e2fbff':'#7edbf7'
    group(-2,0,1,-.14,()=>{
      poly(body,28,2,62,2,85,-34,95,-32,77,12,48,24)
      poly(body,82,-29,58,-34,49,-61,72,-55,86,-43,108,-66,103,-42,90,-29)
      c.beginPath();c.moveTo(-95,-8)
      c.bezierCurveTo(-99,-61,-9,-65,30,-24)
      c.quadraticCurveTo(49,-5,78,-5)
      c.bezierCurveTo(60,44,-42,68,-86,25)
      c.quadraticCurveTo(-98,11,-95,-8)
      fill(body,dark,3)
      c.beginPath();c.moveTo(-95,0)
      c.quadraticCurveTo(-22,35,61,8);c.quadraticCurveTo(31,48,-39,46)
      c.quadraticCurveTo(-89,40,-95,0);fill('#fffae3')
      for(let i=0;i<5;i++)curve('#80bcd2',1.6,-79+i*10,10+i*2,-78+i*12,24+i*3,-67+i*13,32+i*3)
      dot('#102248',-55,-11,6.5);dot('#fff',-57,-14,2.3)
      dot('#f8adb9',-52,1,8,4)
      poly(rare?'#ffce79':'#3982d4',-17,1,9,-3,44,42,10,33)
      poly(rare?'#fff8d5':'#64befd',-17,1,17,28,44,42,10,33)
      for(let i=0;i<5;i++)twinkle(-31+i*14,-22+1.2*i*i,6-i*.54,rare?'#598fe8':'#e4ffff')
      for(let i=0;i<4;i++)dot(null,-66+i*19,-61-8*sin(s.time+i*2),3+i%2*3,3+i%2*3,'#caffff',2)
      if(rare)gem(-12,-46,16,gold)
    })
  }
  function shell(){
    for(let i=-3;i<=3;i++){
      group(0,38,1,i*.34,()=>{
        dot(i%2?'#9bbeff':'#a9f3ff',0,-54,21,52,'#214d9c',2)
        poly('#4074c3',-14,-71,0,-16,8,-72,0,-36)
      })
    }
    dot('#38578f',0,39,81,26,paper,4)
    dot('#c984d8',0,9,32,32,'#f8f0ff',3)
    dot('#ebebff',-3,2,29);dot('#fff',-11,-10,12)
    twinkle(-24,-21,15)
    for(let i=-3;i<=3;i++)gem(i*18,63-1.4*i*i,6,gold)
  }
  function bird(rare){
    const plume=rare?'#fff0a1':'#ffb138'
    for(const side of [-1,1]){
      c.save();c.scale(side,1)
      const rise=6*sin(s.time*2)
      for(let i=0;i<4;i++){
        const x=104-i*6,y=-79+26*i+rise
        poly(i%2?'#ff6531':plume,4,26,34,-33+i*9,x,y,x-13,y+28,25,32+i*4)
        line('#fff3c9',2,32,3+i*8,x-4,y+5)
      }
      poly('#ff832e',0,18,43,70,8,56)
      c.restore()
    }
    poly('#ec5c2a',-24,0,-18,30,0,70,23,32,25,-13)
    poly(paper,-16,8,13,3,0,44)
    poly(rare?gold:paper,-23,-29,-3,-44,18,-38,32,-17,16,10,-3,16,-25,2)
    poly('#fff8c7',-5,-40,7,-69,5,-39,37,-58,17,-31)
    poly('#ffb93c',-41,-13,-14,-25,-18,-4)
    dot(dark,-9,-21,5);dot('#fff',-10,-23,1.5)
    gem(0,23,10,'#d74d39')
    if(rare){gem(0,-65,12,paper);gem(63,-44,9,paper);gem(-63,-44,9,paper)}
  }
  function spark(){
    for(let i=0;i<4;i++)group(0,-14,1,PI/4+i*PI/2,()=>gem(0,-51,13,'#ffac57'))
    group(0,-14,1,s.time*.28,()=>{
      twinkle(0,0,78,'#ffb632');twinkle(0,0,60,'#fffbd3')
      gem(0,0,20,'#ff693e')
    })
    line(gold,6,-34,31,0,49,34,31)
    line(paper,4,-31,43,0,60,31,43)
    gem(0,60,9,gold)
  }
  function portrait(card){
    const [deep,mid,lite,shine]=palettes[card.suit]
    box(tint(-139,226,deep,mid,deep),-124,-143,248,284)
    const bright=card.rare?gold:shine
    dot(lite+'57',0,-42,89)
    dot(null,0,-42,97,97,bright+'9a',2)
    for(let j=0;j<18;j++){
      const a=j*PI/9-.4
      poly(bright+'33',0,-42,143*cos(a),-42+143*sin(a),132*cos(a+.079),-42+132*sin(a+.079))
    }
    glow(0,-42,92,lite+'a2')
    for(let i=0;i<15;i++){
      const a=i*2.35,r=70+26*rnd(743+i*7)
      twinkle(r*cos(a),-39+sin(a)*r,2.9+2*sin(i+s.time*1.6),paper)
    }
    group(0,-34+2*sin(s.time*1.6+card.kind),1,0,()=>{
      if(card.kind===1)sprout()
      else if(card.kind===3)shell()
      else if(card.kind===5)spark()
      else if(card.suit===0)deer(card.rare)
      else if(card.suit===1)whale(card.rare)
      else bird(card.rare)
    })
    for(const d of [-1,1]){
      c.save();c.scale(d,1)
      for(let i=0;i<5;i++){
        const x=65+i*14,h=i*i*3
        if(!card.suit)poly(i%2?mid:'#389a67',x-18,52,x-29,10-h,x+3,27-h,x+14,10-h,x+20,51)
        else if(card.suit===1)dot(i%2?'#386cc3':'#4d8ae1',x+12,55-h*.36,34,29)
        else poly(i%2?mid:'#fb803b',x-23,53,x-20,28,x-13,34-h,x-3,5-h,x+19,49)
      }
      line('#ffc97aa6',2,48,41,98,10,113,-21)
      c.restore()
    }
    box(tint(9,60,deep+'00',deep),-124,9,248,61)
    box(deep,-124,69,248,90)
  }
  function face(card,index){
    const draft=s.phase==='draft',p=draft?card:projection(card)
    const selected=s.selected===index,intensity=max(0,1-Math.abs(s.loc-index))
    const [deep,mid,lite,shine]=palettes[card.suit]
    const turn=s.last?.slot===index||draft?max(0,1-s.age/.38):0
    const y=332-intensity*17+sin(s.time*1.9+index*1.4)*1.7+15*turn
    const size=1+.039*intensity-.09*turn
    const sleeping=index===s.resting
    const edge=selected?gold:card.rare?'#fee395':shine
    group(X(index),y,size,(index-1)*.041*(1-intensity),()=>{
      if(selected){
        glow(0,4,203,'#ffbe47ce')
        box(gold,-131,-148,262,296,24,dark,3)
      }
      box('#070e22b0',-127,-131,254,286,22)
      box(tint(-141,289,selected?'#fff4a9':edge,selected?'#ffa52b':mid,edge),-126,-143,252,286,21,dark,4)
      box(deep,-119,-136,238,272,16,selected?'#fffae1':paper,2.2)
      c.save();c.beginPath();c.roundRect(-116,-133,232,266,14);c.clip()
      portrait(card)
      c.restore()
      line(edge,2,-90,79,90,79)
      for(const d of [-1,1]){
        line(edge,1.7,d*66,54,d*86,54,d*108,38,d*108,-40)
        gem(d*67,54,5,edge)
        line(edge,2,d*88,127,d*109,108,d*109,86)
        gem(d*108,79,4,edge)
      }
      // 金色选框与上提动画独立于牌色，低能量时仍能辨认原来的牌。
      if(selected){
        line('#fff4c6',4,-50,-142,50,-142)
        poly('#ffdb69',-24,-143,0,-117,24,-143)
        line(dark,4,-9,-139,0,-129,9,-139)
      }
      box('#0c2343',-113,-130,74,49,14,'#86e3ff',2)
      bolt(-94,-106,.82);label(card.cost,-63,-106,34,'#e1fcff')
      if(card.rare&&!p.bonus&&!p.refund){
        dot('#833d25',87,-104,21,21,gold,3)
        twinkle(87,-104,18,gold)
      }else if(!draft&&(p.bonus||p.refund)){
        box('#ffdf83',45,-129,67,45,13,dark,2)
        label('+'+(p.bonus||p.refund),78,-106,29,dark)
      }
      label(card.name,0,55,34,card.rare?'#ffdf81':'#fffae7')
      const energy=p.gain+(p.refund||0)
      if(sleeping){
        box('#0a112c79',-116,-133,232,207,13)
        box('#1c2644',-87,-38,174,54,17,'#9bb7e2',2)
        label('暂时锁定',0,-10,32,'#daeaff')
        box(selected?gold:'#1a2840',-100,82,200,47,11)
        label(selected?'← 换牌 →':'下轮可用',0,105,32,selected?dark:'#adc3dd')
      }else if(selected&&!p.recycle){
        box('#ffdc83',-100,81,200,47,11)
        if(energy&&p.light){
          dot('#195778',-74,104,19);bolt(-74,104,.69)
          label('+'+energy,-36,104,32,dark)
          dot('#773619',20,104,19);lantern(20,104,.61)
          label('+'+p.light,62,104,32,dark)
        }else label(card.gain&&!p.light?(energy?'回能 +'+energy:'能量已满'):'灯光 +'+p.light,0,104,33,dark)
      }else if(p.recycle){
        box('#382544',-101,82,202,46,10)
        label('回收 +'+energy,0,105,34,'#ffdfa9')
      }else if(energy&&p.light){
        bolt(-73,105,.77);label('+'+energy,-36,104,32,'#c1f5ff')
        lantern(20,105,.69);label('+'+p.light,62,104,32,'#ffe090')
      }else if(card.gain&&!p.light)label(energy?'回能 +'+energy:'能量已满',0,104,34,'#baf7ff')
      else label('灯光 +'+p.light,0,104,34,p.bonus?'#ffe574':'#fff2cf')
    })
  }
  function status(){
    const moment=s.age<.65&&s.last?.lit
    const pulse=moment?sin(PI*s.age/.65):0
    const f=s.age<.45?sin(PI*s.age/.45):0
    const edge='#fff0b4a1'
    box('#0b203aee',49,94,248,58,25,edge,2)
    bolt(80,123,1.04+f*.15)
    label('能量',141,123,31,'#a8edff')
    label(s.energy+'/'+cap,235,123,38)
    if(s.phase==='draft'){
      box(tint(94,58,'#fff4c4','#ffcb64'),314,94,343,58,25,dark,3)
      twinkle(351,123,16,'#b25826');twinkle(617,123,16,'#b25826')
      label('选一张升级',486,123,35,dark)
    }else{
      box('#211a36f5',314,94,343,58,25,edge,2)
      lantern(347,123,.85+pulse*.25)
      label('灯光',407,123,31,'#ffe18b')
      label(s.light+'/'+need(),493,123,36)
      for(let j=0;j<need();j++){
        const h=100/need()
        box(j<s.light?'#ffcc49':'#5b5266',545+j*h,113,h-3,20,4)
      }
    }
    box('#151a33eb',679,94,231,58,25,edge,2)
    const timeColor=s.remaining<=11?'#ff9c86':'#fff8d6'
    dot(null,721,123,18,18,timeColor,3)
    line(timeColor,4,721,111,721,124,731,129)
    label(ceil(s.remaining)+' 秒',814,123,35,timeColor,140)
    if(pulse)glow(485,121,100,'#ffdc743b')
  }
  function band(){
    const draft=s.phase==='draft'
    const choice=draft?s.offers[s.selected]:null,card=s.hand[s.selected]
    const p=projection(card)
    const prompt=draft?(s.add||!choice.replace?'加牌入手 · 牌组 +1':'换走'+choice.replace.name+' · 新牌入手'):
      s.resting===s.selected&&combo&&s.chain?(s.chain===1?'接蓝牌 · 已含 +1':'接红牌 · 已含 +3'):
      s.resting===s.selected?'先出另一张 · 再用'+card.name:
      s.recycle||p.recycle?'回收'+card.name+' · 能量 +'+p.gain:
      combo?(s.chain===1?'接蓝牌 · 已含 +1':s.chain===2?'接红牌 · 已含 +3':'绿 → 蓝 → 红 · 连锁'):
      forge?'每亮一盏 · 选牌升级':s.energy===cap?'耗能牌 · 已含 +3':'满能加光 · 用尽返能'
    box('#0b122bdd',0,482,960,58)
    line('#baa885ac',1.6,0,483,960,483)
    for(const side of [-1,1]){
      const x=side<0?41:793
      for(let j=2;j>=0;j--)box('#192844',x+j*4,498-j*2,23,32,4,'#ded3bd',2)
      gem(x+11,514,6,gold)
      label((side<0?'抽 ':'弃 ')+(side<0?s.pile.length:s.discard.length),x+86,512,32,'#e3eaff')
      twinkle(480+side*261,511,9,draft?gold:'#84d6f9')
    }
    label(prompt,480,510,33,draft?'#ffdb78':'#fcf7ef',480)
  }
  function board(){
    status()
    const cards=s.phase==='draft'?s.offers:s.hand
    for(let i=0;i<3;i++)if(i!==s.selected)face(cards[i],i)
    face(cards[s.selected],s.selected)
    if(s.last&&s.last.event!=='closed'&&s.age<.55){
      const u=s.age/.55,from=X(s.last.slot),to=s.last.light?489:173
      c.save();c.globalAlpha=1-u
      for(let j=0;j<12;j++){
        const a=j*2.4+u*2,spread=sin(u*PI)*(17+6*j)
        twinkle(from+(to-from)*u+spread*cos(a),257-136*u+spread*sin(a)-35*sin(u*PI),
          4+9*sin(u*PI),j%2?gold:'#fffce3')
      }
      if(s.last.lit){
        arc(gold,4,480,125,34+108*u,0,tau)
        for(let j=0;j<11;j++)twinkle(310+j*33,136-70*u-13*sin(j),8)
      }
      c.restore()
    }
    band()
  }
  function draw(ctx){
    c=ctx;c.save()
    try{
      c.beginPath();c.rect(0,0,960,540);c.clip()
      c.lineCap='round';c.lineJoin='round'
      background()
      board()
    }finally{c.restore();c=null}
  }
  return {step,draw,snapshot,reset}
}
