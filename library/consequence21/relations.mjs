// Browser-safe vocabulary. These are operation summaries, not quotations.
// Only the first clause may describe the source. Never infer its economic model
// from the demonstration's invented recipe, penalty, pricing or inputs.
const fruit='只演示备货和交付，加工方式为原创，不含原作工艺、菜单、客户评价或声望。'
const crew='两名信使代替员工与协作者，岗位和备料规则均为短局设计，无用工、技能和多人系统。'
const rush='把服务时限改成派艇期限，不含真实餐品、载具操控、客户情绪或多人。'
const invest='只借投入与后续收入的关系。建楼另耗晶石，租金按时间发放，没有房市、贷款、客流或客人模拟。'
const station='只借升级设备提效。矿石与自动采炼是短局设定，不含员工养成与原作产业链。'
const trade='只借生产后售货。顾客预算、进货成本和两档报价为新设定，省略自由市场、议价和联机。'
export const relations={
  // Two branches competing for the same stock take precedence over generic income.
  inventory:['idle.switch','权衡卖掉库存与继续扩张','卖晶石可马上得币，留够晶石和钱才能建楼','只借库存变现与扩张的取舍。扩建消耗和租金为原创，不含谈判或运输。'],
  rent:['idle.switch','添置房产后取得租金或额外收入','留币和晶石建楼，下一笔租金更快到账',invest],
  reinvest:['idle.switch','用经营收入扩建以吸引更多客人','把钱和晶石投进新楼，提高后续收租速度',invest],
  expand:['idle.switch','用营业所得继续扩建','把收入和晶石投入下一栋楼，建后收租加快',invest],
  machine:['idle.sweep','升级生产设备提高效率','花币升级矿场或熔炉，加快选中的工序',station],
  rush:['dispatch.sweep','在顾客等不及前完成出餐','看交付期限派两艇，过期会漏单',rush],
  split:['dispatch.sweep','分工处理订单，让顾客及时得到服务','两艇分头赶单，重件则要合力送达',rush],
  staffed:['dispatch.switch','给人手分配生产岗位，让工序自动运转','把信使派去备料，材料齐了再调人装箱',crew],
  gather:['dispatch.switch','派人到生产点获取资源','派信使到果园和纸坊，空着的工位不产料',crew],
  budget:['workshop.switch','按顾客预算定价','按顾客预算选报价，开高了丢单并扣时',trade],
  processing:['workshop.switch','加工原料后出售商品获利','进面粉、烤糕再出售，缺货无法成交',trade],
  sizes:['workshop.pulse','按订单数量备货交付以取得报酬','决定交一份或攒两份再交，数量不足不能结单','只借按量交货。两档订单为本局设置，不含谈判、装车和运输。'],
  harvest:['workshop.pulse','自己取得原料，做成商品再卖','先采果再榨汁，交单后收款',fruit],
  order:['workshop.pulse','接单后备齐餐品，再交给顾客','备齐一份果汁再交单，凑不齐两份就交不了大单',fruit],
  made:['workshop.pulse','把制好的成品交给顾客换取报酬','做成果汁，再按需求交货才能收款',fruit],
  contract:['workshop.pulse','加工材料制成组件，履行合约获酬','用采果、榨汁、交单演示投料到收款','只借工序和交单。省略复杂装配、生产线和殖民建设。']
}
export const keyOf=type=>relations[type][0]
