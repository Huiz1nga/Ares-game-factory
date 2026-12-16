// Offer an explicitly named simplification. The descriptive source tag stays design-only.
// No title, priority or option is selected on behalf of an author.
const patterns=[
 ['play','grid','play',['探索','迷宫探索'],'把探索简化为方格寻路','在方格中寻找晶石、绕过裂石。仅借探索和规划路线的动作。'],
 ['play','route','play',['竞速','自由驾驶','开放道路'],'把驾驶取舍简化为选路控速','在岔道选择方向和速度，驾驶滑翔机穿环。'],
 ['play','garden','play',['农业模拟','农场模拟','农场管理','种田'],'把农场经营简化为采收配货','采收水果、对照订单装篮并手动发货。'],
 ['art','mint','art',['治愈系','温馨惬意','田园风光'],'把温馨氛围转成柔和薄荷色','用明亮天空、柔和绿调和浅色界面表达亲切感。只取色彩，不套用原作人物和场景。'],
 ['art','ink','art',['水墨画','水墨','黑白'],'提取黑白墨线','用灰墨山色、纸色底与朱色点缀表现轮廓。'],
 ['art','neon','art',['赛博朋克','霓虹'],'提取霓虹对比色','用深色背景、蓝紫和粉色光效表现夜景对比。'],
 ['feel','calm','play',['步行模拟','放松'],'提取从容行进的节奏','让玩家多一点准备时间。方格模式放宽步数，航道和配货延长操作时间。'],
 ['feel','brisk','play',['快节奏','节奏快'],'提取快速决策的节奏','缩短航道或配货的决策时间，方格模式减少步数。']
]
export function extendOptions(game,moments){
 for(const [kind,tag,from,keys,label,description] of patterns){
  if(moments.some(m=>m.kind===kind&&m.tag!=='unsupported'))continue
  const basis=game[from]?.find(x=>keys.includes(x))
  if(!basis)continue
  moments.push({id:game.id+'-option-'+tag,kind,tag,label,adapted:true,basis,description:'取自「'+basis+'」 · '+description})
 }
}
