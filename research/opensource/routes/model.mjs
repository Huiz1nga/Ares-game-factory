// 三个共用选择历史的原创推演。账本、关卡、奖励均是本地假设。
export const specs=[
 {id:'bridge',title:'拆桥货栈',theme:'回收 × 返航',question:'拆下桥板扩舱，还够油返航吗？',
  goal:'把货送到港口，每箱得 4 币。',scenario:['油箱 6 格','油箱 7 格'],
  prompts:['桥板只能用一次','装货，越重越费油','选择回港路线'],
  hint:'先算回程油耗。路程每格耗 1 油，每箱再耗 1 油。缺油就不能交货。',
  rules:'便桥长 2 格，沿岸绕行长 4 格。保桥只装 1 箱，拆桥可装 3 箱。拆桥后近路消失。快路会选仍然可用的最短路。油恰好用完可以交货。',
  first:['保桥','拆桥'],unit:'币',end:'港口收入',keys:['traffic','resell','hold','hut','bank'],
  variants:['缺 1 格油，拆桥满载回不来。少装一箱试试。','多 1 格油，拆桥后即使绕行也能装满。']},
 {id:'night',title:'月光奶铺',theme:'白天采购 × 夜间出餐',question:'白天占一格放冰，晚上多卖几碗？',
  goal:'开张带 6 币，打烊时留下尽量多的现金。',scenario:['炎夜','凉夜'],
  prompts:['三格篮子，先决定放不放冰','进货，每瓶 1 币','入夜后，用完剩余的奶'],
  hint:'天热会坏两瓶，天凉不变质。冰块免费，却要占一个篮格。先看晚上会剩多少。',
  rules:'炎夜无冰最多损失两瓶。每瓶能做 1 碗汤，卖 3 币。做拼盘要 2 瓶，卖 8 币，余奶仍煮汤。少于两瓶不能选拼盘。收入扣过采购款后，仍要算开张本金。',
  first:['带冰','不带冰'],unit:'币',end:'打烊现金',keys:['crew','day','water','green','field'],
  variants:['相同满购指令下，少买一瓶反而多卖一碗。试把两瓶做成拼盘。','天凉没有损耗，空出冰格就能再买一瓶。']},
 {id:'signal',title:'云港双铃',theme:'联络 × 派工',question:'多花一拍呼叫帮手，赶得上交件吗？',
  goal:'小件随取随结，主单需要准时到岗。',scenario:['第 4 拍关门','第 3 拍关门'],
  prompts:['出发前，要不要呼叫同伴？','途中，要不要接小件？','看实际到岗人数，选交件方式'],
  hint:'呼叫花 1 拍，伙伴第 3 拍到。自己要走 2 拍。只有按时到岗的人能交主单。',
  rules:'顺路接小件多用 1 拍，立即得 2 分。重单要两人，值 9 分，轻单只需自己，值 5 分。选优先重单时若没有伙伴则送轻单。压线抵达有效，迟到只能保留小件分。',
  first:['呼叫','独行'],unit:'分',end:'本班得分',keys:['jobs','task','potato','ship','quay'],
  variants:['多花一拍联络，正好凑齐双人重单。','窗口缩短后，你晚到一拍，伙伴准时也不能替你交件。取消小件再试。']}
]
export function begin(i,mode){
 if(!specs[i]||![0,1].includes(mode))throw RangeError('实验条件无效')
 const a=[{oil:6+mode,cap:1,load:0,road:true,dist:0},
   {cash:6,cold:false,cap:3,bought:0,milk:0,loss:0},
   {bell:4-mode,t:0,called:false,side:0,crew:0}]
 return {i,mode,...a[i],phase:0,total:0,log:[]}
}
export function choices(s){
 if(s.phase===3)return []
 const a=(title,help,off=false)=>({title,help,off})
 if(s.i===0)return [
  [a('保留便桥','留 2 格近路'),a('拆桥扩舱','多装 2 箱')],
  [a('尽量装满',s.cap+' 箱'),a('留出一格',Math.max(s.cap-1,0)+' 箱',s.cap===1)],
  [a('走可用快路',s.road?'便桥 2 格':'绕岸 4 格'),a('指定沿岸','绕岸 4 格',!s.road)]
 ][s.phase]
 if(s.i===1)return [
  [a('装进冰块','占 1 格保鲜'),a('留空篮子','多 1 格放奶')],
  [a('买满篮子',s.cap+' 瓶'),a('少买一瓶',(s.cap-1)+' 瓶')],
  [a('全部煮汤','每瓶 3 币'),a('先做拼盘','两瓶 8 币',s.milk<2)]
 ][s.phase]
 return [
  [a('呼叫伙伴','花 1 拍'),a('直接出发','不用等候')],
  [a('顺接小件','多 1 拍得 2 分'),a('专送主单','不绕路')],
  [a('优先重单','人不齐送轻单'),a('只送轻单','不等伙伴')]
 ][s.phase]
}
export function move(s,k){
 const c=choices(s)[k]
 if(!Number.isInteger(k)||!c||c.off)throw RangeError('操作不可用')
 const n={...s,phase:s.phase+1}
 let msg=''
 if(s.i===0){
  if(!s.phase){
   n.road=!k;n.cap=k?3:1
   msg=k?'桥板装上船。舱位增至 3 格，回程至少 4 格路。':'近路保留。只有 1 格货舱，返程最短 2 格路。'
  }else if(s.phase===1){
   n.load=s.cap-k
   const need=n.load+(s.road?2:4)
   msg='装好 '+n.load+' 箱。返航至少需 '+need+' 油，'+(need>s.oil?'缺 '+(need-s.oil)+' 格！可撤步减载。':'够到港。')
  }else{
   n.dist=s.road&&!k?2:4
   const need=s.load+n.dist
   n.oil=Math.max(0,s.oil-need)
   n.total=need<=s.oil?s.load*4:0
   msg=n.total?'行驶 '+n.dist+' 格，耗 '+need+' 油，交付 '+s.load+' 箱。':'需要 '+need+' 油，途中耗尽。没有交货。'
  }
 }else if(s.i===1){
  if(!s.phase){
   n.cold=!k;n.cap=n.cold?2:3
   msg=n.cold?'冰块占 1 格。剩 2 格可以装奶，入夜不会坏。':'篮子可装 3 瓶，'+(s.mode?'今晚凉爽。':'今晚炎热，会坏最多 2 瓶。')
  }else if(s.phase===1){
   n.bought=s.cap-k;n.cash-=n.bought
   n.loss=s.mode||s.cold?0:Math.min(2,n.bought)
   n.milk=n.bought-n.loss
   msg='花 '+n.bought+' 币采购。入夜坏了 '+n.loss+' 瓶，还能用 '+n.milk+' 瓶。'+(n.milk<2?'不够做拼盘。':'可以做拼盘。')
  }else{
   const soup=s.milk-2*k
   n.cash+=k*8+3*soup;n.total=n.cash;n.milk=0
   msg='售出 '+k+' 份拼盘和 '+soup+' 碗汤。'+(n.cash>=6?'净赚 '+(n.cash-6):'净亏 '+(6-n.cash))+' 币。'
  }
 }else if(!s.phase){
  n.called=!k;n.t=k?0:1
  msg=k?'独自出发，主单只能送轻件。':'已呼叫。伙伴第 3 拍到，你最早第 3 拍到。'
 }else if(s.phase===1){
  n.side=k?0:2;n.t+=2+(k?0:1)
  n.crew=Number(n.t<=n.bell)+Number(n.called&&3<=n.bell)
  msg='你第 '+n.t+' 拍抵达，'+(n.t>n.bell?'已经迟到。':n.crew===2?'两人都赶上了。':'只有自己到岗。')+'小件得 '+n.side+' 分。'
 }else{
  const timely=s.t<=s.bell,heavy=!k&&timely&&s.crew===2
  n.total=s.side+(timely?(heavy?9:5):0)
  msg=timely?(heavy?'两人合送重单，主单加 9 分。':'自己交轻单，主单加 5 分。'):'你没赶上，伙伴无法替你交件。'
 }
 n.log=[...s.log,{k,title:c.title,msg}]
 return n
}
export function run(i,mode,path){
 let s=begin(i,mode)
 for(const k of path)s=move(s,k)
 return s
}
export function compare(i,mode){
 return [[0,0,0],[1,0,0]].map(path=>run(i,mode,path))
}
export function facts(s){
 if(s.i===0)return [s.road?'桥在':'桥已拆','装货 '+s.load+'/'+s.cap,'余油 '+s.oil]
 if(s.i===1)return ['现金 '+s.cash,s.cold?'有冰':'无冰','可用奶 '+s.milk,'变质 '+s.loss]
 return ['进度 '+s.t+' 拍',s.called?'已联络':'未联络',s.phase>=2?'准时 '+s.crew+' 人':'尚未到岗','小件 '+s.side+' 分']
}
