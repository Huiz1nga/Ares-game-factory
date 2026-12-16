# I 批 · 渡口试验所与制作单

2026-12-15，基线 `d82e151`。本批只在 `research/opensource/horizons/` 和 `.local/horizons/` 新增文件。旧研究、生产组件和工作台均保持原状。

**先看两项能直接验收的结果。** 调度里同一艇准点到港可以计入，迟一帧就会失约。推理里同一张班表只改钟差或到达限制，能得到三个不同去向。两项均通过实际目标组件的公开操作验证。

- 双击 [lab.html](lab.html) 直接试六个独立实验，断网可用。滑杆和按钮改变结果，能回到初值。演奏页支持按住试奏按钮再松开，也能用空格键。没有音频依赖。
- 接制作单只取 [index.mjs](index.mjs)，具名导出 `checksFor` 与 `transferFor`。无依赖、无 DOM、无网络请求。共 18 条验收卡、18 条机制建议，每条路线各 3 对。返回链接便于查证，无上游源码或资源。
- [逐项阅读 41 份来源与转译笔记](SOURCES.md) · [完整记录](records.json) · [在线复核](report.json) · [真实组件回放统计](integration.json) · [离线实验截图](experiments.png)

## 如何接入

示例按 `studio/forge/` 下的调用文件计算路径。

```js
import {checksFor, transferFor} from '../../research/opensource/horizons/index.mjs'
const config = {
  engine:'dispatch', pattern:'pulse', world:'alpine', feel:'flow',
  difficulty:'normal', seed:105, target:5, issue:'晚到'
}
const checks = checksFor(config)
const tips = transferFor(config)
```

`checksFor` 要求有效的 engine、pattern、seed、target 和 difficulty，返回 `{id,name,do,expect,limit,source}[]`。缺项返回空数组。`transferFor` 接受引擎与可选路线，返回 `{title,action,test,limit,sources,id}[]`。省略路线时分别给出三个方向，不要把三条内容同时当成一局规则。仅支持 `dispatch` 与 `deduce`，未知路径返回空数组。问题、设计需求、标签按顺序影响排序，支持 `checkFocus`、`issue`、`need`、`tags` 等。接入时建议对这两款优先取第一项，其他款沿用旧入口。

| 现有玩法 | 最优先检查 | 关联上游及迁移边界 |
|---|---|---|
| dispatch / sweep | 单艇港拥堵保留进度，双艇港等同伴到齐 | [Cimulity 最近空位分流](https://github.com/zeikar/cimulity/blob/efc2aba82be962f485315305273592a922dfb941/game/core/laborMarket.ts#L174-L191)启发容量约束，实际站点人数按本机配置 |
| dispatch / switch | 配料同时满足才装箱，完工按单扣一次 | [Rebirth](https://github.com/Neil2222/rebirth/blob/e14e650ff431a20cc44fe1559f2fd466cd722c11/src/Building/BlockGrid.Fabrication.cs#L102-L139)用付款标记防止重复扣料。平台选择完工扣料，不引入预扣 |
| dispatch / pulse | 窗口按当帧到岗人数验收 | [The Dragon Valley](https://github.com/kmh00047/The-Dragon-Valley/blob/740be479a55a639353993001beb07701073c869c/Assets/__Scripts/GamePlay/VillagerAgent.cs#L78-L115)把采集与回仓分开。仅转译在途不入账 |
| deduce / sweep | 同表换证，两个条件分别必要 | 参考前后事实一致性检查。三联班表为本地设计，使用从 1、4、7 等开始的一组三个种子 |
| deduce / switch | 先核哪一项都能交付，缺一项无效 | [Casefile](https://github.com/TobilobaLucas/casefile/blob/b74d9cf21633a678a1df80f16507f50e8e450300/backend/src/main/java/dev/casefile/GameService.java#L137-L159)核两项不同事实和目标。平台还要求证据和各自矛盾对应 |
| deduce / pulse | 撤销第一段要清空后段，倒查每段前驱唯一 | 从走线历史与局部合法性提炼。换乘按有序路径判定，不能使用无序证据集合 |

上游给出原理参照。卡片里关于心数、帧数、站点、库存上限的判定来自当前本机组件和本地试验。没有把上游项目改造成产品依赖。

## 六个交互实验

| 调什么 | 复现场景 | 观察到的取舍 |
|---|---|---|
| 到港时机 | 第 2 拍出发，航程 2 改 3 | 到港从第 4 拍变为第 5 拍，7 分变 2 分。航程 3 时改为立即出发可拿 5 分 |
| 装箱顺序 | “果果纸纸盒盒”库容 1 改 2，再用库容 1 交替投料 | 净得 4、7、8 分。小局调整顺序比扩仓更划算 |
| 双证交付 | 东渡仅勾口供，再补照片，再把照片调成 1 结 | 缺证、成立、记录冲突分别处理。冲突时没有合格地点，须退查 |
| 长音收尾 | 偏差 −55 毫秒，430 毫秒松手，早松容差从 80 改 50 | 从 2 分变 0 分。真实试按值另列，不声称设备已校准 |
| 前后剧情 | 先访后验、先验后访、重复访后直接交付 | 前两条主线均可完成，仅先访得向导奖励，重复访不能补票根 |
| 燃料与期限 | 期限 6 改 3，最后关闭桥面 | 最少油耗从 4 到 6 再到 7。搜索保留不同成本与时间的可行路径 |

所有实验数值均为原创缩小模型。期限只有整拍，工位只有一个，查证故意允许无解，路线图固定。没有用实验分数推断生产引擎的难度和玩家偏好。

## 来源与排重

按此前九处库中 owner/repo 忽略大小写排重，比较别名和旧 X 帖编号。同仓的玩法、客户端、演示、服务端和补充文件只计一个主仓。历史 225 个主仓，新增 41 个，累计 **266 个唯一主仓**。本批分为 37 个游戏项目、3 个需原作数据的重实现、1 个钢琴练习工具。未把例程、依赖或未核许可的社媒项目计为游戏。

- 35 个游戏有明确许可文本、项目说明和固定版本机制位置，标 A。另 2 个标 B，分别为 `florisluiten/0hh1` 的官方主仓待核和 `A-Aquiro/Cook-or-Cooked` 的署名归属待核。只取 A 仍有 35 个。
- R 为三个重实现，只分析队列和货运公式，未取得原作数据。T 为计分练习工具 Pianotes。按主要技术形态，41 项含 Web 21、Godot 8、Unity 2、Unreal 3、C++ 4、Lua 1、C 1、Ren’Py 1。各类相加一次。所有项目均只读静态核对，未执行上游或验证完整构建。
- 直接核对 X 官方 oEmbed 三条，核对短链首跳。仅 [Lucas Marques 原帖](https://x.com/LucasMarquesSv/status/2096772160404504583) 直接回到 [The Free Game 固定仓](https://github.com/LucasMarquesShiva/the-free-game/tree/7798cd9771f99d5c99422789a9b94a69df6c3e3e)，帖子称使用 GPT ASTRA，固定 README 仍将移动操作列为待办。另两条 [bader](https://x.com/clockendbader/status/2121251400533631304) 与 [Pania Thong](https://x.com/PaniaThong/status/2123306922971656549) 回到 Pages，未确认整仓许可，只列线索。模型使用均是作者自述，没有引用热度或复制视频。
- 已复核 144 份不同固定文本的 SHA-256，包括上游源码定位、项目说明、许可、辅助资源声明与 X 线索佐证。链接与区间见 `records.json`。许可说明只陈述所见，素材、引擎和第三方库另审，不构成授权结论。

## 复验

在本目录执行，Node 24.16.0 和 Python 3。离线页面本身不需要这些工具。

```powershell
python -B audit.py
node sources.mjs --check
node build.mjs --check
node --test horizons.test.mjs
node integration.mjs
& ./capture.ps1
```

- [单元测试](tests.txt) 9 项通过。包括 729 种六步安排乘 3 档容量的库存守恒、卡片出处、标签优先级和毫秒边界。
- `integration.mjs` 只导入本地两款产品组件和各自公开回放，未改写它们。2 引擎 × 3 路线 × 4 地域 × 3 手感 × 3 难度 × 3 目标共 648 局均胜。每个组合取一个合成种子。额外核验 108 组开窗准点和晚一帧、108 次单艇港拥堵、108 次双艇集结、108 次满仓及缺料停工、540 次交付守恒。推理另验 108 组三联题、324 次跳交拦截、324 次撤销依赖、216 次反序查证。统计有交集，未做全种子笛卡尔积。
- `capture.ps1` 用本机 Edge 隔离配置打开本地页面，六项在 328 像素宽模拟页完成改值、复位和重放。未验证真实触控、真人节奏偏差、性能或工作台整合。
- 若需再次联网复核，运行 `python -B audit.py --online`。它只请求固定 GitHub 公开文本、X 官方嵌入和短链首跳。默认离线只核索引、范围和排重。重新生成离线页用 `node build.mjs`，更新阅读索引用 `node sources.mjs`。
