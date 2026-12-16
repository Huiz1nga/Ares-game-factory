// 只在隔离进程内重定向两处 import。宿主原菜单与旧 C 资格逻辑都不改。
import * as original from '../store-zh/index.mjs'
import {byId} from '../../fusion/weave/catalog.mjs'
import {candidates,fitsHandling} from './index.mjs'
import {handlingWitness} from './witness.mjs'
export * from '../store-zh/index.mjs'
export function localized(record){
  const base=original.localized(record)
  const first=byId.get(record.id)?.available[0][0]
  const add=candidates(record).filter(v=>fitsHandling(v,first))
  return add.length?{...base,touch:[...base.touch,...add]}:base
}
export function localizedWitness(record,i,v){
  if(typeof v?.rule==='string'&&v.rule.startsWith('en.handling22.'))return handlingWitness(record,i,v)
  return original.localizedWitness(record,i,v)
}
