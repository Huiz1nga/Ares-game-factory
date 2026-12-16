// An author can ask for two decisions *inside* one game. Only offer a single
// recipe if the player, both operands and the decision boundary are explicit.
// The result remains a proposal. It is never accepted as catalogue evidence.
const hesitate=/要不要|不知道|没想好|不确定|问我|替我选|给我选|哪个(?:好|游戏)|做哪(?:个|种)|能不能|能否|还没决定|不想|不做|不要|除外|不准|不许|不需要|无法|没有|禁止|别(?:再|做|让|把|选|加|要)|去掉|排除|放弃|取消|从前|以前|原本|之前的|上一版|旧版|自动替|自动交|自动采|自动补|系统决定|只保留|只要|不允许|先不|不打算|但不|不再|不能|不让|不考虑|不允许|不希望|不接受|不交|不补|不选|不卖|不出|不换|不采|别派|非玩家|旁观|背景里|剧情中|[?？]/
const multiple=/还想|也想|再做|顺便|同时加入|同时还|并且|另外|还要|还得|加上|还需要|再加|还包含|可能|射击|塔防|竞速|赛车|回合战斗|跑酷|消除|棋盘|联机|在线对战|钓鱼|配方研发|股票|炒股|装修/
const delegate=/自己(?:来)?(?:决定|选择|选|挑)|亲自(?:决定|选)|由(?:我|玩家)(?:来)?(?:决定|选)|(?:交给|让)?玩家(?:自己|来|可以|自由|在游戏中|在局内|自行){0,3}(?:选择|决定|来选|选)|(?:两种|两个|这两)(?:操作|选择|动作|选项)(?:都要|都保留|都能做)/
const branches=[
  ['promise.sweep',/送信|灯油|海灯邮局|点灯|请船/,/(?:留(?:下)?(?:灯)?油|自己点灯|留着点灯)/,/(?:送(?:出|掉)?(?:灯)?油|送给船家|换(?:一条)?船|请船|叫船)/,'让承诺改变下一步能走的路','试试海灯邮局','留油才能点灯，送给船家才可请船。还可以绕岸，但要花掉余时。'],
  ['workshop.pulse',/果汁|榨汁|苹果|水果摊/,/(?:补充?|采摘?|收集|进|摘|补满|进一批|采集)(?:点|些|一批|一筐)?(?:苹果|水果|果子|货|库存)/,/(?:接|交付?|完成|提交|做|卖掉|卖出)(?:掉|出|一笔|一份|一个|这笔|这份)?(?:大单|小单|订单|果汁|两杯)/,'把补货和交单都留给玩家选','试试果汁摊','两种操作都保留。开店后先采果榨汁，攒够两杯就能在补货和交大单之间选。'],
  ['roster.sweep',/球员|队员|主力|轮换|球场/,/(?:派(?:出|上)?|上|用)(?:这名|这位|一名)?(?:主力|球员|队员)|上场|出场|首发/,/(?:保留|留|休息|轮休|替补|下(?:一)?(?:轮|回合|场))/, '现在上场，还是留到下一轮？','试试轮换排阵','看下轮预告，再派合适的伙伴。刚上场的人会休一轮。'],
  ['expedition.sweep',/潜水|下潜|氧气|珍珠|海贝|贝壳/,/(?:继续|再|往下|往深处|接着)(?:向下|往下|往深处)?(?:潜|取|采|捡|拿|游)|下潜|采珠|收集珍珠|深水|深贝|拿贝壳|捡贝壳/,/(?:返航|回船|回到船|折返|上浮|返船)/,'继续采珠，还是先返船？','试试潜湾归航','越往深处走，回程需要的氧气越多。靠近船停稳才会入账。'],
  ['deck.sweep',/牌|能量/,/(?:回收|弃牌|换能)/,/(?:出牌|打牌|打出|用牌)/,'出牌，还是回收换能量？','试试手牌循环','两种操作都在同一回合可选。回收手牌补能量，出牌则消耗能量。']
]
export function playerChoice(value){
  if(typeof value!=='string'||value.length>1200)return null
  const s=value.normalize('NFKC').replace(/[《「【][^》」】]*[》」】]/gu,' ').replace(/\s+/g,'')
  if(hesitate.test(s)||multiple.test(s)||!delegate.test(s))return null
  const split=s.split(/还是|或者|要么/)
  if(split.length!==2)return null
  // A pair must straddle the connector. A mention in an unrelated clause,
  // setting, comparison, old version or title cannot satisfy an operand.
  const left=split[0].replace(/[,，。；;]$/u,'').split(/[,，。；;]/u).at(-1)
  const right=split[1].replace(/^[,，]/u,'').split(/[,，。；;]/u)[0]
  if(!left||!right||left.length>42||right.length>30)return null
  const hits=branches.filter(([,topic,a,b])=>topic.test(s)&&
    ((a.test(left)&&b.test(right))||(b.test(left)&&a.test(right))))
  if(hits.length!==1)return null
  const [code,,, ,question,reason,explanation]=hits[0]
  return {code,question,reason,explanation,playerChoice:true}
}

export function teamMove(s){
  if(typeof s!=='string'||hesitate.test(s)||multiple.test(s)||/还是|或者|是否|也要|要么|不换|不用|轮流自动|自己行动|同时行动|自行移动|自动跟随/.test(s))return null
  if(/轮换排阵|球员|队员|主力/.test(s)&&/上场|出场|轮换排阵/.test(s)&&/轮休|留力|休息(?:一|1|下)?轮|休一(?:轮|回合)|下(?:一)?轮不能(?:上|用)/.test(s))
    return {code:'roster.sweep',reason:'看下轮预告，选人出场，刚出场的人休一轮',specific:true}
  if(/切换(?:角色|队员|伙伴|同伴)|换人|轮流控制/.test(s)&&/留在|站在|踩住|守住|踏板|机关|过桥/.test(s))
    return {code:'relay.sweep',reason:'换人守住踏板，让另一位过桥。单人轮流操作',specific:true}
  return null
}
