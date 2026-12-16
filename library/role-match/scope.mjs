import {fragment} from './fragment.mjs'
import {roles,specFor} from './roles.mjs'
import {strength} from './extract.mjs'
import {tagsOf,leadOf} from './language.mjs'
const alternatives={
 drive:/车队管理|车队经营|赛车经理|修理|修车|改装|造车|直线竞速|赛车支线/,
 jump:/关卡编辑|连段|机关解谜|探索战斗|跑酷战斗|攀登/,
 fly:/机场|调度|飞行模拟|空战|轻功/,traverse:/生存|调查|解谜|迷宫战斗/,
 survive:/构筑|装备|制作|撤离|养成|自动升级/,
 story:/资源管理|经营|生活模拟|回合制|搜证|案件|证词|还原|推理|探案|政治/,
 workshop:/产业|工业|自动化|物流|农场|管理|生存|制作生存/,
 tactics:/团队|多人|实时|即时|争夺|分路|支援|争点|据点|调度|占点|护送|撤离|射击/,
 deck:/战棋|牌型|扑克|计算|倍率|计分|自走|自动|合成|阵型|即时|策略经营|养成|招募|解谜|桌游|棋盘/,
 quest:/回合|行动点|站位|调度|传递|连锁|能量|消除|时机|切换|分工|指令|连击|技能|对抗|配合/,
 collect:/家园|经营|装修|合成|家庭|建造/,duel:/连击|连段|连招|派对|弹幕|团队/,
 pulse:/冒险|节奏动作|弹幕|多人|派对|横版|角色扮演/,
 stealth:/调查|任务|推理|生存|潜行战术/,sport:/管理|球队|模拟经营|阵容|联赛/,
 settle:/交通|自动化|运输|经营|管理|供给|策略|资源|采集/,logic:/递归|物理|建造/,aim:/射击|角色扮演|竞技/
}
const missing={
 drive:'没有造车、调校和车队经营',jump:'省去其余机关、编辑与连段',fly:'不能模拟驾驶舱与空域调度',
 traverse:'省去调查和完整探索流程',survive:'省去装备构筑与撤离决策',
 story:'省去多步调查和资源管理',workshop:'没有生存压力和产业调度',
 tactics:'不含多线支援、指挥和撤离',deck:'不含其他盘面规则和计分系统',
 quest:'不能逐人指挥或控制技能顺序',collect:'没有家庭经营和自由建造',
 duel:'省去角色连招与多人配合',pulse:'省去冒险和其他同步动作',
 stealth:'没有调查和小队指挥',sport:'不含阵容和完整赛制',
 settle:'不含供需、运力与生产调度',logic:'没有递归或真实物理模拟',aim:'只做观察，省去原有对抗'
}
const labels={
 drive:'弯道驾驶',jump:'平台起跳',fly:'滑翔穿环',traverse:'找路补给',survive:'走位回避',circuit:'转动接线',
 story:'分支判断',workshop:'加工交易',tactics:'回合布局',deck:'手牌组合',collect:'收纳配对',duel:'闪躲回弹',
 pulse:'按拍输入',stealth:'避开视线',quest:'伙伴冒险',idle:'短局增产',sport:'单项练习',merge:'消除合并',
 settle:'街区布局',logic:'空间推移',aim:'观察拍摄',dispatch:'信使分派'
}
export const dispatchInfo={
 sweep:['分派人手处理任务','看时限派信使并召回改派','时限与三条航线由本局设定'],
 switch:['分派人手参与生产','两名信使分工备料与装箱','只保留两项备料和一次装箱'],
 pulse:['根据预告调整派工','预判风向把信使调往下一站','风向与到站时机由本局设计']
}
const pattern=/^(?:sweep|switch|pulse)$/
const none=()=>({kind:'none',why:'缺少可核对的玩法选择',loss:'请先选择一项玩法再核对'})
function loss(flags,base){
 const limits=['联机','开放世界','拟真物理','实时指挥'].filter((_,i)=>flags&(1<<i))
 if(!limits.length)return base
 return '不含'+limits.join('、')+'。'+base
}
export function fromSelection(row,v){
 if(typeof v!=='string')return v
 const answer=row?.available?.[0]?.find(x=>x.key===v)
 if(answer)return answer
 if(!/^[@?][a-z]+(?:\.(?:sweep|switch|pulse))?$/.test(v))return
 const [engine,p='sweep']=v.slice(1).split('.')
 return {engine,pattern:p,key:v,mode:'custom'}
}
export function evaluate(r,v,pack){
 const e=v?.engine,p=v?.pattern
 if(!r||typeof e!=='string'||typeof p!=='string'||!Object.hasOwn(labels,e)||!pattern.test(p)||['veto','reject'].includes(v?.proof?.decision||v?.decision))return none()
 const [mask,claims,orders]=pack
 const rule=specFor(e,p),tags=tagsOf(r)
 const manual=v.mode==='custom'||v.confidence==='manual'||['author-answer','manual-choice','manual-variant'].includes(v.rule)||/^[@?]/.test(v.key||'')
 const info=dispatchInfo[p]
 const caution=alternatives[e]?.test(tags)
 const omitted=loss(mask,e==='dispatch'?info[2]:caution?missing[e]:rule.loss)
 if(manual)return {kind:'custom',why:'这项玩法由你指定或补答',loss:loss(mask,'不计作原作的玩法依据')}
 if(v.key&&v.key!==e+'.'+p||v.store?.appid!=null&&r.steamId!==v.store.appid)return none()
 const known=pack[v.store?.lang==='schinese'?4:3]
 if(known&&v.store?.digest&&known!==v.store.digest)return none()
 const asked=v.proof&&v.proof.decision!=='pass'||['confirm','ask'].includes(v.decision)
 if(e==='dispatch'){
   const h=orders.find(a=>a[0]===p)
   if(!h)return {kind:'analogy',why:'未证实玩家能给多人分派任务',loss:omitted}
   if(v.witness&&(v.witness.actionAt!==h[4]||v.witness.actionSize!==h[5])||v.store&&v.store.digest!==pack[h[1]==='english'?3:4])return none()
   const strong=h[6]&&v.confidence!=='partial'&&!asked
   const lead=/调度|派工|派遣|分配人手|多线指挥|分路支援|人员管理|工位管理|人员分配|任务分配|调配人员|多线调度/.test(leadOf(r))
   const compete=/角色扮演|动作|格斗|射击|多人|大型|竞技|塔防|阵容|自动对战|卡牌|战略|生活模拟/.test(tags)
   if(!strong)return {kind:'analogy',why:'有分派线索，信使规则需你确认',loss:omitted}
   const core=lead&&!compete&&!!h[7]
   return {kind:core?'core':'part',why:(core?'主要选择是':'只借用')+info[0],loss:omitted}
 }
 const hit=claims.find(h=>roles[h[0]]===rule)
 const sibling=claims.find(h=>roles[h[0]].engine===e&&h[8]&&!h[9])
 if(asked)return {kind:'analogy',why:'请确认是否愿意改成'+labels[e],loss:omitted}
 if(hit&&strength(hit,rule,r)&&!caution){
   return {kind:'core',why:'主要选择能对上'+rule.what,loss:omitted}
 }
 if(hit?.[8]||sibling){
   const local=fragment(r,e)
   const why=hit?.[9]?'仅见可选活动，保留局部动作':!hit?.[8]?'只借相近动作，'+labels[e]+'有改动':
     local?'只借'+local+'，具体规则有所简化':caution||rule.other.test(tags)?'只取'+labels[e]+'，另有其他主要决策':
     '只借局部动作，'+labels[e]+'主次未定'
   return {kind:'part',why,loss:omitted}
 }
 const local=fragment(r,e)
 if(local)return {kind:'part',why:'资料只支持借用'+local+'这一环',loss:omitted}
 return {kind:'analogy',why:'动作证据有限，'+labels[e]+'属改编',loss:omitted}
}
