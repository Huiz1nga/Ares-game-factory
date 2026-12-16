// 每行固定为同一引擎的 sweep、switch、pulse 和共用边界。顺序与来源身份无关。
const routes={
  quest:['接一份旅途委托，再跳起采果摘星','招募伙伴，在下一站选两人同行','花队伍经验训练伙伴，蓄一次双收技能','只有浮岛短途与同伴经验，没有技能树、完整任务线或职业体系。'],
  duel:['连续换台闪躲预警，攒满能量回弹','看方向避开预警，转身把铃送向接收圈','看收圈时机，按键弹回星铃','只取预判和按键回应，换台与回铃为本局设计，没有原作招式、伤害和对战。'],
  survive:['沿场边绕开追兵，再拾取光团','闪避追兵，穿到另一侧选光团','躲开分批增援，找空隙收集光团','只取俯视走位与拾取，没有攻击、装备、长线养成或原作敌人。'],
  tactics:['占领相邻地块，夺回格子切断藤蔓','走格换位，到预告地点拦截影兽','在路旁选点布灯，覆盖来路护住种子','单人回合棋盘，只控制落点，没有军团指挥、即时战斗或多人协作。'],
  settle:['在相邻地块建水塔、住房和公园吸引居民','选址建风塔、矿场和工坊，相邻联网才生产','花树放在房屋左右，池塘放上下，连成街景','只有十五格，邻接规则为本局设计，没有完整城市经济、开放编辑器或复杂建筑。'],
  workshop:['采木加工，投入木料建仓扩产','进货烘焙，给顾客报价出售，再添炉','采果榨汁，按库存选订单交付','只经营单一作坊，没有完整生产链、多人交易、原作配方或员工系统。'],
  idle:['升级自动采矿和熔炼设备，用产出扩建','调配矿炉动力，选时机卖晶再建楼','连续点击蓄力触发爆发，再投入建楼','只在本局生产，没有真实市场、离线收益或跨局成长。'],
  story:['在两人间选择帮助对象，信任改变结局','核对纸条线索，排除错误去向','在不同分支交换和消耗物资，决定末站用途','只有短篇原创选择，没有原作剧情、人物、自由对话或完整交易系统。'],
  traverse:['徒步找路，在金灯旁停步点亮','从障碍两侧绕行，寻找下一盏灯','在长短路段择时冲刺，找蓝泉补给','只取陆上找路与补给，没有车辆、战斗、海图或开放地图。'],
  stealth:['避开巡游光区，绕到街角投信','藏进阴影，在两处停步盖印后投信','等灯熄灭再从屋脊穿过','只有灯光视野与单人绕行，没有原作潜入剧情或多人配合。'],
  logic:['绕到箱子背后，把箱子推入金圈','按序踩踏板，借交替通断的桥找路','预判滑行停止位置，停进金圈','限于格子机关和次序，没有自由物理、完整迷宫或原作谜面。'],
  circuit:['逐块旋转石片，接通光路','转动联动齿轮，兼顾分支光路','移动整列，接通金蓝两条光路','只演示有限线路的空间操作，没有原作装置或电路仿真。'],
  deck:['回收能量，让手牌循环','从三张进阶牌里选一张加入或换入牌组','安排三种手牌次序打出连锁','仅有短局资源牌，没有原作卡牌、战斗规则和完整牌池。'],
  collect:['将配套摆件放到指定家具旁','拿起放错的物件，换回对应的列','移开前排同款配对，露出后排','只有局部摆放或整理，没有建造房屋、自由装修或捕捉养成。'],
  merge:['交换相邻果子，横竖凑三消除','将同种同级的果子合成高一级','沿邻格连接同类果子消除','只有小盘面合并消除，没有完整关卡、配方和道具。'],
  drive:['左右控制车辆转向，沿长弧过门','连续反向过弯，调整路线','在疏密变化的弯道间调整转向','固定路线自动前进，没有车辆改装、漂移评分或开放路网。'],
  fly:['上下左右控制飞行，沿弧线穿门','左右折返并调整高度穿门','穿过疏密变化的航门','只有空中转向与穿门，没有座舱、经营、战斗和飞行物理模拟。'],
  jump:['向前连续起跳，在平台间摘星','换向折返，跳到更高的平台','控制跳跃高度，越过不同宽度的间隔','只有平台移动与起跳，没有原作关卡、追逐或特殊身法。'],
  aim:['移动取景框，跟住飞鸟再拍下','观察遮挡，趁目标露出时取景','按编号移动取景框，逐个拍下星点','只有观察、跟随与摄影，没有原作战斗或开放世界拍摄。'],
  pulse:['按住长音再松手，踩准音符落点','按左右方向接住对应轨道音符','看星点靠近时按节拍轻点','只演示原创旋律的节拍输入，没有原曲和舞蹈动作。'],
  sport:['瞄准球门蓄力，松开踢球','跑到落点，择时回击网球','控制推球方向与力度，让球滚入洞','单人球场练习，没有球队经营、联赛和联机对战。']
}
export const transfers=Object.fromEntries(Object.entries(routes).flatMap(([engine,row])=>
  ['sweep','switch','pulse'].map((pattern,i)=>[engine+'.'+pattern,{engine,pattern,change:row[i],limit:row[3]}])))

// code、目标、借用动作、重合程度。partial 仅取其中一个步骤，不能自动视为作者接受。
export const rules={}
function group(route,entries){
  for(const [code,cue,strong=false] of entries){
    if(!transfers[route]||Object.hasOwn(rules,code))throw Error('规则表重复或目标有误 '+code)
    rules[code]={...transfers[route],cue,confidence:strong?'strong':'partial'}
  }
}
group('quest.sweep',[['job','接取委托任务']])
group('quest.switch',[['party','挑选成员组成队伍',true],['hire','招募角色加入阵容'],['swapTeam','替换出场队员',true]])
group('quest.pulse',[['train','训练同伴提高能力',true],['skill','提升角色能力'],['talent','取得新能力'],['xp','分配经验或技能点'],['stamina','管理体力或安排休息']])
group('duel.sweep',[['chainDodge','连续闪避后回应',true]])
group('duel.switch',[['counter','闪避或招架后反击',true],['readMove','观察对手动作预兆']])
group('duel.pulse',[['parry','招架或反弹来袭动作'],['respond','主动格挡或招架']])
group('survive.sweep',[['evade','走位避开追击']])
group('survive.switch',[['dodge','走位闪躲危险'],['dodging','主动闪避来袭动作'],['bullet','移动躲开密集弹幕']])
group('survive.pulse',[['wave','躲过一波波来敌']])
group('tactics.sweep',[['claim','占领或扩张地盘'],['land','逐格争夺领地',true]])
group('tactics.switch',[['position','安排战术站位'],['block','派角色守住据点'],['grid','在格子上移动换位',true]])
group('tactics.pulse',[['tower','选点布置防御塔',true],['defense','部署防守设施']])
group('settle.sweep',[['city','建造城镇或聚落'],['town','规划住宅或市政设施',true],['houses','建造住宅']])
group('settle.switch',[['base','建设或扩建基地'],['powerGrid','建设供电设施'],['facility','选址建造生产设施']])
group('settle.pulse',[['garden','布设房屋或户外景观'],['district','安排街区与景观布局',true]])
group('workshop.sweep',[['capacity','扩建生产设施'],['lumber','采集或加工木材']])
group('workshop.switch',[['sell','出售货品'],['price','调整出售价格',true],['retail','进货和卖货',true],['merchant','开店经营商品']])
group('workshop.pulse',[['orders','制作餐食或处理订单',true],['deliver','完成顾客订单'],['harvest','采收作物'],['process','把原料加工成产品',true]])
group('idle.sweep',[['auto','让生产流程自动运转',true],['factory','升级生产设备']])
group('idle.switch',[['priority','调配生产资源'],['balance','平衡多条生产线',true],['market','向市场出售商品']])
group('idle.pulse',[['tap','连续点击积累资源']])
group('story.sweep',[['choices','选择影响故事发展',true],['branch','作出故事抉择'],['dialog','选择对话回应'],['help','选择帮助或支持谁'],['trust','通过选择改变人物关系',true]])
group('story.switch',[['clues','比对或分析线索']])
group('story.pulse',[['barter','用手中物资交换所需物品'],['ration','在分支间权衡有限物资']])
group('traverse.sweep',[['foot','步行穿越场景'],['path','寻找可通行的路']])
group('traverse.switch',[['detour','绕开障碍或另寻路线'],['navigate','在复杂地形中找路']])
group('traverse.pulse',[['supply','沿途寻找补给']])
group('stealth.sweep',[['sneak','潜行绕过警戒区域',true],['avoidSight','避开视线或侦察']])
group('stealth.switch',[['shadow','在阴影中藏身',true]])
group('stealth.pulse',[['patrol','等待空隙通过巡逻区',true]])
group('logic.sweep',[['push','推动箱子或方块',true]])
group('logic.switch',[['switches','触发开关改变通路',true],['plate','操作机关或踏板']])
group('logic.pulse',[['slide','在冰面滑动到停点',true]])
group('circuit.sweep',[['rotate','旋转拼块接通路径',true],['pipes','拼接路径或管线']])
group('circuit.switch',[['gear','转动联动齿轮',true]])
group('circuit.pulse',[['shift','移动整行或整列']])
group('deck.sweep',[['mana','使用卡牌时调配能量',true]])
group('deck.switch',[['deck','组建自己的牌组',true],['draft','选牌加入或调整牌组',true]])
group('deck.pulse',[['combo','安排出牌次序或组合',true],['card','打出手牌']])
group('collect.sweep',[['furnish','布置家具或室内摆件',true]])
group('collect.switch',[['sort','整理摆放物件']])
group('collect.pulse',[['pair','寻找相同物件配对',true]])
group('merge.sweep',[['three','凑齐同类三枚消除',true]])
group('merge.switch',[['merge','合并同类物品升级',true]])
group('merge.pulse',[['link','连接相邻同色物件',true]])
group('drive.sweep',[['drive','亲自操控车辆行驶']])
group('drive.switch',[['corner','驾驶车辆转弯过弯',true]])
group('drive.pulse',[['slalom','驾驶车辆穿过障碍']])
group('fly.sweep',[['pilot','亲自控制飞行方向']])
group('fly.switch',[['glide','在空中飞行或滑翔']])
group('fly.pulse',[['ring','飞行穿过检查点',true]])
group('jump.sweep',[['jump','连续起跳或跳上平台',true]])
group('jump.switch',[['ascend','连续跳向更高落点',true]])
group('jump.pulse',[['gap','跳过断口或障碍',true]])
group('aim.sweep',[['photo','追踪或拍摄目标']])
group('aim.switch',[['hidePhoto','寻找隐蔽目标']])
group('aim.pulse',[['sequence','依次拍下指定目标',true]])
group('pulse.sweep',[['hold','按住并释放长音',true]])
group('pulse.switch',[['lane','按音轨方向输入',true]])
group('pulse.pulse',[['beat','按音乐节拍点按',true]])
group('sport.sweep',[['goal','把足球踢向球门',true]])
group('sport.switch',[['tennis','回击网球',true]])
group('sport.pulse',[['golf','瞄准球洞推球',true]])

