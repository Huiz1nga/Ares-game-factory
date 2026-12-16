// Open-loop keyboard policies. No title, source identifier, answer, private input or seed branch.
const item=(fields,policy,error,other={})=>({fields:fields.split(' '),policy,error,other})
export const registry={
  drive:item('offset speed distance lateralSpeed offRoad','R20 .8 LA16 .14 L12 .16 R19','可能错过弯心，位移不代表过门'),
  jump:item('x y vx vy jumps landings platform','RA15 R22 .5 RA9 R23 L13 .5','长按可跨空，也可能提前落下'),
  fly:item('x y z vx vy speed misses','UR14 .8 DA16 .12 L19 .5 UA15','转向和加速不保证对准航门'),
  traverse:item('x z vx vz fuel dashes visited','UA20 U18 .12 R28 .13 LA16 .20','未按目标导航，补给可能未触发'),
  survive:item('x y hp shield gold dashes hits','RA12 D22 L22 UA14 .12 R18','移动和闪避可有效但未拾取'),
  circuit:item('moves peak tiles','A3 .15 R3 .14 A3 .18 D3 .18 A3 .12','能转不等于连通，重复受冷却影响'),
  story:item('committed stock turns history revisions','R3 .22 A4 .27 A4 .39 L3 .19 A4 .25 A4 .35','预览、提交和改口处在不同阶段'),
  workshop:item('raw goods picked batches produced shipped coins','A4 .24 R4 .20 A4 .28 R4 .22 U4 .10 A4 .14','短段可能只完成备料'),
  tactics:item('turn hp unit lamps land lit denied','R4 .13 A3 .22 U4 .13 A3 .23 L4 .18 A3 .20','空过一回合也是行动，不能算布局成功'),
  deck:item('energy light plays generated recovered swaps additions','D4 .12 A4 .26 R4 .18 U4 .12 A4 .31','可能只回收，组牌要更长时间'),
  collect:item('board turn hp loose done album','A4 .15 R3 .15 A3 .18 D3 .18 A3 .18 L4 .14 A3 .16','错放扣心也算输入影响，需另看正向进度'),
  duel:item('hp lane x jumps dodges attempts charge','R15 .31 L13 .28 A4 .15 R14 .20 A4 .11','时窗错过会漏拍或掉心'),
  pulse:item('hits misses lives combo holding attempts','.143 A55 .17 A3 .32 A3 .19','固定音乐时钟，首拍与长度依难度而变',
    {switch:'.143 L3 .33 R3 .33 L3 .33 R3 .16',pulse:'.143 A3 .33 A3 .33 A3 .33 A3 .16'}),
  stealth:item('x y steps mail lives exposed','R26 .26 D19 .12 A3 .20 L24 .22 U20','等待和移动都重要，未靠近信箱时不能投递'),
  quest:item('team x height stamina jumps fruits stars experience','A4 .20 R21 RA11 R30 .12 RA11 R24','选队后才进入移动段'),
  idle:item('coins ore crystals invested builtCost actions taps bursts','A4 .9 A4 .14 R4 .20 A4 .18 R4 .20 A3 .27','自动产出必须扣除静置基线'),
  sport:item('shots hp velocity ball player attempt','R9 .9 A34 .48 L12 .14 A46 .50','蓄力松开不保证命中，回球走另一节拍',
    {switch:'L23 .32 R15 RA5 .24 R20 .24 L13 LA5 .32'}),
  merge:item('moves cleared refills board chain earned','A3 .10 R3 .12 A3 .24 A3 .12 D3 .14 A3 .22 A3 .10 L3 .12 A3 .25','尝试交换可能无效，不数光标和选择',
    {pulse:'A4 .10 R4 .12 D4 .12 L4 .13 A4 .29'}),
  settle:item('placed replaced removed tiles money output population','A4 .19 D4 .18 A4 .26 R4 .23 A4 .17 U3 .18 A4 .31','打开菜单不算建成'),
  logic:item('player turn rewinds boxes lit presses','R4 .15 U4 .17 A4 .18 D4 .15 L4 .18','移动和撤销不表示解出机关'),
  dispatch:item('dispatches recalls transfers stock used misses','L3 .14 A3 .20 R3 .12 A3 .26 R3 .19 D3 .26 U3 .15','错过订单也可能改变库存'),
  deduce:item('proof errors lives clean lastDelivery','R3 .18 A3 .24 D3 .15 L3 .14 A3 .29','交叉核对失败不能冒充推理正确'),
  construct:item('stock placed removed refunds built connected water','A3 .15 R3 .15 A3 .19 A3 .17 D3 .13 A3 .15','搭建和退料不等于交付'),
  expedition:item('x y airUsed load dives cargo returns rescues saved stock','D26 DL19 .4 A4 .8 U29 UR15 .34','接近方向不保证采集，未卸货不计得分'),
  aim:item('x y captured clicks misses streak','R18 D13 .6 A3 .17 L17 U12 .7 A3 .21','准星移动与拍摄成功分列')
}
export const patterns=['sweep','switch','pulse']
export const worlds=['alpine','ink','neon','dusk']
export const modes=['original','auto','lockPlay']
export const trialFrames=270
export function tape(engine,pattern){
  const item=registry[engine]
  if(!item||!patterns.includes(pattern))throw Error('unregistered policy')
  const unit=(item.other[pattern]||item.policy).split(' ').flatMap(t=>{
    const [,keys,n]=/^([LRUDA]+|\.)(\d+)$/.exec(t)
    const bit=[...keys].reduce((m,k)=>m|({L:1,R:2,U:4,D:8,A:16,'.':0}[k]),0)
    return Array(Number(n)).fill(bit)
  })
  return Array.from({length:trialFrames},(_,i)=>unit[i%unit.length])
}
// Public deterministic factorial coverage, never a catalogue draw.
export function fixtures(){
  return Object.keys(registry).flatMap((engine,i)=>patterns.map((pattern,j)=>{
    const index=i*3+j,world=worlds[(i+j)%4],feel=['snap','flow','weight'][(i+j)%3]
    const look=[null,'paper','spectrum','pixel','deep'][index%5]
    const grade=['#21323e','#7d5f4b','#f7cb83',29,47,44,12]
    return {engine,pattern,world,feel,seed:271,target:5,difficulty:'normal',
      tempo:['watch','steady','quick','strike','think','relaxed'][(i+2*j)%6],...(look?{look}:{}),
      ...(look==='spectrum'||look==='deep'&&i%2?{grade}:{})}
  }))
}
export const limits=Object.freeze({frames:[0,30,60],oldMin:20,oldDistance:.25,
  longMark:18,marksMin:14,markNovel:.13,rasterMin:32,contrast:20,novel:.12,minTiles:3,pairedFrames:2})

