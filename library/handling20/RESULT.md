# 第 20 轮手感依据与作者试选

**正式新增 0 款。** 全库 3,341 款中，667 款第三项没有已通过的依据，286 款的玩法和画面各有至少一项已通过。按现行宿主单独调用 `audit`，全部 16 项均为 `confirm`，再调用 `calibrate` 仍为 `ask / prior-confirm`。未修改宿主，未重排，未注册规则。没有让来源分数、演练成功或人工描述替代资格审查。

## 交接结论

| 范围 | 作品数 | 建议 |
|---|---:|---|
| 一份直接操作材料或可供比较的局部约束 | 16 | 3 项说明控制关系，13 项只说明目标、输入或代价。6 款早已有第三项依据 |
| 落在 667 款缺口内 | 10 | 1 款另缺前项，9 款只缺手感 |
| 只缺手感且现有首选玩法已通过、能在同一分支演练 | 6 | 另有 2 款只在未通过的备选里合适，1 款没有对应分支 |
| 其中值得提交总控核实的直接关系 | 2 | 追踪、同向加速与失衡各 1 款。两项都保留确认 |
| 其中只有条件或结果，需作者自己选 | 4 | 比较过弯、平衡、台边微调。不能据此认定原作响应 |
| 无需作品证据、可另问作者的跳跃操作 | 54 | 只统计现有首选已通过且只缺第三项，分支为 24 / 17 / 13。和上表有重叠，不相加 |

参见 [候选清单](./CANDIDATES.md) 与 [可复算快照](./coverage.json)。清单每行都有对应产品、语种、起点、长度、最短动作词、对应分支和不能承诺的内容。快照保留产品编号、原始摘要、区段摘要、同义翻译定位、原首选及审查输出。没读取题库或私人信息。以下均为本地模拟和材料复核，未操作原作，未做真人验收。

## 两项值得复核的差别

- [Aimlabs 商店说明](https://store.steampowered.com/app/714010/?l=schinese) 中文位置 437+17 同时提到追踪训练和目标切换。[官方训练说明](https://aimlabs.com/articles/aimlabs/train-your-core-fundamentals-with-the-aimlabs-aim-basics-routine/) 的 Tracking 小节也给出运动目标。可比的是盯住运动主体并不断修正。本地 `aim.sweep` 用方向键追金鸟，保持在框内才拍。原说明没规定平顺或灵敏。现行审查仍报 `unmeasured`。
- [圆木骑士](https://store.steampowered.com/app/4082750/?l=schinese) 中文位置 145+56 将玩家前后移动与同向滚动越来越快、失衡相连。适合试 `jump.pulse` 早一点换向能否收住。反向制动是本地设计，原文未给制动距离，且本地没有圆木和双人配重。现行审查报 `physics-without-momentum`。把来源原词另传给独立的 `assess` 才能观察到单层判断变化，不能据此写入已通过状态。

隔离例子如下。

- [极地车旅](https://store.steampowered.com/app/4009490/?l=schinese) 的急转弯会使货物散落。只能确认急转的代价。另两作同样提及转弯后甩出载荷，三者都不能证明方向盘回正速度。
- [跳跃之王](https://store.steampowered.com/app/1061090/?l=schinese) 的松手起跳与本地 `jump` 按下起跳不兼容。只有主动选择 `sport.pulse` 后才可类比松手出球。没有自动换玩法。
- [星海余烬](https://store.steampowered.com/app/5074470/?l=schinese) 的加速耗时、转向需预判只支持试提前量。现成首选不对应 `drive.sweep`，且已有手感依据，不能补缺。
- [任天堂开发者访谈](https://www.nintendo.com/us/whatsnew/ask-the-developer-vol-4-kirby-and-the-forgotten-land-part-2/) 的 Fuzzy Landing 段说明落地前靠近地面按跳可接上。对应作品已具依据，没有把此说明套给同系列其他作品。另见 [任天堂地形操作说明](https://www.nintendo.com/en-ca/whatsnew/learn-how-to-make-the-most-of-donkey-kongs-powerful-mitts/)，按住和短按的对象为地形，无法证明可变跳高。
- [PlayStation 的控制器说明](https://blog.playstation.com/2020/11/11/unleash-the-power-of-the-dualsense-wireless-controller-with-astros-playroom/) 在 SSD Speedways 段描述扳机压力与推力，不能换算成按住时间。[光荣特库摩手册](https://www.koeitecmoamerica.com/manual/fatalframe-mask/en/3400.html) 的 Lock On 是保持锁定，不能按手动连续修正处理。手册仅做交叉复核，未手填作品。另有一份 Capcom 手册入口未能读取控制说明，未采用。

## 识别与失效保护

1. 本轮仅在已有商店文字内查找实体之间的控制关系。2,994 个有效目录应用号中，英文与简中各有 2,979 份本地缓存。核对应用号、语种、同产品名称与原始 SHA-256 后，可比英文 2,932 份、简中 2,934 份。其中 21 份简中名称只靠同一应用英文名核对，仅能提供反证。严格同名的简中为 2,913 份。两语共涉及 2,934 个不同作品。未取到或不能核对的材料保持空缺。
2. [提取器](./extract.mjs) 只吃正文和语言。找“连续调整 + 取景对象 + 移动主体”“来回控制 + 持续同向 + 加速 + 失衡”“转弯过急 + 实际载荷 + 掉落”等有限关系。按住增加高度、松手后触发、转向预判、摇杆方向、自动锁定分开处理。含否定、第三人代操、计划、影像、广告或动作被撤回等信号时拒绝。覆盖受限，复杂指代、双重否定、转述、跨段更正仍可能漏掉或误认。
3. 只在同一语种同一段内取证。两语共 25 处，9 个作品有相同关系的双语重复，选 16 处，简中 12、英文 4。只取一份，不叠票。已识别的同一关系只要一语有明确否定即阻断，直接关系互相冲突时弃权。运行时没有旧版手感时序提取器的依赖，只在审计时读取现有生产基线。
4. 哈希为 UTF-8 的 `名称 + LF + 摘要 + LF + 正文`。区段取 `(摘要 + LF + 正文).slice(at, at + size)` 的 UTF-16 零基偏移，另存该段 SHA-256。逐项核对原词顺序、大小写、边界。原文不进入网页。运行时只读 [短词定位](./spans.mjs)，检查目录标记、商品号、地址、分支及提议字段。原说明更新须重新离线核验，目录标记不能单独证明内容未变。
5. `strong` 仅指文字中能核对控制约束，`partial` 永远只用于作者试选。规则名称以 `zh.control20.` 或 `en.control20.` 开头。识别不读标题、编号、作品标签或旧评分，编号仅绑定同一来源。诊断性单层 `assess` 和宿主 `audit` 分列。任何原有否决继续生效，不能把记录上有“平衡”当作已证明惯性。

## 调用方式

```js
import {candidates, witnessFor, comparisonFor} from './library/handling20/index.mjs'
import {contrast} from './library/handling20/probe.mjs'
import {landingChoice} from './library/handling20/author.mjs'

// record 为原始目录条目。cfg 为当前基础单局，factory 是该分支受信任的本地工厂。
const [option] = candidates(record, cfg)
const words = witnessFor(record, 2, option, cfg)
const prompt = comparisonFor(record, cfg)
const pair = prompt ? contrast(factory, cfg, prompt.relation) : null
const authorOnly = landingChoice(factory, cfg)
```

`candidates(record)` 只供枚举材料。实际使用请传第二参数，省略时不做分支检查。非单局、错误分支、错误槽位、被改过的证据不能用 `witnessFor` 取词。只有在宿主同意复核并能带上本局信息时才考虑登记，别把候选放进所有玩法。试选默认比较两个 `steady` 基础局，保留同一难度、世界、种子、目标。演练会新建场景，不改变当前局。单独的 `landingChoice` 仅支持基础跳跃和常规节奏，输入与结果不合预期返回空，没有来源、分数或资格字段。无来源时只能明确标为“由你决定”。

## 实测与保留失败

- 5 个本地场景工厂，8 个种子各测 3 种难度，同时轮换 4 个世界、3 个目标。11 组操作关系中 9 组找到材料，另两组可变跳高、空中换向只做自造测试。432 对相同按键的短回放含共享脚本，按规则和配置计次。未穷举所有组合，未验收图像、整局通关或真人偏好。
- `aim.sweep` 分别按两档生成轨迹再交叉重放。48 对有 29 对得分不同、19 对相同。种子 29、困难、雪岭、目标 7，平顺生成的 63 步轨迹得分 1 / 0，灵敏生成的 57 步轨迹得分 0 / 1。不能据此认定某档总是更好。
- 种子 47、普通、都市、目标 3，向右 18 步后向左 24 步。`jump.pulse` 偏重和平顺的横向速度分别在反向第 17 与第 9 步降到非正。改成先向右 21 步，普通和困难共 16 次只有平顺仍着地，简单 8 次都着地。这里只测着地，不能外推通关失败。`drive.sweep` 同向 10 步、松手 8 步，平顺和灵敏方向量分别剩 0.192 和 0.081，无货物模拟。
- 独立试选 `landingChoice` 另计 72 个配置、216 对。以每秒 60 步运行，首跳按 17 步再松手，第二次单按分别在第 36、39、45 步。过早两档都只有一次跳跃，中间只有平顺能连跳，稍晚两档都连跳。落地时刻也有差异，普通局分别是第 47 和第 48 步，不能把结果只归结为输入缓存。
- 33 条正例、129 条反例为自造开发回归。首次测试发现英文空白会跨摘要和正文拼接，已阻断。追加 20 条自造检查初次出现 1 漏、7 误，含第三人、广告、照片、功能撤回与英语词形。修正后 182 条全部回归通过，原失败记录在 [测试](./verify.test.mjs) 的 `previousErrors`。不能作为独立准确率。16 份材料逐项做了内部文本复核，未据此估计全库召回率。

## 离线复验

在项目根目录使用 Node，需保留项目既有的两语商店缓存。默认命令只读。

```powershell
node library/handling20/build.mjs
node --test library/handling20/*.test.mjs
node library/handling20/audit.mjs
node library/handling20/replay.mjs
```

若宿主在并行更新，用 `node library/handling20/audit.mjs --live` 看当前审查与旧快照的差别。只有核实来源变化后才可用 `node library/handling20/build.mjs --write` 重建本目录索引。审计的 `--write` 只允许首次创建快照，不能覆盖已有结果。接口、探针和测试均为本轮新增，未接宿主或改正式评级。
