// No real subject reader invocation. All packet and private tests use freshly invented bytes.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {command} from './run.mjs'
import {publicMetadata} from './metadata.mjs'
import {binding,synthetic,unpack} from './packet.mjs'
import {compare} from './identity.mjs'
import {digest,root} from '../bridge/plan.mjs'
import {jsonHash} from '../draw.mjs'
import {match,snapshot,checkSources} from './expect.mjs'
import {collect,exclusive,loadMaterial} from './session.mjs'
import {engine} from './adapter.mjs'
import {publicCounts} from './flow.mjs'
const scope={expected:digest('pretend-host'),protocols:digest('pretend-registration')}
const fake=synthetic()

test('默认入口仅诊断，不接受缺失或附带额外参数的评估指令',()=>{
  assert.equal(command([]).mode,'prepare')
  assert.equal(command(['prepare']).mode,'prepare')
  for(const bad of [['assess'],['assess','now'],['assess','0'.repeat(64),'--retry'],['--force'],['prepare','--read']])
    assert.throws(()=>command(bad))
})
test('只许可逐个公开文件时即可验证两份登记，私有卷宗和保留题不在读取名单',()=>{
  const a='checks/phase5c/audit/',c=a+'custody/'
  const allowed=['registration.json','actions/registration.json','claim.json','commitment.json','protocol.json',
    'baseline.mjs','pinned.mjs','draw.mjs','signals.mjs','rubric.mjs','receipts.mjs','seal.mjs','audit.test.mjs',
    '.gitignore','bridge/plan.mjs',...['contracts','events','probe','drivers','visual','reduce','check','actions.test','register']
      .map(k=>'actions/'+k+'.mjs'),'custody/metadata.mjs','custody/packet.mjs']
  const args=allowed.map(k=>'--allow-fs-read='+fileURLToPath(new URL(a+k,root)))
  const r=spawnSync(process.execPath,['--permission','--no-warnings',...args,'--input-type=module','-e',
    "import {publicMetadata} from './"+c+"metadata.mjs';console.log(publicMetadata().prior.size)"],
    {cwd:fileURLToPath(root),env:{},windowsHide:true,timeout:20000,encoding:'utf8'})
  assert.equal(r.status,0)
  assert.equal(r.stdout.trim(),'1000')
  assert.equal(publicMetadata().meta.slots,3000)
})
test('在取得模拟密文前拒绝变动的两份延迟校验文件',()=>{
  const data={'pool.json':Buffer.from(JSON.stringify(fake.pool)),'historical.json':Buffer.from('[]\r\n'.trim())}
  for(const changed of Object.keys(data)){
    let cipher=false
    assert.throws(()=>loadMaterial(fake.meta,name=>{
      if(name==='cipher')cipher=true
      return name===changed?Buffer.from('null'):data[name]
    }),/registration mismatch/)
    assert.equal(cipher,false)
  }
})
test('拒绝篡改封包、错配人口顺序和第二次领取',()=>{
  const blob=Buffer.from(fake.blob);blob[0]^=1
  assert.throws(()=>unpack({...fake,blob},scope),/ciphertext/)
  assert.throws(()=>unpack({...fake,pool:{...fake.pool,ids:fake.pool.ids.toReversed()}},scope),/pool/)
  assert.throws(()=>binding(fake.meta,{...fake.claim,attempt:2},fake.pub))
  assert.throws(()=>unpack({...fake,pub:{...fake.pub,drawCommitment:'0'.repeat(64)}},scope),/seal mismatch/)
})
test('模拟卷的 1000 行逐项验序，换位、错号、错授权拒绝，关卷后销毁临时密钥',()=>{
  const t=unpack(fake,scope)
  try{
    assert.equal(new Set(t.commitments).size,1000)
    for(let n=1;n<=1000;n++)assert(t.verifyRow(n,t.read(n),t.commitments[n-1],t.grant))
    assert.throws(()=>t.read(0));assert.throws(()=>t.read(1001))
    assert.equal(t.verifyRow(1,t.read(1).reverse(),t.commitments[0],t.grant),false)
    assert.equal(t.verifyRow(1,t.read(1),t.commitments[1],t.grant),false)
    assert.equal(t.verifyRow(1,t.read(1),t.commitments[0],{...t.grant,expected:digest(null)}),false)
  }finally{t.close()}
  assert(t.key.every(x=>x===0));assert.throws(()=>t.read(1))
})
test('保管人批准摘要错误时不触发任何模拟读取、环境执行或写入',async()=>{
  let touched=false
  const fail=()=>{touched=true;throw Error('unexpected I/O')}
  const doc={protocols:scope.protocols}
  await assert.rejects(collect({approval:digest([]),mode:'simulation',current:{metadata:fake,expectation:digest(doc),doc},
    check:fail,load:fail,verifyEnvironment:fail}),/release binding/)
  assert(!touched)
})
test('同一本机领取会话互斥，结束后自动释放',async()=>{
  const k=digest(['mock',process.pid])
  await exclusive(k,async check=>{
    await assert.rejects(exclusive(k,()=>{}),/mutex/)
    check()
  })
  await exclusive(k,async check=>check())
})
test('公开身份差异不会用新增项目补回',()=>{
  const a=[['x','X',null,1],['y','Y',null,2],['z','Z',null,3]]
  const b=[a[0],['y','Y',null,1],['j','J',null,3]]
  const meta={size:3,idHash:jsonHash(a.map(k=>k[0])),identityHash:jsonHash(a)}
  const {counts,bad}=compare(a,b,meta)
  assert.deepEqual(counts,{registered:3,presentAndSame:1,missing:1,changed:1,additional:1})
  assert.deepEqual([...bad],['y','z'])
})
test('E 的两个输出适配器逐字节一致，公开清单可复现且拒绝依赖漂移',async()=>{
  const h=await engine()
  for(const f of ['ledger.mjs','paint.mjs'])assert(readFileSync(new URL(f,import.meta.url))
    .equals(readFileSync(new URL('../commons/'+f,import.meta.url))))
  const c=await snapshot()
  match(c.doc,c,c.expectation)
  assert.equal(c.doc.inventory.key,h.inventory().key)
  assert.throws(()=>match({...c.doc,concurrency:2},c,c.expectation))
  assert.throws(()=>checkSources({allowed:{'checks/phase5c/audit/custody/packet.mjs':'x'}}))
  assert.equal(c.doc.sources.allowed,Object.keys(c.doc.inventory.doc.allowed).length)
})
test('只取有限聚合整数，排除生产文案和明细',()=>{
  const common={triggered:0,observed:0,matched:0,pairedWorld:0,causalAndArt:0,overCap:0}
  const raw={all:1000,slots:3000,A:{movement:0},B:{replay:0},supplementary:{common,untestedArt:1000},
    tentative:0,sourceReviewPending:1000,private:'do-not-report',flags:{'do-not-report':1}}
  assert(!JSON.stringify(publicCounts(raw)).includes('do-not-report'))
  common.observed='do-not-report'
  assert.throws(()=>publicCounts(raw))
})
