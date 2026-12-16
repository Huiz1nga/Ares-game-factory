import {resolve} from './format.mjs'
import {proofs} from './proofs.mjs'

// 浏览器不接触商店正文。辅助候选仅对应构建时核对过的完整记录。
export function mechanismsFor(record){
  return resolve(record,proofs)
}
