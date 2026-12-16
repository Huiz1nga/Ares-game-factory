import {raw} from '../role-match/stage.mjs'
import {scopeFor,dispatchFor} from '../role-match/index.mjs'
import {deduceFor} from '../cross-evidence/index.mjs'
import {roles,specFor} from '../role-match/roles.mjs'
import {stamp} from '../actions/binding.mjs'
import {valid,axis,parse,synopsis,synopsisLabel,action} from './decisions.mjs'
import {pairs} from './pairs.mjs'

export const policy=Object.freeze({minimum:8,margin:4,runnerUp:2})
const manual=v=>v.mode==='dossier'||v.mode==='custom'||['manual','editorial'].includes(v.confidence)||
 /^manual[.-]|^author-/.test(v.rule||'')||/^[?@]/.test(v.key||'')
const active=v=>v.mode==='rule'&&['strong','partial'].includes(v.confidence)&&(!v.decision||v.decision==='pass')&&v.proof?.decision==='pass'&&!manual(v)&&valid(v)
const lang=v=>v.store?.lang||v.store?.locale||'english'
function level(r,v){
 if(!valid(v))return 'none'
 if(manual(v))return v.mode==='dossier'?'editorial':'custom'
 if(v.engine==='deduce')return active(v)&&v.confidence==='strong'?'part':'analogy'
 // The two existing extractors name this field differently. Leave their objects untouched.
 const choice=v.store?.locale&&!v.store.lang?{...v,store:{...v.store,lang:v.store.locale}}:v
 return scopeFor(r,choice).kind
}
function specialized(r,v){
 const possible=v.engine==='dispatch'?dispatchFor(r):deduceFor(r)
 const hit=possible.find(x=>x.pattern===v.pattern&&x.confidence==='strong')
 if(!hit||v.confidence!=='strong'||!hit.witness||!v.witness||
  hit.witness.actionAt!==v.witness.actionAt||hit.witness.actionSize!==v.witness.actionSize)return null
 if(hit.store){
   if(v.store?.appid!==r.steamId||hit.store.digest!==v.store.digest||hit.store.lang!==lang(v))return null
   if(!v.store.evidence?.some(x=>x.at===hit.store.evidence[0].at&&x.size===hit.store.evidence[0].size))return null
 }else if(!v.archive||v.archive.field!==hit.archive.field||hit.archive.at!==v.archive.at||hit.archive.size!==v.archive.size)return null
 const w=hit.witness
 if(v.engine==='deduce'&&(!w.result||w.inputs?.length<2||w.grouped||
    v.witness.grouped||w.relation!==v.witness.relation||w.inputs.length!==v.witness.inputs?.length||
    [...w.inputs,w.result].some((x,i)=>{const y=i===w.inputs.length?v.witness.result:v.witness.inputs[i]
      return x.at!==y?.at||x.size!==y?.size})))return null
 return {field:hit.store?.lang||'summary',at:w.actionAt,size:w.actionSize,
    constraint:w.result?[w.result.at,w.result.size]:null,inputs:w.inputs?.map(t=>[t.at,t.size]),digest:hit.store?.digest,
    context:hit.store?.evidence?.map(x=>[x.at,x.size])||[[hit.archive.at,hit.archive.size]],
    front:!hit.store,source:'validated'}
}
function evidence(r,v,bank){
 if(!active(v))return null
 if(v.engine==='dispatch'||v.engine==='deduce')return specialized(r,v)
 const i=roles.indexOf(specFor(v.engine,v.pattern)),pair=bank[0].find(x=>x[0]===i)
 if(v.store){
   if(v.store.appid!==r.steamId||!['english','schinese'].includes(lang(v)))return null
   if(!v.store.digest||v.store.digest!==bank[lang(v)==='english'?1:2])return null
 }
 const chain=bank[3].find(x=>x[0]===v.key)
 if(chain){
   const [,field,i,at,size,b,n,c,m]=chain
   return {field,at,size,constraint:[b,n],objective:[c,m],front:true,source:'synopsis',
    cue:synopsisLabel(i),digest:field==='summary'?undefined:bank[field==='english'?1:2]}
 }
 if(!pair)return null
 const [,field,line,at,size,b,n,front]=pair
 return {field,at,size,constraint:[b,n],line,front:!!front,source:'action-result',
   digest:field==='summary'?undefined:bank[field==='english'?1:2]}
}
// A variant can require a very different decision from the one made in
// another mode of that same engine. Test for explicit evidence of this mode.
const narrow={
 'settle.sweep':/公共设施|住房|居民需求|吸引居民|安置居民|居民入住|人口增长|规划城镇|城市规划|城市建设|建造城市|城市建造/,
 'settle.switch':/供电|电网|接通能源|供能|输电|连接能源|能量网络/,
 'tactics.sweep':/扩张领土|扩展地盘|扩张领地|领土扩张|领地扩张|地块占领|连续地块|相邻地块|封锁地块/,
 'story.sweep':/影响关系|好感|信任|友情|人际关系|恋爱|爱情|伙伴关系|关系选择|建立关系|人情/,
 'story.switch':/线索|调查|查案|侦探|推理|辨别方向|判断去处/,
 'quest.sweep':/采果|采集委托|收集委托|接取委托|接下委托|收集任务/,
 'pulse.pulse':/抓拍|按拍|按键|敲击|节拍输入|拍点|判定线|音符|音乐游戏|节奏游戏|音游/,
 'idle.sweep':/自动生产|自动化|挂机收益|自动收益|自动采集|自动开采|离线收益|自动加工|升级机器/,
 'duel.pulse':/格挡|弹反|反弹|招架|回击|反击/,
 'aim.sweep':/跟踪目标|跟踪移动|摄影|拍摄|照相|取景|拍照|跟拍|观鸟/
}
function incumbentShape(r,v){
 const focus=narrow[v.key]
 if(!focus)return null
 const explicit=focus.test([r.genre,...r.play||[],r.summary].join('、'))
 return explicit?'fits':'unclear'
}
const mixed={
 'pulse.pulse':/音游|节拍动作|节奏游戏/,
 'survive.switch':/节奏|音乐|弹幕音乐|舞蹈|平台跳跃/,
 'survive.pulse':/节奏|音乐|弹幕音乐|舞蹈|平台跳跃/,
 'dispatch.switch':/烹饪|餐厅|家庭|多人协作|社交|真人合作/,
 'tactics.pulse':/第一人称|自走棋|卡组战斗|即时动作/,
 'workshop.switch':/视觉小说|恋爱模拟|剧情选择|生存制作|制作生存|角色扮演|家庭|开放世界|派对|烹饪合作/,
 'settle.sweep':/大战略|即时战略|政治模拟|经营交通|塔防/,
 'collect.switch':/场景解谜|生活模拟|开店|卡牌战斗/
}
function grade(r,v,bank){
 const ok=valid(v)
 if(!ok)return {key:v?.key||'',scope:'none',score:0,decision:'invalid',promote:false}
 const {strength,protectedType}=axis(r,v.engine)
 const scope=level(r,v)
 const witness=evidence(r,v,bank)
 const near=bank[4].includes(v.key)?'fits':incumbentShape(r,v)
 const topic=Math.max(strength,witness?.source==='synopsis'?2:0)
 const lead=near==='unclear'?Math.min(topic,1):topic
 const anchored=near==='fits'||(near===null&&protectedType)
 const mixedFocus=!!mixed[v.key]?.test([r.genre,...(r.play||[]).slice(0,3)].join('、'))
 const rival=!!specFor(v.engine,v.pattern)?.other.test([r.genre,...(r.play||[]).slice(0,2)].join('、'))
 const direct=!!witness
 const isPass=active(v)
 const score=scope==='core'?10:Math.min(10,lead+Number(anchored)+Number(scope==='part')+5*Number(direct)+Number(!!witness?.front))
 // A long feature list alone cannot establish a priority. An exception
 // requires actual cross-checks, separate inputs and a matching synopsis.
 const foreground=!!witness?.front||!!(v.engine==='deduce'&&bank[5]&&witness?.inputs?.length>=2&&strength>=2)
 const qualifies=isPass&&direct&&scope!=='none'&&foreground&&!mixedFocus&&!rival&&
   (topic>=2||(topic===1&&witness.front))&&
   (scope!=='analogy'||(topic>=2&&witness.front))
 return {key:v.key,scope,score,decision:v.proof?.decision||'unknown',confidence:v.confidence,
  typeStrength:strength,foreground,anchored,variant:near,witness,mixedFocus,rival,promote:!!qualifies}
}
function locked(row,offers){
 return row.editorial||row.selectedKey!=null||row.selected!=null||row.selection!=null||row.recipe!=null||row.choice!=null||row.choices!=null||row.answer!=null||
   offers.some(v=>!v||manual(v))||new Set(offers.map(v=>v.key)).size!==offers.length
}
export function assess(row){
 const offers=Array.isArray(row?.available?.[0])?row.available[0]:[]
 const skip=(reason,scores=[])=>({reason,scores,suggestion:null})
 if(offers.length<2)return skip('no-alternative')
 if(locked(row,offers))return skip('protected')
 if(!active(offers[0]))return skip('ineligible-head')
 const input=raw(row)
 const r=input&&typeof input.summary==='string'&&!Array.isArray(input.play)&&Array.isArray(input.tags)?{...input,play:input.tags}:input
 if(!r||!Array.isArray(r.play)||typeof r.genre!=='string')return skip('unbound')
 const bank=pairs.get(stamp(r))||[parse(r),null,null,...synopsis(r)]
 const scores=offers.map(v=>grade(r,v,bank))
 const [head,...rest]=scores
 if(head.scope==='none'||head.scope==='core'||head.witness)return skip('established',scores)
 const candidates=rest.filter(x=>x.promote).sort((a,b)=>b.score-a.score)
 if(!candidates.length)return skip('no-direct-alternative',scores)
 const best=candidates[0],v=offers[scores.indexOf(best)]
 if(offers[0].engine===v.engine)return skip('same-family',scores)
 if(best.score<policy.minimum||best.score-head.score<policy.margin)return skip('close',scores)
 if(rest.some(x=>x!==best&&x.witness&&best.score-x.score<policy.runnerUp))return skip('multiple-decisions',scores)
 if(head.scope==='part'&&(head.variant!=='unclear'||best.scope==='analogy'))return skip('incumbent-part',scores)
 if(head.variant==='fits'||head.anchored&&head.typeStrength>=2)return skip('incumbent-focus',scores)
 if(offers[0].confidence==='strong'&&head.variant!=='unclear')return skip('strong-head',scores)
 const strong=best.score>=9&&best.typeStrength>=2&&best.witness.front&&best.scope!=='analogy'&&head.scope==='analogy'&&!head.anchored
 const origin=best.witness.field==='summary'?'百科说明':'商店资料'
 const link=best.witness.cue||({
   'dispatch.switch':'分派人手参与生产','dispatch.sweep':'分派人手处理多处任务','dispatch.pulse':'按预告调整派工',
   'tactics.pulse':'布置防御塔','workshop.switch':'制作与销售','workshop.pulse':'加工交付',
   'deduce.switch':'核对多条证据','deduce.sweep':'核对不同时间条件','deduce.pulse':'追查交接顺序'
 })[v.key]||specFor(v.engine,v.pattern)?.what
 const why=origin+'提到'+link+'。比起'+action(offers[0])+'，可考虑改为'+action(v)+'。'
 return {scores,reason:'recommend',suggestion:{before:head.key,after:v.key,why,confidence:strong?'strong':'partial'}}
}
