import {tagsOf,leadOf,lines,storeText,limits,position} from './language.mjs'
import {roles} from './roles.mjs'
import {delegate} from './dispatch.mjs'
const agent=/^(?:you |players? |(?:as |in |when |while |from |with |on |at |to |for |after |before |through )[^.!?]{0,66}, |[•*-] ?)?(?:choose|hit|earn|switch|collect|combo|pilot|experience|leap|jump|fly|race|place|tap|putt|build|select|upgrade|drift|lay|sell|explore|dodg\w*|aim|hold|adjust|drive|navigate|glide|keep|control|perform|move|merge|avoid|prepare|play|combine|survive|take|discover|start|press|follow|create|manage|develop|expand|train|challenge|brew|turn|time|forge|assemble|solve|pick|plan|cook|get|escape|run|hire|capture|recruit|push|compete|construct|investigate|customize|gather|switch|swap|watch|use|enjoy|buy|help|match|trade|grow|organize|arrange|decorate|lead|make|bake|travel|find|sneak|face|balance|become|design|embark|try|outsmart|dodge|learn|master|sell|discover|guide|track|swing|press|serve|brew|put|draw|cast|draft|sell|paint|place)\b|\b(?:you (?:are able to |can |will |have to |must |get to |need to )?|you['’]ll|your (?:decisions|choices|decks?|driving|skills|path|strategy|creativity|city|moves?|timing|business|journey|adventure))\b/i
const imperative=/^(?:你|您|通过|在|根据|把|从|前往|跟随|加入|作为|带领|帮助|扮演|选择|亲自|让|为|以|和|用|收集|控制|沿|完成|来到|化身|玩家|运用|当|先|给|操作|调整|利用|参加|面对|为了|记住|注意|驾驶|躲避|找出|创建|成为|不要)/
const other=/^(?:他|她|它|他们|朋友|队友|老板|敌方|敌人|对手|机器人|其他|电脑|系统|顾客|同伴|市民|船员|工人|NPC|助手|自动)|(?:由|交给)(?:队友|其他|对方|系统|敌方|电脑|同伴|机器)|游戏(?:内|中)?的(?:敌|对手)|这一次他|你只能看|遵照命令|自动(?:点击|闪避|格挡|售卖|建造|移动|起跳)|\b(?:they|he|she|your friends?|the enemy|your opponents?|your companions?|a rival|the computer|other players|the system|the ai|bots?|characters?) (?:will |can |must |also |to |automatically )*(?:take|make|perform|move|drive|jump|play|build|choose|control|construct|cast|sell|cook|assign|pick|manage|use|decide|avoid)\w*\b/i
function hasPlayer(line,m){
 const t=line.t.trim()
 if(other.test(t))return false
 return line.field==='english'?agent.test(t):imperative.test(t)||m.index<=4||/(?:你|您|玩家)(?:可以|需要|将|能|可|要|来|的)/.test(t)
}
const score=x=>x[6]*100+(x[7]?20:0)+(x[8]?15:0)+(x[1]==='summary'?10:x[1]==='english'?2:0)-Math.min(x[2],99999)/100000
export const fields=(r,sources)=>[...lines(typeof r.summary==='string'?r.summary:''),
 ...sources.filter(Boolean).flatMap(p=>lines(storeText(p),p.lang,p.summary.length))]
// Claim tuple = [role index,field,sentence,span,action,size,explicit outcome,
//                short field,player relationship,side context,consequence offset,size].
export function extract(record,sources=[]){
 const text=fields(record,sources)
 const tags=tagsOf(record),chosen=[],hits=new Map()
 let flags=limits(tags)
 for(const line of text){
  flags|=limits(line.t)
  const h=delegate(line)
  if(h){
   const a=[h.pattern,...position(line,h.m),+h.strong,+line.front,1,0,h.agent]
   if(!hits.has(h.pattern)||score(a)>score(hits.get(h.pattern)))hits.set(h.pattern,a)
  }
 }
 for(const [i,r] of roles.entries()){
  if(!r.domain.test(tags))continue
  let best=null
  for(const l of text){
    const a=r.action.exec(l.t)
    if(!a||other.test(l.t.trim()))continue
    const e=r.result.exec(l.t)
    const linked=e&&Math.abs(e.index-a.index)<=124&&(e.index+e[0].length<=a.index||e.index>=a.index+a[0].length)
    const player=hasPlayer(l,a)
    const explicit=linked&&player&&!l.side
    const hit=[i,...position(l,a),+!!explicit,+l.front,+player,+l.side,linked?l.at+e.index:-1,linked?e[0].length:0]
    if(!best||score(hit)>score(best))best=hit
  }
  if(best)chosen.push(best)
 }
 const orders=[...hits.values()].sort((a,b)=>score(b)-score(a))
 return [flags,chosen,orders.slice(0,1)]
}
export function strength(entry,rule,r){
 const words=tagsOf(r)
 return !!entry?.[6]&&rule.domain.test(leadOf(r))&&!rule.other.test(words)&&
   (entry[7]===1||rule.domain.test(r.genre||''))&&!entry[9]
}
