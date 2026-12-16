'use strict'
;(()=>{
// 潮田工程站。所有局内系数均为本批自设。决策、预览和结算只传值，不计时。
const books=[
  {key:'span',tab:'架桥',title:'潮田五渡',unit:'渡',n:5,goal:15,
   task:'修好五处渡口，赚到 15 枚贝币。',
   tip:'前几座桥能多收几次租。最后一座只能收一次。',
   rule:'每轮建一座。土堤立得 2 币，但这块田永久断水。架桥先花 1 币，每次涨潮每座桥收 1 币，包括本轮。起始有 2 币。'},
  {key:'dive',tab:'返航',title:'蓝湾捞珠',unit:'步',n:7,goal:5,
   task:'带回价值 5 币的珍珠，抵港才算数。',
   tip:'下潜两层再捞大珠。返程每一步也按新重量扣氧。',
   rule:'限 7 步，起始 11 氧。每步耗 1 加动作后的总重量。每层小珠各一颗，重 1 值 2。深层另有大珠，重 2 值 5。限重 3，首次回港结束。超时仍在海上则不得分。恰好用完可入港，途中用完则失货。'},
  {key:'press',tab:'转产',title:'海藻染坊',unit:'班',n:6,goal:10,
   task:'六班赚 10 币。第 3 班起蓝染涨价。',
   tip:'趁换模补原料。半批时换色会丢掉这半批。',
   rule:'开工两次用 1 份料出一批。赶工用 2 份料当场出一批并清进度，下班必须换模或整备。换模翻色、补 1 份、清半批和过热。整备补 1 份并保留进度。前两班红蓝价 2 / 1，之后 1 / 4。'},
  {key:'woods',tab:'护林',title:'风铃苗圃',unit:'季',n:5,goal:8,
   task:'五季收 8 捆木头，幼苗需要一季长大。',
   tip:'先留一季让四角发芽，再采伐。浅绿幼苗还不会结籽。',
   rule:'顺序由上到下、同排从左到右。每棵成树值 1 捆。采后空格若紧邻至少两棵成树则发芽，只看上下左右。先前的幼苗在判定后才长大。'},
  {key:'pool',tab:'围塘',title:'盐贝小港',unit:'潮',n:5,goal:10,
   task:'用两块石料围住恰好两格水，收 10 篮贝。',
   tip:'先堵北口，再看东侧。堵内口能捡小贝，却会把水塘挤窄。',
   rule:'每潮放或收回一块石料，也可守潮不动。泉眼沿上下左右灌水，通到边缘无收成。封住两格每潮 3 篮，一格仅 1 篮。首次堵内口立即捡 2 篮。泉眼自身算一格。'}
]
function start(i){
  const spec=books[i]
  if(!spec) throw RangeError('unknown chart')
  return {i,t:0,score:0,end:'',...[
    {score:2,roads:[]},
    {air:11,d:0,mass:0,value:0,got:[]},
    {blue:false,hot:false,raw:3,half:0},
    {trees:[0,2,0,2,0,2,0,2,0]},
    {gates:[],gift:true}
  ][i]}
}
function neighbors(p,w,h){
  return [p-w,p+w,...(p%w?[p-1]:[]),...((p+1)%w?[p+1]:[])].filter(x=>x>=0&&x<w*h)
}
const rocks=[6,8,11,17,18], gates=[7,13,14]
function water(s){
  const block=new Set([...rocks,...s.gates]), queue=[12]
  for(const p of queue)for(const q of neighbors(p,5,5))
    if(!block.has(q)&&!queue.includes(q))queue.push(q)
  return {wet:queue,open:queue.some(p=>p<5||p>=20||p%5===0||p%5===4)}
}
function nextTrees(a){
  return a.map((v,p)=>v?2:Number(neighbors(p,3,3).filter(q=>a[q]===2).length>=2))
}
function price(s){return s.t<2?(s.blue?1:2):(s.blue?4:1)}
function steps(s){
  if(s.end)return []
  const action=(name,note,off=false)=>({name,note,off:!!off})
  switch(s.i){
    case 0:return [action('填土堤','立得 2 币'),action('架木桥','先付 1 币',s.score<1)]
    case 1:return [
      action('下潜','深一层',s.d>=2),
      action('捞小珠','重 1 · 值 2',!s.d||s.got.includes(s.d)||s.mass>=3),
      action('捞大珠','重 2 · 值 5',s.d!==2||s.got.includes(3)||s.mass>1),
      action('上浮','浅一层',!s.d)]
    case 2:return [
      action('开工',s.half?'完工用 1 料':'完成半批',s.hot||!s.raw),
      action('赶工','用 2 料出货',s.hot||s.raw<2),
      action(s.blue?'换红模':'换蓝模','补料清进度'),
      action('整备','补料留进度')]
    case 3:{const n=s.trees.filter(v=>v===2).length
      return [action('采一棵','收 1 捆',n<1),action('采两棵','收 2 捆',n<2),action('养林','暂缓采伐')]}
    case 4:return [...gates.map((p,k)=>{
      const has=s.gates.includes(p)
      return action((has?'拆':'堵')+['北口','内口','外口'][k],has?'回收 1 石':k===1&&s.gift?'捡 2 篮':'用 1 石',!has&&s.gates.length===2)
    }),action('守潮','保留堤岸')]
  }
}
function play(s,k){
  const a=steps(s)[k]
  if(!a||a.off||!Number.isInteger(k))throw RangeError('不能执行这个动作')
  const now={...s}
  let gain='',due='',pay=0
  if(s.i===0){
    now.roads=[...s.roads,k]
    now.score+=k?-1:2
    gain=k?'付 1 币，桥下仍能灌溉。':'收 2 币，这处田断水。'
    pay=now.roads.filter(Boolean).length
    due='涨潮收租 '+pay+' 币，尚有 '+(4-s.t)+' 轮。'
  }else if(s.i===1){
    if(k===0||k===3)now.d+=k===0?1:-1
    else {
      now.got=[...s.got,k===2?3:s.d]
      now.mass+=k===1?1:2
      now.value+=k===1?2:5
    }
    const cost=1+now.mass, left=now.air-cost,need=now.d*cost
    gain=now.d?'船货值 '+now.value+' 币，尚未入账。':'进入港口，等候验氧。'
    due='耗 '+cost+' 氧。'+(left<0||(!left&&now.d)?'缺氧，整船失货。':!now.d?'安全交货 '+now.value+' 币。':s.t===6?'未及时到港，货物无收益。':'余 '+left+'，返港需 '+need+'。'+(left<need?'回程氧气不足！':now.d>6-s.t?'来不及返航！':''))
  }else if(s.i===2){
    if(k<2){
      now.half=k===1?0:1-s.half
      now.raw-=k===1?2:1-now.half
      now.hot=k===1
      if(!now.half)now.score+=price(s)
      gain=now.half?'完成半批，尚未扣料。':'出货收 '+price(s)+' 币，耗 '+(k===1?2:1)+' 料。'
    }else{
      now.raw++
      now.hot=false
      if(k===2){now.blue=!s.blue;now.half=0}
      gain='补 1 料，'+(k===2&&s.half?'原来的半批作废。':k===2?'切换染料。':'保留工序进度。')
    }
    due=s.t===5?'本班收工，不再生产。':now.hot?'下班过热，只能换模或整备。':'下班单价 '+price({...now,t:s.t+1})+' 币，'+(now.raw?'可以开工。':'缺料，要先补料。')
  }else if(s.i===3){
    now.trees=s.trees.slice()
    const n=[1,2,0][k]
    for(let j=0;j<n;j++)now.trees[now.trees.indexOf(2)]=0
    now.score+=n
    gain=n?'取木 '+n+' 捆，空位等待结籽。':'保留所有母树。'
    const b=nextTrees(now.trees)
    due='下季新芽 '+b.filter(v=>v===1).length+' 棵，可采 '+b.filter(v=>v===2).length+' 棵。'
  }else{
    if(k!==3){
      const p=gates[k],removed=s.gates.includes(p)
      now.gates=removed?s.gates.filter(v=>p!==v):[...s.gates,p]
      gain=removed?'收回 1 石。':'放下 1 石。'
      if(!removed&&k===1&&s.gift){now.gift=false;now.score+=2;gain+='捡到 2 篮。'}
    }else gain='保持当前堤岸。'
    const {open,wet}=water(now)
    pay=open?0:wet.length===2?3:1
    due=open?'水仍通海，下潮没有收成。':'封住 '+wet.length+' 格，下潮收 '+pay+' 篮。'
  }
  const next={...now,t:s.t+1,score:now.score+pay}
  if(s.i===1){
    next.air-=1+now.mass
    if(next.air<0||(!next.air&&next.d)){next.end='缺氧失货';next.air=next.mass=next.value=0}
    else if(!next.d){next.score=next.value;next.mass=next.value=0;next.end='到港'}
  }
  if(s.i===1&&!next.end&&next.t===7){next.end='未及时到港';next.mass=next.value=0}
  if(s.i===3)next.trees=nextTrees(now.trees)
  if(!next.end&&next.t===books[s.i].n)next.end='收工'
  return {name:a.name,gain,due,now,next}
}
function replay(i,path){
  let s=start(i)
  for(const c of path)s=play(s,Number(c)).next
  return s
}

const paths=[
  ['00000','11000','座座填堤','前两座架桥','把钱花在最能收租的前两处。'],
  ['01023','00233','沿路扫货','直取大珠','少装一颗就能省下后续每一步的氧。'],
  ['131303','200001','只赶红染','提前换蓝','涨价前就换模，低价班用来做半批。'],
  ['11122','21111','先采见底','养一季再采','先让四角长芽，多出一季的采伐量。'],
  ['01333','02333','先捡小贝','放宽一格','外口用石量相同，却能多围一格。']
]

// 每条路线相较 B 只改一次输入，所有后续动作相同。
const singles=[
  ['01000','第 1 渡改填堤','眼前多 3 币，五潮共少 5 币租。'],
  ['00133','第 3 步改小珠','轻一份，返港余 3 氧，但少赚 3 币。'],
  ['300001','第 1 班改整备','同样补料，错过蓝染的三次高价出货。'],
  ['22111','第 2 季再养林','多等一季，没有空格可以再发芽。'],
  ['01333','第 2 潮改内口','先捡 2 篮，之后四潮少收 8 篮。']
]

// 原创矢量零件和分层画面。所有坐标均在本地逻辑画布内。
function scene(s){
  const night=s.i===1, ink='#164751',gold='#ffd165',leaf='#27836d',foam='#fff8db',coral='#eb6944'
  const path=(d,c,w=0)=>'<path d="'+d+'" '+(w?'stroke="'+c+'" stroke-width="'+w+'" fill="none"':'fill="'+c+'"')+'/>'
  const oval=(x,y,r,h,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+h+'" fill="'+c+'"/>'
  const box=(x,y,w,h,c,r=3)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
  const at=(x,y,f,body,c='')=>'<g transform="translate('+x+' '+y+') scale('+f+')"><g class="'+c+'">'+body+'</g></g>'
  const arr=(n,fn)=>Array.from({length:n},(_,j)=>fn(j)).join('')
  const word=(x,y,txt,c,size=20)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-weight="800" font-size="'+size+'" fill="'+c+'">'+txt+'</text>'
  const sign=(x,y,t,bg=ink,c=foam)=>box(x-17,y-17,34,34,bg,12)+word(x,y+7,t,c,21)
  const tree=(x,y,f=1,light=false)=>at(x,y,f,oval(2,0,23,6,'#19585955')+box(-4,-41,8,42,'#92583c')+oval(0,-47,23,31,light?'#86ac43':leaf)+oval(-6,-54,17,22,light?'#c4db57':'#41aa77')+path('M-12 -62l5 -6m-9 16 3 -4','#d7eca1',3)+oval(11,-41,5,5,gold)+oval(-8,-34,4,4,coral))
  const house=(x,y,f=1)=>at(x,y,f,box(-38,-54,76,54,foam)+box(14,-43,24,43,'#e5b96c')+box(-10,-26,20,26,ink,7)+box(-29,-30,10,14,'#59b7bc')+path('M-48 -44L-23 -79H25L48 -44Z',coral)+path('M-48 -44L-23 -79L0 -44Z',foam)+path('M-48 -44H47',ink,4)+oval(-23,-56,5,5,leaf))
  const boat=(x,y,f=1)=>at(x,y,f,oval(0,0,57,7,'#13596d66')+box(-17,-43,40,29,foam,5)+box(-8,-37,20,12,ink)+path('M-5 -43V-72',ink,4)+path('M-4 -72L25 -65L-4 -56Z',gold)+path('M-53 -23H51L34 -2H-32Z',coral)+path('M-42 -12H39',foam,4)+oval(-27,-24,7,7,gold),'bob')
  const waves=(base,color)=>arr(23,j=>path('M'+(j*193%590-10)+' '+(base+j*43%(317-base))+'q8 4 19 -1t16 0',color,2))
  const pearl=(x,y,f=1)=>at(x,y,f,path('M-23 0Q0 36 23 0Z',coral)+oval(0,-3,14,14,'#ffa8a5')+oval(-3,-6,11,11,foam)+oval(-5,-9,5,5,'#fff'))
  const sky='<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#85d4df"/><stop offset="1" stop-color="#fff0bd"/></linearGradient><linearGradient id="sea" x2="0" y2="1"><stop stop-color="#41babc"/><stop offset="1" stop-color="#155371"/></linearGradient></defs>'+box(0,0,600,320,'url(#sky)')+oval(462,63,37,37,foam)
    +arr(4,j=>at(55+j*169,34+j%3*17,.7+j%2*.35,oval(0,0,28,12,'#ffffffba')+oval(28,3,29,9,'#ffffffbf')+oval(8,-9,18,16,'#ffffffcd')))
    +path('M0 83L57 65L138 117L227 72L302 108L377 78L448 120L570 74L600 87V175H0Z','#68aeb0')
    +path('M0 118Q72 94 147 133T302 120T461 132L600 98V180H0Z','#368383')
    +path('M286 42q9 -3 12 7q4 -10 14 -10m24 16q7 -1 10 5q4 -8 11 -7',ink,3)
  let draw=sky+box(0,145,600,175,'url(#sea)',0)+waves(153,'#c7f4d9aa')
  if(s.i===0){
    draw+=path('M0 118Q160 100 300 130T600 92V200L0 201Z','#69983c')
    draw+=house(55,137,.75)+tree(104,160,.8)+house(539,137,.85)+tree(474,143,.8)+tree(583,126,.7)
    draw+=arr(5,j=>at(68+j*116,0,1,
      box(-50,136,100,67,'#92603e',12)+box(-50,131,100,57,s.roads[j]===0?'#dcb769':'#aacf5a',12)
      +arr(3,f=>path('M-40 '+(152+f*11)+'h78',s.roads[j]===0?'#be884a':'#76ae57',5))
      +(s.roads[j]===0?path('M-28 156l9 8 -9 8m36 -7l7 -13 12 7','#98623e',3):tree(0,169,.62,true))))
    draw+=path('M0 266Q130 250 260 268T600 244V320H0Z','#eec47a')+path('M0 278Q150 256 320 281T600 256V320H0Z','#a5c95a')
    draw+=arr(5,j=>at(68+j*116,0,1,
      s.roads[j]===1?box(-32,186,64,88,ink)+arr(6,k=>box(-30,187+14*k,60,12,'#edac5c'))+path('M-30 183v83m60 -83v83',foam,5)+sign(0,231,'桥')
      :s.roads[j]===0?path('M-30 185L-43 275H43L30 185Z','#ac7949')+path('M-29 185L-38 266H38L29 185Z','#e7b064')+sign(0,231,'堤')
      :j===s.roads.length?box(-35,190,70,81,'#ffffff38',13)+'<rect x="-35" y="190" width="70" height="81" rx="13" fill="none" stroke="#fff7bf" stroke-width="4" stroke-dasharray="8 7"/>'+sign(0,231,j+1,gold,ink)
      :sign(0,231,j+1,'#116474',foam)))
    draw+=arr(15,k=>oval(19+k*44,298+8*Math.sin(k),6,3,'#83af50'))
  }
  if(night){
    draw=sky+box(0,97,600,223,'url(#sea)',0)+waves(115,'#8addc566')+boat(300,100,.88)
    draw+=path('M0 288L61 251L103 277L216 256L257 296L345 282L411 300L548 242L600 269V320H0Z','#154555')
    draw+=arr(10,j=>path('M'+(j%2?j*11:595-j*12)+' 310q-30 -51 1 -'+(49+j*7),j%3?'#21856f':'#39a795',9))
    draw+=path('M300 109V257','#8cdbd6',3)
    for(const [j,t] of ['港','浅','深'].entries())draw+=sign(55,73+j*89,t)
    for(const j of [1,2])if(!s.got.includes(j))draw+=pearl(201,85+j*89,1)
    if(!s.got.includes(3))draw+=pearl(425,251,1.7)
    draw+=arr(11,j=>oval(125+j*35,110+j*47%139,3+j%3,3+j%3,'#f1fff670'))
    const y=86+86*s.d
    draw+=at(300,y,1,box(-21,-31,38,17,coral)+path('M-20 0L-50 -23V18Z',coral)+box(-35,-23,77,46,gold,23)+oval(15,0,17,17,ink)+oval(15,0,12,12,'#8cdadf')+oval(19,-5,4,4,foam)+arr(s.mass,j=>box(-24+j*15,23,13,16,coral)))
  }
  if(s.i===2){
    const dye=s.blue?'#147cbe':'#dc5940'
    draw+=tree(39,177,1.25)+tree(559,161,1.2,true)+house(485,165,.75)
    draw+=path('M0 225L600 202V320H0Z','#ab6c41')+arr(7,j=>path('M0 '+(229+j*16)+'l600 -22','#e4a85d',13))
    draw+=box(117,92,337,143,foam)+box(388,37,35,58,coral)+box(383,34,45,14,ink)+path('M84 106L154 43H407L471 106Z','#17676c')
    draw+=arr(7,j=>path('M'+(159+j*39)+' 54l-24 42','#33827f',9))+box(174,102,198,27,ink)
    draw+=arr(5,j=>box(185+j*36,125,33,42+Math.sin(j*2)*9,dye,5))
    draw+=box(168,183,225,84,'#754f3e',12)+arr(8,j=>box(172+j*27,185,24,79,'#ce8248'))+oval(281,184,112,21,ink)+oval(281,185,104,16,dye)+oval(251,181,37,4,foam)
    draw+=arr(s.hot?6:2,j=>oval(202+j*34,166-j%3*10,5+j%3,5+j%3,foam))
    draw+=arr(s.raw,j=>at(56+(j%3)*37,260-32*Math.floor(j/3),1,box(-19,-30,36,30,leaf)+path('M-12 -26L10 -5M12 -26L-10 -5',gold,4)))
    draw+=at(482,229,1,box(-52,-55,104,87,ink,10)+word(0,-23,s.blue?'蓝染':'红染',foam,22)+word(0,12,price(s)+' 币',gold,27))
    draw+=box(181,219,199,30,ink,13)+word(280,242,s.hot?'过热':s.half?'半批':'待开工',foam,21)
  }
  if(s.i===3){
    draw+=house(83,166,.9)+tree(32,170,.8)+tree(505,164,1.25)+tree(553,169,.86,true)+boat(94,246,.72)
    draw+=arr(9,p=>{const r=Math.floor(p/3),x=300+(p%3-r)*74,y=106+(p%3+r)*42
      return at(x,y,1,path('M-72 0L0 41L72 0V13L0 55L-72 13Z','#865434')+path('M-72 0L0 -40L72 0L0 40Z',s.trees[p]?'#9dc951':'#dca566')+path('M-38 3L-5 23M-14 -7L22 14M-1 -22L36 -2','#f4d785',4)+(s.trees[p]===2?tree(0,9,.94):s.trees[p]?tree(0,7,.47,true):''))})
  }
  if(s.i===4){
    const {wet}=water(s)
    draw+=house(63,154,.97)+tree(119,164,.88,true)+boat(511,229,.78)
    draw+=arr(25,p=>at(300+(p%5-2)*54,46+55*Math.floor(p/5),1,box(-26,-23,52,54,'#11586e',8)+box(-26,-26,52,50,wet.includes(p)?'#5dd5db':'#e7bf73',8)
      +(rocks.includes(p)||s.gates.includes(p)?path('M-24 12L-17 -17L-5 -24L12 -18L23 9L12 20H-13Z',rocks.includes(p)?'#61777a':'#9f4e39')+path('M-15 -16L-5 -22L11 -16L2 -8Z',foam):wet.includes(p)?path('M-15 1q5 6 12 0t15 0',foam,3):'')
      +(gates.includes(p)?sign(0,-2,['北','内','外'][gates.indexOf(p)],s.gates.includes(p)?coral:gold,ink):p===12?sign(0,-3,'泉'):'')
    ))
  }
  return '<svg aria-hidden="true" viewBox="0 0 600 320" stroke-linejoin="round" stroke-linecap="round">'+draw+'</svg>'
}

const $=id=>document.getElementById(id)
const runs=books.map(()=>({path:'',k:null,route:null}))
let i=0
function facts(s){
  const count=n=>s.trees.filter(v=>v===n).length
  switch(s.i){
    case 0:return ['已修 '+s.roads.length+'/5','桥 '+s.roads.filter(Boolean).length+' 座','断水 '+s.roads.filter(x=>!x).length+' 田']
    case 1:return ['氧 '+s.air,'水深 '+s.d,'载重 '+s.mass+'/3','货值 '+s.value]
    case 2:return ['料 '+s.raw,(s.blue?'蓝':'红')+'染 '+price(s)+' 币',s.hot?'过热':s.half?'半批':'空模']
    case 3:return ['成树 '+count(2),'幼苗 '+count(1),'空地 '+count(0)]
    case 4:{const w=water(s);return ['石料 '+(2-s.gates.length),w.open?'仍通海':'围水 '+w.wet.length+' 格',s.gift?'内口有贝':'小贝已捡']}
  }
}
function routePath(r){return r===2?singles[i][0]:paths[i][r]}
const nav=document.querySelector('nav')
books.forEach((b,j)=>{
  const btn=document.createElement('button')
  btn.textContent=b.tab
  btn.onclick=()=>{i=j;render()}
  nav.append(btn)
})
function render(){
  const r=runs[i],b=books[i],p=paths[i],s=replay(i,r.path),pair=r.route!==null
  const preview=r.k===null?null:play(s,r.k), v=preview?preview.now:s
  const label=['币','币','币','捆','篮'][i]
  const result=s.score>=b.goal
  const last=s.t?play(replay(i,r.path.slice(0,-1)),Number(r.path.at(-1))):null
  Array.from(nav.children).forEach((node,j)=>node.setAttribute('aria-pressed',i===j))
  $('name').textContent=b.title
  $('score').innerHTML=(preview?'预览 ':'')+'<b>'+v.score+'</b> / '+b.goal+' '+label
  $('task').textContent=b.task
  $('picture').innerHTML=scene(v)
  $('picture').setAttribute('aria-label',b.title+'，'+facts(v).join('，'))
  $('metrics').innerHTML=facts(v).map(w=>'<b>'+w+'</b>').join('')
  $('trail').innerHTML=[...r.path].map((key,j)=>{
    const state=replay(i,r.path.slice(0,j)),m=play(state,+key)
    return '<li><button title="返回此步之前"><i>'+(j+1)+'</i> '+m.name+' '+m.next.score+'</button></li>'
  }).join('')
  $('trail').querySelectorAll('button').forEach((btn,j)=>btn.onclick=()=>{r.path=r.path.slice(0,j);r.k=r.route=null;render()})
  $('turn').textContent=s.end?s.end+' · '+(result?'达标':'差 '+(b.goal-s.score)+' '+label):(pair?(['A','B','改'][r.route]+' · '):'')+'第 '+(s.t+1)+' / '+b.n+' '+b.unit
  $('undo').disabled=!s.t&&r.k===null
  $('actions').hidden=!!s.end
  $('actions').innerHTML=steps(s).map((a,k)=>'<button data-key="'+k+'" aria-pressed="'+(r.k===k)+'" '+(a.off?'disabled':'')+'>'+a.name+'<small>'+a.note+'</small></button>').join('')
  $('actions').querySelectorAll('button').forEach((btn,k)=>btn.onclick=()=>{
    r.route=null;r.k=k;render()
    $('actions').children[k].focus({preventScroll:true})
  })
  let line1='',line2=''
  if(s.end){
    line1='共得 '+s.score+' '+label+'。'+(i===1&&s.score===0?'未交货。':'')
    line2=p[4]
  }else if(preview){
    line1=preview.gain
    line2=preview.due
  }else{
    line1=last?last.name+'结算后得分 '+s.score+'。':'点上方动作，先看眼前的收益。'
    line2=last?last.due:'可以改选，按下结算才会推进。'
  }
  $('acts').innerHTML='<p><b>'+(s.end?'结果':preview?'当下':last?'上轮':'第一步')+'</b>'+line1+'</p><p><b>'+(s.end?'复盘':preview?'结算':last?'回顾':'第二步')+'</b>'+line2+'</p>'
  $('tip').innerHTML='<b>'+(pair?'对照回放':'新手提示')+'</b>　'+(pair&&!s.end?'接着按结算。点其他动作可自由改走。':b.tip)
  $('go').disabled=!preview&&!s.end
  $('go').textContent=s.end?'再试一次':preview?'结算 · '+preview.name:'先选择一个动作'
  for(const a of [0,1]){
    const btn=$(a?'b':'a')
    btn.textContent=(a?'B · ':'A · ')+p[a+2]
    btn.setAttribute('aria-pressed',r.route===a)
  }
  const [single,labelChange,effect]=singles[i]
  $('c').textContent='从 B 只改一步 · '+labelChange
  $('c').setAttribute('aria-pressed',r.route===2)
  $('delta').textContent=(r.route===2||s.end)?'B 得 '+replay(i,p[1]).score+'，改后得 '+replay(i,single).score+'。'+effect:'其余操作保持不变。'
  $('insight').textContent=(s.end?'A 得 '+replay(i,p[0]).score+'，B 得 '+replay(i,p[1]).score+'。':'')+'点 A 或 B 从第一步开始。点记录退回那一步，末尾数字是累计得分。'
  $('rule').textContent=b.rule
  $('boundary').textContent='本地原创回合实验，数值只在本局生效。'+[
    '五个渡口各管一块田，未模拟自由铺路与真实水流。',
    '本局按步计耗氧，省略了连续移动、补气泉与靠港等待。',
    '只看单台设备，不处理运输、工人和仓储。',
    '本局每代检查全部空格，不模拟随机种子扩散。',
    '只判上下左右通海与面积，封口会自动结算，不含确认延迟。'
  ][i]
}
function fresh(route=null){
  runs[i]={path:'',route,k:route===null?null:+routePath(route)[0]}
  render()
  if(route!==null)document.querySelector('.side').scrollIntoView({block:'nearest'})
}
$('a').onclick=()=>fresh(0)
$('b').onclick=()=>fresh(1)
$('c').onclick=()=>fresh(2)
$('reset').onclick=()=>fresh()
$('undo').onclick=()=>{
  const r=runs[i]
  if(r.k===null)r.path=r.path.slice(0,-1)
  r.k=r.route=null
  render()
}
$('go').onclick=()=>{
  const r=runs[i]
  if(r.k===null){if(replay(i,r.path).end)fresh();return}
  r.path+=r.k
  const key=r.route===null?undefined:routePath(r.route)[r.path.length]
  r.k=key===undefined?null:Number(key)
  render()
}
render()

})()
