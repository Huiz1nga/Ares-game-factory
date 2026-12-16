# 本地导出配方四档复核 · AE 批

本目录是独立 Node 入口。只读取用户明确提供的本地 JSON、公开生产模块和上批验收接口。无服务器、浏览器、联网或日志依赖，不改制作单、历史结果和宿主。下文数据是内部合成演练，不含真实用户录制。

## 技术复验

项目根目录使用 PowerShell 和 Node 24.16.0。

```powershell
$p = 'checks/phase6/first-feedback/recipes'
node "$p/cli.mjs" "$p/original.json" --lens
node "$p/cli.mjs" "$p/original.json" "$p/recording.json"
node "$p/cli.mjs" "$p/edited.json" "$p/recording.json"
node "$p/cli.mjs" "$p/other-feel.json" "$p/recording.json"
node "$p/cli.mjs" "$p/other-feel.json"
node "$p/cli.mjs" "$p/unrestorable.json" "$p/recording.json"
node "$p/scenarios.mjs"
node --test "$p/review.test.mjs"
```

把首个路径换成制作者本地导出的 `recipe.json` 即可。第二个文件可省略。CLI 仅输出 JSON，退出码 0 表示已完成复放，2 表示配方、按键或模拟不可用。技术成功时仍可能全为未知。`scenarios.mjs` 单独核对 `evidence.json` 中的 6 组结果，并提示来源变化。`--create` 专用于首次生成自造样例，拒绝覆盖。

```js
import {readFile} from 'node:fs/promises'
import {reviewRecipe} from './checks/phase6/first-feedback/recipes/index.mjs'
const read = async path => JSON.parse(await readFile(path, 'utf8'))
const result = await reviewRecipe(await read('recipe.json'), await read('keys.json'))
console.log(result.restore.fingerprint, result.levels, result.run?.end)
```

## 总控接线

调用 `await reviewRecipe(recipe, recording?, {mode:'auto'})`，第一个参数用导出端的配方对象。界面独立展示 `restore`、`run.source` 和 `levels`。保持原有重开和重复输入诊断。不要把未通关解释成无响应，不要汇总成通过率。若制作端已持有按键，优先传入。无录制时可明确标注合成策略。`{mode:'lens'}` 只用于重现工作台的公开短动作，不能与录制并用。

- `restore.status` 为 `ready` 或 `unrestorable`。只取 `version / ids / options` 送入工作台 `readRecipe`，再 `compact` 回读核对配置。要求 v1 导出的完整选项，缺少种子、难度、目标或出现非法特征均不猜测。忽略原话、标题、传入的 `applied`、配置副本和自报结果。测试用抛错访问器证明未取这些字段。
- 用本地读取器和 `assemble` 在内存重建当前离线 HTML，不执行导出脚本。`restore.fingerprint` 比较文件所附 `sha256` 和重建 HTML，取 `matched / different / missing / invalid / unavailable`。摘要一致只能证明重建内容符合该摘要，不证明来源身份，也未读取用户的 HTML 原件。不同可能源于编辑或生产代码变化。所有档位都只属于 `current-recomputation`，摘要不符时不要标作历史原版验收。
- `run.source` 分为 `provided` 用户传入，`lens` 公开短动作，`round` 经营按推荐工位交小单或节奏按公开音轨操作，`opening` 上批公开首步示例。只有经营、节奏有自动整局策略，其他 23 类用开局示例，首分后松手。录制无效、未按键或很短时都不切换到自动策略。
- 四项 `levels.response / feedback / point / win` 各自取 `observed` 或 `unknown`。响应取同模拟步静置对照下的公开动作读数差异，或更早已确认的实质变化。实质反馈复用 `../harness` 的状态判据。首分取首次真实分数上升，通关只认 `status === 'won'`。负局见 `run.loss`，进阶失败保留 `goal.baseStatus`。只换工位、自然入账、录制截止都不能代替通关。
- 事件含外部 `frame / seconds` 和物理 `tick / simSeconds`，从 1 开始计。`run.idle` 同播放时间全松手，操作响应和实质反馈另以同模拟步排除时钟差。`run.consumedStreamSha256` 摘要覆盖已消费的按键掩码和间隔，结算后停止，未消费部分列在 `remainingSamples`。

## 录制契约

录制应从开始游戏后的第一帧起，记录工作台进入时钟和按键缓存前的五个布尔键，不带暂停时间。可用以下任意一种 JSON。方向顺序为左、右、上、下、动作，对应位 1、2、4、8、16。漏写按键表示松开。

```json
{"hz":60,"inputs":[{"action":true},{"frames":24,"keys":{}},{"right":true}]}
```

```json
{"clock":"player","hz":60,"runs":[[16,1],[0,24],[2,1]]}
```

```json
{"samples":[{"elapsedMs":4,"keys":{"action":true}},{"elapsedMs":14,"keys":{}},{"elapsedMs":450,"keys":{}}]}
```

也接受直接传入 `inputs` 数组，默认 60 Hz。`runs` 必须显式声明播放器时基，拒绝把发现页的模拟步流直接当屏幕帧。`samples` 接受实际帧间隔，由生产 `clockRate / edgeBuffer / advanceClock` 处理加速、松手慢放、短按和卡顿，再按模拟步喂给 `createProbe`，不会重复变速。上例实测第 2 帧 18 毫秒才消费确认，经过 468 毫秒共推进 7 步，长间隔沿用工作台单次最多推进 6 步。录制超过 108000 个采样会整份拒绝，不截取前缀。尚不还原原始触屏坐标、暂停、接手点或帧间未采到的按键边沿。

## 四类反例与证据

`recording.json` 为生成器记录的合成正常键位，共 157 帧。以下三组同录制的消费摘要相同，均以 `e8f69cefdb17` 开头。数字为工作台采样帧，横线表示未知。

| 本地样例 | 输入 | 响应 | 实质反馈 | 首分 | 通关 | 最终状态 |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| 原版 | 公开短动作 | 13 | — | — | — | 仅切工位，仍在运行 |
| 原版 | 同录制 | 1 | 1 | 25 | 157 | 3 分通关 |
| 手改进阶 | 同录制 | 1 | 1 | 25 | — | 旧摘要不符，基础局 3 分，大单 0/1，完整局失败 |
| 仅换惯性手感 | 同录制 | 1 | 1 | — | — | 入库 2 木，录制结束时仍为 0 分 |
| 仅换惯性手感 | 独立自适应整局 | 1 | 1 | 49 | 349 | 等到工位到位再操作，3 分通关 |
| 重复来源无法还原 | 同录制 | — | — | — | — | 虽保留原摘要和自报配置，拒绝启动 |

## 覆盖和保留问题

7 项 Node 测试通过。另按公开可选项自动构造每支 1 个开发配方，63 支使用可直接选取的动作，12 支使用同玩法下工作台允许的手改分支。覆盖 6 种节奏。对 75 个短动作逐一核对上批接口的时刻、模拟步、终态和静置终态。

| 75 份同配方，不同输入策略 | 响应 | 实质反馈 | 首分 | 通关 |
| --- | ---: | ---: | ---: | ---: |
| 工作台公开短动作 | 75 | 8 | 2 | 0 |
| 默认开局或整局示范 | 75 | 73 | 50 | 6 |

结果取决于输入。`story.switch` 示范提前失败，`stealth.sweep` 窗口内未投信，没有记实质反馈。默认示范中其余 69 局未观察到通关，不据此断言玩法不可通关。并行期间 `studio/forge/lens/index.mjs` 的规范化摘要从 `1cb9e83450dc` 变为 `a1ba24228f9a`，增加 `relay`。未覆写初次留存，复跑六组结果和上表均未改变。新增 `~relay.sweep` 可还原，但超出原 25 类接口，实测四项未知，原因 `simulation-unavailable`。待总控决定是否为该类别补充公开判据和手动录制入口。
