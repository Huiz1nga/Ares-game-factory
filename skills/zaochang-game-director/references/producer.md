# 从造场制作单准备独立候选

这个开发命令只接收明确指定的本地文件。网页、Hub 和 Worker 不会调用它。使用 Node.js 22 以上版本，在技能目录运行，不需要安装模型 SDK 或浏览器。

## 默认只准备任务

在造场下载私有制作单。检查玩法、默认值、暂未覆盖的要求与个人信息。把文件放在不对外服务的本地目录。下例假设已有 `../private/`，每次选择不同的新输出目录。

```sh
node scripts/produce.mjs ../private/造场-制作单.json ../private/prepare-01
```

输入需为最大 64 KiB 的 UTF-8 JSON，含 `target: "web"`、`private: true`、`title`、`request`、`plan` 和扁平参数对象 `values`。`plan.schema` 为 `zc-brief/1`。默认只生成 `task.json`，包含原始需求、制作要求和原文件 SHA-256。不会读取密钥或联网。整个输出目录含私有数据，禁止放进游戏包或网站。

## 选择调用模型

只在开发进程中设置 `OPENAI_API_KEY` 和 `ZAOCHANG_BUILD_MODEL`，选择支持 [Responses API 结构化输出](https://developers.openai.com/api/docs/guides/structured-outputs) 的模型。确认制作单全部内容允许发给 OpenAI 并接受计费后，使用**原制作单**和新的输出目录。

```sh
node scripts/produce.mjs ../private/造场-制作单.json ../private/candidate-01 --run
```

每次显式运行最多发起一次生成请求。上限为 12,000 个输出 token 和 90 秒，不重试，不调用外部工具。拒答、超时、内容截断、违规路径、错误的操作计划或明显的联网依赖都会阻止交付候选。保留已生成的任务文件，重试前核对原因和费用。

## 收到 pending-review 之后

- `quarantine/index.html.txt` 是未受信的单页源码。先以纯文本审查网络、数据访问、动态代码、资源来源和真实玩法。静态筛查不能证明文件安全。脚本不执行代码、不启动浏览器、不发布。
- `quarantine/plan.json` 使用 [操作契约](protocol.md) 的点按和按键子集。人工确认操作与真实可见结果，选择可靠的视觉参考并补全标题、网址和观察。只有实际对照后才把 `reference.checked` 从 false 改为 true。
- `quarantine/manifest.json` 记录制作单、候选源码和操作计划的 SHA-256。保留原件。审查后将可信副本放进隔离测试环境，游戏目录只放 `index.html`，操作计划和证据另存。按技能流程实测桌面、触控、失败和重开，独立复核后再决定是否交付。

离线测试运行 `node --test scripts/test-produce.mjs`。测试仅注入模拟响应，不执行返回的网页。没有实测模型账户、计费或生成品质。
