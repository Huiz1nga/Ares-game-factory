import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {matrix,actionsForPairs,actionFor,overlapFor} from './index.mjs'
import {pairs,observe,defaults,send} from './probe.mjs'
import {games} from '../../fusion/weave/components.mjs'
import {guestFor} from '../../production/variants/guest/index.mjs'
import {budgetFor} from '../../production/variants/budget/index.mjs'
import {aftermathFor,wrapAftermath} from '../../production/variants/aftermath/index.mjs'

const file=x=>new URL(x,import.meta.url)
const read=x=>readFileSync(file(x),'utf8')
const hash=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex')
const save=(path,x)=>writeFileSync(file(path),typeof x==='string'?x:JSON.stringify(x,null,2)+'\n',{flag:'wx'})
const options=a=>({...defaults,engine:a.engine,pattern:a.pattern})
const codes=actionsForPairs.map(a=>a.code)
const publicCodes=Object.entries(games).flatMap(([k,g])=>Object.keys(g.variants).map(p=>k+'.'+p))
assert.deepEqual(codes.filter(c=>!c.startsWith('relay.')).sort(),publicCodes.filter(c=>!c.startsWith('relay.')).sort())
const sources=['actions.mjs','index.mjs','trial.mjs','probe.mjs','../../fusion/weave/components.mjs',
 '../../production/variants/guest/index.mjs','../../production/variants/budget/index.mjs','../../production/variants/aftermath/index.mjs']
const factory={}
for(const engine of new Set(actionsForPairs.map(a=>a.engine))){
 const path='../../production/forge/'+engine+'/index.mjs'
 sources.push(path)
 factory[engine]=(await import(path)).createScene
}
const entries=actionsForPairs.map(a=>{
 const cfg=options(a)
 const scene=factory[a.engine](cfg),s=scene.snapshot()
 assert.equal(s.status,'playing')
 for(const key of a.observe)assert.ok(Object.hasOwn(s,key),a.code+' lacks '+key)
 const visible=[guestFor,budgetFor,aftermathFor].filter(f=>f(cfg)).map(f=>f.name.slice(0,-3))
 const hint=s.hint
 send(scene,'RA')
 scene.reset()
 assert.deepEqual(scene.snapshot(),s)
 return {...a,hint,visible}
})
// Donor operations are verified independently. None of these factories are invoked by createPairTrial.
function donors(){
 const make=code=>factory[actionFor(code).engine](options(actionFor(code)))
 const found={}
 {
   const scene=make('idle.switch'),start=scene.snapshot()
   let n=0
   while(!scene.snapshot().crystals&&n++<45)send(scene,'.')
   const supply=scene.snapshot()
   const sale=send(scene,'RRA')
   const invested=send(scene,'LA')
   assert.equal(sale.sold,1)
   assert.equal(invested.furnace,1)
   found['idle.switch']={tape:'.'.repeat(n)+'RRALA',crystals:[start.crystals,supply.crystals],sold:sale.sold,level:invested.furnace,
     coins:[start.coins,supply.coins,sale.coins,invested.coins],capacity:[start.capacity,invested.capacity]}
 }
 {
   const scene=make('collect.sweep'),s=scene.snapshot()
   const dist=(a,b)=>Math.abs(a%s.cols-b%s.cols)+Math.abs(Math.floor(a/s.cols)-Math.floor(b/s.cols))
   const place=at=>{
     const x=at%s.cols-s.cursor%s.cols,y=Math.floor(at/s.cols)-Math.floor(s.cursor/s.cols)
     const tape=(x<0?'L':'R').repeat(Math.abs(x))+(y<0?'U':'D').repeat(Math.abs(y))+'A'
     scene.reset()
     const n=send(scene,tape)
     return {at,tape,score:n.score,hp:n.hp}
   }
   const near=place(s.available.find(k=>dist(s.request.at,k)===1))
   const far=place(s.available.find(k=>dist(s.request.at,k)>1))
   assert.ok(near.score>far.score)
   found['collect.sweep']={request:s.request,near,far}
 }
 {
   const scene=make('logic.switch'),s=scene.snapshot()
   const forbidden=new Set([s.closed,...s.walls,...s.goals.slice(1)])
   const queue=[[s.player,'']],seen=new Set([s.player])
   let tape
   while(queue.length){
     const [k,path]=queue.shift()
     if(k===s.current){tape=path;break}
     for(const [step,ch] of [[1,'R'],[-1,'L'],[s.cols,'D'],[-s.cols,'U']]){
       const n=k+step
       if(n<0||n>=s.cols*s.rows||seen.has(n)||forbidden.has(n)||Math.abs(k%s.cols-n%s.cols)>1)continue
       queue.push([n,path+ch]);seen.add(n)
     }
   }
   assert.ok(tape)
   const n=send(scene,tape)
   assert.notEqual(n.closed,s.closed)
   assert.equal(n.score,1)
   found['logic.switch']={tape,current:[s.current,n.current],closed:[s.closed,n.closed],score:n.score}
 }
 return found
}
function negative(){
 const make=code=>{const a=actionFor(code);return wrapAftermath(factory[a.engine])({...options(a),challenge:'aftermath'})}
 const shop=make('workshop.switch'),cards=make('deck.switch')
 const before=shop.snapshot()
 const first=cards.snapshot()
 send(cards,'DA')
 const now=shop.snapshot()
 assert.deepEqual(before,now)
 assert.ok(cards.snapshot().aftermath.balance>first.aftermath.balance)
 return {pair:overlapFor('deck.switch','workshop.switch').status,card:[first.aftermath.balance,cards.snapshot().aftermath.balance],
   bakery:[before.aftermath.balance,now.aftermath.balance],bakeryAllFieldsUnchanged:true}
}
function prove(id,opts){
 const o=observe(id,opts),{a,b}=o,A=a.variant,B=b.variant
 assert.equal(a.tape.common,b.tape.common)
 assert.equal(a.tape.prior.length,b.tape.prior.length)
 assert.equal(A.final.status,'won')
 assert.equal(B.final.status,id==='neighbor'?'lost':'won')
 if(id==='reinvest'){
   assert.ok(A.before.baseEligible&&B.before.baseEligible)
   assert.ok(B.before.cash>A.before.cash)
   assert.equal(A.before.balance,2)
   assert.equal(B.before.balance,1)
   assert.equal(A.after.level,1)
   assert.equal(B.after.level,0)
   assert.equal(B.after.blocked,1)
   assert.equal(B.before.cash,B.after.cash)
   assert.equal(a.ordinary.after.level,1)
   assert.equal(b.ordinary.after.level,1)
 }else if(id==='neighbor'){
   assert.equal(A.before.layout,B.before.layout)
   assert.equal(A.after.layout,B.after.layout)
   assert.equal(A.after.people,B.after.people)
   assert.equal(A.after.money,B.after.money)
   assert.deepEqual([A.after.spent,A.after.limit,B.after.spent],[6,7,8])
   assert.equal(a.ordinary.after.status,'won')
   assert.equal(b.ordinary.after.status,'won')
   assert.equal(B.after.original,'won')
 }else{
   const other=1-A.before.active
   assert.equal(A.before.open[other],true)
   assert.equal(B.before.open[other],false)
   assert.equal(A.after.active,other)
   assert.equal(B.after.active,other)
   assert.equal(A.after.latched[other],true)
   assert.equal(B.after.latched[other],false)
   assert.equal(B.after.bumps,1)
   assert.equal(B.after.positions[other],B.before.gates[other]-Math.sign(A.before.positions[1-other]-A.before.positions[other]))
 }
 return o
}
const count={},directed=matrix()
for(const {status} of directed)count[status]=(count[status]||0)+1
const csv=['first,'+codes.join(','),...codes.map(c=>c+','+directed.filter(t=>t.a===c).map(t=>t.status).join(','))].join('\n')+'\n'
const variants={}
for(const e of entries)for(const v of e.visible)(variants[v]??=[]).push(e.code)
const examples=Object.keys(pairs).map(id=>prove(id,defaults))
const selected=[]
for(const world of ['ink','dusk','alpine','neon'])for(const feel of ['snap','flow','weight'])for(const difficulty of ['easy','normal','hard']){
 const opts={...defaults,world,feel,difficulty,seed:1+((selected.length*457+199)%9999)}
 const traces=Object.keys(pairs).map(id=>prove(id,opts))
 selected.push({...opts,traces:hash(traces)})
}
const snapshot={versions:Object.fromEntries(sources.map(s=>[s,hash(read(s))])),entries,count,variants,matrix:hash(csv),examples,
 donors:donors(),negative:negative(),selected}
console.log({counts:count,variants,configurations:selected.length,verifiedPairs:selected.length*examples.length,donors:snapshot.donors,negative:snapshot.negative})
if(process.argv.includes('--save')){
 save('observations.json',{time:new Date().toISOString(),...snapshot})
 save('matrix.csv',csv)
}else{
 const {time,...old}=JSON.parse(read('observations.json'))
 if(hash(old)===hash(snapshot)&&read('matrix.csv').replaceAll('\r\n','\n')===csv)console.log('Reproduced',time)
 else{
   console.log('Inputs or snapshots changed since',time,'No prior result was overwritten.')
   if(process.argv.includes('--strict'))process.exitCode=1
 }
}
