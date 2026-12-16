# 战锤与太空探索参考卷

本卷共 110 条。战锤相关作品 100 款，去掉两款独立发行的高清复刻后还有 98 款。太空探索与科幻作品 10 款，首条为《无人深空》。数据只供本地检索和提取创作意图。

## 收录范围

| 范围 | 条数 | 例子 |
| --- | ---: | --- |
| 中古战锤及相关桌游改编 | 27 | 全面战争战锤三部曲、两代末世鼠疫、怒火橄榄球、莫德海姆、战锤任务 |
| 战锤40K及其前传与外传 | 65 | 星际战士、暗潮、战争黎明一至四代、机械神教、荷鲁斯之乱、太空废船、哥特舰队、行商浪人 |
| 西格玛时代 | 7 | 可搜“英雄时代”“战锤AOS”“西格玛纪元”，包括银塔、风暴之地、毁灭之域等 |
| 跨世界观 | 1 | 战锤幸存者只计一次 |
| 太空题材补充 | 10 | 无人深空、星际拓荒、异星探险家、精英：危机四伏、星空、群星等 |

## 来源与取舍

每条的 `url` 可单独回查。74 条链接到 Steam 的具体应用，5 条链接到 GOG。另有 14 条单作百科、14 条[发行作品清单](https://en.wikipedia.org/wiki/List_of_Games_Workshop_video_games)、1 条 [MobyGames 发行记录](https://www.mobygames.com/game/156631/warhammer-age-of-sigmar-realm-war/releases/)、1 条 [Tacticus 官网](https://tacticusgame.com/)和 1 条 [App Store 作品页](https://apps.apple.com/us/app/warhammer-40-000-freeblade/id1043640363)。清单来源逐条按英文名比对，主要用于旧手游与已下架作品。《领域之战》使用 MobyGames 检索摘要中的发行日期和系列清单交叉核对，复查详情页时连接失败。

- 《无人深空》以 [Steam](https://store.steampowered.com/app/275850/) 为条目来源，另查 [Hello Games 平台列表](https://www.nomanssky.com/buy-now/)、[Xbox](https://www.xbox.com/en-US/games/store/no-mans-sky/BQVQTL3PCH05)、[Nintendo](https://www.nintendo.com/us/store/products/no-mans-sky-switch/)、[PlayStation](https://www.playstation.com/en-us/games/no-mans-sky/) 与 [GOG](https://www.gog.com/en/game/no_mans_sky)。
- 最新条目以商店已发行状态核对，包括[机械神教2](https://store.steampowered.com/app/2532480/)、[爆矢枪2](https://store.steampowered.com/app/3115160/)、[战锤幸存者](https://store.steampowered.com/app/3669620/)和[战争黎明4](https://store.steampowered.com/app/2272360/)。
- 年份按作品跨平台首次正式发行处理。移动端先发、抢先体验、旧作重上架会使日期与当前商店不同。例如[角鼠之影](https://www.gog.com/en/game/warhammer_shadow_of_the_horned_rat)保留 1995 年，[黑暗预兆](https://www.gog.com/en/game/warhammer_dark_omen)保留 1998 年。《死亡地带》取厂商[正式上线公告](https://store.steampowered.com/oldnews/?appgroupname=Blood+Bowl%3A+Death+Zone&appids=602490&feed=steam_community_announcements&headlines=0)所对应的 2019 年。
- 不将资料片、通行证、捆绑包、试玩版、同作移植单独计数。《星际战士》精工版和《战争黎明》决定版各有独立应用，标题显式区分。1995 与 2009 年的 Blood Bowl、1993 与 2013 年的 Space Hulk 分别是不同开发版本，应按年份和编号区分。
- 商店及平台仅记录已核实的部分。已停运、已下架的游戏保留历史信息，记录不保证当前可购买、联网或在特定地区可用。冷门作品的中文名含检索译名，画风与玩法为编辑归纳。未收录未能确认发行的作品，不主张穷尽全部地区版本。
- 只有文字、公开资料链接与编号。未取用商业素材，未改动原作或其他工作组文件。

## 本地复现

在项目根目录运行 `node library/volumes/lore/check.mjs`。验证 UTF-8 无 BOM、字段、分组、标签与简介长度、编号、同名同年重复、Steam 编号对应关系和 17 条检索样例。已通过。检索样例仅检查本卷字段能否命中，不代表工作台排序或真人体验验收。网络查证在编辑时完成，离线脚本不请求外部页面。
