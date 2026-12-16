// 单文件，直接传制作单的已解析 config。只返回待执行的检查，不持久化数据。
// 来源来自 mechanisms.json 的固定实现，文案和实验方案为造场独立编写。
const proof={
  "seed": "https://github.com/saarsena/dungeon_generator/blob/6aae1d06a0e7d4ad83009dc8d740af0c8409b88a/example_wfc.gd#L12-L19",
  "retry": "https://github.com/BenPyton/ProceduralDungeon/blob/982adab76dcec4317a83cc0ce8b9823525a95999/Source/ProceduralDungeon/Private/DungeonGenerator.cpp#L257-L283",
  "cap": "https://github.com/sen-ltd/sokoban/blob/fb38f850151476809b6c65d86789912a9b0c4776/src/sokoban.ts#L195-L232",
  "solution": "https://github.com/chrisboyle/sgtpuzzles/blob/d1e10eb57dd80af4999e698a9ab31f546e9a0b9d/app/src/main/jni/flood.c#L575-L590",
  "push": "https://github.com/sen-ltd/sokoban/blob/fb38f850151476809b6c65d86789912a9b0c4776/src/sokoban.ts#L85-L111",
  "window": "https://github.com/amirmushichge/pixel-plays/blob/b2202ba144cf013ddef0f7f310034197961996b0/tie-break/index.html#L262-L264",
  "order": "https://github.com/e308js/e308/blob/e9840d9dc2152f4a56993dc287bd08ff20399450/games/wireworks/src/runtime.ts#L139-L163",
  "price": "https://github.com/doublespeakgames/adarkroom/blob/1fada4620b6c66bd07bf15a3f1eb8223df8bc1d7/script/room.js#L43-L57",
  "story": "https://github.com/inkle/ink/blob/4011b8c0a01828c61dd2331613c1038a3a5f294b/ink-engine-runtime/Story.cs#L2750-L2764",
  "preview": "https://github.com/increpare/PuzzleScript/blob/8abf7da0ba8a5d183751933387fb23f2be890999/src/js/engine.js#L3051-L3061",
  "deal": "https://github.com/rjroy/shattered-worlds/blob/f0b1bc40736818bff01c3621a3780eafe8859030/src/core/engine/draw.ts#L191-L224",
  "replay": "https://github.com/monotio/agi/blob/1a258f730af2a175d6b409ba1522151773c5a896/app/src/authoring/gameRecording.ts#L36-L54",
  "branch": "https://github.com/CharlesHoskinson/selune/blob/1c8219db01198e62acaa7e918b0b5ef8df3e8218/games/selunecraft/src/web/world_store_idb.mbt#L2693-L2728",
  "connect": "https://github.com/BorisTheBrave/DeBroglie/blob/27b37fa7a54f7c532b52634622f36eddd2a3c7da/DeBroglie/Constraints/Path/ConnectedConstraint.cs#L42-L74",
  "quota": "https://github.com/BorisTheBrave/DeBroglie/blob/27b37fa7a54f7c532b52634622f36eddd2a3c7da/DeBroglie/Constraints/CountConstraint.cs#L53-L99",
  "pack": "https://github.com/firebelley/godot-export/blob/615a6f7afc22d6266bf55c17748fb07447e8bdab/src/godot.ts#L317-L335",
  "failure": "https://github.com/game-ci/unity-builder/blob/0f5bb589bc44895b88a5ce023182e4271420cf54/src/index.ts#L49-L64",
  "undo": "https://github.com/mapeditor/tiled/blob/e165dd459355c40c0448ce7e0bcc0160ea4b4383/src/tiled/painttilelayer.cpp#L122-L139",
  "jump": "https://github.com/erkan612/GMNav/blob/245ad5e3fe6766196f827ce4355aa7ce22d2c2ce/GMNav/scripts/GMNav_Platformer/GMNav_Platformer.gml#L270-L293",
  "complete": "https://github.com/Grzybojad/Pingo/blob/a8051f7c6fe5361f3efa0e009ebb47ef1f87a3f5/src/level.cpp#L552-L605"
}

// 每行依次为主检查、补充检查、换种时的观察对象、三种路线中的关键动作。
const plans={
  construct:['solution','complete','海格、库存和首个目标','铺桥接通礼屋再选码头送出','造地拼对岛形后选花心','围住指定面积后选花心'],
  expedition:['replay','complete','潮向、贝位与氧量','带深贝平安回船并停靠','将两色贝运回配对','等潮水转向后采亮贝返航'],
  deduce:['solution','complete','站点与首组票面线索','用站钟校时筛出车次','按两种线索排除车票','从起点逐站还原交接路线'],
  dispatch:['window','replay','两艇位置与首批请求','调两艇分送将要超时的邮件','在原料和打包之间分派两艇','看预告提早派艇到站'],
  logic:['solution','cap','墙、机关与起点','绕到箱后推入金圈','按序踩踏板并过桥','滑到金圈上停住'],
  circuit:['connect','solution','石片方向和初始接线','旋转石片连通灯盏','转齿轮时核对反向联动','整列平移后同时接通金蓝两路'],
  merge:['solution','complete','首盘排列和请求','交换相邻果子凑三枚','合并同级果子并选落点','连起同色果子达成请求'],
  collect:['quota','complete','物件位置和请求','按相邻关系摆放','放回对应位置','消去相同的一对'],
  settle:['connect','price','地块与障碍位置','让住宅获得设施支持','用相邻地块连通供能点','沿街摆放住宅与景观'],
  tactics:['connect','cap','起点、可走格和目标','走到花朵并截断红藤','赶到预告的拦截格','在路边布灯照亮来路'],
  stealth:['connect','window','明暗时序与路线','避开亮格投信','盖完两枚印再投信','等灯灭再过屋脊'],
  traverse:['connect','replay','灯位与补给路径','到金灯旁停步','绕路取蓝泉补给','在长短路之间分配冲刺'],
  jump:['jump','window','平台落差与跨度','向前跳到下一台','落台后换向再跳','控制按住时长跨越变距平台'],
  quest:['jump','complete','委托和队伍条件','起跳采果或摘星','选旅伴搭配能力','安排休息和训练'],
  workshop:['order','price','交货要求和报价','备木料加工后交货','按预算报价售出烘焙品','加工果实后按单交货'],
  idle:['price','complete','出矿、熔炼节奏与市价','升矿炉再建楼','平衡卖晶与扩建','蓄力后用资源建楼'],
  deck:['deal','complete','首手、抽牌顺序与升级选项','回收换能再出牌','比较加牌与替换','按顺序出牌形成连锁'],
  story:['story','preview','信件次序和线索','维持信任','按线索判断方向','在物资用尽前到达'],
  drive:['window','replay','首弯方向与弯道序列','沿长弧过门','交替转向过弯','在疏密弯道间调整方向'],
  fly:['window','replay','环心和高度序列','沿弧线穿环','折返并换高度','穿过变间距航门'],
  sport:['window','complete','目标位置与落点','瞄准后蓄力松开','移到落点后回击','控制力度让球入洞'],
  aim:['window','complete','目标轨迹和出现顺序','跟随轨迹拍摄','等遮挡移开再拍摄','按顺序捕捉光点'],
  duel:['window','replay','预告顺序和间隔','避开预警再回弹','看方向提示再回弹','在亮圈时回弹'],
  survive:['window','quota','光团位置与出现次序','沿场边拾取护盾','在两类光团间选择','避开成对增援拾取光团'],
  pulse:['window','replay','谱面顺序与拍点','按住长音再按尾拍松开','按左右轨切换','跟随落点单击']
}
const focuses={
  seed:['seed'],difficulty:[],target:['complete'],pattern:[],
  world:['replay'],feel:['replay'],search:['cap','retry'],replay:['replay','preview'],
  undo:['undo','preview'],export:['branch','pack'],batch:['pack','failure'],
  rollback:['failure','branch'],preview:['preview','branch'],challenge:['complete']
}
const owns=(o,k)=>typeof k==='string' && Object.hasOwn(o,k)
const variants=['sweep','switch','pulse']

export function checksFor(config){
  if(!config || typeof config!=='object' || Array.isArray(config)) return []
  const {engine,pattern,seed,target,difficulty,checkFocus}=config
  if(!owns(plans,engine) || !variants.includes(pattern) ||
     !Number.isInteger(seed) || seed<1 || seed>9999 || ![3,5,7].includes(target) ||
     !['easy','normal','hard'].includes(difficulty)) return []
  const [first,second,field,...actions]=plans[engine]
  const focus=owns(focuses,checkFocus)?checkFocus:config.challenge==='decision'?'challenge':''
  const i=(variants.indexOf(pattern)+(focus==='pattern'?1:0))%3
  const task=actions[i], nextSeed=seed===9999?1:seed+1
  const nextTarget=target===7?5:target+2
  const nextRank=difficulty==='hard'?'标准':'挑战'
  const rank=focus==='difficulty'?nextRank:({easy:'轻松',normal:'标准',hard:'挑战'})[difficulty]
  const pair=engine==='logic' ?
    [['push','solution'],['solution','undo'],['solution','cap']][i] :
    engine==='quest' && i!==0 ? ['story','price'] : [first,second]
  const intro=focus==='world'?'只换画面，核对目标、按键与玩法。':
    focus==='pattern'?'改用「'+task+'」这条路线。':
    focus==='feel'?'只换手感，记录同一动作的响应差。':
    focus==='difficulty'?'只把难度调到'+nextRank+'。':
    focus==='target'?'把目标从'+target+'改到'+nextTarget+'。':''
  const aim=focus==='target'?nextTarget:target
  const form=engine==='circuit'?'顺着两端都开口的线逐格追到灯，断开一处再复原。':
    engine==='settle'?'对比关键邻格留空和按方案建好后的供给、分数与余款。':
    engine==='stealth'?'分别在亮格经过时和熄灭后走同一段，再验证投信。':
    engine==='tactics'?'每走一步重算可选格，故意选一次不可到达的格子。':
    '从出生点逐段走到每盏灯，计入补给、绕路与停步耗时。'
  const extra=config.challenge==='decision'||focus==='challenge'
  const deckCase=[
    '回收一次再出牌，逐次核对消耗、实收能量和余量。',
    '同一升级点分两局，选明确可替换的同一候选分别加牌和替换。',
    '分别按顺序和乱序出同组牌，比较连锁数与额外亮度。'
  ][i]
  const cards={
  seed:['换种后还能还原原局',
    '种子 '+seed+' 开两次，只换成 '+nextSeed+' 再玩，最后改回 '+seed+'。每局比较'+field+'。',
    '种子字段按原值、新值、原值变化。目标仍为 '+target+'，难度、路线和手感不动。改回后同输入得到原局面。',
    '不同种子可碰巧相同。若连续多组都无玩法差异，标记种子影响待查。'],
  retry:['分开记录局部和整关重试',
    '内部生成演练中给单处摆放 3 次、整关 2 次机会。保留失败种子 '+seed+'，另用 '+nextSeed+' 作对照。',
    '分开报告两种次数，任一预算用尽均有明确结果。失败样本不会冒用上一关的通过记录。',
    '3 和 2 是故意压低的测试预算。当前制作单不提供生成器重试开关。'],
  cap:['区分搜索中断和无解',
    '在同一局面用 50 和 500 个候选动作两档上限寻找完成路径，保留每次的按键和终局。',
    '找到方案要从头重放。达到上限仍有待查分支时标为未完成，不能报无解。',
    '仅完整列出合法状态、动作及截止条件后，穷尽才有排除力。两个上限是试验值。'],
  solution:['从一条完整解反查限制',
    '固定种子 '+seed+'，在'+rank+'难度重新尝试'+task+'，记下从零到 '+aim+' 分的操作和剩余预算。',
    '至少一条不借撤销的路线在预算内达标。按同样顺序复走时可再次达标。',
    '成功路线只证明有解。旧路线失败后需另找方案，不能要求它仍是最短解。'],
  push:['从终点倒查推箱站位',
    '给每只箱选一个空金圈。倒推最后一格，检查箱位及其后方站位，再从起点实际绕过去推。',
    '逐箱交付直到 '+aim+' 分。推入第一只后，剩余箱子的可站位置要重新计算。',
    '墙边静态检查会漏掉箱子互堵，必须在同一局按顺序完成。'],
  connect:['改布局后复查必经处',
    '按新布局'+task+'。'+form,
    '能从实际起点完成目标，不能隔着缺口或障碍获益。改动关键位置后重算合法范围。',
    '仅凭相邻或连通不能判胜。还要按当前规则核对方向、耗时和预算。'],
  quota:['核对可收集数量的上限',
    '以 '+aim+' 分为目标。逐项列出已完成数、还能取得的数量和无法取得的数量，再尝试'+task+'。',
    '按实际计分单位计算，已完成加剩余可得至少为 '+aim+'。同一物件不能重复记入可得数。',
    '配对按一对计。会再生的物件要按剩余时限和刷新规则计数。'],
  jump:['用真实按键验证跨度',
    engine==='quest'?'固定种子 '+seed+'。向同一目标助跑，提前或推迟一步起跳，记录是否碰到目标并能安全返回。':'固定种子 '+seed+'，选择落差最大的一段。起跳点前后各移一步，分别短按、长按，记录助跑和空中改向。',
    '至少一组能从真实起点起跳、落稳并继续'+task+'。由起点重放逐段接通，最终达成目标。',
    '单跳最大水平距离不保证连续平台可达。轨迹候选用尽时保留未验证标记。'],
  window:['找出真正有效的操作时机',
    '先完成一次「'+task+'」。保留此前输入，把关键按下或松开分别提前、延后 2 个模拟步再试。',
    '逐次记录成功、失手及动作反馈。至少保留一条有效操作，不能靠画面重合直接判成功。',
    '2 步只用于对照。两侧都成功时继续向外测，避免把采样间隔当作真实窗口。'],
  order:['用一笔完整订单验证产能',
    '先缺 1 件成品尝试交货，补齐后再'+task+'。记下每次的库存、钱、单数与剩余时间。',
    '缺货不得虚增收入。可接受的整单扣掉需求量，结算一次，单数只增 1。全局累计完成 '+aim+' 单。',
    i===0?'交完第 2 单须先扩建，核对扣除 2 份木料与 5 币后才能继续。':i===1?'报价超预算会换客且扣 4 秒。需分开记录缺货与拒单。':'只看仓库上限会遗漏原料再生、加工和移动耗时。'],
  price:['反推最后一次升级或投入',
    engine==='idle'?'从第 '+aim+' 层倒推所需晶石和现金，确认扩仓前后能否放下最后一笔晶石。':
    engine==='workshop'?'以同一笔可用资金，分别试立即升级和再备一批货。核对余款、原料、产能和能否继续履约。':
    engine==='settle'?'把最后一处建筑的成本先留出，再按同一顺序建设。逐次核对余款和新增供给。':
    '逐站记录选择前后的资源，先为末站留出消耗，再比较中途两种安排。',
    '列出至少一条在预算内达标的顺序。每步按当时的报价和可用量算，不能先花未来收入。',
    '容量足够只说明能存下。不能据此推断生产速度、购买力或回本时间。'],
  deal:['逐张核对抽牌和弃牌去向',
    deckCase+'每次比较手牌、余堆和弃牌的实例总数。',
    ['出牌与回收不改变牌组总量，余能等于起始能量加实收减支出。','替换后总数不变且旧实例消失，加牌后恰好多 1 张。','牌组总量守恒。连锁奖励只在符合顺序时兑现，额外亮度可对账。'][i],
    '同名牌要分实例。暂时不能出的新牌仍属手牌，可回收也不等于付得起费用。'],
  story:['查每个分支有没有合法后续',
    '两局走到同一选择点，分别尝试两个选项。记录资源改变和下一步还能执行的动作。',
    '每条分支都能继续、明确结束或给出恢复办法。至少一条完整路线能'+task+'。',
    '允许失败结局。当前可点不代表后续可达，也不能静默替作者决定。'],
  complete:['把完成条件与额外奖励分开',
    extra?'目标设为 '+aim+'。分别做只够基础分、基础与进阶同时达标的两局，记录结算前最后一次有效选择。':
      '目标设为 '+aim+'。在还差一次有效进展时，先做无效动作，再实际完成「'+task+'」。',
    extra?'已启用进阶时，只够基础分应提示进阶未完成。两项都达成才能判胜，重开清空两项进度。':
      '无效动作不能直接判胜。结局只结算一次，重开不带入上一局进度。',
    extra?'仅用于支持进阶目标的路线。额外条件按制作单核对，部分动作可提前满足进阶。':
      '一次操作可能连消或产生多分，按实际得分核对。'],
  replay:['按模拟步复现第一处分歧',
    '记录种子 '+seed+' 和完整配置，按模拟步保存按下、持续和松开。重开后从头重放至首次得分及结局。',
    '同版本同配置应重现首个得分步、分数和结局。若有差异，保留第一个不同的步和对应输入。',
    '视频时间不能代替输入流。改手感后只要求各版本内部可复现，不能假定旧操作仍能赢。'],
  undo:['撤销后复查重叠改动',
    engine==='logic'?'记下局面、角色和余步。走两步，短按一次撤销，再换方向走。':
      '保存原配方，连续两次修改同一项。恢复修改前的值，再从原配方改另一项。',
    engine==='logic'?'只退回最后一步，余步和受影响的格子一起恢复。新走法不能叠加已撤销的进度。':
      '原值和未改项目保持完整。第二条改版不能继承已撤回的修改。',
    engine==='logic'?'在未结算时测试，长按会重开。提示动画和耗时可继续。':'若没有逐步撤销，手工恢复原配方。此项不承诺编辑器提供撤销栈。'],
  preview:['试算不能写进正式进度',
    '先另存原配方，再预览一次改版并取消，重新打开原配方。从零执行同一组操作。',
    '原配方、起始资源及首个有效动作的结果与预览前一致。未确认方案不能覆盖原版。',
    '检查可恢复的配置和进度。临时动画、预览光标与显示时间可变化。'],
  branch:['接手后保留原版',
    '留好种子 '+seed+' 的原文件。导入副本，只换为 '+nextSeed+'，另存后关闭，再分别打开两份文件。',
    '两份各自保留正确种子，其他配置相同。用原文件能重现原局，副本可独立试玩。',
    '单机副本只验证本地可恢复性，不推断云端版本、合并或撤回他人文件。'],
  pack:['逐件核对离线交付',
    '仅在本地准备 '+seed+' 与 '+nextSeed+' 两份配方，分别导出到不同文件名。按清单逐个断网打开并重开。',
    '计划 2 件、可打开 2 件，种子与清单逐一匹配，目标都为 '+target+'。空包、漏项或同名覆盖均不通过。',
    '文件出现不保证能玩。这里只验本地成品，不触发发布或证明整批能通关。'],
  failure:['夹入失败项再回到上一版',
    '保留上次通过的清单，在内部演练副本中加入一条缺失配置。逐项记通过或失败，再用旧清单重开。',
    '夹错的一批不能整体标为通过。指出失败项，上一批仍可打开。修正后重验同一条再核整批。',
    '失败状态与本地回退分开核对。不能据此声称已部署或可远程撤回。']
  }
  const preferred=focus==='difficulty'&&engine==='logic'?['solution']:focuses[focus]||[]
  const chosen=[...new Set([...preferred,...pair,'seed'])].slice(0,3)
  return chosen.map((k,j)=>{
    const [name,steps,expect,limit]=cards[k]
    return {id:'author-'+k,name,do:(j===0?intro:'')+steps,expect,limit,source:proof[k]}
  })
}
