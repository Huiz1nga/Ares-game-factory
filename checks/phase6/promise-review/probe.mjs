// Internal public-profile checks. No user state, DOM, writes or sampling.
// Each group uses one fixed trio. A retry/re-order never changes its membership.
import {plan,byId,compact,readRecipe} from '../../../studio/forge/all.mjs'
import {arrangements,pinEdits} from '../../../studio/forge/arrange.mjs'
import {actionMenu,previewAction,manualAction,fillMissing} from '../../../studio/forge/action-menu.mjs'
import {entryKey,revise,choicesFor} from '../../../studio/forge/refine.mjs'

const city='west-cyberpunk-2077',race='console-forza-motorsport-6'
const ABC='012',ACB='021',pins=[true,false,false]
const settings={seed:6743,target:7,difficulty:'hard'}
const cases=[
 ['A','首选与锁位掩码',['A3','F2','BAL']],
 ['B','已选次要玩法',['A3',city,'F2'],{picks:['story.sweep',null,null]}],
 ['C','同动作的作者自定来源',['A3','BAL','D5'],{picks:['~jump.pulse',null,null]}],
 ['D','进阶目标',['D5','A3','F2'],{challenge:'decision'}],
 ['E','互换后画面和手感同时缺位',['A3','D7',race],{picks:['story.sweep',null,null]}],
 ['F','原稿自定画面和手感，主动解除这两锁',['A3','F2',city],{picks:[null,'~ink.base','~weight.standard']}],
 ['G','预览中另选画面和手感',['BAL','A3','F2']],
 ['H','依赖水墨的自选构图',['D5','A3','BAL'],{picks:['~quest.switch',null,null],composition:'waterwheel'}],
 ['I','同一分工补缺后再换位',['D5','F6','G6']],
 ['J','固定作品缺玩法',['G6','BAL',city]],
 ['K','分工已更新，仍持有上次卡片',['A3','D5','BAL']],
 ['L','传入顺序与旧稿首位不同',['A3','F2','D5']]
]

const sig=p=>p.selections.map((v,i)=>[p.ids[i],v?.key??null,v?.mode??null,v?.proof?.decision??null])
const logic=p=>[...sig(p)[0],p.selections[0]?.engine??null,p.selections[0]?.pattern??null,
 ...['challenge','difficulty','seed','target'].map(k=>p.options[k]??null)]
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const frame=p=>({roles:sig(p),status:p.status,missing:p.missing,config:p.config,
  challenge:p.options.challenge??null,composition:p.options.composition??null})
const view=v=>({order:v.order.join(''),lost:v.lost,...frame(v.plan)})
const get=(vs,order)=>vs.find(v=>v.order.join('')===order)
const swap=ids=>[ids[0],ids[2],ids[1]]
const commitSwap=p=>get(arrangements(p.ids,{base:p,pinned:pins}),ACB)
const names=p=>p.ids.map(id=>byId.get(id).title)
function menu(vs,v,edits=new Map()){
 const j=vs.indexOf(v)
 return actionMenu(vs,j,edits).map(g=>{
   const item=g.options[0],active=g.options.find(a=>a.active)
   const out=previewAction(vs,edits,g,item)
   return {from:j,to:g.index,order:g.order.join(''),first:item.value.key,active:active?.value.key??null,
     origin:item.origin,keys:g.options.map(a=>a.value.key),preview:view(out.trial)}
 })
}
function one([id,label,ids,overrides={}]) {
 const findings=[],evidence={}
 const require=(rule,ok,why)=>findings.push({rule,ok:!!ok,why})
 const p=plan(ids,{...settings,...overrides}),snapshot=structuredClone(frame(p))
 const vs=arrangements(ids,{base:p,pinned:pins}),a=get(vs,ABC),b=get(vs,ACB)
 if(!a||!b)throw Error(id+' 缺少原序或交换序，请检查公开接口变化。')
 const swapped=b.plan
 const routes=vs.map(view)
 const title=names(p)
 const menus={original:menu(vs,a),swapped:menu(vs,b)}
 const group=menus.swapped[0]
 require('R1',vs.length===2&&eq(a.plan.ids,ids)&&eq(swapped.ids,swap(ids)),'仅 ABC 与 ACB')
 require('R2',vs.every(v=>eq(logic(v.plan),logic(p))),'固定玩法作品、选择键、来源、规则、挑战与基本参数')
 require('R3',Object.values(menus).flat().every(g=>g.preview.roles[0][0]===ids[0]),'菜单仍由 A 提供玩法')
 if(group){
   require('R4',group.from===group.to,'打开动作菜单保持当前分工')
   require('R5',eq(group.preview.roles[0],sig(swapped)[0]),'首卡即当前动作及来源')
 }
 if(p.status==='ready'&&swapped.status==='ready'){
   const back=commitSwap(readRecipe(compact(swapped))).plan
   evidence.back=frame(back)
   const changed=!eq(sig(p),sig(back))||!eq(p.config,back.config)
   require('R6',!changed||b.lost.length>0,'两次采用交换后可还原，或首次明确标出损失')
 }
 switch(id){
   case 'A': {
     const locks=[[false,false,false],pins,[true,true,false],[true,false,true],[true,true,true]]
     const counts=locks.map(pinned=>arrangements(ids,{base:p,pinned}).length)
     const invalid=[arrangements([ids[0],ids[0],ids[2]],{base:p,pinned:pins}),
       arrangements(ids,{base:p,pinned:[true,false]}),arrangements(ids,{base:p,pinned:[1,false,false]})]
     evidence.counts=counts
     require('R1',eq(counts,[6,2,1,1,1])&&invalid.every(a=>!a.length),'空锁、单锁、双锁、全锁与非法输入边界')
     break
   }
   case 'B': {
     const m=actionMenu(vs,vs.indexOf(b))[0]
     const active=m?.options.find(a=>a.active)
     evidence.activePosition=active?m.options.indexOf(active)+1:null
     const alt=manualAction(vs,vs.indexOf(b),'deck.switch')
     evidence.manualAllowed=!!alt
     if(alt)evidence.manualPreview=view(previewAction(vs,new Map(),alt,alt.options[0]).trial)
     require('R7',!alt,'若承诺锁住具体玩法，应在切换玩法前另取授权')
     break
   }
   case 'C':
     require('R8',group?.first==='~jump.pulse'&&group?.origin==='author'&&
       !group.keys.includes('jump.pulse'),'同码自定仍为作者选择，不回写成原作')
     break
   case 'D':
     require('R8',vs.every(v=>v.plan.config?.challenge==='decision'&&
       !actionMenu(vs,vs.indexOf(v)).length&&!manualAction(vs,vs.indexOf(v),'jump.sweep')),'挑战不被菜单替换')
     break
   case 'E':
     evidence.correctSlotMissing=[...swapped.missing]
     require('R9',eq(swapped.missing,[1,2])&&swapped.config===null,'不替缺位画面和手感编造答案')
     break
   case 'F': {
     const forced=arrangements(ids,{base:p,pinned:pinEdits(p).map((on,i)=>i===0||on)})
     evidence.keptLocks=forced.map(v=>v.order.join(''))
     require('R9',eq(evidence.keptLocks,[ABC])&&eq(b.lost,[1,2]),'保留两锁则不可换，主动解锁后标出丢失的两项')
     break
   }
   case 'G': {
     const g=manualAction(vs,vs.indexOf(a),'deck.pulse')
     if(!g)throw Error('G 需先由作者选自定动作')
     const edits=previewAction(vs,new Map(),g,g.options[0]).edits
     for(const [i,key] of [[1,'~dusk.base'],[2,'~weight.standard']]){
       if(!choicesFor(p,i).some(x=>x.item.key===key))throw Error('G 原预览选项已变化')
       edits.set(entryKey(p,i),key)
     }
     const current=revise(a,edits),other=revise(b,edits),restored=revise(a,edits)
     evidence.pending={current:view(current),other:view(other),restored:view(restored)}
     require('R9',eq(logic(current.plan),logic(other.plan))&&eq(frame(current.plan),frame(restored.plan)),'临时玩法不丢，未采用时切回原序可找回预览编辑')
     require('R10',[1,2].every(i=>other.lost.includes(i)),'换位使临时选择失效，采用前应给出提示')
     break
   }
   case 'H':
     require('R10',p.config.composition==='waterwheel'&&(swapped.config?.composition==='waterwheel'||b.lost.includes(1)),'依赖原世界的构图不能无提示消失')
     break
   case 'I': {
     const j=vs.indexOf(b),g=actionMenu(vs,j)[0],item=g?.options.find(x=>x.active)
     if(!item)throw Error('I 当前动作不可见')
     const first=previewAction(vs,new Map(),g,item)
     const answer=fillMissing(vs,first,new Map([[2,'weight.standard']]))
     const moved=revise(a,answer.edits),back=revise(b,answer.edits)
     evidence.filled={first:view(first.trial),chosen:view(answer.trial),moved:view(moved),back:view(back)}
     require('R9',answer.trial.direct&&eq(answer.trial.plan.ids,swapped.ids)&&
       answer.trial.plan.selections[2]?.mode==='custom'&&eq(frame(answer.trial.plan),frame(back.plan)),'手动补缺只适用于同作品同角色，返回可恢复')
     require('R10',moved.lost.includes(2),'补选答案离开当前分工，采用前应提示')
     break
   }
   case 'J': {
     const j=vs.indexOf(a),g=manualAction(vs,j,'jump.sweep')
     evidence.explicit=g?view(previewAction(vs,new Map(),g,g.options[0]).trial):null
     require('R8',vs.every(v=>v.plan.missing.includes(0))&&evidence.explicit?.roles[0][2]==='custom','锁住无候选的作品时必须由作者自定')
     break
   }
   case 'K': {
     const old=actionMenu(vs,vs.indexOf(a))[0]
     if(!old){evidence.stale='锁定后没有可用卡片';break}
     const next=arrangements(swap(ids),{base:p,pinned:pins})
     evidence.stale={before:p.ids,now:next[old.index]?.plan.ids??null}
     try{evidence.stale.result=view(previewAction(next,new Map(),old,old.options[0]).trial)}
     catch(error){evidence.stale.error=error.message}
     require('R11',!!evidence.stale.error,'旧卡片不能在另一组画面手感上直接生效')
     break
   }
   case 'L': {
     const bag=[ids[1],ids[0],ids[2]]
     const shifted=arrangements(bag,{base:p,pinned:pins})
     evidence.shifted=shifted.map(view)
     require('R12',shifted.every(v=>v.plan.ids[0]===ids[0]||v.lost.includes(0)),'首位与原稿锁定作品不同，调用方应按 ID 复核')
     break
   }
 }
 require('R0',eq(snapshot,frame(p)),'只预览不改写原稿')
 return {id,label,ids,title,base:snapshot,autoPin:pinEdits(p),routes,menus,evidence,findings}
}
export function runChecks(){
 return cases.map(one)
}
