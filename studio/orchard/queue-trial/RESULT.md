# 橘子山午市 · 九步经营挑战

[双击离线版](橘子山午市.html) 或访问[本机试玩入口](http://127.0.0.1:47361/studio/orchard/queue-trial/)。只需复制前一个 HTML 文件。默认班车下单后两步可用。左侧的果箱、顾客、补货车和三项数字跟着操作改变。手机上画面在上，按钮在下。

## 第一局就能验证的取舍

开局 2 果、4 币。按 **A 2 W S W 2 W W W**，结束后看账本自动比较前两步。再开一局，改成 **2 A W S W 2 W W W**。两局同样订一小篮和一大筐、同样给松糕和栗栗出餐。先订的小篮在第 3 步开始到货，恰好接上自提。先出餐时小篮要到第 4 步才能用，错过的自提无法追回。下拉框可以自己换任意两步，试算保留其余按键和本局进度。换序后若碰到无人、缺钱、缺货或补货车未归，试算停在第一个无效操作。换序试算按当时窗口的客人出餐，换了时点可能换客人。

| 到货步数 | 九步操作 | 准时单 | 余币 | 余果 | 观察 |
|---|---|---:|---:|---:|---|
| 2 | `a2-s-2---` | 5 | 18 | 0 | [先备货，达标](evidence/final/stock-first.webp) |
| 2 | `2a-s-2---` | 4 | 15 | 1 | [先出餐，缺一单](evidence/final/serve-first.webp) |
| 2 | `1a--a1---` | 5 | 13 | 1 | [单够了，钱还差两币](evidence/final/cash-short.webp) |
| 2 | `a2-a-1---` | 5 | 15 | 0 | [班车，刚好够](evidence/final/fast.webp) |
| 3 | `a2-a-1---` | 4 | 12 | 1 | [慢车，同按键漏单](evidence/final/slow.webp) |
| 1、2、3 | `1a--a1-2-` | 5 | 15 | 0 | 三档都赢。先给一号出餐，给首次自提留一果 |

`1` / `2` 给窗口出餐，`a` 花 3 币订 2 果，`s` 花 5 币订 4 果，`-` 代表按 W 等一步，Z 撤回。也可直接点击或触摸按钮。灰色项可点看原因，不扣步数。每次只运一批，果架上限 6。第 3、6、9 步完成手动操作后，若有余货就自动卖 1 果、收 3 币、记一单。账本按本步结束记余果，车在下步开始送到。第九步准时交够 5 单且至少剩 15 币才赢。

规则参考 [049 的进货与排队取舍](../../../research/neon-lab/questions.json)、[操作草稿](../../../research/neon-lab/actions.json) 中的键 49，以及 [stock-time 模型](../../../research/neon-lab/contrast.mjs) 与 [stock-time/b](../../../research/neon-lab/proposals.json)。本试验把实时经营简化为固定九步，取消倒计时与队满即败，保留进货预付、客人到期、资金门槛。单局固定六位客人和三次自提，暂不支持自由改订单、存档或联机。画面为本目录原创内联 SVG，离线文件不依赖素材包、第三方脚本或网络。

## 改规则和复验

点「改规则」选运输 1、2 或 3 步。「应用并重开」清空本局，「只下载」给新文件选规则并保留本局。顶栏「下载」按当前已应用规则导出。新文件每次从头开市，不携带账本或浏览器数据。浏览器要求允许本地 JavaScript 和下载文件。

从项目根目录运行，Node 无需安装依赖。

```powershell
node studio/orchard/queue-trial/build.mjs
node --test studio/orchard/queue-trial/tests/market.test.mjs
node studio/orchard/queue-trial/tests/recount.mjs
node studio/orchard/queue-trial/tests/play.mjs
```

- `market.mjs` 提供 `makeLunch(delay)` 和 `replay(makeLunch,delay,keys)`。`package.mjs` 的 `makePage(delay,css)` 直接返回完整 HTML 字符串，css 取本目录 `style.css`。无需旧小店或工作台接线。本机开发用的 `index.html` 通过已有服务读取样式和 ES 模块，离线请开中文文件名成品。
- Node 六项通过。[复算记录](evidence/recount.json) 来自独立按窗口时刻表逐步记账，校验每个合法前缀的资金、库存、在途、交付和结局，以及非法操作、撤回后的状态。快车、班车、慢车合法九步路径分别 17,805、2,712、680 条，达标 8,513、783、121 条。合计 21,197 条完整走法，另拒绝 62,594 次非法操作。按键序列有重合结局，不能用这些比例估计玩家胜率。
- 浏览器复验依赖已有 127.0.0.1:47361 和本机 Chrome，可用 CHROME 指向可执行文件。`play.mjs` 不填参数只复跑，附加一个全新的小写英文目录名可另存截图。使用本目录下隔离临时配置，结束清理。见 [Chrome 159 实测记录](evidence/final/report.json)。桌面鼠标与键盘、窄屏模拟触摸合计 5 局 45 步，逐步检查三项数字。实测两次下载后均断网用 file:// 重新打开，文件与对应规则构建逐字节一致，均为 37,462 字节。默认班车 SHA-256 为 `572f37f204fa16dd414efbf17e9ffb45665523ebc9ac946e67818ac8e92aeca1`。未发现页面脚本异常或范围外 HTTP 请求。
- [桌面首屏](evidence/final/counter.webp) · [补货在途](evidence/final/truck.webp) · [390 宽手机](evidence/final/mobile.webp) · [改运输时间](evidence/final/edit.webp) · [320 宽慢车](evidence/final/mini.webp)。非弹窗图为整页截图，320×710 可在首屏完成下单，底部账本、撤回可能需下滑。保留[首轮 320 宽结算](evidence/first/slow.webp)供与[调整后](evidence/final/slow.webp)核对，后者九步和按钮同屏。早期记录只供对照，当前证据以 final 为准。

仅内部合成操作，未做实体手机、其他浏览器或真人易用性验证。未接入旧小店、引擎或注册入口。
