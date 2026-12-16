import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {records} from '../../live-catalog.mjs'
import {facts} from '../../semantics/facts.mjs'
import {pacingFor} from '../index.mjs'
import {encyclopedia} from '../chinese.mjs'
import {storeSpans} from '../english.mjs'
import {rules,nameKey} from '../rules.mjs'
import {table} from '../facts.mjs'
import {verify,item,build} from '../build.mjs'

const location=path=>new URL(path,import.meta.url)
const json=async path=>JSON.parse(await readFile(location(path),'utf8'))
const digest=text=>createHash('sha256').update(text).digest('hex')
const en=summary=>storeSpans({summary,description:''}).map(x=>x.code)
const zh=(summary,play=[])=>pacingFor({summary,play,url:'https://example.invalid'})
const hasCache=existsSync(location('../../../.local/semantics/'))
const config=hasCache?{}:{skip:'完整缓存未随离线成品分发，需在原工作机验版本'}

test('保留实际按法、何时响应、移动与时间权限的证据',()=>{
  const cases={
    button:'You can press the button twice to jump.',
    drag:'Hold the button to sprint.',
    force:'Press and hold the jump button to charge and release.',
    fine:'Hold shift to move slowly.',
    beat:'Tap on every beat.',
    moving:'Jump, slide and climb over walls.',
    series:'Chain actions together into a combo.',
    shift:'Switch between characters at any time.',
    moment:'Time your jumps carefully.',
    joint:'Control both characters simultaneously.',
    evade:'Dodge incoming obstacles.',
    guide:'Use the mouse to steer your boat.',
    read:'Watch the lure, wait for the bite.',
    deadline:'Race against the clock to deliver orders.',
    urgent:'You must react quickly to the warning.',
    halt:'Pause the game to plan your next move.',
    turn:'On your turn, choose one card.',
    spare:'Explore the garden at your own pace.',
    braking:'Brake before turning a corner.',
    inertia:'Use your momentum to jump over walls.'
  }
  assert.deepEqual(Object.keys(cases).sort(),Object.keys(rules).sort())
  for(const [code,s] of Object.entries(cases))assert.ok(en(s).includes(code),code)
  assert.deepEqual(en('Ctrlキーで低速移動'),['fine'])
  assert.deepEqual(en('Ctrlキーで低速移動はできない'),[])
  const meta={summary:'A valley. 🌿',description:'🪂 Hold the button to sprint.'}
  const [m]=storeSpans(meta)
  assert.equal((meta.summary+'\n'+meta.description).slice(m.at,m.at+m.size),'Hold the button to sprint')
})

test('英文否定、广告、系外操作、非玩家和相似词不能当作真实控制',()=>{
  for(const sentence of [
    'You cannot jump and slide.', 'You don’t have to press the button to jump.',
    'Never press the button to jump.', 'Instead of pressing the button, you cannot jump and slide.',
    'You used to jump and slide.', 'You will be able to jump and slide.',
    'If only you could jump and slide.', 'You can imagine how to jump and slide.',
    'Automatically jump and slide when you touch a rail.', 'Incoming attacks are auto-dodged.',
    'Enemies can jump and slide.', 'NPCs press the button to jump.',
    'The NPCs you encounter jump and slide.', 'You see an enemy jump and slide.',
    'Your pet will press the button to jump.', 'You can watch your enemies jump and slide.',
    'You can tell your dog to jump and slide.', 'You see the car jump and slide.',
    'The game makes you watch the enemy jump and slide.', 'You can help your companion jump and slide.',
    'When you play, your opponent will jump and slide.', 'NPCs on your turn, choose one card.',
    'Dash: A short sprint forward.', 'Roll the rock off the road.', 'Run a company.',
    'Build up momentum in your career.', 'Time to beat: 30 seconds.', 'Turn the lever.',
    'Turn-based music puzzle. Rapid action, a realistic physics simulation and exploration.',
    'Jump into the action. Dive into the story. Reflexes. A relaxing pace.',
    'Click here to watch the trailer: Jump and slide.', 'Gamepad support: Jump and slide.',
    'In the menu, press the button to jump to a setting.', 'Press the button to start the game.',
    'Follow our guide: you can press the button to jump.', 'In the expansion pack, you can pilot a boat.',
    'Enjoy the story at your own pace.', 'Play at your own pace.', 'Move fast and unlock rewards.'
  ])assert.deepEqual(en(sentence),[],sentence)
})

test('中文证据按控制方法做适配，没有时间要求时省去 tempo 字段',()=>{
  for(const [sentence,kind,feel,tempo] of [
    ['玩家按住方向键持续移动','drag','flow'],['玩家按住按钮蓄力再松开','force','flow'],
    ['按节奏衔接动作','beat','snap'],['依次按下按钮','series','snap'],
    ['入弯前刹车','braking','weight'],['利用惯性跳上高台','inertia','weight'],
    ['轮到自己行动','turn','flow'],['需要迅速反应','urgent','snap','quick'],
    ['用手柄控制方向','guide','flow'],['可以随时暂停并规划','halt','flow','think'],
    ['按自己的步调探索','spare','flow','relaxed'],['探索时不受时间限制','spare','flow','relaxed'],
    ['观察前方的路线，选择落点','read','flow'],['在有限时间内收集星星','deadline','snap']
  ]){
    const summary='🌸晴空。'+sentence+'。'
    const [v]=zh(summary)
    assert.equal(v?.rule,'pacing.zh.'+kind,sentence)
    assert.equal(v.feel,feel)
    assert.equal(v.tempo,tempo)
    assert.equal(Object.hasOwn(v,'tempo'),!!tempo)
    assert.equal(v.archive.field,'summary')
    assert.ok(sentence.includes(summary.slice(v.archive.at,v.archive.at+v.archive.size)))
  }
  assert.deepEqual(zh('', ['动作','按键移动'])[0].archive,{field:'play',code:'button',at:1,size:4})
  assert.equal(zh('玩家跳跃和冲刺',['触屏移动']).length,1)
})

test('百科拒绝标题、类型孤词、否定及主体错位，标签也不能越过否定',()=>{
  for(const text of [
    '敌人会按节奏衔接动作','敌人的行动是跳跃和冲刺','电脑自动决策，在入弯前刹车',
    '你要看着同伴在跳跃和冲刺','自动闪避飞弹','由NPC按住方向键持续移动','旁观玩家按节奏衔接动作',
    '取消了随时暂停功能','未来可能加入随时暂停功能','根本没有随时暂停','不能按住方向键持续移动',
    '你无需按节奏衔接动作','不支持按自己的步调探索','预览画面展示在入弯前刹车',
    '宣传片中按节奏衔接动作','动作、探索、经营、物理推演、解谜、即时、热血和沉浸式冒险'
  ])assert.deepEqual(zh(text),[],text)
  assert.deepEqual(zh('你无法按键移动',['按键移动']),[])
  assert.deepEqual(zh('', ['不能按键移动','按键移动']),[])
  for(const record of [null,{},'',{title:'需要迅速反应',genre:'动作',play:['动作','物理','探索','解谜','音乐','暂停']},
    {id:'anything',en:'Press the button to jump.',aliases:['即时含暂停']}]){
    assert.deepEqual(pacingFor(record),[])
  }
})

test('全库调用只读且可重复，每种手感有实际来源，坐标、摘要和返回值独立',async()=>{
  const seen=new Set()
  let proposed=0
  for(const record of records){
    const raw=JSON.stringify(record)
    const a=pacingFor(record)
    if(!a.length)continue
    const b=pacingFor(record)
    assert.equal(JSON.stringify(record),raw)
    assert.deepEqual(a,b)
    const keys=new Set()
    for(const v of a){
      proposed++
      seen.add(v.feel)
      assert.ok(['flow','snap','weight'].includes(v.feel))
      assert.equal(v.confidence,'strong')
      if(Object.hasOwn(v,'tempo'))assert.ok(['quick','think','relaxed'].includes(v.tempo))
      const key=v.feel+'.'+(v.tempo||'standard')
      assert.ok(!keys.has(key))
      keys.add(key)
      for(const value of [v.cues[0],v.limit,v.reason])assert.match(value,/[\u4e00-\u9fff]/)
      const [ns,language,code]=v.rule.split('.')
      assert.equal(ns,'pacing')
      assert.equal(rules[code][0],v.feel)
      assert.equal(rules[code][1],v.tempo||null)
      assert.match(v.source,/^https:\/\//)
      if(v.store){
        assert.equal(language,'en')
        assert.equal(v.origin,'商店介绍')
        const {appid,digest,evidence}=v.store
        assert.equal(appid,record.steamId)
        assert.equal(v.source,'https://store.steampowered.com/app/'+appid+'/')
        assert.match(digest,/^[0-9a-f]{64}$/)
        const [identity,hash,rows]=table.get(appid)
        assert.ok([record.en,record.title,...(record.aliases||[])].some(n=>nameKey(n)===identity))
        assert.equal(hash,digest)
        assert.equal(evidence.length,1)
        const {at,size}=evidence[0]
        assert.equal(evidence[0].code,code)
        assert.ok(rows.some(([c,start,width])=>c===code&&at===start&&size===width))
        evidence[0].at=-1
      }else{
        assert.equal(language,'zh')
        assert.equal(v.origin,'百科玩法')
        assert.equal(v.source,record.url)
        const {field,at,size}=v.archive
        assert.equal(v.archive.code,code)
        assert.ok(encyclopedia(record).some(h=>h.code===code&&h.at===at&&h.size===size&&h.field===field))
        assert.ok(at>=0&&size>0)
        const span=field==='summary'?record.summary.slice(at,at+size):record.play[at]
        assert.equal(span.length,size)
        v.archive.at=-1
      }
      v.cues.pop()
    }
    assert.deepEqual(pacingFor(record),b)
  }
  assert.equal(proposed,(await json('../review.json')).stats.proposals)
  assert.deepEqual([...seen].sort(),['flow','snap','weight'])
})

test('商品信息错配时不输出商店候选，改名不复制他人语义',()=>{
  for(const [steamId] of table){
    const record=records.find(r=>r.steamId===steamId)
    assert.ok(record)
    const minimal={steamId,title:record.title,en:record.en,aliases:record.aliases}
    assert.ok(pacingFor(minimal).some(x=>x.store))
    for(const invalid of [{...minimal,steamId:String(steamId)},{...minimal,steamId:0},
      {steamId,title:'无关商品',en:'invalid source for test',aliases:[]}])assert.deepEqual(pacingFor(invalid),[])
  }
})

test('缓存核验拒绝编号、名称、语言、正文及摘要篡改，包括重算摘要',config,async()=>{
  const r=records.find(x=>table.has(x.steamId)&&facts.has(x.steamId))
  const s=await item(r)
  assert.ok(verify(r,s))
  for(const mutation of [{id:s.id+1},{lang:'wrong'},{summary:s.summary+' '},{digest:'0'.repeat(64)}]){
    assert.equal(verify(r,{...s,...mutation}),false)
  }
  for(const mutation of [{name:'unrelated product'},{description:s.description+' '}]){
    const v={...s,...mutation}
    v.digest=digest([v.name,v.summary,v.description].join('\n'))
    assert.equal(verify(r,v),false)
  }
})

test('以本机已核版本重算全部商店短句，坐标均能找到且不必保存原文',config,async()=>{
  const stats=await json('../coverage.json'),result=await build()
  assert.deepEqual(result.stats,stats)
  assert.equal(stats.mapped,table.size)
  const actual=(await readFile(location('../facts.mjs'),'utf8')).replaceAll('\r','')
  assert.ok(result.source===actual)
  let mapped=0
  for(const r of records){
    const row=table.get(r.steamId)
    if(!row)continue
    mapped++
    const s=await item(r)
    assert.ok(verify(r,s))
    const [fingerprint,hash,rows]=row
    assert.equal(nameKey(s.name),fingerprint)
    assert.equal(s.digest,hash)
    assert.deepEqual(rows,storeSpans(s).map(x=>[x.code,x.at,x.size]))
    for(const [code,at,size] of rows){
      const text=s.summary+'\n'+s.description
      assert.ok(Object.hasOwn(rules,code))
      assert.ok(Number.isSafeInteger(at)&&Number.isSafeInteger(size)&&at>=0&&size>0&&at+size<=text.length)
      assert.ok(!text.slice(at,at+size).includes('\n'))
    }
  }
  assert.equal(mapped,table.size)
})

test('审查以首选变化按作品去重，分开计算短句和孤立操作标签',async()=>{
  const {stats,weak,sample}=await json('../review.json')
  const sum=o=>Object.values(o).reduce((a,b)=>a+b,0)
  assert.equal(new Set([...weak,...sample].map(x=>x.id)).size,weak.length+sample.length)
  assert.equal(stats.before.confirm+stats.before.missing,stats.notSeen+weak.length)
  assert.equal(stats.total,sum(stats.before))
  assert.equal(stats.total,sum(stats.integrated))
  assert.equal(stats.total,sum(stats.appendToRanked))
  assert.equal(stats.total,sum(stats.sentencesOnly))
  assert.equal(stats.downgraded,0)
  assert.equal(stats.eligible,stats.integrated.pass-stats.before.pass)
  assert.equal(stats.appendChangedPassed,0)
  assert.equal(stats.eligible,stats.appendToRanked.pass-stats.before.pass)
  assert.equal(stats.eligible,weak.filter(x=>x.accepted).length)
  assert.equal(stats.eligible,stats.missingToPass+stats.confirmToPass)
  assert.equal(stats.eligible,sum(stats.promotedByIssue))
  assert.equal(stats.eligible,sum(stats.promotedByForm))
  assert.equal(stats.sentencesOnly.pass-stats.before.pass,stats.promotedByForm.sentence+stats.promotedByForm.store)
  const get=id=>records.find(r=>r.id===id)
  for(const v of weak){
    const hit=pacingFor(get(v.id)).find(x=>x.rule===v.rule)
    assert.ok(hit)
    const span=hit.archive||hit.store.evidence[0]
    assert.equal(hit.feel+'.'+(hit.tempo||'standard'),v.key)
    assert.equal(span.at,v.at)
    assert.equal(span.size,v.size)
  }
  for(const v of sample)assert.deepEqual(pacingFor(get(v.id)),[])
})
