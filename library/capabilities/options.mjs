import {getCoverage,defaults} from './index.mjs'

const key=text=>text.normalize('NFKC').trim().toLowerCase()
const add=(map,term,source)=>{
  if(!term)return
  const k=key(term)
  if(!map.has(k))map.set(k,[])
  if(!map.get(k).includes(source))map.get(k).push(source)
}

// 这里只增加精确检索入口。原标签不解绑、不改写，也不会自动给作者添加参考。
export function optionIndex(games,chooseGame) {
  const terms=new Map(),sources=[]
  for(const game of games)for(const moment of game.moments) {
    const item=getCoverage(moment)
    if(!item)continue
    const pick={gameId:game.id,momentId:moment.id,priority:'must'}
    const result=chooseGame({text:'',picks:[pick]})
    const deck=result.kind==='deck'
    if(deck) {
      // 有的时刻只可在已选择组牌后提供一个参数，不能独立开局。
      const check=chooseGame({text:'组牌',picks:[pick]}).plan
      if(!check?.playable || !check.sources.some(s=>s.momentId===moment.id&&s.field===item.field&&s.value===item.value))continue
    } else if(result.kind!=='standard')continue
    const source={item,deck,gameId:game.id,title:game.title,momentId:moment.id,label:moment.label,basis:moment.basis,
      basisCategory:moment.basis&&game.art.includes(moment.basis)?'画面':'玩法'}
    sources.push(source)
    for(const term of [game.title,game.id,moment.id,moment.label,moment.basis])add(terms,term,source)
  }
  return {sources,lookup:query=>terms.get(key(query))||[]}
}

export function describeOption(item) {
  if(item.field==='engine')return '开启玩法'
  if(item.field==='palette')return (item.value===defaults.palette?'与默认配色相同':'仅取配色')+'，不含原作素材授权'
  return defaults[item.field]===item.value?'与默认值相同':'可调整'+item.category
}
