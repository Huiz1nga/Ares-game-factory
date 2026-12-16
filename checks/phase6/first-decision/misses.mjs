// Repeatable near misses. These are demonstration failures, not user error rates.
import {plans} from './freeze.mjs'
import {execute,combine} from './measure.mjs'
import {expand} from './recipes.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {decorate} from '../../../studio/forge/finish.mjs'
import {wrapGoal} from '../../../production/goals/index.mjs'
const local=f=>new URL(f,import.meta.url)
const saved=JSON.parse(readFileSync(local('observations.json')))
const attempts=[]
for(const {config:c,key} of plans){
 const script=c.engine==='jump'?'r30 ra34 r15 .32':
   c.engine==='sport'&&c.pattern==='sweep'?'l18 a33':''
 if(!script)continue
 const create=decorate(wrapGoal((await import('../../../production/forge/'+c.engine+'/index.mjs')).createScene))
 const keys=expand(script),trial=execute(c,create,keys,keys.length)
 const first=JSON.parse(trial.states.at(-1))
 const shot=saved.entries.find(x=>x.key===key)
 const len=Math.max(trial.keys.length,shot.frames)
 const reference=Array(len).fill('.')
 for(const [i,n,k] of shot.commands[0])reference.fill(k,i,i+n)
 const [miss,trained]=[trial.keys,reference].map(k=>execute(c,create,k,len,true))
 const common=Math.min(miss.steps.length,trained.steps.length)-1
 const y=[miss,trained].map(r=>({screen:JSON.parse(r.states.at(-1)),step:JSON.parse(r.steps[common])}))
 attempts.push({key,script,guide:shot.stage.opening,first,len,common,commands:combine(trial.keys),miss:y[0],trained:y[1]})
}
const f=local('misses.json')
if(process.argv.includes('--new'))writeFileSync(f,JSON.stringify(attempts,null,2)+'\n',{flag:'wx'})
else assert.deepEqual(JSON.parse(readFileSync(f)),attempts)
for(const a of attempts)console.log(a.key,a.miss.screen,a.trained.screen)

