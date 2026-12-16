import {sample,base,compare,trace} from './examples.mjs'
export function mapRun(seed){
  const s=sample({...base,seed}),out=[],rows=[]
  const totals={reversed:0,'same-payoff':0,'same-outcome':0,incomplete:0}
  const keys=['cue','cost','dock','payoff']
  for(let at=1;at<=s.frames.length;at++){
    const r=compare(s,at)
    totals[r.verdict]++
    const differences=keys.map(k=>r.delta[k]?.tick??0)
    const status={lost:0,won:1,playing:2}
    // 页面逐步查真实测值。占艇和到站分别记录，不把提示变化算成送达。
    const a=r.end.a,b=r.end.b
    const cost=r.delta.cost
    const payoff=r.delta.payoff
    const arrivals=payoff?.arrivals
    const list=[r.before.window[1],r.before.window[2],r.edited.a.selected,r.before.window[0],
      r.original&16?1:0,r.edge.b&16?1:0,...differences,cost?.a[0]??-1,cost?.b[0]??-1,
      status[b.status],b.tick,b.score,b.lives,payoff?.a[0]??-1,payoff?.b[0]??-1,
      payoff?.a[1]??-1,payoff?.b[1]??-1,r.postEdge&&((r.postEdge.a^r.postEdge.b)&16)?1:0,
      arrivals?.[0]?.id??-1,arrivals?.[0]?.need??0,arrivals?.[0]?.count??0,arrivals?.[1]?.count??0]
    out.push(list)
    const label=r.verdict
    if(!rows.length||rows.at(-1).label!==label)rows.push({start:at,end:at,label})
    else rows.at(-1).end=at
    if(r.at===s.at&&r.verdict!=='reversed')throw Error('演示反转未发生')
    if(a.tick!==s.due||a.status!==(s.need===1?'won':'lost'))throw Error('原局变化')
  }
  return {trace:trace(s),need:s.need,latest:s.latest,first:s.first,totals,intervals:rows,points:out}
}
