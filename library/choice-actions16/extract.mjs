// Offline-only extraction from verified publisher descriptions. No title, app or test IDs.
// Each span must connect evidence to a concrete player choice, not simply a genre.
const patterns=[
  ['screen',/(?:根据|按照|依照|对照|按着|按)[^。？！\n]{0,13}(?:要求|标准|规定|规则|条件)[^。？！\n]{0,6}(?:筛选|审查|核对|审核|检查|比对|查验|审阅)[^。？！\n]{0,12}(?:文件|证件|简历|护照|档案|资料|报告)[^。？！\n]{0,15}(?:录用|批准|接受|放行)[^。？！\n]{0,5}(?:淘汰|拒绝|不通过|驳回|遣返)/gu],
  ['verify',/(?:结合|查阅|核对|对照|比对|查验|检查)[^。？！\n]{0,14}(?:证件|护照|档案|图鉴|线索|文书|文件|名册|名单|许可证|地图)[^。？！\n]{0,18}(?:多种资料|详细信息|多份文件|各项记录|多份证词|不同材料)[^。？！\n]{0,16}(?:判断|核实|推断|排除|确认|甄别)[^。？！\n]{0,18}(?:是否|真伪|不符|身份|真假)/gu],
  ['refuse',/(?:资料核查|证件检查|文件检查|检查证件|核查文件|文件核查|核查证件|检查护照|证件核查|核查)[^。！？\n]{0,25}(?:有效的文件|有效证件|入境材料|合法证件|有效的护照)[。；， ]{1,3}[^。！？\n]{0,8}(?:差异|不符|错误|偏差)[^。！？\n]{0,12}(?:被拒绝入境|拒绝通行|不予通过|拒绝放行)/gu],
  ['position',/(?:回合制战术|战棋|回合制策略|回合制战斗|每个回合|每回合)[^！？\n]{0,68}?(?:组织好?(?:队员|角色|小队|单位)位置|调整(?:队员|角色|小队|单位)?站位|指挥(?:己方|你的|我方)?(?:角色|单位|队员)移动|移动棋子|战术站位|通过谨慎走位|移动与站位|利用高地优势|走格移动|占据高地|合理布置站位|选择有利位置)/gu],
  ['position',/(?:战斗网格|棋盘|回合制战棋|战术网格)[^。！？\n]{0,18}?(?:移动与站位|调整站位|移动棋子|移动单位|单位的移动|布置站位)[^。！？\n]{0,16}(?:加成|惩罚|影响|己方|阻挡|拦截)/gu]
]
const excluded=/(?:无法|不能|自动|不必|不用|无需|不可|不再|不需要|系统帮你|没有|并非|不允许|不支持|将来|计划推出|敬请期待|预告片|过场动画|只是观赏|观看|上一代|前作|宣传影片|由电脑|敌人会|敌方会|故事背景|支线小游戏|曾经|任务介绍|玩家不)/u
export function actionsIn(text){
  if(typeof text!=='string'||text.length>400000)return []
  const found=new Map()
  for(const [type,pattern] of patterns)for(const match of text.matchAll(pattern)){
    const at=match.index,raw=match[0],size=raw.length
    const lead=text.slice(Math.max(0,at-24),at).split(/[。！？\n]/u).at(-1)
    const tail=text.slice(at+size,at+size+17).split(/[。！？\n]/u)[0]
    if(excluded.test(lead+raw+tail)||/(?:敌人|对手|他人|别人|助手|电脑|系统|人工智能|其他玩家|旁白|机器人|NPC)(?:将会|将|会|自动|帮你|为你|负责|可以)?$/iu.test(lead))continue
    if(type==='position'&&(!/战术|网格|战棋|棋盘|走格/.test(raw)||/(?:自动战斗|战前布阵|战前部署|提前排好|派遣之后|开战之前|自动执行|观战)/.test(lead+raw+tail)))continue
    const words=['战术','回合','站位','战棋','棋盘','网格','角色位置','走位','高地','移动','筛选','核查','结合','判断','是否','规定','简历','文件','证件','资料','拒绝','差异','淘汰','有效','录用'].filter(k=>raw.includes(k))
    if(words.length>=2&&!found.has(type))found.set(type,{type,at,size,words})
  }
  return [...found.values()]
}
