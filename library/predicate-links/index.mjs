// Single browser module. Read only an attributed prose field, never an assembled
// mixture of tags, title, component hints, reviewer notes or different sources.
// All evidence uses half-open UTF-16 coordinates in the unchanged input string.
const prompts={
  construct:['要调整哪段地形或搭什么结构？需要的材料、位置或工具会怎样限制可走的路线？','只借搭建或通路变化，不承诺任意编辑地形、永久保存或完整建造系统。'],
  expedition:['这趟带什么回来？什么补给、时限或取舍会让你提前回撤？','只借补给与回撤选择，不推断物品会永久保留或失败会清空背包。'],
  deduce:['你要对照哪两份材料？哪条矛盾会排除一种解释？','只借证据间的关系，不补写完整案件、跨地图搜证或原作答案。'],
  dispatch:['要把谁派到哪道工序？占用人手后，哪个产出或队列会变化？','只借派工和工序依赖，不推断完整生产链、实时调度或多人玩法。']
}
const variants={
  craft:['construct','用材搭建','建筑需要材料或可放置的位置，未说明数量或是否扣除。'],
  route:['construct','借工具开路','获得所需能力、物件或通行条件后才能改变路线。'],
  terrain:['construct','改造地表','地形变化影响后续通行或可用土地。'],
  reserve:['expedition','给返程留补给','留给返程的补给压缩了可探索的余量。'],
  extract:['expedition','继续探索或带货回撤','带货离开与深入探索、容量或撤离时间互相制约。'],
  resupply:['expedition','带回物资再利用','带回的物资才可投入下一步使用或分配。'],
  compare:['deduce','互证材料得出结论','至少两个信息来源相互制约，结论要解释冲突或还原信息。'],
  assign:['dispatch','分派人手改变产出','把人手投入具体工作以获得产物或推进下一步，未必有明确人数上限。'],
  pipeline:['dispatch','衔接工序找出堵点','相连工序会影响积压或产出。']
}
const neg=/(?:我想|我希望|希望能|但愿|期待|打算加入|设想中|现实中|现实世界|电影|剧本里|故事里|讲的是|描写了|叙述|新闻里|台词|播报|讲解|培训课|只是教|无权|尚无|暂不|停用|不再开放|被禁用|封锁了该|权限不足|不具备|封闭测试中|公告|发布会|假使|设若|若能|要是能|若有一天|拍摄动画|拍摄影片|拍摄视频|演示画面|画面中|看着|仅有旁观|留意他人|真实历史|若是将来|模式计划|未(?:开放|上线|能|曾|实现|提供|支持)|并非|仍未|不能|不(?:可以|能|得(?!不)|准|许|允许|支持|包括|需要|可用|会|可|提供|涉及|必|用|再|负责|让|适用|是)|无(?:需|法|须)|没(?:有|法)|禁止|请勿|取消|移除|删去|删除|关闭了|(?<!要)不要(?!忘记|忘了)|不含|尚未|不可用|暂未|拒绝|缺少(?:权限|功能|机制|玩法)|只(?:能|可|需|负责|能在旁)?(?:看|观|听|欣赏|等|记录|旁观|阅读)|旁观|代劳|自动(?:执行|完成|分配|建造|派遣|推断|操作)|(?:由|交给|让)(?:系统|敌人|对手|电脑|其他玩家|他人|村民|NPC|AI)|(?:敌人|对手|电脑|系统|其他玩家|他人|机器人|居民|村民|NPC|AI)(?:们)?(?:会|来|能|可|将|只|独立|自动|负责|替|代|自行|尝试|正在|亲自|帮)|比喻|象征|隐喻|比如说|就像是|宣传|预告|演示|插画|概念图|截图|封面|壁纸|动画(?:中|演示|展示)|仅限|未来(?:的)?(?:新|某个|下个)?(?:版本|更新|续作)|设想|愿望|早期原型|功能预览|视频中|只是听|可惜|另一种模式|标签|天气会|随天气|系统决定|系统代为|背景故事|传闻|海报|画册|讲述了|小说中|镜头中|剧情里|开发者|作者|策划|教程|攻略|当年|曾经|一度|仅供|以往|原先|原本打算|希望(?=有|能|可以|将|加入|未来|更新|玩家|实现|增加|开放|支持|添加|看到|你)|投票|讨论|计划加入|预计|将来|将会加入|拟议|准备加入|假如|假设|如果能|想象|有望|或许|可能|据说|如果将来|选项说明|功能介绍|未定)/iu
const enNeg=/\b(?:never|no|not|don['’]t|can['’]t|cannot|won['’]t|didn['’]t|doesn['’]t|isn['’]t|unable|without|disabled|forbid\w*|removed|unavailable|could|would|might|perhaps|automati\w+|real life|film|fiction|wish|want to|theory|metaphor|documentary|NPCs?|narrator|playback|spectator|watches|sees|watched|documentation|fictional|concept art|preview|enemies|opponents?|AI|other players?|watch\w*|spectat\w*|trailer|video shows|poster|artwork|image|rumou?r|wish|hope|imagine|suppose|future|planned|propos\w+|metaphor\w*|developer\w*|once upon|tutorial|novel|documentation|used to)\b/i
const unrelated=/(?:与此同时|与此无关|另一局|另一个模式|另外|另有|换个话题|后来|而另一|另一方面|而在|反之|但是|然而|不过|转而|但你|切换到|换到|界面|菜单|加载|渲染|素材包|软件|文档|数据表|程序员|内存|脚本|数据库|代码|服务器|职业道路|心灵|友谊|事业|未来之路|精神世界|人生(?:之|的|道路|旅程|规划|方向)|友谊之桥|品牌|比喻|抽象|感情|比作|口号)|\b(?:meanwhile|separately|elsewhere|unrelated|however|but|interface|menu|software|database|code|CPU|GPU|memory|processor|script|server|networking|brand|friendship|career|marketing|metaphorical|symbolic|in another mode)\b/iu
const blocked=s=>/^(?:[\u3400-\u9fff]{2,7}[，、,]){1,6}(?:[^，、,]{0,4}(?:模拟|合作|游戏|冒险|经营|工作站|建造|调度))$/.test(s)||/(?:模拟|建造|游戏|工序调度)[、,][^。]{0,25}(?:模拟|游戏|多人合作|冒险)$|(?:类型|题材|题库|形容|解释为|只是一个|自动生成的|只是个)|\b(?:bridge of|bridge between|trust|feeling|emotion|bond|relationship|architecture|team building|quote|hypothetically|achievements?|troubleshooting)\b/iu.test(s)||neg.test(s)||enNeg.test(s)||unrelated.test(s)||/[《》「」“”"]/u.test(s)
const cue={
  construct:/搭建|搭起|搭出|建造|修建|架设|修桥|铺路|盖房|垫高|开辟.{0,4}(?:通道|路)|改变.{0,4}地形|挖开|重塑|填海|开路|建桥|扩建(?:基地|城市)|\b(?:build|erect|construct|place|reshape|raise|dig|carve)\b.{0,25}\b(?:base|bridge|camp|shelter|terrain|island|road|path|tunnel|wall)\b/iu,
  expedition:/采集.{0,4}(?:物资|材料|补给)|(?:收集|搜集|寻找|翻找|留足|运回|带回).{0,5}(?:材料|物资|补给|矿物|氧气)|(?:撤离|返程|回营|(?<!喷气)背包|远征|折返).{0,20}(?:物资|材料|补给|探索|收获)|(?:收获|物资|材料|补给).{0,10}(?:带回|撤离|回营|返航)|\b(?:gather|collect|retrieve|extract|reserve|return with|bring back)\b.{0,22}\b(?:supplies|ore|food|oxygen|fuel|loot|cargo|treasure)\b/iu,
  deduce:/搜证|取证(?!地点)|调查.{0,6}(?:案|现场)|搜(?:集|寻).{0,6}(?:证据|线索)|(?:对照|核对|比对|关联|比较|指认|找出|交叉核查|还原|搜集|寻找).{0,12}(?:证|线索|身份|口供|说法|经过|矛盾|真相)|(?:证件|口供|证词|线索|证据).{0,8}(?:核对|核实|判定|验证|辨认)|\b(?:collect|investigate|verify|compare|check|contrast|find)\b.{0,24}\b(?:clues?|evidence|report|statements?|witness|prints?|records?|testimony)\b/iu,
  dispatch:/(?:分配|分派|调配|调度|排班|指派|派遣|安排|分工|派).{0,10}(?:工人|工位|人手|员工|生产|制造|采集|工序|工坊|船员|农田|制作)|生产线|流水线|工序|瓶颈|\b(?:assign|allocate|send|schedule|dispatch|route)\b.{0,25}\b(?:hands|workers?|crew|staff|couriers?|production|assembly|jobs?|miners?)\b/iu
}

// Each template expresses an ordered local dependency, not a score for co-occurring words.
// The three captures are non-overlapping. A material, location, workload, or joint
// information requirement is a constraint, not necessarily a consumable cost.
const rules=[]
function add(variant,lang,order,pattern){
  rules.push({variant,lang,order,re:new RegExp(pattern,lang==='en'?'diu':'du')})
}
const zh=(v,o,s)=>add(v,'zh',o,s)
const en=(v,o,s)=>add(v,'en',o,s)
const materials='(?:材料|木头|木料|木材|木板|木石|石块|石料|石头|砖块|草叶|木桩|泥土|砂石|方块|零件|黏土|沙土|木桥构件|钢材|金属|积木)'
const structure='(?:房屋|房子|木屋|住处|营地|营房|帐篷|基地|住所|家园|掩体|庇护所|避难所|小屋|船厂|小城|城镇|村庄|桥梁|围墙|桥面|栈道|浮桥|小桥|桥|路面|公路|道路|隧道|阶梯|坡道|平台|堤坝|堤岸|房舍|屋顶|海堤|仓库|工棚|小岛|岛屿|城墙)'
const build='(?:建造|搭建|盖起|新建|架设|修建|架起|建起|铺设|搭起|造出|搭出|放置|筑起|修筑|拼出|盖|造)'
const pay='(?:收集|砍取|获取|寻找|消耗|用掉|使用|利用|花费|用|拿|换取|交换|集齐|攒够|采集|耗费|靠|借助)'
const cost=pay+'[^，、。；：]{0,8}'+materials+'(?:[和与、]'+materials+')?'
zh('craft','car','('+cost+')(?:给自己|用来|来|用于|才能|后|再|，再|，接着|在岸边|就能|便能|以|去|，)?('+build+')((?:(?:能住人的|临时的|简易的|一座|新的|小型|个人|自己的|一间|可移动的|一段)|(?:跨过|横跨|连接|通往)[^，]{1,6}的)?'+structure+')')
zh('craft','car','((?:找|选|选择|选定)(?:个|处|一块|一处)?(?:合适|空闲|平坦|合适的|安全的)?(?:的)?(?:地点|地块|地势|位置|空地))[，]?(?:再|后|来)?('+build+')([^，]{0,4}?'+structure+')')
zh('route','car','((?:用|交换|搜集|收集|消耗|协调)[^，]{0,16}?(?:'+materials+'|供应|资源))(?:的供应)?[，]?(?:接着|然后|再)?(修路|造桥|建造船厂|铺路|架桥)(?:[，]?(?:让|使)[^，]{0,5})?((?:解锁|连通|接通|通往|抵达|跨过|跨越|往返|建镇|通车|通行)[^，]{0,7})')
zh('route','car','((?:借助|借|利用|用|召出|召唤|消耗|花费|获得|取得)[^，]{0,9}(?:能力|力量|工具|道具|复制品|木板|石块|材料|木材|木头|铁锹|能量|铲子|方块))[，]?(?:在[^，]{1,6})?(?:再|来|才能|就能|以|后)?(开辟|打开|挖通|打通|铺出|搭出|凿出|凿穿|架起|建造)([^，]{0,9}(?:新路|近路|道路|通路|通道|便道|捷径|隧道|跨越[^，]{1,5}的路))')
zh('terrain','car','((?:取得|收集|获得|解锁|花费|用|利用|消耗)[^，]{0,7}(?:能力|工具|道具|体力|能量|材料|石料|泥土|沙土|砂石|铁铲|铲子|资源))(?:[，]|后|时|就|可以|能|一次|才能|来){0,4}((?:改变|挖开|挖通|凿穿|重塑|改造|垫高|抬高|填平|削平|修整|拓宽|升高|开凿)[^，]{0,6}(?:岛屿|海岸|海岸线|地表|地块|山体|岩壁|断崖|地形|岛|河道|坡道|水道|土地|地面|海面|沙洲|河床|峡谷|山坡))[，]?(?:从而|让|使|以便|就|来|以|为|再){0,3}((?:队伍|船只|船|大家|居民|你|道路|线路|水流|伙伴)?(?:可以|能|能够|得以)?(?:通过|通航|抵达|继续前进|通行|靠岸|通往|进入|种植|耕作|通车|绕过|开通|连通|形成|开辟|扩大|增加|露出|腾出|解锁|打通|跨越|建造)[^，]{0,9})')
zh('terrain','acr','((?:垫高|改造|重塑|挖开|开凿|填平|抬高)[^，]{0,6}(?:岛屿|海岸|地面|地形|山体|山坡|航道|河道))[^，]{0,3}((?:需要|消耗|花费)[^，]{0,8}(?:能量|石料|泥土|体力|材料|资源))[，]?(?:才能|从而|可以|使|能|让){1,3}([^，]{0,6}(?:靠岸|通行|通过|通航|耕种|种植|前进|耕作|登陆|连通|露出陆地))')
zh('route','acr','((?:架设|建造|新建|搭建|造出|放置)[^，]{0,6}(?:装置|设施|绳桥|跳台|坡道|平台))[，]?(?:把|让|使)((?:难以|不能|无法|很难)[^，]{1,8}(?:货物|物资|队员|同伴|材料))((?:送|运|带|越|跨|穿)(?:到|过|越)[^，]{1,6})')
en('craft','car',String.raw`\b((?:gather|spend|use|collect|harvest|consume|trade|cut)\s+(?:(?:your|some|the|enough|spare|two|three|\d+)\s+){0,3}(?:timber|wood|logs|planks|blocks|stone|bricks|boards|materials))\s+(?:and |then |to |to then |to help ){1,2}(build|place|construct|raise|craft|assemble|erect)\s+((?:(?:a|an|your|the|new|small|wooden|stone|suspension|own)\s+){0,4}(?:bridge|camp|house|shelter|hut|base|cabin|path|staircase|ramp|road|wall|platform)s?)\b`)
en('craft','arc',String.raw`\b(build|place|construct|raise|erect)\s+((?:(?:a|an|your|the|new|small|wooden|stone|own)\s+){0,4}(?:bridge|camp|house|shelter|hut|base|cabin|path|staircase|ramp|road|wall|platform)s?)\s+((?:using|with|from|out of|by spending)\s+(?:(?:two|three|\d+|your|the|limited|gathered|spare)\s+){0,3}(?:timber|wood|logs|planks|blocks|stone|bricks|boards|materials))\b`)
en('terrain','car',String.raw`\b((?:spend|use|consume|collect)\s+(?:(?:the|your|limited|two|some|\d+)\s+){0,3}(?:stamina|energy|soil|sand|stone|shovel|tools?))\s+to\s+((?:reshape|raise|lower|alter|flatten|dig|carve|rebuild)\b[^,.]{0,21}\b(?:island|terrain|shore|river|cliff|ground|land|hill|canal|coastline))\s*,?\s*(?:and |to |so |so that |letting |allowing )((?:(?:you|boats|ships|the|crew|to|can|may)\s+){0,5}(?:pass|sail|cross|dock|land|unlock|reach|travel|reveal|open|create|farm)\b[^,.]{0,28})`)
const goods='(?:补给|物资|矿物|矿石|材料|木材|石料|原料|资源|粮食|战利品|宝物|水果|猎物|食物|药品|食材|口粮|收获|货物|燃料|样本|素材)'
const gather='(?:采集|收集|采摘|搜集|搜寻|寻找|找到|搜刮|拿到|捡起|挖出|搜到|采矿|采掘|采回|搬运|开采|获取|收获)'
const home='(?:回营|返程|回基地|折返|撤离|撤出|返回|返航|回到营地|回到基地|回到据点|离开|进营)'
const time='(?:限时(?:区域)?|限时内|倒计时|时限内|有限的时间|在天黑前|天黑前|日落前|夜幕降临前|入夜前|氧气耗尽前|补给耗尽前|安全区关闭前|天亮前|燃料用尽前|(?:背包|仓位|空间|容量|负重)(?:的)?(?:容量|空间|上限)?(?:有限|不足|已满|限制|受限)|有限的背包|供氧线)'
zh('reserve','arc','((?:潜入|潜水|远征|深入|深潜|下潜|探索|探险|攀登|穿越|远行)[^，]{0,7}?)(?:时|前|要|得|还|必须|[，]|需要|你){1,5}(?:给|为)('+home+'(?:之路|途中)?)((?:留足|留下|保留|留出|预留|备足|攒够)[^，]{0,4}(?:氧气|燃料|食物|水|补给|口粮|能量))')
zh('extract','car','((?:权衡|决定|选择|考虑|商量)[^，]{0,6})(继续(?:深入|采集|探索|探险|搜集|搜刮)|深入探索|再探索[^，]{0,3})(?:还是|或|，还是)([^，]{0,3}(?:带着|携带|保住|带回)(?:已得的|手中的|搜到的|收集的)?'+goods+'(?:离开|撤离|回营|返程|回去|撤出|返航|返回))')
zh('extract','car','('+time+')[^。；]{0,24}?((?:按时|及时|尽早|趁早|赶紧)?(?:撤离|撤出|离开|返航|退出)(?:地图|当地|区域|营地)?)(?:，|才|能|以便|保住|把|将|可以|来){1,5}([^，]{0,10}'+goods+'(?:带回|保住|带走|运回|留下|交付|存入)[^，]{0,4})')
zh('extract','car','('+time+')[^，]{0,8}('+gather+'[^，]{0,5}'+goods+')[，、]?(?:再|然后|之后|商量|考虑|决定|选择|是否|继续探索还是|趁早|立即|及时|尽快|一起|要不要){0,5}('+home+'(?:地图|营地|基地|据点)?)')
zh('extract','car','((?:每|一旦|当)[^，]{0,8}(?:一圈|回合结束|行动结束|补给耗尽|氧气不足|天黑|装满背包))[，]?(?:都|就|要|得|需要){0,2}(决定|选择|考虑|权衡)(?:要不要|是否|能否)(带着'+goods+home+')')
zh('resupply','acr','('+gather+'[^，]{0,5}'+goods+')[，、]?(?:再|将|并|把|然后|之后|后|返回|所得|收获|物资|材料|它们){0,4}((?:运回|带回|送回|回营|返回基地|回到营地|回到基地)(?:基地|营地|据点|村庄|家园|后)?)(?:后|再|用于|用来|决定|如何|逐步|逐项|，|将其|去|以便){0,4}((?:升级|制作|分配|加工|修复|维持|补给|冶炼|兑换|组装|交货|储存|囤积)[^，]{0,7})')
zh('resupply','car','('+time+')[^，]{0,10}?[，]?(?:把|将)?(?:找到的|收集的|收获的|采集的)?(?:'+goods+')?((?:运回|带回|送回)(?:基地|营地|据点|村庄|家园|足够多的)?(?:'+goods+')?)[，]?(?:再|后|用于|用来|并)?((?:组装|制作|加工|补充|升级|榨成|修复|冶炼|合成|换成)[^，]{1,14})')
en('reserve','acr',String.raw`\b((?:explore|dive|travel|descend|venture|trek)\b[^,.]{0,32})[, ]+(?:but |and |you |must |need to ){0,4}((?:keep|reserve|save|leave|ration)\b.{0,12}\b(?:oxygen|fuel|supplies|food|water|stamina))\s+(?:for |to |so you can )((?:(?:your|the|a)\s+)?(?:return|trip back|journey home|get back|make it back|reach camp)\b[^,.]{0,12})`)
en('extract','acr',String.raw`\b((?:collect|gather|salvage|carry|extract|mine)\b[^,.]{0,13}\b(?:ore|loot|supplies|samples|fruit|cargo|food|resources))[, ]+(?:and |then |or |you |must |to ){0,3}((?:return|leave|extract|evacuate|retreat|get back)\b[^,.]{0,13}\b(?:before|by)\b[^,.]{0,16}\b(?:dark|nightfall|dusk|sunset|time runs out|deadline|oxygen runs out))\s+(?:to |or |and )((?:keep|lose|save|secure|store|bank|retain)\b[^,.]{0,18}\b(?:it|them|finds|ore|loot|cargo|supplies|haul|resources))`)
en('resupply','acr',String.raw`\b((?:collect|harvest|mine|gather|recover|salvage)\b[^,.]{0,15}\b(?:ore|food|fuel|wood|supplies|resources|fruit|samples))[, ]+(?:and |then ){0,2}((?:bring|carry|return|haul|take)\b[^,.]{0,20}\b(?:home|back|base|camp))\s+(?:to |for )((?:craft|build|refuel|upgrade|repair|feed|supply|replenish|restock|cook|make)\b[^,.]{1,30})`)

// Evidence from two channels (not just two occurrences of the same noun).
const kinds=[
 /证词|证言|口供|口述|证人|说法|目击者|\b(?:statements?|witness(?:es)?|testimon(?:y|ies)|accounts?|alibis?)\b/i,
 /物证|指纹|血迹|脚印|足迹|遗物|样本|痕迹|\b(?:prints?|fingerprints?|footprints?|physical evidence|traces?)\b/i,
 /监控|录像|视频|录影|\b(?:recordings?|footage|video|cctv)\b/i,
 /照片|相片|画像|图像|图纸|\b(?:photos?|pictures?|images?)\b/i,
 /账本|账目|票据|账单|收据|\b(?:ledgers?|invoices?|receipts?)\b/i,
 /时刻表|时间戳|车次|行程|时间线|\b(?:timestamps?|timetables?|train times?|schedules?)\b/i,
 /短信|信件|日记|广告|报纸|信封|文件|报表|档案|邮件|记录|日志|名单|\b(?:letters?|diar(?:y|ies)|documents?|lists?|logs?|records?|journals?|notes?|reports?)\b/i,
 /口音|录音|声音|音频|\b(?:accents?|audio|voice)\b/i,
 /地点|站位|位置|现场|地图|\b(?:positions?|scene|locations?|map)\b/i
]
const multiple=/(?:不同(?:年份|年代|场景|地点)|跨(?:年代|场景|地点)|两(?:处|份|地)|多(?:处|份|张|段))[^，]{0,7}(?:物件|记录|证据|证词|线索|日志|日记|口供|材料|痕迹)|\b(?:two|multiple|different)\s+(?:statements|reports|logs|locations|scenes|records|clues|witnesses)\b/iu
const conclude='(?:查清|推断|断定|判定|确定|还原|排除|锁定|识破|揭穿|指出|发现|找出|找到了|辨认|重构|推翻|揭开|拼出|证实|核实|验证)[^，。]{0,12}(?:身份|嫌疑人|嫌犯|嫌疑|谎言|说谎者|真相|往事|旧事|经历|遭遇|结果|经过|矛盾|冲突|疑点|不符|不合|不在场证明|时间线|顺序|去向|路线|动机|说法|凶手|幕后人物|失踪者|真凶|事件)'
const compare='(?:交叉核对|交叉验证|联系起来|互相印证|对照|比照|比对|查对|核对|比勘|比较|互证|拼接|关联起来|找出关联|相互印证|对比|交叉比对|相互对照)'
zh('compare','acr','('+compare+')([^，。；]{2,34})[，]?(?:从而|据此|才能|最终|可以|便能|再|并|进一步|慢慢|后|来|以|去){0,3}('+conclude+')')
zh('compare','car','([^，。；]{2,28})('+compare+'(?:线索|信息|记录|证词|结果)?)[，]?(?:在[^，]{1,6}中|从而|据此|才能|最终|可以|便能|再|并|慢慢|后|来|以|去){0,3}('+conclude+')')
zh('compare','car','((?:走访|检查|找出|调查|搜集|询问|寻找|访问|听取|收集|提取|拍摄)[^。；]{2,36}?)[，]?(?:再|然后|最后)?(用[^，]{1,15}(?:证据|线索|物证|指纹|记录|录像|照片))('+conclude+')')
en('compare','acr',String.raw`\b(compare|cross-check|match|contrast|correlate|cross-reference|combine)\s+([^,.]{2,68}?)\s+(?:to|and|then|in order to)\s+((?:deduce|expose|eliminate|identify|rule out|reconstruct|reveal|spot|trace|disprove|find|verify|pinpoint)\b[^,.]{0,25}\b(?:suspect|culprit|alibi|contradiction|identity|route|timeline|truth|liar|sequence|mismatch|conflict|inconsistency|events|lie)s?\b)`)
const hand='(?:工人|员工|村民|人手|职员|队员|伙伴|船员|工匠|精灵|学徒|信使|司机|矿工|居民|助手|劳动力|技师|机组|小队|机器人)'
const assign='(?:安排|调派|派遣|指派|分派|分配|派出|派|调配|调动|调度)'
const work='(?:备料|打包|装箱|制作|采金|伐木|挖矿|采矿|生产|采集|收集|搬运|开采|焊接|装配|加工|组装|采摘|收割|分拣|运送|运输)'
const produce='(?:扩建|建造|修筑|生产出|产出|交货|发货|开工|完工|完单|送达|减轻积压|减少等待|完成订单|清空队列|装满|交付|供应|加工成|制成|增加产量|提高产量|提高效率|减少积压|缩短排队)[^，]{0,20}'
zh('assign','acr','('+assign+')((?:一名|一位|两名|一组|不同|空闲的|有限的|仅有的|现有的|部分|多名|仅有两名|剩余的)?'+hand+'(?:到|去|在|负责|进行|来|前往|分别|先|轮流|驻守){0,3}[^，]{0,6}?'+work+'[^，]{0,12}?)[，、]?(?:再|并|用来|才能|从而|沿[^，]{1,5}|将材料|用其|以便|然后|让|就能|以|开始|方能){0,3}('+produce+')')
zh('assign','car','((?:给|为|让|将|把)(?:不同|各个|不同的|手头的|空闲的|仅有的|剩余的|两名)[^，]{1,5})('+assign+work+'(?:的)?(?:任务|工作|岗位|订单))[，]?(?:再|用|将|使|让|提高|获得|新|可|增加){0,3}('+produce+')')
zh('assign','car','(连接[^，]{0,8}(?:生产地点|产地|车间|工厂|工位|站点|生产站|加工点))[，]?(?:后|再|才|可以){0,2}('+assign+hand+')(?:去|来|负责)?('+work+'[^，]{0,4}'+goods+')')
zh('pipeline','acr','((?:将|把|连接|衔接|串联)[^，]{1,14}(?:传送带|输送带|机器|工位|车间|生产线|生产站|工序)[^，]{0,7}(?:生产线|流水线|连接起来|接起来|串起来))[，](?:沿着|根据|检查|观察)?([^，]{0,4}(?:积压|堆积|堵塞|缺料|堵住|停滞)[^，]{0,10}?)(?:再|来|以便|以)?((?:发现|找到|定位|消除|排除|解除|解决|移除|找出)[^，]{0,6}(?:堵点|瓶颈|拥堵|阻塞))')
en('assign','acr',String.raw`\b(assign|send|dispatch|allocate|schedule|move|redirect)\s+((?:(?:your|two|the|last|few|idle|available|remaining|one|limited|\d+)\s+){0,4}(?:workers?|miners?|couriers?|hands|crew|staff|technicians?)\s+(?:to |from |between |on |for ){1,2}[^,.]{0,24}\b(?:mine|pack|packing|collect|sort|sorting|assemble|assembly|processing|delivery|deliver|load|produce|gather|harvest|prepare|craft|smelt|cut|carry)\b[^,.]{0,22}?)\s*,?\s+(?:to |so |that |so that |and |then |you |can |to help ){1,4}((?:ship|produce|complete|meet|clear|reduce|fill|finish|deliver|raise|increase|build)\b[^,.]{0,24}\b(?:order|orders|backlog|queues?|bottleneck|output|supplies|houses?|shelters?|production|capacity|deadline|shipment|goods|tools?|quota)\b)`)

function coordinates(match,offset,order){
  const slots={a:'action',c:'condition',r:'change'}
  const span=([p,q])=>({at:offset+p,size:q-p})
  const result={scope:span(match.indices[0])}
  for(let i=0;i<3;i++)result[slots[order[i]]]=span(match.indices[i+1])
  return result
}
function sources(condition){
  if(multiple.test(condition))return true
  if(!/(?:和|与|、|，|并|两|之间|及|跟|同|对|比较|分别|\b(?:with|and|against|to|versus|vs)\b)/i.test(condition))return false
  return kinds.filter(rx=>rx.test(condition)).length>=2
}
function permitted(variant,s,m,order){
  const c=m[1+order.indexOf('c')],change=m[1+order.indexOf('r')]
  const prev=s.slice(0,m.index),tail=s.slice(m.index+m[0].length)
  if(/(?:报告|公告|新闻|脚本|记录|文章|演讲|讲解员|旁白|视频|预览|工人|工匠|陌生人|路人|敌方|对方|群众|旁人|村民|居民|对手|敌人|系统|朋友|伙伴|经理|员工|他人|他们|他|她|船员|助手|机器|工程师|电脑|居民们|村民们)(?:自己|自行|正在|独自|自动|亲自|负责|代为|将|会|能|可|来|尝试|替你){0,5}$/.test(prev)&&
    !/(?:扮演|化身|控制|成为|作为|你是|你将|操控|指挥).{0,12}$/.test(prev))return false
  if(/\b(?:workers?|villagers?|employees?|robots?|rivals?|opponents?|they|he|she|a worker|npc|the system)\s+(?:(?:will|can|should|must|may|also|alone)\s+)*$/i.test(prev))return false
  if(/(?:观察|看见|听说|记录了|展示了|等待|让|指派|要求|命令).{0,6}(?:工人|员工|居民|其他人|他人|系统|别人|机器人|敌人|对手).{0,5}$/.test(prev))return false
  if(/^(?:只是|是指|名字|的(?:截图|宣传|画面|动画|广告)|并非|似的|一般的|被取消|尚未|已移除)/.test(tail))return false
  if(variant==='compare'&&!sources(c))return false
  if(variant==='craft'&&/(?:友谊|关系|信任|情感|心灵|沟通|知识|精神|事业|品牌|信念|文化|思想|道德|代码)/.test(m[0]))return false
  if(variant==='assign'&&/^(?:给|为|让|将|把)/.test(c)&&/(?:工作|地点|任务|产线|程序|情绪|机器|工序|节奏|原材料|原料|部门)/.test(c))return false
  if(variant==='assign'&&/任务|职业/.test(change)&&!/完成订单/.test(change))return false
  if(variant==='terrain'&&/改变.{0,6}地形/.test(m[0])&&/自动|随机生成|天气|潮汐|火山爆发/.test(s))return false
  return true
}
// Multiple materials alone never imply a change of physical scene.
// A location flag only refers to an explicit transition within this predicate window.
function sceneTransition(prefix){
  return /(?:走访|拜访|检查现场|在案发现场|搜查现场|询问证人|现场取证)[^。；]{1,45}(?:在庭审|到法庭|带回[^\s，]{0,8}(?:实验室|档案室|办公室))|(?:在|从)(仓库|码头|车站|案发现场|实验室|档案室|办公室|法庭|旅馆|街角|公园|港口|书房)[^。；]{1,35}(?:在|到|带回)(?!\1)(?:仓库|码头|车站|案发现场|实验室|档案室|办公室|法庭|旅馆|街角|公园|港口|书房)|\bfrom (?:the )?(?:crime scene|station|warehouse|port)\b.{1,70}\b(?:at|to) (?:the )?(?:court|lab|archive|office)\b/i.test(prefix)
}
function pick(s,offset,lang){
  const found=new Map()
  for(const {variant,lang:required,order,re} of rules){
    const [mechanism,title,tradeoff]=variants[variant]
    if(found.has(mechanism)||lang!==required)continue
    const m=re.exec(s)
    if(!m||!permitted(variant,s,m,order))continue
    const proof=coordinates(m,offset,order)
    const link=variant==='compare'?(multiple.test(m[1+order.indexOf('c')])?'plural':'channels'):null
    const [,limit]=prompts[mechanism]
    found.set(mechanism,{mechanism,variant,language:lang,decision:'confirm',auto:false,
      title,tradeoff,limit,...(link?{link,explicitSceneChange:sceneTransition(s.slice(0,m.index+m[0].length))}:{}),
      ...(variant==='terrain'?{explicitIsland:/岛|\bisland\b/i.test(m[0])}:{}),prompt:'要把“'+title+'”作为这局的一个选择吗？',proof})
  }
  return found
}

export function inferMechanisms(publicText){
  if(typeof publicText!=='string')throw new TypeError('需要单一来源的描述正文。')
  if(publicText.length>65536)throw new RangeError('请按自然段提交，单次不超过 65536 个 UTF-16 单位。')
  const confirmed=new Map(),ask=new Map()
  const stats={sentences:0,blocked:0,tooLong:0,mixed:0}
  let blockedList=false
  for(const part of publicText.matchAll(/[^。！？!?.；;\r\n]+/gu)){
    const s=part[0].trim()
    if(!s)continue
    stats.sentences++
    const offset=part.index+part[0].indexOf(s)
    const end=publicText[part.index+part[0].length]
    const inherited=blockedList
    blockedList=blocked(s)&&/[：:]$/.test(s)||blockedList&&/^(?:[-*•●]|[0-9]+[、)）])/.test(s)
    if(s.length>240){stats.tooLong++;continue}
    const next=publicText.slice(part.index+part[0].length+1,part.index+part[0].length+75).trimStart()
    const reversal=/^(?:这|本|该|此|以上|上述|但|然而|实际上|不过|可惜|遗憾|这一|前述|that\b|this\b|these\b|those\b|but\b|however\b)/i.test(next)&&blocked(next.split(/[。！？.?!；;\n]/)[0])
    if(inherited||blocked(s)||reversal||end==='?'||end==='？'){stats.blocked++;continue}
    const han=/[\u3400-\u9fff]/.test(s),latin=/[a-z]{2}/i.test(s)
    const language=han&&latin?'mixed':han?'zh':'en'
    if(language==='mixed')stats.mixed++
    const local=language==='mixed'?new Map():pick(s,offset,language)
    for(const [mechanism,item] of local)if(!confirmed.has(mechanism))confirmed.set(mechanism,item)
    for(const [mechanism,rx] of Object.entries(cue)){
      if(confirmed.has(mechanism)||ask.has(mechanism))continue
      const match=rx.exec(s)
      if(!match||/(照片|证词|物证|录像|口供|记录)(?:和|与)\1|\b(?:employees?|villagers?|workers?|NPCs?|enemies)\s+(?:assign|build|gather|use|compare)\b/iu.test(s))continue
      if([...local.values()].some(({proof:{scope}})=>offset+match.index>=scope.at&&offset+match.index+match[0].length<=scope.at+scope.size))continue
      ask.set(mechanism,{mechanism,language,decision:'ask',auto:false,
        reason:language==='mixed'?'mixed-language':'unlinked',prompt:prompts[mechanism][0],
        hint:{at:offset+match.index,size:match[0].length}})
    }
  }
  return {auto:false,candidates:[...confirmed.values()],questions:[...ask.values()].filter(x=>!confirmed.has(x.mechanism)),stats}
}
