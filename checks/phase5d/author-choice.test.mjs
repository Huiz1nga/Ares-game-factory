import test from 'node:test'
import assert from 'node:assert/strict'
import {profiles,plan,presets,compact,readRecipe,offer,roles,validatePicks,available} from '../../studio/forge/all.mjs'
import {primary,detailKeys,authorChoice,artOptions,paceOptions} from '../../fusion/weave/intent.mjs'
import {decisions,applyDecisions,lineFor} from '../../studio/forge/brief.mjs'
import {productionNote} from '../../studio/forge/production-note.mjs'
import {explainFork} from '../../library/author-forks/index.mjs'
import {fromParams,toPath,changed} from '../../studio/highlights/share/index.mjs'
const slots=[0,1,2],url='http://local.invalid'
const preset=plan(presets.drive)
const ids=preset.ids
const pair=['G5','F6','D7']
const cold=plan(pair),missing=decisions(cold)
const warm=plan(['steam-2193540','D6','C7'],{seed:823,difficulty:'hard',target:3})
function strictRoundTrip(p){
  const recipe=compact(p),again=readRecipe(JSON.parse(JSON.stringify(recipe)))
  assert.deepEqual(again.config,p.config)
  assert.deepEqual(again.ids,p.ids)
  assert.deepEqual(again.selections.map(x=>x.key),p.selections.map(x=>x.key))
  assert.deepEqual(fromParams(new URL(toPath(recipe,'clip-01'),url).searchParams).recipe,recipe)
}
test('所有明确设计项经配方、分享链接和制作单保留，不新增原作依据',()=>{
  // Local party play is an explicit design decision; it cannot inflate automatic coverage.
  assert.equal(available.includes('relay'),false)
  assert.deepEqual(new Set(primary[0]),new Set([...available,'relay','roster','promise']))
  assert.deepEqual(detailKeys(0,'relay').slice().sort(),['pulse','sweep','switch'])
  assert.equal(profiles.some(r=>r.available[0].some(v=>v.engine==='relay')),false)
  assert.deepEqual(detailKeys(0,'promise'),['sweep'])
  assert(!profiles.some(r=>r.available[0].some(v=>v.engine==='promise')))
  assert.deepEqual(detailKeys(0,'roster'),['sweep'])
  assert(!profiles.some(r=>r.available[0].some(v=>v.engine==='roster')))
  assert.equal(artOptions.includes('spectrum'),false)
  const counts=[0,0,0]
  for(const i of slots)for(const group of primary[i])for(const option of detailKeys(i,group)){
    const key='~'+group+'.'+option,picks=[null,null,null]
    picks[i]=key
    assert.equal(authorChoice(i,key).mode,'custom')
    assert.ok(validatePicks(ids,picks))
    const p=plan(ids,{picks})
    assert.equal(p.coverage,'custom')
    assert.deepEqual(p.tentative,[])
    assert.equal(p.selections[i].rule,'author-design')
    assert.equal(p.selections[i].proof,undefined)
    assert.equal(p.selections[i].grade,undefined)
    assert.match(productionNote(p),/由你指定，未从原作推断/)
    for(const k of slots)if(k!==i)assert.deepEqual(p.selections[k],preset.selections[k])
    strictRoundTrip(p)
    counts[i]++
  }
  assert.deepEqual(counts,[(available.length+1)*3+2,4*artOptions.length,3*paceOptions.length])
})
test('拒绝跨栏、未知、原型、被污染和额外参数',()=>{
  for(const i of slots)for(const v of ['~snap.__proto__','~constructor.sweep','~ink.toString','~.sweep','~jump.sweep\n','~ink.spectrum','~flow.fast.fake','~ink','~dusk.42','~snap.standard?x','~aim.undefined',null,{},[]]){
    assert.equal(authorChoice(i,v),null)
    if(v===null)continue
    const picks=[null,null,null];picks[i]=v
    assert.equal(validatePicks(ids,picks),false)
    assert.throws(()=>plan(ids,{picks}))
  }
  for(const i of slots){
    const wrong=['~ink.paper','~snap.quick','~duel.pulse'][i]
    assert.equal(offer(preset.rows[i],i,wrong),null)
  }
})
test('三处一起补选不会部分生效，保留原始三款与任意合法组合',()=>{
  assert.deepEqual(cold.missing,slots)
  assert.equal(missing.length,3)
  const original=JSON.stringify(cold.options)
  for(const a of missing[0].choices)for(const b of missing[1].choices)for(const c of missing[2].choices){
    const p=applyDecisions(cold,[a.key,b.key,c.key])
    assert.equal(p.status,'ready')
    assert.deepEqual(p.ids,pair)
    assert.deepEqual(p.selections.map(x=>x.mode),['custom','custom','custom'])
    assert.equal(p.config.engine,a.value.engine)
    assert.equal(p.config.pattern,a.value.pattern)
    assert.equal(p.config.world,b.value.world)
    assert.equal(p.config.feel,c.value.feel)
    assert.equal(decisions(p).length,0)
    assert.equal(JSON.stringify(cold.options),original)
    strictRoundTrip(p)
  }
  const ok=missing.map(x=>x.choices[0].key)
  for(const input of [false,null,{},[],[...ok,'?snap'],ok.map((x,i)=>i===1?'?snap':x),['~drive.sweep',ok[1],ok[2]],ok.map((x,i)=>i===2?null:x)])assert.throws(()=>applyDecisions(cold,input))
  assert.throws(()=>applyDecisions(preset,[null,null,null]))
})
test('明确沿用联想时画面、操作和规则相同，标明作者选择',()=>{
  assert.deepEqual(warm.tentative,slots)
  const prompts=decisions(warm)
  const choices=prompts.map(x=>x.choices.find(c=>c.pinned).key)
  const accepted=applyDecisions(warm,choices)
  assert.deepEqual(warm.config,accepted.config)
  assert.deepEqual(changed(compact(warm),compact(accepted)),[])
  assert.deepEqual(accepted.tentative,[])
  assert.equal(accepted.coverage,'custom')
  assert.ok(accepted.selections.every(x=>x.rule==='author-design'))
  strictRoundTrip(accepted)
})
test('同类操作变化归玩法，种子变化归路线，节奏选择保留',()=>{
  const a=plan(ids,{picks:['~drive.sweep',null,'~weight.strike']})
  const b=plan(ids,{picks:['~drive.switch',null,'~weight.strike']})
  const c=plan(ids,{picks:['~drive.switch',null,'~weight.strike'],seed:97})
  assert.deepEqual(changed(compact(a),compact(b)),['玩法'])
  assert.deepEqual(changed(compact(b),compact(c)),['路线'])
  assert.deepEqual(changed(compact(a),compact(c)),['玩法','路线'])
})
test('全目录所有未决项都给真实有效的按钮，保留其余角色与局长',()=>{
  const totals={gaps:0,weak:0,pins:0,answers:0,forks:0}
  for(const row of profiles){
    const fork=explainFork(row)
    if(fork){
      totals.forks++
      assert.equal(fork.choices.length,2)
      assert.equal(fork.choices[0].key,row.available[0][0].key)
      assert.notEqual(fork.choices[0].key,fork.choices[1].key)
      for(const c of fork.choices)assert.ok(offer(row,0,c.key)&&c.cost&&c.effect)
    }
    for(const i of slots){
      const lead=row.available[i][0]
      if(lead&&lead.proof?.decision!=='confirm')continue
      if(!lead)totals.gaps++;else totals.weak++
      const picked=ids.map((x,j)=>j===i?row.id:x)
      if(new Set(picked).size!==3)picked[picked.findIndex((x,j)=>j!==i&&x===row.id)]=['H5','G7','A3','SKY','E5'].find(y=>!picked.includes(y))
      const prior=plan(picked,{seed:281,target:7,difficulty:'normal',picks:slots.map(j=>j===i?null:['~story.switch','~ink.paper','~snap.quick'][j])})
      const list=decisions(prior)
      assert.equal(list.length,1)
      const q=list[0]
      assert.equal(q.i,i)
      assert.equal(q.role,roles[i])
      assert.ok(q.choices.length>=2)
      assert.equal(new Set(q.choices.map(c=>c.key)).size,q.choices.length)
      if(lead){
        const pin=q.choices.find(c=>c.pinned)
        assert.ok(pin)
        totals.pins++
      }
      for(const answer of q.choices){
        const entry=[null,null,null];entry[i]=answer.key
        const p=applyDecisions(prior,entry)
        assert.equal(p.config.target,7)
        assert.equal(p.config.seed,281)
        assert.equal(p.config.difficulty,'normal')
        assert.deepEqual(p.ids,picked)
        assert.equal(p.selections[i].mode,'custom')
        for(const j of slots)if(i!==j)assert.equal(p.selections[j].key,prior.selections[j].key)
        assert.ok(lineFor(answer,p.selections[0],i).trim().length)
        if(answer.pinned)assert.deepEqual(p.config,prior.config)
        totals.answers++
      }
    }
  }
  console.log(totals)
  assert.equal(totals.pins,totals.weak)
  assert.ok(totals.weak>0&&totals.gaps>0&&totals.forks>1800)
})
