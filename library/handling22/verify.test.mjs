import test from 'node:test'
import assert from 'node:assert/strict'
import {records} from '../live-catalog.mjs'
import {extract} from './recognize.mjs'
import {build,locations,verify} from './build.mjs'
import {bind,parse,pages} from './source.mjs'
import {handlingWitness} from './witness.mjs'
import {candidates,fitsHandling} from './index.mjs'
import {trial} from './trial.mjs'
import {replay} from './replay.mjs'

const pool=records.flatMap(r=>candidates(r).map(v=>({r,v})))
const a='You can dash in either direction at high speed. You must trigger the ability by moving your control stick in your direction and then tapping the button.'
const b='You should parry just before the hit lands.'
const auto='No matter when you tap a button, it will fall on the beat.'
const no=[
  'Respond quickly. Press any button to skip the intro.', 'High speed, fast reactions, precise controls.',
  'There is a counter and a clock on the screen.', 'Make your move before the end of your turn.',
  'Try to parry after the hit lands.','Try to dodge as fast as you can.','Parrying can look great.',
  'Press a button to aim. Your ally decides when to move.','The camera will move in either direction at high speed.',
  'Turn the stick to choose a direction.','Tap a button and then move the stick.',
  'Double tap the dodge command.','The tutorial teaches which button to press.','Movement feels very responsive.',
  'The NPCs should parry just before the hit lands.', 'Try to parry just before the hit lands?',
  'Instead of moving, you should parry just before the hit lands.',
  'In this cutscene you should parry just before the hit lands.',
  'In the trailer you should parry just before the hit lands.',
  'In the previous game you should parry just before the hit lands.',
  'Imagine how you should parry just before the hit lands.',
  'There is a plan for you to try to parry just before the hit lands.',
  'The boss will try to parry just before the hit lands.',
  'This advice is incorrect. '+b, 'This feature is unavailable. '+b,
  b+' This was removed.', 'They say “'+b+'”',
  'You can deflect prior to the attack connecting automatically.',
  'You can counter right before the hit connects for you.',
  'You should not parry just before the hit lands.',
  a.replace('then','without'),a.replace('then tapping','then releasing'),a.replace('high speed','a fixed rate'),
  a.replace('You can','Enemies can'),a.replace('You can','The NPC can'),a.replace('You must','They must'),
  a.replace('trigger','disable'),a.replace('direction and','direction or'),a.replace('. You must','.\nYou must'),
  a.replace('control stick','camera'),a.replace('then tapping','refrain from tapping'),
  a+' This is disabled.',a+' '+b
]
test('内部动作句及否定、主体、旧版、错误时序和节拍自动对齐反例',()=>{
  for(const [s,k] of [[a,'burst'],[b,'intercept'],['Try to counter just before the blow connects.','intercept'],
    [auto,'autosync'],[b+' '+auto,'autosync']]){
    const [v]=extract(s)
    assert.equal(v?.kind,k,s)
    for(const [at,w]of v.terms)assert.equal(s.slice(at,at+w.length),w)
  }
  for(const s of no)assert.deepEqual(extract(s),[],s)
  console.log('自造反例数',no.length)
})
test('官方网页归属及同版本，缺少署名、匹配平台、年份或唯一身份要弃权',()=>{
  const doc={url:pages[0],title:'Demo Run',platform:'Switch',date:'2024-03-18',topic:true}
  const example={en:'Demo Run',year:2024,platforms:['Switch'],url:'https://example.invalid/'}
  assert.equal(bind(doc,[example]),example)
  for(const change of [{title:'Demo Run II'},{date:'2023-04-30'},{url:doc.url+'?redirect'},{topic:false},
    {title:'Demo Run Remastered'},{platform:'Xbox'},{title:'Demo Run: Demo'},{title:'Demo Run legacy pack'}]){
    assert.equal(bind({...doc,...change},[example]),null)
  }
  assert.equal(bind(doc,[example,{...example}]),null)
  assert.throws(()=>parse('<p>'+b+'</p>',pages[1]))
  assert.throws(()=>parse('<p>'+b+'</p>','https://example.invalid/'))
  const mock='<title>Demo Run for the Nintendo Switch | news</title><span class="header-date">March 18, 2024</span><p>'+a+'</p>'
  assert.equal(parse(mock,pages[0]).kind,'burst')
  assert.throws(()=>parse(mock.replace(a,'<script>'+a+'</script>'),pages[0]))
  assert.throws(()=>parse(mock.replace(a,'Only a trailer.'),pages[0]))
})
test('全库重建，文档变动须先隔离，再由总控复核',()=>{
  const x=build()
  verify(x)
  assert.equal(pool.length,x.stats.candidates)
  assert.deepEqual(x.stats.omitted,['autosync'])
  const docs=locations()
  for(const key of Object.keys(docs[0])){
    const changed=structuredClone(docs)
    delete changed[0][key]
    assert.throws(()=>build(changed))
  }
  assert.throws(()=>build(docs.toReversed()))
})
test('仅 C 位，定位、内容、实词、档案和来源全部绑定，不接受复制到别款',()=>{
  assert.equal(pool.length,2)
  for(const {r,v} of pool){
    assert.deepEqual(candidates(Object.freeze({...r})),[v])
    for(const k of ['proof','rank','priority','decision','score','engine','pattern','world'])assert.ok(!Object.hasOwn(v,k))
    for(const slot of [-1,0,1,3,'2',undefined])assert.deepEqual(handlingWitness(r,slot,v),[])
    const raw=handlingWitness(r,2,v)
    assert.deepEqual(raw,v.witness.words)
    assert.ok(!fitsHandling(v,{engine:'pulse',pattern:'pulse'}))
    assert.ok(!fitsHandling(v,{engine:'duel',pattern:'pulse',composition:true}))
    assert.deepEqual(handlingWitness(r,2,{...v,mode:'rule',key:'snap.steady'}),raw)
    assert.deepEqual(handlingWitness(r,2,{...v,mode:'dossier'}),[])
    for(const x of records)if(x!==r)assert.deepEqual(handlingWitness(x,2,v),[])
    const other=pool.find(x=>x.r!==r).v
    for(const key of ['source','witness','store','cues','limit','rule','reason']){
      assert.deepEqual(handlingWitness(r,2,{...v,[key]:other[key]}),[])
    }
    for(const k of ['id','en','title','year','platforms','url','steamId','play','genre','summary','aliases','stores','art']){
      const changed={...r,[k]:Array.isArray(r[k])?[...r[k],'x']:String(r[k])+'x'}
      assert.deepEqual(candidates(changed),[],k)
    }
    const variants=[{engine:'jump'},{world:'ink'},{tempo:'quick'},{feel:'flow'},{rank:1},{key:'x'},{grade:'proven'}]
    for(const extra of variants)assert.deepEqual(handlingWitness(r,2,{...v,...extra}),[])
    function alter(obj,path=[]){
      for(const k of Object.keys(obj)){
        if(typeof obj[k]==='object'&&obj[k]!==null)alter(obj[k],[...path,k])
        for(const remove of [true,false]){
          const broken=structuredClone(v)
          const access=path.reduce((x,key)=>x[key],broken)
          if(remove)delete access[k]
          else access[k]=String(access[k])+'x'
          assert.deepEqual(handlingWitness(r,2,broken),[],[...path,k].join('.'))
        }
      }
    }
    alter(v)
    raw[0]='bad'
    assert.deepEqual(candidates(r),[v])
  }
})
test('当前宿主只注册来源和候选，旧菜单及宿主代码保持独立',async()=>{
  const {stats,proposed}=await trial()
  assert.equal(stats.offTarget,0)
  assert.equal(stats.lost,0)
  assert.equal(stats.isolatedGain,2)
  for(const row of proposed){
    assert.ok(row.match&&row.priorGap&&row.ab)
    assert.equal(row.isolated.decision,'pass')
    assert.equal(row.raw.decision,'confirm')
  }
})
test('不是换名字，方向顺序、失误、同效和相反结果都要能复现',()=>{
  const {stats}=replay()
  assert.equal(stats.setups,24)
  assert.equal(stats.dashChangedFromFlow,stats.setups)
  assert.equal(stats.beforePickupEqual,stats.setups)
  assert.equal(stats.afterPickupDifferent,stats.setups)
  assert.ok(stats.steadyOnly>0&&stats.quickOnly>0&&stats.both>0)
  assert.equal(stats.tooEarly,stats.setups)
})
