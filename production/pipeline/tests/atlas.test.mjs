import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {adapt,loadAtlas,searchRows} from '../atlas.mjs'
import {standard} from '../decision.mjs'
import {verify} from '../archive.mjs'
import {build} from '../pipeline.mjs'
const tool=fileURLToPath(new URL('../harness.mjs',import.meta.url))
const present=existsSync(new URL('../../../library/explore.mjs',import.meta.url))
const run=args=>spawnSync(process.execPath,[tool,...args],{encoding:'utf8',windowsHide:true})
const oldSeal='ecfb6f655f94578cb5c53e4d0b4bb5643d25921630dd948bbadf65a1fd0db309'

test('未选择扩展时，原封存按保留的摘要通过复核',async()=>{
  const original=await verify('sample-initial',oldSeal)
  assert.equal(original.report.adapter,'lab-reference-v1')
  assert.equal(original.manifest.versions[0].restored,original.manifest.versions[0].v1)
})

test('扩展缺少原编号、接口或有歧义编号时拒绝接入',()=>{
  const stub={...standard,search:()=>[]}
  assert.throws(()=>adapt(standard))
  assert.throws(()=>adapt({...stub,games:standard.games.slice(1)}))
  assert.throws(()=>adapt({...stub,games:[...standard.games,standard.games[0]]}))
  const adapter=adapt({...stub,search:()=>[standard.games[0]]})
  assert.equal(searchRows(adapter,'测试')[0].gameId,standard.games[0].id)
  assert.throws(()=>searchRows(adapter,''))
})

test('命令行不能重复指定扩展开关、传入路径或跨模式重放',()=>{
  const duplicate=run(['verify','sample-initial','--atlas','--atlas'])
  assert.notEqual(duplicate.status,0)
  assert.match(duplicate.stderr,/只能指定一次/)
  assert.notEqual(run(['verify','sample-initial','--atlas','other.mjs']).status,0)
  const cross=run(['--atlas','verify','sample-initial'])
  assert.notEqual(cross.status,0)
  assert.match(cross.stderr,present?/编译入口不一致/:/未切回原模式/)
})

test('可选百科入口可以检索新增时刻，工单不会退回原目录',{skip:!present},async()=>{
  const atlas=await loadAtlas()
  const old=new Set(standard.games.map(g=>g.id))
  const extra=atlas.games.find(g=>!old.has(g.id) && g.moments.some(m=>['route','garden','grid'].includes(m.tag)))
  assert.ok(extra)
  const found=searchRows(atlas,extra.title)
  assert.ok(found.some(x=>x.gameId===extra.id))
  const moment=extra.moments.find(m=>['route','garden','grid'].includes(m.tag))
  const input={text:'目标3个',synthetic:true,picks:[{gameId:extra.id,momentId:moment.id,priority:'must'}]}
  assert.equal(build(input).items[0].status,'needs_input')
  const row=build(input,atlas).items[0]
  assert.equal(row.status,'ready',JSON.stringify(row.reasons))
  assert.equal(row.base.config.engine,moment.tag)
  assert.equal(row.edit.restoredSha256,row.base.sha256)
  const oldData=JSON.parse(readFileSync(new URL('../examples/popular.json',import.meta.url)))
  const archived=build(oldData,atlas)
  assert.equal(archived.items.length,oldData.length)
  assert.ok(archived.items.every(r=>!r.failure))
})
