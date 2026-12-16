import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {games} from '../../../fusion/weave/components.mjs'
import {decisionFor} from './tips.mjs'
const file=name=>new URL(name,import.meta.url)
const json=async name=>JSON.parse(await readFile(file(name+'.json'),'utf8'))
const {cells}=await json('grid'),{byKey}=await json('sources'),proof=await json('branches')
const names={tap:'单按30',tap32:'单按32',right:'长按右',march:'右30',march24:'右24',march32:'右32',march40:'右40',alternate:'交替30'}
const decisions={
  drive:['长弧里何时松开转向、是否加速','反向前提早回正，还是继续压弯','门距改变时把加速留给哪一段'],
  fly:['贴住弧线还是提早修正高度','换向时先调高度还是先调左右','相邻门靠近时何时收住方向'],
  jump:['在台沿前多久起跳','落地后何时把惯性拉回来','要不要持续按住以跨过宽缝'],
  circuit:['先接亮端还是先转末端','同一对齿轮从哪一边转','先下移哪一列，让两条光路同时接通'],
  merge:['换哪两格能消掉需要的颜色','把合成果留在哪一格方便下次相邻','三枚就交还是继续接到五枚'],
  collect:['家具旁哪个空位要留给下一件','错件换到哪列才对上底牌','先拿哪列的前排，才能露出下一对'],
  stealth:['等亮格移走还是绕开','两枚印章先盖哪一个','等灯熄灭再跨哪几格'],
  pulse:['长音何时起按和松开','看下一颗音符改按哪一侧','对落点轻按，避免连按抢拍'],
  aim:['什么时候追稳再按快门','遮挡消失前是否先调整准星','按编号决定先对准哪一点']
}
const samples={
  'settle.sweep':([a,b])=>'第二栋选住宅或公园，入住 '+a.at.population+' / '+b.at.population+' 人，剩材料 '+a.at.money+' / '+b.at.money+'。',
  'settle.switch':([a,b])=>'先建矿场存矿 '+a.at.ore+'，先放工坊有 '+b.at.waiting+' 间待料。补矿后产出达到 '+b.end.output+'。',
  'settle.pulse':([a,b])=>'两边都剩 '+a.at.money+' 份材料，第二栋入住 '+a.at.homes+' / '+b.at.homes+' 户。',
  'workshop.sweep':([a,b])=>'同为五单，出板 '+a.end.shipped+' / '+b.end.shipped+' 块，营收 '+a.end.revenue+' / '+b.end.revenue+' 币。',
  'workshop.switch':([a,b,c])=>'看预算和全报低价的营收为 '+a.end.revenue+' / '+b.end.revenue+' 币。超价一次扣 '+c.end.penalty+' 秒，仍可补回目标。',
  'workshop.pulse':([a,b])=>'同为五单，加工 '+a.end.batches+' / '+b.end.batches+' 次，营收 '+a.end.revenue+' / '+b.end.revenue+' 币。',
  'deck.sweep':([a,b])=>'满能加成 '+a.end.bursts+' / '+b.end.bursts+' 次，额外灯光 '+a.end.bonus+' / '+b.end.bonus+'。',
  'deck.switch':([a,b])=>'分别换牌 '+a.end.swaps+' / '+b.end.swaps+' 次，终局牌组 '+a.end.deckSize+' / '+b.end.deckSize+' 张。',
  'deck.pulse':([a,b])=>'正常接色用了 '+a.end.plays+' 手，中途回收断一次用了 '+b.end.plays+' 手，仍完成 '+b.end.chains+' 组连锁。',
  'idle.sweep':([a,b])=>'同产 '+a.end.produced+' 晶，开双产与只扩矿炉各炼 '+a.end.refined+' / '+b.end.refined+' 次。',
  'idle.switch':([a,b,c])=>'前两笔等高价收 '+a.at.income+' 币，连续四币收 '+b.at.income+' 币，四币后等六币收 '+c.at.income+' 币。',
  'idle.pulse':([a,b])=>'首次蓄 '+a.at.taps+' / '+b.at.taps+' 格，爆发持续 '+a.at.burst+' / '+b.at.burst+' 秒。',
  'quest.sweep':([a,b])=>'第一站要收的星和果分别为 '+a.at.need.join(' 和 ')+'、'+b.at.need.join(' 和 ')+'，出发伙伴不同。',
  'quest.switch':([a,b])=>'老搭档首星多算 '+a.at.link+' 颗。最高同队到站 '+a.end.maxBond+' / '+b.end.maxBond+' 次。',
  'quest.pulse':([a,b])=>'出发时双收 '+a.at.charges+' / '+b.at.charges+' 次，经验余额 '+a.at.experience+' / '+b.at.experience+'。',
  'story.sweep':([a,b])=>'交接和同一人带路都送达。两人的心分别为 '+a.end.committed.fox+'、'+a.end.committed.owl+' 和 '+b.end.committed.fox+'、'+b.end.committed.owl+'。',
  'story.switch':([a,b,c])=>'直接走对、认下绕路和改口后的线索分别为 '+a.end.clues+' / '+b.end.clues+' / '+c.end.clues+'，改口余量 '+c.end.revisions+'。',
  'story.pulse':([a,b])=>'末幕前油、绳分别为 '+a.at.committed.oil+'、'+a.at.committed.rope+' 和 '+b.at.committed.oil+'、'+b.at.committed.rope+'，结局分成点灯和架桥。',
  tactics:([a,b])=>'首次得分时还剩 '+a.at.hp+' 心。一直等到漏过一次再接手，剩 '+b.at.hp+' 心也能守到 '+b.end.score+' 分。',
  traverse:([a,b,c])=>'第一段绕泉和直走到灯后各剩 '+a.at.fuel.toFixed(1)+' / '+b.at.fuel.toFixed(1)+' 油。段段抄近路耗尽油，只到 '+c.end.score+' 盏。',
  survive:([a,b])=>'拿金光和青光后分别有 '+a.at.shield+' / '+b.at.shield+' 层盾，速度 '+a.at.speed+' / '+b.at.speed+'。',
  duel:([a,b,c])=>'拍心和窗口初开都能得分，终局正中 '+a.end.perfects+' / '+b.end.perfects+' 次。漏一次后还剩 '+c.end.hp+' 心。',
  logic:([a,b])=>'首步撤回退还 '+b.end.refund+' 步，终局余步相同，移动按键次数 '+a.end.presses+' / '+b.end.presses+'。',
  sport:([a,b])=>'第一球得分和失手后均能完成，出手 '+a.end.shots+' / '+b.end.shots+' 次，余心 '+a.end.hp+' / '+b.end.hp+'。'
}
const rows=Object.entries(cells)
const ratio=pair=>pair?.[1]?pair.join('/'):'—'
const best=r=>r.repeat?names[r.repeat]+' '+ratio(r[r.repeat]):'未命中'
const name=k=>games[k.split('.')[0]].label
const t=k=>{const [engine,pattern]=k.split('.');return decisionFor({engine,pattern})}
const matrix=['# 63 格决策与实按','',
  '松岚、平顺、普通、目标 5，每格同样五个种子。来源为公开目录默认数 / 其中已通过数 / 含备选的全部来源数。末项为零只做组件实按。决策列是策划判读。标有 ◇ 的格子有同局分支记录，可看 PLAY.md。','',
  '盲按列给出跨五局同一套固定输入的最高胜数。右 32 表示长按右，每 32 帧点一次确认。交替 30 每秒左右换向，半秒点一次。删键列从已成功的普通回放里整类删除，不做修正，未用过写 —。开局和中局独立漏按 18 帧，分别从首次非空输入、首次得分后的下一条新指令起算。补救列为按新局面能赢的局数 / 照旧未赢的局数，包含到时仍未结束。详细口径见 RESULT.md。','',
  '|玩法|变体|能做的决定|来源|参考回放|固定盲按|删左右|删上下|删动作|开局补救|中局补救|',
  '|---|---|---|---|---|---|---|---|---|---|---|']
for(const [key,v] of rows){
  const [e,p]=key.split('.'),tip=t(key),r=v.normal,s=byKey[key]
  const decision=tip?'◇ '+tip.prompt:decisions[e][['sweep','switch','pulse'].indexOf(p)]
  matrix.push('|'+[name(key),p,decision,[s.defaults,s.pass,s.selectable].join('/'),ratio(r.reference),best(r),ratio(r.x),ratio(r.y),ratio(r.a),ratio(r.repair),ratio(r.midRepair)].join('|')+'|')
}
matrix.push('','## 进阶目标和普通局使用同一组输入','',
  '普通策略、进阶策略均看局面。右 32 从头到尾只按同一套，固定最高为全部八套非空盲按的最好结果。后三列仅删除进阶策略用到的键。','',
  '|变体|目标|普通策略过进阶|进阶策略过进阶|右 32 普通|右 32 进阶|进阶固定最高|删左右|删上下|删动作|',
  '|---|---|---|---|---|---|---|---|---|---|')
for(const [k,{goal,normal:n,challenge:c}] of rows)if(goal){
  matrix.push('|'+[k,goal,ratio(c.reference),ratio(c.advanced),ratio(n.march32),ratio(c.march32),best(c),ratio(c.goal_x),ratio(c.goal_y),ratio(c.goal_a)].join('|')+'|')
}
const guide=['# 这局怎么玩出第二种结果','',
  '选定一个玩法后，保留同一局种子、手感和难度，第二次换一个决策，结果不同就跟着新局面调整。数值来自五个等距样本中的首个，普通难度、目标五分。各段下方给出两种走法，部分附失误补救。只测过组件的条目会注明来源空缺。','']
for(const e of Object.keys(games)){
  const items=rows.filter(([key])=>key.startsWith(e+'.')&&t(key))
  if(!items.length)continue
  guide.push('## '+games[e].label,'')
  for(const [key,v] of items){
    const {prompt,move,cost,alternative}=t(key),s=byKey[key]
    const note=!s.selectable?'仅有组件实按，目录暂无可选来源。':!s.selectablePass?'目录来源还需确认。':''
    guide.push('### '+prompt,'',move+cost,'',alternative,'',
      '> '+(samples[key]||samples[e])(proof[key][0].paths),'',
      '对应 '+key+'。'+(v.goal?'可选进阶目标「'+v.goal+'」。':'')+note,'')
  }
}
for(const [dest,lines] of [['MATRIX.md',matrix],['PLAY.md',guide]]){
  const value=lines.join('\n').trim()+'\n'
  if(process.argv.includes('--record'))await writeFile(file(dest),value)
  else assert.equal((await readFile(file(dest),'utf8')).replaceAll('\r',''),value)
  console.log(dest,lines.length,'行')
}
