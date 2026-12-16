# 固定来源与作用边界

静读公开文本。每条的原观察、迁移实验和限制分开记录。仓库根 MIT 不推定素材、引擎、服务、依赖和第三方内容的授权。所有按钮文案、算例及图形均独立编写。

## aavashlamichhane/dictionary-game

Web · 浏览器本地轮流模式 · [固定提交 3c92e4b13e0a](https://github.com/aavashlamichhane/dictionary-game/tree/3c92e4b13e0ae312b5b97d607ef95348e59c12f1) · [MIT 根许可](https://github.com/aavashlamichhane/dictionary-game/blob/3c92e4b13e0ae312b5b97d607ef95348e59c12f1/LICENSE)

只核客户端轮转。内置词库与依赖另有条款，不取用。

### 显示下一位并重新分配行动时间。轮换时有界跳过不可行动者。

**源码观察**　本地初始 2 位，增减界限 2–8。计时设置初值 15，每 1000 ms 递减 1，剩余 4–5 与 1–3 分两档提醒。轮转时重置剩余量。

**本地对照**　每一有效动作只交换一次，拒绝操作不改变行动者。

**边界**　正计时仅在进行中生效。源码间隔回调不能保证后台准确计时。本地实验改用有效操作计步。

- client/src/pages/PassAndPlay.tsx　[L21-L22](https://github.com/aavashlamichhane/dictionary-game/blob/3c92e4b13e0ae312b5b97d607ef95348e59c12f1/client/src/pages/PassAndPlay.tsx#L21-L22) · [L31-L40](https://github.com/aavashlamichhane/dictionary-game/blob/3c92e4b13e0ae312b5b97d607ef95348e59c12f1/client/src/pages/PassAndPlay.tsx#L31-L40) · [L149-L163](https://github.com/aavashlamichhane/dictionary-game/blob/3c92e4b13e0ae312b5b97d607ef95348e59c12f1/client/src/pages/PassAndPlay.tsx#L149-L163) · [L165-L186](https://github.com/aavashlamichhane/dictionary-game/blob/3c92e4b13e0ae312b5b97d607ef95348e59c12f1/client/src/pages/PassAndPlay.tsx#L165-L186) · [L213-L228](https://github.com/aavashlamichhane/dictionary-game/blob/3c92e4b13e0ae312b5b97d607ef95348e59c12f1/client/src/pages/PassAndPlay.tsx#L213-L228)
- README.md　[L80](https://github.com/aavashlamichhane/dictionary-game/blob/3c92e4b13e0ae312b5b97d607ef95348e59c12f1/README.md#L80)

## davealan74/hidden-roles

Web · 同屏传递界面 · [固定提交 df5e1b4f2d6f](https://github.com/davealan74/hidden-roles/tree/df5e1b4f2d6f60b2c003ec757a1812c9e2940793) · [MIT 根许可](https://github.com/davealan74/hidden-roles/blob/df5e1b4f2d6f60b2c003ec757a1812c9e2940793/LICENSE)

仅查本地交接界面，未连接在线主持或使用上游文字和角色。

### 先显示接手人，接手人单独确认后再呈现操作。交接时先隐藏上一人的内容。

**源码观察**　上游面向 4–12 人，预览区与下一步初始隐藏。揭示后才显示下一步，每点一次下一步索引增加 1。

**本地对照**　本地固定两人。将准备与备料分成两次输入，旧回合事件不得替下一人接手。

**边界**　原例交接对象是私有提示，不能推论上游支持双人厨房。遮住界面不等于身份鉴别。

- app.js　[L209-L225](https://github.com/davealan74/hidden-roles/blob/df5e1b4f2d6f60b2c003ec757a1812c9e2940793/app.js#L209-L225) · [L238-L246](https://github.com/davealan74/hidden-roles/blob/df5e1b4f2d6f60b2c003ec757a1812c9e2940793/app.js#L238-L246)
- index.html　[L24-L26](https://github.com/davealan74/hidden-roles/blob/df5e1b4f2d6f60b2c003ec757a1812c9e2940793/index.html#L24-L26) · [L79-L91](https://github.com/davealan74/hidden-roles/blob/df5e1b4f2d6f60b2c003ec757a1812c9e2940793/index.html#L79-L91)

## mikezupper/greed-game

Web · 本地轮流计分游戏 · [固定提交 2c6ce9e5f1de](https://github.com/mikezupper/greed-game/tree/2c6ce9e5f1de21c52d4a0fca6b442298239d1e0a) · [MIT 根许可](https://github.com/mikezupper/greed-game/blob/2c6ce9e5f1de21c52d4a0fca6b442298239d1e0a/LICENSE)

源项目列有第三方依赖和 OFL 字体，均未带入。

### 先确认本轮是否达到入账门槛，再清本轮临时值并把操作交给下一人。

**源码观察**　本地 2–8 人。首次入账需本轮至少 500 分，已有正分时本轮正分即可。超时也检查此条件。

**本地对照**　合成只得待交成品，送出且未过期才入账，继续点送出不能重复收款。

**边界**　阈值是上游积分，不能直接当成菜价。这里研究何时入账，不推定所有交互都走同一入口。

- src/game/match.ts　[L30-L37](https://github.com/mikezupper/greed-game/blob/2c6ce9e5f1de21c52d4a0fca6b442298239d1e0a/src/game/match.ts#L30-L37) · [L54-L64](https://github.com/mikezupper/greed-game/blob/2c6ce9e5f1de21c52d4a0fca6b442298239d1e0a/src/game/match.ts#L54-L64)
- src/app/screens.ts　[L17-L26](https://github.com/mikezupper/greed-game/blob/2c6ce9e5f1de21c52d4a0fca6b442298239d1e0a/src/app/screens.ts#L17-L26)
- README.md　[L353-L366](https://github.com/mikezupper/greed-game/blob/2c6ce9e5f1de21c52d4a0fca6b442298239d1e0a/README.md#L353-L366)

## zhimingc/cook-bag

Godot · 采集背包原型 · [固定提交 326e52d7f7a0](https://github.com/zhimingc/cook-bag/tree/326e52d7f7a0670b1de66a1ce4d54db347d9ebbb) · [MIT 根许可](https://github.com/zhimingc/cook-bag/blob/326e52d7f7a0670b1de66a1ce4d54db347d9ebbb/LICENSE)

只看物件池和放置判断。不取得图块、场景及物件资源。

### 原料供应与装得下是两道判断。占用区只要有一格不合法就不承诺放入。

**源码观察**　三类原料的入池频次都是 1。格子覆盖数量为 0 直接拒绝，逐个检查存在且为空。失败撤消高亮，放手可退回前一位置。

**本地对照**　实验只用两格，玩家选两份梨就放不下蜜，第三次拿取应当拒绝且不扣步。

**边界**　入池频次不能证明小样本等量出现。未推断随机函数的整数取整或最终分布。

- HexGridManager/HexGridManager.gd　[L39-L46](https://github.com/zhimingc/cook-bag/blob/326e52d7f7a0670b1de66a1ce4d54db347d9ebbb/HexGridManager/HexGridManager.gd#L39-L46) · [L66-L87](https://github.com/zhimingc/cook-bag/blob/326e52d7f7a0670b1de66a1ce4d54db347d9ebbb/HexGridManager/HexGridManager.gd#L66-L87)
- Encounters/ForageEncounter/ForageEncounter.gd　[L21-L34](https://github.com/zhimingc/cook-bag/blob/326e52d7f7a0670b1de66a1ce4d54db347d9ebbb/Encounters/ForageEncounter/ForageEncounter.gd#L21-L34) · [L55-L66](https://github.com/zhimingc/cook-bag/blob/326e52d7f7a0670b1de66a1ce4d54db347d9ebbb/Encounters/ForageEncounter/ForageEncounter.gd#L55-L66)

## ungodlyctrl/tcc-cooking-game

Godot · 烹饪组合与交付逻辑 · [固定提交 1803342bbff3](https://github.com/ungodlyctrl/tcc-cooking-game/tree/1803342bbff30498b92434fd6b7f538f22a6af21) · [MIT 根许可](https://github.com/ungodlyctrl/tcc-cooking-game/blob/1803342bbff30498b92434fd6b7f538f22a6af21/LICENSE)

只读 Godot 逻辑，场景、配方数据、贴图、对白和外部资产均不移入。

### 材料种类、加工状态和重复数量都要匹配。每份材料最多抵扣一份要求。

**源码观察**　先比两组长度，再同时比较标识和状态。每次匹配删除 1 条未满足需求，任意失配失败，最后要求清单为空。

**本地对照**　对比鲜梨加蜜与梨片加蜜，顺序互换应等价。单个梨不能充两份。

**边界**　实现没有按菜品难度选最优匹配。多个配方相同要明确优先级。

- scenes/mix_manager.gd　[L15-L22](https://github.com/ungodlyctrl/tcc-cooking-game/blob/1803342bbff30498b92434fd6b7f538f22a6af21/scenes/mix_manager.gd#L15-L22) · [L25-L44](https://github.com/ungodlyctrl/tcc-cooking-game/blob/1803342bbff30498b92434fd6b7f538f22a6af21/scenes/mix_manager.gd#L25-L44) · [L47-L53](https://github.com/ungodlyctrl/tcc-cooking-game/blob/1803342bbff30498b92434fd6b7f538f22a6af21/scenes/mix_manager.gd#L47-L53)

### 对缺材料、份量不够、状态不符和超时分别反馈。

**源码观察**　总分起点 100。缺不可选材料扣 20，已有但少量每缺 1 份扣 8。每完整 15 个局内分钟另扣 1 分。

**本地对照**　本地用具体拒绝原因代替连环扣分。没有合成、缺料和到期分别给不同的下一步。

**边界**　分钟是游戏时间，不能换成 15 秒。评分还含其他项，未据单项推定总收益。

- scripts/EvaluationManager.gd　[L4-L14](https://github.com/ungodlyctrl/tcc-cooking-game/blob/1803342bbff30498b92434fd6b7f538f22a6af21/scripts/EvaluationManager.gd#L4-L14) · [L122-L140](https://github.com/ungodlyctrl/tcc-cooking-game/blob/1803342bbff30498b92434fd6b7f538f22a6af21/scripts/EvaluationManager.gd#L122-L140) · [L175-L190](https://github.com/ungodlyctrl/tcc-cooking-game/blob/1803342bbff30498b92434fd6b7f538f22a6af21/scripts/EvaluationManager.gd#L175-L190) · [L243-L248](https://github.com/ungodlyctrl/tcc-cooking-game/blob/1803342bbff30498b92434fd6b7f538f22a6af21/scripts/EvaluationManager.gd#L243-L248)

## BliniMango/minijam_cooking_189

Godot · 短期开发赛烹饪原型 · [固定提交 a204e2feb067](https://github.com/BliniMango/minijam_cooking_189/tree/a204e2feb067b921c974607dd83a187c12500cce) · [MIT 根许可](https://github.com/BliniMango/minijam_cooking_189/blob/a204e2feb067b921c974607dd83a187c12500cce/LICENSE)

只核完成队列与取餐。没有复现完整餐桌交付，也不取用素材。

### 加工完成后点亮取餐提示，取出最早的成品，空队列隐藏提示。

**源码观察**　完成品追加至队尾，指示透明度在 0.5 和 1.0 间循环，每段 0.5 秒。按下鼠标且非空时只取队首 1 份。

**本地对照**　本地队列容量 1，合成后显示独立送餐操作，空托盘时提交不加分。

**边界**　提示亮不代表已经收钱。源码同时有信号和方法调用，不能假定二者都会正确防重。

- Scripts/RS/kitchen.gd　[L9-L23](https://github.com/BliniMango/minijam_cooking_189/blob/a204e2feb067b921c974607dd83a187c12500cce/Scripts/RS/kitchen.gd#L9-L23) · [L25-L35](https://github.com/BliniMango/minijam_cooking_189/blob/a204e2feb067b921c974607dd83a187c12500cce/Scripts/RS/kitchen.gd#L25-L35)
- Scripts/MS/game_manager.gd　[L11-L23](https://github.com/BliniMango/minijam_cooking_189/blob/a204e2feb067b921c974607dd83a187c12500cce/Scripts/MS/game_manager.gd#L11-L23)

## SomeHoodedPerson/GoblinGastronomyGame

Godot · 分步烹饪原型 · [固定提交 2190ab7e8be3](https://github.com/SomeHoodedPerson/GoblinGastronomyGame/tree/2190ab7e8be354071e46adbf23c2b88443a8a491) · [MIT 根许可](https://github.com/SomeHoodedPerson/GoblinGastronomyGame/blob/2190ab7e8be354071e46adbf23c2b88443a8a491/LICENSE)

只核步骤和评级逻辑，不复制角色、配方、界面或评级文案。

### 每道工序完成立即反馈余量，分档边界应明确。

**源码观察**　计时初值 30，每次超时回调递减 1，最低为 0。余量严格大于 25、20、15、10 分为前四档，否则第五档。余量累加到步骤分。

**本地对照**　改为订单余步反馈。剩最后 1 步要区分已经装盘与还没加工的订单。

**边界**　没有核对场景 Timer 的实际周期，按回调计数，不保证每一单位等于 1 秒。

- GoblinGastronomy_Assets/Scripts/panelGrade.gd　[L9-L27](https://github.com/SomeHoodedPerson/GoblinGastronomyGame/blob/2190ab7e8be354071e46adbf23c2b88443a8a491/GoblinGastronomy_Assets/Scripts/panelGrade.gd#L9-L27)
- GoblinGastronomy_Assets/Scripts/timer_system.gd　[L6-L8](https://github.com/SomeHoodedPerson/GoblinGastronomyGame/blob/2190ab7e8be354071e46adbf23c2b88443a8a491/GoblinGastronomy_Assets/Scripts/timer_system.gd#L6-L8) · [L16-L28](https://github.com/SomeHoodedPerson/GoblinGastronomyGame/blob/2190ab7e8be354071e46adbf23c2b88443a8a491/GoblinGastronomy_Assets/Scripts/timer_system.gd#L16-L28) · [L32-L37](https://github.com/SomeHoodedPerson/GoblinGastronomyGame/blob/2190ab7e8be354071e46adbf23c2b88443a8a491/GoblinGastronomy_Assets/Scripts/timer_system.gd#L32-L37)
- GoblinGastronomy_Assets/Scripts/kitchen_manager.gd　[L29-L41](https://github.com/SomeHoodedPerson/GoblinGastronomyGame/blob/2190ab7e8be354071e46adbf23c2b88443a8a491/GoblinGastronomy_Assets/Scripts/kitchen_manager.gd#L29-L41) · [L49-L52](https://github.com/SomeHoodedPerson/GoblinGastronomyGame/blob/2190ab7e8be354071e46adbf23c2b88443a8a491/GoblinGastronomy_Assets/Scripts/kitchen_manager.gd#L49-L52)

## cemtas81/MatchAndCook

Unity · Unity 订单系统与教程示例 · [固定提交 d024b6c3b4e2](https://github.com/cemtas81/MatchAndCook/tree/d024b6c3b4e22e3a0878a6f1c1fc0f640faa33dc) · [MIT 根许可](https://github.com/cemtas81/MatchAndCook/blob/d024b6c3b4e22e3a0878a6f1c1fc0f640faa33dc/LICENSE)

代码根许可不覆盖 Unity 引擎、导入插件、字体及其他素材。参数取序列化字段的代码初值。

### 限制同时在手的订单数，分开计算到达间隔和每张单的有效期。

**源码观察**　代码初值最多 2 张，间隔 30 秒加正负 10 秒扰动。计时累积 deltaTime，在未满且到点才尝试生成。单项时限乘难度系数后限制到 20–120 秒。

**本地对照**　本地只允许两张同时在单，第三张第 5 步到，截单时间单独设定。

**边界**　序列化配置可覆盖初值，满足调度条件也可能没有合适订单。未验证 Unity 场景实跑。

- Assets/Scripts/Customer/CustomerManager.cs　[L12-L20](https://github.com/cemtas81/MatchAndCook/blob/d024b6c3b4e22e3a0878a6f1c1fc0f640faa33dc/Assets/Scripts/Customer/CustomerManager.cs#L12-L20) · [L46-L52](https://github.com/cemtas81/MatchAndCook/blob/d024b6c3b4e22e3a0878a6f1c1fc0f640faa33dc/Assets/Scripts/Customer/CustomerManager.cs#L46-L52) · [L94-L111](https://github.com/cemtas81/MatchAndCook/blob/d024b6c3b4e22e3a0878a6f1c1fc0f640faa33dc/Assets/Scripts/Customer/CustomerManager.cs#L94-L111) · [L142-L159](https://github.com/cemtas81/MatchAndCook/blob/d024b6c3b4e22e3a0878a6f1c1fc0f640faa33dc/Assets/Scripts/Customer/CustomerManager.cs#L142-L159)

### 教学步骤命名不能充当动作已完成的证据。提示应监听成功结果。

**源码观察**　源码把等待动作作为一种步骤，但对应协程仅等待指定时长。默认步骤间隔 1 秒，可跳过开关初值为真。

**本地对照**　停留 30 秒或点一次无效合成都不能通过教学。完成首次选料后再提示下一步。

**边界**　这是教学反例。只看到时间等待，没有在该方法中核对指定输入。暂停和时标另有影响。

- Assets/Scripts/Tutorial/TutorialManager.cs　[L23-L31](https://github.com/cemtas81/MatchAndCook/blob/d024b6c3b4e22e3a0878a6f1c1fc0f640faa33dc/Assets/Scripts/Tutorial/TutorialManager.cs#L23-L31) · [L70-L76](https://github.com/cemtas81/MatchAndCook/blob/d024b6c3b4e22e3a0878a6f1c1fc0f640faa33dc/Assets/Scripts/Tutorial/TutorialManager.cs#L70-L76) · [L138-L151](https://github.com/cemtas81/MatchAndCook/blob/d024b6c3b4e22e3a0878a6f1c1fc0f640faa33dc/Assets/Scripts/Tutorial/TutorialManager.cs#L138-L151) · [L177-L188](https://github.com/cemtas81/MatchAndCook/blob/d024b6c3b4e22e3a0878a6f1c1fc0f640faa33dc/Assets/Scripts/Tutorial/TutorialManager.cs#L177-L188) · [L230-L238](https://github.com/cemtas81/MatchAndCook/blob/d024b6c3b4e22e3a0878a6f1c1fc0f640faa33dc/Assets/Scripts/Tutorial/TutorialManager.cs#L230-L238)
