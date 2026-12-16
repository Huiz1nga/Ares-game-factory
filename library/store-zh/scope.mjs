// Scope is computed on the original string. Offsets always refer to the unchanged UTF-16 source.
// A heading governs its list. An unrelated clause after a contrast has its own predicate.
const split=/[，,、：:]/u
const contrast=/但是|然而|不过|而是|但(?=(?:你|您|玩家|本作|现在|也|可以|可|不|无|仅|仍))|\b(?:but|instead)\b/iu
const player=/(?:你|您|玩家|主角|我方|由我|扮演|化身|担当|作为|亲自)/u
const prohibition=/(?:请勿|切勿|不要(?!轻易|贸然|草率|忘记|忘了|犹豫)|不得(?!不)|无权|不准|未获准|不可用|未开放|不开放|不包括|暂未|不具备|不含|禁止|不能|无法|未支持|不支持|不可执行|不允许|没有权限|不提供|不会|没法|并非|并无|不许|未能|你只负责|无需玩家|系统代劳)/u
const delegated=/^(?:由|交由)?(?:他人|别人|其他玩家|村民|机器人|居民|系统|对方|对手|电脑|NPC|AI|敌人|他们|她们|它们)(?:都|将|还|也|会|需要|可|可以|必须|能|正在)*(?:负责|自动|自行|代替|独自|自主)/iu
const proposal=/(?:提议|建议|许愿|提案|征求意见|投票|问卷|意向调查|计划|考虑|讨论|评估|期望|希望).{0,14}(?:是否|将来|加入|想要|能否|允许|实现|添加|推出|支持|开放)|(?:若|假如|倘若|如果).{0,6}(?:有朝一日|哪天|未来|将来|以后)|(?:但愿|真希望|我想要|假使能|尚在构想|有望推出|规划中的|曾计划|原先打算|原本打算|本想|本来想|本拟|曾打算|有意在|打算加入|正准备支持)/u
const hypothetical=/\b(?:imagine|suppose|wish|hypothetical|would\s+you|what\s+if|could\s+(?:one day|we)|(?:if|whether|where)\s+(?:you|we|players?)\s+(?:could|would)|(?:future|next|planned)\s+(?:edition|sequel|release|version|update)|planned|suggested|proposal|wishlist|teaser|unreleased|might\s+(?:eventually|one day)|not\s+yet|coming\s+soon)\b/iu
const englishNeg=/\b(?:no|never|without|cannot|can['’]t|couldn['’]t|don['’]t|doesn['’]t|won['’]t|isn['’]t|not|unable\s+to|unavailable|disabled|removed|unsupported|disallowed|forbidden|trailer|you\s+(?:just\s+|only\s+)?watch|automatically|automated)\b/iu
const englishAgent=/\b(?:enemies|opponents?|NPCs?|AI|bots?|boss(?:es)?|computer|other players?)\b(?:\s+(?:will|would|can|may|only|always|also|must|automatically|do|to|are))*\s*$/iu
const observer=/(?:玩家|你|您|我方|主角)(?:仅|只|无须|无需)(?:可|用|能|要|需|须|负责|管|是)?(?:查看|看|旁观|观战|围观|观察|欣赏|等待|听|记账|记录|结算|评分|计分|统计|读|观看|见证)|(?:自己|你|您|玩家)(?:无权|没有权限|不能参与)|(?:与玩家无关|无需玩家介入|无法干预|仅供观看|旁观者)/u
const nonPlayer=/(?:参赛者|其他人|他人|其他玩家|对手|旁人|旁白|敌人|队友|居民|角色|访客|游客|船员|顾客|机器|电脑|系统|助手|对方|对面|村民|员工|雇员|人偶|路人|选手|非玩家角色|它们|他们|她们|NPC|AI)(?:们)?(?:将|会|也|能|可以|来|可|都|正|须|需要|亲自|仅|正要|各自|负责|代为|为你|替你|自行|自己|自主|独自|独立|轮流|自动|尝试|完成|进行|主动|偷偷|帮助你|正在|负责为你|会帮你|\s){0,7}$/iu
const aside=/(?:自己|自行|独立|自主|代替你|替你|帮你|负责|自动|为你|代劳)\s*$/u
const governs=/^(?:(?:由|让|交由|派遣|指派|雇用|雇佣|命令).{0,8})?(?:其他人|他人|他|她|它|他们|对手|敌人|居民|机器人|系统|电脑|NPC|AI)(?:们)?(?:负责|要|会|可|可以|将|将会|自行|自动|正在|来|的任务|的职责|所需的操作|为你|替你)*$/iu
const listSubject=part=>governs.test(part)||delegated.test(part)||/(?:负责|将会|代为|自动|替你|为你|自行|自主|独自|独立)(?:完成|执行|操作|处理|进行|管理)?$/.test(part)&&otherActor(part)
const agency=/(?:你是|您是|玩家是|你将成为|扮演|化身|成为|担当|作为|你身为|以.{0,9}身份|控制|操纵|操控|你指挥|亲自指挥|你和|与|和|同|带领|陪同|帮助|引导|协助|跟随|配合|联合|加入|邀请|跟)$/u
const phraseChange=/^(?:但|却|仍可|还可|倒是|轮到|转由|反而|而是|然而|不过|与此相反|现在|如今|相反|另外|此外|同时|与此同时|本作|而你|而玩家|之后|接下来|然后|随后|只要|当|进入|解锁后|完成后|后续|在.{1,8}(?:模式|阶段)中?|(?:你|您|玩家|主角|我方|这里|每个人)(?:都|则|还|将|也|仍|只|就|可以|能|必须|需要|要|能够|负责|可)|(?:you|players?)\s+(?:can|will|must))|^(?:可|可以|能够|允许)(?!惜)/iu

function otherActor(head){
  const match=nonPlayer.exec(head)
  if(!match)return false
  const prior=head.slice(0,match.index)
  if(agency.test(prior)||/(?:化身|扮演|作为|身为).{0,8}$/.test(prior))return false
  if(/^(?:你|您|玩家|主角|我方|由你|您将)/.test(prior)&&!/(?:让|指派|交给|派遣|安排|雇|由|等待|观察|观看|看着)/.test(prior)&&!aside.test(head))return false
  return true
}

// Prefix subjects and operators are inherited by subordinate and enumerated items.
// Do not carry a neutral earlier mention over a new independent subject.
function governingPrefix(before,item){
  const parts=before.slice(-110).split(/([，,、：:])/u)
  const title=before.slice(-110).split(/[：:]/).at(-2)?.split(/[，,、]/).at(-1)?.trim()
  const contextual=/(?:宣传|设计稿|设定集|原画|书籍|壁纸|海报|演示|预告|展示|问卷|希望|规划中|投票|草案|准备在|计划推出|计划添加|考虑加入|未开放|尚未|尚无|不支持|未支持|无法|不可|不能|不允许|禁止|无权|不提供|无须|不得|不包括|不具备|没有权限|只负责|系统会|自动|仅供|由.{0,12}负责|交由|仅供|只需旁观|未实现|取消|移除|即将)/
  const enumerating=title&&(prohibition.test(title)||contextual.test(title)||proposal.test(title)||listSubject(title)||hypothetical.test(title)||englishNeg.test(title)||englishAgent.test(title))
  let inherited=''
  for(let j=parts.length-2;j>=1;j-=2){
    if(contrast.test(item)||phraseChange.test(item.trim())||/(?:你|您|玩家|主角)(?:都|仍|又|也|还|将|则|可|能|必须|需要)/.test(item))break
    const delim=parts[j],part=parts[j-1].trim()
    const heading=/[：:]/.test(delim)
    if(heading){
      if(enumerating)inherited=part+delim+inherited
      break
    }
    const list=delim==='、'||(enumerating&&part.length<=20)||/^(?:或|和|以及|并|再|还|也|更|与|及|或者|亦|同时|[一二三四五六七八九十\d]+[.、）)])/.test(item)
    if(!list&&(part.length>35||/例外|除外|以外|不计在内|不算在内/.test(part)))break
    if(list||prohibition.test(part)||/(?:不可|只需旁观|尚未|无需|不包含|只负责|只会|不需|不必|交由|负责|自行|代为|自动|由系统|预告|愿望单|问卷|设想|拟议|投票|提案|计划)/.test(part)
      ||listSubject(part)||hypothetical.test(part)||englishAgent.test(part)){
      inherited=part+delim+inherited
    }else if(part.length>15||player.test(part)||/[；;。.]/.test(part))break
    item=part
  }
  return inherited
}

// Store text can contain headings followed by bullet lists across line breaks.
// Stop at the first blank line or independent sentence. Do not attach an arbitrary old heading.
export function listHeading(text,at){
  if(!at||text[at-1]!=='\n')return ''
  const bullet=/^\s*(?:[-*•●▪◆▶]|[0-9]{1,3}[.、)）])\s*/u
  const lines=text.slice(Math.max(0,at-512),at-1).split('\n')
  const multiple=bullet.test(text.slice(at,at+16))
  for(let i=lines.length-1;i>=0;i--){
    const line=lines[i].trim()
    if(/[：:]$/u.test(line))return line.split(/[。！？!?;；]/u).at(-1).slice(-96)
    if(!multiple||!bullet.test(line))break
  }
  return ''
}

// A short nominal subject may be outside the player’s role. Require independent
// evidence of delegation or observation before excluding unfamiliar role nouns.
export function roleAssignment(s,start,previous,next){
  const lead=s.slice(0,start).split(split).at(-1).trim()
  if(!lead||player.test(lead)||agency.test(lead)||/(?:我|控制|管理|指挥|带领|帮助|同伴一起|与|和|扮作|身份|成为|身为)/.test(lead))return false
  const autonomous=/(?:将|会|能|可以|可)?(?:自行|独立|自主|自己|自动|独自|代为|替你|负责)$/.exec(lead)
  const subject=autonomous?lead.slice(0,autonomous.index):lead
  if(!/^[\u4e00-\u9fff]{1,7}(?:们|者|员|师|士|手|家|人|徒|商|匠|官|民|队|团|客|贩|工)$/.test(subject))return false
  const identity=previous.split(/[。！？!?；;\n]+/).filter(Boolean).at(-1)||''
  if(!autonomous&&identity.endsWith(subject)){
    const intro=identity.slice(0,-subject.length)
    if(/(?:你|您|玩家|主角)(?:将|可以|能)?(?:扮演|成为|化身|操控|是|就是)(?:一名|一位|一个)?$/.test(intro))return 'player'
  }
  const following=next.replace(/^[。！!？?；;\s]+/,'')
  const responsible=/^(?:而|但|至于|不过)?(?:你|您|玩家|我方)(?:则|仅|只|只需|只要|只用|仅需|只须)*(?:负责|观察|查看|记录|旁观|围观|计分|结算|观看)/.test(following)
  const observing=/(?:查看|跟随|追踪|观察|记录|管理|监控|模拟|审视).{0,10}(?:角色|顾客|居民|人员|他们|对手|玩家)/u.test(previous)
  const external=responsible||observing||!!autonomous&&/(?:自行|自主|独自|自动|代为|替你)/.test(autonomous[0])
  return external?'external':false
}

export function predicateScope(s,start,size,prior=''){
  const raw=s.slice(start,start+size)
  const before=s.slice(Math.max(0,start-140),start)
  const after=s.slice(start+size,start+size+60)
  const head=before.split(split).at(-1)
  const newTopic=/\s$/u.test(head)&&/^(?:每回合|每一|每个|每次)/u.test(raw)&&!/^(?:\s*|.*(?:不能|不得|不支持|无法|不会)\s*)$/.test(head)
  const lead=newTopic?'':head.split(contrast).at(-1).split(/——|\s+(?=每(?:一|个)|你|玩家)/).at(-1).trimStart()
  // A restriction on the next object's predicate must not erase this one.
  const trail=after.split(split)[0].split(contrast)[0].slice(0,28)
  const right=after.split(/[，,：:]/)[1]?.trim()||''
  const inherited=newTopic?'':governingPrefix(prior+before,head)
  const operator=lead+raw+trail
  const listActor=inherited.split(split).some(p=>listSubject(p.replace(/(?:下列|以下|这些)?(?:操作|动作|任务|工作|功能|内容)?$/,'')))
  const hypotheticalClause=proposal.test(inherited+operator)||hypothetical.test(inherited+operator)
  const refused=prohibition.test(inherited+lead)
  const cancelled=/(?:原定|计划|设计|方案|提议|功能|机制|玩法|内容|模式|提案).{0,5}(?:作废|取消|搁置|删除|撤回|弃用|下线|废弃|未实现|被砍掉)/.test(trail+'，'+right)
  const agent=otherActor(lead)||listActor||englishAgent.test(lead)||observer.test(lead+raw+trail+'，'+right.slice(0,18))
  const external=/(?:主创|美术|作者|编辑|编剧|画师|工作人员|制作人|开发者|摄影师).{0,12}$/u.test(lead)&&!player.test(lead)
    ||/(?:欣赏|观赏|查看|观看|看见|展示|展出|收录|下载|拍摄).{0,10}(?:画面|海报|截图|原画|预告|插图|插画|壁纸|影片|宣传|设定|录影|视频|动画)/.test(lead)
    ||/(?:编辑|更新|修订|修改|编写|补充|发布|推出).{0,8}(?:说明书|百科|文档|攻略|杂志|视频|设定集|海报|画集)/.test(right)
  const conditional=/(?:只要|当|一旦|若|如果)/.test(lead)&&/^(?:就|则|便|将|即可|能|可|会|你就|你将|玩家就)/.test(right)
  return {lead,trail,raw,inherited,operator,right,conditional,
    blocked:agent||external||hypotheticalClause||cancelled||refused||englishNeg.test(operator)||englishNeg.test(inherited)||
      /^(?:但|不过|然而|可是)?(?:(?:此项|该(?:功能|玩法|操作|机制)|这一(?:功能|玩法|操作|机制))?(?:尚未|并未|仍未|未曾|仍旧没有|只存在于|仅限于(?:预告|演示|测试)|由(?:系统|电脑|NPC|AI)|均由|都是自动|全部自动|只是一种设想))/.test(right)||
      /^(?:但|只是|不过|然而|可惜)?(?:你|您|玩家)(?:只|仅)(?:管|负责|能|是|需|查看|记录|经营)/.test(right)||
      /^(?:但|然而|不过)?(?:不属于|已取消|已被取消|被取消|已移除|不支持|只在(?:视频|预告)|只是一幅|由系统|自动完成|已删除|不再提供|并不属于)/.test(trail)}
}

// Grade a named capability against the argument of the verb, not the theme alone.
// A direct contradiction limits every mention of that operation, including repeated slogans.
const requirements={
  town:/(?:摆放|放置|布置|建造|搭建|建起|规划|建设|修建|设计|建成|扩建).{0,8}(?:住宅|房屋|建筑|楼房|大楼|高楼|房子|居民区|地块|街区|房舍|工厂|商铺|商店|学校|公园)/u,
  food:/(?:烹饪|下厨|做饭|烤制|出餐|烘焙|料理食物|制(?:作|备).{0,5}(?:食物|菜品|料理|美食|点心|甜品|餐点|寿司))/u,
  buildDeck:/(?:更换|替换|抽换|加入|增减|移除|添加|调整|选择|删减|挑选|编辑|换掉).{0,8}(?:卡牌|卡片|卡组|牌组|手牌|卡池|套牌)|换牌|选牌|组牌|配牌/u
}
const denied=/(?:只负责|仅负责|不可|未能|不允许|不能|无法|不提供|无需|无权|不支持|不会|禁止|不得|没有权限|没有办法|不用|并非|不必|不需要|不具备)[^，,。：:；;！!？?\n]{0,14}$/u
const transport=/(?:设计|连接|绘制|铺设|画出|画|建造|调整|修建|规划|建设|铺|布置|放置|改造|延伸|优化|搭建|拓展|重建|经营|管理|运营).{0,9}(?:交通网|轨道交通|公交网|地铁线|高速公路|道路|公路网|路网|铁路线|交通线|车道|行车路线|铁路网|铁路线路|公路|铁路|地铁)|(?:交通|路网|道路|公路网|铁路网)(?:规划|调度|设计|管理|模拟)/gu
export function constraints(text){
  const limits=new Set()
  const roads=[...text.matchAll(transport)]
  for(const [name,re] of Object.entries(requirements)){
    let positive=false,negative=false
    for(const m of text.matchAll(new RegExp(re.source,'gu'))){
      const lead=text.slice(Math.max(0,m.index-27),m.index)
      if(denied.test(lead))negative=true
      else if(!otherActor(lead.split(split).at(-1))&&!/(?:自动|替你|系统会|视频|演示|设想|假如|宣传片|考虑|希望|期待|计划在)/.test(lead))positive=true
    }
    // Multiple independent transport predicates, or an explicit roads-only scope,
    // establish a narrower object than free placement of city buildings.
    const infrastructure=name==='town'&&(roads.length>1||roads.length&&/(?:只|仅|专注|围绕|关于|专门|负责).{0,18}(?:道路|路网|公路|交通|铁路|地铁)|(?:道路网|路网|交通网络|公路网|铁路网)/.test(text))
    if(!positive&&(negative||infrastructure))limits.add(name)
  }
  return limits
}
