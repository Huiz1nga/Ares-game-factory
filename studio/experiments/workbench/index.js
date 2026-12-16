'use strict'
;(()=>{
const compact=false
// 只收录五个已经本机核对的入口。顺序就是各旧页签或分组顺序。
const groups=[
  ['prototypes','潮田工程站','逐轮结算'],
  ['constraints','潮汐邮局','多步规划'],
  ['modulators','一招两局','同招对照'],
  ['horizons','渡口试验所','条件推演'],
  ['loops','六次决策实验','滑杆与顺序']
]
const engineNames={
  construct:'建造', expedition:'远征', idle:'经营', harvest:'采收', workshop:'工坊', traverse:'穿行',
  deck:'卡组', deduce:'推理', dispatch:'调度', jump:'跳跃', pulse:'节奏', logic:'逻辑', story:'剧情',
  sport:'运动', drive:'驾驶', settle:'城镇', quest:'任务', circuit:'通路', collect:'收集', duel:'对决', fly:'滑翔',
  merge:'合并', stealth:'潜行', survive:'生存', tactics:'策略', aim:'瞄准'
}
// 主题、入口、可见标题、首步、反馈和解释都明确区分。关联只影响顺序。
const raw=[
[
['span','架桥','潮田五渡','修路时，先拿钱还是留水？','建造','取舍资源','收入','造桥 地形 改造 挖土 田地 断水 租金 经营','construct/sweep',
 '首渡有 2 币，架桥花 1 币，每座桥涨潮收 1 币。','填土堤','4 币','架木桥','2 币','这是首潮后的总数。堤岸断水，桥在后面四潮还能继续收租。','选动作，再点「结算」。看第一渡结束时的余额。'],
['dive','返航','蓝湾捞珠','下到深层，捞哪颗珠？','运送','取舍资源','消耗','潜水 氧气 负重 海底 返程 货物 采集','expedition/sweep expedition',
 '空手下潜两次，捞一颗后直接上浮两次。起始有 11 氧。','捞小珠','余 3 氧','捞大珠','余 0 氧','两船都能到港，分别值 2 和 5 币。先拿浅层小珠再捞大珠，会在半途用完氧。','连续结算两次「下潜」，选珠，再结算两次「上浮」。'],
['press','转产','海藻染坊','第一个班次，要换染料吗？','生产','安排次序','收入','经营 转产 换模 原料 开工 升值 过热 变价','idle/switch workshop',
 '从红模起步。首班后开工四次，最后赶工一次。第 3 班起蓝染涨价。','先整备','3 币','先换蓝模','12 币','两种开局都补一份料，产出同为三批。变的是卖价，差额来自提前换色。','试 B「提前换蓝」，再点「从 B 只改一步」。逐班按结算。'],
['woods','护林','风铃苗圃','先伐两棵，还是养一季？','生产','把握时机','产量','育苗 森林 采伐 生长 树木 种植 农田 生态 连锁','harvest',
 '四棵成树。空格上下左右有两棵成树才发芽。只看第一季的新芽。','采两棵','2 棵芽','养林','5 棵芽','新芽下一季才长大。先采的两捆木会挤掉后续三处发芽机会。','分别预览「采两棵」和「养林」，比较结算行的新芽数。'],
['pool','围塘','盐贝小港','同样两块石，东侧堵哪里？','建造','挑选位置','产量','水域 围堤 改造地形 漏口 围水 面积 海湾 泉眼','construct/pulse',
 '先堵北口，再堵东侧一处，最后守潮三次。内口可立即捡 2 篮。','堵内口','收 6 篮','堵外口','收 12 篮','外口能围两格，内口只能围一格。内口捡的两篮抵不过后四潮的减产。','点 A 或 B，各按五次结算。第二潮只换东侧的一个口。']
],
[
['store','备货','给花留个位置','装礼盒，先捞木还是采花？','生产','取舍资源','容量','仓库 配方 仓位 合成 物流 空位 共享容量','workshop',
 '保持默认大仓 3 格。捞木一次最多拿 2 根，采花一次拿 1 朵。','捞木','木 2 · 花 0','采花','木 0 · 花 1','礼盒需要一木一花。切到小仓再捞木，花就没有位置了。','保持「大仓 3 格」试首步。点「重来」，换「小仓 2 格」再捞木，看采花能否继续。'],
['map','渡岛','先盖印还是先补水？','第一站就用掉泉水吗？','运送','挑选位置','消耗','探索 路线 补给 水袋 回头路 收集 返航','traverse expedition',
 '水袋 6 格，每段路耗 2 格。绿泉仅首次能补 4 格。','先去松岛','水 4 · 印 1','先去绿泉','水 6 · 印 0','先去绿泉会溢出两格补给，回程未必够用。把泉留到第二站可补足四格。','保留「水袋 6 格」，先点「松岛」或「绿泉」。撤一步可改走。'],
['queue','造纸','下一轮谁先回来？','没有彩笺，能先出寄出牌吗？','生产','安排次序','完成度','牌组 卡组 弃牌 回流 抽牌 空转 回收','deck/pulse deck',
 '起手左边是造纸，右边是寄出。没有原料也可以打牌。','左 · 造纸','纸 1 · 空转 0','右 · 寄出','纸 0 · 空转 1','寄出牌可以打，却没有彩笺可寄。继续到回流，再比较先弃先回与后弃先回。','看首手左右两张牌。若想比较回流顺序，先点 A，再换回流档。'],
['proof','核验','哪只船寄来的信？','只问三次，先查哪个标记？','查证','核对线索','候选数量','推理 证据 真假 排除 提问 船铃 矛盾','deduce',
 '用默认来信，六艘船选一艘。先问一条是非题。','问星徽','剩 5 艘','问红旗','剩 3 艘','这封信没有星徽。先查少见标记只排除一艘，换信后结论可能改变。','保持默认来信，点「星徽？」或「红旗？」。点「换封信」后需重新判断。'],
['pay','开窑','今天还值得开窑吗？','今天先赚一笔，还是先投资？','生产','把握时机','收入','摆摊 寄售 利润 经营 本金 回本 升级 投资','workshop/switch idle',
 '手里有 5 币。开窑当天不收钱，隔天预热，再下一天开始收钱。','先摆摊','现金 9 币','先开窑','现金 0 币','首日余额不能单独说明哪条路更赚。把营业期从七日延到十日，比较两条示范路线。','点「摆摊」或「开窑」看当日现金。用 A、B 和营业天数比较回本。']
],
[
['tide','海钓','这一竿，收还是放？','鱼突然发力，还要拉紧吗？','操控','调节力度','容错','钓鱼 拉线 断线 张力 拉枝 松手 卸力','harvest',
 '看 B 局，初始张力 4，鱼的冲力 7，张力达到 10 就断。','拉紧收线','0 米','松线卸力','3 米','拉紧会把张力推到 11。把冲力降到 5 再看，拉紧能收 8 米。','保留 B 局 7 格。点两种动作，读第二幅图下方的米数。'],
['tea','茶铺','先上哪一份？','茶和饼同时下单，先做谁？','生产','安排次序','收入','餐饮 订单 经营 等候 队列 排队 做茶 烤饼','workshop/switch',
 '看 B 局。茶用 1 秒，最多等 6 秒。饼用 4 秒，只等 4 秒。','先做茶','6 分','先烤饼','10 分','先烤饼，茶在第 5 秒也能交。把等茶时限缩到 4 秒，顺序就得反过来。','保持 B 局 6 秒。点两个动作比较，再把等茶时限拖到 4 秒。'],
['leap','跃谷','再晚一步，够得着吗？','跨沟时要不要迟跳三帧？','操控','把握时机','容错','平台 跳跃 离台 宽限 土狼时间 跑跳 起跳 缓冲','jump',
 '看 B 局。离开平台后仍有 4 帧宽限，迟跳有机会摘星。','边缘起跳','4 分','晚 3 帧跳','7 分','把宽限降到 2 帧，晚跳会落空。这里仅比较离台宽限，不含落地前输入缓存。','先点「晚 3 帧跳」，再把 B 局宽限调到 2 帧。'],
['route','星港','多停一站，划算吗？','补给要多交起航费，还停吗？','运送','挑选位置','收入','航线 燃料 起航 路费 过站 停靠 固定成本','traverse',
 '看 B 局，每段收 11 点。终点给 24，燃料花 8，中途停靠另赚 8。','直达终点','5 点','停靠补给','2 点','补给奖励少于多交的一次起航费。把单段费用调到 8，两种选择打平。','先看 B 局 11 点的两种走法，再拖到 8 点。'],
['snow','雪运','把货交给哪座站？','松手还会滑两格，选哪站？','操控','挑选位置','落点','惯性 物流 推箱子 滑行 冰面 滑动','logic/pulse',
 '看 B 局。推一次先走 1 格，再滑 2 格。近站在第 1 格，远站在第 3 格。','选近站','0 分','选远站','6 分','滑行不变，换交付目标就会改变分数。把滑行改成一格，两站离落点一样远。','保持 B 局 2 格，轮流选站，再切到 1 格。'],
['beat','双拍','稳住长音，还是抢双拍？','第二下早了，双拍还算吗？','演奏','把握时机','容错','音游 毫秒 连击 双击 节拍 宽容 节奏','pulse/pulse pulse/switch pulse',
 '看 B 局。示范间隔 175 毫秒，目标 240 毫秒，容差 90 毫秒。','稳住长音','4 分','连击两下','7 分','示范提前 65 毫秒，容差低于 65 时双拍只中第一下。实打会改掉示范间隔。','先用默认间隔比较动作，再按「点两下」实测。']
],
[
['harbor','调度','绕去收一件，赶得上吗？','第二艇再晚一拍出发会怎样？','运送','把握时机','准时','派艇 人手 派单 港口 多线 在途 到岗 双艇','dispatch/pulse dispatch/sweep dispatch',
 '返港用两拍。最晚第 4 拍两艇到港，得 5 分。第 2 拍起出发另得 2 分。','第 2 拍出发','7 分','第 3 拍出发','2 分','小件都能拿。晚一拍出发就错过双艇窗口，在途的船还不能算到岗。','把「返港用时」留在 2，调「出发拍」到 2 或 3。'],
['box','生产','先扩仓，还是先装盒？','仓位只有一格，怎么排工序？','生产','安排次序','容量','工厂 产线 果园 纸坊 果纸 配方 调度 合成 满仓','dispatch/switch workshop/sweep idle/sweep',
 '每种原料各存 1 份。一果一纸装一盒，六拍固定，每盒值 4 分。','果果纸纸盒盒','4 分','果纸盒果纸盒','8 分','先囤料会有满仓和缺料的空拍。交替生产、装盒，第二盒也能出库。','保持「每种库容」为 1，切换「工序」的前两项。'],
['ledger','查证','只有站名能签收吗？','站名猜对了，还要登记照片吗？','查证','核对线索','候选数量','解谜 推理 物证 口供 两证 站点 交付 矛盾','deduce/switch deduce',
 '保留圆印口供，送往东渡。照片拍到了两个绳结。','只登记口供','缺证 · 0 分','再登记照片','成立 · 1 分','圆印对应两站，两个绳结把范围缩成一站。把照片改成一结会产生冲突。','勾选「登记照片」，保留两结和东渡。再取消勾选比较。'],
['sustain','演奏','何时放开这枚长音？','提前松手，尾音还算完整吗？','演奏','把握时机','容错','长按 长音 松手 节奏 音游 毫秒 尾拍 早松','pulse/sweep',
 '起拍偏差 −55 毫秒，松手时点 430 毫秒，目标 500 毫秒。','允许早松 80 毫秒','2 分','允许早松 0 毫秒','0 分','提前 70 毫秒。80 毫秒能接住，关闭早松容错就失分。这里不校准设备延迟。','拖动「允许早松」在 80 和 0 毫秒之间切换。另可按住试奏。'],
['courier','剧情','先访还是先验？','先访客，还是先验票？','排程','安排次序','完成度','剧情 支线 任务 对话 凭证 访客 奖励 状态','story/switch story quest',
 '口供和票根都拿齐才可交接。比较两种行动顺序的向导奖励。','访验交','向导 1 分','验访交','向导 0 分','两种顺序都完成主线，先验票会错过向导。重复拜访不会增加凭证。','在「行动顺序」中切换「访验交」与「验访交」。'],
['path','路线','要省油，还是要快？','抵达期限变短，该走哪条路？','运送','挑选位置','消耗','路径 时间 油耗 桥面 探索 截止 绕路 规划','traverse construct/sweep',
 '桥面开放，选能赶到集市且耗油最少的路。只改最晚抵达拍数。','限 6 拍','耗油 4 格','限 2 拍','耗油 7 格','六拍能经岭、湾到市。两拍只能直接去湾再进市，最省油的路线会迟到。','保持「桥面开放」，把「最晚抵达」从 6 调到 2。']
],
[
['platform','01','先给谁腾位置','月台满了，先接急件还是清场？','运送','安排次序','准时','月台 物流 占位 调度 截止 急件','dispatch/sweep',
 '开局已满，每分钟发一条指令。急件和常件分别要在第 2、4 分钟内接收。','先接急件','准时 1 件','先清场','准时 2 件','先发急件会遇到满位。先清场可在第 2 分钟接急件，并让下一组货车提前出发。','在「指令顺序」中切换前两项，然后看第 02 组发车变化。'],
['freight','02','现在发车还是等满','第二件货，要不要等？','运送','把握时机','收入','发车 运费 装货 货车 到期 延迟 物流 订单','dispatch/sweep',
 '保持第 01 组默认先接急件。急件期限为 3 分钟，首次空位在第 2 分钟。','立即发车','净 −1 币','等满再发','净 1 币','两车都赶不上急件，等满还能赚常件的钱。若第 01 组先清场，立即出发可赶上。','先「恢复初始值」，看第 02 组两种收益。到第 01 组改成先清场再比较。'],
['spin','03','让球在哪儿落下','反弹落点偏短，要加多少旋转？','操控','调节力度','落点','球类 运动 反弹 网球 物理 距离','sport/switch sport',
 '横速固定，目标 6 格，可差 0.30 格。改变旋转强度。','强度 0.00','落在 5.12 格','强度 1.00','落在 6.08 格','最大旋转使落点进入目标区。这个简化试验不代表游戏已经提供旋转输入。','把「旋转强度」从中点拖到最右，读落点和误差。'],
['meeting','04','留出见面的时间','赴约前要不要先工作？','排程','安排次序','准时','日程 社交 约会 生活 体力 工作 计划 剧情','story/pulse',
 '约在第 2 段，手上 4 点体力。两份计划都安排两次工作和一次休息。','先见面','见面 0 次','先工作','见面 1 次','提前见面不会等到对方。把工作挪到第一段，约会与两次工作都能完成。','切「今日顺序」前两项。读见面次数和体力轨迹。'],
['drift','05','什么时候收住漂移','入弯后，漂移按多久？','操控','把握时机','落点','驾驶 转向 竞速 弯道 松手 角度 能量','drive',
 '两秒弯道，出口方向为 1.50 弧度，允许偏差 0.06。','按 0.5 秒','1.25 弧度','按 1 秒','1.5 弧度','半秒时偏短。一秒能通过出口，按满两秒未离漂也不能结算。','把「按住时间」从 0.500 秒调到 1.000 秒，看能量和出口。'],
['release','06','卡准长音尾拍','只晚一毫秒，能保住连击吗？','演奏','把握时机','容错','尾拍 音游 节拍 连击 长音 节奏 尾音','pulse/sweep',
 '尾拍在 1200 毫秒，前后各宽容 90 毫秒。首拍和末拍固定。','1109 毫秒松','连击 1','1110 毫秒松','连击 3','1109 比下限还早 1 毫秒。1110 恰好压线，三拍全部命中。','把「松开时刻」从 1109 加到 1110。也可选中滑杆后按一次右方向键。']
]]
const items=raw.flatMap((list,g)=>list.map(([id,tab,title,q,action,decision,effect,aliases,keys,prompt,a,x,b,y,why,step],n)=>({
 id,g,n,tab,title,q,action,decision,effect,aliases,keys:keys?keys.split(' '):[],prompt,choices:[a,b],results:[x,y],why,step
})))

// 排序只关联决策方式，不推断生产游戏已具备实验的规则。
function context(url){
  const params=new URL(url,'file:///').searchParams
  const read=name=>{
    const values=params.getAll(name)
    return values.length===1?values[0].trim().toLowerCase():''
  }
  const engine=read('engine'),pattern=read('pattern')
  return {engine:Object.hasOwn(engineNames,engine)?engine:'',pattern:['sweep','switch','pulse'].includes(pattern)?pattern:''}
}
function rank(item,ctx){
  if(!ctx.engine)return 0
  const exact=ctx.engine+'/'+ctx.pattern
  if(ctx.pattern&&item.keys.includes(exact))return 3
  if(item.keys.includes(ctx.engine))return 2
  return !ctx.pattern&&item.keys.some(k=>k.startsWith(ctx.engine+'/'))?1:0
}
function find(query,ctx){
  const words=(query.text||'').trim().toLowerCase().split(/\s+/).filter(Boolean)
  return items.filter(c=>{
    if(['action','effect','decision'].some(field=>query[field]&&query[field]!==c[field]))return false
    const keys=c.keys.map(key=>engineNames[key.split('/')[0]]).join(' ')
    const haystack=[c.title,c.tab,c.q,c.aliases,c.action,c.effect,c.decision,...groups[c.g],...c.choices,c.prompt,keys,c.id].join(' ').toLowerCase()
    return words.every(word=>haystack.includes(word))
  }).sort((a,b)=>rank(b,ctx)-rank(a,ctx))
}
function landing(item,compact){
  const [base,group]=groups[item.g]
  const direct=item.g===2&&!compact
  const name=item.g===4?'第 '+item.tab+' 组「'+item.title+'」':'「'+item.tab+'」'
  const hint=direct?'直接进入'+name:item.g===4?'找到'+name:'打开后点顶部'+name
  return {group,hint,file:'../'+base+'/'+(direct?'play/'+item.id+'.html':'lab.html')}
}

// 索引专用线稿和海湾插图，不依赖实验页的画布或图像。
const symbols={
 span:'M4 25V13M28 25V13M2 13H30M7 24Q16 6 25 24M9 8V5M23 8V5M9 6H23',
 dive:'M6 13h20a5 5 0 0 1 0 10H9a5 5 0 0 1 0-10M12 13V8h7V5h4M18 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0M11 18h1',
 press:'M6 26V8h20v18zM6 13h20M11 8V4m10 4V4M11 19h10m-10 3h6',
 woods:'M16 4 7 15h4L4 23h24l-7-8h4zM16 23v5',
 pool:'M4 9h8l4 7 4-7h8v15H4zM7 19q3-3 6 0t6 0t6 0',
 store:'M4 13 16 5l12 8v14H4zM10 27V15h12v12M10 19h12m-12 4h12',
 map:'M4 8l8-4 8 4 8-4v20l-8 4-8-4-8 4zM12 4v20m8-16v20',
 queue:'M11 5h16v18H11zM5 11v17h16M16 11h6m-6 5h4',
 proof:'M21 13a8 8 0 1 0-16 0 8 8 0 1 0 16 0M19 19l9 9m-19-15 3 3 5-6',
 pay:'M16 4q-1 7-7 10a8 8 0 1 0 14 1l-1-5-3 3zM16 18q-6 6 0 9q6-3 0-9',
 tide:'M5 17Q15 4 23 15l5-5v13l-5-5Q15 29 5 17zM11 16h1M17 8V4',
 tea:'M5 13h18v5a8 8 0 0 1-8 8h-2a8 8 0 0 1-8-8zM23 14q10 0 1 7M10 9q3-2 0-5m6 5q3-2 0-5',
 leap:'M3 24h8v4H3zM22 19h7v9h-7zM6 19Q13 2 24 11M18 13l7-1-2-7',
 route:'M15 4 11 12 3 14l6 5-1 9 8-4 8 4-1-9 6-5-9-2z',
 snow:'M16 3v26M5 9l22 14M5 23 27 9M12 6l4 3 4-3M12 26l4-3 4 3',
 beat:'M12 22V9l14-4v14M12 14l14-4M12 22a4 4 0 1 0-8 0 4 4 0 1 0 8 0M26 19a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
 harbor:'M16 13V4l9 9zM11 8 5 15h6zM4 19h24l-5 6H9z',
 box:'M4 10 16 4l12 6v12l-12 6-12-6zM4 10l12 6 12-6M16 16v12M10 7l12 6v5',
 ledger:'M8 4h13l5 5v18H8zM20 4v7h6M12 18l3 3 7-7',
 sustain:'M4 14h24v5H4zM8 7v2m16-2v2M8 24v2m16-2v2',
 courier:'M5 7h22v16H14l-6 5v-5H5zM10 13h12M10 17h7',
 path:'M4 25h20a5 5 0 0 0 0-10H9a5 5 0 0 1 0-10h11M19 2l5 3-5 4',
 platform:'M4 25h24M7 19v-7h18v7zM12 12V5h8v7M9 19v6m14-6v6',
 freight:'M3 8h16v13H3zM19 12h5l5 6v3H19M12 23a3 3 0 1 0-6 0 3 3 0 1 0 6 0M26 23a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
 spin:'M6 17a10 10 0 1 0 20 0 10 10 0 1 0-20 0M12 9q-1 10 12 12M9 24q5-10 15-12',
 meeting:'M5 8h22v19H5zM5 14h22M11 4v7m10-7v7M11 20l3 3 6-6',
 drift:'M6 26Q6 7 21 7H27M15 26q0-11 10-10h2M10 24l1-4m4-5 3-2m5-2h3',
 release:'M4 15h4l3-8 4 19 4-18 3 12 2-5h4'
}
const palettes=[['#ffd48a','#774216'],['#a9ebd8','#105951'],['#fcc0aa','#863838'],['#bed6ff','#224778'],['#d8ccfc','#54418b']]
function icon(c){
 const [bg,fg]=palettes[c.g]
 return '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="0" y="0" width="48" height="48" rx="14" fill="'+bg+'"/><path transform="translate(8 8)" fill="none" d="'+symbols[c.id]+'" stroke-width="2.4" stroke="'+fg+'" stroke-linejoin="round" stroke-linecap="round"/></svg>'
}
function poster(c,pick){
 const warm='#fff5d8',ink='#1a263f',orange='#f66b40',mint='#7ffff0',gold='#ffbd39',teal='#176354'
 const shape=(d,color,stroke=0)=>'<path d="'+d+'" '+(stroke?'fill="none" stroke="'+color+'" stroke-width="'+stroke+'"':'fill="'+color+'"')+'/>'
 const oval=(x,y,w,h,f)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+f+'"/>'
 const rect=(x,y,w,h,f,r=2)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+f+'" rx="'+r+'"/>'
 const at=(x,y,s,v)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+v+'</g>'
 const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
 const dark=document.documentElement.dataset.theme==='dark'
 const night=dark||['beat','sustain','release','route'].includes(c.id)
 const sky=night?'#304777':['#87d9de','#8ad4cc','#f9cf95','#a7d9ee','#c8c4f1'][c.g]
 const sea=night?'#175678':'#36abae',wave=night?'#386e9c':'#66d4d0'
 const tree=(x,y,f)=>at(x,y,f,rect(-3,-28,7,30,'#984e34')+oval(0,-34,16,23,teal)+oval(-4,-39,12,17,'#44955e')+oval(5,-36,4,4,gold))
 const home=(x,y,f)=>at(x,y,f,rect(-25,-31,50,33,warm)+rect(-11,-23,14,25,ink)+rect(10,-25,10,12,'#4bb8c3')+shape('M-33 -30L-13 -58H13L33 -30Z',orange)+shape('M-33 -30L-13 -58L4 -30Z',warm)+oval(-13,-39,4,4,teal))
 const boat=(x,y,f)=>at(x,y,f,oval(0,4,48,6,'#17576a')+shape('M-45 -21H45L29 0H-23Z',orange)+rect(-21,-42,41,24,warm)+rect(-16,-37,19,12,ink)+shape('M-4 -43v-25',ink,3)+shape('M-3 -67l28 7-28 8Z',gold)+shape('M-31 -11h65',warm,4))
 const island=(x,y,f)=>at(x,y,f,oval(0,6,86,9,'#1b6077')+rect(-75,-23,150,28,'#bb7247',13)+oval(0,-16,76,15,'#bdd85f')+tree(-44,-20,.9)+home(1,-21,.88)+tree(44,-24,1.15))
 const star=(x,y,f)=>at(x,y,f,shape('M0 -18L6 -6L19 -4L10 5L12 19L0 12L-12 19L-10 5L-19 -4L-6 -6Z',gold))
 let body=rect(0,0,600,180,sky)
 body+=oval(480,43,29,29,warm)
 body+=night?oval(490,34,23,23,sky)+repeat(24,j=>oval(23+97*j%560,13+29*j%62,1.6,1.6,'#ffffffcc')):
 repeat(3,j=>at(160+198*j,49-13*(j%2),.8,oval(0,0,43,9,'#fffcf1c9')+oval(-13,-4,17,15,'#fffcf1d9')+oval(11,-6,13,10,'#fffcf1c9')))
 body+=shape('M0 66L61 38L146 87L199 58L254 89L339 38L443 81L554 53L600 77V145H0Z',night?'#334a6b':'#61acb1')
 body+=shape('M0 82Q71 52 183 96T366 73Q420 55 600 98V124H0Z',night?'#224066':'#348783')
 body+=rect(0,101,600,79,sea)+repeat(28,j=>shape('M'+(j*137%597-6)+' '+(109+j*59%70)+'q11 -4 23 0t17 0',wave,3))
 const light=pick===null?gold:pick?mint:'#ffb199'
 if(c.id==='span'||c.id==='leap'||c.id==='path'){
  body+=island(107,139,1.28)+island(490,123,1.45)
  if(c.id==='leap'){
   body+=shape('M193 111Q259 -13 395 82','#fff5d8',3)+star(306,30,1)+oval(pick===1?315:254,pick===1?43:62,15,15,orange)
  }else{
   body+=shape('M192 112L403 91',ink,16)+shape('M192 110L403 89',pick===0?'#d38754':gold,10)
   body+=repeat(4,i=>at(209+i*55,100-i*5,1,rect(-4,0,8,45,ink)+rect(-5,-2,10,9,warm)))
   body+=pick===0?shape('M203 116L386 99L389 137L207 149Z','#b47748'):boat(299,163,.71)
  }
 }else if(['beat','sustain','release'].includes(c.id)){
  body+=repeat(3,j=>rect(0,70+j*32,600,6,'#79b7d8',3))+repeat(9,j=>at(34+j*67,73+j%3*32,1,oval(0,0,14,11,light)+rect(9,-33,5,32,light)))
  body+=rect(pick===1?376:275,20,5,140,warm)
 }else if(['tide','dive'].includes(c.id)){
  body+=boat(105,117,.91)+shape('M138 97Q262 -9 341 115',ink,3)+repeat(8,j=>oval(383+j*22,133-29*Math.sin(j),4+j%3,4+j%3,mint))
  body+=at(pick===1?335:315,132,1,shape('M-32 0L-60 -24V24Z',gold)+oval(0,0,38,21,orange)+oval(18,-4,7,7,warm)+oval(20,-4,4,4,ink))
  body+=island(546,115,.8)
 }else if(c.id==='pool'){
  body+=island(87,129,.81)+boat(498,143,.84)
  body+=repeat(25,j=>{
   const x=j%5,y=Math.floor(j/5),rock=[6,8,11,17,18].includes(j),gate=[7,13,14].includes(j)
   const block=j===7||j===13&&pick===0||j===14&&pick===1
   const sign=j===7?'北':j===13?'内':j===14?'外':j===12?'泉':''
   const wet=j===12||j===13&&pick!==0||pick===null
   return at(292+(x-2)*46,91+(y-2)*33,1,rect(-22,-15,44,34,ink,6)+rect(-22,-16,44,31,rock?'#5a7980':block?orange:gate?gold:wet?'#4bcdd3':'#f8d689',6)
    +(rock?shape('M-14 3L-6 -7L3 -7L13 6H-12Z','#92a8a3'):'')
    +(sign?'<text x="0" y="7" font-weight="bold" font-size="19" text-anchor="middle" fill="'+ink+'">'+sign+'</text>':''))
  })
 }else if(['woods','map'].includes(c.id)){
  body+=island(81,123,.84)+boat(495,140,.86)
  body+=repeat(9,j=>{
   const a=j%3,b=Math.floor(j/3)
   return at(288+(a-b)*55,52+(a+b)*25,1,shape('M-53 0L0 23L53 0V9L0 34L-53 9Z','#9e6036')+shape('M-53 0L0 23L53 0L0 -24Z',j%2?'#9fc954':light)+
    (c.id==='woods'?j%2&&!(pick===0&&j<4)?tree(0,4,.82):'':j===4?star(0,-7,.79):j===6||j===2?home(0,2,.55):''))
  })
 }else if(['spin','drift','snow','freight','platform'].includes(c.id)){
  body+=island(82,119,.9)+island(528,114,.92)+shape('M0 157Q139 161 273 122T600 152',ink,42)+shape('M0 157Q139 161 273 122T600 152',warm,3)
  body+=at(pick===1?363:245,pick===1?112:126,1,c.id==='spin'?oval(0,-20,26,26,gold)+shape('M-26 -20H26M0 -45Q20 -24 0 5',ink,4):rect(-49,-29,100,31,orange,9)+rect(-27,-53,50,29,gold,7)+rect(-15,-46,31,15,ink)+oval(-27,2,12,12,ink)+oval(25,2,12,12,ink)+oval(-27,2,5,5,warm)+oval(25,2,5,5,warm))
 }else if(['harbor','route','ledger','proof','courier','meeting'].includes(c.id)){
  body+=island(113,111,1.05)+island(500,117,1.17)+boat(pick===1?331:271,146,1.06)+boat(403,165,.68)
 }else{
  body+=island(132,128,1.08)+island(475,132,1.22)+boat(69,164,.62)
  body+=rect(209,61,180,91,warm,6)+shape('M187 75L218 29H378L410 75Z',orange)+repeat(7,i=>rect(201+28*i,65,27,20,i%2?warm:orange,7))+rect(228,93,143,46,ink)+repeat(pick===1?4:3,j=>rect(237+j*32,102,23,28,j%2?gold:mint,5))
 }
 return '<svg viewBox="0 0 600 180" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>'
}

const by=id=>document.getElementById(id)
const text=(id,t)=>by(id).textContent=t
const ctx=context(location.href)
const state={text:'',action:'',effect:'',decision:''}
const picks=new Map()
const themes=matchMedia('(prefers-color-scheme: dark)')
let manual=false,selected,active=[]
function theme(on){
  document.documentElement.dataset.theme=on?'dark':'light'
  by('theme').setAttribute('aria-label',on?'切换到浅色':'切换到深色')
  by('theme').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(on?'<circle cx="12" cy="12" r="6"/><path stroke="currentColor" stroke-width="2" d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>':'<path d="M19 16A9 9 0 0 1 8 4 9 9 0 1 0 19 16Z"/>')+'</svg>'+(on?'浅色':'深色')
  if(selected)show()
}
function choose(c){
  selected=c
  for(const button of by('list').children)button.setAttribute('aria-pressed',String(button.dataset.id===c.id))
  show()
  by('question').focus({preventScroll:true})
  by('hero').scrollIntoView({block:matchMedia('(max-width:860px)').matches?'start':'nearest'})
}
function show(){
  const c=selected,h=landing(c,compact),pick=picks.get(c.id)??null
  text('ribbon',h.group+' · '+(c.g===4?'第 '+c.tab+' 组':c.tab))
  by('art').innerHTML=poster(c,pick)
  text('crumb',c.action+' / '+c.decision+'　·　看'+c.effect)
  text('question',c.q)
  text('prompt',c.prompt)
  for(const [j,id] of ['a','b'].entries()){
    const button=by(id)
    button.textContent=c.choices[j]
    button.setAttribute('aria-pressed',String(pick===j))
    if(pick!==null){
      const outcome=document.createElement('strong')
      outcome.textContent=c.results[j]
      button.append(outcome)
    }
    button.onclick=()=>{picks.set(c.id,j);show()}
  }
  text('readout',pick===null?'先选一个做法，就能比较两种结果。':c.why)
  text('hint',h.hint)
  text('step',c.step)
  by('go').setAttribute('href',h.file)
  const direct=c.g===2&&!compact
  by('full').hidden=!direct
  if(direct){
    by('full').setAttribute('href',landing(c,true).file)
    text('hint',h.hint+' · 整册内点同名页签')
  }else by('full').removeAttribute('href')
  by('go').textContent='打开'+(direct?'「'+c.tab+'」':h.group)
  const arrow=document.createElement('span')
  arrow.textContent='↗';arrow.setAttribute('aria-hidden','true')
  by('go').append(arrow)
  by('go').setAttribute('aria-label','打开'+h.group+'，'+h.hint+'，在新标签打开')
}
function refresh(){
  state.text=by('search').value
  for(const key of ['effect','decision'])state[key]=by(key).value
  active=find(state,ctx)
  for(const tab of document.querySelectorAll('.tabs button'))tab.setAttribute('aria-pressed',String(state.action===tab.dataset.action))
  text('count',active.length+' 个实验 · 点击预览')
  by('match').hidden=!ctx.engine
  const matched=active.filter(c=>rank(c,ctx)).length
  if(ctx.engine)text('match',engineNames[ctx.engine]+(matched?'相关 · '+matched+' 项优先':'暂无匹配 · 按动作浏览'))
  by('grid').hidden=!active.length
  by('empty').hidden=!!active.length
  by('jumpList').hidden=!active.length
  text('jumpList','挑选实验 · '+active.length+' 项 ↓')
  by('list').replaceChildren()
  by('list').scrollTop=0
  selected=active[0]
  if(!selected){by('go').removeAttribute('href');by('full').removeAttribute('href');return}
  for(const c of active){
    const button=document.createElement('button')
    button.type='button'
    button.dataset.id=c.id
    button.className='entry'
    button.setAttribute('aria-pressed',String(c===selected))
    button.innerHTML=icon(c)+'<span><small>'+(rank(c,ctx)?'<em>相关</em>':'')+(c.g===4?c.title:c.tab)+' · '+c.decision+' · '+c.effect+'</small>'+c.q+'</span><i aria-hidden="true">›</i>'
    button.onclick=()=>choose(c)
    by('list').append(button)
  }
  show()
}
for(const key of ['effect','decision']){
  for(const value of new Set(items.map(c=>c[key])))by(key).add(new Option(value,value))
  by(key).onchange=refresh
}
for(const label of ['',...new Set(items.map(c=>c.action))]){
  const button=document.createElement('button')
  button.type='button'
  button.textContent=label||'全部'
  button.dataset.action=label
  button.onclick=()=>{state.action=label;refresh()}
  by('match').before(button)
}
function clearAll(){
  for(const key of ['search','effect','decision'])by(key).value=''
  state.action=''
  refresh()
}
by('search').oninput=refresh
by('clear').onclick=clearAll
by('reset').onclick=()=>{clearAll();by('search').focus()}
by('theme').onclick=()=>{manual=true;theme(document.documentElement.dataset.theme!=='dark')}
themes.addEventListener('change',()=>{if(!manual)theme(themes.matches)})
theme(themes.matches)
refresh()

})()
