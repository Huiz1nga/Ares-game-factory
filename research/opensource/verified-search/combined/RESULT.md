# AE · 合并查询与制作单建议

[打开全量离线页](index.html)　[只看本批](index.html?mechanism=本批核验)　[试写工坊报价](index.html?game=workshop&pattern=switch&input=keyboard)　[制作单轻量模块](index.mjs)　[核验摘要](inventory.json)　[自测数据](verification.json)

## 总控接入

浏览器制作单只导入 [index.mjs](index.mjs)。它是无依赖的 ES 模块，不读 DOM、不联网、不加载全量 JSON。15,384 字节，gzip 7,665 字节。调用方传实际生效的配置和明确选择的操作设备。第二个参数与配置里的数值目标 `config.target` 相互独立。

```js
// 在 studio/forge/production-note.mjs 中使用时的相对路径
import {transferFor as controlTips, adviceFor} from '../../research/opensource/verified-search/combined/index.mjs'
const cards = controlTips(p.config, 'touch')
const keyboard = adviceFor(p.config, 'keyboard')
```

- `adviceFor(config, device)` 返回至多两条，每条有 `id,device,title,action,parameter,test,risk,source,origin,license,licenseUrl,limit,sources`。parameter 是本地试验条件，origin 是上游观察。风险与验证方法分别展示。未知引擎、路线或设备返回空数组。
- `transferFor(config, device)` 把试验参数并入 test，兼容现有制作单的 `title/action/test/limit/sources`。同一处只选一种接口，避免重说一遍。若展示许可，可单独链接 licenseUrl。建议把这些卡片放在待验证建议区，不能作为功能已上线的证明。
- 当前按 engine、pattern 和目标设备选择操作，推理翻票额外读取 feel。其他配置不冒充调参依据。覆盖本次公开注册的 25 类、3 种路线。部分动作只需一条建议。15 条入选依据来自 14 仓，其中 5 条来自新批，涉及摇杆、拾取、移动、容量和派工。镜头、跨日保鲜等没有对应当前操作的条目保留在全量查询。
- [search.mjs](search.mjs) 用于需要全量查询的工具，依赖 [catalog.json](catalog.json) 和父目录的查询函数。例 `search({mechanism:'本批核验',device:'touch'})` 只命中摇杆，不会把同仓的拾取判断算成触屏证据。网页单独拷贝 [index.html](index.html) 即可，包含所有条目和三个原有算例。查询筛选与制作单预览独立。URL 中 game、pattern、feel、input 控制预览，engine 仍用于筛选上游开发环境。
- 这里只新增本目录，未改宿主。总控仍需选择设备入口、把建议放入制作单，并复查宿主导出和显示。

## 核验口径

| 阶段 | 仓 | 依据条目 | 固定实现仓 / 条 | 仅线索仓 | 待核许可仓 | 范围另核仓 | 声明未提升仓 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 原基础库 | 449 | 492 | 434 / 475 | 15 | 2 | 20 | 0 |
| 父接口只加载声明 | 457 | 503 | 434 / 475 | 15 | 2 | 20 | 8 |
| 对齐核验表后 | 457 | 503 | 442 / 486 | 15 | 2 | 20 | 0 |

17 仓含线索记录，其中两仓另有实现。按仓主和仓名忽略大小写去重。仓数不代表游戏数量或可执行组件数量。新增 8 仓各有 MIT 许可定位，合计 11 条实现记录。上游环境为 Godot 3 仓、Unity 2 仓、UE4 1 仓、Web 2 仓。原始补丁没有声明用途类型，保留“用途未标明”。设备按单个实现的作用归类，纯规则与设备适配分开。标签、来源和控制台统计可见 [inventory.json](inventory.json)。

[合并器](merge.mjs) 先走已有 `createSearch(patch)`，再以仓、提交、文件路径、类型逐项匹配 [声明](../../play-controls/records.json) 和 [总控已核验清单](../../play-controls/verified.json)。19 项一一对应，8 份许可和 11 份源码，无剩余。保留原 Git blob 标识、SHA-256 和字节长度。两份输入按 LF 换行锁定摘要，缺项、错配、重复或内容变化会直接拒收。父库 492 条按原值保留。本次没有下载或执行上游项目，也没有重新读取上游原文，信任范围止于总控留存的核验清单。许可定位仅用于研究，不覆盖引擎、素材、字体或依赖。

真正待核的许可保持待核。未来临时加载其他文件仍按扩展声明处理，不能靠填了链接就提升证据级别。当前页已含这 8 仓，无需再次加载相同补丁。

## 复现和反例

- [自测](verify.mjs) 对 25 类 × 3 路线 × 3 手感 × 2 设备共 450 组自造配置检查卡片上限、参数、操作文字、许可、来源与兼容字段。键盘换轨只用左右，触屏浮动方向控制仅在四种对应场景出现。603 次卡片输出包含重复引用。未对 450 组逐局通关。
- 实际调用宿主纯函数 `dragAxes`。半径 48 CSS 像素，从静止拖 10 不启动，拖 12 向右。已有右移时退到 10 保持，退到 7 停下。与 [上游摇杆](https://github.com/JuansesDev/priority-one/blob/4ec8a430935bbf8bdd97aac050b26559844416af/scripts/ui/virtual_joystick.gd#L7-L33) 的 120、8 是两套单位条件。按键缓冲由右、右加动作、右加动作、右、松手得到 2、18、2、0 四个状态。
- 实际工坊组件以种子 40、平顺、普通、目标 5、报价路线开新局。只给进货、向右、烘焙、向右、报价等公开按键。两次均为 1 件货、预算 4。报价 7 被拒，货仍在、余额 0。报价 4 则库存归零、得 4 币、交单 1 次。顾客可能更换，所以两次均从原始配置重来。借鉴 [交易检查](https://github.com/seloc0des/godot-vendor-lite/blob/1a1e62238ed735b5dc6d647fab92c2338b803837/addons/vendor_lite/vendor_lite.gd#L96-L117) 的核账思路，报价数值来自本地组件。
- [Edge 直开](direct.png)　[1320 桌面](desktop.png)　[390 窄屏](mobile.png)。Edge 159.0.4402.55 无头模式，直开本地文件和两种真实浏览器 CSS 视口。后两张用同一页面内嵌测试，顶部绿条为通过标志。核对了翻页、空集、许可待核、同仓过滤、来源行号、三组算例和 25 类双设备预览。未见横向溢出或自动资源请求。390 是浏览器窄屏，未测实体手机、真实手指输入、移动端系统浏览器或跨设备时延。

在本目录复验。第三条会重制本目录三张截图，浏览器配置与测试页面在系统临时目录的独立文件夹中创建并清理。

```powershell
node build.mjs --check
node verify.mjs
python -B -X utf8 edge.py
```
