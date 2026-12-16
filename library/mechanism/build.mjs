// 只读本机已有、逐份重新核验的商品资料。这里不导入工作台总目录，不会把自己作为输入。
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {records} from '../live-catalog.mjs'
import {verified,load,sha} from '../actions/build.mjs'
import {stamp} from '../actions/binding.mjs'
import {assess} from '../intent-review/index.mjs'
import {rules} from './rules.mjs'
import {archive} from './archive.mjs'
import {english} from './english.mjs'
import {format} from './format.mjs'
import {baseline,simulate} from './baseline.mjs'
export {sha,verified,load}

const key=v=>v.engine+'.'+v.pattern
const score=h=>(rules[h.code].confidence==='strong'?1000:0)+
  ({direct:100,possessive:97,command:78,linked:70,instruction:80,operation:60}[h.agent]||0)+
  (h.field==='summary'?10:0)-Math.min(h.at,9999)/10000
const inc=(target,k,n=1)=>target[k]=(target[k]||0)+n
const pack=({code,field,at,size,agent,actionAt,actionSize})=>[code,field,at,size,agent,actionAt,actionSize]

export function extract(record,item){
  const valid=verified(record,item)
  const source=valid?item.summary+'\n'+item.description:''
  return [...archive(record),...english(source)].sort((a,b)=>score(b)-score(a))
}

// 不重复已有强项。仅保留新的具体规则或可辨认的新强证据，不能为同一弱项重复计数。
function screen(r,item,prior,hit){
  const v=format(r,item?.digest,hit)
  if(hit.code==='decorate'&&/恋爱|视觉小说|叙事|角色扮演/.test(r.genre)&&
    !/装修|家居|装扮|布置|建造|装饰|房屋/.test((r.play||[]).join(' ')))return 'incidental'
  const same=prior.choices.find(y=>key(y)===key(v))
  if(same&&(same.confidence==='strong'||v.confidence!=='strong'))return 'duplicate'
  const decision=assess(r,0,v,item)
  if(decision.decision==='veto'||decision.issue==='side-activity')return 'excluded'
  if(!simulate(r,prior,[v]).some(c=>c.key===key(v)&&c.rule===v.rule))return 'notSelected'
  return ''
}

export async function build(){
  const data=[]
  const report={synthetic:true,human:false,records:records.length,verified:0,missingStore:0,rejectedStore:0,
    before:{},liveBefore:{},eligible:0,withVerified:0,omitted:{},byReason:{},byEngine:{},byCode:{},byField:{},byAgent:{},
    recordsWithOffer:0,recordsWithStrong:0,recordsPartialOnly:0,options:0,addedKeys:0,sameKeyStronger:0,
    firstNew:0,liveBeforePass:0,liveAfterPass:0,promoted:0,willAsk:0,reviewIssues:{},runtimeKeys:[]}
  const routes=new Set()
  for(const r of records){
    const raw=await load(r)
    const item=verified(r,raw)?raw:null
    if(item)report.verified++
    else if(raw)report.rejectedStore++
    else if(r.steamId)report.missingStore++
    const prior=baseline(r)
    inc(report.before,prior.kind)
    inc(report.liveBefore,prior.current)
    if(prior.current==='pass'){report.liveBeforePass++;report.liveAfterPass++}
    if(prior.kind==='pass'||prior.current==='pass')continue
    report.eligible++
    if(item)report.withVerified++
    const group=report.byReason[prior.kind]??={records:0,candidates:0,newKey:0,strong:0,promoted:0}
    group.records++
    const hits=[],used=new Set()
    for(const hit of extract(r,item)){
      const rule=rules[hit.code]
      if(!rule)throw Error('未定义动作 '+hit.code)
      if(used.has(rule.engine)){inc(report.omitted,'sameEngine');continue}
      const reason=screen(r,item,prior,hit)
      if(reason){inc(report.omitted,reason);continue}
      used.add(rule.engine)
      hits.push(hit)
      inc(report.byCode,hit.code)
      inc(report.byField,hit.field)
      inc(report.byAgent,hit.agent)
      const e=report.byEngine[rule.engine]??={strong:0,partial:0}
      e[rule.confidence]++
      if(prior.choices.some(y=>key(y)===key(rule)))report.sameKeyStronger++
      else report.addedKeys++
      routes.add(key(rule))
    }
    if(!hits.length)continue
    const hasStore=hits.some(x=>x.field==='store')
    const candidates=hits.map(h=>format(r,item?.digest,h))
    const after=simulate(r,prior,candidates)
    const first=after[0]
    if(prior.current!=='pass'&&first?.proof.decision==='pass'){
      if(first.confidence!=='strong'||first.extractor!=='actions'||!first.rule.startsWith('mechanism.'))throw Error('不得替弱项放行')
      group.promoted++;report.promoted++;report.liveAfterPass++
    }else{
      report.willAsk++
      inc(report.reviewIssues,first?.proof?.issue||'unavailable')
    }
    if(first?.rule.startsWith('mechanism.'))report.firstNew++
    group.candidates++
    if(candidates.some(v=>!prior.choices.some(x=>key(x)===key(v))))group.newKey++
    if(candidates.some(v=>v.confidence==='strong')){group.strong++;report.recordsWithStrong++}
    else report.recordsPartialOnly++
    report.recordsWithOffer++
    report.options+=hits.length
    data.push([r.id,[stamp(r),hasStore?item.digest:null,hits.map(pack)]])
  }
  report.runtimeKeys=[...routes].sort()
  const module='// 自动生成。只有档案戳、来源哈希、动作关系代码与坐标，未保留正文。\nexport const proofs=new Map([\n'+data.map(row=>JSON.stringify(row)).join(',\n')+'\n])\n'
  report.proofs=sha(module)
  report.rules=sha((await Promise.all(['frames','english','archive','rules','format','baseline','build'].map(n=>readFile(new URL(n+'.mjs',import.meta.url),'utf8')))).join('\n'))
  return {data,report,module}
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const {report,module}=await build()
  console.log(JSON.stringify(report,null,2))
  if(process.argv.includes('--write')){
    if(report.records!==3341||report.verified!==2932||report.before.missing!==300||report.before.pass!==2345)throw Error('源版本已变化，请核对后单独重算')
    await writeFile(new URL('proofs.mjs',import.meta.url),module)
    await writeFile(new URL('coverage.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
  }
}
