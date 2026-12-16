# 画面保护 R 候选 · 2026-12-15

**双击 [index.html](index.html)**，点击画面可在生产版与候选版之间原位切换。下方有 320 宽的真实播放器截屏、物件换位和失败帧。网页只读同目录的本地证据，不需要服务。另可直接打开 [故事](evidence/story-night-pair.png)、[经营](evidence/idle-noir-pair.png)、[工坊](evidence/workshop-night-pair.png)、[生存](evidence/survive-night-pair.png)，左为 Q 生产版，右为 R 候选。

两个可独立接入的单文件分别为 [visibility.mjs](visibility.mjs) 和 [compact.mjs](compact.mjs)。均无 import，无网络、顶层 DOM 或外部素材。仅在本轮独立目录验收。未改动生产代码、锁定版本和旧资料。演练只用公开选项、合成输入和本组 Q 记录，未进行真人测试。

## 建议

先采用贴合底板的保护范围，再按需加窄屏提示。故事下脸和河面恢复连续光影，经营缆车旁不再有通栏高光，工坊订单左右的树冠和城市保持环境亮度。生存图标下的小字仍只有 16 个逻辑像素，画布宽 296 时约为 5 个显示像素。即使恢复明暗差也很小，建议搭配画布外的物件方位提示，不在角色前额外绘制标签。

| Q 同输入、同时点 | 文字明暗差保留，Q → R | 背景取样区相对环境明暗的平均偏差，Q → R |
| --- | ---: | ---: |
| [故事，角色面颊和河面](evidence/story-night-full.png) | 96.8% → 96.8% | 33.728 → 0.422 |
| [经营，缆车和计数牌间隙](evidence/idle-noir-full.png) | 96.1% → 96.1% | 37.485 → 0.380 |
| [工坊，订单两侧](evidence/workshop-night-full.png) | 96.1% → 96.1% | 32.427 → 0.411 |
| [生存，两处标签](evidence/survive-night-full.png) | 74.2% → 100.0% | 只检查标签周围及其他位置有无残留 |

- 数据取自 [关闭 GPU 路径](evidence/comparison.json)。四张生产版 352 × 198 对照和 Q 原 PNG 第三列逐像素一致。每类另有四个世界 × 三种布局，共 52 个重点场景。39 个故事、经营与工坊画面的背景偏差均下降，候选中最高为 0.454。13 个生存场景的文字明暗差保留范围为 96.9% 至 100%。另 19 类各一个暗色对照，关闭 GPU 时没有像素变化。每条路径共 71 组，公开快照与重置均与对应引擎一致。
- 文字遵循 [Q 记录](../visibility-check/RESULT.md) 的方法，对比绘字和略去绘字在同一批位置的亮度绝对差之和，以未处理原画为 100%。独立的背景诊断只选暗色组合与夜雨灯影。以 960 × 540 原始画面和只加画法的实际像素按既有环境恢复比例 0.44 或 0.31 求期望亮度。仅计原始与处理亮度差至少 20 的背景点，单位是 0 至 255 的亮度近似值。取样窗口见 [settings.mjs](settings.mjs)，不参与实际保护。这些读数不代表真人识读概率。图像保留实际画面，未使用期望像素拼图。
- [浏览器默认路径](evidence/default.json)同样改善，四张文字保留依次为 96.6%、96.4%、96.0%、99.6%。两个渲染路径不可混作逐像素一致。默认路径上 19 类对照中 6 类有较大首绘差异，故另做 [生产版自身、候选自身与交叉重复](evidence/repeat.json)。生产版对自身的最大画面平均通道差为 0.74011，生产版对候选为 0.74012，最大单通道差都达 75。19 类首次比较的两组平均差逐类相差均小于 0.002。可确认生产版自身也会出现该现象，不能径直把默认路径的差异归为候选引入。
- [连续输入](evidence/motion.json)覆盖三种布局 × 暗色与黑白。开局、持续向右 98 步拾取后、停下至失败、同实例重置共 24 帧。每帧都与相同输入下新建候选逐像素一致，原版与候选的差异只出现在两块现存标签周围，其他位置差异像素为 0。[同场次三时点](evidence/motion-switch-night.png)
- [播放器检查](evidence/phone.json)用未改源码的 `mountPlayer` 和 `player.css`。320 × 640、390 × 844 竖屏下共 18 个配置，均通过真实触摸事件移动选择或拾取，附加行未溢出、未遮画布和按钮。1024 × 600 桌面 9 组不出现附加行。示例见 [调度](evidence/phone-390-dispatch-pulse.png)、[推理](evidence/phone-320-deduce-sweep.png)、[生存](evidence/phone-320-survive-switch.png)、[桌面](evidence/phone-1024-survive-pulse.png)。这是 Chrome 模拟触屏，非实体手机。未覆盖横屏全屏、工作台整页、导出包或所有时序。最初触摸脚本只等固定数量浏览器绘制回调，尚未拾取便超时。改为等待公开得分变化并保留 7 秒上限，游戏时钟与输入逻辑未改。失败截屏保存在本轮独立输出 `.local/visibility-next/phone/`。

## 接入 1 · 保护模块

[visibility.mjs](visibility.mjs) 保留原导出 `protect` 和 `capture(ctx) / finish(ctx)` 协议。采纳时由总控同步更新保护模块及离线包装内联副本。当前 `finish.mjs` 的初始化只需额外传一个延迟读取器。

```js
const guard = layered === true ? protect(config, () => scene.snapshot()) : null
```

- 仍在地域绘制之后、调色之前调用 `guard?.capture(ctx)`，画法之后调用 `guard?.finish(ctx)`。有现成同期快照时也可直接传 `guard?.capture(ctx, snapshot)`，优先使用它。二者择一。没有位置时不臆测标签地点，生存仅保留原环境亮度。背景和标签都是恢复已绘出的像素，不重新写字，不越过前景物件。
- 只有生存读取公开 `cores`。前两枚位置未变时复用遮罩，有变化时在同一遮罩表面重绘，消失或重置不沿用旧位置。每个实例仍只分配底图和遮罩两个 960 × 540 离屏表面。延迟读取方案在生存绘制时多一次公开快照，低端手机性能尚未实机量化。不要把测量脚本里的像素回读、略字代理或第二次绘制带入产品。
- 故事根据三块牌的真实位置和中间牌宽度适配。经营只亮四个计数牌，脉冲布局补热量牌。工坊订单在上下浮动的共同区域内留边。下方操作栏从实体底板起保护。依赖当前 960 × 540 原生布局，若引擎改变坐标、排版或物件结构需同步复核。候选预览通过 [lab.mjs](lab.mjs) 在内存中核对内联源后替换该函数与初始化，两个版本都在同一浏览器执行，未写回生产文件。
 
## 接入 2 · 手机一行提示

`compactStatus(config, snapshot)` 返回字符串。只在竖屏、足够放下一行的窄画布、运行中且用户启用时展示。非适用引擎、暂停、结算、关键读数缺失返回空串。保留原 `hint`、分数、错误与结算。建议在 `.zchud` 之后加一个可选的独立行，不覆盖操作。播放器一帧已经读取过 `s`，直接复用。

```js
// 仅在必要配置创建 companion，在 resize 或布局切换时更新 narrow。
const line = narrow && state === 'playing' ? compactStatus(config, s) : ''
if (companion.textContent !== line) companion.textContent = line
```

- 调度开窗先看当前港，急件先看已开放且最早截止的港。显示港名、约剩整秒、所需艇、已到和在途，临近截止标“不足 1 秒”。不会把在途算到岗。装箱按冷箱拥堵、库存和本单需求、装箱到岗分支显示，剩余整秒与原画一致。原画保留小数精度。
- 推理优先显示即时错误，核对时按票面、当前记录或原路线问题呈现。不会替用户推算到站答案或选择路线。交接中回到原提示。
- 生存优先显示红线预警和生命，常态按两物件相对位置说明左/右或上/下两项效果。方位指两物件之间的排列，和角色朝向无关。
- 采用固定行高 30px、14px 字号、`font-variant-numeric: tabular-nums`、不换行、无过渡、`pointer-events:none`。整秒或内容变化才写 `textContent`，避免按帧重建节点或数字闪烁。空串时保留运行中的预留高度，暂停、结算、横屏或空间不足时整体隐藏。高频变化不要用强制播报。示例宿主 [phone.mjs](phone.mjs) 使用独立监听以避免修改生产播放器，实际接入不需要另启动画循环。

## 复验

从项目根进入本目录。Node 自带测试共 12 项，含 3,240 次合法合成快照纯函数检查、原 Q 图对应、候选文件摘要、实绘读数、手机和本地页面证据。浏览器使用本机 Chrome，环境变量 `CHROME` 可指定路径，全程串行，使用独立配置和调试管道，无服务端口。复跑时输出写入 `.local/visibility-next/` 新目录，保留现有记录。如生产模块与 Q 基线已不同，`compare.mjs` 会主动报出摘要不一致，避免误标为同版复验。

```powershell
Set-Location checks/phase5d/visibility-next
node --test compact.test.mjs evidence.test.mjs
node compare.mjs --cpu
node compare.mjs
node motion.mjs --cpu
node repeat.mjs
node phone.mjs
node gallery.mjs
```

[验收页检查](evidence/gallery.json)在 320、390、1024 宽各切换四组图并检验原图尺寸与裁切位置。已保留 [手机预览](evidence/gallery-320.png) 和 [桌面预览](evidence/gallery-1024.png)。供策划和设计对照，全部结果仍为待采纳候选。
