// 总控可能在并行更新。以独立重建的接入前玩法表为分母，只在对照组读现行目录。
import {records} from '../../live-catalog.mjs'
import {byId} from '../../../fusion/weave/catalog.mjs'
import {baseline} from '../baseline.mjs'
import {mechanismsFor} from '../index.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {sha} from '../build.mjs'
const file=async name=>sha(await readFile(new URL(name,import.meta.url)))
const count={synthetic:true,human:false,records:records.length,source:await file('../proofs.mjs'),
  catalog:await file('../../../fusion/weave/catalog.mjs'),review:await file('../../../fusion/weave/evidence.mjs'),
  before:{},after:{},transitions:{},offered:0,retained:0,visible:0,first:0,passedStrong:0,passedPartial:0}
const inc=(bucket,key)=>bucket[key]=(bucket[key]||0)+1
for(const r of records){
  const old=baseline(r)
  const before=old.current==='pass'?'pass':old.current==='missing'?'missing':'confirm'
  const xs=byId.get(r.id).available[0]
  const after=xs.length?xs[0].proof.decision:'missing'
  inc(count.before,before);inc(count.after,after);inc(count.transitions,before+'->'+after)
  const picks=mechanismsFor(r)
  if(!picks.length)continue
  count.offered+=picks.length
  const isNew=x=>x?.rule?.startsWith('mechanism.')
  count.retained+=xs.filter(isNew).length
  if(xs.some(isNew))count.visible++
  if(isNew(xs[0])){
    count.first++
    if(after==='pass')count[xs[0].confidence==='strong'?'passedStrong':'passedPartial']++
  }
}
console.log(count)
if(process.argv.includes('--write'))await writeFile(new URL('../integration.json',import.meta.url),JSON.stringify(count,null,2)+'\n')
