;(function(){'use strict'
// 「潮汐邮局」原创离散实验。数值与收益均属本地设定，不使用任何原仓实现。
// 所有可变状态只含基本类型；下一步构造新对象。关卡答案从不传入策略搜索。
const designs=[
  {id:'store',tab:'备货',title:'给花留个位置',topic:'共享容量',settings:['小仓 2 格','大仓 3 格'],
    goal:'8 步装尽量多的礼盒。每盒用 1 木和 1 花，得 5 枚邮票。',unit:'枚',
    rule:'捞木最多拿 2 根，采花拿 1 朵。两种货共用仓位。缺空间就少拿，腾 1 格会损失一步。',
    author:'把分仓改成共享容量。让作者能看见采错货后，缺的材料还剩几个空位可放。',
    refs:['slots','kiln','recipe','weight','cancel']},
  {id:'map',tab:'渡岛',title:'先盖印还是先补水？',topic:'一次性补给',settings:['水袋 6 格','水袋 8 格'],
    goal:'从码头到归港。先收集至少 2 枚岛印，尽量带齐 3 枚。',unit:'印',
    rule:'每段耗 2 水。初次到绿泉补 4，不超过水袋上限。岛印各取一次，6 段内必须到港。',
    author:'先显示实际能补几格，再选走哪条路。改补给点时检查回头路和首次领取状态。',
    refs:['distance','light','rails','bridge','signal']},
  {id:'queue',tab:'造纸',title:'下一轮谁先回来？',topic:'弃牌回流',settings:['先弃先回','后弃先回'],
    goal:'9 次出牌。造纸 → 着色 → 寄出，每寄一张得 1 分。',unit:'分',
    rule:'从手中二选一。先补空位，再把用过的牌放进回收列。待抽用完才回流。缺原料也可出牌，但会空转。',
    author:'明确先抽后弃。用相同的前几手比较首次回流顺序，别把换序误判为多发了牌。',
    refs:['bag','token','chain']},
  {id:'proof',tab:'核验',title:'哪只船寄来的信？',topic:'有限核验',settings:['3 次提问','4 次提问'],
    goal:'匿名来信只属于一艘船。问是非题，排除其余船只。',unit:'问',
    rule:'每问一次花 1 次机会。只有一种解释时自动归档。少数船独有的记号能走捷径，也可能浪费最后一问。',
    author:'换证据后，检查每一种真实答案能否在预算内被确认。单个幸运结果不能证明所有题都有解。',
    refs:['forced','unique','line','exclude']},
  {id:'pay',tab:'开窑',title:'今天还值得开窑吗？',topic:'延后回本',settings:['营业 7 日','营业 10 日'],
    goal:'手上有 5 币，在闭市前赚尽量多的钱。',unit:'币',
    rule:'摆摊赚 4，连续摆摊只赚 1。寄售固定赚 2。开窑花 5 并占当天，隔天预热，再下一天起每天自动赚 2。最多两座。',
    author:'把开窑本金、空过一天的收益和预热时间分开。逐日核净现金，也比较不开窑的路线。',
    refs:['market','price','ice','shelf','refund']}
]
const ports=['码头','松岛','绿泉','花岛','灯岛','归港']
const edges=[[0,1],[0,2],[1,2],[1,3],[2,3],[2,4],[3,4],[3,5],[4,5]]
const boats=['青苔','白鹭','石榴','金桂','风铃','星河']
const marks=['红旗','双帆','船铃','星徽']
// 每个数字的一位代表一个可观察特征。星徽只有一艘船有。
const flags=[8,4,2,1,5,3]
const cards=['造纸','着色','寄出']
const has=(bits,i)=>Boolean(bits & (1<<i))
const indices=bits=>boats.map((_,i)=>i).filter(i=>has(bits,i))
function design(id){
  const d=designs.find(x=>x.id===id)
  if(!d)throw RangeError('未知场景')
  return d
}
function start(id,variant=0){
  design(id)
  if(![0,1].includes(variant))throw RangeError('未知档位')
  const common={id,variant,turn:0}
  switch(id){
    case 'store':return {...common,max:8,cap:2+variant,wood:0,bloom:0,sent:0}
    case 'map':return {...common,max:6,cap:6+2*variant,water:6+2*variant,place:0,seen:1}
    case 'queue':return {...common,max:9,hand:'02',draw:'1012',bin:'',paper:0,tint:0,sent:0,laps:0,waste:0}
    case 'proof':return {...common,max:3+variant,pool:63,asked:0,yes:0}
    case 'pay':return {...common,max:7+3*variant,cash:5,kilns:0,warm:0,market:false,rent:0}
  }
}
const stamps=s=>[1,3,4].filter(i=>has(s.seen,i)).length
function split(pool,q){
  const yes=indices(pool).filter(i=>has(flags[i],q)).reduce((a,i)=>a+(1<<i),0)
  return [pool^yes,yes]
}
const costs=new Map()
// 只在两个非空结果上递归。先取较坏分支，再选保证次数最小的提问。
function need(pool){
  if(!Number.isInteger(pool)||pool<=0||pool>63)throw RangeError('无有效候选')
  if((pool&(pool-1))===0)return 0
  if(costs.has(pool))return costs.get(pool)
  let min=Infinity
  for(let q=0;q<marks.length;q++){
    const [a,b]=split(pool,q)
    if(a&&b)min=Math.min(min,1+Math.max(need(a),need(b)))
  }
  costs.set(pool,min)
  return min
}
function value(s){
  switch(s.id){
    case 'store':return 5*s.sent
    case 'map':return s.place===5?stamps(s):0
    case 'queue':return s.sent
    case 'proof':return indices(s.pool).length===1?1:0
    case 'pay':return s.cash
  }
}
function actions(s){
  if(s.turn>=s.max)return []
  const row=(key,name,detail,ok=true)=>({key,name,detail,ok})
  switch(s.id){
    case 'store':{
      const free=s.cap-s.wood-s.bloom
      return [row(0,'捞木','+'+Math.min(2,free)+' 木',free>0),row(1,'采花','+1 花',free>0),
        row(2,'装盒','+5 邮票',s.wood>0&&s.bloom>0),row(3,'腾空',free<s.cap?'退 1 '+(s.wood?'木':'花'):'已空',free<s.cap)]
    }
    case 'map':{
      if(s.place===5||s.water<2)return []
      return edges.filter(e=>e.includes(s.place)).map(e=>{
        const k=e[0]===s.place?e[1]:e[0]
        const info=k===5?(stamps(s)>=2?'带印归港':'还缺岛印'):has(s.seen,k)?'走回旧路':k===2?'实补 '+Math.min(4,s.cap-s.water+2)+' 水':'取 1 印'
        return row(k,ports[k],info,k!==5||stamps(s)>=2)
      }).sort((a,b)=>a.key-b.key)
    }
    case 'queue':return Array.from(s.hand,(c,i)=>row(i,(i?'右 · ':'左 · ')+cards[c],
      c==='0'?'+1 纸':c==='1'?(s.paper?'纸换彩笺':'缺纸 · 空转'):(s.tint?'寄出彩笺':'缺彩笺 · 空转')))
    case 'proof':{
      if(value(s))return []
      return marks.map((mark,q)=>{
        const [a,b]=split(s.pool,q)
        return row(q,mark+'？',has(s.asked,q)?'已问':a&&b?'有 '+indices(b).length+' / 无 '+indices(a).length:'没有新信息',!!(a&&b))
      })
    }
    case 'pay':return [row(0,'摆摊',s.market?'+1 币':'+4 币'),row(1,'寄售','+2 币'),row(2,'开窑','−5 币',s.kilns+s.warm<2&&s.cash>=5)]
  }
}
function done(s){return !actions(s).some(a=>a.ok)}
function step(s,key,answer){
  const act=actions(s).find(a=>a.key===key)
  if(!act?.ok)throw RangeError('此步不可执行')
  const next={...s,turn:s.turn+1}
  let effect=act.detail
  switch(s.id){
    case 'store':
      if(key===0)next.wood+=Math.min(2,s.cap-s.wood-s.bloom)
      if(key===1)next.bloom++
      if(key===2){next.wood--;next.bloom--;next.sent++}
      if(key===3){if(s.wood)next.wood--;else next.bloom--}
      break
    case 'map':
      next.water-=2
      if(key===2&&!has(s.seen,2))next.water=Math.min(s.cap,next.water+4)
      next.seen|=1<<key
      next.place=key
      effect='−2 水，'+effect
      break
    case 'queue':{
      const c=s.hand[key]
      if(c==='0')next.paper++
      else if(c==='1'&&s.paper){next.paper--;next.tint++}
      else if(c==='2'&&s.tint){next.tint--;next.sent++}
      else next.waste++
      if(!next.draw){
        next.draw=s.variant?Array.from(s.bin).reverse().join(''):s.bin
        next.bin=''
        next.laps++
        effect+='，回流第 '+next.laps+' 次'
      }
      const drawn=next.draw[0]
      next.hand=key===0?drawn+s.hand[1]:s.hand[0]+drawn
      next.draw=next.draw.slice(1)
      next.bin+=c
      break
    }
    case 'proof':{
      if(!Number.isInteger(answer)||answer<0||answer>=boats.length||!has(s.pool,answer))throw RangeError('证词矛盾')
      const yes=has(flags[answer],key)
      next.pool=split(s.pool,key)[+yes]
      next.asked|=1<<key
      if(yes)next.yes|=1<<key
      effect=(yes?'有':'无')+'，剩 '+indices(next.pool).length+' 艘'
      break
    }
    case 'pay':{
      const trade=key===2?-5:key===1?2:s.market?1:4
      const income=2*s.kilns
      next.cash+=income+trade
      next.rent+=income
      next.market=key===0
      next.kilns+=s.warm
      next.warm=+(key===2)
      effect+='，窑收 '+income+'，余 '+next.cash
      break
    }
  }
  return {state:next,label:act.name,effect}
}
function replay(id,variant,path,answer=4){
  let state=start(id,variant)
  const events=[]
  for(const key of path){
    const turn=step(state,key,answer)
    events.push(turn)
    state=turn.state
  }
  return {state,events}
}
const memo=new Map()
// 返回最多可得分，或推理局最少还需几问才能保证确认。后者不读答案。
function plan(s){
  if(s.id==='proof'){
    const branches=actions(s).filter(x=>x.ok).map(x=>{
      const [a,b]=split(s.pool,x.key)
      return {key:x.key,result:1+Math.max(need(a),need(b))}
    })
    const result=need(s.pool)
    return {result,best:branches.filter(x=>x.result===result).map(x=>x.key),branches}
  }
  const signature=JSON.stringify(s)
  if(memo.has(signature))return memo.get(signature)
  const branches=actions(s).filter(a=>a.ok).map(a=>({key:a.key,result:plan(step(s,a.key).state).result}))
  const result=branches.length?Math.max(...branches.map(x=>x.result)):value(s)
  const info={result,best:branches.filter(x=>x.result===result).map(x=>x.key),branches}
  memo.set(signature,info)
  return info
}

// 原始动作序列保留。换档只重放仍然合法的前缀，不代选也不跳过。
function resume(id,variant,path,answer=4){
  let state=start(id,variant)
  const events=[]
  for(const key of path){
    if(!actions(state).some(a=>a.ok&&a.key===key))break
    const evt=step(state,key,answer)
    state=evt.state
    events.push(evt)
  }
  return {state,events,blocked:events.length<path.length?events.length+1:null}
}
function status(s){
  switch(s.id){
    case 'store':return '木 '+s.wood+' · 花 '+s.bloom+' · 邮票 '+value(s)
    case 'map':return ports[s.place]+' · 水 '+s.water+' · 岛印 '+stamps(s)+'/3'
    case 'queue':return '纸 '+s.paper+' · 彩笺 '+s.tint+' · 寄出 '+s.sent+' · 空转 '+s.waste
    case 'proof':return value(s)?'核验成功 · '+boats[indices(s.pool)[0]]:'剩 '+indices(s.pool).length+' 艘 · 需 '+need(s.pool)+' 问才稳妥'
    case 'pay':return '现金 '+s.cash+' · 窑收累计 '+s.rent+' · 明日窑收 '+2*s.kilns
  }
}
const pairs=[
  {id:'store',variant:1,a:'03120312',b:'01210212',otherWhy:'A 腾空再放花，能送出两盒。B 第二步仓满，原样切回大仓可以恢复全程。',why:'拿两根木后，第三格要留给花。腾空两次会少装一盒。换小仓后 B 路第二步已放不进花。'},
  {id:'map',variant:0,a:'2134',b:'12345',extendedA:'21345',otherWhy:'水袋加大后，先到绿泉也能带齐三枚归港。A 没有余水，B 还留两格。',why:'先补水会溢出两格。两条路都拿到三枚印，B 第二站补水才够回港。'},
  {id:'queue',variant:0,a:'000100011',b:'000100001',why:'只在第八手换边。改成后弃先回，两条路线的名次会互换，九手的最高分仍是三分。'},
  {id:'proof',variant:0,a:'301',b:'012',extendedA:'3012',otherWhy:'A 先问星徽，第四问才确定。B 先拆成两组，三问已确认。',why:'同一封信，先查稀有星徽会把五条可能留给两问。运气好可以一步认出，但不能保证。'},
  {id:'pay',variant:0,a:'0202010',b:'0201010',extendedA:'0202010101',extendedB:'0201010101',otherWhy:'两条路线都接着寄售、摆摊、寄售。第十天两窑赚到 45 币，单窑只有 42 币，名次交换。',why:'第四日多开一座窑，七日内只带来四币额外窑收，还会错过寄售。延长营业后再看回本。'}
]

function example(id,variant,side){
  const spec=pairs.find(e=>e.id===id)
  if(!spec||!['a','b'].includes(side))throw RangeError('未知示例')
  const raw=(variant!==spec.variant&&spec['extended'+side.toUpperCase()])||spec[side]
  const path=Array.from(raw,Number)
  return {path,...resume(id,variant,path,4)}
}

// 本地 SVG 插画。节点、货物、牌和船均由当前状态绘制，不承载暗中的判定。
function illustration(s){
  const colors={ink:'#123e45',sea:'#7fcdbf',gold:'#ffd154',paper:'#fff9e2',coral:'#f4694e',blue:'#2a7e8b'}
  const {ink,sea,gold,paper,coral,blue}=colors
  const rect=(x,y,w,h,fill,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>'
  const circle=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>'
  const line=(x,y,a,b,w,c,d='')=>'<path d="M'+x+' '+y+'L'+a+' '+b+'" fill="none" stroke="'+c+'" stroke-linecap="round" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>'
  const path=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>'
  const group=(x,y,str,k=1)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+str+'</g>'
  const label=(x,y,str,n=24,c=ink)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="'+n+'" font-weight="800" fill="'+c+'">'+str+'</text>'
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const flower=(x,y)=>group(x,y,repeat(6,i=>circle(Math.cos(i*Math.PI/3)*17,Math.sin(i*Math.PI/3)*17,13,coral))+circle(0,0,12,gold)+circle(0,0,5,ink))
  const wood=(x,y)=>group(x,y,rect(-31,-18,54,40,'#975338',7)+rect(-28,-19,50,19,'#d18849',4)+circle(24,1,21,'#794730')+circle(24,1,16,'#f3bd6d')+circle(24,1,9,'#a7673d')+circle(24,1,6,'#efac5f'))
  const letter=(x,y,k=1)=>group(x,y,rect(-39,-25,78,50,paper,6)+path('M-39 -21 L0 10 L39 -21 L39 -25 L-39 -25Z','#ffbe63')+circle(0,6,8,coral),k)
  const flag=(x,y,red=true)=>line(x,y,x,y-35,4,ink)+path('M'+x+' '+(y-35)+'l29 10 -29 10Z',red?coral:paper)
  const sail=(x,y,size=1)=>group(x,y,path('M0 0h-29L0 -41Z',paper)+path('M6 0h23L6 -34Z',gold)+path('M-42 5h84l-12 15h-58Z',ink)+rect(-32,6,65,5,coral),size)
  const gull=(x,y,k=1)=>group(x,y,circle(0,10,38,paper)+circle(12,-18,30,paper)+path('M28 -21L59 -10L29 -5Z','#e99424')+circle(20,-24,4,ink)+rect(-14,-48,53,12,ink,7)+rect(-7,-62,37,19,blue,7)+circle(13,-53,6,gold)+path('M-20 -9Q10 11 35 -3L30 12Q7 20 -20 3Z',coral)+letter(0,24,.65)+path('M-32 -2Q-52 12 -16 34L-8 29Z','#d9e8cf'),k)
  const waves=repeat(34,i=>rect((i*119)%589,(i*43)%248,17+i%4*9,4,'#b0e4cf',2))
  const bg=rect(0,0,600,252,sea)+waves
  let v=bg
  switch(s.id){
    case 'store':{
      v+=rect(0,0,600,76,'#ffcc79')+circle(454,53,39,paper)+path('M0 29L50 49L109 27L206 76H0ZM600 33L525 48L504 76H600Z',blue)
      v+=rect(0,188,600,64,'#aa6948')+repeat(10,i=>rect(i*64-6,194,60,60,'#d9985c',4))
      v+=rect(12,17,200,43,ink,19)+label(112,47,'空位 '+(s.cap-s.bloom-s.wood)+' / '+s.cap,25,paper)
      v+=gull(72,138,1.16)
      for(let i=0;i<s.cap;i++){
        const x=211+127*i
        v+=rect(x-57,84,114,126,ink,10)+rect(x-51,90,102,114,i<s.wood+s.bloom?'#f7df96':'#438787',9)
        v+=i<s.wood?wood(x-6,139):i<s.wood+s.bloom?flower(x,142):label(x,152,'空',26,'#ade3ce')
        v+=rect(x-50,179,100,25,'#e9a85c',4)+rect(x-38,185,76,6,'#bc6a3c',3)
      }
      if(s.cap===2)v+=sail(522,114,1.2)
      v+=repeat(s.sent,i=>letter(510-i*55,219,.68))
      break
    }
    case 'map':{
      const xy=[[56,117],[197,45],[188,180],[374,45],[393,180],[540,117]]
      for(const [a,b] of edges)v+=line(...xy[a],...xy[b],6,ink,'8 11')
      for(const [i,[x,y]] of xy.entries()){
        const passed=has(s.seen,i),here=s.place===i
        if(here)v+=circle(x,y,43,coral)
        v+=circle(x,y,35,passed?ink:paper)+circle(x,y,30,passed?'#3c8880':gold)
        if(here)v+=sail(x,y+5,.69)
        else if(i===2)v+=path('M'+x+' '+(y-22)+' q-31 38 0 41 Q'+(x+30)+' '+(y+16)+' '+x+' '+(y-22),'#3ba2b7')
        else if(i===0||i===5)v+=flag(x-10,y+16)
        else if(passed)v+=label(x,y+11,'✓',34,paper)
        else v+=group(x,y,flower(0,0),.72)
        v+=rect(x-42,y+34,84,33,here?coral:paper,13)+label(x,y+59,ports[i],24,ink)
      }
      break
    }
    case 'queue':{
      const chip=(x,y,n)=>rect(x,y,70,43,[paper,gold,coral][n],7)+label(x+35,y+30,cards[n],23)
      v+=rect(15,13,570,102,ink,12)
      v+=label(69,51,'待抽',24,paper)+label(69,96,'回收',24,paper)
      for(const [i,q] of [s.draw,s.bin].entries()){
        if(!q.length)v+=label(154,50+i*45,'空',22,sea)
        v+=Array.from(q,(n,j)=>chip(119+j*81,22+i*45,n)).join('')
      }
      v+=gull(78,193,.89)
      for(let i=0;i<2;i++){
        const c=s.hand[i],x=150+216*i
        v+=rect(x,130,193,102,ink,10)+rect(x+5,135,183,92,[paper,gold,coral][c],7)
        v+=label(x+39,190,i?'右':'左',23)+label(x+120,193,cards[c],32)
      }
      break
    }
    case 'proof':{
      for(let i=0;i<6;i++){
        const x=i%3*197+8,y=7+Math.floor(i/3)*123,live=has(s.pool,i)
        let g=rect(0,0,189,115,live?paper:'#4d8d87',11)
        g+=sail(45,46,.76)+label(127,44,boats[i],26,live?ink:paper)
        const attrs=['旗','帆','铃','星']
        g+=attrs.map((ch,j)=>rect(11+43*j,68,38,37,has(flags[i],j)?gold:'#c6e1d2',6)+label(30+43*j,95,has(flags[i],j)?ch:'−',23)).join('')
        if(!live)g+=rect(0,0,189,115,'#27575aaa',11)+line(21,100,160,13,7,paper)
        v+=group(x,y,g)
      }
      break
    }
    case 'pay':{
      v+=rect(0,0,600,121,'#ffca86')+circle(93,56,39,paper)+path('M0 108L126 34L202 95L330 41L410 99L499 58L600 109V125H0Z',blue)
      v+=rect(0,188,600,64,'#1e686a')+gull(80,148,1.32)
      for(let i=0;i<2;i++){
        const x=174+207*i,hot=i<s.kilns,warm=!hot&&i<s.kilns+s.warm
        v+=rect(x+115,25,40,86,ink,4)+rect(x+108,20,54,14,ink,5)
        if(hot||warm)v+=circle(x+123,9,8,paper)+circle(x+98,4,11,paper)
        v+=rect(x,62,179,134,ink,56)+rect(x+6,68,167,121,hot?coral:warm?gold:'#609994',49)+rect(x+51,107,77,82,ink,22)
        if(hot)v+=group(x+90,139,path('M-8 -21Q-48 33 0 40Q53 33 10 -32L4 -1Z',gold))
        v+=label(x+90,233,hot?'每日 +2':warm?'明日预热':'空窑',24,paper)
      }
    }
  }
  return '<svg viewBox="0 0 600 252" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+v+'</svg>'
}

const references={"split":"split · openclawaimac/godot-factory-core-lite　分流节点只暂存一件，推出失败则保留并标记阻塞。","kiln":"kiln · chandanritvik/factory-game　断电暂停，缺矿清进度，出口满则卡在一个生产周期。成功出货才扣矿。","arm":"arm · rlwq/FlowControl　半圈门槛 10 进度单位，每次更新加收到的供电量。拿到一件才转送，送出后才返回。","slots":"slots · zerone0x/beltworks　玩家库存常量 40 格。可容件数按空格的整叠容量加同种物品余量计算。","chain":"chain · BuggedButPlayable/seed118　上游被占时收集阻塞链，倒序执行搬运，下游先腾位。","relay":"relay · technicallycarson/cinderline　电缆可达距离常量 7.5 格。中继连接上限 5，连边时检查两端度数。","market":"market · shkarsmode/infinity-factory　售价除以 1 加饱和量与深度的比值，整单按出货前价格，卖后增加饱和，随时间指数衰减。","recipe":"recipe · QuantumMidnightStudio/InventorySystemPlugin　配方逐项查库存，缺项或数量不足就排除该配方。","level":"level · heinrichAdams/Niu-Petra　升级要求严格超过经验线，初始门槛 18。升级后经验重置为 1，新门槛为等级乘 18。","merge":"merge · Josefinolis/mobile-civ-merging-game　相同正等级且低于上限才能合并。清空来源格，在目标格升级。","busy":"busy · sromic1990/CityBuilder　位置映射至网格，放置先检查目标是否占用。","town":"town · MatijaMasek/CityBuilder　小农场用 1 木换 1 粮。小屋用 1 粮和 1 木增 1 工，小市场消耗 1 工和 1 粮增 1 币。","bag":"bag · vib80/baseball-deck-game　牌袋还有牌就继续拿，空时才把弃牌洗回，双空则提前停止。","forced":"forced · JamesPortman/beyond-doubt　按条件保留符合的模型，跨模型交集得到必然成立的格。","unique":"unique · NPLMSHJTR/nonogram-lab　求解至多找 2 个解，搜索预算 50000。只收恰好一解并且与预设解一致的题。","line":"line · VideoGameOutlaw/tessera　逐格计算填与空是否有可行前缀和后缀支撑。","bridge":"bridge · acroca/pwagames　两条桥在内部正交相交就形成排斥，先架一条会约束另一条。","rails":"rails · Wsh7Ash/rail-tangle　逐格追踪轨道，进入端口不匹配或重复经过坐标则拒绝这条路线。","signal":"signal · The-XSS-Rat/railyard　待发车辆到指定时刻后移动，目标格红灯会留在原格等待。","light":"light · mauArtavia/FairyLights　移动时钟消耗能量，补给按缺口的比例恢复。比例为零或非法值不加能量。","distance":"distance · navyoo2006/chestQuest　位移按欧氏距离算，消耗为距离乘能量系数。","exclude":"exclude · bstnfrmry/hanabi　提示既标记符合的牌，也把未命中牌的对应属性排除。","token":"token · laichao2018/HanabiGame　问提示花 1，弃牌回 1，提示满 8 时禁止弃牌。","cancel":"cancel · ExpressoBits/inventory-system　在完成才扣料的模式下，输入变化会复核配方，缺料取消排队制作。","ice":"ice · quangphung218/coffee-shop-tycoon-3d　制冰升级仅对冰生效，成本降幅上限 90%。合计材料成本后取整。","price":"price · artinbahmani/merchant-tycoon　下一间成本按倍率的已拥有次数增长。达到每个里程碑时收益倍率再翻倍。","shelf":"shelf · ChrisAkridge/Supermarket　每次升级等级加一，价格乘倍率。对应产出量用等级线性计算。","refund":"refund · traderxael/pueblo-loco　卖掉建筑返成本一半向下取整，随后移除实体并更新任务。","weight":"weight · peroksai2-arch/Stockpile　正重量上限下，根据剩余重量与单位重量算可装的整件数，并受请求量限制。"}
const el=id=>document.getElementById(id)
const put=(id,text)=>{el(id).textContent=text}
const pressed=(button,on)=>button.setAttribute('aria-pressed',String(on))
let id='store',variant=1,path=[],answer=4,assist=false,visible=0
const labels=['甲','乙','丙','丁','戊','己']
const tabs=designs.map(d=>{
  const button=document.createElement('button')
  button.textContent=d.tab
  button.onclick=()=>{id=d.id;variant=pairs.find(p=>p.id===id).variant;answer=4;assist=false;path=[];render()}
  document.querySelector('nav').append(button)
  return button
})
const outcomes=s=>s.id==='proof'?(value(s)?'已确认':'未确认'):value(s)+design(s.id).unit
function render(note=''){
  const d=design(id),result=resume(id,variant,path,answer),s=result.state
  visible=result.events.length
  const main=document.querySelector('main')
  main.classList.toggle('ongoing',visible>0)
  if(!visible){main.classList.remove('showrules');el('explain').setAttribute('aria-expanded','false');put('explain','规则')}
  const finished=done(s),opt=plan(s),ex=pairs.find(p=>p.id===id)
  const last=result.events.at(-1),order=result.events.map(e=>e.label)
  const legal=actions(s)
  const names=legal.filter(a=>opt.best.includes(a.key)).map(a=>a.name).join(' 或 ')
  const remain=s.max-s.turn
  tabs.forEach((tab,i)=>pressed(tab,designs[i]===d))
  put('tag','0'+(designs.indexOf(d)+1)+' / '+d.topic+(id==='proof'?' · 信件 '+labels[(answer+2)%6]:''))
  document.querySelector('h1').textContent=d.title
  document.querySelector('.goal').textContent=d.goal
  document.querySelector('.rule').textContent=d.rule
  for(let i=0;i<=1;i++){put('v'+i,d.settings[i]);pressed(el('v'+i),variant===i)}
  el('picture').innerHTML=illustration(s)
  el('picture').role='img'
  el('picture').setAttribute('aria-label',id==='proof'?indices(s.pool).map(i=>boats[i]+'有'+marks.filter((m,q)=>has(flags[i],q)).join('和')).join('，'):status(s))
  put('status',status(s));put('turn',s.turn+' / '+s.max+(id==='pay'?' 日':id==='proof'?' 问':' 步'))
  let help=''
  if(id==='store')help='木和花各占一格。腾空优先退木，不给邮票。'
  if(id==='map')help='珊瑚圈标当前位置，打勾的岛已盖印。绿泉'+(has(s.seen,2)?'已经用过。':'只补一次。')
  if(id==='queue')help='待抽从左取，回收从左往右记录。当前已回流 '+s.laps+' 次。'
  if(id==='proof')help='黄格表示有这项标记。旗、帆、铃、星分别指红旗、双帆、船铃、星徽。'
  if(id==='pay')help='现金包含本金。窑收在当天行动后入账，不能用来支付当天开窑费。'
  put('help',help)
  el('actions').replaceChildren()
  for(const a of legal){
    const b=document.createElement('button')
    b.dataset.key=a.key
    b.disabled=!a.ok
    const delta=opt.branches.find(x=>x.key===a.key)
    const cap=assist&&delta?(id==='proof'?' · 最多 '+delta.result+' 问':' · 终局至多 '+delta.result):''
    if(assist&&opt.best.includes(a.key)&&!(id==='map'&&!opt.result))b.className='best'
    b.textContent=a.name
    const detail=document.createElement('small')
    detail.textContent=a.detail+cap
    b.append(detail)
    b.onclick=()=>{path=path.slice(0,visible);path.push(a.key);render()}
    el('actions').append(b)
  }
  el('actions').hidden=finished
  el('result').hidden=!finished
  if(finished){
    const best=plan(start(id,variant)).result
    const verdict=id==='proof'?(value(s)?'已确认来信，剩 '+remain+' 问。':'还有多种解释。撤一步，试试更能区分船只的问题。'):
      id==='map'&&s.place!==5?'没能回港，印章未寄出。撤一步，留够回程水量。':
      '本局 '+outcomes(s)+' · 同档最高 '+best+d.unit+'。'+(value(s)===best?'已达到上限。':'撤一步，试试新走法。')
    put('result',verdict)
  }
  el('new').hidden=id!=='proof'
  el('undo').disabled=!visible
  pressed(el('assist'),assist)
  put('assist',assist?'藏提示':'看后果')
  const base=last?last.label+'　'+last.effect:'选一个动作开始。换档会重放你已走的步骤。'
  const suggestion=!assist||finished?'':id==='proof'?'　最坏还要 '+opt.result+' 问。'+(opt.result>remain?'剩余机会已不够保证成功。':'可以问 '+names):
    '　'+(opt.result===0&&id==='map'?'这条路已无法带印回港。':'想达到 '+opt.result+d.unit+'，下一步可选 '+names+'。')
  put('callout',result.blocked?'原路线第 '+result.blocked+' 步'+(finished?'前本局已结束。':'已不可执行。')+'已停在最后有效位置。切回可恢复。':(note||base)+suggestion)
  el('tape').replaceChildren()
  if(!visible)put('tape','还没出发')
  for(const [i,evt] of result.events.entries()){
    const item=document.createElement('button')
    const n=document.createElement('b');n.textContent=i+1;item.append(n)
    item.append(document.createTextNode(evt.label+(id==='proof'?evt.effect[0]:'')))
    item.title=evt.effect
    item.onclick=()=>{path=path.slice(0,i+1);render()}
    el('tape').append(item)
  }
  const other=resume(id,1-variant,path.slice(0,visible),answer)
  put('recap',visible?'同样的操作换到「'+d.settings[1-variant]+'」'+(other.blocked?'，第 '+other.blocked+' 步前停止。':'，'+status(other.state)+'。'):'')
  for(const key of ['a','b']){
    const trial=example(id,variant,key)
    put(key,key.toUpperCase()+' · '+(trial.blocked?'第 '+trial.blocked+' 步受阻':outcomes(trial.state)))
  }
  put('why','当前为「'+d.settings[variant]+'」'+(id==='proof'?'。示例用信件甲':'')+'。'+((variant!==ex.variant&&ex.otherWhy)||ex.why))
  const answerInfo=id==='proof'?' · 信件'+labels[(answer+2)%6]:''
  const tape=result.events.map(e=>e.label+(id==='proof'?e.effect[0]:'')).join(' → ')
  const outcome=finished?(id==='proof'?outcomes(s):'结算 '+outcomes(s)):(id==='proof'?'最坏需 '+opt.result+' 问':'剩余最优结算 '+opt.result+d.unit)
  put('ticket',d.topic+' · '+d.settings[variant]+answerInfo+'。'+(tape||'尚未行动')+'。'+status(s)+'。'+outcome+'。'+(result.blocked?'原路线第 '+result.blocked+' 步已不可用。':'')+el('recap').textContent)
  put('author',d.author)
  el('refs').replaceChildren()
  for(const key of d.refs){
    const p=document.createElement('p')
    p.textContent=references[key]
    el('refs').append(p)
  }
}
for(const key of ['a','b'])el(key).onclick=()=>{
  answer=4;path=example(id,variant,key).path
  render('示例 '+key.toUpperCase()+' 已走完。点记录中的步骤可以重走后半程。')
}
for(let i=0;i<=1;i++)el('v'+i).onclick=()=>{variant=i;render()}
el('explain').onclick=()=>{
  const show=document.querySelector('main').classList.toggle('showrules')
  el('explain').setAttribute('aria-expanded',String(show))
  put('explain',show?'收起':'规则')
}
el('reset').onclick=()=>{path=[];render()}
el('undo').onclick=()=>{path=path.slice(0,visible-1);render()}
el('assist').onclick=()=>{assist=!assist;render()}
el('new').onclick=()=>{path=[];answer=(answer+1)%6;render()}
render()

})()
