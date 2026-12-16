# D 批 · 本地复验交接

2026-12-14 北京时间。范围仅为 [phase4d 分卷](../../../library/volumes/phase4d/) 和本目录。未改服务、原注册表、旧分卷和创作室。检查期间总控接入了 C、D 两批，以下为新 Node 进程直接载入当前源码的检查。未重启既有服务，未做浏览器或真人验收。

## 根目录复验

```powershell
node --test checks/cover-extra/phase4d/verify.test.mjs
node checks/cover-extra/phase4d/roles.mjs
```

Node 24.16.0 实测 6 项离线测试通过。第一条校验结构、版本、来源、查重与图片证据。末项以进程内请求读取 `serveCover('/covers/index.json', …)`，40 个 ID 均能返回相应来源页，未发起图片请求。第二条用当前目录、编译器与交付核验入口执行内部合成演练。它只输出 JSON，重建文件留在内存。

**查重基线**为原始注册表 3,261 条、上一批 40 条、8 个原始分卷 731 行及 Steam 索引 2,738 行。按 ID、Steam 编号和关联版本、中英文全名和别名比对。名称统一全半角、大小写，去商标、空格与标点。无跨作品命中，另核对了 9 份旧图片清单和 C 批清单。各基表有重叠，当前目录共 3,341 条。手录民间异译存在漏检可能。

## 来源和准确性

[两次官方商品查询](requests.json) 均为 Steam GetItems 的美国区请求，各查 81 个初筛编号，语言为英文、简体中文。Node 直连超时后使用系统已配置的网络代理，两个请求均成功。另查 51 个商品页，[筛选记录](selection.json) 留下 11 条排除项。其中《镜之边缘》初代虽返回 HTTP 200，但页面标题为 Site Error，图为通用分享图，未采用。收录的《镜之边缘：催化剂》独立核对，未把关闭的线上功能写入玩法。其余 10 条是本批未选的备选。

[来源快照](sources.json) 与 [主图清单](../../../library/volumes/phase4d/covers.json) 共享作品 ID。40 条入选页 GET 均为 HTML 200，商品页编号、英文标题、原图字段和 Steam 游戏类型一致。38 条带额外官方来源，补证年份、版本或设备。平台以桌面商品数据为底，限已核实范围，未穷举所有移植或承诺地区可购。商店只列逐项复核的 Steam。中文名和别名包括自然译名、常用简称和搜索写法，不都来自官方本地化。中英文商品名原文另存于来源快照。

**年份有三种口径。** 词条按作品首发年，商品页的日期记入 `dateShown`，Steam 接口上架时间记入 `steamReleaseUnix`，另保留接口中可得的原始发行时间。以下 8 款的首发年早于商品页标示年份。

| 作品 | 首发 / 商品页 | 官方依据 |
| --- | --- | --- |
| 蝙蝠侠：阿卡姆疯人院、阿卡姆之城 | 2009 / 2010、2011 / 2012 | [DC 初作](https://www.dc.com/games/batman-arkham-asylum-2009)和[二代发售公告](https://www.dc.com/blog/2011/03/11/batman-arkham-city-tm-launches-in-stores-beginning-october-18)。两条 Steam 链接和原图对应各自年度版。 |
| 乐高哈利波特：第 5–7 年 | 2011 / 2012 | [TT Games](https://www.ttgames.com/games/lego-harry-potter-years-5-7)，未使用后来合并前四年的合集。 |
| 乐高都市：卧底风云 | 2013 / 2017 | [任天堂 Wii U 原作](https://www.nintendo.com/en-gb/Games/Wii-U-games/LEGO-CITY-Undercover-653779.html)，排除掌机前传。 |
| 雷曼：起源 | 2011 / 2012 | [PlayStation 2011 年商店公告](https://blog.playstation.com/archive/2011/11/23/heads-up-game-store-update-23rd-november-2011)与[育碧 PC 版本](https://www.ubisoft.com/en-us/games/rayman-origins)。 |
| 祖玛 | 2003 / 2006 | [EA 的 PopCap 游戏目录](https://www.ea.com/de-de/ea-studios/popcap/games)标记初代年份。Steam 和图源为 Zuma Deluxe，不另计豪华版，不同于 C 批的《祖玛的复仇》。 |
| 花 | 2009 / 2019 | [开发商 PSN 首发公告](https://thatgamecompany.com/flower-available-today/)。 |
| 弗洛伦斯 | 2018 / 2020 | [发行商目录](https://www.new.annapurnainteractive.com/en/games/florence)。 |

另 8 款商品页直接标示早于 Steam 接口上架的原始日期，分别是乐高加勒比海盗、镜之边缘催化剂、植物大战僵尸和睦小镇保卫战、[时之砂三部曲](https://zh-cn.ubisoft.com/news_detail.html?id=4165)、[古墓丽影传奇](https://www.tombraider.com/products/games/tomb-raider-legend)、[脑航员](https://www.doublefine.com/games/psychonauts)。乐高蝙蝠侠 3 的 TT 目录日期晚于首发，本批按照 [2014 年 PlayStation 发售记录](https://blog.playstation.com/?p=144129)与 Steam 一致的年份处理。

## 原图与真实请求

[图片验证快照](images.json) 从 46 张候选图的同一次预检中保留入选的 40 张。起止时间是整批 UTC 时间。34 张为商品页 `og:image` 的 616 × 353 主图，另 6 张为 460 × 215 商品横幅，分别来自乐高蝙蝠侠初代、时之砂三部曲、祖玛与吞食鱼 2。所有链接都有相同商品编号的 Steam CDN 路径。40 张均为 GET 200、image/jpeg、内存中完整 JPEG 解码，总计 3,164,811 字节，单张 27,525 至 230,869 字节。响应正文 SHA-256 无重复，`hash` 校验清单对象，`sha256` 校验图片字节。未生成、改图、保存图片或逐张目检。核实的是发行商商店原图来源，未审计其内部制作方法或取得再发行许可。

若要重新联网审计，可运行 `node --use-env-proxy checks/cover-extra/phase4d/verify-images.mjs`，需 Python 与 Pillow，本机为 Pillow 12.2.0。脚本复用原代理的 Accept、9.5 秒和 1 KiB 至 6 MiB 限制，只输出请求结果，不更新清单。CDN 内容和时延可能变化。静态分卷和离线测试无第三方依赖。

## 三参考实测

[角色清单与证据](roles.json) 包含参考 ID、规则文件摘要、初版与改版参数、设计单及 HTML 的 SHA-256 和胜局终态。全称搜索 40 项均进入前 12 个结果。按第六轮复审口径，玩法候选 **29** 款，画风 **4** 款，手感 **9** 款，其中至少有一种候选的共 **34** 款。玩法包括方格 21、航线 3、组牌 6，《王权的陨落》可选方格和组牌两种。其余 6 款仅可记录设计意图，分别为乐高蝙蝠侠初代与三代、吞食鱼 2、萌萌小人大乱斗、弗洛伦斯、帕特里克的箱子。

| 玩法 → 画风 → 手感 | 选择结果 | 目标从 5 改 3 后的 HTML 摘要前十二位 |
| --- | --- | --- |
| 古墓丽影传奇 → 音乐冲浪 → 极速奔跑者 | 方格、霓虹、明快，三项均必须 | 6ebbcb040709 → 0a28df493bfd |
| 赛道狂飙国家永恒 → 花 → 镜之边缘催化剂 | 航线、薄荷、明快，三项均必须 | 9645326145d1 → 34235995fcbf |
| 魔药经济学 → 阿卡姆之城 → 原库蔚蓝 | 组牌和霓虹必须，排除失手马上再试，重选次数为零 | 0e0e1200cf82 → 23288171b29c |

每份设计单经 JSON 序列化后再次调用 `prepareEdition`，6 份均返回 ready，规则回放胜局得分与目标一致，重建 HTML 与首次输出逐字节一致。未将合成演练计入真人数据，未做浏览器下载和离线打开测试。

**反例仍保留。** 魔药经济学组建卡组、王权的陨落提取黑白墨线、祖玛快速决策同时设为必须，组牌编译器明确拒绝后两项。单项计数不代表任意组合可交付。总控可用这组负例复查筛选提示，继续用上表正例验收页面接线。
