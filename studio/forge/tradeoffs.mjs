// A request may require an object, a rule and a social setting which only
// exist separately. Each offer below is a choice, never a catalog inference.
// Use only current, affirmative clauses supplied by the request editor.
const two=/同屏|接力|同机|同一(?:部|台|块|个)|一台(?:电脑|手机|平板)|两人|二人|双人|两个人|朋友.{0,6}(?:一起|轮|合作)|我(?:和|跟)朋友|换手|轮流(?:操作|玩|接单|来|划|传|点|做|开)|轮到谁|一人一(?:手|下|回合|轮)/
const relay=/接力|轮流|轮番|轮到谁|换手|互相开(?:门|桥)|一人一(?:手|下|回合|轮)|交灯|递灯|传灯/
const joint=/联机|联网|开房间|远程|各自(?:一|在)|异地|同步操作|同时(?:按|控制|玩|操作|行动)|分屏|各(自)?用|两套|两个手柄|每(?:个|位)?(?:玩家|人)(?:各用|拿|一)(?:一|个|只|支|套|台|部){0,3}(?:手柄|键盘|操作|设备|手机)|两部手机|两台|一人一(?:台|部|套|个手柄)|三人|[三四五六七八3-9]个?人|多人/
const food=/烘焙|烘培|面包(?:房|铺|坊|店)|蛋糕(?:房|铺|坊|店)|(?:做|烤|制作|卖|接单做|出炉).{0,4}(?:面包|蛋糕|点心|饼干|甜点|甜品|曲奇)|甜品店/
const bakeObject=/面包|点心|饼干|曲奇|蛋挞|可颂|甜甜圈/
const shells=/(?:捡|拣|拾|采|收集|收拾|配对|整理|找|挑选).{0,10}(?:贝壳|海贝|彩贝|扇贝)|(?:贝壳|海贝|彩贝|扇贝).{0,8}(?:收集|整理|配对|分[类组]|归位)/
const worldOnly=/^(?:画面|场景|美术|背景|风格|配色|画风)/
const bakedEvidence=/报价|定价|出价|顾客预算|预算.*卖|报个价/
const otherTask=/(?:开车|打牌|跳跃|跑酷|踢球|过弯|推箱|滑翔|小船送货|飞艇|接线|连线|三消|射门|摘星|滑雪|分工|躲避|推杆|潜行|打拍|下棋|塔防|选伙伴|过弯|空中转向|开飞机)/
const separate=/^(?:.*?)(?:只(?:作|当|是|用作|做)|用作|用来当|只是做|作为).{0,8}(?:背景|画面|布景|装饰|摆设|背景板|贴图)/
export const askBeforeChoosing=text=>/先(?:来|要|别替我选.{0,4})?问(?:一问|问)?我.{0,13}(?:做什么|做啥|怎么玩|要玩|想玩|什么玩法|选什么|怎么做)|(?:不要|别|不准)替我(?:选|决定)/.test(text)
export function offersFor(input){
  const fragments=input.replace(/[《「【][^》」】]*[》」】]/gu,' ').split(/[，,。；;！!？?]/u).map(s=>s.trim())
  const text=fragments.filter(s=>!worldOnly.test(s)&&!separate.test(s)).join('，')
  if(!text||askBeforeChoosing(input)||otherTask.test(text))return null
  const baking=food.test(text),shared=two.test(text),turns=relay.test(text)
  const choices=[]
  function add(code,reason){choices.push({code,reason})}
  function relayOptions(){
    if(/桨|划船|划艇/.test(text))add('relay.pulse','两人轮流划桨，连续两次按准就点灯')
    if(/过桥|开桥|开门|踩盘|踏板/.test(text))add('relay.sweep','轮流踩住机关，帮搭档过桥')
    if(/交灯|递灯|传灯|渡口|交接/.test(text))add('relay.switch','两人同列交灯，给回程留路费')
    if(!choices.some(c=>c.code.startsWith('relay.'))){
      add('relay.pulse','共用一台设备，轮流划桨点灯')
      if(!baking){
        add('relay.sweep','轮流踩住机关，帮搭档过桥')
        add('relay.switch','两人同列交灯，给回程留路费')
      }
    }
  }
  if(/陶杯|陶器|陶艺|布艺|手作|手工艺|刺绣/.test(text)&&/(?:售价|报价|定价|出价|赚多少|顾客预算)/.test(text)){
    add('workshop.switch','只试定价，改用蛋糕店按顾客预算报价')
    return {topic:'craft-price',choices,question:'先试定价，还是要保留原来的商品？',
      explanation:'这局可以试报价和成交。商品会换成蛋糕，不能制作和出售原来的手工品。'}
  }
  if(baking&&(!bakedEvidence.test(text)||shared||bakeObject.test(text))){
    // Avoid treating a shop in the scenery as a request to sell things.
    if(!/(?:开|办|经营|当|制作|接单|下单|卖|售|烤|烘焙游戏|烘焙玩法|做).{0,12}(?:烘焙|烘培|面包|蛋糕|点心|饼干|曲奇|甜品|甜点|店铺)|(?:烘焙|面包店|蛋糕店).{0,10}(?:游戏|接单|经营|烤|报价|售卖)/.test(text))return null
    add('workshop.switch','先做烘焙生意，进货做蛋糕、看预算报价')
    if(/订单|接单|交单|出单|配单|送单|交货/.test(text))add('workshop.pulse','先做接单流程，采苹果、榨汁、交订单')
    if(shared)relayOptions()
    return {topic:'baking',choices,shared,localChoice:shared&&!joint.test(text),
      question:shared?'先保留烘焙经营，还是双人轮流操作？':'这家店最想保留哪一步？',
      explanation:shared?'目前烘焙店只支持单人，轮流操作要换成同屏接力。两项都要的话，先保留原话。':'目前可做蛋糕生意。若要逐步和面、揉面、烘烤，可以保留原话等后续支持。'}
  }
  if(shells.test(text)&&!/(?:潜水|下潜|深潜|氧气|返航|回船|卸货|日贝|月贝|回灯船|闭贝)/.test(text)){
    add('expedition.sweep','保留捡贝，改成下潜采贝再回船卸货')
    if(/配对|同款|成对|找相同/.test(text))add('expedition.switch','下潜找两色贝，带回船凑成一对')
    else add('collect.switch','保留整理，改成按图把物件放回原位')
    return {topic:'seashell',choices,question:'想保留找贝壳的过程，还是整理的动作？',
      explanation:'现在能在海里采贝，也能按图整理物件。还没有在沙滩上一边捡贝一边整理的场景。'}
  }
  if(shared&&turns&&(!/接力赛|比赛|赛跑|烘焙|经营|接单|下棋|做饭|做菜|厨房/.test(text))){
    relayOptions()
    return {topic:'relay',choices,localChoice:!joint.test(text),question:'要选哪种同屏接力？',
      explanation:'两人共用一台设备，轮流接手。一个人也能换手操作。不能同时控制或远程加入。'}
  }
  return null
}
export function scopedLimits(text,config,offer,base){
  const isRelay=config?.engine==='relay'
  const localOnly=isRelay&&two.test(text)&&relay.test(text)&&!joint.test(text)
  const rows=base.filter(x=>!(localOnly&&['local','together'].includes(x.id)))
  const add=(id,label,detail)=>{if(!rows.some(x=>x.id===id))rows.push({id,label,detail})}
  if(!config)return rows
  if(isRelay&&joint.test(text)&&!rows.some(x=>['online','local'].includes(x.id))){
    add('local','多人操作','这里只能在一台设备上轮流操作，不能同时操作或异地加入。')
  }
  if(!isRelay&&offer?.shared&&!rows.some(x=>['online','local','together'].includes(x.id))){
    add('together','轮流接单','这份经营玩法只有一套玩家输入，没有换手、分工和在线合作。')
  }
  if(offer?.topic==='craft-price')add('product','手工商品','这版改用蛋糕店报价，没有原来要卖的手工品。')
  if(offer?.topic==='baking'){
    if(config.engine!=='workshop'||config.pattern!=='switch')
      add('baking','烘焙场景',isRelay?'保留了同屏轮流，玩法改为接力，没有烘焙铺和面包订单。':'保留了所选动作，未加入烘焙店和面包制作。')
    else if(bakeObject.test(text)||/接单|订单|揉面|和面|发酵|搅拌|擀面|配方|控温/.test(text))
      add('baking','烘焙步骤','这版经营蛋糕店，按顾客预算报价。未实现指定面点、分步烘烤或按单烘焙。')
  }
  if(offer?.topic==='seashell')
    add('shore','海边拾贝',config.engine==='expedition'?'这版在水下采贝并返船，没有海滩散步和岸上整理。':'这版保留物件整理，没有海边拾贝的场景和物件。')
  return rows
}
