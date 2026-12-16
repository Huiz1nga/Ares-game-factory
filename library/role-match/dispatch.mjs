// Extract a delegation relation, never just the presence of a team.
const excluded=/拒绝|未能|未获|不准|不能够|禁止|不允许|不支持|无权|不会让|无法让|不可以|不负责|不由|不能|并未|不用|无需|不提供|自动完成|任务由|(?:接受|接到|执行|听从).{0,12}(?:指派|分配|安排|派遣)|(?:收到|接受|被授予)(?:来自)?[^，]{0,15}任务|(?:船长|队长|系统|老板|其他玩家|电脑|助手|敌人|对手)(?:会|将|来|能|负责)?(?:为你|给你|向你)?(?:安排|分配|指派|派遣|调派)|自行分工|自己分配|(?:队员|员工|船员|工人|伙伴|同伴|成员|队友)(?:们)?(?:自己|互相|相互|一起|各自|自行|自动|彼此协商|商量|共同)|团队协作|分配给队友|分派给队友|跟队友|一起逐个|分别扮演|各自扮演|一起分工|搭档分工|合作模式|被安排|招募即|自动派工|只要分工|分别负责不同区域|和(?:你的)?朋友|与(?:其他)?玩家|和队友|与队友|与其他人|相互配合|商量|朋友之间|分工合作|排位赛|自动分配|行动点|成长点|上场顺序|换装|站位|前后排|编入牌组|匹配对手|真人|你将被|接到指派|受到委派|分配给你|被派|由(?:其他|另)|只需招募|负责为你|被分配|被召回|最后根据|(?:同事|长老|顾问|队长|其他人|系统|队友|角色|居民|工人|员工|老板|上司|船长|市长|电脑|朋友|机器人|伙伴|同伴|经理|助手|村民|敌方|对方)(?:可以|能|会|将|替你|负责|自动|自行).{0,20}(?:分派|分配|安排|调动|调度|指派|派遣|派出)|可选支线|提供独特加成|你被|资源分配|分配资源|按比例分配|扮演不同角色|\b(?:co[ -]?op|online players|your friends|each player|players must work together|assigned to you|assigned by|deployed by|action points?|skill points?|initiative|formation|turn[ -]based combat|bonus(?:es)?|auto(?:matically)?[ -]?(?:assign|dispatch)|you are sent|you are tasked|matchmaking|secondary mission)\b/i
const operator=/(?:船员|店员|员工|工人|队员|同伴|队伍|职员|队友|村民|成员|小队|人手|同事|伙伴|人员|工匠|劳力|人力|劳动力|农民|矿工|幸存者|居民|弟子|队长|部下|干员|列车|车辆|车队|乘务员|信使|快递员|运输船|飞船|机组|司机|机器人|车组|机队|船队)/
const agent=operator.source
const group=String.raw`(?:crew(?: members)?|staff|employees|workers|your people|people|workforce|specialists|agents|pilots|team members|villagers|colonists|heroes|survivors|units|employees|teams|personnel|squads|residents|officers|citizens|family members|drones|trains|vehicles|trucks|carriers|ships|disciples|companions|[a-z]+s(?= to (?:different jobs|workstations)))`
const task=/(?:各个|不同|几条|多条|不同的|几个|各处|多处|指定|不同的)?(?:任务|工作|职责|岗位|工序|项目|工位|路线|地点|区域|货物|据点|车站|线路|订单|站点|工厂|采集|生产|港口|物资|资源|工作台|工地|种植|搬运|加工|采矿|采金|制造|伐木|矿场|农田|设施|矿物|基地|探险|探索|值班|班次|时间表|工坊|房间|应急|车间|农场|通路|舱室|航线|分工|需求|业务|行动目标|队列|诊室|危机|目的地)/
const verbs=/(?:安排|分派|调度|调动|分配|重新分配|指派|派遣|派出|调派|调配|改派|调整|派往|召回)/
const chinese=[
 new RegExp(verbs.source+'[^，。！？、]{0,9}'+agent+'.{0,17}'+task.source),
 new RegExp('(?:给|让|将|把|为|按|让你)[^，。！？]{0,7}'+agent+'.{0,12}'+verbs.source+'.{0,8}'+task.source),
 new RegExp(task.source+'.{0,22}'+verbs.source+'.{0,8}'+agent),
 new RegExp(agent+'.{0,28}'+verbs.source+'.{0,8}(?:任务|工作|岗位|工位|人手|生产|订单|班次)'),
 new RegExp('(?:给不同|给各个|为不同|为各个).{1,5}安排(?:制作|生产|加工|配送|采集)任务'),
 /(?:重新分配|调配)[^，。]{0,6}(?:和|与|及|、)(?:船员|人手|员工|工人|机组成员)/,
 /(?:安排|分派|调整)(?:每个|各个|不同)(?:人|成员)(?:的)?(?:工作|任务|岗位)/,
 /(?:派出|派遣).{0,4}(?:队员|干员|伙伴).{0,14}(?:撤下|召回|撤回).{0,10}(?:换|调|再派|改派)/,
 /(?:分配|调度|安排)(?:不同|各类|有限的|采集|生产|各个|各自的)?(?:人手|工人|劳动力|船员|员工|人员)(?:从事|进行|去|到|用于|负责|前往|来)/
]
const enTask=String.raw`(?:occupations?|tasks?|positions?|jobs?|stations?|duties|workstations?|shifts?|routes?|rooms?|projects?|missions?|roles?|assignments?|destinations?|workplaces?|work|production|cargo|resources|supplies|material\w*|food|repa\w+|buildings?|posts?|departments?|explor\w*|gather\w*|harvest\w*|craft\w*|collect\w*|traffic|customers|mines|deliver\w*|factories|locations?|transport\w*|construct\w*)`
const english=[
 new RegExp('\\b(?:reassign|assign|allocate|dispatch|delegate|send|deploy|schedule|re-?route|divert)\\b[^.,;!?]{0,23}\\b'+group+'\\b[^.;!?]{0,38}\\b'+enTask+'\\b','i'),
 new RegExp('\\b(?:assign|distribute|delegate|allocate|schedule|prioriti[sz]e|reassign)\\b[^.,;!?]{0,18}\\b'+enTask+'\\b[^.,;!?]{0,20}\\b(?:to|among|between|for)\\b[^.,;!?]{0,25}\\b'+group+'\\b','i'),
 /\bassign tasks to each of your \w+\b/i,
 /\b(?:reassign|redistribute|assign|allocate|deploy|schedule) (?:your |available |limited )?(?:workforce|workers|personnel|staff|employees|crew members)\b/i
]
const production=/采集|生产|工厂|加工|农场|种植|矿物|制造|制作|资源|伐木|采金|工匠|工序|产线|装箱|打包|工作台|工坊|车间|库存|农田|搬运|\b(?:factor(?:y|ies)|craft\w*|assembl\w*|workstations?|harvest\w*|transport materials|gather\w*|farm\w*|production|resources?|mining|manufactur\w*|packaging|supply chain|process materials|crops?)\b/i
const chain=/加工|生产线|接力|工序|装箱|工位|再把|再将|再送|制成|出货|工坊|出餐|补货|仓储|链条|和制造|再加工|组装|再生产|\b(?:production lines?|workstations?|process(?:ing)?|manufactur\w*|assembly|distribution|refine|warehouses?|supply chains?|transport materials)\b/i
const periodic=/预报|预测|周期|季节变化|昼夜轮换|轮流开放|预告|天气变化|潮汐|风向|每隔|下一轮|下一班|\b(?:forecast\w*|recurring|cyclic\w*|periodic\w*|next wave|weather changes|tides?|wind direction|seasons? change|next shift)\b/i
const slots=/时限|窗口|忙闲|截止|预判|提前|抢先|晚点|赶在|即将|先后|优先|并行|同时推进|同时处理|同时到达|多线并进|限时|排队|多线|来不及|人手不足|需求变化|倒计时|时间有限|时间也要节省|改派|召回|分路|\b(?:priorit\w*|before|deadlines?|time limits?|simultaneously|simultaneous|on time|every second|shift(s)?|queues?|rush hours?|timing|timed|ahead|time windows?|reassign|limited (?:staff|workers|time))\b/i
const alternatives=/优先级|多个|不同|各个|之间|分别|多名|各自|重新|调配|分派|分配|改派|换个位置|或是|先后|\b(?:each|different|various|multiple|between|reassign|allocate|several|assign tasks|assign workers)\b/i
const actionContext=/任务|工作|人手|生产|岗位|支援|地点|据点|线路|航线|路线|船员|队员|干员|改派|调度|\b(?:jobs?|tasks?|production|workforce|routes?|traffic|projects?|missions?|assignments?|duties|roles|positions?|staff|workers|crew|shifts?|work)\b/i
function englishAgent(t,m){
 const prev=t.slice(0,m.index).trim()
 if(!prev||/^(?:you|players?|you(?:'ll|’ll)|you (?:must|can|will|need to|have to|may|should)|as [^,]{1,60},|[-*•▶])$/i.test(prev))return 'command'
 if(/\b(?:he|she|they|you can watch|the manager|the player can't|robots|friends|workers|villagers|player character|manager|companies|companions|others|ai|characters|enemies|crew|teams?)\s+(?:can|will|automatically|to|must)?\s*$/i.test(prev))return ''
 if(/\byou (?:can |must |(?:will |need to )?|have to )?$|\byou(?:'ll|’ll) (?:be able to )?$/i.test(prev+' '))return 'direct'
 if(/(?:,|\band|\bthen|\bor)$/i.test(prev)&&/^(?:you\b|(?:build|choose|recruit|hire|train|organize|gather|create|manage|plan|explore|place|establish|construct|expand|unlock|watch|select|lead|connect|upgrade|purchase|take|produce|plant|operate|design|direct|move|collect|keep|set|issue|command)\b)/i.test(prev))return 'linked'
 return ''
}
export function delegate(line){
 const {t,field}=line
 if(line.side||excluded.test(t)||/被(?:重新)?(?:分派|安排)|(?:系统|对方|电脑|机器人|其他玩家|敌方).{0,10}(?:派出|派遣|分配|分派|调动|指派)|(?:玩家|你|您)只能|(?:你|您)(?:将|会)?收到/.test(t))return
 const zh=field!=='english'
 const m=(zh?chinese:english).map(rx=>rx.exec(t)).find(Boolean)
 if(!m)return
 if(zh&&/^(?:你|您)?(?:的)?(?:对手|其他玩家|敌方|电脑|助手|工人|队友|员工|队长|村民|船长|机器人|同伴|市长|朋友|老板|敌人|长老|他们|它们)(?:会|可|可以|将|来|负责)?$/.test(t.slice(0,m.index).trim()))return
 if(zh&&/(?:队友|其他人|朋友|队员|局长|领导|首领|雇主|上司|管理者|老板|它们|居民|村民|他们|她们|对方|首席|教官|任务|工作人员)(?:将会|将|会|负责|自行|自己|自动|向你|给你|让你|替你|为你)(?:安排|派出|派遣|分配|分派|指派|调度|调动|调整)|(?:队员|工人|船员|员工|伙伴|人员|队伍).{0,6}由.{0,5}(?:安排|分配)|雇员负责|帮你分配|命令你|他会|自动执行所有|对手|敌人/.test(t))return
 const agent=zh?'instruction':englishAgent(t,m)
 if(!agent)return
 const nearby=t.slice(Math.max(0,m.index-48),m.index+m[0].length+55)
 if(!actionContext.test(nearby)&&!production.test(nearby))return
 const timing=slots.test(nearby),shift=periodic.test(nearby),options=alternatives.test(nearby)
 const craft=production.test(nearby)&&!(/小队|队员|军团/.test(m[0])&&!/工位|生产|装箱|采集|加工|搬运/.test(m[0]))&&!/(?:特殊|重要)职责|vital roles|担任|提高效率/i.test(m[0])
 const relay=chain.test(nearby)||/(?:采集|采矿|制造|采金|加工).{0,12}(?:建造|伐木|加工|制造|装箱)|(?:原料|木材|矿物).{0,7}(?:成品|加工|气体)|(?:gather|mine).{0,16}(?:haul|craft|harvest|transport)/i.test(nearby)
 const work=zh?/(?:工作|工序|人手|人员|工人|员工|工位|船员|采集|制造|生产|工坊|农田|加工|制作|劳动力|采金|农民|职工|矿工|任务|居民|车队|弟子|职员|人力|伙伴)/.test(m[0]):
   /\b(?:workers|workforce|employees|staff|workstations?|production|gather\w*|manufactur\w*|resources|craft\w*|jobs?)\b/i.test(m[0])
 const pattern=shift&&timing?'pulse':craft&&work?'switch':'sweep'
 if(pattern==='sweep'&&!options&&!timing&&!/按.+分配|安排每个人|按小队|根据|分派|分配|任务地点|\b(?:tasks|duties|roles|jobs|assignments|different|each)\b/i.test(nearby))return
 if(craft&&!relay&&!/(?:采集|农田|工坊|加工|种植|制作|生产|工厂|运输|搬运|挖矿|制造|接单|出餐|挖掘|作物|\b(?:farm|mine|gather|harvest|haul|transport|produce|workstations?|production|crops?|manufacture)\w*\b)/i.test(nearby))return
 if(!options&&!timing&&!relay&&craft&&/^(?:派出|派遣|调派|安排一|指派一)/.test(m[0]))return
 const direct=pattern==='pulse'?timing&&shift:pattern==='switch'?relay&&(options||/安排居民工作|安排工人|assign (?:citizens|workers)/i.test(m[0])):timing&&options
 // A timeline or production chain invented by the short game remains partial.
 return {pattern,strong:direct,agent,m,shift:shift&&timing,craft:craft&&work}
}
