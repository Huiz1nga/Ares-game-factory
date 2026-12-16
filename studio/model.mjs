export const engines = {
  route: ['极光航线', '想在岔路选航线，控制速度，节奏慢一点，允许失误。'],
  garden: ['田园小店', '想采摘水果，按订单配货，画面用薄荷绿。'],
  grid: ['方格谜境', '想走格子解谜，收集 3 个目标，走错还能重试。']
}
export const controls = {
  palette: ['配色', [['dusk','暮色'],['mint','薄荷'],['neon','霓虹'],['ink','墨线']]],
  pace: ['节奏', [['calm','舒缓'],['brisk','明快']]],
  forgiving: ['失误后', [[true,'允许重试'],[false,'严格判定']]],
  target: ['目标数', [[3,'3'],[5,'5'],[7,'7']]]
}
export const labels = {prefer:'想要', must:'锁定', exclude:'排除'}
export const kinds = {play:'玩法', feel:'手感', art:'画面', rule:'规则'}
export const MAX_TEXT = 500
const tagParams = {
  mint:['palette','mint'], ink:['palette','ink'], neon:['palette','neon'], dusk:['palette','dusk'],
  calm:['pace','calm'], brisk:['pace','brisk'], strict:['forgiving',false],
  forgiving:['forgiving',true], short:['target',3], long:['target',7]
}

export function display(key, value) {
  return controls[key][1].find(([v]) => v === value)?.[1]
}

export function differences(oldParams, params) {
  return Object.entries(controls).flatMap(([key,[name]]) =>
    oldParams[key] === params[key] ? [] : [name + ' ' + display(key,oldParams[key]) + ' → ' + display(key,params[key])])
}

function normalize(s) {
  return s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'')
}
export function findGames(games, {query='', platform='', store='', momentsOnly=false}) {
  const q = normalize(query)
  return games.filter(g => (!platform || g.platforms.includes(platform))
    && (!store || g.stores.includes(store)) && (!momentsOnly || g.moments.length))
    .map(game => {
      const names = [game.title,game.en,...game.aliases].map(s => normalize(s || ''))
      const texts = [game.genre,game.group,game.summary,game.year,...game.platforms,...game.stores,
        ...game.moments.flatMap(m => [m.label,m.description,kinds[m.kind]])]
      const rank = !q ? 0 : names.includes(q) ? 3 : names.some(n=>n.includes(q)) ? 2
        : texts.some(s=>normalize(String(s)).includes(q)) ? 1 : -1
      return {game,rank}
    })
    .filter(({rank}) => rank >= 0)
    .sort((a,b) => b.rank - a.rank || Number(!!b.game.moments.length) - Number(!!a.game.moments.length))
    .map(({game}) => game)
}

export function resolve(games, pick) {
  const game = games.find(g => g.id === pick.gameId)
  const moment = game?.moments.find(m => m.id === pick.momentId)
  return moment ? {game, moment, priority:pick.priority} : null
}

export const count = picks => new Set(picks.map(p => p.gameId)).size

// Replacing a priority must not reorder equally weighted moments.
export function change(picks, gameId, momentId, priority) {
  const idx = picks.findIndex(p=>p.gameId===gameId && p.momentId===momentId)
  const next = [...picks]
  if (priority === null) {
    if (idx !== -1) next.splice(idx,1)
  } else {
    if (!Object.hasOwn(labels,priority)) throw new Error('无效的时刻选择')
    next[idx === -1 ? next.length : idx] = {gameId,momentId,priority}
  }
  if (count(next)>3) throw new Error('最多参考 3 款作品。请先在已选中移除一款。')
  return next
}

// The compiler handles conflicts in the proposal. Apply the same limits to later edits.
export function blocked(games, picks, key, value) {
  for (const pick of picks) {
    const ref = resolve(games,pick)
    if (!ref) return '参考有变动，请重新选择'
    const [field, setting] = tagParams[ref.moment.tag] || []
    if (key === field && ((pick.priority==='must' && setting!==value)
      || (pick.priority==='exclude' && setting===value))) {
      return '已' + labels[pick.priority] + '「' + ref.moment.label + '」'
    }
  }
  return ''
}

export function project() {
  return {text:'', picks:[], cover:'route', editions:[], current:0, engine:null}
}

export const isParams = p => !!p && Object.keys(controls).every(k => display(k,p[k])!==undefined)

export function makePlan(draft, games, compile) {
  const {text, picks} = draft
  const plan = compile({text,picks:picks.map(p=>({...p}))})
  const conflicts = [...plan.conflicts]
  const ready = Object.hasOwn(engines,plan.engine) && isParams(plan.params)
  if (ready && !conflicts.length) {
    for (const key of Object.keys(controls)) {
      const reason = blocked(games,picks,key,plan.params[key])
      if (reason) conflicts.push(reason + '，请调整参考或原话。')
    }
  }
  return {...plan, conflicts, playable:ready && !conflicts.length}
}

export function restore(data, games) {
  if (typeof data?.text!=='string' || data.text.length>MAX_TEXT || !Array.isArray(data.picks)
    || !Object.hasOwn(engines,data.cover) || !Array.isArray(data.editions)
    || (data.engine!==null && !Object.hasOwn(engines,data.engine))) return null
  const draft = {...project(),text:data.text,cover:data.cover,engine:data.engine}
  if(data.choice==='route'||data.choice==='deck')draft.choice=data.choice
  for (const p of data.picks) {
    if (!p || !resolve(games,p) || !Object.hasOwn(labels,p.priority)) return null
    try { draft.picks = change(draft.picks,p.gameId,p.momentId,p.priority) } catch { return null }
  }
  if (draft.picks.length!==data.picks.length) return null
  if (data.editions.length) {
    if (!data.engine || !Number.isInteger(data.current) || !data.editions[data.current]) return null
    for (const p of data.editions) {
      if (!isParams(p) || Object.keys(controls).some(k=>blocked(games,draft.picks,k,p[k]))) return null
      draft.editions.push(Object.fromEntries(Object.keys(controls).map(k=>[k,p[k]])))
    }
    draft.current = data.current
  }
  return draft
}

// Check each possible edit against the same public compiler as the preview.
// This also catches explicit locks and exclusions typed in the original sentence.
const words = {
  palette:['暮色','薄荷绿','霓虹','水墨'],
  pace:['慢节奏','快节奏'], forgiving:['允许重试','严格'],
  target:['目标3个','目标5个','目标7个']
}
export function limits(draft,games,compile,initial) {
  const result = new Map()
  for (const [field,[label,options]] of Object.entries(controls)) {
    for (const [i,[value]] of options.entries()) {
      if (initial[field]===value) continue
      let reason=blocked(games,draft.picks,field,value)
      if (!reason && draft.text) {
        const test=compile({text:draft.text+'\n必须'+words[field][i],picks:draft.picks})
        if (test.conflicts.length || !test.engine || test.params[field]!==value) {
          reason='原话限制了'+label
        }
      }
      if (reason) result.set(field+':'+value,reason)
    }
  }
  return result
}

// Reuse the edit dictionary. Existing settings have lower priority than a new
// instruction, but are kept for every field the player didn't mention.
export function propose(edit, engine, current, restrictions, compile) {
  const action={grid:'走方格',route:'选航线',garden:'配货'}[engine]
  const previous=Object.entries(controls).map(([field,[,options]])=>{
    const i=options.findIndex(([v])=>v===current[field])
    return '最好'+words[field][i]
  })
  const check=compile({text:[action,edit].join('\n'),picks:[]})
  if (check.engine!==engine || check.conflicts.length) return {error:'改玩法请回到创作室。这里可以调整配色、节奏、失误处理和目标数。'}
  const candidate=compile({text:[action,edit,...previous].join('\n'),picks:[]})
  if (candidate.engine!==engine || candidate.conflicts.length) return {error:'请换个说法，或直接点选参数。'}
  for(const key of Object.keys(controls)) {
    const reason=restrictions.get(key+':'+candidate.params[key])
    if (reason) return {error:reason+'。请先回到创作室调整。'}
  }
  return {params:candidate.params,notes:check.gaps}
}
