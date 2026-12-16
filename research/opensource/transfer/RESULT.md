# 第 11 轮 D 批 · 制作单精选配方

2026 年 12 月 15 日，基线 `1f2755b`。本目录提供内部制作建议。没有改动生成器、通用运行时、演示页面或用户配置。

## 接入只需要一个文件

[浏览器模块](index.mjs) 是独立 ES 模块，唯一导出 `transferFor(config)`。在工作台 ES 模块内，把已确认的 `plan.config` 传入即可。示意路径按 `studio/forge/` 计算。

```js
import {transferFor} from '../../research/opensource/transfer/index.mjs'

const cards = transferFor({
  engine: 'drive',
  pattern: 'switch',
  designNeed: '手感',
  problemTags: ['双指卡键']
})
// 返回 tr-shared-touch、tr-drive-switch、tr-shared-aiming
```

实际接线建议在方案状态已经 ready 时调用 `transferFor(plan.config)`。需要按问题筛选时传 `{...plan.config, needs, issues}`。计划不完整时保留原缺口提示，不用推荐卡推断引擎或替换参考。

每次只返回 0 至 3 个新对象，每个对象只有以下字段。调用方可以编辑副本，不影响下次查询。

| 字段 | 制作单使用方式 |
| --- | --- |
| `title` | 一条明确的设计决策 |
| `action` | 何时尝试、改什么和带单位的建议值。这里的“步”要按语境区分 60 Hz 模拟步、棋盘步、回合或操作次数 |
| `test` | 固定种子和输入，仅改变一个条件，对照检查哪个结果应该变 |
| `limit` | 防止改变玩法、误判、重复发奖或扩张适用范围的限制 |
| `sources` | 1 至 3 条 HTTPS 链接。首项始终为带完整提交号和行段的实现。末项可能为 X 原帖，只供核实来源 |
| `id` | 稳定标识，可用来关联内部复验。不要持久化用户原话、回放身份或查证请求 |

模块约 68 KiB。没有顶层 DOM、外部依赖、读取仓库、网络请求、存储操作、随机源或模型调用。可随编辑器离线预打包。直接双击 HTML 时的本地模块加载策略由浏览器决定，不承诺 `file://` 下能跨文件加载。证据链接是普通字符串，离线推荐不需要访问原站，联网查证由制作者自行选择。内部面板应以文本显示内容，按需打开链接，避免自动预取。

## 匹配规则

- `engine` 必填，取下表 21 个标识。未匹配、传入原型属性或独立果园 `harvest` 时返回空数组。未给 `pattern` 则只返回引擎通用及跨玩法卡。显式给出非 `sweep | switch | pulse` 的值时返回空数组。
- `issues`、`problemTags` 是问题词，`needs`、`designNeed`、`designNeeds` 是设计主题，`tags` 为补充标签。允许单个短词、字符串数组或中英文逗号、空白、顿号分隔的列表。每字段最多查 16 项，每项字符串最多 512 字符，规范化后单词最多 48 字符。只用约定词表，未知词忽略，不解析自然语言。
- 先筛当前引擎和路线，再按问题、需求、补充标签依次排序。具体问题词优先于宽泛主题。同级优先路线专属卡和引擎通用卡，同分按精选顺序。即使同时指定多个问题，返回中也会保留当前路线卡。有路线、无筛选时通常为路线、引擎、共性各 1 张。
- 其他条件相同时，`tempo`、`difficulty` 和 `feel` 影响默认共性建议。例如困难先看连败后提示，简单先看开局可读性，厚重先看动效。世界、种子、作品名、用户标识和任意文字都不参与选卡。没有按特定样本、固定题或作品名制作分支。

| 设计主题 | 例子 | 设计主题 | 例子 |
| --- | --- | --- | --- |
| input | 操作、手感 | motion | 惯性、回正 |
| timing | 判定、节奏 | level | 关卡、可达性 |
| camera | 镜头、取景 | visibility | 遮挡、遮光 |
| read | 开局可读、提示 | fair | 公平、漏判 |
| feedback | 视觉反馈 | retry | 重试、撤销 |
| energy | 体力、冷却 | choice | 选择、取舍 |
| progress | 升级、计分 | state | 状态、复现 |
| difficulty | 难度、平衡 | economy | 经济、库存 |
| audio | 音频、音乐 | touch | 触控、小屏 |

完整词表在 [catalog.json](catalog.json) 的 `aliases` 和每张共性卡的 `issues`。可优先试“卡顿”“预按”“双指卡键”“摇杆死区”“无解”“遮挡边界”“重开残留”“拆单”“连败”。例如 `logic.sweep` 配“无解”优先给真实解法对照，`aim.switch` 配“遮挡”优先检查叶片，`traverse.switch` 同词优先检查镜头回收。

## 用在产品时的三个建议

1. 建议把首卡放在内部制作单的下一次对照实验里，保留“如何验证”和“不可误用”。先用同一输入复跑标准版与只改一个参数的实验版。观察目标之外，再核对不应改变的分数、资源和时间。不要自动把建议参数写回场景。
2. 问题复现时，让制作人员先选当前故障。例如“网球接不到”分为站位和时机，“精灵在叶后仍能拍到”优先检查可见性。建议只展示能落到当前玩法的检查，不给玩家显示源码、许可或内部调试信息。
3. 验收记录只需保存卡片 ID、实际试调值、对照输入版本和测得结果。需要追溯时走 `catalog.cards[].id → refs → evidence.proofs → evidence.projects`。没有通过实测的建议不能算作新引擎、成品数量或玩家偏好。

## 覆盖与证据

共 104 张卡，其中 63 张按引擎与路线细分，21 张引擎通用，20 张跨品类。引用 98 条不同机制依据、84 个仓库。历史研究按规范仓库名不分大小写计 143 个，本批新增 10 个，合计 153 个。排除两条非仓库的 Epic 资料，已知迁移旧名只用于拦截重复。153 个中 151 个在本地记录了固定提交号与许可证据，2 个历史线索许可未确认，未入选。没有全网分叉关系鉴定。

在线复核针对本次实际选用项，185 份不同固定正文与许可文本、6 条 X 官方 oEmbed 和 6 条短链首跳，合计 **197/197**。原始文件仅核对文本摘要，不下载资产、不运行外部代码。原仓值和符号在 [evidence.json](evidence.json) 的 `proofs` 以及每条 `origin` 所指研究库，试调值与因果预期在 [catalog.json](catalog.json)。同一原理可支持多个独立建议，原仓不会替本站建议值背书。

- [Unity Input System](https://github.com/Unity-Technologies/InputSystem) 和 [Cinemachine](https://github.com/Unity-Technologies/com.unity.cinemachine) 等案例仅取按键阈值、静区等设计逻辑。Unity Companion License、UE 工程自有代码许可、商业渠道、引擎、声音字体和素材权利分别核对。未移植引擎代码。
- X 原帖只证明公开介绍和仓库关系。[原帖中的 MIT 说法](https://x.com/koyaguo/status/2104081707330883770)与[固定版本所述 GPL 条款](https://github.com/virgoone/pixi-gomoku/blob/ea9cf9f8eaccb08fd775276cbad61344ced30c21/README.md#L193)不同，索引按固定版记录。未使用社媒热度。
- 只有自制模块和合成查询参与验收。离线可检索不代表玩法已经实现、参数更好、已有视觉验收或真人效果。

### 21 个入口


| engine | sweep | switch | pulse |
| --- | --- | --- | --- |
| `drive` | 长弯松手能收回车头 | 反向弯先看车头过零 | 短门前留出可见路段 |
| `jump` | 连跳时分开预按和离沿补跳 | 折返台上先刹住再起跑 | 用松手时刻控制远近台 |
| `fly` | 穿弧门时分开横滚与升降 | 换向门先测消除旧速度的时间 | 加速穿密门按交点判定 |
| `traverse` | 停稳才开始点灯 | 蓝泉绕路要看净补给 | 长短路分开核算冲刺消耗 |
| `survive` | 外圈开局留出第一步 | 让两色光团改变下次走位 | 双增援也要逐个检查上限 |
| `circuit` | 断口两端都对齐才导通 | 联动预览同时显示两枚齿轮 | 移列后双光源分别验灯 |
| `story` | 让信任改变下一次对话 | 把线索留到推断方向时 | 物资见底仍有明确出口 |
| `workshop` | 发货前先看扩建缺口 | 报价被拒只付约定代价 | 把再生等待算进大单 |
| `tactics` | 截断红藤后重算相连区域 | 预判只显示下一步落格 | 布灯时预览四向照明 |
| `deck` | 返能只看扣费后的零点 | 换牌与加牌改变抽回概率 | 把连锁顺序的收益显示出来 |
| `collect` | 只高亮家具旁可用的空位 | 归位换件前先锁定正确物品 | 前排配对先核对可见性 |
| `duel` | 连续正确落台才积蓄回弹 | 换台和读向不要共用旧输入 | 快慢拍都围绕同一接触点 |
| `pulse` | 长音头尾分别判 | 换轨时拒绝双键代按 | 轻点分开精准窗和有效窗 |
| `stealth` | 屋脊要同时挡住亮格和提示 | 两处盖印都要真正停稳 | 灯灭后的空隙至少容纳一次过街 |
| `quest` | 委托要求要能在本站完成 | 让熟搭档改变首个采集结果 | 翻山前看得到剩余体力 |
| `idle` | 矿场和熔炉都要计算在途量 | 卖晶前显示建楼的机会成本 | 连击过期只断连，不清蓄力 |
| `sport` | 松手时锁定足球力度 | 网球到拍看时刻也看距离 | 推杆过洞要检查滚速 |
| `merge` | 交换消除和连锁下落分开结算 | 合并产物本步不能再合 | 原路退一步只撤销路径末端 |
| `settle` | 公共设施逐户检查覆盖 | 拆桥后按独立网络分电 | 街景加成按相邻边去重 |
| `logic` | 推箱前先查背后的站位 | 踩板后立即重算通桥状态 | 滑过目标不算停下 |
| `aim` | 聚焦完成还需主动拍摄 | 找物容错仍要检查叶片遮挡 | 拍星按当前编号推进 |

### 定向补充的 10 个工程

| 固定实现 | 核对到的行为 | 许可与边界 |
| --- | --- | --- |
| [AJimber/KMN_Solitaire](https://github.com/AJimber/KMN_Solitaire/blob/c25d7a989898fa5e1db3aff41950b2106d9fba97/game.js#L353-L367) | 废牌回收独占一次操作，牌库空时翻回废牌并计 1 步，两堆皆空不扣步。顺序与洗牌应分别定义。 | [MIT](https://github.com/AJimber/KMN_Solitaire/blob/c25d7a989898fa5e1db3aff41950b2106d9fba97/LICENSE)。网页布局、牌面和字体另核。 |
| [Serkanbyx/memory-game](https://github.com/Serkanbyx/memory-game/blob/a889b1d626d2b8d43289cf1747d2bc85a75a3ee1/script.js#L251-L262) | 有效翻开 2 张后锁定，配对成功延后 500 ms 处理，失败约 1000 ms 盖回，等待期间不能选第三张。 | [MIT](https://github.com/Serkanbyx/memory-game/blob/a889b1d626d2b8d43289cf1747d2bc85a75a3ee1/LICENSE)。图标、媒体和外围依赖另核。 |
| [tinmarr/Gliderman](https://github.com/tinmarr/Gliderman/blob/6813e5da2292874d093a003d99b95553308887e6/Assets/scripts/Glider/GliderController.cs#L252-L254) | 俯仰、滚转、偏航分别用速度相对上限的归一化值查曲线。上限字段初值 350 场景单位每秒，未推断实际曲线形状。 | [MIT](https://github.com/tinmarr/Gliderman/blob/6813e5da2292874d093a003d99b95553308887e6/LICENSE)。External Libraries、Unity 依赖、声音与图形均单查。 |
| [mikenevermiss/midnight-grid](https://github.com/mikenevermiss/midnight-grid/blob/9987524d2010721aebf12118deeca1807b2069cc/index.html#L433-L442) | 有方向和松手跟随率分别 6.5 与 10 每秒，速度绝对值达到 13 场景单位每秒时转角系数减半。固定步 1/60 秒。 | [MIT](https://github.com/mikenevermiss/midnight-grid/blob/9987524d2010721aebf12118deeca1807b2069cc/LICENSE)。页面含嵌入的第三方库，许可另核，未执行网页。 |
| [assokhi/pong](https://github.com/assokhi/pong/blob/765693355d17458accb203c55c202ae89bdf9b0c/server.js#L52-L76) | 按球前缘跨拍面时刻插值，球半径 7、拍长 80 逻辑像素，拍心偏差不超 47 才接，速度乘 1.05 并限 900 像素每秒。 | [MIT](https://github.com/assokhi/pong/blob/765693355d17458accb203c55c202ae89bdf9b0c/LICENSE)。仅抽象接触几何，联机功能、站点和标识不用。 |
| [jakesgordon/javascript-pong](https://github.com/jakesgordon/javascript-pong/blob/ca3240536e4f79ab7144388e56ed19de715b6662/pong.js#L381-L437) | 根据来球方向与边界估计交点，预测与拍心相差不超过 5 像素就停，平分时重估等待参数为 1 秒。 | [MIT](https://github.com/jakesgordon/javascript-pong/blob/ca3240536e4f79ab7144388e56ed19de715b6662/LICENSE)。示例图像、声音及依赖分开核对。 |
| [blynn/netwalk](https://github.com/blynn/netwalk/blob/ce5cda5eb0f4904f79fd94f8bbe399fdb4dc63f9/game.c#L220-L274) | 四方向位表示端口，必须邻格反向端口也开才导通。两格源点启动遍历，每格标记一次，活跃数等于管块数才胜。 | [GPL-2.0-or-later（实现文件头，根附 GPLv3）](https://github.com/blynn/netwalk/blob/ce5cda5eb0f4904f79fd94f8bbe399fdb4dc63f9/LICENSE)。根文件附 GPLv3，game.c 和 main.c 文件头声明 GPL-2.0-or-later。Vera.ttf 另有条款。仅取连通原则。 |
| [sonnymay/whimsy-hollow](https://github.com/sonnymay/whimsy-hollow/blob/5ade54041f8c659831696eecb2f03e4342c03bd2/src/scenes/GameScene.js#L2698-L2713) | 近失范围 30 场景单位，跳过已找到对象。直接交互区会禁用遮盖物，最近邻函数本身未复查遮盖，迁移须补查。 | [MIT](https://github.com/sonnymay/whimsy-hollow/blob/5ade54041f8c659831696eecb2f03e4342c03bd2/LICENSE)。插画、配乐和第三方引擎不在授权判断内。 |
| [akxsingh/Trap-the-cat](https://github.com/akxsingh/Trap-the-cat/blob/aedd5c95d6296afcfc50bbc7a1e7f19b353b1ac5/Assets/Scripts/Cat/CatService.cs#L93-L140) | 每次障碍变化后在 6 邻格广度搜索，回溯后只走 1 格。寻路边界和结局检查口径不同，尺寸返回行列次序不能直接套矩形地图。 | [MIT](https://github.com/akxsingh/Trap-the-cat/blob/aedd5c95d6296afcfc50bbc7a1e7f19b353b1ac5/LICENSE)。Unity 工程的贴图、模型、依赖和商标独立。 |
| [teddycitrus/shadow-box](https://github.com/teddycitrus/shadow-box/blob/d23767d9f08f5312ba933381171ed79faabfe55e/shared/match.ts#L159-L171) | 最大 100 点，末次主动动作后 600 ms 才恢复，普通每秒 15 点，低速恢复每秒 10 点，耗尽后回到 20 点解锁，跨边界步只累计有效恢复时间。 | [MIT](https://github.com/teddycitrus/shadow-box/blob/d23767d9f08f5312ba933381171ed79faabfe55e/LICENSE)。仅取一般运动体力分段计时，媒体、商标及联网服务不用。 |

## 复验命令

在工程根目录运行。独立模块只需支持 ES 模块的浏览器。Node 测试会读工作台当前能力表，Python 复查复用同工程现有的研究库和 `verify.py`。最后两项分别依赖本机已安装的 Playwright 与 Edge，以及公开网络。

```powershell
Set-Location -LiteralPath '.'
node --input-type=module -e "import {transferFor} from './research/opensource/transfer/index.mjs'; console.log(transferFor({engine:'logic',pattern:'sweep',issues:['无解']}))"
node --test research/opensource/transfer/transfer.test.mjs
python -B -X utf8 research/opensource/transfer/build.py
python -B -X utf8 research/opensource/transfer/build_test.py
$env:PW = (Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
node research/opensource/transfer/browser.mjs --record
python -B -X utf8 research/opensource/transfer/build.py --online
```

- 本机 Node 24.16.0 下 [9 项测试](transfer.test.mjs) 通过。21 个引擎名称和 63 个路线均与当前能力表比对。四景、三种手感、三档难度、三个目标合计 6,804 次配置检查。另有 18 主题 × 63 路线共 1,134 组匹配检查。所有跨品类问题都检查适用和排除范围。
- [11 项错误输入测试](build_test.py) 在内存副本中验证，拦截无许可、错链、浮动分支、缺路线、重复记录、缺试调值、混入标签等情况。
- [断网浏览器验证](browser.mjs) 用本机无头 Edge 159 在 352、1280 两种宽度各运行 1,217 次，通过 Blob URL 原样导入独立 ES 模块，均可召回所有 104 张卡。输出与 Node 深度相等，无外部请求与页面错误。用 `--record` 才写 `.local/transfer/browser.json`，记录字节哈希和查询摘要。没有启动服务、修改页面或验证 UI 布局。
- 维护时改动 [catalog.json](catalog.json) 或 [selector.js.in](selector.js.in)，再执行 `python -B -X utf8 research/opensource/transfer/build.py --write`，只重建同目录的 [index.mjs](index.mjs) 与 [evidence.json](evidence.json)。默认命令只检查成品漂移，不回写。在线复查只访问固定原文、官方原帖元数据与短链首跳。更新或失效时需重新人工查证。
