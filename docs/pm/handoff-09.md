# 造场第五阶段 · 第一批交付及复审约定

2026 年 12 月 15 日，北京时间。基线 6c57f04，分支 codex/zaochang-library。范围为本机内部演练。七个独立窗口已交接本批结果，第五阶段的全库目标尚未完成。两小时定期复审继续沿用[项目分工](phase5.md)，只按未完成事项推进。

## 三个入口

- [开始创作](http://127.0.0.1:47361/studio/forge/) 可从首页或[游戏百科](http://127.0.0.1:47361/studio/#browse)进入。已选作品按选入顺序带入，新建与历史版本保存在当前浏览器。未配置模型时只提供本地关键词建议。
- [总控体验](integration-09.md)保留真实屏幕、随机首题与工作台变化。[独立产品复核](review-09.md)保留不可生成的题和改动前的随机分布。新推荐策略见[同初值对照](../../checks/forge-core/discover.test.mjs)。旧随机函数仍供复现。
- [四份离线试玩与配方](../../.local/releases/造场第五阶段-四份离线试玩与配方.zip) 包含三种玩法与一份首次随机的滑翔改版。每份 HTML 可独立运行。同名 JSON 可导入继续编辑。样例包 SHA-256 为 0640E79299832CE0C9883EC56414268779F5CEB2CFFF2BF3EA74FD186925D6F8，保存在本机交付目录。

## 集成和验收

[七组窗口清单](phase5.md)对应独立的跳跃、档案、驾驶、融合、滑翔、产品复核与开源调研。另有两个独立支持任务，分别交付服务端建议、只读资产盘点和交叉测试。六个开发与审查窗口及第七个研究窗口均采用 gpt-6.3-astra，设为 ultra。总控负责工作台、手柄与触摸、计数反馈、状态恢复、站内导航、本地接口、生产工具和交付。

- 旧版 306 项测试通过。原工作台和三参考浏览器回归通过。新增 91 项测试通过。手机为 390 像素宽浏览器触摸模拟，桌面主验证为 1440 像素宽。未做真机性能或真人喜好宣称。
- [首抽与体验记录](evidence/phase5/experience.json)和[第一批离线回放](evidence/phase5/offline-wins.json)保留不动。发行前统一换行符导致源码摘要变化，按原三款及原参数在浏览器重新导入、导出，未重抽。以[交付配方](evidence/phase5/release.json)和[最终断网回放](evidence/phase5/release-wins.json)为准。四份从 0 到 3 分均确认逐分累加，重开归零，外部网络请求为零。
- [最终 108 组隔离实测](../../checks/phase5/run-200-release.json)运行期间无源码漂移。旧抽题器与复核逻辑沿用原首抽。新按钮按交互分组再选作品，每千次最常见交互由 107 次降为 48 次。未知档案的推荐只在用户确认后生效。3,141 款缺档作品有 276 款至少一个角色可提供替换建议，不计入原意兑现。
- [开源研究](../../research/opensource/RESULT.md)与[引擎数值专题](../../research/opensource/engine-notes/RESULT.md)按证据分层。制作时读取研究摘要和适用条件。每个机制需要本地新实现、同一输入与失败对照、视觉和回归证据后再开放。采收逻辑已有 17 项测试与九组交付路径，仍需画面、引导、参考分工和打包。
- 模型适配只用模拟请求验证。没有使用真实密钥、付费或发布。真实需求与作者盲选保留原项目入口，本轮没有采集或代填。

## 可重复执行

在项目根目录运行。浏览器脚本需要本地 Playwright 和 Microsoft Edge，PW 可指定已安装的 Playwright 路径。默认不依赖外部 API 密钥。

```powershell
node open.mjs --quiet
npm test
npm run test:forge
npm run test:studio
npm run test:trio
npm run test:forge-ui
node checks/forge-core/release.mjs
node checks/forge-core/offline-wins.mjs .local/phase5-release
node checks/phase5/batch-200.mjs run-200-release.json
npm run study -- harvest
python -B -X utf8 research/opensource/verify.py
```

按下载的 JSON 重新生成时运行 `node production/forge/build.mjs 配方.json 输出目录`。遇到旧版校验值冲突会拒绝覆盖，保留旧 HTML 并由作者通过工作台另存新版本。

## 下次复审

保留本批回放与原始失败。优先验证采收经营的可玩交付，并按完整百科缺项补真正的动作、环境和操控维度，避免只向同一视觉分组填充更多标题。新研究先查固定版本和许可范围。未反馈的演员、作者或真人盲选指标保持空缺。
