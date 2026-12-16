
import {families,pairs} from './lexicon.mjs'
const caution = [
  ['denied',/没[有法]|不(?:能|可|再|会|允许|支持|提供|涉及|含|是|必|需|用|要|得|具备)|并非|未(?:有|开放|提供|支持)|禁止|仅供|无须|无需|无法|尚未|取消|移除|拒绝|无互动|无(?:法|权|任何|该项|此项)|别再|不能够|缺少/],
  ['agent',/(?:对手|他人|敌人|敌方|队友|系统|电脑|其他玩家|NPC|旁人|自动程序|人工智能|AI)(?:会|来|将|负责|自行|可以|已经|也|可|自动|选择|主动)|由.{0,8}(?:负责|完成|操作)|自动(?:选择|驾驶|整理|建造|建设|回避|完成|躲避|布阵)|旁观|观看|自动通关|自动播放|(?:敌人|对手|敌方|同伴|路人|其他玩家|系统|旁白|反派)(?:直接|偷偷|先|又)?(?:建造|建设|扩建|选择|决定|自行|整理|安排)/iu],
  ['optional',/闲暇|可选|偶尔|也能|还可|还能|顺便|支线|小游戏|彩蛋|附赠|额外模式|番外|过场|仅限|特典|预告片|续作|前作|将于|计划(?:中|推出|加入)|未来版本|预定|尚待|传闻|假如|如果|据说|《|》|“|”|「|」/],
  ['external',/教程视频|剪辑工具|壁纸|软件|无操作|原声带|素材包/]
]
const protect = {
 story:/对话(?:选择|分支|选项)|分支(?:剧情|选择|叙事|结局)|(?:选择|抉择|决定|选择会|选项).{0,6}(?:命运|关系|好感|信任|结局|故事|情节|剧情|伙伴去留|对话|分支)|改变.{0,4}(?:关系|结局|剧情)|剧情抉择|互动小说|视觉小说|恋爱模拟|社交推理|选择回应|投票分支|自选历险体验|自选历险|出示证据|搜[集查寻]线索|调查线索|询问证人|审问证人|还原真相|多视角(?:推进|叙事)/,
 collect:/收纳|家具|室内装饰|房间布置|物品整理|配对消除/,
 traverse:/寻路|找路|步行模拟|读图辨路|徒步|探路|循迹/,
 duel:/格斗|格挡|闪避|弹反|招架|连击反击|精确回避|读招/,
 drive:/赛车|驾驶|漂移|过弯|卡丁车/, fly:/滑翔|穿环|飞行竞速/,
 jump:/平台游戏|平台解谜|[23][dD] 平台|蹬墙|跳跃|跳台|连跳|跑酷/,
 stealth:/潜行|潜入|避开视线|躲藏/, quest:/伙伴招募|小队编成|队伍搭配|阵容搭配|招募|同伴培养/,
 survive:/弹幕|追赶|走位|逃脱|追逐|逃离追击|追捕/,
 tactics:/战棋|塔防|据点争夺|阵地|布阵|回合制战术|站位|走格/,
 pulse:/音游|节拍|节奏游戏|音乐节奏/, circuit:/光路|旋转|接线|线路连接|连通/,
 deck:/牌组|卡组|构筑|牌型|出牌|卡牌战斗|手牌/, settle:/城镇|城市营造|城市规划|城市建设|城市建造|基地建设|基地建造|电网|布局规划|选址/,
 workshop:/烹饪|出售|售卖|经营商店|商店管理|采集制作|进货|烘焙|加工|下单|交货|生产线|制作生存|生存制作/,
 aim:/找物|摄影|拍照|取景|瞄准|追踪目标|隐藏物体/,
 idle:/自动化|挂机游戏|放置经营|自动生产|增量/,
 logic:/推箱|踩踏|滑行|冰面|踏板/, merge:/三消|合并升级|合成消除|交换消除/,
 sport:/射门|挥拍|推杆|网球|足球|高尔夫/
}
const confusions = {
 story:/整理(?:物品|物件|房间)|选择(?:路线|职业|角色|地块|技能)|剧情推进|故事推进|推进剧情|推进故事|故事架构丰富/,
 collect:/整理(?:证词|口供|证据|线索|资料|情报|文件)|布置(?:防线|塔|战术)|阵容搭配|角色装扮/,
 tactics:/卡牌站位|实时对战|自动对战|自走棋|多人在线|团队竞技|团队占点|据点争夺/,
 aim:/武器|射击|摄影棚|镜头编辑/, drive:/车队经理|车队管理|轨道交通|铁路|修车|汽车销售/, fly:/飞机调度|机场管理/,
 traverse:/交易路线|贸易路线|物流|路线编辑|路线解谜|航线|驾驶|列车|运输|跑车|飞行|火车|铺轨/,
 quest:/多人在线|真实玩家|联机|合作对战|自走棋/, workshop:/解谜订单|农场管理|装备制作|恋爱模拟/,
 storyResource:/交易|经营|生存制作|市场|交换物品/,
 logic:/拼图|滑动方块|冰上运动/, jump:/操作平台|游戏平台|平台建设/, deck:/牌组构建工具/
}
export const engines=Object.freeze(Object.keys(families))
const word=(f,m)=>({field:f.field,index:f.index,at:m.index,term:m[0]})
function locate(fields,re) {
 if(!re)return null
 for(const f of fields){
   const m=re.exec(f.text)
   if(m)return word(f,m)
 }
 return null
}
export function readFields(record){
 const tags=record.play.map((text,index)=>({field:'play',index,text}))
 const fields=[...tags,{field:'genre',index:0,text:record.genre},{field:'summary',index:0,text:record.summary||''}]
 for(const [kind,re] of caution){
   const hit=locate(fields,re)
   if(hit)return {fields,stop:{...hit,kind}}
 }
 return {fields,stop:null}
}
// Generated cues cannot supply a verb/operand. They can only point BACK to a
// literal public tag, or to a matching part of the public summary.
export function readWords({fields},v){
 const family=families[v.engine]
 const topic=locate(fields,family)
 const focus=locate(fields,protect[v.engine])
 const lead=fields.find(f=>f.field==='genre')?.text
 const primary=typeof lead==='string'&&!!family&&family.test(lead)&&/射击|驾驶|格斗|潜行|战棋|制作|经营|平台|跳跃|塔防|推理|调查|小说|恋爱|派工|竞速|运动|队伍|建造|建设/.test(lead)
 const trap=locate(fields,confusions[v.engine])||
   (v.key==='story.pulse'?locate(fields,confusions.storyResource):null)
 const links=[]
 for(const f of fields){
   for(const pattern of pairs[v.key]||pairs[v.engine]||[]){
     const reverse=Array.isArray(pattern)
     const m=(reverse?pattern[0]:pattern).exec(f.text)
     if(!m)continue
     const verb=reverse?m[2]:m[1],object=reverse?m[1]:m[2]
     const clause=f.text.slice(0,m.index).split(/[。！？；，、]/u).at(-1)
     const anchored=v.cues?.some(c=>typeof c==='string'&&f.text.includes(c)&&c.includes(m[0]))
     const structured=f.field==='play'&&m[0]===f.text
     // Nominal genre alone, inferred words and ambiguous third-person prose
     // cannot authorize a switch. Narrative roles need cues local to the line.
     const personal=f.field==='summary'&&/^(?:你|玩家)(?:能|可|可以|将|需要|要|必须|将要|亲自|自己|可以亲自|可以自己)?$/.test(clause)
     const ambiguousStory=(v.key==='story.pulse'&&!topic)||
       (v.key==='story.switch'&&object==='方向'&&!focus)||
       (v.key==='story.sweep'&&object==='分支'&&!fields.some(x=>/情节|关系|结局|剧情|命运|对话/.test(x.text)))
     const bound=!ambiguousStory&&!!anchored&&(structured||personal)
     links.push({...word(f,m),verb,object,bound})
   }
 }
 const link=links.find(x=>x.bound)||links[0]||null
 return {topic,focus,trap,link,primary}
}

// These are reasons to show a contrast, not additional action proofs. An
// unqualified label like "动作" or "解谜" has no determinate player operation.
const compareTerms={
 'jump.sweep':/^(?:平台游戏|平台解谜|[23]D 平台|跑酷)$/,
 'jump.switch':/^(?:平台游戏|[23]D 平台|平台解谜)$/,
 'jump.pulse':/^(?:平台解谜|跑酷|平台游戏|[23]D 平台)$/,
 'aim.switch':/^(?:隐藏物体|找物|寻物)$/,
 'stealth.sweep':/^(?:潜行|潜入)$/,
 'tactics.pulse':/^塔防$/, 'tactics.switch':/^(?:回合制战术|战棋)$/,
 'traverse.sweep':/^(?:步行模拟|徒步|路线选择)$/,
 'workshop.switch':/^商店管理$/,
 'idle.sweep':/^(?:挂机游戏|自动生产)$/,
 'deck.switch':/^(?:牌组构建|卡组构筑|组牌)$/,
 'drive.sweep':/^(?:驾驶|赛车)$/, 'drive.switch':/^(?:驾驶|赛车)$/,
 'story.sweep':/^(?:角色关系|好感度|恋爱模拟|分支结局)$/,
 'story.switch':/^(?:调查线索|线索调查|线索推理|询问证人)$/,
 'collect.switch':/^(?:整理|收纳)$/,
 'duel.switch':/^(?:格挡|弹反|精确格挡)$/
}
export function promptWord({fields},v){
 const re=compareTerms[v.key]
 if(!re)return null
 return locate(fields.filter(f=>f.field==='play'&&v.cues?.includes(f.text)),re)
}
export function allPairs(record){
 const context=readFields(record),out=[]
 for(const k of Object.keys(pairs)){
   const key=k.includes('.')?k:k+'.shared'
   const [engine]=key.split('.')
   const found=readWords(context,{key,engine}).link
   if(!found)continue
   const {bound,...hit}=found
   out.push({key,...hit})
 }
 return {stop:context.stop,hits:out}
}

// A quoted public field may name a genre/outcome, without specifying this
// variant. The clarification is about the WORD, not a claim of absence.
const gaps={
 'story.sweep':[/^(?:文字游戏|故事推进|剧情推进|多结局|选择取向|故事架构丰富|剧情驱动)$/,'靠选择改变同伴的信任'],
 'story.switch':[/^(?:推理|解谜|悬疑|调查|侦探推理|推理解谜|文字游戏)$/,'根据对话线索选去处'],
 'story.pulse':[/^(?:剧情推进|故事推进|多结局|生存冒险)$/,'在剧情中交换物资'],
 duel:[/^(?:动作|动作角色扮演|动作冒险|动作类 Rogue|格斗游戏|即时动作|日系角色扮演|动作战斗)$/,'看准时机闪避回应'],
 traverse:[/^(?:探索|开放世界|冒险|迷宫探索|地牢探索)$/,'选路和补给'],
 workshop:[/^(?:管理|制作|模拟经营|经济|时间管理|资源管理|生活模拟|库存管理)$/,'加工产品或卖货'],
 tactics:[/^(?:策略|即时战略|回合战略|大战略|策略角色扮演|战术角色扮演|回合制战斗|战术|军事)$/,'在棋盘上选格布局'],
 circuit:[/^(?:解谜|益智|难题|谜题|拼图|益智游戏)$/,'操作机关接通光路'],
 logic:[/^(?:解谜|益智|环境解谜|机关解谜|谜题)$/,'移动角色触发机关'],
 collect:[/^(?:建造|生活模拟|整理|收集|设计与插画)$/,'摆放或配对物件'],
 quest:[/^(?:动作角色扮演|日系角色扮演|冒险|养成|角色扮演)$/,'为小队安排冒险'],
 survive:[/^(?:生存恐怖|生存|轻度 Rogue|类 Rogue|恐怖)$/,'绕开追兵并拾取增益'],
 deck:[/^(?:卡牌游戏|卡牌|卡牌战斗)$/,'安排手牌组合'],
 settle:[/^(?:沙盒|建造|殖民模拟|基地经营)$/,'靠相邻设施扩建'],
 aim:[/^(?:射击|第一人称射击|第三人称射击|清版射击)$/,'对准目标拍摄']
}
export function wordGap(record,v){
 const spec=gaps[v.key]||gaps[v.engine]
 if(!spec)return null
 const [rx,missing]=spec
 const index=record.play.findIndex(t=>v.cues.includes(t)&&rx.test(t))
 if(index<0)return null
 const term=record.play[index]
 return {source:{field:'play',index,term,at:0},kind:'analogy',key:v.key,
   why:'「'+term+'」没说明能否'+missing+'。'}
}
