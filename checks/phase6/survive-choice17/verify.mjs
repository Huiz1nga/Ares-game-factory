import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {makePortable} from '../../../studio/highlights/portable/index.mjs'
import {buildFacts} from './study.mjs'
const url=s=>new URL(s,import.meta.url)
const read=s=>readFile(url(s),'utf8')
const sha=s=>createHash('sha256').update(s).digest('hex')
const first=process.argv.includes('--save')
// The shared shell can grow controls for unrelated games. Verify our two
// delivered files byte for byte and compare the embedded game independently.
const sealed={
  flow:'32e1cb36aaab9d9ca2319df47ac6593ff9639be7af6e7bc2cda4fdf4c1323e6d',
  snap:'6b662f306e2addbe34a852a1032355125b2b314254fd03f06491080f73fa0f1f'
}
async function portable(feel,html){
  const file=feel+'.html'
  if(first)await writeFile(url(file),html,{flag:'wx'})
  const stored=await read(file)
  assert.equal(sha(stored),sealed[feel],file+' 留存版摘要异常')
  const fields=value=>Object.fromEntries([...value.matchAll(/<script type="application\/json" id="([^"]+)">([^<]*)<\/script>/g)]
    .map(m=>[m[1],JSON.parse(m[2])]))
  assert.ok(fields(stored)['zc-baton']&&fields(stored)['zc-config'])
  assert.deepEqual(fields(stored),fields(html))
  const module=value=>value.match(/data:text\/javascript;base64,([A-Za-z0-9+/=]+)/)?.[1]
  assert.ok(module(stored))
  assert.equal(sha(module(stored)),sha(module(html)))
  console.log(file,sha(stored)===sha(html)?'字节一致':'当前整包摘要不同，已核对留存摘要、全部配置、接力点、游戏模块')
  if(process.argv.includes('--exact-pack'))assert.equal(sha(stored),sha(html))
}
async function check(name,value){
  const data=typeof value==='string'?value:JSON.stringify(value,null,2)+'\n'
  if(first)await writeFile(url(name),data,{flag:'wx'})
  assert.equal(sha(await read(name)),sha(data),name+' 与本轮记录不同')
  console.log(name,sha(data).slice(0,16))
}
const facts=buildFacts()
const source=await read('../../../production/forge/survive/index.mjs')
facts.engineSha256=sha(source)
assert.equal(facts.manualKey,'~snap.standard')
assert.equal(facts.manualReturnKey,'~flow.standard')
assert.deepEqual(facts.delayScan.flow.gapsKeepingBoth,[[0,20]])
assert.deepEqual(facts.delayScan.snap.gapsKeepingBoth,[[0,13]])
const {delayed,recover,quickTurn,holdUp,skip,idle}=Object.fromEntries(facts.trials.map(t=>[t.id,t]))
for(const row of facts.sensitivities){
  assert.deepEqual(row.delayed,[[2,2],[1,2]])
  assert.deepEqual(row.recover,[[2,2],[2,2]])
  assert.deepEqual(row.quickTurn,[[1,2],[2,2]])
  assert.deepEqual(row.holdUp,[[2,2],[2,2]])
}
for(const c of ['snap','flow']){
  for(const t of [delayed,recover,quickTurn,holdUp]) {
    assert.equal(t[c].wind,2)
    assert.equal(t[c].score,2)
    assert.equal(t[c].dashes,1)
    assert.equal(t[c].status,'playing')
  }
  assert.deepEqual([skip[c].hp,skip[c].score,skip[c].dashes],[1,1,0])
  assert.equal(idle[c].score,0)
}
assert.ok(delayed.snap.events.some(([frame,e])=>e==='hit'&&frame===104))
assert.ok(quickTurn.flow.events.some(([frame,e])=>e==='hit'&&frame===147))
console.table(facts.trials.map(({id,flow,snap})=>({id,flowHP:flow.hp,snapHP:snap.hp,points:[flow.score,snap.score].join('/')})))
const versions=[]
for(const id of ['original','edited']){
  const v=facts[id],file=id+'.recipe.json'
  await check(file,v.recipe)
  const {html}=await makePortable(v.recipe,undefined,{point:v.point,editsFrom:id==='edited'?facts.original.config:null})
  await portable(v.config.feel,html)
  versions.push({file,label:v.name+' · '+v.label,config:v.config})
}
const demo={versions,tapes:facts.trials.slice(0,4).map(({input,label})=>({input,label}))}
const html=(await read('panel.template'))
  .replace('ENGINE_URL','data:text/javascript;base64,'+Buffer.from(source).toString('base64'))
  .replace('DEMO_DATA',()=>JSON.stringify(demo).replaceAll('<','\\u003c'))
await check('compare.html',html)
await check('facts.json',facts)
console.log('PASS · 同输入、时序反例、54 步安全检查、手选码和导入导出复核')
