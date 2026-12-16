// 本地离线构建。只读已有材料，缺失或签名不符时绝不补抓。
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {records} from '../live-catalog.mjs'
import {matches} from '../semantics/extract.mjs'
import {assess} from '../intent-review/index.mjs'
import {stamp} from './binding.mjs'
import {extract} from './extract.mjs'
import {exclusion} from './scope.mjs'
import {rules} from './routes.mjs'

export const sha=data=>createHash('sha256').update(data).digest('hex')
export function verified(record,item){
  if(!item||!Number.isSafeInteger(record.steamId)||record.steamId<=0||item.id!==record.steamId||item.lang!=='english')return false
  const {name,summary,description,digest}=item
  return [name,summary,description].every(v=>typeof v==='string')&&!!(summary||description)&&
    sha([name,summary,description].join('\n'))===digest&&matches(record,item)
}
export async function load(record){
  if(!record.steamId)return null
  try{
    return JSON.parse(await readFile(new URL('../../.local/semantics/english-'+Number(record.steamId)+'.json',import.meta.url),'utf8'))
  }catch(e){if(e.code==='ENOENT')return null;throw e}
}
export async function build({beforeReview=false}={}){
  const data=[],count={total:records.length,products:0,missing:0,rejected:0,verified:0,veto:0,excluded:{},matched:0,store:0,archive:0,both:0,strong:0,partialOnly:0,options:0,bySource:{},byEngine:{},byRule:{}}
  for(const r of records){
    const item=await load(r),ok=verified(r,item)
    if(r.steamId){
      count.products++
      if(!item)count.missing++
      else if(!ok)count.rejected++
      else count.verified++
    }
    const source=ok?item.summary+'\n'+item.description:''
    const actions=extract({play:r.play,summary:r.summary},source).filter(([code,field,at,size])=>{
      const candidate={engine:rules[code].engine,pattern:rules[code].pattern}
      if(field==='store')candidate.store={evidence:[{code,at,size}]}
      const review=assess(r,0,candidate,ok?item:undefined)
      const take=review.decision!=='veto'&&review.issue!=='side-activity'
      if(!take)count.veto++
      if(!take)return false
      const reason=beforeReview?null:exclusion([code,field,at,size],r,source)
      if(reason)count.excluded[reason]=(count.excluded[reason]||0)+1
      return !reason
    })
    if(!actions.length)continue
    const store=actions.some(x=>x[1]==='store'),archive=actions.some(x=>x[1]!=='store')
    const strong=actions.some(x=>rules[x[0]].confidence==='strong')
    count.matched++;count.store+=Number(store);count.archive+=Number(archive)
    count.both+=Number(store&&archive);count[strong?'strong':'partialOnly']++
    for(const [code,field] of actions){
      const {engine,pattern,confidence}=rules[code]
      const g=count.byEngine[engine]??={strong:0,partial:0,sweep:0,switch:0,pulse:0}
      g[confidence]++;g[pattern]++
      count.bySource[field]=(count.bySource[field]||0)+1
      count.byRule[code]=(count.byRule[code]||0)+1
      count.options++
    }
    data.push([r.id,[stamp(r),store?item.digest:null,actions]])
  }
  const module='// 由 build.mjs 离线生成。档案校验、来源摘要和动作位置，不含原文。\nexport const proofs=new Map([\n'+data.map(row=>JSON.stringify(row)).join(',\n')+'\n])\n'
  count.artifact=sha(module)
  return {data,module,count}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const {module,count}=await build()
  console.log(count)
  if(process.argv.includes('--write')){
    if(count.total!==3341||count.verified!==2932||!count.store)throw Error('来源版本不一致，中止覆盖')
    await writeFile(new URL('proofs.mjs',import.meta.url),module)
    await writeFile(new URL('coverage.json',import.meta.url),JSON.stringify(count,null,2)+'\n')
  }
}
