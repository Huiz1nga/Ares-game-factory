import assert from 'node:assert/strict'
import {many,missed,sum,round,count,metrics} from './analyse.mjs'

// Design backlog, never a catalogue resolver. Only uses the pre-option decisions
// and the masked ordinal judgements, not names, keys, game ids or sample numbers.
function bucket({cluster,goal,altGrade}){
 if(altGrade==='c')return '另给可选方向'
 switch(cluster){
  case '生存':return /建造|搭建|基地|住处/.test(goal)?'自由搭建和修改形状':'在探索中权衡采集和消耗'
  case '整理':return /设计|构建/.test(goal)?'自由搭建和修改形状':'收集后分类和存取'
  case '调查':return '把找到的证据带回验证'
  case '成长':return '让收获改变下次行动'
  case '机关':return '用落脚点改变后续通路'
  case '布局':return /扩张|领地/.test(goal)?'扩地与建设争用资源':'队员分工影响下一轮'
  case '协作':return /物理|机关|过障/.test(goal)?'两人合力改变同一物件':'让队友和对方都能回应'
  case '跑跳':return '在连续跳跃中自主选路'
  case '探路':
   if(/平台|打通|旧路/.test(goal))return '用落脚点改变后续通路'
   if(/隐蔽|潜行|生存/.test(goal))return '探查时持续承担暴露风险'
   return '自由选向并核实地标'
  case '竞技':return /路|车辆|驾驶|越野|赛道|山道|弯道|圈速|里程/.test(goal)?'在驾驶中选路和验证路线':'边移动边择机回应'
  case '节拍':return '让节拍改变动作后果'
  case '物理':return '让构件相互作用'
  case '组牌':return '让出牌结果改变遭遇'
  case '分支':return '在新视角重访旧线索'
  case '经营':return '把收支与生产工序相连'
  default:throw Error('未映射的目标类别，请人工复核')
 }
}
const spec={
 '另给可选方向':['已有分支可能更近，先做作者选择','并排展示换牌和连锁的实际差异，取消后原选择不变，证据不足保留确认'],
 '自由搭建和修改形状':['作坊产料、城镇摆位和自由造型各自独立','用同一批构件搭桥或围墙，可自由拆改，形状和可达位置随之变化'],
 '收集后分类和存取':['归位没有取用成本','交换箱子前后位置，比取回目标的步数'],
 '在探索中权衡采集和消耗':['探路补给与制作分离，无法权衡消耗和收获','同样采集量可做补给延长行程或留存带回，比较剩余量和入库量'],
 '把找到的证据带回验证':['选方向或排除图案都缺现场取证','两条线索分别在不同房间，带回第二条才能排除第二人，顺序可换'],
 '让收获改变下次行动':['采集和短局培养没有装备变招','首段同一素材只能强化跳距或续航，下一段可走的路线必须不同'],
 '用落脚点改变后续通路':['跳跃和踩板分离，缺回访','跳上高台开近路，落在低台仍绕行，回到起点可辨认捷径状态'],
 '扩地与建设争用资源':['扩地不占建设预算','同一份材料用于开路或建站，两回合后比较可达边界与产量'],
 '队员分工影响下一轮':['选队和走格没有共用行动顺序','同一队员先支援或先移动，下一回合让不同队友得到可用行动'],
 '两人合力改变同一物件':['单人踏板、派工都没有同步受力','两个独立输入控制托板两端，同向抬起、反向倾倒，单端不能搬过坎'],
 '让队友和对方都能回应':['占地或回弹没有同伴和对手的即时响应','本地双输入先验证改派能改变另一方可占区域，明确无网络匹配'],
 '在连续跳跃中自主选路':['固定跳台缺平行路线和速度延续','同一起跳点可走高低两路，落地速度改变下一跳可达距离'],
 '探查时持续承担暴露风险':['潜行或解谜暂停了另一项压力','同一路段长按观察获得更多线索，同时增加被发现风险，撤开能保留进度'],
 '自由选向并核实地标':['穿环只验证经过固定方向','绕到地标两侧核对标记，靠近相似目标不会自动过关'],
 '在驾驶中选路和验证路线':['过门没有自主岔路或成绩比较','分叉后两路可回到同一终点，记录路段用时和经过的地标'],
 '边移动边择机回应':['闪避与主动回应时机分离','维持侧移时可蓄能或释放，两种时机带来不同安全区'],
 '让节拍改变动作后果':['按拍和移动分成两局','同一跳跃在拍内多跨一格，提前输入只到近台'],
 '让构件相互作用':['制作没有材料间作用反馈','交换同形构件的材质，在相同外力下比较形变与支撑结果'],
 '让出牌结果改变遭遇':['换牌与故事抉择没有互相影响','先把事件放进牌堆再抽取，改变组牌后固定随机源能遇到不同分支'],
 '在新视角重访旧线索':['短分支无法核对先前证据','同一事件换角重走，保留前次记录并能核对矛盾'],
 '把收支与生产工序相连':['短经营缺工序调度','同样本金买原料或扩炉，比较下一单交货时间和余额']
}
const value=x=>x.altGrade==='c'?1:2+Number(x.best!=='p')+Number(metrics.passWithoutCore(x))
export function tasks(rows){
 const ys=rows.filter(x=>many(x)&&missed(x))
 const byTask=new Map()
 for(const x of ys){
  const k=bucket(x)
  if(!byTask.has(k))byTask.set(k,[])
  byTask.get(k).push(x)
 }
 const records=[]
 for(const [name,xs] of byTask){
  const groups=new Set(xs.map(x=>x.group)).size
  const a=count(xs,x=>x.tier==='A')
  const size=sum(xs,x=>x.w)
  const s=x=>x.w*value(x)
  const score=sum(xs,s)
  const [loss,check]=spec[name]
  const support=!a?'只见标签':xs.length<3?'少例':groups<2?'单类':'可试小样'
  records.push({name,n:xs.length,a,groups,exposure:round(size),value:round(score/size),score:round(score),
   briefScore:round(sum(xs,x=>x.tier==='A'?s(x):0)),minusOne:round(score-Math.max(...xs.map(s))),
   support,loss,check,examples:xs.map(x=>x.no)})
 }
 assert.equal(sum(records,r=>r.n),ys.length)
 return records.sort((a,b)=>b.score-a.score)
}
export function taskSheet(rows,list){
 const wide=rows.filter(many)
 const ids=f=>wide.filter(f).map(x=>x.no).join('、')
 const table=(headers,data)=>[headers,headers.map(()=>'-'),...data].map(row=>'| '+row.join(' | ')+' |').join('\n')
 return ['# 跨玩法落差的排期输入','',
 '范围限至少三项的样本。每条只进入一个工作队列。先看是否能判，再区分原列表里有没有主要选择。','',
 table(['处理方向','实见款数','保留的抽样序号'],[
  ['首项已经借到主要选择，保留',count(wide,x=>x.head==='c'),ids(x=>x.head==='c')],
  ['后面已有主要选择，展示具体差异',count(wide,metrics.betterListed),ids(metrics.betterListed)],
  ['资料不足，先问核心目标',count(wide,metrics.unknown),ids(metrics.unknown)],
  ['全列落空但可试其他现成分支',count(wide,metrics.coreAlt),ids(metrics.coreAlt)],
  ['其余仅局部或联想，明示取舍',count(wide,x=>missed(x)&&x.altGrade!=='c'),ids(x=>missed(x)&&x.altGrade!=='c')]
 ]),'',
 '## 整列缺主要选择的工作表','',
 '每一行对应一个可测试的决定。规模为本层逆概率加权的作品量，保留一位或两位小数只为复算。价值是设计风险权重。乘积只用于比较研究顺序。仅A分只计有简述的样本贡献，删一分模拟去掉最大贡献一例后剩下的分数，均不重新扩权。','',
 table(['任务','实见','简述A','品类数','规模','价值','规模×价值','仅A分','删一分','证据限制','样本序'],list.map(t=>[t.name,t.n,t.a,t.groups,t.exposure,t.value,t.score,t.briefScore,t.minusOne,t.support,t.examples.join('、')])),'',
 '“可试小样”要求至少三例、两类、含简述。只有标签、只有一类或少例需先扩大证据。未做成本估计。复用分支仍需核对条件并请作者选择。','',
 '## 拟议的最小对照实验','',
 table(['任务','现有上限','用相同初态改变一次选择，检查后果'],list.map(t=>[t.name,t.loss,t.check]))].join('\n')
}
