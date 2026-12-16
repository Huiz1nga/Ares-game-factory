// 第一方英文商品介绍的人工核对笔记。位置词用于定位，取舍与局限为本组归纳。
// 观察字段是结构化判读。没有字段代表本条来源没有充分说明，不表示原作没有该功能。
const rows=[
  ['supply','steam-2756770',2756770,'Tavern Manager Simulator 🍻','酒馆经理模拟器','Serve your customers / Become a famous Tavern Master',
    ['replenish','fulfil','rush'],'及时订购饮品和烹饪材料，尽快备齐客桌所需，服务质量关系到经营。',
    '先补料还是先供桌？看库存和已服务的桌数。','不能推出货车时刻、排队权重或哪张桌必须先做。'],
  ['supply','steam-2336220',2336220,'Feed the Cups','杯杯倒满','About This Game · inventory and supply',
    ['replenish','fulfil'],'备货、接单、配饮并管理库存。频繁操作失误会增加压力。',
    '先备原料再做指定饮品，看可用材料和已交饮品。','失误压力不能折算成排队超时，不承诺供应延迟或联机分工。'],
  ['supply','steam-2670630',2670630,'Supermarket Simulator','超市模拟器','About This Game · Order stock / online orders',
    ['replenish','fulfil','unpack'],'用电脑订货、拆箱、存放和上架，也要处理线上订单并备包交付。',
    '收到货先上架还是先打包？看货品去向和交付状态。','两种选择是设计追问，未证明两类订单争用同一库存或可限时插队。'],
  ['supply','steam-1599600',1599600,'PlateUp!','速速上菜！','About This Game · front-of-house',
    ['fulfil','rush'],'安排用餐、送单并照顾顾客耐心。',
    '可问先服务谁，看送单和等待反馈。','耐心证明有服务压力，不能单靠它证明采购到货或补货周期。'],
  ['supply','steam-728880',728880,'Overcooked! 2','胡闹厨房 2','How to receive stars in Level 6-6',
    ['fulfil','rush','fixed'],'发行方专门说明 6-6 关要按顶部菜谱的出现顺序出菜，才能满足过关要求。',
    '按单据先后做菜、交菜，看能否继续推进该关。','这是规定次序，不能推出可以自由插单、按利润改序或全部关卡都按此规则。',
    'https://support.team17.com/en/articles/319386-overcooked-2-all-you-can-eat-stuck-on-level-6-6'],
  ['supply','G4',1454400,'Cookie Clicker','饼干点击器','About This Game · Collect cookies',
    [],'积攒饼干，再投入生产以增加产量。','只能确认再投入与产出增长。','产量增加没有说明顾客交付、库存分配或先后次序。'],

  ['clue','steam-2716400',2716400,'The Rise of the Golden Idol','The Rise of the Golden Idol','About This Game · key terms / past deductions',
    ['discover','reassess','revisit'],'点击现场收集信息，从观察与证言提取词条，判断人物与动机，章节末还能回看推断。',
    '取到新词再核对原判断，看候选解释和重组后的答案。','回看不等于能撤销剧情，也不能推出每条线索都会解锁新分支。'],
  ['clue','steam-2637990',2637990,'Duck Detective: The Secret Salami','鸭鸭侦探：萨拉米香肠之谜','About This Game · Interview suspects',
    ['discover','reassess'],'检查现场并访谈，用所得信息填补空白、定位嫌疑人。',
    '先询问再填空，看哪项答案符合所得信息。','不承诺答错能无限改口、原作案情或自由对话。'],
  ['clue','steam-241260',241260,'Sherlock Holmes: Crimes and Punishments','福尔摩斯：罪与罚','About This Game · avenues of enquiry',
    ['discover','reassess'],'先选调查方向并询问，再据推断指认当事人。',
    '比较新证词后再指认，看最终选择指向谁。','没有证明输入线索前一定锁住选项，不能复现完整调查方法。'],
  ['clue','steam-1703340',1703340,'The Stanley Parable: Ultra Deluxe','史丹利的寓言：终极豪华版','About This Game · opening / What’s New',
    [],'介绍强调作出选择、失去选择与探索新秘密。',
    '能确认叙事分歧，不能确认取证后改判。','选择、秘密同时出现，不足以证明前者受新证据影响。'],

  ['rhythm','steam-620980',620980,'Beat Saber','节奏光剑','What is Beat Saber? · obstacles',
    ['spatial','timed','avoid'],'在节奏中完成动作，还要侧移或下蹲避开障碍。',
    '看到障碍先选避让方向，跟拍完成另一项动作，看是否避开并接拍。','此为 PlayStation 版机制说明。不能承诺 VR 身体追踪、独立双手或具体判定宽度。',
    'https://www.playstation.com/en-us/games/beat-saber/'],
  ['rhythm','east-muse-dash',774171,'Muse Dash','喵斯快跑','Gameplay',
    ['spatial','timed','avoid'],'跟随音乐处理空中与地面目标，同时留意障碍。',
    '区分空中和地面输入，看目标是否接上、是否避开障碍。','没有证明所有障碍都按拍判罚，也不支持自由移动找缝。'],
  ['rhythm','steam-247080',247080,'Crypt of the NecroDancer','节奏地牢','About This Game · Move on the beat',
    ['spatial','timed'],'根据不断变化的地牢路径，踩拍移动。',
    '先选移动方向，再按节拍走一步，看最终落点。','有选路和踩拍依据，不能据此保证某条移动缺口的形状或持续时间。'],
  ['rhythm','F7',977950,'A Dance of Fire and Ice','冰与火之舞','Predict every moment / Press on every beat',
    ['timed','preview'],'路线预告后续节律，每拍用一个键沿线前进。',
    '看前方节奏变化，按拍前进，看能否继续沿线走。','看见路线不代表可自由选方向或寻找避障缝隙。'],
  ['rhythm','steam-774181',774181,'Rhythm Doctor','节奏医生','About This Game · 7th beat',
    ['timed'],'数到第七拍时按下空格，成败与时机有关。','只支持数拍再按键，看时机反馈。','没有证实还需要判断哪一边有缺口。'],
  ['rhythm','phase4d-audiosurf',12900,'AudioSurf','音乐冲浪','About This Game · shape / clustering',
    [],'音乐决定路线形态和速度，玩家通过同色块成组得分。','只支持随曲变化和同色成组。','有音乐、有路线，不等于按拍过缺口，不能把同色得分当成节拍判定。']
]

export const examples=rows.map(([family,id,appid,en,name,section,facts,original,input,limit,official])=>{
  const product='https://store.steampowered.com/app/'+appid+'/'
  return {family,id,appid,en,name,section,facts,original,input,limit,product,source:official||product+'?l=english'}
})
