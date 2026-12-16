// 潮田工程站。所有局内系数均为本批自设。决策、预览和结算只传值，不计时。
export const books=[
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
export function start(i){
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
export function neighbors(p,w,h){
  return [p-w,p+w,...(p%w?[p-1]:[]),...((p+1)%w?[p+1]:[])].filter(x=>x>=0&&x<w*h)
}
export const rocks=[6,8,11,17,18], gates=[7,13,14]
export function water(s){
  const block=new Set([...rocks,...s.gates]), queue=[12]
  for(const p of queue)for(const q of neighbors(p,5,5))
    if(!block.has(q)&&!queue.includes(q))queue.push(q)
  return {wet:queue,open:queue.some(p=>p<5||p>=20||p%5===0||p%5===4)}
}
export function nextTrees(a){
  return a.map((v,p)=>v?2:Number(neighbors(p,3,3).filter(q=>a[q]===2).length>=2))
}
export function price(s){return s.t<2?(s.blue?1:2):(s.blue?4:1)}
export function steps(s){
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
export function play(s,k){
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
export function replay(i,path){
  let s=start(i)
  for(const c of path)s=play(s,Number(c)).next
  return s
}

export const paths=[
  ['00000','11000','座座填堤','前两座架桥','把钱花在最能收租的前两处。'],
  ['01023','00233','沿路扫货','直取大珠','少装一颗就能省下后续每一步的氧。'],
  ['131303','200001','只赶红染','提前换蓝','涨价前就换模，低价班用来做半批。'],
  ['11122','21111','先采见底','养一季再采','先让四角长芽，多出一季的采伐量。'],
  ['01333','02333','先捡小贝','放宽一格','外口用石量相同，却能多围一格。']
]

// 每条路线相较 B 只改一次输入，所有后续动作相同。
export const singles=[
  ['01000','第 1 渡改填堤','眼前多 3 币，五潮共少 5 币租。'],
  ['00133','第 3 步改小珠','轻一份，返港余 3 氧，但少赚 3 币。'],
  ['300001','第 1 班改整备','同样补料，错过蓝染的三次高价出货。'],
  ['22111','第 2 季再养林','多等一季，没有空格可以再发芽。'],
  ['01333','第 2 潮改内口','先捡 2 篮，之后四潮少收 8 篮。']
]
