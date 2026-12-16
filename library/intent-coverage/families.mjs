// Separate action chains. Require independent constraints (domain + two actions
// plus an outcome/constraint), never a product ID, name, franchise or image tag.
// 'one' spans must be found in descriptive text, not just tags.
export const patterns={
  growth:{
    domain:/Rogue|肉鸽|随机(?:成长|升级|路线|构筑)|随机构筑|幸存者|刷宝|局内成长/i,
    one:/每(?:一)?(?:局|轮冒险|次冒险|次挑战)|本局|局内|随机(?:获得|掉落|生成|路线)|死亡重来|\b(?:each run|every run|this run|per run|on (?:your|each) run|between runs|during (?:a|your|each|the) run|no two runs|runs? (?:are|is|unique)|permadeath|procedurally generated|random(?:ized|ly generated)? (?:levels?|dungeons?|items?|upgrades?|abilities|loot|rewards?|skills?))\b/i,
    two:/选择.*(?:升级|招式|技能|圣物|道具|流派)|搭配(?:招式|圣物|技能|能力)|组合(?:招式|技能|道具)|\b(?:choos(?:e|ing)|pick|select|combin(?:e|ing)|mix|stack|equip|swap|collect|match|unlock|upgrade|acquire|gather|build|find)\b[^.;!?]{0,55}\b(?:skills?|bonuses|abilities|relics?|items?|power[- ]?ups?|perks?|mutations?|modifiers?|upgrades?|artifacts?|equipment|talents?|powers?|enhancements?)\b/i,
    three:/组合|连锁|搭配|流派|构筑|叠加|\b(?:synerg\w+|combina(?:tion|tions)|interactions?|play[ -]?styles?|(?:powerful|unique|different|perfect|ultimate|custom|crazy|new|distinct|own|creative|your) builds?|stack(?:ing)?|mix and match|combos?)\b/i,
    out:/卡牌|构筑牌|牌组|卡组|棋牌|扑克|增量|放置游戏|自动下棋|自走棋/
  },
  field:{
    domain:/生存|采集|沙盒|资源管理|建造|制作|种植|农场|求生|建设基地|营地|荒岛|收集资源|饥饿/,
    one:/收集.*(?:材料|物资|资源|木材|食物)|采集.*(?:材料|原料|资源|矿石|木材)|砍树|搜集物资|搜刮.*(?:材料|资源)|\b(?:gather(?:ing)?|collect(?:ing)?|scaveng(?:e|ing)|forag(?:e|ing)|harvest(?:ing)?|mine|chop|obtain|hunt for)\b[^.;!?]{0,48}\b(?:resources?|raw materials?|materials?|supplies|wood|water|food|ore|stone|ingredients?|timber|trees?)\b/i,
    two:/制作.*(?:工具|装备|物品|生存|食物)|(?:搭建|建造|修建|建设).*(?:营地|住处|庇护所|基地|家园|庄园|住所)|\b(?:craft(?:ing)?|mak(?:e|ing)|build(?:ing)?|construct(?:ing)?|creat(?:e|ing)|set up|establish)\b[^.;!?]{0,50}\b(?:tools?|shelters?|gear|equipment|bases?|camp(?:sites?)?|homes?|clothes|clothing|survival items?|outposts?|huts?)\b/i,
    three:/饥饿|寒冷|饥渴|保暖|野外生存|末日生存|生存压力|活下去|求生|生存挑战|\b(?:surviv(?:e|ing|al)|hunger|starv(?:e|ation|ing)|thirst|shelter|temperature|keep warm|harsh (?:winter|climate|conditions)|stay alive)\b/i,
    out:/卡牌|即时战略|塔防|大策略|大战略|回合战略|桌面伴侣/
  },
  deduce:{
    domain:/推理|悬疑|调查|侦探|解谜|指向点击|搜证|谜案|案件|线索|探案|刑侦|找物|视觉小说/,
    one:/寻找线索|调查.*(?:线索|案件|现场)|搜查|搜集.*(?:证据|线索)|收集.*(?:线索|证据)|检查.*物品|询问.*证人|\b(?:gather|collect|find|search|uncover|discover|inspect|examine|investigate|look|hunt|unearth|analy[sz]e|track|interrogate|question|interview|follow|seek|study|investigating|finding)\b[^.;!?]{0,50}\b(?:clues?|evidence|leads?|witnesses|suspects?|crime scenes?|testimon(?:y|ies)|traces?)\b/i,
    two:/推断|还原.*(?:真相|过程)|拼凑|推理|指认|比对|拼出.*(?:真相|事实)|找出.*(?:真凶|凶手)|\b(?:deduc\w*|infer(?:ence)?|accuse|reasoning|draw (?:your |the )?(?:own )?conclusions?|piece (?:it |them |the \w+ )?together|connect (?:the )?(?:dots|clues|evidence|facts)|find (?:out )?(?:who|the killer|the culprit)|identify the (?:culprit|killer)|reconstruct|solv(?:e|ing) (?:a |the |each |this |these |your |different |unusual |murder |mysterious |various |new ){0,4}(?:cases?|crimes?|murders?|myster(?:y|ies)))\b/i,
    three:/案件|真相|侦探|命案|失踪|证词|嫌疑|犯罪|调查员|身份|\b(?:detectives?|investigator|crime|cases?|truth|suspects?|murders?|disappearance|witnesses|culprit|testimony|motive|mysteries|mystery)\b/i,
    out:/社交推理|狼人杀|隐藏身份|非对称多人/
  },
  crew:{
    domain:/回合|战棋|角色扮演|小队|队伍|战术|团队|养成|伙伴|队员|编队|冒险队|职业搭配/,
    one:/回合(?:制|中|行动|战斗)|轮流(?:行动|出招|战斗)|每回合|行动点数|\b(?:turn[ -]?based|each turn|every turn|action points?|in turns|take turns|per turn)\b/i,
    two:/(?:搭配|选择|招募|组建|组建|更换|安排|调动|编组|带领).*(?:伙伴|角色|队员|阵容|队伍|战队|小队|军团|职业)|\b(?:recruit|gather|form|lead|build|assemble|customi[sz]e|manage|choose|control|command|create|train|select|combine|organize|put together|deploy|pick)\b[^.;!?]{0,45}\b(?:party|team|squad|heroes|members|companions?|adventurers?|characters|units|allies|warriors|roster|formation|crew|champions?)\b/i,
    three:/搭配.*(?:技能|职业)|职业搭配|技能连锁|组合技|不同职业|连携|技能组合|职业互补|\b(?:synerg\w+|combos?|(?:unique|combin\w*|different|various|distinct|varied|special|individual|own|complementary|wide range of|diverse) (?:[a-z-]+ ){0,3}(?:skills?|abilities|classes|powers|talents?|traits?|roles?|strengths|specialties)|(?:skills|classes|abilities) (?:and|to|of|that)|class system)\b/i,
    out:/卡牌|自走棋|牌组|卡组|扑克|体育经理|自动战斗|即时战术|即时战略|大战略/
  },
  network:{
    domain:/自动化|物流|车站|运输|交通|产业链|流水线|生产|资源管理|管理|经营|建造|经济|城市营造|殖民|工厂|铁路|火车|基地建设|工程|电网|供应链/,
    one:/建.*(?:线路|铁路|管网|流水线|生产线|工厂|运输网|轨道)|连接.*(?:道路|车站|产线|设施)|规划.*(?:铁路|线路|路线|路网)|\b(?:build|plan|design|create|construct|lay|connect|develop|organize|manag(?:e|ing)|expand|control|set up|automate|build(?:ing)?|optim(?:ize|ise))\b[^.;!?]{0,64}\b(?:networks?|rail(?:way|road)s?|tracks?|transportation|routes?|lines?|conveyor belts?|distribution|factories|factory|supply chains?|production chains?|logistics|pipes?|pipelines?)\b/i,
    two:/供需|生产链|供应链|运送.*(?:货物|乘客)|疏通|调度|拥堵|分配.*运力|调节.*流量|\b(?:transport(?:ing)? (?:\w+ ){0,3}(?:goods|resources|passengers|materials|cargo|people)|cargo|freight|passengers|production chains?|supply chains?|conveyor belts?|assembly lines?|distribut(?:e|ion)|bottlenecks?|traffic (?:flow|jams?|congestion)|production lines?|delivery routes?)\b/i,
    three:/效率|调度|吞吐|优化|自动化|运力|拥堵|延误|瓶颈|满足需求|\b(?:efficien\w*|optim(?:iz|is)\w+|automate\w*|automation|throughput|bottlenecks?|demand|congestion|traffic jams?|dispatch|schedules?|routing|productivity)\b/i,
    out:/塔防|卡牌|自走棋|战术角色扮演|火车驾驶|模拟驾驶/
  }
}

function envelope(proofs){
  const [a,b,c]=proofs
  // The same phrase cannot carry both primary actions. Require prominence:
  // at least one anchor in the short description or a close pair of actions.
  if(!a||!b||!c)return 'incomplete'
  if(a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2])return 'same'
  if(!proofs.some(p=>p[0]!=='body')&&Math.abs(a[1]-b[1])>580)return 'remote'
  return 'candidate'
}
export function decisions(q){
  const results={}
  for(const [k,r] of Object.entries(patterns)){
    const domain=q.tag(r.domain)
    if(!domain)continue
    const chain=[q.prose(r.one),q.prose(r.two),q.prose(r.three)]
    const evidence=chain.filter(Boolean)
    if(evidence.length<2)continue
    const reason=q.tag(r.out)?'excluded':envelope(chain)
    results[k]={reason,domain,chain}
  }
  return results
}
