// 面向作者的独立建议表。以下都是待验证改法，不宣称组件已实现。
const options={
 aim:['signal','先点亮近灯或远灯','余下照明拍数','下一轮可见落点数','把灯耗时调成相同，落点差应消失'],
 circuit:['bridge','把一段接头拨向旁支或主干','仍通电的接点集合','能开工的作坊数量','断开最后一段回路，旁边亮点不能冒充通电'],
 collect:['night','把托盘最后一格留给配对物或散件','已占槽位和待配物','下一轮能否直接凑齐一套','补一格空位，原本受阻的拾取应恢复'],
 construct:['bridge','拆一节便桥换木料或保留通路','可回收木和剩余连通边','下一笔送货可走的最短路','把拆除格改为非关键支路，里程差应消失'],
 deck:['night','用最后一张原料牌或留在手中','回流前可用原料与空位','次轮可完成的配方','保留同一抽牌序列，检查只改第一手的缺料情况'],
 deduce:['signal','先访船工或先问掌柜','已验证的通行凭证','后续可签收站点集合','只知道站名而没有凭证时不能凭猜测完成'],
 dispatch:['signal','先叫帮手或直接派一人','到岗时刻和在岗人数','到期时能交的订单等级','仅提前一拍关门，再看迟到队员是否被计入'],
 drive:['bridge','维护近路或绕去补货','补货后剩余里程预算','检查点前能交付的货量','把两路长度设成相同，隔离路程成本'],
 duel:['signal','先给同伴一拍提示或直接起舞','同伴入场时间','下一段合拍资格','同伴还在路上时按同一节拍，只能算独舞'],
 expedition:['bridge','回港卸货或继续下潜','负重与回程余氧','下一件货真正交付的机会','比较入袋、靠岸和完成卸货三刻的分数'],
 fly:['bridge','先穿上升气流或抄近路','出弯高度余量','下一处高门能否通过','压低下一道门，验证高度优势是否仍必要'],
 idle:['night','蓄满后爆发或保留蓄力','热芯库存','下一次扩仓是否能执行','固定余额，跳过爆发后重复升仓'],
 jump:['bridge','在平台铺垫脚板或保留木料','可攀高度和余木','下一座高台能否送达','保持起跳帧不变，只改垫脚高度'],
 logic:['bridge','把箱子压上开关或让开通道','通路开闭与可用箱数','下一件可送达的目标','撤回推箱，检查新通路是否同时撤销'],
 merge:['night','先合成熟果或留两个小果','果品等级和空格','下一单可用配料数量','订单改为只要小果，检验合并是否仍更优'],
 pulse:['signal','先给同伴一个引拍或直接起拍','剩余拍数与同伴就位拍','合奏段可接住的音符数','保留相同按键时间戳，只改变同伴到达时间'],
 quest:['signal','带向导或带采集伙伴','同行人的特长','下一站省路费或增加可采量','统一两人特长，检查只换姓名是否还影响结果'],
 settle:['bridge','路口铺路或改作仓库','相连地块与储量上限','下一批真正送达的材料','只统计可达仓库，断网孤仓不能白加产能'],
 sport:['signal','先安排接应或自己推进','接应到位时刻','下一落点是否有人接球','保持来球轨迹，只延后接应一拍'],
 stealth:['bridge','先探侧巷或直达邮筒','已知捷径与剩余时段','寄完信能否按时返家','封住侧巷，验证探路不再省返程'],
 story:['signal','先与谁同行','记住的第一位同行者','末章同一条路需要的油或绳','只交换首选同行者，检查末章得到帮助的路线是否对调'],
 survive:['night','把采集物立刻转成补给或暂存','可用补给与背包余位','下次休息能恢复多少行动时间','保持总采集量，比较转化前后可用量'],
 tactics:['signal','先照顾近苗或把工人派到远田','工人位置和抵达轮次','下一次浇水覆盖株数','统计已到岗人数，不把派出人数当作覆盖'],
 traverse:['bridge','绕去泉水或走近路','下一段剩余燃料与已用泉','能到达的下一站集合','绕回同一泉水，第二次不能重复增加燃料'],
 workshop:['night','扩建仓位或先接小单','可用材料和订单门槛','下一次能接的批量','保持原料一致但锁定仓容，比较大单资格']
}
export function engines(){return Object.keys(options)}
export function linkFor(config){
 const engine=config?.engine
 if(typeof engine!=='string'||!Object.hasOwn(options,engine))return null
 const [demo,decision,carry,later,control]=options[engine]
 return {engine,demo:demo+'.html',decision,carry,later,control,scope:'设计提议，请用同起点两条轨迹核对'}
}
// 输入来自本地记录者，字段必须是可比较的标量。reject 是证据不足，不推断玩法一定无关。
export function judge(a,b){
 const scalar=v=>typeof v==='string'?v.trim().length>0:typeof v==='boolean'||Number.isFinite(v)
 const usable=s=>s&&['start','first','carry','effect'].every(k=>scalar(s[k]))&&
   Array.isArray(s.follow)&&s.follow.length>0&&s.follow.every(scalar)
 if(!usable(a)||!usable(b))return {ok:false,reason:'缺字段或缺后续输入'}
 if(a.start!==b.start)return {ok:false,reason:'起点不同'}
 if(a.first===b.first)return {ok:false,reason:'首步相同'}
 if(a.follow.length!==b.follow.length||a.follow.some((v,i)=>v!==b.follow[i]))return {ok:false,reason:'后续操作不同'}
 if(a.carry===b.carry)return {ok:false,reason:'中间状态没变'}
 if(a.effect===b.effect)return {ok:false,reason:'后续结果没变'}
 return {ok:true,reason:'单步对照成立，仍需排除共变因素'}
}
