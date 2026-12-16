import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {readFile,unlink,rmdir,lstat,mkdir,writeFile} from 'node:fs/promises'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {archive,verify,runDirectory,makeName} from '../archive.mjs'
import {serve} from '../server.mjs'

const here=dirname(fileURLToPath(import.meta.url))
const tool=join(here,'../harness.mjs')
const popular=join(here,'../examples/popular.json')
const cli=(...args)=>JSON.parse(execFileSync(process.execPath,[tool,...args],{encoding:'utf8',windowsHide:true}))
const invoke=(args,input)=>spawnSync(process.execPath,[tool,...args],{input,encoding:'utf8',windowsHide:true})
const testInput={text:'选航线，目标3个',synthetic:true}

// 仅处理本次测试新建的随机临时目录。禁止递归清理用户的封存版本。
function temporary(t) {
  const name=makeName(),dir=runDirectory(name)
  t.after(async()=>{
    if(!(await lstat(dir).catch(()=>null))?.isDirectory()) return
    for(const file of ['input.json','report.json','manifest.json']) {
      await unlink(join(dir,file)).catch(e=>{if(e.code!=='ENOENT')throw e})
    }
    await rmdir(dir)
  })
  return name
}

test('真实 CLI 单条标准输入、凭据校验及同名拒绝写入',async t=>{
  const name=temporary(t)
  const run=invoke(['run','-','--name',name],JSON.stringify(testInput))
  assert.equal(run.status,0,run.stderr)
  const record=JSON.parse(run.stdout)
  assert.equal(record.counts.ready,1)
  const before=cli('verify',name,'--seal',record.seal)
  const second=invoke(['run',popular,'--name',name])
  assert.notEqual(second.status,0)
  assert.match(second.stderr,/已存在/)
  const after=cli('verify',name,'--seal',record.seal)
  assert.deepEqual(after,before)
  assert.equal(after.items[0].v1,record.items[0].v1)
  assert.equal(after.items[0].restored,true)
  await assert.rejects(verify(name,'0'.repeat(64)),/凭据/)
  assert.deepEqual(JSON.parse(await readFile(join(runDirectory(name),'input.json'))),testInput)
})

test('非法输入和路径均不封存，不允许用命令行参数加载模块',async t=>{
  const name=temporary(t)
  for(const bad of ['..','foo/abc','A:/tmp','aux','x.json','','_hidden',' .','COM1']) {
    assert.throws(()=>runDirectory(bad))
  }
  const rejected=invoke(['run','-','--name',name],'[{"text":"配货"},{"text":"走格子","module":"foo"}]')
  assert.notEqual(rejected.status,0)
  assert.notEqual(invoke(['run',popular,'--adapter','evil']).status,0)
  await assert.rejects(lstat(runDirectory(name)),{code:'ENOENT'})
})

test('同时封存同名版本只能有一条成功，拒绝拼接的报告',async t=>{
  const name=temporary(t)
  const attempts=await Promise.allSettled([archive(testInput,name),archive({...testInput,text:'接单'},name)])
  assert.equal(attempts.filter(r=>r.status==='fulfilled').length,1)
  const {manifest}=await verify(name)
  const bogus=temporary(t)
  const dir=runDirectory(bogus)
  await mkdir(dir)
  for(const [file,value] of Object.entries({'manifest.json':{...manifest,name:bogus},'input.json':testInput,'report.json':{}})) {
    await writeFile(join(dir,file),JSON.stringify(value)+'\n',{flag:'wx'})
  }
  await assert.rejects(verify(bogus),/摘要/)
})

test('批量交付只暴露通过的配置与固定的本地运行时文件',async t=>{
  const name=temporary(t)
  const out=cli('run',popular,'--name',name)
  assert.deepEqual(out.counts,{ready:3,needs_input:2,unsupported:5})
  const site=await serve(name,out.seal)
  t.after(site.close)
  assert.match(site.url,/^http:\/\/127\.0\.0\.1:\d+\/$/)
  const response=await fetch(site.url+'versions.json')
  const data=await response.json()
  assert.equal(data.length,6)
  assert.deepEqual(data.map(x=>x.index),[1,1,2,2,3,3])
  for(const x of data) {
    assert.deepEqual(Object.keys(x),['index','synthetic','id','config'])
    assert.equal(x.synthetic,true)
    assert.ok(['v1','v2'].includes(x.id))
  }
  for(const path of ['','viewer.mjs','index.mjs','rules.mjs','preview.css']) {
    const file=await fetch(site.url+path)
    assert.equal(file.status,200)
    assert.match(file.headers.get('content-security-policy'),/script-src 'self'/)
    await file.text()
  }
  for(const path of ['input.json','report.json','manifest.json','private/'+name+'/input.json','versions.json?x=1','%2e%2e%2finput.json','tests/browser.mjs','harness.mjs']) {
    assert.equal((await fetch(site.url+path)).status,404)
  }
  assert.equal((await fetch(site.url,{method:'POST'})).status,404)
})

test('空白需求和不支持的功能不会启动试玩服务',async t=>{
  const name=temporary(t)
  await archive([{text:'',synthetic:true},{text:'选航线，必须联机',synthetic:true}],name)
  await assert.rejects(serve(name),/没有可试玩/)
})
test('受信任的扩展入口贯穿封存、复核、试玩，换回默认入口不能冒充同一份报告',async t=>{
  const {compileWithCatalog}=await import('../../../fusion/core.mjs')
  const games=[{id:'demo',title:'合成切片',moments:[{id:'picked',label:'采果交单',tag:'garden'}]}]
  const adapter={id:'test-catalog-v1',games,compile:input=>compileWithCatalog(input,games)}
  const input={synthetic:true,picks:[{gameId:'demo',momentId:'picked',priority:'must'}]}
  const name=temporary(t)
  const {seal}=await archive(input,name,adapter)
  const checked=await verify(name,seal,adapter)
  assert.equal(checked.report.items[0].base.config.engine,'garden')
  await assert.rejects(verify(name,seal),/不一致/)
  const site=await serve(name,seal,adapter)
  t.after(site.close)
  const configs=await (await fetch(site.url+'versions.json')).json()
  assert.equal(configs.length,2)
  assert.equal(configs[0].config.engine,'garden')
})
