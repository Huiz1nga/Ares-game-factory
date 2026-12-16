import {games as catalog,compile} from '../../library/database.mjs'
import {getCoverage} from '../../library/capabilities/index.mjs'
import {chooseGame} from '../../production/choice.mjs'
import {createGame,options} from '../../production/rules.mjs'
import {display,resolve} from '../model.mjs'
import {decide} from './decision.browser.mjs'

export const roles=[
  {kind:'play',name:'玩法',tags:['route','garden','grid']},
  {kind:'art',name:'画风',tags:['mint','neon','ink']},
  {kind:'feel',name:'手感',tags:['brisk','strict']}
]
const adapter={games:catalog,compile}
const byId=new Map(catalog.map(g=>[g.id,g]))
function matches(moment,role) {
  if (moment?.kind!==role.kind || !role.tags.includes(moment.tag)) return false
  const capability=getCoverage(moment)
  return !!capability && (capability.field==='engine' || capability.value!==options[capability.field]?.[0])
}
const pick=({game,moment})=>({gameId:game.id,momentId:moment.id,priority:'must'})

// The host can narrow the catalogue or individual moments, never add capabilities.
// Sample games first so a game with more moments gets no extra tickets.
export function poolsFor(games) {
  const maps=roles.map(()=>new Map())
  if (Array.isArray(games)) for (const row of games) {
    const game=byId.get(row?.id)
    if (!game || !Array.isArray(row.moments)) continue
    for (const supplied of row.moments) {
      const index=roles.findIndex(role=>matches(supplied,role))
      if (index<0) continue
      const moment=game.moments.find(m=>m.id===supplied.id)
      if (moment?.tag!==supplied.tag || !matches(moment,roles[index])) continue
      const group=maps[index].get(game.id)??{id:game.id,items:[]}
      if (!group.items.some(i=>i.moment.id===moment.id)) group.items.push({game,moment})
      maps[index].set(game.id,group)
    }
  }
  return maps.map(map=>[...map.values()])
}

function shuffled(values,rng) {
  const copy=[...values]
  for (let i=copy.length-1;i>0;i--) {
    const j=Math.floor(rng()*(i+1))
    ;[copy[i],copy[j]]=[copy[j],copy[i]]
  }
  return copy
}
const any=(items,rng)=>items[Math.floor(rng()*items.length)]

// Match the smallest pool first. Never spin on one title shared by several roles.
export function draw(pools,previous=null,rng=Math.random) {
  const indexes=roles.map((_,i)=>i).sort((a,b)=>pools[a].length-pools[b].length)
  const choices=pools.map(pool=>shuffled(pool,rng))
  const result=[]
  const used=new Set()
  function match(depth,allNew) {
    if (depth===indexes.length) return result.some((g,i)=>g.id!==previous?.[i].game.id)
    const i=indexes[depth]
    for (const group of choices[i]) {
      if (used.has(group.id) || (allNew && group.id===previous?.[i].game.id)) continue
      result[i]=group
      used.add(group.id)
      if (match(depth+1,allNew)) return true
      used.delete(group.id)
    }
    return false
  }
  if (!match(0,true) && !(previous && match(0,false))) return null
  return result.map((group,i)=>group.id===previous?.[i].game.id?previous[i]:any(group.items,rng))
}

export function exchange(pool,rows,i,rng=Math.random) {
  const available=pool.filter(g=>!rows.some(r=>r.game.id===g.id))
  if (!available.length) return null
  // A single swap should change the experience too whenever the subset allows it.
  const different=entry=>entry.moment.tag!==rows[i].moment.tag
  const alternatives=available.filter(g=>g.items.some(different))
  const group=any(alternatives.length?alternatives:available,rng)
  const replacement=any(alternatives.length?group.items.filter(different):group.items,rng)
  return rows.map((row,n)=>n===i?replacement:row)
}

const clean=d=>d.status==='candidate' && !d.reasons.length && !d.questions.length
const actions={
  route:n=>`选航道、控速度，穿过 ${n} 个光环`,
  garden:n=>`按单装水果，完成 ${n} 笔订单`,
  grid:n=>`走方格避开裂石，收集 ${n} 颗晶石`
}

function feel(before,after,tag) {
  const fields={route:['slowMs','每段慢行','秒'],garden:['limitMs','每单限时','秒'],grid:['steps','起始步数','步']}
  const [field,name,unit]=tag==='strict'?['retries','失误后可重试','次']:fields[after.engine]
  const value=s=>s[field]/(unit==='秒'?1000:1)
  if (!(value(before)>value(after))) return null
  return `${name} ${value(before)} → ${value(after)} ${unit}`
}

// Recheck at acceptance as well as at draw time. The same empty text and three
// locked picks go to decide, preview and host. No generated prompt or partial plan.
export function inspect(rows) {
  if (rows?.length!==3 || new Set(rows.map(r=>r.game.id)).size!==3) return null
  const input={text:'',picks:rows.map(pick)}
  if (chooseGame(input).kind!=='standard') return null
  const actual=input.picks.map(p=>resolve(catalog,p))
  if (actual.some((ref,i)=>!matches(ref?.moment,roles[i]) || ref.moment.tag!==rows[i].moment.tag)) return null
  const decision=decide(input,adapter)
  if (!clean(decision)) return null
  const [play,art,touch]=actual.map(r=>r.moment.tag)
  const {config}=decision
  const {engine,params}=config
  if (engine!==play || params.palette!==art || !actions[play]) return null
  const [noPlay,noArt,noFeel]=input.picks.map((_,i)=>
    decide({text:'',picks:input.picks.filter((_,n)=>i!==n)},adapter))
  if (noPlay.status!=='needs_input' || noPlay.config || !clean(noArt) || !clean(noFeel)) return null
  const baseline=noArt.config.params.palette
  if (baseline!==options.palette[0] || baseline===art || noArt.config.engine!==engine || noFeel.config.engine!==engine) return null
  const change=feel(createGame(noFeel.config).state,createGame(config).state,touch)
  if (!change) return null
  return {input,config,effects:[
    actions[engine](params.target),
    `只换配色 · ${display('palette',baseline)} → ${display('palette',art)}`,
    change
  ]}
}
