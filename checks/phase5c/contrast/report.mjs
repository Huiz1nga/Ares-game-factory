// 从归档的测量数据计算表格。原环境变化后，仍可复核旧报告。
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const file=name=>new URL('./'+name,import.meta.url)
const {stats:s,scenes,seeds}=JSON.parse(await readFile(file('measures.json'),'utf8'))
const patterns=['sweep','switch','pulse']
const n=seeds.length
const cells=Object.entries(scenes).flatMap(([e,v])=>patterns.map(p=>({e,p,k:e+'.'+p,t:v.table[p],g:s.grid[e+'.'+p]})))
const pairs=Object.entries(scenes).flatMap(([e,v])=>Object.entries(v.pairs).map(([k,x])=>({e,k,...x})))
const sum=(arr,fn)=>arr.reduce((acc,x)=>acc+fn(x),0)
const pct=(x,d)=>(100*x/d).toFixed(2)+'%'
const count=(arr,fn)=>arr.filter(fn).length
const lines=[]
const add=(...a)=>lines.push(...a)
function tab(labels,rows){
  const header=labels.split('|')
  add('|'+labels+'|','|'+header.map(()=> '---').join('|')+'|')
  for(const row of rows){assert.equal(row.length,header.length);add('|'+row.join('|')+'|')}
  add('')
}
add('# 形近但不同 · 对照数据','',
  '由 report.mjs 读取 measures.json 生成。所有对局为内部合成。计数单位随表说明，复验方式见 [判读与复验](RESULT.md)。','',
  '## 1. 不同来源落到同一动作的比例','',
  '百科 '+s.catalog+' 条，第一位存在默认候选的 '+s.preferred.action.n+' 条，标题去重后 '+s.distinctTitles+' 条，无默认候选 '+s.unmapped+' 条。比较时固定其余两个角色的输出配置。每个首位 ID 等权，不重复取同一 ID。','')
tab('首位来源|分组|有来源的组|成对比较数|落同组|占比|等效组数',
  [['所有默认候选',s.preferred],['默认且首位通过',s.approved]].flatMap(([name,d])=>
    [['动作格',d.action],['归并四类地形变体',d.topology],['仅按引擎',d.engine]].map(([role,r])=>
      [name+' '+r.n,role,r.distinct,r.pairs,r.same,pct(r.same,r.pairs),r.effective])))
add('同引擎内，默认落到同一动作格的比例 '+s.preferred.withinEnginePct+'%，首位通过的子集为 '+s.approved.withinEnginePct+'%。'+
  '组大小记作 m，落同组的对数为 ∑m(m−1)/2，等效组数为 N²/∑m²。合并驾驶、跳跃、滑翔、探路各自的三张地图属于敏感性分析。','',
  '第一位全部候选共 '+s.offered.n+' 条映射，触达 '+s.offered.distinct+' 格。存在第二个候选的来源 '+s.alternateAvailable+' 条，其中 '+s.alternatePass+' 条至少有另一个通过的跨引擎候选。','',
  '按第一和第三位的不同 ID 有序搭配，可配 '+s.orderedActionTouch.pairs+' 对。第三位 '+s.touch.n+' 条，共 '+s.touch.distinct+' 种手感与节奏标签。按动作格与这些标签细分有 '+s.orderedActionTouch.rawLabels+' 组，按手感与实际时钟规则归并后有 '+s.orderedActionTouch.distinct+' 组。最大组 '+s.orderedActionTouch.largest+' 对。从这些搭配中不放回抽两个，同组概率 '+s.orderedActionTouch.pct+'%。两个搭配之间可以共用首位或第三位。这项只计算参数空间，未逐对运行。','',
  '## 2. 分引擎集中度','',
  'A、B、C 依次代表 sweep、switch、pulse。默认包含待确认，首位通过只统计 proof.decision 为 pass，全部候选包括非默认。同源可换指该行拥有通过的跨引擎备选。组内重合率按本引擎默认来源计算。','')
tab('引擎|默认 A/B/C|首位通过 A/B/C|全部候选 A/B/C|同源可换|组内重合对数|组内重合率',
  Object.keys(scenes).map(e=>{
    const rows=cells.filter(x=>x.e===e),nums=k=>rows.map(x=>x.g[k]).join('/')
    const N=sum(rows,x=>x.g.defaults),same=sum(rows,x=>x.g.defaults*(x.g.defaults-1)/2)
    return [scenes[e].label+' '+e,nums('defaults'),nums('pass'),nums('selectable'),sum(rows,x=>x.g.alternatePass),same,pct(same,N*(N-1)/2)]
  }))
add('没有首位默认来源的格子为 '+cells.filter(x=>!x.g.defaults).map(x=>x.k).join('、')+'。其中有非默认候选的为 '+cells.filter(x=>!x.g.defaults&&x.g.selectable).map(x=>x.k).join('、')+'。这里未计手动指定。','',
  '## 3. 每一格的目标、动作与判定','',
  '以下简记来自各场景的计分、输入和失败逻辑，按实际规则编辑。右列是分析判断。几何差异仍可能改变节奏和过关难度。','')
const rules={
 drive:['左右转向，连续过长弯道门','同样转向，缩短交替弯距','同样转向，长短弯交替','路线为主，出界与过门判定相同'],
 jump:['向前助跑，高低台收星','台面反向交替，上跳后需折返','长短缺口交错，按跳时间影响落点','路线为主，B 换向更明显'],
 fly:['四向修正航线过环','水平及高度反向折返','远近门对交替','路线为主，瞄准和漏门规则相同'],
 traverse:['顺弧绕行，金灯旁停步','左右绕行，选择泉水补油','长短路取舍冲刺和油量','路线为主，三者均可补油和冲刺'],
 survive:['绕场拾金盾或加速，奇数分增援','左右换边取光，奇数分增援','偶数分成对增援，绕行取光','A/B 布局为主，C 改威胁节奏'],
 circuit:['转单片，接通光路','转一片会带动配对齿轮','整列循环平移，接两路','同键改变不同范围的棋面'],
 story:['抉择消耗油或信任，保住两人','辨认线索，答错损失灯油','管理油和绳，途中可批量兑换','资源与因果不同，A 能盲按过关'],
 workshop:['采木加工，扩建解锁后续订单','花钱进货，超预算报价被拒','等树再生，选大小单交货','经济规则不同，循环按键均可通过'],
 tactics:['邻格扩地，取花并阻断蔓延','按步距走格，截住入侵者','路边限位布灯，利用照明范围','合法格和防守方式变化'],
 deck:['耗尽返能，循环点灯','逐轮换牌或加牌','按出牌顺序叠连锁奖励','循环选牌均可赢，连锁可跳过'],
 collect:['家具旁找空位放下','按样品交换归列，整列收起','从各列前排选同款配对','合法格和移除条件变化'],
 duel:['连续躲到安全位蓄力再回弹','闪躲后按预告方向回弹','按来球快慢择机回弹','多次落位、方向与时机要求不同'],
 pulse:['长音按住并适时松开','左右轨各按对应方向','单键按拍点','边沿和长按判定不同'],
 stealth:['绕开移动亮格，到点投信','两处盖印后才能投信','等亮格熄灭再过窄道','B 多交付前置，C 改通行时窗'],
 quest:['选果或星的委托再跑跳','招募配对，结伴跑跳','休息或练级，管体力与技能','跑跳共用，B 可绕过配队判断'],
 idle:['投资矿炉，造楼消耗晶石','卖出换现金，调整生产优先级','连点蓄力、爆发与仓容管理','自动产出不同，建楼确认共用'],
 sport:['瞄准蓄力，越过防守并入门','跑到落点再按键回击','瞄准蓄力，控制入洞末速','A/C 按键相近，球路判定不同'],
 merge:['交换相邻果子凑三','同级相邻合并，决定落点','沿同类连线，完成订单','选格方式和得分约束不同'],
 settle:['住宅邻水入住，公园增益','连供能和矿厂，看有效产能','横树竖池激活住宅，连街加分','共用建造键，邻接与网络价值不同'],
 logic:['站在箱后推入圈','按序踩板切换桥','滑到尽头规划停点','同方向键触发不同状态变化'],
 aim:['跟稳移动目标再拍','避开遮挡后拍摄','按编号捕捉星点','准星共用，对焦、可见性和顺序门槛不同']
}
tab('组件|A|B|C|判读',Object.keys(scenes).map(e=>['['+e+'](../../../production/forge/'+e+'/index.mjs)',...rules[e]]))

const tableSum=(k,f='won')=>sum(cells,x=>x.t[k][f])
const flat=rows=>rows.map(r=>r.join('/'))
const wide=cells.filter(x=>x.t.march.won===n)
add('## 4. 逐格实跑','',
  '每格 '+n+' 个种子，每列数字都是局数，秒数和按键段数除外。专用驱动共赢 '+tableSum('own')+' 局。静置 60 秒共 '+tableSum('idle','positive')+' 局得分、'+tableSum('idle','lost')+' 局失败、'+tableSum('idle','playing')+' 局仍在进行。只按右共赢 '+tableSum('right')+' 局，只点动作赢 '+tableSum('single')+' 局。','',
  '右加点按指按住右，每隔固定帧数点一次动作键。32 帧间隔下赢 '+tableSum('march')+' 局，全部种子都赢的有 '+wide.length+' 格，关联 '+sum(wide,x=>x.g.defaults)+' 条默认候选，其中首位通过 '+sum(wide,x=>x.g.pass)+' 条。每一格做相同的对照，不按场景挑按键。','',
  '专用列给出获胜局数、平均用时秒数和平均按键段数。静置列给出失败与仍在进行的局数。右键列为只按右的胜局。单点列为仅点动作键的胜局。末两列为按右并点按的胜局。','')
tab('动作格|默认|可换引擎|专用 胜/秒/段|静置 负/续|右键|单点|右加点按 24/32/40 帧|32 帧 snap/weight',
  cells.map(({k,g,t})=>[k,g.defaults,g.alternatePass,...flat([[t.own.won,(t.meanFrames/60).toFixed(1),t.meanTaps],
    [t.idle.lost,t.idle.playing]]),t.right.won,t.single.won,...flat([[t.rates[24].won,t.march.won,t.rates[40].won],
    [t.feelControl.snap.won,t.feelControl.weight.won]])]))
add('## 5. 同一串按键，改模式与改种子的对照','',
  '在 '+pairs.length+' 对模式里，'+count(pairs,x=>!x.cross.won)+' 对跨模式互播没有赢局，其中 '+count(pairs,x=>!x.cross.won&&!x.sameMode.won)+' 对换种子同样全无赢局。共 '+sum(pairs,x=>x.cross.won)+' / '+sum(pairs,x=>x.cross.n)+' 次跨模式通关。每条成功轨迹只算一次时，同模式换种子赢 '+tableSum('nextSeed')+' / '+tableSum('own')+' 局。下表每对模式共用自己的两组换种子对照，汇总换种子时须去掉重复。','',
  '每对 7 个种子，A→B 和 B→A 各播一遍。跨模式列和换种子列都是胜局数 / 回放数。前 3 秒和全程为两个模式各自驱动产生的逐帧按键完全一致的种子数。段相似度仅比较按键次序，忽略时长，不能说明动作后果相同。','')
tab('引擎|模式对|跨模式|换种子|前 3 秒一致|全程一致|段相似度',
  pairs.map(x=>[x.e,x.k,x.cross.won+'/'+x.cross.n,x.sameMode.won+'/'+x.sameMode.n,x.first3,x.exact,x.keySimilarity+'%']))
const effects=[
  ['workshop.switch','level','终局扩建等级'],['workshop.switch','profit','净利润'],['workshop.switch','shipped','发货数'],
  ['deck.pulse','chains','完整连锁'],['deck.pulse','plays','出牌次数'],['idle.switch','sold','出售数'],
  ['idle.pulse','bursts','爆发次数'],['quest.switch','jumps','跳跃次数'],['story.switch','clues','有效线索']
]
add('## 6. 结果相近时再看代价','',
  '以相同种子顺序列出终局计数。含失败或 60 秒仍在进行的对照。总分相同也可能付出更多时间或损失收益。','')
tab('动作格|公开计数|专用驱动|右加点按 32 帧',effects.map(([key,metric,label])=>{
  const [e,p]=key.split('.')
  const seq=k=>scenes[e].cases.map(x=>{
    const v=x.trial[p][k].metrics[metric]
    assert.ok(Number.isFinite(v))
    return v
  }).join('、')
  return [key,label,seq('own'),seq('march')]
}))
const content=lines.join('\n')+'\n'
if(process.argv.includes('--record'))await writeFile(file('MATRIX.md'),content)
else assert.ok((await readFile(file('MATRIX.md'),'utf8')).replaceAll('\r','')===content,'矩阵和测量不一致')
console.log(cells.length+' cells, '+pairs.length+' contrasts, '+tableSum('own')+' wins, '+wide.length+' blind-sweep cells')
