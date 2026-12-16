// The scene gets seven validated values only. Archive prose is for attribution.
const engines = {
  drive: {
    name: '弯道驾驶',
    action: '车辆自动前进，左右转向过弯',
    motion: '转向',
    tips: {sweep:'长弧顺行时保持小幅转向', switch:'交替折返时看准下一处弯道再换向', pulse:'疏密交替时留意连续弯道的间距'},
    titles: {alpine:'雪脊回线', dusk:'长风沙道', neon:'灯河弯道', ink:'松烟盘山路'},
  },
  jump: {
    name: '平台跳跃',
    action: '左右移动，按跳跃键或向上起跳，落到下一块平台',
    motion: '移动',
    tips: {sweep:'长弧顺行时顺着平台方向连跳', switch:'交替折返时先看落点在哪一侧', pulse:'疏密交替时按平台间距选择起跳点'},
    titles: {alpine:'攀上雪线', dusk:'逐日沙阶', neon:'霓光天台', ink:'踏石入云'},
  },
  fly: {
    name: '自由滑翔',
    action: '上下左右调整方向，穿过沿途的门，按动作键滑翔加速',
    motion: '变向',
    tips: {sweep:'长弧顺行时沿弧线穿门', switch:'交替折返时提前瞄准下一道门', pulse:'疏密交替时在门距较长处加速'},
    titles: {alpine:'越岭听风', dusk:'飞过金沙', neon:'城市上空的信', ink:'云隙过江'},
  },
}

const worlds = {
  alpine: '雪岭，冷光勾出起伏的雪峰',
  dusk: '暖色沙海，沙丘在斜光下层层延伸',
  neon: '夜色都市，灯光沿高低楼群铺开',
  ink: '水墨江山，远近山脊由浓转淡',
}
const patterns = {sweep:'长弧顺行', switch:'交替折返', pulse:'疏密交替'}
const feels = {
  flow: motion => `平顺宽容，${motion}手感与默认一致`,
  snap: motion => `灵敏快响应，${motion}时反应更快`,
  weight: motion => `惯性厚重，${motion}时要预留回稳距离`,
}
const difficultyNames = {easy:'简单', normal:'普通', hard:'困难'}
const roles = ['玩法','画面','操控']
const features = ['play','art','touch']
const has = (table,key) => typeof key === 'string' && Object.hasOwn(table,key)
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value)

// Read plain data only. Do not follow source URLs, evaluate accessors, or
// turn a title, a source string, or a missing role into a gameplay default.
function field(object,key) {
  return Object.getOwnPropertyDescriptor(object,key)?.value
}

function text(value) {
  if (typeof value !== 'string') return ''
  return value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/gu,' ')
    .replaceAll('<','＜').replaceAll('>','＞').trim()
}

// Some catalogues store short feature descriptions or limits as lists.
function prose(value) {
  if (!Array.isArray(value)) return text(value)
  return Object.keys(value).filter(key=>/^\d+$/.test(key))
    .map(key=>text(field(value,key))).filter(Boolean).join('、')
}

function readRow(value,index) {
  if (!record(value)) return null
  const id = field(value,'id')
  const title = text(field(value,'title'))
  return {
    id: Number.isSafeInteger(id) ? String(id) : text(id),
    name: title ? `《${title}》` : `第 ${index+1} 款`,
    engine: field(value,'engine'), pattern: field(value,'pattern'),
    world: field(value,'world'), feel: field(value,'feel'),
    feature: prose(field(value,features[index])),
    limit: prose(field(value,'limit')),
  }
}

function settings(options,block) {
  if (!record(options)) {
    block('关卡选项的格式无效。','请用对象指定难度、目标和种子，或省略选项。')
    return {}
  }
  const difficulty = field(options,'difficulty')
  const seed = field(options,'seed')
  const target = field(options,'target')
  if (difficulty !== undefined && !has(difficultyNames,difficulty))
    block('难度不在支持范围内。','请选择简单、普通或困难。')
  if (seed !== undefined && !(Number.isInteger(seed) && seed>=1 && seed<=9999))
    block('关卡种子无效。','请填入 1 到 9999 的整数种子。')
  if (target !== undefined && ![3,5,7].includes(target))
    block('目标分数无效。','请选择 3、5 或 7 分。')
  return {difficulty:difficulty ?? 'normal', seed:seed ?? 1, target:target ?? 5}
}

const supports = [
  row => has(engines,row.engine) && has(patterns,row.pattern),
  row => has(worlds,row.world),
  row => has(feels,row.feel),
]

// Suggest a complete ordering only if all three placements work. Try a
// single pair swap before a three-way rotation. Never apply the suggestion.
function suggestOrder(rows) {
  const orders = [[1,0,2],[2,1,0],[0,2,1],[1,2,0],[2,0,1]]
  const order = orders.find(ids => ids.every((id,slot)=>supports[slot](rows[id])))
  if (!order) return ''
  const [a,b,c] = order.map(i=>rows[i])
  return `也可手动按第 ${order.map(i=>i+1).join('、')} 行重排。${a.name}提供${engines[a.engine].name}，${b.name}提供画面，${c.name}提供操控。`
}

function contributions(rows,ready) {
  const engine = rows[0] && supports[0](rows[0]) ? engines[rows[0].engine] : null
  return roles.map((role,i)=>{
    const row = rows[i]
    if (!row?.id) return role+' · 请补选档案'
    const source = role+' · '+row.name+(row.feature ? `「${row.feature}」` : '')
    if (!supports[i](row)) return source+' · 暂不能提供此项'
    const lead = ready ? ' → ' : ' · 候选为'
    if (i===0) return source+lead+engine.name+'，'+patterns[row.pattern]
    if (i===1) return source+lead+worlds[row.world]
    return source+lead+feels[row.feel](ready ? engine.motion : '操控')
  })
}

/**
 * Compose a new JSON result without mutating rows, selecting replacements,
 * or carrying archive text into config. Only status === 'ready' has a config.
 */
export function compose(rows, options={}) {
  const errors = [], alternatives = []
  const block = (why,fix) => {
    errors.push(why)
    if (fix && !alternatives.includes(fix)) alternatives.push(fix)
  }
  const list = Array.isArray(rows) ? rows : []
  if (list.length!==3)
    block('需要正好三款不同的档案。','请按玩法、画面、操控各选一款。')
  const selected = roles.map((_,i)=>readRow(field(list,i),i))
  const seen = new Map()
  selected.forEach((row,i)=>{
    if (!row?.id) {
      block(`第 ${i+1} 行缺少有效的${roles[i]}档案。`,`请在第 ${i+1} 行重新选择${roles[i]}来源。`)
    } else if (seen.has(row.id)) {
      const previous = seen.get(row.id)
      block(`第 ${previous+1} 行和第 ${i+1} 行重复使用了同一档案。`,`请为${roles[previous]}或${roles[i]}换一款不同的作品。`)
    } else seen.set(row.id,i)
  })

  const [a,b,c] = selected
  const canReorder = !errors.length
  if (a?.id && !has(engines,a.engine))
    block(`第 1 行${a.name}尚无可执行玩法。`,'请把第一款换成支持弯道驾驶、平台跳跃或自由滑翔的档案。')
  else if (a?.id && !has(patterns,a.pattern))
    block(`第 1 行${a.name}没有可用的关卡排列。`,'请为玩法选择带长弧顺行、交替折返或疏密交替的档案。')
  if (b?.id && !supports[1](b))
    block(`第 2 行${b.name}尚无可用场景。`,'请选择带雪岭、暖色沙海、夜色都市或水墨江山的画面档案。')
  if (c?.id && !supports[2](c))
    block(`第 3 行${c.name}尚无可用手感。`,'请选择带平顺、灵敏或惯性操控的档案。')
  if (canReorder && errors.length) {
    const suggestion = suggestOrder(selected)
    if (suggestion) alternatives.push(suggestion)
  }
  const settingsOnly = settings(options,block)
  const ready = !errors.length
  const limits = selected.flatMap((row,i)=>row?.limit ? [`${roles[i]} · ${row.name} · ${row.limit}`] : [])
  const details = {contributions:contributions(selected,ready),gaps:[...errors,...limits],alternatives}
  if (!ready) {
    return {status:'blocked',config:null,title:'三款参考待调整',
      summary:errors[0]+'暂不能开局，所选顺序未改变。',...details}
  }

  const config = {engine:a.engine,world:b.world,feel:c.feel,pattern:a.pattern,...settingsOnly}
  const game = engines[config.engine]
  const summary = `${game.action}。${game.tips[config.pattern]}。${difficultyNames[config.difficulty]}难度，目标 ${config.target} 分。仅借三款作品的特征，玩法与场景均为简化版。`
  return {status:'ready',config,title:game.titles[config.world],summary,...details}
}
