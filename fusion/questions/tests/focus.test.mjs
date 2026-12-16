import test from 'node:test'
import assert from 'node:assert/strict'
import {questionsFor,isPreviousAnswer} from '../index.mjs'
import {allowed,check} from './catalog.mjs'
import {audit} from './anonymous.mjs'
import {profiles,plan,question,changeRoles,compact,readRecipe} from '../../../studio/forge/all.mjs'

const group=[{engine:'tactics',pattern:'switch',confidence:'partial',proof:{decision:'confirm',issue:'group-not-solo'}}]
const ask=(genre,play=[],offers=[])=>questionsFor({genre,play},0,offers)
const values=q=>q.choices.map(c=>c.value)
const team=['tactics.sweep','quest.switch','tactics.pulse']
const exclude=engine=>({engine,pattern:'switch',proof:{decision:'veto'}})

test('多人争夺保留争地、配阵、守路三种不同的单人操作，不能把猜身份、会合和推塔混用',()=>{
  for(const genre of ['多人在线战术竞技','MOBA','五人分路','团队分路竞技','多人推塔','协作推塔','团队争夺','多人竞技','团队占点','领地争夺与团队对抗']){
    const q=ask(genre,[],group)
    check(q,0)
    assert.deepEqual(values(q),team)
    assert.deepEqual(q.choices.map(c=>c.text),['占格扩领地','选人配阵容','布灯守路'])
    assert.match(q.choices[0].detail,/相邻格/)
    assert.match(q.choices[1].detail,/旅伴.*摘星/)
    assert.match(q.choices[2].detail,/路边.*布灯/)
    assert.match(q.reason,/单人.*省去/)
    assert.doesNotMatch(JSON.stringify(q),/结局|信任|查线索/)
    if(genre.includes('推塔'))assert.match(q.reason,/省去.*拆塔/)
    else assert.doesNotMatch(q.question,/推塔/)
  }
  for(const genre of ['社交推理','隐藏身份派对','聚会推理']){
    const q=ask(genre,[],group)
    assert.deepEqual(values(q),['story.switch','deduce.switch','story.sweep'])
    assert.match(q.reason,/省去发言投票/)
  }
  for(const play of ['分路会合','分路推进']){
    const q=ask('合作冒险',[play])
    assert.match(q.question,/搭档/)
    assert.doesNotMatch(q.question,/竞技|推塔/)
  }
})
test('明确的领地、阵容与守路改变问题本身，体育经理、普通比赛和桌游经营不互换',()=>{
  for(const [genre,expected] of [
    ['领地扩张',['tactics.sweep','tactics.switch','tactics.pulse']],
    ['自走棋阵容',['quest.switch','tactics.switch','quest.pulse']],
    ['守路塔防',['tactics.pulse','tactics.switch','tactics.sweep']],
    ['球队经理',['quest.switch','quest.pulse','tactics.switch']],
    ['赛车经理',['quest.switch','quest.pulse','tactics.switch']],
    ['卡牌竞技',['deck.switch','deck.pulse','deck.sweep']]
  ]){
    const q=ask(genre)
    check(q,0)
    assert.deepEqual(values(q),expected)
  }
  assert.match(ask('篮球',['球队管理']).question,/带队/)
  assert.match(ask('足球',['阵容经营']).question,/带队/)
  assert.match(ask('体育',['短跑']).question,/跑完/)
  assert.match(ask('扑克',['体育']).question,/牌/)
  assert.match(ask('高尔夫').choices[0].text,/高尔夫/)
})
test('竞速、聚会、弹珠、运动和生活题表示现实取舍，不能许诺未实现的机制',()=>{
  for(const [genre,play,first,cost] of [
    ['竞速',['体育','汽车'],'drive.switch',/省去排名/],
    ['竞速',['体育','自行车'],'drive.switch',/省去.*骑行/],
    ['空中竞速',['体育'],'fly.pulse',/省去对手/],
    ['赛跑竞速',['体育'],'jump.pulse',/省去对手/],
    ['体育运动',[],'sport.sweep',/省去整场比赛/],
    ['职业篮球',[],'sport.switch',/换球种/],
    ['弹珠',['物理','体育'],'duel.pulse',/省去弹珠台/],
    ['斯诺克',['体育'],'sport.pulse',/省去撞球/],
    ['社交聚会游戏',[],'pulse.pulse',/省去同屏/],
    ['棋盘聚会',[],'tactics.sweep',/省去投骰/],
    ['搬运派对',[],'logic.sweep',/省去双人抬举/],
    ['猜词派对',[],'aim.switch',/省去绘画/],
    ['障碍派对',['碰撞','竞速'],'jump.pulse',/省去碰撞淘汰/],
    ['生活角色扮演',[],'collect.sweep',/省去长期/],
    ['生活模拟',['农场'],'workshop.pulse',/省去季节/],
    ['生活扮演',['装饰'],'collect.sweep',/省去起居/],
    ['宠物养成',[],'quest.pulse',/省去长期饲养/]
  ]){
    const q=ask(genre,play)
    check(q,0)
    assert.equal(values(q)[0],first,genre)
    assert.match(q.reason,cost)
    for(const c of q.choices)assert.doesNotMatch(c.text+c.detail,/多人|投票|联机|弹珠台|赛季|组队推塔|恋爱线|球员交易/)
  }
})
test('跨品类以主活动为先。否定与夹带的附属标签不能把答案引到被排除的玩法',()=>{
  assert.match(ask('生活模拟',['多人在线战术竞技']).question,/生活/)
  assert.match(ask('团队竞技卡牌',['选择英雄','竞技']).question,/牌/)
  assert.match(ask('体育经理',['多人在线战术竞技','自走棋']).question,/带队/)
  assert.match(ask('音乐游戏',['团队竞技']).question,/音乐/)
  assert.match(ask('无尽跑酷').question,/跳/)
  assert.match(ask('非线性探索').question,/探索/)
  for(const [genre,play,forbidden] of [
    ['不是推塔，是生活模拟',[],/tactics/],
    ['不要剧情和经营',['生活角色扮演'],/story|idle|workshop/],
    ['不想玩MOBA，不打斗',['策略'],/tactics|duel|survive/],
    ['无战斗，不要组队推塔',['经营'],/duel|survive|tactics/],
    ['拒绝赛车、飞行和跳跃',['竞速'],/drive|fly|jump/],
    ['没有塔防、布阵与养成',['多人竞技'],/tactics|quest/],
    ['排除走格、配队和剧情',['不支持多人推塔'],/tactics|quest|story/],
    ['不玩球类或体育',['多人运动游戏'],/sport/],
    ['非竞速，不要赛车或对战',['飞行'],/drive|tactics|duel/],
    ['不要经营和建造',['经营'],/workshop|idle|settle/]
  ]){
    const q=ask(genre,play)
    check(q,0)
    for(const value of values(q))assert.doesNotMatch(value,forbidden,genre)
  }
})
test('只剩一类仍可选具体规则，全部否决时不重开被否决的路',()=>{
  const engines=[...new Set([...allowed[0]].map(s=>s.split('.')[0]))]
  assert.equal(ask('团队分路',[],engines.map(exclude)),null)
  for(const last of engines){
    const q=ask('多人推塔',[],engines.filter(e=>e!==last).map(exclude))
    check(q,0)
    assert.ok(values(q).length>=2)
    for(const value of values(q))assert.ok(value.startsWith(last+'.'))
    for(const genre of ['聚会','角色扮演','生活模拟','塔防','足球','弹珠','赛车','经营','卡牌','多人推塔']){
      const alt=ask(genre,[],[exclude(last)])
      check(alt,0)
      assert.ok(values(alt).every(s=>!s.startsWith(last+'.')))
    }
  }
  for(const slot of [1,2]){
    const all=[...allowed[slot]].map(v=>({[slot===1?'world':'feel']:v,proof:{decision:'veto'}}))
    for(let i=0;i<=all.length;i++){
      const q=questionsFor({},slot,all.slice(i))
      if(i<2)assert.equal(q,null)
      else assert.deepEqual(new Set(values(q)),new Set([...allowed[slot]].slice(0,i)))
    }
  }
})
test('旧键只在先前同类问题确实显示过时允许识别，禁止任意替换、否决回流或新增默认值',()=>{
  const r={genre:'团队分路竞技'}
  assert.ok(isPreviousAnswer(r,0,group,'?story.sweep'))
  assert.ok(isPreviousAnswer(r,0,group,'?tactics.switch'))
  assert.ok(!isPreviousAnswer(r,0,group,'?quest.switch'))
  for(const bad of ['@story.sweep','story.sweep','?story.switch','?quest.pulse','?drive.sweep','?ink','??story.sweep','?story.sweep\n','?constructor.x',null,{},undefined]){
    assert.equal(isPreviousAnswer(r,0,group,bad),false)
  }
  for(const slot of [1,2])assert.equal(isPreviousAnswer(r,slot,group,'?story.sweep'),false)
  assert.ok(!isPreviousAnswer({...r,play:['不要剧情']},0,group,'?story.sweep'))
  assert.ok(!isPreviousAnswer(r,0,[...group,exclude('story')],'?story.sweep'))
  assert.ok(!isPreviousAnswer(r,0,[{engine:'tactics',pattern:'switch',mode:'custom'}],'?story.sweep'))
  assert.deepEqual(values(questionsFor(r,0,group)),team)
})
test('公开目录全部问答经工作台编排、保存再读，保持三项原选且不冒充原作证据',()=>{
  const {slots,decisionMenus}=audit()
  assert.ok(decisionMenus.team>0)
  for(const s of slots){
    assert.ok(s.shown>=s.needed)
    assert.ok(s.answers>=s.shown*2)
    assert.equal(s.accepted,s.answers)
    assert.equal(s.compiled,s.answers)
    assert.equal(s.reopened,s.answers)
    assert.equal(s.originalUntouched,s.shown)
  }
})

test('三项都缺时逐个回答，不答仍然阻断，替换一行后只撤销该行的答案',t=>{
  const rows=[]
  for(const i of [0,1,2]){
    const row=profiles.find(x=>!rows.includes(x)&&!x.available[i].length)
    if(!row)return t.skip('当前目录没有三个不同的缺项样本')
    rows.push(row)
  }
  const ids=rows.map(x=>x.id)
  const original=plan(ids)
  assert.equal(original.status,'blocked')
  assert.deepEqual(original.missing,[0,1,2])
  const menus=rows.map((r,i)=>question(r,i).choices.map(c=>'?'+c.value))
  for(const a of menus[0])for(const b of menus[1])for(const c of menus[2]){
    const picks=[a,b,c]
    const p=plan(ids,{picks})
    assert.equal(p.status,'ready')
    assert.equal(p.coverage,'custom')
    assert.deepEqual(p.selections.map(x=>x.key),picks)
    assert.deepEqual(readRecipe(compact(p)).config,p.config)
    for(const slot of [0,1,2]){
      const rest=picks.slice()
      rest[slot]=null
      const incomplete=plan(ids,{picks:rest})
      assert.equal(incomplete.status,'blocked')
      assert.deepEqual(incomplete.missing,[slot])
      const swapped=ids.slice()
      swapped[slot]=profiles.find(x=>!rows.includes(x)).id
      assert.deepEqual(changeRoles(swapped,ids,p.options).picks,rest)
      assert.deepEqual(p.options.picks,picks)
    }
  }
  assert.deepEqual(plan(ids).missing,original.missing)
})
