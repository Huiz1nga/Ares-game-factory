import assert from 'node:assert/strict'
import test from 'node:test'
import {english} from '../english.mjs'
import {archive} from '../archive.mjs'
import {rules} from '../rules.mjs'
const codes=text=>[...new Set((typeof text==='string'?english(text):archive(text)).map(x=>x.code))]
const pairs=[
  ['You can spend skill points to improve your character.', 'spend'],
  ['Choose allies to form a party of heroes.', 'roster'],
  ['Assemble a band of loyal adventurers.', 'compose'],
  ['Accept contracts from local traders.', 'contract'],
  ['Gain experience and unlock new abilities as you level up.', 'earnSkill'],
  ['Train your companions to unlock their abilities.', 'practice'],
  ['Dodge incoming attacks and then counterattack.', 'reply'],
  ['Deflect incoming attacks with perfect timing.', 'return'],
  ['Run from pursuers in the forest.', 'flee'],
  ['Hide in the shadows to get past the lookout.', 'shade'],
  ['Sneak past guards and open the gate.', 'slip'],
  ['You can jump across moving platforms.', 'hop'],
  ['Rotate tiles to connect paths.', 'connect'],
  ['Push crates onto pressure plates.', 'push'],
  ['Step on pressure plates to open the gate.', 'open'],
  ['Navigate the forest on foot and watch the paths.', 'foot'],
  ['During the hike, manage your stamina and rest.', 'supply'],
  ['The choices you make determine the ending.', 'fork'],
  ['Different endings depend on your decisions.', 'fork'],
  ['You can make choices that change the story.', 'fork'],
  ['Your choices will shape your relationships.', 'bond'],
  ['Compare clues to identify the false account.', 'infer'],
  ['Decide who to help.', 'help'],
  ['Choose cards to add to your deck.', 'alter'],
  ['Combine cards to create combos.', 'hand'],
  ['Place towers along the route to intercept waves.', 'tower'],
  ['Move your units on a grid.', 'tile'],
  ['Design a city with parks and houses.', 'plan'],
  ['Place furniture in your room.', 'furnish'],
  ['Build houses with gardens and trees.', 'green'],
  ['Stock shelves, set prices and serve customers.', 'quote'],
  ['Turn raw materials into finished goods.', 'produce'],
  ['Buy and sell products at your store.', 'exchange'],
  ['You can sell vegetables to customers.', 'vendor'],
  ['Complete customer orders in the kitchen.', 'fulfil'],
  ['Gather resources and craft tools.', 'process'],
  ['Hit notes in time with the music.', 'beat']
]
test('未见表述按动作对象区分，可从证据反查动作位置',()=>{
  for(const [s,code] of pairs){
    const input='🌻\n'+s
    const hit=english(input).find(h=>h.code===code)
    assert.ok(hit,code+' '+codes(s))
    assert.ok(rules[hit.code])
    assert.ok(hit.at>=3&&hit.actionAt>=hit.at&&hit.actionSize>0)
    assert.ok(hit.actionAt+hit.actionSize<=hit.at+hit.size)
    assert.ok(hit.at+hit.size<=input.length)
  }
})
test('题材、物件、情节、经营、账号成长、支线及普通探索均不能单独推出具体动作',()=>{
  for(const text of [
    'Explore a vast world and discover secrets.', 'You explore an island and discover a hidden story.',
    'Experience a rich story with multiple endings.', 'You can follow the entire story without making choices.',
    'Make decisions about a new outfit.', 'Your choice of chair changes your productivity.',
    'Choose the story for tonight.', 'Solve puzzles and uncover the truth.',
    'Fight powerful enemies in fast action battles.', 'Watch a duel and a dramatic parry.',
    'Manage a company and control its finances.', 'Assign workers to sell goods to customers.',
    'You can manage a sports club.', 'Hire workers to sell products.',
    'Upgrade your account and level up your profile.', 'Develop your social skills and communication skills.',
    'You can train your reflexes.', 'Your equipment grants new abilities.',
    'You can choose a character to change your appearance.', 'Build your team with friends online.',
    'The vehicle can evade enemies.', 'Your team can dodge incoming attacks.',
    'As a spectator, watch heroes build a party.', 'In a bonus mode you can recruit companions.',
    'In the next update you will be able to build a base.', 'In the trailer you can see players form a party of heroes.',
    'NPCs select allies to form a party.', 'Enemy units will move on a grid.',
    'The guards hide in the shadows.', 'Players cannot move units on a grid.',
    'Your choices do not affect the story.', 'The hero makes choices that affect the story.',
    'You only watch as they place towers along the route.', 'A future update lets you set prices in the store.',
    'This optional side quest lets you choose who to help.', 'You can set ticket prices for flights.',
    'Your assistants can build houses and decorate your home.', 'A robot can set prices in your shop.',
    'Watch the other players build a party of heroes.', 'The citizens can choose a team of heroes.',
    'Hire staff to set prices in the shop.', 'Send allies to gather resources and craft tools.',
    'You can ask your companions to take on quests.', 'Use a mod to change relationships.',
    'Open your inventory to view gear and a skill tree.'
  ])assert.deepEqual(codes(text),[],text)
})
test('否定、他人执行和宣传片不因跨句和祈使句形式被当作新证据',()=>{
  for(const action of ['assemble a party of heroes','select cards to add to your deck','move units on a grid','set prices in the store','recruit companions','hide in the shadows','accept contracts','jump across floating platforms']){
    assert.ok(codes(action).length>0)
    for(const prefix of ['You cannot ','Your workers can ','Other players will ','Your allies may ','Watch the villagers ','The crew will ','In the trailer, ','You tell the villagers to ','You can hire workers to ','In a minigame, ','In a future update, ','Side quests: ','You can never ']){
      assert.deepEqual(codes(prefix+action+'.'),[],prefix+action)
    }
  }
  assert.deepEqual(codes('You can never move units on a grid. Choose who to help.'),['help'])
})
test('百科只用明确正向操作，标题题材与别名不参与，精确回指原句或动作栏',()=>{
  const base={id:'private',title:'组建队伍',en:'Select companions',genre:'建城',aliases:['把材料加工成商品']}
  assert.deepEqual(codes(base),[])
  for(const [s,code] of [['在营地挑选队员搭配阵容。','roster'],['你负责接取委托。','contract'],['按需分配技能点。','spend'],['躲进阴影里等待。','shade'],['推开木箱到指定位置。','push'],['寻找线索。','trace'],['分析证词。','infer'],['你的选择会改变故事结局。','fork'],['买进商品再出售。','exchange'],['按顾客订单备货。','fulfil']]){
    const r={...base,summary:'✨。'+s}
    const h=archive(r).find(x=>x.code===code)
    assert.ok(h,s)
    assert.equal(r.summary.slice(h.at,h.at+h.size),s.slice(0,-1))
  }
  const hit=archive({play:['经营','组建队伍']})[0]
  assert.equal(hit.at,1)
  assert.equal(hit.size,4)
  for(const summary of ['玩家无法接取委托。','等待同伴帮你招募英雄。','对手会组建队伍。','支线里可以接取委托。','这里只能观看角色组建队伍的画面。','操作系统自动分配技能点。','员工负责完成订单。','管理自己的店铺。','剧情丰富，有多种结局。','冒险探索，寻找秘密。','队员的视角之间来回切换。','调整角色外观。','获得升级装备。','选择英雄的技能。']){
    assert.deepEqual(codes({...base,summary}),[],summary)
  }
})

test('获得能力之后才能前进，不能反推为先升级才解锁',()=>{
  const a=codes('You gain new hidden abilities to progress deeper into the valley.')
  assert.ok(a.includes('newSkill'))
  assert.ok(!a.includes('earnSkill'))
  assert.ok(codes('You gain new abilities as you level up.').includes('earnSkill'))
  assert.ok(!codes('Your choice will impact parts of the story.').includes('fork'))
  assert.ok(!codes('Players freely develop cities.').includes('town'))
})
