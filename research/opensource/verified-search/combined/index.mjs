// 浏览器制作单只需此文件。参数是自造试验条件，origin 单独标明原观察。
const refs={"input":["control-portability/input","https://github.com/lifajin/UnityInputReplay/blob/41da73ea49d8b623c5199c6c1e9a40eb4c36fef4/LetsBuild/Managers/RecordingManager.cs#L471-L495","MIT","https://github.com/lifajin/UnityInputReplay/blob/41da73ea49d8b623c5199c6c1e9a40eb4c36fef4/LICENSE","同一帧按事件类型和键去重。回放没有相应条目时，布尔量为假、浮点量为零，有条目则找最后一个。"],"beat":["ab/offset","https://github.com/naltinbas/VirtuosoCircuit/blob/9770fa94058175cc8b986f25e294cbf0279ea185/src/app/Config.ts#L95-L109","MIT","https://github.com/naltinbas/VirtuosoCircuit/blob/9770fa94058175cc8b986f25e294cbf0279ea185/LICENSE","校准 100 BPM，排除偏差绝对值超过 180 毫秒的点，至少 12 点。按键判定档用净误差绝对值 35、75、120、165、200 毫秒。"],"vendor":["play-controls/vendor","https://github.com/seloc0des/godot-vendor-lite/blob/1a1e62238ed735b5dc6d647fab92c2338b803837/addons/vendor_lite/vendor_lite.gd#L96-L117","MIT","https://github.com/seloc0des/godot-vendor-lite/blob/1a1e62238ed735b5dc6d647fab92c2338b803837/LICENSE","示例用 -1 指代无限库存，非负值才按件数扣减。"],"preview":["regimes/reg-preview","https://github.com/virgoone/pixi-gomoku/blob/ea9cf9f8eaccb08fd775276cbad61344ced30c21/src/ui/BoardView.ts#L198-L212","GPL-3.0-or-later","https://github.com/virgoone/pixi-gomoku/blob/ea9cf9f8eaccb08fd775276cbad61344ced30c21/LICENSE","触控开启预览且该格合法时首点预览，再点同格提交，异格替换；预览初值 0.6，随后在 0.20 至 0.70 之间变化。"],"keys":["playbook/pb-232","https://github.com/jonathan-vallet/js13k-2024/blob/95cc8b7f3d049f1cdf13236786533f2af3ced7e5/src/js/20-character-movement.js#L1-L23","MIT","https://github.com/jonathan-vallet/js13k-2024/blob/95cc8b7f3d049f1cdf13236786533f2af3ced7e5/LICENSE","四个方向键去重入栈，撤销和重置在抬起时处理。"],"stick":["play-controls/stick","https://github.com/JuansesDev/priority-one/blob/4ec8a430935bbf8bdd97aac050b26559844416af/scripts/ui/virtual_joystick.gd#L7-L33","MIT","https://github.com/JuansesDev/priority-one/blob/4ec8a430935bbf8bdd97aac050b26559844416af/LICENSE","示例摇杆半径 120，中心 8 单位内不移动，分别记录触点编号与位置。"],"button":["playbook/pb-253","https://github.com/vibe-with-wyn/slime-dash/blob/c2fd4e86e1b7aa321ed3297502a340e6b456ee69/Assets/Scripts/MobileButton.cs#L14-L28","MIT","https://github.com/vibe-with-wyn/slime-dash/blob/c2fd4e86e1b7aa321ed3297502a340e6b456ee69/LICENSE","指针离开且按下对象匹配也释放。场景绑定 MoveSpeed 10 世界单位/s、jumpForce 25，左右同时按时右优先。"],"pickup":["play-controls/pickup","https://github.com/JuansesDev/priority-one/blob/4ec8a430935bbf8bdd97aac050b26559844416af/scripts/enemies/xp_pickup.gd#L6-L27","MIT","https://github.com/JuansesDev/priority-one/blob/4ec8a430935bbf8bdd97aac050b26559844416af/LICENSE","示例价值 1，吸引速度每秒 320 个场景单位。"],"walk":["play-controls/walk","https://github.com/PradeepGameDev/SimpleThirdPersonController/blob/af86d6b3e7bf07eb9ef34d1bfe94731a9a3d3817/Assets/SimplePlayerControllerExample/Scripts/SimplePlayerController.cs#L9-L19","MIT","https://github.com/PradeepGameDev/SimpleThirdPersonController/blob/af86d6b3e7bf07eb9ef34d1bfe94731a9a3d3817/LICENSE.md","示例步行 3、跑步 8、转向平滑系数 15、变速系数 10。"],"jump":["ab/rise","https://github.com/Miiyamoto255/rad-ish/blob/f2a3f956eba51dae6ed8d3a89aa98e56e2f49c0d/js/player.js#L111-L122","MIT","https://github.com/Miiyamoto255/rad-ish/blob/f2a3f956eba51dae6ed8d3a89aa98e56e2f49c0d/LICENSE","竖速负值、持续按住且没有截断跳跃时，重力系数乘 0.55。按下时先写缓冲，再扣本帧时长，剩余严格大于 0 才判断起跳。"],"steer":["transfer/d-wheel","https://github.com/mikenevermiss/midnight-grid/blob/9987524d2010721aebf12118deeca1807b2069cc/index.html#L433-L442","MIT","https://github.com/mikenevermiss/midnight-grid/blob/9987524d2010721aebf12118deeca1807b2069cc/LICENSE","有方向和松手跟随率分别 6.5 与 10 每秒，速度绝对值达到 13 场景单位每秒时转角系数减半。固定步 1/60 秒。"],"order":["scale/market-lot","https://github.com/e308js/e308/blob/e9840d9dc2152f4a56993dc287bd08ff20399450/games/wireworks/src/economy.ts#L95-L116","MIT","https://github.com/e308js/e308/blob/e9840d9dc2152f4a56993dc287bd08ff20399450/LICENSE","三档按钮卖 20、10、5 件，单价 2、5、12 币，需求消耗为整单 5、10、20 点，需求不足可拒绝。"],"queue":["play-controls/queue","https://github.com/grgy078033/godot-simulation-plugins/blob/db6544be1dc388d2e29bdb725993e1b2dbf05b16/restaurant-customer-queue/addons/restaurant_customer_queue/restaurant_queue_manager.gd#L93-L115","MIT","https://github.com/grgy078033/godot-simulation-plugins/blob/db6544be1dc388d2e29bdb725993e1b2dbf05b16/LICENSE","一次处理一位，顾客与桌位要同时确认。"],"repeat":["scale/repeat-turn","https://github.com/toukay/sokoban/blob/ecb9e582ec742f30e530e230b4b94f28256d4c64/Assets/Scripts/PlayerMovementController.cs#L16-L32","MIT","https://github.com/toukay/sokoban/blob/ecb9e582ec742f30e530e230b4b94f28256d4c64/LICENSE","首次移动后长按等待 0.4 秒，再每 0.2 秒重复，输入改变会重设。"],"turn":["scale/turn-quota","https://github.com/boardgameio/boardgame.io/blob/47adef2b46e375999931209ba7b41e9654c506e1/src/core/flow.ts#L547-L559","MIT","https://github.com/boardgameio/boardgame.io/blob/47adef2b46e375999931209ba7b41e9654c506e1/LICENSE","常规结束回合受最少动作数约束，已行动次数达到已设最大值时结束。"]}
const stages={
  circuit:['转一块石片','转一组齿轮','下移一列'],
  merge:['交换相邻果子','合并同级果子','连起同色果子'],
  settle:['选地再选设施','选地后连接供能点','在街边安放建筑'],
  collect:['选择空位放置','选原位归还','选择一对相同物品'],
  construct:['搭一格桥','种一格草','围一格堤'],
  tactics:['选青地扩张','选红圈拦截','选位置放灯'],
  deck:['出牌或回收','出牌再决定加牌或替换','依次出牌触发连锁'],
  story:['回应同伴','选择去向','选择物资用法'],
  idle:['选矿炉升级','切换生产优先级','点按蓄力'],
  workshop:['伐木锯板后发货','进货烘焙后报价','采果榨汁后交单'],
  dispatch:['派艇送件','派艇备料或装箱','依风向改派'],
  deduce:['核对时间票','核对图案票','核对换乘票']
}
const points={circuit:'石片',merge:'果子',settle:'地块',collect:'格子',construct:'可建格',tactics:'可选格',
  deck:'卡牌',story:'信笺',idle:'设施',workshop:'工位',dispatch:'岛屿',deduce:'票据'}
const moves={drive:'加速',jump:'跳跃',fly:'加速',survive:'闪避',traverse:'冲刺',stealth:'投信',aim:'拍摄',duel:'回弹',quest:'跳跃'}
function make(key,device,title,action,parameter,test,risk){
  const [id,source,license,licenseUrl,origin]=refs[key]
  return {id,device,title,action,parameter,test,risk,source,origin,license,licenseUrl,
    limit:risk,sources:[source]}
}
export function adviceFor(config,device){
  if(!config||!['touch','keyboard'].includes(device))return []
  const {engine:e,pattern,feel}=config
  const p=['sweep','switch','pulse'].indexOf(pattern)
  if(typeof e!=='string'||p<0)return []
  const t=device==='touch',who=t?'触屏':'键盘',out=[]
  function add(key,name,act,par,test,risk){
    out.push(make(key,device,who+' · '+name,act,par,test,risk))
  }
  const space=t?'动作钮':'空格'
  if(e==='pulse'||e==='sport'){
    const music=e==='pulse',dual=p===1
    const control=dual?(music?(t?'左、右两个方向钮':'左、右方向键'):(t?'回击钮':'空格')):space
    const hold=!dual&&(!music||p===0)
    const title=music?['长音松手','左右换轨','单点按拍'][p]:dual?'到位回击':'蓄力松手'
    const how=dual?(music?'轮流用'+control+'接各自轨道。':'先左右移动到落点，再按'+control+'。'):hold?
      '按住'+control+'，只改变松开的时机。':'跟拍按'+control+'，两次轻点之间彻底松开。'
    add('input',title,how,hold?'同一起按帧，分别提前 3 帧与准时松开。':'对照两次独立按下与一次持续按住。',
      hold?(music?'核对长音尾端判定与连击。':'核对力度与落点，松开只结算一次。'):
      dual&&music?'左右各按一次。单边长按不能替另一轨得分。':'按住跨过两次机会，检查是否误算第二次。',
      '按下、保持、松开要分开记录。有效窗口以本局为准。')
    if(music)add('beat','单独测节拍偏差','每次只换一种输入设备，静音跟随同一组可见落点。','固定 6 个落点，分别早、晚 2 个模拟帧。',
      '把偏早和偏晚分开统计，换设备时保持速度不变。','小样本只供定位。不要套用其他音乐的判定窗。')
    return out
  }
  if(e==='expedition'){
    add('vendor','采贝与卸货分开',t?'点贝采集，再点船返航，等金环合拢。':'方向键游近，空格采贝，回船停稳等金环合拢。',
      '分别在尚有 1 个空位与已满时尝试采贝。','核对背包、贝壳和入账，满载不能吞掉未装入的贝。','只借容量检查。本局没有退款或商店。')
    return out
  }
  if(e==='logic'){
    add(t?'preview':'keys',['推箱后撤销','踏板后撤销','滑停后撤销'][p],
      t?'点亮起的方向预览。移动完成后轻点撤销区。':'按一次方向键，停稳后短按空格撤销。',
      '先走 1 步再撤销 1 次。','检查角色与箱子或机关一起回退，滑行按整段回退。','连续移动途中不计第二次确认。不要把长按重置混入撤销对照。')
    return out
  }
  if(Object.hasOwn(moves,e)){
    const name=moves[e],stick=['fly','survive','traverse','aim'].includes(e)
    const axes=['drive','jump','quest','duel'].includes(e)?'左右':'方向'
    if(t&&stick)add('stick','移动时'+name,'首指拖动方向，第二指按“'+name+'”再抬起，最后松开首指。',
      '模拟半径 48 CSS 像素，从静止分别拖 10 和 12 像素。','前者不启动，后者启动。第二指抬起不应清方向，首指取消后归零。','只适用于浮动方向控制。半径随画布变，回中与启动门槛也不同。')
    else{
      const direction=axes+(t?'钮':'键'),button=t?'“'+name+'”':'空格'
      add(t?'button':'keys',axes+'与'+name,
        (e==='quest'?'进入移动段后，':'')+'按住'+direction+'，短按'+button+'后只松开'+button+'。',
        '方向保持 12 帧，中间动作只按 1 帧。','检查动作释放不清掉仍按着的方向。两者都松开后不得残留按键。',e==='stealth'?'靠近信箱才会投信，远处未投出不能判成漏键。':'惯性运动可以继续，不能把位移当作输入残留。')
    }
    if(e==='survive')add('pickup','闪避掠过光团','对准同一光团，分别正常移动和闪避经过。','每条路线只检查 1 个光团。','比较是否实际接触，首次取得后再折返，不得给同一物重复加分。','只核对拾取结算，不预设本局有吸附速度。')
    if(e==='traverse')add('walk','冲刺后停灯','朝同一盏金灯冲刺，先松冲刺再松方向。','两次松方向间隔相差 6 帧。','核对停步位置、灯油和到站判定。','示例速度与本局单位不同，不用原速度预测停点。')
    if(e==='jump')add('jump','控制跳高','从同一平台起跳，起点和移动方向不变。','跳跃分别按 3 帧与 15 帧。','比较最高点与落脚处，松开后不应再起跳。','先排除碰顶。上游的重力倍率并非本局参数。')
    if(e==='drive')add('steer','回正与反打','同一弯前先按左，分别松开或直接按右。','左转 12 帧，比较此后 6 帧。','记录过门位置与方向恢复，避免回正被当成反打。','保持车速和路线一致再比较。')
    return out
  }
  if(!Object.hasOwn(stages,e))return []
  const title=stages[e][p]
  const key=e==='deduce'?'左右选票，上下换步，空格核对':
    e==='dispatch'?'左右选岛，空格派艇，下键改派':
    e==='workshop'?'左右选工位，上下选订单或报价，空格确认':
    e==='idle'&&p===1?'左右选择，上下调优先级，空格确认':
    e==='deck'?'左右选牌，空格确认，向下切回收':
    e==='circuit'&&p===2?'左右选列，空格移列':
    e==='story'||e==='idle'?'左右选择，空格确认':'方向键选择，空格确认'
  const tap=e==='deduce'?'点票核对，点上方笔记换步':
    e==='dispatch'?'点岛派艇，无闲艇时再点改派':
    e==='circuit'&&p===2?'点一列下移':e==='circuit'&&p===1?'点联动齿轮':
    e==='story'?'点信笺查看后果，再确认':
    e==='idle'&&p===1?'用上下钮切换优先级，再点选设施':
    '点一个可用的'+points[e]
  add(t?'preview':'input',title,(t?tap:key)+'。分别试一次短按和持续按住。',
    '同一位置，分别按 1 帧与 12 帧。',e==='story'?'查看后果与最终确认必须分两次触发。':
    '核对选中项和提交次数。一次按下不能代替两次确认。',t?'只查提交次数，不要求照搬上游双击规则。':'只查动作提交，方向长按连移应另测。')
  if(e==='workshop'){
    if(p===1)add('vendor','报价被拒时保留库存','同一批糕点分别报高价和低价。','对预算 4 的顾客，分别报 7 和 4。','高价被拒时不交货、不收款，低价可成交。','拒单可能扣时间并换客，比较时要从同一份订单重开。')
    else add('order','大单前先看库存','先备 1 份成品，分别选择大单和小单。','大单需 2 份，小单需 1 份。','大单不足不扣货，小单交付一次。','在未被扩建条件拦住的工位操作。外部示例的需求点并非本局资源。')
  }
  if(e==='dispatch')add('queue','满员时明确改派','先派完两艇，再尝试改派一艇。','2 艘艇，0 艘空闲。','核对改派前后的归属，同一艇不能同时做两项工作。','只借分配前检查的原则，不要求岛屿按排队顺序处理。')
  if(e==='deduce'&&!t&&['snap','flow','weight'].includes(feel))add('repeat','翻票不能代替核对','按住右键，出现连翻后松手，全程不按空格。',
    '连翻等待约 '+({snap:183,flow:300,weight:417})[feel]+' 毫秒，按局内时间计。','只更换选票，不应扣印泥或增加核对进度。','节奏设置会改变实际等待时长，不能拿墙钟直接比。')
  if(e==='tactics')add('turn','合法落子才推进',t?'先点一次不可用格，再完成一次有效布局。':'先尝试确认一个不可用格，再完成一次有效布局。',
    '1 次无效输入与 1 次合法行动。','核对回合与可用资源，不能重复结算。','单人布局只查回合推进，不添加第二位玩家。')
  return out
}
// 兼容制作单旧卡片的 test / limit / sources，不丢试验条件。
export function transferFor(config,device){
  return adviceFor(config,device).map(c=>({...c,test:c.parameter+' '+c.test}))
}
