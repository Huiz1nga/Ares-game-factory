import {games} from '../database.mjs'
import {optionIndex} from './options.mjs'
import {chooseGame} from '../../production/choice.mjs'
import {compile,revise} from '../../production/deck/compiler.mjs'

export {games}
export const catalogOptions=optionIndex(games,chooseGame)
const titles=new Map(games.map(g=>[g.id,g.title]))

// 先缩小候选范围，再逐条走创作室实际分流。作品名、标签或关键字不充当能力凭据。
export const deckSources=[]
export const deckMoments=new Set()
for(const game of games)for(const moment of game.moments){
  const pick={gameId:game.id,momentId:moment.id,priority:'must'}
  const input={text:'',picks:[pick]}
  if(!compile(input,[game]).playable)continue
  const {kind,plan}=chooseGame(input)
  if(kind!=='deck'||!plan.playable||plan.status!=='ready'||plan.sources.length!==1)continue
  const s=plan.sources[0]
  if(s.gameId!==game.id||s.momentId!==moment.id||s.field!=='deck'||s.value!==true)continue
  deckSources.push({...pick,title:game.title,label:s.label,solo:plan.summary})
  deckMoments.add(game.id+'/'+moment.id)
}

export const example={
  text:'我想选航线，完成五单，紧凑，不要暮色。',
  picks:[
    {gameId:'D5',momentId:'D5-unsupported',priority:'must'},
    {gameId:'G3',momentId:'G3-mint',priority:'prefer'},
    {gameId:'west-cs-2',momentId:'west-cs-2-idea-strict',priority:'must'},
  ]
}
export const changes={target:7,palette:'ink',pace:'calm'}

// 只读演示。即使是能单独使用的动作，也要在这个三参考请求中重新核验。
export function inspectDeck({gameId,momentId}=example.picks[0]){
  if(!deckMoments.has(gameId+'/'+momentId))throw Error('没有核实这个组牌动作')
  const input={text:example.text,picks:[{gameId,momentId,priority:'must'},...example.picks.slice(1)]}
  const {kind,plan}=chooseGame(input)
  if(kind!=='deck'||plan.status!=='ready'||!plan.playable||
    plan.sources.length!==3||plan.sources[0].field!=='deck'||plan.sources[0].value!==true||
    plan.sources[1].field!=='palette'||plan.sources[1].value!=='mint'||
    plan.sources[2].field!=='forgiving'||plan.sources[2].value!==false||
    plan.locks.forgiving!==false||!plan.excluded.palette?.includes('dusk'))throw Error('参考或条件已变化')
  const sources=plan.sources.map(s=>({...s,title:titles.get(s.gameId)}))
  return {input,sources,first:plan,second:revise(plan,changes)}
}
