# U 批 · 建造和远征的六条首步

独立候选，全在 `studio/forge/island-controls/`。复用两套 `production/forge/*/adapter.mjs` 的真实手势工厂、按钮名、方向开关、镜头时长、按键轨迹和读数。仅改引导文案，按快照补一条纠错，不生成走法。工作台、下载页和玩法源码未改。

|模式|首步|要让玩家看见的取舍|
|---|---|---|
|construct / sweep|从旗旁横竖搭桥。先选亮屋，再选码头。|留桥便于接分支，拆桥可取回板材。待发时拆改会取消待发，已送达的码头仍在。|
|construct / switch|照图种草，可转不可翻。拼好选花心。|对齐蝴蝶结。只算横竖相连的地，接多一格也错。孤岛不算但占材料。|
|construct / pulse|照格数围池，花算一格。围好选花心。|借礁少用石，仍通海或水太少都不能送。回填水格会缩小池面。|
|expedition / sweep|先采浅贝，回上方灯船等金环合拢。|浅贝一格一珠，首趟交货扩包。深贝两格两珠，重且额外耗氧。|
|expedition / switch|日贝月贝各采一枚，回船等金环合拢。|一趟配齐能得分。单色可寄存，首次照样扩包，分数仍为零。|
|expedition / pulse|换潮前采亮贝，回船等金环合拢。|等开贝得两珠。点贝会游去采，抵达时可能已闭，只得一珠且费氧。等潮时点贝旁空水。|

## 接入

可从 `./island-controls/index.mjs` 统一按名导入。分文件同 `extra-controls`。仅支持表内两引擎、三模式，其余返回 `null` 让上游继续原分支。`feedbackFor` 无提示时返回空串。

- `guidance.mjs` 的 `controlScheme(c)` 返回 `[动作名, 操作行, true]`，在播放器的同名分发函数先尝试它。`firstStep(c)` 开局放一行。`inputGuide(c,{direct})` 从 `touch / buttons / keyboard / gamepad` 选当前输入的一句。`scope` 仅手柄时展示，`limit` 可按需展开。仅当已挂画布手势才传 `direct:true`，未挂时显式传 `false`。手机开始后原播放器隐藏通用说明，别把直点操作只放在该处。
- `tips.mjs` 的 `decisionFor(c)` 返回 `{prompt,move,cost,alternative}`。先显示问题，展开再看取舍。`feedbackFor(c,player.snapshot())` 只作次要提醒，随快照更新，空串立即清除，不替换原 `hint`。可复用同一个提示位，避免把所有说明并排显示。
- `lens.mjs` 的 `makeDemo(c)` 配 `guidance.mjs` 的 `explainFeel(c)`，接口与原对照一致。镜头只在同玩法同节奏下比较手感。`index.mjs` 的 `createGestures` 可当作 `mountPlayer` 第四个参数传入，已挂原工厂就不必再挂。下载只抽 `gestureFactory(c).toString()` 返回的原函数源码，控制文案传 `controlScheme(c)` 的值。入口分发函数依赖静态导入，不能直接提取分发函数文本。
- 点按按 960×540 映射。建造每次选一格，未完成先警告，原位再确认才扣心，移开取消。远征点贝、加号、灯船、空水分别前往采集、补氧、返航、移位。转向或动作输入会打断点按，未自动返航、等潮或代选目标。
- 键盘用方向键或 WASD、空格，P 或 Esc 暂停。手柄按标准布局读 `navigator.getGamepads()[0]`，摇杆轴 0/1 或按键 12–15，操作键 0 或 7。页面先点开始。没有手柄启动、暂停、选槽或非标映射保证。

## 可复验结果

在本目录运行，Node 24.16.0，Chrome 159。截图脚本使用隔离临时配置及调试管道，无服务器，默认读取本机 Chrome，可用 `CHROME` 指定。每次改用未占用的保存名。

```powershell
node --test tests/*.test.mjs
node tests/lens.mjs
node tests/smoke.mjs --save=rerun-01
```

- 13 项通过。`tests/choices.test.mjs` 逐项试了保留和拆回、连错和纠正、同开局不同采法，还独立加载了两套抽取的手势函数。`tests/controls.test.mjs` 覆盖误送、超载、取消、气泉、换潮、过期提示和模拟手柄。只用公开输入，建造测试借用原公开回放规划器定位可送状态。
- 远征刚进船圈就补氧，连续停满 48 个游戏步才卸货，提前走仍有货但清零停靠计时。手势收尾时已过 2 步，不能假定必在第 1 步。缺氧扣 4 秒，随身货回原处。普通难度点亮贝后换潮，实际采到闭贝只值一珠，另扣 2 秒氧。难度由易到难的闭贝附加耗氧为 1.6、2、2.4 秒。
- 实跑 6 模式 × 4 世界 × 7 时钟 × 3 手感，共 504 段，按真实 `edgeBuffer / advanceClock / clockRate` 逐步驱动，全部零得分。内部样例种子 4819，标准速度，按灵敏、平顺、惯性排列。建造 1.6 秒镜头终列 7、5、4，慢时钟终列 6、4、3，其中惯性未触发连移。远征 1.5 秒镜头全程向右 174、157、141 逻辑像素，松手至片尾分别 3.8、10.2、22.5。惯性松手后滑得远，全程反而较短。原数字显示全程，不能说是纯滑行或最终刹停距离。
- [最终 18 组记录](evidence/final/results.json) 含本次源摘要。320×640、390×760 模拟触屏各跑六模式，真实触摸事件触发建造搭拆、误送撤销和远征采贝、返航、入库。1024×850 桌面六模式用真实键盘事件移动、暂停，建造也测空格。六条首步均单行，无横向溢出和脚本异常，页面未发 HTTP 请求。浏览器仅在内存中给公开播放器接两种按钮文案和画布外提示位。记录不代表工作台已集成、实体手柄或真人通过。
- 对照 [早期手机折行](evidence/play/320-construct-switch.webp) 与 [缩短后](evidence/final/320-construct-switch.webp)。另看 [首屏](evidence/final/ready-expedition.webp)、[误送](evidence/final/320-construct-pulse.webp)、[返航](evidence/final/390-expedition-pulse.webp)、[桌面](evidence/final/1024-expedition-switch.webp)。`evidence/compact` 保留中间验证。320 宽时画布内数字依旧小，建议保留画布外单行提示，正式整页和离线打包仍待总控接线复测。
