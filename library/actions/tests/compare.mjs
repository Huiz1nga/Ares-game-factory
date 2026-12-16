// 仅记录集成前公开目录给出的差异。总控接线后可只读复算当前差异，不覆盖历史汇总。
import {readFile,writeFile} from 'node:fs/promises'
import {records} from '../../live-catalog.mjs'
import {actionsFor} from '../index.mjs'
import {byId} from '../../../fusion/weave/catalog.mjs'
import {audit} from '../../../fusion/weave/evidence.mjs'
import {sha} from '../build.mjs'
const catalog=await readFile(new URL('../../../fusion/weave/catalog.mjs',import.meta.url),'utf8')
const meta={catalog:sha(catalog),total:records.length,old:0,hasActions:0,addedRows:0,addedOptions:0,
  rowsWithNewOptions:0,rowsWithStrongNewOptions:0,unseenEngine:0,unseenEngineRows:0,passed:0,confirm:0,veto:0}
const exact=[]
for(const r of records){
  const current=byId.get(r.id).available[0]
  const next=actionsFor(r)
  if(current.length)meta.old++
  if(!next.length)continue
  meta.hasActions++
  if(!current.length)meta.addedRows++
  const diff=next.filter(o=>!current.some(x=>o.engine===x.engine&&o.pattern===x.pattern))
  const novel=next.filter(o=>!current.some(x=>o.engine===x.engine))
  if(diff.length)meta.rowsWithNewOptions++
  if(diff.some(v=>v.confidence==='strong'))meta.rowsWithStrongNewOptions++
  if(novel.length)meta.unseenEngineRows++
  meta.unseenEngine+=novel.length
  meta.addedOptions+=diff.length
  for(const o of next){
    const status=audit(r,0,o).decision
    meta[status==='pass'?'passed':status]++
    exact.push([r.id,o.rule,status,current.map(x=>x.engine+'.'+x.pattern)])
  }
}
meta.beforeDigest=sha(JSON.stringify(exact))
console.log(meta)
if(process.argv.includes('--write')){
  if(catalog.includes('actionsFor')||catalog.includes('library/actions/'))throw Error('集成已更新，保留历史汇总')
  await writeFile(new URL('../before.json',import.meta.url),JSON.stringify(meta,null,2)+'\n',{flag:'wx'})
}
