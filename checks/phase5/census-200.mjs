// Complete enumeration for one frozen corpus. No external URLs are opened.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {setPriority,constants} from 'node:os'
import {games} from '../../library/database.mjs'
import {profiles} from '../../library/dna/index.mjs'
import {compose} from '../../fusion/forge/index.mjs'
import {frame200} from './draw-200.mjs'
import {blind,digest,measure,opts,save} from './common.mjs'
import {engines,patterns,worlds,feels,scenario} from './compose.mjs'

const name=process.argv[2]
if(name){
  assert.match(name,/^census-200-[a-z0-9-]+\.json$/)
  assert(!existsSync(new URL(name,import.meta.url)),'已有数据，保留初次结果')
}
try{setPriority(process.pid,constants.priority.PRIORITY_BELOW_NORMAL)}catch{}
const hashes=()=>Object.fromEntries(['library/dna/index.mjs','fusion/forge/index.mjs'].map(f=>[
  f,digest(readFileSync(new URL('../../'+f,import.meta.url)))]))
const before=hashes(),start=new Date().toISOString()
const b=blind(),f=frame200(),idx=new Map(games.map(g=>[g.id,g])),original=digest(profiles)
const fields=['title','source','play','art','touch','limit']
const unique=Object.fromEntries(fields.map(k=>[k,new Set(profiles.map(p=>p[k])).size]))
const issues=[],aliases=[]
const issue=x=>{if(issues.length<16)issues.push(x)}
for(const p of profiles){
  const item=idx.get(p.id)
  if(!item||item.title!==p.title)issue([p.id,'目录与档案标题不一致'])
  if(item?.url!==p.source)aliases.push({id:p.id,title:p.title,old:item?.url,profile:p.source})
  if(fields.some(k=>typeof p[k]!=='string'||!p[k].trim()))issue([p.id,'档案字段缺失'])
}
const ids=test=>new Set(profiles.filter(test).map(p=>p.id))
const pools=[ids(r=>engines.includes(r.engine)&&patterns.includes(r.pattern)),ids(r=>worlds.includes(r.world)),ids(r=>feels.includes(r.feel))]
const library=measure(b.catalog,pools),archive=measure(f.catalog,pools)
const counts={ready:0,blocked:0,bad:0},freq=new Map()
const valid=(r,a,v,c)=>{
  const k=r.config
  return r.status==='ready'&&k&&k.engine===a.engine&&k.pattern===a.pattern&&k.world===v.world&&k.feel===c.feel&&
    k.difficulty===opts.difficulty&&k.seed===opts.seed&&k.target===opts.target&&Object.keys(k).length===7&&
    r.contributions?.length===3&&r.contributions[0].includes(a.title)&&r.contributions[1].includes(v.title)&&r.contributions[2].includes(c.title)&&
    r.gaps.some(s=>s.includes(a.limit))&&r.gaps.some(s=>s.includes(v.limit))&&r.gaps.some(s=>s.includes(c.limit))
}
for(const a of profiles)for(const v of profiles){
  if(a.id===v.id)continue
  for(const c of profiles){
    if(c.id===a.id||c.id===v.id)continue
    try{
      const ready=pools[0].has(a.id)&&pools[1].has(v.id)&&pools[2].has(c.id)
      const r=compose([a,v,c],opts)
      if(ready?!valid(r,a,v,c):!(r.status==='blocked'&&r.config==null&&r.gaps?.length)){
        counts.bad++;issue([a.id,v.id,c.id,r.status,'与原序、贡献或边界不符']);continue
      }
      counts[r.status]++
      if(ready){const key=scenario(r.config);freq.set(key,(freq.get(key)||0)+1)}
    }catch(e){counts.bad++;issue([a.id,v.id,c.id,e.message.slice(0,160)])}
  }
}
if(counts.ready!==archive.fixed||counts.ready+counts.blocked!==archive.total)issue('枚举和掩码不符')
if(original!==digest(profiles))issue('档案被改写')
const after=hashes()
if(digest(before)!==digest(after))issue('运行期间档案或编排文件有变动')
const data={synthetic:true,humanEvidence:false,before,after,start,finish:new Date().toISOString(),profileHash:original,
  library,archive,counts,unique,aliases,issues,configs:freq.size,frequencies:Object.fromEntries(freq)}
if(name)save(name,data)
console.log(JSON.stringify({...data,frequencies:undefined,aliases:aliases.length,library:undefined,archive:undefined}))
if(issues.length)process.exitCode=1
