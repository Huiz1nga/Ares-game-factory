// The same author decision is replayed by the guide, studio and edition verifier.
import {compile} from './deck/compiler.mjs'
import {games} from '../library/database.mjs'

const deckWords=/组牌|卡组|牌组|套牌|一副牌|构筑牌|卡牌|出牌|抽牌|deckbuilder/i
const steering=/控(?:制)?(?:船|车)?速|穿(?:过)?[^，。]{0,6}光环|选航道|调(?:整)?速度/
const excludedCards=/(?:不要|不想要?|不需要|不做|不含|不玩|不加|排除|禁止|别加)(?:任何)?(?:组牌|卡组|牌组|套牌|一副牌|构筑牌|卡牌|出牌|抽牌|deckbuilder)/gi
const wantsCards=input=>deckWords.test(input.text.replace(excludedCards,''))||input.picks.some(p=>
  p?.priority!=='exclude' && deckWords.test(games.find(g=>g.id===p?.gameId)?.moments.find(m=>m.id===p?.momentId)?.label||''))

function deckWording(text){
  // Normalize only complete, unambiguous phrases. Keep every unknown clause for the compiler.
  return text.replace(/(?:想|希望)?做一(?:个|条)(水墨|墨线|霓虹|薄荷绿|暮色)邮路/g,'$1，经营邮路')
    .replace(/([0-9零一二三四五六七八九十两]+)件(快递|包裹)/g,'$1个$2')
}
function alternatives(text){
  const parts=text.normalize('NFKC').split(/[，,。；;！!\n]|或者|或是|还是|也想|同时想|也要|和(?=组牌)/)
    .map(s=>s.trim()).filter(s=>s&&!/^(?:我还没想好|我还没想好做什么|先做其中一个|二选一|先选一个|我想做一个)$/.test(s))
  const route=[],deck=[],common=[]
  for(const part of parts){
    const isRoute=steering.test(part)||/^(?:我想|想)?选航线$/.test(part)
    const isDeck=deckWords.test(part)||/^(?:选路线|(?:送|投递|完成)[\d三五七]+(?:单|封信|件快递))$/.test(part)
    if(isRoute&&isDeck)return null
    ;(isRoute?route:isDeck?deck:common).push(part)
  }
  if(!route.length || !deck.length || !deck.some(p=>deckWords.test(p)))return null
  return {route:[...route,...common].join('，'),deck:[...deck,...common].join('，')}
}

export function chooseGame({text,picks},choice=null){
  if(typeof text!=='string'||text.length>500||!Array.isArray(picks)||picks.length>24)throw Error('原稿或参考格式有误')
  const original={text,picks}
  const result=(kind,input,selection=null,plan=null)=>({kind,input,original,choice:selection,plan})
  if(!wantsCards(original))return result('standard',original)
  if(steering.test(text)){
    const paths=alternatives(text)
    // Do not strip a mandatory unsupported feature by dropping a candidate.
    const joint=/同一局|同一场|缺一不可|都(?:要|必须)实现|不能拆开|两种都要/.test(text)
    const online=/联机|联网|实时同步|多人|双人|同时在线|一起在线/.test(text)
    const canSelect=!!paths&&!joint&&!online&&!/开放世界|对战/.test(text)
    if(!canSelect||!['deck','route'].includes(choice)){
      const reason=joint?'航道控速和组牌目前不能在同一局运行。保留这条要求时，只能保存需求单。':
        online?'暂时无法交付联机玩法。可以保留原稿，或去掉联机要求后重新核对。':
        '暂时无法分开两种玩法，请分别写明航道和组牌的目标。'
      return {...result('choice',original),canSelect,reason:canSelect?null:reason}
    }
    text=paths[choice]
    if(choice==='route'){
      // A standalone, optional redraw clause belongs to the card loop. The route
      // button instead discloses and confirms the engine's two retries.
      const routed=text.split('，').map(part=>part==='允许重选一次'?'允许重试':part).join('，')
      return {...result('standard',{text:routed,picks},choice),retryChange:routed!==text}
    }
  }else choice=null
  const input={text:deckWording(text),picks}
  return result('deck',input,choice,compile(input))
}
