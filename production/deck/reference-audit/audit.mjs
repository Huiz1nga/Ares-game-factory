// 只读模式为默认。--record 仅在本目录创建缺失的快照，不更新既有证据。
import {readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {games,search,compile as standard} from '../../../library/explore.mjs'
import {facets} from '../../../library/facets.mjs'
import {change,makePlan,resolve} from '../../../studio/model.mjs'
import {chooseGame} from '../../choice.mjs'
import {compile} from '../compiler.mjs'
import {dispatch} from '../api.mjs'
import {replay} from '../replay.mjs'
import {probe,scan,digest} from './mapping.mjs'
import {cases} from './cases.mjs'

const [mode='--check',gameId,momentId]=process.argv.slice(2)
const json=o=>JSON.stringify(o,null,2)
function snapshot(name,value) {
  if(mode==='--live')return
  const file=new URL(name,import.meta.url)
  const data=typeof value==='string'?value:json(value)+'\n'
  if(mode==='--record') {
    try { writeFileSync(file,data,{flag:'wx'}) }
    catch(error) {if(error.code!=='EEXIST')throw error}
  }
  const stored=readFileSync(file,'utf8').replace(/\r\n/g,'\n')
  assert.equal(digest(data),digest(stored),name+' 与当前重算结果不同。使用 --live 核对现状。')
}

async function edition(id,brief) {
  const file=await dispatch({op:'export',brief})
  const cli=spawnSync(process.execPath,['production/pipeline/harness.mjs','edition','-','--atlas'],{
    cwd:fileURLToPath(new URL('../../../',import.meta.url)),input:JSON.stringify(brief),encoding:'utf8',windowsHide:true
  })
  assert.equal(cli.status,0,cli.stderr)
  const e=JSON.parse(cli.stdout)
  assert.equal(e.kind,'deck')
  assert.equal(e.status,'ready')
  assert.equal(e.version,brief.version.id)
  assert.equal(e.versionDigest,brief.version.digest)
  assert.equal(e.humanEvidence,false)
  assert.deepEqual(e.config.params,brief.version.params)
  assert.equal(e.standalone.sha256,digest(file.html))
  assert.equal(e.standalone.bytes,Buffer.byteLength(file.html))
  const {params,proof}=brief.version
  for(const r of [proof.win,...proof.losses])assert.deepEqual(replay(params,r.actions),r)
  assert.equal(proof.win.state.status,'won')
  assert.deepEqual(proof.losses.map(l=>l.state.reason),['燃料不足','金币不足'])
  for(const s of brief.version.sources)assert.ok(!file.html.includes(s.momentId))
  assert.ok(!file.html.includes(brief.original.text))
  const path='tests/'+id+'-'+e.version
  snapshot(path+'.json',brief)
  if(e.version!=='v3')snapshot(path+'.html',file.html)
  return {id:e.version,params,changes:brief.version.changes,versionDigest:e.versionDigest,
    htmlSHA256:file.sha256,bytes:file.bytes,cliSource:e.source,humanEvidence:e.humanEvidence,
    win:{actions:proof.win.actions,score:proof.win.state.score,coins:proof.win.state.coins,fuel:proof.win.state.fuel},
    losses:proof.losses.map(l=>l.state.reason)}
}
async function candidate(c) {
  let picks=[]
  const found=[]
  for(const [query,gameId,momentId,priority] of c.picks) {
    const pool=search(query)
    const {list}=facets(pool,{})
    const rank=list.findIndex(g=>g.id===gameId)+1
    assert.ok(rank>0&&rank<=12,query+' 未进入首屏 12 项')
    picks=change(picks,gameId,momentId,priority)
    const {game,moment}=resolve(games,picks.at(-1))
    found.push({query,gameId,title:game.title,momentId,label:moment.label,rank,hits:list.length,
      visibleWhenFiltered:facets(pool,{momentsOnly:true}).list.some(g=>g.id===gameId)})
  }
  const original={text:c.text,picks}
  const decision=chooseGame(original)
  assert.equal(decision.kind,'deck')
  const plan=decision.plan
  assert.equal(plan.status,'ready')
  assert.equal(plan.sources.length,picks.length)
  assert.equal(new Set(picks.map(p=>p.gameId)).size,3)
  assert.ok(!plan.gaps.length&&!plan.questions.length&&!plan.conflicts.length)
  const dropped=[]
  for(const p of picks) {
    const input={text:c.text,picks:change(picks,p.gameId,p.momentId,null)}
    const result=chooseGame(input)
    const deck=compile(input)
    const selected=result.plan??makePlan(result.input,games,standard)
    const source=plan.sources.find(s=>s.momentId===p.momentId)
    const changes=[]
    if(source.field==='deck') {
      assert.equal(result.kind,'standard')
      assert.equal(deck.status,'needs_input')
      await assert.rejects(dispatch({op:'create',packet:input}))
    } else {
      assert.equal(result.kind,'deck')
      assert.equal(deck.status,'ready')
      for(const [field,from] of Object.entries(plan.params)) {
        const to=deck.params[field]
        if(from!==to)changes.push({field,from,to})
      }
      assert.deepEqual(changes.map(x=>x.field),[source.field],'冗余或多重来源 '+p.momentId)
      assert.deepEqual((await dispatch({op:'create',packet:input})).version.params,deck.params)
    }
    dropped.push({momentId:p.momentId,selection:result.kind,deckStatus:deck.status,deckParams:deck.params,
      changes,locks:deck.locks,...(result.kind==='standard'?{fallback:{engine:selected.engine,playable:selected.playable,
        params:selected.playable?selected.params:null,gaps:selected.gaps}}:{})})
  }
  const v1=await dispatch({op:'create',packet:{...decision.input,original,choice:decision.choice}})
  await assert.rejects(dispatch({op:'edit',brief:v1,patch:c.forbidden}),/锁定|排除/)
  const v2=await dispatch({op:'edit',brief:v1,patch:c.patch})
  const v3=await dispatch({op:'restore',brief:v2,source:'v1'})
  const records=[]
  for(const v of [v1,v2,v3])records.push(await edition(c.id,v))
  assert.equal(records[0].htmlSHA256,records[2].htmlSHA256)
  assert.notEqual(records[0].htmlSHA256,records[1].htmlSHA256)
  const negative={text:c.text+'必须两人联机。',picks}
  await assert.rejects(dispatch({op:'create',packet:negative}))
  const invalid=structuredClone(v2)
  invalid.original=negative
  await assert.rejects(dispatch({op:'export',brief:invalid}))
  return {candidate:{id:c.id,original,search:found,params:plan.params,locks:plan.locks,dropped,
    patch:c.patch,rejectedPatch:c.forbidden,boundary:c.boundary},records}
}

if(mode==='--lookup') {
  const g=games.find(game=>game.id===gameId)
  const m=g?.moments.find(item=>item.id===momentId)
  assert.ok(m,'百科中不存在此作品与时刻组合')
  console.log(json(probe(g,m)))
} else if(mode==='--all') {
  await scan(row=>process.stdout.write(JSON.stringify(row)+'\n'))
} else {
  assert.ok(['--record','--check','--live'].includes(mode),'参数为 --check、--record、--live、--lookup 或 --all')
  const mapping=await scan()
  const candidates=[],proofs={}
  const unique=new Set()
  for(const c of cases) {
    const {candidate:row,records}=await candidate(c)
    for(const p of row.original.picks) {
      assert.ok(!unique.has(p.gameId),'不同演练之间也不能重复来源')
      unique.add(p.gameId)
    }
    candidates.push(row)
    proofs[c.id]=records
  }
  const brief={synthetic:true,humanEvidence:false,candidates}
  const evidence={synthetic:true,humanEvidence:false,proofs}
  snapshot('mapping.json',mapping)
  snapshot('candidates.json',brief)
  snapshot('tests/receipts.json',evidence)
  console.log(json(mode==='--live'?{mapping,brief,evidence}:{mode,summary:mapping.summary,samples:candidates.map(c=>({
    id:c.id,params:c.params,drop:c.dropped.map(x=>x.changes[0]??x.deckStatus),hashes:proofs[c.id].map(x=>x.htmlSHA256.slice(0,12))
  }))}))
}
