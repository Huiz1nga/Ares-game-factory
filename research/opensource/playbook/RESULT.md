# 造场第 11 轮 E 批 · 手感怎么验，作者为何再开一局

2026-12-15，基线 `1f2755b`。本包只做研究和内部合成验收，未改游戏、生成器或 UI。

## 给总控的三个决定

1. **保留手柄双阈值。** 公开函数 `padInput` 在 210 个合成轴样本上与独立判定完全一致。把摇杆贴近启动边界时，单阈值会把一次持续操作拆成三次。优先回归按住、反向、回中和断开。多指同键的误停另测。
2. **用到达时间和落地窗口验手感。** 平台驾驶三档能按步数排出快慢，跳跃允许的预按与离地量也能独立复现。新世界或节奏改动后按真实动作重测。不要用换色或外部车轮的角度代替响应测试。
3. **暂缓给现有牌组加保底。** 1,620 个平台合成开局每手都有 2–3 张可直接出的牌。新费制若测出无法直接出牌，再比较自然发牌和单次换牌。下一轮优先试验同种再跑差值与可撤销的改版，分两次测试。

## 可复验结果

`node probe.mjs` 仅在本地读取平台公开入口，以 60 Hz 驱动。记录位于 `measurements.json`，包含四个本地输入模块的 SHA-256。所有步数均为模拟步。实机事件延迟、渲染帧率和人的主观喜好尚未测量。

| 手感 | 从中位到 +60% | 立即反打到 −60% | 简单 跳跃 | 普通 跳跃 | 困难 跳跃 |
|---|---:|---:|---:|---:|---:|
| snap 灵敏 | 4 | 6 | 8 / 7 | 7 / 6 | 5 / 5 |
| flow 平顺 | 8 | 13 | 10 / 9 | 9 / 8 | 8 / 7 |
| weight 惯性 | 12 | 18 | 9 / 7 | 7 / 6 | 6 / 5 |

- 驾驶以 `snapshot().steering` 为准，右转首次达到 0.60 后下一步立刻改按左。重置后验证左转对称。三档难度得到相同的响应步数。这里不测过弯成功率或横向位移。
- 跳跃两列数字分别是落地前预按的最大步数与走下边缘后第几步仍能补跳。原地轻点后逐次将第二次按下前移，另从台边走下后逐次延迟按下，分别扫 1–15 步。第二次按下可能改变顶点附近重力，故逐次按该次实际落地时刻计。另查长按 90 步不会自动二跳。驾驶与跳跃取 ink、sweep、目标 5，遍历三档手感与三档难度各 9 组，以不同合成种子测局部动作。相同数值不代表全关难度相同。
- 牌组遍历 4 世界 × 3 目标 × 3 路线 × 3 难度 × 3 手感 × 5 个按序生成的种子。启动和重置的手牌一致。按 `playable` 可操作且预览未封锁，再排除 `preview.recycle` 才算可直接出。两类计数为零的起手都为 0。本轮不推断中后盘或其他种子。
- `index.mjs` 是自写的纯计算函数。以下对照来自 `examples.mjs` 的公开合成输入，独立于上表的平台测量。上游只读文本，原项目未执行。`contrasts.json` 按 ID 提供参数范围、拒用条件和证据编号，历史编号可查相邻的 `regimes/records.json`。

## 八个制作验收对照

| 入口 | 输入与本地结果 | 适用边界 |
|---|---|---|
| `edges`、`analog` | 围绕 0.32 抖动，单阈值 3 个上升沿，0.32 启动与 0.20 释放只产生 1 个。两种设备在扣完各自死区后的半行程输出 0.50 和 0.35。 | 启停阈值来自当前平台。曲线来自 pb-244 两条设备路径。平台五键协议已丢失连续幅度，不能再套曲线。 |
| `touches` | 双指压同一方向，松一指。共享布尔会中断，逐指归属仍保持，最后取消归零。 | pb-211 / 229 / 253。模拟事件没有覆盖浏览器指针捕获的滑出差异，实机需查焦点、取消和多指交叉。 |
| `wheel` | 与瞬时 1 步比较，0.4 rad 与 2.5 rad/s 在 60 Hz 到顶需 10 步，满舵反打 20 步。 | pb-239 是恒速限幅，pb-240 还受车速影响。本地驾驶是指数追随。三者不可直接比参数。 |
| `jumps` | 单点按跳扩展为提前 100 ms、离地 120 ms，60 Hz 预按 5 步或晚 7 步有效。 | pb-245 的 Unity 首关提供秒值。本例采用严格小于，第一空中样本为离地原点，只在新着地后恢复许可。窗口等号与本地时序另测。 |
| `cues` | 足部高度与速率的进入、保持门限分开，另加连续 2 步，声光触发从 3 次降至 1 次，多等 1 步。 | pb-241 有离线后处理。连续 2 步是本地实时假设，可能漏掉短接触。不能延迟碰撞或把米直接换成像素。 |
| `yieldsFor` | 1100‰ 下单次 10 件得 11。拆 10 次每次 1 件，逐次截断只得 10，按物品保留余数得 11。 | pb-251。仅同轮同倍率同类货物可比较，先区分可发数和实收入仓数。 |
| `deal` | 费用 1–6、预算 3、取 3 张。穷举 720 个有序牌堆，自然起手无支付选项 36 次，仅需这 36 次单换便可归零。 | pb-237 / 238 的补牌与预览启发了本地实验。保底换牌是新增假设。全堆均过贵时不造牌。 |
| `replay` | 合成行各有 7 个完整机会、1 个缺失。对照含 1 次同种自主再试，示例另加 1 次同种改版并保留副本。 | 该构造只验证分母和分类，不能作为效果量。pb-212 / 228 / 243 / 247 支持对成绩、练习和副本分开管理。 |

## 作者何时会主动再玩

以下问题只能用后续经授权的真人观察回答。当前没有采集任何玩家数据，未接入遥测或发布功能。

| 机会 | 对照与单一改动 | 主观测及否定条件 |
|---|---|---|
| 有个人基准，刚刚错过一关 | 两组同种子同复位点同按钮，仅一组额外显示距本人最佳还差几步。无历史基准者另分组。 | 看再次起局且做出有效输入的比例，另记同一处是否连续失败。仅重启次数增加不能支持提示有效。 |
| 已过关，想试另一种策略 | 维持原版和最佳成绩保护不变。仅一组提供基于当前种子、只改一个参数的副本快捷入口。 | 看同种改版后实际操作和保留副本两项。若只点另存而未玩，不计为主动重玩。若覆盖原版则立即判失败。 |
| 修改或生成中断 | 同一份本地合成配置故意缺一个引用，两组都能恢复。仅一组把失败定位到具体引用，并指出可恢复的上一修订。 | 看成功修复后再次有效操作。修复率上升而试玩无变化，只说明定位有用。不能把自动恢复计入意愿。 |
| 升级后收益不直观 | 两组相同倍率和结算，只给一组显示未兑现余数。 | 看是否自愿再次试验拆单或整批，另查结算总数不变。若真实获得物不同则对照失效。 |

**实施口径**　先按引擎、终局原因和输入设备分层，同层随机安排提示或中性对照，每次只改一件事。保持可见时长、操作数和初始状态一致，副本快捷入口的实验测的是便利性。每位作者只记一次独立机会，不把同一个人的多次尝试当独立样本。分组报告原始分子、分母、完整观察不足数，真实样本不足时不做胜负推断。

**录入约束**　主持人只编码匿名合成格式。默认窗口从可操作结算页出现到 30 秒止，完整无操作也占分母，观察中断单列。只编码窗口内第一次手动再开及其在同一窗内的有效决策，自动播放忽略。有效决策需按键释放后再次按下并产生可见状态变化，选项悬停和自动托管不算。种子相同且规则相同为同局再试，同种改规则为改版，换种另列。规则相同指引擎、世界、手感、路线、难度、目标、版本及辅助条件均相同。副本只有在明确保留后才记 `savedCopy`。每次改窗口需重新从观察记录编码 `decisions`，函数不推断事件顺序。禁止从短链、点赞或副本创建推断传播。

## 来源与证据强度

历史按仓库 owner/repo 忽略大小写后有 153 个唯一仓，151 个有固定版本及许可留证。本轮再排除历史别名，新收 37 个，合并共 190 个唯一仓。历史含组件、样例和未充分确认条目。**本轮可计游戏 29 个**，另列生产工具 5 个、样例 2 个、许可分界待定游戏 1 个。工具和后两类均不计入 29。没有用分支、组件数量或原帖充数。去重不证明仓库之间不存在未声明的派生关系。

- A 共 14 个，有固定许可正文，至少两个非说明文件可交叉读，例如输入脚本和场景绑定。
- B 共 21 个，有固定许可正文和实现，关键分支主要从单个文件核对。
- C 共 2 个，OpenClonk 根目录 ISC 与 planet 目录 CC 文本分开，脚本覆盖范围未判定。导航样例仅在包清单与说明中见 MIT 声明。两个均只列线索，不作定量对照的依据。
- 标签描述文档链完整程度。未对上游编译、性能、移动设备或作者效果作验证。许可标签记录固定修订里的声明，不构成素材授权。所有代码、音画、地图、字库、角色、标识、第三方依赖、模型和生成内容都未导入。尤其注意 pb-244 的地图地形、pb-245 的美术、pb-252 的字体和 pb-253 的第三方资源。

### 近期公开 X 原帖

只用 X 官方公开嵌入中可见的作者段落、账号、日期及所含 t.co 首跳。未登录，未取视频。未用二手转述替代原帖。只有 Selune 的链接直接指定发行版本，其余仓库按核验时固定提交，不能声称发帖当日也是该提交。

| 公开日期与发帖人 | 固定项目 | 支持范围 |
|---|---|---|
| [October 30, 2026 · President Zero](https://x.com/_zeroentropy_/status/2116049111795519650) | [powerhouse90/motionbridge · 53a2e5fd](https://github.com/powerhouse90/motionbridge/tree/53a2e5fd46648eeb3bf5a3c685f10d1717620321) | 动作接触工具发布自述，仓库首跳 |
| [November 30, 2026 · Charles Hoskinson](https://x.com/IOHK_Charles/status/2127289975658172827) | [CharlesHoskinson/selune · 1c8219db](https://github.com/CharlesHoskinson/selune/tree/1c8219db01198e62acaa7e918b0b5ef8df3e8218) | 创作引擎发布，首跳指向 v0.2.0 发行页 |
| [September 16, 2026 · isaacmason](https://x.com/isaac_mason_/status/2100050524842475874) | [isaac-mason/scifi-fetch-quest · 187b94b2](https://github.com/isaac-mason/scifi-fetch-quest/tree/187b94b209011b53b9a7fe8ea231b0a95f4a7956) | 任务导航样例发布，仓库首跳 |
| [September 19, 2026 · Haki](https://x.com/Hakisol/status/2101256215208620458) | [Sxholar/Ripboard · da8818d6](https://github.com/Sxholar/Ripboard/tree/da8818d6ec759fbc5f2e8254843fcd9dfbc1c361) | 图像编辑工具发布，仓库首跳 |

### 复验方法

在项目目录下使用当前 Node 与 Python 标准库。不启动服务，不需要 npm 安装。前三个脚本可分别查看独立示例、平台实测和离线目录校验。Python 复用项目自有的 `research/opensource/verify.py` 及历史研究库，单独复制算法时只需 `index.mjs`、`examples.mjs`、`playbook.test.mjs`。

```powershell
Set-Location -LiteralPath './research/opensource/playbook'
node examples.mjs
node probe.mjs
python -B -X utf8 audit.py
node --test playbook.test.mjs integration.test.mjs
```

可选 `python -B -X utf8 audit.py --online`。本次新文本 117 份，加上旧库复引 8 仓的 27 份，144 个 GitHub 固定文本 SHA-256、4 条 X 嵌入及 4 个首跳通过，共 152/152。另核对 Selune 发行页包含固定提交链接。脚本只向公开托管站点匿名取文本及短链首跳，不执行返回内容。哈希变化或站点拒绝请求需人工复核。语义与许可边界仍需阅读原文。

### 逐项查证

首列是 `records.json` 编号与等级。仓库链接打开固定实现首个锚点，许可列打开对应版本文本。完整机制、其余行号及适用条件在该条 `observed`、`files[].links` 与 `limit`。最后一列均为待测假设。

| 编号 | 类别 | 实现 | 许可文本或声明 | 重试与创作观察 |
|---|---|---|---|---|
| pb-210 · A | 控制 / 游戏 | [supertuxkart/stk-code](https://github.com/supertuxkart/stk-code/blob/d9801c670f13b46e3d522c476ba5550123b03eff/src/input/gamepad_device.cpp#L63-L68) | [GPL-3.0-or-later](https://github.com/supertuxkart/stk-code/blob/d9801c670f13b46e3d522c476ba5550123b03eff/COPYING) | 弯心微调后松手，观察同一弯的二次修正次数。 |
| pb-211 · A | 控制 / 游戏 | [SuperTux/supertux](https://github.com/SuperTux/supertux/blob/f71216dadadaa5d5d4f5cdfcbd6c8e10da6dbfa2/src/control/game_controller_manager.cpp#L157-L184) | [GPL-3.0-or-later](https://github.com/SuperTux/supertux/blob/f71216dadadaa5d5d4f5cdfcbd6c8e10da6dbfa2/LICENSE.txt) | 按住前进时松开跳跃，观察跑跳连贯后是否自愿重试远台。 |
| pb-212 · B | 重试 / 游戏 | [DDNet/DDNet](https://github.com/DDNet/DDNet/blob/8eb72cb4c2c07a5006fa885344c2f7faf5a7e7c9/src/game/client/components/ghost.cpp#L427-L452) | [Zlib 类，依 license.txt](https://github.com/DDNet/DDNet/blob/8eb72cb4c2c07a5006fa885344c2f7faf5a7e7c9/license.txt) | 同场次只差一步时给出个人差值，记录是否同种再跑。 |
| pb-213 · B | 转向 / 游戏 | [VDrift/vdrift](https://github.com/VDrift/vdrift/blob/b4338c00ae8449385709e928deb873384cfef75f/src/carcontrolmap.cpp#L55-L70) | [GPL-3.0-or-later](https://github.com/VDrift/vdrift/blob/b4338c00ae8449385709e928deb873384cfef75f/LICENSE) | 掉头后展示回正耗时，观察是否调整响应再跑。 |
| pb-214 · B | 重试 / 游戏 | [stuntrally/stuntrally3](https://github.com/stuntrally/stuntrally3/blob/9f5d12e11a5a0b9e1cc370ae05fbdd1cb3a442db/src/game/Challenges.cpp#L180-L196) | [GPL v3 文本](https://github.com/stuntrally/stuntrally3/blob/9f5d12e11a5a0b9e1cc370ae05fbdd1cb3a442db/License.txt) | 通关保留方向记录，观察下一次选反向或继续正向。 |
| pb-215 · B | 反馈 / 游戏 | [xmoto/xmoto](https://github.com/xmoto/xmoto/blob/539984a84e8b1ad6f1ab7f90f92e5af9c9878e1c/src/xmoto/Replay.cpp#L705-L723) | [GPL-2.0-or-later](https://github.com/xmoto/xmoto/blob/539984a84e8b1ad6f1ab7f90f92e5af9c9878e1c/COPYING) | 复盘标出第一次失衡，观察是否从该段再试。 |
| pb-216 · B | 经营 / 游戏 | [widelands/widelands](https://github.com/widelands/widelands/blob/666fc06e86ef1526379c7434fcac1f2f70f0b4f3/src/economy/input_queue.cc#L38-L64) | [GPL-2.0-or-later](https://github.com/widelands/widelands/blob/666fc06e86ef1526379c7434fcac1f2f70f0b4f3/COPYING) | 显示下一轮缺口，观察作者是否在同局改供给比例。 |
| pb-217 · B | 经营 / 游戏 | [unknown-horizons/unknown-horizons](https://github.com/unknown-horizons/unknown-horizons/blob/d1796860cbeaf182a5be5018d34bd2e08d800859/horizons/world/storage.py#L230-L247) | [GPL-2.0-or-later](https://github.com/unknown-horizons/unknown-horizons/blob/d1796860cbeaf182a5be5018d34bd2e08d800859/doc/LICENSE) | 满仓时显示挤掉了多少原料，观察是否换出货顺序。 |
| pb-218 · B | 经营 / 游戏 | [freecol/freecol](https://github.com/freecol/freecol/blob/417b6ed80535b19242f979cc1723fc1345e3136f/src/net/sf/freecol/common/model/MarketData.java#L319-L381) | [GPL-2.0-or-later](https://github.com/freecol/freecol/blob/417b6ed80535b19242f979cc1723fc1345e3136f/LICENSE) | 给出多卖一件后的报价，观察作者是否重做订单顺序。 |
| pb-219 · B | 经营 / 游戏 | [lincity-ng/lincity-ng](https://github.com/lincity-ng/lincity-ng/blob/1e74e55179e863516e76cef32fa98b3969711fcb/src/lincity/modules/organic_farm.cpp#L85-L120) | [GPL-2.0-or-later](https://github.com/lincity-ng/lincity-ng/blob/1e74e55179e863516e76cef32fa98b3969711fcb/COPYING.txt) | 预告供电前后产量，观察是否调整建设次序。 |
| pb-220 · C | 经营 / 待定 | [OpenClonk/openclonk](https://github.com/OpenClonk/openclonk/blob/88e6f92dc97830d7cdbdff945be10c71afce7f1c/planet/Objects.ocd/Structures.ocd/WindGenerator.ocd/Script.c#L100-L118) | [根目录 ISC，planet 另有 CC 文本，脚本范围待定](https://github.com/OpenClonk/openclonk/blob/88e6f92dc97830d7cdbdff945be10c71afce7f1c/COPYING) | 连续风速改成档位图，观察是否据此重排储能。 |
| pb-224 · B | 生成 / 工具 | [mcontre4/ai-games-open-source](https://github.com/mcontre4/ai-games-open-source/blob/46212af82cc0a5d75bbbf58503012fb86979533c/packages/application/src/generate.ts#L164-L179) | [MIT](https://github.com/mcontre4/ai-games-open-source/blob/46212af82cc0a5d75bbbf58503012fb86979533c/LICENSE) | 把失败前的版本设为可见分支，观察作者是否愿意再改一条规则。 |
| pb-225 · B | 生成 / 工具 | [htvu/ohmygame-game-studio](https://github.com/htvu/ohmygame-game-studio/blob/be73d70c64fb6e9e382bb23c89e7d6f083f59b5e/src/daemon/canvas-check.ts#L10-L39) | [Apache-2.0](https://github.com/htvu/ohmygame-game-studio/blob/be73d70c64fb6e9e382bb23c89e7d6f083f59b5e/LICENSE) | 把错误定位到一条引用，观察作者修复后是否重开。 |
| pb-226 · B | 魔改 / 工具 | [monotio/agi](https://github.com/monotio/agi/blob/1a258f730af2a175d6b409ba1522151773c5a896/app/src/authoring/gameRecording.ts#L36-L54) | [MIT](https://github.com/monotio/agi/blob/1a258f730af2a175d6b409ba1522151773c5a896/LICENSE) | 让作者对比同输入改规则前后的分岔点，观察是否保留两个版本。 |
| pb-227 · B | 触控 / 游戏 | [danielknobe/blobbyvolley2](https://github.com/danielknobe/blobbyvolley2/blob/c28c5fa87872b7592f34f5f86196e93d127b6cf9/src/input_device/TouchInput.cpp#L81-L118) | [GPL-2.0-or-later](https://github.com/danielknobe/blobbyvolley2/blob/c28c5fa87872b7592f34f5f86196e93d127b6cf9/COPYING) | 记录换手后第一次误跳，观察是否愿意再打同一回合。 |
| pb-228 · B | 重试 / 游戏 | [pingus/pingus](https://github.com/pingus/pingus/blob/7aaf1dec5868132f5348d98c2be2794a0543a9cd/src/pingus/savegame_manager.cpp#L103-L122) | [GPL-3.0-or-later](https://github.com/pingus/pingus/blob/7aaf1dec5868132f5348d98c2be2794a0543a9cd/LICENSE.txt) | 过关后允许重开，观察作者是否敢试另一条解法。 |
| pb-229 · B | 触控 / 游戏 | [js13kGames/mawlight](https://github.com/js13kGames/mawlight/blob/b6d9659f8e4733f7885d58d8ff76fb656b65b6b6/index.html#L536-L555) | [Apache-2.0](https://github.com/js13kGames/mawlight/blob/b6d9659f8e4733f7885d58d8ff76fb656b65b6b6/LICENSE) | 缩屏后再走窄道，记录复玩时误滑是否减少。 |
| pb-231 · B | 控制 / 游戏 | [js13kGames/onoff](https://github.com/js13kGames/onoff/blob/af08496166fd0cfd198630ba197a4008b6468834/src/keys.js#L16-L26) | [MIT](https://github.com/js13kGames/onoff/blob/af08496166fd0cfd198630ba197a4008b6468834/LICENSE) | 断开后接键盘继续，观察同段能否立即重试。 |
| pb-232 · B | 反馈 / 游戏 | [jonathan-vallet/js13k-2024](https://github.com/jonathan-vallet/js13k-2024/blob/95cc8b7f3d049f1cdf13236786533f2af3ced7e5/src/js/20-character-movement.js#L1-L23) | [MIT](https://github.com/jonathan-vallet/js13k-2024/blob/95cc8b7f3d049f1cdf13236786533f2af3ced7e5/LICENSE) | 一步走错后可撤回，观察是继续推演还是整局重开。 |
| pb-235 · A | 触控 / 游戏 | [picosonic/js13k-2024](https://github.com/picosonic/js13k-2024/blob/2a08f83fa3935fc981ac6efce26e2b9d6d34a5ed/inputs.js#L101-L120) | [MIT](https://github.com/picosonic/js13k-2024/blob/2a08f83fa3935fc981ac6efce26e2b9d6d34a5ed/LICENSE) | 同一短局切横竖屏，记录第一次对角动作是否仍成功。 |
| pb-237 · A | 牌组 / 游戏 | [rjroy/shattered-worlds](https://github.com/rjroy/shattered-worlds/blob/f0b1bc40736818bff01c3621a3780eafe8859030/src/core/engine/draw.ts#L191-L224) | [MIT](https://github.com/rjroy/shattered-worlds/blob/f0b1bc40736818bff01c3621a3780eafe8859030/LICENSE) | 保留两张后给出补牌构成，观察作者是否换留牌策略。 |
| pb-238 · B | 牌组 / 游戏 | [axel-pm/roadmap-raiders](https://github.com/axel-pm/roadmap-raiders/blob/99a1863011f60628ae54283c6dad24c7f84eb8f3/src/engine/combat/engine.ts#L693-L709) | [MIT](https://github.com/axel-pm/roadmap-raiders/blob/99a1863011f60628ae54283c6dad24c7f84eb8f3/LICENSE) | 首手费用过高时预览后续选择，观察作者是否主动换牌。 |
| pb-239 · A | 转向 / 游戏 | [Cyteon/racing-game](https://github.com/Cyteon/racing-game/blob/4ff36246458944f88cb84d5569b25de237b92545/scripts/car.gd#L23-L35) | [GPL v3 文本](https://github.com/Cyteon/racing-game/blob/4ff36246458944f88cb84d5569b25de237b92545/LICENSE) | 显示实际追随延迟后，让作者只改转向速率再试。 |
| pb-240 · A | 转向 / 游戏 | [Pro1d/ScreechyRally](https://github.com/Pro1d/ScreechyRally/blob/0af777cc3d8529a58a8f15c5ae783d3e2fbce011/scripts/CarDrift.gd#L293-L305) | [MIT](https://github.com/Pro1d/ScreechyRally/blob/0af777cc3d8529a58a8f15c5ae783d3e2fbce011/LICENSE) | 同弯分别低速、高速过，观察作者是否挑一个速度再挑战。 |
| pb-241 · B | 反馈 / 工具 | [powerhouse90/motionbridge](https://github.com/powerhouse90/motionbridge/blob/53a2e5fd46648eeb3bf5a3c685f10d1717620321/motionbridge/core/contacts.py#L127-L142) | [Apache-2.0](https://github.com/powerhouse90/motionbridge/blob/53a2e5fd46648eeb3bf5a3c685f10d1717620321/LICENSE) | 落地仅触发一声或一圈，观察作者是否愿意重看并修正动作。 |
| pb-242 · A | 经营 / 游戏 | [madavidCoder/CodeClicker](https://github.com/madavidCoder/CodeClicker/blob/a2d932fd402f9bd3c6e64eb6f96595db33961a5a/item.gd#L85-L109) | [MIT](https://github.com/madavidCoder/CodeClicker/blob/a2d932fd402f9bd3c6e64eb6f96595db33961a5a/LICENSE.md) | 展示下一升级改变速度还是产量，观察是否重新规划购买顺序。 |
| pb-243 · B | 重试 / 游戏 | [aarushshettyv-rest/neon_dash](https://github.com/aarushshettyv-rest/neon_dash/blob/e38a262847625808bdd76ad01db10450d50c9bba/game.js#L4666-L4673) | [MIT](https://github.com/aarushshettyv-rest/neon_dash/blob/e38a262847625808bdd76ad01db10450d50c9bba/LICENSE) | 把反复失败的一段变成自选练习点，观察是否再回正式局。 |
| pb-244 · A | 转向 / 游戏 | [roge-rm/SnapRacers](https://github.com/roge-rm/SnapRacers/blob/caa27172f6d829435f2abeac8912e497d6f10cae/scripts/ui/touch_controls.gd#L512-L523) | [GPL-3.0-or-later](https://github.com/roge-rm/SnapRacers/blob/caa27172f6d829435f2abeac8912e497d6f10cae/LICENSE) | 作者用两个设备试同一弯，观察改曲线后是否保留这一版本。 |
| pb-245 · A | 跑跳 / 游戏 | [Vexneth/Sunny-Place-Plus](https://github.com/Vexneth/Sunny-Place-Plus/blob/676e056461e321a577c9d176ee0e478d7a9f3bf0/Assets/Scripts/PlayerController.cs#L175-L193) | [MIT](https://github.com/Vexneth/Sunny-Place-Plus/blob/676e056461e321a577c9d176ee0e478d7a9f3bf0/LICENSE) | 在差一步失手时提示早晚量，观察作者是否愿意同平台再跳。 |
| pb-247 · A | 魔改 / 样例 | [CharlesHoskinson/selune](https://github.com/CharlesHoskinson/selune/blob/1c8219db01198e62acaa7e918b0b5ef8df3e8218/games/selunecraft/src/web/world_store_idb.mbt#L2693-L2728) | [Apache-2.0](https://github.com/CharlesHoskinson/selune/blob/1c8219db01198e62acaa7e918b0b5ef8df3e8218/LICENSE) | 原版可恢复时，观察作者是否另存并试玩一条改动。 |
| pb-248 · C | 反馈 / 样例 | [isaac-mason/scifi-fetch-quest](https://github.com/isaac-mason/scifi-fetch-quest/blob/187b94b209011b53b9a7fe8ea231b0a95f4a7956/src/path-trail.ts#L16-L24) | [MIT 仅 package.json 与 README 声明](https://github.com/isaac-mason/scifi-fetch-quest/blob/187b94b209011b53b9a7fe8ea231b0a95f4a7956/package.json) | 迷路时开启路径再主动关掉，观察是否愿意自行重走。 |
| pb-249 · A | 经营 / 游戏 | [sutheimernico/incremental-game](https://github.com/sutheimernico/incremental-game/blob/8d10f8658294a96d00d9bc2ac5edc0f01b9533d5/src/economy/prestige.ts#L1-L13) | [MIT](https://github.com/sutheimernico/incremental-game/blob/8d10f8658294a96d00d9bc2ac5edc0f01b9533d5/LICENSE) | 预告下一阈值和永久收益，观察作者是否延迟重开以多取一点。 |
| pb-250 · A | 经营 / 游戏 | [Shaan-alpha/Cog-and-Cosmos](https://github.com/Shaan-alpha/Cog-and-Cosmos/blob/f66bc185dc57845fa0705396f86df8e7d646a002/src/stores/game.svelte.ts#L677-L703) | [MIT](https://github.com/Shaan-alpha/Cog-and-Cosmos/blob/f66bc185dc57845fa0705396f86df8e7d646a002/LICENSE) | 展示一次高额与两次小额的倍率差异，观察作者是否修改重开时机。 |
| pb-251 · A | 经营 / 游戏 | [Enoal-Fauchille-Bolle/Skylode](https://github.com/Enoal-Fauchille-Bolle/Skylode/blob/fd94a01d254f7f54df4609f3fda02b2a3d2a6fe3/crates/skylode-core/src/prestige.rs#L233-L239) | [MIT](https://github.com/Enoal-Fauchille-Bolle/Skylode/blob/fd94a01d254f7f54df4609f3fda02b2a3d2a6fe3/LICENSE) | 展示尚未兑现的进度，观察作者是否愿试另一种采集节奏。 |
| pb-252 · B | 魔改 / 工具 | [Sxholar/Ripboard](https://github.com/Sxholar/Ripboard/blob/da8818d6ec759fbc5f2e8254843fcd9dfbc1c361/filters.js#L305-L363) | [MIT](https://github.com/Sxholar/Ripboard/blob/da8818d6ec759fbc5f2e8254843fcd9dfbc1c361/LICENSE) | 让作者用自有图案预览平铺接缝，观察是否另存后回到关卡复测。 |
| pb-253 · A | 触控 / 游戏 | [vibe-with-wyn/slime-dash](https://github.com/vibe-with-wyn/slime-dash/blob/c2fd4e86e1b7aa321ed3297502a340e6b456ee69/Assets/Scripts/MobileButton.cs#L14-L28) | [MIT](https://github.com/vibe-with-wyn/slime-dash/blob/c2fd4e86e1b7aa321ed3297502a340e6b456ee69/LICENSE) | 滑出方向键再回到跳键，观察作者重试时有无卡住。 |
| pb-254 · B | 牌组 / 游戏 | [super3/dicerun.io](https://github.com/super3/dicerun.io/blob/86d159ad9c17b95f24da6bc501f3bf55e19d9f9b/src/script.js#L792-L820) | [MIT](https://github.com/super3/dicerun.io/blob/86d159ad9c17b95f24da6bc501f3bf55e19d9f9b/LICENSE) | 最后一次恰好达标就展示锁定策略，观察是否再试另一组。 |
