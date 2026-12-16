import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {goalsFor} from '../../../production/goals/index.mjs'
import {explainGoal} from '../index.mjs'
import {configs,engines,play,repeat} from './routes.mjs'

const digest=v=>createHash('sha256').update(v).digest('hex')
const file=name=>new URL(name,import.meta.url)
const hashFiles=async()=>{
  const source={}
  for(const path of ['./routes.mjs','./proof.mjs','../index.mjs','../../../production/goals/index.mjs',
    '../../../production/goals/tests/replay.mjs',...engines.flatMap(name=>['index.mjs','tests/replay.mjs'].map(p=>'../../../production/forge/'+name+'/'+p))]){
    source[path]=digest(await readFile(file(path)))
  }
  return source
}
const first=await hashFiles()
const example={}
const strip=({status,hint,goal,...s})=>s
function completed(c,s){
  const n=Math.floor(c.target/2)
  switch(c.engine+'.'+c.pattern){
    case 'workshop.sweep':return s.shipped-s.score>=n
    case 'workshop.switch':return s.revenue-s.upgrade.bonus>=4*s.score+3*n
    case 'workshop.pulse':return s.revenue>=7*c.target
    case 'deck.sweep':return s.bursts>=n+1
    case 'deck.switch':return s.swaps>0&&s.additions>=n
    case 'deck.pulse':return s.chains>=n
    case 'idle.sweep':return s.produced-s.refined>=n
    case 'idle.switch':return s.sold>=n&&s.income>=s.sold*5
    case 'idle.pulse':return s.bursts>=n&&2*(s.taps-s.charge)>=9*s.bursts
    case 'quest.switch':return Math.max(0,...s.history.map(h=>h.bond))>=c.target-1
    case 'story.sweep':return s.score===s.target&&s.history[0].actor!==s.history.at(-1).actor&&
      s.committed.fox>=2&&s.committed.owl>=2
    default:throw Error('unsupported')
  }
}
for(const c of configs){
  const code=c.engine+'.'+c.pattern,advice=explainGoal(c)
  const a=play(c,false),b=play(c,true)
  const original=repeat(c,a.tape,false),judged=repeat(c,a.tape,true)
  const direct=repeat(c,b.tape,false),advanced=repeat(c,b.tape,true)
  assert.deepEqual(original,a.s)
  assert.deepEqual(advanced,b.s)
  assert.equal(original.status,'won',code)
  assert.equal(direct.status,'won',code)
  assert.equal(judged.status,'lost',code)
  assert.equal(advanced.status,'won',code)
  assert.equal(completed(c,judged),false)
  assert.equal(completed(c,advanced),true)
  assert.deepEqual(strip(original),strip(judged))
  assert.deepEqual(strip(direct),strip(advanced))
  const pack=({tick,tape},s)=>({tick,tape,score:s.score,status:s.goal.baseStatus,progress:s.goal.progress,
    comparison:s.status,digest:digest(JSON.stringify(s))})
  example[code]={c,title:goalsFor(c).title,advice,base:pack(a,judged),extra:pack(b,advanced)}
  console.log(code,judged.goal.progress,'→',advanced.goal.progress)
}
const rows={},failures=[]
const worlds=['ink','alpine','dusk','neon'],seeds=[42,1,5000,9999]
for(const proto of configs){
  const key=proto.engine+'.'+proto.pattern
  const row=rows[key]={n:0,won:0,lost:0,playing:0}
  for(const feel of ['snap','flow','weight'])for(const difficulty of ['easy','normal','hard'])
    for(const target of [3,5,7])for(const [i,world] of worlds.entries()){
      const c={...proto,world,seed:seeds[i],feel,difficulty,target},advice=explainGoal(c)
      assert.ok(advice)
      const {s}=play(c,true)
      assert.equal(s.goal.summary,goalsFor(c).conditions[1])
      assert.equal(completed(c,s),s.goal.complete,key)
      assert.equal(s.status==='won',s.goal.baseStatus==='won'&&s.goal.complete)
      row.n++;row[s.status]++
      if(s.status!=='won')failures.push({c,status:s.status,score:s.score,goal:s.goal})
    }
}
const record={synthetic:true,humanEvidence:false,source:first,example,matrix:{worlds,seeds,rows,failures}}
assert.deepEqual(await hashFiles(),first)
const path=file('proof.json')
if(process.argv.includes('--record'))await writeFile(path,JSON.stringify(record,null,2)+'\n',{flag:'wx'})
else assert.deepEqual(JSON.parse(await readFile(path,'utf8')),record)
console.log(rows,failures.length,'failures')
assert.deepEqual(failures,[])
