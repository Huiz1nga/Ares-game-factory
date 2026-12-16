// Each dynamic cell comes from a fixed aggregate table. No game-supplied strings enter the text.
export function markdown(r){
  const g=r.附加观察,p=g.方案,t=g.首次操作,z=g.交集,s=g.单项对照
  const lines=['# 三参考原顺序 · 汇总观察','','**'+r.类型+'**','',
    '固定分母为 1,000 组、3,000 个位置，每个方向各 1,000 个位置。每个原始序号只计一次。拒绝、超时、中断和缺证都留在分母里。',
    '','A 与 B 的正式得分、来源语义审核、聚类及实际交付均待验。以下机器记录不能用于判断好玩程度。','']
  const table=(headers,rows)=>{
    lines.push('| '+headers.join(' | ')+' |','| '+headers.map(()=>'---').join(' | ')+' |')
    for(const row of rows)lines.push('| '+row.join(' | ')+' |')
    lines.push('')
  }
  const grouped=(title,x)=>{lines.push('## '+title,'');table(['观察','数量'],Object.entries(x))}
  const stage=keys=>table(['附加观察','组数','占全部','Wilson 95% 区间'],keys.map(([k,v])=>[
    k,v.组数,v.占全部百分比+'%',v.威尔逊百分之九十五区间百分比.join('% 至 ')+'%']))
  lines.push('## 方案与交集','')
  stage([...Object.entries(p).filter(([,v])=>v?.组数!==undefined),...Object.entries(z)])
  lines.push('“绑定”要求原顺序与默认选项相符。“明确通过”只代表三项各自的程序置信声明。交集中的玩法和手感取预设参数对照，画面取显示时钟换世界的几何判据。','')
  table(['方案补充','组数'],Object.entries(p).filter(([,v])=>Number.isInteger(v)))
  grouped('原顺序缺项分布',p.缺失项数互斥分解)
  lines.push('## 各方向选项与置信','')
  table(['方向','位置数','档案','局部规则','自选','缺选项','模式待验','明确通过','需确认','否决','置信待验'],
    Object.entries({...g.方向,合计:g.三千位置}).map(([k,v])=>[k,v.分母,v.档案声明,v.局部规则声明,v.自选或替代,
      v.缺选项,v.模式待验,v.明确通过,v.需确认,v.否决,v.置信待验]))
  for(const [k,v] of Object.entries(g.方向)){
    lines.push('### '+k+'方向','','原位已知缺失 '+v.已知原位缺失+' 项，首要方案缺口为“'+v.首要方案缺口+'”。','')
    table(['方案互斥分解','位置数'],Object.entries(v.方案互斥分解))
    table(['效果互斥分解，限绑定后 '+v.绑定后效果分母+' 组','组数'],Object.entries(v.绑定后效果互斥分解))
  }
  lines.push('## 绑定后分层','','档案与规则为一种分法，程序置信为另一种。两种分法不相加。','')
  table(['层次','分母','五分获胜','输入及重置复演','玩法','画面','手感','组合观察'],
    Object.entries(g.绑定后分层).map(([k,v])=>[k,v.组数,v.五分获胜,v.输入与重置复演,v.玩法对照,v.画面对照,v.手感对照,v.组合观察成立]))
  grouped('原记录中的机械证据与 E 补充计数',r.已记录的机器观察)
  const measures=(title,obj)=>{
    lines.push('## '+title,'')
    table(['观察','成立','未成立','待验'],Object.entries(obj).filter(([,v])=>'成立' in v).map(([k,v])=>[k,v.成立,v.未成立,v.待验]))
  }
  measures('附加首次操作观察',t)
  grouped('同样时间保持静置',t.同时长静置)
  lines.push('静置对照只观察与首轮输入相同的时长。去动作键仍保留方向输入。场景重置验证的是代码中的 reset，界面点击重开待验。','')
  measures('附加单项对照',s)
  for(const [k,v] of Object.entries(s))if(v.几何判据)measures(k,v)
  grouped('每组首要卡点',g.首要卡点互斥分解)
  grouped('不可据此判定',r.未记录或不能由此证明)
  return lines.join('\n')+'\n'
}
