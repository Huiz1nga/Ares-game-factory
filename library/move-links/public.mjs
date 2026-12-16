// Safer author-facing subset. Import this module rather than the frozen
// research entry. The bridge is a source span, not a passage or a rating.
import {movesFor as located} from './index.mjs'
import {bridges} from './bridges.mjs'
export function movesFor(record){
 const candidate=located(record)[0]
 if(!candidate)return []
 const {store}=candidate
 const link=bridges.get(store.digest)
 if(!link)return []
 const [code,at,size]=link
 const [first,last]=store.evidence
 if(at<first.at+first.size||at+size>last.at||size<=0)return []
 return [{...candidate,store:{...store,evidence:[first,{code:'link.'+code,at,size},last]}}]
}
