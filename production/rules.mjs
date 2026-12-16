// 确定性规则。所有时间单位均为毫秒。外部只传入 JSON 方案和动作名。
export const engines = Object.freeze(['route','garden','grid'])
export const options = Object.freeze({
  palette: Object.freeze(['dusk','mint','neon','ink']),
  pace: Object.freeze(['calm','brisk']),
  forgiving: Object.freeze([true,false]),
  target: Object.freeze([5,3,7])
})
export function normalize(plan) {
  const {engine,params} = plan ?? {}
  if (!engines.includes(engine)) throw new TypeError('请选择已支持的预览玩法')
  const result = {}
  for (const [key, choices] of Object.entries(options)) {
    const value = params?.[key]
    result[key] = choices.includes(value) ? value : choices[0]
  }
  return plan.chain===true ? {engine,params:result,chain:true} : {engine,params:result}
}

export const fruit = ['莓果','雪梨','葡萄']
export const moves = {left:-1,right:1,up:-5,down:5}
export const cracks = [6,8,16,18]
const orders = [[1,1,0],[0,1,2],[2,0,1],[1,1,1],[0,2,2],[2,1,1],[1,2,1]]
const crystals = [10,2,14,22,0,12,4]
const gates = [
  ['left','slow'],['right','fast'],['left','fast'],['left','slow'],
  ['right','slow'],['right','fast'],['left','slow']
]

export function neighbor(cell, action) {
  if (!Object.hasOwn(moves,action)) return null
  if ((cell%5 === 0 && action==='left') || (cell%5 === 4 && action==='right')) return null
  const next = cell + moves[action]
  return next < 0 || next >= 25 ? null : next
}

// 路径的状态包含位置与已拾取集合，确保每种目标都有解。
export function shortestPath(target) {
  const items = crystals.slice(0,target)
  const queue = [[20,0,[]]]
  const seen = new Set([20])
  for (const [cell,mask,path] of queue) {
    if (mask === (1<<target)-1) return path
    for (const dir of Object.keys(moves)) {
      const next = neighbor(cell,dir)
      if (next === null || cracks.includes(next)) continue
      const i = items.indexOf(next)
      const bits = i<0 ? mask : mask | (1<<i)
      const key = bits*25 + next
      if (!seen.has(key)) {
        queue.push([next,bits,[...path,dir]])
        seen.add(key)
      }
    }
  }
  throw new Error('无法到达全部晶石')
}

function setGate(s) {
  const [lane,speed] = gates[s.score]
  s.gate = {lane,speed}
  s.distance = 0
}
function setOrder(s) {
  s.order = [...orders[s.score]]
  s.basket = [0,0,0]
  s.remainingMs = s.limitMs
  s.running = false
}
export function createGame(plan) {
  const {engine,params,chain} = normalize(plan)
  const brisk = params.pace === 'brisk'
  const s = {
    engine,params,status:'playing',score:0,target:params.target,
    retries:params.forgiving ? 2 : 0, mistakes:0,
    moves:0, message:'', reason:'', running:false
  }
  if (chain) Object.assign(s,{chain:true,streak:0,shield:0})
  const history = []
  if (engine==='route') {
    Object.assign(s,{lane:'middle',speed:'slow',slowMs:brisk ? 3200 : 5100,fastMs:brisk ? 2050 : 3400})
    setGate(s)
  } else if (engine==='garden') {
    Object.assign(s,{limitMs:brisk ? 8500 : 18000,coins:0})
    setOrder(s)
  } else {
    Object.assign(s,{cell:20,crystals:crystals.slice(0,s.target),cracks:[...cracks],
      steps:shortestPath(s.target).length+(brisk ? 1 : 4)})
  }

  function setStreak(count) {
    s.streak=count
    s.shield=count>=2 ? 1 : 0
  }
  function mistake(reason, recover) {
    s.mistakes++
    s.reason = reason
    s.running = false
    const protectedByShield = s.shield===1
    if (chain) setStreak(0)
    if (!protectedByShield && s.retries===0) {
      s.status = 'lost'
      s.message = reason
      return 'lost'
    }
    if (!protectedByShield) s.retries--
    s.message = reason + (protectedByShield ? '，护盾抵消，' : '，') + recover()
    return 'retry'
  }
  function point(message, next) {
    s.score++
    if (chain) setStreak(s.streak+1)
    s.reason = ''
    s.message = message
    if (s.score === s.target) {
      s.running = false
      s.status = 'won'
      return 'won'
    }
    next?.()
    return 'score'
  }
  function fly(action) {
    if (action==='left' || action==='right') s.lane = action
    else if (action==='fast' || action==='slow') s.speed = action
    else return null
    s.running = s.lane!=='middle'
    s.message = ''
    return 'steer'
  }
  function harvest(action) {
    if (action==='ship') {
      if (s.order.some((v,i)=>v!==s.basket[i])) {
        return mistake('配货不符',()=>{
          history.length=0
          setOrder(s)
          return '请重新装篮'
        })
      }
      const earned = s.order.reduce((sum,n,i)=>sum+n*(3+i),0)
      s.coins+=earned
      history.length=0
      return point('已发货，收入 '+earned+' 枚金币',()=>setOrder(s))
    }
    if (action==='undo') {
      if (!history.length) return null
      s.basket[history.pop()]--
      s.message = '已放回上一个果子'
      return 'undo'
    }
    const i = ['berry','pear','grape'].indexOf(action)
    if (i<0) return null
    if (history.length>=4) {
      s.message = '篮子满了，请放回或发货'
      return 'full'
    }
    s.running=true
    history.push(i)
    s.basket[i]++
    s.message = s.order.every((v,i)=>s.basket[i]===v) ? '正好配齐，点发货' :
      s.order.some((v,i)=>s.basket[i]>v) ? '装多了，可点放回' : '继续按订单装篮'
    return 'pick'
  }
  function walk(action) {
    if (action==='undo') {
      if (!history.length) return null
      const prev = history.pop()
      // 只撤销本次得分，不回滚失误或恢复已经消耗的护盾。
      if (chain && prev.score<s.score && s.streak>0) setStreak(s.streak-1)
      Object.assign(s,prev)
      s.message='已退回一步'
      return 'undo'
    }
    const next = neighbor(s.cell,action)
    if (next===null) return null
    if (cracks.includes(next)) {
      return mistake('踩到裂石',()=> '已回到原格')
    }
    history.push({cell:s.cell,steps:s.steps,score:s.score,crystals:[...s.crystals]})
    s.cell = next
    s.steps--
    s.message = ''
    let event = 'move'
    if (s.crystals.includes(next)) {
      s.crystals = s.crystals.filter(c=>c!==next)
      event = point('拾到一颗晶石')
    }
    if (!s.steps && s.status!=='won') {
      return mistake('步数用完',()=>{
        history.length=0
        s.steps=4
        return '再给你四步'
      })
    }
    return event
  }
  function input(action) {
    if (s.status!=='playing' || typeof action!=='string') return null
    const event = engine==='route' ? fly(action) : engine==='garden' ? harvest(action) : walk(action)
    if (event && event!=='full') s.moves++
    return event
  }
  function tick(ms) {
    if (!s.running || s.status!=='playing' || !Number.isFinite(ms) || ms<=0) return null
    if (engine==='garden') {
      s.remainingMs=Math.max(0,s.remainingMs-ms)
      if (s.remainingMs>0) return null
      return mistake('订单超时',()=>{
        history.length=0
        setOrder(s)
        return '请重新装篮'
      })
    }
    s.distance=Math.min(1,s.distance+ms/(s.speed==='slow' ? s.slowMs : s.fastMs))
    if (s.distance<1) return null
    if (s.lane!==s.gate.lane || s.speed!==s.gate.speed) {
      return mistake(s.lane!==s.gate.lane ? '错过航道' : '速度不符',()=>{
        setGate(s)
        s.lane='middle'
        return '选道重试'
      })
    }
    return point(s.score+1===s.target?'已穿过全部光环':'穿过光环，准备下一道',()=>setGate(s))
  }
  return {
    input,tick,
    get state() {return s},
    snapshot() {return structuredClone({...s,canUndo:history.length>0 && s.status==='playing'})}
  }
}
