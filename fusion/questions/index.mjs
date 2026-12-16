// 这些是作者可以指定的改编，不是对参考作品的事实断言。
// 每个按钮只传一个完整值。顺序固定为 sweep、switch、pulse，不暴露参数名。
const moves = {
  workshop: [
    ['加工木料扩仓','伐木后决定先交货，还是留木料建仓。'],
    ['开店自己报价','进货烤蛋糕，按顾客预算决定卖价。'],
    ['采果做订单','采苹果榨汁，按库存选大单或小单。']
  ],
  idle: [
    ['升级自动产线','矿炉自己运转，你决定先升级哪台。'],
    ['调配动力卖货','调配矿炉动力，等好价再卖晶石。'],
    ['连点蓄力增产','连续点按触发增产，把收益投入建楼。']
  ],
  settle: [
    ['选地建小城','水塔旁盖房，再建公园吸引居民。'],
    ['接通生产基地','让风塔和矿场连上工坊，缺电就会停工。'],
    ['布置花园街景','屋旁种树挖池，让相邻房屋连成街。']
  ],
  quest: [
    ['接委托上路','先选委托，再按要求摘星或采果。'],
    ['选人配阵容','招募旅伴，挑两人搭档去摘星。'],
    ['训练伙伴学技能','花经验学一招，同时摘星和采果。']
  ],
  story: [
    ['选人帮忙改结局','灯油留给谁，会影响信任和结局。'],
    ['查线索辨方向','比对纸条上的印记，排除走不通的路。'],
    ['用物资换出路','沿途交换物资，最后决定点灯还是搭桥。']
  ],
  tactics: [
    ['占格扩领地','沿相邻格扩张，夺回地块切断藤蔓。'],
    ['走格提前拦截','看影兽下一步去哪里，先移到那一格。'],
    ['布灯守路','看影兽从哪来，在路边选格布灯。']
  ],
  deck: [
    ['回收能量再出牌','回收还是出牌，要给下一手留能量。'],
    ['边打边组牌','从三张牌里挑一张，决定加牌还是换牌。'],
    ['安排出牌连锁','先出绿牌再接蓝牌，最后用红牌收尾。']
  ],
  traverse: [
    ['循灯徒步找路','找下一盏金灯，走到旁边停下来点亮。'],
    ['选边绕过岩台','从岩台两侧找路，顺路去蓝泉补油。'],
    ['规划冲刺补给','先看路程，再决定冲刺还是补给。']
  ],
  stealth: [
    ['绕过巡游的光','观察亮格怎么移动，找条暗路去投信。'],
    ['藏进阴影盖印','先在两处阴影停稳盖印，再把信投出去。'],
    ['等灯暗了再走','看准屋脊熄灯的空隙，分段穿过去。']
  ],
  survive: [
    ['绕场找护盾','沿边缘避开追兵，顺路捡起护盾。'],
    ['躲追兵抢光团','从追兵之间穿过，挑一个光团。'],
    ['避开成批追兵','新一批影兽出现时，换条路收集光团。']
  ],
  duel: [
    ['连续换台蓄力','躲过预警，连续落对平台，蓄满后回弹。'],
    ['看方向弹回星铃','先换台躲避，再按箭头转身回弹。'],
    ['抓时机回弹','看光圈收紧，在星铃到手时按一下弹回。']
  ],
  aim: [
    ['跟拍飞鸟','移动取景框跟住飞鸟，等对焦完成再拍。'],
    ['找出藏着的精灵','盯住叶片间的空隙，等精灵露面再拍。'],
    ['依次拍亮星点','按编号追踪会移动的星点，逐个拍下。']
  ],
  jump: [
    ['连续起跳摘星','跟着平台向前跳，把星星逐个收齐。'],
    ['转身跳上高台','落地后反向起跳，左右折返登高。'],
    ['控制高低跳','按住或轻点跳跃，跨过宽窄不同的缺口。']
  ],
  drive: [
    ['沿长弯转向','车辆自动前进，小幅转动方向穿过路门。'],
    ['左右折返过弯','看前面弯道的方向，及时反向转弯。'],
    ['应对连续急弯','看弯道的疏密，调整换向的时机。']
  ],
  fly: [
    ['沿弧线滑翔','上下左右调整航向，沿弧线穿环。'],
    ['变向穿过航门','变向时调整高度，穿过下一道门。'],
    ['择机加速滑翔','看航门的间距，挑较长的一段加速。']
  ],
  logic: [
    ['推箱到指定位置','绕到箱子背后，把它推入金圈。'],
    ['踩踏板开路','按顺序踩踏板，利用交替开合的桥过路。'],
    ['预判冰面落点','一滑就到墙边，先看在哪格能停住。']
  ],
  circuit: [
    ['旋转拼块接光','逐格转动石片，让光一路通到终点。'],
    ['转动联动齿轮','转一个，另一个反转，兼顾两路光。'],
    ['移整列接双线','整列下移，接通金蓝两条光路。']
  ],
  collect: [
    ['给家具搭摆件','把茶壶等摆件放到配套家具旁的空位。'],
    ['整理错位物品','拿起错放的物件，跟另一列交换。'],
    ['配对露出后排','取走前排两件同款，再看后面露出什么。']
  ],
  merge: [
    ['交换凑三消','交换相邻果子，横竖排成三个就能消除。'],
    ['合成高阶果子','合并同级同类果子，选好升级落点。'],
    ['沿格连同色果子','沿邻格连同类果子，能退一步改线。']
  ],
  pulse: [
    ['按住长音再松手','音符到位时按住，等长音结束再松开。'],
    ['分左右接音符','看箭头提示，按对应方向接住音符。'],
    ['跟拍轻点','等星点进入圆圈，跟着音乐点一下。']
  ],
  dispatch: [
    ['两艇分头送','按三岛邮件的时限，分派两艘艇。'],
    ['安排工位','先采果和造纸，凑齐后调艇装箱。'],
    ['预判到站','看下一班预告，提早调足人手。']
  ],
  construct: [
    ['铺桥后发货','连通礼屋，送达后拆桥再用。'],
    ['拼出花岛','围着花心造地，岛形可以旋转。'],
    ['筑堤围池','借礁石围住水面，让面积符合要求。']
  ],
  expedition: [
    ['负重返航','采珠后回船卸货，留够氧气。'],
    ['日月配对','把两色贝带回船，攒成一对才得分。'],
    ['趁潮采珠','抢亮贝，或多耗氧撬开一枚闭贝。']
  ],
  deduce: [
    ['校时查车次','校准站钟，按到站时间筛车次。'],
    ['对照两条线索','看扣子形状和纹数，排除错票。'],
    ['逐站追查','沿交接线路，推算每一段的交接站。']
  ],
  sport: [
    ['蓄力踢足球','先瞄球门，蓄力到合适位置时松手。'],
    ['跑位回网球','跑到落点，看准时机打向另一侧。'],
    ['推高尔夫球入洞','看草坡和旗杆，调整推球方向与力道。']
  ]
}

const routes = new Map(Object.entries(moves).flatMap(([engine, rows]) =>
  ['sweep','switch','pulse'].map((pattern,i) => [engine+'.'+pattern,rows[i]])))
const worlds = new Map([
  ['ink',['水墨山色','青绿山影和浅雾，远景层层淡开。']],
  ['alpine',['明亮雪岭','冷蓝山峰衬着积雪，画面清亮。']],
  ['dusk',['暖色沙海','橙金色的天光照在沙丘和岩壁上。']],
  ['neon',['霓虹夜城','深色天幕下，城市轮廓亮起彩色灯光。']]
])
const feels = new Map([
  ['flow',['平顺好调','反应平缓，给操作留出调整余地。']],
  ['snap',['轻点快应','短按很快有回应，适合连续操作。']],
  ['weight',['沉稳有分量','转向更沉，连续按键时多留点时间。']]
])

// 每个问题都让作者在可观察的不同操作之间做选择。菜单本身不说明原作有什么。
// 首项不具有特殊含义，调用方不要用 choices[0] 填补空项。
const menus = {
  lanes: ['分路推塔，单人玩想留哪步？','tactics.sweep quest.switch tactics.pulse','单人改编，省去联机、兵线和拆塔。'],
  lanesSolo: ['分路竞技，最想亲自决定什么？','tactics.sweep quest.switch tactics.pulse','单人改编，省去多线推进和实时团战。'],
  contest: ['团队争夺，你想保留哪步？','tactics.sweep quest.switch tactics.pulse','单人改编，省去实时组队对抗。'],
  zone: ['争夺据点，你想怎么抢先手？','tactics.sweep tactics.switch tactics.pulse','改编成单人走格，省去实时对抗。'],
  lineup: ['排阵时，你想先决定什么？','quest.switch tactics.switch quest.pulse','改编为单人调度，省去整队交锋。'],
  coach: ['带队时，你更想做哪种决定？','quest.switch quest.pulse tactics.switch','借选人和调度做改编，省去联赛。'],
  partners: ['搭档冒险，你最想保留什么？','quest.switch quest.pulse quest.sweep','改为单人带队，由你指定玩法。'],
  road: ['守住一条路，你会怎么布局？','tactics.pulse tactics.switch tactics.sweep','单人回合改编，省去实时指挥。'],
  party: ['派对改成单人，想比哪种本领？','pulse.pulse duel.pulse jump.pulse','改编为单人短局，省去同屏比拼。'],
  partyBoard: ['棋盘派对，你最想做哪步？','tactics.sweep logic.pulse collect.pulse','单人改编，省去投骰和轮流对战。'],
  partyMove: ['搬运改成单人，想动手做什么？','logic.sweep collect.switch collect.sweep','改编为格子操作，省去双人抬举。'],
  partyGuess: ['看图猜词，最想留哪一步？','aim.switch collect.pulse story.switch','单人改编，省去绘画和轮流猜词。'],
  partyRace: ['障碍派对，你想练哪一招？','jump.pulse duel.sweep jump.switch','按偏好改单人闯关，省去碰撞淘汰。'],
  construct: ['想在海上搭什么？','construct.sweep construct.switch construct.pulse','改编成造岛，搭错可以拆回。'],
  expedition: ['下潜后，怎么带回收获？','expedition.sweep expedition.switch expedition.pulse','改编成单人采珠，回船才计分。'],
  evidence: ['你想靠哪种线索找答案？','deduce.sweep deduce.switch deduce.pulse','改编成小站查票，线索由你指定。'],
  deduce: ['单人推理，你想怎么判断？','story.switch deduce.switch story.sweep','单人改编，省去发言投票。'],
  dispatch: ['任务挤在一起，你想怎么分工？','dispatch.sweep dispatch.switch dispatch.pulse','单人改编，独自调配两艘艇。'],
  pin: ['把弹射拆开，你更想练什么？','duel.pulse sport.sweep sport.pulse','改编成回弹或控力，省去弹珠台。'],
  billiards: ['瞄准入袋，最想留哪项技巧？','sport.pulse sport.sweep','改编为高尔夫或足球，省去撞球。'],
  winter: ['滑行过关，想挑战哪种落点？','logic.pulse jump.pulse jump.switch','单人改编，省去器材和特技评分。'],
  fishing: ['等目标出现时，你想练什么？','duel.pulse aim.sweep','借等待时机改编，省去鱼竿和钓线。'],
  raceTrack: ['赛道上，你想练哪种转向？','drive.switch drive.pulse drive.sweep','改编成单人驾车过门，省去排名。'],
  ride: ['骑行改成短局，想练什么？','drive.switch traverse.pulse jump.pulse','自由改编，省去坐骑和真实骑行。'],
  runRace: ['要跑完这段路，你想怎么过？','jump.pulse traverse.pulse jump.switch','单人改编，省去对手和名次。'],
  raceWing: ['空中竞速，你想保留哪种操作？','fly.pulse fly.switch fly.sweep','改编成滑翔穿门，省去对手竞逐。'],
  farmLife: ['农家日常，你最想忙哪件事？','workshop.pulse workshop.switch settle.pulse','用采收和布置改编，省去季节模拟。'],
  everyday: ['过一天新生活，你最想做什么？','collect.sweep workshop.pulse story.sweep','选一段日常改编，省去长期人生模拟。'],
  residence: ['安顿新家，你想先做什么？','collect.sweep settle.pulse workshop.pulse','单人布置或手作改编，省去起居模拟。'],
  nurture: ['陪伴成长，你更想亲手做哪步？','quest.pulse quest.switch story.sweep','改编成旅伴成长，省去长期饲养。'],
  dating: ['相处时，你更在意哪种决定？','story.sweep story.pulse','改编成短篇互助，省去完整恋爱线。'],
  actionTrip: ['一路闯关，你更想做哪件事？','traverse.sweep duel.switch story.sweep'],
  investigate: ['遇到一道谜，你会怎么找答案？','story.switch logic.sweep aim.switch'],
  open: ['这局你最想亲手做哪件事？','traverse.sweep logic.sweep settle.sweep'],
  manage: ['这局经营，你想亲自管什么？','workshop.switch idle.switch settle.sweep'],
  shop: ['开个小作坊，你想忙哪一环？','workshop.switch workshop.pulse workshop.sweep'],
  factory: ['经营产线，你想怎么提高产量？','idle.sweep idle.switch workshop.sweep'],
  idle: ['装置自己运转时，你想怎么参与？','idle.sweep idle.switch idle.pulse'],
  city: ['给你一块空地，你想怎么建？','settle.sweep settle.switch settle.pulse'],
  homestead: ['从布置家园开始，你想做哪一步？','settle.pulse collect.sweep settle.sweep'],
  harvest: ['这局你想亲手经营哪种生意？','workshop.pulse workshop.switch workshop.sweep'],
  cosy: ['这局想轻松做点什么？','collect.sweep settle.pulse idle.sweep'],
  sort: ['面对一堆物件，你想怎么整理？','collect.switch collect.pulse collect.sweep'],
  squad: ['小队出发前，你想先安排什么？','quest.switch tactics.switch quest.pulse'],
  planning: ['经营一片新地，你更想管哪件事？','settle.sweep settle.switch workshop.sweep'],
  team: ['组队时，你更想决定什么？','quest.switch quest.pulse tactics.switch','单人改编，只挑一项队伍决策。'],
  role: ['扮演一个角色，你最想做什么？','quest.switch quest.pulse story.sweep'],
  actionRole: ['角色冒险里，你最想掌握哪一手？','duel.switch quest.pulse quest.switch'],
  quest: ['踏上旅程时，你想做哪种选择？','quest.sweep quest.switch quest.pulse'],
  map: ['只走一段路，你想怎么探索？','traverse.switch logic.switch quest.sweep'],
  journey: ['这段旅程里，你想把心思放在哪？','traverse.sweep traverse.pulse quest.sweep'],
  venture: ['探索途中，你想怎么应付意外？','traverse.pulse stealth.sweep survive.switch'],
  stealth: ['经过巡逻区，你想怎么找到空隙？','stealth.sweep stealth.switch stealth.pulse'],
  chase: ['遇到危险，你更想用什么办法？','stealth.sweep survive.sweep logic.switch'],
  action: ['操作角色时，你最想练哪一手？','survive.switch duel.pulse jump.pulse'],
  react: ['看到预警，你想怎么回应？','duel.sweep duel.switch duel.pulse'],
  dodge: ['追兵出现时，你想怎么脱身？','survive.sweep survive.switch survive.pulse'],
  target: ['换成拍照挑战，你想怎么拍？','aim.sweep aim.switch aim.pulse'],
  platform: ['跳到下一处落点，你想怎么跳？','jump.sweep jump.switch jump.pulse'],
  race: ['开车过弯，你想挑战哪段路？','drive.sweep drive.switch drive.pulse','指定单人弯道，车辆会自动前进。'],
  pilot: ['这段路，你想用什么方式通过？','fly.sweep drive.switch traverse.switch'],
  fly: ['控制滑翔时，你想怎么穿门？','fly.sweep fly.switch fly.pulse'],
  court: ['球场上，你更想练哪一手？','sport.switch sport.sweep sport.pulse','单人改编，可换球种，省去整场比赛。'],
  golf: ['瞄准之后，最想练哪种控球？','sport.pulse sport.sweep sport.switch','按偏好选一项练习，省去整场比赛。'],
  sport: ['改成单人练习，你想练哪一球？','sport.sweep sport.switch sport.pulse','按偏好换成单项球技，省去整场比赛。'],
  beat: ['跟着音乐，你更想怎么按？','pulse.pulse pulse.switch pulse.sweep'],
  puzzle: ['解谜时，你更想怎么找答案？','logic.sweep circuit.sweep story.switch'],
  mechanism: ['想打开通路，你更想操作什么？','logic.switch circuit.switch circuit.pulse'],
  maze: ['前路被挡住了，你想怎么过？','logic.sweep logic.switch logic.pulse'],
  wire: ['想接通光路，你想怎么调整？','circuit.sweep circuit.switch circuit.pulse'],
  seek: ['寻找线索时，你想亲自做哪一步？','story.switch aim.switch collect.pulse'],
  match: ['一盘小果子，你想怎么玩？','merge.sweep merge.switch merge.pulse'],
  story: ['你想怎么改变故事结局？','story.sweep story.switch story.pulse'],
  tactics: ['轮到你布局，你想先做什么？','tactics.switch tactics.pulse tactics.sweep'],
  defense: ['守住一片地，你想怎么布置？','tactics.pulse tactics.switch settle.switch'],
  strategy: ['做决策时，你想管哪一层？','tactics.sweep tactics.switch settle.switch'],
  card: ['手里有一组牌，你想怎么取舍？','deck.switch deck.pulse deck.sweep'],
  run: ['这一局里，你最想靠什么变强？','deck.switch quest.pulse duel.sweep'],
  solo: ['改成单人局，你想做哪种选择？','quest.switch tactics.switch tactics.pulse','按你的偏好改编，省去实时配合。']
}

// 只认受控术语。标题、编号、商品名、自由文本、优先分与原作介绍都不参与猜测。
// 同一条线索仅用一次。类别与标签可相互补充，也允许两类关注点发生冲突。
const vocabulary = [
  ['actionRole',/动作角色扮演|动作冒险角色扮演|动作RPG|action ?rpg/i],
  ['role',/角色扮演|日式角色|角色成长|技能成长|养成|角色冒险|角色培养|RPG|角色收集|英雄升级/i],
  ['quest',/任务委托|接任务|收集冒险|^冒险$|委托|同伴旅行|角色旅行/],
  ['team',/队伍选择|队伍搭配|招募同伴|伙伴|编队|队员调度|小队协作|招募船员|同伴招募|驯养|宠物养成|招募队员|生物收集|球员管理|体育经理/],
  ['shop',/店铺|开店|商店|卖货|买卖|交易|商贸|进货|贸易|经商|营业|烘焙|订单|餐厅|餐饮|烹饪/],
  ['harvest',/种植|农场|农业|种田|农田|采收|田园|采摘|耕作/],
  ['factory',/自动化|工厂|生产线|资源生产|物流|流水线|资源调度|动力分配/],
  ['idle',/挂机|增量|点击器|放置游戏|自动生产|放置经营|放置与增量/],
  ['city',/市政|城市营造|模拟城市|城市建造|城市建设|城市规划|城镇建设|城镇经营|建设管理|建筑|城建|建设基地|建城|建造|聚落|殖民|基地建设|据点建设|基地经营|沙盒/],
  ['homestead',/庭院|街景|装饰|装修|房屋|家园|庭园|摆放|家居|布置/],
  ['manage',/经营|管理|生产|经济|调配资源|资源分配|商战|资本主义|制作|工作模拟/],
  ['cosy',/桌面伴侣|桌面宠物|治愈|放松|生活模拟|休闲|休假/],
  ['sort',/整理|收纳|归位|^收集$|清洁|摆件|配对/],
  ['story',/分支|文字游戏|视觉小说|情节|选择取向|多结局|叙事|文字冒险|选择冒险|互动小说|对话|恋爱|剧情|自选历险/],
  ['seek',/侦探|证据|推理|调查|破案|线索|寻物|悬疑|隐藏物体|找物|找茬|指向点击/],
  ['map',/探索|开图|跑图|找路|探险|探路|开放世界|漫游|寻路|游历|冒险地图/],
  ['journey',/徒步|步行|跋涉|徒步旅行|攀登|远行|旅行模拟|野外补给/],
  ['venture',/求生|生存制作|饥饿|荒野生存/],
  ['stealth',/潜行|隐身|躲藏|躲猫猫|潜伏|潜入|绕行|躲避视线/],
  ['chase',/恐怖|灵异|逃脱|逃生|逃跑|惊悚|追逐|怪物追赶/],
  ['dodge',/弹幕|躲避|闪避|走位生存|波次生存|割草|清群|怪潮/],
  ['react',/招架|格挡|回弹|反击|对招|格斗|类魂|对打|武术|连段|砍杀|连招/],
  ['target',/摄影|拍照|取景|追踪瞄准|瞄准|第一人称射击|第三人称射击|FPS/i],
  ['platform',/跳跃|跑酷|平台游戏|平台动作|平台解谜|攀爬|蹬墙|跳台|[23]D 平台/i],
  ['action',/动作|闯关|过关|街机|清版|对战|射击|战斗|即时操作|按键移动|触控移动|任务挑战/],
  ['run',/轻度 ?Rogue|类 ?Rogue|肉鸽|Roguelite|Roguelike|随机成长/i],
  ['card',/卡牌|出牌|套牌|手牌|卡组|牌组|牌局/],
  ['defense',/塔防|守点|守线|防守|防御塔/],
  ['tactics',/战棋|布阵|棋盘|走格|走位|战术|回合|自走棋|局部策略/],
  ['strategy',/策略|战略|扩张|资源争夺|占领|领地|大地图|战争游戏|版图|4X/i],
  ['wire',/电路|光路|拼接|齿轮|管线|管道连接/],
  ['mechanism',/机关|踏板|翻转|开关|环境解谜|空间解谜/],
  ['maze',/迷宫|箱子|推箱|冰面|密室|滑块/],
  ['match',/合并|三消|连线消除|消除游戏|合成消除/],
  ['puzzle',/益智|解密|解谜|谜题|拼图|物理|逻辑|谜语|数独|字谜/],
  ['race',/赛车|竞速|拉力赛|汽车模拟|卡丁车|驾驶|漂移/],
  ['fly',/滑翔|飞行|飞越|驾驶飞机|穿环/],
  ['sport',/体育|球场|足球|高尔夫|网球|球类|台球|斯诺克|篮球|运动游戏/],
  ['beat',/节拍|音乐|音游|节奏游戏|舞蹈|演奏/],
  ['solo',/组队|联机|合作|团队|社交|聚会|多人|协作|派对|竞技|共同游玩/]
]
const topics = {
  'action-without-counter':'action','turn-without-board':'tactics','puzzle-without-spatial-move':'puzzle',
  'exploration-without-path':'map','vehicle-not-on-foot':'pilot','horror-without-evasion':'chase',
  'building-without-arrangement':'city','management-without-production':'manage','cards-without-hand':'card',
  'story-without-choice':'story','check-pilot':'pilot','side-activity':'open','group-not-solo':'solo'
}
const families = {
  workshop:'manage',idle:'idle',settle:'city',quest:'role',story:'story',deck:'card',tactics:'tactics',
  traverse:'map',stealth:'stealth',survive:'dodge',duel:'react',aim:'target',jump:'platform',drive:'race',
  fly:'fly',logic:'maze',circuit:'wire',collect:'sort',merge:'match',pulse:'beat',sport:'sport'
}

const string = x => typeof x==='string' ? x : ''
const valid = (dict,key) => typeof key==='string' && Object.hasOwn(dict,key)
const broad = new Set(['action','manage','role','cosy','puzzle','strategy','map','solo'])
// 先拆分明确排除项。只处理分类和操作短语，完整摘要、标题及问题原文都不作推断。
// 保留“无尽模式、无双、非线性”等普通词。否定作用于菜单，不改原档案或原选项。
const negative = [
  [/^(?:搭桥|造岛|筑堤|围池|铺桥|填海|自由搭建)/,'construct'],
  [/^(?:下潜|采珠|潜水|采集返航|返航|采贝)/,'expedition'],
  [/^(?:(?:团队|多人|五人)?(?:分路(?:推塔)?|推塔|拆塔|兵线|攻塔|MOBA)|占点|占地|守路|塔防|领地|布阵|拦截|走格|战略|策略|战术|回合)/i,'tactics'],
  [/^(?:多人(?:联机|竞技|对战|合作|模式)?|派对|聚会|联机|组队|合作|联网|团队|匹配)/i,''],
  [/^(?:动作|打斗|打怪|战斗|对战|格斗|打架|对抗|射击|闪避|追逐|攻防|竞技)/,'duel survive tactics aim'],
  [/^(?:竞速|驾驶|飙车|开车|汽车|赛车|摩托车|载具|车辆)/,'drive'],
  [/^(?:飞行|滑翔|飞机)/,'fly'],
  [/^(?:体育|运动|球类|球赛|打球|足球|网球|高尔夫|弹珠|弹球|弹射)/,'sport'],
  [/^(?:养成|配队|选人|阵容|组建队伍|招募|角色扮演|RPG)/i,'quest'],
  [/^(?:推理|侦探|破案|探案|查案|线索核对)/,'deduce story'],
  [/^(?:任务调配|派工|调派|调度)/,'dispatch'],
  [/^(?:剧情|恋爱|对话|小说|分支|故事|叙事|文字)/,'story'],
  [/^(?:经营|制作|管理|生产)/,'idle workshop'],
  [/^(?:放置|挂机|自动化|点击器)/,'idle'],
  [/^(?:建造|建筑|建城|建设)/,'settle'],
  [/^(?:卡牌|组牌|牌组)/,'deck'],
  [/^(?:潜行|躲藏)/,'stealth'],
  [/^(?:探索|探路|徒步|找路|开图)/,'traverse'],
  [/^(?:音乐|节拍|节奏|音游)/,'pulse'],
  [/^(?:攀登|跳跃|跳台|跑酷|平台跳)/,'jump'],
  [/^(?:摄影|拍照|瞄准)/,'aim'],
  [/^(?:解谜|机关|谜题|益智)/,'logic circuit'],
  [/^(?:合并|消除|三消)/,'merge'],
  [/^(?:收集|整理|摆放|装饰|布置)/,'collect']
]
// 排除带有明确否定词的操作，也处理“不要经营和建造”。
// 连词后的词须是可识别的操作，不把“无尽”“非线性”里的首字当否定。
const term='(?:'+negative.map(([re])=>re.source.slice(1)).join('|')+')'
const excludeTerm=new RegExp(
  '(?:不想(?:要|玩|做)?|不需要|不是|不支持|不包括|不允许|不要|拒绝|不含|不做|不玩|不带|不喜欢|不靠|禁止|去掉|没有|免去|无需|避开|排除|别选|取消|避免|关闭|无|非|不)\\s*'
  +'('+term+'(?:\\s*(?:和|与|或|以及|、)\\s*'+term+')*)','gi')
function positive(record,denied) {
  function clean(input){
    const s=string(input).trim()
    if(s.length>64)return ''
    return s.replace(excludeTerm,(_,items)=>{
      for(const item of items.split(/\s*(?:和|与|或|以及|、)\s*/)){
        const match=negative.find(([re])=>re.test(item))
        if(match?.[1])for(const key of match[1].split(' '))denied.add(key)
      }
      return ' '
    }).trim()
  }
  return {genre:clean(record.genre),play:Array.isArray(record.play)?record.play.map(clean).filter(Boolean):[]}
}

// 只有出现相应动作才聚焦。团队推塔、协作分路会合、派对和社交推理分别处理。
// 对跨品类标签先看主活动，例如骑行竞速优先转向，体育经理优先选人。
function focus(record,issue){
  const main=record.genre,all=[main,...record.play].join('、')
  const collective=/组队|团队|多人|小队|队友|协作|搭档|联机|联盟|合作|分路|五人/.test(all)
  const party=/派对|聚会|同屏竞赛|体感小游戏|微游戏/.test(all)
  const manager=/体育经理|球队经理|足球经理|篮球经理|赛车经理|赛队经理|车队经理|俱乐部经理|电竞经理|战队经理|主教练|经营球队|球队经营|俱乐部经营|球队管理|赛季管理|赛事管理|球员管理|电竞管理/.test(all)
  const ball=/球队|球员|球赛|足球|篮球|高尔夫|排球|网球|棒球|羽毛球|乒乓球|保龄球/.test(all)
  const sport=ball||/体育|运动游戏|竞技运动|田径|^运动(?:、|$)/.test(all)
  const race=/赛车|竞速|赛道|卡丁车|越野赛|漂移过弯|拉力赛|摩托竞速|赛马|自行车赛/.test(all)
  const life=/生活模拟|生活扮演|生活装扮|生活与关系|家庭生活|模拟人生|生活技艺|生活角色扮演|生活多人角色扮演|日常扮演|人生模拟/.test(all)
  const directLane=/MOBA|推塔|拆塔|兵线|对线|分路发育|分路控线|分路游走|分路竞技|分路配合|分路协作|五人分路|团队分路|多人在线战术竞技|多人在线战斗竞技场/i
  const occupation=/占地涂色|团队占点|争夺据点|据点争夺|占领据点|占领地块|地块争夺|抢占领地|领地争夺|占点对抗|夺点竞技|区域控制|争夺领土|争夺地盘|领地控制|领地扩张|扩张领地|抢占据点|争取据点|争夺地块|^领地(?:、|$)/
  const group=/团队竞技|多人竞技|小队竞技|团队争夺|多人争夺|团队对抗|组队竞技|多人对抗|多人对战|组队对战|团队对战|英雄竞技|团队得分|协同推进|多人线上竞技/
  const line=/塔防|守路|守线|布置防线|防御塔|据点防守|防守据点/
  const draft=/阵容|布阵|编队|排兵|排阵|自走棋|自动对战|站位选择|战术选人|招募队员|选择英雄|搭配英雄|小队养成|英雄搭配|团队选人|选人配队/
  const laneMenu=/推塔|拆塔/.test(all)?'lanes':/分路|兵线|对线/.test(all)?'lanesSolo':'contest'
  if(directLane.test(main)&&!/经理|管理|经营|教练|卡牌|牌组/.test(main))return laneMenu
  if(/社交推理|隐藏身份|隐藏阵营|猜身份|推理投票|找内鬼/.test(main))return 'deduce'
  if(/弹射|弹珠|弹球|撞针|弹板|弹弓|抛物线/.test(main))return 'pin'
  if(/斯诺克|台球|撞球|桌球/.test(all))return 'billiards'
  if(manager||(sport||race||directLane.test(all))&&/教练|经理|赛季养成/.test(main))return 'coach'
  if(sport&&/管理|经营/.test(main))return 'coach'
  if(/扑克|卡牌构筑|牌组构筑/.test(main))return 'card'
  if(party&&/推理|猜身份|投票/.test(all))return 'deduce'
  if(party&&/搬运|搬家|抬举|协作搬|整理货物/.test(all))return 'partyMove'
  if(party&&/猜词|猜画|绘画|你画|猜图/.test(all))return 'partyGuess'
  if(party&&/碰撞|闯关|淘汰赛|抓取|翻滚竞速|障碍赛/.test(all))return 'partyRace'
  if(race&&/马匹|赛马|骑马|马术|骑行|自行车/.test(all)&&!/摩托|赛车|汽车|卡丁车/.test(all)&&!/管理|经营|卡牌/.test(main))return 'ride'
  if(race&&!/卡牌|牌组|经营|管理|音乐|放置|解谜|生活模拟/.test(main)){
    if(/飞行|滑翔|空中竞速|航空竞速/.test(all))return 'raceWing'
    if(/跑酷|赛跑|奔跑|步行|跑步|田径/.test(all))return 'runRace'
    return 'raceTrack'
  }
  if(/弹射|弹珠|弹球|弹弓/.test(all)&&!/增量|挂机|放置|角色扮演|生存/.test(main))return 'pin'
  if(/社交推理|隐藏身份|隐藏阵营|猜身份|推理投票|找内鬼/.test(all))return 'deduce'
  if(/钓鱼|垂钓/.test(main))return 'fishing'
  if(/滑雪|滑板|滑冰|雪上运动|轮滑|滑行挑战/.test(all)&&sport)return 'winter'
  if(/恋爱|约会|恋人/.test(main)&&!/推理|案件|侦探/.test(main))return 'dating'
  if(/宠物养成|伙伴养成|搭档养成|怪物养成|精灵养成|饲养宠物|抚养/.test(main))return 'nurture'
  if(life&&!/竞速|卡牌|城市营造|塔防|战术|工厂|动作|挂机|桌面|策略|管理|视觉小说/.test(main)){
    if(/农场|种田|耕作|农业|牧场/.test(all))return 'farmLife'
    if(/装修|家居|房屋|花园|摆放|庭院|装饰|装扮|住宅|建房|布置/.test(all))return 'residence'
    return 'everyday'
  }
  if(party&&/棋盘|投掷骰子|走棋|棋格|骰子|桌游/.test(all))return 'partyBoard'
  if(party&&!/建造|卡牌|音乐|节奏|平台跳跃|恋爱|种田|经营|农业|解谜/.test(main))return 'party'
  if(sport&&!ball&&/田径|短跑|赛跑|长跑|跑步|跑酷/.test(all))return 'runRace'
  if(sport&&!/射击|卡牌|经营|飞行|棋盘|战术|塔防|竞速|赛车|钓鱼/.test(main)){
    if(/管理|经营|赛季|带队|教练|编排阵容|挑选球员/.test(all))return 'coach'
    if(/高尔夫/.test(all))return 'golf'
    if(/篮球|排球|棒球|羽毛球|乒乓球|网球/.test(all))return 'court'
    return 'sport'
  }
  if(directLane.test(all)&&!/卡牌|生活|职业|工厂|编辑|经营|管理|角色扮演|建造|冒险/.test(main))return laneMenu
  const otherPriority=/卡牌|牌组|生活|经营|管理|编辑|格斗|音乐/.test(main)
  if(occupation.test(all)&&!otherPriority)return collective?'contest':'zone'
  if(line.test(main))return 'road'
  if(group.test(all)&&!/(?:合作冒险|回合角色扮演|体育|音乐|卡牌|跑酷|格斗|赛车)/.test(main))return 'contest'
  if(draft.test(all)&&!otherPriority&&!/(?:卡牌|牌组|硬核射击|叙事|策略角色扮演|模拟飞行|海战)/.test(main))return 'lineup'
  if(line.test(all)&&!/经营|管理|制作|卡牌|潜行|解谜|探索|体育|射击/.test(main))return 'road'
  if(!otherPriority&&/分路会合|分路推进|小队协作|选择队友|队员招募|队友协作|多人角色扮演|组队日常|组队副本|团队副本|多人协作|小队战役/.test(all))return 'partners'
  if(!otherPriority&&collective&&(issue==='group-not-solo'||/占点|争夺|领地|控区|推线|拆塔|竞技/.test(all)))return 'contest'
  return null
}

function topicOf(record, offers, previous=false) {
  const issue = offers[0]?.proof?.issue
  if(!previous){
    const specific=focus(record,issue)
    if(specific)return specific
  }
  // 仅为组织提问而合并多个候选方向，绝不据此设置游戏参数。
  const tags = Array.isArray(record.play) ? record.play : []
  const words = [...new Set([record.genre,...tags].map(x=>string(x).trim()).filter(Boolean))]
  const score = new Map()
  function add(k,n) {
    score.set(k,(score.get(k)||0)+n)
  }
  for(const word of words){
    if(word.length>48)continue
    for(const [key,pattern] of vocabulary){
      if(!pattern.test(word))continue
      const primary = word===record.genre
      add(key,(primary?5:2)+(broad.has(key)?0:1))
    }
  }
  if(valid(topics,issue)){
    if(['group-not-solo','check-pilot','vehicle-not-on-foot'].includes(issue))return topics[issue]
    add(topics[issue],3)
  }
  // 主分类决定提问重点，附加题材不能压过更具体的玩法矛盾。
  const main = new Set()
  for(const [key,pattern] of vocabulary)if(pattern.test(string(record.genre).slice(0,48)))main.add(key)
  const has = (...keys) => keys.some(key=>score.has(key))
  const primary = (...keys) => keys.some(key=>main.has(key))
  const focused = key => primary(key)||score.get(key)>=5

  if(primary('sport')&&has('manage','team'))return 'team'
  if(primary('actionRole'))return 'actionRole'
  if(primary('card','wire','match','platform','stealth','beat','idle','target','sort','sport','defense')){
    return ['card','wire','match','platform','stealth','beat','idle','target','sort','sport','defense'].find(key=>primary(key))
  }
  if(primary('race','fly'))return has('race')&&has('fly')?'pilot':primary('fly')?'fly':'race'
  if(primary('puzzle','mechanism','maze')){
    if(has('wire','mechanism','maze'))return has('wire')?'wire':has('mechanism')?'mechanism':'maze'
    if(has('seek','story'))return 'investigate'
    return 'puzzle'
  }
  if(primary('shop','harvest','factory','manage','city','homestead')){
    if(primary('factory','harvest','shop'))return primary('factory')?'factory':primary('harvest')?'harvest':'shop'
    if(primary('homestead'))return 'homestead'
    if(primary('city'))return has('factory','strategy')?'planning':'city'
    if(has('city'))return 'planning'
    if(has('shop','factory','harvest'))return has('shop')?'shop':has('factory')?'factory':'harvest'
    return 'manage'
  }
  if(primary('role','team','quest')){
    if(has('tactics','strategy'))return 'squad'
    if(has('react','dodge','action'))return 'actionRole'
    if(has('map'))return 'quest'
    return primary('team')?'team':primary('role')?'role':'quest'
  }
  if(primary('map','journey')){
    if(has('chase','venture'))return 'venture'
    if(primary('journey'))return 'journey'
    return has('role','team')?'quest':'map'
  }
  if(primary('action','react','dodge')){
    if(primary('react','dodge'))return primary('react')?'react':'dodge'
    if(has('role'))return 'actionRole'
    if(has('run')&&!has('card'))return 'run'
    if(has('story','map'))return 'actionTrip'
    return 'action'
  }
  if(primary('story','seek'))return primary('seek')&&has('puzzle')?'investigate':primary('story')?'story':'seek'
  if(primary('strategy','tactics')&&has('role','team'))return 'squad'
  if(primary('tactics')&&has('defense'))return 'defense'
  if(primary('strategy')&&has('city','factory'))return 'strategy'
  if(primary('chase')&&has('map','venture'))return 'venture'
  if(primary('solo')&&has('tactics','team'))return 'solo'
  if(focused('role')&&has('action','react'))return 'actionRole'
  if(has('map')&&has('puzzle'))return 'map'
  if(has('story')&&has('seek','puzzle'))return 'investigate'
  if(has('manage')&&has('city'))return 'planning'
  if(has('tactics','strategy')&&has('role','team'))return 'squad'
  if(has('race')&&has('fly'))return 'pilot'

  // 弱类比只能提示一个问题方向。没有标签时也必须留下互不相同的操作选择。
  if(!score.size){
    const known=new Set(offers.map(v=>v.engine).filter(x=>valid(families,x)))
    if(known.size===1)return families[known.values().next().value]
    return 'open'
  }
  return [...score].sort((a,b)=>b[1]-a[1])[0][0]
}

function valueOf(item,slot) {
  if(!item||typeof item!=='object')return ''
  if(slot===0){
    const value=string(item.engine)+'.'+string(item.pattern)
    return routes.has(value)?value:''
  }
  if(slot===1)return worlds.has(item.world)?item.world:''
  return feels.has(item.feel)?item.feel:''
}

function resolved(v,slot) {
  if(v.mode==='custom'||v.confidence==='manual')return true
  if(v.proof?.decision==='confirm')return false
  if(v.mode==='dossier'||['strong','editorial'].includes(v.confidence))return true
  if(slot===1&&(v.measurement||v.confidence==='measured'))return true
  return v.proof?.decision==='pass' && !v.confidence
}

function present(map,values){
  return values.map(value=>{
    const [text,detail]=map.get(value)
    return {value,text,detail}
  })
}

// 所有问题都只代表作者偏好。没有默认答案，回答前也不写入任何状态。
// options 为本角色的 available[slot]，并非整个 available。
export function questionsFor(record,slot,options=[]) {
  if(!record||typeof record!=='object'||Array.isArray(record)||![0,1,2].includes(slot)||!Array.isArray(options))return null
  const usable = options.filter(o=>valueOf(o,slot)&&o.proof?.decision!=='veto')
  if(usable.some(o=>resolved(o,slot)))return null
  const denied = new Set(options.filter(o=>o?.proof?.decision==='veto').map(o=>slot===0?o.engine:valueOf(o,slot)))
  const reason = !usable.length
    ? ['没有明确的玩法可沿用。这次由你指定。','画面依据不足。选一个你喜欢的世界。','没有明确的操作依据。请按偏好选。'][slot]
    : ['现有方案还需确认。答案算这局的改编。','按你的偏好选场景，配色也随场景改变。','现有手感只是参考。请按你的偏好选。'][slot]

  if(slot!==0){
    const map=slot===1?worlds:feels
    const values=[...map.keys()].filter(k=>!denied.has(k))
    if(values.length<2)return null
    return {question:slot===1?'这局你想看到哪种景色？':'操作起来，你更喜欢哪种感觉？',
      reason,choices:present(map,values)}
  }

  const cleaned=positive(record,denied),topic=topicOf(cleaned,usable)
  const reasoning=/侦探|破案|刑侦|推理|探案|查案|推断|核对证据/.test(cleaned.genre)&&['investigate','seek','story'].includes(topic)
  const lead=usable[0]?.engine
  const name=['construct','expedition'].includes(lead)?lead:lead==='dispatch'?'dispatch':usable[0]?.engine==='deduce'||reasoning?'evidence':topic
  const allowed=v=>!denied.has(v.split('.')[0])
  let [question,list,tradeoff]=menus[name]
  let values=list.split(' ').filter(allowed)
  if(values.length<2){
    // 已否决的引擎不因换一道题而重新出现。
    question=menus.open[0]
    tradeoff='已排除不合适的方向，这次由你指定。'
    const backup=[...menus.open[1].split(' '),'workshop.switch','story.sweep','survive.switch','tactics.pulse']
    const rest=[...new Set([...backup,...routes.keys()].filter(allowed))]
    const seen=new Set()
    const varied=rest.filter(k=>{const engine=k.split('.')[0];if(seen.has(engine))return false;seen.add(engine);return true})
    values=(varied.length>=2?varied:rest).slice(0,3)
  }
  if(values.length<2)return null
  return {question,reason:tradeoff||reason,choices:present(routes,values)}
}

// 仅在读取旧版作者已明确选择的 ?key 时调用。不增加新菜单项，不返回默认值。
// 按上一版的分类顺序核对同一记录，不接受任意有效的引擎名或已排除的操作。
export function isPreviousAnswer(record,slot,options,key){
  if(slot!==0||typeof key!=='string'||!key.startsWith('?')||!routes.has(key.slice(1)))return false
  const current=questionsFor(record,slot,options)
  if(!current||current.choices.some(c=>'?'+c.value===key))return false
  if(!Array.isArray(options)||options.some(v=>v?.proof?.decision==='veto'))return false
  const denied=new Set()
  positive(record,denied)
  if(denied.size)return false
  const usable=options.filter(o=>valueOf(o,slot))
  const previous=topicOf(positive(record,denied),usable)
  if(current.question===menus.evidence[0]&&menus[previous][1].split(' ').includes(key.slice(1)))return true
  const category=topicOf(record,usable,true)
  const list=category==='solo'?'quest.switch tactics.switch story.sweep':
    category==='team'?'quest.switch quest.pulse story.sweep':menus[category][1]
  return list.split(' ').includes(key.slice(1))
}

// A player can intentionally select an adaptation far from a title's default verb.
// These are explicit author designs. They never manufacture new ?answer keys.
export function variantsFor(record,item,label){
  const key=valueOf(item,0)
  if(!key||item?.proof?.decision!=='confirm')return null
  const family=item.engine,denied=new Set()
  positive(record,denied)
  if(denied.has(family))return null
  const list=['sweep','switch','pulse'].map(p=>family+'.'+p)
  if(!list.every(v=>routes.has(v)))return null
  const question=({construct:'想在海上搭什么？',expedition:'这一趟，想怎么采珠？',
    dispatch:'两艘艇，想怎么调？',deduce:'想对照哪种线索？'})[family]||label+'，想试哪种操作？'
  return {question,reason:'沿用或换成同类规则，由你改编。',choices:present(routes,list),design:true}
}
