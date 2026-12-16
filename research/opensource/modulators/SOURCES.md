# 动作选择的 44 组对照

上游源码、许可文件和说明均为公开固定文本。trial 为原创局部推演，各自说明两端的依据。只运行本地抽象探针，不执行上游。许可只按所列文本记述，图片、音频、字体、关卡、品牌、引擎与其他依赖均未取得本批使用权限，不取用。

版本以完整链接和 records.json 内的 40 位提交号为准。上游观察、局部推演与六个互动实验各自有独立条件。行号只定位到证据。文内游戏、工具和演示按公开用途归类，未运行原仓。

### hook · Arduino Fishing Game（收线）

**游戏 · Processing**　Feliperpvieira/Arduino-Fishing-Game @ `37db138bdfbd`

传感器从水中转离水，鱼横坐标在钩左40至右65像素含边界才得分。　`draw`

[sketch_fishingGame/sketch_fishingGame.pde L229-239](https://github.com/Feliperpvieira/Arduino-Fishing-Game/blob/37db138bdfbd31559ea4491c14d2bb5d92ee56f8/sketch_fishingGame/sketch_fishingGame.pde#L229-L239) · [sketch_fishingGame/sketch_fishingGame.pde L86](https://github.com/Feliperpvieira/Arduino-Fishing-Game/blob/37db138bdfbd31559ea4491c14d2bb5d92ee56f8/sketch_fishingGame/sketch_fishingGame.pde#L86)

**独立推演**　鱼在钩右60像素时提起。只改 右侧余量，65 像素 → 计分，55 像素 → 落空。首端据所列代码或配置，次端为本地对照。

**边界**　需外设输入，仅核判定分支，未接硬件。　[项目说明 L4-8](https://github.com/Feliperpvieira/Arduino-Fishing-Game/blob/37db138bdfbd31559ea4491c14d2bb5d92ee56f8/README.md#L4-L8) · [MIT L1-3](https://github.com/Feliperpvieira/Arduino-Fishing-Game/blob/37db138bdfbd31559ea4491c14d2bb5d92ee56f8/LICENSE.md#L1-L3)

### depth · Great Catch（收线）

**游戏 · Web**　tahmidrafi/great-catch @ `3fad6f772ac7`

下放时到达深度上限转回收，回到水面外才结算暂存分。　`MAX_DEPTH`

[src/views/home/index.tsx L782-795](https://github.com/tahmidrafi/great-catch/blob/3fad6f772ac7d0f726712019828b37261ffb8a43/src/views/home/index.tsx#L782-L795) · [src/views/home/index.tsx L112](https://github.com/tahmidrafi/great-catch/blob/3fad6f772ac7d0f726712019828b37261ffb8a43/src/views/home/index.tsx#L112) · [src/views/home/index.tsx L807-826](https://github.com/tahmidrafi/great-catch/blob/3fad6f772ac7d0f726712019828b37261ffb8a43/src/views/home/index.tsx#L807-L826)

**独立推演**　本次更新后深度19500像素，无其他碰撞。只改 自动回收深度，20000 像素 → 继续下放，19000 像素 → 强制回收。首端据所列代码或配置，次端为本地对照。

**边界**　只验证指定条件下的局部结果，未核验完整关卡或其他模式。　[项目说明 L1-5](https://github.com/tahmidrafi/great-catch/blob/3fad6f772ac7d0f726712019828b37261ffb8a43/README.md#L1-L5) · [Apache-2.0 L1-3](https://github.com/tahmidrafi/great-catch/blob/3fad6f772ac7d0f726712019828b37261ffb8a43/LICENSE#L1-L3)

### queue · The Call Floor（服务）

**游戏 · Web**　ryanshatz/the-call-floor @ `0235b5a2b61c`

未接通后采样，小于放弃概率才登记一次放弃，调用声誉调整−0.5。　`shouldAbandon`

[src/models/Dialer.js L42-48](https://github.com/ryanshatz/the-call-floor/blob/0235b5a2b61cd185c68c02f9bca2584a71ec9d28/src/models/Dialer.js#L42-L48) · [data/dialers.json L37-43](https://github.com/ryanshatz/the-call-floor/blob/0235b5a2b61cd185c68c02f9bca2584a71ec9d28/data/dialers.json#L37-L43) · [src/simulation/SimulationEngine.js L131-136](https://github.com/ryanshatz/the-call-floor/blob/0235b5a2b61cd185c68c02f9bca2584a71ec9d28/src/simulation/SimulationEngine.js#L131-L136)

**独立推演**　游戏内 Progressive Dialer 档未接通分支，固定抽样0.035，其余配置不变。只改 abandonmentRate，0.02 比例 → 不扣声誉，0.05 比例 → 触发扣减。首端据所列代码或配置，次端为本地对照。

**边界**　仅考查游戏内随机条件与虚构声誉值，不用于真实通信。　[项目说明 L1-12](https://github.com/ryanshatz/the-call-floor/blob/0235b5a2b61cd185c68c02f9bca2584a71ec9d28/README.md#L1-L12) · [MIT L1-3](https://github.com/ryanshatz/the-call-floor/blob/0235b5a2b61cd185c68c02f9bca2584a71ec9d28/LICENSE#L1-L3)

### patience · Simbucks（服务）

**游戏 · Web**　NikolayS/simbucks @ `8d962e585cfb`

入场和排队等状态按缩放时间累加，等待值严格超过168减48倍难度才离开。　`QUEUE_PATIENCE`

[src/game/customers.js L548-553](https://github.com/NikolayS/simbucks/blob/8d962e585cfbf1cdeb731bc8b676c46e6fd8015f/src/game/customers.js#L548-L553) · [src/game/customers.js L58](https://github.com/NikolayS/simbucks/blob/8d962e585cfbf1cdeb731bc8b676c46e6fd8015f/src/game/customers.js#L58) · [src/game/customers.js L537-545](https://github.com/NikolayS/simbucks/blob/8d962e585cfbf1cdeb731bc8b676c46e6fd8015f/src/game/customers.js#L537-L545)

**独立推演**　仅比较排队分支，累计144等效秒，其他状态不变。只改 难度，0.5 比例 → 还能接单，0.75 比例 → 排队离开。沿用上游判定，两端为本地给定状态或设定。

**边界**　只验证指定条件下的局部结果，未核验完整关卡或其他模式。　[项目说明 L1-6](https://github.com/NikolayS/simbucks/blob/8d962e585cfbf1cdeb731bc8b676c46e6fd8015f/README.md#L1-L6) · [Apache-2.0 L1-3](https://github.com/NikolayS/simbucks/blob/8d962e585cfbf1cdeb731bc8b676c46e6fd8015f/LICENSE#L1-L3)

### growth · Sprite Garden（农时）

**游戏 · Web**　kherrick/sprite-garden @ `76741a5269ec`

每次更新剩余计时扣1/60，归零或为负则为已有作物标上成熟。　`updateCrops`

[src/update/crops.mjs L94-102](https://github.com/kherrick/sprite-garden/blob/76741a5269ecd62158a315762719cca16fd7a123/src/update/crops.mjs#L94-L102) · [src/update/crops.mjs L32-42](https://github.com/kherrick/sprite-garden/blob/76741a5269ecd62158a315762719cca16fd7a123/src/update/crops.mjs#L32-L42)

**独立推演**　结构仍在，剩余生长时间0.015秒，恰好再更新一次。只改 更新扣时，0.016666666666666666 秒 → 成熟，0.01 秒 → 尚未成熟。首端据所列代码或配置，次端为本地对照。

**边界**　用每次更新量推算，未测实际渲染帧率。　[项目说明 L1-5](https://github.com/kherrick/sprite-garden/blob/76741a5269ecd62158a315762719cca16fd7a123/README.md#L1-L5) · [AGPL-3.0 正文 L1-3](https://github.com/kherrick/sprite-garden/blob/76741a5269ecd62158a315762719cca16fd7a123/LICENSE#L1-L3)

### recipe · Cozy Kitchen（服务）

**游戏 · Web**　JDevQ1/CozyKitchen.github.io @ `20113286ec52`

食材等长后排序逐项比对。正确加分，错误掉一颗心。　`arraysMatch`

[script.js L164-172](https://github.com/JDevQ1/CozyKitchen.github.io/blob/20113286ec528c1faa4b8ef76885ee99a38f36c0/script.js#L164-L172) · [script.js L21](https://github.com/JDevQ1/CozyKitchen.github.io/blob/20113286ec528c1faa4b8ef76885ee99a38f36c0/script.js#L21) · [script.js L184-199](https://github.com/JDevQ1/CozyKitchen.github.io/blob/20113286ec528c1faa4b8ef76885ee99a38f36c0/script.js#L184-L199)

**独立推演**　已经按反序加入恰好三项汤料并烹制。只改 忽略顺序，1 开关 → 配方成立，0 开关 → 配方错误。首端把原有机制记作开关1，次端是假设关闭。

**边界**　只验证指定条件下的局部结果，未核验完整关卡或其他模式。　[项目说明 L1-5](https://github.com/JDevQ1/CozyKitchen.github.io/blob/20113286ec528c1faa4b8ef76885ee99a38f36c0/README.md#L1-L5) · [GPL-3.0 正文 L1-3](https://github.com/JDevQ1/CozyKitchen.github.io/blob/20113286ec528c1faa4b8ef76885ee99a38f36c0/LICENSE#L1-L3)

### cup · Alien Chef（服务）

**游戏 · C++**　mikegiannako/taste-from-another-place @ `b1f262c951ce`

一轮130个颗粒，最终得分看接住的比例，低于一半显示失败。　`final_score`

[src/drink_minigame.cpp L351-358](https://github.com/mikegiannako/taste-from-another-place/blob/b1f262c951ce57a5af252b059557c0db0a6ef839/src/drink_minigame.cpp#L351-L358) · [src/drink_minigame.cpp L13-14](https://github.com/mikegiannako/taste-from-another-place/blob/b1f262c951ce57a5af252b059557c0db0a6ef839/src/drink_minigame.cpp#L13-L14) · [src/drink_minigame.cpp L394-397](https://github.com/mikegiannako/taste-from-another-place/blob/b1f262c951ce57a5af252b059557c0db0a6ef839/src/drink_minigame.cpp#L394-L397)

**独立推演**　本轮接住64粒，其余未接，比较结果页。只改 成功门槛，0.5 比例 → 未达标，0.48 比例 → 达标。首端据所列代码或配置，次端为本地对照。

**边界**　只看接住比例与结果页，不把失败标签当完整关卡结果。　[项目说明 L8-13](https://github.com/mikegiannako/taste-from-another-place/blob/b1f262c951ce57a5af252b059557c0db0a6ef839/README.md#L8-L13) · [MIT L1-3](https://github.com/mikegiannako/taste-from-another-place/blob/b1f262c951ce57a5af252b059557c0db0a6ef839/LICENSE#L1-L3)

### reserve · Restaurant Game（服务）

**游戏 · Web**　enesbabekoglu/Restaurant-Game-Canvas-JS @ `e2c04649cccc`

市场比较现金扣除冻结部分后的可用量，足额时进货一份并扣款。　`satinAl`

[game-engine.js L26-35](https://github.com/enesbabekoglu/Restaurant-Game-Canvas-JS/blob/e2c04649ccccd7952d12622dc0248bedb418e634/game-engine.js#L26-L35) · [global-veriables.js L121-126](https://github.com/enesbabekoglu/Restaurant-Game-Canvas-JS/blob/e2c04649ccccd7952d12622dc0248bedb418e634/global-veriables.js#L121-L126)

**独立推演**　游戏资金15，冻结3，买一份菜。只改 domates 单价，12 游戏币 → 买入，13 游戏币 → 资金不足。首端据所列代码或配置，次端为本地对照。

**边界**　只验证指定条件下的局部结果，未核验完整关卡或其他模式。　[项目说明 L1-7](https://github.com/enesbabekoglu/Restaurant-Game-Canvas-JS/blob/e2c04649ccccd7952d12622dc0248bedb418e634/README.md#L1-L7) · [MIT L1-3](https://github.com/enesbabekoglu/Restaurant-Game-Canvas-JS/blob/e2c04649ccccd7952d12622dc0248bedb418e634/LICENSE.txt#L1-L3)

### herb · Sunsprout（农时）

**游戏 · Web**　Sanjays2402/sunsprout @ `1b91624cda90`

草本饮品一次消耗2份草本。整单足量才消耗并增加一份成品。　`canCook / cook`

[src/game/cooking.ts L258-265](https://github.com/Sanjays2402/sunsprout/blob/1b91624cda908c5ceed5f59cdf6b20064fb9b064/src/game/cooking.ts#L258-L265) · [src/game/cooking.ts L277-286](https://github.com/Sanjays2402/sunsprout/blob/1b91624cda908c5ceed5f59cdf6b20064fb9b064/src/game/cooking.ts#L277-L286) · [src/game/cooking.ts L162-167](https://github.com/Sanjays2402/sunsprout/blob/1b91624cda908c5ceed5f59cdf6b20064fb9b064/src/game/cooking.ts#L162-L167)

**独立推演**　背包只有1份草本，按一次制作。只改 草本需求，2 份 → 保留原料，1 份 → 完成饮品。首端据所列代码或配置，次端为本地对照。

**边界**　仅核游戏配方，不延伸至品牌或第三方服务。　[项目说明 L1-14](https://github.com/Sanjays2402/sunsprout/blob/1b91624cda908c5ceed5f59cdf6b20064fb9b064/README.md#L1-L14) · [项目说明 L68-72](https://github.com/Sanjays2402/sunsprout/blob/1b91624cda908c5ceed5f59cdf6b20064fb9b064/README.md#L68-L72) · [MIT L1-3](https://github.com/Sanjays2402/sunsprout/blob/1b91624cda908c5ceed5f59cdf6b20064fb9b064/LICENSE#L1-L3)

### fuel · Tramp Freighter Blues（路线）

**游戏 · Web**　Ovid/tramp-freighter @ `cc7e63237f0e`

基础耗油是每次固定10单位再加每光年2单位，不含引擎修正。　`calculateFuelCost`

[src/game/game-navigation.js L57-69](https://github.com/Ovid/tramp-freighter/blob/cc7e63237f0efaf99917c7ec312aea95888b78e2/src/game/game-navigation.js#L57-L69) · [src/game/constants.js L131-132](https://github.com/Ovid/tramp-freighter/blob/cc7e63237f0efaf99917c7ec312aea95888b78e2/src/game/constants.js#L131-L132)

**独立推演**　总路程同为4光年。拆两段多收8点当地奖励，油按1点计，奖励为自设。只改 单段固定耗油，10 单位 → 直达净值更高，5 单位 → 分段净值更高。首端据所列代码或配置，次端为本地对照。

**边界**　收益是本地假设，未计引擎状态修正。　[项目说明 L1-8](https://github.com/Ovid/tramp-freighter/blob/cc7e63237f0efaf99917c7ec312aea95888b78e2/README.md#L1-L8) · [项目说明 L70-72](https://github.com/Ovid/tramp-freighter/blob/cc7e63237f0efaf99917c7ec312aea95888b78e2/README.md#L70-L72) · [MIT L1-3](https://github.com/Ovid/tramp-freighter/blob/cc7e63237f0efaf99917c7ec312aea95888b78e2/LICENSE.md#L1-L3)

### engine · Deep Space Trader（路线）

**游戏 · Python**　eriknyquist/deep_space_trader @ `3deea5ae47e4`

每光年5乘引擎系数的等级次方，取整后至少10。　`travel_cost_to`

[deep_space_trader/game_state.py L345-353](https://github.com/eriknyquist/deep_space_trader/blob/3deea5ae47e4154ffa44e1079ad4b9b280240602/deep_space_trader/game_state.py#L345-L353) · [deep_space_trader/constants.py L85-91](https://github.com/eriknyquist/deep_space_trader/blob/3deea5ae47e4154ffa44e1079ad4b9b280240602/deep_space_trader/constants.py#L85-L91)

**独立推演**　等级1，航行8光年，预算35单位，不含其他花费。只改 ENGINE_TRAVEL_COST_FACTOR，0.75 倍率 → 费用30可承担，1 倍率 → 费用40超支。首端据所列代码或配置，次端为本地对照。

**边界**　成本是游戏单位，未验证实际交易总收益。　[项目说明 L8-14](https://github.com/eriknyquist/deep_space_trader/blob/3deea5ae47e4154ffa44e1079ad4b9b280240602/README.rst#L8-L14) · [MIT L1-7](https://github.com/eriknyquist/deep_space_trader/blob/3deea5ae47e4154ffa44e1079ad4b9b280240602/LICENSE#L1-L7)

### line · Calm Sea Fishing（收线）

**游戏 · Unity**　masafykun/sea-fishing @ `e8f4e1ed5966`

张力规范到0至1，达到0.97立即逃走。安全带外收线仍推进，但只有带内的四分之一。　`UpdateFight`

[src/Scripts/FishingGameManager.cs L419-440](https://github.com/masafykun/sea-fishing/blob/e8f4e1ed5966d2c5ea6b771135dd03aa7f428baf/src/Scripts/FishingGameManager.cs#L419-L440) · [src/Scripts/FishingGameManager.cs L455-468](https://github.com/masafykun/sea-fishing/blob/e8f4e1ed5966d2c5ea6b771135dd03aa7f428baf/src/Scripts/FishingGameManager.cs#L455-L468)

**独立推演**　同次收线更新后张力0.965，未触发其他失败。只改 断线阈值，0.97 比例 → 可继续，0.96 比例 → 断线。首端据所列代码或配置，次端为本地对照。

**边界**　Unity WebGL。说明列出字体 OFL，作者说明使用生成工具。　[项目说明 L1-5](https://github.com/masafykun/sea-fishing/blob/e8f4e1ed5966d2c5ea6b771135dd03aa7f428baf/README.md#L1-L5) · [项目说明 L36-40](https://github.com/masafykun/sea-fishing/blob/e8f4e1ed5966d2c5ea6b771135dd03aa7f428baf/README.md#L36-L40) · [MIT L1-3](https://github.com/masafykun/sea-fishing/blob/e8f4e1ed5966d2c5ea6b771135dd03aa7f428baf/LICENSE#L1-L3)

### surge · Lantern Hollow（收线）

**游戏 · Godot**　ItsJazii/lantern-hallow @ `76fc240b4c8e`

鱼发力时按住每秒只涨0.1进度，张力每秒加1.4。达到1退0.12进度并卸力到0.35。　`_update_reel`

[game/scripts/fishing/fishing_controller.gd L319-335](https://github.com/ItsJazii/lantern-hallow/blob/76fc240b4c8eb04112ea153785b40254ff185c45/game/scripts/fishing/fishing_controller.gd#L319-L335) · [game/scripts/fishing/fishing_controller.gd L18-20](https://github.com/ItsJazii/lantern-hallow/blob/76fc240b4c8eb04112ea153785b40254ff185c45/game/scripts/fishing/fishing_controller.gd#L18-L20)

**独立推演**　持续发力中按住0.1秒，初始张力0.88和进度0.5。只改 发力张力速率，1.4 每秒 → 卸力倒退，1 每秒 → 进度微增。首端据所列代码或配置，次端为本地对照。

**边界**　只看脚本逻辑。三维资源及生成素材权利未核。　[项目说明 L1-6](https://github.com/ItsJazii/lantern-hallow/blob/76fc240b4c8eb04112ea153785b40254ff185c45/README.md#L1-L6) · [项目说明 L87-94](https://github.com/ItsJazii/lantern-hallow/blob/76fc240b4c8eb04112ea153785b40254ff185c45/README.md#L87-L94) · [MIT L1-3](https://github.com/ItsJazii/lantern-hallow/blob/76fc240b4c8eb04112ea153785b40254ff185c45/LICENSE#L1-L3)

### day · Harvest Manor（农时）

**游戏 · Godot**　xzw1476738458/harvest-manor @ `d781c8054a44`

有作物且当日浇水才增加一天。日切清空浇水标志，累计天数达到品种要求才可收。　`AdvanceDay`

[game/scripts/core/Farming/CropGrowthService.cs L14-33](https://github.com/xzw1476738458/harvest-manor/blob/d781c8054a44418e3ff42efe1f1b8d5ccf78a1d4/game/scripts/core/Farming/CropGrowthService.cs#L14-L33)

**独立推演**　同一片田已经生长2天再浇一次，合成品种门槛取3和4。只改 TotalGrowthDays，3 天 → 次日可收，4 天 → 还差一天。沿用上游判定，两端为本地给定状态或设定。

**边界**　改变成熟日数是合成品种设定，不宣称默认3日。　[项目说明 L1-13](https://github.com/xzw1476738458/harvest-manor/blob/d781c8054a44418e3ff42efe1f1b8d5ccf78a1d4/README.en.md#L1-L13) · [项目说明 L131-133](https://github.com/xzw1476738458/harvest-manor/blob/d781c8054a44418e3ff42efe1f1b8d5ccf78a1d4/README.en.md#L131-L133) · [MIT L1-3](https://github.com/xzw1476738458/harvest-manor/blob/d781c8054a44418e3ff42efe1f1b8d5ccf78a1d4/LICENSE#L1-L3)

### water · Math Farmer（农时）

**游戏 · Unity**　Suryansh1483/Math-Farmer @ `7349a5889341`

脚本生长时间默认30秒，浇水状态下按时间积累进度，完成才改成熟状态。　`GrowCrop`

[Assets/Scripts/CropController.cs L151-176](https://github.com/Suryansh1483/Math-Farmer/blob/7349a58893416bc5657fe695508ebf418b3d61bf/Assets/Scripts/CropController.cs#L151-L176) · [Assets/Scripts/CropController.cs L19](https://github.com/Suryansh1483/Math-Farmer/blob/7349a58893416bc5657fe695508ebf418b3d61bf/Assets/Scripts/CropController.cs#L19)

**独立推演**　从零浇水且不打断，观察31秒后的状态。场景覆盖值未核。只改 growthTime，30 秒 → 成熟，35 秒 → 仍在生长。首端据所列代码或配置，次端为本地对照。

**边界**　默认脚本值，场景可能覆盖。商店素材不取用。　[项目说明 L19-25](https://github.com/Suryansh1483/Math-Farmer/blob/7349a58893416bc5657fe695508ebf418b3d61bf/README.md#L19-L25) · [项目说明 L825](https://github.com/Suryansh1483/Math-Farmer/blob/7349a58893416bc5657fe695508ebf418b3d61bf/README.md#L825) · [MIT L1-3](https://github.com/Suryansh1483/Math-Farmer/blob/7349a58893416bc5657fe695508ebf418b3d61bf/LICENSE#L1-L3)

### reroll · Dicey Desk Duels（回合）

**游戏 · Web**　ahcomputing/dicey-desk-duels-pwa @ `20cf6d75c258`

每回合基础可重掷3次，额外来源、上限和已消费量另计。　`rerollDie`

[content.js L9-14](https://github.com/ahcomputing/dicey-desk-duels-pwa/blob/20cf6d75c258947b8af5dfc05118e3d5a60a27c5/content.js#L9-L14) · [engine.js L517-539](https://github.com/ahcomputing/dicey-desk-duels-pwa/blob/20cf6d75c258947b8af5dfc05118e3d5a60a27c5/engine.js#L517-L539) · [engine.js L228-233](https://github.com/ahcomputing/dicey-desk-duels-pwa/blob/20cf6d75c258947b8af5dfc05118e3d5a60a27c5/engine.js#L228-L233)

**独立推演**　无升级、结转、税及额外付费通道，连续请求第3次。只改 baseRerolls，3 次 → 允许重掷，2 次 → 拒绝。首端据所列代码或配置，次端为本地对照。

**边界**　只验证指定条件下的局部结果，未核验完整关卡或其他模式。　[项目说明 L1-7](https://github.com/ahcomputing/dicey-desk-duels-pwa/blob/20cf6d75c258947b8af5dfc05118e3d5a60a27c5/README.md#L1-L7) · [MIT L1-3](https://github.com/ahcomputing/dicey-desk-duels-pwa/blob/20cf6d75c258947b8af5dfc05118e3d5a60a27c5/LICENSE#L1-L3)

### vacancy · Solitaire（回合）

**游戏 · Web**　jhatzimalis/solitaire @ `a737d5a60d79`

空列接收的序列首张需为13，移出后可翻开原列新顶牌。　`isValidTarget`

[index.html L452-488](https://github.com/jhatzimalis/solitaire/blob/a737d5a60d79d0e5a24f320354709ae35dc4ec7d/index.html#L452-L488)

**独立推演**　一张明置12压住暗牌，把它移到空列。只改 空列允许值，13 牌面 → 不能移动，12 牌面 → 可移并翻牌。首端据所列代码或配置，次端为本地对照。

**边界**　只验证指定条件下的局部结果，未核验完整关卡或其他模式。　[项目说明 L1-7](https://github.com/jhatzimalis/solitaire/blob/a737d5a60d79d0e5a24f320354709ae35dc4ec7d/README.md#L1-L7) · [MIT L1-3](https://github.com/jhatzimalis/solitaire/blob/a737d5a60d79d0e5a24f320354709ae35dc4ec7d/LICENSE#L1-L3)

### area · Daybook（回合）

**游戏 · Web**　gandazgul/daybook @ `2ba394374bc6`

横向区域要求宽大于高，只有一个提示且面积与提示一致，重叠先拒绝。　`shikakuRectangleError`

[src/shikaku.ts L15-44](https://github.com/gandazgul/daybook/blob/2ba394374bc6545720dfc0098eb59eff8121aaec/src/shikaku.ts#L15-L44) · [src/main.ts L2613-2631](https://github.com/gandazgul/daybook/blob/2ba394374bc6545720dfc0098eb59eff8121aaec/src/main.ts#L2613-L2631)

**独立推演**　空盘框3乘2格，只含该横向提示。只改 要求面积，6 格 → 落子，5 格 → 拒绝。沿用上游判定，两端为本地给定状态或设定。

**边界**　合集只计一次，仅核其中一种玩法。　[项目说明 L1-7](https://github.com/gandazgul/daybook/blob/2ba394374bc6545720dfc0098eb59eff8121aaec/README.md#L1-L7) · [MIT L1-3](https://github.com/gandazgul/daybook/blob/2ba394374bc6545720dfc0098eb59eff8121aaec/LICENSE#L1-L3)

### turn · Penguin's Platforming Christmas Adventure（移动）

**游戏 · Godot**　wojciech-graj/penguin-platformer @ `22881da13275`

输入和原朝向夹角过大时刹车，地面加速32、减速40单位每秒平方。　`SHARP_TURN_THRESHOLD`

[src/scripts/player.gd L73-109](https://github.com/wojciech-graj/penguin-platformer/blob/22881da132754031f9211c4e4520e20cd0239cef/src/scripts/player.gd#L73-L109) · [src/scripts/player.gd L12-20](https://github.com/wojciech-graj/penguin-platformer/blob/22881da132754031f9211c4e4520e20cd0239cef/src/scripts/player.gd#L12-L20)

**独立推演**　地面横速10，方向与当前速度夹角135度，输入1/60秒，只看横速分支。只改 急转阈值，2.27 弧度 → 减至约9.33，2.4 弧度 → 升至约10.53。首端据所列代码或配置，次端为本地对照。

**边界**　只验证指定条件下的局部结果，未核验完整关卡或其他模式。　[项目说明 L1-7](https://github.com/wojciech-graj/penguin-platformer/blob/22881da132754031f9211c4e4520e20cd0239cef/README.md#L1-L7) · [MIT L1-3](https://github.com/wojciech-graj/penguin-platformer/blob/22881da132754031f9211c4e4520e20cd0239cef/LICENSE.txt#L1-L3)

### reach · Leaps and Bounds（移动）

**游戏 · Godot**　winston-yallow/leaps_and_bounds @ `c9aa4f66f657`

等待时沿视线检索非当前锚点，命中后才允许跳向落点。　`start_jump`

[game/player/Player.gd L77-95](https://github.com/winston-yallow/leaps_and_bounds/blob/c9aa4f66f6570f1a86091918127b1ab173c5f7da/game/player/Player.gd#L77-L95) · [game/player/Player.gd L8-11](https://github.com/winston-yallow/leaps_and_bounds/blob/c9aa4f66f6570f1a86091918127b1ab173c5f7da/game/player/Player.gd#L8-L11) · [game/player/Player.gd L54-60](https://github.com/winston-yallow/leaps_and_bounds/blob/c9aa4f66f6570f1a86091918127b1ab173c5f7da/game/player/Player.gd#L54-L60) · [game/player/Player.gd L97-138](https://github.com/winston-yallow/leaps_and_bounds/blob/c9aa4f66f6570f1a86091918127b1ab173c5f7da/game/player/Player.gd#L97-L138)

**独立推演**　无特殊道具，首个可落表面距射线起点95单位。只改 ray_length，100 世界单位 → 锁定，90 世界单位 → 够不到。首端据所列代码或配置，次端为本地对照。

**边界**　只验证指定条件下的局部结果，未核验完整关卡或其他模式。　[项目说明 L3-15](https://github.com/winston-yallow/leaps_and_bounds/blob/c9aa4f66f6570f1a86091918127b1ab173c5f7da/README.md#L3-L15) · [MIT L1-3](https://github.com/winston-yallow/leaps_and_bounds/blob/c9aa4f66f6570f1a86091918127b1ab173c5f7da/LICENSE#L1-L3)

### buffer · Marble Runner（移动）

**游戏 · Godot**　kaushalmeena/marble-runner @ `c4890ca468a5`

按住会刷新起跳缓冲，接地判断后扣去物理步，正余额才可触发地跳。　`jump_buffer_time`

[player/marble.gd L233-252](https://github.com/kaushalmeena/marble-runner/blob/c4890ca468a54600db135659f82bf480de16cc5b/player/marble.gd#L233-L252) · [player/marble.gd L66-70](https://github.com/kaushalmeena/marble-runner/blob/c4890ca468a54600db135659f82bf480de16cc5b/player/marble.gd#L66-L70) · [player/marble.gd L193-228](https://github.com/kaushalmeena/marble-runner/blob/c4890ca468a54600db135659f82bf480de16cc5b/player/marble.gd#L193-L228) · [player/marble.gd L370-374](https://github.com/kaushalmeena/marble-runner/blob/c4890ca468a54600db135659f82bf480de16cc5b/player/marble.gd#L370-L374)

**独立推演**　轻点一帧后松开，第7次扣时落地，无水和空跳，步长1/60秒。只改 跳跃缓冲，0.14 秒 → 落地起跳，0.1 秒 → 错失。首端据所列代码或配置，次端为本地对照。

**边界**　字体另按 OFL，参数只用于单次轻按。　[项目说明 L5-11](https://github.com/kaushalmeena/marble-runner/blob/c4890ca468a54600db135659f82bf480de16cc5b/README.md#L5-L11) · [项目说明 L180-181](https://github.com/kaushalmeena/marble-runner/blob/c4890ca468a54600db135659f82bf480de16cc5b/README.md#L180-L181) · [项目说明 L199-202](https://github.com/kaushalmeena/marble-runner/blob/c4890ca468a54600db135659f82bf480de16cc5b/README.md#L199-L202) · [MIT L1-3](https://github.com/kaushalmeena/marble-runner/blob/c4890ca468a54600db135659f82bf480de16cc5b/LICENSE#L1-L3)

### slip · Ski Sprint（移动）

**游戏 · Unity**　Tanteturner/Ski-Sprint @ `a48774543c21`

本帧移动用上帧算出的横速，越界会先扣速，未越界才更新转速。　`steeringSpeed`

[Assets/Scripts/Player/PlayerController.cs L21-46](https://github.com/Tanteturner/Ski-Sprint/blob/a48774543c21afcb796fdfb4c5cdf6ac4cd5a11a/Assets/Scripts/Player/PlayerController.cs#L21-L46) · [Assets/Scenes/Game.unity L14059-14066](https://github.com/Tanteturner/Ski-Sprint/blob/a48774543c21afcb796fdfb4c5cdf6ac4cd5a11a/Assets/Scenes/Game.unity#L14059-L14066)

**独立推演**　前一帧未越界且结算横速时已达速度上限6。本帧距边界0.09，满右输入1/60秒。只改 steeringSpeed，3 单位每秒 → 横移0.1触发越界，2 单位每秒 → 横移约0.083未越界。首端据所列代码或配置，次端为本地对照。

**边界**　场景配置优先。美术与声音单列，未提取。　[项目说明 L3-15](https://github.com/Tanteturner/Ski-Sprint/blob/a48774543c21afcb796fdfb4c5cdf6ac4cd5a11a/README.md#L3-L15) · [MIT L1-3](https://github.com/Tanteturner/Ski-Sprint/blob/a48774543c21afcb796fdfb4c5cdf6ac4cd5a11a/LICENSE#L1-L3)

### ski · Ski or Perish!（移动）

**游戏 · Godot**　SleepingColossus/ski-or-perish-godot @ `d0fe475cd3de`

一次成功转向后要等地面计时器恢复，空中有另一计时器。　`TurnTimerGround`

[Src/Player/Player.gd L92-113](https://github.com/SleepingColossus/ski-or-perish-godot/blob/d0fe475cd3deee007e2b0dda08ebf9e04c4b06fa/Src/Player/Player.gd#L92-L113) · [Src/Player/Player.gd L15-34](https://github.com/SleepingColossus/ski-or-perish-godot/blob/d0fe475cd3deee007e2b0dda08ebf9e04c4b06fa/Src/Player/Player.gd#L15-L34) · [Src/Player/Player.gd L74-79](https://github.com/SleepingColossus/ski-or-perish-godot/blob/d0fe475cd3deee007e2b0dda08ebf9e04c4b06fa/Src/Player/Player.gd#L74-L79) · [Src/Player/Player.gd L225-230](https://github.com/SleepingColossus/ski-or-perish-godot/blob/d0fe475cd3deee007e2b0dda08ebf9e04c4b06fa/Src/Player/Player.gd#L225-L230) · [Src/Player/Player.tscn L373-380](https://github.com/SleepingColossus/ski-or-perish-godot/blob/d0fe475cd3deee007e2b0dda08ebf9e04c4b06fa/Src/Player/Player.tscn#L373-L380) · [Src/Player/Player.tscn L436-437](https://github.com/SleepingColossus/ski-or-perish-godot/blob/d0fe475cd3deee007e2b0dda08ebf9e04c4b06fa/Src/Player/Player.tscn#L436-L437)

**独立推演**　持续地面运动且未到方向极限，两次右按相隔80毫秒，计时回调正常。只改 地面转向锁，0.1 秒 → 第二次被挡，0.05 秒 → 再次转向。首端据所列代码或配置，次端为本地对照。

**边界**　与 MonoGame 同作合并，未计另一仓。　[项目说明 L1-18](https://github.com/SleepingColossus/ski-or-perish-godot/blob/d0fe475cd3deee007e2b0dda08ebf9e04c4b06fa/README.md#L1-L18) · [BSD-3-Clause L1-3](https://github.com/SleepingColossus/ski-or-perish-godot/blob/d0fe475cd3deee007e2b0dda08ebf9e04c4b06fa/LICENSE#L1-L3)

### grace · Pixel Heart（移动）

**游戏 · Godot**　chuckabox/Pixel-Heart @ `f7e3ddbcc14a`

离台宽限期可用地跳，超过才会花空跳。资源设置地跳竖直速度−250像素每秒。　`CoyoteJumpTimer`

[player.gd L54-69](https://github.com/chuckabox/Pixel-Heart/blob/f7e3ddbcc14a6483305a5c52e4ed2692dceb2dca/player.gd#L54-L69) · [player.gd L25-36](https://github.com/chuckabox/Pixel-Heart/blob/f7e3ddbcc14a6483305a5c52e4ed2692dceb2dca/player.gd#L25-L36) · [player.tscn L94](https://github.com/chuckabox/Pixel-Heart/blob/f7e3ddbcc14a6483305a5c52e4ed2692dceb2dca/player.tscn#L94) · [player.tscn L106-112](https://github.com/chuckabox/Pixel-Heart/blob/f7e3ddbcc14a6483305a5c52e4ed2692dceb2dca/player.tscn#L106-L112) · [DefaultMovementData.tres L7-11](https://github.com/chuckabox/Pixel-Heart/blob/f7e3ddbcc14a6483305a5c52e4ed2692dceb2dca/DefaultMovementData.tres#L7-L11)

**独立推演**　无墙无落地，离台80毫秒按跳，松开再隔约200毫秒按跳。只改 离台宽限，0.1 秒 → 第二次仍可空跳，0.05 秒 → 第二次无空跳。首端据所列代码或配置，次端为本地对照。

**边界**　只验证无墙、两次离散输入。　[项目说明 L5-16](https://github.com/chuckabox/Pixel-Heart/blob/f7e3ddbcc14a6483305a5c52e4ed2692dceb2dca/README.md#L5-L16) · [项目说明 L50](https://github.com/chuckabox/Pixel-Heart/blob/f7e3ddbcc14a6483305a5c52e4ed2692dceb2dca/README.md#L50) · [MIT L1-3](https://github.com/chuckabox/Pixel-Heart/blob/f7e3ddbcc14a6483305a5c52e4ed2692dceb2dca/LICENSE#L1-L3)

### wall · Space Wanderer（移动）

**游戏 · Unity**　Zenosaura/Space-Wanderer @ `401235348bbb`

离墙后剩余时间为正且松开跳键才蹬墙。预制体力度覆盖脚本默认。　`wallJumpTime`

[Assets/Scripts/MovementPlayer.cs L101-114](https://github.com/Zenosaura/Space-Wanderer/blob/401235348bbbd27af1563ab66620cf24c046dd23/Assets/Scripts/MovementPlayer.cs#L101-L114) · [Assets/Scripts/MovementPlayer.cs L41-49](https://github.com/Zenosaura/Space-Wanderer/blob/401235348bbbd27af1563ab66620cf24c046dd23/Assets/Scripts/MovementPlayer.cs#L41-L49) · [Assets/Scripts/MovementPlayer.cs L56-71](https://github.com/Zenosaura/Space-Wanderer/blob/401235348bbbd27af1563ab66620cf24c046dd23/Assets/Scripts/MovementPlayer.cs#L56-L71) · [Assets/Scripts/MovementPlayer.cs L182-209](https://github.com/Zenosaura/Space-Wanderer/blob/401235348bbbd27af1563ab66620cf24c046dd23/Assets/Scripts/MovementPlayer.cs#L182-L209) · [Assets/Prefabs/Player.prefab L178-201](https://github.com/Zenosaura/Space-Wanderer/blob/401235348bbbd27af1563ab66620cf24c046dd23/Assets/Prefabs/Player.prefab#L178-L201)

**独立推演**　空中离墙后已扣0.30秒，处于下落，无再次接触，此时松键。只改 墙跳时限，0.5 秒 → 可蹬墙，0.2 秒 → 错失。首端据所列代码或配置，次端为本地对照。

**边界**　蹬墙时限还影响后续取消锁，本例只核触发瞬间。商店素材另审。　[项目说明 L1-17](https://github.com/Zenosaura/Space-Wanderer/blob/401235348bbbd27af1563ab66620cf24c046dd23/README.md#L1-L17) · [项目说明 L64-72](https://github.com/Zenosaura/Space-Wanderer/blob/401235348bbbd27af1563ab66620cf24c046dd23/README.md#L64-L72) · [MIT L1-3](https://github.com/Zenosaura/Space-Wanderer/blob/401235348bbbd27af1563ab66620cf24c046dd23/LICENSE#L1-L3)

### edge · BlockHit（移动）

**游戏 · Godot**　aydenspringer/BlockHit @ `eaaf04590614`

离地按键可缓存，物理步先递减，到零即清，随后才看落地。　`MaxJumpBufferFrames`

[src/Player/PlayerController.cs L64-109](https://github.com/aydenspringer/BlockHit/blob/eaaf04590614bcca85069ceff7c5b716387e5612/src/Player/PlayerController.cs#L64-L109) · [src/Player/PlayerController.cs L6](https://github.com/aydenspringer/BlockHit/blob/eaaf04590614bcca85069ceff7c5b716387e5612/src/Player/PlayerController.cs#L6) · [src/Player/PlayerController.cs L133-140](https://github.com/aydenspringer/BlockHit/blob/eaaf04590614bcca85069ceff7c5b716387e5612/src/Player/PlayerController.cs#L133-L140)

**独立推演**　已完成首次复位，起跳离地后仅按一次键，第6物理步接地。只改 缓存长度，6 物理步 → 触地前已清，7 物理步 → 触地自动反向。首端据所列代码或配置，次端为本地对照。

**边界**　排除首次落地复位，仅键盘边沿，未验证触控差异。　[项目说明 L1-9](https://github.com/aydenspringer/BlockHit/blob/eaaf04590614bcca85069ceff7c5b716387e5612/README.md#L1-L9) · [MIT L1-3](https://github.com/aydenspringer/BlockHit/blob/eaaf04590614bcca85069ceff7c5b716387e5612/LICENSE#L1-L3)

### divide · Factors Game（回合）

**游戏 · Web**　mnito/factors-game @ `aba7558f6aab`

整除就除，否则加所选数。先判非初始步到1，再判行数耗尽。　`playIndex`

[src/Model/Puzzle/Puzzle.js L18-34](https://github.com/mnito/factors-game/blob/aba7558f6aab203a2cc991ac4ae6da2439ef9aaa/src/Model/Puzzle/Puzzle.js#L18-L34) · [src/Model/Puzzle/Puzzle.js L1-6](https://github.com/mnito/factors-game/blob/aba7558f6aab203a2cc991ac4ae6da2439ef9aaa/src/Model/Puzzle/Puzzle.js#L1-L6) · [src/Model/Puzzle/Puzzle.js L42-55](https://github.com/mnito/factors-game/blob/aba7558f6aab203a2cc991ac4ae6da2439ef9aaa/src/Model/Puzzle/Puzzle.js#L42-L55)

**独立推演**　合成最后一行，选择格数值3不变。只改 操作前现值，3 点 → 得1并达标，4 点 → 得7仅用尽行。沿用上游判定，两端为本地给定状态或设定。

**边界**　固定选项只改当前值，不保证每局存在达1解法。　[项目说明 L1-7](https://github.com/mnito/factors-game/blob/aba7558f6aab203a2cc991ac4ae6da2439ef9aaa/README.md#L1-L7) · [项目说明 L9-20](https://github.com/mnito/factors-game/blob/aba7558f6aab203a2cc991ac4ae6da2439ef9aaa/README.md#L9-L20) · [MIT L1-3](https://github.com/mnito/factors-game/blob/aba7558f6aab203a2cc991ac4ae6da2439ef9aaa/LICENSE#L1-L3)

### fee · Sucker!（回合）

**游戏 · React Native**　ejsmith/sucker @ `7770ac3a17bd`

重开本回合消耗3代币，余额不足保留原状。足额时重置五骰、锁定与投掷计数。　`mulliganCurrentTurn`

[shared/game.ts L329-365](https://github.com/ejsmith/sucker/blob/7770ac3a17bdf228fccd6de095fca23aeb226124/shared/game.ts#L329-L365) · [shared/game.ts L94-102](https://github.com/ejsmith/sucker/blob/7770ac3a17bdf228fccd6de095fca23aeb226124/shared/game.ts#L94-L102)

**独立推演**　剩2代币，第3投后锁两骰，尚未终局，请求重置。只改 重置费用，3 代币 → 保留当前结果，2 代币 → 付清并重开。首端据所列代码或配置，次端为本地对照。

**边界**　只验证指定条件下的局部结果，未核验完整关卡或其他模式。　[项目说明 L1-5](https://github.com/ejsmith/sucker/blob/7770ac3a17bdf228fccd6de095fca23aeb226124/README.md#L1-L5) · [MIT L1-3](https://github.com/ejsmith/sucker/blob/7770ac3a17bdf228fccd6de095fca23aeb226124/LICENSE#L1-L3)

### copies · Love2D Card Game（回合）

**游戏 · LÖVE**　Cod-e-Codes/CardGame @ `43167f4aef43`

组牌上限30，单卡至多3份，另受模拟拥有量限制。　`canAddToDeck`

[scenes/deck_builder.lua L381-418](https://github.com/Cod-e-Codes/CardGame/blob/43167f4aef4314d011bfdfe5989423dddca1f1f9/scenes/deck_builder.lua#L381-L418) · [scenes/deck_builder.lua L51-54](https://github.com/Cod-e-Codes/CardGame/blob/43167f4aef4314d011bfdfe5989423dddca1f1f9/scenes/deck_builder.lua#L51-L54) · [scenes/deck_builder.lua L112-128](https://github.com/Cod-e-Codes/CardGame/blob/43167f4aef4314d011bfdfe5989423dddca1f1f9/scenes/deck_builder.lua#L112-L128)

**独立推演**　牌组20张，普通牌已放2张、模拟拥有3张，再放同牌。只改 同牌上限，3 张 → 可加入，2 张 → 拒绝。首端据所列代码或配置，次端为本地对照。

**边界**　组牌器使用模拟拥有量，不推断实战资产。　[项目说明 L1-7](https://github.com/Cod-e-Codes/CardGame/blob/43167f4aef4314d011bfdfe5989423dddca1f1f9/README.md#L1-L7) · [MIT L1-3](https://github.com/Cod-e-Codes/CardGame/blob/43167f4aef4314d011bfdfe5989423dddca1f1f9/LICENSE#L1-L3)

### range · Basketball Game（球场）

**游戏 · Pygame**　Sean2108/Basketball-Game @ `3c7354322de0`

根据出手位置与1030横坐标的差除以100取整数，累计30分结束。　`shot_from`

[python/World.py L20-39](https://github.com/Sean2108/Basketball-Game/blob/3c7354322de00150d5d680eca3974e970c88b91a/python/World.py#L20-L39) · [python/World.py L51-68](https://github.com/Sean2108/Basketball-Game/blob/3c7354322de00150d5d680eca3974e970c88b91a/python/World.py#L51-L68) · [python/PowerBar.py L37-53](https://github.com/Sean2108/Basketball-Game/blob/3c7354322de00150d5d680eca3974e970c88b91a/python/PowerBar.py#L37-L53) · [python/PowerBar.py L57-60](https://github.com/Sean2108/Basketball-Game/blob/3c7354322de00150d5d680eca3974e970c88b91a/python/PowerBar.py#L57-L60)

**独立推演**　现有21分，横坐标30出手且进球，固定落点。只改 每分所需距离，100 像素 → 累计31已胜，115 像素 → 累计29未胜。首端据所列代码或配置，次端为本地对照。

**边界**　仅命中后计分，不推算命中率。　[项目说明 L1-7](https://github.com/Sean2108/Basketball-Game/blob/3c7354322de00150d5d680eca3974e970c88b91a/README.md#L1-L7) · [MIT L1-3](https://github.com/Sean2108/Basketball-Game/blob/3c7354322de00150d5d680eca3974e970c88b91a/LICENSE#L1-L3)

### typing · thokr（节拍）

**工具 · Rust**　jrnxf/thokr @ `62cdd03d0f6e`

开关默认为关，开启后一次错误就提前结束输入。　`death_mode`

[src/thok.rs L291-307](https://github.com/jrnxf/thokr/blob/62cdd03d0f6e15c8d71f8f403bcdafc964c3473d/src/thok.rs#L291-L307) · [src/thok.rs L49-53](https://github.com/jrnxf/thokr/blob/62cdd03d0f6e15c8d71f8f403bcdafc964c3473d/src/thok.rs#L49-L53) · [src/thok.rs L79-82](https://github.com/jrnxf/thokr/blob/62cdd03d0f6e15c8d71f8f403bcdafc964c3473d/src/thok.rs#L79-L82) · [src/thok.rs L256-281](https://github.com/jrnxf/thokr/blob/62cdd03d0f6e15c8d71f8f403bcdafc964c3473d/src/thok.rs#L256-L281) · [src/main.rs L105](https://github.com/jrnxf/thokr/blob/62cdd03d0f6e15c8d71f8f403bcdafc964c3473d/src/main.rs#L105)

**独立推演**　十字符文本、未超时，第4键首次出错。只改 首错结束，0 开关 → 可继续，1 开关 → 立即结束。两端对应上游选项或分支，固定局面为本地设定。

**边界**　终端打字测速工具，未计入游戏。　[项目说明 L60-63](https://github.com/jrnxf/thokr/blob/62cdd03d0f6e15c8d71f8f403bcdafc964c3473d/README.md#L60-L63) · [项目说明 L79-84](https://github.com/jrnxf/thokr/blob/62cdd03d0f6e15c8d71f8f403bcdafc964c3473d/README.md#L79-L84) · [MIT L1-3](https://github.com/jrnxf/thokr/blob/62cdd03d0f6e15c8d71f8f403bcdafc964c3473d/LICENSE.md#L1-L3)

### guitar · FoFiX（节拍）

**游戏 · Python**　fofix/fofix @ `f7e4e403b332`

两个档位的系数为1.2和1.0，候选音符半窗随速度和系数变化。　`note_hit_window`

[fofix/game/guitarscene/instruments/Instrument.py L636-660](https://github.com/fofix/fofix/blob/f7e4e403b3324dab45983371d47656c01b6495ce/fofix/game/guitarscene/instruments/Instrument.py#L636-L660) · [fofix/game/guitarscene/instruments/Instrument.py L7-10](https://github.com/fofix/fofix/blob/f7e4e403b3324dab45983371d47656c01b6495ce/fofix/game/guitarscene/instruments/Instrument.py#L7-L10) · [fofix/game/guitarscene/instruments/Instrument.py L135-137](https://github.com/fofix/fofix/blob/f7e4e403b3324dab45983371d47656c01b6495ce/fofix/game/guitarscene/instruments/Instrument.py#L135-L137) · [fofix/game/guitarscene/instruments/Instrument.py L170-182](https://github.com/fofix/fofix/blob/f7e4e403b3324dab45983371d47656c01b6495ce/fofix/game/guitarscene/instruments/Instrument.py#L170-L182) · [fofix/game/guitarscene/instruments/Instrument.py L569-574](https://github.com/fofix/fofix/blob/f7e4e403b3324dab45983371d47656c01b6495ce/fofix/game/guitarscene/instruments/Instrument.py#L569-L574) · [fofix/game/guitarscene/instruments/Instrument.py L608-609](https://github.com/fofix/fofix/blob/f7e4e403b3324dab45983371d47656c01b6495ce/fofix/game/guitarscene/instruments/Instrument.py#L608-L609) · [fofix/game/guitarscene/instruments/Guitar.py L509-514](https://github.com/fofix/fofix/blob/f7e4e403b3324dab45983371d47656c01b6495ce/fofix/game/guitarscene/instruments/Guitar.py#L509-L514)

**独立推演**　120拍每分钟，未跳过未演奏的普通音符，只看晚150毫秒是否仍为候选。只改 窗口档位，2 档 → 半窗142已过，3 档 → 半窗156仍可选。两端对应上游选项或分支，固定局面为本地设定。

**边界**　未取曲目或字体，候选命中不等于得分。　[项目说明 L8](https://github.com/fofix/fofix/blob/f7e4e403b3324dab45983371d47656c01b6495ce/README.md#L8) · [GPL-2.0，所选 Instrument.py 明示 2.0 或以后版本 L1-5](https://github.com/fofix/fofix/blob/f7e4e403b3324dab45983371d47656c01b6495ce/COPYING#L1-L5)

### pit · Mancala（回合）

**游戏 · C**　nycocado/mancala-game @ `b845369c1ed0`

每个普通窝初始4颗，末子到己方仓追加回合。　`play_again_verify`

[src/main.c L276-330](https://github.com/nycocado/mancala-game/blob/b845369c1ed0d2464405fd660af24e502d19eea0/src/main.c#L276-L330) · [src/main.c L261-274](https://github.com/nycocado/mancala-game/blob/b845369c1ed0d2464405fd660af24e502d19eea0/src/main.c#L261-L274) · [src/main.c L567-605](https://github.com/nycocado/mancala-game/blob/b845369c1ed0d2464405fd660af24e502d19eea0/src/main.c#L567-L605)

**独立推演**　A方开局点零基2号窝，无绕圈，己仓索引6。只改 每窝开局，4 颗 → 落在6可连走，3 颗 → 落在5换手。首端据所列代码或配置，次端为本地对照。

**边界**　限A方首次无绕圈，课程游戏。　[项目说明 L1-6](https://github.com/nycocado/mancala-game/blob/b845369c1ed0d2464405fd660af24e502d19eea0/README.md#L1-L6) · [项目说明 L15](https://github.com/nycocado/mancala-game/blob/b845369c1ed0d2464405fd660af24e502d19eea0/README.md#L15) · [MIT L1-3](https://github.com/nycocado/mancala-game/blob/b845369c1ed0d2464405fd660af24e502d19eea0/LICENSE#L1-L3)

### rank · 421 Dice Game App（回合）

**游戏 · Web**　delcourtfl/421-dice-game-app @ `33285a7df9a9`

比较牌型权重判定输家，第二列加总另计。421权重10000，三个1权重7000。　`calculateGlobalScore`

[js/main.js L277-317](https://github.com/delcourtfl/421-dice-game-app/blob/33285a7df9a910e1c842c5f68b45296782129eb5/js/main.js#L277-L317) · [js/main.js L510-528](https://github.com/delcourtfl/421-dice-game-app/blob/33285a7df9a910e1c842c5f68b45296782129eb5/js/main.js#L510-L528) · [js/main.js L555-569](https://github.com/delcourtfl/421-dice-game-app/blob/33285a7df9a910e1c842c5f68b45296782129eb5/js/main.js#L555-L569)

**独立推演**　两人骰面分别421与111，结束本轮，计点8和7不改。只改 421权重，10000 排序单位 → 第一人胜，6000 排序单位 → 第一人负。首端据所列代码或配置，次端为本地对照。

**边界**　权重排序与积分合计分开。　[项目说明 L1-7](https://github.com/delcourtfl/421-dice-game-app/blob/33285a7df9a910e1c842c5f68b45296782129eb5/README.md#L1-L7) · [MIT L1-3](https://github.com/delcourtfl/421-dice-game-app/blob/33285a7df9a910e1c842c5f68b45296782129eb5/LICENSE#L1-L3)

### ice · Sokoban（路线）

**游戏 · Rust**　matthewjberger/sokoban @ `cbf7642ddce6`

允许箱子沿冰面继续滑动。覆盖全部目标时达标为默认胜利条件。　`ice_slides_crates`

[src/rules.rs L966-992](https://github.com/matthewjberger/sokoban/blob/cbf7642ddce6a266c1e3608d586368f73c51966c/src/rules.rs#L966-L992) · [src/rules.rs L766-770](https://github.com/matthewjberger/sokoban/blob/cbf7642ddce6a266c1e3608d586368f73c51966c/src/rules.rs#L766-L770) · [src/rules.rs L832-837](https://github.com/matthewjberger/sokoban/blob/cbf7642ddce6a266c1e3608d586368f73c51966c/src/rules.rs#L832-L837) · [src/rules.rs L1040-1045](https://github.com/matthewjberger/sokoban/blob/cbf7642ddce6a266c1e3608d586368f73c51966c/src/rules.rs#L1040-L1045) · [src/rules.rs L1154-1178](https://github.com/matthewjberger/sokoban/blob/cbf7642ddce6a266c1e3608d586368f73c51966c/src/rules.rs#L1154-L1178) · [src/schema.rs L908-914](https://github.com/matthewjberger/sokoban/blob/cbf7642ddce6a266c1e3608d586368f73c51966c/src/schema.rs#L908-L914) · [src/schema.rs L848-852](https://github.com/matthewjberger/sokoban/blob/cbf7642ddce6a266c1e3608d586368f73c51966c/src/schema.rs#L848-L852) · [src/schema.rs L937](https://github.com/matthewjberger/sokoban/blob/cbf7642ddce6a266c1e3608d586368f73c51966c/src/schema.rs#L937) · [LICENSE-MIT L1-4](https://github.com/matthewjberger/sokoban/blob/cbf7642ddce6a266c1e3608d586368f73c51966c/LICENSE-MIT#L1-L4)

**独立推演**　合成走廊按顺序为人、箱、冰、普通地面目标。向右推一步，无其他目标。只改 冰上滑箱，1 开关 → 滑到目标，0 开关 → 停在冰上。两端对应上游选项或分支，固定局面为本地设定。

**边界**　代码双许可，未取任何关卡。　[项目说明 L1-10](https://github.com/matthewjberger/sokoban/blob/cbf7642ddce6a266c1e3608d586368f73c51966c/README.md#L1-L10) · [项目说明 L56-63](https://github.com/matthewjberger/sokoban/blob/cbf7642ddce6a266c1e3608d586368f73c51966c/README.md#L56-L63) · [Apache-2.0 或 MIT L1-3](https://github.com/matthewjberger/sokoban/blob/cbf7642ddce6a266c1e3608d586368f73c51966c/LICENSE-APACHE#L1-L3)

### par · boxctl（路线）

**游戏 · Node**　agayushh/boxctl @ `3f0d1a29a900`

净步数不超标准为3星，超出但不超向上取整的1.5倍为2星，否则1星。　`starsFor`

[src/scores/store.ts L95-110](https://github.com/agayushh/boxctl/blob/3f0d1a29a9006d01224ed9b4bcab3bd63d83fcc0/src/scores/store.ts#L95-L110) · [src/scores/store.ts L124-138](https://github.com/agayushh/boxctl/blob/3f0d1a29a9006d01224ed9b4bcab3bd63d83fcc0/src/scores/store.ts#L124-L138) · [src/engine/game.ts L59-81](https://github.com/agayushh/boxctl/blob/3f0d1a29a9006d01224ed9b4bcab3bd63d83fcc0/src/engine/game.ts#L59-L81) · [NOTICE L6-8](https://github.com/agayushh/boxctl/blob/3f0d1a29a9006d01224ed9b4bcab3bd63d83fcc0/NOTICE#L6-L8)

**独立推演**　标准7步，第一次过关净11步。只改 两星宽限，1.5 倍 → 上限11得两星，1.4 倍 → 上限10得一星。首端据所列代码或配置，次端为本地对照。

**边界**　NOTICE 中的外部关卡另署名，未复制。　[项目说明 L1-7](https://github.com/agayushh/boxctl/blob/3f0d1a29a9006d01224ed9b4bcab3bd63d83fcc0/README.md#L1-L7) · [项目说明 L161](https://github.com/agayushh/boxctl/blob/3f0d1a29a9006d01224ed9b4bcab3bd63d83fcc0/README.md#L161) · [MIT L1-3](https://github.com/agayushh/boxctl/blob/3f0d1a29a9006d01224ed9b4bcab3bd63d83fcc0/LICENSE#L1-L3)

### track · Rhythm Plus（节拍）

**游戏 · Web**　henryzt/Rhythm-Plus-Music-Game @ `073aa77b8a14`

首音符的相对时间偏差小于0.5才受理。延迟由判定线位置与速度计算。　`noteToDismiss`

[src/javascript/track.js L31-36](https://github.com/henryzt/Rhythm-Plus-Music-Game/blob/073aa77b8a142aabc8014f02fb7177a118e8c30d/src/javascript/track.js#L31-L36) · [src/javascript/track.js L61-68](https://github.com/henryzt/Rhythm-Plus-Music-Game/blob/073aa77b8a142aabc8014f02fb7177a118e8c30d/src/javascript/track.js#L61-L68) · [src/javascript/note.js L36-56](https://github.com/henryzt/Rhythm-Plus-Music-Game/blob/073aa77b8a142aabc8014f02fb7177a118e8c30d/src/javascript/note.js#L36-L56) · [src/javascript/note.js L59-80](https://github.com/henryzt/Rhythm-Plus-Music-Game/blob/073aa77b8a142aabc8014f02fb7177a118e8c30d/src/javascript/note.js#L59-L80) · [src/javascript/gameInstance.js L164-166](https://github.com/henryzt/Rhythm-Plus-Music-Game/blob/073aa77b8a142aabc8014f02fb7177a118e8c30d/src/javascript/gameInstance.js#L164-L166)

**独立推演**　仅一个普通音符，原速未暂停，假设延迟1秒，唯一按键误差48毫秒。只改 允许的相对偏差，0.5 比例 → 受理，0.04 比例 → 按键被忽略。首端据所列代码或配置，次端为本地对照。

**边界**　时间延迟为演算条件，未假设默认1秒。　[项目说明 L7-10](https://github.com/henryzt/Rhythm-Plus-Music-Game/blob/073aa77b8a142aabc8014f02fb7177a118e8c30d/README.md#L7-L10) · [项目说明 L21-23](https://github.com/henryzt/Rhythm-Plus-Music-Game/blob/073aa77b8a142aabc8014f02fb7177a118e8c30d/README.md#L21-L23) · [GPL-3.0 正文 L1-3](https://github.com/henryzt/Rhythm-Plus-Music-Game/blob/073aa77b8a142aabc8014f02fb7177a118e8c30d/LICENSE#L1-L3)

### meter · beatoraja（节拍）

**游戏 · Java**　exch-bms2/beatoraja @ `5ab208b606b9`

七键普通槽从20开始，达80通过。判定索引3对应−3，正增长另受曲目总量影响。　`GaugeElementProperty.NORMAL`

[src/bms/player/beatoraja/play/GaugeProperty.java L87-90](https://github.com/exch-bms2/beatoraja/blob/5ab208b606b91c56a01ea8f3a7ef608342db1af8/src/bms/player/beatoraja/play/GaugeProperty.java#L87-L90) · [src/bms/player/beatoraja/play/GaugeProperty.java L22-31](https://github.com/exch-bms2/beatoraja/blob/5ab208b606b91c56a01ea8f3a7ef608342db1af8/src/bms/player/beatoraja/play/GaugeProperty.java#L22-L31) · [src/bms/player/beatoraja/play/GaugeProperty.java L151-168](https://github.com/exch-bms2/beatoraja/blob/5ab208b606b91c56a01ea8f3a7ef608342db1af8/src/bms/player/beatoraja/play/GaugeProperty.java#L151-L168) · [src/bms/player/beatoraja/play/GrooveGauge.java L95-117](https://github.com/exch-bms2/beatoraja/blob/5ab208b606b91c56a01ea8f3a7ef608342db1af8/src/bms/player/beatoraja/play/GrooveGauge.java#L95-L117) · [src/bms/player/beatoraja/play/GrooveGauge.java L125](https://github.com/exch-bms2/beatoraja/blob/5ab208b606b91c56a01ea8f3a7ef608342db1af8/src/bms/player/beatoraja/play/GrooveGauge.java#L125) · [src/bms/player/beatoraja/play/AbstractGrooveGauge.java L154-169](https://github.com/exch-bms2/beatoraja/blob/5ab208b606b91c56a01ea8f3a7ef608342db1af8/src/bms/player/beatoraja/play/AbstractGrooveGauge.java#L154-L169) · [src/bms/player/beatoraja/play/AbstractGrooveGauge.java L182-188](https://github.com/exch-bms2/beatoraja/blob/5ab208b606b91c56a01ea8f3a7ef608342db1af8/src/bms/player/beatoraja/play/AbstractGrooveGauge.java#L182-L188)

**独立推演**　末次判定前82，判定索引3，倍率1。只改 该次变动，-3 槽点 → 79不通过，-2 槽点 → 80通过。首端据所列代码或配置，次端为本地对照。

**边界**　仅七键普通槽的一个判定分支。　[项目说明 L1-9](https://github.com/exch-bms2/beatoraja/blob/5ab208b606b91c56a01ea8f3a7ef608342db1af8/README.md#L1-L9) · [GPL-3.0 正文 L1-3](https://github.com/exch-bms2/beatoraja/blob/5ab208b606b91c56a01ea8f3a7ef608342db1af8/LICENSE#L1-L3)

### back · tt（节拍）

**工具 · Go**　Lemnos/tt @ `70bc8a3ba25b`

普通退格允许回退光标，结算核对末态。禁用后相同键序列可能提前填满。　`DisableBackspace`

[src/typer.go L358-373](https://github.com/Lemnos/tt/blob/70bc8a3ba25b69a43b02698d0431136337fd209f/src/typer.go#L358-L373) · [src/typer.go L179-196](https://github.com/Lemnos/tt/blob/70bc8a3ba25b69a43b02698d0431136337fd209f/src/typer.go#L179-L196) · [src/typer.go L390-404](https://github.com/Lemnos/tt/blob/70bc8a3ba25b69a43b02698d0431136337fd209f/src/typer.go#L390-L404) · [src/tt.go L273-276](https://github.com/Lemnos/tt/blob/70bc8a3ba25b69a43b02698d0431136337fd209f/src/tt.go#L273-L276) · [src/tt.go L380-381](https://github.com/Lemnos/tt/blob/70bc8a3ba25b69a43b02698d0431136337fd209f/src/tt.go#L380-L381) · [src/tt.go L417-422](https://github.com/Lemnos/tt/blob/70bc8a3ba25b69a43b02698d0431136337fd209f/src/tt.go#L417-L422)

**独立推演**　目标cat，依次输入c、x、退格、a、t，普通模式，不忽略错字。只改 禁用退格，0 开关 → cat对3个，1 开关 → cxa只对1个。两端对应上游选项或分支，固定局面为本地设定。

**边界**　终端打字工具，未计入游戏。　[项目说明 L1-3](https://github.com/Lemnos/tt/blob/70bc8a3ba25b69a43b02698d0431136337fd209f/README.md#L1-L3) · [MIT/X L1-3](https://github.com/Lemnos/tt/blob/70bc8a3ba25b69a43b02698d0431136337fd209f/LICENSE#L1-L3)

### clean · Swish Shot（球场）

**游戏 · Unity**　Szaroslav/swish-shot @ `fe1187bfbecd`

擦框1分，空心2分，初始阶段5分晋级。　`SWISH_POINTS`

[Assets/_Main/Scripts/Game logic/Game.cs L51-78](https://github.com/Szaroslav/swish-shot/blob/fe1187bfbecdc567631c87db5e3281cd26bb423a/Assets/_Main/Scripts/Game%20logic/Game.cs#L51-L78) · [Assets/_Main/Scripts/Game logic/Game.cs L21-24](https://github.com/Szaroslav/swish-shot/blob/fe1187bfbecdc567631c87db5e3281cd26bb423a/Assets/_Main/Scripts/Game%20logic/Game.cs#L21-L24) · [Assets/_Main/Scripts/Game logic/Ball.cs L114-126](https://github.com/Szaroslav/swish-shot/blob/fe1187bfbecdc567631c87db5e3281cd26bb423a/Assets/_Main/Scripts/Game%20logic/Ball.cs#L114-L126) · [Assets/_Main/Scripts/Game logic/Ball.cs L143-149](https://github.com/Szaroslav/swish-shot/blob/fe1187bfbecdc567631c87db5e3281cd26bb423a/Assets/_Main/Scripts/Game%20logic/Ball.cs#L143-L149) · [Assets/_Main/Scripts/Game logic/Progress.cs L38-42](https://github.com/Szaroslav/swish-shot/blob/fe1187bfbecdc567631c87db5e3281cd26bb423a/Assets/_Main/Scripts/Game%20logic/Progress.cs#L38-L42) · [Assets/_Main/Scripts/Game logic/Progress.cs L54-58](https://github.com/Szaroslav/swish-shot/blob/fe1187bfbecdc567631c87db5e3281cd26bb423a/Assets/_Main/Scripts/Game%20logic/Progress.cs#L54-L58)

**独立推演**　第0阶段已有3分，上下触发顺序正确且未碰框。只改 空心球价值，2 分 → 到5晋级，1 分 → 停在4分。首端据所列代码或配置，次端为本地对照。

**边界**　限初始阶段的有效进球。　[项目说明 L4-5](https://github.com/Szaroslav/swish-shot/blob/fe1187bfbecdc567631c87db5e3281cd26bb423a/README.md#L4-L5) · [MIT L1-3](https://github.com/Szaroslav/swish-shot/blob/fe1187bfbecdc567631c87db5e3281cd26bb423a/LICENSE#L1-L3)

### pass · SuperSoccer（球场）

**演示 · Godot**　hanmi255/SuperSoccer @ `e73268fbcfb3`

普通传球进入自由状态，经过时间严格大于锁定时间才监听，接球另要求球高小于25且能控球。　`PASS_LOCK_DURATION`

[scripts/state_machine/ball_state/states/ball_state_freeform.gd L4-15](https://github.com/hanmi255/SuperSoccer/blob/e73268fbcfb39c826af9e6a0d233104c76e9af23/scripts/state_machine/ball_state/states/ball_state_freeform.gd#L4-L15) · [scripts/state_machine/ball_state/states/ball_state_freeform.gd L27-31](https://github.com/hanmi255/SuperSoccer/blob/e73268fbcfb39c826af9e6a0d233104c76e9af23/scripts/state_machine/ball_state/states/ball_state_freeform.gd#L27-L31) · [scenes/ball/ball.gd L7-10](https://github.com/hanmi255/SuperSoccer/blob/e73268fbcfb39c826af9e6a0d233104c76e9af23/scenes/ball/ball.gd#L7-L10) · [scenes/ball/ball.gd L70-84](https://github.com/hanmi255/SuperSoccer/blob/e73268fbcfb39c826af9e6a0d233104c76e9af23/scenes/ball/ball.gd#L70-L84) · [scripts/state_machine/player_state/states/player_state_passing.gd L22-44](https://github.com/hanmi255/SuperSoccer/blob/e73268fbcfb39c826af9e6a0d233104c76e9af23/scripts/state_machine/player_state/states/player_state_passing.gd#L22-L44)

**独立推演**　进入自由状态450毫秒后唯一一次短触，球高20可控，无开球例外。只改 传球锁，500 毫秒 → 漏接，400 毫秒 → 可接。首端据所列代码或配置，次端为本地对照。

**边界**　仓主标为演示，单独统计。　[项目说明 L3](https://github.com/hanmi255/SuperSoccer/blob/e73268fbcfb39c826af9e6a0d233104c76e9af23/README.md#L3) · [项目说明 L38-47](https://github.com/hanmi255/SuperSoccer/blob/e73268fbcfb39c826af9e6a0d233104c76e9af23/README.md#L38-L47) · [项目说明 L62-68](https://github.com/hanmi255/SuperSoccer/blob/e73268fbcfb39c826af9e6a0d233104c76e9af23/README.md#L62-L68) · [MIT L1-3](https://github.com/hanmi255/SuperSoccer/blob/e73268fbcfb39c826af9e6a0d233104c76e9af23/LICENSE#L1-L3)

### late · Sound Space Plus（节拍）

**游戏 · Godot**　Rhythia/sound-space-plus @ `c0d6df112368`

先看碰撞，仍未命中且超窗才记漏。超窗当帧首次入框仍可能命中。　`hitwindow_ms`

[scripts/game/NoteManager.gd L259-268](https://github.com/Rhythia/sound-space-plus/blob/c0d6df1123680f0eb1a6d77088c0a618be7f6cc1/scripts/game/NoteManager.gd#L259-L268) · [scripts/game/NoteManager.gd L187-196](https://github.com/Rhythia/sound-space-plus/blob/c0d6df1123680f0eb1a6d77088c0a618be7f6cc1/scripts/game/NoteManager.gd#L187-L196) · [scripts/game/NoteManager.gd L283-290](https://github.com/Rhythia/sound-space-plus/blob/c0d6df1123680f0eb1a6d77088c0a618be7f6cc1/scripts/game/NoteManager.gd#L283-L290) · [scripts/game/NoteManager.gd L315-316](https://github.com/Rhythia/sound-space-plus/blob/c0d6df1123680f0eb1a6d77088c0a618be7f6cc1/scripts/game/NoteManager.gd#L315-L316) · [scripts/game/NoteManager.gd L395-399](https://github.com/Rhythia/sound-space-plus/blob/c0d6df1123680f0eb1a6d77088c0a618be7f6cc1/scripts/game/NoteManager.gd#L395-L399) · [scripts/game/NoteManager.gd L626](https://github.com/Rhythia/sound-space-plus/blob/c0d6df1123680f0eb1a6d77088c0a618be7f6cc1/scripts/game/NoteManager.gd#L626) · [scripts/Rhythia.gd L481-490](https://github.com/Rhythia/sound-space-plus/blob/c0d6df1123680f0eb1a6d77088c0a618be7f6cc1/scripts/Rhythia.gd#L481-L490) · [scripts/game/Game.gd L230-245](https://github.com/Rhythia/sound-space-plus/blob/c0d6df1123680f0eb1a6d77088c0a618be7f6cc1/scripts/game/Game.gd#L230-L245) · [scripts/game/Game.gd L256-266](https://github.com/Rhythia/sound-space-plus/blob/c0d6df1123680f0eb1a6d77088c0a618be7f6cc1/scripts/game/Game.gd#L256-L266)

**独立推演**　原速无模组未暂停，在迟50和60毫秒两次未碰到，迟70毫秒才进入框。只改 判漏宽限，55 毫秒 → 第60毫秒已判漏，75 毫秒 → 第70毫秒可命中。首端据所列代码或配置，次端为本地对照。

**边界**　旧项目，只按固定版说明，未推至当前客户端。　[项目说明 L1-7](https://github.com/Rhythia/sound-space-plus/blob/c0d6df1123680f0eb1a6d77088c0a618be7f6cc1/README.md#L1-L7) · [项目说明 L25-31](https://github.com/Rhythia/sound-space-plus/blob/c0d6df1123680f0eb1a6d77088c0a618be7f6cc1/README.md#L25-L31) · [MIT L1-3](https://github.com/Rhythia/sound-space-plus/blob/c0d6df1123680f0eb1a6d77088c0a618be7f6cc1/LICENSE.txt#L1-L3)

### steer · 3D Racing Game（移动）

**游戏 · Godot**　Firet/3d-racing-game @ `a2abbc38959c`

持续方向输入，转角趋向0.5弧度上限，并防过冲。　`steer_speed`

[Scripts/caterham.gd L28-46](https://github.com/Firet/3d-racing-game/blob/a2abbc38959ca77fe7017841ff2389d00ad45b36/Scripts/caterham.gd#L28-L46) · [Scripts/caterham.gd L3-9](https://github.com/Firet/3d-racing-game/blob/a2abbc38959ca77fe7017841ff2389d00ad45b36/Scripts/caterham.gd#L3-L9) · [Scripts/caterham.gd L17-18](https://github.com/Firet/3d-racing-game/blob/a2abbc38959ca77fe7017841ff2389d00ad45b36/Scripts/caterham.gd#L17-L18) · [Scenes/Second-Level.tscn L4](https://github.com/Firet/3d-racing-game/blob/a2abbc38959ca77fe7017841ff2389d00ad45b36/Scenes/Second-Level.tscn#L4) · [Scenes/Second-Level.tscn L20](https://github.com/Firet/3d-racing-game/blob/a2abbc38959ca77fe7017841ff2389d00ad45b36/Scenes/Second-Level.tscn#L20) · [Cars/Caterham/Car.tscn L4](https://github.com/Firet/3d-racing-game/blob/a2abbc38959ca77fe7017841ff2389d00ad45b36/Cars/Caterham/Car.tscn#L4) · [Cars/Caterham/Car.tscn L11](https://github.com/Firet/3d-racing-game/blob/a2abbc38959ca77fe7017841ff2389d00ad45b36/Cars/Caterham/Car.tscn#L11)

**独立推演**　第二关同一辆车，中立到全左持续8步，每步1/60秒。只改 转向角速度，5 弧度每秒 → 达到满舵，3 弧度每秒 → 仅到0.4弧度。首端据所列代码或配置，次端为本地对照。

**边界**　只核转角到顶，不推断过弯结果。　[项目说明 L1-6](https://github.com/Firet/3d-racing-game/blob/a2abbc38959ca77fe7017841ff2389d00ad45b36/README.md#L1-L6) · [GPL-3.0 正文 L1-3](https://github.com/Firet/3d-racing-game/blob/a2abbc38959ca77fe7017841ff2389d00ad45b36/LICENSE#L1-L3)

### lifespan · Godot Runner Game（移动）

**游戏 · Godot**　hman278/Godot-Runner-Game @ `a84ec271d41b`

金币从纵深−50左右按每渲染帧0.25单位移动，回收计时按秒。　`timer.wait_time`

[scripts/coin.gd L5-19](https://github.com/hman278/Godot-Runner-Game/blob/a84ec271d41b835a7da3778b4dbfe1edca1fa26d/scripts/coin.gd#L5-L19) · [scripts/level.gd L17-18](https://github.com/hman278/Godot-Runner-Game/blob/a84ec271d41b835a7da3778b4dbfe1edca1fa26d/scripts/level.gd#L17-L18) · [scripts/level.gd L54-79](https://github.com/hman278/Godot-Runner-Game/blob/a84ec271d41b835a7da3778b4dbfe1edca1fa26d/scripts/level.gd#L54-L79) · [scripts/player_script.gd L48-56](https://github.com/hman278/Godot-Runner-Game/blob/a84ec271d41b835a7da3778b4dbfe1edca1fa26d/scripts/player_script.gd#L48-L56) · [scenes/level.tscn L15-20](https://github.com/hman278/Godot-Runner-Game/blob/a84ec271d41b835a7da3778b4dbfe1edca1fa26d/scenes/level.tscn#L15-L20)

**独立推演**　固定30渲染帧每秒，首排中道与玩家同线，只比中心能否到达玩家附近，不保证碰撞。只改 回收寿命，5 秒 → 走37.5已回收，7 秒 → 约6.67秒可经过。首端据所列代码或配置，次端为本地对照。

**边界**　按帧位移与按秒寿命的反例，60帧每秒下本例不翻转。　[项目说明 L1-4](https://github.com/hman278/Godot-Runner-Game/blob/a84ec271d41b835a7da3778b4dbfe1edca1fa26d/README.md#L1-L4) · [MIT L1-3](https://github.com/hman278/Godot-Runner-Game/blob/a84ec271d41b835a7da3778b4dbfe1edca1fa26d/LICENSE#L1-L3)
