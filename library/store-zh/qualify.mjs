// A grammatical match is only a lead. Validate actor, object and outcome in the
// same clause. "2" concerns the named operation, never the whole game's main loop.
const invalidLead=/(?:绝非|不是|未能|反对|难以|无法|不再|杜绝|厌倦|不需要|不能|不必|免除|不提供|禁止|尚未|不支持|无需|不靠|没有|未提供|很少|从未|无需依赖|无须|不用|取消|放弃|不允许|不含|并非|拒绝|避免|并不|切勿|不要求|尚不能|未加入|并无|没法|可惜|不适合|少有|从来不|除了|只需旁观|只是观看|不能够|别再|不擅长|不喜欢|我希望|如果可以|假如|有朝一日|如果你喜欢|如果你热爱|想象一下)/
const genericAgent=/(?:乘客|游客|司机|访客|学徒|系统|伙伴|别的玩家|别人的|其他人|其他玩家|敌人|对手|敌方|敌军|同伴|好友|朋友|船员|船长|居民|顾客|员工|店员|怪物|怪兽|宠物|导游|电脑|人工智能|NPC|AI|机器|他人|他们|它们|她们)(?:会|也|将|来|可以|自动|帮你|正|还会|会替你|能|擅长|会自动|自主|负责|则|负责为你|亲自|自行|为你|需要|必须|要|\s){0,4}$/i
const autoActor=/(?:自动结算|自动执行|自动完成|无需操作|电脑控制|自动战斗|交由系统|自动进行|代为操作|自动模式|自动触发|全自动|挂机结算|无需手动)/
const contextHints={
  town:/打造的|题材|实际城市|现实城市|真实城市|都市幻想|城市交通|路网|城市路径|交通网|摧毁|毁灭|破坏|经营城镇|城市风光|建造游戏|地图基于|城市英雄/,
  housing:/设计师|家居用品|杂乱摆放|房屋中|室内装饰品|建筑风格|装饰画|摆放的|家居物品|家具店|房产交易|设计理念|建造系统|设计图纸/,
  ally:/啦啦队|召集好友|老伙伴|线上玩家|和朋友|召集伙伴一起|本地合作|组队合作|多人.{0,5}合作|装备搭配|旧友/,
  guard:/漫画|插画|绘画|图片|拼图|组合图|艺术品|图像|谜题|插图/,
  expand:/航空|事业|商业|工业|业务|企业|旅馆|铁路|连锁|版图扩张的故事|航空|旅店|商业帝国|经营版图|势力日益|经济版图/,
  hide:/敌人.{0,5}(?:藏在|躲|隐藏)|躲藏的敌人|对手藏|暗处的.{0,4}(?:敌人|怪物)|阴影中的|隐藏在暗处的|躲在暗处的/,
  auto:/刷宝|战利品|地牢|下本|自动化系统|调度列车|战斗收益/,
  sell:/期货|基金|证券|股票|股市|金融|债券|资产配置/,
  path:/登山客|徒步小径|徒步路线|航空公司|航线|航班|赛车|汽车|赛道|驾驶路线|乘客|乘坐|驾车|开车|谜团|自由的道路|通往自由|命运|道德|未来|通往胜利|成功之路|成长之路|人生|工业化/,
  food:/烘焙坊|衣服|成衣|服装|服饰|为角色|治疗|提高.{0,6}(?:属性|魔力)|额外属性|补充体力|料理茶馆|露营地|口粮|饱食度|在营地/,
  pilot:/自动驾驶|安排飞行|命令驾驶|剧情中的|控制塔|负责调度|模拟航班|模拟机场|派遣飞船/,
  pipe:/命运的齿轮|命运齿轮|时代的齿轮|历史的齿轮|生意|战局|掌控命运|情感连接|心灵连接/,
  fast:/绝非|不只是|决非|无须|绝不是|性能|提速版|可选数据|统计数据|加载|反应时间|分析数据/,
  flow:/无缝衔接|衔接的关卡|线条|过场|过渡画面|关卡衔接|流畅运行|画面流畅|帧率|流畅体验|流畅的剧情/,
  calm:/入门|限时撤离|撤离倒计时|撤退倒计时|在规定时间|通关时限|死亡倒计时|活动结束|轻松上手/,
  evade:/为了逃离|隐居|故事始于|故事背景|曾经|剧情介绍|不得不逃离|出生时|昔日/,
  choose:/球队|俱乐部|牌型|胜负|球队的未来|战斗走向|战局|职业选择|天赋|招式选择|操作模式/,
  farm:/相传|传说中|很久以前|小时候|曾经|剧情介绍|很久很久|种下一颗|故事开始|神秘的种子|特殊的种子|那一年/,
  prepare:/必须记住|有趣的|小心记住/,
  arrange:/收纳箱|收纳袋|收纳盒|收纳柜|摆放的/
}
const physicalChoice=/(?:格挡|弹反|反击|招架|闪躲|闪避|判断|操作|按键|时机|走位|躲避|时限|判定|追赶|预警)/
const physicalTravel=/(?:山|攀岩|森林|深谷|足迹|路标|荒野|山峰|步行|攀登|徒步|步道|小径|行走|跋涉|登顶|迷宫|丛林|废墟|越野|绕行|出口)/
const automatic=new Set(['parry','dash','dodge','evade','pilot','race','weave','fast','aim','hop','precision','flow','train'])
export function qualify(name,s,start,size,near='',following='',roleOwner=false){
  const raw=s.slice(start,start+size),head=s.slice(0,start).split(/[，,、：:]/).at(-1).slice(-26)
  const clause=s.slice(0,start).split(/[，,；：:]/).at(-1).slice(-20)+raw+s.slice(start+size).split(/[，,；：:]/)[0].slice(0,16)
  const fragment=clause
  const phrases=s.slice(Math.max(0,start-45),start+size+55)
  const before=s.slice(Math.max(0,start-28),start).split(/[，,：:]/).at(-1)
  if(invalidLead.test(head)||genericAgent.test(head)&&roleOwner!=='player'&&!/(?:扮演|担当|化身|身为|作为|你是|成为|由你|我方)/.test(head))return 0
  if(/(?:让|任由|看着|命令|指派|允许|其他|雇用|交给|交由|帮助|无需|不必|观看).{0,8}(?:船员|士兵|对手|其他人|敌人|朋友|同伴|队友|机器人|工作人员|员工|伙伴|队员|对方|电脑|敌军|其他玩家|宠物|居民|船长|NPC|AI)/i.test(before))return 0
  if(/(?:历史上|曾经|昔日|很久以前|早年|从前|希望有一天|计划在|广受欢迎的|号称|报道|看着|观看|教学视频|影片中|评测中|直播时|截图中|宣传片|开发者|演示中)/.test(before))return 0
  if(/(?:自动|被迫|无法|不再|绝不|无需|而非|却不能|不必|不允许|绝非|无须|没有|而不是|不要求|取消|不需)/.test(raw)&&!['auto','calm'].includes(name))return 0
  if(/(?:让系统自动|自动替你|系统会代|无需你|自动|全自动|由电脑)/.test(head)&&name!=='auto')return 0
  if(automatic.has(name)&&autoActor.test(phrases.replace(/(?:由系统|系统)?(?:会|将)?自动结算(?:奖励|得分|分数|积分|掉落|经验|金币)|(?:奖励|得分|分数|积分|掉落|经验|金币)(?:则|会|将)?(?:由系统|系统)?自动结算/g,'')))return 0
  if(contextHints[name]?.test(fragment)){
    const clear=({housing:/摆放家具|布置家具|搭配家具/,food:/经营餐厅|完成订单/,guard:/布阵|部署|移动单位/,pilot:/起飞|航向/,expand:/占领领土|占领地盘/,farm:/种下.{0,4}种子/,arrange:/整理物品|分类物品/,fast:/考验.{0,6}反应速度/,auto:/自动生产/})[name]?.test(fragment)
    if(!clear)return 0
  }
  const crossed=/^[^，,；：:。！？]+[，,；：:。！？]/.test(raw)
  if(crossed&&['town','housing','path','ally','flow','guard','fast','food','pilot','race','pipe','expand'].includes(name))return 0
  if(name==='train'&&crossed&&!/^(?:训练|培养|培育|养成)[^，,]{0,10}(?:伙伴|队员|队友|宠物|同伴|精灵)[，,](?:通过|让其|提升|学习|解锁|安排|提高|增强|并|使其)[^，,]{0,12}(?:[，,](?:提升|提高|增强|解锁|学习|获得)[^，,]{0,4})?(?:能力|技能|升级|成长|体力)/.test(raw))return 0
  if(name==='path'&&(!physicalTravel.test(phrases)||/^步入/.test(raw)))return 0
  if(name==='ally'&&(!/招募|挑选|收集|组建|搭配|选择/.test(raw)||/与|一起|度过|搭配，|、种族|合作联机|召集/.test(raw)))return 0
  if(name==='evade'&&!/追击|弹幕|危险|敌人|怪物|追逐|障碍|陷阱|走位|躲开|追赶|关卡|快跑/.test(phrases))return 0
  if(name==='town'&&!/建造|建立|新建|打造|创建|设计|扩建|建设|兴建|规划|搭建/.test(raw))return 0
  if(name==='food'&&(!/顾客|订单|上菜|点餐|出售|售卖|餐厅|餐馆|出餐|赚钱|售出|客人|营业|经营|菜单/.test(phrases)||!/菜肴|甜品|烹饪|食品|食物|菜品|餐厅|餐馆|面包|美食|饭店|甜点|料理|寿司|餐饮/.test(raw)))return 0
  if(name==='housing'&&/^(装饰|设计|布置)的|装饰，|设计师|室内装饰|摆放的|设计大赛/.test(fragment))return 0
  if(name==='choose'&&!/剧情|叙事|故事|情节|不同结局|多重结局|结局|情感|友谊|恋爱|对话|分支|人物关系|友好度|好感|主线|友人|人生|关系变化/.test(near||phrases))return 0
  if(name==='choose'&&!/影响|转折|改变|结局|不同的|决定.{0,10}(?:结局|故事|走向|命运|关系|未来)|触发|代价|分支|导致|后果|分歧|走向|转变/.test(phrases))return 1
  if(name==='economy'&&!/幸存|体力|生存|活下去|饥饿|饥荒|口粮|饮用水|幸存者|补给不足|物资匮乏/.test(phrases))return 0
  if(name==='parry'&&!/格挡|招架|防反|弹反/.test(phrases))return 0
  if(['dodge','parry','dash'].includes(name)&&!/(?:及时|判断|抓住|恰到好处|看准|恰当|仔细|时机|适时|完美|瞬间|精准|预警|读懂|察觉|把握|观察|触发|准确|恰好|合适的|精确|预判|立刻|立即|随后)/.test(phrases))return 1
  if(name==='fast'&&!physicalChoice.test(phrases)&&!/反应速度|反应力|反射神经|快速反应|迅速反应|时间内|限时|手速|躲开|跳跃/.test(phrases))return 1
  if(name==='guard'&&!/战棋|棋盘|敌方|军队|部队|兵种|战术|回合制|战略|我方|棋子|布阵|单位|战斗/.test(phrases))return 0
  if(name==='expand'&&/(?:版图|疆土|地盘)/.test(raw)&&!/(?:领土|征服.{0,3}(?:城镇|城市|王国|国土)|帝国|国土|城池|领地|国界|战术|据点|攻占|诸侯|防线|战场|军队|要塞|城邦|殖民|占领|版图争夺|国家|文明|王国|扩张势力)/.test(phrases))return 0
  if(name==='expand'&&/(?:产业|品牌|商铺|商业|餐饮|分店|住宿|铁路|酒店|地产|店铺|航运|民宿|物流|经济增长)/.test(raw))return 0
  if(name==='expand'&&(!/领地|领土|区域控制|攻占|扩张|势力|帝国|占领|版图|地盘争夺/.test(raw)||/掌控的|共有的|原本的|夺回原来/.test(raw)))return 0
  const raceContext=name==='race'&&/^(?:驾驶|驾车|开车|操控|操纵|开着)(?!的)/.test(raw)
    ?phrases+' '+(following.match(/^[。！!]?\s*(?:你|您|玩家|随即|立即|然后|尽情|开始|直接|参与|参加|投入|体验|自由|在){0,4}(?:竞速|竞赛|赛道|比赛|超车|赛车|争夺冠军)/)?.[0]||'')
    :phrases
  if(name==='race'&&!/竞速|赛车|赛道|竞赛|超车|比赛|冠军|疾驰|漂移|过弯/.test(raceContext))return 0
  if(name==='pilot'&&!/滑翔|驾驶舱|起飞|飞行|迫降|操舵|航向|升降|掌舵|操纵|控制|操控|航线|第一人称|自由飞|空中|降落|飞越|机动/.test(phrases))return 1
  if(name==='train'&&!/分配|安排|体力|成长|休息|技能成长|强化|训练|策略|进化|(?:积累|获得|赚取|分配|使用).{0,4}经验(?:值|点)?/.test(phrases))return 1
  if(name==='hop'&&!/陷阱|障碍|二段|起跳|跳到|连续|平台间|空中|踩|落点|跨越|跃过|穿越|腾空|跳上/.test(phrases))return 1
  if(name==='buildDeck'&&/^(?:组成|搭配|组合)的/.test(raw))return 0
  if(name==='buildDeck'&&(/^强化|预组|预设|预制|现成|固定|系统提供|推荐套牌/.test(raw)||/自动组牌|一键生成|预制套牌|预设卡组/.test(fragment)))return 1
  // A display claim can describe animation smoothness without saying anything about controls.
  if(name==='flow'&&/(?:帧率|高帧|每秒.{0,5}帧|[0-9]+\s*fps|画面刷新|刷新率|渲染|显卡|分辨率|图形性能|帧数)/i.test(phrases)
    &&!/(?:玩家操作|操控|按键|操作响应|控制|手感|连招|连击|输入)/.test(raw))return 0
  if(name==='calm'&&/晚些时候|沙盒模式|附加关卡|可关闭|直接关闭|可选|选择关卡/.test(phrases))return 1
  if(name==='auto'&&!/生产|收益|扩产|采集|矿山|工厂|收获|资源/.test(raw))return 0
  if(name==='pilot'&&!/滑翔|驾驶舱|起飞|飞行|迫降|操舵|航向|升降|掌舵|航线|第一人称|自由飞|空中|降落|飞越|机动|避障|穿梭|控制速度/.test(phrases))return 1
  if(name==='race'&&!/竞速|赛道|竞赛|超车|比赛|冠军|赛车|圈速/.test(raceContext))return 1
  if(name==='choose'&&/命运|未来/.test(raw)&&!/剧情|叙事|故事|情节|结局|关系|对话|分支|恋爱|后果/.test(phrases))return 1
  if(name==='town'&&/设计的|规划的|都市的|建设的|建造的|设计城市规划|交通线|交通网|规划调整|交通系统|公路网|轨道交通|路网/.test(fragment))return 1
  if(name==='housing'&&/拍卖|地产交易|交易土地|地契|金融|抵押|租金|桌游|地皮/.test(phrases))return 1
  if(name==='food'&&!/顾客|售卖|出售|烘焙|营业|订单|点单|上菜|点餐|出餐|客人|菜单|餐馆|餐厅|制作食物|烹饪/.test(phrases))return 1
  if(name==='sell'&&/分红|投资回报|股权|股东|证券|股票|债券|期权|大盘|金融|套利/.test(phrases))return 0
  if(name==='guard'&&!/战棋|兵种|我方|军队|部署|棋盘|战术|行军|棋子|单位|布阵|拦截/.test(phrases))return 1
  if(name==='expand'&&/(?:他们|她们|它们|敌方|敌人|对手|对方|其他人).{0,10}(?:与你|跟你|向你|同你|与您)/.test(before))return 0
  if(name==='turns'&&!/行动|调整|规划|决策|排兵|决定|移动|换|部署|选择|思考/.test(phrases))return 1
  if(/偶尔|支线活动|迷你游戏|小游戏|可选的|额外活动|闲暇时|邀请好友|与你的好友/.test(fragment))return 1
  return 2
}
