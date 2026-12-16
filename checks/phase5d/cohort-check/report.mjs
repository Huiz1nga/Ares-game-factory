const names={original:'保留原序',permitted:'已允许三款换位',keepPlay:'已允许只换画面与手感',
  askMove:'另问是否换位',protected:'保护已通过项再询问'}
const all=Object.keys(names)
const integer=n=>n.toLocaleString('en-US')
const percent=(n,d)=>n===d?'100%':n===0?'0%':n*100/d>99.9995?(100*n/d).toFixed(6)+'%':n*100/d<.0005?'<0.001%':(100*n/d).toFixed(3)+'%'
function table(headers,rows){
  const line=c=>'| '+c.join(' | ')+' |'
  return [line(headers),line(headers.map((x,i)=>i?'---:':'---')),...rows.map(line)].join('\n')
}
export function report(snapshot,results){
  const {slots}=snapshot.aggregate
  const {main,stricter,editorial,nonEditorialPass}=results
  const {size,n,stats:s}=main
  const pct=x=>percent(x,size),cell=x=>integer(x)+'（'+pct(x)+'）'
  const a=s.original,b=s.permitted,p=s.protected
  const lines=[]
  const put=v=>lines.push(v)
  put('# P 批全库角色分工与作者决策成本')
  put('**优先保留原序，一次列清未决项。** 原序三项均通过占 '+pct(a.fields[0])+'，至少需要作者判断一处占 '+pct(a.needsAuthor)+'。给一次明确决定的预算，原序可达 '+pct(a.atMost[1])+'，保护已通过项且把换位同意计为一次后，理论上限为 '+pct(p.atMost[1])+'。若作者不愿换位或不愿补选，覆盖会相应下降。')
  put('全库 '+integer(n)+' 款，三种角色为玩法、画面、手感。等权、有序、不放回，共 **'+integer(size)+'** 种入口顺序。去掉顺序为 '+integer(main.unordered)+' 组。全程仅按单款公开首选归类，再用匿名状态计数。没有生成任何三款题目。')
  put('## 1. 首选证据与问题')
  put(table(['角色','通过 S','需确认 W','缺 G','S 中编辑档案','S 中局部规则','S 中 partial','标 strong 却需确认'],slots.map(d=>[d.role,...[d.S,d.W,d.G].map(v=>integer(v)+'（'+percent(v,n)+'）'),...[d.dossier,d.passedRule,d.passPartial,d.strongButConfirm].map(integer)])))
  put('强指生产判据 proof.decision 为 pass，弱指 confirm，缺指没有首选。强只说明局部依据通过。是否需要确认以最终判据为准，不按抽取器原始标签推断。所有通过项中有 '+integer(slots.reduce((x,d)=>x+d.passPartial,0))+' 项仍带 partial 标记。')
  put('原序三项均为编辑档案 '+cell(editorial)+'，三项通过但至少有一项按规则推导 '+cell(nonEditorialPass)+'。二者之和是三项通过上限。均不证明代表原作，也没有测构建、导出或游玩成功率。')
  put(table(['角色','缺项有提问 / 缺项','需确认有提问 / 需确认','通过仍可另选','公开可回填按钮数'],slots.map(d=>[d.role,d.withQuestion.G+' / '+d.G,d.withQuestion.W+' / '+d.W,integer(d.withQuestion.S),integer(d.answerOptions)])))
  put('按钮校验覆盖公开问题的全部选项，验证返回作者改编。没有替作者提交任何答案。通过项的可选问题不计必答。弱项可预览，按本文作者知情标准，接受推演与主动改编都需要明确选择。')
  put('## 2. 每组需要几处决定')
  put(table(['约束','0 处','恰 1 处','恰 2 处','恰 3 处','至少需 1 处','平均处数'],all.map(k=>[names[k],...s[k].cost.map(cell),pct(s[k].needsAuthor),(s[k].decisions/size).toFixed(4)])))
  put(table(['约束','至多 1 处','至多 2 处','实际要动分工','换位后无未决字段','新增缺项的组合'],all.map(k=>[names[k],cell(s[k].atMost[1]),cell(s[k].atMost[2]),cell(s[k].consentIfNotGranted),cell(s[k].movedByFields[0]),cell(s[k].addedGaps)])))
  put('字段决定包括由作者指定缺项、确认或改编弱项。已授权行以请求中已明确允许的分工范围为前提。后两行对整次调换另计一次决定，即使三个位置都改动。最后一行还锁定原序通过的位置，并禁止增加缺项总数。各行独立择优，代价持平保留原序。表中动分工指最优方案需改变的位置安排，未测实际采纳。')
  put('同三款可换位时，额外 '+cell(b.newStrongByMove)+' 可把三项都放到通过位。没有事先允许时，这部分仍需要作者同意，不能并入原序零决定。只求未决总数最小还会让 '+cell(b.addedGaps)+' 组缺项变多。')
  put('## 3. 分开核算缺项与待确认')
  const mix=[]
  for(let cost=0;cost<=3;cost++)for(let g=0;g<=cost;g++){
    const w=cost-g
    mix.push([cost,g,w,...all.map(k=>integer(s[k].mix[g][w]))])
  }
  put(table(['未决字段','缺 G','待确认 W',...Object.values(names)],mix))
  put('本表只按字段计数。同意换位单列，不混入 G 或 W。各列独自加总到完整分母。')
  put(table(['上限口径','0 个缺','1 个缺','2 个缺','3 个缺'],[['原序',...a.missing.map(cell)],['已允许换位，只求少缺项',...s.fewestGaps.missing.map(cell)]]))
  put('原序无需填缺即可给出候选的比例为 '+pct(a.missing[0])+'。其中仍有需确认项的组合为 '+cell(a.missing[0]-a.fields[0])+'，百分比分母为全部原序。只求无缺项经换位可达 '+pct(s.fewestGaps.missing[0])+'。若缺项时照用当前首个无缺重排建议，可能有 '+cell(s.firstSuggestion.gapFreeWithMoreFields)+' 组要判断的字段反而更多。')
  put('### 已允许三款换位时的双预算上限')
  put(table(['最多可补缺','不确认弱项','可确认 ≤1','可确认 ≤2','可确认 ≤3'],main.feasible.map((row,g)=>[g+' 处',...row.map(cell)])))
  put('每格分别计算存在一种排列同时满足两个上限的数量。同组多种排列可行只计一次。格间重叠，不可相加。左上角是三项都通过，首列依次放宽缺项预算，首行依次放宽确认预算。')
  put('## 4. 一次请求怎么问')
  put('默认文案建议用“按你给的顺序，第一款负责玩法，第二款负责画面，第三款负责手感。下面只列需要你决定的部分。已选内容保留。”')
  put('1. 缺项先列“这里还没有明确依据，请指定方向”，给出本槽可回填的备选，标注“由你改编”。弱项列“这是基于局部线索的推演，你要沿用还是另选”。已有回答不再询问。')
  put('2. 一次展示全部未决项，允许逐项回答、暂留、撤销。一个面板可以减少往返，仍按实际需要决定的项数统计。未明确同意时保留原分工。')
  put('3. 仅当节省的决定多于换位同意成本且不增加缺项时，在原方案旁列出另一种分工及变化。保留原序入口。任何作者已锁定或已选定的槽都不移动。')
  put(table(['原序先展示哪项','玩法','画面','手感'],[['先列缺项',...[0,1,2].map(i=>cell(a.firstAsk['G'+i]||0))],['无缺时先列确认',...[0,1,2].map(i=>cell(a.firstAsk['W'+i]||0))]]))
  put('若只做一个提问入口，原序恰有一处未决时，'+percent(a.mix[0][1],a.fields[1])+' 是仅需确认一处，'+percent(a.mix[1][0],a.fields[1])+' 是仅缺一处。优先让作者看清建议依据、接受或另选，并保留原有分工。')
  put('先按缺项、再按弱项，同级按原序。每组只归给第一处，六格相加为原序需人工判断的组数。以上为建议，不声称界面已经提供批量答复。')
  put('## 5. 证据更保守时')
  put('敏感性检查将已通过但标 partial 的首选也计入需判断项。保持候选、样本池、分母和换位规则不变。此处额外审慎要求不属于生产判据。')
  put(table(['约束','零决定','≤1 处','≤2 处','至少 1 处'],all.map(k=>[names[k],...stricter.stats[k].atMost.slice(0,3).map(pct),pct(stricter.stats[k].needsAuthor)])))
  put('百分比默认以全库有序组数为分母，单槽表按作品数计算。三位小数四舍五入，接近满覆盖的非满值另列六位。')
  put('公开匿名分组摘要 SHA-256 为 '+snapshot.sha256+'。完整数字及输入摘要见本目录 snapshot.json、totals.json 和 README.md。')
  return lines.join('\n\n')+'\n'
}

