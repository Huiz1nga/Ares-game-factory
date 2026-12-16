import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {loadAtlas} from '../../../production/pipeline/atlas.mjs'
import {verifyEdition} from '../../../production/pipeline/edition.mjs'
import {chooseGame} from '../../../production/choice.mjs'
import {makePlan,resolve} from '../../model.mjs'
import * as api from '../index.mjs'

const {offerPartial}=api
const atlas=await loadAtlas()
const file=path=>readFile(new URL('../../../'+path,import.meta.url),'utf8')
const check=doc=>verifyEdition(doc,atlas)
const {partial,...sample}=JSON.parse(await file('production/pipeline/examples/edition-partial.json'))
const room=sample.picks.at(-1)
const accepted={...sample,partial}
const keep=sample.picks.slice(0,3)
const pick=(gameId,momentId,priority='prefer')=>({gameId,momentId,priority})
const pair=({gameId,momentId})=>({gameId,momentId})
const request=(text,picks)=>({text,picks})

function brief({text,picks},edit={}){
  const references=picks.map(p=>{
    const {game:g,moment:m}=resolve(atlas.games,p)
    return {...p,title:g.title,year:g.year,source:g.url,aspect:m.kind,label:m.label,
      mapping:m.tag==='unsupported'?null:m.tag,scope:m.tag==='unsupported'?'design-only':'prototype-option'}
  })
  const {engine,params,applied,gaps,questions,conflicts}=makePlan({text,picks},atlas.games,atlas.compile)
  return {format:sample.format,intent:text,picks,references,sourceCount:new Set(picks.map(p=>p.gameId)).size,
    prototype:{engine,params:{...params,...edit},applied,gaps,questions,conflicts}}
}
async function positive(doc,skipped=[room]){
  const before=structuredClone(doc)
  const offer=offerPartial(doc)
  assert.deepEqual(offer,{accepted:true,omitted:skipped.map(pair)})
  assert.deepEqual(doc,before)
  await assert.rejects(check(doc))
  const result=await check({...doc,partial:offer})
  assert.equal(result.scope,'partial')
  assert.equal(result.humanEvidence,false)
  assert.deepEqual(result.partial,offer)
  assert.deepEqual(result.config.params,doc.prototype.params)
  return result
}
async function negative(doc,skipped=[room]){
  assert.equal(offerPartial(doc),null)
  await assert.rejects(check({...doc,partial:{accepted:true,omitted:skipped.map(pair)}}))
}

test('只返回新建候选，不写回、继承或自动确认。已声明范围和异常输入都没有新提议',async()=>{
  assert.deepEqual(Object.keys(api),['offerPartial'])
  const first=await positive(sample)
  const edit=await positive(brief(request(sample.intent,sample.picks),{target:3}))
  assert.notEqual(first.standalone.sha256,edit.standalone.sha256)
  const offer=offerPartial(sample)
  offer.omitted[0].gameId='changed'
  assert.deepEqual(offerPartial(sample),partial)
  for(const bad of [null,undefined,true,0,[],{},'{}',accepted,{...sample,partial:null},
    {...sample,format:'zaochang/deck-brief/1'},{...sample,format:'zaochang/intent-only/1'},
    {...sample,synthetic:'true'},{...sample,note:'用'.repeat(90000)}]){
    assert.equal(offerPartial(bad),null)
  }
})

test('第六次复审完整三款、两版均通过旧核验且不提示简化',async()=>{
  for(const [n,target] of [[1,5],[2,3]]){
    const doc=JSON.parse(await file('docs/pm/tools/random-06-v'+n+'.json'))
    assert.equal(offerPartial(doc),null)
    const report=await check(doc)
    assert.equal(Object.hasOwn(report,'partial'),false)
    assert.equal(report.config.params.target,target)
    assert.equal(report.config.engine,'route')
  }
})

test('塔兰之战的可用方格保留，只能提议省略想要的阵营切换，不能用缺口代替玩法',async()=>{
  const action=pick('lore-tallarn','lore-tallarn-idea-grid','must')
  const design=pick('lore-tallarn','lore-tallarn-play-1xms9gu')
  const palette=pick('F1','F1-neon','must')
  const feel=pick('A1','A1-forgiving','must')
  const all=[action,design,palette,feel]
  const result=await positive(brief(request('',all)),[design])
  assert.equal(result.config.engine,'grid')
  assert.equal(result.config.params.palette,'neon')
  assert.equal(result.config.params.forgiving,true)
  await negative(brief(request('',all.slice(1))),[design])
  for(const priority of ['must','exclude']){
    const locked={...design,priority}
    await negative(brief(request('',[action,locked,room])),[locked,room])
  }
})

test('多项按原顺序，三类玩法、连胜保护与显式航道分支和 CLI 结果一致',async()=>{
  const art=pick(room.gameId,'lore-warhammer-quest-art-qhyq9q')
  const chain=pick('BAL','BAL-guard','must')
  for(const text of ['走方格。','选航线，控制速度。','按订单配货。']){
    const draft=request(text,[art,chain,room])
    const result=await positive(brief(draft),[art,room])
    assert.equal(result.config.chain,true)
    await negative(brief(draft,{forgiving:false}),[art,room])
  }
  const original=request('我想选航道，控制速度。也想组牌，选路线，送3单。',[room])
  const doc={...brief(chooseGame(original,'route').input),original,choice:'route'}
  assert.equal((await positive(doc)).choice,'route')
  await negative({...doc,choice:null})
  await negative({...doc,original:{...original,text:original.text+'还要联机。'}})
  await negative({...doc,original:{...original,picks:[]}})
  await negative({...doc,intent:'选航线。'})
})

test('参考、来源、完整说明、改版限制或结构有变，浏览器和流水线均拒绝',async()=>{
  for(const change of [
    d=>d.sourceCount=1,d=>d.references.pop(),d=>d.picks.reverse(),d=>d.extra=true,
    d=>d.references[3].label='另一个效果',d=>d.references[3].mapping='grid',
    d=>d.references[1].scope='design-only',d=>d.references[1].year=0,
    d=>delete d.references[3].scope,d=>delete d.references[2].source,
    d=>d.picks[3].priority='must',d=>d.picks[3].extra=true,
    d=>d.prototype.engine='garden',d=>d.prototype.applied=[],d=>d.prototype.gaps=[],
    d=>delete d.prototype.conflicts,d=>delete d.prototype.questions,
    d=>d.prototype.params.palette='ink',d=>d.prototype.params.target=7,
    d=>d.prototype.params.target=6,d=>d.prototype.params.forgiving='true',
    d=>d.prototype.params.chain=true,d=>d.intent+='必须水墨。',
    d=>{d.references.push(d.references[3]);d.picks.push(room)}
  ]){
    const doc=structuredClone(sample)
    change(doc)
    await negative(doc)
  }
})

test('重新编译过的文字缺口、未识别余句、联机标签、硬冲突和越界编辑不能简化',async()=>{
  const extra='收集五颗晶石再解锁隐藏房间。'
  const residual=brief(request(extra,sample.picks))
  assert.deepEqual(residual.prototype.gaps,sample.prototype.gaps)
  await negative(residual)
  for(const text of ['希望多人联机。','必须水墨。','想要 3D。','目标4个。','允许重试，希望有天气系统。',
    '多给我三次重试。','驾驶小船走方格。','必须两个人一起玩。','目标 5 个，想探索房间。']){
    await negative(brief(request(text,sample.picks)))
  }
  await negative(brief(request('走方格，必须目标3个。',[room]),{target:5}))
  for(const tag of [pick('A5','A5-play-aqqq0b'),pick('east-mahjong-soul','east-mahjong-soul-play-16q09k0')]){
    await negative(brief(request('走方格。',[tag])),[tag])
  }
  const other=pick('A2','A2-unsupported','exclude')
  await negative(brief(request(sample.intent,[...keep,room,other])))
})

test('不能直接引入 Node 入口，浏览器的文本检查与当前流水线规则保持同步',async()=>{
  const local=(await file('studio/scope/policy.mjs')).replaceAll('\r\n','\n')
  const pipeline=async stem=>(await file('production/pipeline/'+stem+'.mjs')).replaceAll('\r\n','\n')
  const strict=await pipeline('decision')
  const section=strict.slice(strict.indexOf('const absentObject='),strict.indexOf('export function checkRuntime')).trim()
  assert.ok(section.includes('function residuals')&&local.includes(section),'请对照 decision.mjs 的文字余项检查')
  for(const [stem,key] of [['input','reference'],['input','contact'],['edition','multiplayer']]){
    const line=(await pipeline(stem)).split('\n').find(s=>s.startsWith('const '+key+'='))
    assert.ok(line&&local.includes(line),'请同步 '+stem+'.mjs 的 '+key)
  }
})
