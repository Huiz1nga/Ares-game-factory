// Evidence span = [field, UTF-16 offset, length]. Only the catalog tags and
// already verified short and long descriptions enter these rules.
const negative=/并非|没有|不会|无法|不含|无需|不再|不能|并无|未实现|并不|未提供|只在前作|即将|未来更新|预告片|\b(?:not|no longer|never|instead of|without|can't|isn't|won't|unlike|don't|doesn't|other games|planned|coming soon|in future|previous game|trailer|wishlist|soundtrack|prequel|sequel|expansion pack|dlc|add-on|merchandise|inspired by)\b/i
export function reader(inputs){
  const data={}
  for(const [field,text] of Object.entries(inputs)){
    data[field]=[...text.matchAll(/[^.!?。！？;；\n]+/gu)].filter(m=>m[0].length<=500&&!negative.test(m[0]))
  }
  function first(rx,fields){
    for(const field of fields)for(const m of data[field]){
      const v=rx.exec(m[0])
      if(v)return [field,m.index+v.index,v[0].length]
    }
    return null
  }
  const tag=rx=>first(rx,['genre','play'])
  const prose=rx=>first(rx,['summary','brief','body'])
  const any=rx=>first(rx,['summary','brief','genre','play','body'])
  return {tag,prose,any,inputs}
}

// Side conditions are independent of the core grade. They flag what to disclose,
// never a claim that every mode requires multiplayer, real time, etc.
const boundary={
  multi:/多人|双人|玩家对战|本地合作|在线合作|小队协作|团队竞技|联机|(?:^|、)合作(?:、|$)|分屏|同屏|玩家组队|与朋友|和朋友|其他玩家|\b(?:multi[- ]?player|co[- ]?op|cooperative play|split[- ]screen|pvp|play (?:online )?with (?:friends|others)|other players)\b/i,
  realtime:/即时(?:战略|战斗|战术|指挥|制|操作)|实时(?:战略|战术|调度|指挥|战斗|操作|对抗|对战)|同步指挥|\breal[ -]time (?:strategy|battles?|management|tactics|combat|decisions?|command|action|control)|\bRTS\b/i,
  physics:/物理|体感|真实碰撞|重力模拟|抛物线|结构倒塌|关节模拟|\b(?:physics[- ]based|physics simulation|realistic physics|rigid body|ragdoll|vehicle physics|motion controls?)\b/i,
  world:/开放(?:式)?世界|开放地图|无缝世界|大型世界|无缝大地图|自由漫游|\b(?:open[- ]world|seamless world|vast open (?:lands?|environments?)|freely explore (?:the|a) world|free roaming)\b/i
}
export function risks(q){
  return Object.fromEntries(Object.entries(boundary).map(([k,r])=>[k,q.any(r)]).filter(([,v])=>v))
}

// [type, focal action + object, conflicting emphasis, narrower variant if necessary].
// The leading type and a separate prose action are both required. A heading or
// a genre tag alone never qualifies. No evidence for the action means analogy.
const anchors={
  drive:[/竞速|赛车|拉力赛|漂移竞赛|卡丁车/,/过弯|弯道|压弯|车线|漂移|驾驶.*竞速|赛道.*(?:圈速|驾驶|转向|竞争|比赛)|驾驶.*赛道|\b(?:drift(?:ing)?|cornering|hairpin turns?|rac(?:e|ing) (?:on|through|around|against)|take (?:the |on )?(?:turns|corners)|racing lines?)\b/i,/经理|翻新|建设|车队经营|车队管理/],
  jump:[/平台游戏|平台跳跃|平台闯关|[23]D 平台|平台收集|平台冒险|精确跳跃|跑酷/,/起跳|落点|连跳|跳跃|跳过|跳到|踏上平台|\b(?:platforming|leap (?:across|over|from)|jump(?:ing)? (?:between|across|over|from|through|your way)|double[- ]jump|precision jumps?)\b/i,/平台格斗|类银河|平台解谜|动作角色扮演|关卡编辑|生存制作/],
  fly:[/滑翔|飞行|飞翔/,/滑翔|穿环|穿过.*门|调整高度|控制方向.*飞|\b(?:glide|gliding|soar|fly through|navigate through (?:the )?sky)\b/i,/飞行模拟|空战|调度|战棋|驾驶舱/],
  traverse:[/步行模拟|徒步|寻路|步行探索|迷宫探索|旅行探索|徒步探险/,/探路|循迹|寻找出口|远足|找路|步行|徒步|\b(?:find your way|hike|hiking|choose your route|follow (?:a |the )?(?:trail|path)|navigate (?:a |the )?maze)\b/i,/生存恐怖|建造|冒险解谜|动作角色扮演|多人在线/],
  survive:[/逆弹幕|幸存者|清群生存|弹幕射击|躲避生存|追逐逃脱/,/走位|闪避|躲避|躲开|躲过|绕开|避开|逃脱|\b(?:dodge|evade|avoid (?:enemies|the horde|attacks|projectiles)|outrun)\b/i,/经营|指挥|塔防|潜行/],
  circuit:[/连线|光路|接通|管道解谜|线路解谜|旋转拼图/,/接通|旋转|转动|连接线路|\b(?:connect (?:the )?(?:pipes|lines|tiles)|rotat\w* (?:the )?(?:tiles|pieces))\b/i,/自动化|物流/],
  story:[/选择取向|多结局|互动小说|恋爱模拟|分支|自选历险|对话选择|剧情抉择|互动电影|调查推理|选择与后果|关系选择/,/多种结局|多线结局|改变.*结局|做出选择|决定.*命运|选项|影响.*关系|选择.*(?:故事|走向|情节|回应|分支|未来|结局)|\b(?:choices? (?:you make |will |that )?(?:matter|affect|shape|impact|determine|change)|branching (?:stories|story\w*|narrative|paths)|decisions? (?:you make |will )?(?:impact|matter|affect|alter|shape|determine)|multiple endings|choose (?:your|the) (?:path|fate|ending|response))\b/i,/实时战略|大型多人|生存制作|卡牌战斗|社交推理|动作角色扮演|回合制战斗/],
  workshop:[/商店管理|烹饪|生产经营|订单|作坊|餐厅|农场模拟|开店|餐馆|卖货/,/出售|售卖|订单|交货|进货|卖出|上菜|出餐|为.*顾客|\b(?:sell(?:ing)? (?:your|goods|items|products|crops|them)|serve (?:your |hungry )?(?:customers|guests|food)|(?:complete|fulfill|prepare|take|deliver) (?:customer )?orders|serve dishes)\b/i,/生存制作|开放世界|派对|时间管理|合作|物理|社交聚会|模拟驾驶/],
  tactics:[/塔防|战棋|回合制战术|回合战术|六角格|领地扩张|格子移动|布局防守/,/走格|六角格|回合.*移动|放置.*防|布置.*塔|路径.*塔|扩张领地|\b(?:grid[- ]based|hex(?:es|agonal)? (?:map|tiles|grid)|position (?:your )?(?:troops|units)|(?:build|place|upgrade) (?:your |defensive )?towers|expand your territory)\b/i,/即时战略|自走棋|政治模拟|卡牌构筑|大策略/],
  deck:[/牌组构建|卡组构筑|组牌|卡牌战斗|牌库构筑|卡牌构筑|卡牌对战|集换式卡牌|卡组对战/,/选牌|组牌|构筑.*牌|组建.*牌|调整牌组|出牌|打出.*牌|组建.*卡组|构筑.*卡组|构建.*牌组|选择.*卡牌|\b(?:(?:build|craft|create|customi[sz]e|construct|assemble|expand|optimi[sz]e|refine) (?:your |a |the )?(?:\w+ ){0,2}deck|play (?:your |the )?cards|deck[- ]building)\b/i,/扑克|麻将|自走棋/],
  collect:[/整理|配对|收纳|房间布置|空间整理|家居装饰/,/整理|物品归位|分门别类|摆放|配对|\b(?:tidy|organize (?:items|objects|your|a)|matching pairs|sort (?:the |your )?(?:items|objects)|arrange (?:items|furniture))\b/i,/清洁|清洗|清理污渍|商店管理/],
  duel:[/闪避|格挡|弹反|反击|格斗|对招|招架/,/看准.*(?:躲闪|闪避)|格挡.*反|弹反|招架|预判.*回击|\b(?:parry|parrying|perfect dodge|counterattack|counter[- ]attack|dodge and counter)\b/i,/大型多人|回合制|自动战斗|卡牌|战术/],
  pulse:[/节奏|音乐游戏|音游|节拍/,/节拍|按拍|音符|判定线|\b(?:to the beat|in time with|match the rhythm|hit (?:the )?notes?|in sync with (?:the )?music)\b/i,/制作软件|动作角色扮演|舞蹈模拟/],
  stealth:[/潜行|潜入|躲藏|躲避视线/,/绕开|避开|躲藏|藏身|潜入|掩护.*移动|\b(?:avoid detection|stay hidden|sneak (?:past|around|through)|hide from|remain unseen|without being seen)\b/i,/大型多人|生存制作|即时战术/],
  quest:[/小队编组|招募伙伴|小队养成|伙伴搭配|组建队伍/,/招募|搭配队友|组建.*队|\b(?:recruit (?:members|allies|companions)|assemble (?:a|your) (?:party|team))\b/i,/回合|即时战斗|大型多人|自走棋|组队协作/],
  idle:[/放置|挂机|增量|点击器/,/自动生产|升级.*产|扩建|自动积累|自动收益|\b(?:automation|automate|earn (?:while|money)|upgrade (?:your|the) (?:production|factory|buildings|machines)|passive income|automatically (?:produce|generate|collect))\b/i,/桌面伴侣|农场模拟|地图编辑/],
  sport:[/推杆|点球|网球|高尔夫/,/推杆|入洞|球拍|球场.*回击|\b(?:putting|putt|hit the ball|swing|serve and volley)\b/i,/经营|管理|经理/],
  merge:[/三消|合并消除|连线消除|合成消除|合并益智/,/三消|合并相同|消除|交换.*色|\b(?:match[- ]3|match three|merge (?:items|two|identical)|chain reactions?)\b/i,/团队角色扮演|自走棋/],
  settle:[/城市营造|城镇建设|城市建造|城市建设|城市规划|小镇经营|城镇构建/,/建.*(?:城镇|居民|城区|城市)|居民.*需求|布局|\b(?:(?:build|manage|create|plan|grow) (?:your |a |the )?(?:own )?(?:cities|city|town|village)|your citizens|urban planning)\b/i,/即时战略|大策略|生存制作|交通运输/],
  logic:[/推箱|滑动解谜|冰面解谜|踩踏板/,/推箱|推动.*箱|踏板|滑行.*落点|\b(?:push(?:ing)? (?:the |a )?(?:boxes|blocks|crates)|sokoban|pressure plates)\b/i,/编程|规则改写/],
  aim:[/找物|隐藏物体|摄影|观鸟|拍照|搜寻目标/,/取景|拍照|摄影|隐藏物体|搜寻.*物品|\b(?:photograph|take (?:a )?(?:photo|picture)s?|find (?:the |all )?hidden objects|hidden object game)\b/i,/动作角色扮演|竞技|射击/]
}
const local={
  drive:/驾驶|开车|赛车|竞速|漂移|卡丁|拉力赛|车辆竞速/,jump:/平台|跳跃|横版|跑酷|起跳|攀爬|翻越|跳台|跳过/,
  fly:/滑翔|飞行|空战|飞翔|飞越/,traverse:/探路|探索|寻路|找路|步行|徒步|迷宫|开放世界|旅行|远足|寻踪/,
  survive:/生存|闪避|走位|逃脱|躲避|弹幕|追逐|避开|突围|躲藏/,circuit:/转动|旋转|连线|空间解谜|连接|机关/,
  story:/选择|分支|对话|决策|推理|互动小说|多结局|线索|调查|关系|恋爱|自选历险|视觉小说/,
  workshop:/制造|生存制作|生产|制作|采集|商店|卖货|经营|烹饪|种植|资源管理|农场|订单|贸易|加工/,
  tactics:/战术|战棋|回合|策略|布阵|塔防|防守|占点|基地防御|战略|自走棋|部署|布局|拦截/,
  deck:/牌组|卡牌|牌库|组牌|构筑卡组|出牌|套牌|扑克牌/,collect:/整理|收纳|布置|摆放|家具|配对|装扮|装饰|归位/,
  duel:/战斗|格斗|动作|砍杀|对抗|反击|躲闪|闪避|切磋|连击|格挡|招架|打斗|武术/,
  pulse:/音游|音乐节奏|节拍|节奏游戏|音符|音乐游戏|拍点/,stealth:/潜入|潜行|藏身|躲藏|隐蔽|绕行|躲避视线/,
  quest:/冒险小队|组队|编队|伙伴|团队角色扮演|队友|成长|委托|职业|宠物|收集角色|角色收集|小队|养成/,
  idle:/放置|自动生产|挂机|增量|点击器|自动化/,sport:/球场|足球|网球|高尔夫|球类|射门|推杆/,
  merge:/合并|消除|三消|连线|消消乐/,settle:/建设|建造|布局|建房|城市营造|建成|规划|殖民|基地|建筑|布置/,
  logic:/机关|解谜|推箱|开关|踏板|路径|推理|谜题|滑行|解密/,aim:/射击|取景|瞄准|摄影|跟踪|拍照|目标|射门|追踪|瞄准|找物|隐藏物体/
}
function variant(v,q){
  const {engine:e,pattern:p}=v
  if(e==='tactics')return q.tag(p==='pulse'?/塔防|布局防守/:p==='switch'?/战棋|战术|六角格|格子移动/:/领地扩张/)
  if(e==='quest')return p==='switch'
  if(e==='sport')return q.tag(p==='sweep'?/点球/:p==='switch'?/网球/:/高尔夫|推杆/)
  if(e==='story')return p==='sweep'||(p==='switch'?q.tag(/推理|线索|调查/):q.any(/物资|资源|交易|resource management/i))
  if(e==='aim')return p==='switch'?q.tag(/找物|隐藏物体|摄影|拍照/):q.tag(/摄影|拍照|观鸟/)
  if(e==='logic')return q.tag(p==='sweep'?/推箱/:p==='switch'?/踏板/:/冰面|滑动/)
  if(e==='collect')return q.tag(p==='sweep'?/布置|整理|装饰/:p==='switch'?/收纳|整理/:/配对/)
  if(e==='merge')return q.tag(p==='sweep'?/三消/:p==='switch'?/合并|合成/:/连线/)
  if(e==='settle')return p==='sweep'||q.any(p==='switch'?/供能|供电|生产线|power grid/i:/街区|景观|道路|garden|roads/i)
  return true
}
export function classify(q,v){
  if(!v)return {grade:'empty',why:'no-offer',evidence:[]}
  const [type,act,avoid]=anchors[v.engine]
  const primary=q.tag(type),action=q.prose(act),competing=q.tag(avoid)
  const hint=q.any(local[v.engine])
  const early=primary&&(primary[0]==='genre'||q.inputs.play.slice(0,primary[1]).split('、').length<=2)
  const prominent=early||action?.[0]==='brief'||action?.[0]==='summary'
  const evidence=[primary,action,competing,hint].filter(Boolean)
  if(v.decision!=='pass')return {grade:'analogy',why:'prompt',evidence}
  if(primary&&action&&prominent&&!competing&&variant(v,q))return {grade:'core',why:'loop',evidence:[primary,action]}
  if(primary||action||hint)return {grade:'part',why:competing?'competing':primary&&action?(prominent?'variant':'not-leading'):primary?'missing-detail':'fragment',evidence}
  return {grade:'analogy',why:'unsupported',evidence}
}
