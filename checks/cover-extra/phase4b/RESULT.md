# 第四阶段第二批 · 主图独立候选

2026-12-14，开始时为稳定版 d5dc447，完成时并行工作区 HEAD 为 70fe513。已确认 d5dc447 仍为祖先，两个版本间代理、清单、注册表、本批覆盖基线和校验目录没有差异。仅在本目录与 [phase4b.json](../../../library/covers/phase4b.json) 新增文件，未改变现有代理、清单、注册表、运行服务或历史记录。没有发布、提交或真人验收。

## 结果

[本轮基线](../../../docs/pm/evidence/phase4/coverage.json) 的 91 个缺项中有 **15 条可交总控复核**。上批标为未完成的 60 条中，本轮收录 12 条。另从上批排除项找回 3 条，分别是战地 1942、战地 2 和极限竞速 4。剩下的 76 条继续显示文字。只读核对 [现行索引](http://127.0.0.1:47361/covers/index.json) 返回 200，仍为 3,170 条，新候选与其重叠 0 条。若全部接纳，同一基线下将为 3,185 / 3,261 条。

| 来源 | 数量 | 版本核对 |
| --- | ---: | --- |
| [DICE 作品目录](https://www.dice.se/our-games) | 5 | 战地 1942、越南、战地 2、2142、英雄，各取对应标题及首发年标注的作品图。未使用战地 2 的合集、韩服版或现代战争分支。 |
| [Turn 10 官方年表](https://static.turn10studios.com/) | 4 | 极限竞速 2005 年初代及第 2 至 4 代。目检每张图的游戏名或序号。保留官方原图的透明背景和倾斜构图。 |
| 任天堂英国商品页 | 3 | [地下狂飙 2](https://www.nintendo.com/en-gb/Games/Nintendo-GameCube/Need-For-Speed-Underground-2-268478.html)、[最高通缉](https://www.nintendo.com/en-gb/Games/Nintendo-GameCube/Need-for-Speed-Most-Wanted-268467.html)、[卡本峡谷](https://www.nintendo.com/en-gb/Games/Wii/Need-For-Speed-Carbon-282277.html)，分别为 2004、2005、2006 年产品。使用前两款 GameCube 版和第三款 Wii 版的商品页主图，未混用掌机版或 2012 年同名游戏。注册表平台未列出这两类主机，未修改平台或购买入口。 |
| [PlayStation](https://www.playstation.com/en-us/god-of-war/) | 1 | 页面商品图标签为 God of War II，PS2 初发于 2007 年，排除相邻重制版。 |
| [Steam](https://store.steampowered.com/app/237310/Elsword/) | 1 | 艾尔之光 Windows 版商品主图。Steam 上架年份与韩国首发年份不同。 |
| [Games Workshop](https://www.warhammer-community.com/en-gb/articles/I54Jr4A4/conquer-chaos-with-35000-other-players-in-warhammer-40000-lost-crusade/) | 1 | 战锤 40,000：失落的远征。官方发布介绍直接列出两家移动商店，已目检主图带 Lost Crusade 标题。 |

## 请求与排除

18 条图片直链各发起一次完整 GET，未重试单张图片，无授权信息、无 Cookie、不跟随跳转。仅在内存处理正文，没有保存图片文件。目录中的 [get.json](./get.json) 记录 15 条接纳请求的 HTTP 状态、真实字节数、响应时间、MIME、文件特征识别、正文及条目 SHA-256。全部返回 200，正文共 2,883,779 字节，单项 55,398 至 478,340 字节。响应格式为 PNG 7、WebP 5、JPEG 2、AVIF 1。采用与现有代理相同的 Accept、9.5 秒时限、文件类型与 1 KiB 至 6 MiB 大小区间。CDN 可按请求头协商格式，不能用文件扩展名代替实际响应。

[来源证据](./evidence.json) 对应每条已实际 GET 的来源页、标题、图片字段、年份和版本说明。[缺口记录](./review.json) 包含本轮未收录的 48 个优先条目及 28 个上批缺项。其中 18 个优先缺项留有候选来源页请求记录，另 30 条只完成检索或同系列初筛，未取得可核验的图片来源。旧版使命召唤没有新增，未用主机大作图填充掌机、Java ME、Pocket PC 或停运移动版。

另 3 张 HTTP 200 的图片已排除，原链接、摘要和理由仅供审查。天涯明月刀为新区活动广告，Blood Bowl: Kerrunch! 为纯蓝底图。洛克王国首图声明为 WebP，未通过容器检查。遇到 403 或阻断已停止对应主机。未请求上一批已隔离的 Realm War。

## 在项目根目录复验

- `node --test checks/cover-extra/phase4b/verify.test.mjs` 本轮 4 项全部通过。验证 91 项分组与上批的 60 项对应、历史清单冲突、来源及结构、真实响应记录、系列版本和排除项。
- `node checks/cover-extra/phase4b/get.mjs` 可选联网复测，只请求 15 条正式候选。输出 JSON 到标准输出，不改写本批证据。若有不可用项，退出码 1。禁止以此循环重试慢图。
- 总控审核来源及同年跨平台商品图后决定接入范围。当前固定清单未引用 phase4b，接入后还需经实际代理与浏览器解码核验。内存目检覆盖 4 张极限竞速和 1 张战锤候选，其他 10 张仅验证标题、来源字段、格式和完整 GET。本批不证明商业使用授权或长期可用性。
