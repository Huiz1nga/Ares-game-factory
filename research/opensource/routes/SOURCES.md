# Y 批上游定位

公开仓主账号 + 仓名忽略大小写，排除旧主仓和已知别名。固定版本文本逐项核对，未执行上游。AI 只计 README 自述。 作者字段取仓主账号。根许可只按具体修订的文件归类，GPL 版本未细分 only 与 later。所有代码、图像、音频、商标、依赖、第三方材料和引擎内容均不随实验分发。仓库类型按阅读范围保守归类，未承诺完整可运行。表内最后一段是本地反证建议。

## 货运 · rudidev08/skyshift

模拟 · Web TS · [40684e4a15](https://github.com/rudidev08/skyshift/tree/40684e4a15c0823a29b3ce8335b622690f1e4df0) · [MIT](https://github.com/rudidev08/skyshift/blob/40684e4a15c0823a29b3ce8335b622690f1e4df0/LICENSE.md)

商船取货先判容量，货量除以舱容低于动态最低装载比例就不出发。 最低比例会变化，非固定利润门槛。依赖见第三方声明。

[src/sim-trade-decision.ts L160-178](https://github.com/rudidev08/skyshift/blob/40684e4a15c0823a29b3ce8335b622690f1e4df0/src/sim-trade-decision.ts#L160-L178) · [README.md L120-126](https://github.com/rudidev08/skyshift/blob/40684e4a15c0823a29b3ce8335b622690f1e4df0/README.md#L120-L126)

输入对照　固定货量与最低比例，只扩舱会降低装载率，未必让船出发。

## 空间 · emollick/monument-brutalist-city-builder

搭建沙盘 · Web TS · [7f37c9ef79](https://github.com/emollick/monument-brutalist-city-builder/tree/7f37c9ef795b6328717931255e5c9f00d897da5b) · [MIT](https://github.com/emollick/monument-brutalist-city-builder/blob/7f37c9ef795b6328717931255e5c9f00d897da5b/LICENSE)

建筑组成决定可选改造。群落高度达到 36 或模块密度不高于 2，会禁用拆分控件。 只核控件资格，单位为模型内高度与密度，不能当作米。

[src/controlApplicability.ts L31-47](https://github.com/emollick/monument-brutalist-city-builder/blob/7f37c9ef795b6328717931255e5c9f00d897da5b/src/controlApplicability.ts#L31-L47)

输入对照　群落密度取 3，高度从 35 加至 36，检查拆分操作从可选变为不可选。

## 生产 · dpmm99/Towngardia

游戏 · Web TS · [23aabacf0b](https://github.com/dpmm99/Towngardia/tree/23aabacf0b79e29274b6d96a4cef6c0f811a3bac) · [MIT](https://github.com/dpmm99/Towngardia/blob/23aabacf0b79e29274b6d96a4cef6c0f811a3bac/LICENSE)

需要道路的建筑未连路不能进入工作分支。开启用水规则后，供水时长占比映射到 0.5 至 1 的水效。 水效还要和维护、通电与投入共同计算。

[src/game/Building.ts L441-445](https://github.com/dpmm99/Towngardia/blob/23aabacf0b79e29274b6d96a4cef6c0f811a3bac/src/game/Building.ts#L441-L445)

输入对照　同一批作坊断路会先受连通限制。接路后改供水，再看别的输入是否截断效率。

## 人员 · Maudfer/townBox

游戏 · Web TS · [84c1ba4dc0](https://github.com/Maudfer/townBox/tree/84c1ba4dc011b4815f7dec3afc636bd73c78a070) · [MIT](https://github.com/Maudfer/townBox/blob/84c1ba4dc011b4815f7dec3afc636bd73c78a070/LICENSE)

岗位分由技能适配乘 8、减去住处到岗位的曼哈顿距离等项组成，同分按标识排序。 只比较模拟岗位。直角距离不体现绕障。

[src/app/game/economy/JobMarket.ts L27-35](https://github.com/Maudfer/townBox/blob/84c1ba4dc011b4815f7dec3afc636bd73c78a070/src/app/game/economy/JobMarket.ts#L27-L35) · [src/app/game/economy/JobMarket.ts L286-296](https://github.com/Maudfer/townBox/blob/84c1ba4dc011b4815f7dec3afc636bd73c78a070/src/app/game/economy/JobMarket.ts#L286-L296)

输入对照　固定其他项，适配多 1 但远 9 格会少 1 分，证明近路能改变派岗。

## 空间 · emollick/capriccio

搭建沙盘 · Web TS · [ca178c6b0e](https://github.com/emollick/capriccio/tree/ca178c6b0e98a4d38e81c6bf39c8d87edc641a80) · [MIT](https://github.com/emollick/capriccio/blob/ca178c6b0e98a4d38e81c6bf39c8d87edc641a80/LICENSE) · 有 AI 开发自述

指定用途使选址分增加 2.4，最高分须超过 1.6。住宅落成后容量为 8 加每座成屋 4，花园会写入水源坐标。 指定用途不保证立刻动工。README 自述使用 Claude Code。

[src/world/infill.ts L38-49](https://github.com/emollick/capriccio/blob/ca178c6b0e98a4d38e81c6bf39c8d87edc641a80/src/world/infill.ts#L38-L49) · [src/world/infill.ts L60-80](https://github.com/emollick/capriccio/blob/ca178c6b0e98a4d38e81c6bf39c8d87edc641a80/src/world/infill.ts#L60-L80) · [src/world/infill.ts L124-136](https://github.com/emollick/capriccio/blob/ca178c6b0e98a4d38e81c6bf39c8d87edc641a80/src/world/infill.ts#L124-L136) · [src/game/requests.ts L35-44](https://github.com/emollick/capriccio/blob/ca178c6b0e98a4d38e81c6bf39c8d87edc641a80/src/game/requests.ts#L35-L44) · [README.md L64-68](https://github.com/emollick/capriccio/blob/ca178c6b0e98a4d38e81c6bf39c8d87edc641a80/README.md#L64-L68)

输入对照　同一可建地选住宅或花园，分别比较人口上限与可用水源。

## 回收 · soham2008xyz/trade-tycoon

游戏 · Web TS · [4fcbeb7cd8](https://github.com/soham2008xyz/trade-tycoon/tree/4fcbeb7cd8d8b3adcc32b6d6f8bea5d0bc7f66b9) · [MIT](https://github.com/soham2008xyz/trade-tycoon/blob/4fcbeb7cd8d8b3adcc32b6d6f8bea5d0bc7f66b9/LICENSE)

建筑有数量且通过组内均衡出售检查才允许回收，返还建造费用的一半。 只抽象组内约束与折价，未复制棋盘、文字、品牌或卡面。

[packages/game-logic/src/property-actions.ts L110-136](https://github.com/soham2008xyz/trade-tycoon/blob/4fcbeb7cd8d8b3adcc32b6d6f8bea5d0bc7f66b9/packages/game-logic/src/property-actions.ts#L110-L136)

输入对照　有建筑也可能无法立即出售。比较同价但相邻资产等级分布不同的两组。

## 货运 · matt-anthony/blue-truck-blast

游戏 · Web TS · [846320a7d0](https://github.com/matt-anthony/blue-truck-blast/tree/846320a7d005a10373d32250a82af5ede5835959) · [MIT](https://github.com/matt-anthony/blue-truck-blast/blob/846320a7d005a10373d32250a82af5ede5835959/LICENSE)

精准交付基分 250，其他交付档位 150 或 100。精准档连续数达 3 时补时由 2 增至 4，剩时有上限。 时间只按该局计时器解释。项目注明底层与音频设计来源，不沿用。

[src/game/world.ts L514-537](https://github.com/matt-anthony/blue-truck-blast/blob/846320a7d005a10373d32250a82af5ede5835959/src/game/world.ts#L514-L537) · [README.md L24-27](https://github.com/matt-anthony/blue-truck-blast/blob/846320a7d005a10373d32250a82af5ede5835959/README.md#L24-L27)

输入对照　同档交付比较连续数 2 和 3，再在补时上限附近重复，不能把名义补时当实际增加。

## 人员 · davepeck/cats-and-dogs-restaurant

游戏 · Web TS · [8c08543d6a](https://github.com/davepeck/cats-and-dogs-restaurant/tree/8c08543d6aee25e73ae5d474e0889387379613e0) · [MIT](https://github.com/davepeck/cats-and-dogs-restaurant/blob/8c08543d6aee25e73ae5d474e0889387379613e0/LICENSE.md) · 有 AI 开发自述

服务数量在 0 至 15 间增长时，下一位顾客间隔线性从 8000 毫秒降至 4000 毫秒并取整。 README 自述协作编程。图片及音频来源另列，根许可文本采用 MIT 条款。

[src/main.ts L297-305](https://github.com/davepeck/cats-and-dogs-restaurant/blob/8c08543d6aee25e73ae5d474e0889387379613e0/src/main.ts#L297-L305) · [README.md L3-11](https://github.com/davepeck/cats-and-dogs-restaurant/blob/8c08543d6aee25e73ae5d474e0889387379613e0/README.md#L3-L11)

输入对照　交付第 15 位以后间隔不再缩短。比较早交付与留出备餐时间。

## 货运 · polianachagas/FarmLand

原型 · Godot · [3f7706f100](https://github.com/polianachagas/FarmLand/tree/3f7706f10031c95d5ecd73120a6c6b0b805cb27c) · [MIT](https://github.com/polianachagas/FarmLand/blob/3f7706f10031c95d5ecd73120a6c6b0b805cb27c/LICENSE)

成熟后按作物入袋，进入销售区且满足角色方法检查后，三类按 5、8、10 币每件结算并清库存。 这里只能确认整批清仓。

[Scripts/growingzone.gd L49-66](https://github.com/polianachagas/FarmLand/blob/3f7706f10031c95d5ecd73120a6c6b0b805cb27c/Scripts/growingzone.gd#L49-L66) · [Scripts/sell_zone.gd L3-21](https://github.com/polianachagas/FarmLand/blob/3f7706f10031c95d5ecd73120a6c6b0b805cb27c/Scripts/sell_zone.gd#L3-L21)

输入对照　各带一件进销售区应加 23 币，再进一次不能重复结。

## 生产 · JibblyC/CarrotCorner

原型 · Godot · [fdcb7ce7a8](https://github.com/JibblyC/CarrotCorner/tree/fdcb7ce7a8242917d5571364ebbe72d9cb6c523b) · [MIT](https://github.com/JibblyC/CarrotCorner/blob/fdcb7ce7a8242917d5571364ebbe72d9cb6c523b/LICENSE)

播种扣 1 币。胡萝卜种子与幼苗各计时 2 秒，成熟、未收且无鸟时点击收 2 币。 健康不足会失去作物。场景文件只读文本参数，不取贴图。

[scripts/ground.gd L20-42](https://github.com/JibblyC/CarrotCorner/blob/fdcb7ce7a8242917d5571364ebbe72d9cb6c523b/scripts/ground.gd#L20-L42) · [scripts/vegetable.gd L28-48](https://github.com/JibblyC/CarrotCorner/blob/fdcb7ce7a8242917d5571364ebbe72d9cb6c523b/scripts/vegetable.gd#L28-L48) · [scenes/carrot.tscn L10-11](https://github.com/JibblyC/CarrotCorner/blob/fdcb7ce7a8242917d5571364ebbe72d9cb6c523b/scenes/carrot.tscn#L10-L11) · [scenes/carrot.tscn L15-16](https://github.com/JibblyC/CarrotCorner/blob/fdcb7ce7a8242917d5571364ebbe72d9cb6c523b/scenes/carrot.tscn#L15-L16)

输入对照　同一成熟时刻只改是否有鸟，资格不同。成功售出净增 1 币。

## 生产 · paulopottermarchi/farm-game

原型 · Unity · [aabc2749d1](https://github.com/paulopottermarchi/farm-game/tree/aabc2749d13abff44ea8e71cddb4b17903b81a49) · [MIT](https://github.com/paulopottermarchi/farm-game/blob/aabc2749d13abff44ea8e71cddb4b17903b81a49/LICENSE)

日结束推进田格。只有浇过的格才从 0 至 100 抽值，严格大于失败阈值才长一级。 失败阈值按格设置，不能推定固定概率。

[Scripts/TimeController.cs L41-68](https://github.com/paulopottermarchi/farm-game/blob/aabc2749d13abff44ea8e71cddb4b17903b81a49/Scripts/TimeController.cs#L41-L68) · [Scripts/GridInfo.cs L52-79](https://github.com/paulopottermarchi/farm-game/blob/aabc2749d13abff44ea8e71cddb4b17903b81a49/Scripts/GridInfo.cs#L52-L79)

输入对照　同一浇水格令抽值恰等于阈值，验证不会升阶。

## 货运 · charkitch/time-in-transit

游戏 · Web Rust · [a0fc061997](https://github.com/charkitch/time-in-transit/tree/a0fc061997269bcfc18cf20079b58614f0114e80) · [MIT](https://github.com/charkitch/time-in-transit/blob/a0fc061997269bcfc18cf20079b58614f0114e80/LICENSE)

买入同时检查整单现金和跨品类余舱，更新持货加权成本。卖出最多卖到现货数量。 只确认交易函数，不推断定价。素材另见 ASSET_LICENSES。

[engine/src/api_trading.rs L7-32](https://github.com/charkitch/time-in-transit/blob/a0fc061997269bcfc18cf20079b58614f0114e80/engine/src/api_trading.rs#L7-L32) · [engine/src/api_trading.rs L37-56](https://github.com/charkitch/time-in-transit/blob/a0fc061997269bcfc18cf20079b58614f0114e80/engine/src/api_trading.rs#L37-L56) · [ASSET_LICENSES.md L1-6](https://github.com/charkitch/time-in-transit/blob/a0fc061997269bcfc18cf20079b58614f0114e80/ASSET_LICENSES.md#L1-L6)

输入对照　已有 2 件均价 10，余款 60，单价 20 买 3 件后均价 16。把余舱降到 2 验证整单拒绝。

## 人员 · viskakov/Farm

原型 · Unity · [6be7c1a642](https://github.com/viskakov/Farm/tree/6be7c1a64204d4f579fa71b1a5952b0a0f8330d3) · [MIT](https://github.com/viskakov/Farm/blob/6be7c1a64204d4f579fa71b1a5952b0a0f8330d3/LICENSE)

待机或走路时能改派。拾取动画匹配且归一化进度达到 0.9 后，执行任务回调并切回待机。 动画进度不是 0.9 秒。

[Assets/Scripts/Player/PlayerController.cs L79-86](https://github.com/viskakov/Farm/blob/6be7c1a64204d4f579fa71b1a5952b0a0f8330d3/Assets/Scripts/Player/PlayerController.cs#L79-L86) · [Assets/Scripts/FSM/States/Player/PickupState.cs L18-30](https://github.com/viskakov/Farm/blob/6be7c1a64204d4f579fa71b1a5952b0a0f8330d3/Assets/Scripts/FSM/States/Player/PickupState.cs#L18-L30) · [Assets/Scripts/FSM/States/Player/PickupState.cs L37-40](https://github.com/viskakov/Farm/blob/6be7c1a64204d4f579fa71b1a5952b0a0f8330d3/Assets/Scripts/FSM/States/Player/PickupState.cs#L37-L40)

输入对照　同一订单在走路和拾取中尝试改派。确认未到 90% 不提前发货。

## 生产 · nova-denton-parry/farmsim-godot

原型 · Godot · [854612c2fe](https://github.com/nova-denton-parry/farmsim-godot/tree/854612c2fe4fac732dd578e50278248cece21cdd) · [GPL-3.0](https://github.com/nova-denton-parry/farmsim-godot/blob/854612c2fe4fac732dd578e50278248cece21cdd/LICENSE)

每游戏日 1440 分钟，默认每秒推进 5 游戏分钟，换日有独立信号。 项目说明缺素材包，不能据此保证可运行。

[scripts/globals/day_night_cycle_manager.gd L3-23](https://github.com/nova-denton-parry/farmsim-godot/blob/854612c2fe4fac732dd578e50278248cece21cdd/scripts/globals/day_night_cycle_manager.gd#L3-L23) · [scripts/globals/day_night_cycle_manager.gd L26-58](https://github.com/nova-denton-parry/farmsim-godot/blob/854612c2fe4fac732dd578e50278248cece21cdd/scripts/globals/day_night_cycle_manager.gd#L26-L58) · [README.md L64](https://github.com/nova-denton-parry/farmsim-godot/blob/854612c2fe4fac732dd578e50278248cece21cdd/README.md#L64) · [README.md L113-115](https://github.com/nova-denton-parry/farmsim-godot/blob/854612c2fe4fac732dd578e50278248cece21cdd/README.md#L113-L115)

输入对照　全天按默认速率需 288 秒。非午夜开始时第一段不足全天，不能多触发生产。

## 生产 · nadia-nh/rc-godot-farm-rpg

原型 · Godot · [c80e6e85af](https://github.com/nadia-nh/rc-godot-farm-rpg/tree/c80e6e85af60469b322f7cc696e8556bf0ee9438) · [GPL-3.0](https://github.com/nadia-nh/rc-godot-farm-rpg/blob/c80e6e85af60469b322f7cc696e8556bf0ee9438/LICENSE)

常规每日行动预算 5，消耗后减少，换日补满。浇过的地块跨日清水并推进作物阶段。 绘图模式会绕过余量门槛。美术另列署名。

[scripts/game_manager.gd L30](https://github.com/nadia-nh/rc-godot-farm-rpg/blob/c80e6e85af60469b322f7cc696e8556bf0ee9438/scripts/game_manager.gd#L30) · [scripts/game_manager.gd L55-63](https://github.com/nadia-nh/rc-godot-farm-rpg/blob/c80e6e85af60469b322f7cc696e8556bf0ee9438/scripts/game_manager.gd#L55-L63) · [scripts/game_manager.gd L85-95](https://github.com/nadia-nh/rc-godot-farm-rpg/blob/c80e6e85af60469b322f7cc696e8556bf0ee9438/scripts/game_manager.gd#L85-L95) · [scripts/game_manager.gd L106-114](https://github.com/nadia-nh/rc-godot-farm-rpg/blob/c80e6e85af60469b322f7cc696e8556bf0ee9438/scripts/game_manager.gd#L106-L114) · [scripts/crop_node.gd L17-38](https://github.com/nadia-nh/rc-godot-farm-rpg/blob/c80e6e85af60469b322f7cc696e8556bf0ee9438/scripts/crop_node.gd#L17-L38) · [scripts/crop_node.gd L46-51](https://github.com/nadia-nh/rc-godot-farm-rpg/blob/c80e6e85af60469b322f7cc696e8556bf0ee9438/scripts/crop_node.gd#L46-L51) · [README.md L79-85](https://github.com/nadia-nh/rc-godot-farm-rpg/blob/c80e6e85af60469b322f7cc696e8556bf0ee9438/README.md#L79-L85)

输入对照　最后一次行动用于浇水或闲置，对比次日阶段。

## 回收 · fishpondstudio/IndustryIdle

游戏 · Web Cocos TS · [2f0cc5092a](https://github.com/fishpondstudio/IndustryIdle/tree/2f0cc5092ae1a4a6efd9d99aa07521e2d660666e) · [GPL-3.0](https://github.com/fishpondstudio/IndustryIdle/blob/2f0cc5092ae1a4a6efd9d99aa07521e2d660666e/LICENSE)

储能策略把容量倍率从 50 调到 150，每拍充电计算中的策略系数从 1 调至 0.5。 倍率不等于总电量。README 提到非公开子模块，本次只看公开文本。

[assets/Script/CoreGame/Logic/Production.ts L260-279](https://github.com/fishpondstudio/IndustryIdle/blob/2f0cc5092ae1a4a6efd9d99aa07521e2d660666e/assets/Script/CoreGame/Logic/Production.ts#L260-L279) · [README.md L39-41](https://github.com/fishpondstudio/IndustryIdle/blob/2f0cc5092ae1a4a6efd9d99aa07521e2d660666e/README.md#L39-L41)

输入对照　同样短暂供电，调大容量可能反而少存电。长时供电才有机会填满。

## 回收 · RaphaelBRENA/Connected-Greenhouse

模拟 · Godot C# · [255d506e3a](https://github.com/RaphaelBRENA/Connected-Greenhouse/tree/255d506e3aa4cf34ad95ffee46cd7e850ae749f4) · [MIT](https://github.com/RaphaelBRENA/Connected-Greenhouse/blob/255d506e3aa4cf34ad95ffee46cd7e850ae749f4/LICENSE)

LED 把照明费乘 0.7。满足湿度筛选的花盆按档计 0.96 或 1.45，照明、花盆与空调相加为日费。 日期回调中有半日累计分支，不能当成每次扣整日。

[serre-connectee/Scripts/AmeliorationInterface/UpgradePanel.cs L526-558](https://github.com/RaphaelBRENA/Connected-Greenhouse/blob/255d506e3aa4cf34ad95ffee46cd7e850ae749f4/serre-connectee/Scripts/AmeliorationInterface/UpgradePanel.cs#L526-L558) · [serre-connectee/Scripts/AmeliorationInterface/UpgradePanel.cs L611-615](https://github.com/RaphaelBRENA/Connected-Greenhouse/blob/255d506e3aa4cf34ad95ffee46cd7e850ae749f4/serre-connectee/Scripts/AmeliorationInterface/UpgradePanel.cs#L611-L615) · [serre-connectee/Scripts/AmeliorationInterface/UpgradePanel.cs L699-711](https://github.com/RaphaelBRENA/Connected-Greenhouse/blob/255d506e3aa4cf34ad95ffee46cd7e850ae749f4/serre-connectee/Scripts/AmeliorationInterface/UpgradePanel.cs#L699-L711)

输入对照　固定照明费用 10 货币单位，换灯节约 3，整站账单不会直接打七折。

## 生产 · elliotfontaine/untitled-farming-sim

原型 · Godot · [c509cab161](https://github.com/elliotfontaine/untitled-farming-sim/tree/c509cab1614eab245e5bc7a4c27034cfa318f7e8) · [MIT](https://github.com/elliotfontaine/untitled-farming-sim/blob/c509cab1614eab245e5bc7a4c27034cfa318f7e8/LICENSE)

月跳增长按 30 天乘温差、健康和土壤档位取整。健康系数 1 或 0.8，土壤比值在 1 至不足 3 取 0.8。 游戏抽象，分母须非零，不据此承诺收获掉落。

[world/world.gd L52-81](https://github.com/elliotfontaine/untitled-farming-sim/blob/c509cab1614eab245e5bc7a4c27034cfa318f7e8/world/world.gd#L52-L81) · [world/world.gd L104-127](https://github.com/elliotfontaine/untitled-farming-sim/blob/c509cab1614eab245e5bc7a4c27034cfa318f7e8/world/world.gd#L104-L127) · [crops/crop.gd L52-59](https://github.com/elliotfontaine/untitled-farming-sim/blob/c509cab1614eab245e5bc7a4c27034cfa318f7e8/crops/crop.gd#L52-L59) · [crops/crop.gd L112-133](https://github.com/elliotfontaine/untitled-farming-sim/blob/c509cab1614eab245e5bc7a4c27034cfa318f7e8/crops/crop.gd#L112-L133)

输入对照　固定正温差与健康，比较土壤比值 2.9 和 3。跨档会改成熟进度。

## 人员 · tanuu5/astra-potato-farm

游戏 · Web JS · [88a0923b26](https://github.com/tanuu5/astra-potato-farm/tree/88a0923b260a80f63d231fe230364a9701f1918a) · [MIT](https://github.com/tanuu5/astra-potato-farm/blob/88a0923b260a80f63d231fe230364a9701f1918a/LICENSE) · 有 AI 开发自述

同样收获数量，自己采产生待捡物，伙伴采直接入库存。补种检查格子和库存，成功扣 1。 产出有随机性。README 自述 Claude Code，MIT 范围为代码和文本，商标不在内。

[src/game/Game.js L621-647](https://github.com/tanuu5/astra-potato-farm/blob/88a0923b260a80f63d231fe230364a9701f1918a/src/game/Game.js#L621-L647) · [src/game/Game.js L650-672](https://github.com/tanuu5/astra-potato-farm/blob/88a0923b260a80f63d231fe230364a9701f1918a/src/game/Game.js#L650-L672) · [src/game/Game.js L759-760](https://github.com/tanuu5/astra-potato-farm/blob/88a0923b260a80f63d231fe230364a9701f1918a/src/game/Game.js#L759-L760) · [README.md L67-69](https://github.com/tanuu5/astra-potato-farm/blob/88a0923b260a80f63d231fe230364a9701f1918a/README.md#L67-L69) · [README.md L94-98](https://github.com/tanuu5/astra-potato-farm/blob/88a0923b260a80f63d231fe230364a9701f1918a/README.md#L94-L98) · [README.md L104-108](https://github.com/tanuu5/astra-potato-farm/blob/88a0923b260a80f63d231fe230364a9701f1918a/README.md#L104-L108)

输入对照　固定产出 2 个且初始库存 0，自己采后未捡与伙伴采后尝试立刻补种。

## 空间 · nazariitaran/tiny-town-threejs-game

搭建沙盘 · Web TS · [5bed36d7c7](https://github.com/nazariitaran/tiny-town-threejs-game/tree/5bed36d7c7aafad251a2042e0c242379477d4003) · [MIT](https://github.com/nazariitaran/tiny-town-threejs-game/blob/5bed36d7c7aafad251a2042e0c242379477d4003/LICENSE) · 有 AI 开发自述

有出口道路数每满 6 块增加 1 辆目标车，上限 6。满夜密度减半，非零基础目标有下限 1。 目标值不等于已生成车辆。README 署名说明与 Claude 合作。

[src/life/TrafficSim.ts L47-48](https://github.com/nazariitaran/tiny-town-threejs-game/blob/5bed36d7c7aafad251a2042e0c242379477d4003/src/life/TrafficSim.ts#L47-L48) · [src/life/TrafficSim.ts L273-287](https://github.com/nazariitaran/tiny-town-threejs-game/blob/5bed36d7c7aafad251a2042e0c242379477d4003/src/life/TrafficSim.ts#L273-L287) · [src/life/TrafficSim.ts L295-302](https://github.com/nazariitaran/tiny-town-threejs-game/blob/5bed36d7c7aafad251a2042e0c242379477d4003/src/life/TrafficSim.ts#L295-L302) · [src/life/TrafficSim.ts L493-502](https://github.com/nazariitaran/tiny-town-threejs-game/blob/5bed36d7c7aafad251a2042e0c242379477d4003/src/life/TrafficSim.ts#L493-L502) · [src/life/TrafficSim.ts L1052-1056](https://github.com/nazariitaran/tiny-town-threejs-game/blob/5bed36d7c7aafad251a2042e0c242379477d4003/src/life/TrafficSim.ts#L1052-L1056) · [src/life/LifeSystem.ts L71-72](https://github.com/nazariitaran/tiny-town-threejs-game/blob/5bed36d7c7aafad251a2042e0c242379477d4003/src/life/LifeSystem.ts#L71-L72) · [src/life/LifeSystem.ts L208-216](https://github.com/nazariitaran/tiny-town-threejs-game/blob/5bed36d7c7aafad251a2042e0c242379477d4003/src/life/LifeSystem.ts#L208-L216) · [README.md L71](https://github.com/nazariitaran/tiny-town-threejs-game/blob/5bed36d7c7aafad251a2042e0c242379477d4003/README.md#L71)

输入对照　白天从 12 块拆到 11 块，目标 2 变 1。满夜两种都为 1。

## 人员 · kangkungmozzarella/crew-and-crop

游戏 · Web JS · [16684a8944](https://github.com/kangkungmozzarella/crew-and-crop/tree/16684a8944bfea52b68e80859bd0bb785e76ba6b) · [MIT](https://github.com/kangkungmozzarella/crew-and-crop/blob/16684a8944bfea52b68e80859bd0bb785e76ba6b/LICENSE)

仓容 80 包含在途货物，满仓停采。摊位只按已入库的米木分别以 2 和 4 币售卖。 商人还有另一套价格。运行时出现 AI 字样不算开发自述。

[public/game.js L11-12](https://github.com/kangkungmozzarella/crew-and-crop/blob/16684a8944bfea52b68e80859bd0bb785e76ba6b/public/game.js#L11-L12) · [public/game.js L28-30](https://github.com/kangkungmozzarella/crew-and-crop/blob/16684a8944bfea52b68e80859bd0bb785e76ba6b/public/game.js#L28-L30) · [public/game.js L84](https://github.com/kangkungmozzarella/crew-and-crop/blob/16684a8944bfea52b68e80859bd0bb785e76ba6b/public/game.js#L84) · [public/game.js L110-119](https://github.com/kangkungmozzarella/crew-and-crop/blob/16684a8944bfea52b68e80859bd0bb785e76ba6b/public/game.js#L110-L119) · [public/game.js L161-165](https://github.com/kangkungmozzarella/crew-and-crop/blob/16684a8944bfea52b68e80859bd0bb785e76ba6b/public/game.js#L161-L165) · [public/game.js L184](https://github.com/kangkungmozzarella/crew-and-crop/blob/16684a8944bfea52b68e80859bd0bb785e76ba6b/public/game.js#L184) · [public/game.js L202](https://github.com/kangkungmozzarella/crew-and-crop/blob/16684a8944bfea52b68e80859bd0bb785e76ba6b/public/game.js#L202) · [README.md L22-24](https://github.com/kangkungmozzarella/crew-and-crop/blob/16684a8944bfea52b68e80859bd0bb785e76ba6b/README.md#L22-L24)

输入对照　已入库 40 米和 37 木，在途 3。摊售 228 币，在途仍占 3 格。

## 空间 · paperhurts/net-profit

游戏 · Web TS · [7edc25a321](https://github.com/paperhurts/net-profit/tree/7edc25a321662ab2ad0c98ff18e1bc7d2e736e11) · [MIT](https://github.com/paperhurts/net-profit/blob/7edc25a321662ab2ad0c98ff18e1bc7d2e736e11/LICENSE)

建港小屋需 30 木和 1500 币，改变可用复出点。岛二后续棚屋另需 50 木与 3000 币。 只核复出位置和建设门槛，不推断货物保留。

[src/world/bases.ts L64-71](https://github.com/paperhurts/net-profit/blob/7edc25a321662ab2ad0c98ff18e1bc7d2e736e11/src/world/bases.ts#L64-L71) · [src/world/bases.ts L120-129](https://github.com/paperhurts/net-profit/blob/7edc25a321662ab2ad0c98ff18e1bc7d2e736e11/src/world/bases.ts#L120-L129) · [src/world/bases.ts L186-191](https://github.com/paperhurts/net-profit/blob/7edc25a321662ab2ad0c98ff18e1bc7d2e736e11/src/world/bases.ts#L186-L191) · [src/world/bases.ts L242-267](https://github.com/paperhurts/net-profit/blob/7edc25a321662ab2ad0c98ff18e1bc7d2e736e11/src/world/bases.ts#L242-L267)

输入对照　建港前后分别在岛边与家港附近比较复出点。远离新港时不能强制迁移。

## 货运 · scuzzar/TransferOrbit

游戏 · Web JS/TS · [8dd7d29ad4](https://github.com/scuzzar/TransferOrbit/tree/8dd7d29ad45beb106c05462a42db927ddefebfcc) · [MIT](https://github.com/scuzzar/TransferOrbit/blob/8dd7d29ad45beb106c05462a42db927ddefebfcc/LICENSE)

非本地救援会推进 20、90、200 或兜底 60 天。超过期限每天少付 2 个百分点，最低 25%。 本地补给另算。MIT 覆盖游戏代码，art 目录另列。

[js/game/commands.ts L143-149](https://github.com/scuzzar/TransferOrbit/blob/8dd7d29ad45beb106c05462a42db927ddefebfcc/js/game/commands.ts#L143-L149) · [js/game/commands.ts L222-240](https://github.com/scuzzar/TransferOrbit/blob/8dd7d29ad45beb106c05462a42db927ddefebfcc/js/game/commands.ts#L222-L240) · [js/game/state.ts L57-58](https://github.com/scuzzar/TransferOrbit/blob/8dd7d29ad45beb106c05462a42db927ddefebfcc/js/game/state.ts#L57-L58) · [js/game/state.ts L84-85](https://github.com/scuzzar/TransferOrbit/blob/8dd7d29ad45beb106c05462a42db927ddefebfcc/js/game/state.ts#L84-L85) · [README.md L77-80](https://github.com/scuzzar/TransferOrbit/blob/8dd7d29ad45beb106c05462a42db927ddefebfcc/README.md#L77-L80)

输入对照　离到期还有 10 天，若救援耗 20 天再交货且无额外延误，付款系数从 1 降到 0.8。

## 货运 · MrCull/shipping-container-sims

模拟 · Web TS · [f7be805c06](https://github.com/MrCull/shipping-container-sims/tree/f7be805c06085e47098f4b202a5a4f80e2531312) · [GPL-3.0](https://github.com/MrCull/shipping-container-sims/blob/f7be805c06085e47098f4b202a5a4f80e2531312/LICENSE)

出口箱在码头暂存未得装船收入，装上船位才计 150。配置中的正面吊移动成本为 10。 单项收入不是净利，合集只计一个主仓。

[src/sims/box-empire/modules/config.ts L100-103](https://github.com/MrCull/shipping-container-sims/blob/f7be805c06085e47098f4b202a5a4f80e2531312/src/sims/box-empire/modules/config.ts#L100-L103) · [src/sims/box-empire/modules/operations/jobCompletion.ts L145-176](https://github.com/MrCull/shipping-container-sims/blob/f7be805c06085e47098f4b202a5a4f80e2531312/src/sims/box-empire/modules/operations/jobCompletion.ts#L145-L176)

输入对照　先只移到岸侧，查装船收入仍为 0，再完成船位投放。

## 回收 · GabrFelps/Recycling-Mat

游戏 · Godot · [a82958229a](https://github.com/GabrFelps/Recycling-Mat/tree/a82958229a36268e6d0d6c2d96f32d4b7f937e2d) · [MIT](https://github.com/GabrFelps/Recycling-Mat/blob/a82958229a36268e6d0d6c2d96f32d4b7f937e2d/LICENSE)

到托盘后计时 5 秒。横移 32 像素，正确分类得 10，错投扣 5。 键盘逻辑还受倾斜传感器路径影响，网页应独立计算按钮边沿。

[Scripts/Residue.gd L30-43](https://github.com/GabrFelps/Recycling-Mat/blob/a82958229a36268e6d0d6c2d96f32d4b7f937e2d/Scripts/Residue.gd#L30-L43) · [Scripts/Residue.gd L46-78](https://github.com/GabrFelps/Recycling-Mat/blob/a82958229a36268e6d0d6c2d96f32d4b7f937e2d/Scripts/Residue.gd#L46-L78) · [Scripts/Residue.gd L84-114](https://github.com/GabrFelps/Recycling-Mat/blob/a82958229a36268e6d0d6c2d96f32d4b7f937e2d/Scripts/Residue.gd#L84-L114) · [Scripts/Residue.gd L124-139](https://github.com/GabrFelps/Recycling-Mat/blob/a82958229a36268e6d0d6c2d96f32d4b7f937e2d/Scripts/Residue.gd#L124-L139) · [Scenes/MainLevel.tscn L598-599](https://github.com/GabrFelps/Recycling-Mat/blob/a82958229a36268e6d0d6c2d96f32d4b7f937e2d/Scenes/MainLevel.tscn#L598-L599) · [Scenes/MainLevel.tscn L651](https://github.com/GabrFelps/Recycling-Mat/blob/a82958229a36268e6d0d6c2d96f32d4b7f937e2d/Scenes/MainLevel.tscn#L651) · [Scripts/mainLevel.gd L31-42](https://github.com/GabrFelps/Recycling-Mat/blob/a82958229a36268e6d0d6c2d96f32d4b7f937e2d/Scripts/mainLevel.gd#L31-L42)

输入对照　同一件材料走不同出口，差额 15。另测不投到超时。
