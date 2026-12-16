// Evidence, not runtime selection. No id/title lookup, catalogue import, or template assignment.
const plans = {
  switch: ['换人操作','换人后再行动','一次只控制一人，原作的自由切换时机未必保留。'],
  split: ['分开行动','两边分头做事','若改成轮流操作，就不能让两人同时抢时间。'],
  assist: ['相互帮助','先帮另一位过关','只保留一个帮助动作，舍去原有的配合招式。'],
  pass: ['递交物品','把东西交给同伴','交出后自己暂时不能用，须另想交接时机。'],
  pool: ['共用资源','一起用同一份余量','一方多用一些，另一方可用的就会变少。']
}
const group = '(?:队友|队员|同伴|搭档|伙伴|同学|同事|队长|队内成员|队中成员|队里的成员|另一(?:个|位|名)?(?:玩家|角色|人|主角|成员)|队伍成员|队里的人|队中其他人)'
const actor = '(?:角色|主角|人物|伙伴|同伴|搭档|队员|队友|英雄|成员|兄弟|姐妹|姐弟|兄妹|球员|车手|选手|机器人|冒险者|旅行者|骑士|战士|快递员|驾驶员|运动员|调查员|玩家角色)'
const pair = '(?:两(?:人|个人|位|名)|二人|一对|双方角色|多名|有两位|双人|队友|同伴|[三四五六]人|全队|队伍|小队|伙伴|搭档|船员|队员|主角们|成员们|求生者|幸存者|众人|朋友|好友|工人们|兄弟|姐妹)'
const resource = '(?:行动点|战技点|技能点|行动力|行动次数|体力|氧气|时间额度|能量|生命|血量|耐力|补给|粮食|材料|资源|资金|金钱|金币|库存|背包|道具栏|工具箱|仓库|电量|水源|燃料|卡池|牌堆|预算|食物|药品|道具|物资|装备栏|工具栏|生命值)'
const item = '(?:道具|物资|工具|材料|食物|包裹|钥匙|火把|物品|装备|药水|补给|零件|球|接力棒|货物|符文|点数|水壶|卡牌|燃料|木材|积木|箱子|资源|能量|金币|令牌|器具|宝石|元件|砖块|地图|手电|绳子|食材|水晶|杯子|果实|原料|砖|种子|电池|信件|接力赛棒)'
const task = '(?:操作|操纵|指挥|控制|操控|接管|掌舵|开|驾驶|拉|推|用|守|踩|把|搬|带|修|接|追|走|跳|爬|跳过|扔|取|照|让|掩护|解|切|做|探索|破解|破译|救|找|寻|拿|捡|制作|布置|向|去|奔|移动|站|跑|问|询问|调查|抬|管|负责|完成|赶|按|查看|采|搜|收|送|投|安排|清|解锁|转向|转动|拖|放|照顾|攀|通过|建|铺|看|打|上|下|巡|烹调|跟|打开|联|煮|划|支援|配合|划船|绕|攒|垫|照料|对付|穿|挡|照应|挑战|保护|前往|分别|攻|避|开拓|探|学习|点亮|运送|前进|扮演|出发|摆|进入)'
const gap = '[^，,。;；!！?？：:\\n]'
const rule = (kind, name, op, pattern, requires) =>
  ({kind,name,op,re:new RegExp(pattern,'gu'),requires:requires&&new RegExp(requires,'u')})
const short = gap+'{0,7}?'
const toAlly = '(?:落后(?:的)?|空位(?:的)?|受伤(?:的)?|前方(?:的)?|其他|身边(?:的)?|身旁(?:的)?|走在前面(?:的)?|需要它的|附近(?:的)?|指定(?:的)?|另一(?:位|名|个)|一(?:位|名|个))?'+group
const many = '(?:不同的?|各个|另一个|其他|两位|两名|两个|三位|多位|多名|所有|另一位|两种|几名|几位|多种|三名|各位|两|三|另一名)?'
const switches = '(?:切换(?:到|成|为)?(?:[视场画队]\\p{Script=Han}{0,3}中的)?|换成|换上|换到|换个|换一(?:个|位|名)|切(?:到|为|成)|换回|轮换)'
const roles = [
  rule('switch','between','在不同角色间切换',many+actor+'(?:和|与|或|、)(?:另一(?:位|名|个)?)?'+actor+'(?:两者)?(?:之)?间(?:来回|反复|随时|自由|进行|快速)?切换'),
  rule('switch','between-many','在不同角色间切换',many+actor+'(?:之)?间(?:来回|反复|随时|自由|进行|快速)?切换'),
  rule('switch','change','换到另一名角色操作',switches+many+'(?:[\\p{Script=Han}]{1,5}的)?'+actor+'(?:身上)?'),
  rule('switch','numbered','切换操控的角色',switches+'[两三多几][名位个]'+gap+'{1,3}角色'),
  rule('switch','kin','在亲属角色间切换','切换[\\p{Script=Han}]{1,4}(?:姐弟|兄弟|姐妹|兄妹)'),
  rule('switch','sub','途中换人应对','(?:随时|即时|实时|中途|途中|场上|比赛中|局势改变时|对局中|场内|关键时刻|时机|轮流|交替|手动|临时)(?:可以|可|能|也能|还能|主动|进行)?(?:换人|切人)(?:应对|上场|接替|接力|继续|配合)?'),
  rule('switch','alternate','轮流扮演不同角色','(?:轮流|轮番|交替|交错)(?:操控|扮演|控制|使用|操作|体验|操纵|指挥)'+many+'(?:各有[\\p{Script=Han}]{1,4}的)?'+actor),
  rule('switch','hand','让不同角色轮换行动',many+actor+'(?:轮换上场|轮流上场|轮流出手|交替出手|轮流操作|交替行动|轮番上阵|轮流操控|接力行动|交替上场|轮换出手|轮流登场)'),
  rule('split','divide','分头完成任务','(?:分头去|分开去|分工去|分头负责|分头|分工|分开负责|各自负责|分别负责)(?!(?:通过|完成|挑战|进入|参加|进行|参与|体验)(?:合作|多人|双人|挑战|关卡|目标|通关|游戏|任务))'+task+gap+'{0,14}',pair+'|你们|[两三四多][位名][\\p{Script=Han}]{1,4}|队伍|队友|队员|(?:切菜|烹调).{0,10}上菜'),
  rule('split','roles','分别操作或调查','分别(?:操控|控制|操作|操纵|扮演|看守|调查|询问|追踪|管理|驾驶|带领|指挥|把守|照管|掌管|驾驶|探索)'+gap+'{1,22}',pair+'|你们|各自|(?:与|和|跟)'+gap+'{1,15}?(?=分别)'),
  rule('split','pair','两人承担不同操作','(?:一人|一个人|一位玩家|一名玩家|一个角色|一名角色|你来)'+task+gap+'{0,13}[，、,；;]?'+
    '(?:另一(?:个|名|位)?(?:玩家|角色|人)?|一个人|一人|一位玩家|一名玩家|我来)'+task+gap+'{0,11}'),
  rule('split','stations','两边分开操作','(?:'+group+'|你)'+gap+'{0,11}(?:时|负责'+gap+'{1,7})[，,](?:而|由)?(?:你|他|她|我|'+group+')(?:再|则|去|负责|需要|得|要|来|可以|必须)?'+task+gap+'{1,12}',pair),
  rule('split','lane','分路行动再集合','分路'+gap+'{0,12}[，,](?:再|随后|及时|最终)?(?:集合|汇合|会合|集结|合流|支援)',pair+'|[两三四五]队|英雄|队伍'),
  rule('split','dispatch','把任务分派给多人','(?:多|[两三四五六几])[位名个]队员.{0,18}(?:分派|分配|指派)任务'),
  rule('split','dual','从不同方向同时操作','同时(?:指挥|控制|操纵|操控)'+gap+'{1,8}(?:和|与|、)'+gap+'{1,9}[，,]从(?:两个|不同)方向'+gap+'{1,10}'),
  rule('assist','support','呼叫同伴帮忙','(?:呼叫|让|叫|请|请求|指挥|召唤|派|命令|安排)'+short+group+'(?:来|立即|去|帮忙|一起|出手)?(?:帮忙|打断|支援|解围|搭桥|搭梯|寻找|挡住|掩护|开门|打开|拉起|侦察|调查|接应|解救|传送|引开|托起|协助|牵制|守住|接住)'+gap+'{0,8}'),
  rule('assist','lift','救助或掩护队友','(?:救起|扶起|复活|救活|拉起|营救|治疗|照料|掩护|接住|托起|拉住|护住|救回|抬起|接应|援救|搀扶|抬走|抱起|抱住|帮助|帮)(?:倒下的|倒地的|受伤的|落水的|跌落的|被困的|落后的|受困的|身边的)?'+group+'(?:恢复行动|脱困|翻过|越过|通过|上去|挡住|爬上|开门|跳过|恢复体力|开启|抵达|返回)?'),
  rule('assist','bridge','为对方打开通路',group+'(?:会|可以|能|先|负责)?(?:给|为|帮|替)(?:你|我|另一人|'+group+')(?:搭桥|搭梯|开门|打开|垫脚|引路|引开|照亮|把守|挡住|清除|拉住|压住|开路|托起|开闸|铺路)'+gap+'{0,6}'),
  rule('assist','aid','用同伴的操作继续','(?:借助?|沿着|顺着|贴着|踩着|利用)(?:他|她|'+group+')(?:留下|打开|铺好|放置|垫起|托起|搭好|搭起|搭建|创造|造出|搭出|开启|架好|放下)的'+gap+'{1,12}',pair+'|(?:与|和|跟)[\\p{Script=Han}]{1,5}?(?=一起|穿过|同行|结伴|两人)'),
  rule('assist','path','改变通路让同伴通过','(?:改变|搭建|搭起|打开|移开|搬走|垫高|抬起|清除|铺设|拉动|按住|踩住|压住|拉住|托住)'+gap+'{1,9}[，,]?(?:再|好|来|为的就|从而)?(?:让|帮|使)(?:队伍|'+group+')(?:可以|顺利|得以|能|继续)?(?:前进|穿过|通过|过去|通行|登上|爬上|跳过|越过|走过|抵达|到达)'),
  rule('assist','joint','一起搬动同一物件','(?:一起|一同|共同|合力|协力|联手|合作|协作)(?:扛起|抬起|抬着|搬起|搬运|推开|挪动|举起|移动|托起|扛着|拖动|拉开|扛|抬|搬|推|拉)'+gap+'{1,12}',pair+'|[两多三四]名|你们'),
  rule('assist','sides','两边衔接动作','(?:两个方向|不同方向)(?:共同|同时|先后)?(?:进行|发起|展开|打出)(?:配合|合击|协作)','同时(?:控制|操控|指挥|操作)'+gap+'{1,13}'),
  rule('assist','divert','一方牵制，另一方行动','(?:一边|一人|一方|一个人)(?:拖住|引开|牵制|吸引|掩护|拖延)'+gap+'{1,9}?[、，,](?:另一边|一边|另一人|另一方|另一个人)'+task+gap+'{1,10}',pair),
  rule('assist','combination','配合使用连携动作',group+'(?:互相)?配合[，,]?'+gap+'{0,11}(?:释放|发动|使出|完成|打出)(?:连携|合体|协同|联合|组合)(?:招式|技能|攻击|动作|奥义|技)'),
  rule('assist','combo','配合施展联动动作','(?:一起|联手|合力|共同|配合|连携|联动|协同|三人|双人)(?:释放|施展|发动|完成|触发|使用|接续|发起|练习|使出|打出)?(?:联动动作|联手招式|联动|追击|连招|连携奥义|合体技|组合技|进攻|技能|招式|合招|攻击|合击|配合)',pair+'|搭档|接续|伙伴|不同方向|两个方向|队伍'),
  rule('assist','follow','和队友接续动作','(?:配合|和|与|跟)'+short+group+'(?:一起|练习|同时|先后|依次)?(?:联手招式|接续|衔接|连续使出|连携|配合施展|配合释放|配合.{0,8}释放连携)'+gap+'{0,9}'),
  rule('assist','fusion','让两名伙伴合体','(?:两名|两个|两位|不同|两个不同的|两只)'+actor+'(?:合为一体|组合成|合体)'),
  rule('assist','marker','用标记告知同伴','(?:通过|用|借助)标记(?:分享|告知|传递|标出)'+gap+'{1,7}',group),
  rule('pass','give','把物件交给队友','(?:把|将|再把|还可把)?'+short+item+'(?:再|接着)?(?:递给|传给|交给|转交给|送给|让给|留给|抛给|转给|分给|传到|交到|传递给)'+toAlly),
  rule('pass','receive','在队友之间转交物品','(?:(?:把|将)'+gap+'{1,7}(?:器|物|箱|石|币|书|药|卷|棒|瓶|卡|灯|绳|票|包|板)(?:交给|转交给|传给|递给)'+toAlly+'|(?:给|向|为)'+toAlly+'(?:递上|送去|转交|传递|递出|分配|送上|递送|传送|递交)'+short+item+'|(?:互相|相互)(?:传递|递送|转交)'+short+item+')',pair+'|队|另[一名个位]'),
  rule('pool','bank','多人共用同一份余量',pair+gap+'{0,10}?(?:共用|共享|共耗|一起消耗|共同使用|共同消耗|共花)(?:同一|一|有限的|同一个|[零一二三四五六七八九十百多两\\d]+)?(?:套|份|条|个|笔|组|格|根|池|次)?(?:有限的|剩下的)?'+resource+'(?:槽|池|点|值|条|数|额度|上限|储量)?'),
  rule('pool','same','同一份资源供队员使用',resource+'(?:槽|池|点|值|条|数|额度|储量)?(?:由|供|是|在)'+pair+'(?:成员|之间)?(?:共同消耗|共同使用|共用|共享)')
]

// Ignore quotations and names, never manufacture evidence by joining fields or separate sentences.
const quote=/《[^》\n]*》?|「[^」\n]*」?|“[^”\n]*”?|『[^』\n]*』?|【[^】\n]*】?|"[^"\n]*"?/g
const disallowed=/不能|无法|不再|没有|未能|未曾|未开放|不存在|不可|无需|无须|不(?:用|必|可|需|会|要|能|许|支持|允许|提供|包含|包括|必|设|涉及|具备|需要|得)|并非|并不|并没|非得|不是|不让|拒绝|缺少|禁止|严禁|避免|取消|从未|不要|未(?:支持|加入|实现|提供)|去掉|移除|停止|关闭|已经下线|不[会去让再]?切换|不[会去让再]?交给|不[会去让再]?换人|不[会去让再]?分头|不[会去让再]?共享|不[会去让再]?共用|不[会去让再]?递给|失去|并没有|无[双多人]|别(?:让|换|切|给|把|再|分|交)|禁止|删去|而非|不含|不得|未必/
const doubtful=/如果|要是|假如|计划(?:在|推出|以后|未来|后续|支持|让|引入)|也许|或许|能否|能不能|是否|尚未|可能会|期待|据说|有望|希望(?:能|可|可以)|预告|公告|传言|将来|明年|下个版本|今后|敬请|即将|预计|路线图|开发中|原本打算|曾经|本来打算|未来将|设想|拟加入|想象|仅限|只是|只负责|仅作为|仅供|宣传|动画中|故事里|短片|影片|电影|过场|观看|演示|旁白|对白|台词|旁观|预览|剪辑|片中|录制|改成|而已|仅是|不存在|只在|[?？]/
const setup=/开(?:局|始)前|开场时|出发前|战前|赛前|关卡前|入场前|编队时|准备阶段|阵容界面|备战|选人阶段|大厅中|编成时|切换外观|换装界面|选择界面|自定义|更衣室|拍照时|对局前/
const appearance=/^(?:的|们的)?(?:画面|装备|皮肤|头像|头像框|外形|外观|服装|发型|装扮|造型|服饰|动作|待机|职业|性别|昵称|名称|声线|语音|技能|特效|装束|照片|身份|姿态|姿势|难度|贴图|背景|菜单|道具|状态|战术|阵容|队形|立绘|镜头|视角|频道|观察|观看|显示|面板|卡片|线路|属性|档案|名字|介绍|说话方式|卡牌|模式|顺序|站位|武器|战场|故事|剧情|故事线|章节|语言|表情|资料|模型|配音|参数|提示|招式|路线|主题|描述|文本|配色|图标)/
const opponent=/(?:扮演|分属|加入|选择|分为|分在)(?:两个|不同的)?(?:敌对|对立|相反)|敌方|反方|对阵|相互对抗|攻守双方|互相攻击|击败对方|争夺唯一|敌人之间|互为对手|彼此竞争|你追我赶|一对一|相互争夺|你死我活/
const signalsOf = raw => {
  const found=new Map()
  const summary=raw.replace(quote,str=>' '.repeat(str.length))
  for(const unit of summary.matchAll(/[^。！？!?；;\r\n]+[?？]?/gu)){
    const sentence=unit[0]
    if(disallowed.test(sentence)||doubtful.test(sentence))continue
    for(const r of roles){
      if(found.has(r.kind)||r.requires&&!r.requires.test(sentence))continue
      if(r.kind==='switch'&&setup.test(sentence)||r.kind!=='switch'&&opponent.test(sentence))continue
      for(const m of sentence.matchAll(r.re)){
        const part=m[0],tail=sentence.slice(m.index+part.length)
        if(!part.trim()||part.includes('  ')||/^[的]|的$/.test(part))continue
        if(r.kind==='switch'&&(appearance.test(tail)||/故事|视角|视野间|界面|叙事|战役|镜头/.test(part)))continue
        if(r.kind==='pool'&&/采集点|进度|记录|成就|目标|显示|外观|位置|通行证|图鉴|信息|数据|记录|列表|上限相同|上限一致|独立|各有/.test(tail.slice(0,7)))continue
        if(r.kind==='pass'&&/(?:信息|注意|去做|去找|控制|任务|指令|意见|位置|提示|选择权|决定权|使命|线索|指挥权|姓名|消息|传言|责任|指挥|带领|安排|让|工作|机会|命令|最后一下|管理权|顺序|希望)(?:交给|传给|递给)|(?:^|给)(?:敌人|对手)/.test(part))continue
        if(r.name==='lift'&&/^帮(?:助)?/.test(part)&&!/(?:恢复行动|脱困|翻过|越过|通过|上去|挡住|爬上|开门|跳过|恢复体力|开启|抵达|返回)/.test(part))continue
        if(r.kind==='assist'&&/敌方|对手|对方|敌人/.test(sentence.slice(Math.max(0,m.index-5),m.index)))continue
        const at=unit.index+m.index
        const quoteText=raw.slice(at,at+part.length)
        const [label,adaptation,cost]=plans[r.kind]
        const limit={
          switch:'未确认能自由换人、留在原地或保留前一个人的操作效果。',
          split:'分工不代表可在两人之间换手，也不证明必须同步。',
          assist:'配合不证明另一名角色可操控，也不保证能独立行动。',
          pass:'转交和共用库存含义不同，原文未必说明能否取回。',
          pool:'共用不证明有独立背包或可以直接转交物品。'
        }[r.kind]
        // Include a second trace when the required subject is outside the verb span.
        const evidence=[{field:'summary',at,size:part.length,text:quoteText}]
        const anchor=r.requires&&sentence.match(r.requires)
        if(anchor&&!r.requires.test(part)){
          const pos=unit.index+anchor.index
          evidence.push({field:'summary',at:pos,size:anchor[0].length,text:raw.slice(pos,pos+anchor[0].length)})
        }
        found.set(r.kind,{kind:r.kind,label,operation:r.op,rule:r.name,origin:'百科简介',evidence,
          suggestion:{text:adaptation,cost},limit})
        break
      }
    }
  }
  return [...found.values()].sort((a,b)=>a.evidence[0].at-b.evidence[0].at)
}

const prompts=[
  ['cooperation',/合作|协作|协同|协助|组队|分工|配合|分路|支援|团队导向|搭档|联手|同伴联动|职业配合|救援同伴|队友|接力|协力|同屏辅助|同行伙伴|联动招式|切人协奏|分身协作/,'提到了配合，想让两个人怎么帮忙？',['assist','split','pass']],
  ['switching',/角色切换|切换队员|队员切换|切换同伴|切换伙伴|切人|角色轮换|轮换角色|换人|多角色|双主角|双角色|双线主角/,'想轮流操作，还是让两人各做一件事？',['switch','split']],
  ['sharing',/共用|共享(?:资源|能量|库存|物资)|物资传递|道具传递|资源传递/,'想把东西交给对方，还是一起用？',['pass','pool']],
  ['multi',/多人|双人|联机|同屏|分屏|[2-8两三四五六七八]\s*人(?:本地|同玩|在线)|团队竞技|组队竞技|队伍对抗/,'多人也可能是对抗。想先试什么？',['split','assist','switch']]
]
const tagMatch=row=>{
  const fields=Array.isArray(row.play)?'play':'tags'
  const tags=Array.isArray(row[fields])?row[fields]:[]
  for(const [type,re,question,kinds] of prompts){
    for(const [field,index,text] of [['genre',null,row.genre],...tags.map((x,i)=>[fields,i,x])]){
      if(typeof text!=='string'||text.length>90||disallowed.test(text)||doubtful.test(text)||/合作社|合作伙伴关系|合作公司|共享屏幕|共享剧情|共享进度|无合作|无联机/.test(text))continue
      if(re.test(text))return {type,question,kinds,evidence:[{field,index,at:0,size:text.length,text}]}
    }
  }
  return null
}
const personal=kind=>({value:kind,text:plans[kind][1],cost:plans[kind][2]})
const decline={value:'skip',text:'都不借，换个方向',cost:'不添加双角色要求。'}
/**
 * Accepts an original catalogue record, {record}, or anonymous {summary,genre,play}.
 * If only a forge profile is available, its tags may prompt a preference but
 * generated play strings and suggestions are never accepted as evidence.
 */
export function teamworkFor(row){
  const source=row?.record??row??{}
  const summary=typeof source.summary==='string'?source.summary:''
  const signals=summary&&summary.length<=4096?signalsOf(summary):[]
  const questions=[], limits=[]
  const tag=tagMatch(source)
  if(signals.length){
    questions.push({kind:'borrow',question:signals.length===1?'想保留这一步吗？':'最想先保留哪一步？',
      basis:'简介写到的动作。以下是单人改编设想。',choices:[...signals.map(s=>personal(s.kind)),decline]})
    limits.push(...signals.map(s=>s.limit))
  }else if(tag){
    const {type,question,kinds,evidence}=tag
    questions.push({kind:'preference',topic:type,question,basis:'仅有相关标签，以下由你另选，不能算作原作机制。',
      evidence,choices:[...kinds.map(personal),decline]})
    limits.push('标签无法确认角色之间怎样配合，也不能确定谁负责操作。')
  }
  if(signals.length||questions.length){
    limits.push('这些选项是改编假设，未接入试玩。不会据此承诺在线联机、双人同屏或智能队友。')
    if(/(?:服务|联机|服务器).{0,15}(?:关闭|终止|停止|结束|下线|停运|停服)/.test(summary))limits.push('简介另提到服务变动，不应据此推断原作仍能联机。')
  }
  return {signals,questions,limits}
}
