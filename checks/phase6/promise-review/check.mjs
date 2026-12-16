import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {runChecks} from './probe.mjs'
const at=f=>new URL(f,import.meta.url)
const sha=f=>createHash('sha256').update(readFileSync(at(f))).digest('hex')
const files=['./probe.mjs',...['arrange','action-menu','all','refine','arrange-ui','action-ui'].map(x=>'../../../studio/forge/'+x+'.mjs')]
const hashes=()=>Object.fromEntries(files.map(f=>[f,sha(f)]))
const pre=hashes()
const results=runChecks()
assert.deepEqual(hashes(),pre,'接口在检查期间变化')
assert.equal(results.length,12)
assert.equal(new Set(results.map(r=>r.id)).size,results.length)
const open=results.flatMap(r=>r.findings.filter(f=>!f.ok).map(f=>[r.id,f.rule,f.why]))
const record={scope:'synthetic-public-only',inputs:pre,results,open}
for(const r of results){
 const m=r.menus.swapped[0]
 const row=[r.id,r.label,'ACB → '+(m?m.order+' '+m.first:'无动作卡'),r.findings.filter(f=>!f.ok).map(f=>f.rule).join(',')||'—']
 console.log(row.join(' | '))
}
const destination=at('observed.json')
if(process.argv.includes('--record')){
 writeFileSync(destination,JSON.stringify({time:new Date().toISOString(),...record},null,2)+'\n',{flag:'wx'})
}
if(process.argv.includes('--verify')){
 const {time,...was}=JSON.parse(readFileSync(destination,'utf8'))
 // Compare exactly what the JSON recipe stores, including its -0 to 0 conversion.
 assert.ok(JSON.stringify(record)===JSON.stringify(was),'接口摘要或观察字段变动。直接运行 check.mjs 查看现状。')
 console.log('复算一致',time)
}
console.log('全部组数',results.length,'待复核点',open.length)
if(open.length&&process.argv.includes('--strict'))process.exitCode=1
