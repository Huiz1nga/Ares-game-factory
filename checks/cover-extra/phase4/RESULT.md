# 第四阶段第一批 · 游戏百科官方主图候选

2026-12-14，独立资料核查。候选在 `library/covers/phase4.json`。未修改已启用的清单、封面代理或已有校验。没有上传、发布、提交或真人测试。

## 交付与边界

以 `docs/pm/evidence/coverage.json` 为基线。112 条缺图中，**21 条候选**具备可复核的标题、官方页面、产品图直链和响应头。另有 **31 条已排除，60 条未完成核验**。这 91 条在候选文件中留空。

| 类别 | 候选 | 说明 |
| --- | ---: | --- |
| 战锤 | 9 | Steam 5 款，任天堂 DS 版《小队指挥官》，Katsu 的《战锤：末日巨轮》，Pixel Toys 的 Freeblade 与 Realm War |
| 使命召唤 | 1 | PlayStation Store 独立发行的 Jackal Assault VR Experience |
| 战地 | 1 | Xbox 360 版本 Battlefield 2: Modern Combat |
| 主机历史游戏 | 8 | 初代战神及升天、神秘海域 1 至 3 和黄金深渊、PS3 版最后生还者、光环 4 |
| 其他 | 2 | 初代黑暗之魂、2001 年寂静岭 2 |

本机 [现有索引](http://127.0.0.1:47361/covers/index.json) 只读请求 HTTP 200，仍为 3,149 条，候选重叠 0 条。若总控复核并接纳全部 21 条，按本轮基线计算将有 3,170 / 3,261 条映射，战锤 78 / 100，使命召唤 30 / 60。没有改变当前映射数。

## 复验

在项目根目录运行以下命令。

- `node --test checks/cover-extra/phase4/verify.test.mjs` 执行离线校验，本轮 4 项全过。检查 112 条完整分组、注册表身份和重复项、来源与图像 URL、响应头、摘要和版本排除。
- `node checks/cover-extra/phase4/probe.mjs` 执行可选联网复测。只对本批固定域名直链发送 HEAD，不跟随跳转，不写文件。只要有一项不通过，退出码即为 1。遇到 403 或 429 停止相关主机后续检查。

[来源记录](./evidence.json) 按 ID 记录已实际 GET 的官方来源页标题、版本证据、主图字段及首次 HEAD。商品页与产品方作品展示页都要求能单独定位对应游戏。5 项 Steam 数据同时核过官方商店的商品编号。[Node 请求明细](./probe.json) 使用代理相同的 Accept、9.5 秒时限和手动重定向，保留每项状态、媒体类型、长度、耗时以及候选条目 JSON 的 SHA-256。初次 20 / 21 通过，Freeblade 首次超时，单次复测 6,352 毫秒通过。各项通过时声明的长度为 50,397 至 1,875,055 字节，均在代理允许范围。部分服务器按请求头返回 AVIF 或 WebP，两个请求的类型和长度可能不同。

[未接入明细](./excluded.json) 记录候选页面、实际失败信息、排除理由及尚未完成核验的 ID。示例包括 [任天堂 DS 商品页](https://www.nintendo.com/en-gb/Games/Nintendo-DS/Call-of-Duty-World-at-War-270242.html) 提供 Wii 主图、[动视国服发行公告](https://blog.activision.com/call-of-duty/archives/call-of-duty-online-launches-in-china) 的原图请求失败、两个旧版手游的图片响应类型不合要求。Steam 的 Enhanced Edition、Iron Edition和核实不到同版的产品均未替代原版。没有更改游戏商店或 steamId 数据。

## 待总控

- 核阅 [候选清单](../../../library/covers/phase4.json)，优先抽看 [Freeblade 与 Realm War 的工作室展示](https://pixeltoys.com/about-us/)、[Kill Team 同作 PC 版](https://store.steampowered.com/app/275610/Warhammer_40000_Kill_Team/)、[魔符 2016 年经典版](https://store.steampowered.com/app/358460/Talisman_The_Horus_Heresy_Classic/)、[胡狼突击 VR](https://store.playstation.com/en-us/product/UP0002-CUSA06832_00-CALLOFDUTYJACKAL) 和 [科乐美 2001 年版](https://www.konami.com/games/jp/ja/products/silenthill2/)。科乐美原图由 www 域名 302 到 img 域名，清单采用官网给出的最终直链。
- 仅在审核通过后由总控决定是否把 phase4 纳入代理读取的固定清单，并复测真实 GET、解码、列表和详情。Freeblade 有超时记录，建议接入前复测。未授权放宽代理类型限制。
- 本批只读页面文字和图片响应头，没有读取或保留图片正文。候选满足已测的头部条件，尚未经过实际代理取图、视觉审核和商业使用授权核实。
