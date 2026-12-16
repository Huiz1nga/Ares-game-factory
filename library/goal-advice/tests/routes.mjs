// 公开操作对照。普通路线偏好随做随交、就地用料，绝不按键循环或修改场景。
import {goalsFor,wrapGoal} from '../../../production/goals/index.mjs'
import {makeDriver as focus} from '../../../production/goals/tests/replay.mjs'
export const engines=['workshop','deck','idle','quest','story']
const games={},regular={}
for(const engine of engines){
  games[engine]=(await import('../../../production/forge/'+engine+'/index.mjs')).createScene
  regular[engine]=(await import('../../../production/forge/'+engine+'/tests/replay.mjs')).makeDriver
}
export const sample={world:'ink',feel:'flow',target:5,difficulty:'normal',seed:42}
export const configs=engines.flatMap(engine=>['sweep','switch','pulse'].map(pattern=>({engine,pattern,...sample}))).filter(goalsFor)
export const create=(c,advanced=false)=>advanced?wrapGoal(games[c.engine])({...c,challenge:'decision'}):games[c.engine](c)
export const dt=1/60,keys=['left','right','up','down','action']
const buttons=Array.from({length:32},(_,i)=>Object.fromEntries(keys.map((k,n)=>[k,!!(i&1<<n)])))
const keyOf=k=>keys.reduce((code,name,i)=>code|(k[name]?1<<i:0),0)
function select(s,id,size=4){
  return s.selected===id?{action:true}:(id-s.selected+size)%size===size-1?{left:true}:{right:true}
}
function baseRoute(c){
  const standard=regular[c.engine](c)
  const {engine,pattern:p}=c
  return (s,t)=>{
    if(engine==='quest'&&s.phase==='pair'){
      if(s.phaseTick<22||s.held&7)return {}
      // 多试新搭档。只有主动选择队伍时才看当前的默契值。
      const pick=s.options.reduce((a,v,i)=>v.skills.bond<s.options[a].skills.bond?i:a,0)
      return pick===s.selected?{action:true}:pick>s.selected?{right:true}:{left:true}
    }
    if(engine==='workshop'&&p!=='sweep'){
      if(s.move||s.pending||s.age<.32)return {}
      if(s.goods)return select(s,2)
      if(s.raw>=s.recipe)return select(s,1)
      return s.regrow>0?{}:select(s,0)
    }
    if(engine==='deck'&&p==='pulse'&&s.phase==='play'){
      if(s.pending||s.move||s.age<.48)return {}
      // 优先打面值高的牌，缺能量时靠绿牌回复。
      const score=card=>card.playable?card.preview.recycle?-1:card.light*2+card.gain:-Infinity
      return select(s,s.hand.reduce((a,v,i)=>score(v)>score(s.hand[a])?i:a,0),3)
    }
    if(engine==='idle'){
      if(s.move||s.pending||s.age<(s.event==='charge'?.23:.4))return {}
      if(s.available[3])return select(s,3)
      const small=s.capacity<s.buildCrystals
      if(p==='pulse'){
        if(small&&s.available[2])return select(s,2)
        if(s.charge>=2&&s.available[1])return select(s,1)
        return s.charge<2&&s.available[0]?select(s,0):{}
      }
      if((!s.quarry||small)&&s.available[0])return select(s,0)
      if((!s.furnace||small)&&s.available[1])return select(s,1)
      if(p==='switch'&&s.available[2]&&(small||s.coins<s.buildCash))return select(s,2)
      return {}
    }
    return standard(s,t)
  }
}
export function play(c,advanced,observe=()=>{}){
  const game=create(c,advanced),driver=advanced?focus({...c,challenge:'decision'}):baseRoute(c)
  let s=game.snapshot(),tick=0
  const tape=[]
  while(s.status==='playing'&&tick<7200){
    const key=keyOf(driver(s,tick))
    if(tape.at(-1)?.[0]===key)tape.at(-1)[1]++
    else tape.push([key,1])
    game.step(dt,buttons[key]);tick++
    const next=game.snapshot()
    observe(s,key,next,tick)
    s=next
  }
  return {s,tape,tick}
}
export function repeat(c,tape,advanced){
  const g=create(c,advanced)
  for(const [key,n] of tape)for(let t=0;t<n;t++)g.step(dt,buttons[key])
  return g.snapshot()
}
