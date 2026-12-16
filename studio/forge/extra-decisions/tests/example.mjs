// node tests/example.mjs circuit.switch
import {readFile} from 'node:fs/promises'
import {desk,pads} from './desk.mjs'
import assert from 'node:assert/strict'

const rows=JSON.parse(await readFile(new URL('../evidence/differences.json',import.meta.url))).rows
const id=process.argv[2]??'circuit.switch'
if(!Object.hasOwn(rows,id))throw Error('请选择 '+Object.keys(rows).join('、'))
const take=rows[id][process.argv.includes('--bonus')?'bonus':'example']
if(!take)throw Error('只有 merge.pulse 附五连示例')
const {prompt,move,cost,alternative}=take.advice
console.log(id,take.config)
console.log(prompt,move,cost,alternative)
for(const [j,{tape,marks}] of take.shots.entries()){
  const d=desk(take.config)
  for(const [key,length] of tape)for(let i=0;i<length;i++)d.step(pads[key])
  assert.equal(d.s.score,marks.end.score)
  assert.equal(d.s.status,marks.end.status)
  assert.equal(d.t,marks.end.frame)
  console.log('原始分支 '+'ABC'[j],marks)
  if(process.argv.includes('--keys'))console.log(tape.map(([k,n])=>
    (['←','→','↑','↓','确认'].filter((_,i)=>k&(1<<i)).join('+')||'松键')+'×'+n).join(' '))
}
