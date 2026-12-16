// Input is the resolved plan, never a catalogue guess. This file has no DOM or storage access.
import {labels,label} from '../all.mjs'
import {decisionScope} from '../intent.mjs'
import {decisionFor} from '../decision.mjs'
import {describeMechanism} from '../../../library/decision-contracts/index.mjs'
import {firstStep} from '../controls.mjs'
import {controlScheme} from '../host-player.mjs'
import {openingPrompt} from '../first-prompt/index.mjs'
import {openingPrompt as relayPrompt} from '../../../production/forge/relay/author/index.mjs'
import {explainFeel as relayFeel} from '../../../production/forge/relay/player.mjs'
import {explainFeel} from '../guidance.mjs'
import {placesFor} from '../places.mjs'
import {questChoice} from '../visual-choice/live/index.mjs'
import {artFor,responseFor} from '../../../fusion/weave/evidence.mjs'
import {makeDemo} from '../lens/index.mjs'
import {clockRate} from '../runtime.mjs'
import {comparable,paired,observation} from '../compare.mjs'

const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const copy=c=>({...c,...(c.grade?{grade:[...c.grade]}:{})})
const axis=[['engine','pattern'],['world','look','grade','composition'],['feel','tempo']]
const role=['玩法','画面','手感']
const words={engine:'玩法',pattern:'规则',world:'世界',look:'画法',grade:'取色',composition:'构图',feel:'操控',tempo:'时间节奏'}
const pace=c=>[clockRate(c,true,0),clockRate(c,false,0),clockRate(c,true,80)]
const distinct=xs=>[...new Set(xs.filter(Boolean))]

// Compare the actual settings. A changed title, a dormant tempo and a different
// label are not changes to an operation. No claim of pixel or outcome difference.
export function revisionDelta(a,b,slot){
  if(!a||!b||!axis[slot])return null
  // The spectrum brush is the sampled grade itself, with no extra drawing.
  const brush=c=>c.look==='spectrum'?undefined:c.look
  const changed=axis[slot].filter(k=>k==='look'?brush(a)!==brush(b):k==='tempo'&&a.engine===b.engine?
    !equal(pace(a),pace(b)):!equal(a[k],b[k]))
  const isolated=changed.length>0&&slot>0&&comparable(a,b,slot)
  const what=changed.map(k=>words[k]).join('、')
  let text
  if(!changed.length)text='与上一版相比，'+role[slot]+'设置相同。'
  else if(!isolated)text='与上一版相比，'+what+'有调整。'
  else if(slot===1&&!changed.includes('world')){
    text='世界不变，只换了'+what+'。'
  }else text='与上一版相比，只换了'+what+'。'
  return {changed,isolated,text}
}

function evidence(v,i,scope){
  const manual=v.mode==='custom'
  const uncertain=v.proof?.decision==='confirm'||i===0&&['analogy','none'].includes(scope.kind)
  let kind,tag
  if(manual){
    kind='manual'
    tag=v.rule==='manual-variant'?'你改编的':'你指定的'
  }else if(uncertain){
    kind='inspiration';tag='联想待确认'
  }else if(i===0&&['part','core'].includes(scope.kind)&&v.proof?.decision==='pass'){
    kind='mechanism';tag=scope.kind==='core'?'主要选择有据':'局部动作有据'
  }else if(i===1&&v.measurement?.count&&v.grade){
    kind='sample';tag='截图取色'
  }else{
    kind='adaptation'
    tag=v.mode==='dossier'?'档案改编':i===2?'手感推演':i===1?'画面改编':'局部改编'
  }
  const clue=manual?'这一格由你选择，作品名只保留为灵感。':
    [v.origin,(v.cues||[]).join('、')||v.reason].filter(Boolean).join(' · ')
  const bounds=distinct([!manual&&v.proof?.note,!manual&&scope?.why,scope?.loss,
    !manual&&i===2&&!v.limit?.includes('未测量')&&'响应时间来自本局规则，未测量参考作品。',
    !manual&&i===1&&'地标由造场绘制，不代表原作场景。',!scope&&v.limit])
  const cue=manual?(v.engine==='relay'?'同屏轮流，不支持联机。':'原选只作灵感，按你的设置生效。'):
    (v.cues||[]).filter(text=>text.length<=38).slice(0,2).join('、')||v.origin
  return {kind,tag,clue,cue,bounds}
}

function clockText(c){
  if(c.engine==='pulse')return '乐曲拍速固定，节奏选项不生效。'
  const [active,idle,reward]=pace(c)
  if(active!==idle)return '松键且点按执行完，局内速度降到 '+Math.round(idle*100)+'%。'
  if(reward!==active)return '得分后约 0.12 秒降到 '+Math.round(reward*100)+'% 速度。'
  return active===1?'局内时钟为原速。':'局内速度为原速的 '+Math.round(active*100)+'%。'
}

export function inspectReferences(p,{previous,opening}={}){
  if(p?.status!=='ready'||!p.config||p.rows?.length!==3||p.selections?.length!==3||p.selections.some(v=>!v))return null
  const c=p.config,[play,art,feel]=p.selections
  const d=decisionFor(c),rule=describeMechanism(c),scheme=controlScheme(c)
  const demo=makeDemo(c),guide=c.engine==='relay'?relayFeel(c):explainFeel(c)
  if(!scheme||!d||!rule||!demo||!guide)return null
  const scope=decisionScope(p.rows[0],play)
  const slots=p.selections.map((v,i)=>({
    role:role[i],title:p.rows[i].title,proof:evidence(v,i,i===0?scope:null),
    delta:revisionDelta(previous?.config,c,i)
  }))
  const prompt=(c.engine==='relay'?relayPrompt:openingPrompt)(c,opening)
  const start=firstStep(c)
  Object.assign(slots[0],{
    name:rule.verb,controls:scheme[1],button:scheme[0],start:prompt?.check||start||scheme[1],
    question:prompt?.question||rule.choice,observe:rule.visible,caution:prompt?.limit||rule.limit,
    choice:d.prompt,move:d.move,cost:d.cost,alternative:d.alternative
  })
  const choice=questChoice(c),custom=choice&&c.composition===choice.key
  const place=custom?null:placesFor(c)?.summary
  const grade=art.measurement?.count&&equal(art.grade,c.grade)&&Array.isArray(c.grade)?
    c.grade.slice(0,3).filter(color=>/^#[0-9a-f]{6}$/i.test(color)):[]
  Object.assign(slots[1],{
    name:distinct([labels[c.world],custom?choice.after:'',c.look?label(art,1):'']).join(' · '),
    observe:custom?choice.where:place||artFor({world:c.world}),
    treatment:c.look?artFor(art):'保留本局基础画面。',
    provenance:custom?'构图由你另选，设备不支持时回到原景。':place?'远景由造场绘制。':'这里描述配色方向，未单独标注地标。',
    colors:grade,count:grade.length?art.measurement.count:0
  })
  Object.assign(slots[2],{
    name:c.engine==='pulse'?labels[c.feel]+' · 固定拍速':label(feel,2),
    response:responseFor({...c,tempo:undefined}).replace(/，保留乐曲拍速$/u,''),clock:clockText(c),
    guide:demo.guide,seconds:Number((demo.frames/60).toFixed(2)),limit:guide.limit
  })
  return slots
}

// These are temporary B configurations. They never become a plan or an author choice.
export function comparisons(c,slot,previous){
  if(!c||![1,2].includes(slot))return []
  const options=[]
  function add(title,next){
    if(!comparable(c,next,slot)||options.some(x=>axis[slot].every(k=>equal(x.config[k],next[k]))))return
    options.push({title,config:copy(next)})
  }
  function omit(title,...keys){
    const next=copy(c)
    for(const key of keys)delete next[key]
    add(title,next)
  }
  if(previous?.config&&comparable(c,previous.config,slot))add('上一版',previous.config)
  if(slot===1){
    if(c.composition)omit('默认构图','composition')
    // spectrum requires grade; a grade without a look is ignored by finish.
    if(c.look==='spectrum')omit('去掉取色','grade','look')
    else if(c.grade)omit('去掉取色','grade')
    else if(c.look)omit('去掉画法','look')
    if(!options.length){
      const world=c.world==='ink'?'neon':'ink'
      add('换成'+labels[world],{...c,world})
    }
  }else{
    if(!equal(pace(c),[1,1,1]))omit('恢复原速','tempo')
    for(const feel of ['flow','snap','weight'])add('只换'+labels[feel],{...c,feel})
  }
  return options
}

// Reuse the real 60Hz take, with two disposable copies. A setting is never
// reported as an observed effect. Never pass a live player into this helper.
export function measureInput(create,c,b){
  if(typeof create!=='function'||!comparable(c,b,2))return null
  const take=paired(create,copy(c),copy(b),2)
  for(let i=0;i<take.demo.frames;i++)take.step()
  return {
    metrics:take.sides.map(x=>x.metric),frames:take.tick,first:take.first,
    timingOnly:take.timingOnly,sameEnd:take.sameEnd,text:observation(take,2)
  }
}
