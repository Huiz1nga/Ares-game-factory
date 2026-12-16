import {test} from 'node:test'
import assert from 'node:assert/strict'
import {create,replay} from '../factory/kit/rules.mjs'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {jobs} from '../lab/jobs.mjs'
const specs=[{}, {goal:11},{limit:5},{modules:['rest','tide']},{modules:['cell','gift']},{},{},{theme:'garden',limit:5}]
function expected(i,s){
 const goal=specs[i].goal||9, limit=specs[i].limit||6
 let history='',score=0,turn=0,status='playing',energy=i===4?1:null,last=0
 for(const key of s){
  if(status!=='playing')break
  if(key==='B'&&((i===3&&history.at(-1)==='B')||energy===0))continue
  turn++
  last=key==='B'?2:1
  if(i===3&&turn%2===0&&key==='B')last+=2
  if(i===4){
   if(key==='A'&&history.at(-1)==='A')last+=1
   energy=Math.min(3,energy+(key==='A'?1:-1))
  }
  if((i===5||i===7)&&/ABB$/.test(history+key))last+=i===5?3:2
  if(i===6&&!/AAA/.test(history)&&/AAA/.test(history+key))last+=4
  history+=key
  score+=last
  status=score>=goal?'won':turn===limit?'lost':'playing'
 }
 return {history,score,turn,status,energy,last}
}
for(const [i,job] of jobs.entries())test('R'+i+' '+job.name,()=>{
 const file=k=>readFileSync(new URL('../factory/runs/r'+k+'/proposal.mjs',import.meta.url),'utf8')
 if(i>0)assert.equal(createHash('sha256').update(file(i).replaceAll('\r\n','\n')).digest('hex'),job.sha)
 const g=create(job.recipe)
 const {bonus,rule,modules,...other}=g.p
 assert.deepEqual(other,{theme:specs[i].theme||'route',goal:specs[i].goal||9,limit:specs[i].limit||6})
 assert.deepEqual([...modules].sort(),specs[i].modules||[])
 if(i<=4){assert.equal(bonus,undefined);assert.equal(rule,undefined)}
 else assert.equal(typeof bonus,'function')
 if(i===7)assert.match(file(i),/import .+from ['"]\.\.\/r5\/proposal\.mjs/)
 let wins=0,losses=0
 for(let k=1;k<256;k++){
  const seq=k.toString(2).slice(1).replaceAll('0','A').replaceAll('1','B')
  const s=replay(job.recipe,seq)
  assert.deepEqual(s,expected(i,seq),seq)
  assert.deepEqual(g.reset(),expected(i,''))
  if(s.status==='won')wins++
  if(s.status==='lost')losses++
 }
 assert.ok(wins>0)
 if(i!==4)assert.ok(losses>0)
 if(i===6)assert.equal(replay({...job.recipe,goal:40,limit:10},'AAABAAA').score,12)
})
test('cross-project rule keeps independent save identities',()=>{
 const s=replay(jobs[5].recipe,'ABBA')
 assert.equal(s.status,'won')
 assert.equal(replay(jobs[7].recipe,'ABBA').status,'playing')
 assert.deepEqual(replay(jobs[5].recipe,'ABBA'),s)
})