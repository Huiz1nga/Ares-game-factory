// 无网络、无 DOM。索引由调用方传入。筛选只在同一条机制内合并条件。
export const stageNames={
  implemented:'局部采用记录',playable:'有独立试玩',tested:'有本地对照',source:'有源码定位',lead:'文档或线索',pending:'暂无本地验证'
}
export function stagesOf(e){
  const stages=[e.kind==='有源码出处'?'source':'lead']
  if(e.tested)stages.push('tested')
  if(e.demo.length)stages.push('playable')
  if(e.adoption)stages.push('implemented')
  if(stages.length===1)stages.push('pending')
  return stages
}
export function searchAtlas(data,filter={}){
  const terms=String(filter.q||'').trim().toLowerCase().split(/\s+/).filter(Boolean)
  const rows=[]
  for(const {name,entries} of data.rows){
    const matched=entries.filter(e=>{
      for(const k of ['group','topic','engine','family','role','license'])if(filter[k]&&filter[k]!==e[k])return false
      if(filter.stage&&!stagesOf(e).includes(filter.stage))return false
      if(filter.tag&&!e.tags.includes(filter.tag))return false
      if(!terms.length)return true
      const text=[name,e.id,e.title,e.observation,e.check,e.boundary,e.scope,e.license,e.engine,e.topic,...e.tags].join(' ').toLowerCase()
      return terms.every(t=>text.includes(t))
    })
    if(matched.length)rows.push({name,entries:matched})
  }
  return rows
}
export function cardsFor(data,{engine,operation,limit=3}={}){
  const cap=Number.isFinite(limit)?Math.max(0,Math.min(Math.floor(limit),data.cards.length)):3
  return data.cards.filter(c=>(!engine||c.engines.includes(engine))&&(!operation||c.id===operation)).slice(0,cap).map(c=>{
    const demo=data.demos[c.demo]
    return {id:c.id,title:c.title,principle:c.principle,verified:c.verified,unverified:c.unverified,step:demo.step,href:demo.href,example:demo.name,
      sources:c.refs.map(r=>({...r}))}
  })
}
