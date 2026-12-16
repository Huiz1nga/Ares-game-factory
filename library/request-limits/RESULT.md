# V 批 · 短局缺项提示

2026-12-15 05:39（上海）。仅新增 `library/request-limits/`。接口可直接引入，尚未接入工作台。没有变更意图拆分、公共组件或旧数据。

## 接入约定

```js
import { requestLimits } from './library/request-limits/index.mjs'

const positiveText = '招募角色组队，想和同学联机，还想跨日存档'
const notes = requestLimits(positiveText, {engine: 'quest', pattern: 'switch'})
// online  联网同局  伙伴由一名玩家安排，不能接入第二位真人或同步另一台设备。
// resume  跨次续玩  配方只保存开局设置，不保留上次游戏的进度和物品。
```

- 单文件纯 ESM，无外部依赖、I/O 和持久化。`requestLimits(positiveText, config = null)` 同步返回去重、有序的 `{id,label,detail}[]`。文案来自固定短句，不回显输入。空值、非字符串和未识别请求返回空数组。**空数组不证明整句都能做。**
- 请保存原话，先处理排除、冲突和作者取舍，传入作者已确认且保留书名号的正向句段。前置模块仍有争议或用户还没选时请先追问。不要把原始否定句、用户不要的部分、系统推荐或作品名拼进去。加入新愿望、修改配置或切换玩法后重新计算。
- `config` 可为 null 或本局对象。按当前单人 HTML 短局的共同缺口识别，仅用 `engine` 在 9 类玩法上补充更具体的说明。没有配置和未知引擎使用通用解释。没有按配置、编号或参考名称授予能力。
- 界面可显示“这一版缺什么”，逐条展示 `label` 与 `detail`，提供“改想法”和“先试简化版”。保留未满足项，不默认接受简化，也不把提示当硬拦截。尤其是 `together`，应让作者区分单人指挥角色与两位真人操作。

| id | 触发依据及边界 |
| --- | --- |
| local / online / together | 同机分工、联网同局、多人参与但方式未明。明确前两种时不再重复第三种。可以同时要求同屏和联网。单人招募、控制伙伴不推断联机。 |
| social | 玩家间排行、交易、社区、好友等。局内 NPC 分工和普通商店不作依据。 |
| voice / media | 配音、播报、麦克风等与个人文件、照片、音乐导入分开。 |
| open-world | 无缝大地图或开放路网，区分局部找路、画面氛围。 |
| resume / offline-progress / live | 保留局内进度、关闭后仍增长、现实时间持续运营分别提示。草稿与配方保存、局内自动生产不等于跨日。 |
| native | 明确要 UE、Unity 工程或原生安装包等。看重引擎风格或在手机打开不自动命中。 |
| ai / editor | 局内现场生成或自由应答、玩家创建与发布内容分别提示。普通 AI 对手、随机地形、局内建造无需此提示。 |
| vr | 头显、VR 模式或空间追踪。普通镜头与 VR 美术偏好不作依据。 |

## 复验与反例

在工程根运行。前两条使用 Node 自带功能，第三条只打印边界观察。

```powershell
node --test library/request-limits/limits.test.mjs
node library/request-limits/validate.mjs
node library/request-limits/counterexamples.mjs
```

可选的浏览器对照使用本机既有 Playwright 和 Chrome。`PW` 可指向本机 Playwright 安装目录，`CHROME` 可指定浏览器路径。脚本在当前目录创建隔离临时上下文，不需服务。常规复验不传 `--save`，证据首写采用独占创建。

```powershell
$env:PW=(Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
node library/request-limits/browser.mjs
```

| 自拟句组 | 有提醒 / 无提醒 | 初次逐句全对 | 当前逐句全对 |
| --- | --- | --- | --- |
| examples，预锁定 14 组及混合 | 95 / 91 | 183 / 186 | 186 / 186 |
| challenge，口语与跨域补充 | 97 / 60 | 77 / 157 | 157 / 157 |
| boundaries，单机与真人角色等边界 | 37 / 30 | 23 / 67 | 67 / 67 |

- `criteria.md`、`locked.sha256` 固定第一组与判据。`first-pass.json`、`challenge-first.json`、`boundaries-first.json` 保留各轮初始错误。每句按完整 id 集合比较。三组均用于开发回归，不能据此推断线上准确率。Node 10 项通过，另含 100 组单机主语组合、题名嵌套、输入不变性和引擎偏好对照。
- `integration.json` 记录源哈希、范围拆分的 10 组正反衔接，以及 25 类公开组件的 75 条路线。每条实建、读提示、运行 12 帧、复位。自身动作描述与本次提示没有触发限制，另加联机、上传及跨天存档均检出。3,341 个公开标题各测两次，共 6,682 次，单人安排同伴无额外项，同屏与 Unity 工程都保留。复验会提示数据变化，不覆盖记录。
- `browser.json` 记录 Chrome 159 与 Node 24。410 句 × 6 配置含空值、未知引擎共 2,460 次，逐字段相同。离线页面请求为 0。验证对象是独立模块，未做工作台 UI 或真人验收。

## 仍需保守处理

`counterexamples.mjs` 可重看未纳入通过率的反例。跨分句省略如“希望我关了浏览器，晚些回来钱变多”可能漏掉离线增长。“一个人跑到码头，另一个人去山上”也可能描述虚拟角色，会给出条件式多人提示。书名与成对引语均跳过，未闭合引号之后的文字会受保护，输入 `我想打开“语音提示”` 也会漏报。建议保留作者编辑和确认入口。此模块没有处理原始否定、作品歧义、任意语言或验证每个具体玩法的能力。若未来提供联机、续玩、素材等实际能力，需先更新相应规则与短句。
