// Produce an internal review file from the recorded runs, never from a new draw.
// Inputs: the three fixed-policy runs, an unscored control group, and the independent
// input-response audit. No analytic or review state can change production ratings.
import {draftFor,switchTrial} from './answer-preview.mjs'
import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {blind,digest,opts} from '../../phase5/common.mjs'
import {plan,readRecipe,byId,labels,presets,available} from '../../../studio/forge/all.mjs'
import {decisionScope} from '../../../studio/forge/intent.mjs'
import {assemble} from '../../../studio/forge/export.mjs'
import {makePortable} from '../../../studio/highlights/portable/index.mjs'
import {describeMechanism} from '../../../library/decision-contracts/index.mjs'
const edition=Number(process.env.ZC_REVIEW_EDITION||'15')
assert([15,16,17,18,19,20,21,22].includes(edition),'Choose a known edition for this review')
const next=edition>=16
const here=fileURLToPath(new URL('.',import.meta.url)),out=resolve('.local/weave/review'+edition)
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const cache=new Map()
function source(file){
  const key=String(file)
  if(!cache.has(key))cache.set(key,readFile(file,'utf8'))
  return cache.get(key)
}
const json=async f=>JSON.parse(await source(f))
const locked=blind(),audit=await json(join(here,next?'../../../docs/pm/evidence/round'+edition+'/strict.json':'../strict-intent15/audit.json'))
assert.equal(audit.identity.drawHash,locked.drawHash)
assert.deepEqual(audit.identity.options,opts)
assert.equal(audit.humanEvidence,false)
assert.equal(audit.rows.length,100)
const previous=await Promise.all(['as-chosen','lock-a','all-roles'].map(k=>json('docs/pm/evidence/round'+(edition-1)+'/'+k+'.json')))
assert.deepEqual(audit.sourceHashes,previous.map(digest))
const catalogue=new Map(audit.profiles.map(o=>[o.id,o]))
const jobs=[
  ['as-chosen','first100','','原顺序','A 提供玩法，B 提供画面，C 提供操控。三项都不换。'],
  ['lock-a','priority','retain-','保留 A 的玩法','模拟同意画面和操控互换。玩法来源不变。'],
  ['all-roles','roles','choice-','允许全部换位','模拟同意重排，可能换掉玩法来源。不能算作兑现原意。'],
  ['official','witness-smoke','','团队预设','单独核对 25 个玩法的团队示例，不计入固定 100 题。']
]
const asTitle=id=>{const title=byId.get(id)?.title;assert(title,id);return title}
const pct=(a,b)=>b?Number((100*a/b).toFixed(2)):null
function concentration(items,key){
  if(!items.length)return null
  const counts=new Map()
  for(const r of items){assert(r[key]);counts.set(r[key],(counts.get(r[key])||0)+1)}
  const n=Math.max(...counts.values())
  return {n,of:items.length,pct:pct(n,items.length),different:counts.size,peak:[...counts].filter(([,v])=>v===n).map(([k])=>k)}
}
const fragments=[],chunks=new Map(),files=[],seen=new Map(),documents=new Map()
function archive(html,want){
  const sha=hash(html)
  if(want)assert.equal(sha,want)
  if(seen.has(sha))return seen.get(sha)
  assert(!html.includes('http://')&&!html.includes('https://'))
  const parts=html.split(/(data:text\/javascript;base64,[A-Za-z0-9+/=]+)/g)
  const segments=parts.map(text=>{
    if(!chunks.has(text)){chunks.set(text,fragments.length);fragments.push(text)}
    return chunks.get(text)
  })
  assert.equal(hash(segments.map(i=>fragments[i]).join('')),sha)
  seen.set(sha,files.length)
  files.push({sha,segments})
  return files.length-1
}
async function generated(recipe,kind){
  const key=kind+digest(recipe)
  if(!documents.has(key)){
    const a=kind==='edit'?await makePortable(recipe,source):await assemble(recipe,source)
    documents.set(key,archive(a.html,a.recipe?.sha256))
  }
  return documents.get(key)
}
const draft=await json('research/neon-lab/snapshot.json'),questions=await json('research/neon-lab/questions.json'),actions=await json('research/neon-lab/actions.json')
assert.equal(draft.humanEvidence,false)
assert.equal(draft.drawHash,locked.drawHash)
const prompts={}
for(const ref of draft.refs){
  const original=locked.rows[ref.n-1]
  assert.deepEqual(ref.ordered.map(x=>x.id),original.ids)
  assert.equal(ref.gameplay,original.ids[0])
  const q=questions[ref.n],a=actions[ref.n]
  assert(q.length===3&&a.length===2)
  assert([...q,...a].every(t=>typeof t==='string'&&t.trim().length>0))
  prompts[ref.n]={q,a,trial:ref.gameplay==='steam-2670630'}
}
assert.equal(Object.keys(prompts).length,75)
const market=archive(await source('studio/orchard/queue-trial/橘子山午市.html'))
const price=next?archive(await source('studio/orchard/market16/index.html')):null
const books=[],stats=[]
const tags=process.argv.slice(2)
assert(!tags.length||tags.length===4,'Provide all four run timestamps in order or none.')
for(const [index,[code,dir,prefix,label,help]] of jobs.entries()){
  const preset=code==='official',base=resolve('.local/weave/'+dir)
  const run=tags[index]||(await readdir(base)).filter(s=>/^\d{17}$/.test(s)).sort().at(-1)
  assert.match(run,/^\d{17}$/)
  const src=join(base,run),report=await json(join(src,'summary.json'))
  const rows=(await source(join(src,'runs.jsonl'))).trim().split(/\r?\n/).map(JSON.parse)
  assert.equal(report.humanEvidence,false)
  assert.equal(report.drawHash,preset?'unscored-preset-check':locked.drawHash)
  assert.equal(rows.length,preset?25:100)
  assert.equal(report.recordDigest,digest(rows),'row set differs from recorded summary')
  assert.equal(report.summary.errors,0)
  assert.equal(report.summary.requests,0)
  const cards=[]
  async function witnessed(n,kind,receipt){
    assert(receipt.ok&&receipt.integrity&&receipt.reset&&receipt.replayed)
    assert.deepEqual(receipt.requests,[])
    assert.deepEqual(receipt.errors,[])
    const path=join(src,'games',prefix+n+'-'+kind+'-'+receipt.sha256.slice(0,10)+'.html')
    return archive(await readFile(path,'utf8'),receipt.sha256)
  }
  for(const [i,row] of rows.entries()){
    assert.equal(row.n,i+1)
    assert.deepEqual(row.ids,preset?presets[available[i]]:locked.rows[i].ids)
    const order=row.order||[0,1,2]
    assert.deepEqual([...order].sort(),[0,1,2])
    assert.deepEqual(row.recipe.ids,order.map(k=>row.ids[k]))
    for(const [key,value] of Object.entries(opts))assert.equal(row.recipe.options[key],value)
    const p=plan(row.recipe.ids,row.recipe.options)
    const scope=p.selections[0]?decisionScope(p.rows[0],p.selections[0]):null
    const tag=scope?.kind||'none',played=!!row.played,good=played&&!!row.primary
    const core=good&&tag==='core',partial=good&&['part','core'].includes(tag)
    const roles=row.roles.map((r,n)=>({source:'ABC'[order[n]],name:asTitle(row.recipe.ids[n]),basis:r?.basis||'待补',pass:r?.proof==='pass',missing:!r}))
    const card={n:row.n,original:row.ids.map(asTitle),order:order.map(k=>'ABC'[k]).join(''),roles,
      played,good,core,partial,scope:tag,loss:scope?.loss||'',explain:scope?.why||'',changed:order[0]!==0}
    assert.equal(played,p.status==='ready')
    assert.equal(good,played&&roles.every(r=>r.pass))
    if(!preset){
      const proof=audit.rows[i].policies[code]
      assert.equal(card.order,proof.order)
      assert.deepEqual([played,tag,good,partial,core],[proof.ready,proof.scope,proof.primary,proof.partialOrCore,proof.core])
      if(played){
        const trace=catalogue.get(proof.id)
        assert(trace?.logic.pass)
        assert.equal(trace.configDigest,digest(row.config))
        card.response=trace.measured
      }
    }
    if(next&&code==='as-chosen'){
      const draft=draftFor(p)
      if(draft)prompts[row.n]={...draft,trial:false}
      const recipe=switchTrial(p)
      if(recipe){
        assert(draft)
        card.trySwitch=await generated(recipe,'edit')
      }
    }
    if(played){
      // Compare the canonical JSON representation (JSON turns -0 into 0).
      assert.equal(digest(row.config),digest(readRecipe(row.recipe).config))
      assert(row.visual.ok&&row.feel.observed)
      for(const [variant,slot] of [[row.visual,1],[row.feel,2]]){
        assert.equal(digest(variant.config),digest(readRecipe(variant.recipe).config))
        assert.deepEqual([0,1,2].filter(j=>variant.recipe.ids[j]!==row.recipe.ids[j]),[slot])
        assert.equal(variant.config.engine,row.config.engine)
        assert.equal(variant.config.pattern,row.config.pattern)
      }
      const {engine,pattern,world,feel}=row.config,mechanism=describeMechanism(row.config)
      Object.assign(card,{rule:engine+'.'+pattern,game:p.title,verb:mechanism.verb,choice:mechanism.choice,
        limit:mechanism.limit,setting:[labels[engine],labels[world],labels[feel]],artName:asTitle(row.visual.recipe.ids[1]),
        feelName:asTitle(row.feel.recipe.ids[2]),metric:row.feel.diff.first.metrics,
        views:[await witnessed(row.n,'original',row.offline),await witnessed(row.n,'visual',row.visual.changed),
          await generated(row.feel.recipe,'feel'),await generated(row.recipe,'edit')]})
    }
    cards.push(card)
  }
  const playable=cards.filter(r=>r.played),passed=playable.filter(r=>r.good)
  const count=fn=>cards.filter(fn).length
  const summary={total:cards.length,played:playable.length,primary:passed.length,
    partial:count(r=>r.partial),core:count(r=>r.core),sourceA:count(r=>r.partial&&!r.changed),changed:count(r=>r.changed),
    swapped:count(r=>r.order!=='ABC'),blocked:count(r=>!r.played),unsure:count(r=>r.played&&!r.good),
    rules:concentration(playable,'rule'),strictRules:concentration(passed,'rule'),response:preset?null:concentration(playable,'response')}
  assert.equal(summary.played,report.summary.offlineWithResetAndNegativeInputs)
  assert.equal(summary.primary,report.summary.bothChangedPrimaryPlusPlay)
  if(!preset){
    const probe=audit.result[code].concentration.playable
    assert.equal(summary.rules.n,probe.rule.peak.n)
    assert.equal(summary.response.n,probe.measured.peak.n)
  }
  for(const item of cards)delete item.response
  for(const item of [summary.rules,summary.strictRules,summary.response])if(item&&item!==summary.rules)delete item.peak
  books.push({code,label,help,summary,cards})
  stats.push({code,dir,run,recordDigest:report.recordDigest,summary})
  console.log(code,summary.played,summary.primary,summary.partial,summary.core,summary.changed)
}
const data={books,files,fragments,drawHash:locked.drawHash,prompts,market,price}
const safe=x=>JSON.stringify(x).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')
const loadLocal=file=>source(join(here,file))
const [loadStyle,program]=await Promise.all([loadLocal('desk.css'),loadLocal('page.mjs')])
const html=(await loadLocal('desk.html')).replace('/*STYLE*/',()=>loadStyle).replace('/*PROGRAM*/',()=>program)
  .replace('第十五轮',({15:'第十五轮',16:'第十六轮',17:'第十七轮',18:'第十八轮',19:'第十九轮',20:'第二十轮',21:'第二十一轮'})[edition])
  .replace('<!--FILES-->',()=>safe(data))
const receipt={synthetic:true,humanEvidence:false,prompts:Object.keys(prompts).length,drawHash:locked.drawHash,stats,files:files.length,
  fragments:fragments.length,bytes:Buffer.byteLength(html),sha256:hash(html)}
await mkdir(out,{recursive:true})
await writeFile(join(out,'index.html'),html)
await writeFile(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n')
console.log('Distinct documents',receipt.files,'fragments',receipt.fragments,'bytes',receipt.bytes,'sha256',receipt.sha256)
