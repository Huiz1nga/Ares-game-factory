# 进阶目标怎么选

离线打开 [compare.html](./compare.html)，可逐组看关键一步、从头播放、暂停拖动或直接看结算。11 组使用同一开局做两种选择。初始画面对齐到同一件事，例如两边刚发完第一单。按「从头播放」后对齐实际游戏时间。普通栏下面同时列出该走法若接受进阶会得到的进度。

## 接入

```js
import {explainGoal} from './library/goal-advice/index.mjs'
const info = explainGoal({engine:'idle', pattern:'switch', target:5})
```

[index.mjs](./index.mjs) 是独立 ES 模块，无导入、网络、DOM 或状态写入。与本轮 `goalsFor` 对齐，支持下表 11 项，其他组合返回 `null`。只看 `engine`、`pattern` 和数字 `target`（3、5、7，省略时为 5）。普通和进阶局均可预览。

- `base` 说明普通局怎么玩，`extra` 说明喜欢什么取舍时可以加目标和本局门槛。
- `tip` 给出第一步，`example` 给出可复现的得失。每项最多 36 个字符。
- 建议在普通和进阶的选择处显示前两句，选定进阶后展开后两句。让玩家主动选择，保留原分数目标。运行时仍以 `challenge:'decision'`、`goalsFor(c)` 和 `snapshot().goal` 为准。本模块没有接入母页面，不能开启或判定挑战。

## 同一开局的两种结果

每行两套按键都完成了原局 5 分。把普通走法原样放入进阶局，11 组都保留 5 分且未达附加条件。改用右栏走法，11 组均满足两项条件。普通局可以自然达成进阶条件，表中选取的是能看出分歧的实例。

| 玩法 | 普通走法按进阶条件计 | 换一种选择后的实测 |
|---|---|---|
| workshop.sweep | 逐块交货，0 个大单 | 攒两块再发，2 个大单 |
| workshop.switch | 都报 4 币，高价成交 0 次 | 按预算定价，7 币成交 2 次 |
| workshop.pulse | 随做随卖，销售额 22 币 | 精酿后接大单，60 币，门槛 35 币 |
| deck.sweep | 满能加成 0 次 | 满能才出耗能牌，加成 3 次 |
| deck.switch | 加牌 1 次，替换 3 次 | 先加再换，各 2 次 |
| deck.pulse | 挑灯光多的牌，完整连锁 0 组 | 按绿蓝红出牌，完整连锁 2 组 |
| idle.sweep | 额外晶石 0 颗 | 双产并留仓位，额外 8 颗 |
| idle.switch | 售 4 颗，均价 4 币 | 等好价，售 3 颗，均价 5.33 币 |
| idle.pulse | 用 20 格爆发 10 次，平均 2 格 | 用 20 格爆发 4 次，平均 5 格 |
| quest.switch | 尝试新搭档，同一对最多到站 1 次 | 留老搭档，同一对到站 5 次 |
| story.sweep | 首尾同伴相同，结局 4 心和 3 心 | 换人收尾，结局各 3 心 |

## 从项目根目录复验

```powershell
node --test library/goal-advice/tests/advice.test.mjs
node library/goal-advice/tests/proof.mjs
node library/goal-advice/tests/compare.mjs
node library/goal-advice/tests/browser.mjs
```

- 12 项测试通过，包含接口边界和 11 组实际场景的前后快照。例如预算 4 币时报 7 币，货还在但扣 4 秒。先卖 4 币再卖 6 币，成交均价恢复到 5 币。
- [proof.json](./tests/proof.json) 保存来源摘要、11 组双路按键、终局快照摘要及进阶矩阵。对照样例是水墨、平顺、普通、目标 5、种子 42。只通过五键按 60 Hz 推进。每段按键均在普通与进阶各重放一次，剔除附加目标、状态和提示后终局快照一致。
- 进阶矩阵共 1,188 局，均通关。每项覆盖 3 手感 × 3 难度 × 3 目标 × 4 个地域与种子配对（水墨 42、雪岭 1、沙海 5000、都市 9999）。依据公开快照另算附加条件，核对实际判定。此项复用现有进阶驱动，仅验证可达性。双路对照限定在上述 11 组，未穷举种子。
- 前三条命令只读复验。对照页包含当前五个场景和进阶规则的本地副本，按录制输入重算，检查生成页面逐字节一致。源码或换行改变时，摘要可能失配，需先复核版本。无需安装依赖或启动服务。
- 第四条可选，依赖本机 Windows、PowerShell 7 和 Edge，串行使用独立临时配置，限定写入 `.local/goal-advice/`。1340 像素桌面和 352 像素窄屏各通过 11/11 组切换、播放与暂停按钮、拖动、回到关键一步、结算和横向溢出检查。本轮已查看 `.local/goal-advice/wide-sHyMHw/end.png` 与 `.local/goal-advice/narrow-RYTcyf/end.png`，每次复验另建路径。

以上均为本地合成输入。窄屏使用浏览器内嵌视口，尚无真机触控与真人易懂性、乐趣或通关率证据。
