import {mountMarket} from './page.mjs'
import {marketConfig} from './market.mjs'
function readRecipe(search){
  const input=Object.create(null)
  for(const [k,v] of new URLSearchParams(search)){
    if(Object.hasOwn(input,k))throw RangeError()
    input[k]=k==='delay'&&/^[123]$/.test(v)?Number(v):v
  }
  return marketConfig(input)
}
let recipe
try{recipe=readRecipe(location.search)}
catch{
  const note=document.createElement('p'),back=document.createElement('a')
  note.textContent='果铺规则无效，未启动。'
  back.textContent='按默认规则开店'
  back.href='./play.html'
  document.body.append(note,back)
}
if(recipe)mountMarket(recipe)
