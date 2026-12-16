// 内部制作单。卡片为本地设计建议，链接仅作机制参照，不在运行时访问。
const evidence = {
  "labor": "https://github.com/zeikar/cimulity/blob/efc2aba82be962f485315305273592a922dfb941/game/core/laborMarket.ts#L174-L191",
  "queue": "https://github.com/OpenRCT2/OpenRCT2/blob/8c2557f4f441610aaf0af8db7c308115725d32bc/src/openrct2/ride/Ride.cpp#L351-L366",
  "arrive": "https://github.com/CorsixTH/CorsixTH/blob/9df6638fa702bcf22fd86a116a8f601102ba3a3b/CorsixTH/Lua/queue.lua#L55-L75",
  "assist": "https://github.com/Trimps/Trimps.github.io/blob/b9edb1dfee270ebf81bef8d934dc71276bf8d963/main.js#L4897-L4922",
  "expiry": "https://github.com/xandru582/Bal-Tycoon-Online/blob/a7937084d4438e8e353ede38938fdea9a08cdf4e/src/core/economy/Contracts.ts#L487-L506",
  "freight": "https://github.com/OpenLoco/OpenLoco/blob/4333159abcff8a11ed22bc8795847850f4f28b9e/src/OpenLoco/src/World/CompanyManager.cpp#L847-L874",
  "print": "https://github.com/TheBooleanJulian/3dp-tycoon/blob/b22baddad08dcd1b9c8d44e27cacdd3843d49dc5/game.js#L726-L741",
  "paid": "https://github.com/Neil2222/rebirth/blob/e14e650ff431a20cc44fe1559f2fd466cd722c11/src/Building/BlockGrid.Fabrication.cs#L102-L139",
  "import": "https://github.com/cbulock/townward/blob/d066b1b8dcdbf40bffa09320e56696845b421ed9/src/sim/systems/materials.ts#L62-L85",
  "supply": "https://github.com/A-Aquiro/Cook-or-Cooked/blob/38d1aa8f2196a5c0ea8a0685db32e3ca56c86861/Scripts/ingredient_manager.gd#L61-L100",
  "depot": "https://github.com/kmh00047/The-Dragon-Valley/blob/740be479a55a639353993001beb07701073c869c/Assets/__Scripts/GamePlay/VillagerAgent.cs#L78-L115",
  "phase": "https://github.com/taylorbrook/polyrhythmia/blob/f9fdd84eb647838044820d2b08ac76a0e51954bc/scripts/Rhythm3d.gd#L20-L31",
  "repair": "https://github.com/ObsidianBlk/TheMotel/blob/a6c436d512a5d696da34e763e7d12a8f54701f4c/scenes/the_motel/the_motel.gd#L126-L154",
  "air": "https://github.com/mattcone/air-honcho/blob/19210f3585a138d3f0740abbaa74496e631669cf/src/sim/demand.ts#L133-L149",
  "statement": "https://github.com/ncase/coming-out-simulator-2014/blob/69918f33e749117586ebd0fb57d9ec6ab047e7a3/js/game/dinner_2.js#L344-L362",
  "case": "https://github.com/TobilobaLucas/casefile/blob/b74d9cf21633a678a1df80f16507f50e8e450300/backend/src/main/java/dev/casefile/GameService.java#L137-L159",
  "grid": "https://github.com/florisluiten/0hh1/blob/25910e580d6ea6bc1dfbfd29b2637e47844a96f9/js/grid.js#L427-L460",
  "unlock": "https://github.com/elliefox-ai/cold-truth/blob/deb60295980f6cdf06c4b26f2e0d0e31f47802b8/server.py#L84-L121",
  "topics": "https://github.com/ncase/anxiety/blob/ba2421f7bc46125f0fedfebcc3171c73ef0e01f4/scenes/act4.md#L1495-L1527",
  "trust": "https://github.com/MichaelWave369/Blackout/blob/9637d43679c8608a5697edc4c9d461ecb10229ec/src/chapter9.js#L258-L288",
  "trail": "https://github.com/russmatney/dothop/blob/f0bae8086419d5f57016e628b1070376300e7e39/src/dothop/PuzzleState.gd#L292-L334",
  "route": "https://github.com/endless-sky/endless-sky/blob/71ff96cc136e81e357ce333eee9642fad4a0f722/source/RouteEdge.cpp#L27-L39",
  "order": "https://github.com/Vishesh1305/Unmasked/blob/2439d80d28ba9243c2408f14d6a65becbef25b66/Source/TheLastMask/MazeSystem/MazeManager.cpp#L565-L585"
}
const rows = {
  'dispatch/sweep':[
    ["capacity",["labor","queue"],["拥堵","人数","capacity"],"单艇港多派一艇","单艇港开工后再派一艇，到齐后从别岛按下调走一艇。","拥堵时进度不涨，调走后续做。","仅观察该单截止前，双艇港必须两艇齐。","逐港核人，别把总人数当产力","把工位实际人数和所需人数并排，超员先调出多余者。","固定同一港，逐帧对比一艇、两艇、恢复一艇的工作增量。"],
    ["pair",["arrive","assist"],["在途","集结","travel"],"双艇港须等同伴","给双艇港只派一艇，等到港后再派第二艇。","单艇与一艇在途时都不推进，第二艇到岗才起工。","保证留够飞行时间，失约后不要把新单当续工。","让两艇到齐才抬件","分别显示在途和到岗数，缺员时留住已有进度。","只改第二次出发帧，核对首次开工帧随之改变。"],
    ["deadline",["expiry","freight"],["超时","重置","deadline"],"核对逾期和换单","留一港空置到首次过期，观察该单历史和返航状态。","该单失约一次，不得分。该轮三单清完才开放下一批。","同帧可能有多港结算，按岛和单号分开核对。","拆开本单时限与下一批开港","区分刚逾期、返航和重新开放，禁止一张旧单重复扣心。","记录首次过期时刻，检查同一单没有第二次处罚。"]
  ],
  'dispatch/switch':[
    ["bill",["print","paid"],["库存","扣料","配方","stock"],"少一种料时先等","先派一艇到装箱岛，只有一种原料后再补另一种，记录首单配比。","缺料时装箱停工，交付才按本单配比各扣一次。","本引擎完工扣料，借用上游的单次支付原则，不套用预扣时点。","把备料和出盒分开","点亮两项余料，在完成时统一记账。","对比交付前后累计采收、用量和库存，任一料都应守恒。"],
    ["space",["import","supply"],["满仓","卡住","limit"],"满仓停供后再启动","让果园单独工作到3份，再备纸装箱，果园留一艇。","满仓不再增加。交付扣果后，留守工位可再采收。","先确认距离打烊足够，3是当前场景容量。","让空格决定能否继续生产","满仓就提示腾位或调艇，不能背地里累计超额产量。","记录满仓时的累计采收，释放一格前应保持不变。"],
    ["transit",["depot","arrive"],["在途","调度","travel"],"改派不能提前产出","派一艇到纸坊，抵达前从另岛调走它，记录两岛到岗人数。","改派中的艇不计入任一岛到岗。单独这艘艇不能在原地完工。","已有其他艇或早先的库存要分开记。","让路程产生真实代价","把指派、抵达、产出分成三个事件，在途只显示倒计时。","保持同一手感，比较直飞和中途改派的首次产出时点。"]
  ],
  'dispatch/pulse':[
    ["window",["arrive","phase"],["晚到","窗口","deadline"],"对齐开窗那一帧","按本轮人数预派，再重开让最后一艇晚一帧到，检查窗口结算历史。","开窗帧完成抵达可计入，晚一帧仍缺员。","以固定步的已到人数为准，画面接近港口不算。","把到港和开窗放上同一时间轴","先标窗口时刻和在途倒计时，再核人数。","只让末艇从准点变为迟一帧，检查该窗从得分变成失约。"],
    ["over",["labor","repair"],["超员","召回","capacity"],"多一艇也要纠正","遇到只需一艇的窗口，分别测试到齐两艇和开窗前召回一艇。","留两艇会超员，召回后恰好一艇可得分。","仅限需求1且尚有时间召回的窗口。","超员与缺员给两种反馈","人数过多时提示召回，不让玩家误以为越多越好。","检查两次历史的人数分别为2和1，得分不能相同。"],
    ["next",["air","expiry"],["预派","路线","预告"],"预告不替本轮计分","记下本轮和预告的岛与需求，按本轮派人，等到开窗切换。","若未终局，原预告成为下一窗。本轮只能按当时所在岛的人数判定。","不能假定预告和当前的岛永远不同。","把下一窗做成可行动的信息","当前和下次需求分开，空艇可以提前转场。","对照预告与切换后的岛、需求、截止帧，不能无故重抽。"]
  ],
  'deduce/sweep':[
    ["clock",["statement","case"],["校钟","时差","seed"],"只改钟差重推去向","用同一难度依次开种子 {a} 和 {b} 的首题，校正站钟并各自验票。","三张票与到站要求不变，进站时间和正确去向都变。","只比较指定三联组的前两份，不能任取两个种子。","让单个事实足以翻转结论","候车范围保留0至5分钟含两端。先按实际进站排除，再核到站限制。","在同一班表中仅改变校钟信息，独立重算，两组都只能剩一站。"],
    ["receipt",["grid","case"],["时刻","唯一解","arrival"],"替换签收限制","打开 {a} 与 {c} 的首题，只比较签收记录变化。两次都先查发车再查到达。","第一处排除一致，第二处排除及最终去向不同。","普通和困难要用发车加行程。最早、最晚都含等号。","把到站记录做成必要证据","要求单看任何一条都剩两站，交集恰好一站。","去掉签收记录后应有两个候选，恢复后才唯一。"],
    ["proof",["case","unlock"],["跳步","绕过","skip"],"猜对站也不能跳步","先算出目的地，起手按上切到交付，选对站确认。再只核一条重复。","两次都不加分、不扣心，跳回缺失证据。两条齐且站对才计分。","这里确认的是相互独立的两处矛盾，非点击任意两个地点。","区分缺证和误判","缺证时指回待查项，完整错误才按规则扣心。","比较缺少零、一、两条时点击正确地点的结果。"]
  ],
  'deduce/switch':[
    ["identity",["statement","case"],["物证","错位","identity"],"按事实核对两张票","按扣形和纹数分别找矛盾项。重开后先查照片，再查口供。","两处矛盾分别对应相同的站，交付站一致。","只比较同种子同题，换乘路线有顺序要求。","保留证据身份和对应关系","按证据含义登记被排除站，允许反过来取证。","两种查证顺序对照，最终已核位置和目的地应一致。"],
    ["undo",["topics","unlock"],["撤销","回看","undo"],"撤销一项保留另一项","核完两项，从交付按下回第一步，在原站再确认，再尝试交付。","仅首槽清空，第二槽保留，未补齐不得分。补验后可续交。","换乘首段撤销必须连带清空后段。","把独立证据和依赖证据分开","回看允许撤销，独立槽不应被误清。","记下撤回前后两个槽的站号，补齐时核对扣心数。"],
    ["wrong",["trust","case"],["失误","恢复","retry"],"误判后就地纠正","在首步选一张扣形吻合的票，然后改选矛盾票，再补照片并交付。","错一次扣一心，错误标记不入槽。正确操作无需重开。","非最后一颗心时验证。连续两件全对才能补一心。","告诉玩家错在哪里","说明相符项为何不能被划掉，原地允许下一次判断。","同题比较直接成功和先错后对，交付地点一致，剩余心数不同。"]
  ],
  'deduce/pulse':[
    ["chain",["trail","route"],["线路","方向","route"],"纸条逐段读线路","按纸条给出的顺序追三段。前两段各确认一次，第三段再交付。","每段只剩一站，前两段不计分，最后才加1分。","困难从终点倒查，纸上已列倒查顺序，勿再反转。","给每一段留下站点凭据","从上一步落站读取下一条线，倒查则找指向当前站的前驱。","每一段列出全部候选，若有两条同样有效的线路就不能靠猜继续。"],
    ["dependent",["order","trail"],["撤销","顺序","undo"],"撤销上游清掉后段","标好两站后按下回首步，对首个已核站再确认，尝试直接提交第三站。","两处记录都清空，跳交付仍不得分。","仅限串联证据，不能套给可独立查验的口供和照片。","让后段依赖已确认的来路","撤销第一段就失去下一段出发点，保留原地图供重查。","撤回后补第一段，第二段不能自动回填。"],
    ["predecessor",["trail","grid"],["难度","倒查","difficulty"],"检查倒查前驱唯一","把换乘难度切到困难，按当前所需线路逐张检查站牌指向。","恰好一张站牌符合本段来路。没标第一站，第二步不能盖章。","普通沿正向走，不能强求每站都只有一个前驱。","倒查时锁定已知终点","先保存当前站，再查哪一站能沿指定线抵达，首段不靠光标猜测。","在困难下逐站统计指定线的入边，应各为1。"]
  ]
}
function valid(c) {
  return c && typeof c==='object' && !Array.isArray(c) && ['dispatch','deduce'].includes(c.engine) &&
    (c.pattern===undefined || ['sweep','switch','pulse'].includes(c.pattern))
}
function pick(c) {
  if(!valid(c)) return []
  const fields = group => group.flatMap(k=>[c[k]].flat())
    .filter(x=>typeof x==='string').map(x=>x.toLowerCase()).slice(0,48)
  const groups = [
    fields(['checkFocus','issue','issues','issueTags','problem','problems','problemTags']),
    fields(['need','needs','design','designNeed','designNeeds','designTags','intent','goal']),
    fields(['tag','tags'])
  ]
  const options = c.pattern ? rows[c.engine+'/'+c.pattern] :
    ['sweep','switch','pulse'].map(p=>rows[c.engine+'/'+p][0])
  const score = row=>groups.reduce((n,words,i)=>n+(words.some(w=>row[2].some(t=>w.includes(t)))?[16,4,1][i]:0),0)
  return [...options].sort((a,b)=>score(b)-score(a))
}

// 兼容历史制作单。缺少完整种子、难度、目标或路径时不生成具体验收步骤。
export function checksFor(c) {
  if(!valid(c)||!c.pattern||!Number.isInteger(c.seed)||c.seed<1||c.seed>9999||
    ![3,5,7].includes(c.target)||!['easy','normal','hard'].includes(c.difficulty))return []
  const a=c.seed-(c.seed-1)%3
  const fill=text=>text.replaceAll('{a}',a).replaceAll('{b}',a+1).replaceAll('{c}',a+2)
  return pick(c).map(([key,refs,,name,steps,expect,limit],i)=>{
    const prefix=i===0&&!steps.includes('{')?'以种子 '+c.seed+' 重开。':''
    return {id:'hz-check-'+c.engine+'-'+key,name,do:prefix+fill(steps),expect,limit,source:evidence[refs[0]]}
  })
}

// 路径未指定时各取一项，避免把另一条路径的条件当作当前玩法。
export function transferFor(c) {
  return pick(c).map(([key,refs,,,,,limit,title,action,test])=>({
    title,action,test,limit,sources:refs.map(id=>evidence[id]),id:'hz-'+c.engine+'-'+key
  }))
}
