import {items,groups,engineNames} from './catalog.mjs'
// 排序只关联决策方式，不推断生产游戏已具备实验的规则。
export function context(url){
  const params=new URL(url,'file:///').searchParams
  const read=name=>{
    const values=params.getAll(name)
    return values.length===1?values[0].trim().toLowerCase():''
  }
  const engine=read('engine'),pattern=read('pattern')
  return {engine:Object.hasOwn(engineNames,engine)?engine:'',pattern:['sweep','switch','pulse'].includes(pattern)?pattern:''}
}
export function rank(item,ctx){
  if(!ctx.engine)return 0
  const exact=ctx.engine+'/'+ctx.pattern
  if(ctx.pattern&&item.keys.includes(exact))return 3
  if(item.keys.includes(ctx.engine))return 2
  return !ctx.pattern&&item.keys.some(k=>k.startsWith(ctx.engine+'/'))?1:0
}
export function find(query,ctx){
  const words=(query.text||'').trim().toLowerCase().split(/\s+/).filter(Boolean)
  return items.filter(c=>{
    if(['action','effect','decision'].some(field=>query[field]&&query[field]!==c[field]))return false
    const keys=c.keys.map(key=>engineNames[key.split('/')[0]]).join(' ')
    const haystack=[c.title,c.tab,c.q,c.aliases,c.action,c.effect,c.decision,...groups[c.g],...c.choices,c.prompt,keys,c.id].join(' ').toLowerCase()
    return words.every(word=>haystack.includes(word))
  }).sort((a,b)=>rank(b,ctx)-rank(a,ctx))
}
export function landing(item,compact){
  const [base,group]=groups[item.g]
  const direct=item.g===2&&!compact
  const name=item.g===4?'第 '+item.tab+' 组「'+item.title+'」':'「'+item.tab+'」'
  const hint=direct?'直接进入'+name:item.g===4?'找到'+name:'打开后点顶部'+name
  return {group,hint,file:'../'+base+'/'+(direct?'play/'+item.id+'.html':'lab.html')}
}
