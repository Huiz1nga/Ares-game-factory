import {main,sides,tally,matched,yes} from './stats.mjs'
const count=(rows,f)=>rows.filter(f).length
const same=(rows,k)=>count(rows,r=>r[k])
const ratio=x=>x.absent===x.n?'缺版':x.pass+'/'+x.eligible
const full=x=>[ratio(x),x.structure,x.edges,x.both,x.absent,x.unresolved]
const shift=x=>[x.passBoth,x.gain,x.loss,x.neither,x.unmatched]
const controls=[['world','引擎原景 → 世界'],['paper','世界 → 纸纹'],['pixel','世界 → 像素（关保护）'],['grade','世界 → 纯取色（关保护）'],['deep','世界 → 深色（关保护）'],['secondGrade','深色 → 另叠取色（均关保护）'],['gradeWithGuard','深色 → 另叠取色（正常保护）'],['protect_pixel','像素，恢复保护'],['protect_spectrum','纯取色，恢复保护'],['protect_deep','深色，恢复保护'],['protect_deepGrade','深色叠取色，恢复保护']]
export function build(run,data,motion,check){
  const details={},clean={}
  for(const side of sides){
    const rows=run.rows.filter(r=>r.side===side&&r.clock==='screen'&&main.includes(r.style))
    const cont=Object.entries(check.pairs).filter(([k])=>k.startsWith(side+'/')).map(x=>x[1])
    const engineData={}
    for(const e of run.engines){
      const sub=rows.filter(x=>x.engine===e),tests=motion[side+'/'+e]||[]
      const looks=Object.fromEntries(main.map(l=>[l,tally(sub.filter(x=>x.style===l))]))
      engineData[e]={looks,actions:{n:tests.length,...Object.fromEntries(['vsIdle','vsNoConfirm','feel'].map(k=>[k,count(tests,x=>x[k]!=null)]))}}
    }
    details[side]={engineData,continuity:{n:cont.length,display:same(cont,'display'),exact:same(cont,'exact'),numeric:same(cont,'numeric')}}
  }
  for(const [pair,list] of Object.entries(check.comparisons)){
    const [from,to]=pair.split('_')
    const state=new Map(list.map(r=>[[r.engine,r.pattern,r.world].join('/'),r]))
    const eligible=run.rows.filter(x=>x.side===from&&x.clock==='screen'&&main.includes(x.style)&&matched(x)&&matched(run.get(x,{side:to})))
    // Prefer full state equality between versions and numeric state within a world swap.
    const both=eligible.filter(x=>[x.world,x.to].every(w=>{
      const key=[x.engine,x.pattern,w].join('/')
      const t=state.get(key)
      return t?.exact&&t.display&&[from,to].every(v=>{
        const u=check.pairs[[v,x.engine,x.pattern,x.world].join('/')]
        return u?.numeric&&u.display
      })
    }))
    clean[pair]={total:eligible.length,locked:both.length,
      gain:count(both,x=>!yes(x)&&yes(run.get(x,{side:to}))),loss:count(both,x=>yes(x)&&!yes(run.get(x,{side:to}))),
      actions:{n:list.length,display:same(list,'display'),exact:same(list,'exact'),inputs:same(list,'gameInputs'),results:same(list,'game')}}
  }
  return {...data,details,clean}
}
export function markdown(run,report,pics){
  const {stats,versionPairs,chrome,details,clean}=report
  const lines=[]
  const line=s=>lines.push(s,'')
  const table=(head,body)=>{const row=r=>'| '+r.join(' | ')+' |';lines.push(row(head),row(head.map(()=>'---')),...body.map(row),'')}
  const pairHeader=['均达标','新增达标','不再达标','均未达标','无法配对']
  line('# 公开合成场景对照')
  line('每个场景比较相邻两种世界。表中的“达标”只指三帧落笔和边缘的几何判据。[查看同机位图册](index.html) · [公开统计](stats.json) · 方法及风险见 checks/phase6/scene-baseline/README.md')
  line('Chrome '+chrome+'，每个版本安排 '+run.engines.length+' 种玩法 × 3 变体 × 4 个有向世界对 × 7 种主画法。每种玩法另有 4 档关闭保护的诊断，不混入主画法。')
  line('候选与 I 的场景、画法和运行时文件'+(report.versions[1].digest===report.versions[2].digest?'字节相同，共用计算结果。':'摘要不同，只有完全相同的模块组合复用计算结果。'))
  line('## 画面对照')
  line('达标数的分母为可比较的世界对。右侧单列版本无此玩法、缺帧及其他待查。固定步长及显示时钟分开统计。')
  const header=['达标/可比','仅落笔不足','仅边缘不足','两项不足','缺版','待查']
  table(['版本','时钟',...header],sides.flatMap(s=>['screen','fixed'].map(k=>[s,k,...full(stats[s][k].all)])))
  table(['版本对','时钟',...pairHeader],Object.entries(versionPairs).flatMap(([k,q])=>['screen','fixed'].map(t=>[k,t,...shift(q[t].all)])))
  line('## 控制变量核对')
  line('显示输入核对每帧实际步数和按键。完整状态比较包含世界名和文字。数值状态保留数据结构、布尔值、所有数字和胜负，其他字符串替换为占位符。')
  table(['相邻世界','组合数','输入相同且足帧','完整状态相同','数值状态相同'],sides.map(s=>{const x=details[s].continuity;return [s,x.n,x.display,x.exact,x.numeric]}))
  line('严格配对额外要求版本间同一世界的完整快照序列、输入完全相同，并要求两个版本各自换世界后数值状态和输入相同。每行同时检查两个世界。')
  table(['版本对','可比','严格配对','新增达标','不再达标'],Object.entries(clean).map(([p,v])=>[p,v.total,v.locked,v.gain,v.loss]))
  table(['版本对','动作对','开场输入相同','开场完整状态相同','动作输入相同','动作完整状态相同'],Object.entries(clean).map(([p,{actions:v}])=>[p,v.n,v.display,v.exact,v.inputs,v.results]))
  line('## 画法与渲染条件')
  table(['主画法','H','I','C','H→I 新增','H→I 回落','I→C 新增','I→C 回落'],main.map(k=>[k,...sides.map(s=>ratio(stats[s].screen.byLook[k])),...['H_I','I_C'].flatMap(p=>{const y=versionPairs[p].screen.byLook[k];return [y.gain,y.loss]})]))
  line('以下各项只改变表中列出的条件。画法行使用显示时钟。H 没有独立保护层，H 的保护开关仅用作阴性对照。')
  table(['条件','版本',...pairHeader],[...controls.flatMap(([k,t])=>sides.map(s=>[t,s,...shift(stats[s].screen.effects[k])])),...sides.map(s=>['固定步 → 显示时钟',s,...shift(stats[s].clock)])])
  for(const s of sides){
    const v=stats[s],a=v.actions
    line('## '+s+' 版明细')
    line('下表使用显示时钟。每格含 3 变体 × 4 对世界。')
    table(['玩法',...main,'全部'],run.engines.map(e=>[e,...main.map(k=>ratio(details[s].engineData[e].looks[k])),ratio(v.screen.byEngine[e])]))
    line('180 个显示帧的按键序列共 '+a.n+' 组，时钟一致 '+a.clockOK+'，全状态复演 '+a.replay+'，重置后复演 '+a.reset+'，提前结束 '+a.early+'，末帧正分 '+a.score+'。')
    line('前两项消融只观察分数与胜负。后三项改用匀速，比较能反映行动的状态字段。零表示短探针未检出差异。')
    table(['玩法','样本','静置改变分数或胜负','去动作改变分数或胜负','匀速样本','静置影响状态','去动作影响状态','手感影响状态'],run.engines.map(e=>{
      const b=v.byAction[e],c=details[s].engineData[e].actions
      return [e,b.n,b.vsIdle,b.vsNoAction,c.n,c.vsIdle,c.vsNoConfirm,c.feel]
    }))
    line('含关闭保护对照的全部待查及缺版情况为 '+JSON.stringify(v.gaps)+'。')
  }
  if(pics.length){
    line('## 同机位图片')
    line('上下排分别显示两种条件。末帧共有格按两幅世界图的交集与并集列出。末列为每帧绘制相对只画三帧时，末帧任一 RGB 通道相差超过 8 的像素数，左右各 518,400 像素。')
    table(['场景','条件','世界','末帧共有格','绘制频率差'],pics.flatMap((p,i)=>p.rows.map(r=>['['+(i+1)+' '+p.title+']('+r.filename+')',r.side+' '+p.engine+' '+p.pattern+' '+r.style,p.world+' → '+p.to,r.points[2].common+'/'+r.points[2].union,r.delta.join(' / ')])))
  }else line('本次未生成图片。可加 --pictures 后复验。')
  line('## 版本与待查')
  for(const s of report.versions)line(s.tag+'　'+s.digest)
  line('按完整源文件和 Chrome 版本缓存。显示时钟样本额外校验清单　'+[...new Set(run.info.slots.filter(s=>s.screenCalibration).map(s=>s.engine))].join('、')+'。因同名 mode 字段而用底层公开快照复核的清单　'+[...new Set(run.info.slots.filter(s=>s.shellMode).map(s=>s.engine))].join('、')+'。')
  line('执行异常 '+report.faults.length+' 项。详见 stats.json 中 faults。')
  return lines.join('\n')
}
