# 潮汐邮局 · 固定版本机制证据

仅核公开仓固定版本源码、说明与许可正文。observed 记录分支事实，check 为本地设计的反证输入，未运行原仓。只取机制，未引入上游代码和资产。图片、角色、音频、字体、依赖与引擎条款不推定随根许可授权。

以下项目按最相关的机制归组。各实验可能同时参考不同组的原理。来源归属按仓库所有者列示，完整提交号见链接和 records.json。

## 共享容量

### split · openclawaimac/godot-factory-core-lite

组件 · Godot · `01700421d5a0`　[说明或入口 L1-10](https://github.com/openclawaimac/godot-factory-core-lite/blob/01700421d5a043fb0708a1209b87836790a38991/README.md#L1-L10)　[MIT L1-7](https://github.com/openclawaimac/godot-factory-core-lite/blob/01700421d5a043fb0708a1209b87836790a38991/LICENSE#L1-L7)

**观察**　`try_accept / tick`　分流节点只暂存一件，推出失败则保留并标记阻塞。

[addons/factory_core/nodes/factory_splitter.gd L11-26](https://github.com/openclawaimac/godot-factory-core-lite/blob/01700421d5a043fb0708a1209b87836790a38991/addons/factory_core/nodes/factory_splitter.gd#L11-L26)

**反证输入**　下游堵住再连续送两件，检验第二件被拒，疏通后第一件仍能输出。　**范围**　只计 Lite 节点，未使用商业版或演示素材。

### kiln · chandanritvik/factory-game

游戏 · Godot · `7d0374433a08`　[说明或入口 L1-10](https://github.com/chandanritvik/factory-game/blob/7d0374433a08eec31ab996f61b5d564127741470/README.md#L1-L10)　[MIT L1-7](https://github.com/chandanritvik/factory-game/blob/7d0374433a08eec31ab996f61b5d564127741470/LICENSE#L1-L7)

**观察**　`_update_furnace`　断电暂停，缺矿清进度，出口满则卡在一个生产周期。成功出货才扣矿。

[scripts/factory_sim.gd L290-314](https://github.com/chandanritvik/factory-game/blob/7d0374433a08eec31ab996f61b5d564127741470/scripts/factory_sim.gd#L290-L314)

**反证输入**　完成前断电、取矿、堵出口分别试一次，比较恢复后的进度和耗料。　**范围**　仅熔炉分支，秒数由建筑定义给出。

### arm · rlwq/FlowControl

游戏 · Godot · `045e0b2043de`　[说明或入口 L1-10](https://github.com/rlwq/FlowControl/blob/045e0b2043deb3dddd03450840f11c69f8751a0a/README.md#L1-L10)　[MIT L1-7](https://github.com/rlwq/FlowControl/blob/045e0b2043deb3dddd03450840f11c69f8751a0a/LICENSE#L1-L7)

**观察**　`Manipulator.Tick`　半圈门槛 10 进度单位，每次更新加收到的供电量。拿到一件才转送，送出后才返回。

[FlowControlBusiness/Machines/Manipulator.cs L21-26](https://github.com/rlwq/FlowControl/blob/045e0b2043deb3dddd03450840f11c69f8751a0a/FlowControlBusiness/Machines/Manipulator.cs#L21-L26) · [FlowControlBusiness/Machines/Manipulator.cs L39-67](https://github.com/rlwq/FlowControl/blob/045e0b2043deb3dddd03450840f11c69f8751a0a/FlowControlBusiness/Machines/Manipulator.cs#L39-L67)

**反证输入**　供电量从 1 减至 0.5，比较半圈的累积更新数，再堵住下游验证没有重复取料。　**范围**　进度更新次数不含状态切换开销。

### slots · zerone0x/beltworks

游戏 · Web · `93c41c20cccc`　[说明或入口 L1-10](https://github.com/zerone0x/beltworks/blob/93c41c20ccccbba304b1e445109251a6171a2187/README.md#L1-L10)　[MIT L1-7](https://github.com/zerone0x/beltworks/blob/93c41c20ccccbba304b1e445109251a6171a2187/LICENSE#L1-L7)

**观察**　`spaceFor`　玩家库存常量 40 格。可容件数按空格的整叠容量加同种物品余量计算。

[src/sim/inventory.ts L14](https://github.com/zerone0x/beltworks/blob/93c41c20ccccbba304b1e445109251a6171a2187/src/sim/inventory.ts#L14) · [src/sim/inventory.ts L74-89](https://github.com/zerone0x/beltworks/blob/93c41c20ccccbba304b1e445109251a6171a2187/src/sim/inventory.ts#L74-L89)

**反证输入**　合成叠上限 5，空一格且同种已有 3 件，空位为 7 件。换作异种只剩 5 件。　**范围**　只算堆叠容量，不含负重。

### chain · BuggedButPlayable/seed118

游戏 · Web · `d066ff9c5bba`　[说明或入口 L1-10](https://github.com/BuggedButPlayable/seed118/blob/d066ff9c5bbac6e3280fa29657fccbb92763edab/README.md#L1-L10)　[MIT L1-7](https://github.com/BuggedButPlayable/seed118/blob/d066ff9c5bbac6e3280fa29657fccbb92763edab/LICENSE#L1-L7)

**观察**　`pushChain`　上游被占时收集阻塞链，倒序执行搬运，下游先腾位。

[game/packages/sim/src/systems/transfer_system.ts L29-56](https://github.com/BuggedButPlayable/seed118/blob/d066ff9c5bbac6e3280fa29657fccbb92763edab/game/packages/sim/src/systems/transfer_system.ts#L29-L56) · [game/packages/sim/src/systems/transfer_system.ts L80-101](https://github.com/BuggedButPlayable/seed118/blob/d066ff9c5bbac6e3280fa29657fccbb92763edab/game/packages/sim/src/systems/transfer_system.ts#L80-L101)

**反证输入**　同一条链先清尾端和先塞头部，比较本次更新可移交的件数。　**范围**　不推断闭环吞吐率。

### recipe · QuantumMidnightStudio/InventorySystemPlugin

组件 · Unreal · `58aa3bf0b399`　[说明或入口 L3-7](https://github.com/QuantumMidnightStudio/InventorySystemPlugin/blob/58aa3bf0b399e173f0e05ad86075bcbbaec910fb/InventorySystem.uplugin#L3-L7) · [说明或入口 L13](https://github.com/QuantumMidnightStudio/InventorySystemPlugin/blob/58aa3bf0b399e173f0e05ad86075bcbbaec910fb/InventorySystem.uplugin#L13)　[MIT L1-7](https://github.com/QuantumMidnightStudio/InventorySystemPlugin/blob/58aa3bf0b399e173f0e05ad86075bcbbaec910fb/LICENSE#L1-L7)

**观察**　`getCraftableRecipesForAvailableItems`　配方逐项查库存，缺项或数量不足就排除该配方。

[Source/InventorySystem/Private/Crafting/CraftingUtils.cpp L24-51](https://github.com/QuantumMidnightStudio/InventorySystemPlugin/blob/58aa3bf0b399e173f0e05ad86075bcbbaec910fb/Source/InventorySystem/Private/Crafting/CraftingUtils.cpp#L24-L51)

**反证输入**　用两种原料各缺一件，再刚好补足。额外构造同名需求两行，检查是否需要先合并。　**范围**　插件描述为 UE 4.25。这里只检查可做清单，未证明扣料原子性，不取用二进制。

### town · MatijaMasek/CityBuilder

原型 · Unity · `f32476ba9ead`　[说明或入口 L1-6](https://github.com/MatijaMasek/CityBuilder/blob/f32476ba9ead5bbd64b3d20d3a4e0b86300c43bc/Inventory.cs#L1-L6) · [说明或入口 L13-16](https://github.com/MatijaMasek/CityBuilder/blob/f32476ba9ead5bbd64b3d20d3a4e0b86300c43bc/Inventory.cs#L13-L16)　[MIT L1-7](https://github.com/MatijaMasek/CityBuilder/blob/f32476ba9ead5bbd64b3d20d3a4e0b86300c43bc/LICENSE#L1-L7)

**观察**　`BuildBuilding`　小农场用 1 木换 1 粮。小屋用 1 粮和 1 木增 1 工，小市场消耗 1 工和 1 粮增 1 币。

[RayCastController.cs L340-354](https://github.com/MatijaMasek/CityBuilder/blob/f32476ba9ead5bbd64b3d20d3a4e0b86300c43bc/RayCastController.cs#L340-L354) · [RayCastController.cs L370-374](https://github.com/MatijaMasek/CityBuilder/blob/f32476ba9ead5bbd64b3d20d3a4e0b86300c43bc/RayCastController.cs#L370-L374) · [RayCastController.cs L392-396](https://github.com/MatijaMasek/CityBuilder/blob/f32476ba9ead5bbd64b3d20d3a4e0b86300c43bc/RayCastController.cs#L392-L396)

**反证输入**　从 3 木起，用两个小农场、一间小屋、一座小市场逐步记录余量。　**范围**　片段只描述建成后的增减，不证明在任意地形都能放置。

### cancel · ExpressoBits/inventory-system

组件 · Godot · `f716e2c1d762`　[说明或入口 L1-10](https://github.com/ExpressoBits/inventory-system/blob/f716e2c1d762988ca37bdc92a2fdc4df29a7835c/README.md#L1-L10)　[MIT L1-7](https://github.com/ExpressoBits/inventory-system/blob/f716e2c1d762988ca37bdc92a2fdc4df29a7835c/LICENSE#L1-L7)

**观察**　`_on_input_inventory_contents_changed`　在完成才扣料的模式下，输入变化会复核配方，缺料取消排队制作。

[src/craft/craft_station.cpp L232-251](https://github.com/ExpressoBits/inventory-system/blob/f716e2c1d762988ca37bdc92a2fdc4df29a7835c/src/craft/craft_station.cpp#L232-L251)

**反证输入**　在进度未满时挪走配料再补回，比较任务是否仍在队列。　**范围**　只核指定开关打开的分支，不搬运扩展或框架代码。

### weight · peroksai2-arch/Stockpile

组件 · Unreal · `54afae7b62df`　[说明或入口 L1-10](https://github.com/peroksai2-arch/Stockpile/blob/54afae7b62dfd77ad8ed2c02ae65d72cd2502ed5/README.md#L1-L10)　[MIT L1-7](https://github.com/peroksai2-arch/Stockpile/blob/54afae7b62dfd77ad8ed2c02ae65d72cd2502ed5/LICENSE#L1-L7)

**观察**　`WeightAllows`　正重量上限下，根据剩余重量与单位重量算可装的整件数，并受请求量限制。

[Source/Stockpile/Private/StockpileInventoryComponent.cpp L78-87](https://github.com/peroksai2-arch/Stockpile/blob/54afae7b62dfd77ad8ed2c02ae65d72cd2502ed5/Source/Stockpile/Private/StockpileInventoryComponent.cpp#L78-L87) · [Source/Stockpile/Private/StockpileInventoryComponent.cpp L117-135](https://github.com/peroksai2-arch/Stockpile/blob/54afae7b62dfd77ad8ed2c02ae65d72cd2502ed5/Source/Stockpile/Private/StockpileInventoryComponent.cpp#L117-L135)

**反证输入**　余重 5、单件重 2，请求 4 件且格足够，最多装 2 件。把单位重量置零再试。　**范围**　说明指向 UE5，未加载插件、引擎或网络功能。

## 一次性补给

### relay · technicallycarson/cinderline

游戏 · Web · `72dedca906e8`　[说明或入口 L1-10](https://github.com/technicallycarson/cinderline/blob/72dedca906e8c428f9bee9758f3fd4196b8ee1eb/README.md#L1-L10)　[MIT L1-7](https://github.com/technicallycarson/cinderline/blob/72dedca906e8c428f9bee9758f3fd4196b8ee1eb/LICENSE#L1-L7)

**观察**　`POWER_MAX_LINKS_PER_RELAY`　电缆可达距离常量 7.5 格。中继连接上限 5，连边时检查两端度数。

[src/game/power-topology.ts L10-16](https://github.com/technicallycarson/cinderline/blob/72dedca906e8c428f9bee9758f3fd4196b8ee1eb/src/game/power-topology.ts#L10-L16) · [src/game/power-topology.ts L1172-1183](https://github.com/technicallycarson/cinderline/blob/72dedca906e8c428f9bee9758f3fd4196b8ee1eb/src/game/power-topology.ts#L1172-L1183) · [src/game/power-topology.ts L1190-1202](https://github.com/technicallycarson/cinderline/blob/72dedca906e8c428f9bee9758f3fd4196b8ee1eb/src/game/power-topology.ts#L1190-L1202)

**反证输入**　固定两端距离很近，先占满其中一端的 5 个连接，再尝试接第六条。　**范围**　发电覆盖范围与接线距离分开。项目自述使用生成工具。

### merge · Josefinolis/mobile-civ-merging-game

游戏 · Godot · `2fc23785481f`　[说明或入口 L1-10](https://github.com/Josefinolis/mobile-civ-merging-game/blob/2fc23785481f9ccea2f8ef36d9c4231b530855c1/README.md#L1-L10)　[MIT L1-7](https://github.com/Josefinolis/mobile-civ-merging-game/blob/2fc23785481f9ccea2f8ef36d9c4231b530855c1/LICENSE#L1-L7)

**观察**　`can_merge / _perform_merge`　相同正等级且低于上限才能合并。清空来源格，在目标格升级。

[scripts/game_grid.gd L120-153](https://github.com/Josefinolis/mobile-civ-merging-game/blob/2fc23785481f9ccea2f8ef36d9c4231b530855c1/scripts/game_grid.gd#L120-L153) · [scripts/autoload/game_manager.gd L127-138](https://github.com/Josefinolis/mobile-civ-merging-game/blob/2fc23785481f9ccea2f8ef36d9c4231b530855c1/scripts/autoload/game_manager.gd#L127-L138)

**反证输入**　固定普通升级，互换拖动方向，比较空出的格和下一次能操作的对象。　**范围**　不把随机额外升级当作必然结果。

### busy · sromic1990/CityBuilder

原型 · Unity · `6670eac221b1`　[说明或入口 L1-5](https://github.com/sromic1990/CityBuilder/blob/6670eac221b1dcaa9911a88eee147892105d0eab/README.md#L1-L5)　[MIT L1-7](https://github.com/sromic1990/CityBuilder/blob/6670eac221b1dcaa9911a88eee147892105d0eab/LICENSE#L1-L7)

**观察**　`PlaceStructureAt / IsCellTaken`　位置映射至网格，放置先检查目标是否占用。

[Assets/_CityBuilder/_Scripts/BuildingManager.cs L16-35](https://github.com/sromic1990/CityBuilder/blob/6670eac221b1dcaa9911a88eee147892105d0eab/Assets/_CityBuilder/_Scripts/BuildingManager.cs#L16-L35) · [Assets/_CityBuilder/_Scripts/GridStructure.cs L26-49](https://github.com/sromic1990/CityBuilder/blob/6670eac221b1dcaa9911a88eee147892105d0eab/Assets/_CityBuilder/_Scripts/GridStructure.cs#L26-L49)

**反证输入**　落在同一格的两次放置应互斥，移除后重试。　**范围**　编程练习，只核占位，不计美术包与第三方插件。

### bridge · acroca/pwagames

游戏 · Web · `9d23ff4fbf7f`　[说明或入口 L1-10](https://github.com/acroca/pwagames/blob/9d23ff4fbf7fdd8f5748865aff3b30f5f4295254/README.md#L1-L10)　[MIT L1-7](https://github.com/acroca/pwagames/blob/9d23ff4fbf7fdd8f5748865aff3b30f5f4295254/LICENSE#L1-L7)

**观察**　`crosses`　两条桥在内部正交相交就形成排斥，先架一条会约束另一条。

[src/games/bridges/logic.ts L57-69](https://github.com/acroca/pwagames/blob/9d23ff4fbf7fdd8f5748865aff3b30f5f4295254/src/games/bridges/logic.ts#L57-L69) · [src/games/bridges/logic.ts L118-128](https://github.com/acroca/pwagames/blob/9d23ff4fbf7fdd8f5748865aff3b30f5f4295254/src/games/bridges/logic.ts#L118-L128)

**反证输入**　四个端点摆成十字，先连横向再试纵向，再改为共用端点验证边界。　**范围**　只看一个合集中的交叉约束，不把每种谜题分别计数。

### rails · Wsh7Ash/rail-tangle

游戏 · Web · `3ef2df42489b`　[说明或入口 L1-10](https://github.com/Wsh7Ash/rail-tangle/blob/3ef2df42489bfc43e6623569bea252738c56ffc2/README.md#L1-L10)　[MIT L1-7](https://github.com/Wsh7Ash/rail-tangle/blob/3ef2df42489bfc43e6623569bea252738c56ffc2/LICENSE#L1-L7)

**观察**　`followRoute`　逐格追踪轨道，进入端口不匹配或重复经过坐标则拒绝这条路线。

[src/engine.js L65-96](https://github.com/Wsh7Ash/rail-tangle/blob/3ef2df42489bfc43e6623569bea252738c56ffc2/src/engine.js#L65-L96)

**反证输入**　把中段转成背向入口，再恢复并做回环，两种都不能抵达。　**范围**　适合静态轨道核验，有状态的探索不能只按坐标去重。

### signal · The-XSS-Rat/railyard

游戏 · Web · `d336ff2da0b1`　[说明或入口 L1-10](https://github.com/The-XSS-Rat/railyard/blob/d336ff2da0b165619103c7f79824e972a564dc90/README.md#L1-L10)　[MIT L1-7](https://github.com/The-XSS-Rat/railyard/blob/d336ff2da0b165619103c7f79824e972a564dc90/LICENSE#L1-L7)

**观察**　`tick`　待发车辆到指定时刻后移动，目标格红灯会留在原格等待。

[src/core/sim.ts L79-106](https://github.com/The-XSS-Rat/railyard/blob/d336ff2da0b165619103c7f79824e972a564dc90/src/core/sim.ts#L79-L106)

**反证输入**　先关闭一条路两拍再开放，与持续畅通比较同一拍的占格。　**范围**　只取离散等待，非现实交通建议。

### light · mauArtavia/FairyLights

游戏 · C++ · `7fcb7c9a7a2a`　[说明或入口 L1-10](https://github.com/mauArtavia/FairyLights/blob/7fcb7c9a7a2a634dd3c1fc9977acbc2635f55126/README.md#L1-L10)　[MIT L1-7](https://github.com/mauArtavia/FairyLights/blob/7fcb7c9a7a2a634dd3c1fc9977acbc2635f55126/LICENSE#L1-L7)

**观察**　`Lantern.update / recharge`　移动时钟消耗能量，补给按缺口的比例恢复。比例为零或非法值不加能量。

[src/game/Lantern.cpp L157-170](https://github.com/mauArtavia/FairyLights/blob/7fcb7c9a7a2a634dd3c1fc9977acbc2635f55126/src/game/Lantern.cpp#L157-L170) · [src/game/Lantern.cpp L199-223](https://github.com/mauArtavia/FairyLights/blob/7fcb7c9a7a2a634dd3c1fc9977acbc2635f55126/src/game/Lantern.cpp#L199-L223)

**反证输入**　上限 100、初始 40，每次恢复缺口一半，连续两次理论值 70 和 85。　**范围**　只推导舍入前数值，不把缺口比例当固定加法。

### distance · navyoo2006/chestQuest

游戏 · Python · `3e5a74020f66`　[说明或入口 L1-10](https://github.com/navyoo2006/chestQuest/blob/3e5a74020f66ff118d4c592284530357f2f61f7d/README.md#L1-L10)　[MIT L1-7](https://github.com/navyoo2006/chestQuest/blob/3e5a74020f66ff118d4c592284530357f2f61f7d/LICENSE#L1-L7)

**观察**　`lose_energy`　位移按欧氏距离算，消耗为距离乘能量系数。

[chestQuest.pyw L25-36](https://github.com/navyoo2006/chestQuest/blob/3e5a74020f66ff118d4c592284530357f2f61f7d/chestQuest.pyw#L25-L36)

**反证输入**　固定系数 1，走直线位移 3、4 耗 5，拆成横纵两段耗 7。　**范围**　不纳入天气、奖励或地图阻挡。

## 弃牌回流

### bag · vib80/baseball-deck-game

游戏 · Web · `2f8bb9238080`　[说明或入口 L1-10](https://github.com/vib80/baseball-deck-game/blob/2f8bb923808047bf5117c8a7ed3bd4bfe9ec46e8/README.md#L1-L10)　[MIT L1-7](https://github.com/vib80/baseball-deck-game/blob/2f8bb923808047bf5117c8a7ed3bd4bfe9ec46e8/LICENSE#L1-L7)

**观察**　`drawN`　牌袋还有牌就继续拿，空时才把弃牌洗回，双空则提前停止。

[src/engine/rng.ts L21-39](https://github.com/vib80/baseball-deck-game/blob/2f8bb923808047bf5117c8a7ed3bd4bfe9ec46e8/src/engine/rng.ts#L21-L39) · [src/engine/game.ts L52-69](https://github.com/vib80/baseball-deck-game/blob/2f8bb923808047bf5117c8a7ed3bd4bfe9ec46e8/src/engine/game.ts#L52-L69) · [src/engine/game.ts L103-114](https://github.com/vib80/baseball-deck-game/blob/2f8bb923808047bf5117c8a7ed3bd4bfe9ec46e8/src/engine/game.ts#L103-L114)

**反证输入**　袋余 1、弃 2，请求 4 张，核对只得到 3 张且首张是袋中旧牌。　**范围**　仅借资源回流条件，不复用牌面或角色。

### token · laichao2018/HanabiGame

游戏 · Web · `e790d2a5c58c`　[说明或入口 L1-10](https://github.com/laichao2018/HanabiGame/blob/e790d2a5c58ce7cc2076672348b60efd9087b912/README.md#L1-L10)　[MIT L1-7](https://github.com/laichao2018/HanabiGame/blob/e790d2a5c58ce7cc2076672348b60efd9087b912/LICENSE#L1-L7)

**观察**　`state.clues`　问提示花 1，弃牌回 1，提示满 8 时禁止弃牌。

[packages/game-engine/src/index.ts L81-112](https://github.com/laichao2018/HanabiGame/blob/e790d2a5c58ce7cc2076672348b60efd9087b912/packages/game-engine/src/index.ts#L81-L112)

**反证输入**　初始满额先弃与先花 1 次再弃对照，观察后续合法动作变化。　**范围**　与 exclude 是同类桌游的不同代码库，只分别统计仓库，不宣称独立玩法。

## 有限核验

### forced · JamesPortman/beyond-doubt

游戏 · Web · `a670452ac647`　[说明或入口 L1-10](https://github.com/JamesPortman/beyond-doubt/blob/a670452ac647b26a25e765833b65b97f2318c689/README.md#L1-L10)　[MIT L1-7](https://github.com/JamesPortman/beyond-doubt/blob/a670452ac647b26a25e765833b65b97f2318c689/LICENSE#L1-L7)

**观察**　`forcedFrom / filterModels`　按条件保留符合的模型，跨模型交集得到必然成立的格。

[engine/src/core/solver.ts L62-75](https://github.com/JamesPortman/beyond-doubt/blob/a670452ac647b26a25e765833b65b97f2318c689/engine/src/core/solver.ts#L62-L75) · [engine/src/core/solver.ts L95-104](https://github.com/JamesPortman/beyond-doubt/blob/a670452ac647b26a25e765833b65b97f2318c689/engine/src/core/solver.ts#L95-L104) · [NOTICE L1-7](https://github.com/JamesPortman/beyond-doubt/blob/a670452ac647b26a25e765833b65b97f2318c689/NOTICE#L1-L7)

**反证输入**　三种解释中两种都满足的选项仍不应被认作必然。再加入一条能排除反例的证据。　**范围**　NOTICE 明确排除画廊绘画，未使用。零解要另报矛盾。

### unique · NPLMSHJTR/nonogram-lab

工具 · Python · `0a6d5a5a4d0d`　[说明或入口 L1-10](https://github.com/NPLMSHJTR/nonogram-lab/blob/0a6d5a5a4d0dcf04008f8d79428d21ea7442dccf/README.md#L1-L10)　[MIT L1-7](https://github.com/NPLMSHJTR/nonogram-lab/blob/0a6d5a5a4d0dcf04008f8d79428d21ea7442dccf/LICENSE#L1-L7)

**观察**　`unique_puzzle`　求解至多找 2 个解，搜索预算 50000。只收恰好一解并且与预设解一致的题。

[python/src/nonogram/solver.py L8-26](https://github.com/NPLMSHJTR/nonogram-lab/blob/0a6d5a5a4d0dcf04008f8d79428d21ea7442dccf/python/src/nonogram/solver.py#L8-L26)

**反证输入**　隐藏一条条件后重跑唯一性。找到第二解直接拒收，耗尽预算不判唯一。　**范围**　只计生成验证工具，附带网页不另算。

### line · VideoGameOutlaw/tessera

工具 · Web · `3f0e295b2183`　[说明或入口 L1-10](https://github.com/VideoGameOutlaw/tessera/blob/3f0e295b2183c72b79a0f39dac90f4b88812da96/README.md#L1-L10)　[MIT L1-7](https://github.com/VideoGameOutlaw/tessera/blob/3f0e295b2183c72b79a0f39dac90f4b88812da96/LICENSE#L1-L7)

**观察**　`solveLine`　逐格计算填与空是否有可行前缀和后缀支撑。

[src/core/line.ts L19-24](https://github.com/VideoGameOutlaw/tessera/blob/3f0e295b2183c72b79a0f39dac90f4b88812da96/src/core/line.ts#L19-L24) · [src/core/line.ts L149-177](https://github.com/VideoGameOutlaw/tessera/blob/3f0e295b2183c72b79a0f39dac90f4b88812da96/src/core/line.ts#L149-L177)

**反证输入**　长 3 的行要求连续 2 格，中心必填，两端单独都不能确定。　**范围**　一行局部可行不代表全图可解。

### exclude · bstnfrmry/hanabi

游戏 · Web · `9a9ce26ab146`　[说明或入口 L1-10](https://github.com/bstnfrmry/hanabi/blob/9a9ce26ab14680cc48f7a105c32faec0cf002804/README.md#L1-L10)　[MIT L1-7](https://github.com/bstnfrmry/hanabi/blob/9a9ce26ab14680cc48f7a105c32faec0cf002804/licence#L1-L7)

**观察**　`applyHint`　提示既标记符合的牌，也把未命中牌的对应属性排除。

[src/lib/actions.ts L41-79](https://github.com/bstnfrmry/hanabi/blob/9a9ce26ab14680cc48f7a105c32faec0cf002804/src/lib/actions.ts#L41-L79)

**反证输入**　给出同一提示两次，对比剩余属性集合。第二次不能凭空多排除。　**范围**　只看普通分支，不推广到附加顺序规则。

## 延后回本

### market · shkarsmode/infinity-factory

游戏 · Web · `61c3037e25ac`　[说明或入口 L1-10](https://github.com/shkarsmode/infinity-factory/blob/61c3037e25ac29c2647546a1bde428aa7553b231/README.md#L1-L10)　[MIT L1-7](https://github.com/shkarsmode/infinity-factory/blob/61c3037e25ac29c2647546a1bde428aa7553b231/LICENSE#L1-L7)

**观察**　`Market.sell / tick`　售价除以 1 加饱和量与深度的比值，整单按出货前价格，卖后增加饱和，随时间指数衰减。

[src/game/sim/economy.ts L28-48](https://github.com/shkarsmode/infinity-factory/blob/61c3037e25ac29c2647546a1bde428aa7553b231/src/game/sim/economy.ts#L28-L48)

**反证输入**　价格修正固定，饱和从 0 起。一次卖满一份深度与分两次各卖一半比较第二张小票。　**范围**　排除事件与升级干扰。

### level · heinrichAdams/Niu-Petra

游戏 · Godot · `57f47e9b882c`　[说明或入口 L1-4](https://github.com/heinrichAdams/Niu-Petra/blob/57f47e9b882cfda45731e944a11c1e2a81d96dbb/README.md#L1-L4)　[MIT L1-7](https://github.com/heinrichAdams/Niu-Petra/blob/57f47e9b882cfda45731e944a11c1e2a81d96dbb/LICENSE#L1-L7)

**观察**　`add_xp`　升级要求严格超过经验线，初始门槛 18。升级后经验重置为 1，新门槛为等级乘 18。

[Resources/persistent_player_data.gd L3-6](https://github.com/heinrichAdams/Niu-Petra/blob/57f47e9b882cfda45731e944a11c1e2a81d96dbb/Resources/persistent_player_data.gd#L3-L6) · [Resources/persistent_player_data.gd L28-34](https://github.com/heinrichAdams/Niu-Petra/blob/57f47e9b882cfda45731e944a11c1e2a81d96dbb/Resources/persistent_player_data.gd#L28-L34)

**反证输入**　初始经验 1，加 17 仍在原级，再加 1 升级。大额一次与分批输入比较溢出损失。　**范围**　只核经验算术，不推断整局成长速度。

### ice · quangphung218/coffee-shop-tycoon-3d

游戏 · Web · `68b4de44a761`　[说明或入口 L1-10](https://github.com/quangphung218/coffee-shop-tycoon-3d/blob/68b4de44a761a682a6b9dcf5aa9965454b2f4832/README.md#L1-L10)　[MIT L1-7](https://github.com/quangphung218/coffee-shop-tycoon-3d/blob/68b4de44a761a682a6b9dcf5aa9965454b2f4832/LICENSE#L1-L7)

**观察**　`effectiveUnitPrice / servingCost`　制冰升级仅对冰生效，成本降幅上限 90%。合计材料成本后取整。

[src/sim/inventory.ts L19-29](https://github.com/quangphung218/coffee-shop-tycoon-3d/blob/68b4de44a761a682a6b9dcf5aa9965454b2f4832/src/sim/inventory.ts#L19-L29) · [THIRD_PARTY_NOTICES.md L1-6](https://github.com/quangphung218/coffee-shop-tycoon-3d/blob/68b4de44a761a682a6b9dcf5aa9965454b2f4832/THIRD_PARTY_NOTICES.md#L1-L6)

**反证输入**　冰与其他原料原价各 10，升级超过上限时总成本仍为 11。　**范围**　固定当天价格系数为 1。依赖与素材另见项目通知。

### price · artinbahmani/merchant-tycoon

游戏 · Web · `e167c1d680cd`　[说明或入口 L1-10](https://github.com/artinbahmani/merchant-tycoon/blob/e167c1d680cdfef039f481237ec395e3af46013f/README.md#L1-L10)　[MIT L1-7](https://github.com/artinbahmani/merchant-tycoon/blob/e167c1d680cdfef039f481237ec395e3af46013f/LICENSE#L1-L7)

**观察**　`costOfNext / milestoneMultiplier`　下一间成本按倍率的已拥有次数增长。达到每个里程碑时收益倍率再翻倍。

[app.js L86-110](https://github.com/artinbahmani/merchant-tycoon/blob/e167c1d680cdfef039f481237ec395e3af46013f/app.js#L86-L110)

**反证输入**　合成基价 4、倍率 2，连续三次购入需 4、8、16。记录跨档前后净值。　**范围**　示例倍率为自设，不代表默认商店。

### shelf · ChrisAkridge/Supermarket

原型 · Web · `cafe88b0a9b6`　[说明或入口 L1-6](https://github.com/ChrisAkridge/Supermarket/blob/cafe88b0a9b61ba0d49102a2fb77bd18e83b0709/README.md#L1-L6)　[MIT L1-7](https://github.com/ChrisAkridge/Supermarket/blob/cafe88b0a9b61ba0d49102a2fb77bd18e83b0709/LICENSE#L1-L7)

**观察**　`levelUp`　每次升级等级加一，价格乘倍率。对应产出量用等级线性计算。

[src/supermarket/src/Core/Department.js L16-24](https://github.com/ChrisAkridge/Supermarket/blob/cafe88b0a9b61ba0d49102a2fb77bd18e83b0709/src/supermarket/src/Core/Department.js#L16-L24) · [src/supermarket/src/Core/Department.js L30-41](https://github.com/ChrisAkridge/Supermarket/blob/cafe88b0a9b61ba0d49102a2fb77bd18e83b0709/src/supermarket/src/Core/Department.js#L30-L41)

**反证输入**　假设初价 5 倍率 2，三次升级后下次要 40，对照每级固定增量。　**范围**　组件片段，未核完整经济循环。

### refund · traderxael/pueblo-loco

游戏 · Web · `527ed49cfa66`　[说明或入口 L1-10](https://github.com/traderxael/pueblo-loco/blob/527ed49cfa665c65951abf483d7584e275c1f69f/README.md#L1-L10)　[MIT L1-7](https://github.com/traderxael/pueblo-loco/blob/527ed49cfa665c65951abf483d7584e275c1f69f/LICENSE#L1-L7)

**观察**　`sellBuilding`　卖掉建筑返成本一半向下取整，随后移除实体并更新任务。

[core/economy.js L365-374](https://github.com/traderxael/pueblo-loco/blob/527ed49cfa665c65951abf483d7584e275c1f69f/core/economy.js#L365-L374)

**反证输入**　合成成本 15，卖后返 7，再卖同一编号应无效。　**范围**　不据此认定所有建筑都允许购买。
