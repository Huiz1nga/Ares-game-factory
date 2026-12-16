// The encyclopedia and workbench agree on a role. The classic project's must/exclude list is separate.
import {byId,roles,describe,label,plan} from './all.mjs'
import {matchingDraft} from './resume.mjs'
import {decisionScope} from './intent.mjs'
import {artFor,responseFor} from '../../fusion/weave/evidence.mjs'
const keys=['play','art','feel'],key='zaochang.studio.v1.atlas-trio'
const safe=x=>String(x||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const empty=()=>[null,null,null]
export function restoreRoles(ids){
  const values=empty()
  if(Array.isArray(ids)&&ids.length===3){
    for(const i of [0,1,2])if(byId.has(ids[i])&&!values.includes(ids[i]))values[i]=ids[i]
  }
  return values
}
export function setRole(ids,id,i){
  if(![0,1,2].includes(i)||!byId.has(id))throw Error('参考无效')
  const next=restoreRoles(ids),at=next.indexOf(id)
  if(at===i)next[i]=null
  else{
    if(at>=0)next[at]=null
    next[i]=id
  }
  return next
}
function load(){
  try{return restoreRoles(JSON.parse(localStorage.getItem(key)))}catch{return empty()}
}
let chosen=load(),previous=null,saved=true
export function changeRole(id,i){
  const next=setRole(chosen,id,i)
  previous=chosen;chosen=next;save()
}
function save(){
  try{localStorage.setItem(key,JSON.stringify(chosen));saved=true}catch{saved=false}
}
export function undoRoles(){
  if(previous){chosen=previous;previous=null;save()}
}
export function clearRoles(){
  previous=chosen;chosen=empty();save()
}
export const countRoles=()=>chosen.filter(Boolean).length
export const chosenRole=id=>roles[chosen.indexOf(id)]||''
export function linkFor(ids){
  return '/studio/forge/'+(ids.some(Boolean)?'?'+new URLSearchParams({ids:ids.join(',')}):'')
}
export function weaveProfile(g,p,f={}){
  const row=byId.get(g.id)
  if(!row)return {...p,role:[],momentsOnly:[]}
  const role=keys.filter((_,i)=>row.available[i].length&&(!f.momentsOnly||row.available[i][0].proof.decision==='pass'))
  const clear=row.available.some(list=>list[0]?.proof.decision==='pass')
  return {...p,role,momentsOnly:clear?[true]:[]}
}
export function roleOptions(id){
  const row=byId.get(id)
  if(!row)return ''
  const from=chosen.indexOf(id)
  return '<section class="weave-picks"><h3>用在三款造新游</h3><p>选这款最打动你的地方，另外两项留给别的游戏。</p>'+
    roles.map((title,i)=>{
      const item=row.available[i][0],existing=byId.get(chosen[i])
      const weak=item?.proof?.decision==='confirm'
      const active=from===i
      const cta=active?'已选 · 移除':from>=0?'移到这里':existing?'替换':'选这个'
      const change=existing&&!active?'将替换《'+existing.title+'》':''
      const origin=!item?'待补':weak?'创意联想':i===0?decisionScope(row,item).title:item.scenery?'环境与取色':item.measurement?'截图取色':item.mode==='dossier'?'档案':'提炼'
      const play=byId.get(chosen[0])?.available[0][0]
      const note=change||(!item?'可先选入，再由你指定':i===1?artFor(item):i===2&&play?responseFor({...play,...item}):describe(item,i))
      return '<button type="button" data-do="use-forge" data-id="'+safe(id)+'" data-i="'+i+'" aria-pressed="'+active+'">'+
        '<b>'+title+'</b><span><strong>'+safe(label(item,i))+'</strong><small class="origin">'+origin+'</small><small>'+safe(note)+'</small></span><em>'+cta+'</em></button>'
    }).join('')+'</section>'
}
export function updateRoleDock(fallback=[]){
  const el=document.querySelector('#weave-dock'),entry=document.querySelector('#forge-entry')
  if(!el||!entry)return
  const n=countRoles()
  const cards=chosen.map((id,i)=>{
    const p=byId.get(id),v=p?.available[i][0],preview=v?label(v,i):'待补充'
    if(!p)return '<button data-do="find-role" data-i="'+i+'"><em>＋</em><span>'+roles[i]+'<b>挑一款</b></span></button>'
    return '<button data-do="detail" data-id="'+safe(id)+'" title="'+safe(p.title+' · '+preview)+'"><span>'+roles[i]+'<b>'+safe(p.title)+'</b></span></button>'
  }).join('')
  const path=linkFor(n?chosen:fallback)
  entry.href=path
  entry.title=n?'按你指定的分工进入工作台':fallback.length?'按经典设计单选入顺序进入工作台':'先挑玩法，再选画面、手感'
  const result=n===3?plan(chosen):null
  let draft=null
  if(n===3)try{draft=matchingDraft(JSON.parse(localStorage.getItem('zaochang.studio.v1.forge')),chosen)}catch{}
  const labelText=n<3?'去补选':draft?'继续草稿':result.status==='ready'?'生成试玩':'确认缺项'
  if(draft)entry.title='三款顺序相同，继续上次的版本。可另开副本。'
  const tools=previous?'<button class="restore-roles" data-do="undo-role">撤销</button>':''
  el.innerHTML=n?'<div class="tray">'+cards+'</div><div class="tray-actions">'+tools+'<button data-do="clear-roles">清空</button><a class="primary" href="'+safe(path)+'">'+labelText+' ↗</a></div>':tools
  // Start every new atlas visit with all three roles in view. An existing classic
  // design keeps its own dock until its author starts a separate trio.
  const useTrio=!!n||!!previous||fallback.length===0
  if(!n&&useTrio)el.innerHTML='<div class="tray">'+cards+'</div><div class="tray-actions">'+tools+
    '<a class="draft-idea" href="/studio/forge/?idea=1">写一句想法</a><a class="primary" href="/studio/forge/?blind=1">全库盲抽 ↗</a></div>'
  el.hidden=!useTrio
  el.parentElement.classList.toggle('has-trio',useTrio)
  if(!saved)el.insertAdjacentHTML('afterbegin','<small>仅本页保留</small>')
}
