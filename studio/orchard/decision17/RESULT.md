# 第一口价 · 朋友单局

[只复制这一份 index.html](index.html) · [本机站内开局](http://127.0.0.1:47361/studio/orchard/decision17/play.html) · [桌面](evidence/release/start.webp) · [390 宽](evidence/release/mobile-open.webp) · [320 宽](evidence/release/restored.webp)

**第一次建议选「尽量不漏单」**。看团子的 3 币预算，给她报一次价。报价就是第一步。第二步就能对照买不买、果子、钱和下一位。每一行都是市场引擎从相同输入条件独立算出的结果。没有自动开价或自动走完。

| 首杯 | 客人和余额 | 第二步的实际选择 |
|---|---|---|
| [Q 报 3 币](evidence/release/orders-quote.webp) | 团子买了。1 果、7 币、交 1 单 | [能花 5 币订大筐](evidence/release/orders-next.webp)，给松糕出餐差 1 果 |
| [E 报 5 币](evidence/release/cash-quote.webp) | 团子嫌贵。2 果、4 币、交 0 单 | [松糕出 7 币刚够成交](evidence/release/cash-next.webp)，订大筐差 1 币 |

沿用上轮 market16 的游园会与两步到货。给团子先报价是本局新增的开场限制。两目标均为 9 步、初始 2 果 4 币、同一客流。**多赚每单**用期末余额至少 24 币且交够 5 单判定，不计算平均利润。**尽量不漏单**要求至少 6 单且剩 15 币。单人离线，没有账号、房间、联网对战或云存档。

## 亲自复算

1. 在目标页点击目标，Q 或 E 直接给团子报价。第 4、7 步可按 Q 恢复原价或 E 每单加 2，单改价不花步数，未按则沿用前一轮。点 1、2 号窗口出餐，A 小篮，S 大筐，W 等一步，Z 撤回。触摸和鼠标可直接点同名控件。
2. 第 3、6、9 步结束后，有库存则自提交一单，花 1 果得 3 币。过期或超预算的客人离开。点「客流」查看预算和截止步。点「找补救」才计算一条可行提示，不能续赢时先说明需退回几步，确认后才会退回。
3. 收市直接换另一个目标再玩，或中途点「换目标」。换目标改变胜负判定，同一行按键不改变客人及流水。结算保留首轮只换开局价的试算，第 4、7 步仍用原路线的有效价位。若原按键已经无法执行，显示卡住的第一步及原因，不给虚构的成绩。

| 实际按键，按三步分组 | 结果 | 反向与补救 |
|---|---|---|
| `Q S W / 1 S 1 / W 2 W` | [7 单 19 币](evidence/release/orders.webp)。数量目标赢，现金目标输 | 开头改 E，第 2 步无钱订大筐。只要现金目标开头选 Q，就需[退回重报](evidence/release/backtrack.webp) |
| `E 2 S / W 2 S / W 2 W` | [5 单 24 币](evidence/release/cash.webp)。现金目标赢，数量目标输 | 开头改 Q，第 2 步缺 1 果。维持首价但第 4 步先按 Q，之后不再涨价，则[仅留 20 币](evidence/release/loss.webp) |
| `E A W / Q 1 S W / 1 2 W` | [6 单 18 币](evidence/release/repair.webp)。漏首单仍达数量目标 | [第二步先订小篮](evidence/release/keep.webp)。若开头选 Q，后两轮仍用原价，最终单数和余额一样 |

[完整路径计数和逐步流水](evidence/recount.json)来自公开引擎遍历。按三轮有效价格和九次有效操作计数，不含撤回、额外点击、反复预览。3 币开局共 2,051 条，470 条达数量、0 条达现金。5 币开局共 3,717 条，6 条达数量，均需第二步订小篮。另有 8 条达现金，其中 6 条第二步给松糕出餐，2 条等一步。**没有一条路径同时达两目标**。现金目标偏难，已标进阶。计数没有换算为真人胜率。

## 导出与接入

- 顶栏「导出」在目标页生成可自选目标的朋友版，局中或收市导出只带当前目标。收件人从报价前开始，仍可换目标再导出。局内进度和账本不随文件传递。
- 直接给朋友复制 `index.html`，44,704 字节，SHA-256 为 `7a5a6128269fce3ee36c59286b2129d852d13200f1a2fbef10fa716acae67d4c`。本机站点限制内联脚本，主站建议直接链接 `/studio/orchard/decision17/play.html`，可追加 `?goal=capital` 或 `?goal=volume`。目录首页在该站点上展示静态备用入口。
- [page.mjs](page.mjs) 的 `makeDecisionHTML(null)` 返回自选 HTML 文本，另支持字符串 `capital`、`volume`。在线独立文档可一次调用 `mountDecision(goal)`。编译和站内预览直接导入上一轮 [market.mjs](../market16/market.mjs) 与 [scene.mjs](../market16/scene.mjs)，离线生成时内嵌函数源码。未修改原始文件或主站入口。

## 可复核验证

[6 项 Node 测试](evidence/unit.txt) · [最终浏览器记录、每一步、下载摘要和请求](evidence/release/report.json)。项目根目录运行，Node 24，无新增依赖。

```powershell
node studio/orchard/decision17/build.mjs
node --test studio/orchard/decision17/tests/decision.test.mjs
node studio/orchard/decision17/tests/recount.mjs
node studio/orchard/decision17/tests/play.mjs
```

末项使用已运行的本机服务 127.0.0.1:47361 和隔离 Chrome。无参数仅复跑，追加新小写英文目录名可以留图。浏览器验证 1366×850 鼠标键盘、390×844 与 320×710 模拟触摸，320 同时模拟减少动态。四局 36 步的余额、库存、交付均与原引擎逐步对照。三次实际下载后断网重开，文件逐字节对照构建，恢复自选目标后与 index.html 相同。断网阶段 HTTP 请求为零，未出现脚本错误。非弹窗截图取整页。

首轮测试误把分行的比较文字按单行匹配。第二轮把两个已授权的上轮本机模块统计为额外请求。已分别修正为核验两行具体数字及精确的本机依赖清单，另断言离线阶段零 HTTP 请求。早期截图供追溯，最终以 evidence/release 为准。仅内部自动演练，无真人意见、实体设备或 Safari 验收。
