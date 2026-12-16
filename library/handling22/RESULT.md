# 第 22 轮手感来源交接

**建议总控只在已验证的两个分支试接。隔离宿主新增 2 款，正式新增 0 款。** 没有改动共用判断、排序、原作或旧配方。没有向未列入的作品推广，不能将本轮结果外推为全库成功率。

## 结果

用当前目录逐一检查 3,341 款，原本 667 款的第三槽没有任一通过项，其中 286 款的前两槽各有至少一项通过。对实际缺口改查一手操作指南和首发访谈。仅精核 3 个公开 URL，没有逐一访问 667 个网站。未使用上轮 16 份候选。识别器只收一段操作文字，作品身份由另一层从发布页面还原，不能用标题、标签或编号推断动作。

[隔离对照与按键证据](./evidence.json) 保留宿主源文件摘要、逐款前后审查、演练输入和反例。

| 项目 | 现行宿主 | 隔离接入 |
|---|---:|---:|
| 第三槽没有通过项 | 667 | 665 |
| 前两槽已通过，第三槽缺依据 | 286 | 284 |
| 两条新来源被接受 | 0 | 2 |

隔离前只把同样的候选交给现行 `shortlist`，两项均为 `confirm / unmeasured`。再用 Node 进程内的临时导入映射，只在有对应原首选的情况下附加候选并开放原词核对，重读未修改的 `fusion/weave/catalog.mjs` 和 `evidence.mjs`。两项均走宿主的原审核、校准与排序，成为所在条目的首选。全库 A、B 与其他产品 C 不变，没有旧通过项丢失。核对后撤销导入映射。这个实验会改变两项默认选择，决定是否合入由总控负责。不能把当前正式工作台算为已经补齐。

## 可定位的来源

| 资料与身份 | 英文原段落定位 | 可支持的输入 | 必须说明的差异 |
|---|---|---|---|
| [任天堂 Metroid Dread Report vol. 11](https://metroid.nintendo.com/dread/news/metroid-dread-report-vol-11/) · 2021-12-01 · Switch · console-metroid-dread | Flash Shift 问答，第 22 个 p，53+164 | 先给方向，再按键高速位移。可在 survive.switch 试灵敏常速 | 原文还提到先按后转的特殊情况。本地按下就采用当前朝向，不能保证复现反向技巧、原作多段位移或冷却 |
| [Xbox Wire 首发访谈](https://news.xbox.com/en-us/podcast/wo-long-fallen-dynasty-halo-infinite-season-3-pinball-fx/) · 2023-03-03 · Xbox · jp-wo-long | Wo Long: Fallen Dynasty 的发行日访谈，Emmanuel Rodriguez 的答复，第 225 个 p，288+68 | 接近对方动作到达时化解。可在 duel.pulse 看来球决定何时回弹 | 只对按下时点负责。访谈另说的双击是躲避，不能算成化解的按法。没有沿用原作按键布局、收益、数值或招式 |
| [Xbox Wire 开发者访谈](https://news.xbox.com/en-us/podcast/hi-fi-rush-redfall-and-the-developer_direct/) · 2023-01-27 · 反向核验 | Hi-Fi Rush 访谈，第 233 个 p，3+67 | 开发者说明输入可以偏拍，动作仍能对到拍上 | 本地节奏分支会把过早输入判为抢拍。此外，合辑首发语境与目录平台校验未全部通过。只留反证，不建立索引 |

两个正例都只承诺**具体操作和时机**。`snap.steady` 是造场的演练选择，用于保留快速动作且不额外声称得分后停顿、松手减速或全局快进。来源没有指定这组配置，也没给原作帧数。现行规则接受了原文与候选的配对，不能据此认定用户会偏好这档手感。

仅限公开访客可读的原厂报道和平台方发布的开发者访谈。先核查网址来源和访问范围，任天堂对应站点允许公开路径，Xbox Wire 的 robots 地址经转向后为 404，正文均为无需登录即可读取的 HTTPS 页面。没有据此推定素材再许可，只记录最短动作词、链接、位置、身份字段与哈希。未下载图片或保存页面正文。另一发布站点预检返回 503 已停止，含演示版、续作或合辑版本不明的说明均不入库。未使用受限素材。

[定位数据](./locations.json) 记录文章日期、归属平台、段落指纹和区段指纹。段号从 1 起，去除脚本、样式、模板后依次提取 p，去标签、解有限实体并压缩空白。偏移为该段内 UTF-16 零基位置，长度为代码单元数。段落和区段摘要用 UTF-8 的 SHA-256。来源与目录通过完整英文名、版本词、年份、平台及唯一性核对，访谈还需有发布语境。Steam 编号仅作目录传输绑定，非 Steam 产品沿用目录中的 0，证据链接指向实际官方页。

## 可复算的行为

每轮用 8 个种子各测 3 种难度，交替 4 个世界和 3 种目标。使用真实生产工厂与 `clockRate`、`edgeBuffer`、`advanceClock`，每显示帧模拟 1/60 秒，重置再按原输入检查结果。时间和坐标来自本地游戏。所有验证是内部合成演练，没有连接真人控制器或进行用户验收。

- 右移一帧，第二帧保持右并点按动作。11 帧内灵敏常速右移约 114.560，旧平顺观察为 99.552，只向右不点按为 29.499。顺序反过来会沿初始向下方向移动。第 4 帧重复点按仍只有 1 次突进。24 组中与旧灵敏顿挫档在拾取前全部相同，拾取后才因时钟产生差异。种子 39、普通、目标 7 的样例，第 32 帧拾取，第 68 帧两边横向净位移约 186.865 和 171.281。
- 同一亮台方向，分别按常速和旧紧凑档的局面生成一次接近到达时的短按，再让两档交叉执行同一串输入。48 对里只常速接住 15 对，只旧档接住 22 对，两边都接住 11 对。额外 24 组过早按下均未接住。种子 39、普通，第 159 帧点按两边都能接，第 143 帧点按只有旧档接住。不能据此声称新档更优。
- 43 条自造反例覆盖旧版、自动、取消、敌方代操、按键次序、纯营销词和缺少输入动作。首次误收一个假想句，已加防护。另测两款互串、逐层删除或篡改、错槽、伪造来源、登记变化与全文摘要漂移。严格英文句式会漏掉改写、跨段和非英语说明。现有测试不提供独立准确率。

## 接入与复验

浏览器只需要 [index.mjs](./index.mjs)、[witness.mjs](./witness.mjs)、[binding.mjs](./binding.mjs)、[spans.mjs](./spans.mjs)，以及原有 `library/actions/binding.mjs`。四份新增模块的本机 47361 静态 GET 均为 200，内容与磁盘一致。没有进行浏览器交互或设备体验验收。

```js
import {candidates, fitsHandling} from './library/handling22/index.mjs'
import {handlingWitness} from './library/handling22/witness.mjs'
const offers = candidates(record).filter(v => fitsHandling(v, selectedPlay))
const words = handlingWitness(record, 2, offers[0])
```

建议在确定实际 A 槽后调用 `fitsHandling`，换分支或叠加挑战需重新过滤。只在 `en.handling22.` 路径核对 `handlingWitness`，失败返回空数组。先通过原有宿主资格校准，再决定是否给用户。候选不含分数、评级、优先级、通过状态或排名。`confidence: 'strong'` 沿用 localized 接口表示明确动作关系。[试接示例](./trial-link.mjs) 只供隔离测试，不要将它导入生产，否则可能产生循环依赖。

在项目根目录使用当前 Node 24 复验，默认命令全部离线只读。

```powershell
node library/handling22/build.mjs
node --test library/handling22/verify.test.mjs
node library/handling22/verify.mjs
```

`verify.mjs` 会比对交接时的整份快照。如果并行更新造成差异，可分别运行 `node library/handling22/trial.mjs` 与 `node library/handling22/replay.mjs` 查看当前结果，不覆盖旧快照。离线模式只校验已核定位数据和目录绑定。可选在线复核为 `node --use-system-ca library/handling22/refresh.mjs --online`，只串行读取上述三个公开页面，不发送项目数据。已重复检查，两次位置与指纹一致。若正文、顺序、版本或摘要漂移请暂停采用，不能自动重签。
