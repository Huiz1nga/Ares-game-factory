// Human names and observable fields only. Repeated field names are local to the owning scene.
// Columns: scope description, then one action and its own public snapshot fields for sweep/switch/pulse.
const ledger={
 drive:['行驶线路','沿长弯过门|offset,nextGate','在连续反弯里换向|steering,curvature','按弯道间距调整加速|speed,boost'],
 jump:['平台落点','往前跳台摘星|x,landings','折返跳到上一层|lastPlatform,nextX','改变跳高跨不同间距|vy,jumpKind'],
 fly:['飞行航线','调高度穿弧形航门|dy,gateIndex','换方向再调高度|dx,dy','按门距加速|distance,boost'],
 traverse:['行程燃料','找路停步补给|fuel,visited','绕路到泉边补油|springs,charging','选近路或冲刺|branches,spent'],
 survive:['移动和补给','走位避开追兵拾盾|shield,dodges','在两种补给间取舍|cores,speed','躲开成对的增援|foes,hp'],
 circuit:['光路棋盘','旋转单块接通光路|cursor,tiles','转动相连的齿轮|moves,tiles','移动整列接两条线|remaining,tiles'],
 story:['回信与旅途','决定帮谁再回信确认|people,memory','核对线索选择方向|clues,verdict','选择回应并承担物资消耗|options,stock'],
 workshop:['作坊库存','伐木加工后建仓|raw,level','给做好的货报价出售|order,coins','采果榨汁后交订单|batches,shipped'],
 tactics:['回合地图','占空地或摘花|land,buds','预判下一步再走格拦截|unit,intent','在路边放灯守住种子|lamps,life'],
 deck:['牌库和能量','回收一张牌换能量|energy,recovered','决定加牌或换掉旧牌|offers,swaps','按出牌顺序连锁|chain,plays'],
 collect:['物件位置','把一件物品放在指定对象旁边|board,request','调换错放的物品|board,loose','找到相同物件配成一对|selected,done'],
 duel:['反应窗口','连续闪避积攒回弹|charge,dodges','按预兆换向闪避|lane,aim','等到时机弹回能量|canReturn,beatOffset'],
 pulse:['音符轨道','按住长音再松开|holding,hits','分别接左右两轨|next,lastKey','跟单轨拍点轻点|next,lastDelta'],
 stealth:['投信路线','避开移动亮格投信|position,mail','在暗处停住盖印|pads,canPost','等灯灭再过屋脊|lamps,exposed'],
 quest:['远征队','接委托再起跳收集|mission,stars','出发前选旅伴|team,skills','训练或恢复体力|experience,stamina'],
 idle:['生产和投资','升级产线自动生产|mineRate,forgeRate','卖出产品再投资升级炉子|sold,furnace','积蓄连锁后扩建|charge,chain'],
 sport:['球路','瞄准并蓄力射门|aim,power','移动到落点回球|receive,player','调力度让球入洞|distance,hole'],
 merge:['消除棋盘','交换相邻果子凑成三枚|board,cleared','合并同级果子|board,destination','连起同类满足指定请求|wanted,earned'],
 settle:['城市地块','选地建公园和住宅吸引居民|tiles,population','连通基地的生产设施|networks,output','搭配住宅景观连成街区|homes,streets'],
 logic:['机关棋盘','绕到箱子后面推入目标|boxes,goals','按顺序踩踏板改变通路|lit,closed','预判滑行到哪里停下|player,current'],
 dispatch:['两名信使','两艇合运或分头送货|crew,assistTicks','在备料和装箱间改派|stock,transfers','看预告提前派船|upcoming,crew'],
 construct:['海岛地块','搭桥连接发货点|connected,docks','按轮廓搭拆岛形|shape,built','筑堤隔出水池|openSea,water'],
 expedition:['返航背包','留足氧气带货返回|air,cargo','两种贝一起交回或寄存|stock,load','赶潮采贝或花氧气撬壳|openSide,pried'],
 deduce:['线索与排除','对时后核对车程|clue,proof','比对图案和条纹|notes,proof','对照两条线的换乘记录|notes,options'],
 aim:['观察与拍摄','跟随轨迹抓拍|subject,captured','等目标露出再拍|visible,focus','按顺序连拍光点|points,streak'],
 relay:['双人轮流候选','换人后让另一位过桥|actors,plates,open,latched','到同一渡口交灯并付路费|canPass,handed,energy','两人轮流合拍划桨|landing,streak,rest']
}
const patterns=['sweep','switch','pulse']
const actions=new Map()
for(const [engine,[domain,...rows]] of Object.entries(ledger))rows.forEach((row,i)=>{
 const [text,keys]=row.split('|'),pattern=patterns[i],code=engine+'.'+pattern
 actions.set(code,Object.freeze({code,engine,pattern,text,domain,candidate:engine==='relay',observe:Object.freeze(keys.split(','))}))
})
export const actionsForPairs=Object.freeze([...actions.values()])
export function actionFor(value){
 const key=typeof value==='string'?value:typeof value?.engine==='string'&&typeof value.pattern==='string'?value.engine+'.'+value.pattern:''
 return actions.get(key)||null
}
