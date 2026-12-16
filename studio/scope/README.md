# 部分试玩的导出接口

在 `studio/studio.mjs` 中使用 `import {offerPartial} from './scope/index.mjs'`。同步调用，纯 ES 模块，无 DOM、存储或网络操作。传入当前实选版本的完整 `zaochang/reference-brief/1` 对象，尚未附加 `partial`。原话、参考、优先级、来源、完整编译说明和实选参数均须保留。

- 返回 `null` 表示没有可提示的部分交付。原本完整的版本照常处理。有缺口时保留需求记录与调整入口，不能因此显示「可复建」。已含 `partial` 的文件也返回 `null`，该函数不负责验证先前的确认。
- 否则返回一个新对象，形如 `{accepted:true, omitted:[{gameId,momentId}]}`。这是待确认的导出字段，**不能因返回了对象就写入设计单**。模块不改写原稿，不弹窗，不记录同意。
- 仅当每个缺口都来自标为「想要」且只供设计的参考时才提供候选。每项逐一加回还须只产生对应缺口。文字余项、缺少核心玩法、冲突、联机、尚未支持的必须或排除项、锁定参数被改动都会阻断。组牌使用自己的版本记录。

## 界面接入

在作者主动导出当前版本时判断。显示这版实际玩法与参数，同时逐项列出未实现的作品和动作，使用文本节点。可用「这版可以走方格收集晶石，不含《战锤任务》的探索房间。设计单会保留这项要求。」提供三个去向「接受本版范围并下载」「只存原需求」「返回修改」。关闭、按 Esc、切换版本都不能视作接受。启动试玩或在其他页面接受预览也不能替代这次导出确认。

以下是接入示意。`currentBrief()` 由创作室重新生成完整设计单。`ask()` 仅在作者点明确接受按钮后才返回 `'accept'`。其余去向由调用者分别处理，取消或版本变化后应停止本次导出。

```js
import {offerPartial} from './scope/index.mjs'

async function confirmedBrief(currentBrief, ask) {
  const snapshot = structuredClone(currentBrief())
  const proposal = offerPartial(snapshot)
  if (!proposal) return null
  const missing = proposal.omitted.map(({gameId, momentId}) => {
    const entry = snapshot.references.find(r => r.gameId === gameId && r.momentId === momentId)
    return '《' + entry.title + '》' + entry.label
  })
  if (await ask(snapshot.prototype.params, missing) !== 'accept') return null
  const latest = currentBrief()
  if (JSON.stringify(latest) !== JSON.stringify(snapshot)) return null
  const partial = offerPartial(latest)
  if (JSON.stringify(partial) !== JSON.stringify(proposal)) return null
  return {...latest, partial}
}
```

仅为这次确认的下载副本附加字段，禁止跨版本沿用。交付确认以命令行 `edition` 或 `build` 的 `scope === 'partial'`、`partial.omitted` 和 `standalone.sha256` 为准。单文件 HTML 只含当前玩法，保留未实现清单需要配套的 JSON。确认字段不证明身份或真人行为。

## 复验

在项目根目录运行。第二个脚本需要现有的 47361 本机服务和本机 Edge。使用全新临时上下文，阻断外站和封面代理。它从页面下载未确认的真实设计单与 HTML，并在测试端单独模拟确认，验证初版、改版逐字节复建和隐藏文字缺口拒绝。脚本不代替新确认界面的交互验收。

```powershell
node --test studio/scope/tests/*.test.mjs
$env:PW = (Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
node studio/scope/tests/browser.mjs
```

`production/pipeline/` 的入口依赖 Node。浏览器直接复用正式目录、分流、编译、参数限制和恢复逻辑。`policy.mjs` 保留本批流水线中纯文本检查的浏览器副本，测试会比对源规则。流水线调整这些规则时需要同步该副本并复跑对照。
