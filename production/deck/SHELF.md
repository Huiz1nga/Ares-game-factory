# 第四阶段第二批 · 组牌指定版本交付

2026-12-14。第 5 组仅修改 `production/deck/`。本轮使用 [PM 复查的两道公开回归题](../../docs/pm/review-03.md)，以下文件均为内部合成演练，不计入真人样本。交付文件保存在测试目录，不通过站点公开。第一批的 [独立 Node 交付](DELIVERY.md) 与原有示例仍保留。

## 实测操作

从创作室进入 [组牌交接页](http://127.0.0.1:47361/production/deck/?brief=1)，需同一标签页已有原稿。仅进入 [/production/deck/](http://127.0.0.1:47361/production/deck/) 仍是原来的独立试玩。交接页展示原话、参考和作者选择。未确认两种玩法、要求联机、记录失效或核对失败时，不挂载牌局，不显示示例、保存和下载入口。

1. 选择新参数，点「试改并重开」。有尚未应用的参数时会阻止保存和下载。已应用的版本可在同一标签页刷新后找回，局中手牌和进度不保存。
2. 点「保存作品」，地址变成 `?saved=作品编号`。本机同源的创作室「我的作品」会列出该版本。重新打开时先复核版本及其原话，再从该版开局。
3. 点击「恢复首版」会追加一个历史节点。「版本记录」也可按第 2 版或更早的规则恢复。恢复后需再次点击保存，才会更新作品列表。
4. 「下载本版 HTML」用于离线试玩，不含原稿或来源图片。「下载版本设计单 JSON」包含原话、参考、取舍与历史，供生产与复核。设计单含完整创作记录，请按内部资料保管。

## 下载实物

| 回归题 | 首版 v1 | 作者改版 v2 | 恢复首版 v3 |
|---|---|---|---|
| A　水墨邮路、五封信 | [HTML](tests/editions/A-v1-b0efb16b6480.html) · [JSON](tests/editions/A-v1-b0efb16b6480.json) | [HTML](tests/editions/A-v2-e887fd801400.html) · [JSON](tests/editions/A-v2-e887fd801400.json) | [HTML](tests/editions/A-v3-b0efb16b6480.html) · [JSON](tests/editions/A-v3-b0efb16b6480.json) |
| B　航道与组牌二选一，已选组牌 | [HTML](tests/editions/B-v1-f1c504ff488a.html) · [JSON](tests/editions/B-v1-f1c504ff488a.json) | [HTML](tests/editions/B-v2-5c89f14cd56c.html) · [JSON](tests/editions/B-v2-5c89f14cd56c.json) | [HTML](tests/editions/B-v3-f1c504ff488a.html) · [JSON](tests/editions/B-v3-f1c504ff488a.json) |

- A 原话为「想做一条水墨邮路，边走边改一副牌，投递五封信。高风阻，失误即结束。」v1 跨岭出急件袋，风力要求 6，燃料不足结束。重开后近岸出顺风帆完成首单。v2 仅改 `pace: brisk → calm`，跨岭急件袋可送达，燃料为 0。v3 恢复高风阻，同一操作再次失败。
- B 原话为「我还没想好，选航道控速度穿过三个光环，或者组牌送三件快递。先做其中一个，薄荷绿，允许重选一次。」未选择时拒绝生产。选组牌后保留整句，版本草稿为「组牌送三个快递，薄荷绿，允许重选一次」。v1 跨岭出急件袋，选入云鲸帆，跨岭出引航灯消耗重选，可保留第一单和 0 燃料。改出云鲸帆，再选入满载桶，近岸出果香包，三单 16 金币。v2 仅改 `forgiving: true → false`，同一失误结束。v3 恢复一次重选并再次通关。首次脚本误将果香包当作固定的第三张，检查手牌后按实际牌名选择并重跑通过，未调整结算规则。
- 两题均先刷新找回未保存的 v2，再保存，清除模拟会话里的交接与暂存键，离开页面并从实际创作室「我的作品」点击同一作品，均从 v2 打开。再恢复 v1 得到 v3，按历史 v2 恢复得到 v4，未保存的变更没有覆盖作品列表中的 v2。追加联机要求后拒绝新试玩，原有 v2 仍可打开。篡改本地参数及不存在的作品编号均被拦截。
- 六组 HTML 与 JSON 来自浏览器实际下载。全部 JSON 均由 `dispatch({op:'export',brief})` 重新验证，生成 HTML 与对应下载逐字节相同。两份 v3 哈希分别等于各自 v1。禁用缓存并模拟断网，以 `file:` 打开六份 HTML 重复上述行为并重置，网络记录只有六次文件自身加载。
- 截图可用下方的 `--captures` 复现。[桌面 A](tests/shelf-A.png) · [手机宽度 B](tests/shelf-B.png)。

## 给总控的接口

`api.mjs` 异步导出 `dispatch(body)` 和 `verifyBrief(brief)`，已按现有 `POST /api/deck` 在本机同源实测。无服务端写盘、原稿日志、代码求值或用户指定路径。无效操作抛出 Error，由服务端返回 HTTP 400。

| body | 成功返回 |
|---|---|
| `{op:'create',packet}` | 第 1 版设计单。packet 接受 `{text,picks}` 或 `{text,picks,original,choice}` |
| `{op:'verify',brief}` | 重新校验过的完整设计单，可直接作为 JSON 下载 |
| `{op:'edit',brief,patch}` | 仅使用合法参数改版，返回追加版本后的设计单 |
| `{op:'restore',brief,source:'v1'}` | 恢复指定历史版本后的设计单 |
| `{op:'export',brief}` | `{id,filename,mediaType,bytes,sha256,html}`，仅分发 html 内容 |

```js
import {readFileSync} from 'node:fs'
import {dispatch,verifyBrief} from './production/deck/api.mjs'
const record=JSON.parse(readFileSync('production/deck/tests/editions/B-v2-5c89f14cd56c.json','utf8'))
const brief=await verifyBrief(record)
const file=await dispatch({op:'export',brief})
console.log(brief.choice,brief.version.id,brief.version.params.forgiving,file.sha256.slice(0,12))
// deck v2 false 5c89f14cd56c
```

- 设计单格式固定为 `{format:'zaochang/deck-brief/1',original:{text,picks},choice:null|'deck',version}`。`version.draft` 是经共享 `chooseGame` 生成的单玩法原话与参考。每次操作重算选择、核对等价稿，复用 `delivery.mjs` 验证整条历史与胜负轨迹。统一生产应直接验证指定版本，不能仅凭原稿重建首版。
- 本机持久化使用 `localStorage['zaochang.deck.shelf.v1']` 数组，每项 `{id,updatedAt,brief}`。新建 ID 用 UUID，时间为毫秒数。暂存键为 `sessionStorage['zaochang.deck.pending.v1']`，仅匹配当前浏览器历史及版本基线。交接键 `zaochang.deck.v1` 只读。保存时检测已变化的基线，浏览器存储不可写时提示另下设计单。
- 复验在 Node v24.16.0 和 Chrome 159.0.8154.58 的临时独立配置完成。17 项 Node 测试通过。默认浏览器演练另验九条旧交接与两种宽度的返回入口。复跑命令如下。

```powershell
node --test production/deck/tests/*.test.mjs
node production/deck/tests/browser.mjs --shelf --captures --evidence
node production/deck/tests/browser.mjs
node production/deck/tests/browser.mjs --offline
```

前两种浏览器站点演练需要总控已启动的 `127.0.0.1:47361`。`--evidence` 只留存合成下载件，同名文件仅在一致时复用。脚本通过共享选择函数构造交接数据，从组牌入口和实际「我的作品」验证，未替新手引导、创作室二选一按钮、航道分支或统一生产 CLI 做全链路验收。这些环节及最终验收由总控协调。未进行实体手机、真人研究或线上验证。
