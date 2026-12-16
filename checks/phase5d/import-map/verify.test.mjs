import test from 'node:test'
import assert from 'node:assert/strict'
import {prepare,selection,sample,hash} from './fixtures.mjs'
import {createImportMap} from './index.mjs'
const ctx=await prepare()
const {old,active,removed}=ctx
const stringify=x=>JSON.stringify(x,null,2)
const read=x=>new File([x],'archive.json',{type:'application/json'})
const modify=(obj,fn)=>{const v=structuredClone(obj);fn(v);return v}
const demo=await sample(ctx,selection(ctx,removed[0]))
const {pack,file,receipt}=demo
function run(overrides={}){
  return createImportMap({old,active,receipts:[receipt],...overrides})
}
// Even deliberately re-register malformed bytes, so the internal guards are exercised independently.
async function reviewed(text,overrides={}){
  const receipts=[{source:old.graph,digest:hash(text)}]
  return run({receipts,...overrides})(read(text))
}
async function refuse(p,code){
  const r=await p
  assert.equal(r.status,'rejected')
  if(code)assert.equal(r.code,code)
  assert.ok(!('output' in r))
}
test('旧菜单全量反查，不枚举特定作品',()=>{
  assert.ok(removed.length>0)
  assert.equal(ctx.drift.length,0)
  for(const loss of removed){
    assert.equal(loss.slot,0)
    const entry=active.api.byId.get(loss.id)
    assert.equal(active.api.offer(entry,0,loss.key),null)
    assert.ok(entry.available[0].some(x=>x.engine===loss.engine))
  }
})
test('完整旧下载转换为自定副本，只改一个键，HTML 逐字节一致',async()=>{
  for(const loss of removed){
    const {file,pack,receipt}=await sample(ctx,selection(ctx,loss))
    assert.throws(()=>active.api.readRecipe(pack.recipe))
    const r=await run({receipts:[receipt]})(file)
    assert.equal(r.status,'review')
    const copy=JSON.parse(r.output),k='~'+loss.key.slice(1)
    assert.deepEqual(copy,modify(pack.recipe,v=>v.options.picks[0]=k))
    const current=active.api.readRecipe(copy)
    assert.equal(current.selections[0].rule,'author-design')
    assert.equal(current.coverage,'custom')
    assert.deepEqual(current.config,pack.recipe.applied)
    assert.equal((await active.assemble(copy)).html,pack.html)
    assert.equal(await file.text(),stringify(pack.recipe))
    assert.equal(hash(r.output),r.trace.nextDigest)
    assert.equal(hash(pack.html),r.trace.htmlDigest)
    assert.notEqual(hash(r.output),receipt.digest)
    await refuse(reviewed(r.output),'answer-shape')
  }
})
test('换画面和手感，低高种子与目标仍逐字段保持',async()=>{
  const stable=(r,i)=>r.available[i][0]?.key===active.api.byId.get(r.id).available[i][0]?.key
  for(const loss of removed){
    const art=old.api.profiles.find(r=>r.id!==loss.id&&stable(r,1)&&r.available[1][0]?.grade&&r.available[1][0].look)
    const touch=old.api.profiles.find(r=>r.id!==loss.id&&r!==art&&stable(r,2)&&r.available[2][0]?.tempo)
    for(const options of [{seed:1,target:3,difficulty:'easy'},{seed:9999,target:7,difficulty:'hard'}]){
      const request=selection(ctx,loss,options,[loss.id,art.id,touch.id])
      const ex=await sample(ctx,request)
      assert.ok(ex.pack.recipe.applied.grade&&ex.pack.recipe.applied.look&&ex.pack.recipe.applied.tempo)
      const copy=await run({receipts:[ex.receipt]})(ex.file)
      assert.equal(copy.status,'review')
      assert.deepEqual(JSON.parse(copy.output).applied,ex.pack.recipe.applied)
    }
  }
})
test('仅接受事先独立登记的精确原始文件指纹',async()=>{
  await refuse(run({receipts:[]})(file),'unregistered')
  await refuse(run({receipts:[{...receipt,source:active.graph}]})(file),'unregistered')
  await refuse(run({receipts:[{...receipt,digest:pack.recipe.sha256}]})(file),'unregistered')
  await refuse(run()(read(stringify(pack.recipe)+' ')),'unregistered')
  await refuse(run()(new Blob([await file.text()])),'file')
  await refuse(run()(read('a'.repeat(12001))),'file')
  // The HTML alone does not bind the author answer.
  const data=modify(pack.recipe,r=>r.options.picks[0]='~'+r.options.picks[0].slice(1))
  assert.equal((await active.assemble(data)).recipe.sha256,pack.recipe.sha256)
  await refuse(run()(read(stringify(data))),'unregistered')
})
test('拒绝重复字段、非规范文本、额外数据及简式配方',async()=>{
  const text=await file.text()
  await refuse(reviewed(text.replace('{','{"version":1,')),'canonical')
  await refuse(reviewed(text+'\n'),'canonical')
  await refuse(reviewed('\ufeff'+text),'parse')
  await refuse(reviewed(text.replace('{','{"__proto__":{},')),'shape')
  await refuse(reviewed(stringify(demo.request)),'shape')
  await refuse(reviewed(new Uint8Array([0xff])),'decode')
  for(const edit of [r=>r.other=true,r=>r.options.created=1,r=>r.applied.command='extra',
    r=>r.options.picks.push(null),r=>r.title+=' ',r=>r.ids[2]=r.ids[1],r=>r.version='1',
    r=>r.options.seed='42',r=>r.options.target=6,r=>r.options.challenge='decision',
    r=>r.options.difficulty='extreme',r=>r.applied.seed++,r=>r.applied.grade=[],r=>r.applied.tempo='unknown',
    r=>r.sha256='0'.repeat(64),r=>r.options.picks[1]='?missing',r=>r.ids[0]='unknown']){
    await refuse(reviewed(stringify(modify(pack.recipe,edit))))
  }
})
test('非旧菜单的任意回答、当前仍合法或多处失效一律不转',async()=>{
  for(const key of ['?','??x.sweep','~x.switch','?nonesuch.switch','?nonesuch.pulse','?x.sweep\n',null])
    await refuse(reviewed(stringify(modify(pack.recipe,x=>x.options.picks[0]=key))))
  const otherEngine=old.api.available.find(e=>e!==removed[0].engine)
  const wrong=modify(pack.recipe,v=>{v.options.picks[0]='?'+otherEngine+'.switch';v.applied.engine=otherEngine;v.applied.pattern='switch'})
  await refuse(reviewed(stringify(wrong)),'not-in-old-menu')
  const native={...active,api:old.api}
  await refuse(run({active:native})(file),'already-addressable')
  await refuse(reviewed(stringify(modify(pack.recipe,x=>x.options.picks[2]='?madeup'))),'other-slot')
})
test('三项参考逐个核对，当前手动键存在不能替代可选引擎族',async()=>{
  for(const id of pack.recipe.ids){
    const records=new Map(active.records)
    records.set(id,{...records.get(id),title:'changed'})
    await refuse(run({active:{...active,records}})(file),'record')
  }
  const item=removed[0]
  const byId=new Map(active.api.byId)
  const row=byId.get(item.id)
  const restricted={...row,available:[row.available[0].filter(o=>o.engine!==item.engine),...row.available.slice(1)]}
  byId.set(item.id,restricted)
  assert.ok(active.api.offer(restricted,0,'~'+item.key.slice(1)))
  await refuse(run({active:{...active,api:{...active.api,byId}}})(file),'family-absent')
})
test('新配置、离线产物和旧身份摘要均须对齐',async()=>{
  const api={...active.api,readRecipe(v){
    const p=active.api.readRecipe(v)
    return {...p,config:{...p.config,seed:p.config.seed+1}}
  }}
  await refuse(run({active:{...active,api}})(file),'new-config')
  for(const side of ['old','active']){
    const compiler=ctx[side]
    const alter={...compiler,assemble:async r=>{const p=await compiler.assemble(r);return {...p,html:p.html+' '}}}
    await refuse(run({[side]:alter})(file),side==='old'?'old-export':'new-export')
  }
})

