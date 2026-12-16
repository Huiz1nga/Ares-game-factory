import {createGame,preview} from './rules.mjs'

function check(ok,reason) {
  if(!ok) throw Error(reason)
}
export function replay(params,actions) {
  check(Array.isArray(actions) && actions.length<=40,'动作记录不合法')
  const game=createGame(params)
  const trace=[]
  for(const action of actions) {
    const event=game.input(action)
    check(event,'动作与当前回合不符')
    const s=game.snapshot()
    check(s.hand.length+s.draw.length+s.discard.length===6+s.added.length,'牌库数量不守恒')
    check(s.ledger.length===s.score && s.coins===s.ledger.reduce((a,b)=>a+b.profit,0),'账本不一致')
    check(s.fuel>=0 && (s.status==='won')===(s.score===s.target && s.coins>=s.goal),'胜负判定不一致')
    trace.push({action,event,score:s.score,fuel:s.fuel,coins:s.coins})
  }
  return {actions:[...actions],trace,state:game.snapshot()}
}

// 从开局只用公开动作重建分支。枚举两条航路、三张手牌和每次补牌的选择。
export function winningPath(params) {
  const visited=new Set()
  function search(actions) {
    const s=replay(params,actions).state
    if(s.status==='won') return actions
    if(s.status==='lost') return null
    const key=JSON.stringify([s.score,s.phase,s.fuel,s.coins,s.draw,s.discard,s.hand,s.ledger.at(-1)?.card])
    if(visited.has(key)) return null
    visited.add(key)
    check(visited.size<12000,'搜索上限内没有找到胜路')
    const choices=[]
    if(s.phase==='draft') choices.push(['pick1'],['pick2'])
    else {
      const possible=[]
      for(const route of ['near','far']) for(let i=0;i<3;i++) {
        const p=preview(s,route,i)
        if(!p.reason) possible.push({value:p.profit+p.fuel*1.35,actions:[route,'card'+(i+1),'send']})
      }
      possible.sort((a,b)=>b.value-a.value)
      choices.push(...possible.map(x=>x.actions))
    }
    for(const next of choices) {
      const path=search([...actions,...next])
      if(path) return path
    }
    return null
  }
  const path=search([])
  check(path,'没有找到可复现的胜路')
  return path
}

function loss(params,reason) {
  const game=createGame(params),path=[]
  function step(action) {
    check(game.input(action),'失败路线中出现无效动作')
    path.push(action)
  }
  for(let n=0;n<16 && game.snapshot().status==='playing';n++) {
    const s=game.snapshot()
    if(s.phase==='draft') {step('pick1');continue}
    const far=reason==='燃料不足'
    const route=far?'far':'near'
    const choices=s.hand.map((_,i)=>({i,...preview(s,route,i)}))
    choices.sort((a,b)=>far?a.fuel-b.fuel:a.profit-b.profit || b.fuel-a.fuel)
    step(route);step('card'+(choices[0].i+1));step('send')
  }
  const result=replay(params,path)
  check(result.state.status==='lost' && result.state.reason===reason,'未复现失败原因 '+reason)
  return result
}

export function prove(params) {
  const win=replay(params,winningPath(params))
  check(win.state.status==='won' && win.state.added.length===win.state.target-1,'未完成组牌通关')
  return {win,losses:[loss(params,'燃料不足'),loss(params,'金币不足')]}
}
