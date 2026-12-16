// No IO, identifiers, optional selectors, arbitrary histogram labels or sample-dependent filters.
import {observe} from './observe.mjs'
const N=1000
const sum=(rows,p)=>rows.reduce((n,x)=>n+Number(!!p(x)),0)
const categories=(rows,names,f)=>Object.fromEntries(names.map(k=>[k,sum(rows,x=>f(x)===k)]))
const tri=(rows,f)=>({成立:sum(rows,x=>f(x)===true),未成立:sum(rows,x=>f(x)===false),
  待验:sum(rows,x=>typeof f(x)!=='boolean')})
export function wilson(n){
  const z=1.95996398454,k=z*z/N,p=n/N,mid=(p+k/2)/(1+k),d=z*Math.sqrt(p*(1-p)/N+k/(4*N))/(1+k)
  return {组数:n,占全部百分比:n/10,威尔逊百分之九十五区间百分比:[mid-d,mid+d].map(v=>Math.round(Math.max(0,Math.min(1,v))*10000)/100)}
}
const names=['玩法','画面','操控']
function roleCounts(rows){
  return {分母:rows.length,档案声明:sum(rows,v=>v.mode==='dossier'),局部规则声明:sum(rows,v=>v.mode==='rule'),
    自选或替代:sum(rows,v=>v.mode==='custom'),缺选项:sum(rows,v=>v.mode==='gap'),模式待验:sum(rows,v=>v.mode==='pending'),
    明确通过:sum(rows,v=>v.decision==='pass'),需确认:sum(rows,v=>v.decision==='confirm'),
    否决:sum(rows,v=>v.decision==='veto'),置信待验:sum(rows,v=>v.decision==='pending')}
}
const causeLabels=['原身份或顺序不符','已有选项未采用','原位缺选项','自选或替代','缺少可核对的原位记录',
  '明确否决','需要确认','无明确置信结论','声明通过']
function byRole(rows,i){
  const roles=rows.map(x=>x.roles[i])
  const causes=categories(roles,causeLabels,x=>x.reason)
  const leading=causeLabels.slice(0,-1).filter(k=>causes[k]>0).sort((a,b)=>causes[b]-causes[a])
  const labels=[['玩法对照待验','改路线后结局及得分事件相同','已观察到玩法差异'],
    ['画面对照缺失或帧不足','可比较帧不足','画面对照记录不全或不一致','画面复演不稳定','结构差异未达判据','强边差异未达判据','已观察到结构差异'],
    ['操控对照待验','手感响应未达判据','已观察到操控差异']]
  const reason=x=>[x.m.playReason,x.m.world.reason,x.m.feelReason][i]
  const bound=rows.filter(x=>x.bound)
  return {...roleCounts(roles),已知原位缺失:sum(roles,x=>x.missing===true),未获明确通过:N-causes.声明通过,
    首要方案缺口:leading[0]??'无',方案互斥分解:causes,绑定后效果分母:bound.length,
    绑定后效果互斥分解:categories(bound,labels[i],reason)}
}
const causes=['原身份或顺序不符','进程异常或超时','中断','至少一项原位缺失','其余阻断','没有可核对的方案状态',
  '方案未绑定原三项','仍需确认','缺明确置信结论','首次操作记录待验','首次未赢得五分','输入或得分序列未证',
  '复演或场景重置未证','其他控制或画面对照未证','组合观察成立']
function cohort(rows){
  return {组数:rows.length,五分获胜:sum(rows,x=>x.m.won),输入与重置复演:sum(rows,x=>x.m.repeated),
    玩法对照:sum(rows,x=>x.m.play),画面对照:sum(rows,x=>x.m.world.geometry),手感对照:sum(rows,x=>x.m.feel),
    组合观察成立:sum(rows,x=>x.m.all)}
}
function view(rows,field){
  return {复演稳定:tri(rows,x=>x.m[field].stable),强边差异:tri(rows,x=>x.m[field].pixels),
    结构差异:tri(rows,x=>x.m[field].structure),几何判据:tri(rows,x=>x.m[field].geometry)}
}
export function aggregate(entries,synthetic){
  if(typeof synthetic!=='boolean'||!Array.isArray(entries)||entries.length!==N||
    !Array.from(entries).every((x,i)=>x?.row?.n===i+1&&Array.isArray(x.row.issues)&&Array.isArray(x.affected)&&
      x.affected.length===3&&Array.from(x.affected).every(v=>typeof v==='boolean')))throw Error('sequence unavailable')
  const rows=entries.map(({row,affected})=>observe(row,affected)),raw=f=>sum(entries,x=>f(x.row))
  const count=f=>sum(rows,f),stat=f=>wilson(count(f)),measure=f=>tri(rows,x=>f(x.m))
  const bound=rows.filter(x=>x.bound),group=f=>cohort(bound.filter(f))
  const plan={声明就绪:stat(x=>x.ready),声明阻断:count(x=>x.blocked),状态待验:count(x=>!x.ready&&!x.blocked),
    原顺序绑定就绪:stat(x=>x.bound),声明就绪但未核对绑定:count(x=>x.ready&&!x.bound),
    绑定且全档案:stat(x=>x.sources==='dossier'),绑定且含局部规则:stat(x=>['mixed','rule'].includes(x.sources)),
    其中全规则:count(x=>x.sources==='rule'),其中档案与规则混合:count(x=>x.sources==='mixed'),
    绑定且三项明确通过:stat(x=>x.bound&&x.confidence==='pass'),
    绑定且需确认:count(x=>x.bound&&x.confidence==='confirm'),绑定但置信待验:count(x=>x.bound&&x.confidence==='pending'),
    全卷至少一项需确认:count(x=>x.roles.some(r=>r.decision==='confirm')),
    全卷至少一项否决:count(x=>x.roles.some(r=>r.decision==='veto')),
    全卷至少一项原位缺失:count(x=>x.count>0),缺失项数互斥分解:{零项:count(x=>x.missing===0),
      一项:count(x=>x.missing===1),两项:count(x=>x.missing===2),三项:count(x=>x.missing===3),项数待验:count(x=>x.missing===null)},
    身份或顺序异常:count(x=>x.roles.some(v=>v.identity)),进程异常:count(x=>x.exception),中断:count(x=>x.interrupted)}
  const simultaneous=stat(x=>x.bound&&x.m.all)
  return {
    类型:synthetic?'全人工构造演示，仅验证计算':'封卷后内部机器观察，未经人工来源核验',
    分母:{原顺序组:N,原角色位置:N*3,每个方向:N,经独立验证可玩组:'待验'},
    原登记判分:{原有据方案:'待验',原可玩:'待验',移动协议得分:null,动作协议得分:null,相似聚类:'待验',独立凭据:'待验'},
    已记录的机器观察:{
      移动复演:raw(r=>r.A==='mechanical_replay'),动作复演:raw(r=>r.B==='mechanical_replay'),
      原协议静置未赢复演证据:raw(r=>r.A==='mechanical_replay'&&!!r.motion?.idleHash||
        r.B==='mechanical_replay'&&['playing','lost'].includes(r.action?.idle)),
      共同动作触发:raw(r=>r.E?.triggered),共同目标和复演:raw(r=>r.E?.status==='observed'),
      共同控制:raw(r=>r.E?.controlSupported),共同画面:raw(r=>r.E?.art?.screenWorld?.geometryEffect),
      共同控制及画面:raw(r=>r.E?.controlSupported&&r.E?.art?.screenWorld?.geometryEffect),
      超原上限:raw(r=>r.E?.overOriginalCap),缺显示画面对照:raw(r=>!r.E?.art?.screenWorld||r.E.art.screenWorld.error),
      已披露需确认:raw(r=>r.E?.layered?.tentative?.length||r.D?.tentative?.length)},
    附加观察:{
      方案:plan,三千位置:roleCounts(rows.flatMap(x=>x.roles)),方向:Object.fromEntries(names.map((s,i)=>[s,byRole(rows,i)])),
      首次操作:{五分获胜:measure(m=>m.won),逐次一到五分:measure(m=>m.increments),记录非零输入:measure(m=>m.input),
        显示输入复演:measure(m=>m.display),场景重置后复演:measure(m=>m.reset),时钟一致:measure(m=>m.clock),
        同时长静置:categories(rows,['静置获胜','静置得分未获胜','静置未得分未获胜','待验'],x=>x.m.idleStatus),
        去动作键不足五分:measure(m=>m.noAction),去方向键不足五分:measure(m=>m.noDirection),必要输入:measure(m=>m.necessary)},
      单项对照:{玩法路线改变得分事件或结局:measure(m=>m.pattern),操控改变得分事件或结局:measure(m=>m.feelEvents),
        玩法含时钟校验:measure(m=>m.play),手感多种响应证据含时钟校验:measure(m=>m.feel),
        改世界时逻辑时序稳定:measure(m=>m.artTiming),显示时钟换世界:view(rows,'world'),
        固定时钟换世界:view(rows,'fixed'),单去外观:view(rows,'look')},
      交集:{绑定且三方向有对照差异:stat(x=>x.bound&&x.m.play&&x.m.feel&&x.m.world.geometry),
        绑定与动作画面同时成立:simultaneous,其中原帧上限内:stat(x=>x.bound&&x.m.all&&x.m.timed===false),
        其中三项明确通过:stat(x=>x.bound&&x.m.all&&x.confidence==='pass'),
        三项明确通过且未超原帧上限:stat(x=>x.bound&&x.m.all&&x.confidence==='pass'&&x.m.timed===false)},
      绑定后分层:{全部:cohort(bound),全档案:group(x=>x.sources==='dossier'),含规则:group(x=>x.sources!=='dossier'),
        三项明确通过:group(x=>x.confidence==='pass'),仍需确认:group(x=>x.confidence==='confirm'),置信待验:group(x=>x.confidence==='pending')},
      首要卡点互斥分解:categories(rows,causes,x=>x.why)},
    未记录或不能由此证明:{界面点击重开:'待验',用户同意替代:'待验',真人试玩与喜好:'待验',改版导出离线:'待验',
      换实际参考作品的影响:'待验',逐项来源语义:'待验',完整艺术审核:'待验'}
  }
}
