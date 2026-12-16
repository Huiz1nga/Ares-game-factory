// Diagnostic flags only. No product imports, catalogue identifiers or evidence positions.
// A flag asks for clarification. It does not claim the underlying game lacks the feature.
export function flags(text, {name,at,size}) {
  const token=text.slice(at,at+size)
  const before=text.slice(Math.max(0,at-52),at).split(/[。！!？?；;\n]/).at(-1)
  const after=text.slice(at+size,at+size+52).split(/[。！!？?；;\n]/)[0]
  const left=before.split(/[，,、]|不过|但是|但|然而|可是/).at(-1)
  const right=after.split(/[，,、]|不过|但是|但|然而|可是/)[0]
  const near=before+token+after
  const issues=[]
  const warn=(label,bad)=>{if(bad)issues.push(label)}
  warn('外文限定',/\b(?:cannot|never|not|no|can't|doesn't|won't|what if|would you|trailer|coming soon|enemies|boss|automated|NPCs?)\b/i.test(near))
  warn('否定撤回',/(?:绝非|并非|禁止|从未|不是|不需|不必|不(?:可|应|能|要|允许|包括|包含|负责|考验|要求)|尚未|无法|并不|没有办法)/.test(left)
    ||/^(?:这项|该|的|此|这一|玩法|模式|机制|功能|并|已|已经|均|从来|都){0,7}(?:不属于|不是|删除|取消|移除|禁用)/.test(right))
  warn('宣传假设',/预告|设定集|宣传|直播|画册|插画|问卷|路线图|考虑在未来|正在评估|你希望|你想让|假如|倘若能|要是能|如果能|纪念海报|壁纸|美术团队|电子杂志/.test(near))
  warn('自动归属',/自动(?:化)?(?:完成|结算|处理|判定|进行|发动|演奏)|由系统(?:执行|控制|操作|接管)|只能(?:观看|收听)|只是旁观/.test(near)
    &&name!=='auto')
  warn('主体歧义',/(?:敌人|对方|旅客|乘客|对手|店员|园长|侦探|老者|小猫|猫|旁白|编辑)(?:会|将|在|正|曾|的|只能|正在|负责|正在负责|仔细|根据|靠近|你|时|票价){0,7}$/.test(left)
    ||(name==='hide'&&/(?:中|里)?的(?:敌|存在|生物|怪|猫|物|目标)/.test(right)))
  warn('时序背景',/十年前|故事发生|故事背景|自幼|前夜|某日|生活发生|曾是|为了(?:躲避|逃离)/.test(near))
  // Require a positive action on the correct object to promote generic nouns.
  if(name==='path')warn('步行依据',!/(?:徒步|步行|攀登|行走在|跋涉|步入|脚下|步道|沿着|顺着)/.test(near)
    ||/步入.{0,9}(?:冒险|故事|谜团)|徒步小径|登山客|乘客|车流|赛道/.test(near))
  if(name==='food')warn('食物对象',!/(?:烹饪|烹调|烤制|菜肴|餐厅|饭店|餐馆|菜品|料理|美食|食材|面包|甜品|甜点|寿司|食物|烘焙(?!坊|店))/.test(token))
  if(name==='town')warn('城市对象',/打造的|设计的|以(?:破坏|摧毁|拯救)|基于|游戏|题材|开发|电影|交通网|经营/.test(token+right))
  if(name==='expand')warn('实体领地',!/(?:领土|领地|疆域|占领|攻占|夺取|控制区|帝国|城池|王国|地块)/.test(near)
    ||/工业|事业|商业|品牌|铁路|航天/.test(near))
  if(name==='ally')warn('伙伴归属',/联机|合作|好友|语音|朋友|匹配系统/.test(near)||/选择与|搭配[ ，、]+与/.test(token))
  if(name==='choose')warn('剧情后果',!/(?:故事|剧情|结局|角色|感情|人生|人物|朋友|恋爱|支线|对话|结盟|情节|伴侣)/.test(near))
  if(name==='housing')warn('房屋动词',/设计师|室内装饰[，、]|摆放的/.test(near))
  if(name==='guard')warn('战术单位',!/(?:部队|战术|单位|角色|英雄|棋子|队伍|战场)/.test(near))
  if(name==='auto')warn('生产对象',!/(?:生产|收益|收获|采集|开采|赚取|提取|加工)/.test(near))
  if(name==='economy')warn('物资求生',!/(?:生存|求生|幸存|活下去|物资|口粮|食物|补给)/.test(near))
  if(name==='flow')warn('操控对象',!/(?:动作|操作|操控|移动|转向|滑行|跑酷|闪避|连招|连击|控制|战斗|操纵|飞行)/.test(token))
  if(name==='fast')warn('快节奏限定',/瞬间[，、]|反应时间/.test(token+right)
    ||(/快节奏|节奏紧凑/.test(token)&&!/(?:反应|操作|躲避|翻滚|瞬间|时间|分钟|闪避|移动)/.test(near)))
  if(name==='calm')warn('舒缓对象',/(?:进入|入门|乐曲|曲目|音乐|演奏)/.test(token))
  if(name==='turns'||name==='triples')warn('类型标签',!/每回合|每一?个?回合|移动|点击|交换|排列|消除|选择|决策/.test(near))
  if(name==='pipe'||name==='momentum')warn('抽象名词',/命运|量表/.test(token+right))
  return issues
}

export function simulate(audit,controls,synthetic,getText) {
  const real=audit.flatMap(a=>a.marks.map((m,i)=>({pos:a.n,first:i===0,check:m.check,reasons:flags(getText(a),m)})))
  const alerts=real.filter(row=>row.reasons.length)
  const spread=rows=>Object.fromEntries(['X','R','Q','D','U'].map(k=>[k,rows.filter(r=>r.check===k).length]))
  const controlsFlagged=[]
  for(const c of controls){
    const match=c.marks.find(m=>m.name===c.old[0].name)
    if(match&&flags(getText(c),match).length)controlsFlagged.push(match.name)
  }
  const fails=synthetic.filter(c=>c.result==='leak')
  const retained=synthetic.filter(c=>c.result==='retained')
  const reject=(text,[name,at,size])=>flags(text,{name,at,size}).length>0
  const residual=fails.filter(c=>c.hits.some(hit=>!reject(c.text,hit)))
  const newlyMissed=retained.filter(c=>reject(c.text,c.hits.find(h=>h[0]===c.focus)))
  const bySignal={}
  for(const r of new Set(alerts.flatMap(a=>a.reasons)))bySignal[r]=spread(alerts.filter(a=>a.reasons.includes(r)))
  return {summary:{allFlagged:spread(alerts),topFlagged:spread(alerts.filter(a=>a.first)),
    affectedGood:alerts.filter(a=>a.check==='D').map(a=>a.pos),controlsFlagged,
    remainingNegatives:residual.length,newlyMissed:newlyMissed.map(c=>c.line)},
    bySignal,alerts,unflaggedX:real.filter(a=>a.check==='X'&&!a.reasons.length).map(a=>a.pos),
    remainingCases:residual.map(c=>c.line)}
}
