// 仅登记当前 production 可运行、且生产流程允许的取值。UI 搜索词不参与生产绑定。
// 运行端只需要本文件。不读取作品目录、封面、用户输入代码或 DOM。
const all = ['route', 'garden', 'grid']
const groups = {engine:'玩法', chain:'规则', forgiving:'规则', target:'目标', palette:'配色', pace:'节奏'}

function describe(tag, field, value, label, short, words, effect, condition, test) {
  return {
    tag, field, value, label, short, category: groups[field],
    path: ['engine','chain'].includes(field) ? field : 'params.' + field,
    engines: field === 'engine' ? [tag] : all,
    requires: tag === 'chain' ? ['forgiving'] : [],
    conflicts: tag === 'chain' ? ['strict'] : tag === 'strict' ? ['chain'] : [],
    keywords: words.split(' '), effect, condition, test,
  }
}
function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freeze(child)
    Object.freeze(value)
  }
  return value
}

export const capabilities = freeze([
  describe('route','engine','route','航线控速','航线',
    '选路 选道 换道 选航道 穿环 光环 闯关 速度 航速 加速 减速 岔路 航行 飞行 控制速度',
    '看清光环的要求，选对航道，再切换快慢。穿环时两项都要对。',
    '只提供左右两道、两档速度和固定的光环顺序，不能自由驾驶或漂移。',
    '先选左道，保持慢行。通过第一环后，换到右道并切到快行。'),
  describe('garden','engine','garden','果园配货','配货',
    '果市 摘果 配单 交货 水果 果子 采收 采摘 订单 交单 装篮 接单 发货 手动发货 经营 计时 倒计时 放回 金币',
    '照订单把水果装进篮子，配齐后手动发货。每交一单，金币和进度都会增加。',
    '摘下第一颗开始计时，不能关掉倒计时。每篮最多四颗，可以放回，没有种植或自动交货。',
    '先装一颗莓果和一颗雪梨，确认进度还没变。点发货后应得 7 枚金币。'),
  describe('grid','engine','grid','方格收集','方格',
    '格子 走格子 走格 走棋盘 棋盘 格子收集 解谜 晶石 拾取 收集 规划 步数 退一步 裂石 绕路 寻路 格子规划',
    '在五行五列的棋盘上避开裂石，用有限步数收齐晶石。',
    '只能上下左右走一格，可以退一步。地图固定，不能导入关卡或推动箱子。',
    '从起点向上走两格，拿到晶石。退一步，观察晶石、位置和步数一起还原。'),
  describe('chain','chain',true,'连胜保护','连胜保护',
    '护盾 保护 连胜 连赢 连续拿两分 两连胜 抵消一次错误 连击奖励 连续成功 连续得分 连胜奖励 连续两次成功 连得两分 抵消失误 免错 失误保护 连赢两次',
    '连续得分两次，换一次护盾。下次失误先消耗护盾，保留重试次数。',
    '只和允许重试搭配。护盾最多存一层，失误后连胜归零，重新开局也会清空。',
    '连续得两分后故意失误一次，检查护盾是否归零，重试次数是否仍为两次。'),
  describe('forgiving','forgiving',true,'允许重试','可重试',
    '容错 宽容 新手 失误 重来 两次重试 容易 简单点 太难 再试一次 高容错 降低难度',
    '每局带两次重试机会。失误后从当前目标继续，之前的得分保留。',
    '重试次数固定为两次，不能无限续玩。可再加一层连胜保护。',
    '连续失误两次仍能继续，无护盾时第三次失误结束本局。'),
  describe('strict','forgiving',false,'失误即败','失误即败',
    '严格 严格判定 零容错 不可重试 高难 挑战 一次机会 一错就输 一命 不能出错 不要容错',
    '没有额外重试机会。第一次失误就会结束这一局。',
    '与连胜保护互斥。点重玩会从零分重新开始。',
    '尝试一次错误操作，如空篮发货、踩到裂石或走错航道。'),
  describe('calm','pace','calm','舒缓节奏','舒缓',
    '舒缓 慢 慢一点 慢节奏 放慢 轻松 从容 悠闲 不着急 慢慢玩 太快 宽裕 减压',
    '给下一步留出更多余量。航线移动更慢，订单时间更长，方格允许多绕几步。',
    '各玩法只提供两档。舒缓配货仍需计时，方格仍有步数限制。',
    '切换到明快，对照初始步数、订单时限或航行时间。'),
  describe('brisk','pace','brisk','明快节奏','明快',
    '明快 快 快节奏 快一点 加快 紧凑 紧张 刺激 高速 加速 太慢 时间压力 快速决策',
    '缩短反应时间或减少可用步数，让选择更紧凑。',
    '只改变航行时间、订单时限或步数余量，不会加上新的移动方式。',
    '切回舒缓，对照同一目标下的时间或步数。'),
  ...[
    ['dusk','暮色','黄昏 夕阳 晚霞 暮光 傍晚 橙紫 落日 暖色','深蓝和珊瑚橙，配薄荷色高光'],
    ['mint','薄荷','薄荷绿 绿色 田园 青绿 清新 浅绿 草绿 清爽','青蓝和浅黄，搭配草木绿'],
    ['neon','霓虹','霓虹灯 荧光 电光 赛博配色 蓝紫 紫色 亮粉','深紫和亮粉，搭配明亮的青色'],
    ['ink','墨线','水墨 黑白 纸墨 墨色 米白 朱红 深色描边','米白和深墨，配朱红重点色'],
  ].map(([tag,label,words,tone]) => describe(tag,'palette',tag,label+'配色',label,words,
    '采用'+tone+'，同步改变场景与操作区的颜色。',
    '三种玩法可用。只替换原创绘制的色板，不生成新模型、角色或原作画面。',
    '保持其他条件不动，切换另一种配色，比较画面与按钮的颜色。')),
  ...[[3,'short','短局 速通 三个目标 3个 3单 3颗 3环 三单 短一点'],
      [5,'normal','标准局 五个目标 5个 5单 5颗 5环 五单 默认目标'],
      [7,'long','长局 七个目标 7个 7单 7颗 7环 七单 多玩一会 长一点']].map(([n,tag,words]) =>
    describe(tag,'target',n,n+' 个目标',String(n),words,
      '通过 '+n+' 道光环、完成 '+n+' 笔订单或收齐 '+n+' 颗晶石后获胜。',
      '目标只有 3、5、7 三档。数量不代表关卡数、时间或重试次数。',
      '拿到第 '+(n-1)+' 分时还要继续，第 '+n+' 分才会出现胜利画面。')),
])

export const coverage = freeze(Object.fromEntries(capabilities.map(x => [x.tag,x])))
// 供生产侧逐项对照，结构与 production/pipeline/decision.mjs 中的词典相同。
export const tagMap = freeze(Object.fromEntries(capabilities.map(x => [x.tag,[x.field,x.value]])))
export const defaults = freeze({palette:'dusk',pace:'calm',forgiving:true,target:5})

/** 仅接受白名单内的规范 tag 或已登记时刻。原作标签、排除项及未知值不触发绑定。 */
export function getCoverage(input) {
  if (typeof input !== 'string') {
    if (!input || typeof input !== 'object' || Array.isArray(input) || input.sourceTag ||
        (input.priority !== undefined && !['prefer','must'].includes(input.priority))) return null
    input = input.tag
  }
  return typeof input === 'string' && Object.hasOwn(coverage,input) ? coverage[input] : null
}

/** 只处理已经确定要同时采用的正向标签。出现缺口或冲突时 plan 一律为空。 */
export function resolveTags(inputs) {
  if (!Array.isArray(inputs)) throw new TypeError('请传入标签数组')
  const matched = [], unmapped = [], conflicts = []
  const chosen = new Map()
  for (const input of inputs) {
    const item = getCoverage(input)
    if (!item) {
      const label = [input?.label,input?.tag,input].find(x => typeof x==='string' && x)
      unmapped.push(label || '未登记的标签')
      continue
    }
    if (matched.includes(item.tag)) continue
    matched.push(item.tag)
    const prev = chosen.get(item.field)
    if (prev) conflicts.push(prev.label+'和'+item.label+'只能选一项。')
    else chosen.set(item.field,item)
  }
  if (chosen.has('chain') && matched.includes('strict')) conflicts.push('连胜保护需要允许重试，不能和失误即败一起用。')
  const status = conflicts.length ? 'conflict' : unmapped.length ? 'unmapped' : !chosen.has('engine') ? 'needs-engine' : 'ready'
  let plan = null
  if (status === 'ready') {
    const params = {...defaults}
    for (const [field,item] of chosen) if (Object.hasOwn(params,field)) params[field] = item.value
    plan = {engine:chosen.get('engine').value,params}
    if (chosen.has('chain')) plan.chain = true
  }
  return {status,plan,matched,unmapped,conflicts}
}

// 每个配置有稳定地址，只有通过条件检查的组合才会进入浏览页。
function enumerate() {
  const rows = []
  const tags = field => capabilities.filter(c=>c.field===field).map(c=>c.tag)
  for (const engine of tags('engine'))
    for (const palette of tags('palette'))
      for (const pace of tags('pace'))
        for (const rule of [['forgiving'],['forgiving','chain'],['strict']])
          for (const target of ['normal','short','long']) {
            const set = [engine,palette,pace,...rule,target]
            const {plan} = resolveTags(set)
            if (plan) rows.push({id:set.join('-'),tags:set,plan})
          }
  return freeze(rows)
}
export const variants = enumerate()
export function listVariants(tags=[]) {
  if (!Array.isArray(tags)) throw new TypeError('请传入标签数组')
  const required = tags.map(t=>getCoverage(t)?.tag)
  return variants.filter(v => required.every(t=>v.tags.includes(t)))
}

/** 仅用于发现候选项。返回值不证明输入的整句话已被支持。 */
export function findCapabilities(query='', category='') {
  const split = String(query).normalize('NFKC').toLowerCase().trim().split(/[\s、，,。+\/]+/).filter(Boolean)
  const rank = (c,p) => {
    if ([c.tag,c.label,c.short].includes(p)) return 9
    if (c.keywords.includes(p)) return 7
    if ([c.label,c.category,c.tag,...c.keywords].some(w=>w.includes(p))) return 5
    if ([c.label,c.short,...c.keywords].some(w=>w.length>=2 && p.includes(w))) return 3
    return 0
  }
  return capabilities.filter(c=>!category || c.category===category)
    .map(item=>({item,score:split.reduce((s,p)=>s+rank(item,p),0)}))
    .filter(r=>!split.length || r.score).sort((a,b)=>b.score-a.score).map(r=>r.item)
}
