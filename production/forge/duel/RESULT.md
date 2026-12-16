# 跃铃双拍 · 第 11 轮 B 交接

[12.77 秒原速动作节选](evidence/preview.mp4) · [逐秒抽帧](evidence/motion-check.jpg) · [水墨首帧](evidence/opening-960.png) · [手机触屏模拟](evidence/live-sweep-352.png)

兔子跳芽和小熊猫小炭在鼓台上接力送星铃。玩家看亮台和方向提示跳出波纹，见到金色光圈时按回弹。成功连续接拍，漏拍后保留已有分数、失去一颗心并中断连拍。全程只有舞台、跳跃、表情、光圈与星铃，场景内无写实对抗或武器。人物、地貌和特效均由本模块原创绘制。

## 接入建议

[入口 index.mjs](index.mjs) 单文件导出 `createScene(config)`。浏览器需要 Canvas 2D 和 Path2D，支持时用 OffscreenCanvas 缓存远景。没有顶层 DOM、import、网络、外部文字输入、纹理或音源。可按当前外壳的模块打包方式加载。视口逻辑尺寸为 960 × 540，绘制会保留外壳变换。首次创建后可直接读快照与画首帧。

```js
import {createScene} from './production/forge/duel/index.mjs'
const config = {engine:'duel',world:'ink',feel:'flow',pattern:'pulse',
  difficulty:'normal',seed:42,target:5}
const scene = createScene(config)
const opening = scene.snapshot()
scene.draw(ctx)
// 后续每个逻辑步从外壳读取按键
scene.step(1/60,{left:true,right:false,up:false,down:false,action:false})
```

建议总控将动作键标为 **回弹**，只需左右和动作三键。共用外壳在本批验收时仍把未注册类型显示为「加速」，触屏按真实的 `data-key="action"` 按钮完成。建议操作说明写「左右点按跳到亮台，圈亮按回弹。出现方向时，先按左右对准。」左右同时按下互抵。向相邻台移动要点一次，连续两格要点两次。上下键不参与。回弹只认新按下，按住不能跨拍自动得分。

| 路线 | 空间与规则 | 推荐验证 |
| --- | --- | --- |
| `pulse` 节拍回弹 | 两座宽台交替，接球有快慢拍差。波纹散去后看星铃和收缩圆环，节拍条上的亮区可回弹 | [开场](evidence/opening-352.png) · [金圈时机](evidence/beat-352.png) |
| `switch` 读向转身 | 三座平行台，偶尔需跨两格。星铃飞出后左右键暂时改为原地瞄准。对准金色箭头再按回弹，铃送向对应一侧的接收圈 | [方向提示](evidence/turn-960.png) · [转身回送](evidence/return-352.png) |
| `sweep` 连跳蓄能 | 中台抬高。普通和简单连续落对两次，困难要三次，黄色蓄能珠点满才有来球。途中走错会丢失蓄能 | [空中换台](evidence/jump-352.png) · [连续两拍](evidence/chain-352.png) |

- 水墨有石桥、灯笼和远塔。雪岭有冰峰、林带和移动缆车。沙港有风化岩台、棕榈与热气球。夜城有发光楼群和扫动光束。同种子、同参数换景保留操作时序。
- 灵敏、平顺、厚重分别用 10、16、22 帧跳到相邻台，弧顶抬高 51、64、78 像素。落地前可预存下一次方向的窗口分别为 4、13、9 帧。回弹键可提前 3、8、5 帧暂存一次。早于缓冲区的输入要松手重按。
- 简单、普通、困难分别有 4、3、2 颗心。升难度会缩短预兆和飞行时间。时机线以拍心为零，回弹窗口分别为提前 19、14、10 帧至滞后 22、17、12 帧，另两条路线两端各放宽 3 帧。正负 5 帧内算正拍。接受回弹后星铃飞回 31 帧，抵达才加分。停步、只换台、长按动作不能得分。
- 目标 3、5、7 表示成功送回的次数。种子 1 至 9999 控制起始台或方向、预兆、来球节奏和舞台细节。达到目标或心耗尽后冻结，`reset()` 恢复同种子首帧。
- 快照含 `status/score/target/hint`。阶段 `cue` 读台，`flight` 来球，`window` 回弹，`return` 送回，`cheer` 计分，`miss` 漏拍。可观察 `lane/goal/pads/airborne`、`charge/requiredCharge`、`aim/requiredAim`、`ticksToBeat/canReturn`、`beatOffset`、`hp/combo/bestCombo` 及按键、事件、失误原因。只有来球阶段显示瞄准要求。快照副本无法写回场景。

## 内部验收

[回放驱动](tests/replay.mjs) 导出 `makeDriver(config)`，返回 `(snapshot,tick) => input`。只读公开提示、位置和拍点。按位回放顺序为左、右、上、下、动作。没有修改人物或注入得分。

- [全组合及对照](evidence/matrix.json) 覆盖四种世界、三条路线、三种手感、三档难度与三种目标的 324 组，每组采一个种子，包含 1 和 9999。全部获胜，重置后原输入终局完全一致。324 组无动作和 324 组只躲不弹都以零分失败。另 108 组五目标合成输入加入延迟后都在一分钟内完成。常规驱动五目标用时为 16.13 至 28.85 秒逻辑时间。
- [隔离 Edge 的实时时钟与按键](evidence/live.json) 使用种子 42、普通难度、目标 5。桌面键盘方向线 23.32 秒，352 像素触屏模拟蓄能线 23.82 秒、时机线 19.31 秒。三局均为零失误、五分，重开后归零。时长由脚本实际计时，未替换运行循环。属于合成操作，未测真人完成时间。
- [视觉记录](evidence/screens.json) 留存 7 个状态、两种尺寸。浏览器在第一次 step 前完成 snapshot 和 draw。首帧、重开和重新输入后的相同动作均核对像素一致性。另留[方向线外壳](evidence/live-switch-960.png)、[手机时机线外壳](evidence/live-pulse-352.png)、[手机蓄能线外壳](evidence/live-sweep-352.png)。图片截取游戏区域。首轮检查发现光圈遮脸和底部残影，已调整接球位置、遮挡次序和底色。无外部请求。
- [短片记录](evidence/preview.json) 将水墨时机、沙港方向、夜城连跳三局的首次得分依次剪接，共 383 帧。每两逻辑步取一帧，30 fps 原速 H.264，静音。仅作动作复核，未接内容池。

## 复验

在项目根目录执行。前三类基础检查只需要 Node。浏览器脚本用本机 Edge 和已有 Playwright，环境变量 `PW` 可指定安装目录。测试使用独立临时目录，不启动服务。

```powershell
node --check production/forge/duel/index.mjs
node --test production/forge/duel/tests/duel.test.mjs
node production/forge/duel/tests/matrix.mjs
node production/forge/duel/tests/check-evidence.mjs
node production/forge/duel/tests/screens.mjs
node production/forge/duel/tests/live.mjs
```

需要重录时，分别给 `matrix.mjs`、`screens.mjs`、`live.mjs` 添加 `--record`。运行 `node production/forge/duel/tests/preview.mjs` 会使用 FFmpeg 和 ffprobe 替换同名视频及记录。检查脚本对照生产源码和 17 张 PNG、短片与报告。逐秒抽帧图是本次画面检查用的辅助图。

边界为视觉拍点与单人舞台对招。没有独立音轨、自由移动、招式编辑或联机。未读取保留评测题，未改写外壳、内容映射或工作台。全库命中率、真机性能和真人难度尚待复核。
