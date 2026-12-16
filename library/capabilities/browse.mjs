import {coverage,variants,getCoverage} from './index.mjs'

// 只提取设计标签、分类和少量作品名，不保留作品图像、链接或可执行配置。
export function referenceIndex(games,deckMoments=new Set()) {
  const byLabel=new Map()
  const categories={art:'画面',play:'玩法',feel:'手感',rule:'规则'}
  for(const game of games){
    const seen = new Set()
    for(const item of game.moments) {
      if(deckMoments.has(game.id+'/'+item.id) || getCoverage(item) || !(item.sourceTag || item.tag==='unsupported') || !item.label) continue
      const key=item.kind+' '+item.label
      if(seen.has(key)) continue
      seen.add(key)
      if(!byLabel.has(key)) byLabel.set(key,{key,category:categories[item.kind]||'其他',label:item.label,count:0,titles:[]})
      const record=byLabel.get(key)
      record.count++
      if(record.titles.length<6)record.titles.push(game.title)
    }
  }
  return [...byLabel.values()].sort((a,b)=>b.count-a.count)
}

// 组牌走单独的创作入口，不能作为 engine 或 tag 传入三类玩法的配置解析器。
const deckTerms = [
  '组牌送货','云港邮路','独立试样','回合选路','回合制','组牌','卡牌','牌组','卡组',
  '构筑','构建牌组','送货','送信','寄信','投递','补牌','选牌','出牌','抽牌','燃料','邮路','deck',
]
export function matchesDeck(query='', category='', sources=[], design=[]){
  if(category && category!=='玩法' && category!=='组牌送货')return false
  const q=String(query).normalize('NFKC').toLowerCase().trim()
  if(!q)return true
  // 完整作品名可以含“卡牌游戏”等词。明确命中仅供设计的复合标签时不推荐试玩。
  if(sources.some(s=>s.title.normalize('NFKC').toLowerCase()===q))return true
  if(q!=='回合制'&&design.some(i=>i.label.normalize('NFKC').toLowerCase()===q))return false
  if(/对战|战斗|联机|多人|牌型|倍率|连胜保护|即时驾驶|自制卡牌|自定义卡牌|类\s*rogue|手绘卡牌|卡牌游戏/.test(q))return false
  return deckTerms.some(term=>q.includes(term)) || sources.some(s=>sourceMatches(s,q))
}

export function sourceMatches(s,q) {
  const term=q.normalize('NFKC').trim().toLowerCase()
  return [s.label,s.title].some(t=>t.normalize('NFKC').toLowerCase().includes(term)) ||
    [s.gameId,s.momentId].some(id=>id.toLowerCase()===term)
}

export const choices = [
  ['玩法',['route','garden','grid']],
  ['节奏',['calm','brisk']],
  ['目标',['short','normal','long']],
  ['规则',['forgiving','chain','strict']],
  ['配色',['dusk','mint','neon','ink']],
]

export function ruleOf(row) {
  return row.plan.chain?'chain':row.plan.params.forgiving?'forgiving':'strict'
}
export function selected(row,tag){
  return coverage[tag]?.category==='规则'?ruleOf(row)===tag:row.tags.includes(tag)
}
// 选中一项后只改变对应维度。保护、基础重试和严格判定在这里作为三种规则互斥切换。
export function withChoice(row,tag) {
  const next=getCoverage(tag)
  if(!next)throw new TypeError('只能选择已验证的标签。')
  return variants.find(v=>selected(v,tag) && choices.every(([dimension,tags])=>
    next.category===dimension || tags.some(t=>selected(v,t)&&selected(row,t))))
}

export function fromURL(url) {
  const params=new URL(url).searchParams
  const saved=variants.find(v=>v.id===params.get('variant'))
  const tag=getCoverage(params.get('tag'))?.tag
  const engine=params.get('engine')
  const engineRow=variants.find(v=>v.plan.engine===engine)
  // 无效链接不替用户选择玩法，必须显式选择目录项目后才挂载。
  if(['engine','tag','variant'].some(k=>params.getAll(k).length>1) ||
    (params.has('variant')&&!saved) || (params.has('tag')&&!tag) ||
    (params.has('engine')&&!engineRow) || (saved && tag && !saved.tags.includes(tag)) ||
    (engine && saved && engine!==saved.plan.engine) ||
    (engine && coverage[tag]?.field==='engine' && tag!==engine))
    return {row:variants[0],tag:variants[0].plan.engine,invalid:true}
  const base=saved || engineRow || variants[0]
  if(tag && !base.tags.includes(tag))return {row:withChoice(base,tag),tag}
  return {row:base,tag:tag||base.plan.engine}
}
