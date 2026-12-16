// 六组原创离散模型。A、B 共用动作、初始状态与时间轴。原仓只提供机制观察。
// winner=-1 表示平手。小数仅用于画面插值，判定域全部使用整数。
const axes = [
  {
    id:'tide', tab:'海钓', title:'这一竿，收还是放？', label:'鱼的冲力', unit:'格',
    lo:1, hi:8, step:1, a:3, b:7, actions:['拉紧收线','松线卸力'], select:0,
    intro:'初始张力 4 格。拉紧能收 8 米，张力到 10 就断。松线始终能保住 3 米。',
    shift:'冲力到 6 格，拉紧从抢进度变成断线。让玩家先看见鱼发力，松线才有意义。',
    metric:'米', links:['line','surge'],
    idea:'把张力上限和卸力退让分开，预告峰值再让人选。',
    boundary:'只算当次净收线，忽略下回合积累。不能照套上游的归一化速率。'
  },
  {
    id:'tea', tab:'茶铺', title:'先上哪一份？', label:'等茶时限', unit:'秒',
    lo:1, hi:7, step:1, a:3, b:6, actions:['先做茶','先烤饼'], select:1,
    intro:'一人做两单。茶用 1 秒赚 6 分，饼用 4 秒赚 4 分。饼只等 4 秒，压线算准时。',
    shift:'客人肯等到第 5 秒，先烤饼就能两单全收。提前亮出等候时间，排队才值得算。',
    metric:'分', links:['patience','queue'],
    idea:'让两份订单共享工位，改变离队时限就能改变最优顺序。',
    boundary:'确定性离队，服务不可中断。随机放弃率不等同于等待秒数。'
  },
  {
    id:'leap', tab:'跃谷', title:'再晚一步，够得着吗？', label:'离台宽限', unit:'帧',
    lo:0, hi:6, step:1, a:1, b:4, actions:['边缘起跳','晚 3 帧跳'], select:1,
    intro:'在边缘跳得 4 分。晚 3 帧跳可以摘星得 7 分，超过宽限就掉下去。每秒 60 帧。',
    shift:'宽限到 3 帧就能摘星。加宽容错后，冒险的晚跳也可能成为最高分路线。',
    metric:'分', links:['grace','edge','buffer'],
    idea:'分别验证离开平台后和触地前的窗口，检查扣时与判定的先后。',
    boundary:'只算离台后宽限，等于上限仍有效。没有空跳或落地前缓存。轨迹为示意。'
  },
  {
    id:'route', tab:'星港', title:'多停一站，划算吗？', label:'每段起航费', unit:'点',
    lo:2, hi:14, step:1, a:5, b:11, actions:['直达终点','停靠补给'], select:1,
    intro:'终点给 24 点，全程燃料固定花 8 点。停靠再赚 8 点，但航程拆成两段，要付两次起航费。',
    shift:'每段花 8 点刚好打平。再贵一点，直达反而更赚。别让过站奖励永远覆盖成本。',
    metric:'点', links:['fuel','engine'],
    idea:'把距离成本与每段固定成本分开，同路程多停一次才有代价。',
    boundary:'结算允许负净值，默认一定有钱出发。未模拟资金不足、升级和最低收费。'
  },
  {
    id:'snow', tab:'雪运', title:'把货交给哪座站？', label:'松手后滑行', unit:'格',
    lo:0, hi:2, step:1, a:0, b:2, actions:['选近站','选远站'], select:0,
    intro:'选站后推一次，先走 1 格再滑行。近站在第 1 格，远站在第 3 格。正好送达得 6 分，每差一格少 3 分。',
    shift:'多滑 1 格，两站一样远。多滑 2 格，直接送远站才准。先画出滑行方向再让人选。',
    metric:'分', links:['ice','par'],
    idea:'起点、推力都不动，只改地面惯性，让目标选择产生反转。',
    boundary:'仅单向离散滑行，没有阻挡和连续摩擦。离站距离扣分为自定。'
  },
  {
    id:'beat', tab:'双拍', title:'稳住长音，还是抢双拍？', label:'双拍容差', unit:'毫秒',
    lo:10, hi:110, step:5, a:35, b:90, actions:['稳住长音','连击两下'], select:1,
    intro:'长音稳得 4 分。双拍首击 2 分，第二下应隔 240 毫秒，落在容差内再加 5 分。可亲手试打。',
    shift:'示范双拍提前 65 毫秒。容差放宽到 65 毫秒就能反超长音。实打后看自己的偏差。',
    metric:'分', links:['guitar','track','late'],
    idea:'回放同一对时间戳，分开观察受理、是否判漏与得分。',
    boundary:'只对比两次按下的间隔，不测音频、延迟或手速上限。长音为固定保底选项。'
  }
]
for (const spec of axes) {
  Object.freeze(spec.links)
  Object.freeze(spec.actions)
  Object.freeze(spec)
}
Object.freeze(axes)

function axis(id) {
  const item=axes.find(row=>row.id===id)
  if (!item) throw new RangeError('未知场景')
  return item
}

function play(id, setting, choice, gap=175) {
  const s=axis(id)
  if (!Number.isInteger(setting) || setting<s.lo || setting>s.hi || (setting-s.lo)%s.step ||
      (choice!==0 && choice!==1) || !Number.isInteger(gap) || gap<0 || gap>2000)
    throw new RangeError('请在给定范围内试验')
  switch (id) {
    case 'tide': {
      const tension=4+(choice ? -2 : setting)
      const snapped=tension>=10
      return {score:snapped ? 0 : choice ? 3 : 8, tension, snapped,
        why:choice ? '张力降到 2，保住进度' : '张力 '+tension+(snapped?'，断线':'，收线成功')}
    }
    case 'tea': {
      const tea=choice?5:1, pie=choice?4:5
      const teaOK=tea<=setting, pieOK=pie<=4
      return {score:6*teaOK+4*pieOK, tea,pie,teaOK,pieOK,
        why:'茶 '+tea+' 秒'+(teaOK?'准时':'超时')+' · 饼 '+pie+' 秒'+(pieOK?'准时':'超时')}
    }
    case 'leap': {
      const after=choice?3:0, landed=after<=setting
      return {score:landed?4+choice*3:0, after, landed,
        why:!landed?'晚了 '+(after-setting)+' 帧，坠落':choice?'仍能起跳，摘星落地':'边缘起跳，平稳落地'}
    }
    case 'route': {
      const income=24+8*choice, cost=8+(1+choice)*setting
      return {score:income-cost, income, cost, legs:1+choice,
        why:'收入 '+income+' − 燃料 8 − 起航 '+(cost-8)}
    }
    case 'snow': {
      const stop=1+setting, target=1+choice*2, miss=Math.abs(target-stop)
      return {score:6-3*miss, stop,target,miss,
        why:'停在第 '+stop+' 格，'+(miss?(stop>target?'滑过 ':'还差 ')+miss+' 格':'送达')}
    }
    case 'beat': {
      const error=gap-240, hit=Math.abs(error)<=setting
      return choice ? {score:hit?7:2, error,hit,gap,
        why:(error===0?'正中':(error>0?'晚 ':'早 ')+Math.abs(error)+' 毫秒')+(hit?'，双拍命中':'，只中首拍')} :
        {score:4, why:'长音完整，保底得分'}
    }
  }
}

function match(id, setting, gap=175) {
  const results=[0,1].map(choice=>play(id,setting,choice,gap))
  const delta=results[1].score-results[0].score
  return {setting,results,winner:delta===0?-1:Number(delta>0)}
}

function bands(id, gap=175) {
  const s=axis(id), runs=[]
  for(let n=s.lo;n<=s.hi;n+=s.step){
    const {winner}=match(id,n,gap)
    if(runs.at(-1)?.winner===winner) runs.at(-1).end=n
    else runs.push({start:n,end:n,winner})
  }
  return runs
}

// 可贴到内部制作单的复现步骤，A 作为固定参照。
function brief(id, setting, action, gap=175) {
  const s=axis(id)
  const a=play(id,s.a,action,gap)
  const b=play(id,setting,action,gap)
  function verdict(value){
    const index=match(id,value,gap).winner
    return index<0?'平手':s.actions[index]
  }
  const timing=id==='beat'?'，双拍间隔固定 '+gap+' 毫秒':''
  const param=s.label+'从 '+s.a+' '+s.unit+' 调到 '+setting+' '+s.unit
  return '两局都选「'+s.actions[action]+'」'+timing+'。'+
    (setting===s.a?'两局参数相同，先验证结果一致':'只把'+param)+'。'+
    'A 得 '+a.score+' '+s.metric+'，B 得 '+b.score+' '+s.metric+'。'+
    '两招都试过，再比最优选择。A 为「'+verdict(s.a)+'」，B 为「'+verdict(setting)+'」。'
}

// 原创横幅插画。逻辑已先结算，重画和动画帧率不影响结果。
function paint(canvas,id,x,choice,r,t) {
  const c=canvas.getContext('2d')
  c.setTransform(2,0,0,2,0,0)
  const ink='#16314a', paper='#fff5d4', red='#ff573c', sun='#ffd449', mint='#91edbd'
  const sat=v=>Math.min(1,Math.max(0,v)), ease=v=>1-(1-sat(v))**2
  const mix=(a,b,k)=>a+(b-a)*k
  function box(a,b,w,h,color,rad=0){
    c.fillStyle=color;c.beginPath()
    if(rad && c.roundRect)c.roundRect(a,b,w,h,rad)
    else c.rect(a,b,w,h)
    c.fill()
  }
  function sky(a,b){
    const g=c.createLinearGradient(0,0,0,190)
    g.addColorStop(0,a);g.addColorStop(1,b);box(0,0,760,190,g)
  }
  function disk(a,b,q,color,w=q){c.fillStyle=color;c.beginPath();c.ellipse(a,b,q,w,0,0,Math.PI*2);c.fill()}
  function path(points,color,l=0){
    c.beginPath();c.moveTo(points[0],points[1])
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    if(l){c.lineWidth=l;c.lineJoin=c.lineCap='round';c.strokeStyle=color;c.stroke()}
    else {c.fillStyle=color;c.closePath();c.fill()}
  }
  function ring(a,b,q,color,l=4){c.beginPath();c.arc(a,b,q,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=l;c.stroke()}
  function star(a,b,q,color=sun,n=5){
    const points=[]
    for(let i=0;i<2*n;i++){
      const angle=i*Math.PI/n-Math.PI/2,rad=i%2?q*.48:q
      points.push(a+rad*Math.cos(angle),b+rad*Math.sin(angle))
    }
    path(points,color)
  }
  function clouds(a,b,len){
    disk(a,b,len,'#fffbe0bb',len*.19)
    for(let i=-1;i<=1;i++)disk(a+i*len*.36,b-len*.07,len*(.36-.06*Math.abs(i)),'#fffbe0bb',len*(.37-.13*Math.abs(i)))
  }
  function rays(a,b,color){
    for(let i=0;i<9;i++){
      const dx=Math.cos(i*.698),dy=Math.sin(i*.698)
      path([a+dx*26,b+dy*26,a+dx*38,b+dy*38],color,4)
    }
  }
  function runner(a,b,tilt=0){
    c.save();c.translate(a,b);c.rotate(tilt)
    path([-16,-18,-43,-28,-30,-14,-49,-7,-15,-5],red)
    path([-10,4,-16,14,-23,14,8,4,14,15,20,15],ink,6)
    box(-20,-21,40,30,ink,13);box(-16,-21,32,24,sun,11)
    box(-22,-36,44,32,ink,15);box(-19,-36,38,28,paper,15)
    box(-9,-30,28,15,ink,9);disk(9,-24,3,mint)
    box(-20,-10,39,6,red,3);c.restore()
  }
  function hills(snow) {
    sky(snow?'#6dbade':'#50c9bf',snow?'#ffe4bf':'#f9e598')
    disk(547,45,37,paper)
    clouds(139,39,70);clouds(639,53,81);clouds(391,30,36)
    for(let n=0;n<8;n++){
      const a=n*117-25,b=19+(n*43%68)
      path([a-147,145,a,b,a+149,145],snow?'#5488ae':'#378c84')
      path([a-147,145,a,b,a-12,74,a+17,92,a-13,144],snow?'#97c8d8':'#8bc786')
      path([a-33,b+29,a,b,a+28,b+24,a+5,b+17,a-8,b+27,a-13,b+18],paper)
    }
    for(let n=0;n<28;n++){
      const a=n*31-40,b=75+(n*19%37)
      path([a-19,136,a,b,a+18,136],snow?'#265484':'#216353')
      path([a-15,108,a,b-16,a+15,108],snow?'#377498':'#28765c')
    }
  }
  if(id==='tide'){
    sky('#ff9a66','#ffe89d');disk(546,72,52,paper)
    clouds(297,32,76);clouds(690,50,51)
    for(let i=0;i<3;i++)path([373+i*31,51-i*8,382+i*31,56-i*8,391+i*31,51-i*8],ink,3)
    path([0,55,45,62,114,91,209,96,242,109,0,109], '#ac6760')
    path([760,44,693,54,642,81,588,93,525,105,760,106],'#9b5c64')
    box(676,30,15,38,paper);box(672,26,23,8,red);path([670,26,684,11,699,26],ink)
    box(0,100,760,90,'#3389a0')
    for(let i=0;i<9;i++)box(503+i%3*13,102+i*9,90-i*6,5,'#ffe381',4)
    for(let j=0;j<2;j++)for(let i=0;i<16;i++)disk(i*53-j*12,140+j*40,45,j?'#135272':'#20708c',15+i%3*4)
    for(let i=1;i<=32;i++)box((i*119)%750,106+i*27%80,9+i%6*4,3,'#b2efda92',2)
    const k=ease(t),lost=r.snapped && t>.53
    const fx=595-(lost?-65:choice?65:235)*k,fy=123+(lost?25:0)-Math.sin(t*Math.PI)*34
    const tip=264+(choice?5:x*6)*Math.sin(t*2)
    path([173,82,239,31,tip,31+x*2],ink,6)
    c.beginPath();c.moveTo(tip,31+x*2);c.quadraticCurveTo(360,choice?145:62,lost?379:fx-37,lost?70:fy);c.lineWidth=3;c.strokeStyle=paper;c.stroke()
    if(lost)rays(383,70,red)
    path([fx+19,fy,fx+57,fy-23,fx+55,fy+22],red)
    disk(fx,fy,40,sun,22);disk(fx-12,fy+10,22,paper,9)
    path([fx-2,fy-18,fx+21,fy-33,fx+25,fy-14],red)
    disk(fx-19,fy-4,6,ink);disk(fx-21,fy-6,2,paper)
    runner(161,76,-.1)
    path([61,83,235,83,209,122,97,122],ink)
    path([68,87,227,87,215,103,83,103],red);box(57,78,182,10,paper,4)
    box(37,143,244,34,ink,9)
    for(let i=0;i<10;i++)box(47+23*i,151,19,18,i<Math.round(mix(4,r.tension,k))?(i===9?red:sun):'#426482',3)
  }else if(id==='tea'){
    sky('#f5c98a','#f3a160')
    for(let i=0;i<19;i++){
      box(i*42,0,40,32,i%2?'#f25340':paper,11)
      box(i*42,-3,40,21,i%2?'#f25340':paper)
    }
    for(const i of [25,555]){
      box(i,39,174,98,'#8e4b42',12);box(i+7,45,160,90,'#96ccbd',7)
      clouds(i+47,72,36)
      box(i+82,43,9,90,'#b86747');box(i,83,170,7,'#b86747')
    }
    box(0,127,760,63,'#793e38');box(0,122,760,13,'#fff3c5')
    for(let i=0;i<14;i++)box(i*64,138,6,55,'#995440')
    function treat(a,isTea,ok,done){
      disk(a,126,66,ink,8);disk(a,122,61,paper,7)
      if(isTea){
        ring(a+33,94,17,ink,8)
        box(a-36,74,74,46,ink,13);box(a-32,78,66,37,'#1aafa6',11);disk(a,76,37,paper,9);disk(a,76,30,'#7d4933',6)
        for(let i=-1;i<2;i++)path([a+15*i,62,a+15*i+4,53,a+15*i,44],'#fffad7',4)
      }else{
        box(a-47,91,94,28,'#ad562a',12);box(a-50,86,100,17,'#ffb840',9)
        disk(a,87,46,'#d68221',19)
        for(let i=-1;i<2;i++)path([a-25+i*21,89,a-12+i*21,76],paper,5)
      }
      if(done){
        disk(a+55,62,21,ok?'#146554':'#b12c28')
        if(ok)path([a+44,62,a+52,70,a+66,54],paper,5)
        else for(const k of [-1,1])path([a+46,62-k*9,a+64,62+k*9],paper,5)
      }
    }
    const teaX=choice?568:187,pieX=760-teaX
    treat(teaX,true,r.teaOK,t*5>=r.tea)
    treat(pieX,false,r.pieOK,t*5>=r.pie)
    runner(380,101)
    for(let i=1;i<=5;i++)box(113+(i-1)*108,150,100,21,t*5>=i?sun:'#aa6153',5)
    for(let i=0;i<Math.min(x,5);i++)box(113+i*108,174,100,5,'#7be8c1',2)
    disk(113+534*t,161,10,paper)
  }else if(id==='leap'){
    hills(false)
    for(const [a,w] of [[0,222],[480,280]]){
      box(a,120,w,85,'#16445a')
      for(let i=0;i<w-12;i+=29)box(a+i,130,21,17+i%51,'#245866',6)
      box(a,114,w,19,'#479d61',7);box(a,109,w,11,'#c0ec62',4)
    }
    path([695,110,695,44],ink,5);path([695,42,743,54,695,68],red)
    const v=sat((t-.22)/.78),y=93+(r.landed?-63*4*v*(1-v):66*v*v)
    const take=212+choice*48,land=510+choice*110
    const px=t<.22?mix(134,take,t/.22):mix(take,r.landed?land:385,v)
    for(let i=0;i<6;i++)box(225+i*16,111,12,8,i<x?sun:ink,4)
    if(v<.65 || !choice || !r.landed)star(478,35,25)
    if(v>=.65 && choice && r.landed)rays(px,y-11,sun)
    if(!r.landed){
      for(let i=1;i<7*v;i++)disk(mix(take,385,i/7),93+66*(i/7)**2,4,red)
    }
    runner(px,y,!r.landed?v*1.2:.13)
  }else if(id==='route'){
    sky('#21184e','#6559a1')
    for(let i=1;i<94;i++)disk(i*41%759,i*137%188,i%5===1?1.9:1,paper)
    disk(121,44,62,'#b7a5eb40');disk(130,33,55,'#232153')
    const points=[82,111,371,111,670,111]
    path(points,'#a599dc',5)
    disk(82,111,41,'#58bfc6');disk(91,102,32,'#81e5cb')
    disk(670,111,45,'#e36648');disk(660,103,35,'#ff985f')
    path([616,130,729,93],sun,8)
    box(340,86,62,50,choice?sun:'#9075bd',8)
    path([319,86,371,53,423,86],choice?red:'#a99acd')
    box(361,98,21,38,ink,5)
    if(choice)star(371,40,18)
    const stop=choice?sat((t-.4)/.2):0, u=choice?(t<.4?t*1.25:t<.6?.5:.5+1.25*(t-.6)):t
    const a=82+588*u,b=choice?98-44*Math.abs(Math.sin(u*2*Math.PI)):98-55*Math.sin(u*Math.PI)
    if(stop>0 && stop<1)rays(371,108,sun)
    path([a-72,b,a-20,b-10,a-20,b+10],sun)
    path([a-28,b-23,a-19,b,a-28,b+23,a+14,b],red)
    disk(a,b,31,paper,12);disk(a+8,b,9,'#1995b7')
    for(let i=0;i<r.legs;i++){
      const origin=75+i*290
      for(let j=0;j<x;j++)disk(origin+j*15,171,5,red)
    }
  }else if(id==='snow'){
    hills(true)
    box(0,123,760,67,'#ccf0f2')
    for(let i=0;i<69;i++)disk(i*89%760,i*61%149,1+i%3,paper)
    for(let i=0;i<=3;i++){
      const a=91+190*i,selected=r.target===i
      box(a-89,132,178,43,selected?sun:'#8bc4dc',10)
      if(i%2===1){
        box(a-35,66,69,61,selected?red:'#668199',5)
        path([a-53,71,a,29,a+53,71],ink)
        path([a-48,64,a,29,a+48,64],paper,7)
        box(a-15,82,30,45,ink,4);box(a-10,88,20,14,sun)
        if(selected)star(a,29,17)
      }
    }
    const px=91+190*mix(0,r.stop,ease(t))
    path([px-59,157,px+40,157,px+55,145],ink,9)
    box(px-40,101,77,49,'#ff9550',6);box(px-47,100,91,13,'#ce5640',5)
    box(px-8,101,16,49,sun)
    for(let i=0;i<5;i++)disk(px-51-11*i,146-i%2*9,8-i,paper)
  }else{
    sky('#211942','#542d68')
    for(let i=0;i<47;i++){
      const h=12+i*13%48
      box(i*17,170-h,10,h,'#9052a4',3)
    }
    for(let i=0;i<18;i++)path([i*45,0,i*45-120,190],'#443168',2)
    const w=v=>99+v*1.65
    const target=w(240), at=w(Math.min(370,r.gap??240))
    box(80,84,600,32,'#170f37',16)
    if(choice)box(w(240-x),51,x*3.3,97,'#38bcb5',17)
    else box(99,82,396,35,'#45c1ae',12)
    for(let i=0;i<9;i++)box(w(i*40)-2,90,4,20,paper,2)
    ring(99,100,25,paper);ring(target,100,25,paper)
    const head=99+Math.min(1,t*1.25)*570
    path([head,40,head,157],'#ff9dd4',3)
    disk(99,100,14,sun)
    if(head>=at){
      disk(at,100,20,choice&&!r.hit?red:sun)
      if(!choice||r.hit)rays(at,100,paper)
      else path([at-9,91,at+9,109,at,100,at+9,91,at-9,109],paper,4)
    }
    if(r.gap>370)path([702,100,688,90,688,110],sun)
    for(let i=0;i<4;i++)star(52+i*197,32+i%2*124,11,'#efa6ec',4)
  }
}

const standalone="",references={"line":"line · Calm Sea Fishing　张力规范到0至1，达到0.97立即逃走。安全带外收线仍推进，但只有带内的四分之一。","surge":"surge · Lantern Hollow　鱼发力时按住每秒只涨0.1进度，张力每秒加1.4。达到1退0.12进度并卸力到0.35。","patience":"patience · Simbucks　入场和排队等状态按缩放时间累加，等待值严格超过168减48倍难度才离开。","queue":"queue · The Call Floor　未接通后采样，小于放弃概率才登记一次放弃，调用声誉调整−0.5。","grace":"grace · Pixel Heart　离台宽限期可用地跳，超过才会花空跳。资源设置地跳竖直速度−250像素每秒。","edge":"edge · BlockHit　离地按键可缓存，物理步先递减，到零即清，随后才看落地。","buffer":"buffer · Marble Runner　按住会刷新起跳缓冲，接地判断后扣去物理步，正余额才可触发地跳。","fuel":"fuel · Tramp Freighter Blues　基础耗油是每次固定10单位再加每光年2单位，不含引擎修正。","engine":"engine · Deep Space Trader　每光年5乘引擎系数的等级次方，取整后至少10。","ice":"ice · Sokoban　允许箱子沿冰面继续滑动。覆盖全部目标时达标为默认胜利条件。","par":"par · boxctl　净步数不超标准为3星，超出但不超向上取整的1.5倍为2星，否则1星。","guitar":"guitar · FoFiX　两个档位的系数为1.2和1.0，候选音符半窗随速度和系数变化。","track":"track · Rhythm Plus　首音符的相对时间偏差小于0.5才受理。延迟由判定线位置与速度计算。","late":"late · Sound Space Plus　先看碰撞，仍未命中且超窗才记漏。超窗当帧首次入框仍可能命中。"}
// 仅使用本地按钮和合成状态，插图不影响判定。
const q=selector=>document.querySelector(selector)
const put=(selector,value)=>{q(selector).textContent=value}
const slider=q('#value'), choose=[q('#k0'),q('#k1')]
const scenes=standalone?[axis(standalone)]:axes
let s,b,selected,gap,firstTap=null,timer=0,frame=0
const lanes=['A','B'].map(tag=>{
  const lane=document.createElement('article')
  lane.className='lane'
  lane.innerHTML='<canvas width="1520" height="380" aria-hidden="true"></canvas><footer><span><i>'+tag+'</i><b></b></span><span class="why"></span><strong></strong></footer>'
  q('#lanes').append(lane)
  return lane
})
const nav=scenes.map(spec=>{
  const button=document.createElement('button')
  button.textContent=spec.tab
  button.onclick=()=>start(spec)
  q('nav').append(button)
  return button
})
q('nav').hidden=!!standalone
function stopTap(note=''){
  clearTimeout(timer)
  firstTap=null
  put('#tap','点两下')
  put('#tempo',note||'间隔 '+gap+' 毫秒 · 试打或按空格')
}
function start(spec){
  s=spec;b=s.b;selected=s.select;gap=175
  stopTap()
  nav.forEach((el,i)=>el.setAttribute('aria-pressed',scenes[i]===s))
  document.title=s.tab+' · 一招两局'
  put('#tag',String(axes.indexOf(s)+1).padStart(2,'0')+' / '+s.tab+' · '+s.label)
  put('h1',s.title);put('#intro',s.intro)
  put('#label','B 局 · '+s.label);put('#unit','收益（'+s.metric+'）')
  put('#limit',s.boundary)
  q('.beat').hidden=s.id!=='beat'
  Object.assign(slider,{min:s.lo,max:s.hi,step:s.step,value:b})
  choose.forEach((el,i)=>el.textContent=s.actions[i])
  q('details').open=false
  q('#notes').replaceChildren()
  for(const line of [s.idea,...s.links.map(id=>references[id]),'固定版本、许可及行号见 SOURCES.md。']){
    const el=document.createElement('p')
    el.textContent=line
    q('#notes').append(el)
  }
  show(false)
}
function show(motion){
  const pair=[match(s.id,s.a,gap),match(s.id,b,gap)]
  choose.forEach((el,i)=>el.setAttribute('aria-pressed',selected===i))
  put('#readout',b+' '+s.unit)
  slider.setAttribute('aria-valuetext',b+' '+s.unit)
  q('#minus').disabled=b===s.lo
  q('#plus').disabled=b===s.hi
  const win=k=>k<0?'平手':s.actions[k]
  const [left,right]=pair
  put('#flip',left.winner===right.winner?'优选相同':left.winner<0||right.winner<0?'出现平手':'优选反转')
  put('#brief',brief(s.id,b,selected,gap))
  put('#lead','A '+win(left.winner)+'  /  B '+win(right.winner))
  put('#ha','A · '+s.a+s.unit);put('#hb','B · '+b+s.unit)
  q('#grid').innerHTML=s.actions.map((action,i)=>'<tr><th scope="row">'+action+'</th>'+
    pair.map(v=>'<td class="'+(v.winner===i?'win':'')+'">'+v.results[i].score+(v.winner===i?' ✓':'')+'</td>').join('')+'</tr>').join('')
  const runs=bands(s.id,gap)
  q('#bands').innerHTML=runs.map(v=>'<div data-win="'+v.winner+'">'+v.start+(v.start===v.end?'':'–'+v.end)+s.unit+'<br><b>'+win(v.winner)+'</b></div>').join('')
  const deviation=Math.abs(gap-240)
  put('#shift',s.id==='beat'&&gap!==175?'这次相隔 '+gap+' 毫秒，偏差 '+deviation+' 毫秒。'+
    (deviation>s.hi?'即使调到上限也只能中首拍。':deviation<=s.lo?'最小容差也能接住这两拍。':'容差调到 '+runs.at(-1).start+' 毫秒起，双拍得分超过长音。'):s.shift)
  lanes.forEach((lane,i)=>{
    const v=pair[i],result=v.results[selected]
    lane.querySelector('b').textContent=v.setting+s.unit+' · '+s.actions[selected]
    lane.querySelector('.why').textContent=result.why
    lane.querySelector('strong').textContent=result.score+' '+s.metric
  })
  cancelAnimationFrame(frame)
  const draw=t=>lanes.forEach((lane,i)=>paint(lane.querySelector('canvas'),s.id,pair[i].setting,selected,pair[i].results[selected],t))
  if(!motion || matchMedia('(prefers-reduced-motion: reduce)').matches)return draw(1)
  const origin=performance.now()
  function animate(now){
    const t=Math.max(0,Math.min(1,(now-origin)/1030))
    draw(t)
    if(t<1)frame=requestAnimationFrame(animate)
  }
  animate(origin)
}
function move(value){
  b=Math.max(s.lo,Math.min(s.hi,value));slider.value=b;show(false)
}
function act(choice){
  stopTap();selected=choice;show(true)
}
function tap(at){
  if(firstTap===null || at-firstTap>2000){
    stopTap('再点一下，目标间隔 240 毫秒')
    firstTap=at
    put('#tap','第二下')
    timer=setTimeout(()=>stopTap('超过 2 秒，请重新试打'),2010)
  }else{
    gap=Math.max(0,Math.round(at-firstTap))
    act(1)
  }
}
slider.oninput=()=>move(Number(slider.value))
q('#minus').onclick=()=>move(b-s.step)
q('#plus').onclick=()=>move(b+s.step)
q('#reset').onclick=()=>start(s)
choose.forEach((el,i)=>el.onclick=()=>act(i))
q('#tap').onpointerdown=e=>{if(e.isPrimary && e.button===0)tap(e.timeStamp)}
q('#tap').onclick=e=>{if(e.detail===0)tap(e.timeStamp)}
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey || e.repeat)return
  if(e.key==='1'||e.key==='2')act(+e.key-1)
  if(e.code==='Space'&&s.id==='beat'&&(e.target===document.body||e.target===q('#tap')||e.target===slider)){
    e.preventDefault();tap(e.timeStamp)
  }
})
start(scenes[0])
