// 内部复核笔记。只记录作品身份、英文商店定位词和提炼的因果关系，不复制商店文案。
// 每段对应 主体可选的操作 → 受影响的对象 → 后续可见结果。空项表示资料未证实对应环节。
const evidence={
  'story.sweep':[
    [1609230,'Scarlet Hollow','Features / dynamic relationship system',
      ['选择与人相处的方式','人物关系','后续故事'],
      '交往方式改变双方关系，人物关系又会改变故事走向。',
      '两颗信任值无法区分亦敌亦友等复杂关系。'],
    [1191120,'Growing Up','Friends For Life / Branching Narrative',
      ['选择与人相处的方式','人物关系','后续故事'],
      '能决定与谁往来和发展何种关系，选择会影响自己及朋友的结局。',
      '不能模拟从童年到成年的成长、日程和恋爱路线。'],
    [1207650,'Suzerain','Duty vs. Personal Values',
      ['制定政策','人物关系','家庭与国家处境'],
      '政策选择同时波及家人和国家。政策才是这里的决策对象。',
      '若重视公共利益与私生活的冲突，应放弃这项改编。'],
    [1703340,'The Stanley Parable: Ultra Deluxe','About This Game / opening',
      ['作出或失去选择','','叙事变化'],
      '介绍讨论选择权的得失，不能据此断言要维护同伴的信任。',
      '两位同伴的信任变化无法表达选择权本身受到质疑。'],
  ],
  'settle.sweep':[
    [569480,'Kingdoms and Castles','About This Game / layout',
      ['安排城镇配套','居住环境','吸引居民'],
      '安排街镇布局和改善居民生活的设施，影响幸福感及新居民迁入。',
      '只有相邻配套，不保留税收、季节和城防。'],
    [2488340,'Dream Town Island','About This Game / facilities',
      ['安排城镇配套','居住环境','吸引居民'],
      '选择要建的店铺和设施，借此吸引新居民。',
      '保留设施影响迁入，商店没有证明原作也要求紧邻，不保留填海扩地。'],
    [690830,'Foundation','Features / Painting tool',
      ['划定住宅区域','居住环境','村庄自然生长'],
      '可以划定建房区域，引导村庄自然生长。该段没有给出引入配套后迁入的条件。',
      '若在意自由划区与自然生长，逐格放置无法替代。'],
    [1066780,'Transport Fever 2','Open Up the World / Game Features',
      ['规划交通线路','运输网络','提供运输服务'],
      '要安排线路与车站。城里有住宅不能证明玩家靠给住宅配套来吸引人口。',
      '没有客货流转、车次或站点建设。'],
  ],
  'deck.switch':[
    [646570,'Slay the Spire','Features / Dynamic Deck Building',
      ['局中挑牌','牌组构成','后续出牌配合'],
      '在旅途中选牌入组，考虑能与已有牌如何配合。',
      '没有路线、遗物或原作牌效。替换旧牌只是本局提供的调牌手段。'],
    [1811990,'Wildfrost','About This Game / card combinations',
      ['局中挑牌','牌组构成','后续出牌配合'],
      '途中招募卡牌同伴、收集物品，试验不同元素牌的组合。',
      '只比较资源牌如何接续，没有队伍站位、元素联动与路线分支。'],
    [1135810,'Vault of the Void','About This Game / Preview',
      ['按下一战改牌','牌组构成','针对预告敌情备战'],
      '可查看将要遇到的对手，在遭遇前针对性修订牌组。',
      '若重点是看敌情再改牌，固定时点三选一无法代替。'],
    [1404850,'Luck be a Landlord','Features / symbols',
      ['添加符号','转轮符号','符号互动'],
      '玩家加入的是转轮符号。组合效果不能证明有选牌后手动出牌的取舍。',
      '没有转轮结算和租金周期。']
  ]
}
export const sources=Object.entries(evidence).flatMap(([key,notes])=>
  notes.map(([appid,en,section,chain,original,gap])=>({
    key,appid,en,section,chain,original,gap,source:'https://store.steampowered.com/app/'+appid+'/'
  })))
