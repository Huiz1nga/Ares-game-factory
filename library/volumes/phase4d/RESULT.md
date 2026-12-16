# 第四阶段 D 批 · 40 款参考作品

[entries.mjs](entries.mjs) 导出 `entries`，与注册表编辑条目同形。40 款作品分为 31 个系列或单作组，覆盖 8 个分区，含 153 个检索别名、120 个画风标签和 160 个玩法标签。名称和简介区分原作、商店版本与玩家俗称，操作反馈写入简介。

- 系列补入《蝙蝠侠》阿卡姆前三作、《波斯王子》时之砂三部曲、《古墓丽影》传奇及地下世界、《乐高哈利波特》两作等。
- 其他参考包括《祖玛》《吞食鱼 2》《超级六边形》《魔药经济学》《帕特里克的箱子》《花》等。每条只计一次游戏本体。年度版、不同平台和追加内容不再单计。
- [covers.json](covers.json) 每项用相同 ID 关联原图直链、Steam 商品页与英文商品名称。全部是商店原始资源链接，保留查询参数，不含图片文件。
- 当前 [live-catalog.mjs](../../live-catalog.mjs) 与 [cover-server.mjs](../../../cover-server.mjs) 已由总控接入本批。新 Node 进程读取到 3,341 款，40 项来源均匹配。无需重复拼接，不调整既有服务。

在项目根目录运行 `node --test checks/cover-extra/phase4d/verify.test.mjs` 和 `node checks/cover-extra/phase4d/roles.mjs`。见[来源、版本和交付复验](../../../checks/cover-extra/phase4d/RESULT.md)。本批新增资料，没有新增引擎能力。
