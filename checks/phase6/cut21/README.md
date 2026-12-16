# 第 21 轮研发复现｜可接手的片段

从造场平台项目根目录执行。[产品交接](../../../docs/pm/handoff-21.md)　[交付入口](../../../output/交付/第21轮/先看这里.html)　[验收摘要](../../../docs/pm/evidence/round21/release.json)

## 先验已经交出去的版本

```powershell
node checks/phase6/cut21/release.mjs
```

只读校验，无须启动站点、读取浏览器会话或联系外部服务。逐文件重算 38 份交付的大小与 SHA-256，检查目录没有未登记内容，四种分工的逐题摘要与复审台一致，检查 699 个独立文件、45 条改版路径、百题重演、155 道新局挑战、19 个放映挑战和失败样本。此命令核对已留存的浏览器结果，本身不启动浏览器。

- 最终文件清单为 [delivery.json](../../../docs/pm/evidence/round21/delivery.json)，最终四路逐题数据在 [retested](../../../docs/pm/evidence/round21/retested/)。首轮导出清单 guide.json、初测四路、codec.json 和 screen-first.json 保留作差异追踪。不得把首轮文件摘要套到复测版。归档工具的内部编号是 21b，交付名统一为第 21 轮。
- 首测 53、75、98 三题都启用了得分慢动作。恢复快照时基准分数曾错误地设为 0。装载已有得分触发额外的 124 毫秒慢动作，导致相同的按键时间落在不同游戏步。现在初始化及重开都以场景实际得分为基准。100 个输入片段的指纹全部保留，校验时只允许所导 HTML 的字节数不同。
- 未走登录、付费、外发或发布。所有“朋友”均为本机独立上下文。屏幕宽度与触摸事件不等同于实体手机。回放、浏览器自动操作、人工走查和真实作者体验是不同的证据。

## 只读复算

本机用 Node 24。FFmpeg 和 FFprobe 用于媒体检验。脚本使用仓库已有目录、数据与离线路径。请在新一轮迭代前留存当前成绩。旧版测试依赖当时目录，不能用未来的目录改写历史。

```powershell
$env:ZC_REVIEW_EDITION='21'
node checks/phase6/cut21/draw.mjs
node checks/phase6/cut21/results.mjs
node checks/phase6/cut21/references.mjs --verify
node checks/phase6/cut21/triage.mjs --verify
node checks/phase6/cut21/budget.mjs
node checks/phase6/cut21/discover.mjs
node checks/phase6/cut21/goals.mjs --verify
node checks/phase6/cut21/programs.mjs
node checks/phase6/baton16/cuts.mjs
node checks/phase6/strict-intent15/audit.mjs
node checks/phase6/episode-index.mjs --season=20
node studio/highlights/season20/check.mjs --registered
node library/decision-contracts/verify.mjs
node library/consequence21/source-check.mjs --require-host
node research/opensource/cut21/verify.mjs
npm run test:forge
npm run test:weave
```

固定百题与历史三批保留。新批对原来的 3,057 个标题做无放回重新组合，先核对任意两款都没有在过往样本中同组。整批不合格就按预设次序推进，不查看作品内容和得分。启动序号 630，详见 [draw.json](../../../docs/pm/evidence/round21/draw.json)。禁止重新执行冻结、注册或记档参数覆盖记录。所有容量估算均基于去除同名位置的有序三元组，不代表已经试玩了所有组合。

## 浏览器回归与复现条件

设置 PW 为本机已安装的 Playwright 模块路径或使用默认安装。设置 GAME_CHROME 为本机 Edge 路径。网页回归需使用已有本机静态站，ZC_BASE 指向 127.0.0.1，默认端口 47361。以下示意将临时测试文件放在独立目录，避免影响交付。

```powershell
$env:ZC_CUT_FIXTURES='.local/verify21/ends'
node checks/phase6/cut21/codec.mjs --compare --verify
node checks/phase6/cut21/screen100.mjs .local/verify21/ends .local/verify21/reception
node checks/phase6/cut21/rewind.mjs .local/verify21/ends .local/verify21/rewind
node checks/phase6/cut21/first-hands.mjs .local/verify21/challenges
node checks/phase6/cut21/holds.mjs .local/verify21/long-notes
node checks/phase6/cut21/journey.mjs web .local/verify21/authors
node checks/phase6/cut21/friction.mjs web .local/verify21/edits
node checks/phase6/cut21/invitations.mjs .local/verify21/offers
$env:ZC_CHECK_OUT='.local/verify21/links'
node checks/phase6/cut21/surface.mjs
npm run test:highlights
node --test --test-concurrency=3 checks/phase6/*.test.mjs checks/phase5d/author-choice.test.mjs checks/phase5d/arrange.test.mjs library/goal-advice/tests/*.test.mjs library/decision-contracts/*.test.mjs library/handling21/*.test.mjs library/consequence21/*.test.mjs research/opensource/cut21/*.test.mjs
```

四组测试分别为 388、47、22、98 项，合计 555 项。浏览器复验与媒体解码另计。固定百题有 12 份不能按原分工开局，只有接力可用性演练模拟选择了每题显示的第一项。未改变原分工成绩。三项的结果由 [strict.json](../../../docs/pm/evidence/round21/strict.json) 中的实际判定和 [复测明细](../../../docs/pm/evidence/round21/retested/as-chosen.jsonl) 支撑。

## 生产和验收顺序

1. 从同一正式配方取一个仍在进行的状态，录入两个能导致不同结果的真实方向或行动序列。不能只换文案、配色、分数标签或种子。例子在 [果汁铺](../../../studio/orchard/counter21/example.json)、[雪峰](../turn21/example.json)、[生存](../veer21/example.json)。每对都从同一前段重新开始。
2. `studio/highlights/portable/take.mjs` 用 60 Hz 逻辑步和按键位掩码复算。1 左、2 右、4 上、8 下、16 行动。片头可能是零，也可能在静止段。片段最长 360 步，含前段最长 3,600 步。校验设置摘要、输入结构、终局时点与片尾状态。损坏或过期的输入不得进入活动局。导入外来单局只读白名单字段，禁用来件脚本。
3. 检查活动局与预览彼此独立，拖动、暂停、退出、重试不改变原始局面。接手后先试不同输入，看到后果分开。再用原操作，必须得到相同时间与结果。普通下载、改设置、进度、出题、剪片分别验证。收到的非空个人前段不能出现在下一份分享中。公开起点仍须限制可剪窗口。
4. 新版先用独立的 ZC_RELEASE_DIR 构建。运行 `node --experimental-vm-modules checks/phase5c/collection.mjs` 和带新编号的 `checks/phase5c/package.ps1`。在刚解压的目录运行 `checks/phase5c/kit-ui.mjs` 的完整检查。单页另跑 `--editor`。参考 [完整结果](../../../docs/pm/evidence/round21/kit-proof.json)。
5. `journey.mjs kit <输出目录> <解压目录/editor.html>` 和 `friction.mjs kit <输出目录> <解压目录/editor.html>` 验证解压版。invitations.mjs 使用 ZC_CHALLENGE_KIT 指向解压目录，surface.mjs 接受解压目录参数。另用 `checks/phase6/relay20/journey.mjs` 的 web、show、kit 三种模式验证每条互动路径。模式使用上一轮的通用驱动，题目取当前目录。
6. `capture.mjs` 从三份已核对的团队导出逐步拖动回放，按 60 帧每秒输出无声视频。录的是实际游戏画布。用 `studio/highlights/rewrite/build.mjs` 核对两代游戏、视频、海报和导出摘要再嵌入单文件。该构建只接受本项目已验证文件，不能用来托管任意用户 HTML。浏览器检验见 [demo.json](../../../docs/pm/evidence/round21/demo.json)。
7. 对原定分工、原玩法锁定、三项重排、推荐样本保留不同分母。复审台构建接受四个时间戳，见 [board.json](../../../docs/pm/evidence/round21/board.json)。核对每个文件、每次重开和每条证据，不能用首批成功例子代表全库。当前 699 个独立页面全部断网打开。
8. 记录结果和限制。游戏正确性以状态、按键与判题复现为准，图像另外评估。浏览器读回硬件加速画布可能产生像素差，不自动声明画面一致。真人入口不以模拟结果填充。每个新批次启用新的目标目录和证据编号。

## 历史目录和新菜单

旧动作回归曾把不断扩大的现行目录和 J 期比较。现在以当期封存的 3,341 份无标题选项恢复 J 期，两套配对摘要与当期 summary.json 逐字节吻合。现行目录另存 [catalog-21.json](../../../library/decision-contracts/phase6/catalog-21.json)，1,992 份有效对比、6,089 个指定起点。对含远征的有效选项，限制改为不能跨局保留库存，避免错误地否定本局能回船卸货。这条说明位于规则问答模块，不能据此声称前台已新增问答页面。

[证据抽取](evidence.mjs) 和 [交付核对](release.mjs) 为第 21 轮封存流程。前者需要本机原始运行目录，后者直接读取交付物和项目内证据。保留所有原始失败与最终结果，不覆盖旧轮或原作。
