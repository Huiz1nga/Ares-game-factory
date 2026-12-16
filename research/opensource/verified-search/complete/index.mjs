import catalog from './catalog.json' with {type:'json'}
import {completeIndex} from './api.mjs'
export {topics,devices,evidence,approvals} from '../api.mjs'
export {completeIndex,cooking} from './api.mjs'
const base=completeIndex(catalog)
export function createSearch(patch){return patch===undefined?base:completeIndex(catalog,patch)}
export function search(filter={},patch){return createSearch(patch).search(filter)}
export const searchVerified=search
export const evidenceFor=base.evidenceFor
