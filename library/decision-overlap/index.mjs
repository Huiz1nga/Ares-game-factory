import {actionFor,actionsForPairs} from './actions.mjs'
export {actionFor,actionsForPairs}

// Each recipe has one owning scene. The two features never run two clocks.
// prior -> ledger -> consumer -> observable consequence. A plain field-name match grants nothing.
const proposals=[
 {
  id:'reinvest',a:'workshop.switch',b:'idle.switch',owner:'workshop.switch',adapter:'aftermath',
  name:'这一单让利，下一步添炉',
  verbs:['给一份成品报高价或低价','把卖货的钱再投入炉子'],
  ask:'要保留自己报价，再决定这笔钱能否马上添炉吗？',
  effect:'按 4 币成交攒 1 格，报 7 币花 1 格。添炉还要 2 格，所以钱多也可能暂时添不了。',
  loss:'只借卖货再投资。没有自动采矿、自动熔炼或放置收益。报高价被拒也花储备。',
  shared:{store:'aftermath.balance',write:['order','shipped','rejected'],when:'报价或成交后记账',read:['coins','upgrade','aftermath.balance'],commit:'确认添炉',observe:['level','coins','aftermath.blocked'],mode:'eligibility'}
 },
 {
  id:'neighbor',a:'settle.sweep',b:'collect.sweep',owner:'settle.sweep',adapter:'guest',
  name:'先选公园，再给住宅找邻居',
  verbs:['选地建公园，安排水塔供水','把新住宅紧贴公园摆放'],
  ask:'愿意把摆放物换成住宅，保留找相邻空位这一步吗？',
  effect:'建住宅时，横竖邻着已有公园花 1 格工时，否则花 3 格。先建宅再补公园能住人，但工时不会退。',
  loss:'原物件与整理清单不保留。超支后仍能建，原局人口达标也可能因超支失败。',
  shared:{store:'tiles',write:['tiles','placed'],when:'公园落地',read:['tiles','cursor','tool'],commit:'确认建住宅',observe:['budget.spent','population','status'],mode:'cost'}
 },
 {
  id:'bridge',a:'logic.switch',b:'relay.sweep',owner:'relay.sweep',adapter:'candidate',
  name:'一个人踩住，另一个人过桥',
  verbs:['站在踏板上给另一条路开门','换到搭档，趁门开着走过去'],
  ask:'愿意改成两条路，自己切换两人，让先到的人替另一位开桥吗？',
  effect:'同伴过门前松开踏板，路就断了。换手后过了门，门会保持开启。撞门也花一步。',
  loss:'要改用独立候选场景。没有原来的编号踏板次序，也没有两套同时操作的按键、联网或自动队友。',
  shared:{store:'open',write:['actors','plates'],when:'一人走到踏板',read:['active','gates','open'],commit:'换人后向门前进',observe:['actors','latched','bumps','energy'],mode:'traversal'}
 }
]
const direct=new Map(proposals.map(p=>[p.a+'|'+p.b,p]))
const unbuilt=[
 ['expedition.sweep','workshop.pulse','带回的贝壳没有写入作坊原料。需要先约定卸货换几份料、库存满了怎么办。'],
 ['deck.sweep','expedition.sweep','各自都有储备格，账本互不相通。回收一张牌不能给潜水员增加一次采贝机会。'],
 ['story.sweep','quest.sweep','两处都能限制连续选择，但回信认人、委托认任务。换人不会给下一趟委托补券。'],
 ['dispatch.switch','workshop.pulse','信使的备料仓与榨汁机各有库存。要让派船决定能否开机，得先连通进货和扣料。'],
 ['relay.pulse','pulse.switch','两人轮流划桨和两轨接音符各有自己的拍点。要共用一条谱面，还得统一判定窗口和体力损失。'],
 ['deck.switch','workshop.switch','换牌与添炉都可扣两格储备，但一次销售无法改变换牌资格。需要共用账本和明确的两种操作。'],
 ['logic.sweep','relay.sweep','桥上只有两名角色，没有可推动的箱子。要推箱替人压盘，需补箱体、碰撞和开门条件。'],
 ['quest.switch','relay.sweep','招募只改变出发时的队伍能力。要把选到的人带上双桥，得把能力转成过桥规则。'],
 ['settle.pulse','collect.sweep','街景按方位和连街计分。工时只适用于另一种城市建设，不能把它套在街景上。']
]
const reasons=new Map(unbuilt.flatMap(([a,b,x])=>[[a+'|'+b,x],[b+'|'+a,x]]))
const copy=p=>({...p,verbs:[...p.verbs],shared:{...p.shared,write:[...p.shared.write],read:[...p.shared.read],observe:[...p.shared.observe]}})
/**
 * A represents the proposed first operation. B represents the second.
 * Reverse orders are proposals to ask about, never authorization to swap.
 * No result is a ready scene or source-evidence upgrade.
 */
export function overlapFor(first,second,options={}){
 options??={}
 const a=actionFor(first),b=actionFor(second)
 const base={inputs:[a,b],status:'unknown',proposal:null,ask:'',reason:'',requiresConfirmation:true}
 const stop=(status,reason,ask)=>({...base,status,reason,ask})
 if(!a||!b)return stop('unknown','还没有核对这项操作。','请先把两个动作说具体。')
 if(a.code===b.code)return stop('same','两次选的是同一个动作。','第二步想改变什么？')
 const key=a.code+'|'+b.code
 const p=direct.get(key),rev=direct.get(b.code+'|'+a.code)
 const pair=p||rev
 const question='想保留“'+a.text+'”和“'+b.text+'”两步吗？'
 if(pair){
   const proposal=copy(pair)
   if(options.full===true)return stop('rebuild',pair.loss,'若要两套完整规则同局，需要另做场景。愿意先看能留下的两步吗？')
   if(options.owner&&options.owner!==pair.owner)return stop('rebuild','这两步需要换成“'+actionFor(pair.owner).text+'”所在的场景。','还要保留原场景吗？')
   if(pair.adapter==='candidate'&&options.allowCandidate===false)return stop('rebuild','原机关里没有第二位可操作角色。','愿意等双人轮流场景可用再试吗？')
   if(options.challenge&&(pair.adapter==='candidate'||options.challenge!==pair.adapter))return stop('rebuild','这套组合没有验证与现有挑战叠加的结果。','要保留原来的挑战，还是另开一版比较？')
   if(rev)return {...base,status:'reorder',proposal,ask:'已验证的顺序是先'+pair.verbs[0]+'，再'+pair.verbs[1]+'。愿意改顺序吗？',reason:'原顺序没有通过同一局的验证。'}
   return {...base,status:pair.adapter==='candidate'?'candidate':'rule',proposal,ask:pair.ask,reason:pair.effect}
 }
 if(reasons.has(key))return stop('rebuild',reasons.get(key),question)
 return stop('stages','还没有核实第一步会改变第二步。最多建议分成前后两关，两关之间尚不传递状态。',question)
}

// Factory descriptors are deliberately restricted to the validated scope. User edits and automatic choices never call this.
export function confirmedPair(first,second,consent={}){
 const suggestion=overlapFor(first,second,consent)
 const p=suggestion.proposal
 if(!['rule','candidate'].includes(suggestion.status)||consent?.accept!==p?.id||
   consent?.owner!==p.owner||consent?.acceptLimits!==true||
   (suggestion.status==='candidate'&&consent.allowCandidate!==true))
   throw new RangeError('请先确认两个动作、先后顺序、运行场景和简化范围。')
 return p
}
export function matrix(){
 const pairs=[]
 for(const a of actionsForPairs)for(const b of actionsForPairs){
   const {status,proposal}=overlapFor(a,b)
   pairs.push({a:a.code,b:b.code,status,recipe:proposal?.id??null})
 }
 return pairs
}
