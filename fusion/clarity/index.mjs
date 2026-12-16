// 只解释当前一题，不排序、不代答，不改变工作台的证据结论。
// 第四参是当前试作的 selection。问题下的按钮只在 branch.choices 中读取。
const worlds = new Set(['ink','dusk','alpine','neon'])
const feels = new Set(['flow','snap','weight'])
const patterns = ['sweep','switch','pulse']
// 只描述试玩中的动作。供无法沿用时概括替代项，不拿这些描述倒推原作。
const moves = {
  drive:['长弯转向','折返过弯','连续急弯'],jump:['连跳摘星','转身跳高','高低跳'],
  fly:['弧线滑翔','变向穿门','加速滑翔'],traverse:['循灯找路','绕开岩台','冲刺补给'],
  survive:['找护盾','躲追兵','躲开追兵'],stealth:['避开灯光','藏入阴影','等灯熄灭'],
  quest:['接委托','配队','练技能'],story:['选帮谁','查线索','换物资'],
  tactics:['争地','走格拦截','守路'],duel:['换台蓄力','转向回弹','择时回弹'],
  deck:['回收能量','调整牌组','出牌连锁'],logic:['推箱','踩踏板','冰面滑行'],
  circuit:['旋转拼块','转动齿轮','移列接线'],merge:['交换三消','合并升级','同色连线'],
  workshop:['加工木料','开店报价','采果交单'],idle:['升级产线','调配动力','连点蓄力'],
  settle:['建小城','连接基地','布置街景'],collect:['搭配摆件','整理物品','物件配对'],
  aim:['跟拍飞鸟','找精灵','依次拍照'],pulse:['按住长音','左右接拍','跟拍轻点'],
  construct:['铺桥发货','拼出花岛','筑堤围池'],expedition:['负重返航','日月配对','趁潮采珠'],
  dispatch:['派艇送件','工位接力','抢先调艇'],deduce:['校时推算','线索互证','追查换乘'],
  sport:['踢球','回网球','推球入洞']
}
const play = new Map(Object.entries(moves).flatMap(([e,labels])=>patterns.map((p,i)=>[e+'.'+p,labels[i]])))
const tempos = {think:'留白',quick:'紧凑',watch:'观察',relaxed:'舒缓',steady:'连贯',strike:'顿挫'}
const looks = {
  pixel:'像素',manga:'漫画网点',mono:'黑白',clean:'平涂',candy:'糖霜色',tech:'冷光',
  deep:'薄雾',mystic:'流萤',gallery:'自然光',paper:'纸纹',anime:'花瓣',ember:'沙尘',
  cosmos:'星轨',field:'林荫',aurora:'极光',ocean:'水光',vintage:'铜色',noir:'夜雨',
  duskfilm:'旧片暖光',pastel:'暖阳光斑'
}
const str=x=>typeof x==='string'?x:''
const own=(obj,k)=>typeof k==='string'&&Object.hasOwn(obj,k)?obj[k]:''
const part=(retains,cost)=>({kind:'partial',retains,cost})
const pref=(retains,cost)=>({kind:'preference',retains,cost})
const gap=(retains,cost)=>({kind:'unsupported',retains,cost})
const invalid=()=>gap('这题没有可核对的选择。','先返回检查参考，或换一款。')
const valueOf=(v,slot)=>slot===0?str(v?.engine)+'.'+str(v?.pattern):slot===1?v?.world:v?.feel
const denied=v=>['veto','reject','blocked'].includes(v?.proof?.decision)||['veto','reject','blocked'].includes(v?.decision)
const manual=v=>v?.mode==='custom'||v?.confidence==='manual'||/^[?@]/.test(str(v?.key))
const weak=/没|不|未|无|非|禁止|拒绝|仅限|只看|演示|待确认|支线|小游戏|代替|观看|旁观|敌方|电脑|系统|自动替|他人代|否决|缺乏|取消|排除|避免/
const safe=s=>typeof s==='string'&&s.length<=32&&!weak.test(s)
const list=x=>Array.isArray(x)?x:[]
const offset=x=>Number.isSafeInteger(x)&&x>=0
function localized(v,row){
  const a=v.archive,s=v.store
  if(!['actions','operation','mechanism'].includes(v.extractor)||!str(v.rule).startsWith(v.extractor+'.'))return false
  const code=v.rule.slice(v.extractor.length+1)
  if(!code||v.extractor==='operation'&&code!==valueOf(v,0))return false
  if(v.origin==='百科动作'&&a&&a.code===code&&offset(a.at)&&offset(a.size)&&a.size){
    if(a.field==='summary')return true
    if(a.field==='play'){
      const tag=list(row.tags)[a.at]
      return safe(tag)&&tag.length>=a.size&&(v.extractor!=='operation'||list(v.cues).includes(tag))
    }
  }
  return Boolean(v.origin==='原作介绍'&&s&&offset(s.appid)&&s.appid>0&&
    /^[\da-f]{64}$/i.test(str(s.digest))&&list(s.evidence).some(p=>p?.code===code&&offset(p.at)&&offset(p.size)&&p.size>0))
}

// 从被选证据中只取一个能在对应规则中看见的动作。这里只做交集，不重新从题材判断玩法。
// 每个词组都应读作“这步的线索”，不是对原作功能、数值或结局的描述。
const overlaps = {
  'quest.switch':[/挑选.*(?:成员|队员|球员)|编排阵容|属性编队|小队编成|招募.*(?:加入阵容|队员)|队伍搭配|选人配队|替换出场队员|组建队伍/,'选人','改为挑旅伴摘星，不保留原队伍分工。'],
  'quest.pulse':[/训练同伴|培养.*伙伴|提升角色能力|通过成长解锁|分配技能点|技能加点|培养队员/,'培养','改练旅伴技能，成长规则另定。'],
  'quest.sweep':[/接取委托|接取任务|接受委托|挑选合约|挑选悬赏|接下委托/,'接委托','委托只做短途采集，内容由本局定。'],
  'tactics.sweep':[/争夺地盘|地图争夺|争夺据点|占领据点|团队占点|区域争夺|据点争夺|区域控制|抢占领地|领地争夺|逐格争夺/,'争地','只做单人占格，不含实时团战。'],
  'tactics.switch':[/逐格移动|走格换位|格子上移动|逐格规划|在棋盘上移动/,'走格','本局改成预判位置再拦截。'],
  'tactics.pulse':[/选点布置防御塔|布置防御塔|选址部署防御|部署防守设施|路边设防/,'设防','改为路旁布灯，不含完整防御系统。'],
  'story.sweep':[/选择影响故事|选择改变人物关系|改变故事结果的选择|抉择影响结局|选择帮助谁/,'抉择','改为分配灯油，人物和后果另定。'],
  'story.switch':[/核对线索|分析证词|比对线索|比对证据|查验线索|对照证词/,'比对','只凭对话判断去向，线索由本局定。'],
  'story.pulse':[/交换物资|用物资交换|交换物品/,'交换','只保留交换取舍，不沿用原剧情。'],
  'workshop.switch':[
    /给商品定价|调整出售价格|商品定价|自主定价|出售定价/,'报价','卖的是蛋糕，成本和顾客预算另定。'],
  'workshop.pulse':[/制作餐食|加工成商品|加工成产品|制作与交付/,'制作','只做果汁订单，不含完整生产流程。'],
  'workshop.sweep':[/采集或加工木材|采木|砍树取材|加工木材|加工木料/,'加工','仅做木料加工，建仓规则另定。'],
  'idle.switch':[/平衡多条生产线|调配生产资源|调配产线|调配动力/,'调配','只调矿炉动力，卖出时机另定。'],
  'idle.sweep':[/升级生产设备|提高生产设施的产量|升级设备与积累收益/,'扩产','只做自动采矿和熔炼，产量另定。'],
  'settle.switch':[/^基地建设$|建设基地|扩建基地|建设供电设施|建设生产设施/,'建基地','本局另加相邻供电，不沿用原设施。'],
  'settle.sweep':[/^城市营造$|建设城镇|城市建造|城市建设|规划住宅|兴建或扩建城镇/,'建城','只用少量设施，人口规则另定。'],
  'settle.pulse':[/搭建房子|布置房屋|建造房屋|街区布局|户外景观/,'布置','只布置一段街景，得分规则另定。'],
  'collect.sweep':[/家具或摆件|布置家具|摆放家具|选择家具位置|摆件搭配/,'摆放','只给家具配摆件，不能自由装修。'],
  'collect.switch':[/整理物品|整理错位|收纳物品|整理摆放物件|整理背包|摆放物件归位/,'整理','只交换物件位置，不沿用原收纳系统。'],
  'duel.switch':[/闪避或招架再反击|招架后反击|闪避后反击/,'反击','改为闪身回铃，不含原技能。'],
  'duel.pulse':[/看准时机招架|招架或反弹|主动格挡或招架|精准招架/,'招架','改为看光圈回铃，时机由本局定。'],
  'stealth.sweep':[/绕开守卫|避开视线|避开侦察|绕过警戒/,'绕行','只绕开移动灯光，不含潜入剧情。'],
  'stealth.switch':[/躲入阴影|在阴影中藏身|藏在阴影/,'隐蔽','改为藏身盖印，只在亮暗格间移动。'],
  'traverse.switch':[/步行绕行|实地障碍间找路|徒步找路|野外寻路|绕开岩石/,'绕行','只走一小段，不提供开放地图。'],
  'survive.switch':[/走位躲避追赶|移动躲避追赶|走位避开追击|走位避开追逐/,'躲避','本局只躲追兵和收集光团。'],
  'deck.switch':[/卡组构筑|构筑牌组|组建自己的牌组|选牌加入|牌组构建|调整牌组/,'组牌','只做选牌与换牌，卡牌效果另定。'],
  'deck.pulse':[/安排出牌次序|安排卡牌组合|出牌顺序/,'牌序','只做连锁，不包含原卡牌效果。'],
  'jump.sweep':[/连续起跳|跳上平台|平台间跳跃/,'跳跃','只保留起跳，平台和目标另定。'],
  'jump.pulse':[/跳过断口|跳过缺口|跳跃躲避|跳过障碍/,'跳跃','只练高低跳，落点由本局定。'],
  'drive.switch':[/过弯方向|转弯过弯|调整转向|折返过弯/,'过弯','车辆自动向前，不含对手排名。'],
  'logic.sweep':[/推箱子|推动箱子|推移物块/,'推箱','只推箱入圈，不保留原关卡。'],
  'logic.switch':[/触发开关改变通路|操作开关打开通路|踩踏板/,'开路','改成踏板和桥，通路由本局定。'],
  'circuit.sweep':[/旋转拼块|旋转线路|旋转接通/,'旋转','只做拼块接光，线路另定。'],
  'merge.sweep':[/^三消$|交换三消|凑齐同类三枚/,'三消','用果子交换消除，盘面另定。'],
  'merge.switch':[/合并同类物品|合并同级|合并相同物品/,'合并','只合并果子，升级规则另定。'],
  'aim.sweep':[/跟拍飞鸟|拍照取景|跟拍移动目标/,'取景','改为拍飞鸟，不沿用原目标。'],
  'pulse.pulse':[/跟着节拍|按音乐节拍|按节奏点按/,'踩拍','只取点按节奏，不含原曲。']
}

function cueFor(row,v){
  const spec=own(overlaps,valueOf(v,0))
  if(!spec||v.key!==valueOf(v,0)||v.mode!=='rule'||!['strong','partial'].includes(v.confidence)||!['pass','confirm'].includes(v.proof?.decision))return null
  const cues=list(v.cues)
  if(!cues.length||cues.some(c=>!safe(c)))return null
  const tags=list(row.tags)
  const proved=v.confidence==='strong'&&localized(v,row)
  const tagged=v.proof.decision==='pass'&&!v.proof.issue&&['玩法标签','类型'].includes(v.origin)&&
    v.rule==='action.'+v.key&&!v.extractor
  if(!proved&&!tagged)return null
  if(!cues.some(c=>spec[0].test(c)&&(proved||tags.includes(c))))return null
  return spec
}


// 一些问题已明确指出动作归属或角色不确定。不能靠一次回答补足。
const conflicts={
  'side-activity':'这可能只是一项支线活动。',
  'check-pilot':'还不清楚玩家能否亲自驾驶。',
  'target-lock':'锁定目标不代表要手动瞄准。',
  'progress-owner':'成长的可能是账号，未必是队员。',
  'choice-object':'还不能确认玩家能决定故事走向。',
  position:'还不能确认玩家能安排站位。'
}
const limits={
  'action-without-counter':'动作类型不足以说明能闪避反击。',
  'exploration-without-path':'探索未必需要徒步找路。',
  'puzzle-without-spatial-move':'有谜题也未必需要挪动物件。',
  'story-without-choice':'有剧情也未必能选分支改结局。',
  'management-without-production':'经营未必需要生产或卖货。',
  'turn-without-board':'策略选择未必需要走格占地。',
  'building-without-arrangement':'还不确定原作是否需要摆放物件。',
  'horror-without-evasion':'生存压力未必来自躲避追兵。',
  'cards-without-hand':'有卡牌也未必能选牌组牌。',
  'group-not-solo':'单人只练取舍，不能联机配合。'
}
const touchLimits={
  'action-without-pause':'动作类型推不出该在哪儿停顿。',
  'exploration-without-observation':'是否要放慢观察，还不能确定。',
  'speed-by-genre':'光看类型无法判断响应快慢。',
  'physics-without-momentum':'按键惯性还没有实测依据。',
  'idle-not-pace':'氛围轻松，操作未必慢。',
  'pause-against-beat':'有节拍也未必需要停顿。'
}
const artLimits={
  'effect-tech':'科技题材未必用冷光。',
  'effect-ocean':'水域题材未必有水光效果。',
  'effect-noir':'夜雨效果还需确认。',
  'silhouette-not-monochrome':'剪影未必是黑白画面。',
  'local-light-not-daylight':'局部有光未必是日光。'
}
function modeText(issue,v){
  if(issue)return (own(artLimits,issue)||'画面效果还需确认。')+'回答只选场景。'
  return v.look||v.grade?'这里只选场景，想留当前效果可跳过。':'场景由你指定。'
}
function explainArt(v,issue){
  const label=own(looks,v.look)
  const layer=v.look?(label||'画面')+'效果':''
  return pref(modeText(issue,v),
    layer||v.grade?'答后不再指定'+[layer,v.grade?'参考取色':''].filter(Boolean).join('和')+'。':'不会带入原作素材或镜头。')
}
function explainFeel(v,issue){
  const t=own(tempos,v.tempo)
  return pref(own(touchLimits,issue)||'原作按键响应未经实测。',
    v.tempo?'答后只设响应，不再指定'+(t?'「'+t+'」':'')+'节奏。':'按你的偏好设置，无法复原输入参数。')
}
function options(values){
  const names=values.map(k=>play.get(k))
  return names.slice(0,-1).join('、')+'或'+names.at(-1)
}
function multiplayer(row,values,issue){
  const source=[row.genre,...list(row.tags)].filter(safe).join(' ')
  if(/社交推理|隐藏身份|身份推理/.test(source)&&values.includes('story.switch'))
    return '缺少真人发言和投票，只能自己推断。'
  if(/团队分路|多人推塔|分路对线|\bMOBA\b/i.test(source)&&values.includes('tactics.sweep'))
    return '单人可练选点，不能组队推塔。'
  if(/多人|组队|团队|双人|小队协作|联机|队友配合|合作游戏/.test(source)||issue==='group-not-solo'){
    if(values.includes('quest.switch'))return '单人能选队员，不能和真人组队。'
    if(values.includes('tactics.pulse'))return '单人能练守路，不能和队友配合。'
    if(values.includes('tactics.sweep'))return '单人能练占地，不能联机配合。'
    if(values.some(k=>k.startsWith('sport.')))return '球类只练个人技巧，不能多人对赛。'
    return '只能练个人判断，不能多人配合。'
  }
  return ''
}
// 只有具体操作在整组规则中均不具备时才指出缺项，换参考也不能解锁这些功能。
function unavailable(cues,values){
  const direct=list(cues).filter(safe).join(' ')
  let missing
  if(/换装|服装搭配|服饰染色|搭配衣服|穿搭/.test(direct))missing='给角色换装'
  else if(/弹珠台|弹球台|弹珠/.test(direct))missing='操作弹珠台'
  else if(/猜词|猜字谜/.test(direct))missing='猜词'
  else if(/绘画创作|自由绘图|画图作答/.test(direct))missing='自由绘画'
  if(missing)return gap('这些选项都不能'+missing+'。','可改玩'+options(values)+'。')
}
function noSource(row,slot,values){
  if(slot===1)return gap('没有可靠画面线索，只能自选场景。','想借具体画风，建议换个参考。')
  if(slot===2)return gap('没有可靠操作线索，只能自选响应。','想借具体手感，建议换个参考。')
  const absent=unavailable([row.genre,...list(row.tags)],values)
  if(absent)return absent
  const solo=multiplayer(row,values)
  if(solo)return gap('缺少依据，可改玩'+options(values)+'。',solo)
  return gap('原选缺操作依据，想借玩法可换参考。','可另选'+options(values)+'。')
}
function explainPlay(row,v,values,buttons){
  const issue=v.proof?.issue
  const conflict=own(conflicts,issue)
  if(conflict)return gap(conflict,'回答只能改编，想保留它可换参考。')
  const current=valueOf(v,0)
  const button=buttons.find(c=>c.value===current)
  const solo=multiplayer(row,values,issue)
  // 若上游明确保留疑问，不能仅靠重合的按钮把争议动作认成事实。
  const disputed=(issue==='story-without-choice'&&current==='story.sweep')||
    (issue==='action-without-counter'&&current.startsWith('duel.'))||
    (issue==='exploration-without-path'&&current.startsWith('traverse.'))||
    (issue==='horror-without-evasion'&&current.startsWith('survive.'))
  const overlap=!disputed&&cueFor(row,v)
  if(overlap){
    if(!button)return gap('有「'+overlap[1]+'」线索，这题没有相同玩法。','想留这一步可跳过，回答会换玩法。')
    // 多人场景只说被明确指出的那一步，不能把其余选项也算成借用。
    const loss=solo&&current==='tactics.sweep'?'改为单人选格占地，不能联机配合。':
      solo&&current==='quest.switch'?'只挑旅伴摘星，不能和真人组队。':overlap[2]
    return part('「'+button.text+'」可借'+overlap[1]+'思路，其余自选。',loss)
  }
  const absent=unavailable(v.cues,values)
  if(absent)return absent
  if(solo)return pref('按偏好改玩'+options(values)+'。',solo)
  const why=own(limits,issue)
  if(why)return pref('按偏好改玩'+options(values)+'。',why)
  if(!button)return pref('当前是'+play.get(current)+'，这题会换玩法。','想继续当前玩法，可跳过这题。')
  return pref('可按偏好选'+options(values)+'。','即使选回当前玩法，也只记录偏好。')
}

/** 供回答前展示。传当前试作的 selection 或 null，绝不自动代选。 */
export function explainQuestion(row,slot,branch,choice){
  if(![0,1,2].includes(slot)||!Array.isArray(row?.available?.[slot]))return invalid()
  const buttons=list(branch?.choices)
  const allowed=[play,worlds,feels][slot]
  const values=buttons.map(b=>b?.value)
  if(values.length<2||values.length>(slot===1?4:3)||new Set(values).size!==values.length||
    !values.every(k=>allowed.has(k))||!buttons.every(b=>safe(b.text)&&/^[\u3400-\u9fff]{2,8}$/.test(b.text)&&
      !/原作|官方|保证|已确认|复刻|还原|必选|推荐|默认|联机|保真|完全|证实|正确|照搬/.test(b.text)))return invalid()
  const candidates=row.available[slot].filter(v=>v&&!manual(v)&&!denied(v)&&allowed.has(valueOf(v,slot)))
  if(denied(choice))return gap('当前参考在这一步有冲突。','回答无法消除冲突，建议换个参考。')
  if(manual(choice)){
    if(!allowed.has(valueOf(choice,slot)))return invalid()
    return pref('当前设置由你指定。','再次回答只改偏好，不增加原作依据。')
  }
  if(!candidates.length)return noSource(row,slot,values)
  if(choice==null)return pref('尚未选定参考特征。','回答只记录偏好，不增加参考依据。')
  const current=candidates.find(v=>str(v.key)&&v.key===choice.key&&v.rule===choice.rule&&
    valueOf(v,slot)===valueOf(choice,slot)&&v.mode===choice.mode&&v.origin===choice.origin&&
    list(v.cues).length===list(choice.cues).length&&list(v.cues).every((c,i)=>c===choice.cues[i])&&
    v.look===choice.look&&v.tempo===choice.tempo&&v.source===choice.source&&
    v.confidence===choice.confidence&&v.proof?.decision===choice.proof?.decision&&v.proof?.issue===choice.proof?.issue)
  if(!current)return gap('当前选择和参考对不上。','先检查选项，或换个参考。')
  if(slot===1)return explainArt(current,current.proof?.issue)
  if(slot===2)return explainFeel(current,current.proof?.issue)
  return explainPlay(row,current,values,buttons)
}

