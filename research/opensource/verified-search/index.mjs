import catalog from './catalog.json' with {type:'json'}
import {createIndex} from './api.mjs'
export {topics,devices,approvals,evidence,createIndex} from './api.mjs'
export {probe,experiments} from './probes.mjs'
const base=createIndex(catalog)
export function createSearch(patch){return patch===undefined?base:createIndex(catalog,patch)}
export function search(filters={},patch){return createSearch(patch).search(filters)}
export const searchVerified=search
