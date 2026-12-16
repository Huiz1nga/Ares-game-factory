# 第四阶段 · 组牌版本与离线交付

2026-12-14，生产第 5 组。仅内部合成演练。给统一生产 CLI 的 Node 入口是 `production/deck/delivery.mjs`。在项目根运行，Node 22 及以上，无需安装依赖。只新增组牌侧能力，未改原三种引擎、统一 CLI、创作室或既有封存。

## 取走试玩

| 合成原话 | 初版与恢复版 | 合法改版 |
| --- | --- | --- |
| A　我想组牌跑商，送三单，必须霓虹，允许重选。 | [霓虹三单](tests/deliveries/deck-95cca42ff644be7f.html) · 标准风力，可重选 | [霓虹五单](tests/deliveries/deck-d7f4391b128f8b3c.html) · 风力要求加一，严格 |
| B　我想选航线，完成五单，紧凑，不要暮色。 | [薄荷五单](tests/deliveries/deck-448f9ac72c0e9ce9.html) · 风力要求加一，严格 | [墨线七单](tests/deliveries/deck-93f4bbd7491c28bd.html) · 标准风力，严格 |

下载或拷贝表内任一 HTML 单文件，用现代浏览器直接打开。牌局含操作说明、账本、选牌和胜负后重开。关闭或刷新会回到该版本的开局。文件位于测试目录，平台服务不公开此路径。

A 没有参考，霓虹是硬要求。B 保留三个参考时刻，分别是必须的 `D5-unsupported`「边走边改一副牌」、偏好的 `G3-mint` 和必须的 `west-cs-2-idea-strict`。B 去掉首项后缺少组牌意图，得到 `needs_input`。改成暮色或可重选都会被拒绝。完整合成输入见 [delivery-cases.mjs](tests/delivery-cases.mjs)。

## 调用方式

```js
import {
  createVersion, editVersion, restoreVersion, verifyVersion, exportStandalone
} from './production/deck/delivery.mjs'

const base=createVersion({
  text:'我想组牌跑商，送三单，必须霓虹，允许重选。',
  picks:[]
})
if(base.status==='ready') {
  const edit=editVersion(base,{target:5,pace:'brisk',forgiving:false})
  const saved=JSON.stringify(edit) // 仅在内部保存，含原稿
  const checked=verifyVersion(JSON.parse(saved))
  const restored=restoreVersion(checked,'v1')
  const file=exportStandalone(restored)
  console.log(restored.id,file.filename,file.bytes,file.sha256===exportStandalone(base).sha256)
  // v3 deck-95cca42ff644be7f.html 27352 true
} else {
  console.log(base.status,base.conflicts,base.gaps,base.questions)
}
```

- `createVersion({text,picks})` 接收当前创作室交接形状。两个字段均需提供，无参考传空数组。完整交给现有 `compile`，原话、冲突与失效参考沿用原判断。结果仅 `ready` 可交付。`unsupported` 和 `needs_input` 都没有可玩参数或 HTML。
- `editVersion(v,patch)` 只接受 `palette / pace / forgiving / target`，使用原有 `revise` 校验枚举、硬锁、排除和实际变化。`restoreVersion(v,source='v1')` 可以从任一较早节点恢复，返回追加的新节点。旧版保持冻结。恢复的是玩法参数，局中手牌和进度不进入交付。
- 成功版本本身兼容 `mount(el,v)`。另有 `id`、`history`、`changes`、`digest` 和 `proof`。例如 A 的 `v2.changes` 包含 `{field:'target',before:3,after:5}`。每个节点都记录父版、操作、差异及参数。`proof.win` 与 `proof.losses` 为真实胜路、燃料与金币两类败路，含动作和账本。`id` 只在该条历史中编号，跨作品请使用作品标识并保存版本摘要。
- `verifyVersion(v)` 重新编译内部原稿、重建历史并复算回放，比对完整数据。编辑、恢复及导出也先走此检查。非法修改、伪造计划、无效版本和对退回稿的导出均抛异常，请在 CLI 每一行单独捕获，不能丢条件改投默认样例。`digest` 是原稿与历史的 SHA-256 一致性摘要，不提供身份认证。若以后参考或规则变化导致重算不一致，需要明确迁移。已交付的 HTML 自带当时规则。
- `exportStandalone(v)` 返回 `{id,filename,mediaType,bytes,sha256,html}`，不写磁盘。外层只把 `html` 以 UTF-8 保存为 `filename`，建议使用 `flag:'wx'` 防覆盖。文件名取内容 SHA-256 前 16 位，相同玩法参数生成相同字节。因此两个恢复版分别复用原文件。测试入口用完整内容比对同名文件。原稿及参考只留在内部版本中。
- 交付模板固定读取本组 `rules.mjs`、`art.mjs`、`index.mjs`、`deck.css`，内联原有规则、SVG、交互与样式。导出只传四个枚举参数，不拼接用户文本、参考标识、商业图片、目录或可执行输入。网页 CSP 只允许匹配哈希的脚本且禁止联网。更改这些模块的导入或样式注入方式后需重测打包器，接口不匹配时会拒绝生成。

## 复跑与证据

```powershell
node --test production/deck/tests/*.test.mjs
node production/deck/tests/export.mjs
node production/deck/tests/browser.mjs --offline --captures
```

Node v24.16.0 通过 13 项测试。第二条输出六个版本的完整 SHA-256、文件字节数、差异、通关轨迹和 9 条退回状态，并在 `tests/deliveries/` 生成或复用四个独立文件。第三条使用临时空白浏览器配置和本机调试通道，不依赖项目 HTTP 服务。`--captures` 可省略。

| 版本 | 送达 | 金币 | 余燃料 | HTML 字节 | SHA-256 前 16 位 |
| --- | ---: | ---: | ---: | ---: | --- |
| A v1 | 3 | 12 | 5 | 27352 | 95cca42ff644be7f |
| A v2 | 5 | 20 | 3 | 27357 | d7f4391b128f8b3c |
| A v3 恢复 | 3 | 12 | 5 | 27352 | 95cca42ff644be7f |
| B v1 | 5 | 20 | 3 | 27357 | 448f9ac72c0e9ce9 |
| B v2 | 7 | 30 | 6 | 27346 | 93f4bbd7491c28bd |
| B v3 恢复 | 5 | 20 | 3 | 27357 | 448f9ac72c0e9ce9 |

Chrome 159.0.8154.58 禁用缓存并模拟页面断网，断言 `navigator.onLine===false`。用 `file:` 逐次打开六版并触摸通关，对比浏览器完整结算和 Node 回放。全部通过胜后重开、出牌再刷新回到各版起点。A、B 恢复版重载后还分别复现燃料不足和金币不足。网络日志只有 6 次文件自身打开和 6 次重载，外部资源请求为零。截图为 [桌面 A 改版](tests/offline-A.png) 与 [320 像素宽 B 改版](tests/offline-B.png)。

退回测试覆盖 4 项 `unsupported`（联机、九单、倍率、含战斗的参考）和 5 项 `needs_input`（配色冲突、无组牌意图、失效参考、缺少参考列表、额外脚本字段）。另验硬锁、排除、空修改、越界值、非法历史和改写轨迹。未进行真人验收、实体手机或其他浏览器测试。

## 待总控接入

统一 CLI 可按明确组牌意图传入完整交接，存在两个候选时由作者确认，再调用上述 API。请把含原稿的版本 JSON 放在内部存档区，只对外交付单个 HTML。统一设计单、CLI 路由及最终用户入口尚未由本组修改。
