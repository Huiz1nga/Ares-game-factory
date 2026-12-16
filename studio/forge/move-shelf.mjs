// Search the actual playable rules. This is a manual directory, never evidence about a work.
import {manualGame,rosterRule,promiseRule} from '../../fusion/weave/designed.mjs'
import {relayActions} from '../../production/forge/relay/bridge/index.mjs'
import {games} from '../../fusion/weave/components.mjs'
import {describeMechanism} from '../../library/decision-contracts/index.mjs'

const groups=[
  ['移动与冒险',['drive','fly','jump','traverse','expedition','survive','stealth']],
  ['建造与经营',['construct','settle','workshop','dispatch','idle']],
  ['故事与策略',['story','quest','tactics','deck','duel']],
  ['思考与整理',['deduce','circuit','logic','collect','merge']],
  ['节奏与技巧',['pulse','sport','aim']]
]
const same=s=>s.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]+/gu,'')
const moves=groups.flatMap(([family,engines])=>engines.flatMap(engine=>{
  const g=games[engine]
  return Object.entries(g.variants).map(([pattern,summary])=>{
    const v=describeMechanism({engine,pattern})
    const code=engine+'.'+pattern
    return {family,code,engine,pattern,label:g.label,summary,verb:v.verb,cost:v.cost,limit:v.limit,choice:v.choice,
      tokens:same([family,g.label,g.short,summary,v.verb,v.visible,v.choice,v.cost,engine].join(' '))}
  })
}))
export const shelfGroups=groups.map(([label])=>label)
export function moveDirectory(blocked=()=>false){
  return moves.filter(m=>!blocked(m,0)).map(m=>({...m}))
}
// Extra modes appear in the manual directory only. No automatic match.
const roster=manualGame('roster'),promise=manualGame('promise')
const extra=[...relayActions,{family:'故事与策略',code:'roster.sweep',engine:'roster',pattern:'sweep',
  label:roster.label,summary:roster.variants.sweep,...rosterRule,
  tokens:same(['故事与策略','球员','主力','替补','轮休','体力','排阵','首发','选队员','roster',roster.label,roster.short,roster.variants.sweep,...Object.values(rosterRule)].join(' '))},
  {family:'故事与策略',code:'promise.sweep',engine:'promise',pattern:'sweep',label:promise.label,summary:promise.variants.sweep,...promiseRule,
  tokens:same(['故事与策略','分支','后果','承诺','选路','送信','灯油','渡船','人情','选择影响下一步','promise',promise.label,promise.short,promise.variants.sweep,...Object.values(promiseRule)].join(' '))}]
export function manualDirectory(blocked=()=>false){
  return [...moveDirectory(blocked),...extra.filter(m=>!blocked(m,0)).map(m=>({...m}))]
}
export function filterMoves(source,query='',family=''){
  const pieces=query.split(/[\s,，、/]+/u).map(same).filter(Boolean)
  return source.filter(m=>(!family||m.family===family)&&pieces.every(q=>m.tokens.includes(q)))
}
export function drawDirectory(source,onChoose){
  const make=(kind,text)=>{const n=document.createElement(kind);if(text)n.textContent=text;return n}
  const panel=make('details')
  panel.className='move-shelf'
  const title=make('summary','自己选动作 · '+source.length+' 种')
  const area=make('div'),filter=make('div'),select=make('select'),query=make('input'),status=make('small')
  const list=make('div')
  filter.className='move-filter';list.className='move-options'
  select.setAttribute('aria-label','动作分类')
  query.type='search';query.placeholder='搜动作，如「换乘」';query.setAttribute('aria-label','搜索能玩的动作')
  query.maxLength=60
  const opt=make('option','全部分类');opt.value=''
  select.append(opt)
  for(const family of shelfGroups)if(source.some(x=>x.family===family))select.append(make('option',family))
  filter.append(select,query)
  status.setAttribute('role','status')
  area.append(make('p','这里只列出能试玩的动作，按你的选择改编。没有保证能满足原话里的其他要求。'),filter,status,list)
  panel.append(title,area)
  function render(){
    list.replaceChildren()
    const found=filterMoves(source,query.value,select.value)
    status.textContent=found.length?'找到 '+found.length+' 种。选完先看组合，再决定是否开始。':'没有对应动作，试试更短的词或其他分类。'
    let offset=0
    function add(){
      const chunk=found.slice(offset,offset+9)
      for(const m of chunk){
        const b=make('button')
        b.type='button';b.dataset.design=m.code
        b.append(make('b',m.label),make('span',m.verb),make('small',m.limit+'。'))
        b.onclick=()=>onChoose(m.code)
        list.append(b)
      }
      offset+=chunk.length
      if(offset<found.length){
        const more=make('button','再看 '+Math.min(found.length-offset,9)+' 种 ›')
        more.type='button';more.onclick=()=>{more.remove();add()}
        list.append(more)
      }
    }
    add()
  }
  query.oninput=select.onchange=()=>{render();list.scrollTop=0}
  panel.ontoggle=()=>{
    if(panel.open){
      render()
      panel.scrollIntoView({block:'start',behavior:'instant'})
    }
  }
  return panel
}
