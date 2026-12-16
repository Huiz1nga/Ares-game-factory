// Resolve an anonymised pointer in the frozen local report; no title or id used.
import {load,read,key} from './panel.mjs'
import {reserve} from './remaining.mjs'
import {records} from '../live-catalog.mjs'
import {teamworkFor} from './teamwork.mjs'
const result=JSON.parse(read('coverage.json'))
const [mode,n]=process.argv.slice(2)
if(['dev','check','remaining'].includes(mode)){
  const r=(mode==='remaining'?reserve():load(mode)).find(x=>x.n===Number(n))
  if(!r)throw Error('选择当前分组内的行号。')
  console.log(r.summary||r.play)
  console.log(JSON.stringify(teamworkFor(r),null,2))
  console.log('保存时的差异',result.exceptions.find(a=>a.key===r.key)||'无')
}else{
 const data=new Map(records.map(r=>[key(r),r]))
 const rows=mode==='miss'?result.exceptions.filter(r=>r.target!==r.found):
    result.hits.filter(r=>mode==='all'||r.status===(mode||'none'))
 for(const r of rows){
   const source=data.get(r.key)
   console.log(r.part,r.n,r.status,mode==='miss'?[r.target||'—','→',r.found||'—'].join(''):r.confirmed||'待核对',
     mode==='miss'?source?.summary:r.signals.map(s=>s.evidence.map(e=>e.text).join('+')).join('｜'))
 }
}
