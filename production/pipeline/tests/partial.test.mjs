// 合成复审题。省略只能由显式声明触发，所有新反例都按当前目录重新编译。
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {mkdtemp,readFile,readdir,rmdir,unlink} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {makePlan,resolve} from '../../../studio/model.mjs'
import {chooseGame} from '../../choice.mjs'
import {loadAtlas} from '../atlas.mjs'
import {verifyEdition} from '../edition.mjs'
import {sha} from '../input.mjs'

const atlas=await loadAtlas()
const tool=fileURLToPath(new URL('../harness.mjs',import.meta.url))
const fixture=fileURLToPath(new URL('../examples/edition-partial.json',import.meta.url))
const sample=JSON.parse(await readFile(fixture,'utf8'))
const room=sample.picks.at(-1)
const art={...room,momentId:'lore-warhammer-quest-art-qhyq9q'}
const supported=sample.picks.slice(0,3)
const pair=({gameId,momentId})=>({gameId,momentId})
const check=doc=>verifyEdition(doc,atlas)
const cli=(args,doc)=>spawnSync(process.execPath,[tool,...args],{
  input:doc?JSON.stringify(doc):undefined,encoding:'utf8',windowsHide:true
})

function brief(text,picks,missing=[room]){
  const references=picks.map(p=>{
    const {game:g,moment:m}=resolve(atlas.games,p)
    const design=m.tag==='unsupported'
    return {...p,title:g.title,year:g.year,source:g.url,label:m.label,aspect:m.kind,
      mapping:design?null:m.tag,scope:design?'design-only':'prototype-option'}
  })
  const {engine,params,applied,conflicts,questions,gaps}=makePlan({text,picks},atlas.games,atlas.compile)
  return {format:sample.format,intent:text,sourceCount:new Set(picks.map(p=>p.gameId)).size,picks,references,
    prototype:{engine,params,applied,conflicts,questions,gaps},
    ...(missing.length?{partial:{accepted:true,omitted:missing.map(pair)}}:{})}
}

test('确认省略探索房间后，首版和改版与对应浏览器玩法一致，保留全部原始信息',async()=>{
  const doc=structuredClone(sample)
  const copy=structuredClone(doc)
  const selected=await check(doc)
  assert.deepEqual(doc,copy)
  assert.equal(selected.scope,'partial')
  assert.deepEqual(selected.partial,doc.partial)
  assert.equal(selected.source,'synthetic')
  assert.equal(selected.humanEvidence,false)
  assert.match(selected.notice,/部分试玩.*未实现.*探索房间/)
  assert.doesNotMatch(JSON.stringify(selected),/"(?:intent|picks|references|prototype|text|applied|gaps|html)":/)
  assert.ok(!JSON.stringify(selected).includes(doc.intent))
  assert.deepEqual(selected.config,{engine:'grid',params:doc.prototype.params})
  const full=brief(doc.intent,supported,[])
  const original=await check(full)
  assert.equal(Object.hasOwn(original,'partial'),false)
  assert.deepEqual(selected.standalone,original.standalone)
  assert.equal(selected.sha256,original.sha256)
  delete doc.synthetic
  doc.prototype.params.target=full.prototype.params.target=3
  const edited=await check(doc)
  assert.equal(edited.source,'unverified')
  assert.equal(edited.initialParams.target,5)
  assert.equal(edited.proof.win.final.score,3)
  assert.notEqual(edited.standalone.sha256,original.standalone.sha256)
  assert.deepEqual(edited.standalone,(await check(full)).standalone)
})

test('多项省略保留选取顺序，三种标准玩法、连胜保护和航线二选一仍用实际参数',async()=>{
  const chain={gameId:'BAL',momentId:'BAL-guard',priority:'must'}
  for(const [engine,text] of [['route','选航线，控制速度。'],['garden','按订单配货。'],['grid','走方格。']]){
    const doc=brief(text,[art,chain,room],[art,room])
    const out=await check(doc)
    assert.equal(out.config.engine,engine)
    assert.equal(out.config.chain,true)
    assert.deepEqual(out.partial.omitted,[pair(art),pair(room)])
    assert.equal(out.proof.shield.final.shield,0)
    doc.partial.omitted.reverse()
    await assert.rejects(check(doc),/省略清单/)
    doc.partial.omitted.pop()
    await assert.rejects(check(doc),/省略清单/)
    doc.partial.omitted=[pair(room),pair(room)]
    await assert.rejects(check(doc),/省略清单/)
  }
  const original={text:'我想选航道，控制速度。也想组牌，选路线，送3单。',picks:[room]}
  const selected=chooseGame(original,'route')
  const doc={...brief(selected.input.text,original.picks),original,choice:'route'}
  assert.equal((await check(doc)).choice,'route')
  doc.original.text+='必须和朋友联机。'
  await assert.rejects(check(doc))
})

test('不接受默认省略、假确认、错项、缺字段、伪说明和绕过锁定的参数',async()=>{
  for(const change of [
    d=>delete d.partial, d=>d.partial=null, d=>d.partial.accepted=false, d=>d.partial.accepted=1,
    d=>delete d.partial.accepted, d=>d.partial.omitted=[], d=>d.partial.omitted=null,
    d=>d.partial.omitted=[pair(d.picks[0])], d=>d.partial.omitted[0].priority='prefer',
    d=>d.partial.omitted[0].gameId='F1', d=>d.partial.extra=true,
    d=>d.picks.pop(), d=>d.references.pop(), d=>d.references[3].label='另一个动作',
    d=>d.references[3].mapping='grid', d=>d.references[3].scope='prototype-option',
    d=>delete d.references[3].scope,d=>delete d.references[0].year,d=>delete d.references[3].source,
    d=>d.references[2].priority='prefer',d=>d.references[1].scope='design-only',
    d=>d.prototype.gaps=[],d=>d.prototype.gaps[0]='其他',d=>d.prototype.applied=[],
    d=>delete d.prototype.questions,d=>delete d.prototype.conflicts,d=>delete d.prototype.gaps,
    d=>d.prototype.engine='garden',d=>d.prototype.params.target=7,d=>d.prototype.params.palette='ink',
    d=>d.prototype.params.target=6,d=>d.prototype.chain=true,d=>d.intent+='必须联机。'
  ]){
    const doc=structuredClone(sample)
    change(doc)
    await assert.rejects(check(doc),Error,String(change))
  }
  const strict=brief(sample.intent,supported,[])
  await assert.rejects(check({...strict,partial:sample.partial}))
  await assert.rejects(check({...strict,partial:{accepted:true,omitted:[]}}))
  await assert.rejects(check({...sample,format:'zaochang/deck-brief/1'}))
})

test('即使重算了说明也不接受文字缺口、硬要求、排除项、冲突、联机或缺失核心玩法',async()=>{
  for(const text of ['希望联机。','必须和朋友联机。','必须水墨。','想要 3D。','允许重试，解锁隐藏房间。','希望能盖房。']){
    await assert.rejects(check(brief(sample.intent+text,sample.picks)),Error,text)
  }
  const residual=brief('收集五颗晶石再解锁隐藏房间。',sample.picks)
  assert.deepEqual(residual.prototype.gaps,sample.prototype.gaps)
  await assert.rejects(check(residual),/完整编译/)
  for(const priority of ['must','exclude']){
    const hard={...art,priority}
    await assert.rejects(check(brief(sample.intent,[...sample.picks,hard],[room,hard])))
    await assert.rejects(check(brief(sample.intent,[...sample.picks,hard],[room])))
  }
  for(const [gameId,momentId] of [['A5','A5-play-aqqq0b'],['east-mahjong-soul','east-mahjong-soul-play-16q09k0']]){
    const online={gameId,momentId,priority:'prefer'}
    await assert.rejects(check(brief('走方格。',[online],[online])),/联机/)
  }
  await assert.rejects(check(brief('目标 5 个。',[room])))
  const locked=brief('走方格，必须目标3个。',[room])
  locked.prototype.params.target=5
  await assert.rejects(check(locked),/限制/)
})

test('edition 与 build 使用相同的部分范围，输出逐字节复核，拒绝时不创建文件',async t=>{
  const dir=await mkdtemp(fileURLToPath(new URL('./partial-',import.meta.url)))
  t.after(async()=>{
    for(const entry of await readdir(dir))await unlink(join(dir,entry))
    await rmdir(dir)
  })
  const path=join(dir,'部分试玩.html')
  const args=['build','-','--atlas','--out',path]
  const {partial,...unconfirmed}=sample
  for(const bad of [unconfirmed,{...sample,partial:{...partial,omitted:[pair(supported[0])]}},
    brief('走方格，必须多人联机。',[room])]){
    const result=cli(args,bad)
    assert.notEqual(result.status,0)
    assert.equal(result.stdout,'')
    assert.ok(JSON.parse(result.stderr).error)
    assert.ok(!result.stderr.includes(bad.intent))
    assert.deepEqual(await readdir(dir),[])
  }
  const verify=cli(['edition',fixture,'--atlas'])
  assert.equal(verify.status,0,verify.stderr)
  const checked=JSON.parse(verify.stdout)
  const result=cli(args,sample)
  assert.equal(result.status,0,result.stderr)
  const made=JSON.parse(result.stdout)
  const bytes=await readFile(path)
  assert.equal(made.operation,'build')
  assert.equal(made.scope,'partial')
  assert.deepEqual(made.partial,sample.partial)
  assert.deepEqual(made,{...checked,operation:'build',output:{verified:true,bytes:bytes.length,sha256:sha(bytes)}})
  assert.deepEqual(checked.standalone,{bytes:bytes.length,sha256:sha(bytes)})
  for(const value of [sample.intent,room.momentId,'探索房间',sample.references[0].title])assert.ok(!bytes.includes(value))
  assert.notEqual(cli(args,sample).status,0)
  assert.deepEqual(await readFile(path),bytes)
  console.log('部分试玩 · '+bytes.length+' 字节 · '+sha(bytes))
  if(process.env.ZC_OFFLINE_BUILD!=='1')return
  process.env.TMP=process.env.TEMP=dir
  const {chromium}=createRequire(import.meta.url)(process.env.PW||'playwright')
  const browser=await chromium.launch({headless:true,channel:'msedge'})
  try{
    const page=await browser.newPage({offline:true,isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
    page.setDefaultTimeout(6000)
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('外部请求')})
    await page.goto(pathToFileURL(path).href)
    await page.tap('[data-zc-action=up]')
    await page.tap('[data-zc-action=up]')
    const score=page.locator('.zcp-score')
    await score.filter({hasText:/1\s*\/\s*5/}).waitFor()
    await page.locator('[data-zc-action=reset]').first().tap()
    await score.filter({hasText:/0\s*\/\s*5/}).waitFor()
    assert.deepEqual(errors,[])
    console.log('断网 Edge '+browser.version()+' · 模拟触屏 390 × 844 · 0 → 1 → 0')
  }finally{await browser.close()}
})
