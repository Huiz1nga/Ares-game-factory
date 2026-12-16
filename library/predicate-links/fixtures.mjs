// Fixed synthetic controls are reported separately from the edited catalogue.
export const direct={
 construct:[
  '把营地设在河岸，用两块木板搭建小桥，带家人过河。','消耗三份石料重塑岛屿，让船只靠岸。','抬高海岸需要消耗泥土，才能让船只通航。','收集木头和石料，搭起庇护所。','借助工具挖通隧道，探索山的另一边。',
  'Use three planks to build a bridge.','Build a cabin with your spare logs.','Spend energy to reshape the island so boats can dock.'],
 expedition:[
  '探索冰洞时必须为返程预留氧气。','在限时区域里搜集物资，再撤离。','选择继续深入还是带着战利品撤离。','收集矿石，带回营地用于制作工具。','在天黑前运回食物，加工成补给。',
  'Dive into caves and save oxygen for the return journey.','Collect supplies and return to camp before dark to keep your haul.','Gather ore and take it home to craft tools.'],
 deduce:[
  '在仓库找到日记，在车站核对日记和照片，查清失踪者的身份。','将账单与录音联系起来，指出口供的矛盾。','交叉核对两处现场的证据，排除嫌疑人。','对照时间戳和口供，还原经过。','对照名单、口音与照片，确定身份。',
  'Compare the diary and the footage to identify the suspect.','Cross-check statements against fingerprints to rule out a suspect.','Match the two reports to reconstruct the timeline.'],
 dispatch:[
  '指派工人加工木材，完成订单。','安排工匠组装零件，再交付成品。','将机器和工位接成生产线，观察积压的货物找出瓶颈。','连接工厂，派工人去收集木材。','分派村民采集材料，修筑围墙。',
  'Assign two workers to pack boxes to complete an order.','Send the last courier to deliver crates to meet the deadline.','Allocate idle staff to sorting to clear the backlog.']
}
export const negative={
 construct:[
  '自由建造、开放世界、岛屿模拟。','城镇建造是一种标签。','借助工具打开职业道路，成为更好的自己。','用木头搭建友谊之桥。','用材料搭建木屋的宣传海报将在下周发布。','居民们自行使用木材建造小屋，玩家只负责看账。','不能使用木材建造木屋。','你用石料购买种子，天气会重塑地形。','注意地形的变化，从桥面穿过。','使用材料准备交易。建造房屋是另一种模式。','系统负责：\n- 使用木材建造房屋\n- 用石头搭建桥梁',
  'Use wood to build a bridge of trust.','The trailer shows you spend energy to reshape the island so boats can dock.','You watch villagers use wood to build a cabin.','Construct a bridge between two software modules.','Use wood to build a bridge?'],
 expedition:[
  '远征与生存，精彩非凡。','通勤前给背包留点空间，把资料带回办公室。','回营听同伴聊天，接着去海边收集鱼竿。','熬过冒险，系统会自动把物资带回营地并加工。','在限时区域里搜集物资。另一名角色正在撤离。','探索时为返程预留氧气这项机制已取消。','扮演探险者，但不能带着物资撤离。','从旅行中带回记忆，以照片留住美景。','背包空间有限，只有旁观者能及时离开地图才能把物资带走。','选择继续读书还是休息，资源补给不是必选项。',
  'No need to collect supplies and return before dark to keep your haul.','A video shows villagers gather ore and take it home to craft tools.','Collect signatures and return to vote.','A planned update might let you gather ore and take it home to craft tools.'],
 deduce:[
  '推理、悬疑、查案、解谜。','对照两条完全一样的日志，无法发现矛盾。','只凭一张照片和照片，直接锁定嫌疑人。','对照照片和照片，找出矛盾。','侦探已经比对口供和录像，玩家只是听他解释真相。','用地图找到取证地点，之后按提示揭开秘密。','小镇故事中发生矛盾。互相帮助才有出路。','根据证据作出选择，不用核对时间或口供。','对照证词和录像，还原真相的功能未开放。','对照名单和口供，找出矛盾。此段只是开发者介绍未开放的原型。',
  'Compare one photo with the photo to identify the suspect.','Suppose you compare statements against fingerprints to rule out a suspect.','Compare photos and logs to find camera settings.','The narrator will compare the ledger and photos to identify the culprit.'],
 dispatch:[
  '工厂模拟，工序调度，多人合作。','分配注意力，考虑出牌顺序。','命令队员击败对手，完成关卡。','你可以安排工人观光，村民自行提高产量。','为了提高产量，观看员工组装工具。','分派任务给 CPU，处理队列里的请求。','指派工人采集材料，是否再交货由系统决定。','系统自动安排工人制作工具，完成订单。','居民负责指派工人采集材料，再完成订单。','安排工人制作家具。随后参加别人的交货竞赛。',
  'Schedule a meeting to discuss factory jobs.','Employees assign workers to pack boxes to complete orders.','The operating system allocates CPU cycles to jobs to clear the backlog.','You cannot assign workers to pack boxes to complete an order.']
}
export const questions={
 construct:['你可以自由建造房屋。','You build a bridge.','可以用木板 build a bridge。'],
 expedition:['在森林里收集补给，接着继续探险。','Collect supplies beyond the river.','Collect supplies 然后回营。'],
 deduce:['只需要寻找线索。','Compare the records.','核对证词和 photos。'],
 dispatch:['指派工人去采集矿石。','Assign workers to assembly.','Dispatch workers 去备料。']
}
export function controls(){
  const rows=[]
  for(const [kind,group] of Object.entries({candidate:direct,negative,question:questions})){
    for(const [family,cases] of Object.entries(group)){
      for(const [i,text] of cases.entries())rows.push({key:kind+'-'+family+'-'+(i+1),family,kind,text})
    }
  }
  const zh=['你不能执行：','他人负责：','仅限动画展示：','如果未来版本允许，','你只能旁观其他玩家执行：','宣传片拍摄了以下动作：']
  const en=['Players cannot perform these actions: ','Other players automatically perform these actions: ','The trailer shows how to ','Imagine you could ','仅在宣传片中才有：','A future release might let you ']
  for(const [family,cases] of Object.entries(direct)){
    for(const [i,text] of cases.entries()){
      const frame=/[a-z]/i.test(text)?en:zh
      for(const [n,prefix] of frame.entries()){
        rows.push({key:'mutation-'+family+'-'+(i+1)+'-'+(n+1),family,kind:'mutation',text:prefix+text})
      }
    }
  }
  return rows
}
