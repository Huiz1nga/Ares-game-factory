// Advisory UI only. Never creates a choice, changes options, clears a
// confirmation or modifies the saved selection. No studio/compiler import.
import {scene,task,loss} from './scenes.mjs'
import {scopeFor} from '../role-match/index.mjs'
import {raw,facts} from '../role-match/stage.mjs'
import {roles,specFor} from '../role-match/roles.mjs'
import {deduceFor} from '../cross-evidence/index.mjs'

const levels={core:'主要选择有依据',part:'只借局部动作',idea:'造场想法'}
const strength={core:2,part:1,idea:0}
function allowed(v){
 return !!scene(v)&&['rule','dossier'].includes(v.mode)&&
   ['pass','confirm'].includes(v.proof?.decision)&&v.confidence!=='manual'&&
   !['veto','reject','blocked'].includes(v.decision)&&!/^author-|^manual-/.test(v.rule||'')
}
// A pass flag says a route may be offered. It does not attest to the
// presence of every action in that route, or even to the original's genre.
function support(row,record,v){
 if(v.proof.decision!=='pass'||!record)return 'idea'
 if(v.engine==='deduce'){
   if(!v.witness?.relation||!v.store?.digest)return 'idea'
   const match=deduceFor(record).find(x=>x.pattern===v.pattern&&x.confidence==='strong'&&
     x.store.digest===v.store.digest&&x.store.appid===v.store.appid&&x.store.lang===v.store.lang&&
     x.witness.relation===v.witness.relation&&x.witness.actionAt===v.witness.actionAt&&
     x.witness.actionSize===v.witness.actionSize&&!x.witness.grouped&&x.witness.inputs.length>=2)
   return match?'part':'idea'
 }
 const kind=scopeFor(row,v).kind
 if(kind!=='core'&&kind!=='part')return 'idea'
 // Avoid borrowing a related variant's evidence, or promoting a tag alone.
 const [,claims,orders]=facts(record)
 if(v.engine==='dispatch')return orders.some(h=>h[0]===v.pattern&&h[6])?kind:'idea'
 const rule=specFor(v.engine,v.pattern)
 return claims.some(h=>roles[h[0]]===rule&&h[8]&&!h[9])?kind:'idea'
}
function card(v,kind,other){
 return {key:v.key,...scene(v),kind,level:levels[kind],editorial:v.mode==='dossier',
   needsConfirmation:v.proof.decision==='confirm',loss:loss(other)}
}
/**
 * row: a full workbench profile. selected: the currently resolved play key
 * or its offer. Use null/undefined for the default. Never reinterpret a
 * manual pick, a different role or a stale key as the default.
 */
export function explainFork(row,selected){
 const list=row?.available?.[0]
 if(!Array.isArray(list)||list.length<2)return null
 const key=selected==null?list[0]?.key:typeof selected==='string'?selected:selected?.key
 if(typeof key!=='string'||selected?.mode==='custom'||selected?.confidence==='manual')return null
 if(new Set(list.map(v=>v?.key)).size!==list.length)return null
 const first=list.find(v=>v?.key===key)
 if(!allowed(first))return null
 if(typeof selected==='object'&&selected&&
   ((selected.engine!=null&&selected.engine!==first.engine)||(selected.pattern!=null&&selected.pattern!==first.pattern)))return null
 const record=raw(row)
 let second,secondKind,best=-1
 for(const other of list){
   if(other===first||!allowed(other)||task(first)===task(other))continue
   const kind=support(row,record,other)
   // Only the second tile is chosen here. Break ties in existing offer order.
   const weight=4*strength[kind]+2*Number(other.proof.decision==='pass')+Number(other.engine!==first.engine)
   if(weight>best){second=other;secondKind=kind;best=weight}
 }
 if(!second)return null
 const a=card(first,support(row,record,first),second)
 const b=card(second,secondKind,first)
 return {question:a.kind==='idea'&&b.kind==='idea'?'这局想试哪个造场点子？':'这局更想亲手做哪件事？',
   selected:key,crossFamily:first.engine!==second.engine,choices:[a,b]}
}
