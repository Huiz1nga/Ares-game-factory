import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {scan,calculate} from './catalog.mjs'
import {report} from './report.mjs'

const here=name=>new URL(name,import.meta.url)
const json=o=>JSON.stringify(o,null,2)+'\n'
const files=['snapshot.json','totals.json','REPORT.md']
const mode=process.argv[2]||'--live'
assert.ok(['--live','--verify','--record','--markdown'].includes(mode)&&process.argv.length<=3,
  '使用 --live、--verify、--record 或 --markdown')
const frozen=mode==='--verify'
const snapshot=frozen?JSON.parse(readFileSync(here(files[0]),'utf8')):{...await scan(),timeUTC:new Date().toISOString()}
const data=calculate(snapshot)
const text=report(snapshot,data)
const content=[json(snapshot),json(data),text]
if(frozen){
  for(const [i,file] of files.entries()){
    assert.equal(readFileSync(here(file),'utf8').replaceAll('\r\n','\n'),content[i],'复算不符 '+file)
  }
  console.log('匿名分组复算通过，未载入生产目录。')
}
if(mode==='--record'){
  assert.ok(files.every(f=>!existsSync(here(f))),'保留已有记录。用 --live 只读查看现状。')
  for(const [i,file] of files.entries())writeFileSync(here(file),content[i],{flag:'wx'})
}
if(mode==='--markdown')process.stdout.write(text)
else{
  const {main:{size,n,stats}}=data
  console.log('公开目录',n,'有序不放回分母',size,'分组 SHA-256',snapshot.sha256)
  console.table(snapshot.aggregate.slots.map(({role,S,W,G,passPartial})=>({role,S,W,G,passPartial})))
  console.table(['original','permitted','keepPlay','askMove','protected'].map(k=>{
    const s=stats[k]
    const pct=x=>(x*100/size).toFixed(3)+'%'
    return {policy:k,zero:pct(s.cost[0]),one:pct(s.cost[1]),two:pct(s.cost[2]),three:pct(s.cost[3]),
      atMost1:pct(s.atMost[1]),atMost2:pct(s.atMost[2]),needsAuthor:pct(s.needsAuthor)}
  }))
  if(!frozen&&existsSync(here(files[0]))){
    const prior=JSON.parse(readFileSync(here(files[0]),'utf8'))
    console.log(snapshot.sha256===prior.sha256?'匿名分组与 P 批相同':'公开分组与 P 批已不同，保留两个口径的时间边界。')
    const changed=Object.keys(prior.sources).filter(f=>prior.sources[f]!==snapshot.sources[f])
    if(changed.length)console.log('入口文件变化',changed)
  }
}

