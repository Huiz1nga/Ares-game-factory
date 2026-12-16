// 读已录证据，不用主线当前摘要覆盖历史记录。重验时把播放器独立更新与游戏结果漂移分开。
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {read,url,digest,prepare,sha,code} from './core.mjs'
import {example} from './batch.mjs'
import {expand,play,decode,bits} from './select.mjs'
import {isolated} from './browser.mjs'
import {film} from './film.mjs'
import {takeOver} from '../takeover.mjs'
import {readRecipe} from '../../forge/all.mjs'
const json=name=>JSON.parse(read(url(name+'.json')))
const manifest=json('example/manifest'),inputs=json('demo'),timelines=json('example/timeline')
const lib=JSON.parse(read(url('example/library.js')).trim().replace(/^const library=/,'').replace(/;$/,''))
assert.deepEqual(lib.items,manifest.items)
assert.equal(read(url('template.html')),read(url('example/index.html')))
assert.equal(read(url('viewer.js')),read(url('example/viewer.js')))
const reports=[],counterexamples=[]
const negative=json('negative')
async function reject(name,task,why){
  try{await prepare(task)}catch(e){
    assert.match(e.message,why)
    counterexamples.push({name,reason:e.message.split('\n')[0]})
    return
  }
  assert.fail(name+' 未被拒绝')
}
await reject('有方向操作，只有光标移动',negative,/得分变化/)
await reject('不足四秒',{...negative,runs:[[2,8],[0,30]]},/连续四秒/)
await reject('空按键',{...negative,runs:[[0,320]]},/没有实际按键/)
await reject('未知输入位',{...negative,runs:[[32,300]]},/无效按键/)
await reject('已变动的导出配方',{...negative,recipe:{...negative.recipe,applied:{}}},/配方已漂移/)
assert.equal(manifest.items.length,3)
assert.equal(new Set(manifest.items.map(r=>r.config.engine)).size,3)
const deep=process.argv.includes('--film')
async function run(browser){
  for(const [i,row] of manifest.items.entries()){
    const {id,cut,config,recipe,media,timeline}=row
    const r=await prepare(inputs[i])
    assert.deepEqual(r.data.cut,cut)
    assert.deepEqual([r.data.recipe,r.data.config,r.data.timeline,r.data.caption],[recipe,config,timeline,row.caption])
    assert.deepEqual(timeline,timelines[id])
    assert.deepEqual(expand(json('example/inputs')[i].runs),r.keys)
    assert.deepEqual(readRecipe(JSON.parse(read(join(example,row.recipeFile)))).config,config)
    const {runtimeSha256,...prior}=row.evidence
    const {runtimeSha256:runtimeNow,...current}=r.data.evidence
    assert.deepEqual(prior,current)
    assert.equal(lib.components[row.scene],code(r.source))
    const player=Buffer.from(lib.components[row.player].split(',')[1],'base64')
    assert.equal(digest(player.toString()),row.player)
    assert.equal(sha(player),runtimeSha256)
    for(const key of ['video','poster']){
      assert.equal(sha(readFileSync(join(example,media[key]))),media[key+'Sha256'])
    }
    assert.ok(cut.frames>=120&&cut.frames<=240)
    const origin={id,config,recipe,ids:recipe.ids}
    for(const [frame,t] of cut.frameTicks.entries()){
      const at=takeOver(r.create,origin,{[id]:timeline},(frame+.5)/30)
      assert.equal(at.tick,t)
      assert.deepEqual(at.scene.snapshot(),r.states[t])
      const m=r.keys[t]??0
      at.scene.step(1/60,decode(m))
      if(t+1<r.states.length)assert.deepEqual(at.scene.snapshot(),r.states[t+1])
      else assert.notDeepEqual(at.scene.snapshot(),r.states[t])
    }
    const start=cut.handoff
    const altKeys=r.keys.slice(0,start).concat(expand(cut.alternate.runs))
    const bit=1<<bits.indexOf(cut.action)
    for(let k=0;k<altKeys.length;k++)assert.equal(altKeys[k],k>=cut.from-1&&k<cut.through?r.keys[k]&~bit:r.keys[k])
    const alt=play(r.create,altKeys)
    assert.deepEqual(alt[start],r.states[start])
    assert.equal(alt.length-1,cut.alternate.tick)
    assert.deepEqual([alt.at(-1).score,alt.at(-1).status],[cut.alternate.score,cut.alternate.status])
    assert.ok(alt.at(-1).status==='lost'||alt.at(-1).score<cut.endScore)
    const hero=media.options[0]
    assert.equal(cut.frameTicks[hero.frame],hero.tick)
    if(browser)assert.deepEqual(await film(browser,r,example,id,true),media)
    const report={id,frames:cut.frames,handoff:start,hero:hero.tick,firstInput:cut.from,
      main:cut.endScore,other:cut.alternate.score,status:cut.alternate.status,alternateTraceHash:digest(alt.map(digest)),
      seekAndStep:cut.frames,media:media.checked}
    reports.push(report)
    console.log(id,cut.frames,'帧接手再走一步',cut.action,cut.endScore,'/',cut.alternate.score,
      runtimeSha256===runtimeNow?'播放器一致':'工作台播放器已另行更新，所录游戏和输入复演一致')
  }
}
if(deep)await isolated(run)
else await run(null)
const result={schema:manifest.schema,manifestHash:digest(manifest),reports,counterexamples}
if(process.argv.includes('--record')){
  assert.ok(deep,'记录验收时需要 --film')
  writeFileSync(url('checks.json'),JSON.stringify(result,null,2)+'\n')
}else assert.deepEqual(result,json('checks'))
console.log('PASS',reports.length,'种玩法',counterexamples.length,'个拒绝用例',deep?'全量视频解码、重新绘制核对完成':'已核验成片摘要')
