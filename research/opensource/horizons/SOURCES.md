# 固定证据与转译笔记

A 与 B 为游戏项目。B 有仓主与许可署名或来源需补核。R 依赖原作资源。T 为练习工具。所有项目均只核公开文本，未执行。上游参数与本地实验值分别置于“观察”和“对照”中。

## 调配资源

### OpenRCT2 · C++ · R

[OpenRCT2/OpenRCT2](https://github.com/OpenRCT2/OpenRCT2/tree/8c2557f4f441610aaf0af8db7c308115725d32bc) · `8c2557f4f441` · [项目说明](https://github.com/OpenRCT2/OpenRCT2/blob/8c2557f4f441610aaf0af8db7c308115725d32bc/readme.md#L11) · [GPL-3.0 许可正文](https://github.com/OpenRCT2/OpenRCT2/blob/8c2557f4f441610aaf0af8db7c308115725d32bc/licence.txt#L1-L3)

- **观察**　`getTotalQueueLength / getMaxQueueTime` 仅统计有入口的站。人数求和，等待时间取最大，方法本身未换算时间单位。
- **对照**　并排显示总积压件和最长等待拍，避免平均值掩盖慢线，额外占用一项显示位。
- **验收**　同为6件，最长等待由2拍改为5拍。总积压不变，紧急程度变化。
- **边界**　运行需另备原作数据。只研究队列统计，不取得原作数据。
- **定位**　[src/openrct2/ride/Ride.cpp L351-366](https://github.com/OpenRCT2/OpenRCT2/blob/8c2557f4f441610aaf0af8db7c308115725d32bc/src/openrct2/ride/Ride.cpp#L351-L366)

### CorsixTH · Lua · R

[CorsixTH/CorsixTH](https://github.com/CorsixTH/CorsixTH/tree/9df6638fa702bcf22fd86a116a8f601102ba3a3b) · `9df6638fa702` · [项目说明](https://github.com/CorsixTH/CorsixTH/blob/9df6638fa702bcf22fd86a116a8f601102ba3a3b/README.md#L3) · [MIT 主程序条款，附多项独立条款](https://github.com/CorsixTH/CorsixTH/blob/9df6638fa702bcf22fd86a116a8f601102ba3a3b/LICENSE.txt#L140-L156)

- **观察**　`Queue:expect / unexpect / reportedSize` 预计到达者按对象登记，可撤销。等候总人数、实际排队者和预计人数分开计。
- **对照**　将已派、在途、已到分栏，预派可减少等待，提前记作到岗会虚增产量。
- **验收**　同一艇重复登记后取消，预计数归零，实际到岗数始终不变。
- **边界**　README 列明原画面与声音需要另备。许可文件中其他库按各自条款。
- **定位**　[CorsixTH/Lua/queue.lua L55-75](https://github.com/CorsixTH/CorsixTH/blob/9df6638fa702bcf22fd86a116a8f601102ba3a3b/CorsixTH/Lua/queue.lua#L55-L75) · [L100-126](https://github.com/CorsixTH/CorsixTH/blob/9df6638fa702bcf22fd86a116a8f601102ba3a3b/CorsixTH/Lua/queue.lua#L100-L126)

### OpenLoco · C++ · R

[OpenLoco/OpenLoco](https://github.com/OpenLoco/OpenLoco/tree/4333159abcff8a11ed22bc8795847850f4f28b9e) · `4333159abcff` · [项目说明](https://github.com/OpenLoco/OpenLoco/blob/4333159abcff8a11ed22bc8795847850f4f28b9e/README.md#L1-L3) · [MIT](https://github.com/OpenLoco/OpenLoco/blob/4333159abcff8a11ed22bc8795847850f4f28b9e/LICENSE#L1-L3)

- **观察**　`calculateDeliveredCargoPayment` 按运输天数分优待、普通、额外降价期。额外天数最多按255天参与扣减。
- **对照**　小局改为截止前、晚一拍、晚两拍三档，允许挽救急单但压低晚交收益。
- **验收**　让同一单在截止、晚1、晚2拍完成，比较收益差，不能再扣超出封顶的部分。
- **边界**　原作资源需另备，MIT 仅作重实现源码的证据。
- **定位**　[src/OpenLoco/src/World/CompanyManager.cpp L847-874](https://github.com/OpenLoco/OpenLoco/blob/4333159abcff8a11ed22bc8795847850f4f28b9e/src/OpenLoco/src/World/CompanyManager.cpp#L847-L874)

### Air Honcho · Web · A

[mattcone/air-honcho](https://github.com/mattcone/air-honcho/tree/19210f3585a138d3f0740abbaa74496e631669cf) · `19210f3585a1` · [项目说明](https://github.com/mattcone/air-honcho/blob/19210f3585a138d3f0740abbaa74496e631669cf/README.md#L1-L4) · [MIT](https://github.com/mattcone/air-honcho/blob/19210f3585a138d3f0740abbaa74496e631669cf/LICENSE#L1-L3)

- **观察**　`attractiveness` 每周班次不大于0时吸引力归零，正班次受频次、单班座数与定价姿态共同影响。
- **对照**　固定每周总座位，比较2班大艇和4班小艇。频次高可少等，飞行次数也多。
- **验收**　停航即零。改变频次时记录实际等待和航次数，勿将吸引力当收入。
- **边界**　字体 Inter 另按 OFL 1.1。
- **定位**　[src/sim/demand.ts L133-149](https://github.com/mattcone/air-honcho/blob/19210f3585a138d3f0740abbaa74496e631669cf/src/sim/demand.ts#L133-L149)

### Bal Tycoon Online · Web · A

[xandru582/Bal-Tycoon-Online](https://github.com/xandru582/Bal-Tycoon-Online/tree/a7937084d4438e8e353ede38938fdea9a08cdf4e) · `a7937084d443` · [项目说明](https://github.com/xandru582/Bal-Tycoon-Online/blob/a7937084d4438e8e353ede38938fdea9a08cdf4e/README.md#L1-L4) · [MIT](https://github.com/xandru582/Bal-Tycoon-Online/blob/a7937084d4438e8e353ede38938fdea9a08cdf4e/LICENSE#L1-L3)

- **观察**　`acceptContract` 接受后从报价列表移除，以开工日加合同长度乘30算到期日，已违约项目不进入普通完成分支。
- **对照**　把接单截止与履约期拆开，早接可锁定订单也提前占用能力。
- **验收**　重复接受同一编号失败。核对到期日前一天及当天，已违约不能再结为成功。
- **边界**　仅确认仓内许可正文，不推定图像、声音、字体、第三方依赖或商标已获授权。
- **定位**　[src/core/economy/Contracts.ts L487-506](https://github.com/xandru582/Bal-Tycoon-Online/blob/a7937084d4438e8e353ede38938fdea9a08cdf4e/src/core/economy/Contracts.ts#L487-L506) · [L543-556](https://github.com/xandru582/Bal-Tycoon-Online/blob/a7937084d4438e8e353ede38938fdea9a08cdf4e/src/core/economy/Contracts.ts#L543-L556)

### Cimulity · Web · A

[zeikar/cimulity](https://github.com/zeikar/cimulity/tree/efc2aba82be962f485315305273592a922dfb941) · `efc2aba82be9` · [项目说明](https://github.com/zeikar/cimulity/blob/efc2aba82be962f485315305273592a922dfb941/README.md#L1-L10) · [MIT](https://github.com/zeikar/cimulity/blob/efc2aba82be962f485315305273592a922dfb941/LICENSE#L1-L3)

- **观察**　`computeLaborMarket` 按固定来源顺序寻找有剩余职位的道路节点，按跳数再按节点编号分配，近点满额后才向远处分流。
- **对照**　从纯最近改为按剩余岗位分流，路程略长却可减少拥堵。
- **验收**　近岛1位、远岛2位，派2人应各1人。把近岛容量改为2后两人都去近岛。
- **边界**　仅确认仓内许可正文，不推定图像、声音、字体、第三方依赖或商标已获授权。
- **定位**　[game/core/laborMarket.ts L174-191](https://github.com/zeikar/cimulity/blob/efc2aba82be962f485315305273592a922dfb941/game/core/laborMarket.ts#L174-L191) · [L120-125](https://github.com/zeikar/cimulity/blob/efc2aba82be962f485315305273592a922dfb941/game/core/laborMarket.ts#L120-L125) · [L141-158](https://github.com/zeikar/cimulity/blob/efc2aba82be962f485315305273592a922dfb941/game/core/laborMarket.ts#L141-L158)

### Dangerous Delivery · Godot · A

[zees-games/mg-dangerous-delivery](https://github.com/zees-games/mg-dangerous-delivery/tree/5f53b172c0a8740850da4f97dd3a326c3ad010b8) · `5f53b172c0a8` · [项目说明](https://github.com/zees-games/mg-dangerous-delivery/blob/5f53b172c0a8740850da4f97dd3a326c3ad010b8/README.md#L3-L15) · [MIT](https://github.com/zees-games/mg-dangerous-delivery/blob/5f53b172c0a8740850da4f97dd3a326c3ad010b8/LICENSE#L1-L3)

- **观察**　`pay_now` 零跌落且零跳段才获得完整奖励。每次跳段在脚本缺省值下扣0.25倍率，扣后不低于0。
- **对照**　允许跳过一个中转点节时，但取消完整奖励，防止捷径没有代价。
- **验收**　固定货况，分别跳0、1、4次，核对完整奖励条件与非负下限。
- **边界**　仅核当前开放客户端，不假设网站后端同样开放。
- **定位**　[game/dd_trip.gd L132-148](https://github.com/zees-games/mg-dangerous-delivery/blob/5f53b172c0a8740850da4f97dd3a326c3ad010b8/game/dd_trip.gd#L132-L148) · [game/dd_config.gd L63-76](https://github.com/zees-games/mg-dangerous-delivery/blob/5f53b172c0a8740850da4f97dd3a326c3ad010b8/game/dd_config.gd#L63-L76) · [L34](https://github.com/zees-games/mg-dangerous-delivery/blob/5f53b172c0a8740850da4f97dd3a326c3ad010b8/game/dd_config.gd#L34)

### Cypress Motel · Godot · A

[ObsidianBlk/TheMotel](https://github.com/ObsidianBlk/TheMotel/tree/a6c436d512a5d696da34e763e7d12a8f54701f4c) · `a6c436d512a5` · [项目说明](https://github.com/ObsidianBlk/TheMotel/blob/a6c436d512a5d696da34e763e7d12a8f54701f4c/README.md#L3-L13) · [MIT](https://github.com/ObsidianBlk/TheMotel/blob/a6c436d512a5d696da34e763e7d12a8f54701f4c/LICENSE.md#L1-L3)

- **观察**　`_on_clock_tick` 局内到6点检查空调与灯的未处理故障数，合计超过3失败。按索引加入，恢复后移除。
- **对照**　从累计故障改成结账时的未结单数，允许补救但不再反映早期等待。
- **验收**　4个不同问题修好1个，与同一问题报4次区分。核对3和4的边界。
- **边界**　角色模型、音乐、效果音需逐项复核，未使用。
- **定位**　[scenes/the_motel/the_motel.gd L126-154](https://github.com/ObsidianBlk/TheMotel/blob/a6c436d512a5d696da34e763e7d12a8f54701f4c/scenes/the_motel/the_motel.gd#L126-L154)

### The Dragon Valley · Unity · A

[kmh00047/The-Dragon-Valley](https://github.com/kmh00047/The-Dragon-Valley/tree/740be479a55a639353993001beb07701073c869c) · `740be479a55a` · [项目说明](https://github.com/kmh00047/The-Dragon-Valley/blob/740be479a55a639353993001beb07701073c869c/README.md#L14-L19) · [MIT](https://github.com/kmh00047/The-Dragon-Valley/blob/740be479a55a639353993001beb07701073c869c/LICENSE#L1-L3)

- **观察**　`VillagerAgent.GatherResource` 按种类找近点，采集后返仓才入账。采集预制体速度2.5单位每秒、采集10秒，木材节点总量150、每次5。
- **对照**　分开取货和到仓，改长回程便会延后可用库存，不能用直线距离冒充实际路长。
- **验收**　只加长返程，核对采集时点不变、入账推迟。多人同时抢末批还需额外验预留。
- **边界**　作者列出自制和外部画面，Unity 与素材不在本次授权结论内。
- **定位**　[Assets/__Scripts/GamePlay/VillagerAgent.cs L78-115](https://github.com/kmh00047/The-Dragon-Valley/blob/740be479a55a639353993001beb07701073c869c/Assets/__Scripts/GamePlay/VillagerAgent.cs#L78-L115) · [L46-74](https://github.com/kmh00047/The-Dragon-Valley/blob/740be479a55a639353993001beb07701073c869c/Assets/__Scripts/GamePlay/VillagerAgent.cs#L46-L74) · [Assets/__Scripts/_Game Management/ResourceManager.cs L48-72](https://github.com/kmh00047/The-Dragon-Valley/blob/740be479a55a639353993001beb07701073c869c/Assets/__Scripts/_Game%20Management/ResourceManager.cs#L48-L72) · [Assets/Prefabs/Wood Cutter.prefab L102-108](https://github.com/kmh00047/The-Dragon-Valley/blob/740be479a55a639353993001beb07701073c869c/Assets/Prefabs/Wood%20Cutter.prefab#L102-L108) · [Assets/__Scripts/GamePlay/VillagerAgent.cs.meta L2](https://github.com/kmh00047/The-Dragon-Valley/blob/740be479a55a639353993001beb07701073c869c/Assets/__Scripts/GamePlay/VillagerAgent.cs.meta#L2) · [Assets/Prefabs/Wood.prefab L105-106](https://github.com/kmh00047/The-Dragon-Valley/blob/740be479a55a639353993001beb07701073c869c/Assets/Prefabs/Wood.prefab#L105-L106)

## 轻量生产链

### Evolve · Web · A

[pmotschmann/Evolve](https://github.com/pmotschmann/Evolve/tree/3436358dcd03d9f9e071d51ea071e0a78c0322e4) · `3436358dcd03` · [项目说明](https://github.com/pmotschmann/Evolve/blob/3436358dcd03d9f9e071d51ea071e0a78c0322e4/README.md#L1-L9) · [MPL-2.0](https://github.com/pmotschmann/Evolve/blob/3436358dcd03d9f9e071d51ea071e0a78c0322e4/LICENSE#L1-L3)

- **观察**　`tradeSellPrice` 售出价初始除数为4，多种修正叠加。码头数每座贡献0.01的同项乘数增量，最终保留一位小数。
- **对照**　把一次性扩仓与持续售价加成分开，短局可能回不了本。
- **验收**　锁定其他项，比较0座和2座时取整前倍率，重复卖货不应重复增建。
- **边界**　仅确认仓内许可正文，不推定图像、声音、字体、第三方依赖或商标已获授权。
- **定位**　[src/resources.js L1960-1982](https://github.com/pmotschmann/Evolve/blob/3436358dcd03d9f9e071d51ea071e0a78c0322e4/src/resources.js#L1960-L1982) · [L1999-2002](https://github.com/pmotschmann/Evolve/blob/3436358dcd03d9f9e071d51ea071e0a78c0322e4/src/resources.js#L1999-L2002)

### Trimps · Web · A

[Trimps/Trimps.github.io](https://github.com/Trimps/Trimps.github.io/tree/b9edb1dfee270ebf81bef8d934dc71276bf8d963) · `b9edb1dfee27` · [项目说明](https://github.com/Trimps/Trimps.github.io/blob/b9edb1dfee270ebf81bef8d934dc71276bf8d963/README.md#L1) · [GPL-2.0 许可正文](https://github.com/Trimps/Trimps.github.io/blob/b9edb1dfee270ebf81bef8d934dc71276bf8d963/license.txt#L1-L3)

- **观察**　`craftBuildings` 有建造队列才启动。常规推进量按自动修正与玩家协助之和除以设置中的速度基数计算。
- **对照**　空闲产线和手动协助分开调，手动提速会占用采集机会。
- **验收**　关自动且不协助时停工，启用任一后剩余量递减，空队列不得生产品。
- **边界**　仅确认仓内许可正文，不推定图像、声音、字体、第三方依赖或商标已获授权。
- **定位**　[main.js L4897-4922](https://github.com/Trimps/Trimps.github.io/blob/b9edb1dfee270ebf81bef8d934dc71276bf8d963/main.js#L4897-L4922) · [index.html L366-382](https://github.com/Trimps/Trimps.github.io/blob/b9edb1dfee270ebf81bef8d934dc71276bf8d963/index.html#L366-L382)

### Naev · C · A

[naev/naev](https://github.com/naev/naev/tree/7dfea56b50406a8983c048dc23b1fcd7cdfc6399) · `7dfea56b5040` · [项目说明](https://github.com/naev/naev/blob/7dfea56b50406a8983c048dc23b1fcd7cdfc6399/Readme.md#L1-L12) · [GPL-3.0，部分贡献可选后续版本](https://github.com/naev/naev/blob/7dfea56b50406a8983c048dc23b1fcd7cdfc6399/LICENSE#L1-L8)

- **观察**　`economy_getPriceAtTime` 一般商品价格叠加两个不同周期的变化，结果四舍五入且至少1信用点。引用价、固定价另走分支。
- **对照**　小局只给可预见的高低两期，囤货可多赚但多压一格库存。
- **验收**　用固定商品做对照，跨同一周期波动商品复位，固定商品不跟随。
- **边界**　GitHub 为公开镜像，按锁定版本记录。部分源文件和供应商库例外，媒体许可另核。
- **定位**　[src/economy.c L143-151](https://github.com/naev/naev/blob/7dfea56b50406a8983c048dc23b1fcd7cdfc6399/src/economy.c#L143-L151) · [L87-106](https://github.com/naev/naev/blob/7dfea56b50406a8983c048dc23b1fcd7cdfc6399/src/economy.c#L87-L106)

### 3DP Tycoon · Web · A

[TheBooleanJulian/3dp-tycoon](https://github.com/TheBooleanJulian/3dp-tycoon/tree/b22baddad08dcd1b9c8d44e27cacdd3843d49dc5) · `b22baddad08d` · [项目说明](https://github.com/TheBooleanJulian/3dp-tycoon/blob/b22baddad08dcd1b9c8d44e27cacdd3843d49dc5/README.md#L14-L16) · [AGPL-3.0，另售商业许可](https://github.com/TheBooleanJulian/3dp-tycoon/blob/b22baddad08dcd1b9c8d44e27cacdd3843d49dc5/LICENSE#L1-L3)

- **观察**　`tryStartPrint` 检查主色和所有辅色克数后才逐项扣料，开印即标记工作。
- **对照**　先检查整份配方再预扣，能避免半扣，取消时必须另定退料规则。
- **验收**　仅缺最后一色，其他库存不动。补足后开工仅扣一次。
- **边界**　另有商业许可与商标政策，未购买，未取得其品牌或图像。
- **定位**　[game.js L726-741](https://github.com/TheBooleanJulian/3dp-tycoon/blob/b22baddad08dcd1b9c8d44e27cacdd3843d49dc5/game.js#L726-L741)

### El Almojarife · Web · A

[HALCONDEORO/almojarife-game](https://github.com/HALCONDEORO/almojarife-game/tree/d26763a28ce413f64fb2d5fadec2942b691f1d23) · `d26763a28ce4` · [项目说明](https://github.com/HALCONDEORO/almojarife-game/blob/d26763a28ce413f64fb2d5fadec2942b691f1d23/README.md#L3-L6) · [MIT](https://github.com/HALCONDEORO/almojarife-game/blob/d26763a28ce413f64fb2d5fadec2942b691f1d23/LICENSE#L1-L3)

- **观察**　`price` 缺省弹性0.6，目标库存与至少1单位现货的比值参与倍率，限制在0.4至3倍后取整。
- **对照**　收窄价格倍率可缓和短缺暴利，也削弱择时意义。
- **验收**　现货为0、等于目标、远超目标三次报价均有限，等于目标时回到基准。
- **边界**　README 对代码和游戏数据列 MIT，对原创画面和文档另列 CC BY 4.0，第三方另查。
- **定位**　[src/sim/market.mjs L33-37](https://github.com/HALCONDEORO/almojarife-game/blob/d26763a28ce413f64fb2d5fadec2942b691f1d23/src/sim/market.mjs#L33-L37)

### Openpolis · Web · A

[cbulock/townward](https://github.com/cbulock/townward/tree/d066b1b8dcdbf40bffa09320e56696845b421ed9) · `d066b1b8dcdb` · [项目说明](https://github.com/cbulock/townward/blob/d066b1b8dcdbf40bffa09320e56696845b421ed9/README.md#L3-L8) · [MIT](https://github.com/cbulock/townward/blob/d066b1b8dcdbf40bffa09320e56696845b421ed9/LICENSE#L1-L3)

- **观察**　`MaterialStock.take` 启用材料规则时按吨算缺口，超过当日剩余进口额度就等待，否则补缺并记费用后消耗。
- **对照**　进口额度从1调到2吨，减少停工但可能花光预算。
- **验收**　差2吨而额度仅1时不得半扣，升到2后当日额度和资金同步减少。
- **边界**　仅确认仓内许可正文，不推定图像、声音、字体、第三方依赖或商标已获授权。
- **定位**　[src/sim/systems/materials.ts L62-85](https://github.com/cbulock/townward/blob/d066b1b8dcdbf40bffa09320e56696845b421ed9/src/sim/systems/materials.ts#L62-L85)

### Rebirth: Break the Box · Godot · A

[Neil2222/rebirth](https://github.com/Neil2222/rebirth/tree/e14e650ff431a20cc44fe1559f2fd466cd722c11) · `e14e650ff431` · [项目说明](https://github.com/Neil2222/rebirth/blob/e14e650ff431a20cc44fe1559f2fd466cd722c11/README.md#L1-L4) · [MIT](https://github.com/Neil2222/rebirth/blob/e14e650ff431a20cc44fe1559f2fd466cd722c11/LICENSE#L1-L3)

- **观察**　`UpdateFabrication` 队首材料检查容差0.5千克。支付后按时间和供电推进，输出堵塞保留付款标记，下一次仅重试出货。
- **对照**　分开预扣和交付，堵住出口不重复扣料，代价是增加待交库存。
- **验收**　关出口两拍后再开，记录扣料次数和成品件数均为1。
- **边界**　仅确认仓内许可正文，不推定图像、声音、字体、第三方依赖或商标已获授权。
- **定位**　[src/Building/BlockGrid.Fabrication.cs L102-139](https://github.com/Neil2222/rebirth/blob/e14e650ff431a20cc44fe1559f2fd466cd722c11/src/Building/BlockGrid.Fabrication.cs#L102-L139) · [L23-24](https://github.com/Neil2222/rebirth/blob/e14e650ff431a20cc44fe1559f2fd466cd722c11/src/Building/BlockGrid.Fabrication.cs#L23-L24) · [L47-54](https://github.com/Neil2222/rebirth/blob/e14e650ff431a20cc44fe1559f2fd466cd722c11/src/Building/BlockGrid.Fabrication.cs#L47-L54)

### Cook or Cooked · Godot · B

[A-Aquiro/Cook-or-Cooked](https://github.com/A-Aquiro/Cook-or-Cooked/tree/38d1aa8f2196a5c0ea8a0685db32e3ca56c86861) · `38d1aa8f2196` · [项目说明](https://github.com/A-Aquiro/Cook-or-Cooked/blob/38d1aa8f2196a5c0ea8a0685db32e3ca56c86861/README.md#L3-L13) · [MIT](https://github.com/A-Aquiro/Cook-or-Cooked/blob/38d1aa8f2196a5c0ea8a0685db32e3ca56c86861/LICENSE#L1-L3)

- **观察**　`_pick_weighted_ingredient_name` 每种未满足的食材放入3份权重，已齐各1份，暂停或容器满停供。缺的数量不改变单种权重。
- **对照**　增大缺料权重能减轻卡单，过高会削弱预备下一单的价值。
- **验收**　仅两种且一缺一齐时权重3比1，仍可抽到已齐项，不能保证下一抽必补。
- **边界**　根 MIT 署名与仓主不同，未核完整权利链，不建议复用文件。
- **定位**　[Scripts/ingredient_manager.gd L61-100](https://github.com/A-Aquiro/Cook-or-Cooked/blob/38d1aa8f2196a5c0ea8a0685db32e3ca56c86861/Scripts/ingredient_manager.gd#L61-L100)

## 推理与证据

### Casefile · Web · A

[TobilobaLucas/casefile](https://github.com/TobilobaLucas/casefile/tree/b74d9cf21633a678a1df80f16507f50e8e450300) · `b74d9cf21633` · [项目说明](https://github.com/TobilobaLucas/casefile/blob/b74d9cf21633a678a1df80f16507f50e8e450300/README.md#L31-L46) · [MIT](https://github.com/TobilobaLucas/casefile/blob/b74d9cf21633a678a1df80f16507f50e8e450300/LICENSE#L1-L3)

- **观察**　`GameService / accuse` 多人逻辑要求目标已询问，恰好两条不同且查过的证据。无序集合和对象均正确才成立，完整误判达3次终止。
- **对照**　缺证回到空槽，完整误判才付代价。减少误触惩罚，仍需防乱试。
- **验收**　同一编号重复两次、未检查的编号、两条有效证据但地点错分别判定。只在最后一组计完整误判。
- **边界**　单人演示与多人玩法只计一个游戏，以服务端逻辑为主。
- **定位**　[backend/src/main/java/dev/casefile/GameService.java L137-159](https://github.com/TobilobaLucas/casefile/blob/b74d9cf21633a678a1df80f16507f50e8e450300/backend/src/main/java/dev/casefile/GameService.java#L137-L159) · [src/game/demo.ts L53-61](https://github.com/TobilobaLucas/casefile/blob/b74d9cf21633a678a1df80f16507f50e8e450300/src/game/demo.ts#L53-L61)

### RoC-eX · Godot · A

[FARSCOPE-UKRAS-Festival-Game-Dev/Robot-Explore-Game](https://github.com/FARSCOPE-UKRAS-Festival-Game-Dev/Robot-Explore-Game/tree/3a485ce8530bac913720eea12ef02c6732dfa2c7) · `3a485ce8530b` · [项目说明](https://github.com/FARSCOPE-UKRAS-Festival-Game-Dev/Robot-Explore-Game/blob/3a485ce8530bac913720eea12ef02c6732dfa2c7/README.md#L12-L14) · [MIT](https://github.com/FARSCOPE-UKRAS-Festival-Game-Dev/Robot-Explore-Game/blob/3a485ce8530bac913720eea12ef02c6732dfa2c7/LICENSE#L1-L3)

- **观察**　`MultiObjective.on_component_complete` 默认全部子目标，支持设总数阈值，完成后禁用子项。剩1项时可关闭未完成项的结束对白。
- **对照**　把多地点收集改成任取两项可减步数，但证据关联必须另验。
- **验收**　三取二按不同顺序达标都只完成一次，重复编号不能替代两条证据。
- **边界**　原作者在说明中要求保留作品链接，见项目说明。
- **定位**　[Scripting/MissionSystem/MultiObjective.gd L48-69](https://github.com/FARSCOPE-UKRAS-Festival-Game-Dev/Robot-Explore-Game/blob/3a485ce8530bac913720eea12ef02c6732dfa2c7/Scripting/MissionSystem/MultiObjective.gd#L48-L69) · [L22-41](https://github.com/FARSCOPE-UKRAS-Festival-Game-Dev/Robot-Explore-Game/blob/3a485ce8530bac913720eea12ef02c6732dfa2c7/Scripting/MissionSystem/MultiObjective.gd#L22-L41)

### Cold Truth · Web · A

[elliefox-ai/cold-truth](https://github.com/elliefox-ai/cold-truth/tree/deb60295980f6cdf06c4b26f2e0d0e31f47802b8) · `deb60295980f` · [项目说明](https://github.com/elliefox-ai/cold-truth/blob/deb60295980f6cdf06c4b26f2e0d0e31f47802b8/README.md#L1-L5) · [MIT](https://github.com/elliefox-ai/cold-truth/blob/deb60295980f6cdf06c4b26f2e0d0e31f47802b8/LICENSE#L1-L3)

- **观察**　`investigate / requires_clue` 同地点仅取第一条前提全满足的未查线索。查得一条才增1回合，仍有未解锁内容时可给提示。
- **对照**　前提未齐给缺口提示并留在现场，降低盲搜成本，也要避免直接泄露答案。
- **验收**　在同处先查、补前提再查、重复查。仅实际新增证据耗回合。
- **边界**　仅确认仓内许可正文，不推定图像、声音、字体、第三方依赖或商标已获授权。
- **定位**　[server.py L84-121](https://github.com/elliefox-ai/cold-truth/blob/deb60295980f6cdf06c4b26f2e0d0e31f47802b8/server.py#L84-L121) · [L158-189](https://github.com/elliefox-ai/cold-truth/blob/deb60295980f6cdf06c4b26f2e0d0e31f47802b8/server.py#L158-L189) · [L287-303](https://github.com/elliefox-ai/cold-truth/blob/deb60295980f6cdf06c4b26f2e0d0e31f47802b8/server.py#L287-L303)

### 0h h1 · Web · B

[florisluiten/0hh1](https://github.com/florisluiten/0hh1/tree/25910e580d6ea6bc1dfbfd29b2637e47844a96f9) · `25910e580d6e` · [项目说明](https://github.com/florisluiten/0hh1/blob/25910e580d6ea6bc1dfbfd29b2637e47844a96f9/README.md#L1-L4) · [MIT](https://github.com/florisluiten/0hh1/blob/25910e580d6ea6bc1dfbfd29b2637e47844a96f9/LICENSE#L1-L3)

- **观察**　`isValid / getWrongTiles` 局部合法检查涉及连续同色、单色数量和完整行列重复。终局还要满盘并与保存的解核对。
- **对照**　将局部合法和完整证明分开，能即时纠错，但局部条件不能充当唯一解证明。
- **验收**　有空格、填满但冲突、完整一致各验一次，只有最后状态结算。
- **边界**　作者署名 Q42，仓主为 florisluiten。未确认当前官方主仓，只计这一个实现。
- **定位**　[js/grid.js L427-460](https://github.com/florisluiten/0hh1/blob/25910e580d6ea6bc1dfbfd29b2637e47844a96f9/js/grid.js#L427-L460) · [L466-513](https://github.com/florisluiten/0hh1/blob/25910e580d6ea6bc1dfbfd29b2637e47844a96f9/js/grid.js#L466-L513) · [L624-633](https://github.com/florisluiten/0hh1/blob/25910e580d6ea6bc1dfbfd29b2637e47844a96f9/js/grid.js#L624-L633) · [js/game.js L458-467](https://github.com/florisluiten/0hh1/blob/25910e580d6ea6bc1dfbfd29b2637e47844a96f9/js/game.js#L458-L467)

### Crypt Raider · UE5 · A

[KARNB24/CryptRaider](https://github.com/KARNB24/CryptRaider/tree/71b4bfb8027d35c8561cf422a57ef73714196e37) · `71b4bfb8027d` · [项目说明](https://github.com/KARNB24/CryptRaider/blob/71b4bfb8027d35c8561cf422a57ef73714196e37/README.md#L1-L3) · [MIT](https://github.com/KARNB24/CryptRaider/blob/71b4bfb8027d35c8561cf422a57ef73714196e37/LICENSE#L1-L3)

- **观察**　`UTriggerComponent` 候选物要符合标签且不处于抓取状态，满足才触发移动条件。
- **对照**　由擦过即触发改成松手落位才成立，避免误触但多一次确认。
- **验收**　同一对象经过、悬停、松开三种状态，只在有效落位触发。
- **边界**　仓内作者代码与 Unreal 引擎、关卡、资源包授权分离。
- **定位**　[CryptRaider/Source/CryptRaider/TriggerComponent.cpp L27-48](https://github.com/KARNB24/CryptRaider/blob/71b4bfb8027d35c8561cf422a57ef73714196e37/CryptRaider/Source/CryptRaider/TriggerComponent.cpp#L27-L48) · [L60-70](https://github.com/KARNB24/CryptRaider/blob/71b4bfb8027d35c8561cf422a57ef73714196e37/CryptRaider/Source/CryptRaider/TriggerComponent.cpp#L60-L70)

### Detective 96 · Unity · A

[miventech/Detective-96-Unity-Game-2D](https://github.com/miventech/Detective-96-Unity-Game-2D/tree/6f9d55e8032fdee063baa005a3abdac22dc91c06) · `6f9d55e8032f` · [项目说明](https://github.com/miventech/Detective-96-Unity-Game-2D/blob/6f9d55e8032fdee063baa005a3abdac22dc91c06/README.md#L15-L29) · [MIT](https://github.com/miventech/Detective-96-Unity-Game-2D/blob/6f9d55e8032fdee063baa005a3abdac22dc91c06/LICENSE#L1-L3)

- **观察**　`InitBusqueda / TimeLoop` 场景给15次、半径1.35引擎单位。每次有额度时搜范围内全部隐藏项，空搜也扣1次。每15游戏秒推进10局内分钟，跨整点恢复一次。
- **对照**　增加搜索半径可省步但会降低定位难度。空搜是否耗次须先告知。
- **验收**　半径外、半径内两件、余次为0分别验证扣次与发现数。不要把这些次数套给读票题。
- **边界**　Unity 工程脚本及序列化数值，未用引擎、插件、字体或音乐。
- **定位**　[Assets/Libs/SistemaDeEvidencia/BuscadorEvidencia.cs L28-46](https://github.com/miventech/Detective-96-Unity-Game-2D/blob/6f9d55e8032fdee063baa005a3abdac22dc91c06/Assets/Libs/SistemaDeEvidencia/BuscadorEvidencia.cs#L28-L46) · [Assets/Tiempo.cs L21-37](https://github.com/miventech/Detective-96-Unity-Game-2D/blob/6f9d55e8032fdee063baa005a3abdac22dc91c06/Assets/Tiempo.cs#L21-L37) · [Assets/Scenes/HouseDetect.unity L41165-41168](https://github.com/miventech/Detective-96-Unity-Game-2D/blob/6f9d55e8032fdee063baa005a3abdac22dc91c06/Assets/Scenes/HouseDetect.unity#L41165-L41168) · [L58285-58289](https://github.com/miventech/Detective-96-Unity-Game-2D/blob/6f9d55e8032fdee063baa005a3abdac22dc91c06/Assets/Scenes/HouseDetect.unity#L58285-L58289) · [Assets/Libs/SistemaDeEvidencia/EvidenciaHidden.cs L15-19](https://github.com/miventech/Detective-96-Unity-Game-2D/blob/6f9d55e8032fdee063baa005a3abdac22dc91c06/Assets/Libs/SistemaDeEvidencia/EvidenciaHidden.cs#L15-L19)

## 即时演奏

### CodeBeat · Web · A

[dFLPp/codebeat](https://github.com/dFLPp/codebeat/tree/18efc8be9dd62ff4729d57415252ee56cf71214d) · `18efc8be9dd6` · [项目说明](https://github.com/dFLPp/codebeat/blob/18efc8be9dd62ff4729d57415252ee56cf71214d/README.md#L1-L5) · [MIT](https://github.com/dFLPp/codebeat/blob/18efc8be9dd62ff4729d57415252ee56cf71214d/LICENSE#L1-L3)

- **观察**　`gradeForError` 对正负偏差取绝对值，40、80、120毫秒半窗含边界。更远返回空判定。
- **对照**　扩大外窗能收回晚按，但相邻音符要限制一次消费。
- **验收**　输入正负120和121毫秒。前者有级别，后者该函数无结果，不直接等同断连。
- **边界**　内附曲目 README 提及 CC BY 4.0，录音、片段和编辑器依赖均不纳入。
- **定位**　[src/game/judge.ts L3-17](https://github.com/dFLPp/codebeat/blob/18efc8be9dd62ff4729d57415252ee56cf71214d/src/game/judge.ts#L3-L17)

### Pianotes · Web · T

[Sourish25/Pianotes](https://github.com/Sourish25/Pianotes/tree/0773d9dd1dff3ac3c846c3c61909ca0f2aa57759) · `0773d9dd1dff` · [项目说明](https://github.com/Sourish25/Pianotes/blob/0773d9dd1dff3ac3c846c3c61909ca0f2aa57759/README.md#L18) · [MIT](https://github.com/Sourish25/Pianotes/blob/0773d9dd1dff3ac3c846c3c61909ca0f2aa57759/LICENSE#L1-L3)

- **观察**　`evaluateStrikeTiming` 钢琴应用的评分分区先判±30、±70毫秒，再判早150、晚200毫秒，两侧宽度不同。
- **对照**　比较对称与偏晚容忍窗口，可救晚按但过宽会挤到下一拍。
- **验收**　同样绝对偏差170毫秒，早按错过、晚按仍在末档。
- **边界**　钢琴练习应用含计分机制，不算游戏。MIDI、声音、字体需另审。
- **定位**　[src/utils/scoringSystem.ts L25-41](https://github.com/Sourish25/Pianotes/blob/0773d9dd1dff3ac3c846c3c61909ca0f2aa57759/src/utils/scoringSystem.ts#L25-L41) · [L3-16](https://github.com/Sourish25/Pianotes/blob/0773d9dd1dff3ac3c846c3c61909ca0f2aa57759/src/utils/scoringSystem.ts#L3-L16)

### Polyrhythmia · Godot · A

[taylorbrook/polyrhythmia](https://github.com/taylorbrook/polyrhythmia/tree/f9fdd84eb647838044820d2b08ac76a0e51954bc) · `f9fdd84eb647` · [项目说明](https://github.com/taylorbrook/polyrhythmia/blob/f9fdd84eb647838044820d2b08ac76a0e51954bc/README.md#L5-L8) · [MIT](https://github.com/taylorbrook/polyrhythmia/blob/f9fdd84eb647838044820d2b08ac76a0e51954bc/LICENSE#L1-L3)

- **观察**　`Rhythm3d._physics_process` 累计秒数乘每秒拍数后取整并按拍数取余。拍号变化才更新标签，播放开关开启时才播对应声音。
- **对照**　画面与拍号共用一条时间轴，低帧率跨多拍时须另定漏拍策略。
- **验收**　同一拍内重复更新不得重播，跨拍及一轮回到首拍时记录触发次数。
- **边界**　仅确认仓内许可正文，不推定图像、声音、字体、第三方依赖或商标已获授权。
- **定位**　[scripts/Rhythm3d.gd L20-31](https://github.com/taylorbrook/polyrhythmia/blob/f9fdd84eb647838044820d2b08ac76a0e51954bc/scripts/Rhythm3d.gd#L20-L31)

### PULSEGRID · Web · A

[ctbot000/rhythm-game](https://github.com/ctbot000/rhythm-game/tree/1a42d2e082cdf3890b4fca886484973db49df0e2) · `1a42d2e082cd` · [项目说明](https://github.com/ctbot000/rhythm-game/blob/1a42d2e082cdf3890b4fca886484973db49df0e2/README.md#L1-L5) · [MIT](https://github.com/ctbot000/rhythm-game/blob/1a42d2e082cdf3890b4fca886484973db49df0e2/LICENSE#L1-L3)

- **观察**　`_release / HOLD_TICK_GRACE` 长音尾部有0.12秒提前松开容差，在容差内完成，过早松开中断。
- **对照**　单独调尾部容差，照顾松手延迟，但过宽会让短按替代长按。
- **验收**　分别提前119与121毫秒松手，记录长音成立与中断，短触不得吃完长音。
- **边界**　仅确认仓内许可正文，不推定图像、声音、字体、第三方依赖或商标已获授权。
- **定位**　[js/game.js L308-313](https://github.com/ctbot000/rhythm-game/blob/1a42d2e082cdf3890b4fca886484973db49df0e2/js/game.js#L308-L313) · [L28](https://github.com/ctbot000/rhythm-game/blob/1a42d2e082cdf3890b4fca886484973db49df0e2/js/game.js#L28) · [L144](https://github.com/ctbot000/rhythm-game/blob/1a42d2e082cdf3890b4fca886484973db49df0e2/js/game.js#L144) · [L396](https://github.com/ctbot000/rhythm-game/blob/1a42d2e082cdf3890b4fca886484973db49df0e2/js/game.js#L396)

## 剧情状态

### Coming Out Simulator 2014 · Web · A

[ncase/coming-out-simulator-2014](https://github.com/ncase/coming-out-simulator-2014/tree/69918f33e749117586ebd0fb57d9ec6ab047e7a3) · `69918f33e749` · [项目说明](https://github.com/ncase/coming-out-simulator-2014/blob/69918f33e749117586ebd0fb57d9ec6ab047e7a3/README.md#L1-L4) · [Unlicense，说明另列 CC0](https://github.com/ncase/coming-out-simulator-2014/blob/69918f33e749117586ebd0fb57d9ec6ab047e7a3/UNLICENSE#L1-L3)

- **观察**　`studying_subject / Grades_Start` 两轮相同主题的答案顺序不同，保存语义值。前后不符会置矛盾标志，已有其他矛盾时有后续追问。
- **对照**　把记录从按钮位置改成事实编号，重排不会误报，需维护事实映射。
- **验收**　只换选项顺序仍选同一事实，应一致。位置不变但改事实时才报冲突。
- **边界**　只用事实标志原理，半自传内容、音效和图像均不复用。
- **定位**　[js/game/dinner_2.js L344-362](https://github.com/ncase/coming-out-simulator-2014/blob/69918f33e749117586ebd0fb57d9ec6ab047e7a3/js/game/dinner_2.js#L344-L362) · [L65-73](https://github.com/ncase/coming-out-simulator-2014/blob/69918f33e749117586ebd0fb57d9ec6ab047e7a3/js/game/dinner_2.js#L65-L73) · [L324-332](https://github.com/ncase/coming-out-simulator-2014/blob/69918f33e749117586ebd0fb57d9ec6ab047e7a3/js/game/dinner_2.js#L324-L332) · [js/game/dinner_5.js L110-122](https://github.com/ncase/coming-out-simulator-2014/blob/69918f33e749117586ebd0fb57d9ec6ab047e7a3/js/game/dinner_5.js#L110-L122)

### 六合奏 · RenPy · A

[cuiocuio/six-harmonies](https://github.com/cuiocuio/six-harmonies/tree/dac89ea6641904fc4d177fe477e6163897e0ab3c) · `dac89ea66419` · [项目说明](https://github.com/cuiocuio/six-harmonies/blob/dac89ea6641904fc4d177fe477e6163897e0ab3c/README.md#L3) · [MulanPSL-2.0](https://github.com/cuiocuio/six-harmonies/blob/dac89ea6641904fc4d177fe477e6163897e0ab3c/LICENSE#L1-L3)

- **观察**　`timed_choice / team_cohesion_score` 三次选择各6秒，分别可增1、不变或超时减1，累计至少2、0至1、负值走不同结局。
- **对照**　将硬超时改成扣一档，保留故事进展，迟疑会改变后续选项。
- **验收**　前两次均加1，最后一次不变和超时分别落在2与1，走向应不同。
- **边界**　第三方音轨与字体在说明中明确另计。
- **定位**　[game/chapter4.rpy L667-708](https://github.com/cuiocuio/six-harmonies/blob/dac89ea6641904fc4d177fe477e6163897e0ab3c/game/chapter4.rpy#L667-L708) · [game/screens.rpy L210-222](https://github.com/cuiocuio/six-harmonies/blob/dac89ea6641904fc4d177fe477e6163897e0ab3c/game/screens.rpy#L210-L222) · [L245-246](https://github.com/cuiocuio/six-harmonies/blob/dac89ea6641904fc4d177fe477e6163897e0ab3c/game/screens.rpy#L245-L246) · [game/chapter2.rpy L692-711](https://github.com/cuiocuio/six-harmonies/blob/dac89ea6641904fc4d177fe477e6163897e0ab3c/game/chapter2.rpy#L692-L711) · [game/chapter3.rpy L226-245](https://github.com/cuiocuio/six-harmonies/blob/dac89ea6641904fc4d177fe477e6163897e0ab3c/game/chapter3.rpy#L226-L245)

### Adventures With Anxiety! · Web · A

[ncase/anxiety](https://github.com/ncase/anxiety/tree/ba2421f7bc46125f0fedfebcc3171c73ef0e01f4) · `ba2421f7bc46` · [项目说明](https://github.com/ncase/anxiety/blob/ba2421f7bc46125f0fedfebcc3171c73ef0e01f4/README.md#L3-L11) · [CC0-1.0](https://github.com/ncase/anxiety/blob/ba2421f7bc46125f0fedfebcc3171c73ef0e01f4/LICENSE.txt#L1-L3)

- **观察**　`a4_fears_discussed` 三个话题分开记布尔状态及已谈数量。未满时仅列未谈项或提前离开，满3转场。
- **对照**　把固定三问改成自选顺序，提前离开能省步但失去补证。
- **验收**　两条不同顺序抵达相同已谈集合，可选项应一致，重复话题不能刷进度。
- **边界**　原作部分声明 CC0，说明列有受版权约束的音频，不复用。
- **定位**　[scenes/act4.md L1495-1527](https://github.com/ncase/anxiety/blob/ba2421f7bc46125f0fedfebcc3171c73ef0e01f4/scenes/act4.md#L1495-L1527) · [L443-460](https://github.com/ncase/anxiety/blob/ba2421f7bc46125f0fedfebcc3171c73ef0e01f4/scenes/act4.md#L443-L460) · [L849-850](https://github.com/ncase/anxiety/blob/ba2421f7bc46125f0fedfebcc3171c73ef0e01f4/scenes/act4.md#L849-L850) · [L1144-1145](https://github.com/ncase/anxiety/blob/ba2421f7bc46125f0fedfebcc3171c73ef0e01f4/scenes/act4.md#L1144-L1145)

### recurse · C++ · A

[AXaViaN/recurse_gmtk2025](https://github.com/AXaViaN/recurse_gmtk2025/tree/6bbd9fb47d7382495a0b037517fceff889520485) · `6bbd9fb47d73` · [项目说明](https://github.com/AXaViaN/recurse_gmtk2025/blob/6bbd9fb47d7382495a0b037517fceff889520485/README.md#L5-L18) · [MIT](https://github.com/AXaViaN/recurse_gmtk2025/blob/6bbd9fb47d7382495a0b037517fceff889520485/LICENSE#L1-L3)

- **观察**　`PlayerEchoController.AddEcho` 新轨迹插入队首，超过3条则移除末条。过去操作由回声参与后续解题。
- **对照**　允许多轮记录但只留两条，节省记忆成本，也限制多点协作。
- **验收**　加入第三条后最旧轨迹退出，余下记录顺序稳定，重开清空。
- **边界**　仅确认仓内许可正文，不推定图像、声音、字体、第三方依赖或商标已获授权。
- **定位**　[Source/Client/Game/Gameplay/PlayerEchoController.cpp L15-36](https://github.com/AXaViaN/recurse_gmtk2025/blob/6bbd9fb47d7382495a0b037517fceff889520485/Source/Client/Game/Gameplay/PlayerEchoController.cpp#L15-L36)

### BLACKOUT · Web · A

[MichaelWave369/Blackout](https://github.com/MichaelWave369/Blackout/tree/9637d43679c8608a5697edc4c9d461ecb10229ec) · `9637d43679c8` · [项目说明](https://github.com/MichaelWave369/Blackout/blob/9637d43679c8608a5697edc4c9d461ecb10229ec/README.md#L1-L8) · [MIT](https://github.com/MichaelWave369/Blackout/blob/9637d43679c8608a5697edc4c9d461ecb10229ec/LICENSE#L1-L3)

- **观察**　`freshSilhouetteCase / chooseNora` 前章选择使初始信任为0或1。问答不重复计分，缺指定道具撤销提问标志供稍后再问，取得证物才放行相应分支。
- **对照**　把好感和证据分为两个条件，降低刷分绕过证物的风险，玩家需回访。
- **验收**　高信任缺证、补证再问、重复问同一项，分别检查资格、放行和去重。
- **边界**　仅确认仓内许可正文，不推定图像、声音、字体、第三方依赖或商标已获授权。
- **定位**　[src/chapter9.js L258-288](https://github.com/MichaelWave369/Blackout/blob/9637d43679c8608a5697edc4c9d461ecb10229ec/src/chapter9.js#L258-L288) · [L64-69](https://github.com/MichaelWave369/Blackout/blob/9637d43679c8608a5697edc4c9d461ecb10229ec/src/chapter9.js#L64-L69) · [L190](https://github.com/MichaelWave369/Blackout/blob/9637d43679c8608a5697edc4c9d461ecb10229ec/src/chapter9.js#L190)

### egg.exe · Web · A

[henriquek-btdg/egg-exe](https://github.com/henriquek-btdg/egg-exe/tree/31db173ae3f5d6195f43ddc38d10349f137fb3a7) · `31db173ae3f5` · [项目说明](https://github.com/henriquek-btdg/egg-exe/blob/31db173ae3f5d6195f43ddc38d10349f137fb3a7/README.md#L34) · [MIT](https://github.com/henriquek-btdg/egg-exe/blob/31db173ae3f5d6195f43ddc38d10349f137fb3a7/LICENSE#L1-L3)

- **观察**　`Dia5-Decisao` 结局条件分层。光至少8、暗不大于0且虚空不大于1时开放亮与隐藏两条，仍需玩家选择。
- **对照**　将奖励从自动切结局改成额外选项，保留主动权但增加一步。
- **验收**　保持其他维度0，把光从7调到8。旧选择保留，新选项出现且不自动执行。
- **边界**　Twine 运行环境、曲目等另计，不使用故事内容。
- **定位**　[src/index.twee L1534-1558](https://github.com/henriquek-btdg/egg-exe/blob/31db173ae3f5d6195f43ddc38d10349f137fb3a7/src/index.twee#L1534-L1558) · [L1897-1901](https://github.com/henriquek-btdg/egg-exe/blob/31db173ae3f5d6195f43ddc38d10349f137fb3a7/src/index.twee#L1897-L1901)

### 一念之差 · Web · A

[drhycheung/Choices](https://github.com/drhycheung/Choices/tree/51ed7aac45f53b881584d076ad02f004860dfccb) · `51ed7aac45f5` · [项目说明](https://github.com/drhycheung/Choices/blob/51ed7aac45f53b881584d076ad02f004860dfccb/README.md#L3-L7) · [MIT](https://github.com/drhycheung/Choices/blob/51ed7aac45f53b881584d076ad02f004860dfccb/LICENSE#L1-L3)

- **观察**　`selectEnding / matchAll` 按声明顺序取首个满足所有阈值的结局。一个条件组合要求两维分别至少5和6，较宽者只要求第一维至少5。
- **对照**　把窄条件放到宽条件之前，避免隐藏分支被截走，顺序变成需维护的规则。
- **验收**　比较两维5与6、5与5，再交换判定顺序，检查首个命中是否改变。
- **边界**　仅确认仓内许可正文，不推定图像、声音、字体、第三方依赖或商标已获授权。
- **定位**　[engine.js L97-103](https://github.com/drhycheung/Choices/blob/51ed7aac45f53b881584d076ad02f004860dfccb/engine.js#L97-L103) · [L43-48](https://github.com/drhycheung/Choices/blob/51ed7aac45f53b881584d076ad02f004860dfccb/engine.js#L43-L48) · [L82-91](https://github.com/drhycheung/Choices/blob/51ed7aac45f53b881584d076ad02f004860dfccb/engine.js#L82-L91) · [L148-180](https://github.com/drhycheung/Choices/blob/51ed7aac45f53b881584d076ad02f004860dfccb/engine.js#L148-L180) · [scenarios/endings-core.json L3-12](https://github.com/drhycheung/Choices/blob/51ed7aac45f53b881584d076ad02f004860dfccb/scenarios/endings-core.json#L3-L12) · [L86-94](https://github.com/drhycheung/Choices/blob/51ed7aac45f53b881584d076ad02f004860dfccb/scenarios/endings-core.json#L86-L94)

### Unmasked · UE5 · A

[Vishesh1305/Unmasked](https://github.com/Vishesh1305/Unmasked/tree/2439d80d28ba9243c2408f14d6a65becbef25b66) · `2439d80d28ba` · [项目说明](https://github.com/Vishesh1305/Unmasked/blob/2439d80d28ba9243c2408f14d6a65becbef25b66/README.md#L2-L15) · [MIT](https://github.com/Vishesh1305/Unmasked/blob/2439d80d28ba9243c2408f14d6a65becbef25b66/LICENSE#L1-L3)

- **观察**　`CanExitMaze / UpdateHollowMaskState` 出口已见和钥匙已得两项都真才能离开。先得钥匙会锁旁支，先见出口可在未拿钥匙时解锁旁支。
- **对照**　主线核对集合，额外帮助按首次发现顺序授予，先后有影响但不封死主线。
- **验收**　互换发现顺序，检查两次主线均可完成，仅一条获得帮助。
- **边界**　作者 C++ 机制，UE5.5 引擎与蓝图、商店资产另核。
- **定位**　[Source/TheLastMask/MazeSystem/MazeManager.cpp L565-585](https://github.com/Vishesh1305/Unmasked/blob/2439d80d28ba9243c2408f14d6a65becbef25b66/Source/TheLastMask/MazeSystem/MazeManager.cpp#L565-L585) · [L444-486](https://github.com/Vishesh1305/Unmasked/blob/2439d80d28ba9243c2408f14d6a65becbef25b66/Source/TheLastMask/MazeSystem/MazeManager.cpp#L444-L486)

## 地图与路线

### The Free Game · Godot · A

[LucasMarquesShiva/the-free-game](https://github.com/LucasMarquesShiva/the-free-game/tree/7798cd9771f99d5c99422789a9b94a69df6c3e3e) · `7798cd9771f9` · [项目说明](https://github.com/LucasMarquesShiva/the-free-game/blob/7798cd9771f99d5c99422789a9b94a69df6c3e3e/README.md#L3-L5) · [MIT](https://github.com/LucasMarquesShiva/the-free-game/blob/7798cd9771f99d5c99422789a9b94a69df6c3e3e/LICENSE#L1-L3)

- **观察**　`nearest_standing_tree` 每块16格，向外最多8环。排除已伐及未通过可达检查的树，用格距平方择近，同距按横再纵坐标。
- **对照**　比较先抢最近与先筛可达，后者多一次判路却避免原地选死目标。
- **验收**　堵住最近点，再解除封锁。不可达时改选，恢复后才重回近点。
- **边界**　作者有权的原创画面另列 CC BY 4.0，第三方声明另核。作者自述移动端意图，README 明示桌面浏览器测试版。
- **定位**　[game/simulation/harvest_map.gd L82-119](https://github.com/LucasMarquesShiva/the-free-game/blob/7798cd9771f99d5c99422789a9b94a69df6c3e3e/game/simulation/harvest_map.gd#L82-L119) · [L14-16](https://github.com/LucasMarquesShiva/the-free-game/blob/7798cd9771f99d5c99422789a9b94a69df6c3e3e/game/simulation/harvest_map.gd#L14-L16) · [L62-68](https://github.com/LucasMarquesShiva/the-free-game/blob/7798cd9771f99d5c99422789a9b94a69df6c3e3e/game/simulation/harvest_map.gd#L62-L68) · [LICENSE-ASSETS.md L1-8](https://github.com/LucasMarquesShiva/the-free-game/blob/7798cd9771f99d5c99422789a9b94a69df6c3e3e/LICENSE-ASSETS.md#L1-L8)

### IsoCity · Web · A

[amilich/isometric-city](https://github.com/amilich/isometric-city/tree/b774dd7913103e9dd9ec51b2151893c22683886e) · `b774dd791310` · [项目说明](https://github.com/amilich/isometric-city/blob/b774dd7913103e9dd9ec51b2151893c22683886e/README.md#L1) · [MIT](https://github.com/amilich/isometric-city/blob/b774dd7913103e9dd9ec51b2151893c22683886e/LICENSE#L1-L3)

- **观察**　`getWaterAdjacency` 特定水岸建筑按占地边缘判邻水，不满足返回原状态。方向由检查结果决定。
- **对照**　从只看中心改为检查全部边缘格，允许大建筑靠岸，需多检查外围。
- **验收**　同一地块水域从边缘移开一格，非法放置不得扣钱或写地图。
- **边界**　仅确认仓内许可正文，不推定图像、声音、字体、第三方依赖或商标已获授权。
- **定位**　[src/lib/simulation.ts L2854-2862](https://github.com/amilich/isometric-city/blob/b774dd7913103e9dd9ec51b2151893c22683886e/src/lib/simulation.ts#L2854-L2862) · [L601-625](https://github.com/amilich/isometric-city/blob/b774dd7913103e9dd9ec51b2151893c22683886e/src/lib/simulation.ts#L601-L625)

### Endless Sky · C++ · A

[endless-sky/endless-sky](https://github.com/endless-sky/endless-sky/tree/71ff96cc136e81e357ce333eee9642fad4a0f722) · `71ff96cc136e` · [项目说明](https://github.com/endless-sky/endless-sky/blob/71ff96cc136e81e357ce333eee9642fad4a0f722/README.md#L7) · [GPL-3.0 许可正文](https://github.com/endless-sky/endless-sky/blob/71ff96cc136e81e357ce333eee9642fad4a0f722/license.txt#L1-L3)

- **观察**　`RouteEdge::operator<` 候选路径按燃料、天数、风险依次比较。天数达到扩展上限后不再从该记录继续扩边。
- **对照**　比较省油优先和限时优先，省一单位燃料可能多走一天。
- **验收**　同油选短天数，再同天数选低风险。超出允许天数的后续路径不得展开。
- **边界**　README 另列素材范围，分项见仓内 copyright。
- **定位**　[source/RouteEdge.cpp L27-39](https://github.com/endless-sky/endless-sky/blob/71ff96cc136e81e357ce333eee9642fad4a0f722/source/RouteEdge.cpp#L27-L39) · [source/DistanceMap.cpp L315-335](https://github.com/endless-sky/endless-sky/blob/71ff96cc136e81e357ce333eee9642fad4a0f722/source/DistanceMap.cpp#L315-L335)

### System City · Web · A

[MattTheBot/System-City](https://github.com/MattTheBot/System-City/tree/be2a3c5f9f1069fd074ab62acc7036aa7a7a8978) · `be2a3c5f9f10` · [项目说明](https://github.com/MattTheBot/System-City/blob/be2a3c5f9f1069fd074ab62acc7036aa7a7a8978/README.md#L1) · [MIT](https://github.com/MattTheBot/System-City/blob/be2a3c5f9f1069fd074ab62acc7036aa7a7a8978/LICENSE#L1-L3)

- **观察**　`buildRoad` 曲线分64段，两端复用或创建节点，中间按累计长度每2倍UNIT设节点，登记相连道路。
- **对照**　弯道可视长度与逻辑交点分开，连接更明确但要维护节点引用。
- **验收**　两路共享同一端点应共用节点，仅从画面交叉不能自动断言连通。
- **边界**　仅确认仓内许可正文，不推定图像、声音、字体、第三方依赖或商标已获授权。
- **定位**　[src/roads.js L308-327](https://github.com/MattTheBot/System-City/blob/be2a3c5f9f1069fd074ab62acc7036aa7a7a8978/src/roads.js#L308-L327) · [L282-290](https://github.com/MattTheBot/System-City/blob/be2a3c5f9f1069fd074ab62acc7036aa7a7a8978/src/roads.js#L282-L290)

### Dot Hop · Godot · A

[russmatney/dothop](https://github.com/russmatney/dothop/tree/f0bae8086419d5f57016e628b1070376300e7e39) · `f0bae8086419` · [项目说明](https://github.com/russmatney/dothop/blob/f0bae8086419d5f57016e628b1070376300e7e39/readme.org#L36-L40) · [MIT 仅代码与文档](https://github.com/russmatney/dothop/blob/f0bae8086419d5f57016e628b1070376300e7e39/LICENSE#L1-L6)

- **观察**　`check_move / check_win` 扫描方向线上可用格，区分历史回退、已走点和被占格。默认目标格全占且无未走点才胜。
- **对照**　把经过的点改成可跳过节点，缩短后程，也会改变回退路线。
- **验收**　相同方向在首次和重走时比较落点，仍有未走点时不能提前判胜。
- **边界**　其余素材通常 CC BY-NC-SA 4.0，不能由代码 MIT 推定可商用。
- **定位**　[src/dothop/PuzzleState.gd L292-334](https://github.com/russmatney/dothop/blob/f0bae8086419d5f57016e628b1070376300e7e39/src/dothop/PuzzleState.gd#L292-L334) · [L197-233](https://github.com/russmatney/dothop/blob/f0bae8086419d5f57016e628b1070376300e7e39/src/dothop/PuzzleState.gd#L197-L233)

### Dark Lab · UE4 · A

[rinial/DarkLab](https://github.com/rinial/DarkLab/tree/82d29368d8b009eec02522706f368c1545fa3514) · `82d29368d8b0` · [项目说明](https://github.com/rinial/DarkLab/blob/82d29368d8b009eec02522706f368c1545fa3514/README.md#L3) · [MIT](https://github.com/rinial/DarkLab/blob/82d29368d8b009eec02522706f368c1545fa3514/LICENSE#L1-L3)

- **观察**　`ReshapeAllDarkness` 房间重组时玩家位置与亮室进入修整集合，其他房间还要检查出口连接再决定是否回收。
- **对照**　更新未见区域，固定已确认站和玩家所在站，减少路线突变但降低随机性。
- **验收**　重抽远处支线时起点与已确认交接点应保留，另验出口仍可达。
- **边界**　只核 UE 4.19 项目中的房间逻辑，未核引擎和关卡资产。
- **定位**　[Source/DarkLab/MainGameMode.cpp L849-876](https://github.com/rinial/DarkLab/blob/82d29368d8b009eec02522706f368c1545fa3514/Source/DarkLab/MainGameMode.cpp#L849-L876)

## 开发者原帖

- [Lucas Marques · September 7, 2026](https://x.com/LucasMarquesSv/status/2096772160404504583) · [官方嵌入](https://publish.x.com/oembed?url=https%3A%2F%2Ftwitter.com%2FLucasMarquesSv%2Fstatus%2F2096772160404504583) · [公开短链](https://t.co/vm0lKwu9ep) · [LucasMarquesShiva/the-free-game](https://github.com/LucasMarquesShiva/the-free-game/blob/7798cd9771f99d5c99422789a9b94a69df6c3e3e/README.md#L3-L5)。作者自述用 GPT ASTRA 开发，短链直达仓。桌面测试版，未据帖推断移动控制已完成。
- [bader · November 13, 2026](https://x.com/clockendbader/status/2121251400533631304) · [官方嵌入](https://publish.x.com/oembed?url=https%3A%2F%2Ftwitter.com%2Fclockendbader%2Fstatus%2F2121251400533631304) · [公开短链](https://t.co/PDIK80Pcwg) · [clockendbader/fable-builds](https://github.com/clockendbader/fable-builds/blob/5936ff421cf944f3bfe9ffb3cc83ea67f7626f33/go-for-launch/index.html#L7)。作者自述用 Claude Fable 5.2，从短链接到 Pages，标题与难度一致。未见整仓许可，不计开源。
- [Pania Thong · November 19, 2026](https://x.com/PaniaThong/status/2123306922971656549) · [官方嵌入](https://publish.x.com/oembed?url=https%3A%2F%2Ftwitter.com%2FPaniaThong%2Fstatus%2F2123306922971656549) · [公开短链](https://t.co/28Iv6e6DAV) · [coco3271/nova-football-26](https://github.com/coco3271/nova-football-26/blob/4791f8084fb711c0482b26249f0415842b672cd2/README.md#L1-L3)。作者自述 AI 辅助开发，Pages 与 README 互证。仅见第三方声明，不计开源。
