// 设计单是私有编辑记录。可拷贝的单文件试玩由交付器另行生成。
export const format='zaochang/deck-brief/1'
export const intakeKey='zaochang.deck.v1'
export const shelfKey='zaochang.deck.shelf.v1'
export const validId=id=>typeof id==='string'&&/^[A-Za-z0-9-]+$/.test(id)
export function exact(data,keys) {
  return data!==null && typeof data==='object' && Object.getPrototypeOf(data)===Object.prototype &&
    Object.keys(data).length===keys.length && keys.every(k=>Object.hasOwn(data,k))
}
function checkDraft(draft) {
  if(!exact(draft,['text','picks'])||typeof draft.text!=='string'||!Array.isArray(draft.picks)) {
    throw Error('原稿缺少有效的原话或参考列表，无法完整核对。')
  }
  if(draft.text.length>500||draft.picks.length>24)throw Error('原话限 500 字，参考限 24 项。')
  for(const p of draft.picks) {
    if(!exact(p,['gameId','momentId','priority'])||typeof p.gameId!=='string'||typeof p.momentId!=='string'||
       !['must','prefer','exclude'].includes(p.priority))throw Error('请检查参考编号和优先级。')
  }
}
export function packetParts(packet) {
  const legacy=exact(packet,['text','picks'])
  if(!legacy&&!exact(packet,['text','picks','original','choice']))throw Error('原稿缺少有效的原话或参考列表，或交接字段有误。')
  const input={text:packet.text,picks:packet.picks}
  const original=legacy?input:packet.original
  const choice=legacy?null:packet.choice
  if(choice!==null&&choice!=='deck')throw Error('此处仅能打开已确定的组牌作品。')
  checkDraft(input)
  checkDraft(original)
  return {input,original,choice}
}
