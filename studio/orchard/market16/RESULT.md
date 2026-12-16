# 橘子山果铺 · 经营部件 16

[双击离线单文件](index.html) · [本机直接开店](http://127.0.0.1:47361/studio/orchard/market16/play.html) · [改成放学路](http://127.0.0.1:47361/studio/orchard/market16/play.html?crowd=school&delay=1&goal=volume)

独立九步经营局，使用上轮原创果园 SVG、窗口和账本布局。在本目录内增加定价、预算拒购、客流与目标配置。未修改上轮或共享入口。默认成品 49,738 字节，SHA-256 为 `515141b490a56144621fc0939bd8806a8db86ea23ea57b1553a63a13ec95f72a`。单独复制 index.html 即可，无需本机服务或联网。

## 两个能当场看见的决定

开局 2 果、4 币。按 **E A 2 W，Q A W 1，W W W**。首轮加价，松糕预算够，出餐收 7 币。第二轮恢复原价，小满愿意买橘子杯。结算打开「只试算，不改本局」，把第 4–6 步改为加价，小满嫌贵，既少一单又少 3 币。随时可点「看客流」查全天每个窗口的到店步数、用果和预算。

- 第 1、4、7 步行动前可预览 Q 原价或 E 加 2 币。默认沿用上一轮。首次有效操作锁三步，超预算者在该步结束离开，点「不买」会花一步报价，但不扣果、不收钱。可接受的客人最晚在截止步出餐。
- 1、2 出餐，A 预付 3 币订 2 果，S 预付 5 币订 4 果，W 等一步，Z 撤回。也可直接点按钮。一次一车，库存最多 6。货在对应步开始送到。第 3、6、9 步操作后自提取 1 果付 3 币，缺货漏单，自提不涨价。灰色无效操作不会扣步。账本余果显示步末数量，另标下步到货。
- 账本可改一轮的价格，或把备货与相邻操作互换。其余窗口按键和轮次价格保持不变，窗口按新时点排队。无法照做的路线停在第一个无效操作，保留原局。

下表用 `-` 记 W，三位数字是三轮加价额。

| 配置 | 价格 | 九步操作 | 准时单 / 余额 / 余果 | 观察 |
|---|---|---|---|---|
| 默认 | 200 | `a2-a-1---` | 5 / 17 / 0 | [达标，账本对照首轮原价仅 15 币](evidence/final/pricing.webp) |
| 默认 | 220 | `a2-a-1---` | 4 / 14 / 1 | [小满拒购](evidence/final/refusal.webp) |
| 默认 | 000 | `a2-s-2---` | 5 / 18 / 0 | [先订货，第三步赶上自提](evidence/final/swap.webp) |
| 默认 | 000 | `2a-s-2---` | 4 / 15 / 1 | [先出餐，第四步才到](evidence/final/late.webp) |
| 放学路、快车、多接单 | 022 | `1s--2a2-2` | 7 / 25 / 0 | [手机改版后通关](evidence/final/school.webp) |
| 游园会、慢车、攒新车 | 222 | `2s--2s--2` | 5 / 24 / 1 | [窄屏通关](evidence/final/rich.webp) |
| 同上 | 022 | `2s--2s--2` | 5 / 22 / 1 | [单量够，资金不够](evidence/final/cheap.webp) |

## 单独接入

共享站点入口直接链接 `/studio/orchard/market16/play.html`，可附下列同名查询参数。服务器现有安全策略限制内联脚本，首轮直接访问目录得到 HTTP 200 但无法启动游戏。现有 index.html 在线会提供「站内开店」链接，转到同目录外部模块。直接双击时内联脚本自行启动，无需点击或加载同目录资源。不要关闭服务器安全策略。单文件另存选择「下载」，或在「改版」里选择「只下载」保留本局。「应用并重开」会丢弃本局进度。下载只写入当前三项规则，每个收件人仍可再改版。

| 字段 | 可选值 | 作用 |
|---|---|---|
| crowd | `fair` 默认、`school` | 游园会 6 位，放学路 8 位，改变到店时段、需求量和预算 |
| delay | 数字 1、2 默认、3 | 预付至可用的步数 |
| goal | `lunch` 默认、`volume`、`capital` | 订单与余额同时达标，分别为 5 单 16 币、6 单 15 币、5 单 24 币 |

```js
import {makeMarketHTML} from './studio/orchard/market16/page.mjs'
import {marketConfig,createMarket,replay} from './studio/orchard/market16/market.mjs'
const config=marketConfig({crowd:'school',delay:1,goal:'volume'})
const html=makeMarketHTML(config)
const game=createMarket(config)
game.act('1',0)
const state=game.snapshot()
const result=replay(config,'1s--2a2-2',[0,2,2])
```

Node 和浏览器都可直接调用。`makeMarketHTML(config)` 返回 UTF-8 HTML 源文本，可写文件或作为下载 Blob。`page.mjs` 另导出 `mountMarket(config)`，仅在独立空页面挂载一次。不要直接挂在共享工作台 DOM。将来若内联到其他单文件生成器，须保留模块函数源码和局部作用域，避免改写 Function.toString 的打包转换。模型支持 `snapshot(预览加价额)`、`act(键,加价额)`、`undo()`、`reset()`。配置省略的字段用默认值，未知值、额外字段、getter、异常原型、重复查询参数拒绝启动。无任意文本、记录、资源 URL、旧局状态输入。

## 证据与边界

[计数和逐组胜负走法](evidence/census.json) · [单测](evidence/unit.txt) · [浏览器逐步记录及三次下载摘要](evidence/final/report.json)

- 6 项 Node 测试通过。独立窗口表按步推进，按相同步数、库存、资金、交付、车辆、仍可能占窗的客人、首轮及当前价格合并等价前缀并累加路径权重。对照公开模型检查 77,845 次状态转移与非法输入。18 种配置均有胜负两类输入。计数按三轮有效价格与九次生效操作，不计无效点击、撤销或试算次数。
- 游园会慢车的 5,920 条合法路径中，多接单的 23 条胜路都从原价开始，攒新车唯一胜路须加价开始。两者仅目标不同，执行过程相同，故不存在覆盖全部配置的一条固定通关输入。慢车攒新车已在开局和改版时明确标为极限局。默认试营业 22,672 条合法路径里 4,186 条达标。这些比值不代表实际玩家胜率。
- Chrome 159 隔离环境跑了 8 局 72 步。键盘、鼠标、模拟触控，1366×850、390×844、320×710。站内改放学路后断网，file:// 打开改慢车，再改回默认。三次下载分别与干净构建逐字节相等，恢复默认的文件与 index.html 一致。未见脚本异常或外部 HTTP 请求。备用链接另测鼠标点击和五种无效查询。只做内部合成演练，暂无真人反馈、实体手机或 Safari 验收。极短屏可能要滚动查看底部通知和撤回。
- [桌面加价预览](evidence/final/preview.webp) · [到货车](evidence/final/truck.webp) · [390 宽客流](evidence/final/school-list.webp) · [390 宽改版](evidence/final/mobile-edit.webp) · [320 宽首屏](evidence/final/mini.webp)。非弹窗截图取整页。第二轮的[拒购仍显示绿色](evidence/second/preview.webp)已修复，最终以 final 目录为准。

在项目根目录使用 Node 24 复验，无第三方包。后两条需要已有服务和本机 Chrome，可设置 CHROME 指向已安装的浏览器。`play.mjs` 默认仅验证，附加新英文小写目录名可另存截图。

```powershell
node studio/orchard/market16/build.mjs
node --test studio/orchard/market16/tests/market.test.mjs
node studio/orchard/market16/tests/census.mjs
node studio/orchard/market16/tests/play.mjs
node studio/orchard/market16/tests/links.mjs
```
