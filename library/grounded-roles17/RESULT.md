# 第 17 轮 · 能借到的画面和操作节奏

02 组内测，2026-12-15。只交研究清单，未接入产品，未变更原题、推荐、作品数或任何评级。**本轮新增通过数为零**。本地可打开[候选和反例](http://127.0.0.1:47361/library/grounded-roles17/candidates.json)与[取样记录](http://127.0.0.1:47361/library/grounded-roles17/frames.json)，两个地址均已核对 HTTP 200 和本地文件逐字节一致。

## 先看什么

公开原选里，2 个缺画面、3 个缺操控、9 个只差操控确认的条目都已核对。建议先做两次小预览、两次条件追问，其余 10 项保留空缺。没有代作者回答，也不把这个数字并入开局率。

|原状态|可给作者预览|只能先问|本轮不给建议|
|---|---:|---:|---:|
|缺画面 B|1|0|1|
|缺操控 C|1|1|1|
|仅 C 弱|0|1|8|
|另外检查的仅 B 弱|0|0|2|
|全批去重合计，含全库另查的 11 项|7|6|14|

- [金铲铲之战 · 中国区 App Store](https://apps.apple.com/cn/app/%E9%87%91%E9%93%B2%E9%93%B2%E4%B9%8B%E6%88%98/id1478101301)可单独展示棋盘内框颜色。只能问愿不愿意借光色。未证实雪景、画法或镜头。
- [不炼丹，就会死 · 正式商店](https://store.steampowered.com/app/2408840/?l=schinese)给出了蓄满后数秒内连续操作、随之升阶的条件和结果。可试 `snap.quick`。本地会加快整个非节拍场景，原作只描述短窗口。若用户需要蓄满才变速，就应拒绝当前替代。
- [战争机器 2 · 微软 Xbox 360 手册](https://download.microsoft.com/download/F/9/9/F99AB8F0-5191-4EDD-B312-7A9B9E4784FA/GOW2_MNL_RU.pdf#page=12)图 3–D、3–G 体现移动时点按和按住的差别。[星际战甲 · 官方入门指南](https://www.warframe.com/en/game/quickstart)的 Parkour 段落给出再按跳跃和滑行接跳的动作次序。它们都没有给出加速度或反应快慢。前者可问是否只要高低跳，后者可问是否愿意只试连续方向修正。清单的试验配置不能当作两个来源支持的参数。
- [宝可梦 剑 · 官方版本差异页](https://swordshield.pokemon.com/en-us/gameplay/version-exclusives/)可定位到分版本画面，图片连接故障已隔离，未测出颜色。[三国：谋定天下](https://store.steampowered.com/app/4542640/?l=schinese)有自动处理和一键参与，不能据此判断停手减速或短按频率。
- 8 个弱 C 反例包含[以点数换帮助](https://store.steampowered.com/app/5186410/?l=english)、[数秒内发生的局势变化](https://store.steampowered.com/app/3448650/?l=schinese)、[物理模拟车辆](https://store.steampowered.com/app/5118500/?l=schinese)、[剧情探索](https://store.steampowered.com/app/4427280/?l=schinese)等。另有[冲刺切换方式](https://store.steampowered.com/news/posts/?appids=744900&enddate=1661977497&feed=steam_community_announcements)与[历史体力门槛](https://store.steampowered.com/news/posts/?appids=744900&enddate=1743668789&feed=steam_community_announcements)，仍不足以证明惯性。逐项理由和位置见 JSON。

## 清单用法

`candidates.json` 内 27 条均有作品 ID、标题、库内网址、角色、当时状态、原始出处和定位、观察与不能沿用的部分。ID 仅用于同作核对。项目内表述仅是复核意见，不能替代 `evidence.source`。没有题号分支或以作品名触发的规则。

|字段|允许的用途|
|---|---|
|`trial.mode=preview`|有可指出的光色或明确动作时机。可显示“只试这一步”和代价，仍需选择。|
|`trial.mode=question`|有动作线索，反应特征不唯一。先读 `ask`，不预选。试验值只说明作者若想试，可对比哪种本地响应。|
|`trial=null`|缺图、错层或不足以推断。不生成试验，不替换原有候选。|
|`trial.code`|B 按 `world.finish` 书写，宿主使用 `world` 与 `look`。C 按 `feel.tempo` 书写。均为设计转译，不是原作量测参数。|
|`trial.example`|验证差异所用的本地场景。不得替换作者所选玩法。若实际场景缺这种操作，应隐藏试验或另做同操作对照。|

**全库口径**。读取 3,341 个条目的 B、C 可选项，分别有 297、667 款没有任何 `proof.decision=pass`，其中完全空的为 30、171。只筛当前库内官方介绍快照，AppID、精确产品链接、登记名或别名、语言和 SHA-256 均匹配的有 2,905 款。中英合并按作品去重。宽筛 20 款，8 款已有 C 依据，余下 12 款全部复读，6 项可试、4 项先问、2 项弃权。另从优先复核加入了 2 份外部手册或指南和 9 个商店文字反例。窄筛会漏掉异写和缺缓存的作品，不推断剩余作品没有可用手感。

**位置复核**。21 个文字记录按现有 `library/semantics/source.mjs` 提供的公开快照读入。`digest` 为 `name + LF + summary + LF + description` 的 UTF-8 SHA-256。定位用 `summary + LF + description` 的零起点 JavaScript UTF-16 单位，`slice(at, at+size)` 的 UTF-8 指纹为 `spanSha256`。词组匹配只负责提示复读，不负责建议。手册与指南按原始网址和图号、章节手工核对，脚本仅查定位字段与来源域名。无快照或原链接改变，先撤下相关项复查。

## 色板证据

只采同一商店当前核对过的商品图。三张 JPEG 均为 306×141，左上角为原点，按半开矩形 `x=[49,165), y=[22,82)` 各取 6,960 个像素。避开外框标题和右侧立绘，保留棋盘内元素。第三张是菜单，未参与。只保存原始链接、摘要和统计，没有保存图片。取色复用 `library/photometry/measure.mjs`。

|画廊序号|明度|彩度|对比|冷暖|三色|
|---|---:|---:|---:|---:|---|
|1|0.6693|0.1541|0.4039|−0.0140|`#948cb5 #ceb5d6 #b5ded6`|
|2|0.7555|0.1145|0.4588|−0.0581|`#adb5b5 #ceded6 #ceefd6`|
|4|0.7293|0.1621|0.2784|−0.0911|`#adb5b5 #adcece #addece`|

三张都亮且冷暖接近中性。按明度中位选第 4 张整组三色，试验值为 `alpine.spectrum`。雪峰只代表本地亮色布景。画面有商品排版，保留独立 `store-inset` 身份。当前 `asLighting` 会拒绝此类图，切勿改成 `screens` 或借用 Steam 链接。若无单独试色界面就保留空缺。

另检查项目已有公开截图索引，12 款符合身份和次帧复测条件。Steam 图床首次两次请求均为 curl 35，隔离该主机，22 个后续请求跳过。没有将未请求计为坏图。复测指令仅访问上次有摘要的 3 张 Apple 公开小图，已实测三张 SHA-256 与测量值一致。若链接更新或连接受限应停止，不能替换其他版本。

## 本地操作对照与复验

在 PowerShell 运行以下命令。前三步是本机只读，最后一步可选，使用已安装的 curl、Python 和 Pillow，仅在内存中解码。

```powershell
Set-Location -LiteralPath '.'
node library/grounded-roles17/verify.mjs --all --priority
node --test library/grounded-roles17/review.test.mjs
node library/grounded-roles17/images.mjs --recheck
```

`--priority` 只读上轮已公开原选结果，按缺失角色或唯一弱角色汇总，无需重跑评测。`--all` 复算当前库存。应关注 `hostChanges` 与 `unreviewedSignals`，本轮均为空或零。首轮留档与复测分开，不覆盖历史。

8 项自动测试通过。用生产场景的 `step` 和 `snapshot` 检查普通难度、种子 1、77、9999。最初按固定方向移动的脚本在左右起点相反时失败，已改为根据当局亮台方向输入，同局两种响应按键相同。

- `duel.pulse` 首帧朝目标按一下，第 12 帧灵敏已落地，平顺仍在空中，第 18 帧均到达。只证明本地位移时长有别。
- `jump.sweep` 前五帧向右，跳跃按 1 帧或 14 帧。第 14 帧两种响应的高低跳差均超过 50 个逻辑像素，重置后可复现。长按本身不能推出唯一手感。
- `pulse.pulse` 首拍提前七帧按一次，灵敏漏拍，平顺命中。正拍均中。相同输入时间下，运行时钟 100 帧在跳跃中分别累计 112、100、82 步，在节拍中始终 100 步。快慢配置无法改变曲速。

验证限本机数据、HTTP 回读和场景逻辑，未试玩来源作品，未测浏览器视觉合成、实体手柄、手机延迟或真人反馈，未修改宿主。建议总控把色板试验与操控追问分开，也保留“不借这一步”的出口。
