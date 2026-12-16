// One row per transferable decision. Columns are action, governing condition and
// observable result. Only a result in the same source sentence can close a chain.
// A shared family entry claims just the common operation, not a specific layout.
const rules = {
 jump:['控制起跳',/起跳|跳跃|连跳|二段跳|跑跳|跳上|跳到/,/高低|跳台|平台|缺口|落点|精准|间距/,/落在|踩稳|摘到|拿到|越过|跳过/],
 fly:['改变飞行方向',/滑翔|操纵飞行|驾驶飞|飞行|飞越/,/穿环|航门|高度|方向|航线|竞速/,/穿过|穿越|通过|抵达/],
 drive:['驾驶或过弯',/驾驶(?!舱)|过弯|控制转向|漂移|跑圈/,/赛道|弯道|车线|计时|赛车|竞速|汽车模拟/,/缩短用时|刷新圈速|过线|通过|冲线/],
 traverse:['选择路线',/绕路|找路|选.{0,3}路线|寻找路径|徒步|步行/,/补给|近路|消耗|燃料|岔路|体力/,/补充|恢复|抵达|到达/],
 survive:['躲开追逐',/躲避|避开|走位|闪避|绕开/,/追逐|追兵|包围|追赶|弹幕|围攻/,/捡到|拾取|收集|获得护盾/],
 'aim.sweep':['跟随目标拍摄',/拍摄|取景|拍照|跟拍/,/移动目标|移动的|跟踪|追踪|对准/,/照片|记录下|拍下/],
 'aim.switch':['找出被挡住的目标',/寻找物件|找物|寻物|辨认|找出/,/隐藏|遮挡|掩藏|藏在/,/发现|找到|认出/],
 stealth:['观察后绕行',/潜行|潜入|躲藏|藏身|绕行/,/视线|探照|巡逻|阴影|暴露/,/通过|脱身|未被发现|避开/],
 duel:['看准时机回应',/回击|反击|反弹|招架|弹反/,/时机|躲避|闪避|方向|预兆|预判/,/打断|击退|反弹回|连击/],
 'pulse.pulse':['踩准乐拍',/按拍|踩点|按键|点按|击拍|敲击/, /音符|节拍|拍点|音乐|判定线/,/连击|命中|得分/],
 'pulse.switch':['分轨接拍',/敲击|接拍|击打|按键|输入/,/双轨|左右轨|两条轨|上下轨/,/连击|命中|得分/],
 'pulse.sweep':['按住长音',/按住|长按|松手/,/长音|尾音|音符/,/连击|命中|得分/],
 'deck.switch':['调整牌组',/牌组构建|组建卡?组|构筑.{0,2}牌组|组牌|挑选卡牌|换牌|组建牌组|更换卡牌/,/卡牌战斗|卡牌对战|回合制战斗|牌库|手牌上限|抽牌|替换|费用/,/加入牌组|移除|抽到|拿到新牌|改变.{0,4}牌组/],
 'deck.pulse':['安排出牌顺序',/出牌|打出.{0,3}牌|使用卡牌/,/先后|顺序|次序|连续|依次/,/触发连锁|获得加成|额外点亮|连锁加成/],
 'deck.sweep':['留能量出牌',/出牌|打出.{0,3}牌|使用卡牌/,/费用|法力|能量|回收|消耗/,/返还|恢复|回能/],
 'story.sweep':['选择如何回应',/选择|抉择|说服|回应|决定/,/对话|同伴|信任|关系|好感|交谈/,/好感.{0,3}变化|影响.{0,6}关系|改变.{0,6}关系|失去信任|提升好感/],
 'story.switch':['按线索选去处',/选择|判断|推断|决定/,/线索|口信|对话|提示/,/抵达|找对|走错|绕路/],
 'story.pulse':['权衡物资',/选择|决定|换取|抉择/,/物资|补给|资源消耗|资源有限/,/耗尽|消耗|失去|剩下/],
 'workshop.sweep':['采料或加工',/加工|制作|采料|伐木/,/原料|木材|材料|原木|采集|木料/,/交付|交货|卖出|建仓|扩产/],
 'workshop.switch':['经营和交易',/报价|交易|售卖|出售|卖出|进货|定价|买卖/,/预算|顾客|客人|价格|成本|商店管理|资金/,/赚|利润|成交|收入|盈利|拒绝/],
 'workshop.pulse':['采收或加工',/采收|采果|收获|加工/,/订单|果实|农产品|作物|农场/,/出货|交货|交付|卖出/],
 'idle.sweep':['安排自动产出',/自动生产|自动采集|自动化|挂机游戏|挂机收益/,/升级|增量|产能|资源管理|扩建|生产线/,/增加产量|提升产量|产量翻倍|提高收入|累积收益/],
 'idle.switch':['卖出或再投资',/售卖|出售|再投资|扩建/,/价格|行情|标价|涨价/,/收入|产能|赚取/],
 'tactics.sweep':['扩展领地',/占领|扩张|扩展领地/,/地块|领地|领土|相邻格/,/夺回|截断|扩大|控制区/],
 'tactics.switch':['走格调整站位',/走格|走棋|移动棋子|调整站位/,/六角格|回合|行动点|格子|棋盘/,/拦住|拦截|阻止|挡住/],
 'tactics.pulse':['选点布防',/布置|安放|部署|建造|布防/,/塔防|防御塔|防守设施|防线|沿路/,/守住|挡住|抵挡|拦截|阻止/],
 'settle.sweep':['安排住宅与设施',/选址|安置|规划|建造|建设/,/住宅|住房|公共设施|市政|居民/,/入住|住进|吸引居民|增加人口/],
 'settle.switch':['连通供能',/连接|接通|供电|输电/,/电网|能源|电力|电源/,/开始运转|开工|供能|恢复供电/],
 'settle.pulse':['搭配相邻景观',/安放|布置|摆放|装饰/,/相邻|邻居|街区|住宅/,/入住|住进|连成/],
 'collect.switch':['物品归位',/整理|收纳|归位|分类/,/物品|空间限制|库存管理|相同类型/,/归位|放回|清空/],
 'quest.switch':['招募搭档',/招募|挑选同伴|选择队友|搭配队友/,/伙伴|队员|羁绊|特长|技能组合/,/加成|生效|获得能力/],
 'quest.pulse':['培养队员',/训练|休息|培养|学习/,/体力|经验|技能点/,/恢复|解锁|学会/],
 'logic.sweep':['推箱进位',/推箱|推动箱子|推着箱子/,/空间限制|位置|目标格|方向|墙角|格子/,/到达|推入|推到|归位/],
 'logic.switch':['踩板开路',/踩|压住|触发/,/踏板|开关|机关/,/开门|打开|通路|通行/],
 'circuit.sweep':['转动光路',/旋转|转动|调整方向/,/光路|光束|镜片/,/照亮|点亮|接通|连通/],
 'dispatch.sweep':['分派人手',/分派|指派|派遣|调派/,/限时|时限|截止|时间限制/,/完成任务|送达|迟到/],
 'deduce.switch':['核对并排除',/比对|对照|核对|比较/,/证据|证词|线索|口供/,/排除|找出|锁定/],
 'aim.pulse':['按序连拍',/拍摄|连拍|拍照/,/依次|编号|先后|顺序/,/连线|加分|连击/],
 'quest.sweep':['接取收集委托',/接单|接取|选择委托/,/收集|采果|摘星/,/完成|交付|交差/],
 'idle.pulse':['蓄力增产',/连按|蓄力|连续点击/,/生产|产能|冷却/,/增产|加速|翻倍/],
 'collect.sweep':['挨着家具摆放',/摆放|布置|摆设|放置/,/邻接|相邻|指定家具|紧挨/,/符合|满足|完成/],
 'collect.pulse':['配出同款',/配对|找对|配成/,/同款|相同|同类/,/移除|收走|消失/],
 'sport.sweep':['瞄准球门',/射门|踢球/,/蓄力|力度|角度/,/破门|进球|得分/],
 'sport.switch':['接球后回击',/接球|回球|回击/,/来球|跑位|空当|落点/,/得分|接住|失分/],
 'sport.pulse':['控力推杆',/推杆|击球/,/力度|蓄力|方向/,/入洞|进洞/],
 'merge.sweep':['交换凑三枚',/互换|交换/,/相邻|三枚|三颗|三消/,/消除|消失|补位/],
 'merge.switch':['合并同级物品',/合并|合成/,/相邻|同级|同种/,/高级|升级|进阶/],
 'merge.pulse':['沿同类连线',/连线|划线/,/相邻|同类|同色/,/消除|消失|收走/],
 'logic.pulse':['滑行找落点',/滑行|滑动/,/墙面|挡板|冰面|障碍/,/停下|停在|停止/],
 'circuit.switch':['联动齿轮',/转动|旋转/,/齿轮|联动/,/反转|带动|接通/],
 'circuit.pulse':['移动整列',/移动|滑动/,/整列|整行/,/连通|接通|点亮/],
 'dispatch.switch':['给不同工序派人',/指派|调配|分派|安排工人/,/工位|工序|加工|生产线/,/完成|加工出|装箱/],
 'dispatch.pulse':['按预告调派',/调派|分派|派遣/,/预告|预报|风向|时间窗/,/送达|错过|赶上/],
 'deduce.sweep':['核对到站时间',/比对|核对|对照/,/时刻表|时差|到站时间/,/排除|赶上|错过/],
 'deduce.pulse':['还原换乘路线',/追查|还原|推断/,/换乘|交接|顺序/,/找出|查明|锁定/],
 'construct.sweep':['搭桥连通两端',/搭桥|架桥|建造桥梁|铺设桥板/,/两端|河岸|桥板|对岸|有限材料/,/连通|通行|通过|过河/],
 'construct.switch':['按图拼搭',/拼搭|拼接|拼出/,/图样|图案|示意图|形状/,/吻合|匹配|重合/],
 'construct.pulse':['围出指定区域',/围出|围住|围合/,/格数|面积|格子/,/闭合|形成|圈出/],
 expedition:['采集并考虑返程',/采集|打捞|拾取|收集物资/,/氧气|背包|负重|返程|容量|潮汐/,/带回|返航|回船|入库|上交/]
}
const manual=v=>v?.mode!=='rule'||v.confidence==='editorial'||v.selected===true||v.locked||/^(manual|author|custom)/.test(v.rule||'')
const active=v=>v.proof?.decision==='pass'&&!v.proof.issue&&(!v.decision||v.decision==='pass')&&['strong','partial'].includes(v.confidence)
const protectedChoice=r=>r?.editorial||['selectedKey','selection','answer','recipe','selected','choice','choices'].some(k=>r?.[k]!=null)
const source=(text,field,index=-1,at=0)=>({text,field,index,at})
const avoid=/不(?:会|能|用|必|可|支持|含|需要)|无法|并非|取消|不再|无需|没有|禁止|未开放|并未|不许|没法|不能|不让|不进行|不提供|不负责|不操作|不参与|不涉及|未提供|仅限|只能观看|并无|自动完成|自动驾驶|自动出牌|自动操作|代为|电脑控制|不允许|未能|不具备|缺少|缺乏|非玩家|并不/
function lines(r){
 const tags=[source(r.genre||'','genre'),...r.play.map((t,i)=>source(t,'play',i))]
 const summary=[]
 if(typeof r.summary==='string'){
  const text=r.summary.replace(/《[^》]*》|【[^】]*】/g,t=>' '.repeat(t.length))
  for(const m of text.matchAll(/[^。！？；\n]+/g))summary.push(source(m[0],'summary',-1,m.index))
 }
 return {tags,summary}
}
const notPlayer=/对手|敌人|同伴会|队友会|系统会|由系统|将来|预计|NPC|非玩家|旁观|观看|他人|宣传|预告|后续版本|资料片|扩展包|上一作|前作|还可|也可|顺便|支线|小游戏|赛后|例如|可选模式|背景|演示|观战|预览|续作|而非|还可以/i
function match(lines,re,other=[]){
 for(const line of lines){
  const m=re.exec(line.text)
  if(!m||avoid.test(line.text)||notPlayer.test(line.text))continue
  const hit={field:line.field,index:line.index,at:line.at+m.index,size:m[0].length}
  if(other.some(x=>x&&x.index===hit.index&&x.field===hit.field&&x.at<hit.at+hit.size&&hit.at<x.at+x.size))continue
  return hit
 }
 return null
}
function observe(key,spec,lines,summary){
 const [verb,act,when,out]=spec
 const action=match(lines,act)
 if(!action)return null
 const constraint=match(lines,when,[action])
 let result=null
 if(summary&&constraint){
  const a=action.at,b=constraint.at
  const within=(i,j)=>!/[；！。？]|[，,].{0,10}(?:另外|接着|而|其他|玩家还|同时|另有|但|如果)|然后|此外|反之|否则/.test(lines[0].text.slice(i-lines[0].at,j-lines[0].at))
  if(Math.abs(a-b)>25||!within(Math.min(a,b),Math.max(a,b)))return {key,verb,level:1,focus:false,source:'summary',action,constraint:null,result:null}
  const x=match(lines,out,[action,constraint])
  if(x&&x.at>=Math.max(a+action.size,b+constraint.size)&&x.at-Math.min(a,b)<=32&&within(Math.min(a,b),x.at)&&x.at-Math.max(a+action.size,b+constraint.size)<=9)result=x
 }
 const focus=summary?lines[0].at===0:action.index<=1
 const level=result?3:constraint?2:1
 return {key,verb,level,focus,source:summary?'summary':'tags',action,constraint,result}
}
function inspect(v,words){
 const key=v.key
 const spec=Object.hasOwn(rules,key)?rules[key]:Object.hasOwn(rules,v.engine)?rules[v.engine]:null
 const row={key,eligible:active(v),covered:!!spec,level:0}
 if(!spec)return row
 const candidates=words.summary.map(line=>observe(key,spec,[line],true))
 candidates.push(observe(key,spec,words.tags,false))
 const best=candidates.filter(Boolean).sort((a,b)=>b.level-a.level)[0]
 return best?{...row,...best}:row
}
const veto=(v,first)=>first.level>0||!first.covered||v.confidence==='strong'||v.archive||v.witness||v.store?.evidence?.length
const name=x=>x.source==='summary'?'简述':'标签'
function explain(x,r){
 const p=x.constraint
 const condition=(p.field==='play'?r.play[p.index]:r[p.field]).slice(p.at,p.at+p.size)
 return name(x)+'提到“'+condition+'”，可对照“'+x.verb+'”'+(x.result?'，同句也有结果线索。':'，结果尚待核对。')
}

// Suggestions only. Pass a live record and row.available[0], or the entire profile.
// An existing selection remains authoritative. No candidate is instantiated or applied here.
export function recommend(record,choices,selectedKey){
 const list=Array.isArray(choices)?choices:choices?.available?.[0]
 const before=typeof list?.[0]?.key==='string'?list[0].key:null
 const reply=(decision,code,why,ranking=[],suggested=null)=>({decision,code,before,suggested,why,ranking})
 const abstain=(code,text,ranks)=>reply('abstain',code,text,ranks)
 const keep=(code,text,ranks)=>reply('keep',code,text,ranks)
 if(!Array.isArray(list)||list.length<2)return abstain('single','没有第二项可比较。')
 if(selectedKey!=null||protectedChoice(choices)||protectedChoice(record)||list.some(manual))return keep('protected','保留作者或编辑已经选定的操作。')
 if(!record||(record.summary!=null&&typeof record.summary!=='string')||typeof record.genre!=='string'||!Array.isArray(record.play)||record.play.some(t=>typeof t!=='string')||
    new Set(list.map(x=>x.key)).size!==list.length||list.some(v=>typeof v.engine!=='string'||!['sweep','switch','pulse'].includes(v.pattern)||v.key!==v.engine+'.'+v.pattern))return abstain('input','材料或选项不完整。')
 if(!active(list[0])||list.filter(active).length<2)return abstain('gate','能直接比较的已通过选项不足两项。')
 const words=lines(record)
 if([...words.summary,...words.tags].some(x=>avoid.test(x.text)))return abstain('negative','出现否定或能力限制，请先核对动作。')
 const ordered=list.map(v=>inspect(v,words))
 const first=ordered[0]
 const ranking=ordered.slice().sort((a,b)=>Number(b.eligible)-Number(a.eligible)||b.level-a.level)
 if(veto(list[0],first)){
  return first.level>=2?keep('backed',explain(first,record),ranking):abstain('incumbent','首项另有动作线索或尚不能同等比较。',ranking)
 }
 const next=ranking.filter(x=>x.eligible&&x.level>=2)
 if(!next.length)return abstain('thin','只见单个操作或题材，缺少相应条件。',ranking)
 const best=next[0]
 if(!best.focus||ordered.some(x=>x!==best&&x.level>=best.level)||
    (best.source==='tags'&&words.summary.length)||words.summary.some(x=>notPlayer.test(x.text)))return abstain('mixed','存在并列、支线或资料冲突，请自行取舍。',ranking)
 return reply('suggest',best.result?'chain':'partial',explain(best,record),ranking,best.key)
}
