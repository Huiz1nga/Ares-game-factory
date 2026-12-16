import {test} from 'node:test'
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {verifySources,sha} from '../handling20/corpus.mjs'
import {build,verify,locate} from './build.mjs'
import {extract,select} from './extract.mjs'
import {positive,negative} from './fixtures.mjs'
import {spec} from './contract.mjs'
import {candidates,supportsScene,witnessFor,comparisonFor} from './index.mjs'
import {comparisonRuns} from './compare.mjs'
import {replay} from './replay.mjs'
import {baseline} from './baseline.mjs'
const locale=t=>/\p{Script=Han}/u.test(t)?'schinese':'english'
const src=text=>({text,locale:locale(text),nameCheck:'same'})

test('按拍、按键声、状态回应和躲过后再操作，原词与每个锚点逐个回查',()=>{
  assert.equal(positive.length,22)
  for(const [type,text] of positive){
    const h=extract(text,locale(text)).find(k=>k.type===type)
    assert.ok(h,text)
    const info=locate({text},h)
    assert.equal(info.fragment,sha(text.slice(h.at,h.at+h.size)))
  }
})
test('否定、非玩家、宣传、同义异事、无法确定动作和时间关系应弃权',()=>{
  assert.equal(negative.length,72)
  for(const t of negative)assert.deepEqual(extract(t,locale(t)),[],t)
  assert.deepEqual(extract('数到第五拍按下按钮。','en'),[])
  assert.deepEqual(extract(null,'schinese'),[])
})
test('中英重复不叠票，单语否定和两个不同意图不拼接，弱名称不能提供正证据',()=>{
  const en=src('Press the button on the first beat.')
  const cn=src('数到第一拍时按下按钮。')
  assert.equal(select([en,cn]).chosen.source.locale,'schinese')
  assert.equal(select([cn,{...en,text:'Never '+en.text}]).chosen,undefined)
  assert.equal(select([cn,src('Time your blocks and counters.')]).conflict,true)
  assert.equal(select([{...en,nameCheck:'paired'}]).chosen,undefined)
  const a='按键音反馈，音符带有专属音效。',b='提供偏差提示和演奏统计。'
  assert.equal(select([src(a+b)]).chosen.hit.type,'meter')
  for(const middle of ['\n','另一款游戏中，','如果未来版本更新，','视频里','不支持的功能：']){
    assert.ok(!extract(a+middle+b,'schinese').some(x=>x.type==='meter'))
  }
  assert.notEqual(select([src(a),src(b)]).chosen?.hit.type,'meter')
  assert.equal(select([src('在第六拍按下按钮。'),src('在第六拍按下按钮这一功能已取消。')]).chosen,undefined)
})
test('应用号、名称、URL、哈希及偏移，正文错配后不能绑定',()=>{
  const r={steamId:17,title:'演示',en:'Sample',aliases:[],url:'https://store.steampowered.com/app/17/'}
  const e={lang:'english',id:17,name:'Sample',summary:'🎹. Press the button on the third beat.',description:'Test'}
  const sign=x=>({...x,digest:sha([x.name,x.summary,x.description].join('\n'))})
  const valid=sign(e)
  for(const fault of [{id:1},{lang:'schinese'},{digest:'0'.repeat(64)},{description:'?'},sign({...e,name:'Sample sequel'})]){
    assert.deepEqual(verifySources(r,{...valid,...fault},null),[])
  }
  assert.deepEqual(verifySources({...r,url:'https://store.steampowered.com/app/9/'},valid,null),[])
  const [s]=verifySources(r,valid,null),[x]=extract(s.text,s.locale)
  assert.equal(x.at,'🎹. '.length)
  for(const change of [{at:0},{size:1},{parts:[{...x.parts[0],words:x.words.toReversed()}]},{words:['wrong']}]){
    assert.throws(()=>locate(s,{...x,...change}))
  }
})
test('扫完整目录验证槽位、语言、网址、证据和使用范围，不污染只读的原始条目',()=>{
  const result=build()
  verify(result)
  const valid=new Map(result.samples.filter(x=>x.retain).map(x=>[x.r.id,x]))
  assert.ok(valid.size&&valid.size===result.stats.proposed)
  for(const r of records){
    const values=candidates(r)
    if(!valid.has(r.id)){assert.deepEqual(values,[]);continue}
    const {summary,type}=valid.get(r.id)
    assert.equal(values.length,1)
    const [v]=values,{engine}=spec(type),cfg={engine,pattern:'pulse'}
    assert.deepEqual(v.witness.words,summary.parts.flatMap(x=>x.words))
    assert.equal(v.store.appid,r.steamId)
    assert.equal(v.source,summary.url)
    assert.equal(v.store.digest,summary.digest)
    assert.deepEqual(v.store.evidence,[{at:summary.at,size:summary.size,code:v.rule}])
    for(const k of ['proof','mode','engine','pattern','decision'])assert.ok(!(k in v))
    assert.ok(comparisonFor(r,cfg).needsConfirmation)
    assert.deepEqual(witnessFor(r,2,v,cfg),v.witness.words)
    for(const k of [0,1,3,null])assert.deepEqual(witnessFor(r,k,v,cfg),[])
    for(const b of [null,{engine:'story',pattern:'pulse'},{...cfg,challenge:'guest'},{...cfg,composition:true},{...cfg,pattern:'other'}]){
      assert.equal(supportsScene(v,b),false)
      assert.deepEqual(candidates(r,b),[])
      assert.deepEqual(witnessFor(r,2,v,b),[])
      assert.equal(comparisonFor(r,b),null)
    }
    for(const field of ['steamId','id','en','aliases','genre','summary','title','play','url']){
      const altered={...r,[field]:Array.isArray(r[field])?[...r[field],'?']:r[field]+'?'}
      assert.deepEqual(candidates(altered),[])
    }
    const ev=v.store.evidence[0]
    for(const change of [{source:'fake'},{rule:'x'},{mode:'dossier'},{tempo:'quick'},{confidence:'other'},
      {limit:'?'},{engine:'duel'},{witness:{...v.witness,parts:[]}}, {witness:{...v.witness,words:[]}},
      ...[{locale:'other'},{lang:'other'},{appid:1},{digest:'invalid'},...[{at:ev.at+1},{size:1},{code:'x'}].map(c=>({evidence:[{...ev,...c}]}))].map(s=>({store:{...v.store,...s}}))
    ])assert.deepEqual(witnessFor(r,2,{...v,...change},cfg),[])
    v.witness.parts[0].words.pop()
    assert.deepEqual(witnessFor(r,2,v,cfg),[])
    assert.deepEqual(candidates(r)[0].witness.words,summary.parts.flatMap(p=>p.words))
  }
})
test('实际按键、反馈调度、无差别和反向结果，与现有单局及重置一致',()=>{
  const cfg={engine:'pulse',pattern:'pulse',seed:1,world:'ink',difficulty:'easy',target:3}
  for(const bad of [{tempo:'strike'},{challenge:true},{engine:'other'},{pattern:'sweep'},{composition:true},{seed:0}]){
    assert.equal(comparisonRuns(()=>assert.fail(),{...cfg,...bad}),null)
  }
  const {totals}=replay()
  assert.equal(totals.pairs,378)
  assert.equal(totals.judgementSoundPairs,108)
  assert.ok(totals.same>0&&totals.different>0)
})

test('用壳时钟复跑旧候选，节奏换名不能算新增，静止变速需独立确认',()=>{
  const snap={feel:'snap',tempo:'steady'},flow={feel:'flow',tempo:'steady'}
  const music=baseline({engine:'pulse',pattern:'pulse'},[{...snap,tempo:'quick'},{...snap,tempo:'strike'}],snap)
  assert.equal(music.same,music.windows)
  assert.equal(music.changed,0)
  const action=baseline({engine:'duel',pattern:'sweep'},[{...flow,tempo:'watch'}],flow)
  assert.ok(action.changed>0)
})
