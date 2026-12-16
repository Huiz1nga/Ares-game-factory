// English, attributed body prose only. No IDs, titles, tags or external calls.
// The constraint can be a tool, material, parameter or ordering. Never infer a price.
const registry = new Map()
function add(code, order, grammar, fact, relation, question, alternative = null) {
  if (registry.has(code)) throw new Error('重复规则')
  registry.set(code, {code, order, pattern: new RegExp(grammar, 'du'), fact, relation, question, alternative})
}
const subject = String.raw`(?:^|[.!] )(?:(?:you|players?) (?:can |must |have to )?)?`
const target = String.raw`(?:an? |the |your |our |their |some )?(?:own |new |ideal |existing |different |special |entire ){0,2}`
const doTo = String.raw` (?:to |and |in order to |so (?:you|players) can )`
const triple = 'action constraint feedback'
const rx = String.raw
add('open-route', triple,
  subject + rx`((?:break(?: through)?|clear|tear down|remove|smash|demolish|knock down) `+target+
  rx`(?:walls?|obstacles?|barriers?|rocks?|blockades?|debris)) (?:using|with) ((?:[a-z-]+ ){0,4}(?:vehicles?|tools?|machines?|equipment|abilities|power|skills?))`+
  doTo+rx`((?:open(?: up)?|create|make|unlock|reveal) `+target+rx`(?:shortcuts?|paths?|routes?|passages?|access))\b`,
  '借助工具清除障碍，打开可走的新路线。','工具与通路','要保留改变通路的操作，还是只规划通行次序？',
  ['logic.switch','只取先改通路再通过，改成顺序踏板控制桥。','没有自由拆建。'])
add('gather-expand', triple,
  rx`(?:^|[.!] |(?:with (?:your |some )?friends|alone|solo), )(?:you (?:can |must )?)?(gather|collect|salvage|harvest|scavenge) `+
  target+rx`((?:floating |building |raw )?(?:debris|resources|materials|scraps?|timber|wood|supplies))(?: to survive, | to | and (?:then )?| for )((?:expand|extend|enlarge|upgrade) `+
  target+rx`(?:base|camp|settlement|house|shelter|raft|farm|platform|workshop|village))\b`,
  '收集材料并扩建据点。','材料与扩建','要保留采集后扩建的顺序吗？',
  ['workshop.sweep','只取采集与扩建，改为投入木料建仓。','不保留原场景或求生系统。'])
add('mix-skills', triple,
  subject+rx`((?:combine|mix|pair|blend) (?:abilities|skills|talents|powers)) (from (?:two|many|different|multiple|several|various) (?:classes|characters|roles|schools|trees|specializations))`+
  doTo+rx`((?:create|build|craft|customize|form|shape) `+target+rx`(?:character |team |skill )?(?:build|character|loadout|combination|team))\b`,
  '把不同职业或流派的能力混合成一套配置。','可组合的能力来源','必须能跨职业组合能力吗？目前不能照搬技能系统。')
add('fast-answer', triple,
  rx`(?:^|[.!] )((?:one |a )?player (?:draws|sketches|acts)(?: while| and) (?:the )?(?:others|other players|teammates) (?:try to )?guess `+
  target+rx`(?:correct )?(?:word|phrase|answer|prompt))\. (the (?:faster|quicker|sooner) (?:the )?(?:word|answer|prompt|phrase) is (?:guessed|identified) correctly),? (the more (?:points|rewards|stars) (?:you|they|players) (?:earn|get|receive))\b`,
  '一人出题，其他人猜对越快得分越高。','答对与用时','是否必须多人实时猜题和按速度计分？目前缺少这两个环节。')
add('vary-parameter', triple,
  rx`(?:^|[.!:] |, )(change|alter|adjust|vary) (the (?:tilt|angle|inclination|axial tilt|axis)) (?:and |to )((?:shift|change|alter|reverse|affect) (?:the )?(?:climate|seasons|seasonal cycle))\b`,
  '调节倾斜参数，观察季节或气候随之变化。','输入参数与环境变化','是否需要环境跟随参数动态变化？当前没有这类模拟。')
add('outfit', triple,
  rx`(?:^|[.!] | and )((?:develop|train|improve|raise|hone) `+target+rx`(?:skills?|expertise|techniques?)) (?:to |and )(?:apply them (?:in |to ))?((?:setting up|set up|assembling|assemble|preparing|prepare) (?:any (?:kind|type) of )?`+
  target+rx`fishing (?:rig|gear|tackle)) and (catch(?:ing)? `+rx`(?:that |a |the )?(?:special |prize |rare |big )?(?:fish|trophy|catch))\b`,
  '练习技巧，配置渔具后尝试获得渔获。','技能和装备配置','要保留配置渔具还是只保留收集成果？当前没有垂钓模拟。')
add('home-furnish', triple,
  rx`(?:^|[.!] )(?:(?:decorate|personalize|customize|make) `+target+rx`(?:place|room|house|home|base)(?: yours)? by )?(collect(?:ing)?|gather(?:ing)?|find(?:ing)?|unlock(?:ing)?) `+
  target+rx`((?:furniture|decorations|ornaments|furnishings)(?: and (?:trinkets|decorations|accessories|ornaments))?) to ((?:decorate|furnish|personalize|spruce (?:it )?up|customize)(?: `+
  target+rx`(?:home|room|base|house))?)\b`,
  '收集摆设，装饰自己的空间。','摆设与布置','只取收集摆设后的布置，不做完整清洁或家园模拟，可以吗？',
  ['collect.sweep','只取布置，用空位放物和邻接搭配计分。','邻接计分是新增设计，没有长线家园或清洁流程。'])
add('replenish', triple,
  subject+rx`(find|gather|collect|forage for|consume|eat|use) `+target+
  rx`(food|berries|fruit|meals|rations|supplies|herbs) to ((?:restore|recover|replenish|boost) (?:from )?(?:your )?(?:injuries|injury|health|strength|energy|stamina))\b`,
  '寻找补给，恢复身体状态。','补给与恢复','补给是用来恢复状态，还是维持探索的余量？',
  ['traverse.sweep','只取途中补给，在路上补充灯油。','用灯油代替身体状态，没有伤病或物品背包。'])
add('cross-gap', triple,
  rx`(?:^|[.!] |, )(?:you (?:can |must )?)?(use|take|ride|deploy|build) `+target+rx`(zip[ -]?lines?|bridges?|ropes?|gliders?|rafts?|ladders?) to ((?:cross|traverse|span|climb|bridge) `+target+rx`(?:crevasses?|gaps?|rivers?|chasms?|ravines?|cliffs?))\b`,
  '使用通行工具，越过地形阻隔。','地形与工具','跨越障碍必须能自由用工具吗？目前没有这种物理交互。')
add('voice-input', 'action feedback constraint',
  rx`(?:^|[.!] | - )(use (?:your |the )?(?:own )?(?:voice|microphone|spoken words|voice commands)) to ((?:cast|trigger|activate|perform|invoke) (?:[a-z-]+ ){0,2}(?:spells?|actions?|commands?|incantations?|powers?|magic)) (?:[-—] |and )((?:clear |precise )?(?:pronunciation|enunciation|articulation|speech|diction) (?:is (?:essential|important|required)|matters))\b`,
  '用语音触发动作，发音会影响操作。','语音与发音','是否必须听懂玩家发音？当前没有语音识别。')
add('scale-session', triple,
  rx`(?:^|[.!] )(?:each time |when )?(?:a |the )?(?:host|player) (?:starts|creates) (?:a |the )?(?:session|match|game|room), (?:they |you )?(choose|select|pick)s? (?:a |the )?((?:\d{1,2}\+?[ -]player(?:s)?(?:, | or | and | )){2,4}(?:version of the )?(?:world|level|map|mode|session))\. (?:some |the )?((?:things in the |parts of the )?(?:world|map|level|rules|puzzles) (?:change|changes|adjust|adjusts|adapt|adapts) (?:to (?:adapt to |match )?|based on |according to )(?:each of |the )?(?:these |your |this |those )?(?:choices?|selections?|settings?|group size|player count))\b`,
  '开局选择参与人数档位，场景按选择调整。','人数和关卡变化','需要人数改变实际关卡，还是只要选择难度？目前没有多人分档。')
add('development', 'feedback action constraint',
  rx`\b(?:training|coaching|practice) (?:sessions? )?(?:[a-z-]+ ){0,7}((?:improve|develop|advance|grow) (?:your |the )?(?:players|team|athletes|roster|squad))[^.!?]{0,50}\. (?:[^.!?]{0,65}?, )?you(?:'ll| will)? (?:now )?(?:need to |must |have to )?(balance (?:their |the |your )?long[- ]term (?:individual |team |player )?(?:training|practice|development)(?: [a-z-]+){0,5}?) (?:with|against) ((?:your |the )?(?:short[- ]term|immediate) (?:[a-z-]+ ){0,4}(?:matches|results|wins|victories|games|tournaments))\b`,
  '安排训练提升成员能力，同时要顾及眼前的比赛成绩。','训练成长与短期成绩','是否接受把训练和近期比赛的取舍简化为训练与任务体力的取舍？',
  ['quest.pulse','只借训练与近期任务的安排，在冒险前分配体力与休息。','没有赛程、战术和球员成长模拟。'])

// An input paragraph belongs to a single attested body section. No fuzzy tag joins.
export function normalize(text) {
  if (typeof text !== 'string' || text.length > 16000) return ''
  return text.normalize('NFKC').replace(/[’‘]/g, "'").replace(/[‐‑]/g, '-').replace(/\s+/gu,' ').trim().toLowerCase()
}
const veto = /\b(?:not|no (?:more|way|longer|player|plan|ability|option|change|effect|impact|such|access|result)|never|neither|without|instead of|rather than|can't|cannot|unable|isn't|doesn't|won't|didn't|aren't|used to|removed|scrapped|wish|hop(?:e|ing)|future|coming|soon|could|would|should|imagine|suggestion|rumou?r|trailer|preview|review|if|unless|perhaps|suppose|dreams?|fictional|fan[- ]?made|myth|concept|rumor|proposed|may|hypothetical|feature request|missing|requesting|reject|deny|denied|untrue|pretend|someday|coming soon|npcs?|bots?|ai|enemy|enemies|opponents?|rivals?|villains?|monsters?|competitors?|villagers?|spectators?|companions?|assistants?|robots?|computers?|automatic(?:ally)?|scripted|cutscene|developers?|designer|modders?|fans?|tutorial video|watch (?:a|the|others|our|videos?|them|him|her)|movie|fiction|novel|metaphor|real life|sign up|pre[- ]?order|buy now|sale|discount|newsletter|sponsor|limited time|dlc|wishlist|download|latest patch|demo|rating|other games|best games)\b|[?“”"<>]|[\u3400-\u9fff]|https?:/u
export function describe(code) {
  const r=registry.get(code)
  if (!r) return null
  const {fact, relation, question, alternative}=r
  const bridge=alternative ? {pick:'~'+alternative[0],adaptation:alternative[1],omits:alternative[2]} : null
  return {code,fact,relation,question,bridge,auto:false,decision:'confirm'}
}
export function extract(text) {
  const normalized=normalize(text)
  if (!normalized || normalized.length>1200 || veto.test(normalized)) return []
  const results=[]
  for (const {code,pattern,order} of registry.values()) {
    const match=pattern.exec(normalized)
    if (!match || match[0].length>380) continue
    const head=normalized.slice(0,match.index+match[0].length)
    const sentence=head.slice(Math.max(head.lastIndexOf('.',match.index-1),head.lastIndexOf('!',match.index-1))+1)
    if (/\bno\b/.test(head) || /\b(?:don't|might|let them|he|she|they can)\b/.test(sentence)) continue
    const spans={}
    order.split(' ').forEach((field,i)=>{spans[field]=match.indices[i+1]})
    // A sentence suffix can reverse an apparent positive or mark an unrealized goal.
    if (/\b(?:but|except|actually|unfortunately|only in|in theory|is false|is wrong|incorrect|does nothing|cancelled|fictional|in a video|in reality|unavailable|impossible|planned)\b/.test(normalized)) continue
    results.push({code,spans})
  }
  return results
}

