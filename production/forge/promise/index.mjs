// 海灯邮局 · 单人叙事小样。所有约定、库存与动画时序只由公开输入推进。
export function createScene(config){
  const {engine,pattern,world,feel,difficulty,seed,target}=config||{}
  const hand=['snap','flow','weight'].indexOf(feel)
  const rank=['easy','normal','hard'].indexOf(difficulty)
  if(engine!=='promise'||pattern!=='sweep'||!['ink','alpine','dusk','neon'].includes(world)||
    hand<0||rank<0||![3,5,7].includes(target)||!Number.isInteger(seed)||seed<1||seed>9999)
    throw new TypeError('海灯邮局参数不完整')
  const delay=[20,32,44][hand],gap=[12,20,28][hand],allowance=rank===2?1:2
  const {PI,sin,cos,floor,min,max,abs}=Math,tau=PI*2
  const clamp=x=>max(0,min(1,x))
  const labels={lamp:'点灯',boat:'请船',walk:'绕岸'}
  const resources={bag:'灯油',favor:'人情',time:'余时'}
  const islanders=[
    ['灯匠','爷爷等开灯的信','塔上的灯亮了'],
    ['糕点师','阿梨等船员的订单','炉里飘出甜香'],
    ['小鼓手','小贝等开场的暗号','码头响起鼓点'],
    ['裁缝','绒姨等彩旗的图样','新旗迎风飘起'],
    ['花农','春伯等送花的地址','花车上路了'],
    ['画师','阿蓝等海报的题字','海报贴上街头'],
    ['守钟人','阿钟等报时的口信','海湾钟声响起']
  ]
  function hash(k){
    let x=seed+Math.imul(k,0x9e3779b9)
    x=Math.imul(x^(x>>>16),0x7feb352d)
    x=Math.imul(x^(x>>>15),0x846ca68b)
    return ((x^(x>>>16))>>>0)/4294967296
  }
  const letters=Array.from({length:target},(_,i)=>{
    const flip=i<2?seed%2:hash(10+floor(i/2))<.5?0:1
    const [recipient,story,reply]=islanders[(seed+i*5)%7]
    return {recipient,story,reply,weather:(i+flip)%2?'tide':'fog'}
  })
  let s
  function reset(){
    s={status:'playing',phase:'pledge',selected:0,score:0,tick:0,dir:0,repeat:0,held:0,
      bag:rank===0?1:0,favor:rank===0?1:0,time:allowance,route:null,history:[],
      event:'ready',age:100,serial:0,moveAge:100,reason:'',last:null,ending:''}
  }
  reset()
  const letter=()=>letters[min(s.score,target-1)]
  const cost=route=>route===(letter().weather==='fog'?'lamp':'boat')?1:4
  function options(){
    if(s.status!=='playing')return []
    if(s.phase==='pledge')return [
      {id:'keep',label:'留下灯油',detail:'灯油 +2 · '+(s.bag+2>=cost('lamp')?'能点灯':'点灯差 '+(cost('lamp')-s.bag-2)),available:true,resource:'bag',cost:0,gain:2},
      {id:'give',label:'送给船队',detail:'人情 +2 · '+(s.favor+2>=cost('boat')?'能请船':'请船差 '+(cost('boat')-s.favor-2)),available:true,resource:'favor',cost:0,gain:2}
    ]
    const lamp=s.route==='lamp',key=lamp?'bag':'favor',need=cost(s.route)
    const deficit=max(0,need-s[key])
    const special={id:s.route,label:lamp?'点灯引路':'请船捎信',resource:key,cost:need,gain:0,available:!deficit,
      detail:resources[key]+' −'+need+(deficit?' · 差 '+deficit:' · 能送达')}
    const walk={id:'walk',label:'绕岸步送',resource:'time',cost:1,gain:0,available:true,
      detail:s.time?'余时 −1 · 留下物资':'余时用完 · 将误期'}
    return lamp?[walk,special]:[special,walk]
  }
  function cause(){
    if(s.status!=='playing')return s.ending
    if(s.event==='short')return s.time?'储备不足，可以改走岸边':'储备和余时都不足，绕岸会误期'
    if(s.phase==='dispatch')return s.route==='lamp'?'油在包里，船已离港':'油给了船队，不能点灯'
    const lamp=s.selected===0
    const balance=lamp?s.bag:s.favor
    if(cost(lamp?'lamp':'boat')>balance+2)return s.time?'选这边还差物资，只能绕岸耗 1 余时':'选这边会误期，请改选另一边'
    if(s.last)return labels[s.last.id]+'送达 · '+s.last.reply
    return '只有两份油，自己留还是送给船队？'
  }
  function hint(){
    if(s.status!=='playing')return s.ending
    const op=options()[s.selected]
    if(s.phase==='pledge'){
      const price=cost(op.id==='keep'?'lamp':'boat')
      const short=price>s[op.resource]+op.gain
      return (s.last&&!short?cause()+'。':'')+(short?(s.time?'这边储备不够，只能绕岸。':'选这边会误期。'):'')+
        '左右选，'+(op.id==='keep'?'点灯':'请船')+'要花 '+price+' '+resources[op.resource]+'。'
    }
    if(!op.available)return '还缺 '+(op.cost-s[op.resource])+' '+resources[op.resource]+'。'+(s.time?'可换绕岸步送。':'余时用尽，绕岸将误期。')
    if(op.id==='walk'&&!s.time)return '余时用完，再绕岸会失败。先看另一条路。'
    return cause()+'。'+op.label+'花 '+op.cost+' '+resources[op.resource]+'。'
  }
  function confirm(){
    const op=options()[s.selected]
    s.serial++;s.age=0
    if(!op.available){s.event='short';return}
    const log={letter:s.score+1,phase:s.phase,weather:letter().weather,id:op.id,selected:s.selected}
    if(s.phase==='pledge'){
      s[op.resource]+=op.gain
      s.route=op.id==='keep'?'lamp':'boat'
      s.phase='dispatch'
      s.event=op.id
    }else if(op.id==='walk'&&!s.time){
      s.status='lost';s.phase='end';s.event='late';s.reason='late'
      s.ending='错过末班钟，海灯节来不及开幕了'
    }else{
      s[op.resource]-=op.cost
      s.last={id:op.id,reply:letter().reply,recipient:letter().recipient}
      s.score++
      s.event='delivered'
      s.phase='pledge'
      s.route=null
      if(s.score===target){
        s.status='won';s.phase='end';s.reason='delivered'
        s.ending=op.id==='lamp'?'塔灯点亮了整座海湾':op.id==='boat'?'船队载着满港灯火归来':'岸边的人们为你点起了海灯'
      }
    }
    s.history.push({...log,event:s.event,bag:s.bag,favor:s.favor,time:s.time,score:s.score})
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    const dir=Number(!!input.right)-Number(!!input.left)
    const held=(input.left?1:0)|(input.right?2:0)|(input.action?16:0)
    const edges=held&~s.held
    s.held=held;s.tick++;s.age++;s.moveAge++
    const was=s.selected
    if(!dir)s.repeat=0
    else if(s.dir!==dir){s.selected=dir>0?1:0;s.repeat=delay}
    else if(--s.repeat<=0){s.selected=1-s.selected;s.repeat=gap}
    if(was!==s.selected)s.moveAge=0
    s.dir=dir
    if(edges&16)confirm()
  }
  function snapshot(){
    return {engine,pattern,world,feel,difficulty,target,seed,status:s.status,score:s.score,hint:hint(),
      tick:s.tick,phase:s.phase,event:s.event,reason:s.reason,held:s.held,age:s.age,serial:s.serial,action:'确认',
      selected:s.selected,repeat:s.repeat,repeatDelay:delay,repeatGap:gap,options:options(),
      bag:s.bag,favor:s.favor,time:s.time,maxTime:allowance,route:s.route,cause:cause(),
      recipient:letter().recipient,weather:letter().weather,story:letter().story,letter:min(s.score+1,target),nextWeather:letters[s.score+1]?.weather||null,
      lampCost:cost('lamp'),boatCost:cost('boat'),ending:s.ending,last:s.last?{...s.last}:null,
      history:s.history.map(v=>({...v}))}
  }

  const ink='#102e43',paper='#fff4d6',gold='#ffcd5c',rust='#bd4630'
  const snow=world==='alpine',night=world==='neon',sand=world==='dusk'
  const palette={
    alpine:['#3065b3','#75cff2','#f4e8ba','#6cdaca','#31798f','#164377','#f4fcff','#4588b9'],
    neon:['#17113d','#4634a1','#fd81b0','#a459af','#14589c','#103159','#fc77b6','#6037bc'],
    dusk:['#9d4464','#fd8764','#ffdb8c','#57bdba','#166386','#143955','#e87540','#853e44'],
    ink:['#518883','#9dccbc','#fff1cf','#88c6b6','#447e81','#22465b','#4f8386','#285564']
  }[world]
  function draw(ctx){
    const c=ctx,t=s.tick/60
    c.save();c.lineCap='round';c.lineJoin='round'
    function paint(fill,stroke,w=3){
      if(fill){c.fillStyle=fill;c.fill()}
      if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
    }
    function oval(x,y,rx,ry,color,border='',w=3,angle=0){
      c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);paint(color,border,w)
    }
    function rect(x,y,w,h,color,r=0,border='',bw=3){
      c.beginPath()
      if(r)c.roundRect(x,y,w,h,r)
      else c.rect(x,y,w,h)
      paint(color,border,bw)
    }
    function shape(points,fill,stroke,w=3){
      c.beginPath();c.moveTo(points[0],points[1])
      for(let k=2;k<points.length;k+=2)c.lineTo(points[k],points[k+1])
      if(fill)c.closePath()
      paint(fill,stroke,w)
    }
    const line=(x,y,z,q,color,w=3)=>shape([x,y,z,q],'',color,w)
    function color(y,h,...colors){
      const g=c.createLinearGradient(0,y,0,y+h)
      colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
      return g
    }
    function type(label,x,y,size,col=ink,width=940,weight=850){
      c.textAlign='center';c.textBaseline='middle';c.fillStyle=col
      c.font=weight+' '+size+'px "Microsoft YaHei","PingFang SC",system-ui,sans-serif'
      c.fillText(label,x,y,width)
    }
    function star(x,y,size,col){
      shape([x,y-size,x+size*.27,y-size*.23,x+size,y,x+size*.27,y+size*.23,x,y+size,x-size*.27,y+size*.23,x-size,y,x-size*.27,y-size*.23],col)
    }
    function glow(x,y,r,col){
      const g=c.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,col);g.addColorStop(1,'#fff1a000')
      oval(x,y,r,r,g)
    }
    function icon(kind,x,y,k){
      c.save();c.translate(x,y);c.scale(k,k)
      if(kind==='bag'||kind==='keep'||kind==='lamp'){
        rect(-12,-32,24,28,'',11,ink,8)
        rect(-12,-32,24,28,'',11,gold,3)
        rect(-21,-13,42,36,'#ffbd32',10,ink,3)
        shape([-25,-12,-16,-24,16,-24,25,-12],rust,ink,3)
        rect(-24,20,48,10,rust,4,ink,3)
        shape([0,-8,11,9,6,17,-5,17,-10,10],paper)
        line(-16,-7,-16,16,rust,3);line(16,-7,16,16,rust,3)
      }else if(kind==='favor'||kind==='give'){
        c.beginPath();c.moveTo(0,26);c.bezierCurveTo(-51,-6,-19,-41,0,-19)
        c.bezierCurveTo(19,-41,51,-6,0,26);paint('#ef6150',ink,3)
        c.beginPath();c.moveTo(-18,-8);c.quadraticCurveTo(-16,-17,-9,-15);paint('',paper,4)
      }else if(kind==='time'){
        shape([-17,-20,17,-20,6,0,17,20,-17,20,-6,0],'#fffde3',ink,3)
        shape([-12,-13,12,-13,0,0,13,19,-13,19,0,0],gold)
        rect(-23,-29,46,9,'#cf6738',4,ink,3)
        rect(-23,20,46,9,'#cf6738',4,ink,3)
      }else if(kind==='mail'){
        rect(-27,-18,54,36,'#fffceb',5,ink,3)
        shape([-24,14,0,-2,24,14],null,'#d2aa76',2)
        shape([-24,-14,0,3,24,-14],null,ink,3)
        oval(0,3,7,7,'#ec5844',rust,2)
      }else if(kind==='boat'){
        line(0,-29,0,11,ink,4)
        shape([-4,-23,-4,5,-26,5],'#fff7cc',ink,2)
        shape([4,-26,24,3,4,3],'#fa644a',ink,3)
        shape([-31,10,31,10,19,23,-20,23],'#209b9d',ink,3)
        line(-18,29,12,29,ink,3)
      }else{
        // A pair of walking boots.
        for(let j=0;j<2;j++){
          c.save();c.translate(j*13-9,j*13-7)
          shape([-15,-19,5,-19,6,0,18,5,19,18,-15,18],'#e77941',ink,3)
          line(-14,-17,4,-17,gold,5);line(-13,15,17,15,ink,5)
          c.restore()
        }
      }
      c.restore()
    }
    function skyline(){
      rect(0,0,960,540,color(0,250,...palette.slice(0,3)))
      const sx=720,sy=142
      glow(sx,sy,113,'#ffea80c2')
      oval(sx,sy,44,44,night?'#f6f5ff':'#fff3bb')
      if(night)oval(706,131,37,37,'#6f4eaa')
      for(let i=0;i<38;i++){
        const x=hash(i+56)*960,y=hash(i+101)*198
        star(x,y,1.6+1.9*(1+sin(t*2+i)),night?'#fffacf':'#fff6ccbd')
      }
      for(let i=0;i<8;i++){
        const x=(i*167+t*(4+i%2))%1210-120,y=95+(i*37)%93
        oval(x,y,89,3,'#ffedcf67')
        oval(x-29,y-5,37,6,'#fff6d854')
        oval(x-1,y-7,22,8,'#fff6d852')
      }
      for(let j=0;j<2;j++)for(let i=0;i<14;i++){
        const x=i*90+j*40-30,y=137+floor(hash(70+i*3+j)*56)+j*28
        if(night){
          rect(x,y,51,250-y,palette[7])
          rect(x+43,y,13,250-y,'#3a317d')
          if(i%2===0)line(x+18,y-23,x+18,y,palette[7],4)
          for(let z=y+9;z<235;z+=14)rect(x+8,z,22,4,(i+j)%2?'#70fafa':'#ff9aca')
          line(x,y+3,x+51,y+3,'#f7a9e1',2)
        }else if(snow){
          shape([x-115,240,x,y,x+121,240],j?'#337297':'#618ac1')
          shape([x,y,x+119,240,x+32,240],j?'#215c7a':'#416fa9')
          shape([x,y,x+52,y+(240-y)*.44,x+12,y+20,x-4,y+32,x-21,y+22,x-50,y+(240-y)*.43],paper)
        }else if(sand){
          oval(x,y+80,134,57,j?'#ae5b51':'#df7956')
          if(i%2===0){
            rect(x-14,y+15,33,95,palette[7],3)
            rect(x-18,y+7,44,16,'#b8554a',3)
            rect(x+2,y+36,27,88,'#dd7752',5)
          }
        }else{
          c.beginPath();c.moveTo(x-61,240)
          c.bezierCurveTo(x-4,y+47,x-33,y,x,y)
          c.bezierCurveTo(x+26,y-8,x+11,y+49,x+66,240)
          paint(j?'#366876':'#639287')
          oval(x+5,y+44,82,5,'#effad966')
        }
      }
      rect(0,228,960,312,color(228,152,...palette.slice(3,6)))
      line(0,229,960,229,'#fff8cba1',3)
      for(let i=0;i<76;i++){
        const y=233+hash(177+i)*118,x=hash(296+i)*960+sin(t+i)*5
        line(x,y,x+8+hash(i+390)*39,y,i%2?'#b3ece956':'#fffddd62',1+i%3)
      }
      for(let i=0;i<16;i++){
        const x=705+sin(i*2+t)*25,y=232+i*6,w=33-i
        line(x-w,y,x+w,y,'#fff0ba99',2.5)
      }
      for(let i=0;i<3;i++){
        const x=245+i*23+12*sin(t*.5),y=110+sin(i*4+t*.7)*10
        shape([x-10,y-6,x,y,x+10,y-8],'',ink,2.7)
      }
    }
    function tower(){
      const lit=s.route==='lamp'||s.phase!=='dispatch'&&s.last?.id!=='boat'
      const x=847
      shape([702,277,743,244,790,223,845,240,901,223,960,236,960,318],palette[5],ink,3)
      for(let i=0;i<7;i++)oval(754+i*34,251+(i%3)*7,31,17,palette[7],ink,2)
      for(let i=0;i<5;i++){
        const u=745+i*48
        line(u,257,u,228,ink,5);line(u-43,239,u,239,ink,3)
        if(lit)oval(u,227,4,4,'#ffe075')
      }
      c.save();c.translate(x,242)
      if(lit){
        const a=sin(t*.75)*12
        shape([0,-113,-245,-155+a,-231,-91+a],'#fffbba68')
        glow(-3,-113,74,'#ffdd41c2')
      }
      shape([-32,0,-19,-88,19,-88,34,0],paper,ink,4)
      shape([-25,-42,-22,-65,22,-65,26,-42],rust)
      shape([9,-86,19,-86,33,0,17,0],'#57364242')
      rect(-23,-131,46,35,lit?'#ffd152':'#39728d',4,ink,4)
      rect(-33,-99,66,11,'#bc5541',4,ink,4)
      line(-14,-128,-14,-102,ink,3);line(14,-128,14,-102,ink,3)
      if(lit)oval(0,-113,7,13,'#fffce1')
      shape([-34,-131,0,-154,34,-131],'#ec6353',ink,4)
      line(0,-152,0,-167,ink,4);oval(0,-165,5,5,gold,ink,3)
      rect(-10,-32,20,34,'#08536b',9,ink,3)
      rect(-10,-11,20,13,'#08536b')
      oval(4,-13,2,2,gold)
      for(const y of [-76,-55])oval(0,y,6,6,lit?gold:ink,ink,3)
      c.restore()
      const boat=s.phase==='dispatch'?s.route==='boat':true
      if(boat){
        const big=s.route==='boat'||s.last?.id==='boat'&&s.phase==='pledge'
        c.save();c.translate(676+sin(t*.8)*7,248+3*sin(t*1.8))
        c.rotate(.05*sin(2*t));icon('boat',0,0,big?1.72:1.02)
        c.restore()
      }
      for(let i=0;i<3;i++){
        const x=893+i*29,y=282-i*4
        rect(x-3,y-27,7,32,ink)
        if(s.last?.id==='walk')glow(x,y-30,23,'#ffdb7a')
        oval(x,y-30,7,10,s.last?.id==='walk'?gold:'#d88f5c',ink,2)
      }
    }

    function postman(){
      for(let i=0;i<4;i++){
        const y=261+14*i
        shape([0,y,201+i*19,y-3,242+i*19,y+16,0,y+21],i%2?'#ae5342':'#d87e4e',ink,2)
        oval(196+i*19,y+6,3,2,ink)
      }
      for(const x of [23,272]){
        rect(x-14,223,28,98,'#985039',6,ink,4)
        oval(x,222,14,6,'#e4af67',ink,3)
        for(let i=0;i<3;i++)line(x-15,233+i*7,x+15,230+i*7,paper,5)
      }
      const bounce=s.event==='delivered'&&s.age<36?sin(PI*s.age/36):0
      const tilt=s.selected ? .045 : -.05
      c.save();c.translate(142,292-bounce*14);c.rotate(tilt)
      oval(0,0,89,11,'#52213264')
      for(const x of [-30,33])oval(x,-11,26,11,'#ffb235',ink,4,-.1)
      oval(-6,-43,53,48,'#193952',ink,4)
      oval(8,-43,37,41,paper)
      // Scarf tails, leather bag and envelope.
      shape([-46,-77,-94,-79-5*sin(t*2),-85,-63,-99,-57,-54,-46],'#cd3a33',ink,4)
      line(29,-81,-33,-29,'#9f4234',12)
      rect(-66,-45,56,38,'#c26636',8,ink,4)
      rect(-66,-44,56,21,'#ef9e4d',7,ink,3)
      rect(-43,-32,12,12,gold,2,ink,2)
      oval(-54,-55,15,24,'#214963',ink,3,.23)
      rect(-55,-89,112,25,'#e6583f',12,ink,4)
      line(-30,-86,-22,-66,'#ffd675',5);line(-17,-87,-9,-67,'#ffd675',5)
      c.save();c.translate(0,sin(t*2)*1.7)
      oval(0,-121,67,54,'#1c3e5b',ink,5)
      oval(16,-116,51,42,paper)
      oval(-14,-115,34,37,paper)
      oval(63,-112,32,14,'#ffc144',ink,3,.17)
      shape([43,-113,87,-109,60,-100,49,-102],'#e25839',ink,2)
      if(s.tick%183>174||bounce>.4){
        for(const x of [-12,25])shape([x-8,-115,x,-121,x+7,-115],null,ink,4)
      }else{
        for(const x of [-12,25]){
          oval(x,-118,7.6,10.4,ink)
          oval(x+1.8,-121,2.7,3.3,'#fff')
        }
      }
      oval(-19,-99,11,5,'#ff9f7d')
      // Brass mail cap.
      c.save();c.translate(-8,-158);c.rotate(-.12)
      oval(0,-10,66,23,'#157c89',ink,5)
      rect(-54,-12,106,19,'#12516e',8,ink,3)
      line(-47,-5,48,-5,gold,5)
      oval(20,6,59,9,'#15394c',ink,3)
      icon('mail',12,-11,.56)
      c.restore()
      c.restore()
      icon('mail',48,-43,.99)
      oval(61,-48,15,10,'#215474',ink,3,-.52)
      c.restore()
      if(s.event==='delivered'&&s.age<42){
        const p=s.age/42
        c.save();c.translate(189+p*630,240-147*sin(p*PI));c.rotate(p*.9-.4)
        icon('mail',0,0,1.04-.35*p)
        c.restore()
      }
    }
    function heading(){
      rect(17,14,926,62,'#06263c6b',24)
      rect(17,10,926,60,ink,21,'#f8efd1',2)
      rect(25,17,180,46,gold,15)
      type('第 '+min(s.score+1,target)+' 封',115,41,32,ink,161)
      const amounts=[s.bag,s.favor,s.time]
      for(let i=0;i<3;i++){
        const x=238+i*238,res=['bag','favor','time'][i]
        if(i)line(x-26,24,x-26,56,'#487186',3)
        icon(res,x+20,40,.72)
        type(resources[res],x+97,40,32,paper)
        type(String(amounts[i]),x+170,40,38,amounts[i]||i<2?'#ffda79':'#ff9c7c',56)
      }
    }
    function letterCard(){
      const fog=letter().weather==='fog'
      const ww=420,l=264,yp=94
      c.save()
      c.translate(l,yp)
      c.rotate(-.012)
      rect(3,7,ww,122,'#08223842',13)
      rect(0,0,ww,122,paper,13,ink,3)
      for(let i=0;i<17;i++){
        const left=13+i*23.5
        shape([left,4,left+13,4,left+7,13,left-6,13],i%2?'#dd6448':'#366d85')
      }
      type(letter().story,ww/2,44,37,ink,386)
      rect(14,73,ww-28,40,fog?'#ffe1a2':'#b7e5e5',10)
      const route=s.route||(fog?'lamp':'boat')
      const note=(fog?'大雾 · ':'涨潮 · ')+(s.phase==='pledge'?'点灯 '+cost('lamp')+' / 请船 '+cost('boat'):
        labels[route]+'要 '+cost(route)+(route==='lamp'?' 油':' 人情'))
      type(s.status==='won'?'回信已送达':s.status==='lost'?'回信迟到了':note,ww/2,94,30,fog?'#783920':'#0d4853',374)
      c.restore()
      const y=254
      // Read the forecast before deciding whether to save supplies.
      const upcoming=letters[s.score+1]
      if(s.status==='playing'){
        rect(353,y-22,242,44,ink,22,paper,2)
        const label=upcoming?(upcoming.weather==='fog'?'下封有雾':'下封涨潮'):'最后一封'
        type(label,493,y,29,paper,170)
        if(s.last)icon(s.last.id,388,y,.53)
        else star(388,y,14,gold)
      }
    }
    function tickets(){
      rect(0,303,960,237,ink)
      const shake=s.event==='short'&&s.age<20?5*sin(s.age):0
      const isLast=s.status!=='playing'
      const recent=s.age<60&&s.event==='delivered'
      rect(0,302,960,4,'#efc77f')
      type(cause(),480+shake,337,33,recent?gold:paper,902)
      if(isLast){
        rect(28,376,904,137,paper,22)
        icon('mail',131,445,1.65)
        type(s.status==='won'?'所有回信都已送到':'这封信没赶上末班钟',555,422,42,ink,687)
        type(s.status==='won'?'海灯节开幕':'下次按天气选路，留一格余时',555,476,31,'#205660')
        return
      }
      for(const [i,v] of options().entries()){
        const chosen=s.selected===i,alert=v.id==='walk'&&!s.time
        const x=22+465*i,y=chosen?367-4*sin(PI*clamp(s.moveAge/12)):375,w=451,h=141
        const bg=chosen?'#ffdc77':paper,fg=alert||!v.available?'#923729':ink
        rect(x,y+6,w,h,'#031e2e',22)
        rect(x,y,w,h,bg,22,chosen?'#fff6c6':'#487181',chosen?5:2)
        if(chosen){
          rect(x+7,y+7,w-14,h-14,'',16,'#bd672d',2)
          shape([x+21,y+18,x+51,y+18,x+21,y+48],'#923729')
        }
        const iconX=x+74
        oval(iconX,y+72,43,43,chosen?'#fff2bf':'#f5d8ac')
        icon(v.id,iconX,y+72,1.04)
        line(x+129,y+26,x+129,y+114,chosen?'#d3a24a':'#d6c3a2',2)
        type(v.label,x+286,y+49,42,fg,286)
        type(v.detail,x+286,y+101,31,alert||!v.available?'#983024':'#235057',284)
      }
    }
    skyline();tower();postman();letterCard();heading();tickets()
    c.restore()
  }
  return {step,draw,snapshot,reset}
}
