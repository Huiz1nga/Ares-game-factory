// The full studio is additive. The original recipe and extended pools stay frozen for replays.
import {goalsFor} from '../../production/goals/index.mjs'
import {manualEngines,manualGame} from '../../fusion/weave/designed.mjs'
import * as classic from './extended.mjs'
import {anchorIdea} from './language.mjs'
import {profiles,byId,offer,describe,label,question,search as find,matchGuide} from '../../fusion/weave/catalog.mjs'
import {games,labels as gameLabels,available,worldName} from '../../fusion/weave/components.mjs'
import {boundary,responseFor,artFor} from '../../fusion/weave/evidence.mjs'
export {profiles,byId,offer,describe,label,available,question}
export const {roles,defaults}=classic
// Persist the resolved offer. An improvement to tomorrow's ranking must not silently change a saved game.
export function compact(p){
  const data=classic.compact(p)
  if(!p.selections)return data
  const picks=p.selections.map((x,i)=>x?.mode==='rule'?x.key:p.options.picks?.[i]??null)
  return picks.some(Boolean)?{...data,options:{...p.options,picks}}:data
}
export const labels={...classic.labels,...gameLabels,...Object.fromEntries(manualEngines.map(k=>[k,manualGame(k).label]))}
// Examples are shortcuts for people. The random draw and compiler never read this list.
const starters={circuit:'C1',story:'B5',workshop:'E2',tactics:'D3',deck:'D5',collect:'G2',duel:'A4',aim:'C6'}
export const presets={...classic.presets}
for(const e of available){
  if(presets[e])continue
  const first=byId.get(starters[e])?.engine===e?byId.get(starters[e]):profiles.find(x=>x.engine===e&&x.available[0][0].proof?.decision==='pass')||profiles.find(x=>x.engine===e)
  if(!first)continue
  const tail=['A3','SKY','F2'].filter(id=>id!==first.id)
  presets[e]=[first.id,...tail.slice(0,2)]
}
export function search(q,row){
  return find(q,row)||Boolean(row.editorial&&classic.search(q,classic.byId.get(row.id)))
}
export function drawAll(rng=Math.random){
  const pool=profiles.slice(),ids=[]
  for(let i=0;i<3;i++){
    const j=Math.floor(rng()*pool.length)
    if(!Number.isInteger(j)||j<0||j>=pool.length)throw Error('无效随机数')
    ids.push(pool[j].id);pool[j]=pool.at(-1);pool.pop()
  }
  return ids
}
export function validatePicks(ids,picks){
  if(picks===undefined)return true
  return Array.isArray(picks)&&picks.length===3&&[0,1,2].every(i=>picks[i]===null||
    (typeof picks[i]==='string'&&picks[i].length>0&&Boolean(offer(byId.get(ids[i]),i,picks[i]))))
}
export function changeRoles(ids,oldIds,options){
  const next={...options}
  if(!options.picks)return next
  const picks=options.picks.map((v,i)=>oldIds[i]===ids[i]?v:null)
  if(picks.some(Boolean))next.picks=picks
  else delete next.picks
  return next
}
function rearrangements(rows){
  return [[1,0,2],[0,2,1],[2,1,0],[1,2,0],[2,0,1]].filter(order=>order.every((n,i)=>rows[n].available[i].length))
    .map(order=>order.map(n=>rows[n].id))
}
export function plan(ids,options={}){
  if(!Array.isArray(ids)||ids.length!==3||![0,1,2].every(i=>byId.has(ids[i])))throw Error('请选择百科里的三款作品。')
  if(!options||typeof options!=='object'||Array.isArray(options)||!validatePicks(ids,options.picks))throw Error('这组特征与参考不对应，请重新选择。')
  const rows=ids.map(id=>byId.get(id))
  const opts={seed:options.seed??42,target:options.target??5,difficulty:options.difficulty??'normal'}
  const picks=options.picks?.map((k,i)=>k===rows[i].available[i][0]?.key&&rows[i].available[i][0]?.mode==='dossier'?null:k)
  if(picks?.some(Boolean))opts.picks=picks
  const selections=rows.map((r,i)=>offer(r,i,picks?.[i]))
  if(options.challenge!==undefined){
    if(options.challenge!=='decision'||!selections[0]||!goalsFor({...selections[0],target:opts.target}))
      throw Error('这个玩法没有对应的进阶目标。')
    opts.challenge='decision'
  }
  selections[2]=matchGuide(selections[2],{...selections[0],challenge:opts.challenge,composition:options.composition})
  const tentative=selections.flatMap((x,i)=>x?.proof?.decision==='confirm'?[i]:[])
  const base={version:1,ids:[...ids],options:opts,rows,selections,tentative}
  const missing=roles.map((_,i)=>i).filter(i=>!selections[i])
  const invalid=new Set(ids).size!==3||![3,5,7].includes(opts.target)||!Number.isInteger(opts.seed)||opts.seed<1||opts.seed>9999||!['normal','easy','hard'].includes(opts.difficulty)
  if(invalid||missing.length){
    const gaps=missing.map(i=>'《'+rows[i].title+'》 · '+roles[i]+' · '+describe(null,i))
    return {...base,status:'blocked',coverage:'gap',config:null,missing,alternatives:invalid?[]:rearrangements(rows),
      contributions:[],gaps,title:'待补充',summary:invalid?'请检查三款是否重复、难度、目标和路线是否有效。':gaps.join(' ')}
  }
  if(selections.every(v=>v.mode==='dossier')){
    const p=classic.plan(ids,opts)
    return {...p,...base,missing,coverage:p.status==='ready'?'dossier':'gap'}
  }
  const [a,b,c]=selections
  const coverage=selections.some(v=>v.mode==='custom')?'custom':'rule'
  const config={engine:a.engine,world:b.world,feel:c.feel,pattern:a.pattern,seed:opts.seed,target:opts.target,difficulty:opts.difficulty}
  if(b.look)config.look=b.look
  if(b.grade)config.grade=b.grade.slice()
  if(c.tempo)config.tempo=c.tempo
  if(opts.challenge)config.challenge=opts.challenge
  if(a.engine==='quest'&&((b.world==='ink'&&options.composition==='waterwheel')||(b.world==='neon'&&options.composition==='station'))){
    config.composition=options.composition
    opts.composition=options.composition
  }
  const extra=a.mode==='custom'&&manualGame(a.engine)
  const kind=extra||games[a.engine]
  const contributions=selections.map((v,i)=>{
    const why=v.mode==='custom'?'由你指定，不从原作推断':v.origin+'「'+v.cues.join('、')+'」'
    const what=i===2?responseFor(config):i===1?artFor(v):describe(v,i)
    return roles[i]+' · '+rows[i].title+' · '+why+' → '+what
  })
  if(config.composition)contributions[1]+=' · 你另选了'+(config.composition==='waterwheel'?'溪畔水车':'高架星站')+'，这项构图不归给原作。'
  const boundaryText=extra?extra.omits:boundary({genre:rows[0].genre,play:rows[0].tags},config,a)
  const gaps=selections.map((v,i)=>roles[i]+' · '+[v.proof?.note,v.limit,v.mode==='custom'&&i===0?kind.omits:''].filter(Boolean).join(' '))
  return {...base,status:'ready',coverage,missing,config,contributions,gaps,boundary:boundaryText,alternatives:[],
    title:worldName[b.world]+kind.short,summary:kind.variants[a.pattern]+'。这局目标 '+config.target+' 分。'+
      (coverage==='custom'?'缺少依据的部分采用你的选择。':'采用参考中的局部特征，节奏为设计推演。')}
}
export function readRecipe(value){
  if(value?.version!==1)throw Error('请选择工作台的配方文件。')
  const output=plan(value.ids,value.options)
  if(output.status!=='ready')throw Error(output.summary)
  return output
}
const intentions=[
  ['construct',/搭桥|铺桥|连桥|造岛|花岛|筑堤|围池|拼岛|填海|造地/],['expedition',/日月配对|下潜采|出海采|趁潮|负重返航|潜水采|采珠|采贝|采集返航|采集.{0,6}回船/],
  ['dispatch',/调度|派工|工位分配|分派人手|工序接力/],['deduce',/交叉推理|排除法|排除嫌疑|证据互证|交叉验证|还原路线|核对物证|推算车程|校准时刻/],
  ['merge',/三消|合并|合成消除|消消乐/],['logic',/推箱|推方块|踩机关|滑行解谜/],['settle',/造城|建城|建设城市|城市建造|基地建造|小镇建设|城镇经营/],
  ['deck',/卡牌|牌组|组牌|牌库|抽牌|打牌/],['tactics',/塔防|战棋|策略|战术|领地|布阵/],
  ['workshop',/经营|烘焙|生产|作坊|采果|农场|种田|开店/],['collect',/收纳|布置|摆放|家具|归位|整理|配对/],
  ['story',/剧情|侦探|推理|剧情分支|文字冒险|视觉小说|恋爱|对话/],['circuit',/解谜|益智|旋转|机关|连线|光路/],
  ['aim',/瞄准|追踪|拍照|取景|拍摄|摄影|找物|寻物/],['duel',/格挡|对招|连击|格斗|回弹|反击/],
  ['pulse',/节拍|节奏游戏|音游|打拍/],['sport',/网球|高尔夫|足球/],['quest',/组队|冒险养成|团队成长|招募伙伴/],
  ['stealth',/躲灯|潜行|潜入/],['idle',/增量|放置经营/]
]
export function parseIdea(value){
  const text=String(value??'').trim().slice(0,1200)
  return anchorIdea(text,simpleIdea(text))
}
function simpleIdea(text){
  const q=classic.parseIdea(text)
  const engine=intentions.find(([e,rx])=>presets[e]&&rx.test(text))?.[0]
  if(!engine)return q
  const ids=[presets[engine][0]]
  for(const [j,k] of ['world','feel'].entries()){
    const previous=byId.get(q.ids[j+1]),fallback=byId.get(presets[engine][j+1])
    const want=q.spec[k]||fallback[k]
    ids.push([q.spec[k]&&previous,fallback,...profiles].find(r=>r&&r[k]===want&&!ids.includes(r.id)).id)
  }
  return {...q,matched:true,ids,spec:{...q.spec,engine},gaps:q.gaps.filter(v=>!v.startsWith('玩法'))}
}
