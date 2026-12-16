// A rule can propose ONE visible action and must explain both its origin and what it omits.
// It never selects another title. All weak analogies remain labelled as design interpretations.
import {games,tempos} from './components.mjs'
const cn={
  timing:'节拍与精准时机',swift:'快速反应',free:'从容的节奏',plan:'预先规划',physical:'物理惯性',fluid:'连续移动',reactive:'即时反应',decisions:'逐回合决定',
  strategy:'战术布局',deploy:'部署与占位',defense:'守点防御',travel:'主动探索',waypoints:'找路与发现',shelter:'生存或补给',avoid:'回避危险',
  horde:'成群追击',reward:'升级与拾取',combo:'连招或格挡',duel:'动作对抗',aim:'瞄准与取景',shooter:'瞄准操作',platform:'平台移动',flight:'飞行',cars:'驾驶与竞速',rotate:'转动或连接部件',
  logic:'解决谜题',pair:'整理或配对',builder:'建造布局',craft:'采集制作',business:'交易经营',harvest:'采收或烹调',outfit:'装饰搭配',collect:'收集物品',
  story:'阅读情节',branching:'选项与后果',social:'人物关系',mystery:'调查推理',deck:'牌组资源',rhythm:'节奏判定',idle:'自动积累',sport:'体育动作'
}
const primary=[
  ['merge','sweep',/三消|同色消除|宝石消除|方块消除|消除方块|消除益智|^消除$|交换消除/],
  ['merge','switch',/合并与数字|合并升级|数字合并|合并消除|合并玩法|合成消除|合成升级|合并物品|同类合成|合成经营/],
  ['merge','pulse',/连线消除|滑动连线|颜色连线|连线配对|连消|连锁消除/],
  ['logic','sweep',/推箱|推动箱|移动箱子|推拉方块|推木块|推砖块|物体推动|方块推移|推石块|搬箱子/],
  ['logic','pulse',/冰面滑|冰上滑|滑行解谜|滑动解谜|滑动方块|滑动拼图|落点解谜/],
  ['logic','switch',/机关解谜|踩踏开关|机关顺序|立体机关|解谜冒险|路径谜题|解谜平台|解开机关|关卡解谜|解谜闯关|环境解谜|环境谜题|空间冒险|迷宫解谜/],
  ['settle','sweep',/城市建设|城镇建设|城市建造|城市营造|建设城市|城镇建造|城市与空间经营|领地建设|城市模拟|城市经营|城市规划|城建模拟|建设经营|城镇经营|建造城镇|城市建构|城镇模拟/],
  ['settle','switch',/基地建设|建造基地|建设基地|领地建造|前哨基地|基地经营|基地建造|建造据点|殖民地经营|殖民地模拟|殖民地建设/],
  ['settle','pulse',/房屋建造|建造房屋|建筑设计|景观建设|家园建造|家园建设|小镇建设|街区规划|自由建造|开放建造|景观建造|沙盒建造|搭建家园|造景|建造房子|建造家园/],
  ['stealth','switch',/藏身(?!份)|藏匿|躲藏|阴影潜行|潜伏躲藏|隐蔽移动|躲猫猫/],
  ['stealth','pulse',/躲避视线|避开视野|灯光潜行|视野躲避|隐身行动/],
  ['stealth','sweep',/潜行|隐秘行动|潜入|潜越|潜藏|绕行与潜伏/],
  ['sport','pulse',/高尔夫|迷你高尔夫|迷你推杆/],
  ['sport','switch',/网球|羽毛球|打网球|乒乓球/],
  ['sport','sweep',/足球|点球|射门|踢球|五人制足球/],
  ['idle','pulse',/点击放置|放置点击|点击增量|增量点击|点击器|点击挂机|点击赚钱|^点击游戏$/],
  ['idle','switch',/自动经营|放置经营|放置商店|自动生产|自动收获/],
  ['idle','sweep',/增量|挂机游戏|放置与|放置游戏|放置模拟|增量游戏|半放置|放置类/],
  ['quest','switch',/养成收集|收集养成|收集角色|角色收集|角色招募|怪物收集|收集怪物|角色搭配|队伍组建|收集伙伴|伙伴收集|伙伴养成|招募伙伴|抓宠|捕捉宠物|宠物养成|捕捉怪物|队伍搭配|组建队伍|编组小队|阵容搭配/],
  ['quest','pulse',/人物成长|角色养成|技能成长|角色成长|练级|养成冒险|技能升级|角色升级|队员成长|能力成长|点数成长/],
  ['quest','sweep',/任务冒险|接取任务|委托任务|任务探索|任务驱动|完成任务|支线任务|任务推进|任务收集|任务委托|队伍冒险|组队冒险|小队冒险|收集冒险|角色冒险/],
  ['drive','switch',/竞速过弯|漂移|拉力赛|赛车驾驶|竞速赛车|赛车模拟|卡丁车|公路竞速|汽车竞速|山道竞速|赛道驾驶|摩托竞速|街头竞速|越野竞速|^赛车$|^汽车模拟$|^模拟赛车$/],
  ['drive','sweep',/驾车|公路驾驶|车辆驾驶|自由驾驶|山路驾驶|开车|汽车驾驶|^驾驶$/],
  ['fly','sweep',/滑翔|飞行模拟|航空模拟|飞行竞速|驾驶飞船|飞船驾驶|穿越机|穿环|飞行穿越|^飞行$|^航空$/],
  ['jump','sweep',/平台跳跃|平台游戏|平台闯关|跳平台|精准跳|平台动作|平台冒险|翻越障碍|障碍跑酷|蹬墙跳|横版跳|跳跃过关|二段跳|跑酷/],
  ['jump','switch',/立体平台|3D 平台|3D平台|立体跳跃|攀爬跳跃|攀登跳跃/],
  ['deck','switch',/牌库构筑|组牌|卡牌构筑|牌组构筑|卡组构筑|牌组构建|卡组构建|构筑卡组|卡牌构建|收集卡牌|集换式卡牌/],
  ['deck','pulse',/卡牌战斗|卡牌策略|卡牌对战|卡牌游戏|卡牌对决|策略卡牌|抽牌|牌序|出牌|牌组对战|卡牌组合|卡牌冒险/],
  ['tactics','pulse',/塔防|守卫基地|防守布局|守点防御|布置防线|建造防御塔|路线防守/],
  ['tactics','switch',/回合[制式]?战术|回合[制式]?策略|战棋|格子战斗|策略角色扮演|回合战斗|格子移动|战术角色扮演|回合制战斗|棋盘战术|战术部署|战术指挥|网格移动/],
  ['tactics','sweep',/据点争夺|控制据点|阵地争夺|团队占点|争夺区域|抢占地区|区域控制|领地扩张|争夺领地|地盘争夺|4X|六角格|回合战略|回合制战略|占领据点|领土争夺|大地图扩张|争夺据点/],
  ['story','sweep',/恋爱模拟|恋爱冒险|恋爱情节|社交关系|约会模拟|好感度|恋爱养成|关系经营|人际关系|对话选择|情感选择|社交模拟|角色互动/],
  ['story','switch',/社交推理|逻辑推理|调查推理|推理解谜|侦探|破案|调查案件|证词|线索推理|寻找线索|证据|^推理$|推理冒险|犯罪调查/],
  ['story','sweep',/文字冒险|文字游戏|视觉小说|互动小说|互动电影|剧情选择|剧情抉择|互动叙事|多结局|选择取向|剧情分支|分支叙事|对话分支|分支剧情|改变结局|动态叙事|互动剧情/],
  ['story','pulse',/选择生存|旅途抉择|事件抉择|生存抉择|文字生存|资源抉择|事件选择|叙事生存|生存管理/],
  ['workshop','pulse',/农业模拟|农场模拟|农场经营|作物种植|种植与|采摘|采收|农耕|农田|务农|园艺|耕种|收获作物|农牧/],
  ['workshop','switch',/烘焙|烹饪|料理|餐厅|做饭|经营商店|商店经营|商铺|摆摊|经营店|店铺|顾客|烹调|美食|售卖|食品|上菜|商品买卖|制作订单|模拟经商|贸易|商品交易|^交易$/],
  ['workshop','sweep',/采集制作|生存制作|合成制作|生产线|生产管理|制造经营|资源采集|工厂|生产链|流水线|收集资源|采集资源|资源生产|物资采集|木材加工|^制作$|建造与经营|建设经营|建造经营/],
  ['collect','switch',/整理|收纳|归类|分类摆放|组织物品|摆放整理|物品分类|归位|排序|整齐排列/],
  ['collect','pulse',/配对|找相同|连连看|匹配消除|成对消除|方块消除|消除方块|配对消除|收集搭配/],
  ['collect','sweep',/装饰|布置|装修|装扮|房屋建造|家具|空间搭配|花园设计|布局规划|建筑布局|室内设计|家园建造|建造家园|小镇建设|搭建场景|空间规划|建造房屋|摆放|城市规划|规划城市|方块建造/],
  ['survive','pulse',/波次生存|群怪生存|躲避生存|生存割草|割草|幸存者类|弹幕躲避|躲避弹幕|躲避敌人|走位生存|俯视生存|弹幕生存|躲避追击|被追逐|逃离追捕|^躲避$/],
  ['survive','switch',/弹幕射击|弹幕游戏|躲避障碍|限时逃生|障碍躲避|躲避攻击|追逐逃生|躲避追逐/],
  ['aim','switch',/野生动物摄影|取景|拍照|摄影|隐藏物体|寻找物品|找物解谜|找东西|寻物(?!资)|找物(?!资)|寻找隐藏|观察目标/],
  ['aim','sweep',/第一人称射击|第三人称射击|战术射击|精确瞄准|射击游戏|撤离射击|英雄射击|射击对战|竞技射击|俯视射击|街机射击|射击过关|双摇杆射击|飞行射击|清版射击|射击动作|射击冒险|刷宝射击|多人射击|^射击$|^FPS$/i],
  ['duel','switch',/格斗|格挡|对招|攻防对抗|拳击|动作对战|近战|闪避反击|清版动作|闪躲反击|对打|攻防切换|动作对决|武术/],
  ['duel','sweep',/动作类 Rogue|动作类Rogue|连段|连招|砍杀|街机动作|动作闯关|连击|横版动作|动作过关|横向卷轴动作/i],
  ['duel','pulse',/动作角色扮演|动作 RPG|动作RPG|即时动作|即时战斗|闪避|弹反|反击|战斗时机|即时交战|节奏格挡|类魂系列|类魂动作|魂系动作|角色动作/],
  ['circuit','pulse',/滑块|挪动方块|滑动拼图|滑动谜题|移动方块|移位|移动机关|移动拼图/],
  ['circuit','switch',/光路|镜面|旋转机关|空间谜题|环境谜题|空间解谜|旋转|连接线路|逻辑解谜|逻辑谜题|线路连接|机关解谜|路径连接|连通|解开机关/],
  ['circuit','sweep',/解谜|益智|谜题|拼图|谜团机关|解开谜团|解开难题/],
  ['traverse','sweep',/步行模拟|徒步|登山|荒野探索|探索解谜|地图探索|跑图|自由漫游|开放世界探索|冒险探索|路径探索|遗迹探索|探索冒险|探索地图|路线选择|开放式探索|场景探索|寻找路线|探索发现|漫游|^探索$/],
  ['traverse','pulse',/生存探索|探索生存|野外生存|荒野生存|探险生存|寻路|体力管理|长途跋涉|攀登|徒步旅行|途经补给|迷宫探索|地牢探索/],
  ['pulse','switch',/左右音轨|多轨音游|交替节奏|轨道节奏|双轨|双手节奏/],
  ['pulse','sweep',/长按节拍|长音|长按音符|持续音/],
  ['pulse','pulse',/音乐节奏|跟随节拍|节奏游戏|音游|按拍|节拍|^节奏$/]
]
const broad=[
  ['collect','sweep',/基地建设|建设基地|家园建设|城镇建设|殖民地模拟|城市营造|城市建造|基地建造|^建造$|规划布局|建设城市|城建模拟/],
  ['workshop','sweep',/资源管理|库存管理|生产经营|模拟经营|经营模拟|经营管理|管理模拟|经济模拟|经营策略|生存建造|^经济$|^制造$/],
  ['workshop','switch',/时间管理|日常经营|订单管理|商业模拟|交易模拟/],
  ['tactics','sweep',/大策略|大战略|即时战略|实时战略|领地控制|区域争夺|地图占领/],
  ['duel','switch',/动作战斗|即时格斗|即时制战斗|动作冒险|^即时战术$/],
  ['story','sweep',/剧情驱动|角色关系|以文字为主|互动选择|互动故事|影响剧情|角色扮演与对话/],
  ['survive','switch',/生存恐怖|追捕逃生|追逐战|限时生存/],
  ['traverse','pulse',/野外旅行|公路探险|徒步穿越|生存冒险|远足|穿越险境/]
]
const excluded=/自动播放|自动通关|全程挂机|桌面壁纸|仅供观看|桌面宠物|视频播放器|动态壁纸|游戏制作工具|纯放置|无互动|^软件$/
const avoidRoad=/赛车经理|车队管理|轨道交通|铁路|火车模拟|自行车|单板滑雪|滑雪|跑步|赛马|骑马|球赛|音乐节奏|赛车管理|管理车队|汽车经销/
export function sense(record,fact,curated={play:[],touch:[]}){
  const tags=[record.genre,...(record.play||[])].filter(t=>typeof t==='string'&&t).filter(s=>!/(?:不会|没有|不含|不是|无法|不支持|不可|仅供|计划推出|未知|无须|不能|无需|否认|无互动)/.test(s))
  const lead=record.genre, seen=fact?.hits||{},scoreMap=new Map()
  const all=tags.join('、')
  if(excluded.test(all))return {play:[],touch:[]}
  const offer=(engine,pattern,score,cues,origin,confidence='partial',rule='',codes=[])=>{
    if(!games[engine]||!cues.length)return
    const old=scoreMap.get(engine)
    if(old&&old.rank>=score)return
    scoreMap.set(engine,{engine,pattern,rank:score,cues,origin,rule:rule||('play.'+engine+'.'+pattern),confidence,codes,limit:games[engine].omits})
  }
  for(const [list,scope] of [[primary,'action'],[broad,'genre']])for(const [engine,pattern,match] of list){
    if(engine==='drive'&&avoidRoad.test(all))continue
    if(engine==='circuit'&&/推理|猜谜|寻物|找物|找茬|数独|填字|猜字/.test(lead))continue
    const i=tags.findIndex(t=>match.test(t))
    if(i<0)continue
    const value=tags[i],isLead=value===lead
    let score=scope==='action'?(isLead?97:70-Math.min(12,i*2)):(isLead?56:42-Math.min(11,i))
    if(['解谜','益智','探索','制作','动作冒险','城市营造','动作角色扮演','生存恐怖','射击'].includes(value))score-=isLead?13:11
    if(engine==='workshop'&&value==='制作'&&/视频|游戏开发|软件|建模/.test(all))continue
    offer(engine,pattern,score,[value],isLead?'类型':'玩法标签','partial',scope+'.'+engine+'.'+pattern)
  }
  for(const x of curated.play){
    if(!games[x.engine])continue
    const old=scoreMap.get(x.engine)
    const pattern=old?.pattern||x.pattern
    offer(x.engine,pattern,x.confidence==='strong'?92:63,x.cues,'百科描述',x.confidence,'signals.'+x.engine+'.'+pattern)
  }
  // Positive evidence from the matched store item. Several different signals are needed
  // for cross-genre actions. A single generic noun in the description is insufficient.
  const tag=re=>tags.find(t=>re.test(t))
  const source=(engine,pattern,codes,re,base=81)=>{
    if(!codes.every(c=>Object.hasOwn(seen,c)))return
    const clue=re&&tag(re)
    if(re&&!clue)return
    const before=scoreMap.get(engine)
    const score=base+(clue&&clue===lead?8:0)+(before?3:0)
    offer(engine,pattern,score,[...(clue?[clue]:[]),...codes.map(c=>cn[c])],'商店介绍','partial','store.'+codes.join('.'),codes)
  }
  if(!avoidRoad.test(all))source('drive','switch',['cars'],/驾驶|竞速|漂移|赛车|汽车|摩托/)
  source('fly','sweep',['flight'],/滑翔|飞行|空战|空中|飞机|飞船|航空/)
  source('jump','pulse',['platform'],/平台|跳跃|横版|跑酷|翻越|闯关/)
  source('idle','sweep',['idle'],/放置|挂机|增量|自动化|自动生产|点击器/,94)
  source('quest','pulse',['reward'],/小队养成|角色扮演|冒险养成|伙伴养成|养成角色|日系角色扮演|回合制角色扮演|角色培养|队员养成|角色成长|伙伴升级|团队型角色扮演|^RPG$/i,66)
  source('quest','switch',['collect','reward'],/宠物|怪物收集|培养|角色扮演|养成|伙伴|队伍|组队|招募/,77)
  source('stealth','sweep',['avoid'],/潜行|潜入|隐蔽|潜伏|视野躲避/,89)
  source('circuit','switch',['logic','rotate'],null,91)
  source('circuit','sweep',['logic'],/逻辑|空间|解谜|益智|环境|冒险|机关|迷宫|物理/)
  source('deck','switch',['deck'],/卡牌|牌组|策略|牌库|回合|构筑|卡组|Rogue/i,91)
  source('workshop','pulse',['harvest'],/农|烹饪|生活|种植|采集|经营|模拟|放松/)
  source('workshop','switch',['business','craft'],/经营|模拟|交易|生产|制作|管理|店铺|经商|建造/,86)
  source('workshop','sweep',['builder','craft'],/经营|建造|工厂|制作|模拟|建设|沙盒|管理|资源/)
  source('workshop','sweep',['craft'],/生存|经营|建造|创造|沙盒|生产|建设|制作|资源|管理/)
  source('workshop','switch',['business'],/经济|管理|经营|模拟|收费|贸易|增量|交易|烹饪|店铺/)
  source('settle','sweep',['builder'],/城市|城建|城镇|都市|建城|小镇|市政/,91)
  source('settle','switch',['builder'],/基地|殖民|设施|哨站|生存建造|能源网络/,86)
  source('settle','pulse',['builder'],/建造|建设|规划|营造|沙盒|建筑/,69)
  source('collect','sweep',['builder'],/布置|室内|摆放|家装/)
  source('collect','sweep',['outfit'],/装修|装扮|设计|生活模拟|装饰|造型|换装|搭配/)
  source('collect','pulse',['pair'],/配对|消除|匹配|放松|消遣|整理|休闲|收集|益智/)
  source('story','switch',['mystery'],/侦探|调查|推理|谜案|悬疑|法庭|解谜|探案|文字/,85)
  source('story','sweep',['story','branching'],null,70)
  source('story','sweep',['social','story'],/角色扮演|恋爱|剧情|小说|情感|约会|故事|休闲|社交|对话|关系/)
  source('story','pulse',['branching','shelter'],/文字生存|事件抉择|生存抉择|文字冒险|视觉小说|选项叙事|分支剧情/,69)
  source('traverse','switch',['travel','waypoints'],/探索|冒险|开放世界|生存|角色扮演|寻路|步行/,78)
  source('traverse','pulse',['travel','shelter'],/探索|开放世界|生存|收集|冒险/,72)
  source('traverse','sweep',['travel'],/步行|冒险|探索|开放世界|漫游|探险|沙盒|寻路|角色扮演|地牢|探险|寻宝/,56)
  source('survive','pulse',['horde'],/生存|躲避|Rogue|弹幕|幸存|割草|动作|波次|敌群/i,88)
  source('survive','switch',['avoid','shelter'],/恐怖|生存|躲避|逃脱|逃生|动作|逃离|追逐|冒险/)
  source('survive','sweep',['avoid'],/生存|躲避|恐怖|追逐|隐蔽|隐藏|潜行|逃生|逃脱|障碍/)
  source('tactics','switch',['decisions','strategy'],/回合|战棋|桌面|策略|战术|战略|布局|角色扮演/)
  source('tactics','pulse',['defense'],/防守|塔防|策略|战略|基地|建造/)
  if(!tag(/回合|战棋|格子/))source('tactics','sweep',['deploy'],/战术|战略|策略|即时|占领|军事|基地|攻防/,75)
  source('duel','sweep',['combo','duel'],/动作|Rogue|连招|格斗|战斗|即时|角色扮演|对抗|闪避|躲避/i,85)
  source('duel','pulse',['duel'],/动作|暗黑|类魂|战斗|Rogue|动作角色扮演|砍杀|格斗|横版/i,61)
  source('aim','sweep',['shooter'],/射击|瞄准|动作|第一人称|第三人称|弹幕/)
  source('aim','switch',['aim'],/摄影|射击|第一人称|点击|寻物|瞄准|拍照|目标/)
  source('pulse','pulse',['rhythm'],/音乐|节奏|节拍|舞蹈/)
  if(/桥梁设计|桥梁建造|火箭建造|载具建造|船只建造|建造载具|飞船建造|组装机械|车辆设计|^编程/.test(all)&&!/城镇|城市|基地|家园建造/.test(all))scoreMap.delete('settle')
  if(avoidRoad.test(all))scoreMap.delete('drive')
  if(/经理|球队经营|执教|教练|球队管理|体育管理|赛季管理|^管理[、$]/.test(all)&&!/直接操控|亲自上场|亲自踢球|射门|点球/.test(all))scoreMap.delete('sport')
  if(/冒名者|隐藏身份|社交推理|卧底推理|阵营推理/.test(all)&&!/潜行|潜入|影子躲避|躲猫猫/.test(all))scoreMap.delete('stealth')
  if(/虚拟宠物|桌面伴侣|桌面布置|桌面程序|^编程|放置装饰/.test(all)&&!/自动生产|工厂经营|主动升级|资源转换|收益增长|增量游戏/.test(all))scoreMap.delete('idle')
  if(/自动战斗|自走棋|挂机游戏|挂机放置/.test(lead)&&!/组建队伍|阵容搭配|组队冒险/.test(all))scoreMap.delete('quest')
  const play=[...scoreMap.values()].sort((a,b)=>b.rank-a.rank)
  for(const v of play){
    v.reason=v.origin+'「'+v.cues.join('、')+'」→ '+games[v.engine].variants[v.pattern]
  }
  return {play,touch:responses(curated,tags,seen)}
}

const tempoRules=[
  ['quick','snap',/精准平台|快节奏|快速反应|街机竞速|精确瞄准|弹反|格挡|反击|动作节奏|节奏游戏|精准跳跃|快跑|高难度平台/],
  ['think','weight',/回合|战棋|轮流|择策|逐格|轮次|回合制|走格|棋盘游戏|解谜|逻辑推理|策略布局|空间推理|推理解谜|益智|空间谜题|谜题|推理|深思|战术部署|塔防|牌序|数独/],
  ['relaxed','flow',/轻松|舒缓|放松|休闲|治愈|漫步|悠闲|温馨|慢节奏|沙盒种田|日常生活|园艺|慢生活|温暖|步行模拟/],
  ['steady','weight',/漂移|物理|惯性|转向|重心|模拟驾驶|驾驶模拟|拉力|模拟赛车|重量|负重|蓄力|卡车模拟|赛车模拟|足球物理|重型|刹车/],
  ['strike','snap',/连招|连段|闪避|动作类 Rogue|砍杀|精确射击|第一人称射击|俯视射击|第三人称射击|动作游戏|动作竞技|格斗|弹幕|跑酷|弹跳|精准|动作平台|近战|跳跃|射击|躲避|动作过关|闪躲|滚动射击|追逐|双摇杆|街机动作|生存割草|清版动作|动作对战/],
  ['watch','flow',/躲藏|潜伏|潜入|隐蔽移动|指向点击|点选|视觉小说|选择取向|收集线索|互动叙事|对话|分支|剧情选择|潜行|调查|文字冒险|探索|寻物|隐藏物体|寻路|解开机关|观察|搜集线索|推断|侦探|探案|生存恐怖|躲藏|侦察|路线规划|摆放|装饰|收纳|整理/],
  ['think','weight',/战术|资源管理|库存管理|城市营造|卡牌|牌组|建造|基地建设|城市建设|经营|城市规划|规划|回合|经济模拟|增量|放置经营|角色培养|阵容搭配|组队养成|回合策略|资源分配|扩建|农场模拟|设施管理|模拟经营|管理模拟|解密|产业链|生产链|运筹/],
  ['quick','snap',/即时战斗|即时战略|竞速|竞技动作|平台动作|动作角色扮演|时间管理|实时对战|节奏|限时|平台游戏|动作冒险|实时战略|即时战术|联机竞技|多人在线战术竞技/],
  ['steady','flow',/球类运动|打网球|网球|足球控球|蓄力击球|运球|滑翔|飞行|滑行|滑雪|滑板|自由漫游|驾驶|连续移动|自由探索|骑行|野外探险|航海|航行|冲浪|环境漫游|散步|徒步|收集资源|步行|攀登/]
]
function responses(curated,tags,seen){
  const out=[],used=new Set()
  const offer=(tempo,feel,cues,origin,confidence='partial',codes=[])=>{
    if(!cues.length||used.has(tempo))return
    used.add(tempo)
    out.push({feel,tempo,cues,origin,confidence,codes,rule:'handling.'+tempo+'.'+feel,
      reason:origin+'「'+cues.join('、')+'」→ '+tempos[tempo][1],
      limit:'按操作和决策节奏推演，未测量原作的帧数、响应时间或惯性。'})
  }
  const store=(tempo,feel,code)=>{if(Object.hasOwn(seen,code))offer(tempo,feel,[cn[code]],'商店介绍','partial',[code])}
  for(const x of curated.touch.filter(v=>v.confidence==='strong'))offer(x.feel==='snap'?'quick':'steady',x.feel,x.cues,'百科描述',x.confidence)
  store('quick','snap','reactive');store('quick','snap','swift');store('strike','snap','timing')
  store('relaxed','flow','free');store('think','weight','decisions');store('steady','weight','physical');store('steady','flow','fluid')
  for(const x of curated.touch.filter(v=>v.confidence!=='strong'))offer(x.feel==='snap'?'strike':/规划|回合|思考/.test(x.cues.join(''))?'think':'steady',x.feel,x.cues,'百科描述')
  for(const [tempo,feel,test] of tempoRules.slice(0,4)){
    const q=tags.find(v=>test.test(v))
    if(q)offer(tempo,feel,[q],'玩法节奏')
  }
  store('think','weight','plan')
  const ordered=[]
  for(const [tempo,feel,test] of tempoRules.slice(4)){
    const i=tags.findIndex(t=>test.test(t))
    if(i!==-1)ordered.push([i,tempo,feel,tags[i]])
  }
  for(const [,tempo,feel,cue] of ordered.sort((a,b)=>a[0]-b[0]))offer(tempo,feel,[cue],'玩法节奏')
  for(const [code,tempo,feel] of [
    ['combo','strike','snap'],['platform','strike','snap'],['avoid','quick','snap'],['horde','quick','snap'],['rhythm','strike','snap'],['shooter','strike','snap'],
    ['logic','think','weight'],['strategy','think','weight'],['deck','think','weight'],['waypoints','watch','flow'],['mystery','watch','flow'],['pair','think','flow'],
    ['flight','steady','flow'],['builder','think','flow'],['craft','think','flow'],['harvest','steady','flow'],['aim','watch','snap'],['travel','watch','flow']
  ])store(tempo,feel,code)
  if(seen.story&&seen.branching)offer('watch','flow',[cn.story,cn.branching],'商店介绍','partial',['story','branching'])
  return out
}
