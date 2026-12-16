import {manualGame} from '../../fusion/weave/designed.mjs'
import {games,tempos} from '../../fusion/weave/components.mjs'
import {finishes} from '../../fusion/weave/appearance.mjs'
import {primary,detailKeys,authorChoice} from '../../fusion/weave/intent.mjs'
import {labels,roles} from './all.mjs'
import {responseFor,artFor} from '../../fusion/weave/evidence.mjs'
import {scopeFor} from '../../library/role-match/index.mjs'
import {raw} from '../../library/role-match/stage.mjs'
import {localizedWitness} from '../../library/store-zh/index.mjs'

const designGame=key=>manualGame(key)||games[key]

// The catalogue answers "can we try a specific action?". Scope is a separate,
// stricter question about which of the original player's decisions survives.
export function decisionScope(row,v){
  if(v?.mode==='custom')return {kind:'custom',title:'由你指定',why:'保留原选为灵感，实际玩法由你指定。',loss:designGame(v.engine).omits}
  if(v?.extractor==='chains')return {kind:'analogy',title:'改编待确认',why:v.reason,loss:games[v.engine].omits}
  const local=v?.extractor==='localized'
  if(local){
    const record=raw(row)
    if(v.mode!=='rule'||v.key!==v.engine+'.'+v.pattern||v.proof?.decision==='veto'||!record||
      record.title!==row.title||!localizedWitness(record,0,v).length)
      return {kind:'none',title:'来源待确认',why:'无法核对这条操作或原文的位置。',loss:'保留玩法供你选择，不当作参考依据。'}
  }
  if(v?.engine==='deduce'){
    const strong=v.proof?.decision==='pass'&&!!v.witness?.relation
    return {kind:strong?'part':'analogy',title:strong?'借用局部线索':'推理方式待确认',
      why:strong?'保留核对与排除的动作，线索和答案均为原创。':'从调查方向联想到逐项排除，请确认是否合意。',loss:games.deduce.omits}
  }
  // A Chinese source used to be checked against the English document hash.
  // Never let an altered source or an English phrase pass as a Chinese one.
  const base=scopeFor(row,local?{...v,store:{...v.store,lang:v.store.locale}}:v)
  // Later actions may not have entries in the original scope table.
  // Keep the limited, witnessed operation. Neither implies a primary loop.
  if(base.kind==='none'&&local&&v.proof?.decision==='pass'&&
    (v.engine==='expedition'&&v.pattern==='sweep'&&(v.rule.startsWith('zh.reserve.')||
      /^(?:zh|en)\.consequence20\.(?:depth|deadline|retreat|loss)$/.test(v.rule))||
     v.engine==='dispatch'&&v.rule.startsWith('zh.compare.'))){
    return {kind:'part',title:'只借部分玩法',why:v.reason,loss:v.limit}
  }
  const compact={core:'保留主要选择',part:'只借部分玩法',analogy:'玩法为联想',none:'待确认',custom:'由你指定'}
  if(v?.mode==='dossier'&&base.kind==='analogy')return {kind:'dossier',title:'编辑选定',why:'这项按编辑档案改编，原作的主要决策仍待核对。',loss:base.loss}
  if(base.kind==='analogy'&&local&&v.proof?.decision==='pass'&&!/动作的执行者或方向不同|同一词语指向不同操作/.test(base.why))
    return {kind:'part',title:'只借部分玩法',why:'原作介绍能支持局部动作，是否为核心取舍仍待核对。',loss:base.loss}
  return {...base,title:compact[base.kind]}
}
function node(tag,text){
  const el=document.createElement(tag)
  if(text)el.textContent=text
  return el
}
function select(label){
  const el=node('select')
  el.setAttribute('aria-label',label)
  return el
}
function fill(el,items,pick){
  el.replaceChildren()
  for(const [value,label] of items)el.add(new Option(label,value))
  if(items.some(x=>x[0]===pick))el.value=pick
}
export function designPanel(i,choice,play,apply,preview=false){
  const panel=node('details')
  panel.className='author-design'
  const pin=choice?.rule==='author-design'
  const title=node('summary',(pin?'修改自定':'自己设计')+roles[i])
  const body=node('div')
  const base=select(['玩法大类','场景地域','操作响应'][i])
  const detail=select(['具体玩法','画面处理','时间节奏'][i])
  const example=node('p'),info=node('small','沿用三款参考。单独改的这项记为自定，可随时撤销。')
  const commit=node('button','应用到这一局')
  commit.type='button';commit.dataset.applyDesign=String(i)
  body.append(base,detail,example,info,commit)
  panel.append(title,body)
  const group=choice?.[['engine','world','feel'][i]]
  const current=[choice?.pattern,choice?.look||'base',choice?.tempo||'standard'][i]
  const locked=i===2&&play?.engine==='pulse'
  if(locked)info.textContent='乐曲按固定拍速播放。换回其他玩法时，沿用先前的时间节奏。'
  fill(base,primary[i].map(k=>[k,labels[k]]),group)
  function update(){
    const key=locked?current:detail.value
    const value=authorChoice(i,'~'+base.value+'.'+key)
    if(!value)return
    example.textContent=i===0?designGame(base.value).omits:i===1?artFor(value):
      responseFor({...play,feel:base.value,tempo:value.tempo})
    const same=base.value===group&&key===current
    commit.disabled=same
    commit.textContent=same?'和当前设置相同':preview?'预览这项改编':'应用到这一局'
    commit.onclick=()=>apply(value)
  }
  function refresh(forced){
    const keys=locked?['standard']:detailKeys(i,base.value)
    const desc=k=>i===0?designGame(base.value).variants[k]:i===1?k==='base'?'基础画面':finishes[k][0]:
      play?.engine==='pulse'?'按乐曲拍速':k==='standard'?'标准节奏':tempos[k][0]
    fill(detail,keys.map(k=>[k,desc(k)]),forced)
    detail.disabled=keys.length===1
    update()
  }
  refresh(current)
  base.onchange=()=>refresh(i===0?'sweep':detail.value)
  detail.onchange=update
  panel.ontoggle=()=>{if(panel.open)panel.scrollIntoView({block:'nearest'})}
  if(pin)panel.open=true
  return panel
}
