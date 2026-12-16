// 仅查询页与研究工具加载全量数据。制作单直接使用同层 index.mjs。
import catalog from './catalog.json' with {type:'json'}
import {createIndex} from '../api.mjs'
export {topics,devices,evidence,approvals} from '../api.mjs'
const base=createIndex(catalog)
export function createSearch(patch){return patch===undefined?base:createIndex(catalog,patch)}
export function search(filters={},patch){return createSearch(patch).search(filters)}
export {search as searchVerified}
