# 回头客 · 两天一间果铺

[离线双击 index.html](index.html) · [本机试玩](http://127.0.0.1:47361/studio/orchard/two-shifts18/play.html) · [晚间预订](evidence/final/desk-one-9.webp) · [手机早班](evidence/final/mini-dawn.webp)

单人两天，各 9 步，中间给熟客报一次价。可在开第二天前改一次，确认后按预订开门。按 2～5 分钟短局设计，思考不限时，未做真人计时。独立文件 48,002 字节，SHA-256 为 `1e8b7ae3115f18aa3e37de85f228f7140dff0b199ed28bcbc93c2056d9b1b12c`。只复制这一份即可，浏览器须启用 JavaScript。

## 两条按法，互换胜负

第一天都用 **A 2 W S W 1 W 2 W**。松糕付 5 币、小满付 3 币，两位都实际买过。收摊时交 6 单、留 18 币，获得次日快车。

- **夜间 Q 报 3 币，N 继续**。小满订到二号窗，明早同学带来小单。第二天用 **2 S 1 A 2 W W W W**，交 6 单、留 16 币，达标。若换成 E 报 5 币，原样操作只交 4 单，余 17 币。第 6、9 步自提都缺果。[本局与对照](evidence/final/desk-small-9.webp) · [逐步账本](evidence/final/desk-replay.webp)
- **夜间 E 报 5 币，N 继续**。小满不订，候补松糕带游客来。第二天用 **2 S 1 S 2 W W W W**，交 6 单、留 21 币，达标。若换成 Q 报 3 币，原样操作也交 6 单，余 14 币，差 1 币。[手机结算](evidence/final/phone-big-9.webp) · [逐步账本](evidence/final/phone-replay.webp)

两条次日路线只在第 4 步换篮子。每条路线内部，报价对照固定全部九个操作、调价和车速。第 1 步同点二号窗，小满耗 1 果付 3 币，松糕耗 2 果付 5 币。第 5 步同点二号窗，放学路的豆沙耗 1 果付 3 币，游园会的栗栗耗 3 果付 8 币。小篮能省下 2 币，大筐能多供 2 果。收市可点「原预订再试第二天」只换第 4 步，再看两种报价哪边占优。

## 操作与承接规则

- 1、2 给窗口出餐，A 预付 3 币订 2 果，S 预付 5 币订 4 果，W 等一步，Z 撤回。一次只运一车，最多 6 果。第 3、6、9 步末有余货会用 1 果换 3 币及一笔准时交付。灰色无效操作不耗步。
- 营业时三步一轮，Q 原价，E 每单加 2 币。超预算客人当步离开。次日前三步固定原价，预订不收订金，仍需亲手出餐。晚间两键单独给小满报小杯价。先选 Q 或 E，可按 C 换成另一个报价一次，N 开门。每项都有点击或轻触按钮。[第一次报价](evidence/final/desk-provisional.webp) · [改一次](evidence/final/desk-review.webp)
- 两天的现金、果子和订单独立，每天从 2 果、4 币开始。第一天满 5 单且留 16 币，第二天进货只等 1 步。差一项也能继续，等 2 步。将首日开头 A、2 对调即得 5 单、15 币。[320 宽班车例](evidence/final/mini-one-9.webp)中次日按 **2 S W A 2 1 A W 2**，松糕带队能 [交 6 单留 20 币](evidence/final/mini-big-9.webp)。
- 只有一个早班团队名额。小满预算 3 币，订到则使用上轮 8 位客人的放学路客流。报 5 币时她弃订，松糕按自己原有的 5 币鲜榨汁订单补位，使用 6 位客人的游园会客流。未带队者可能稍后单独来。无论第一天是否成交，两位都来过，晚间注明各自经历。未把单次报价描述成对真实顾客的预测。
- 第二天统一要交够 6 单、留 15 币。换价试算用另一套客流重新执行相同输入，按窗口而非客人姓名重放。无法执行时在首个无效输入停止，不补等待或虚报胜负。两日账本保留原价、改价、两天的出餐和自提。只在当前页面内存中保存，刷新重开，无联机或跨设备存档。

## 交付复核

- 复用 [market16 经营引擎](../market16/market.mjs)、[原创 SVG](../market16/scene.mjs) 及 [decision17 样式](../decision17/theme.mjs)。本轮 [shifts.mjs](shifts.mjs) 负责日界线、订单承接及反向复算。[page.mjs](page.mjs) 的 `makeShiftsHTML()` 返回完整 HTML，`mountShifts()` 在独立页面启动。站点有内联脚本限制，主站直接链接 `/studio/orchard/two-shifts18/play.html`。未改现有入口或旧文件。
- [7 项自动检查](evidence/unit.txt)与[路径计数、正反逐步流水及受阻例](evidence/recount.json)。遍历两种客流都能执行的第二天九步有效输入，含第 4、7 步价格选择。快车 26,609 条，分别有 3,390 条仅小满达标、2,226 条仅松糕达标、2,725 条双赢、18,268 条都未达标。班车 6,131 条，对应 644、157、131、5,199 条。单侧无法执行的前缀另计。例如果园快车，夜报 3 币后按 `2 S W W 2 1 A W 2`，若改报 5 币，第 6 步点一号窗差 1 果。路径比例不代表真人胜率。
- [最终浏览器记录](evidence/final/report.json)覆盖 Chrome 159 隔离环境的 1366×850 键鼠、390×844 和 320×710 模拟触控。合计 8 个营业日、72 步，逐步对照原引擎库存、现金与订单。单独拷贝成品，断网用 file:// 打开测试，离线阶段零 HTTP 请求，页面无脚本异常。非弹窗截图取整页。首轮截图仅留过程证据，以 final 为准。仅内部自动演练，无真人意见、实体手机和其他浏览器验收。

从项目根目录运行以下命令。浏览器测试使用已有 127.0.0.1:47361 和本机 Chrome，无需开服务。`play.mjs` 无参数只验证，加新英文小写目录名可另存截图。

```powershell
node studio/orchard/two-shifts18/build.mjs
node --test studio/orchard/two-shifts18/tests/shifts.test.mjs
node studio/orchard/two-shifts18/tests/recount.mjs
node studio/orchard/two-shifts18/tests/play.mjs
```
