# 第四阶段 C 批 · 新作品及主图验证

2026-12-14 北京时间。交接 [40 条词条](../../../library/volumes/phase4c/entries.mjs) 和 [40 条图片来源](../../../library/volumes/phase4c/covers.json)。本轮基线为 3,261 条，若总控全部接纳且基线不变则为 3,301 条。没有改动注册表、原清单、代理或服务。没有提交、发布、登录、浏览器测试或真人验收。

## 查重与范围

- 本批覆盖解谜 10、角色冒险 6、策略卡牌 6、竞速运动节奏 6、动作过关 4、经营模拟 3、休闲创作 3、多人合作 2。每款均有可定位的独立 Steam 游戏本体。DLC、捆绑包和同款游戏的移植版不单独计数。
- 按 ID、Steam AppID、版本关联编号、中文名、英文名和别名比对注册表、8 个原始分卷的 731 行和 Steam 索引 2,738 行。先去商标符号、统一全半角和大小写、去标点空格，再比较完整检索名。不同词条之间无冲突，9 份原主图清单中也未找到本批 ID、AppID 或对应商品 URL。以上库表有交集，行数不能相加。没有自动判断所有可能的民间异译。
- 手动核对同系列邻近版本。例如已有《三位一体 5》、The Room Three、The Room 4、Moving Out 2、Super Meat Boy 3D。保留原成员，本次只补各自独立的缺项。

## 来源与口径

[来源快照](sources.json) 保存两次真实 Steam 商品批量请求的 URL、HTTP 状态和本批 40 款必要字段。每次初筛请求包含 67 个编号，语言分别为英文、简体中文，市场为美国。产品页另逐款 GET，40 个 HTTP 200，核对游戏类型、页面 AppID、英文标题、页面日期和商品主图字段。开发商、发行商及官方平台的补充链接位于各条 `additional`，用于核对首发年和其他设备。补充链接经网页资料核查，未计入 40 个产品页请求。

`en` 保留商店产品名并去商标符号，图表中的 `title` 保留英文原名。中文标题和别名用于检索，包含玩家译称、繁简写法和序号，未统一声称为官方译名。Steam 没有独立中文标题时，如 TUNIC 与 Thumper，中文括注参考商店中文介绍。画风、玩法、上手反馈均为编辑概括。平台以 Steam 支持的桌面系统为底，按可核实信息补充其他平台，未穷举移植。商店字段只列本轮逐项复核的 Steam，不承诺特定地区可购买。

年份按作品正式发行年，Steam 日期单独保留。抢先体验作品如[药剂工艺](https://store.steampowered.com/app/1210320/)与[筑梦颂](https://www.toukana.com/dorfromantik/presskit)按正式版年份处理。以下六条早于 Steam 商品页日期。

| 作品 | 词条年 | Steam 页年份 | 补充依据 |
| --- | ---: | ---: | --- |
| 三位一体 2 | 2011 | 2013 | [Frozenbyte 发行资料](https://press.frozenbyte.com/sheet.php?p=trine_2)与[产品目录](https://www.frozenbyte.com/)将第二作按 2011 年归档，商店和主图对应 Complete Story。初代同理，以 Enchanted Edition 对应 2009 年首作。 |
| 未上锁的房间 | 2012 | 2014 | [Fireproof 工作室沿革](https://www.fireproofgames.com/about)与[电脑版说明](https://www.fireproofgames.com/games/the-room)。 |
| 未上锁的房间 2 | 2013 | 2016 | [Apple 商店历史版本](https://apps.apple.com/il/app/the-room-two/id667362389)含 2013 年 12 月的 1.0.0 和 1.0.1，另见[开发商产品页](https://www.fireproofgames.com/games/the-room-two)。 |
| 菲斯 | 2012 | 2013 | [Xbox Arcade 首发公告](https://news.xbox.com/en-us/2012/04/13/arcade-fez/)。 |
| 王国保卫战：复仇 | 2018 | 2020 | [Ironhide 移动版发售公告](https://www.ironhidegames.com/News/Details/147)。 |
| 风之旅人 | 2012 | 2020 | [thatgamecompany 的 PSN 发售说明](https://thatgamecompany.com/journey-comes-to-psn-today/)。 |

## 原始图片证据

[images.json](images.json) 保留预选 46 张中本批 40 张的实测结果，起止时间是该次完整预选请求的 UTC 时间。39 张来自对应商品页的 `og:image`，尺寸 616 × 353。仅[祖玛的复仇](https://store.steampowered.com/app/3620/)使用同页商品横幅 460 × 215。没有替换为系列图、同人转载、生成图或加工图。依据官方商品页和原始 CDN 链接确认出处，未逐张视觉验收或审计发行商内部美术制作过程。

40 次图片 GET 均返回 200，MIME 为 image/jpeg，完整解码为 JPEG。总计 3,504,847 字节，单图 25,023 至 346,788 字节，最慢一次响应正文耗时 8,799 毫秒，接近代理的 9,500 毫秒时限。完整正文仅在内存中处理。每项 `hash` 为清单中对应对象按 url、source、title 顺序序列化的 SHA-256，`sha256` 为图片响应正文 SHA-256。URL 与正文摘要均无重复。后续 CDN 可变更，不能以快照保证未来可用性。

## 根目录复验与待办

```powershell
node --test checks/cover-extra/phase4c/verify.test.mjs
node --check checks/cover-extra/phase4c/verify-images.mjs
```

本地实测通过 5 项离线测试及脚本语法检查。测试核对数据结构、查重、来源与版本、图片证据和原图清单冲突。离线只比对快照与文件，无法从散列恢复图片。必要时可运行 `node checks/cover-extra/phase4c/verify-images.mjs` 重新在线 GET 与逐图完整解码。此可选审计命令使用 Node、Python 及 Pillow，只向标准输出写 JSON，无安装和落图步骤。收到鉴权、限流等阻断会停止。产品和离线测试没有新增第三方依赖。

总控需先合入 `entries`，再将同目录 `covers.json` 接入封面服务现有的限定清单，并复验检索、图片回退和三参考选择。现有服务只读取指定文件，独立分卷不会直接出现在页面。未添加可制作能力或授权声明，未将参考图写入可玩作品。
