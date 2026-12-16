# 四个入口共用的作品名检索

2026-12-15。只新增离线纯函数，不改百科、工作台、玩法证据与存档。两个运行文件 [index.mjs](index.mjs) 与 [han.mjs](han.mjs) 合计约 9 KB。没有网络、存储或第三方依赖。

## 原因与效果

核对公开百科及工作台各 3,341 条，身份与原别名逐项一致。Dead Cells 两边的别名都为空。百科另有繁简、数字、拼音及近似匹配，工作台挑选主要规范标点、空格与大小写，口述用独立的最长名称匹配。因此只改一个页面会漏掉另几个入口。

增加 132 款的 136 个规范检索键，其中 124 款直接从中英并列标题提取完整中文部分，例如“土豆兄弟(Brotato)”。只在英文尾部与本条英文全名一致、两边编号一致时提取。另有 8 款采用下表别名。原先 791 款标题和别名中完全没有汉字，本次补上其中 7 款。其余 784 款未补，不能据此声称全库都有中文名。

## 来源与边界

只按现有条目编号和完整英文名同时匹配。搜索词均不改变展示名、地区、平台、版本或授权。繁简字符对复用本库 [words.mjs](../words.mjs) 的 787 个映射，另补「奮」转「奋」。未携带大型拼音表。

| 现有作品 | 新检索词 | 依据 |
| --- | --- | --- |
| Dead Cells | 死亡细胞、重生细胞 | [Playdigious 发行方说明](https://playdigious.helpshift.com/hc/zh-hant/7-dead-cells/faq/101-is-dead-cells-available-in-simplified-chinese/)和[哔哩哔哩国服活动](https://game.bilibili.com/deadcells/activity-soulcells/)。后者是中国大陆手游称呼，仅用于找到库里的作品，不表示电脑与手机版本相同。 |
| Phoenix Wright: Ace Attorney Trilogy | 逆转裁判123成步堂精选集、逆转裁判123 | [任天堂单品页](https://ec.nintendo.com/HK/zh/titles/70010000015845) |
| Apollo Justice: Ace Attorney Trilogy | 逆转裁判456 | [Steam 两套三部曲对照](https://store.steampowered.com/sub/1045545/?l=schinese)。不使用单独的系列名绑定某一套。 |
| Granblue Fantasy: Relink | 碧蓝幻想：Relink | [世嘉商店](https://store.segataiwan.com.tw/zh-TW/products/cs2023111002)。保留 Relink，避免指向《碧蓝幻想》本篇。 |
| NINJA GAIDEN 4 | 忍者龙剑传4 | [Team NINJA 官网](https://teamninja-studio.com/ng4/sch/) |
| Batman: Arkham Knight | 蝙蝠侠：阿卡姆骑士、蝙蝠侠：阿卡汉骑士 | [PlayStation 香港](https://store.playstation.com/zh-hans-hk/concept/200472)及[台湾商店](https://store.playstation.com/zh-hant-tw/product/UP1018-CUSA00133_00-ASIA000000000000) |
| Lies of P | 匹诺曹的谎言 | [游戏官网](https://www.liesofp.com/zh-hans/base-game)及[Epic 商店](https://store.epicgames.com/p/lies-of-p-91f2d8?lang=zh-CN) |
| GUILTY GEAR -STRIVE- | 罪恶装备：Strive、罪恶装备：奋战 | [Unreal Engine 开发者访谈](https://www.unrealengine.com/developer-interviews/how-guilty-gear--strive--hits-an-ultra-combo-with-groundbreaking-visuals-and-gameplay?lang=zh-CN)及[TapTap 游戏页](https://www.taptap.cn/app/741799) |

## 推荐接入点

- 固定分工 filterChoices 与自由三选 unassigned 在 studio/forge/picker.mjs 共用 titleTerms(row) 和 titleKey(query) 做标题相关度。直接传原始检索词，另保留现有操作、画面词汇查询与筛选，勿用标题规范替换动作判断。
- 口述 studio/forge/language.mjs 中，在别名低优先级池用 titleAliases(row)，保留原标题优先、同名要求补充和书名号精确识别。可用 foldHan(text) 逐字转换，不改变位置。未加书名号时，长名优先，若 hasVersionTail(s.slice(at+key.length)) 为真则跳过短名。未知续作不得落回本篇。不要对整段口述调用 titleKey。
- 百科 library/explore.mjs 的 titles 改用 [g.title,g.en,...titleAliases(g)] 后沿用原 clean，建议先 foldHan 再 clean，保留百科拼音及已有筛选。此模块不增加口述自动拼音绑定。
- titleAliases 返回原别名与可计算的表记变体。titleTerms 另纳入中英文正名，返回去重键。单独的 X 不转换为 10。检索过程仍可能有同系列的前缀、近似命中，调用方仅对唯一精确名称自动定位。

## 验证

平台根目录运行 `node --test library/title-aliases/index.test.mjs`。5 项测试覆盖两库名称一致、繁简与数字、续作防串、旧编号复用保护和全目录精确键冲突。与原挑选入口相比，没有新增原本不同的两个作品共用精确键。复核只涉及数据和纯函数，四处实际界面接入由总控验收。
