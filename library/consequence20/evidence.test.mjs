import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {extract,decide} from './extract.mjs'
import {relations} from './relations.mjs'
import {verify,sha} from '../route-bilingual19/catalog.mjs'
import {records} from '../live-catalog.mjs'
import {candidates} from './index.mjs'
import {candidates as routes} from '../route-bilingual19/index.mjs'
import {candidates as reserves} from '../reserve-turn19/index.mjs'
import {candidates as comparisons} from '../evidence-turn19/index.mjs'
import {stamp} from '../actions/binding.mjs'
const zh='schinese',en='english'
const positives=[
  [zh,'retreat','继续探索，还是带着物资返回？'],
  [zh,'retreat','搜集物资，并决定何时继续深入、何时返回。'],
  [en,'retreat','Press on for extra riches or turn back with your haul.'],
  [en,'loss','The treasures you gather will be lost unless you return safely.'],
  [zh,'deadline','搜刮财物，并在迷雾到来之前脱身。安全返回基地。'],
  [en,'deadline','Collect supplies and return to camp before the tide arrives.'],
  [zh,'depth','你把货物运出。越深入，奖励越多，风险越高。没带回的东西都会全部丢失。'],
  [zh,'direct','你可以径直抵达终点，或者绕路去搜集贝壳。'],
  [en,'benefits','Plan your route wisely. Different stops offer different rewards.'],
  [en,'speed','Find a shorter road. Pick the quickest path. Reach the exit.'],
  [zh,'speed','选择最短的路径来到达终点。'],
  [zh,'hide','你躲入草丛，脱离守卫的目光。'],
  [en,'hide','Stay hidden so you won’t be noticed.'],
  [zh,'wait','你要避开守卫的视线，等到守卫转身时再通过。'],
  [en,'wait','Take cover and wait until the guards leave.'],
  [zh,'timing','你可以找准时机点击按钮，就能增强威力。'],
  [en,'timing','Press the button at the right time to increase your power.'],
  [zh,'parry','精准招架后即可触发反击。'],
  [en,'parry','A perfectly timed block triggers a counter.'],
  [en,'direction','Follow the arrows of approaching notes to stay on beat.'],
  [zh,'gap','沿墙奔跑，再跳过深坑。'],
  [en,'gap','Sprint along the ledges then jump across wide gaps.']
]
const negatives=[
  [zh,'你将看到猴子躲进家具里，逃离他的视线。'],
  [zh,'你需要教会小精灵躲入草丛，脱离守卫的目光。'],
  [zh,'你躲入草丛，脱离守卫的目光只在演示中。'],
  [zh,'你躲入草丛，脱离守卫的目光。这只是动画。'],
  [zh,'你看到影片里别人沿墙奔跑，再跳过深坑。'],
  [zh,'你不能选路。寻找最短的路线去到达终点。'],
  [zh,'你可以躲入草丛，脱离守卫的目光吗？'],
  [zh,'据说你可以躲入草丛，脱离守卫的目光。'],
  [en,'You hear a voice tell someone to hide to avoid detection.'],
  [en,'You will see the fox hide to avoid detection.'],
  [en,'If you dream of dragons who hide to avoid detection.'],
  [en,'On your turn, the scout can hide to avoid detection.'],
  [en,'Your followers hide to avoid detection.'],
  [en,'Find the fastest route. Get to the finish line. Not available yet.'],
  [en,'Your goal is to let a dog hide to avoid detection.'],
  [en,'You hire people who hide to avoid detection.'],
  [en,'You see them hide to avoid detection.'],
  [en,'The trainer teaches you to hide to avoid detection.'],
  [zh,'选择成长路线，游览世界与城镇。'],
  [zh,'选择行进路线，每个分支带来不同的故事结局。'],
  [zh,'请收集物资，回城后可以装饰自己的商店。'],
  [zh,'越深入越难，也能看到更漂亮的风景。'],
  [zh,'敌人会继续探索，还是带着物资返回？'],
  [zh,'队友躲入草丛，脱离守卫的目光。'],
  [zh,'其他玩家的任务：\n躲入草丛，脱离守卫的目光。'],
  [zh,'你只能观看别人的录像：躲入草丛，脱离守卫的目光。'],
  [zh,'宣传片展示了角色如何躲入草丛，脱离守卫的目光。'],
  [zh,'你可以让他躲入草丛，脱离守卫的目光。'],
  [zh,'你不用找准时机点击按钮，就能增强威力。'],
  [zh,'你无法精准招架后触发反击。'],
  [zh,'自动沿墙奔跑，再跳过深坑。'],
  [zh,'沿墙奔跑，再跳过深坑。但该操作已取消。'],
  [zh,'《继续探索，还是带着物资返回》是一篇小说。'],
  [zh,'你可以径直抵达终点，或者绕路去搜集贝壳。该玩法尚未实装。'],
  [zh,'只有 NPC 能做的动作：\n• 沿墙奔跑，再跳过深坑。'],
  [zh,'你要避开守卫的视线。道路两旁有花。趁守卫转身时再通过。'],
  [zh,'搜刮财物，并在迷雾到来之前脱身。\n安全返回基地。'],
  [zh,'你必须按时签到，增加战斗奖励。'],
  [zh,'玩家只能移动。电脑会选择最短的路径来到达终点。'],
  [en,'Enemies hide to avoid detection.'],
  [en,'The robot can hide and wait till the guards leave.'],
  [en,'Your allies take cover and wait until the guards leave.'],
  [en,'NPCs can:\nHide to avoid detection.'],
  [en,'Your pets automatically hide to avoid detection.'],
  [en,'Watch the hero sprint along the ledges then jump across wide gaps.'],
  [en,'You cannot hide to avoid detection.'],
  [en,'Do not hide to avoid detection.'],
  [en,'Hide to avoid detection. This feature was removed.'],
  [en,'Hide to avoid detection. Only NPCs can do this.'],
  [en,'Find the shortest route. The gates open at dawn. Get to the finish line.'],
  [en,'Find the shortest route.\nGet to the finish line.'],
  [en,'Pick one path for your career and get a new skill.'],
  [en,'Collect valuables. Earn coins. Return to camp before the tide arrives.'],
  [en,'New in the trailer: Match the direction of incoming notes to score.'],
  [en,'Match the color of incoming notes to score.'],
  [en,'Cars find the fastest route to the exit.'],
  [en,'Choose your route. Different costumes give different benefits.'],
  [en,'Jump from one platform to another and keep your saved data.'],
  [en,'Explore the map and collect rare items.'],
  [en,'Your character will automatically press the button at the right time to increase your power.'],
  [en,'Help them hide to avoid detection.'],
  [en,'Imagine you could time your strikes for extra damage.'],
  [en,'A planned feature: Find the quickest route to the finish.'],
  [en,'Your system will find the quickest route to the finish.']
]
test('新合成正向关系 '+positives.length+' 条覆盖全部规则并保留原词顺序',()=>{
  const failures=[]
  for(const [locale,type,text] of positives){
    const input='🌙。\n'+text
    const hit=extract(input,locale).find(h=>h.type===type)
    if(!hit){failures.push(text);continue}
    const span=input.slice(hit.at,hit.at+hit.size)
    assert.ok(hit.words.length>=3)
    let last=0
    for(const t of hit.words){
      const i=span.indexOf(t,last)
      assert.ok(i>=last)
      last=i+t.length
    }
  }
  assert.deepEqual(failures,[])
  assert.deepEqual(new Set(positives.map(x=>x[1])),new Set(Object.keys(relations)))
})
test('新合成干扰 '+negatives.length+' 条排除旁观者、NPC、否定、主题、标题和跨字段',()=>{
  const failures=negatives.filter(([l,text])=>extract(text,l).length)
  assert.deepEqual(failures,[])
  assert.deepEqual(extract('Hide to avoid detection.','untrusted'),[])
  assert.deepEqual(extract(null,en),[])
})
test('跨语种相同动作只留一次。另一方明确撤销、半句拼接都不提供建议',()=>{
  const docs=[{locale:en,text:'Hide to avoid detection.'},{locale:zh,text:'你躲入草丛，脱离守卫的目光。'}]
  for(const rev of [docs,[...docs].reverse()]){
    const {raw,selected}=decide(rev)
    assert.equal(raw.length,2)
    assert.deepEqual(selected.map(h=>h.locale),[zh])
  }
  for(const text of ['你不能躲入草丛，脱离守卫的目光。','本版本移除了潜行机制。']){
    assert.deepEqual(decide([docs[0],{locale:zh,text}]).selected,[])
  }
  assert.deepEqual(decide([{locale:zh,text:'躲进柜子。'},{locale:en,text:'Avoid detection.'}]).selected,[])
  assert.deepEqual(decide([{locale:zh,text:'请按你的喜好选路。路线完全固定。'},{locale:en,text:'Find the shortest route to the exit.'}]).selected,[])
})
test('同商品同名同语种与哈希，中文异名只能经同商品英文验名',()=>{
  const row={steamId:7,en:'Harbor Glass',title:'浮岛',aliases:[]}
  const fake=(lang,name,id=7)=>{
    const summary='🌊',description='Hold the light.'
    return {lang,id,name,summary,description,digest:sha([name,summary,description].join('\n'))}
  }
  const source=fake(en,row.en),local=fake(zh,'其他译法')
  assert.equal(verify(row,en,source).split,2)
  assert.equal(verify(row,en,{...source,description:'Tampered'}),null)
  assert.equal(verify(row,en,{...source,digest:'0'.repeat(64)}),null)
  assert.equal(verify(row,en,fake(en,'Elsewhere')),null)
  assert.equal(verify(row,en,fake(en,row.en,8)),null)
  assert.equal(verify(row,en,fake(zh,row.title)),null)
  assert.equal(verify(row,zh,local),null)
  assert.equal(verify(row,zh,local,fake(en,row.en,8)),null)
  assert.equal(verify(row,zh,local,source).bridge,source.digest)
})
test('全库候选只给 A，不改评级、既有操作或档案，错误映射不复用',()=>{
  const file=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),'utf8'))
  const base=new Map(file('baseline.json').items.map(([st,h,m,keys])=>[st,keys]))
  const expected=file('coverage.json').added
  let n=0
  for(const row of records){
    const snapshot=JSON.stringify(row)
    const suggestions=candidates(row)
    assert.equal(JSON.stringify(row),snapshot)
    if(!suggestions.length)continue
    const older=[...routes(row),...reserves(row),...comparisons(row)].map(c=>c.engine+'.'+c.pattern)
    for(const v of suggestions){
      n++
      assert.equal(v.extractor,'localized')
      assert.ok(!('kind' in v||'proof' in v||'world' in v||'feel' in v||'tempo' in v))
      assert.ok(![...older,...base.get(stamp(row))].includes(v.engine+'.'+v.pattern))
      assert.equal(v.source,row.url+'?l='+v.store.locale)
      assert.equal(v.store.evidence[0].code,v.rule)
      assert.ok(v.rule.startsWith((v.store.locale===en?'en':'zh')+'.consequence20.'))
      assert.equal(v.store.appid,row.steamId)
      const clean=candidates(row)
      v.witness.words[0]='改过'
      v.store.evidence[0].at++
      assert.deepEqual(candidates(row),clean)
    }
    for(const patch of [{steamId:0},{en:'Elsewhere'},{id:row.id+'-changed'},{url:'invalid'},{summary:'改'},{title:row.title+'?'},{play:[]}]){
      assert.deepEqual(candidates({...row,...patch}),[])
    }
  }
  assert.ok(n>0&&n===expected.links)
})
