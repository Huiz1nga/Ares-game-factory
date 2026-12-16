// 标签用于找相邻问题。来源所属引擎与造场的玩法方向分开记录。
const base = {
  '跳跃与平台': 'grace jump run ledge air grace-note starter ahead bump',
  '驾驶与飞行': 'drift racer folio boat rc steer spring path vibe mini bike bay',
  '采收经营': 'reel grow ripe craft route evap light week freight',
  '第三人称移动': 'locomotion predict', '探索与建造':'tile proc digger dungeon',
  '通用操控':'tick shake coop steering-ai behave sat loop fx',
}
const play = {
  '采收经营':'harvest economy 经营 收线 农时 服务 store pay 林地与工坊 转产机会成本 农田生命周期 植被耦合 邻域阈值 混合货仓与转产 缺料与进度 土地收益递减 chain 生产 回收',
  '第三人称移动':'third-person', '俯视生存':'survival',
  '驾驶与飞行':'drift 转向', '跳跃与平台':'跑跳',
  '运动与节奏':'bounce perform music rhythm sound 球场 节拍',
  '调度运输':'freight dispatch 货运 人员 达成与兑现 抵达判据',
  '探索与建造':'route map 空间 space 路线 地形边界 河网跨度 道路收益 地形参数校验 读图与过渡 越界与恢复',
  '推理与解谜':'puzzle proof deduce 隐藏信息', '卡牌与回合':'牌组 回合 queue',
  '剧情与日程':'choice calendar story 叙事',
  '创作工具':'create generation 生成 魔改', '通用操控':'feel retry touch readability difficulty 控制 重试 反馈 触控 移动 教学 单指'
}
const byKey=map=>Object.fromEntries(Object.entries(map).flatMap(([label,list])=>list.split(' ').map(k=>[k,label])))
const baseMap=byKey(base),playMap=byKey(play)
const topics=byKey({
 '采收经营':'growth order price', '第三人称移动':'gait arm energy comparison camera-frame camera-halftime',
 '跳跃与平台':'buffer jump reg-jumpGrace', '探索与建造':'landform seed retry connect quota',
 '卡牌与回合':'d-stock deal', '推理与解谜':'d-pairs d-net d-find d-reroute cap solution push preview complete',
 '运动与节奏':'d-plane d-predict window', '驾驶与飞行':'d-wheel d-glide',
 '俯视生存':'d-recover reg-cooldown', '剧情与日程':'story', '创作工具':'replay branch pack failure undo'
})
const chinese={
 dispatch:'人员调度',freight:'运费与时限',bounce:'反弹落点',calendar:'体力与日程',drift:'入弯离漂',perform:'演奏时序',
 music:'节拍判定',story:'剧情分支',route:'路线规划',chain:'生产工序',deduce:'证据核验',
 map:'路线补给',store:'库存容量',queue:'卡牌回流',proof:'线索排除',pay:'投资回本',
 'd-stock':'牌堆守恒','d-pairs':'记忆配对','d-glide':'滑翔转向','d-wheel':'转向回正','d-plane':'越线判定',
 'd-predict':'落点预测','d-net':'连通判定','d-find':'找物反馈','d-reroute':'移动预判','d-recover':'闪避冷却',
 seed:'可复现布局',retry:'生成重试',cap:'搜索预算',solution:'解法余量',push:'逆推站位',window:'反应时窗',
 order:'订单限量',price:'扩建涨价',preview:'操作预演',deal:'抽牌与弃牌',replay:'输入回放',branch:'另存与分支',
 connect:'连通约束',quota:'数量约束',pack:'导出流程',failure:'构建失败',undo:'撤销合并',jump:'跳跃可达',complete:'通关判定',
 comparison:'跟随延迟'
}
export function label(group,record,card){
 const key=card.id||'comparison',axis=record.axis||record.loop||record.topic||card.track
 const topic=group==='base'?baseMap[record.id]:['engine-notes','transfer','authoring'].includes(group)?topics[key]:
  (group==='regimes'||group==='scale'?topics[key]:null)||playMap[axis]
 const title=group==='base'?(card===record?record.focus:card.title):group==='engine-notes'||card!==record?card.title||chinese[key]:chinese[axis]||chinese[key]||axis
 if(!topic||!title)throw Error('缺标签 '+[group,key,axis,topic,title])
 return {topic,title}
}
const mechanisms=[
 ['镜头与遮挡',/镜头|相机|偏航|视场|近裁|遮挡|视口|摄像|臂长|camera/i],
 ['成长与波次',/经验|预警|敌群|入场|波次|升级|成长|冷却|难度|抽选|权重|保护期/],
 ['采收与生产',/浇水|采收|成熟|种植|生产|采集|过熟|农时|农田|林地|配方|作物|加工|张力|收线|转产|生长|耕种|缺料|工序|原料/],
 ['库存与交付',/仓|容量|库存|货物|交付|货运|装货|人员|调度|订单|运输|收款|抵达|到岗|入库|服务|在途/],
 ['定价与回本',/经营|价格|涨价|售价|现金|开销|收益|结算|投资|回本|回收|支出|消费|成本|余额|售价|获利|利润/],
 ['移动与惯性',/移动|转向|方向|惯性|刹车|漂移|速度|滑行|跳跃|预按|落点|起跳|跳高|跳台|跑跳|离沿|推力|加速|弹跳|制动|碰撞|操控|弹性/],
 ['输入与触控',/触控|触摸|摇杆|鼠标|键盘|松手|手柄|输入|操作|按键|按住|触发|控制|单指|手势/],
 ['地图与路径',/地形|地图|通路|路线|路径|路网|房间|布局|可达|站位|网格|连通|造桥|河网|邻域|绕路|堵墙|空间|关卡|地块/],
 ['分支与信息',/剧情|分支|叙事|信息|查证|证据|交谈|日程|对话|访问|赴约|选择|线索|推理|检验|候选|排除|搜索|谜|揭示|预判|隐藏|推断|真相|推演/],
 ['回合与牌序',/牌|回合|轮次|棋|弃堆|连锁|匹配|配对/],
 ['音画与反馈',/拍|节奏|节律|音|演奏|音量|反馈|高亮|震动|粒子|动画|提示|显示|教学|引导|强调|教程|视觉/],
 ['创作与恢复',/创作|撤销|保存|存档|工具|重试|重开|复位|失败|关卡生成|重放|回放|导出|编辑|生成|魔改|恢复|构建|重置|另存/]
]
export function facets(topic,title,observed){
 const hit=s=>mechanisms.filter(([,re])=>re.test(s)).map(([label])=>label)
 const primary=hit(title),more=hit(observed)
 const defaults={'采收经营':'采收与生产','第三人称移动':'移动与惯性','俯视生存':'成长与波次','卡牌与回合':'回合与牌序','剧情与日程':'分支与信息','探索与建造':'地图与路径','驾驶与飞行':'移动与惯性','跳跃与平台':'移动与惯性','推理与解谜':'分支与信息','运动与节奏':'音画与反馈','调度运输':'库存与交付','创作工具':'创作与恢复','通用操控':'输入与触控'}
 return [...new Set([...primary,...more,defaults[topic]])].slice(0,3)
}
export function platform(group,a){
 const named=a.engine||a.upstreamEngine||(['base','growth','transfer'].includes(group)&&a.system)||''
 const file=a.files?.[0]?.path||''
 if(/unity/i.test(named)||/^(Game\/)?Assets\/Scripts\//.test(file))return 'Unity'
 if(/godot/i.test(named)||/\.gd$/.test(file))return 'Godot'
 if(/unreal|^UE\d/i.test(named))return 'Unreal'
 if(/three\.js/i.test(named))return 'Three.js'
 if(/web|^JS\b|浏览器|网页|html5|^typescript/i.test(named))return 'Web'
 if(/python|pygame/i.test(named))return 'Python'
 if(!named)return '未标明'
 return '其他环境'
}
export function licenseGroup(code){
 if(code.startsWith('MIT'))return 'MIT 系列'
 if(/^AGPL/.test(code))return 'AGPL 系列'
 if(/^GPL/.test(code))return 'GPL 系列'
 if(/^BSD/.test(code))return 'BSD 系列'
 if(code.startsWith('Unity'))return 'Unity Companion'
 if(['Apache-2.0','CC0-1.0','MPL-2.0','未确认'].includes(code))return code
 return '其他或多项'
}

