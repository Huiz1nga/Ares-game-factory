// 只从产品的公开档案重新计算分类归属，绝不引用固定题和其他组验收结果。
import {profiles,byId,question,roles,offer,plan,compact,readRecipe,labels,available} from '../../../../studio/forge/all.mjs'
import {filterChoices,pickerCopy} from '../../../../studio/forge/picker.mjs'
import {pathToFileURL} from 'node:url'
import {writeFileSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {isDeepStrictEqual as same} from 'node:util'

export {profiles,byId,roles,offer,labels,question,plan,compact,readRecipe,pickerCopy,same}
export const dims=['engine','world','feel']
export const groups=[available,['alpine','dusk','neon','ink'],['flow','snap','weight']]
export const tabs=groups.map(fs=>['featured','grounded','',...fs])
export const path=name=>new URL(name,import.meta.url)
export const save=(name,x)=>writeFileSync(path(name+'.json'),JSON.stringify(x,null,2)+'\n')
export const sha=x=>createHash('sha256').update(x).digest('hex')
export const versions=()=>Object.fromEntries(['app.mjs','all.mjs','picker.mjs','forge.css','export.mjs','runtime.mjs'].map(name=>[name,sha(readFileSync(path('../../../../studio/forge/'+name)))]))
export function expected(row,i,f){
  const all=row.available[i]
  if(!f||f==='featured')return all[0]||null
  if(f==='grounded')return all.find(v=>v.proof?.decision==='pass')||null
  return all.find(v=>v[dims[i]]===f)||null
}
export const short=(row,i,v)=>({name:row.title,key:v?.key??null,primary:row.available[i][0]?.key??null})
export function fields(v,i){
  const keys=[['engine','pattern'],['world','look','grade'],['feel','tempo']][i]
  return Object.fromEntries(keys.filter(k=>v[k]!==undefined).map(k=>[k,v[k]]))
}
export function audit(){
  const errors=[]
  const report={versions:versions(),size:profiles.length,tabs:[],titles:[],examples:[],errors}
  for(const [i,fs] of tabs.entries()){
    const complete=profiles.filter(r=>r.available.every(a=>a.length))
    const users=profiles.filter(r=>!r.available[i].length)
    const named=users.filter(r=>!filterChoices(i,'',r.title).matches.slice(0,48).some(x=>x.row===r)).length
    const singles=profiles.filter(r=>r.available[i].length===1&&r.available[i][0].proof?.decision==='confirm'&&question(r,i))
    const absent=profiles.filter(r=>question(r,i)&&r.available[i].length&&question(r,i).choices.some(c=>!r.available[i].some(v=>v.key===c.value)))
    report.titles.push({slot:i,missing:users.length,cannotSearchMissingByName:named,noQuestion:users.filter(r=>!question(r,i)).length,singleWeak:singles.length,atLeastOneDifferentReply:absent.length})
    for(const f of fs){
      if(f==='featured')continue // UI 内部精选池单独用真实页面逐行检查
      const matches=filterChoices(i,f,'').matches
      const index=new Map(matches.map(x=>[x.row.id,x.value]))
      const stats={slot:i,filter:f||'all',listed:matches.length,multiple:0,secondary:0,confirm:0,pass:0,roundtrip:0,queryOtherFeature:0}
      const concrete=groups[i].includes(f)
      const hits=concrete&&filterChoices(i,'',labels[f]).matches
      if(index.size!==matches.length)errors.push({i,f,error:'duplicate'})
      if(hits){
        stats.queryOtherFeature=hits.filter(({row,value})=>value?.[dims[i]]!==f&&expected(row,i,f)).length
        stats.queryInSameCategory=filterChoices(i,f,labels[f]).matches.length
        stats.queryLost=stats.listed-stats.queryInSameCategory
        stats.queryFirstPageMismatch=hits.slice(0,48).filter(x=>x.value?.[dims[i]]!==f).length
      }
      for(const r of profiles){
        const v=expected(r,i,f)
        if(index.has(r.id)!==(!f||!!v)||v&&index.get(r.id)?.key!==v.key){
          errors.push({i,f,error:'category',...short(r,i,v)});continue
        }
        if(!v)continue
        stats[v.proof.decision]++
        if(v!==r.available[i][0])stats.secondary++
        if(concrete&&r.available[i].filter(o=>o[dims[i]]===f).length>1)stats.multiple++
        if(!concrete)continue
        const ids=[null,null,null],picks=ids.slice()
        ids[i]=r.id;picks[i]=v.key
        for(let j=0;j<3;j++)if(j!==i)ids[j]=complete.find(x=>!ids.includes(x.id)).id
        try{
          const p=plan(ids,{picks}),q=readRecipe(compact(p))
          const cfg=fields(v,i)
          if(p.status!=='ready'||p.selections[i].key!==v.key||q.selections[i].key!==v.key||
            !same(cfg,fields(p.config,i))||!same(p.config,q.config))errors.push({i,f,error:'write',...short(r,i,v)})
          else stats.roundtrip++
        }catch(e){errors.push({i,f,error:e.message,...short(r,i,v)})}
      }
      report.tabs.push(stats)
      const alt=matches.find(({row,value})=>value&&value!==row.available[i][0])
      if(alt)report.examples.push({slot:i,filter:f,...short(alt.row,i,alt.value),...pickerCopy(alt.value,i),basis:alt.value.cues})
    }
  }
  const concrete=report.tabs.filter(x=>groups[x.slot].includes(x.filter))
  report.sum=Object.fromEntries(dims.map((d,i)=>[d,Object.fromEntries(['listed','secondary','multiple','roundtrip','queryOtherFeature','queryLost'].map(k=>[k,concrete.filter(x=>x.slot===i).reduce((z,x)=>z+x[k],0)]))]))
  return report
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const result=audit()
  save('catalog',result)
  console.log(result.sum,result.titles,'errors',result.errors.length,result.errors.slice(0,3))
  if(result.errors.length)process.exitCode=1
}
