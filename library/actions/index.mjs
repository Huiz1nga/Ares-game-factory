import {proofs} from './proofs.mjs'
import {format} from './format.mjs'

// 只接受当前百科的完整档案。正文只在离线构建时读，浏览器端没有读取正文或请求接口的路径。
export function actionsFor(record){
  return format(record,proofs)
}
