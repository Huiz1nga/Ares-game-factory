import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {join,basename,resolve} from 'node:path'
import {writeFileSync,readFileSync,existsSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {here,regular} from './paths.mjs'
import {sha,canon,entries} from './common.mjs'
import {modes} from './register.mjs'
import {receipt} from './pins.mjs'
import {template,verifyPackage} from './admission.mjs'
import {planner} from './isolation.mjs'
import {fresh,discard,mock,syntheticFiles,small,syntheticSilence} from './practice.mjs'
import {advance,commitment} from './chain.mjs'
import {acquire,conduct,outage} from './ledger.mjs'
import {one,absent,measure,interrupted,validate,add} from './measure.mjs'
import {summarize} from './score.mjs'
import {first} from './paired.mjs'
function workspace(t){
  const work=fresh()
  t.after(()=>discard(work))
  return work
}
const text=f=>regular(join(here,f+'.mjs')).toString().replaceAll('\r\n','\n')
const prior=(k,f)=>readFileSync(resolve(here,'../paired-'+k,f+'.mjs'),'utf8').replaceAll('\r\n','\n')
const cut=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)))
test('Own public V and W mathematics, probes, guidance, clock adapter and policies preserved',()=>{
  const v=f=>prior('protocol',f),w=f=>prior('runner',f)
  for(const k of ['vision','register','paired'])assert.equal(text(k),v(k))
  assert.equal(text('score'),w('score').replaceAll('../paired-protocol/','./'))
  assert.equal(text('strategies'),w('strategies'))
  assert.equal(text('short'),cut(v('probe'),'function probe(','export async function observe('))
  assert.equal(text('feedback'),cut(v('guided'),'function steer(','function guide('))
  assert.ok(text('inline').includes(cut(v('offline'),'function inline(src)','export async function browser(')))
  assert.ok(text('capture').includes(cut(w('capture'),'function longTrial(','async function browser(')))
  assert.ok(text('config').includes(cut(w('sealed-state'),'export function checkConfig(','// Not used')))
})
test('Synthetic commitments are ordinal, repeatable from the same seed, and without replacement within a group',t=>{
  const pkg=small(workspace(t)),seed=sha('artificial'),tag=sha('manifest'),ids=pkg.ids
  const pin=commitment(seed,ids,12,tag)
  let tail=seed,chain=pin.prefix
  for(let j=0;j<12;j++){
    const s=advance(tail,ids,chain)
    assert.equal(new Set(s.trio).size,3)
    assert.ok(s.trio.every(x=>ids.includes(x)))
    assert.notEqual(s.tail,tail)
    tail=s.tail;chain=s.chain
  }
  assert.equal(chain,pin.sequence)
  assert.notEqual(pin.sequence,commitment(seed,ids.toReversed(),12,tag).sequence)
  assert.throws(()=>commitment(seed,[...ids,ids[0]],1,tag))
  const tiny=ids.slice(0,3),s=advance(seed,tiny,'')
  assert.deepEqual([...s.trio].sort(),tiny)
})
test('W graph and pool recomputed, stale hash, wrong host, missing entry and foreign path rejected',t=>{
  const work=workspace(t),pins=receipt(),p=syntheticFiles(work,pins)
  assert.equal(p.verify().ids.length,9)
  assert.throws(()=>verifyPackage(work,p.request,sha('other'),pins))
  assert.throws(()=>verifyPackage(work,p.request,p.expect,{...pins,hostDigest:sha('other host')}))
  assert.throws(()=>verifyPackage(work,'../outside.json',p.expect,pins))
  assert.throws(()=>verifyPackage(work,p.request,p.expect,{...pins,methodDigest:sha('wrong')}))
  const path=join(work,p.a.frozenRoot,entries[0])
  writeFileSync(path,'export const no=true')
  assert.throws(p.verify)
  assert.ok(!existsSync(join(work,'once')))
  assert.equal(template(pins).n,1000)
})
test('Child cannot read host objects or dynamically resolve outside imports and rejects false identities',t=>{
  const w=workspace(t),s=mock()
  const change=v=>({...s,[entries[0]]:s[entries[0]]+'\n'+v})
  const closed=change("if(typeof process!=='undefined'||typeof require!=='undefined'||typeof fetch!=='undefined'||typeof WebSocket!=='undefined')throw Error('access')")
  assert.equal(planner(w,closed).ids.length,9)
  assert.throws(()=>planner(w,change("import fs from 'node:fs'")))
  assert.throws(()=>planner(w,change("void import('node:fs')")))
  assert.throws(()=>planner(w,change('profiles.pop()')))
  assert.throws(()=>planner(w,change("Function('return this')()")))
  assert.throws(()=>planner(w,{...s,'library/orphan.mjs':'export const extra=1'}))
})
test('Consent, role pins, three moves and scope remain distinct when automated assignment improves support',t=>{
  const work=workspace(t),src=mock(),{ids}=planner(work,src)
  const trio=[ids[1],ids[2],ids[0]]
  assert.throws(()=>first({},trio,'auto',false,true))
  const plans=planner(work,src,trio),group=one(plans.map(q=>measure(q,{error:'process'},'renderer')))
  validate(group,1)
  const {original,auto,lockPlay}=group.totals
  assert.equal(original.flags.supported.no,1)
  assert.equal(auto.flags.supported.yes,1)
  for(const k of ['changedPlay','changedArt','changedFeel'])assert.equal(auto.flags[k].yes,1)
  assert.equal(auto.flags.core.yes,1);assert.equal(auto.flags.originalCore.no,1)
  assert.equal(lockPlay.flags.originalPart.yes,1)
  assert.equal(auto.flags.strict.unknown,1)
  assert.equal(auto.flags.longWin.unknown,1)
  assert.equal(auto.flags.technicalError.yes,1)
  assert.equal(group.differences.original_auto.table.supported.gain,1)
  const tamper={...src,[entries[1]]:src[entries[1]].replace('!pinned[0]||a[0]===0','true')}
  const [o,a,l]=planner(work,tamper,trio)
  assert.ok(o&&a&&l===null)
})
test('Incremental aggregate reproduces original W batch math and removes transient identifiers',t=>{
  const work=workspace(t),src=mock(),{ids}=planner(work,src)
  const rows=planner(work,src,ids.slice(0,3)).map(q=>measure(q,{error:'process'},'renderer'))
  const rest=modes.map(k=>absent(k,'timeout'))
  const expected=summarize(Object.fromEntries(modes.map((k,i)=>[k,[rows[i].row,{...rest[i].row,link:2}]])),2)
  const x=add(one(rows),one(rest))
  validate(x,2)
  function match(a,b){for(const [k,v] of Object.entries(b))typeof v==='number'?assert.equal(a[k],v):match(a[k],v)}
  match(x,expected)
  const body=JSON.stringify(x)
  assert.doesNotMatch(body,/made-up|fabricated|engine|config|title|trio|link"|token|seed|index|sequence|ordinal|grade|mask/i)
})
test('Single active writer, hard crash burns a full three-way dispatch and resumes only the suffix',async t=>{
  const work=workspace(t),pkg=small(work)
  const release=acquire(work)
  try{assert.throws(()=>acquire(work))}finally{release()}
  const p=spawnSync(process.execPath,['--no-warnings',join(here,'crash.mjs'),basename(work)],{
    cwd:here,windowsHide:true,encoding:'utf8',timeout:30000})
  assert.equal(p.status,79)
  assert.ok(!existsSync(join(work,'aggregate.json')))
  const wrong={...pkg,binding:{...pkg.binding,extra:'different pin'}}
  await assert.rejects(conduct(wrong,'resume',{}))
  await assert.rejects(conduct(pkg,'assess',{}))
  await assert.rejects(conduct(pkg,'report',{}))
  const chain=commitment(sha('Y/synthetic-only/v1'),pkg.ids,3,sha(canon(pkg.binding)))
  let tail=sha('Y/synthetic-only/v1'),c=chain.prefix,expected
  for(let i=0;i<3;i++)({tail,chain:c,trio:expected}=advance(tail,pkg.ids,c))
  let sent=0
  const out=await conduct(pkg,'resume',{dispatch:(_,s,trio)=>{
    assert.deepEqual(trio,expected);sent++;return syntheticSilence()
  }})
  assert.equal(sent,1)
  for(const k of modes){
    assert.equal(out.result.totals[k].stages.interrupted,1)
    assert.equal(out.result.totals[k].stages['invalid-answer'],2)
    assert.equal(out.result.totals[k].flags.jointProgress.unknown,3)
  }
  await assert.rejects(conduct(pkg,'resume',{}))
  await assert.rejects(conduct(pkg,'assess',{}))
  assert.deepEqual(await conduct(pkg,'report',{}),out)
  assert.doesNotMatch(regular(join(work,'aggregate.json')).toString(),/mock-|protectedKey|"tail"|"trio"/)
})
test('Failure after last reservation cannot repeat a single mode or a full group',async t=>{
  const pkg=small(workspace(t))
  let count=0
  await assert.rejects(conduct(pkg,'assess',{dispatch:()=>{
    if(++count===3)throw Error('power off')
    return syntheticSilence()
  }}))
  assert.equal(count,3)
  const out=await conduct(pkg,'resume',{dispatch:()=>assert.fail('already sent')})
  assert.equal(out.result.totals.original.stages.interrupted,1)
  assert.equal(out.result.groups,3)
})
test('Authenticated checkpoint damage blocks recovery and does not produce an aggregate',async t=>{
  const pkg=small(workspace(t))
  await assert.rejects(conduct(pkg,'assess',{dispatch:()=>{throw Error('interrupt')}}))
  const db=new DatabaseSync(join(pkg.work,'progress.db'))
  db.exec('UPDATE checkpoint SET body=zeroblob(length(body))');db.close()
  let n=0
  await assert.rejects(conduct(pkg,'resume',{dispatch:()=>{n++}}))
  assert.equal(n,0)
  assert.ok(!existsSync(join(pkg.work,'aggregate.json')))
})
test('Blocked, error, unobserved and interruption are never merged into a positive case',()=>{
  const a=interrupted(),b=syntheticSilence()
  const mixed=add(a,b)
  validate(mixed,2)
  for(const k of modes){
    for(const f of ['strict','legacy','progress','longGain','longWin','supported','changedArt','changedFeel']){
      assert.deepEqual(mixed.totals[k].flags[f],{yes:0,no:0,unknown:2})
    }
  }
})
test('A blocked first answer keeps the entry gap and never contributes to either visual column',()=>{
  const ids=['alpha','beta','gamma']
  const api={plan:()=>{
    const selections=[null,...['world','feel'].map(key=>({key,mode:'rule',source:'public',cues:['sample'],
      rule:'rule',proof:{decision:'pass'}}))]
    return {ids,rows:ids.map(id=>({id,available:selections.map(s=>s?[s]:[])})),selections,status:'blocked',config:null}
  }}
  const answer=first(api,ids,'original',false,true)
  const m=measure(answer,null)
  assert.equal(m.row.scope,'none')
  assert.equal(m.stage,'blocked')
  assert.equal(m.row.flags.ready,false)
  assert.equal(m.row.flags.confirmation,false)
  assert.equal(m.row.missing,1)
  assert.equal(m.row.flags.strict,null)
  assert.equal(m.row.flags.legacy,null)
  assert.equal(m.row.flags.jointProgress,false)
  assert.equal(m.row.extra.longWin,null)
})
test('Transport outage is counted and pauses before the next reservation, without a retry',async t=>{
  const pkg=small(workspace(t))
  let sent=0
  const down=one(modes.map(k=>absent(k,'no-response')))
  assert.equal(outage(down),true)
  assert.equal(outage(syntheticSilence()),false)
  await assert.rejects(conduct(pkg,'assess',{dispatch:()=>{sent++;return down}}),/transport-stop/)
  assert.equal(sent,1)
  const report=await conduct(pkg,'resume',{dispatch:()=>{sent++;return syntheticSilence()}})
  assert.equal(sent,3)
  assert.equal(report.result.totals.auto.stages['no-response'],1)
  assert.equal(report.result.totals.auto.stages.interrupted,0)
})
test('A crash after closing the last group can only republish from the authenticated aggregate',async t=>{
  const pkg=small(workspace(t))
  let full=0,sent=0
  const pending=join(pkg.work,'aggregate.json.pending')
  pkg.check=flag=>{
    if(flag&&++full===2){
      writeFileSync(pending,'{"torn":',{flag:'wx'})
      throw Error('crash during publishing')
    }
  }
  const demo={dispatch:()=>{sent++;return syntheticSilence()}}
  await assert.rejects(conduct(pkg,'assess',demo),/crash during publishing/)
  assert.ok(existsSync(pending)&&!existsSync(join(pkg.work,'aggregate.json')))
  await assert.rejects(conduct(pkg,'resume',demo))
  const recovered=await conduct(pkg,'report',demo)
  assert.equal(recovered.result.groups,3);assert.equal(sent,3)
  assert.ok(!existsSync(pending))
  const old=join(pkg.work,'aggregate.json')
  writeFileSync(old,'different')
  await assert.rejects(conduct(pkg,'report',demo))
  assert.equal(regular(old).toString(),'different')
  assert.equal(sent,3)
})
test('Final local method and host receipt match the released synthetic evidence, with separate win and vision columns',()=>{
  const p=regular(join(here,'pins-89087a6c743735ef.json'))
  const r=regular(join(here,'rehearsal-f5e0b53d167c36e7.json'))
  assert.equal(sha(p),'89087a6c743735efa1054ec29ab352e604b00cfd8dc952b0a64ab6d37b54f78e')
  assert.equal(sha(r),'f5e0b53d167c36e77762f0fa9957a0dd712b86019561fe3d3c02733aa2d65e1d')
  const pins=JSON.parse(p),a=JSON.parse(r)
  assert.deepEqual(receipt(),pins)
  assert.equal(pins.methodDigest,a.binding.methodDigest)
  assert.equal(pins.hostDigest,a.binding.hostDigest)
  assert.equal(a.format,'Y-public-rehearsal-1')
  assert.equal(a.binding.pool.count,9)
  assert.equal(a.binding.seed,271)
  assert.equal(a.human,'unknown')
  validate(a,3)
  for(const k of modes){
    const f=a.totals[k].flags
    assert.equal(f.trial.yes,3);assert.equal(f.longWin.yes,3)
    assert.equal(f.progress.no,3);assert.equal(f.legacy.no,3);assert.equal(f.strict.yes,3)
    assert.equal(f.technicalError.yes,0)
  }
  assert.equal(a.totals.auto.flags.changedPlay.yes,2)
  assert.equal(a.totals.auto.flags.originalCore.yes,1)
})
