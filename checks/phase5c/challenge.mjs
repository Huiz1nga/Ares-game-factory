// Regression: optional goals travel with recipe JSON, URLs, and the downloadable game.
// The witness must play the ordinary rules as well. The goal layer cannot create a free win.
import {isDeepStrictEqual} from 'node:util'
import {resolve} from 'node:path'
import {writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {readRecipe,compact,plan} from '../../studio/forge/all.mjs'
import {goalsFor} from '../../production/goals/index.mjs'
import {trace,apply,factory} from './playback.mjs'
import {representatives,offlinePlayer} from './offline.mjs'
import {changed,fromParams,toPath} from '../../studio/highlights/share/index.mjs'
import {digest} from '../phase5/common.mjs'
const root=resolve('.local/weave/goals')
await mkdir(root,{recursive:true})
const results=[]
const runner=await offlinePlayer(root)
try{
  for(const {key,recipe} of representatives().cases){
    const base=readRecipe(recipe)
    if(!goalsFor(base.config)){
      assert.throws(()=>readRecipe({...recipe,options:{...recipe.options,challenge:'decision'}}))
      continue
    }
    const p=plan(base.ids,{...base.options,challenge:'decision'})
    const url=new URL(toPath(compact(p),'clip-01'),'https://test.invalid')
    const linked=readRecipe(fromParams(url.searchParams).recipe)
    assert.deepEqual(linked.config,p.config)
    assert.deepEqual(changed(compact(base),compact(p)),['进阶'])
    const proof=await trace(p.config)
    const make=await factory(p.config)
    const a=apply(make(base.config),proof.runs),b=apply(make(p.config),proof.runs)
    const good=a.status==='won'&&b.status==='won'&&b.goal.complete&&a.score===b.score
    const {goal,...unwrapped}=b
    const aligned=isDeepStrictEqual(a,unwrapped)
    const result=await runner.verify(p,proof,key)
    const ok=result.ok&&good&&aligned&&proof.reset
    results.push({key,recipe:compact(p),proof:digest(proof.runs),goal,aligned,offline:result,ok})
    console.log(key,ok?'PASS':'CHECK',b.status,b.score,goal.progress,result.outcome)
  }
}finally{await runner.close()}
const summary={synthetic:true,humanEvidence:false,supported:results.length,passed:results.filter(r=>r.ok).length,results}
await writeFile(resolve(root,'report.json'),JSON.stringify(summary,null,2)+'\n')
console.log('Advanced mode offline',summary.passed,'/',summary.supported)
assert.equal(summary.passed,11)
