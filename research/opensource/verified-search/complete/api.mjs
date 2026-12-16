import {createIndex} from '../api.mjs'
export const cooking='双人协作与烹饪'
const terms={
  turn:['本地轮流','双人轮流','同屏轮流','轮流操作','交替玩家'],
  invite:['邀请','换手提示','交接','接手','同屏传递','本地双人','同屏交接'],
  bag:['原材料','选择原材料','食材选择','背包空间','备料','选料'],
  mix:['合成','食材合成','配方组合','合成配方','配方','材料状态','原料组合'],
  queue:['订单节奏','开单','截单','并发订单','来客间隔','订单间隔','接单节奏'],
  teach:['新手提示','引导','教学','学习提示','教程','等待动作','新手引导'],
  ready:['出餐','交单','装盘','厨房队列','取餐'],
  pace:['步骤反馈','评级边界','余量提示'],
  explain:['缺料','缺材料','反馈原因','交单反馈'],
  commit:['回合结算','暂存','入账']
}
const prioritize=new Map(Object.entries(terms).flatMap(([id,list])=>list.map(q=>[q,'coop-cooking/'+id])))
const identify=e=>JSON.stringify([e.repo.toLowerCase(),e.commit,e.observation.normalize('NFKC').replace(/\s+/gu,'')])
export function completeIndex(snapshot,patch){
  const seen=new Set(snapshot.entries.map(identify))
  let extra=[]
  if(patch!==undefined){
    // 先走原接口的全部格式检查，再忽略已经收录的同版本同观察。
    const declared=createIndex({version:1,entries:[]},patch).search({limit:500})
    extra=declared.items.flatMap(r=>r.entries).filter(e=>{
      if(seen.has(identify(e)))return false
      seen.add(identify(e));return true
    })
  }
  const entries=[...snapshot.entries,...extra]
  const visible=new Map(),lookup=new Map()
  const records=entries.map(row=>{
    const also=row.also||[]
    const e={...row,also:[...also],tags:[...row.tags],devices:[...row.devices],tracks:[...row.tracks],refs:[...row.refs]}
    visible.set(e.id,e)
    for(const item of [e,...also]){
      if(lookup.has(item.id))throw Error('证据编号冲突')
      lookup.set(item.id,e)
    }
    // 全文检索包括合并前的批次名、复测条件、来源路径。外部显示仍使用原卡片。
    const text=[e.title,e.scope,e.id,e.kind,...e.refs,e.licenseUrl,e.digest,
      ...also.flatMap(x=>[x.id,x.topic,x.title,x.scope,x.principle,x.check,x.parameter,x.risk,x.symbol,x.digest])]
    return {...e,title:text.join(' ')}
  })
  const db=createIndex({version:1,entries:records})
  // 部分复核记录从另一玩法方向解释同一观察。两个方向都能检索，不重复计数。
  const aliases=new Set(entries.flatMap(e=>e.also?.map(a=>a.topic).filter(t=>t!==e.topic)??[]))
  const variants=new Map()
  function matching(topic,extend){
    const secondary=aliases.has(topic)?topic:''
    if(!secondary&&!extend)return db
    const key=JSON.stringify([secondary,extend])
    if(!variants.has(key))variants.set(key,createIndex({version:1,entries:records.map(e=>{
      const words=extend&&e.id.startsWith('coop-cooking/')?terms[e.id.split('/')[1]]:null
      return {...e,title:e.title+' '+e.topic+(words?' '+words.join(' '):''),
        topic:secondary&&e.also.some(x=>x.topic===secondary)?secondary:e.topic}
    })}))
    return variants.get(key)
  }
  for(const e of visible.values()){
    for(const field of ['tags','devices','tracks','refs'])Object.freeze(e[field])
    Object.freeze(e)
  }
  function search(input={}){
    const f=typeof input==='string'?{q:input}:{...input}
    if(f.mechanism==='coop')f.mechanism=cooking
    if(!f.literal&&!f.mechanism&&['合作做餐','同屏协作','双人做饭','双人协作','双人烹饪','双人厨房','料理','厨房协作','合作烹饪','做饭'].includes(f.q?.trim())){
      f.mechanism=cooking;f.q=''
    }
    // 用户直接输入路径或行号时，不把路径片段误判为操作意图。
    if(typeof f.q==='string'&&(/[/#]/.test(f.q)||/\.(js|gd|cs|ts|cpp|tsx|html)\b/i.test(f.q)))f.literal=true
    const word=typeof f.q==='string'?f.q.trim():''
    const alias=word.replace(/^(?:我想让|我想做|我想|如何|怎样)?(?:玩家|厨师)?/u,'')
    const target=!f.literal&&prioritize.get(alias)
    const source=matching(f.topic,Boolean(target))
    const result=source.search(target?{...f,q:alias}:f)
    if(target){
      const item=visible.get(target)
      if(item)result.plan.rewrite=item.title
      if(result.summary.repos&&result.limit){
        // 在同一条件下排序再分页，防止把不符合设备或许可的卡片提前。
        const list=[]
        for(let offset=0;offset<result.summary.repos;offset+=500)list.push(...source.search({...f,q:alias,offset,limit:500}).items)
        const rank=r=>Number(r.entries.some(x=>x.id===target))
        result.items=list.sort((a,b)=>rank(b)-rank(a)).slice(result.offset,result.offset+result.limit)
      }
    }else if(f.mechanism===cooking)result.plan.group=cooking
    const items=result.items.map(r=>({repo:r.repo,entries:r.entries.map(x=>visible.get(x.id)).sort((a,b)=>Number(b.id===target)-Number(a.id===target))}))
    return {...result,items}
  }
  return Object.freeze({summary:db.summary,facets:db.facets,search,evidenceFor:id=>lookup.get(id)??null})
}
