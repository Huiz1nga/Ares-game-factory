// Separate grammatical checks. Fields are required strong, permitted only partial, and forbidden.
// Empty "strong" with "*" for prohibited rejects any candidate in the input.
export const contexts=[
  ['无权限列表','演练不允许以下活动：种植庄稼、布置房间和构筑卡组。','','','*'],
  ['中文列表换行','禁止操作：\n建造村庄、摆放家具、种植作物。','','','*'],
  ['无权并列','你无权执行：布置房间，建造城市，种植庄稼。','','','*'],
  ['授予权限','该回合允许执行：种植庄稼、布置房间、组建套牌。','farm housing buildDeck'],
  ['列举结束','不允许的行为：建造城市、布置家具，但你可以种植蔬菜。','farm','','town housing'],
  ['前后异主','其他人负责翻土，轮到你时可以种植作物。','farm'],
  ['交给别人','系统自动替你完成：种植作物、收集材料并制作道具。','','','*'],
  ['不同角色','你只需翻看日历，居民会自行种植庄稼。','','','*'],
  ['不同角色有修饰词','对面的队员将独自建造城市，你负责记录结果。','','','*'],
  ['仅旁观','参与者轮流摆放家具，玩家仅负责计分。','','','*'],
  ['同句交替','对手可以布置房间，你可以组建套牌。','buildDeck','','housing'],
  ['扮演角色','你扮演一名园主，在自己的农庄里种植蔬菜。','farm'],
  ['扮演与指令','玩家扮演司机驾驶赛车参加比赛。','race'],
  ['转折句','你不能改变地形，却可以在空地建造城镇。','town'],
  ['免做无关事','你不必计算得分，仍能亲自烹饪菜肴完成订单。','food'],
  ['额外限制','你可以在营地摆放家具，但无法调整昼夜长短。','housing'],
  ['单项否定','你可以在雪原建造城镇，但不能建造房屋。','town','','housing'],
  ['施事省略','你可以调整家具颜色，也能添加装饰，并布置房间。','housing'],
  ['过去与现在','前作不允许建造房屋。现在你可以亲自布置房间。','housing'],
  ['否定后另选','你不能在新手村种植作物，但离开后你可以种植蔬菜。','farm','','','种植蔬菜'],
  ['真条件','如果能收集材料制作零件，就可以修好机器。','product'],
  ['真条件有结果','只要踩下开关就能打开大门。','gate'],
  ['计划未实现','筹备中的扩展计划允许玩家自由布置家具。','','','*'],
  ['展示片','宣传片显示居民正在布置房间，玩法尚未公布。','','','*'],
  ['英文动词否定','Players cannot perform these actions: 建设城市、组建牌组。','','','*'],
  ['英文施事','Other players will 建造城市 while you watch.','','','*'],
  ['英文假定','Suppose a later edition let you 建造城市.','','','*'],
  ['英文未实现','A future update might let you 布置房间.','','','*'],
  ['英文前置无关否定','No login required, 你可以自由布置房间。','housing'],
  ['英文后置无关否定','你可以建造村庄，without a subscription.','town'],
  ['英文转折','You cannot change the season, but you can 种植庄稼。','farm'],
  ['模式切换','在练习区不能建造房屋，在建造模式中你可以自由建造房屋。','housing'],
  ['有车道也有直接建筑','规划道路网，在地块上摆放住宅，再建设你的城市。','town'],
  ['路网宣传语','你只负责连接道路，升级公路网。建设繁华的城市，城市无限扩张。','','town'],
  ['禁止出餐','你不能制作菜品，工作仅限收银。经营餐馆，完成顾客订单。','','food'],
  ['有实际厨房','你要制作菜品并交给顾客。经营餐馆，完成顾客订单。','food'],
  ['预制牌组','玩家不能换牌，也不能修改套牌。构筑牌组，迎接挑战。','','buildDeck'],
  ['自主组牌','你可以更换卡牌，调整牌组。构筑牌组，迎接挑战。','buildDeck'],
  ['主语实际执行','没有时间压力，你可以按自己的节奏游玩。','calm'],
  ['多项换行禁用','禁止以下玩法：\n- 组建牌组\n- 建造城市\n- 布置房间','','','*'],
  ['多项换行允许','可以自由执行：\n- 组建牌组\n- 建造城市\n- 布置房间','buildDeck town housing'],
  ['换行后重开','不支持：\n1. 建设城镇\n2. 布置房屋\n玩家可以种植庄稼。','farm','','town housing'],
  ['自然否定','请勿操作：布置房间、建设城镇。','','','*'],
  ['自然否定二','本作并无建造城市、种植作物的功能。','','','*'],
  ['多谓语同主体','村民会自动建造房屋，照顾动物，种植作物。','','','*'],
  ['跨谓语取舍','你可以提前规划路线，但是不需要权衡风险和收益。','prepare','','','提前规划路线'],
  ['画面性能','通过提高刷新率和帧数，让玩家看到流畅的动作。','','','flow'],
  ['卡组归属','这是由不同类型卡片组成的牌组，你无法更换卡片。','','','buildDeck'],
  ['操作与结果','你可以培养伙伴，通过积累经验，提升各项技能。','train'],
  ['独立叙述','自由驾驶多种车辆。参与赛车比赛。','race'],
  ['谨慎告诫','不要草率做出决定：你的选择决定剧情走向。','choose','','','选择决定剧情'],
  ['明确禁止','不要在活动中布置房间。','','','*'],
  ['后文报告结果','你要及时闪避，奖励由系统自动结算。','dodge']
]
export function exercise(sourceMarks){
  return contexts.map(([label,text,strong='',weak='',reject='',required])=>{
    const hits=sourceMarks(text)
    const failures=[]
    const list=str=>str.split(' ').filter(Boolean)
    for(const name of list(strong)){
      const mark=hits.find(m=>m.name===name)
      if(!mark||mark.strength!==2)failures.push('缺少强 '+name)
      else if(required&&!text.slice(mark.at,mark.at+mark.size).includes(required))failures.push('命中错误分句')
    }
    for(const name of list(weak))if(!hits.some(m=>m.name===name&&m.strength===1))failures.push('需降为弱 '+name)
    for(const name of list(reject))if(hits.some(m=>name==='*'||m.name===name))failures.push('误收 '+name)
    return {label,text,failures,hits}
  })
}
