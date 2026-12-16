# 双桨灯会 · 同屏轮流

第 13 轮 AA 批独立候选。阿栗和团团共用一套控制，单人可以换手玩，也可以同屏两人轮流。没有联网、第二个独立输入通道或匹配系统。未接入工作台、首抽、保存格式或主线导出。只新增本目录。

## 直接试玩

三个文件各自独立，下载任一份或用浏览器从本机打开。点「开始试玩」后行动，P 暂停，重来会回到同一局。三份都用普通难度、平顺手感、目标 5、种子 41。

| 样例与对应动作 | 第一盏灯怎么点 | 失败与补救 |
| --- | --- | --- |
| [双桥相会](samples/sweep.html) · sweep · 水墨 | 点团团所在下排的彩盘，点上排另一块彩盘让阿栗过门，最后依次点两座灯亭。上下选人，左右走，空格换人。 | 同伴没过门前离开彩盘会关门，过门后保持打开。撞门也费一步，可以换人回盘补救。两人均到亭才得分。 |
| [渡口交灯](samples/switch.html) · switch · 雪岭 | 选中间三座渡口之一，两排各走到同一列，再点亮起的梯费或按空格交灯。把接灯人送回亭。上下指定人，左右走。空格按局面执行换人、交灯、回亭一步。 | 两人共用路钱。横向按每段价格收费，交灯再付一次梯费。要给接灯人算上回程。交灯前可改道，已经花的钱不会退。 |
| [合拍点灯](samples/pulse.html) · pulse · 沙海 | 看白箭头，进绿区点船或按空格。换手后再中一次得一盏。也可分左右两键轮流划，阿栗按左，团团按右。上键等效空格。 | 绿区耗一，金心最多回一，划空或超时扣二并断连。下键每盏最多休一次，换手补至多两点并断连。体力跨灯保留，最后一桨点满目标时可刚好用尽体力。 |

[四世界首帧](samples/first.png) 含第四套夜都楼群。水墨石峰与塔、雪山针林、沙丘村落、夜间高架按不同轮廓绘制。世界影响布景，规则由玩法分支决定。角色、栈道、灯船、抛灯和船桨均由场景内 Canvas 2D 代码绘制，无外部图像、库、字体下载或素材请求。

## 可接入部分

- [index.mjs](index.mjs) 唯一导出 `createScene(config)`。初始即可调用 `snapshot()`、`draw(ctx)`。逻辑画布 960×540，每次 `step(1/60,input)` 推进一帧，外壳负责累计帧间隔、暂停、重开按钮及得分提示。不要把可变帧时直接当成一串逻辑步传入。`reset()` 恢复初始状态。输入字段为 `left,right,up,down,action` 的持续布尔值，离散动作需松开后再按。落脚前最多记最后一键，方向长按可连走，撞门会停。
- 配置为 `{engine:'relay',pattern:'sweep',world:'ink',feel:'flow',difficulty:'normal',seed:41,target:5}`。分支 sweep / switch / pulse，世界 ink / alpine / dusk / neon，手感 snap / flow / weight，难度 easy / normal / hard，整数种子 1 至 9999，独立场景支持 3、4、5、6、7。母版可沿用 3、5、7。非法配置抛出 TypeError。
- [adapter.mjs](adapter.mjs) 提供 `controlScheme(c)`、`firstStep(c)`、`decisionFor(c)`、`makeDemo(c)`、`explainFeel(c)`、`createGestures(c)`。控制说明按分支取数组，直点构造器可单独序列化。需要总控注册引擎、三分支、控制说明、提示和直点分发。调用公共播放接口 `mountPlayer(el,createScene,c,createGestures)` 前，播放器自己的 controlScheme 需能识别 relay。[samples.mjs](samples.mjs) 演示了只在内存中插入本分支说明、打包本机页面的方式。离线页中未打包操作策略。
- 桥接接收 960×540 逻辑坐标。`g.tap(x,y,snapshot)` 只选一位搭档与一个目的地，或按一次行动键。空键时逐逻辑帧调 `g.step(snapshot) || {}`，`g.pending()` 查询，暂停、重开、键盘接管时调 `g.clear()`。走到关门处会停，沿途逐格收费。对齐的梯费可点，未对齐时不会自动会合。落桨由点击那一刻决定。画面外的五键触屏区也能独立操作。
- 快照含 `status/score/target/hint/tick/phase/active/actors/energy/history`。两路线可查 `platforms/plates/gates/open/latched/roads/fares/canPass/handed/transfer`。船上可查 `meter/landing/center/window/pending/lastStroke/streak/rest/clock/deadline`。彩色珠是当前刻度，白箭是此刻按下后的实际落点。非末灯后有 39 帧点灯动画。步行列和费用在起步时记账，落地后判定送达。
- [tests/replay.mjs](tests/replay.mjs) 提供 `makeDriver(c,{mistake:false})` → `(snapshot,tick)=>input` 及 `replay(c,runs)`。只用公开快照和五键，无未来试跑。故意失败时改为往返耗步、走最贵渡口或偏离绿区划桨。录制格式为 `[按键掩码,帧数]`，左 1、右 2、上 4、下 8、动作 16。触点为 `[输入前 tick,x,y]`。每次复播使用新场景。测试使用默认 60 Hz，未验证母版额外 tempo 变速或其他可选挑战。

## 可复查结果

[同局双路线](tests/branches.json) 保存六次完整通关输入，表内读数取第一盏。各分支在 A/B 分歧后继续以公开操作完成余下目标。

| 分支 | A | B | 实际取舍 |
| --- | --- | --- | --- |
| 开桥 | 先踩近盘，换手 3 次 | 先让搭档走到门前，换手 5 次 | 都走 10 步，余 7 脚力。先站位可行，省不下脚力。 |
| 交灯 | 左渡口，7 步花 15 | 右渡口，5 步花 15 | 都余 4 枚。中间路线要 20 枚，本局仅 19 枚，回程超支。 |
| 划桨 | 同样先失手再划进绿区，直接接第二桨，余 3 | 休息换手再连中，余 4 | B 多划一次，首灯从 43 帧变为 63 帧。 |

- 三难度依次给开桥 20 / 17 / 14 步，交灯在本关最低路费上加 6 / 4 / 2 枚，划桨共用 9 / 7 / 6 点体力，绿区半宽依次为全条的 18.7% / 15.7% / 13.5%，节拍周期和超时余量也随难度变化。
- 同一段右、左输入，snap / flow / weight 累计在途 14 / 24 / 38 帧，长按首次续步延迟为 15 / 24 / 34 帧。划桨同在 tick 14 按动作，起桨延迟 0 / 4 / 9 帧，实际落点从左起为 76% / 69% / 61%。原始刻度在 [evidence.json](tests/evidence.json) 的 sameInput。
- [矩阵与实跑按键](tests/evidence.json) 覆盖 3 分支 × 4 世界 × 3 手感 × 3 难度 × 5 目标，每组一个轮换种子，每分支 180 个不同种子。540 次按键、540 次触点均完成，逐关账本一致。540 次故意错误均按预期失败。每次重播逐字段比对最终快照并核对重置。另对 9999 个种子的困难首关检查机关次序、渡口预算和金心可达性，未穷举每个种子的完整局。
- 每次负控最长 2100 帧。540 次静置与 2700 次单键长按均未得分。开桥、交灯允许静止思考，划桨超时耗尽体力。每 12 / 24 / 36 帧固定按一次动作，开桥与交灯各 0/540 成功，**划桨 14/540 碰巧通关**，其中简单 13 次、困难 1 次。逐例保存在 matrix.pulse.cycleWins。保留这一风险，没有检测脚本或按频率封禁。想强调路线决策优先选交灯，想强调沟通顺序选开桥，划桨适合短时轮流体验。
- [浏览器记录](samples/browser.json) 为本机隔离 Chrome 分别打开三个离线文件，桌面 1120×890 使用 DOM 键盘事件，352×700 使用浏览器触控模拟。全部 12 次胜负、分数、提示与场景一致，暂停、重开、无横向溢出、音效开关可用。桌面通关帧数依次 836 / 668 / 465，直点为 851 / 678 / 465。使用受控 RAF 驱动公共播放器，未测真人节奏、物理手机、实际音质或多人网络。手机画布实宽 338，横路数字较小，建议保留外壳大触键与提示。
- 实拍可看 [开桥桌面](samples/sweep-desktop.png)、[开桥手机](samples/sweep-phone.png)、[交灯桌面](samples/switch-desktop.png)、[交灯手机](samples/switch-phone.png)、[划桨桌面](samples/pulse-desktop.png)、[划桨手机](samples/pulse-phone.png)。本轮已据实拍调整抛灯轨迹，避免遮脸，满体力提示也已区分。

## 复验

从项目根目录进入 `production/forge/relay` 后运行。Node 24.16.0，无第三方运行时。浏览器脚本默认使用 Windows 本机 Chrome，环境变量 CHROME 可指定浏览器可执行文件。通过匿名管道驱动独立临时配置，未启服务器。

```powershell
node --test tests/relay.test.mjs
node tests/branches.mjs
node tests/matrix.mjs
node samples.mjs
node tests/art.mjs
node tests/browser.mjs
```

默认复验只读取已交付证据。首建命令为 `node samples.mjs --write`，其余 branch、matrix、art、browser 脚本首次留档用 `--record`，均拒绝覆盖。若公共播放器后续改变，样例源码重建比对可能报告差异，请保留本版成品，在单独副本中评估重建。浏览器复验可直接对已有 HTML 运行。
