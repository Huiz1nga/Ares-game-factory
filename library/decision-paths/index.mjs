import {readFields,readWords,engines,promptWord,wordGap} from './words.mjs'

// Advisory, first use only. Never reorder row.available: the workbench retains
// historic menus by identity. All policy inputs are single-record data.
const base = v => v?.mode==='rule' && engines.includes(v.engine) &&
  ['pulse','sweep','switch'].includes(v.pattern) && v.key===v.engine+'.'+v.pattern &&
  ['partial','strong'].includes(v.confidence) && ['pass','confirm'].includes(v.proof?.decision) &&
  !['chains'].includes(v.extractor) && !/^(?:manual[.-]|author-)/.test(v.rule||'') &&
  !(v.decision && v.decision!==v.proof.decision)
const comparable = x => x.allowed && x.ui==='analogy' && x.strict==='analogy'
const manual = o => o!=null && (o.locked||o.pinned||o.challenge||o.picks!=null||
  ['selected','choice','selectedKey','selection','selections','recipe','answer','choices','draft'].some(k=>o[k]!=null))
const relevant = x => x.words.focus || x.words.link
const agreement = (row,r) => !!r&&r.id===row.id&&typeof r.id==='string'&&r.id.length>0&&
  typeof r.genre==='string'&&row.genre===r.genre&&Array.isArray(r.play)&&Array.isArray(row.tags)&&
  (r.summary==null||typeof r.summary==='string')&&r.play.length===row.tags.length&&
  r.play.every((t,i)=>typeof t==='string'&&t===row.tags[i])
const owned = (v,r) => !v.store || (v.store.appid===r.steamId &&
  /^[a-f\d]{64}$/i.test(v.store.digest)&&Array.isArray(v.store.evidence)&&v.store.evidence.length>0&&
  v.store.evidence.every(e=>Number.isSafeInteger(e?.at)&&e.at>=0&&Number.isSafeInteger(e?.size)&&e.size>0))
const sensitive = v => /actor|side-activity|group-not-solo|ambiguous|negat|veto|reverse|non-game/.test(v?.proof?.issue||'')
const target = x => comparable(x)&&!x.sensitive&&x.words.link?.bound&&!x.words.trap
function verdict(head,rest,stop){
 if (!head)return 'missing'
 if (!rest.length)return 'sole'
 if (!comparable(head))return 'protected'
 if (head.confidence==='strong'||head.sensitive)return 'strong-or-caution'
 if (stop)return 'context'
 if (relevant(head))return 'specific-head'
 const tier=rest.filter(x=>comparable(x)&&x.engine!==head.engine&&x.proof===head.proof)
 if (!tier.length)return 'no-peer'
 const choices=tier.filter(target)
 if (!choices.length)return 'no-bound-pair'
 if (choices.length!==1)return 'ambiguous'
 // Don't resolve an additional grounded or equally plausible intention by
 // offer order. Protected candidates in a different class stay selectable.
 if (rest.some(x=>x!==choices[0]&&(relevant(x)||[x.ui,x.strict].some(k=>k==='core'||k==='part'))))return 'rival'
 if (rest.some(x=>x.engine===head.engine&&x.confidence==='strong'))return 'rival'
 if (head.words.primary)return 'primary-conflict'
 const source=choices[0].words.link
 // A specific subject already invoked by the head is a better link than
 // a late detail. Protect a competing operation named earlier in the list.
 if (source.field==='play'&&!head.cited.includes(source.term)&&(
     head.earlyAction>=0&&head.earlyAction<source.index))return 'secondary-conflict'
 return 'suggest'
}
export function decisionPath(row,options={}){
 const list=row?.available?.[0]
 const first=options?.first??list?.[0]
 const keep=(reason,cells=[],stop=null)=>({before:first?.key??null,after:first?.key??null,
   suggestion:null,question:null,clarify:null,reason,cells,stop})
 if (!Array.isArray(list)||!list.length)return keep('missing')
 const {record,scopeFor,decisionScope}=options||{}
 if (!agreement(row,record)||typeof scopeFor!=='function'||typeof decisionScope!=='function'||
     !list.includes(first)||list.some(v=>!v||typeof v.key!=='string'||!Array.isArray(v.cues)||v.cues.some(c=>typeof c!=='string'))||
     new Set(list.map(v=>v.key)).size!==list.length)return keep('unbound')
 const context=readFields(record)
 const cells=[first,...list.filter(v=>v!==first)].map(v=>({
   key:v.key,engine:v.engine,confidence:v.confidence,proof:v.proof?.decision,
   ui:decisionScope(row,v)?.kind,strict:scopeFor(row,v)?.kind,
   sensitive:sensitive(v),allowed:base(v)&&owned(v,record),words:readWords(context,v),prompt:promptWord(context,v),
   cited:Array.isArray(v.cues)?v.cues.filter(c=>record.play.includes(c)):[],
   earlyAction:record.play.findIndex(t=>v.cues?.includes(t)&&
     /战略|战术|战棋|塔防|经营|建设|卡牌|射击|制作|规划|投票|跳跃|飞行|训练|移动|跑酷|驾驶|潜入|潜行|消除|收纳|格斗|派遣|招募|解谜|节拍/.test(t))
 }))
 const block=code=>keep(code,cells,context.stop)
 if (row.editorial||manual(row)||manual(row.options)||manual(options)||manual(options.options)||
     list.some(v=>v.mode!=='rule'||v.confidence==='manual'||/^[~@?]/.test(v.key)))return block('locked')
 const [head,...rest]=cells
 const reason=verdict(head,rest,context.stop)
 if (reason!=='suggest'){
   // A contrast is optional, with no preferred answer. Never take an
   // unconfirmed menu item into a passed plan, or vice versa.
   const q=block(reason)
   if(reason==='no-bound-pair'&&!head.words.primary&&!head.prompt&&
      !rest.some(v=>['core','part'].includes(v.ui)||['core','part'].includes(v.strict)||v.engine===head.engine&&v.confidence==='strong')){
     const peers=rest.filter(v=>comparable(v)&&v.proof===head.proof&&v.engine!==head.engine&&
       v.prompt&&!v.words.trap&&!v.sensitive)
     if(peers.length===1&&!rest.some(x=>x!==peers[0]&&relevant(x))){
       q.question={kind:'analogy',keys:[head.key,peers[0].key],source:peers[0].prompt,
         text:'只试一个改编，你更想亲手做哪一步？'}
     }
   }
   if(!q.question&&comparable(head)&&!head.sensitive&&!context.stop&&!relevant(head)&&
      head.confidence==='partial'&&['sole','no-peer','no-bound-pair'].includes(reason)){
     q.clarify=wordGap(record,first)
   }
   return q
 }
 const next=rest.find(x=>x.engine!==head.engine&&x.proof===head.proof&&target(x))
 const link=next.words.link
 const suggestion={key:next.key,source:link,kind:'analogy',proof:next.proof,
   why:'「'+link.term+'」点出了动作和对象。具体玩法仍属联想。'}
 return {...block(reason),after:next.key,suggestion}
}

