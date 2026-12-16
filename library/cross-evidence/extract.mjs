// Build-time grammar. Identity, title, genre and tags never enter the recognizer.
// Every action, input and result must be local to one sentence. UTF-16 indices.
const cut=/[^。！？.!?；;\n\r]+/gu
const optOut=/不让|没必要|不需要|不符合条件时自动|不包含|并未|并没有|不再需要|不靠|不做|无需|不必|无须|不需|不再|不能|不允许|无法|不可(?!能的)|并非|不用|别再|拒绝|没有|不会|没法|未能|不支持|而非|并不|只需|只要|仅凭|仅需|无关|不相关|跳过|从不|不要求|并不是由你|不靠玩家|禁止|不要|不得|不涉及|使你免于|不用你|忽略|放弃|无意|防止|阻止|避免|与其|不想|\b(?:never|not|no|without|instead of|rather than|skip|ignore|avoid|prevent|stop (?:checking|comparing|tracing|cross[ -]checking)|refuse|unable|cannot|unrelated|neither|only|impossible to|unnecessary)\b|n['’]t\b/i
const side=/前作|前代|上一部|续作|另售|资料片|即将推出|试玩版专属|未来版本|后续更新|玩家评论|媒体评价|开发中|计划加入|还可以|还能|此外|偶尔|可选关卡|可选任务|副本|支线|额外模式|小游戏|附带|附赠|可选活动|彩蛋|截图展示|旁白|配乐|预告片|过场|幕后|创作过程|写作过程|开发者|测试人员|宣传|观众|教程示范|动画演示|许愿单|灵感来自|受到.{0,8}启发|我们希望|敬请期待|开发计划|与朋友|合作模式|多人联机|一起投票|团队合作|合力|[组联]队|好友间|\b(?:prequel|sequel|previous (?:title|game|episode)|next (?:title|game|episode)|in a future update|will be added|reviews?|dlc|season pass|wishlist|expansion pack|available separately|can also|optional|side (?:quest|mission|activity)s?|mini[ -]?games?|bonus mode|credits?|trailer|soundtrack|developer[s]?|coming soon|cutscene|trailer footage|artbook|demo only|planned|multiplayer|co[ -]?op|your friends|vote together|playtesters?|inspired by)\b/i
const outsider=/系统|自动|配角|帮手|协助者|旁人|路人|有人|陌生人|市民|机器人|助手|同事|告诉你|引导你观看|看别人|请人|其他人|他人|被要求观看|由人代为|被动观察|读者|他会|她会|人工智能|其他玩家|由.{0,9}负责|由.{0,7}代劳|帮你|替你|委托.{1,6}去|让(?:别人|他人|队友|同伴|助手)|观看|旁观|目睹|看着|你看到|你发现他|听说|见证|听闻|据说|警方|警探|警察|侦探会|侦探来|代为|由别人|调查员(?:在|需要|将|会|比对|核对)|(?:助手|侦探|角色|同伴|对手|队友|朋友|法官|敌人|电脑|机器人|他|她)(?:却|会|正|将|可|能|亲自|必须|负责|主动|已|根据|通过|对照|比对|核对|推理|找出|发现|分析|指出)|\b(?:automatically|auto[- ]?(?:match|deduce|compare)|watch\w*|spectate|ai|the game|computer controlled|someone else|on your behalf|for you|other players|companion|teammate|your assistant|the detective|the judge|someone|your partner|see|look on|witness (?:a|an|the)|have (?:an?|the|your|someone)|ask|tell|let|observe|listen to|as (?:a|the|an) (?:detective|investigator) (?:does|compares|finds)|author|reader|other detectives|the narrator|your team|he|she|they|npcs?|opponents?|enemies)\b/i
const singular=/单份|单条|仅有一|一份(?:证据|文件|证词|口供|档案).{0,3}(?:内部|自身)|单张|同一(?:条|份|张|件|段|个)|同一来源|唯一(?:一|的)|单一|单个|单独一|仅一(?:条|张|个|件)|只有一|都是同一|自己与自己|矛盾冲突|矛盾升级|矛盾分化|家族矛盾|性格矛盾|毫无矛盾|并无矛盾|\b(?:a single|one and the same|one lone|itself|the same (?:document|clue|record|source|statement|photo)|family conflict|personality clash)\b/i
const disconnected=/同时还|与此同时|另一方面|另一模式|随机(?:猜|挑|选择)|凭运气|随意选择|随便选|盲猜|然后改玩|另一个任务|另外|此外|另行|同时还能|单独任务|抛开|却要|别处|美术|壁纸|装饰|穿搭|拼图|消除游戏|外观搭配|纪念照|合成素材|拍照模式|配角完成|排版|图案颜色|找不同|物品配对|时装|摄影模式|图鉴|收藏品|成就|统计|奖励|得分|调整参数|喜欢|最爱|\b(?:separately|meanwhile|in another|or else|without any help|guess\w*|randomly|at random|unrelated|elsewhere|cosmetic|decorative|decoration|spot the difference|fashion|dress[ -]?up|match[ -]?three|card matching|matching pairs|photo mode|achievement|artwork|wallpaper|you like|prefer|favo[u]?rite|most attractive|choose any|collectibles?|skins?)\b/i
const enPlayer=/\b(?:you(?:['’]ll)?|players?|the player)\s+(?:(?:also|must|can|will|have to|need to|may|should|are tasked to|are required to|carefully|then|must first|are able to|yourself)\s+)*$/i
const enStart=/^(?:as [^,]{1,50},\s*)?(?:use|take|look|read|match|check|analyse|analyze|assemble|compare|review|join|make|inspect|examine|search|study|find|spot|identify|choose|follow|track|trace|retrace|rebuild|reconstruct|start|work|investigate|cross[ -]?(?:check|reference)|gather|collect|detect|explore|consult|discover|connect|verify|place|test|point out|eliminate|rule out|determine|deduce|calculate|combine|pinpoint|uncover|listen|observe|mark|sort|interview|question|prove|reconcile)\b/i
const zhStart=/^(?:作为[^，,]{1,12}[，,]|先|请|需要|用|按照|根据|利用|运用|在|从|对|将|把|以|通过|检查|进入|阅读|查询|搜查|核查|结合|查阅|收集|找出|找寻|发现|观察|追踪|追溯|沿着|逐步|推演|掌握|分析|比对|验证|甄别|交叉|排除|推断|判断|计算|推算|核对|确认|仔细|沿|比较|查验|指出|对照|梳理|寻找|查看|调查|解读|揭开|识破|核验|指认|辨认|配对|顺着|还原|比照|顺推|倒推|匹配)/
function actor(s,at){
  const lead=s.slice(0,at)
  if(/(?:要求|引导|教|告诉|看着|看见|看到|让|代替)(?:他们|她|他|队友|助手|朋友|同伴|其他人)|\b(?:ask|let|order|tell|help|observe|teach|watch|watching|have) (?:\w+ ){0,3}(?:him|her|them|others|someone|friends|partner)\b/i.test(s))return ''
  if(/(?:你|您|玩家)(?:们)?(?:可[以]?|能|需[要]?|可以|必须|将|要|得|会|还|可通过|需要先|亲自|仔细|相互|来|再|对|将会|在|从|负责|通过|根据|利用|用|把|将|逐一|逐个|去|先|：|[，, ]){0,8}$/.test(lead)||enPlayer.test(lead))return 'player'
  const clean=s.replace(/^[\s★◆▶•·▸>—*#-]+/u,'').replace(/^(?:玩法|推理|操作|任务|目标|提示|how to play|gameplay|investigation|features?)\s*[:：]\s*/i,'')
  if(enStart.test(clean)||zhStart.test(clean))return 'command'
  if(/^(?:by|using|with|based on)\b[^.]{1,90},\s*(?:you|players?)\s+(?:must|will|should|have to|can|need to)\b/i.test(clean))return 'player'
  if(/(?:你|您|玩家)(?:们)?(?:需[要]?|可[以]?|必须|会|将|要|得|负责|通过|根据|利用|用|从|先|应当|在|仔细|进行|亲自)/.test(lead)&&lead.length<=100)return 'player'
  const order=clean.replace(/^(?:you(?:['’]ll)?|players?|the player) (?:must |can |need to |will |should |have to )?/i,'')
  if(order!==clean&&enStart.test(order)&&lead.length<=130)return 'player'
  return ''
}

// Several occurrences of one noun are not multiple sources: require either
// distinct domains joined by comparison syntax, or explicit plurality + relation.
const nouns=[
 ['speech',/口供|供述|说法|陈述|发言|证言|证词|证辞|话语|证人证言|不在场证明|\b(?:statements?|accounts?|testimon(?:y|ies)|stories|alibis?|confessions?|witness reports?)\b/gi],
 ['image',/照片|图片|相片|录像|影像|监控画面|视频记录|\b(?:photos?|photographs?|images?|footage|recordings?|videos?)\b/gi],
 ['map',/地图|位置图|路线图|平面图|\b(?:maps?|floor plans?|diagrams?)\b/gi],
 ['roster',/名单|名册|花名册|通讯录|\b(?:lists?|rosters?|registers?)\b/gi],
 ['document',/文件|文档|账本|档案|卷宗|报告|信件|证件|日记|票据|记录|日志|资料|\b(?:documents?|files?|logs?|records?|papers?|reports?|letters?|diaries|receipts?|ledger|entry logs?)\b/gi],
 ['object',/物证|证物|指纹|痕迹|足迹|踪迹|实物|血迹|\b(?:physical evidence|fingerprints?|traces?|footprints?|artifacts?|objects?)\b/gi],
 ['evidence',/线索|证据|情报|信息源|数据源|蛛丝马迹|\b(?:clues?|evidence|hints?|sources?|findings?|pieces of information)\b/gi]
]
const compare=/交叉(?:比对|核对|对比|参照|验证|印证|检查|核查|参考)|逐一比对|交叉检验|相互对照|对照|比对|比照|互相印证|相互印证|逐项核对|比较|交叉推理|核对|对比|交叉分析|相互比较|\b(?:cross[ -]?(?:referenc(?:e|ing)|check(?:ing)?|match(?:ing)?)|compare|match|correlate|reconcile|contrast|verify against)\b/ig
const contradict=/(?:找出|识别|揭开|揭露|发现|指[认出]|辨认|辨别|找寻|识破|排查|排除|推演|揭穿|检查|查出|检测|指出|揭示|利用|分析)(?=.{0,19}(?:矛盾|不符|冲突|说谎|撒谎))|\b(?:point out|spot|find|reveal|expose|identify|detect|look for|pick out)\b(?=.{0,39}\b(?:contradictions?|inconsistenc(?:y|ies)|discrepanc(?:y|ies)|lies)\b)/gi
const conflict=/矛盾(?:点|之处)?|不符(?:之处)?|不一致|自相矛盾|说谎|撒谎|\b(?:contradictions?|inconsistenc(?:y|ies)|discrepanc(?:y|ies))\b/i
const answer=/(?:排除|锁定|确定|查明|认出|识别|辨别|找出|甄别|指出|判定|判断|证明|推断|推导|推测|推理|分辨|查出|指认|找到|定位|揭露|揭穿|推算|筛[选除]|验证|确认|得出|识破).{0,22}?(?:是否|哪[位个一种些份条班]|谁|真伪|真假|说谎|撒谎|谎言|身份|嫌疑[人犯]|嫌犯|加害人|凶手|作案者|罪犯|动机|死因|伪造|匹配|目的地|地点|车次|班次|路线|去向|下落|位置|(?:匹配|符合|合适|正确)的(?:特征|外貌|外观|身份|形象|人选)|不符|不一致|正确的(?:站|选项|对象|人|文件)|可疑的(?:人|文件)|矛盾|无辜)|\b(?:rule out|eliminate|deduce|infer|determine|pinpoint|resolve|discover|identify|verify|choose|select|find|spot|expose|prove|check|exclude|establish|decide|reveal|work out|pick out|unmask|figure out)\b.{0,47}?\b(?:whether|which|what|who|whose|where|suspects?|matches?|culprit|responsible party|killer|murderer|motive|identity|liar|lying|location|destination|connection|train|route|cause of death|forgery|forgeries|innocent|false|correct (?:person|option|record|file|station|route)|(?:right|correct|appropriate|matching|valid) (?:profile|description|appearance|candidate|portrait|identity|match)|contradictions?|discrepanc(?:y|ies))\b/gi
function spans(s,re){
  return Array.from(s.matchAll(new RegExp(re.source,re.ignoreCase?'ig':'g')),m=>({at:m.index,size:m[0].length}))
}
function sources(s){
  const out=[]
  for(const [kind,re] of nouns)for(const w of spans(s,re))out.push({...w,kind})
  return out.sort((a,b)=>a.at-b.at||b.size-a.size).filter((x,i,xs)=>!i||x.at>=xs[i-1].at+xs[i-1].size)
}
const link=/(?:以及|还有|与|和|及|跟|同|、|再|对照|比对|相互|结合|对比|互相|比较|核对|印证|针对|对质|之间的|不同来源|佐证)|\b(?:with|against|to|versus|and|between|using|compare|match|alongside|from|across)\b/i
const plural=/(?:各[种份类]|多[项张份个条种重方人]|两[份个张条种人]|数[份张个条]|不同(?:的|来源)|多个不同|各种各样的|互相之间的|彼此的|各自的|众多|彼此|若干|多名证人|不同证人|多组|多个来源|多个来源的|至少两).{0,7}$|\b(?:different|two|both|three|multiple|several|various|distinct|independent|separate|conflicting)\s+(?:\w+ ){0,2}$/i
const enMany=/^(?:documents|statements|testimonies|accounts|records|reports|clues|photographs|files|logs|sources|photos|alibis)$/i
const otherTask=/(?:再|然后|并|及|和|，|、|可以|接着|另).{0,6}(?:搜寻|收集|寻找|捡起|找到|购买|解锁|打开|获取|整理|展示|出售|交换|交易|谈话|阅读|搜集|浏览|升级|挑选|得到|捐赠)|\b(?:and|then|while|or|also|to) (?:\w+ ){0,1}(?:collect|gather|find|buy|trade|sell|unlock|open|organize|display|read|spend|earn|purchase|acquire|sort|exchange)\b/i
const unrelatedObject=/价格|性价比|数值|分数|积分|比分|配色|服装|装备|等级|衣服|照片质量|截图|销量|战力|门票价格|分辨率|\b(?:prices?|scores?|levels?|costs?|outfits?|rankings?|stats?|colou?rs?|pictures? of you|ratings?|high scores?)\b/i
const relating=/之间|互相|相互|彼此|跨越|交叉|相矛盾|各自|\b(?:between|among|across|against|cross[ -]?referenc\w*|cross[ -]?check\w*)\b/i
function inputPair(s,items,op,isConflict){
  const close=items.filter(x=>Math.abs(x.at-op.at)<130)
  function binds(a,b){
    const first=a.at,last=b.at+b.size,end=op.at+op.size
    if(op.at<first&&first-end>52||last<op.at&&op.at-last>51)return false
    const gap=s.slice(last,op.at)
    if(last<=op.at&&!isConflict){
      // A comparison after a list needs a backward reference or a closing verb.
      if(/[，,]/.test(gap)&&!/(?:将|把|对|相互|互相|逐一|交叉)\s*$/.test(gap)&&
        !/^(?:这些|它们|两者|二者|各自|彼此|其间|\s+(?:them|both|these|those|the two)\b)/i.test(s.slice(end)))return false
      if(/^(?:价格|颜色|外观|难度|质量|时间|名字|样式|等级|分数|徽章|纹理|尺寸|其他|不同|另外|新|另|另一|一个|一件|一条|一张|一份|\s+(?:the price|one|a |an |different|another|other)\b)/i.test(s.slice(end)))return false
    }
    const local=s.slice(Math.min(op.at,first),Math.max(last,end))
    if(unrelatedObject.test(local)||otherTask.test(s.slice(end,last)))return false
    return true
  }
  for(const [i,a] of close.entries())for(const b of close.slice(i+1)){
    if(b.at-a.at>108)continue
    const gap=s.slice(a.at+a.size,b.at)
    if(a.at<op.at&&op.at<b.at&&(/[，,]|\bthen\b/i.test(s.slice(a.at+a.size,op.at))||/中|里|之中|之内|之间|among|within|from/i.test(s.slice(a.at+a.size,op.at))))continue
    if(!link.test(gap)||gap.length>85||otherTask.test(gap)||!binds(a,b))continue
    if(a.kind===b.kind&&!/另(?:一|外)|第二|另一位|\b(?:another|other|second|different)\b/i.test(gap))continue
    if(/(?:里面|中的|内的|上的|下的|所包含的|中所列的|所附的)|^(?:或|或者)|\b(?:or|inside|included in)\b/i.test(gap.trim()))continue
    if(isConflict&&!relating.test(s)&&!/(?:以及|与|和|\band\b)/i.test(gap))continue
    return [a,b]
  }
  for(const a of close.slice().sort((a,b)=>Math.abs(a.at-op.at)-Math.abs(b.at-op.at))){
    if(!binds(a,a))continue
    if(a.at<op.at&&/^(?:一[个份条段件位种名张]|单一|某[个条份件张]|某一|\s+(?:an?|one|the single)\b)/i.test(s.slice(op.at+op.size)))continue
    const before=s.slice(Math.max(0,a.at-32),a.at)
    const word=s.slice(a.at,a.at+a.size)
    const relative=s.slice(a.at+a.size,a.at+a.size+63)
    const explicit=plural.exec(before)
    const between=/^[^，,]{0,7}(?:相互|各自|互相|彼此|之间)|^[，, ]*(?:并|再|并且)?(?:指出|找出|发现|判断|揭露|对照|比较|核对|比对)?(?:它们|他们|她们|两者|二者)之间|\b(?:among|between) (?:them|these|those)\b/i.test(relative)
    const cross=/交叉|相互|互相|\bcross[ -]?/i.test(s.slice(op.at,op.at+op.size))
    if(isConflict&&!between&&!relating.test(s))continue
    if(!explicit&&!between&&!(enMany.test(word)&&(cross||/\b(?:compare|match|between|among|across)\s+(?:the |your )?$/i.test(before))))continue
    if(/(?:一张|一份|一个|一条|一件|一段|一位|一人)(?:[^和与，、]{0,5})$|\b(?:a|an|one|single) (?:\w+ ){0,1}$/i.test(before))continue
    const extra=explicit?.[0].length||0
    return [{at:a.at-extra,size:a.size+extra,kind:'multiple-'+a.kind}]
  }
  return null
}

// A general deduction label, a lone timestamp or chronological storytelling
// cannot trigger the time-window or directed-route patterns.
const stamp=/(?:发车|发船|出发|离开|启程|抵达|到达|案发|到站|进场|出场|入场|离场|监控|录像|打卡|车票|目击|证人|报案|签到|签退|返回|经过|通话)(?:记录|显示|提供|所述|的|上|中的|在){0,3}(?:时间戳|时间|时刻|时段|几点)|(?:出发|发车|抵达|到达|到站|离开|案发)时间窗|不在场证明.{0,4}时间|\b(?:departure|arrival|entry|exit)(?= and (?:departure|arrival|entry|exit) times?\b)|\b(?:departure|arrival|entry|exit|check[ -]?in|check[ -]?out|camera|boarding|witness|alibi|recorded|incident|security|surveillance|ticket|clock|cctv|event) (?:log |record |footage )?(?:times?|time[ -]?stamps?|time windows?)\b|\btime of (?:arrival|departure|death|entry|exit|the crime|the incident)\b/gi
const timeRule=/时间冲突|时差|早于|晚于|赶上|赶得上|迟到|不可能|来不及|不在场|(?:排除|划掉).{0,8}(?:车次|班次|路线|列车|证人|嫌疑人|目的地)|相差|延误|时间窗|合乎时间|时间不符|时刻不符|时间差|钟差|时钟误差|时钟快慢|时钟偏差|行程时间|车程|时长|耗时|等待|限时抵达|\b(?:rule out|eliminate|alibi|impossible|conflict|overlap|time difference|time window|delay|mismatch|earlier|later|before (?:departure|arrival|a deadline)|after (?:departure|arrival|a deadline)|deadline|wait(?:ing)?|offset|travel time|duration|in time|missed|on time)\b/i
const timeAction=/核算|计算|推算|校准|校正|修正|核验|查证|\b(?:check|verify|correct|calculate|adjust|reconcile)\b/ig
const routeAction=/追溯|逐站追踪|追查|逐步推演|倒推|顺推|逆推|逐站推算|逐段推算|沿.{0,6}(?:逐站|逐段|逐步|依次)(?:查找|追查|追踪|推断|推算|推导|推演|核对)|\b(?:trace|retrace|follow|work back(?:wards)?|reason back(?:wards)?|track|reconstruct)\b/ig
const directed=/前一站|上一站|下一站|前一环|下一环|流向|转交给|上一位|下一位|上一个节点|下一个节点|上一节点|下一节点|转运到|前一跳|下一跳|上一步的(?:结论|结果)|上一步推断|下一步的(?:线索|依据)|\b(?:next|previous|following|preceding) (?:stop|station|link|recipient|node|transfer|owner|handoff|address|destination|sender|location|deduction|inference|conclusion)\b/ig
const chain=/(?:逐站|逐环|逐段|一站站|每一站|每站|逐跳|逐个节点|每一环|多次转交|多次中转|多段|每一步|每一跳|多次转运|依次经过|连续多步|沿途各站|多个中转站|传递链|交接链|推理链|多步推理)|\b(?:at each (?:step|node|station|stop)|each (?:link|stop|node|handoff|leg|step|recipient)|step by step|one stop at a time|multiple hops|multiple transfers|chain of (?:transfers|deliveries|custody|deductions|inferences)|stop by stop|node by node|successive transfers|several (?:stops|transfers))\b/ig
const endpoint=/(?:推断|推导|找出|追查|查明|倒推|确定|锁定|还原|推算|追溯|定位|识别|查出).{0,14}?(?:起点|来源|源头|最初|终点|终站|最终|去向|目的地|寄件人|收件人|经手人|发件人)|\b(?:deduce|identify|determine|infer|work out|discover|pinpoint|trace|find|locate)\b.{0,40}?\b(?:final (?:stop|destination|recipient|owner)|origin(?:al (?:sender|owner))?|first (?:owner|stop|sender)|ultimate destination|starting (?:point|location)|source|endpoint|destination)\b/gi
const invalidRoute=/跟着|指示牌|打卡|跟随箭头|乘车游览|追踪脚印|驾驶|导航|走过每一站|地图标记|沿线骑行|扮演司机|亲自驾驶|运货|驾驶列车|运营|运输任务|打卡签到|观光|快递员模拟|自动导航|跟随指引|沿途收集|驾驶巴士|\b(?:bus driver|train driver|deliver packages|waypoints?|sightseeing|delivery simulator|automated navigation)\b/i

function timeSource(s,m){
  const t=s.slice(m.at,m.at+m.size).toLowerCase()
  if(/发车|发船|出发|离开|启程|departure/.test(t))return 'depart'
  if(/到达|抵达|到站|arrival/.test(t))return 'arrive'
  if(/录像|监控|camera|surveillance|cctv/.test(t))return 'camera'
  return t.replace(/(?:time.*$|时间.*$|时刻|记录|的)/g,'').trim()||t
}
function compatible(op,output,inputs){
  const all=[op,output,...inputs].map(x=>x.at)
  return Math.max(...all)-Math.min(...all)<=185&&output.at>=op.at
}
function extractSentence(s){
  if(s.length<8||s.length>460||optOut.test(s)||side.test(s)||outsider.test(s)||singular.test(s)||disconnected.test(s))return
  const checks=spans(s,compare)
  const marks=spans(s,stamp)
  const outputs=spans(s,answer)
  if(marks.length>=2&&timeRule.test(s)){
    for(const op of [...checks,...spans(s,timeAction)]){
      const agent=actor(s,op.at)
      if(!agent)continue
      const first=marks[0],second=marks.find(m=>timeSource(s,m)!==timeSource(s,first))
      if(!second||!link.test(s.slice(first.at+first.size,second.at)))continue
      const input=[first,second]
      const output=outputs.find(o=>compatible(op,o,input)&&o.at>=second.at+second.size)
      if(otherTask.test(s.slice(first.at,second.at))||unrelatedObject.test(s))continue
      if(output)return {pattern:'sweep',type:'time',op,input,output,agent}
    }
  }
  if(!invalidRoute.test(s)){
    const next=spans(s,directed)[0],hops=spans(s,chain)[0]
    if(next&&hops)for(const op of spans(s,routeAction)){
      const agent=actor(s,op.at)
      const input=[next,hops]
      const output=spans(s,endpoint).find(o=>compatible(op,o,input)&&o.at>op.at)
      if(!agent||!output||output.at+output.size<=Math.max(next.at,hops.at))continue
      // Following arrows or visiting stops is movement; require a deduction or reverse trace.
      const infer=/推断|推算|推导|查明|追查|锁定|倒推|逆推|追溯|还原|\b(?:deduce|determine|infer|work out|retrace|reconstruct|backwards|figure out)\b/i
      const reverse=/\b(?:trace|track)\b.{0,28}\b(?:previous|preceding)\b/i
      if(infer.test(s)||reverse.test(s))return {pattern:'pulse',type:'chain',op,input,output,agent}
    }
  }
  const docs=sources(s)
  if(!docs.length)return
  const conflicts=spans(s,contradict)
  if(/(?:推演|推敲|比照).{0,14}(?:互相|相互|彼此|之间).{0,5}(?:发言|证言|说法|口供|证词)/.test(s))conflicts.push(...spans(s,/推演|推敲|比照/))
  for(const op of [...checks,...conflicts]){
    const agent=actor(s,op.at)
    if(!agent)continue
    const isConflict=conflicts.includes(op)
    const input=inputPair(s,docs,op,isConflict)
    if(!input)continue
    if(isConflict&&!conflict.test(s))continue
    // A pair must be an operand of the action, not a remote decorative list.
    const lo=Math.min(...input.map(x=>x.at)),hi=Math.max(...input.map(x=>x.at+x.size))
    if(op.at<lo&&lo-op.at>58||hi<op.at&&op.at-hi>51)continue
    const output=outputs.find(o=>compatible(op,o,input)&&(o.at+o.size>=hi-5||isConflict&&relating.test(s.slice(o.at+o.size,hi))))
    if(output&&(unrelatedObject.test(s)||otherTask.test(s.slice(Math.max(hi,op.at+op.size),output.at))))continue
    if(!output)continue
    const decision=s.slice(output.at,output.at+output.size+44)
    if(/(?:目的地|地点|位置|去向|站点|火车|班次|车次|路线|\b(?:location|route|train|destination|where|connection)\b)/i.test(decision)&&
       !/(?:排除|行踪|嫌疑|案发|身份|目击|证词|证言|失踪|转交|不在场|矛盾|证据|谎言|犯罪|嫌犯|真伪|伪造|\b(?:rule out|exclude|eliminate|suspect|crime|missing|evidence|witness|alibi|culprit|statement|testimony|identity|false|inconsistency)\b)/i.test(s))continue
    if(/(?:哪[个些]|what|which|whether|whose|where)$/i.test(s.slice(output.at,output.at+output.size))&&
        !/(?:嫌疑|完成|符合|真|实|可能|说谎|一致|正确|匹配|说法|伪造|可信|无辜|相符|通过|证人|身份|路线|列车|车次|站点|inconsistent|true|suspect|statement|false|valid|genuine|lying|innocent|account|tells? the truth|match|correct|person|record|story|train|station|route)/i.test(s.slice(output.at+output.size,output.at+output.size+44)))continue
    if(isConflict&&!/之间|互相|相互|彼此|不同|各种|多(?:种|个|张|份)|众多|以及|交叉|与|和|、|\b(?:between|among|against|different|separate|various|both|two|several|conflicting|multiple|across)\b/i.test(s))continue
    return {pattern:'switch',type:isConflict?'conflict':'compare',op,input,output,agent}
  }
}
// Multiple inputs alone do not prove elimination. Keep comparison-only
// matches partial when the original does not name an incompatibility or filter.
function classify(s,rule){
  const tail=s.slice(rule.op.at)
  if(rule.type==='chain')return ['strong','chain']
  const eliminate=/排除|筛除|剔除|划掉|\b(?:rule out|eliminate|exclude|discard|disqualify)\b/i.test(s.slice(rule.output.at,rule.output.at+rule.output.size))
  if(rule.type==='time')return [eliminate?'strong':'partial','time']
  const liar=/说谎|撒谎|谎言|\b(?:lying|liar|liars|lies)\b/i.test(tail)
  if(eliminate)return ['strong','exclude']
  if(liar&&rule.type==='conflict')return ['strong','liar']
  if(rule.type==='conflict')return ['partial','conflict']
  if(/是否|真伪|真假|伪造|\b(?:whether|valid|true|false|forgery)\b/i.test(tail))return ['partial','verify']
  return ['partial','compare']
}
export function extractText(text){
  if(typeof text!=='string')return []
  const results=[]
  for(const m of text.matchAll(cut)){
    const s=m[0].trim()
    const rule=extractSentence(s)
    if(!rule)continue
    const at=m.index+m[0].indexOf(s)
    const span=x=>({at:at+x.at,size:x.size})
    const {op,input,output,agent,pattern,type}=rule
    const [confidence,focus]=classify(s,rule)
    // Include the content after “whether / 谁 / 是否”, not just the interrogative.
    const end=output.at+output.size
    if(/(?:是否|谁|哪[个些位一份条种班]|最终|最初|\b(?:whether|whose|which|who|what|where))$/i.test(s.slice(output.at,end))){
      const part=s.slice(end).match(/^[^，,。!?、：:]{0,44}/u)?.[0]||''
      output.size+=part.length
    }
    results.push({pattern,type,confidence,focus,at,size:s.length,agent,action:span(op),inputs:input.map(span),result:span(output)})
  }
  return results
}

