// Product entry point. The independent first pass remains available for comparisons.
import {teamworkFor as explicit} from './index.mjs'
const crew='(?:伙伴|旅伴|队友|同伴|队员|队伍|搭档|队长|搭子|小队|船员|成员|同伙|好友|玩家|盟友|旅人|随从|朋友|兄弟|姐妹|精灵|宠物|守卫|助手|佣兵|同行者|同行的[\\p{Script=Han}]{1,4}|随行[\\p{Script=Han}]{1,3}|队中[\\p{Script=Han}]{1,5})'
const person='(?:'+crew+'|角色|人物|英雄|主角|向导|运动员|车手|骑手|球员|选手|勇者|动物|机器人|法师|医师|剑士|盗贼|忍者|武士|射手|调查员|守门员|水手|裁判|飞行员|战士|战友|队长|盟友|店员|搭档|骑士|召唤物|工人|主力|副手|兄妹|姐弟|同学)'
const more='(?:双人|两人|两个|两位|两名|三人|四人|五人|[三四五六七八多][个位名]|每人|全队|同队|[两双]方|不同[的人角]|小队|几位|多人|几人|[两三四五]个|各个|其他|二人)'
const tool='(?:能力|特技|技能|动作|本领|招式|招数|法术|魔法|技巧|效果|控制|专长|工具|器具|力量|技艺|出手|行动|连段)'
const relation='(?:借用|借助|借来|接续|借|利用|用|发动|组合|衔接|接上|引发|引出|打出|触发|运用|安排|使出|跟上|接住|接力|配合|接连|依次|连锁|连接|接应|联手)'
const goal='(?:开启|启动|托起|触发|打开|垫高|垫脚|搭建|搭桥|搬起|抬起|拖动|扛起|拉起|抬|推|拉|越过|通过|爬上|送上|登上|跨过|推动|接手|解决|解开|钻过|引开|搬|重来|跳过|返回|恢复|接应|救出|脱困|解除|连携|连锁|接力|合击|联动|联手|照亮|收集|生产|供给|进攻|合体|利用|找回|带路|上去|到达|前进|改变|提高|移动|上岸|行动|施展|运送|点亮|接住|穿过|拿到|填补|挡住|逃出|续接|得分|追击)'
const zone='(?:地点|位置|方位|方向|出口|起点|区域|线路|分路|路径|路线|道路|小路|前线|战线|高地|站点|边路|上路|路线|基地|营地|矿区|据点|路口|防线|路|两头|两侧|左右|左边|右边|岗位|野区|岔路|船舱|驾驶舱)'
const resource='(?:体力|行动点|战技点|技能点|资金|资源|补给|食物|零件|背包|库存|储物箱|装备栏|油量|燃料|氧气|能量|时间|钱袋|生命|点数|物资|卡池|费用|金币|货币|预算|材料|道具|仓库|水量|行囊|耐力|工具箱|血条|电量|次数|牌堆|药品|存量|手牌|物品)'
const action='(?:搬|搭|推|抬|举|压|按|踩|跳|开|爬|钻|操作|掩护|守|跑|驾驶|解|办|管|运输|送|去|寻找|搜索|建造|调查|防守|拉|翻|观察|前进|飞|修|救|治疗|看|护|制作|烹饪|搜集|收集|采|种|投|移动|扮演|站|使用|发射|捡|扔|攻击|骑|支援|接力|处理|做|读|写|画|修理|游|引|照|问|布置|探索|转|拿|装|破译|关|组合|打|清|控制|打理|躲|滑|找|避|听|照顾|跳跃|接|取|转换|通过|完成|交换|捡|带)'
const w=n=>'[\\p{Script=Han}0-9]{0,'+n+'}?'
const s=n=>'[^。！？?！；;!\\n]{0,'+n+'}?'
const withActor='(?:让|叫|带|操控|指派|派|请|召唤|呼叫|邀请|跟|与|和|引导|操作|控制|指挥|安排|命令|使|叫来|带领)'
const pair='(?:'+more+'|'+person+'|另一人|互相|彼此|同一队)'
const alternate='(?:交替|接替|轮流|轮番|接力|先后|轮换)'
const after='(?:操控|扮演|体验|控制|驾驶|操纵|切换|操纵|指挥|指派|代替|操作|安排)'
const link='(?:衔接|配合|接力|联动|组合|联手|相接|联合|连锁|连携|连续|合作|联结|相连|连成|合击|接续|接连|合体|紧接|连环)'
const tie=(kind,name,op,pattern,anchor)=>({kind,name,op,re:new RegExp(pattern,'gu'),anchor:anchor&&new RegExp(anchor,'u')})
// Every clause needs a concrete predicate and an actor or a relation to a second party.
const ties=[
 tie('switch','rotation','不同角色轮流行动',alternate+after+w(12)+person+'(?:行动|出手|上场|过关)?'),
 tie('switch','pronoun','轮流操作不同角色',alternate+after+'(?:他们|她们|它们|两人|二人|这几人)'+w(4)+action+w(3),more+w(7)+person),
 tie('switch','swap','切换不同角色','(?:切换|换成|换为|换到|转为|更换|交替使用|更换为)'+w(9)+person+'(?:和|与|或|、)'+w(8)+person),
 tie('switch','other','更换操作角色','(?:更换|换回|替换|切到|切回|改用|换到)(?:操控的|控制的|另一名|下一位|不同|不同的|其他|另一位|另一个)?'+person),
 tie('switch','chain','交替出场或衔接动作','(?:交替|轮流|轮换|接力|轮番)(?:上场|出场|登场|行动|出手|接棒|发力|接替|配合)'+w(4)+'(?:连击|衔接|接续|接力)?',more+w(6)+person+'|'+person+w(5)+'(?:组成|编成|组建|组队)'),
 tie('switch','relief','不同队员交接操作',person+'(?:之间|相互|互相)?(?:交接|换手|替补|换人|换班|换位)(?:时|后|来|再)?'+w(5)+link+w(5)),
 tie('switch','both','先后用两个角色行动','(?:先|让|用|操作|操纵|控制)'+w(2)+person+w(9)+action+s(9)+'(?:再|然后|接着|随后|又)换(?:用|成|到|由)?'+w(3)+person+w(3)+action+w(6)),
 tie('switch','subject','先后操作不同角色','(?:先用|先操控|先控制|先扮演|先操作|先让|先选)'+w(4)+action+w(8)+'[，,](?:接着|再|随后|然后)换(?:上|到|成|作|用|由)?'+w(4)+action+w(6)),
 tie('split','lanes','不同成员分守或推进各路','(?:分守|分赴|分路|分开走|分别守住|各守|分头走|走不同|走各自的|各自走|分成[几二两三四]路)'+w(5)+zone,pair),
 tie('split','distinct','两边各做不同的动作','(?:一人|一方|一个人|一位玩家|一名玩家|一个角色|每人)'+w(3)+action+w(7)+'[，,、]'+w(4)+'(?:另一|一人|一方|下一位|下一个|别人)'+w(4)+action+w(6)),
 tie('split','assign','决定由哪个人负责具体任务','(?:商量|安排|决定|约定|选择|挑选|指派|考虑|分配|计划)'+s(12)+'谁(?:来|去|负责|在何时|要|能)?(?:负责|操作|支援|承担|救助|治疗|搬运|运送|看守|护送|接应|制作|牵制|看管|驾驶|引开|掩护|接棒|采集|探索)'+w(6),pair),
 tie('split','assign-pair','让不同角色做不同工作','(?:指派|派出|派|让|安排|要求|命令)'+w(5)+person+w(2)+action+w(6)+'[，、,](?:再|同时|接着|另)?(?:安排|让|派|去|并)?'+w(4)+action+w(5)),
 tie('assist','depend','利用同伴的能力解决难题',relation+w(3)+crew+'的?'+w(9)+tool+w(6)+goal+w(7)),
 tie('assist','depend-after','让另一位完成接续操作','(?:让|指派|叫来|派|请|召唤|呼叫|邀请|引导|指挥|安排|命令|使)'+w(8)+crew+'(?:帮忙|帮助|负责|主动|来|先|去|再|配合)?'+goal+w(8)),
 tie('assist','connect','把不同队员的动作衔接起来',crew+'(?:的|之间|交接时|一起|相互|搭配|分别)?'+w(10)+link+w(9),tool+'|'+link+w(3)+'(?:奥义|特技|效果|打击|组合|配合|生效|连击|进攻|技能|动作|合击|招式|技|追击)'),
 tie('assist','timing','衔接队员动作',relation+w(6)+crew+'的?'+w(6)+tool+'(?:接续|配合|合作|衔接|使用|行动|累积|组合|接连|[，,]再|[，,]让)?'+w(7)+link+w(5)),
 tie('assist','timed-help','按时机发起配合','(?:借|找准|接住|抓住|看准|换到|轮到|碰到|遇到|打出|看好|预判|抓准|把|触碰|接近|安排)'+s(16)+'(?:连携|合击|联手|连锁|合体|接连触发|协作技|连击|联动|合力)'+w(6),crew),
 tie('assist','link','轮换之后接续动作','(?:交接|交替|轮流|轮番|替换|轮换)'+w(5)+'(?:接续|接力|连携|合体|联动|接上)'+w(5),pair),
 tie('assist','handover','通过交接接续另一人的动作','(?:交给|传给|递给)(?:下一位|下一个人|别人|对方)'+w(2)+action+w(4),'(?:每人|轮流|交替|一人|两人|三人)'+w(4)+action),
 tie('assist','cross','双方配合越过障碍','(?:帮|让|带|协助|借|拉|扶|托|推|带领)(?:彼此|对方|同伴|伙伴|队友|对面的人|另一人|你)'+w(3)+'(?:通过|翻过|越过|跳上|上去|爬上|跨过|爬过|到达|躲过|脱困|绕过|穿过)'+w(7),pair+'|同行|合作'),
 tie('assist','protect','帮助另一位完成行动','(?:守护|护送|帮助|协助|引导|指引|带领|托住|保护|照亮)(?:她|他|它|同伴|伙伴|队友)'+w(2)+'(?:完成|跨过|通过|登上|爬上|躲过|越过|打开|抵达|走过|爬过|绕过|穿过)'+w(8),'(?:伙伴|同伴|队友|搭档|动物|巨兽|旅行者|旅人|兽|小孩|弟弟|妹妹|朋友|少年|玩家)'),
 tie('assist','rescue','救助暂时失去行动能力的队友','(?:救起|扶起|拉起|救援|营救|拉回|救回|拉住|扶住|救助|救下|抬起)'+w(6)+crew),
 tie('assist','together','两人共同移动物体','(?:各抬|合力搬|合力抬|一起抬|一起扛|合作搬|合力推|一起推|合力拉|一同扛|共同搬|各拉|一起举|共同移动|各抓住|一起托|一起搬|配合'+crew+'推)'+w(10),pair),
 tie('assist','route-help','分路后互相支援','(?:分路|分别|各自|分守)'+s(18)+'(?:帮助|支援|接应|救援|掩护)'+crew),
 tie('pass','offer','将物品交给另一位成员','(?:把|将)'+w(9)+'(?:指环|挂件|戒指|钥匙|物品|物资|食物|药品|物件|工具|道具|箱子|礼物|装备|宝物|材料|资源|卡牌|战利品|包裹|收获|内容物|食材|补给品|水壶|药剂|球|零件|配件|碎片|能量|货物)(?:交给|递给|分给|送给|传给|让给|交到|带给|留给|转交给)'+w(5)+crew),
 tie('pass','exchange','通过共用位置交换物品','(?:共享|共用|公共|共通)'+resource+w(12)+'(?:交换|传递|转交|转移|互换|分配)'+w(6)),
 tie('pool','collective','共用同一处物资或额度','(?:共享|共用|公用|共通)(?:同一|一个|一份|一条|全队的)?'+resource+w(6)+'(?:交换|存取|转交|传递|分配|消耗|取用|花费|使用|兑换|存放)'+w(5),more+'|不同职业|'+crew),
 tie('pool','usage','从同一份资源支付',pair+w(10)+'(?:共同使用|共用|合用|共耗|共享|共花|共同消耗|使用同一|消耗同一|合用同一|共用同一)'+w(6)+resource+'(?:池|槽|值|点|数|栏|条|额度)?')
]


const design={
 switch:['换人操作','换人后再行动','每次只操作一个角色，交替体验不保证能在同一地点换人。','轮流扮演无法证明能在任意时机保留现场并切换。'],
 split:['分开行动','两边分头做事','如果改成轮流操作，就少了同时赶时间的压力。','分工与同时控制两个人要分开确认。'],
 assist:['相互帮助','先帮另一位过关','只保留一步帮助动作，舍去原有的配合招式。','协助不证明双方能独立操作。'],
 pass:['递交物品','把东西交给同伴','若改为交出物品，自己会暂时不能使用。','转交不意味着可共用全部库存。'],
 pool:['共用资源','一起用同一份余量','一方花得多，另一方能用的就少。','尚未确认资源上限、消耗或返还规则。']
}
const mask=/《[^》\n]*》?|【[^】\n]*】?|“[^”\n]*”?|「[^」\n]*」?|『[^』\n]*』?|"[^"\n]*"?/gu
const veto=/无法|不能|不可|从不|不能够|无需|无须|没有|未(?:能|必|支持|推出|提供|实现|开放|加入)|(?:不|没)(?:支持|用|能|给|要|会|曾|提供|允许|含|包含|得|再|可|必|设|需|让|是|行|存在|必|切换|交给|交换|交接|共享|共用|分工|分头|换人|交换|扮演)|禁止|尚未|去掉|移除|取消|去除|放弃|失去|未设|别(?:让|把|换|接|给|帮|分|交|切换)|拒绝|而非|仅仅|只能|仅供|原本|只在|只需观看|或许|将来|未来将|可能|假如|如果|预告|计划(?:以后|推出|支持|引入|后续)|希望能|也许|想要加入|曾经|想象|只有|是否|能否|能不能|据说|即将|传闻|预计|下个版本|后续更新|影片|演出里|屏幕提示|过场|动画中|观赏|观看|旁观|故事里|台词|旁白|录制|宣传|预览|介绍里|商店|演示|愿望|[?？]/
const setup=/出发前|战前|对局前|赛前|选人时|开局前|开战前|比赛前|编队时|开始前|开场前|备战|预设|准备阶段|界面|换装/
const wrong=/^(?:们的|的)?(?:频道|外观|饰品|装扮|装备|服装|时装|职业|皮肤|头像|动作|颜色|面板|待机|设置|状态|技能|战术|站位|表情|模型|配色|造型|视角|姿态|观察|镜头|故事|界面|名字|姓名|画面|阵容|资料|队形|语音|声线|道具|场景|外形|表演|路线|难度|武器|战场|剧情|照片|职业|信息|属性|模式|招式|档案|语言|配音)/
const rival=/敌方|互为对手|敌对阵营|相互竞争|敌对关系|分属两个阵营|相互对抗|对立阵营|各自为战|互相攻击|一对一|争夺唯一|扮演对手/
const ref=(summary,at,size)=>({field:'summary',at,size,text:summary.slice(at,at+size)})
function allowed(kind,part,tail,sentence){
  if(veto.test(sentence)||part.includes('  '))return false
  if(kind==='switch')return !setup.test(sentence)&&!wrong.test(tail)&&!/界面|视角|镜头|手牌|姿态|故事之间|造型|换装|改变服饰|身份之间|不同队伍|指挥画面|纸牌|阵营之间|战役之间|服装|阵型|攻守双方|道具|队列|回合之间/.test(part)
  if(rival.test(sentence))return false
  if(kind==='pool')return !/共享进度|共享目标|等级|位置数据|成就|路线图|图鉴|解锁进度|个人独享|各自|独立|界面|共享故事|通行证|上限|存档|共享画面|资源采集点|资源点|进度|记录|活动中/.test(part+tail.slice(0,5))
  if(kind==='pass')return !/传递信息|分配工作|分配任务|交换位置|交给对手|交给敌人|分给对手/.test(part)
  if(kind==='split')return !/分工(?:合作|协作|通过|挑战|完成|参加|体验|闯关|行动|参与)|扮演(?:对手|双方|攻守)/.test(part)
  return !/剧情|过场|轮流对抗|任务列表|队友的故事|敌人之间|志愿|场面|换装|收集队友|位置的线索|交换信息/.test(part)
}
function extend(raw,first){
 const extra=new Map()
 for(const u of raw.replace(mask,m=>' '.repeat(m.length)).matchAll(/[^。！？!?；;\r\n]+[?？]?/gu)){
   const sentence=u[0]
   if(veto.test(sentence))continue
   for(const signal of first){
     const p=signal.evidence[0]
     if(p.at>=u.index&&p.at<u.index+sentence.length&&allowed(signal.kind,p.text,sentence.slice(p.at-u.index+p.size),sentence)){
       extra.set(signal.kind,signal)
     }
   }
   for(const {kind,name,op,re,anchor} of ties){
     if(extra.has(kind))continue
     const actor=anchor&&sentence.match(anchor)
     if(anchor&&!actor)continue
     for(const m of sentence.matchAll(re)){
       const part=m[0],tail=sentence.slice(m.index+part.length)
       if(!allowed(kind,part,tail,sentence))continue
       if(name==='other'&&/换人|更换|替换/.test(part)&&/阵型|上场顺序|阵容|位置|站位|名单|阵营|入队|出战|首发|报名|编排/.test(sentence))continue
       if(name==='subject'&&/(?:衣服|装备|造型|职业|载具|赛车|卡|套装|风景|场景|造型|道具|关卡|天气|角度|方向|技能|招式|角色外观|姿势|衣装|路线|能力)/.test(part))continue
       if(name==='connect'&&(/能力配合$/.test(part)||!/(?:能力|技能|出手|招式|动作|技艺|效果|连携|合击|接续|发动|行动|招数)/.test(part+tail.slice(0,3))))continue
       if(name==='collective'&&!/(?:共用|共享|公共|共通|公用).{1,7}(?:交换|转交|传递|分配|取用|存取|消耗|花费)/.test(part))continue
       if(name==='depend-after'&&/过关|通过关卡|一起|共同|挑战|收集|加入|出发|参与|完成任务|移动$|行动$|小队|前进$|共同完成/.test(part))continue
       if(name==='assign-pair'&&(!/[、]|[，,](?:再|同时|接着|另)?(?:安排|让|派|分配)/.test(part)||/^(?:让|安排|指派).{0,10}(?:说|讲述|选人|演出|出现|走入|上场|前往|加入|入队|触发剧情)/.test(part)))continue
       if(name==='depend'&&/各自|不同的能力|视角/.test(sentence))continue
       if(name==='subject'&&!new RegExp(person).test(sentence))continue
       if(name==='rotation'&&/自己的|对手|对方|敌对|选择|主角的故事/.test(part))continue
       const moreContext=tail.match(/^[\p{Script=Han}0-9]{0,9}(?=[，,。！？?!；;]|$)/u)?.[0]||''
       const evidence=[ref(raw,u.index+m.index,part.length+moreContext.length)]
       if(actor&&!anchor.test(part))evidence.push(ref(raw,u.index+actor.index,actor[0].length))
       const [label,text,cost,limit]=design[kind]
       extra.set(kind,{kind,label,operation:op,rule:'relation.'+name,origin:'百科简介',evidence,suggestion:{text,cost},limit})
       break
     }
   }
 }
 return [...extra.values()].sort((a,b)=>a.evidence[0].at-b.evidence[0].at)
}
export function teamworkFor(row){
 const source=row?.record??row??{}
 const summary=typeof source.summary==='string'?source.summary:''
 const base=explicit(source)
 if(!summary||summary.length>4096)return base
 const signals=extend(summary,base.signals)
 if(!signals.length){
   const preference=base.signals.length?explicit({...source,summary:''}):base
   if(preference.questions.length){
     preference.questions[0].basis='标签仅提示方向，以下是你的选择，未确认为原作操作。'
     if(/停运|停服|服务结束|联机已结束|关闭服务|停止运营/.test(summary)&&!preference.limits.some(t=>t.includes('服务变动')))preference.limits.unshift('简介提示服务变动，不能据此推断现在仍能联机。')
   }
   return preference
 }
 return {signals,questions:[{kind:'borrow',question:signals.length>1?'最想先保留哪一步？':'想保留这一步吗？',
   basis:'简介写到的动作。以下是单人改编设想。',
   choices:[...signals.map(({kind,suggestion})=>({value:kind,...suggestion})),{value:'skip',text:'都不借，换个方向',cost:'不添加双角色要求。'}]}],
   limits:[...signals.map(a=>a.limit),'仅供讨论，尚未接入试玩。不能据此承诺在线联机、同屏双人或智能队友。']}
}
