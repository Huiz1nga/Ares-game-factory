import {createScene,instant} from './scene.mjs'
import {makeDriver} from './replay.mjs'
import assert from 'node:assert/strict'
import {writeFile,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'

const engines=['sweep','switch','pulse'],feels=['snap','flow','weight'],worlds=['alpine','ink','dusk','neon']
const naive=process.argv.includes('--no-clock'),samples=naive||process.argv.includes('--extra')
const seeds=samples?Array.from({length:125},(_,i)=>1+(7907*i)%9999):[1,5000,9999]
const result={synthetic:true,instant,humanEvidence:false,rules:{seeds,worlds,feels},rows:{},failures:[],source:{}}
const keys=['left','right','up','down','action']
const lut=Array.from({length:32},(_,i)=>Object.fromEntries(keys.map((k,n)=>[k,!!(i&(1<<n))])))
const mask=v=>keys.reduce((m,k,i)=>v[k]?m|1<<i:m,0)
for(const p of ['index.mjs','adapter.mjs']){
  result.source[p]=createHash('sha256').update(await readFile(new URL('../'+p,import.meta.url))).digest('hex')
}
function run(c,variant,row){
  const game=createScene(c),drive=makeDriver(c,{readTide:!naive}),initial=game.snapshot(),tape=[]
  let s=initial,interrupted=false,restored=false,lowest=s.maxAir
  while(s.status==='playing'&&s.tick<9000){
    let input
    if(variant==='rescue'&&!restored){
      if(s.cargo.length)interrupted=true
      if(s.rescues)restored=true
    }
    if(interrupted&&!restored)input={down:true}
    else input=drive(s,s.tick)
    const m=mask(input)
    tape.push(m);game.step(1/60,lut[m]);s=game.snapshot()
    if(!s.atCamp)lowest=Math.min(lowest,s.air)
  }
  if(variant==='rescue')assert.ok(interrupted&&restored&&s.dropped>0)
  row.n++;row[s.status]++
  row.rescued+=Number(s.rescues>0)
  row.lowAir=Math.min(row.lowAir,Math.round(lowest*100)/100)
  row.slowestSeconds=Math.max(row.slowestSeconds,Math.round(s.tick/6)/10)
  if(s.status!=='won')result.failures.push({c,variant,score:s.score,returns:s.returns,rescues:s.rescues,event:s.event})
  if(samples)return
  game.reset()
  assert.deepEqual(game.snapshot(),initial)
  for(const m of tape)game.step(1/60,lut[m])
  assert.deepEqual(game.snapshot(),s)
  game.step(1/60,lut[31]);assert.deepEqual(game.snapshot(),s)
  row.replayed++
}
for(const pattern of naive?['pulse']:engines){
  const rows=result.rows[pattern]={}
  for(const variant of samples?['direct']:['direct','rescue']){
    const row=rows[variant]={n:0,won:0,lost:0,playing:0,rescued:0,lowAir:99,slowestSeconds:0,replayed:0}
    for(const difficulty of samples?['hard']:['easy','normal','hard'])for(const feel of feels)
      for(const target of samples?[7]:[3,5,7])for(const seed of seeds)
      for(const world of samples?[worlds[seed%4]]:worlds)run({engine:'expedition',pattern,world,difficulty,feel,target,seed},variant,row)
  }
  console.log(pattern,rows)
}
const path=new URL('../evidence/'+(instant?'instant-':'')+(naive?'no-clock':samples?'extra':'matrix')+'.json',import.meta.url)
if(process.argv.includes('--record'))await writeFile(path,JSON.stringify(result,null,2)+'\n',{flag:'wx'})
else if(!process.argv.includes('--dry'))assert.deepEqual(JSON.parse(await readFile(path,'utf8')),result)
console.log(result.failures.length,'failures',result.failures.slice(0,4))
