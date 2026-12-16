# 第 17 轮 · 谁来送末夜这封信

07 开源机制组，2026-12-15。仅限造场内部演练。

[本机手动排班](http://127.0.0.1:47361/research/opensource/roster17/lab.html) · [同局对照](http://127.0.0.1:47361/research/opensource/roster17/lab.html?case=compare) · [离线单文件](./offline.html) · [复算数据](./verification.json)

**制作建议**　把“答应某人”落实到下一晚的具体岗位，出发前显示谁会受影响、能否达标。保留末夜必达和总趟数两个约束。这样同一个休息按钮有时救急，有时会断送整局。

先看“等一夜”，再看“趁夜出发”。前者第三夜停运才能保住末夜的 5 点，后者前两晚只送到一次，第三夜再停运就凑不齐三趟。两组都可以点“接手 B”，再撤一步改第三夜。换回“手动排班”会保留进度，点“重开”恢复默认规则。

## 本地原创实验

三人四夜，夜间门槛依次为 4、5、4、5 点。至少送达 3 次且末夜达标。每晚两名不同的人分担领航和掌灯，或全队停运。没有随机补偿。

| 队员 | 领航 | 掌灯 |
|---|---:|---:|
| a 青岚 | 3 | 2 |
| b 小满 | 2 | 3 |
| c 阿禾 | 2 | 2 |

- 余力初始与上限均为 3 格。出发就扣，领航 2 格、掌灯 1 格，最低为 0。出发前余 1 格仍可上岗，该岗位能力少 1 点。零格只能休息。
- 不出勤回 2 格。连续上岗至少两晚后的首个休息夜只回 1 格，换岗不能消除连班。休息后连班清零。对照开关 `flat` 只将恢复量改成固定 2 格，上限不变。
- 第一夜结束后，阿禾询问第二夜能否领航。若答应，阿禾领航时合力 +1，派别人领航时 −1，阿禾掌灯仍算失约。停运按失约记录，合力 0。若不承诺，修正为 0。只结算一次，保留反馈。原项目的士气、移动点和分钟均未照搬到本局。
- [model.mjs](./model.mjs) 的 `take(state,key,{flat})` 管一步，`replay(actions,{flat})` 从同一起点重算。按钮和对照都走该接口。回信只占一个输入，不消耗夜数。非法动作保留原状态并返回原因。页面不访问存储，不改工作台配方。

每行只变一个动作或一条规则。两字母顺序为领航、掌灯。yes 和 no 为第一夜的回信。A 均过关，B 均未过关。四个数字为每夜合力。

| 对照 | A 的操作序列 | B 只改 | A 合力 | B 合力 | 差异原因 |
|---|---|---|---|---|---|
| 首夜换位 | ab yes cb ac ab | 首夜 ba | 6 6 4 5 | 4 5 4 4 | 两边前三夜均送达。第三夜后小满余力分别为 2 格和 1 格 |
| 兑现承诺 | ba yes ca bc ab | 回信 no | 4 5 3 5 | 4 4 3 5 | 阿禾领航，承诺补足第 5 点 |
| 失约 | bc no ac bc ab | 回信 yes | 4 5 3 5 | 4 4 3 5 | 阿禾只掌灯，失约扣 1 点 |
| 等一夜 | ab yes cb wait ac | 第三夜 ab | 6 6 0 5 | 6 6 5 4 | 两边各送三趟，只有 A 末夜送到 |
| 恢复变慢 | ab yes ac bc ab，固定回 2 格 | 连班后回 1 格 | 6 3 4 5 | 6 3 4 4 | 第三夜青岚恢复量影响末夜领航 |
| 趁夜出发 | ab yes ac cb ab | 第三夜 wait | 6 3 5 5 | 6 3 0 5 | 两边末夜都到，B 少一趟 |

### 反证与适用条件

用另一个逐人账本，按过去两晚是否出勤推算恢复，独立核对每夜能否执行、每人结余、合力、送达次数和最终结果。每套规则枚举 7⁴ × 2 = 4,802 条完整输入，拒绝含非法派工的整条序列。以下均为合成枚举，未按真人行为加权。

| 受控变化 | 对照范围 | 实测结果 |
|---|---|---|
| 只换回信 | 1,033 种合法四夜排班，逐组核对每人余力不变 | 仅答应过关 13，仅不承诺过关 15，都过 92，都未过 913。仅第二夜能出现合力修正 |
| 只改第三夜 | 1,156 对。锁定其余三夜与回信，第三夜出车能送达，停运和出车两条路径均合法 | 仅停运过关 17，仅出车过关 156，都过 9，都未过 974。同一次停运可配多个出车方案，按输入对计 |
| 只改恢复规则 | 两套各有完全相同的 2,066 条合法输入 | 固定恢复有 280 条过关，连班后减速有 212 条过关。68 条仅固定恢复可过，反向 0 条，另 1,998 条胜负相同 |
| 两个目标分别检查 | 默认连班规则 | 121 条已送三趟但末夜失败，218 条末夜送达但总趟数不足 |

可用于人员调度、带岗位的经营和有下一步履约的叙事。若只算总趟数，提前完成三趟后末夜关卡失去作用。本次把连班后的恢复量由 2 格调到 1 格，减少了可通关输入，没有增加新的通关路线。作者验收时应分别保留一条停运更好和一条出车更好的路线，回信也保留相反后果。固定输入失败不证明改版无解。这些数字不代表用户偏好或难度接受度。

## 第一手依据与范围

[候选清单](./candidates.json) · [可选补丁](./records.json) · [项目一的证据](./proof-t.json) · [项目二的证据](./proof-f.json)

1. [IamSebastianDev/tackle-tactics 固定提交](https://github.com/IamSebastianDev/tackle-tactics/commit/7fe7790683808da7f181cecc6ba04705d886ab7d)，提交署名 IamSebastianDev。[MIT 许可](https://github.com/IamSebastianDev/tackle-tactics/blob/7fe7790683808da7f181cecc6ba04705d886ab7d/LICENSE#L1-L12) 署名 Sebastian Heinz，[发行包另有条款](https://github.com/IamSebastianDev/tackle-tactics/blob/7fe7790683808da7f181cecc6ba04705d886ab7d/LICENSE#L25-L30)，美术、歌曲和字体不在本次使用范围。
   - [默认消耗](https://github.com/IamSebastianDev/tackle-tactics/blob/7fe7790683808da7f181cecc6ba04705d886ab7d/src/config.ts#L808-L824) 和 [比赛结算](https://github.com/IamSebastianDev/tackle-tactics/blob/7fe7790683808da7f181cecc6ba04705d886ab7d/src/engine/match.ts#L586-L596) 使用格、轮次与体力点。29 岁及以下、默认 30 轮时，每格耗 0.32，每轮耗 0.4，突进另耗 3。还有[年龄修正](https://github.com/IamSebastianDev/tackle-tactics/blob/7fe7790683808da7f181cecc6ba04705d886ab7d/src/engine/match.ts#L504-L506)和赛长因子 30 / max(6, 轮数)。[移动档位](https://github.com/IamSebastianDev/tackle-tactics/blob/7fe7790683808da7f181cecc6ba04705d886ab7d/src/engine/rules.ts#L11-L18) 使用严格小于，取体力 24、25、49、50 时分别少 2、1、1、0 移动点，最终值受其他属性和下限影响。实验仅借用低余力跨阈值的效果。
   - [story.ts 50–51](https://github.com/IamSebastianDev/tackle-tactics/blob/7fe7790683808da7f181cecc6ba04705d886ab7d/src/meta/story.ts#L50-L51)、[57](https://github.com/IamSebastianDev/tackle-tactics/blob/7fe7790683808da7f181cecc6ba04705d886ab7d/src/meta/story.ts#L57)、[91–94](https://github.com/IamSebastianDev/tackle-tactics/blob/7fe7790683808da7f181cecc6ba04705d886ab7d/src/meta/story.ts#L91-L94)、[490](https://github.com/IamSebastianDev/tackle-tactics/blob/7fe7790683808da7f181cecc6ba04705d886ab7d/src/meta/story.ts#L490)、[493–505](https://github.com/IamSebastianDev/tackle-tactics/blob/7fe7790683808da7f181cecc6ba04705d886ab7d/src/meta/story.ts#L493-L505) 和 [843–864](https://github.com/IamSebastianDev/tackle-tactics/blob/7fe7790683808da7f181cecc6ba04705d886ab7d/src/meta/story.ts#L843-L864) 共同给出候选、答复和履约关系。替补计数至少 3、没有未结承诺等只是入选条件。拒绝当下 −3，答应后按同一人的 ID 查首发，兑现 +4 或失约 −10，随后清除承诺。只算该项，士气从 60 分别到 57、64、50，限制在 10 至 100。实验将首发改成具体岗位，承诺只影响第二夜。
2. [FabianZettl/calciom 固定提交](https://github.com/FabianZettl/calciom/commit/50eb66bae5bc535a60db76f71fda207a5f0b0a14)，提交页列 FabianZettl 与 claude。[MIT 许可](https://github.com/FabianZettl/calciom/blob/50eb66bae5bc535a60db76f71fda207a5f0b0a14/LICENSE#L1-L12) 署名 Fabian Zettl。[归属说明](https://github.com/FabianZettl/calciom/blob/50eb66bae5bc535a60db76f71fda207a5f0b0a14/CREDITS.md#L5-L12) 和 [第三方资料](https://github.com/FabianZettl/calciom/blob/50eb66bae5bc535a60db76f71fda207a5f0b0a14/CREDITS.md#L13-L17) 区分规则、字体、音效和数据，[外部程序](https://github.com/FabianZettl/calciom/blob/50eb66bae5bc535a60db76f71fda207a5f0b0a14/README.md#L97)未核授权，不纳入复用。
   - [出场结算](https://github.com/FabianZettl/calciom/blob/50eb66bae5bc535a60db76f71fda207a5f0b0a14/src/world.rs#L1829-L1835)按分钟 / 90 增加等效场次，耗费 16 × 分钟 / 90 点体能，该路径下限 20。45 分钟对应 0.5 场与 8 点未截断消耗。[日更新](https://github.com/FabianZettl/calciom/blob/50eb66bae5bc535a60db76f71fda207a5f0b0a14/src/world.rs#L1907-L1911)、[恢复路径](https://github.com/FabianZettl/calciom/blob/50eb66bae5bc535a60db76f71fda207a5f0b0a14/src/world.rs#L1943-L1948)、[基础关系](https://github.com/FabianZettl/calciom/blob/50eb66bae5bc535a60db76f71fda207a5f0b0a14/src/world.rs#L64-L67)与[可调配置](https://github.com/FabianZettl/calciom/blob/50eb66bae5bc535a60db76f71fda207a5f0b0a14/assets/regeln/belastung.toml#L13-L18)把累计负荷和当前体能分开。启用相关规则、满足恢复条件且未触上限时，先把负荷乘 0.93，日恢复为 5 × max(0.5, 1 − 0.25 × max(0, 衰减后负荷 − 2.6))。日初负荷 0、4、6 时分别恢复 5、3.6、2.5 点。实验改成按连续出勤次数计算，不推断体能的现实意义。

[Unity Behavior 1.0.3 的 Conditional Branch](https://docs.unity.cn/Packages/com.unity.behavior%401.0/manual/conditional-node.html) 可根据多个条件改变下一步。对应本页需同时看是否承诺、是否到期、实际领航者是谁。[UE 4.27 的 Cooldown](https://dev.epicgames.com/documentation/en-us/unreal-engine/behavior-tree-node-reference-decorators?application_version=4.27) 按秒限制分支执行。本页按结算夜数推进，停留在界面不会解除承诺或恢复体力。两份文档仅供比对，不计仓库或可用实现，未运行引擎。

### 数量、去重与缺口

- 读取既有 `verified-search/complete/catalog.json` 与 `transfer-controls`、`decision-inputs15`、`causal-replay16` 三个公开补丁。按小写 owner/repo 加入前检查重复，再用已有查询接口在内存预览。仓库 475 → 477，条目 510 → 513，外部补丁仓 10 → 12，原目录 fixed 字段仍为 450。未改正式索引，不代表新增两个可运行模板。未推断不同仓是否有共同代码祖先。
- 本轮两条固定提交，10 份文本共 26 处行定位，含 5 个实现文件、1 份规则、2 份许可、1 份归属和 1 份说明。其余五个筛查对象见清单，含两项网络隔离、一项许可未确认和两个用途不符的项目。X 公开检索未核到能连回作者仓库的原帖，采信 0 条。
- 首轮 GitHub 公开页面核到提交署名、固定版本、许可和行范围。未保留源码、媒体或上游下载脚本。证据中的 displaySha256 对页面展示行以 LF 连接后计算。blob 和字节数按 LF、CRLF 与末行换行的四种组合试算，仅保留唯一匹配网页公开短前缀的候选，不能视作独立下载的原始文件完整哈希验证。
- 二次联网比对在第一仓 src/config.ts 与第二仓提交页分别连续两次 fetch failed，已隔离，未判全量复核通过。匿名 API 搜索及另两个候选读取失败亦已停止。保留 [recheck.mjs](./recheck.mjs) 作为取证方法，离线复验不发外网请求。摘要和链接检查能检测落盘数据变化，无法单独证明远端正文。

## 复验与交接

在 PowerShell 运行下列命令。前两项离线检查生成物一致性与独立复算。末项使用已安装的 Edge 和已有本机服务，省略 `--service` 只测单文件内容。无需安装依赖或重启服务。

```powershell
Set-Location -LiteralPath './research/opensource/roster17'
node build.mjs --check
node verify.mjs
python -B -X utf8 edge.py --service
```

- 实测 Node 24.16，Edge 159.0.4402.55 无头桌面。服务页两份文件 HTTP 200，文本与磁盘一致。[直达对照](./service.png) 为 1050 宽截图。[服务 1030](./web.png)、[服务 320](./web-small.png)、[单文件 1110](./desktop.png)、[701](./middle.png)、[390](./mobile.png)、[320](./small.png) 为脚本核对。单文件通过本地 iframe 的 srcdoc 载入，检查无子资源请求，服务版只取 lab.js。检查六组双向接手、撤步、零余力禁用、履约与失约、重开及页面无横向溢出。
- 显示宽度为 CSS 像素。测试采用合成点击，未接触真人、手机硬件或触摸手势，未运行上游软件，未核音效或帧率。没有接入生产、提交或发布。
