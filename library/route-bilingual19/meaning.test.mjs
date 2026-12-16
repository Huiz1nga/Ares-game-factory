import {test} from 'node:test'
import assert from 'node:assert/strict'
import {extract,decide} from './extract.mjs'
import {relations} from './relations.mjs'

// Independent development sentences, never product fixtures or qualification questions.
const examples={
  direction:['辨认来向再向对应一侧回应','Watch the warning arrows and respond'],
  evadeReply:['躲开来袭的攻击，然后迅速回击','Sidestep an attack and then retaliate'],
  timedPair:['把握时机闪躲、招架和还击','Time your dodges and counters'],
  readReply:['观察敌方动作再及时回应','Read the enemy movements then hit back'],
  warning:['注意地面提示后马上躲开','Avoid their telegraphed strikes'],
  timed:['找准最佳的时机闪躲','Time your dodges'],
  pickup:['绕开追赶的敌人，同时收集食物','Flee the pursuers while gathering gems'],
  stopover:['规划路线，决定是否经过驿站','Choose your route via shops and campsites'],
  fork:['岔道口有一个抉择：是否前往驿站恢复体力','A junction poses a choice: should you visit an inn to restore stamina'],
  shortcut:['利用近路返回拿取物资','Double back using a shortcut for fuel'],
  routeCost:['绕行路线会消耗更多的燃料','Pick an alternate path to conserve fuel'],
  resupply:['辨认前进方向，并寻找水源','Navigate the winding caves to find water'],
  push:['推移木箱到指定位置','Push a stone block onto the switch'],
  latch:['扳下开关来打开暗道','Press the button to reveal a new exit'],
  slide:['沿直线滑动直到撞上墙壁才停下','Glide on the ice until you hit a wall'],
  turnTile:['转动管道以接通水路','Twist the tiles to complete a circuit'],
  orient:['转动拼片，拼成目标轮廓','Rotate the fragments to reconstruct the image'],
  stepTurn:['每当你移动一格，对方也行动一次','Whenever you move one tile, foes also take a turn'],
  grid:['轮流挪动棋子到相邻的方格以占领','Move your pieces between adjacent squares']
}
const examplesByLocale=Object.entries(examples).flatMap(([type,values])=>
  values.map((text,index)=>({type,text,locale:index?'english':'schinese'})))
test('independent positive examples retain verbatim tokens and UTF-16 spans',()=>{
  assert.deepEqual(Object.keys(examples).sort(),Object.keys(relations).sort())
  const failures=[]
  for(const {type,text,locale} of examplesByLocale){
    const source='🧭。'+text+'!'
    const first=extract(source,locale)[0]
    if(!first||first.type!==type){failures.push({locale,type,text,seen:first?.type});continue}
    const {at,size,words}=first
    assert.equal(at,3,text)
    const slice=source.slice(at,at+size)
    let end=0
    for(const word of words){
      const pos=slice.indexOf(word,end)
      assert.ok(pos>=end)
      end=pos+word.length
    }
    assert.ok(words.length>=2)
  }
  assert.deepEqual(failures,[])
})

const negatives={
  schinese:[
    '闪避并反击。','角色技能：闪避并反击。','技能效果是闪避并反击。','由智能助手完成：躲开攻击后再还击。',
    '你能让伙伴帮忙推动箱子到目标格。','无法直接操作。NPC将先走到正确位置再推动箱子到目标格。',
    'AI助手会先移动到箱后，再推动木箱到指定位置。','同伴能够帮忙躲开攻击后再还击。',
    '扳下开关打开大门的动画。','下周也许能看准时机闪避。','系统代为规划路线，并寻找水源。',
    '只在壁纸上出现：按下开关打开闸门。','使用天赋让宠物先躲开攻击再反击。',
    '探索开放世界、管理资源，与敌人周旋。','规划旅行路线，补给不足。','规划贸易路线，向工厂运送材料。',
    '路线决定了故事结局，收集沿途的回忆。','走近路会看到更多食物。','收集资源，躲避干旱。',
    '收集照片，观看逃脱敌人的表演。','卡牌上印着危险图案，每回合获得一格能量。',
    '有精美的格子和机关布局。','操纵虚拟角色，解开古老机关。','推开对手，打开宝箱。',
    '旋转房间，查看四周。','调整镜头方向，看到机关。','转动命运的齿轮，迎接全新人生。',
    '转动门把手，打开新的大门。','旋转家具，放入你的背包。','点击按钮，切换到下一个页面。',
    '提示出现后，听同伴说话。','观察攻击的预警图案。','完美闪避，极限追击，华丽操作。',
    '技能名为看准时机闪避。','你的伙伴会看准时机闪避。','系统会先完成蓄力再躲开敌人的攻击，然后立即反击。',
    '你没法控制方向，躲开敌人的攻击后再反击全靠系统。','大家预计下个版本可以看准时机闪避。',
    '《看准时机闪避》原声带。','在回合制棋盘上，分析对方的攻击并回击。','回合制策略。观察对方动作并回应。',
    '推动方块。通过关卡。','推移箱子\n到指定地点。','捡起木箱，决定如何摆放。',
    '你能躲开攻击，之后可以观看敌人反击。','看到线索，扮演侦探，发明机关。',
    '移动格子里的物品，把库存排好。','每回合角色自动走到目标格，再点确认。'
  ],
  english:[
    'NPCs in town can push the box onto a tile.','The AI will wait and then avoid their telegraphed attacks.',
    'They take turns to pull the lever and open the door.','Dodge the telegraphs to collect stamps at the post office.',
    'Foes move your pieces between adjacent squares.','Allies can push the crate onto a pressure plate.',
    'A mechanism will rotate the mirrors to guide light.','Bots in the game can first pull the lever and open the door.',
    'Dodge Counter is a skill name.','Frame counter and dodge animations.','Perfect Dodge! Timeless fun!',
    'Learn the patterns of the boss.','Avoid a counterattack with a dodge roll.','Your pet will time your dodges for you.',
    'A non-player character can evade an attack and then retaliate.','No need to time your dodges.',
    'You can watch as the enemies avoid the telegraphs.','Watch a trailer: push the crate onto a switch.',
    'Coming soon: rotate the tiles to complete a circuit.','A turn-based challenge. Predict enemy moves, then hit back.',
    'Slide tiles on the ice to sort them.','An open-world grid-based puzzle RPG.','A game where every choice matters.',
    'Turn the gears of fate and change the world.','Rotate the camera to reveal a new pathway.',
    'Push the limits and discover a new route.','Pull a lever to summon units.','The lever opens a door.',
    'The board is arranged in a grid.','Trade routes and supply chains.','Fuel planning and route management.',
    'Plan your route to avoid food shortages.','Gather supplies, watch the AI choose your route.',
    'Escape the maze and discover resources.','Avoid detection and run to a checkpoint.',
    'Dodge a ball and collect a trophy.','Explore, gather resources, and make the world yours.',
    'Navigate food shortages and find your own path to victory.','Alternate path available. Fuel costs more.',
    'Dodge or counter.','Place a counter on the grid.','Push the box. Open a door.','Evade an attack. Then retaliate.',
    'The boss moves. The player only watches.','Rotating rooms and twisting roads.','Rotate branches to change a family tree.'
  ]
}
test(Object.values(negatives).flat().length+' misleading phrases, titles, themes, wrong objects and missing actions',()=>{
  const bad=[]
  for(const [locale,texts] of Object.entries(negatives))for(const t of texts)if(extract(t,locale).length)bad.push(t)
  assert.deepEqual(bad,[])
})
const blocks={
  schinese:[['玩家不能','你无需','只需观看','下个版本计划加入','敌人会','由系统负责','NPC会','怪物自动','敌人：\n- ','没有权限','说明书：','系统将替你','只是预告片展示的','禁止以下行为：\n','《'],['的功能尚未实装','，系统代劳','，只能观看','已取消','只是技能名','由电脑负责','只在预告片中出现']],
  english:[['Players cannot ','You are unable to ','Do not ','No need to ','The enemy will ','The AI can ','NPCs: \n- ','We plan to ','In a video, ','Your companions can ','You can only watch them ','The system will ','Enemies can ','Trailer: ','"'],[' is not available',' automatically',' is a skill name',' for you',' is disabled',' is only a preview',' while you watch']]
}
test(examplesByLocale.length*22+' predicate-scope mutations leave no appointed player',()=>{
  const bad=[]
  for(const {text,locale,type} of examplesByLocale){
    const [pre,post]=blocks[locale]
    for(const s of pre){
      if(extract(s+text+(s==='《'?'》':s==='"'?'"':''),locale).length)bad.push([type,s])
    }
    for(const s of post)if(extract(text+s,locale).length)bad.push([type,s])
  }
  assert.deepEqual(bad,[])
})
function doc(text,locale='schinese'){return {text,locale,digest:locale}}
test('no building from bilingual halves, no cumulative votes, affirmative and contradictory inputs',()=>{
  assert.deepEqual(decide([doc('推移木箱。'),doc('Into the correct place.','english')]).selected,[])
  assert.deepEqual(decide([doc('系统会先推移木箱到指定位置。'),doc('Collect the rewards.','english')]).selected,[])
  const zh=doc('你不会自动前进。但是你可以'+examples.push[0])
  const en=doc(examples.push[1],'english')
  assert.equal(decide([zh,en]).raw.length,2)
  assert.deepEqual(decide([en,zh]).selected.map(h=>h.locale),['schinese'])
  assert.deepEqual(decide([zh,doc('Players cannot '+examples.push[1],'english')]).selected,[])
  assert.deepEqual(decide([doc(examples.timed[0]),doc(examples.evadeReply[1],'english')]).selected.map(h=>h.type),['evadeReply'])
  assert.equal(decide([doc(examples.timed[0]+'。'+examples.push[0])]).selected.length,2)
  assert.deepEqual(extract('Move your pieces between adjacent squares','french'),[])
  for(const value of ['',null,1,[],{}])assert.deepEqual(extract(value,'english'),[])
})
