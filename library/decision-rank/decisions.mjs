// An offer can be justified only by the action it implements. A type is a
// corroborator or blocker, never an action witness. Classify before loading offers.
import {roles} from '../role-match/roles.mjs'
import {lines,storeText} from '../role-match/language.mjs'
import {check} from '../role-match/strict.mjs'

const labels={
 drive:['驾驶选线','调整转向过门'],jump:['跳台','起跳越障并控制落点'],fly:['滑翔','换向穿环'],
 traverse:['步行补给','沿途找路停步补给'],survive:['回避追击','绕开追击拾取护盾','闪避追兵并拾取光团','躲开增援收集光团'],
 circuit:['光路','移动拼片接通线路'],story:['剧情选择','选择回应并承担关系变化','根据线索判断去处','在事件中权衡物资'],
 workshop:['加工经营','加工后扩产','烘焙卖货再投资','采果加工后按单交货'],
 tactics:['回合布局','扩展相邻领地','移动单位拦截来路','沿路布灯防守'],
 deck:['卡牌','出牌管理能量','选择卡牌调整牌组','安排出牌顺序触发连锁'],
 collect:['物品布局','选择摆放位置','把物件分类归位','寻找相同的物件配对'],
 duel:['时机回应','预判时机闪避并回应'],pulse:['节拍','跟随节拍输入'],stealth:['潜行','隐藏并绕过视线'],
 quest:['小队冒险','接受委托收集物件','搭配能力不同的伙伴','安排训练并恢复体力'],
 idle:['自动增产','升级自动生产','权衡出售与扩建','把握时机连锁增产'],
 sport:['球场练习','选择方向射门','移位接球','控制力度推球入洞'],
 merge:['消除合并','交换位置凑三消除','选择同类物件合并','连接相邻图案消除'],
 settle:['城镇布局','摆放设施满足居民需求','连接供能设施','选择相邻的街区布局'],
 logic:['空间机关','推箱到指定位置','踩开关控制通路','预判滑行落点'],
 aim:['观察取景','跟随目标拍摄','辨认被遮挡的目标','按顺序连起目标'],
 dispatch:['多线调度','看时限分派两只飞艇','给备料和装箱分派信使','根据预告提前改派'],
 deduce:['交叉推理','核对时间与行程','比对图案与条纹排除不符项','沿多段线索还原路线']
}
const phases=['sweep','switch','pulse']
export const valid=v=>v&&Object.hasOwn(labels,v.engine)&&phases.includes(v.pattern)&&v.key===v.engine+'.'+v.pattern

export const action=v=>labels[v.engine][phases.indexOf(v.pattern)+1]||labels[v.engine][1]
const focus={
 drive:/赛道驾驶|过弯|竞速|拉力赛|赛车|赛车漂移|卡丁车/,
 jump:/平台跳跃|跳跃闯关|跑酷|平台游戏|精确平台|平台冒险|[23]D 平台/,
 fly:/滑翔|穿环|飞行竞速|飞行冒险/,
 traverse:/步行模拟|徒步|寻路|迷宫探索|步行探索|路线补给/,
 survive:/弹幕|躲避|追逐|走位生存|逃脱追击|幸存者/,
 circuit:/光路|管道解谜|旋转解谜|接线/,
 story:/互动小说|自选历险|选择取向|剧情抉择|对话选择|多结局|分支剧情|恋爱模拟|视觉小说|侦探|线索调查/,
 workshop:/加工|烹饪|生产经营|工坊经营|商店管理|商店经营|餐厅|餐馆|进货|交易经营|订单|农场模拟|手作服务/,
 tactics:/塔防|领地扩张|战棋|回合制战术|格子移动|布置防线/,
 deck:/构筑牌|卡组|牌组|构筑卡|组牌|套牌|卡牌构筑|卡牌对战|卡牌战斗|集换式卡牌|出牌/,
 collect:/整理|收纳|摆放|归位|物件配对|家居布置|布置房间|家居装饰/,
 duel:/闪避反击|格挡|弹反|招架|格斗|预判回击/,
 pulse:/音游|拍点|节奏游戏|节拍|音乐游戏|节奏按键/,
 stealth:/潜入|潜行|躲藏|躲避视线|隐蔽行动/,
 quest:/伙伴搭配|招募伙伴|组建队伍|小队编成|编排小队|训练同伴|伙伴训练|接取委托/,
 idle:/增量|放置|自动生产|挂机/,
 sport:/射门|网球|高尔夫|推杆|点球|足球/,
 merge:/三消|合并|连消|消除|连线消除|转珠/,
 settle:/规划城市|城市营造|城市建设|城镇建设|城市建造|城市布局|街区规划|供电布局|小镇建造/,
 logic:/推箱|冰面滑行|踩踏板|机关开关/,
 aim:/找物|寻物|隐藏物体|摄影|拍摄|观鸟|拍照/,
 dispatch:/调度|分配人手|分路|分派|分工|分线|人员管理|任务分配|村民分工|工位|资源采集|多线|殖民模拟|生产订单|工人管理|生产调度|排班/,
 deduce:/推理|侦探|比对线索|调查案件|线索比对|搜证|交叉验证|证词|探案|查案|证据/
}
// These protect a credible incumbent even if it did not meet the strict promotion gate.
const also={
 drive:/驾驶|漂移|赛道|超车|赛车|竞速/,jump:/平台|跑酷|跳跃|弹跳|连跳/,fly:/飞行|滑翔|空战/,
 traverse:/探路|徒步|步行|找路|迷宫探索/,survive:/清群生存|弹幕|躲避|追逐|走位|逃脱|幸存者/,
 circuit:/机关|管道|线路|旋转/,story:/选择|分支|多结局|视觉小说|剧情抉择|证据|推理|搜证|案件/,
 workshop:/生存制作|餐厅|烹饪|农场|工厂|生产|商店|经营|贸易|制作|采集加工/,
 tactics:/战棋|格子|占点|据点争夺|塔防|领地|领土|布局防守|回合制战术/,
 deck:/卡牌|牌组|组牌|卡组|出牌|手牌|扑克/,collect:/整理|归位|布置|收纳|配对|空间整理/,
 duel:/对战格斗|对招|招架|闪避|反击|格挡|连招|弹反/,pulse:/音乐|节奏|音游|拍点/,
 stealth:/潜入|潜行|躲藏/,quest:/队伍编成|伙伴养成|招募|小队编成|编队|组队|宠物养成|训练伙伴|委托/,
 idle:/挂机|放置|增量|自动化/,sport:/网球|足球|高尔夫/,merge:/消除|三消|合成|合并|连消|转珠/,
 settle:/城市|殖民|家园建设|基地建设|城市营造|城镇建设|街区/,logic:/推箱|开关|机关|滑行/,
 aim:/瞄准|射击|射手|FPS|摄影|取景|找物|观察|拍照/
}
export function axis(record,e){
 const g=record.genre||'',t=[...new Set((record.play||[]).filter(x=>typeof x==='string'&&x!==g))]
 const f=focus[e]
 const strength=f.test(g)?3:t.slice(0,2).some(k=>f.test(k))?2:t.slice(2,5).some(k=>f.test(k))?1:0
 const protectedType=(also[e]||f).test([g,...t.slice(0,2)].join('、'))
 return {strength,protectedType}
}
// Extra expressions refine object or consequence; they do not rescue unsupported families.
const refine={
 'drive.*':[/漂移|过弯|转向|压弯|调整走线|\b(?:drift|steer|cornering)\w*\b/i,/路线|车线|弯道|超车|成绩|圈速|\b(?:racing line|track|lap|curves?|corners?|turns?)\b/i],
 'jump.*':[/跳跃|连跳|起跳|跳过|跳上|跃过|\b(?:leap|jump)\b/i,/落点|障碍|缺口|陷阱|高台|平台间|\b(?:obstacles?|traps?|gaps?|pitfalls?|ledges?)\b/i],
 'survive.*':[/躲避|走位|闪避|避开|躲开|绕过|\b(?:dodge|evade|outrun|weave through|avoid)\b/i,/弹幕|密集.{0,3}图案|追兵|追逐|怪群|追击|兽群|\b(?:bullets?|hordes?|barrage|projectiles?|swarms?|pursuers?)\b/i],
 'collect.switch':[/整理|分类|收纳|归置|\b(?:sort|arrange|organize|organise|unpack|tidy)\b/i,/放回|物归原位|归位|合适.{0,5}位置|货架|各就各位|书架|抽屉|\b(?:shelves|shelve|shelf|drawers?|put away|where they belong|right (?:spot|place))\b/i],
 'settle.sweep':[/建造|建设|规划|建立|布置|\b(?:build|place|plan|design|manage)\b/i,/住房|人口|居民.{0,8}(?:需求|入住|需要)|市民.{0,8}(?:需求|需要)|公共设施|\b(?:residents?|citizens?|population|housing|infrastructure|public services?)\b/i],
 'deck.switch':[/构筑.{0,5}(?:牌组|卡组|套牌)|组建.{0,4}(?:牌组|卡组|套牌)|增减卡牌|选牌|换牌|\b(?:build|create|customize|draft|construct|craft|assemble|refine) (?:the |your |a )?(?:\w+ ){0,3}deck\b/i,/协同|搭配|组合|抽牌|挑选|加入|替换|连锁|\b(?:draft|combos?|synerg\w*|combin\w*|add cards|choose|remove cards|draw cards|replace)\b/i],
 'workshop.switch':[/进货|购入|烘焙|烹饪|制作|采购|定价|采购原料|\b(?:bake|make|craft|brew|cook|restock|buy)\b/i,/卖出|销售|出售|卖给|售卖|接待顾客|服务顾客|店里|寄售|\b(?:sell|profit|serve (?:your )?customers)\b/i],
 'workshop.pulse':[/备料|制作|加工|种植|烘焙|准备.{0,5}食材|烹饪|\b(?:prepare|cook|bake|process|harvest|grow)\b/i,/交付|订单|点单|出餐|上菜|交货|\b(?:orders?|serve|deliveries)\b/i],
 'idle.sweep':[/自动(?:采集|生产|积累|获取|收割|增加)|自动化.{0,6}(?:工厂|生产)|\b(?:automate|automated production|automatic production|passive income|earn while)\b/i,/升级|增产|提高.{0,4}(?:收益|效率)|扩建|\b(?:upgrade|increase|grow|expand|improve)\b/i],
 'tactics.switch':[/部署|移动|走格|安排.{0,4}(?:角色|单位)|\b(?:move|position|place)\b/i,/格子|六角|方格|拦截|扼守|\b(?:grid|hex(?:agonal)?|protect|intercept|defend)\b/i],
 'merge.sweep':[/交换|换位|移动|\b(?:swap|switch|move)\b/i,/三消|凑三|三个|消除|\b(?:three|match|eliminate)\b/i],
 'merge.pulse':[/连起|连接|拖动|连成|划过|\b(?:link|join|connect|drag)\b/i,/同色|相邻|连消|消除|\b(?:adjacent|same color|matching tiles|clear)\b/i],
 'story.sweep':[/做出.{0,4}(?:选择|决定)|选择.{0,4}(?:回应|回答|选项)|你的选择|你.{0,4}决定|\b(?:your (?:choices|decisions)|make (?:your |the )?(?:choices|decisions))\b/i,/信任|关系|好感|友谊|\b(?:trust|relationships?|bonds?|friendships?)\b/i],
 'tactics.pulse':[/布置|建造|放置|摆放|部署|建塔|\b(?:build|place|position|deploy|upgrade)\b/i,/塔楼|防御塔|防线|沿路|路口|波次|\b(?:towers?|lanes?|waves?)\b/i],
 'stealth.*':[/躲开|避开|隐藏|躲藏|绕开|绕过|避让|潜行|潜入|\b(?:sneak|hide|avoid|evade|remain unseen|stay hidden)\b/i,/视线|巡逻|警戒|发现|暗处|阴影|\b(?:detection|sight|shadows?|patrols?|guards?)\b/i]
}
const weak=/敌人会|敌人将|敌方会|他人会|其他玩家会|自动(?:出牌|进行|驾驶|移动)|角色自行|全自动战斗|全程自动|代替你|电脑负责|由电脑|可以看见|你将看到|无需操作|剧情中|过场|视频|可选模式|休闲模式|幕后|更新计划|来自前作|好评|评测|愿望单|宣传片|试玩版|开发中|即将推出|假设|不要求|只需观看|\b(?:no need|without|you watch|your opponent|enemy will|the player cannot|the game will|npc|your rival|screenshot|critic|coming soon|reviews?|demo|cinematic|changelog|new update|teaser|bonus stage|your companions? will)\b/i
const explicit=/你(?:会|能|将|可以|需要|必须|来|所|的|要|决定|选择)|玩家(?:要|在|需要|可|将|会)|您(?:会|能|将|可以|需要|必须|的)|亲手|亲自|\b(?:you|your|you'll|you’ll)\b/i
const auxiliary=/^(?:[-\s*•]+)?(?:在|通过|控制|从|把|将|给|以|选择|拖动|一边|沿|先|用|带领|当|为|作为|亲自|利用|前往|帮助|面临|扮演|跟随|进入|收集|探索|建设|建立|安排|建造|管理|规划|躲避|玩家|掌握|控制|扮演|收集|建成|经营|调整|照顾|驾驶|规划|搭建|面对|开始|根据|与|指挥|成为|加入|别让|组建|Build |Plan |Set |Create |Explore |Manage |Stop |Gather |Lead |Hire |Use |Pick |Watch |Dive |Find |Start |Take |Control |Unpack |Grow |Choose |Run |Dodge |Construct |Sort |Design |Get |Collect |Discover |Be |Travel |Mix |Play |Combine |Feed |Learn |Prepare |Escape |Avoid |Master |Help |Beat |Deliver |Make |Train |Hunt |Get |Settle |Guide |Move )/i
const agentConflict=/(?:员工|同伴|敌人|其他人|搭档|队友|对手|怪物|游客|船员|电脑|机器人|系统|角色)(?:会|将|能|可以|负责|替你|自行|自动|也|来|帮助你){0,3}$|\b(?:enemies|someone|he|she|the character|your crew|your friend|npcs?|the AI|your rival|they) (?:can |will |must |also )*$/i
const opposition=/不能|无需|没有|禁止|不会|并非|不可|不支持|委托|派人|让队友|由他人|观看|观察对手|阻止对手|阻止敌人|派遣|安排别人|帮你|自己就会|自动帮你|\b(?:let|watch|prevent|stop|enemies|instead of|can't|never|not|no|without|no longer)\b/i
// Do not let "you" after a comma retroactively own a different actor's verb.
const reported=/看到|看见|观察到|观战|讲述|描述|解说|听说|据说|目睹|旁观|展示|被迫观看|交给(?:其他人|别人|队友|同伴|员工)|交由|替你|代劳|由.{1,8}(?:负责|操作|管理|处理)|\b(?:watch(?:ing)?|you see|witness|delegat\w+|on your behalf|for you|leave it to|observe|describes?)\b/i
const actorChange=/(?:敌方|对方|对手|他人|别人|他|她|敌人|敌军|怪物|居民|村民|同伴|伙伴|队友|店员|雇员|工人|电脑|系统|机器人|自动程序|他们|它们)(?:(?:在|会|将|来|负责|已经|可|能|自行|自动|可以|沿|正在|如何|替你|决定|被|需要|要|自己|先|帮你|通过|亲自).{0,14})?$|\b(?:enemy|rival|opponent|residents?|teammates?|staff|employees?|worker|allies|creatures?|villagers?|companions?|friends?|he|she|they|others?|npc|ai|computer|crew|npcs?)\b[^,.!?;]{0,40}$/i
function playerDoes(t,a,field){
 const prefix=t.slice(0,a)
 if(reported.test(t)||agentConflict.test(prefix)||opposition.test(prefix))return false
 const clause=prefix.split(/[，,；;：:]/).at(-1)
 if(actorChange.test(clause)&&!/(?:你|您|玩家)(?:亲自|需要|要|来|会|将|可以|可|能)?$|\byou (?:can |must |need to )?$/i.test(clause))return false
 return explicit.test(prefix)||auxiliary.test(t)||a<=(field==='english'?2:3)||
    /[：:]\s*(?:挥动|操作|使用|控制|将|把|移动|操纵|通过|选择|先|安排|采集|接取|利用|扮演|掌握|带领|挑选).{0,14}$/.test(prefix)
}
export function archive(r,sources=[]){
 return [...lines(typeof r.summary==='string'?r.summary:''),
  ...sources.filter(Boolean).flatMap(p=>lines(storeText(p),p.lang,p.summary.length))].filter(l=>!l.side&&!weak.test(l.t))
}
const best=(x,y)=>!x||y[7]>x[7]||y[7]===x[7]&&y[2]<x[2]?y:x
export function parse(r,sources=[]){
 const data=archive(r,sources),matches=[]
 for(const [i,rule] of roles.entries()){
   const {engine:e,patterns:p}=rule
   if(!axis(r,e).strength)continue
   const [action,goal]=refine[e+'.'+p]||[rule.action,rule.result]
   let hit
   for(const l of data){
    const text=l.t.replace(/《[^》]*》/g,x=>' '.repeat(x.length)),a=action.exec(text),b=goal.exec(text)
    if(!a||!b||Math.abs(a.index-b.index)>(l.field==='english'?116:45))continue
    if(!(a.index+a[0].length<=b.index||b.index+b[0].length<=a.index))continue
    if(!playerDoes(text,a.index,l.field))continue
    if(check(rule,text,a.index,l.field,r))continue
    if(e==='tactics'&&p==='pulse'&&!/防御塔|塔楼|布塔|放塔|建塔|\btowers?\b/i.test(text))continue
    if(e==='tactics'&&p==='switch'&&!/预判|防守|护卫|拦截|保护|守住|防御|\b(?:protect|defend|intercept|block)\b/i.test(text))continue
    if(e==='idle'&&!/矿|生产|作坊|工人|产出|收益|加工|资源|\b(?:production|mine|income|factory|resources?)\b/i.test(text))continue
    if(e==='settle'&&!/城市|市民|小镇|城镇|居民|聚落|村庄|\b(?:citizens?|population|residents?|city|town|village)\b/i.test(text))continue
    if(e==='merge'&&p==='pulse'&&!/同色|相邻|同类|邻接|相同|\b(?:adjacent|same|matching)\b/i.test(text))continue
    if(e==='deck'&&/扑克|倍率|自动对战|牌型|\b(?:auto battler|poker|multiplier)\b/i.test(text))continue
    if(e==='story'&&p==='sweep'&&!/改变|影响|维护|获得|决定|关系走向|\b(?:determine|shape|affect|impact|change|build|gain|earn)\b/i.test(text))continue
    hit=best(hit,[i,l.field,l.at,l.at+a.index,a[0].length,l.at+b.index,b[0].length,+l.front])
   }
   if(hit)matches.push(hit)
 }
 return matches
}

// Especially clear synopsis-level causal chains may be documented in prose
// even if the genre is broad. Both links must belong to the same source line.
// These are only local translations to an offer already on the user's list.
const chains=[
 ['workshop.pulse',/收割.{0,6}(?:作物|庄稼|农作物)|采收.{0,6}(?:鲜果|果实|食材)|采集.{0,5}(?:原料|材料)|种植.{0,6}(?:作物|庄稼)|\b(?:harvest|gather|grow) (?:your |the )?(?:crops?|ingredients?|fruit|produce)\b/i,/加工|交货|出售|交付|供应|接单|提交订单|\b(?:process|sell|deliver|fulfill)\b/i,/订单|金币|收益|再投资|升级|换取|顾客|\b(?:coins?|orders?|upgrade|customers?|profit)\b/i,'采收后处理产物'],
 ['workshop.switch',/烹饪|制作.{0,7}(?:餐点|商品|美食|饮料)|调制.{0,4}饮品|打造.{0,5}首饰|\b(?:cook|bake|brew|make drinks|prepare meals)\b/i,/出售|服务顾客|售卖|送单|寄售|上菜|\b(?:sell|serve customers|fulfill orders)\b/i,/店|经营|餐厅|金币|交易|现金|账款|结账|食材|\b(?:shop|profit|money|restaurant|store|business|cafe)\b/i,'制作商品并经营店铺'],
 ['survive.switch',/绕开|避开|躲避|躲过|逃离|\b(?:dodge|evade|escape|avoid)\b/i,/追击|追逐|追兵|追捕|追赶|怪群|\b(?:chasing|pursuers|hordes|swarms)\b/i,/逃出|逃生|寻找出口|活下去|闯出|脱身|\b(?:escape|survive|exit|way out)\b/i,'躲避追击并脱身'],
 ['story.sweep',/选择.{0,6}(?:回答|对话|回应|立场)|你的(?:决定|抉择|选择)|玩家的(?:决定|选择)|\b(?:your choices?|your decisions?)\b/i,/改变|决定|影响|塑造|\b(?:determine|affect|impact|change|shape)\b/i,/关系|信任|好感|友情|感情|\b(?:bonds?|trust|friendship|relationships?)\b/i,'选择回应影响关系'],
 ['tactics.pulse',/部署|建造|布置|摆放|放置|\b(?:deploy|place|build)\b/i,/炮塔|防御塔|灯塔|哨塔|\b(?:towers?|turrets?)\b/i,/道路|路线|抵御|阻挡|守护|波次|来犯|进攻|入侵|\b(?:stop|protect|defend|survive|waves|path|incoming)\b/i,'布置防线应对来袭'],
 ['collect.switch',/分类|收纳|整理|分拣|\b(?:sort|arrange|organize|unpack)\b/i,/摆放|归位|放到|放回|找位置|\b(?:place|shelve|put back)\b/i,/物件|物品|杂物|物体|货架|空位|抽屉|柜子|\b(?:items|objects|stock|shelves|drawers)\b/i,'分类放回物件'],
 ['quest.switch',/招募|挑选|召集|\b(?:recruit|pick|select)\b/i,/不同.{0,8}(?:能力|职业|属性)|各自.{0,6}(?:能力|专长)|能力互补|\b(?:distinct|unique|different) (?:skills|abilities|classes)\b/i,/组队|搭配|组合|编排|编组|分工|\b(?:combine|synergy|assemble|formation)\b/i,'搭配专长不同的伙伴'],
 ['deck.switch',/构筑|构建|组建|调整|\b(?:build|construct|refine)\b/i,/套牌|卡组|牌组|\bdeck\b/i,/挑选|组合|连锁|替换|抽牌|加入卡牌|\b(?:synergy|synergies|combos?|combine|draft|swap|choose cards)\b/i,'搭配卡牌调整牌组']
]
export const synopsisLabel=i=>chains[i]?.[4]
export function synopsis(r,sources=[]){
 const statements=archive(r,sources).filter(l=>l.front)
 const found=[]
 for(const [index,[key,one,two,three]] of chains.entries()){
  for(const l of statements){
   const t=l.t.replace(/《[^》]*》/g,x=>' '.repeat(x.length))
   const spans=[one,two,three].map(rx=>rx.exec(t))
   if(spans.some(m=>!m))continue
   if(opposition.test(t)||agentConflict.test(t.slice(0,spans[0].index))||/队友会|员工自动|其他玩家|NPC|帮助你|观看|顾客会|角色将自动|(?:they|the computer|your team) will/i.test(t))continue
   if(!playerDoes(t,spans[0].index,l.field))continue
   const sorted=[...spans].sort((a,b)=>a.index-b.index)
   if(sorted.slice(1).some((m,i)=>m.index<sorted[i].index+sorted[i][0].length))continue
   if(sorted.at(-1).index-sorted[0].index>(l.field==='english'?122:40))continue
   if(key==='quest.switch'&&/卡牌|构筑|自动战斗|真人|合作|\b(?:card|deck|co-op|multiplayer)\b/i.test(t))continue
   found.push([key,l.field,index,...spans.flatMap(m=>[l.at+m.index,m[0].length])])
   break
  }
 }
 const leading=statements.map(x=>x.t).join('、')
 // A direct description of the old decision blocks a change even when our
 // narrower two-span detector did not recognize that variant.
 const protections=[
  ['idle.sweep',/挂机收益|离线收益|自动(?:生产|积累|获取资源|开采|运转)|自动化.{0,5}(?:工厂|产出)|\b(?:passive income|automate (?:your |the )?(?:factory|production|income)|earn while|offline rewards)\b/i],
  ['settle.sweep',/住房|公用设施|公共设施|居民.{0,6}(?:需求|入住|住房)|市民.{0,6}(?:需求|幸福)|\b(?:housing|public (?:services|facilities)|citizens['’] needs)\b/i],
  ['settle.switch',/连接.{0,7}(?:能源|电力|电网)|接通.{0,4}(?:电网|设施)|相邻.{0,4}(?:设施|地块)|\b(?:power grid|adjacent (?:buildings|tiles))\b/i],
  ['tactics.sweep',/扩展.{0,9}领土|占领.{0,5}地块|领地扩张|扩张.{0,5}(?:领土|领地)|\b(?:expand|claim|capture) (?:your |the )?(?:territor\w+|tiles)\b/i],
  ['story.sweep',/你的选择.{0,12}(?:关系|信任|好感|友情|结局)|影响.{0,6}(?:关系|好感|信任)|\b(?:choices?|decisions?)\b.{0,45}\b(?:endings?|relationships?|bonds?|trust)\b/i],
  ['traverse.sweep',/迷宫.{0,10}探索|探索.{0,10}迷宫|走出迷宫|穿过迷宫|寻找路线|徒步|找路|步行探索|\b(?:find your way|navigate a maze|explore (?:a |the )?maze|walk through)\b/i],
  ['pulse.pulse',/跟拍|按拍|节奏按键|拍点|击打音符|\b(?:to the beat|to the rhythm|on every beat)\b/i]
 ].filter(([,rx])=>rx.test(leading)).map(([k])=>k)
 return [found,protections,+/推理|调查|证词|证据|谎言|审判|辩论|案件|线索|\b(?:clues?|evidence|deduction|investigation|testimony|liars?)\b/i.test(leading)]
}
