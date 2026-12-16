// Translations identify one product description, never two independent witnesses.
// The key is an operation or pacing property. No game ID or title selects a mechanism.
export const moves={
  weave:['drive.switch','驾驶过弯','只保留车线和方向修正，不模拟改装。'],
  race:['drive.sweep','驾驶竞速','只保留连续过门，不包含完整赛程。'],
  hop:['jump.pulse','平台跳跃','只保留起跳、落点和间距。'],
  pilot:['fly.switch','亲自驾驶飞行','只看航向和升降，不模拟座舱。'],
  path:['traverse.sweep','步行穿越与寻路','沿路点灯，不延续原地图和任务。'],
  provisions:['traverse.pulse','规划路线与补给','只看冲刺和途中补给。'],
  evade:['survive.switch','躲开追击','保留避让压力，护盾和得分方式由本局设计。'],
  crowd:['survive.sweep','避开怪群','只看绕行和拾取。'],
  parry:['duel.pulse','把握格挡和回应的时机','只演示回弹时机，不保留角色招式。'],
  dodge:['duel.switch','看准预警闪避','只做方向闪躲，回应规则由本局设计。'],
  stealth:['stealth.sweep','潜行和绕开视线','只保留路线观察与避让。'],
  hide:['stealth.switch','躲藏在阴影中','简化为分段停步和藏身。'],
  trap:['tactics.pulse','部署防线','只用路灯和照明表示守路。'],
  guard:['tactics.switch','战棋走格和拦截','只保留预判与格子移动。'],
  expand:['tactics.sweep','领土扩张','只保留扩地和拦截路线。'],
  town:['settle.sweep','规划与建设城市','只保留放置和毗邻关系。'],
  housing:['settle.pulse','家园布置','只保留可用位置与相邻收益。'],
  pipe:['circuit.sweep','旋转和连通','用光路表示连通。'],
  align:['circuit.switch','平移与拼接线路','以调整光路为目标。'],
  push:['logic.sweep','推箱和摆放','只保留推移与落点目标。'],
  gate:['logic.switch','踩踏开关或激活机关','机关开闭顺序由本局另行设计。'],
  slide:['logic.pulse','在冰面滑行','只试滑行方向和最终落点。'],
  farm:['workshop.pulse','种植和采收','只保留收获、加工与交货。'],
  food:['workshop.switch','烹饪与订单','只做备货烘焙、报价与升级。'],
  sell:['workshop.switch','进货与出售','用小作坊模拟交易和再投资。'],
  product:['workshop.sweep','采集和加工材料','只做备料、加工、交货。'],
  auto:['idle.sweep','自动生产与升级','只演示本局生产，不含离线结算。'],
  buildDeck:['deck.switch','组建牌组','只保留入牌替牌和资源循环。'],
  chain:['deck.pulse','出牌和连锁','只演示出牌次序与连锁。'],
  ally:['quest.switch','招募和安排伙伴','简化为选人和能力搭配。'],
  train:['quest.pulse','训练和培养伙伴','只保留休息、体力和训练分配。'],
  choose:['story.sweep','选择改变故事结果','原创短篇分支，省去原剧情和人物。'],
  inspect:['story.switch','搜查线索','只有线索与去向选择，暂不做完整案件重建。'],
  economy:['story.pulse','求生物资取舍','简化为逐幕物资分配，不是开放世界。'],
  arrange:['collect.switch','物品整理归位','只做顺序和位置选择。'],
  pair:['collect.pulse','找相同物品配对','只演示配对消去。'],
  triples:['merge.sweep','三消','只保留交换凑三。'],
  combine:['merge.switch','合并同类物品','用同级果实表示合并与升级。'],
  beat:['pulse.pulse','按节拍操作','使用原创节拍，不还原曲谱。'],
  photograph:['aim.sweep','移动取景和拍照','只保留目标跟随与取景时机。'],
  seeking:['aim.switch','寻找隐藏物品','只演示遮挡与辨认。'],
  volley:['sport.switch','网球回击','单人落点练习，不包含赛制。'],
  score:['sport.sweep','足球射门','只保留球场方向与时机。'],
  green:['sport.pulse','高尔夫推杆','只保留方向与蓄力。']
}
export const rhythm={
  fast:['snap.quick','快节奏反应','用更快的响应和局内速度表达节奏。'],
  precision:['snap.steady','精准控制','保留常速，缩短移动或连按的等待。'],
  dash:['snap.strike','瞬间闪避与反击','用灵敏响应和得分时短暂停顿表现果断。'],
  prepare:['weight.think','提前规划和取舍','用较慢起步或连按与松手时留白表达。'],
  turns:['flow.think','回合间思考','松手给思考时间，不改变本局胜负条件。'],
  study:['flow.watch','观察和调查','只在松手时放慢，给观察留时间。'],
  flow:['flow.steady','流畅连续的操作','常速下平顺起步或连续调整。'],
  momentum:['weight.steady','惯性和重心','用提前收力或更长换向间隔表达。'],
  calm:['flow.relaxed','自主舒缓节奏','放慢局内速度，仍保留计时和失败规则。']
}
export function attachment(record){
  return [record.steamId,record.en,record.title,...record.aliases||[]].join('|').normalize('NFKC')
}
export function bind(r){
  let h=2166136261
  for(const c of attachment(r))h=Math.imul(h^c.codePointAt(0),16777619)
  return (h>>>0).toString(36)
}

// The library only publishes vocabulary tokens from the matched predicate.
// Calibrators can see exact words which actually occurred. Never stringify an
// invented in-game consequence and feed it back as a witness from the source.
export const lexicon=('进货 买入 购买 采购 顾客 利润 卖出 营业 经营 版图 疆土 地盘 领土 攻占 争夺 自己的节奏 自主节奏 自由探索 时间限制 时间压力 无时限 慢节奏 驾驶 飞船 飞机 战机 直升机 操纵 操控 躲避 闪躲 闪避 回避 采摘 农作物 播种 庄稼 收割 走位 部队 网格 回合制 方格 部署 动作 阵型 预判 权衡 利弊 风险 回报 判断 规划 计划 安排 考虑 操纵 开车 跑车 卡车 车辆 操控 观察 留意 注意 细节 侦查 新建 规划 创建 城镇 小镇 居民区 都市 殖民地 聚落 街区 搭建 城市 村庄 漂移 过弯 驾驶 转向 竞速 赛车 跳跃 起跳 平台 跳到 跃过 跳上 操纵飞机 驾驶飞船 驾驶飞机 滑翔 第一人称 驾驶飞行 亲自驾驶 驾驶滑翔 飞行器 行走 徒步 步行 穿越 寻路 选择路线 追踪足迹 登山 攀登 山路 旅程 补给 闪避 躲开 追击 避开 追逐 弹幕 追捕 走位 躲避 怪潮 敌群 对攻 招架 弹反 格挡 回避 反击 预判 翻滚 时机 观察 线索 规律 潜行 潜入 躲藏 藏身 阴影 隐藏 躲在 防御塔 防线 领地 领土 部署 扩张 争夺 布阵 棋盘 战棋 回合 格子 城镇 城市 建造 处置 规划 建设 建筑 小镇 村庄 基地 家园 布置 摆放 房屋 房间 住宅 家具 装饰 花园 装修 社区 旋转 机关 推动 转动 回路 平移 线路 管道 连接 连通 解谜 光路 开关 推箱 迷宫 冰面 滑行 种植 农场 采收 采集 收获 经营 餐厅 烘焙 交易 烹饪 加工 订单 店铺 出售 售卖 生产 自动生产 制作 商店 顾客 放置 挂机 升级 自动化 牌组 卡组 卡牌 组牌 手牌 套牌 构筑 连锁 连击 出牌 招募 旅伴 伙伴 同伴 队员 小队 养成 训练 宠物 培养 剧情 选择 抉择 结局 决定 决策 支线 分支 故事 叙事 物资 取舍 证据 排列 归位 整理 配对 收纳 收集物品 合并 合成 交换 三消 消除 拍点 节拍 按键 时机 精准 快速 反应 速度 物理 节奏 选择 顺序 预判 行动 回合 战术 考虑 安排 思考 权衡 留意 调查 轨迹 照相机 摄影 拍照 取景 找物 寻物 物品 隐藏物品 目标 网球 足球 射门 高尔夫 惯性 抓地力 连续 流畅 重心 步调 漫步 时限 时间约束 倒计时 游玩 休闲 悠闲 轻松 惬意 密切关注 动向 留心 周遭 暗处 黑暗 藏在 潜伏 精确 操作 严格 控制 谨慎 管理 资源 分配 每一步 至关重要 反射神经 手速 疾驰 驾车 越野车 僵尸潮 求生 采集 收集 制造 丝滑 连招 相机 拍下 拍摄 捕捉 箱子 推到 改装 防御设施 防御工事 栽培 作物 种下 种子 生存 情报 搜集 进球 悄悄 接近 收购 转手 牌库 定价 销售 自定义 挑选 组成').split(' ').filter((s,i,a)=>a.indexOf(s)===i)
export const anchors=raw=>lexicon.flatMap((s,i)=>raw.includes(s)?[i]:[])
