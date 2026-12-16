// 只定义可提出的局部决定。文案不参与匹配，不表达对原作的整体评级。
const rules={
  eliminate:['deduce.switch','根据回答排除不可能的选项','按两条提示划掉不合的站点','只借逐项排除，提示由本局提供，不能实时提问或多人猜牌。'],
  conflict:['deduce.switch','核对说法，找出矛盾或谎言','对照口供和照片排除不符的站点','只保留核对与排除。没有角色身份推演、辩论或审判。'],
  cross:['deduce.switch','比对不同材料，核实一项判断','分两步检查图案、条纹并排除不符项','只借多份资料互证，站点和规则是原创设定，不还原案件。'],
  field:['deduce.switch','检查现场后核对证据，得出结论','读口供和照片，划掉不符的站点','只借核对得出结论，材料已给出，没有现场搜查或报告填写。'],
  interview:['story.switch','问话后根据所得信息作判断','读完提示，再判断应该去哪里','只保留从话语到判断的步骤。提示已写好，不能自选问题或审问人物。'],
  combine:['story.switch','把谈话得到的信息和其他线索一起使用','对照谈话提示和地标，选定去处','只借用对话线索作判断，不保留查案、人物关系或原文。'],
  fit:['quest.switch','考虑人选的特点，搭配任务和人手','出发前按特长选择同行者','只借按特长选人。没有工作岗位、任命流程或多人指挥。'],
  duty:['dispatch.switch','分配人手承担不同工作','派两位信使分头备料，再调去装箱','只借分工。两位信使能力相同，不含联机、人员成长或原作工序。'],
  divide:['dispatch.sweep','把问话、搜查等不同职责分给队员','决定两位信使分头出发还是一起赶同一单','只保留分头行动或集中人手。没有实际问话和现场调查，航线和订单都是原创。'],
  area:['dispatch.sweep','选择派人前往哪个地点处理任务','在几条航线上分派两位信使','只借按地点派人。时限和货物由本局提供，没有联机、现场处置或人员特长。']
}
export function transfer(type){
  if(!Object.hasOwn(rules,type))return null
  const [key,cue,operation,limit]=rules[type]
  const [engine,pattern]=key.split('.')
  return {key,engine,pattern,cue,operation,limit}
}
