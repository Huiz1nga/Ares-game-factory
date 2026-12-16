# 逐条来源与复核索引 · Z

公开仓主账号 + 仓名忽略大小写，排除旧主仓和已知别名。固定版本文本逐项核对，未执行上游。AI 只计 README 自述，非独立模型鉴定。 账号为上游命名空间。各项“所见”只涉及列出的文件。“对照”为建议输入，并未运行第三方工程。代码许可逐项给出文本链接，素材、字体、示例、引擎、商标各自独立。未下载或引入第三方媒体，不推定可商用。

## X 线索

公开 oEmbed 返回 200，文内 t.co 首跳为 301，未取视频与图片。此处两帖指向下方已有项目，无额外加数。

- [2026-09-27 · lag](https://x.com/SouranyPhomhome/status/2104273690796179513) · [首跳](https://t.co/RYoXCzxFZp) → [落点](https://souranyp-stack.github.io/koi-pond-garden/)。作者自述单页作品。短链到作品页，README 同址，署名与 LICENSE 一致。
- [2026-09-24 · reverse](https://x.com/0x0SojalSec/status/2103232621669220827) · [首跳](https://t.co/KCksY4INys) → [落点](https://github.com/StarKnightt/summer-cycle)。分享。短链直达源码，发帖人与仓主关系未证实，所称具体模型不采用。

## 机制目录

- 教学　[places](#places) · [selection](#selection) · [review](#review) · [connect](#connect) · [notes](#notes) · [pair](#pair) · [window](#window) · [helper](#helper) · [mastery](#mastery)
- 经营　[queue](#queue) · [closing](#closing) · [register](#register)
- 隐藏信息　[neighbors](#neighbors) · [budget](#budget) · [residue](#residue) · [recall](#recall) · [peek](#peek) · [ballot](#ballot) · [reserve](#reserve)
- 叙事　[empty](#empty) · [reason](#reason) · [profile](#profile) · [join](#join) · [favor](#favor)
- 单指　[tether](#tether) · [orbit](#orbit) · [flap](#flap) · [debounce](#debounce) · [overlap](#overlap) · [glide](#glide) · [steady](#steady) · [retry](#retry) · [shift](#shift) · [lag](#lag) · [reverse](#reverse)

<a id="places"></a>
### thomaspark/flexboxfroggy · places

Web / 游戏 / 教学　[MIT](https://github.com/thomaspark/flexboxfroggy/blob/9a6feab850a56cbe9ad90f3afcc95e88335bbec8/LICENSE)　[9a6feab850a5](https://github.com/thomaspark/flexboxfroggy/tree/9a6feab850a56cbe9ad90f3afcc95e88335bbec8)

- `js/game.js`　[L82-87](https://github.com/thomaspark/flexboxfroggy/blob/9a6feab850a56cbe9ad90f3afcc95e88335bbec8/js/game.js#L82-L87) · [L384-438](https://github.com/thomaspark/flexboxfroggy/blob/9a6feab850a56cbe9ad90f3afcc95e88335bbec8/js/game.js#L384-L438)
- `README.md`　[L78-80](https://github.com/thomaspark/flexboxfroggy/blob/9a6feab850a56cbe9ad90f3afcc95e88335bbec8/README.md#L78-L80)

**所见**　输入防抖 500 毫秒。每个目标的屏幕位置取整向下，逐一核对位置和颜色。全对只解锁继续键。

**对照**　同一落点用两套不同输入，再平移跨过 1 像素边界，比较继续键。

**边界**　坐标当键会覆盖重叠对象。迁移到格子游戏应按格与数量验收。README 图片另列 CC BY 3.0。

<a id="selection"></a>
### flukeout/css-diner · selection

Web / 游戏 / 教学　[MPL-2.0](https://github.com/flukeout/css-diner/blob/566aaa01314caddc7a9034d793250cf2b8f12a4e/LICENSE)　[566aaa01314c](https://github.com/flukeout/css-diner/tree/566aaa01314caddc7a9034d793250cf2b8f12a4e)

- `js/restaurant.js`　[L402-439](https://github.com/flukeout/css-diner/blob/566aaa01314caddc7a9034d793250cf2b8f12a4e/js/restaurant.js#L402-L439)

**所见**　空集合摇动编辑器，非空且与目标同数量才继续检查集合。错选对象摇动，成功才推进。

**对照**　空选、少一项、选错同数量、正解四次分别看反馈归属。

**边界**　数量相同只是必要条件。不可只用命中个数判赢。

<a id="queue"></a>
### magwo/elevatorsaga · queue

Web / 游戏 / 经营　[MIT](https://github.com/magwo/elevatorsaga/blob/e0c55bf8cf59243c32dc371b2cc7b2e3ec1664af/LICENSE.txt)　[e0c55bf8cf59](https://github.com/magwo/elevatorsaga/tree/e0c55bf8cf59243c32dc371b2cc7b2e3ec1664af)

- `challenges.js`　[L2-25](https://github.com/magwo/elevatorsaga/blob/e0c55bf8cf59243c32dc371b2cc7b2e3ec1664af/challenges.js#L2-L25) · [L44-50](https://github.com/magwo/elevatorsaga/blob/e0c55bf8cf59243c32dc371b2cc7b2e3ec1664af/challenges.js#L44-L50)

**所见**　同样要送满指定人数，可以设总时限、单人最大等待或移动次数。任一达到边界即裁定，恰好满额且恰在限额上允许过关。

**对照**　两套调度送到相同人数，让最长等待只差一帧，比较是否提前终止。

**边界**　三条为不同挑战的判定函数。最大等待不能用平均等待代替。

<a id="neighbors"></a>
### ncase/crowds · neighbors

Web / 交互教学 / 隐藏信息　[CC0-1.0](https://github.com/ncase/crowds/blob/9c475822142b6457767c94481b3ad66766e94bf1/LICENSE)　[9c475822142b](https://github.com/ncase/crowds/tree/9c475822142b6457767c94481b3ad66766e94bf1)

- `js/sim/Peep.js`　[L44-65](https://github.com/ncase/crowds/blob/9c475822142b6457767c94481b3ad66766e94bf1/js/sim/Peep.js#L44-L65)
- `README.md`　[L8-23](https://github.com/ncase/crowds/blob/9c475822142b6457767c94481b3ad66766e94bf1/README.md#L8-L23) · [L78-80](https://github.com/ncase/crowds/blob/9c475822142b6457767c94481b3ad66766e94bf1/README.md#L78-L80)

**所见**　简单传播要求至少一名已激活邻居。比例模式要求度数大于零，激活比例至少为门槛减 0.0001。

**对照**　把 2 个活跃邻居的总邻居数从 3 改 4，门槛 0.6。

**边界**　此文件只核对单节点判据。下文的同步波、隐藏门槛和邀请次数均为新设计。部分第三方音效为 CC BY，不能套用根目录 CC0。

<a id="review"></a>
### ncase/remember · review

Web / 交互教学 / 教学　[CC0-1.0](https://github.com/ncase/remember/blob/c42502c36f7abf658cf7b33fc10af76287b3bb81/LICENSE)　[c42502c36f7a](https://github.com/ncase/remember/tree/c42502c36f7abf658cf7b33fc10af76287b3bb81)

- `sims/leitner/leitner.js`　[L61](https://github.com/ncase/remember/blob/c42502c36f7abf658cf7b33fc10af76287b3bb81/sims/leitner/leitner.js#L61) · [L107-112](https://github.com/ncase/remember/blob/c42502c36f7abf658cf7b33fc10af76287b3bb81/sims/leitner/leitner.js#L107-L112) · [L210-223](https://github.com/ncase/remember/blob/c42502c36f7abf658cf7b33fc10af76287b3bb81/sims/leitner/leitner.js#L210-L223)
- `README.md`　[L14-28](https://github.com/ncase/remember/blob/c42502c36f7abf658cf7b33fc10af76287b3bb81/README.md#L14-L28) · [L38](https://github.com/ncase/remember/blob/c42502c36f7abf658cf7b33fc10af76287b3bb81/README.md#L38)

**所见**　模拟默认错误率 0.05，首盒全部晋级，其他盒的复习通过人数取总量乘成功率再四舍五入，通过进下一盒，失败记入首盒，再清当前盒。

**对照**　非首盒 9 张和 20 张分别代入，观察回流 0 和 1 张。

**边界**　模型按批量取整，不能从单张模拟推断真实人的遗忘概率。音效中包含 CC BY、CC BY-NC，另有 CC BY 图标。

<a id="empty"></a>
### Monogatari/Monogatari · empty

Web / 叙事引擎 / 叙事　[MIT](https://github.com/Monogatari/Monogatari/blob/34fd56cd92e45ae7c661197d74f1f8657b4013eb/LICENSE)　[34fd56cd92e4](https://github.com/Monogatari/Monogatari/tree/34fd56cd92e45ae7c661197d74f1f8657b4013eb)

- `src/actions/Choice.ts`　[L67-90](https://github.com/Monogatari/Monogatari/blob/34fd56cd92e45ae7c661197d74f1f8657b4013eb/src/actions/Choice.ts#L67-L90) · [L327-371](https://github.com/Monogatari/Monogatari/blob/34fd56cd92e45ae7c661197d74f1f8657b4013eb/src/actions/Choice.ts#L327-L371)

**所见**　条件异步求值，失败项过滤。全空时继续剧情。正常点击仅接受可用项，选择时清理原计时器。

**对照**　关掉所有前置标记，检查后文是否能继续。恢复一个后点击，等待原时限过期。

**边界**　只适于允许跳过的分支。关键决策须配置明确退路。

<a id="budget"></a>
### Shades2008/logic-detective · budget

Web / 游戏 / 隐藏信息　[MIT](https://github.com/Shades2008/logic-detective/blob/e375cb7f9771e8311c1e68212da4993eca1add62/LICENSE)　[e375cb7f9771](https://github.com/Shades2008/logic-detective/tree/e375cb7f9771e8311c1e68212da4993eca1add62)

- `lib/scoring.js`　[L11-20](https://github.com/Shades2008/logic-detective/blob/e375cb7f9771e8311c1e68212da4993eca1add62/lib/scoring.js#L11-L20) · [L30-43](https://github.com/Shades2008/logic-detective/blob/e375cb7f9771e8311c1e68212da4993eca1add62/lib/scoring.js#L30-L43)

**所见**　已解案件从 1000 分起，每张线索扣 75，错指扣 200，开牌张数不超标准加 150，下限零。未解计零。

**对照**　标准 3 张时无错指开 3 与 4 张，比较 925 与 700 分。

**边界**　不加跨局连胜。解题必要信息不可只靠扣分提示替代。

<a id="residue"></a>
### skyflyt/riddlebox · residue

Web / 游戏 / 隐藏信息　[MIT](https://github.com/skyflyt/riddlebox/blob/d7d365f5395f24683bc0fa0603230717156dfdfb/LICENSE)　[d7d365f5395f](https://github.com/skyflyt/riddlebox/tree/d7d365f5395f24683bc0fa0603230717156dfdfb)

- `scripts/riddles/bulbs.js`　[L6-12](https://github.com/skyflyt/riddlebox/blob/d7d365f5395f24683bc0fa0603230717156dfdfb/scripts/riddles/bulbs.js#L6-L12) · [L154-158](https://github.com/skyflyt/riddlebox/blob/d7d365f5395f24683bc0fa0603230717156dfdfb/scripts/riddles/bulbs.js#L154-L158) · [L168-172](https://github.com/skyflyt/riddlebox/blob/d7d365f5395f24683bc0fa0603230717156dfdfb/scripts/riddles/bulbs.js#L168-L172) · [L253-261](https://github.com/skyflyt/riddlebox/blob/d7d365f5395f24683bc0fa0603230717156dfdfb/scripts/riddles/bulbs.js#L253-L261)

**所见**　操作期加热每秒 1 单位，热量上限 10，关闭后每秒降 0.25。查看期另分段，灯灭时 0.8 起为温暖，达到 4 为热。

**对照**　熄灯后切到观察，比较热量 0.79 和 0.80 的反馈。

**边界**　抽象量。读数还受是否发光影响，不可当作现实温度。

<a id="reason"></a>
### IFLoom/ifloom · reason

Web / 叙事引擎 / 叙事　[MIT](https://github.com/IFLoom/ifloom/blob/01b445c1b3ad405f82613eea6f5e1fbedfb9ff1a/LICENSE)　[01b445c1b3ad](https://github.com/IFLoom/ifloom/tree/01b445c1b3ad405f82613eea6f5e1fbedfb9ff1a)

- `packages/engine/src/availability.ts`　[L14-23](https://github.com/IFLoom/ifloom/blob/01b445c1b3ad405f82613eea6f5e1fbedfb9ff1a/packages/engine/src/availability.ts#L14-L23) · [L50-64](https://github.com/IFLoom/ifloom/blob/01b445c1b3ad405f82613eea6f5e1fbedfb9ff1a/packages/engine/src/availability.ts#L50-L64)

**所见**　非豁免命令先查功能限制，再取插件的首个拒绝文案，之后才查命令自身，不支持则走兜底。

**对照**　让两条限制同时触发，逐项解除，检查禁用说明和执行反馈是否相同。

**边界**　此处核的是原因函数，未覆盖每个插件的用户界面。

<a id="tether"></a>
### fabianxvogt/orbit-thief · tether

Web / 游戏 / 单指　[MIT](https://github.com/fabianxvogt/orbit-thief/blob/f648fc08d5b1c714d74118544abf9d9f0ae1f082/LICENSE)　[f648fc08d5b1](https://github.com/fabianxvogt/orbit-thief/tree/f648fc08d5b1c714d74118544abf9d9f0ae1f082)

- `lib/orbit.ts`　[L1-3](https://github.com/fabianxvogt/orbit-thief/blob/f648fc08d5b1c714d74118544abf9d9f0ae1f082/lib/orbit.ts#L1-L3) · [L44-78](https://github.com/fabianxvogt/orbit-thief/blob/f648fc08d5b1c714d74118544abf9d9f0ae1f082/lib/orbit.ts#L44-L78)
- `README.md`　[L46-50](https://github.com/fabianxvogt/orbit-thief/blob/f648fc08d5b1c714d74118544abf9d9f0ae1f082/README.md#L46-L50)

**所见**　固定步长 1/60。牵引时半径每秒收 7 个逻辑单位，最小 118。速度沿切线，用 72000 除新半径开方再乘 1.05，另加释放增量。

**对照**　从半径 120 保持牵引 30 步，检查半径下限。再比较松开分支。

**边界**　只核单步函数。脚本内位置沿原径向缩放，不能从切向速度推出实际转过角度。README 明确的是原创源码。

<a id="orbit"></a>
### Md-Manam-Khan/Orbit-Hopper · orbit

Web / 游戏 / 单指　[MIT](https://github.com/Md-Manam-Khan/Orbit-Hopper/blob/64a9e437ed90b923c2e82fc771162b90126e329e/LICENSE)　[64a9e437ed90](https://github.com/Md-Manam-Khan/Orbit-Hopper/tree/64a9e437ed90b923c2e82fc771162b90126e329e)　README 自述 AI 辅助

- `js/update.js`　[L6-9](https://github.com/Md-Manam-Khan/Orbit-Hopper/blob/64a9e437ed90b923c2e82fc771162b90126e329e/js/update.js#L6-L9)
- `js/input.js`　[L3-5](https://github.com/Md-Manam-Khan/Orbit-Hopper/blob/64a9e437ed90b923c2e82fc771162b90126e329e/js/input.js#L3-L5)
- `README.md`　[L9-15](https://github.com/Md-Manam-Khan/Orbit-Hopper/blob/64a9e437ed90b923c2e82fc771162b90126e329e/README.md#L9-L15) · [L75-77](https://github.com/Md-Manam-Khan/Orbit-Hopper/blob/64a9e437ed90b923c2e82fc771162b90126e329e/README.md#L75-L77)

**所见**　在绕行状态，角位移等于方向 × (260 + 4 × min(分数,40)) ÷ 半径 × 时间步。空格和上箭头都触发点按。

**对照**　固定半径和方向，比较 39、40、41 分的线速系数 416、420、420。

**边界**　半径改变也会改变角速度。作者自述 AI 协助编写及制作封面，封面不取用。README 保留未被许可文件覆盖的权利。

<a id="flap"></a>
### pewplay/umbrella-cat · flap

Web / 游戏 / 单指　[MIT](https://github.com/pewplay/umbrella-cat/blob/b7770a4038571e8aa6eb0bf60cff64f2e6b7a6b9/LICENSE)　[b7770a403857](https://github.com/pewplay/umbrella-cat/tree/b7770a4038571e8aa6eb0bf60cff64f2e6b7a6b9)

- `game.js`　[L14](https://github.com/pewplay/umbrella-cat/blob/b7770a4038571e8aa6eb0bf60cff64f2e6b7a6b9/game.js#L14) · [L59-65](https://github.com/pewplay/umbrella-cat/blob/b7770a4038571e8aa6eb0bf60cff64f2e6b7a6b9/game.js#L59-L65) · [L82-94](https://github.com/pewplay/umbrella-cat/blob/b7770a4038571e8aa6eb0bf60cff64f2e6b7a6b9/game.js#L82-L94)

**所见**　动作将竖速直接设为每秒 −470 逻辑单位。运行时重力每秒平方 1500，下落速度上限每秒 700。横速从 170 随分数每分加 3，至 40 分封顶。

**对照**　同一模拟步触发两次动作，检查竖速不会翻倍，再对照 40 与 41 分。

**边界**　仅验证运动参数，不沿用角色、障碍和界面。

<a id="recall"></a>
### artfuldev/recall-cycle · recall

Web / 游戏 / 隐藏信息　[MIT](https://github.com/artfuldev/recall-cycle/blob/65731b53bd084b0dfd97eecdf55aa6b01c858170/LICENSE)　[65731b53bd08](https://github.com/artfuldev/recall-cycle/tree/65731b53bd084b0dfd97eecdf55aa6b01c858170)

- `src/model.ts`　[L11-20](https://github.com/artfuldev/recall-cycle/blob/65731b53bd084b0dfd97eecdf55aa6b01c858170/src/model.ts#L11-L20) · [L24-38](https://github.com/artfuldev/recall-cycle/blob/65731b53bd084b0dfd97eecdf55aa6b01c858170/src/model.ts#L24-L38) · [L48](https://github.com/artfuldev/recall-cycle/blob/65731b53bd084b0dfd97eecdf55aa6b01c858170/src/model.ts#L48)

**所见**　从 25 个编号中随机取 9 个互异位置，选择达到 9 个时分出正确、错选和漏选。全中才赢。

**对照**　固定 9 个位置，只替换一个，验 8 个正确、1 个错选、1 个遗漏。

**边界**　仅核选择流和判定。移植时需先保证点击去重。

<a id="profile"></a>
### Scarpion2/Adimensional · profile

Godot / 游戏 / 叙事　[MIT](https://github.com/Scarpion2/Adimensional/blob/8e9e02895df69e81a6bd39f2e828d13109d100fb/LICENSE)　[8e9e02895df6](https://github.com/Scarpion2/Adimensional/tree/8e9e02895df69e81a6bd39f2e828d13109d100fb)

- `scripts/beta_run_state.gd`　[L35-50](https://github.com/Scarpion2/Adimensional/blob/8e9e02895df69e81a6bd39f2e828d13109d100fb/scripts/beta_run_state.gd#L35-L50)
- `scripts/final_interaction.gd`　[L76-84](https://github.com/Scarpion2/Adimensional/blob/8e9e02895df69e81a6bd39f2e828d13109d100fb/scripts/final_interaction.gd#L76-L84) · [L116-135](https://github.com/Scarpion2/Adimensional/blob/8e9e02895df69e81a6bd39f2e828d13109d100fb/scripts/final_interaction.gd#L116-L135)
- `ASSET_LICENSE.md`　[L3-9](https://github.com/Scarpion2/Adimensional/blob/8e9e02895df69e81a6bd39f2e828d13109d100fb/ASSET_LICENSE.md#L3-L9)

**所见**　取三种行为中的唯一最高分作为人物倾向。最高并列或为零则混合。终章开场对白读取倾向。就绪且无对话占用时累计满 15 秒提醒，30 秒仍未插入则推进。

**对照**　分别给三项 2、2、1 和 2、3、1，检查终章对白。

**边界**　分流的是对白，未证明有四种结局。MIT 仅适用源码与脚本，图像音频等另归权利人。

<a id="join"></a>
### lunarcloud/not-a-halloween-game · join

Godot + Ink / 游戏 / 叙事　[MIT](https://github.com/lunarcloud/not-a-halloween-game/blob/df2b164df4328ea6d33868997e21e8b08fbbffc8/LICENSE)　[df2b164df432](https://github.com/lunarcloud/not-a-halloween-game/tree/df2b164df4328ea6d33868997e21e8b08fbbffc8)

- `ink/main.ink`　[L25-40](https://github.com/lunarcloud/not-a-halloween-game/blob/df2b164df4328ea6d33868997e21e8b08fbbffc8/ink/main.ink#L25-L40) · [L45-63](https://github.com/lunarcloud/not-a-halloween-game/blob/df2b164df4328ea6d33868997e21e8b08fbbffc8/ink/main.ink#L45-L63)
- `README.md`　[L10-18](https://github.com/lunarcloud/not-a-halloween-game/blob/df2b164df4328ea6d33868997e21e8b08fbbffc8/README.md#L10-L18)

**所见**　地图两处事件设为一次性选择。每次完成后核对两处访问状态，缺任一处回地图，两个都完成才进入下一节。

**对照**　先左后右、先右后左、只走左三组比较。

**边界**　适合独立前置，不能表达必须按顺序的因果。只核 Ink 段落。作者明确要求复用素材前先询问，雾效与摇杆也有各自许可。

<a id="connect"></a>
### kodzukye/scrap-signal · connect

Godot / 游戏 / 教学　[MIT](https://github.com/kodzukye/scrap-signal/blob/a4e4f038d9d1ce6d3980dfbf55f6c49e72817aa9/LICENSE)　[a4e4f038d9d1](https://github.com/kodzukye/scrap-signal/tree/a4e4f038d9d1ce6d3980dfbf55f6c49e72817aa9)

- `ui/minigame/repair_minigame.gd`　[L6-22](https://github.com/kodzukye/scrap-signal/blob/a4e4f038d9d1ce6d3980dfbf55f6c49e72817aa9/ui/minigame/repair_minigame.gd#L6-L22) · [L46-59](https://github.com/kodzukye/scrap-signal/blob/a4e4f038d9d1ce6d3980dfbf55f6c49e72817aa9/ui/minigame/repair_minigame.gd#L46-L59) · [L104-132](https://github.com/kodzukye/scrap-signal/blob/a4e4f038d9d1ce6d3980dfbf55f6c49e72817aa9/ui/minigame/repair_minigame.gd#L104-L132) · [L147-151](https://github.com/kodzukye/scrap-signal/blob/a4e4f038d9d1ce6d3980dfbf55f6c49e72817aa9/ui/minigame/repair_minigame.gd#L147-L151)
- `levels/repair_zone.gd`　[L9-22](https://github.com/kodzukye/scrap-signal/blob/a4e4f038d9d1ce6d3980dfbf55f6c49e72817aa9/levels/repair_zone.gd#L9-L22)

**所见**　接线有两色或三色。右侧开局打乱，重拖会先擦原线，只能落在同色空端。全连后延迟 0.6 秒完成。

**对照**　同色接对后重拖到错误端，再修好。检查事件只在全部完成后发出。

**边界**　现场入口只证实三色一例，不能保证每个角色都有独立题。

<a id="debounce"></a>
### ax2/one-key-gravity · debounce

Godot / 游戏 / 单指　[MIT](https://github.com/ax2/one-key-gravity/blob/ab96e27d5b706ae1f814bbb9ad3b2509ea9ec368/LICENSE)　[ab96e27d5b70](https://github.com/ax2/one-key-gravity/tree/ab96e27d5b706ae1f814bbb9ad3b2509ea9ec368)

- `main.gd`　[L179-188](https://github.com/ax2/one-key-gravity/blob/ab96e27d5b706ae1f814bbb9ad3b2509ea9ec368/main.gd#L179-L188) · [L232-243](https://github.com/ax2/one-key-gravity/blob/ab96e27d5b706ae1f814bbb9ad3b2509ea9ec368/main.gd#L232-L243) · [L290-314](https://github.com/ax2/one-key-gravity/blob/ab96e27d5b706ae1f814bbb9ad3b2509ea9ec368/main.gd#L290-L314)
- `THIRD_PARTY_NOTICES.md`　[L3-5](https://github.com/ax2/one-key-gravity/blob/ab96e27d5b706ae1f814bbb9ad3b2509ea9ec368/THIRD_PARTY_NOTICES.md#L3-L5)

**所见**　先检查界面点击。允许翻转时距上次不足 85 毫秒忽略，成功把竖速设为新方向每秒 240 像素，重力每秒平方 2100 像素。模式 2 碰撞后保护 1.8 秒。

**对照**　对照间隔 84 和 86 毫秒，以及保护中再次碰撞。

**边界**　保护只在特定模式。字体子集另属 OFL，未使用字库或音效。

<a id="overlap"></a>
### Chronona/one-button-run · overlap

Godot / 游戏 / 单指　[MIT](https://github.com/Chronona/one-button-run/blob/2c4a72c602ef61d09dec901269f3b0b180d94c98/LICENSE)　[2c4a72c602ef](https://github.com/Chronona/one-button-run/tree/2c4a72c602ef61d09dec901269f3b0b180d94c98)

- `modes/stack/stack_mode.gd`　[L12-23](https://github.com/Chronona/one-button-run/blob/2c4a72c602ef61d09dec901269f3b0b180d94c98/modes/stack/stack_mode.gd#L12-L23) · [L106-125](https://github.com/Chronona/one-button-run/blob/2c4a72c602ef61d09dec901269f3b0b180d94c98/modes/stack/stack_mode.gd#L106-L125) · [L142-175](https://github.com/Chronona/one-button-run/blob/2c4a72c602ef61d09dec901269f3b0b180d94c98/modes/stack/stack_mode.gd#L142-L175)

**所见**　主动落下或等 1.5 秒自动落。交集小于 16 像素先判失败，中心误差至多 14 像素才免裁宽，否则宽度取交集。

**对照**　顶宽 25 像素且等宽块偏 10，交集 15，先验证失败，再将偏移改为 9。

**边界**　只看中心会误救窄块。自动落会让闲置改变局面，不能直接迁入静候操作的关卡。

<a id="glide"></a>
### setnessconsulting/game-foldwind · glide

Godot / 原型 / 单指　[MIT](https://github.com/setnessconsulting/game-foldwind/blob/8fca768ff84a3b0029bbafd9b8843c8f148037c4/LICENSE)　[8fca768ff84a](https://github.com/setnessconsulting/game-foldwind/tree/8fca768ff84a3b0029bbafd9b8843c8f148037c4)

- `scripts/sim/flight_sim.gd`　[L10-24](https://github.com/setnessconsulting/game-foldwind/blob/8fca768ff84a3b0029bbafd9b8843c8f148037c4/scripts/sim/flight_sim.gd#L10-L24) · [L117-139](https://github.com/setnessconsulting/game-foldwind/blob/8fca768ff84a3b0029bbafd9b8843c8f148037c4/scripts/sim/flight_sim.gd#L117-L139) · [L252-254](https://github.com/setnessconsulting/game-foldwind/blob/8fca768ff84a3b0029bbafd9b8843c8f148037c4/scripts/sim/flight_sim.gd#L252-L254) · [L335-340](https://github.com/setnessconsulting/game-foldwind/blob/8fca768ff84a3b0029bbafd9b8843c8f148037c4/scripts/sim/flight_sim.gd#L335-L340)
- `ASSET-LICENSE.md`　[L6-9](https://github.com/setnessconsulting/game-foldwind/blob/8fca768ff84a3b0029bbafd9b8843c8f148037c4/ASSET-LICENSE.md#L6-L9)
- `README.md`　[L5-7](https://github.com/setnessconsulting/game-foldwind/blob/8fca768ff84a3b0029bbafd9b8843c8f148037c4/README.md#L5-L7) · [L74](https://github.com/setnessconsulting/game-foldwind/blob/8fca768ff84a3b0029bbafd9b8843c8f148037c4/README.md#L74)

**所见**　步长 1/120 秒。拍翼重置竖速至每秒 −620 像素。滑翔把每秒平方 1850 像素的重力乘 0.55、横速乘 1.15。每门加速 0.4%，至 30% 封顶。

**对照**　相同初速过 74、75、76 门，固定滑翔开关比较乘数。

**边界**　灰盒阶段。基础速度可覆写，原创素材采用 CC BY-NC-SA 4.0，未取用。第三方文件另核。

<a id="notes"></a>
### Anthogonyst/Synesthesia · notes

Unity / 游戏 / 教学　[MIT](https://github.com/Anthogonyst/Synesthesia/blob/78df16bb1985428277277816be0a61417de35380/LICENSE)　[78df16bb1985](https://github.com/Anthogonyst/Synesthesia/tree/78df16bb1985428277277816be0a61417de35380)

- `Assets/Synesthesia/Scripts/notesList.cs`　[L7-43](https://github.com/Anthogonyst/Synesthesia/blob/78df16bb1985428277277816be0a61417de35380/Assets/Synesthesia/Scripts/notesList.cs#L7-L43)
- `Assets/Synesthesia/Scripts/_PianoKeyForGame.cs`　[L13-30](https://github.com/Anthogonyst/Synesthesia/blob/78df16bb1985428277277816be0a61417de35380/Assets/Synesthesia/Scripts/_PianoKeyForGame.cs#L13-L30)

**所见**　用半音编号比当前谱位，命中涂绿、错涂红，两者都推进一个音。超出谱长返回失败。重置时恢复颜色和位置。

**对照**　先错再对，检查第二次是否按第二个音判断，再重置。

**边界**　无据认定按时间判定，不能拿该分数衡量节奏。

<a id="pair"></a>
### satraul/matheor · pair

Unity / 游戏 / 教学　[MIT](https://github.com/satraul/matheor/blob/a6c1949908e5385bf4f2b8229e36de3638c45e3e/LICENSE)　[a6c1949908e5](https://github.com/satraul/matheor/tree/a6c1949908e5385bf4f2b8229e36de3638c45e3e)

- `Assets/Script/Spawner.cs`　[L11-29](https://github.com/satraul/matheor/blob/a6c1949908e5385bf4f2b8229e36de3638c45e3e/Assets/Script/Spawner.cs#L11-L29)
- `Assets/Script/GameManager.cs`　[L11-56](https://github.com/satraul/matheor/blob/a6c1949908e5385bf4f2b8229e36de3638c45e3e/Assets/Script/GameManager.cs#L11-L56) · [L70-85](https://github.com/satraul/matheor/blob/a6c1949908e5385bf4f2b8229e36de3638c45e3e/Assets/Script/GameManager.cs#L70-L85)
- `README.md`　[L20](https://github.com/satraul/matheor/blob/a6c1949908e5385bf4f2b8229e36de3638c45e3e/README.md#L20)

**所见**　每 1.5 秒生成 0 至 9 的数字。首次选中后可重选取消。选两项后计算和，以 10 为分界，至多 10 上移，否则下移，速率每秒 8 世界单位。

**对照**　选 6 与 4、6 与 5，比较方向。重复点同一项应取消。

**边界**　仅核 Android 和编辑器输入路径。仓主只明确代码许可。

<a id="peek"></a>
### GunnarKarlsson/MemoryGameAndroidApp · peek

Unity / 游戏 / 隐藏信息　[MIT](https://github.com/GunnarKarlsson/MemoryGameAndroidApp/blob/15c462c9c70b8f9f7733f55161fcfded1a479899/LICENSE)　[15c462c9c70b](https://github.com/GunnarKarlsson/MemoryGameAndroidApp/tree/15c462c9c70b8f9f7733f55161fcfded1a479899)

- `Assets/Scripts/Game.cs`　[L13-16](https://github.com/GunnarKarlsson/MemoryGameAndroidApp/blob/15c462c9c70b8f9f7733f55161fcfded1a479899/Assets/Scripts/Game.cs#L13-L16) · [L71-95](https://github.com/GunnarKarlsson/MemoryGameAndroidApp/blob/15c462c9c70b8f9f7733f55161fcfded1a479899/Assets/Scripts/Game.cs#L71-L95) · [L145-162](https://github.com/GunnarKarlsson/MemoryGameAndroidApp/blob/15c462c9c70b8f9f7733f55161fcfded1a479899/Assets/Scripts/Game.cs#L145-L162) · [L208-246](https://github.com/GunnarKarlsson/MemoryGameAndroidApp/blob/15c462c9c70b8f9f7733f55161fcfded1a479899/Assets/Scripts/Game.cs#L208-L246)

**所见**　脚本默认 8 对。翻转中或已选两张时锁输入。错配等 0.5 秒再翻回，配完全部等 1 秒后清盘。

**对照**　错配后立刻触第三张，确认不会插入。全配对后检查清盘延迟。

**边界**　错配停留时间不等于翻转动画时长，场景可覆盖默认对数。

<a id="closing"></a>
### janikowski-dev/Teahouse-Remastered · closing

Unity / 原型 / 经营　[MIT](https://github.com/janikowski-dev/Teahouse-Remastered/blob/088518c926f095dcecd1a9ba8c1e921c702aecc6/LICENSE)　[088518c926f0](https://github.com/janikowski-dev/Teahouse-Remastered/tree/088518c926f095dcecd1a9ba8c1e921c702aecc6)

- `Assets/Scripts/Customers/CustomerSpawner.cs`　[L29-44](https://github.com/janikowski-dev/Teahouse-Remastered/blob/088518c926f095dcecd1a9ba8c1e921c702aecc6/Assets/Scripts/Customers/CustomerSpawner.cs#L29-L44) · [L60-89](https://github.com/janikowski-dev/Teahouse-Remastered/blob/088518c926f095dcecd1a9ba8c1e921c702aecc6/Assets/Scripts/Customers/CustomerSpawner.cs#L60-L89)
- `Assets/Scripts/Customers/SpawnData.cs`　[L9-12](https://github.com/janikowski-dev/Teahouse-Remastered/blob/088518c926f095dcecd1a9ba8c1e921c702aecc6/Assets/Scripts/Customers/SpawnData.cs#L9-L12)
- `README.md`　[L3](https://github.com/janikowski-dev/Teahouse-Remastered/blob/088518c926f095dcecd1a9ba8c1e921c702aecc6/README.md#L3)

**所见**　首位立即到达，每位含最后一位都等完整间隔，之后还要等队列清空。若有 N 人、间隔 I 秒，理想排程为 N × I 秒。

**对照**　3 人每 2 秒一位，最后 4 秒到场，对照第 5 秒与第 8 秒清空。

**边界**　帧步会拖长排程，参数由场景提供。README 说明已停更。

<a id="register"></a>
### alexisf3142/cafe_catstone · register

Unity / 游戏 / 经营　[MIT](https://github.com/alexisf3142/cafe_catstone/blob/b1cf8092dbf28df02e0d6d440ec76bed3cef6258/LICENSE)　[b1cf8092dbf2](https://github.com/alexisf3142/cafe_catstone/tree/b1cf8092dbf28df02e0d6d440ec76bed3cef6258)

- `Assets/Scripts/registerScript.cs`　[L16-48](https://github.com/alexisf3142/cafe_catstone/blob/b1cf8092dbf28df02e0d6d440ec76bed3cef6258/Assets/Scripts/registerScript.cs#L16-L48)
- `Assets/Scripts/gameManager.cs`　[L153-165](https://github.com/alexisf3142/cafe_catstone/blob/b1cf8092dbf28df02e0d6d440ec76bed3cef6258/Assets/Scripts/gameManager.cs#L153-L165) · [L370-395](https://github.com/alexisf3142/cafe_catstone/blob/b1cf8092dbf28df02e0d6d440ec76bed3cef6258/Assets/Scripts/gameManager.cs#L370-L395)

**所见**　键盘 E 路径要求距离小于 1.3 世界单位，持杯且有顾客才结账。服务队首加 5 币、清杯、计数加一。等待 10 秒的事件分支按随机值小于 64 选择客人，否则洒漏。

**对照**　键盘入口距离 1.29 与 1.30 对照。固定抽值 63 和 64 对照事件。

**边界**　不能把键盘距离门槛当作所有输入入口的保证。

<a id="steady"></a>
### Ar7ti/joulupelit · steady

Web / 游戏 / 单指　[MIT](https://github.com/Ar7ti/joulupelit/blob/b0844ae2e696ec0bb448f5fdaa0cfedbea39d28e/LICENSE)　[b0844ae2e696](https://github.com/Ar7ti/joulupelit/tree/b0844ae2e696ec0bb448f5fdaa0cfedbea39d28e)　README 自述 AI 辅助

- `public/games/lahjatorni.html`　[L310-370](https://github.com/Ar7ti/joulupelit/blob/b0844ae2e696ec0bb448f5fdaa0cfedbea39d28e/public/games/lahjatorni.html#L310-L370)
- `README.md`　[L25](https://github.com/Ar7ti/joulupelit/blob/b0844ae2e696ec0bb448f5fdaa0cfedbea39d28e/README.md#L25) · [L120](https://github.com/Ar7ti/joulupelit/blob/b0844ae2e696ec0bb448f5fdaa0cfedbea39d28e/README.md#L120) · [L122](https://github.com/Ar7ti/joulupelit/blob/b0844ae2e696ec0bb448f5fdaa0cfedbea39d28e/README.md#L122)

**所见**　以摆动后的塔顶中心计算误差，普通层命中且偏差不超过 8 个逻辑像素吸附，连击倍率上限 5，摆幅乘 0.6。偏大但仍命中则断连。

**对照**　固定非金普通层，偏差 8 和 9，比较下一次摆幅。

**边界**　排除演示、里程碑与特殊奖励。README 提及生成菜单图，不采用任何媒体。

<a id="retry"></a>
### w2ur/drift · retry

Web / 游戏 / 单指　[MIT](https://github.com/w2ur/drift/blob/4475d6d727c5d71e73dfc3623bf13620f602e61b/LICENSE)　[4475d6d727c5](https://github.com/w2ur/drift/tree/4475d6d727c5d71e73dfc3623bf13620f602e61b)　README 自述 AI 辅助

- `drift.html`　[L105-117](https://github.com/w2ur/drift/blob/4475d6d727c5d71e73dfc3623bf13620f602e61b/drift.html#L105-L117) · [L157-172](https://github.com/w2ur/drift/blob/4475d6d727c5d71e73dfc3623bf13620f602e61b/drift.html#L157-L172)
- `README.md`　[L22](https://github.com/w2ur/drift/blob/4475d6d727c5d71e73dfc3623bf13620f602e61b/README.md#L22) · [L34](https://github.com/w2ur/drift/blob/4475d6d727c5d71e73dfc3623bf13620f602e61b/README.md#L34)

**所见**　点按将竖速重设为每秒 7 个世界单位。结束后严格大于 600 毫秒才允许点按重置，先回准备，再点才起飞。

**对照**　失败后第 600、601 毫秒分别点，观察是否进入准备而非直接飞行。

**边界**　只参考误触保护。原题材受既有作品启发，不取角色和布局。

<a id="ballot"></a>
### gucere/game-table · ballot

Web / 游戏 / 隐藏信息　[MIT](https://github.com/gucere/game-table/blob/5189c6f9652f13a29b53e2f501667254e47176b6/LICENSE)　[5189c6f9652f](https://github.com/gucere/game-table/tree/5189c6f9652f13a29b53e2f501667254e47176b6)　README 自述 AI 辅助

- `src/games/spy/logic.ts`　[L75-88](https://github.com/gucere/game-table/blob/5189c6f9652f13a29b53e2f501667254e47176b6/src/games/spy/logic.ts#L75-L88) · [L101-105](https://github.com/gucere/game-table/blob/5189c6f9652f13a29b53e2f501667254e47176b6/src/games/spy/logic.ts#L101-L105) · [L133-153](https://github.com/gucere/game-table/blob/5189c6f9652f13a29b53e2f501667254e47176b6/src/games/spy/logic.ts#L133-L153) · [L164-178](https://github.com/gucere/game-table/blob/5189c6f9652f13a29b53e2f501667254e47176b6/src/games/spy/logic.ts#L164-L178)
- `README.md`　[L9](https://github.com/gucere/game-table/blob/5189c6f9652f13a29b53e2f501667254e47176b6/README.md#L9) · [L81](https://github.com/gucere/game-table/blob/5189c6f9652f13a29b53e2f501667254e47176b6/README.md#L81)

**所见**　按座位隐藏地点和具体票向。终局投票不可投自己。特殊席被唯一最高票选中时还有一次猜地点的机会，平票或他人最高则逃脱。

**对照**　五人得票 2、1、1、1、0 和 2、2、1、0、0 互换，特殊席均为首位。

**边界**　规则用唯一相对多数。主动指认另算，未核联网或安全性。

<a id="favor"></a>
### JoeySalmons/vibe-coded-games · favor

Web / 游戏 / 叙事　[MIT](https://github.com/JoeySalmons/vibe-coded-games/blob/106ede67ea888eff39087bed099f0edfceb4453a/LICENSE)　[106ede67ea88](https://github.com/JoeySalmons/vibe-coded-games/tree/106ede67ea888eff39087bed099f0edfceb4453a)　README 自述 AI 辅助

- `Room Reservation Hell v3.3.html`　[L395-407](https://github.com/JoeySalmons/vibe-coded-games/blob/106ede67ea888eff39087bed099f0edfceb4453a/Room%20Reservation%20Hell%20v3.3.html#L395-L407) · [L951-998](https://github.com/JoeySalmons/vibe-coded-games/blob/106ede67ea888eff39087bed099f0edfceb4453a/Room%20Reservation%20Hell%20v3.3.html#L951-L998) · [L1077-1089](https://github.com/JoeySalmons/vibe-coded-games/blob/106ede67ea888eff39087bed099f0edfceb4453a/Room%20Reservation%20Hell%20v3.3.html#L1077-L1089) · [L1112-1125](https://github.com/JoeySalmons/vibe-coded-games/blob/106ede67ea888eff39087bed099f0edfceb4453a/Room%20Reservation%20Hell%20v3.3.html#L1112-L1125) · [L1138-1146](https://github.com/JoeySalmons/vibe-coded-games/blob/106ede67ea888eff39087bed099f0edfceb4453a/Room%20Reservation%20Hell%20v3.3.html#L1138-L1146)
- `README.md`　[L3](https://github.com/JoeySalmons/vibe-coded-games/blob/106ede67ea888eff39087bed099f0edfceb4453a/README.md#L3) · [L53-55](https://github.com/JoeySalmons/vibe-coded-games/blob/106ede67ea888eff39087bed099f0edfceb4453a/README.md#L53-L55)

**所见**　帮忙提高关系 20、士气 5 并写求助标志。资金至少 20 时也可花 20 并减 5 理智取得同一标志。正常抵达终局可消耗 10 理智走额外选项。

**对照**　把资金从 19 调到 20，再与主动帮忙路线比对终章入口和代价。

**边界**　存在提前终止。另一个依赖关系分的选项未确认可达，未计入对照。

<a id="window"></a>
### vreshch/kids-games · window

Web / 游戏 / 教学　[MIT](https://github.com/vreshch/kids-games/blob/acfc3dbba2fe4543643a041511eb316d0638eb43/LICENSE)　[acfc3dbba2fe](https://github.com/vreshch/kids-games/tree/acfc3dbba2fe4543643a041511eb316d0638eb43)　README 自述 AI 辅助

- `src/lib/secret-pet-land-world.ts`　[L29-31](https://github.com/vreshch/kids-games/blob/acfc3dbba2fe4543643a041511eb316d0638eb43/src/lib/secret-pet-land-world.ts#L29-L31)
- `src/lib/secret-pet-land-puzzles.ts`　[L61-70](https://github.com/vreshch/kids-games/blob/acfc3dbba2fe4543643a041511eb316d0638eb43/src/lib/secret-pet-land-puzzles.ts#L61-L70) · [L115-120](https://github.com/vreshch/kids-games/blob/acfc3dbba2fe4543643a041511eb316d0638eb43/src/lib/secret-pet-land-puzzles.ts#L115-L120) · [L131-132](https://github.com/vreshch/kids-games/blob/acfc3dbba2fe4543643a041511eb316d0638eb43/src/lib/secret-pet-land-puzzles.ts#L131-L132)
- `README.md`　[L11-12](https://github.com/vreshch/kids-games/blob/acfc3dbba2fe4543643a041511eb316d0638eb43/README.md#L11-L12) · [L21-22](https://github.com/vreshch/kids-games/blob/acfc3dbba2fe4543643a041511eb316d0638eb43/README.md#L21-L22)

**所见**　滚动 2000 毫秒内累计 5 下才开石，第一次提示加快。仅保留距当下严格小于 2000 毫秒的旧点，开石后另需喂食。

**对照**　共 5 下，首尾差 1999 和 2000 毫秒。比较开石与收集两项状态。

**边界**　快速连点有无障碍负担，迁移可给按住替代。

<a id="reserve"></a>
### mbundgaard/Puzzles · reserve

Web / 游戏 / 隐藏信息　[MIT](https://github.com/mbundgaard/Puzzles/blob/62b1adf820ea9fd3adab567eac0d8c2465508ee3/LICENSE)　[62b1adf820ea](https://github.com/mbundgaard/Puzzles/tree/62b1adf820ea9fd3adab567eac0d8c2465508ee3)　README 自述 AI 辅助

- `app/src/lib/games/26-gaet-dyret/GaetDyret.svelte`　[L14-16](https://github.com/mbundgaard/Puzzles/blob/62b1adf820ea9fd3adab567eac0d8c2465508ee3/app/src/lib/games/26-gaet-dyret/GaetDyret.svelte#L14-L16) · [L102-109](https://github.com/mbundgaard/Puzzles/blob/62b1adf820ea9fd3adab567eac0d8c2465508ee3/app/src/lib/games/26-gaet-dyret/GaetDyret.svelte#L102-L109) · [L154-161](https://github.com/mbundgaard/Puzzles/blob/62b1adf820ea9fd3adab567eac0d8c2465508ee3/app/src/lib/games/26-gaet-dyret/GaetDyret.svelte#L154-L161) · [L194-217](https://github.com/mbundgaard/Puzzles/blob/62b1adf820ea9fd3adab567eac0d8c2465508ee3/app/src/lib/games/26-gaet-dyret/GaetDyret.svelte#L194-L217) · [L241-270](https://github.com/mbundgaard/Puzzles/blob/62b1adf820ea9fd3adab567eac0d8c2465508ee3/app/src/lib/games/26-gaet-dyret/GaetDyret.svelte#L241-L270)
- `README.md`　[L3-5](https://github.com/mbundgaard/Puzzles/blob/62b1adf820ea9fd3adab567eac0d8c2465508ee3/README.md#L3-L5) · [L35](https://github.com/mbundgaard/Puzzles/blob/62b1adf820ea9fd3adab567eac0d8c2465508ee3/README.md#L35) · [L154](https://github.com/mbundgaard/Puzzles/blob/62b1adf820ea9fd3adab567eac0d8c2465508ee3/README.md#L154)

**所见**　上限 20 次，问与猜各耗一次。剩余严格大于 5 且空闲才可取提示。先扣 5，接口失败退回。最后一次猜中优先判赢。

**对照**　余 5、6 次各点提示，观察是否保留最后一次猜测。

**边界**　问题与提示涉及远端，本次只读，网页实验改成本地信息。

<a id="helper"></a>
### davezagin-max/refract · helper

Web / 游戏 / 教学　[MIT](https://github.com/davezagin-max/refract/blob/2a213255d62cb28b04a8c98aa36cabcba37e1b55/LICENSE)　[2a213255d62c](https://github.com/davezagin-max/refract/tree/2a213255d62cb28b04a8c98aa36cabcba37e1b55)　README 自述 AI 辅助

- `lib/game/state.ts`　[L92-112](https://github.com/davezagin-max/refract/blob/2a213255d62cb28b04a8c98aa36cabcba37e1b55/lib/game/state.ts#L92-L112) · [L119-161](https://github.com/davezagin-max/refract/blob/2a213255d62cb28b04a8c98aa36cabcba37e1b55/lib/game/state.ts#L119-L161) · [L202-231](https://github.com/davezagin-max/refract/blob/2a213255d62cb28b04a8c98aa36cabcba37e1b55/lib/game/state.ts#L202-L231)
- `README.md`　[L29](https://github.com/davezagin-max/refract/blob/2a213255d62cb28b04a8c98aa36cabcba37e1b55/README.md#L29) · [L118-120](https://github.com/davezagin-max/refract/blob/2a213255d62cb28b04a8c98aa36cabcba37e1b55/README.md#L118-L120)

**所见**　提示优先修正原位朝向，再找未用件、错位件。成功代放并锁定一件，移动和帮助次数各加一。重置保留锁件，撤销恢复旧位置和锁状态。

**对照**　同一提示后分走重置与撤销，比较已锁物件和累计次数。

**边界**　需有已知解与可放位置。只观察进行中，不许假定通关仍能撤销。

<a id="mastery"></a>
### mattiassjobergconsidse/lovesamazingwordgame · mastery

Web / 交互教学 / 教学　[MIT](https://github.com/mattiassjobergconsidse/lovesamazingwordgame/blob/8ef1c476ea16afdd2b84ad67f0523b89c3b7967d/LICENSE)　[8ef1c476ea16](https://github.com/mattiassjobergconsidse/lovesamazingwordgame/tree/8ef1c476ea16afdd2b84ad67f0523b89c3b7967d)　README 自述 AI 辅助

- `src/core/gameUnlock.ts`　[L25-34](https://github.com/mattiassjobergconsidse/lovesamazingwordgame/blob/8ef1c476ea16afdd2b84ad67f0523b89c3b7967d/src/core/gameUnlock.ts#L25-L34) · [L37-72](https://github.com/mattiassjobergconsidse/lovesamazingwordgame/blob/8ef1c476ea16afdd2b84ad67f0523b89c3b7967d/src/core/gameUnlock.ts#L37-L72)
- `src/core/spacedRepetition.ts`　[L3-41](https://github.com/mattiassjobergconsidse/lovesamazingwordgame/blob/8ef1c476ea16afdd2b84ad67f0523b89c3b7967d/src/core/spacedRepetition.ts#L3-L41) · [L74-109](https://github.com/mattiassjobergconsidse/lovesamazingwordgame/blob/8ef1c476ea16afdd2b84ad67f0523b89c3b7967d/src/core/spacedRepetition.ts#L74-L109)
- `README.md`　[L1-3](https://github.com/mattiassjobergconsidse/lovesamazingwordgame/blob/8ef1c476ea16afdd2b84ad67f0523b89c3b7967d/README.md#L1-L3) · [L13-16](https://github.com/mattiassjobergconsidse/lovesamazingwordgame/blob/8ef1c476ea16afdd2b84ad67f0523b89c3b7967d/README.md#L13-L16) · [L107-109](https://github.com/mattiassjobergconsidse/lovesamazingwordgame/blob/8ef1c476ea16afdd2b84ad67f0523b89c3b7967d/README.md#L107-L109)

**所见**　在允许的四个模式中须总量至少 5、完美且人工改判次数为零才获一次机会。答对升一级到 5，错降两级到 1，求助保级且断连。

**对照**　总量 4 与 5、求助与答错分开比较。查看机会能否叠加。

**边界**　机会覆盖旧值。函数依赖传入总量，不能由此证明上游计了互异词数。

<a id="shift"></a>
### huiskylabs/cold-smoke · shift

Web / 游戏 / 单指　[MIT](https://github.com/huiskylabs/cold-smoke/blob/1922bb2eb0f00df6ed637e1859d02686875d6096/LICENSE)　[1922bb2eb0f0](https://github.com/huiskylabs/cold-smoke/tree/1922bb2eb0f00df6ed637e1859d02686875d6096)　README 自述 AI 辅助

- `src/07_game.js`　[L13](https://github.com/huiskylabs/cold-smoke/blob/1922bb2eb0f00df6ed637e1859d02686875d6096/src/07_game.js#L13) · [L20](https://github.com/huiskylabs/cold-smoke/blob/1922bb2eb0f00df6ed637e1859d02686875d6096/src/07_game.js#L20) · [L26](https://github.com/huiskylabs/cold-smoke/blob/1922bb2eb0f00df6ed637e1859d02686875d6096/src/07_game.js#L26) · [L70](https://github.com/huiskylabs/cold-smoke/blob/1922bb2eb0f00df6ed637e1859d02686875d6096/src/07_game.js#L70) · [L156](https://github.com/huiskylabs/cold-smoke/blob/1922bb2eb0f00df6ed637e1859d02686875d6096/src/07_game.js#L156) · [L166-177](https://github.com/huiskylabs/cold-smoke/blob/1922bb2eb0f00df6ed637e1859d02686875d6096/src/07_game.js#L166-L177) · [L334](https://github.com/huiskylabs/cold-smoke/blob/1922bb2eb0f00df6ed637e1859d02686875d6096/src/07_game.js#L334) · [L487-506](https://github.com/huiskylabs/cold-smoke/blob/1922bb2eb0f00df6ed637e1859d02686875d6096/src/07_game.js#L487-L506) · [L525-532](https://github.com/huiskylabs/cold-smoke/blob/1922bb2eb0f00df6ed637e1859d02686875d6096/src/07_game.js#L525-L532)
- `README.md`　[L26](https://github.com/huiskylabs/cold-smoke/blob/1922bb2eb0f00df6ed637e1859d02686875d6096/README.md#L26) · [L128](https://github.com/huiskylabs/cold-smoke/blob/1922bb2eb0f00df6ed637e1859d02686875d6096/README.md#L128) · [L136-143](https://github.com/huiskylabs/cold-smoke/blob/1922bb2eb0f00df6ed637e1859d02686875d6096/README.md#L136-L143) · [L159-163](https://github.com/huiskylabs/cold-smoke/blob/1922bb2eb0f00df6ed637e1859d02686875d6096/README.md#L159-L163)

**所见**　横拖转向与上拖前压共用尺度 0.2 × min(宽,1.4 × 高,900)。接地前压为 1，转向相位为 1 和 −1 时抓地系数分别 1.25 和 0.45。

**对照**　同一拖量换入弯和出弯时机，固定其他因子比较系数。

**边界**　系数不等于实测速度。字体另属 SIL OFL。

<a id="lag"></a>
### souranyp-stack/koi-pond-garden · lag

Web / 互动场景 / 单指　[MIT](https://github.com/souranyp-stack/koi-pond-garden/blob/18213ec590e987f605cce6564471e6c0f9451d37/LICENSE)　[18213ec590e9](https://github.com/souranyp-stack/koi-pond-garden/tree/18213ec590e987f605cce6564471e6c0f9451d37)　README 自述 AI 辅助

- `koi-pond.html`　[L5974-5981](https://github.com/souranyp-stack/koi-pond-garden/blob/18213ec590e987f605cce6564471e6c0f9451d37/koi-pond.html#L5974-L5981) · [L5999-6007](https://github.com/souranyp-stack/koi-pond-garden/blob/18213ec590e987f605cce6564471e6c0f9451d37/koi-pond.html#L5999-L6007) · [L6044](https://github.com/souranyp-stack/koi-pond-garden/blob/18213ec590e987f605cce6564471e6c0f9451d37/koi-pond.html#L6044) · [L7475-7486](https://github.com/souranyp-stack/koi-pond-garden/blob/18213ec590e987f605cce6564471e6c0f9451d37/koi-pond.html#L7475-L7486) · [L8188](https://github.com/souranyp-stack/koi-pond-garden/blob/18213ec590e987f605cce6564471e6c0f9451d37/koi-pond.html#L8188) · [L8281](https://github.com/souranyp-stack/koi-pond-garden/blob/18213ec590e987f605cce6564471e6c0f9451d37/koi-pond.html#L8281)
- `index.html`　[L20-31](https://github.com/souranyp-stack/koi-pond-garden/blob/18213ec590e987f605cce6564471e6c0f9451d37/index.html#L20-L31)
- `README.md`　[L3-5](https://github.com/souranyp-stack/koi-pond-garden/blob/18213ec590e987f605cce6564471e6c0f9451d37/README.md#L3-L5) · [L20](https://github.com/souranyp-stack/koi-pond-garden/blob/18213ec590e987f605cce6564471e6c0f9451d37/README.md#L20) · [L29](https://github.com/souranyp-stack/koi-pond-garden/blob/18213ec590e987f605cce6564471e6c0f9451d37/README.md#L29) · [L64](https://github.com/souranyp-stack/koi-pond-garden/blob/18213ec590e987f605cce6564471e6c0f9451d37/README.md#L64) · [L82](https://github.com/souranyp-stack/koi-pond-garden/blob/18213ec590e987f605cce6564471e6c0f9451d37/README.md#L82)

**所见**　一次投喂引发距离相关延迟，每场景单位 0.22 秒并叠加随机等待。响应量每秒加 1.6 至 1，结束后每秒减 0.12。距目标不足 0.25 时推力乘 0.35。

**对照**　固定随机项，相距 5 个单位的两只个体响应相差 1.1 秒，检查接近减速。

**边界**　互动演示，未证实存在胜负目标。X 作者与许可署名、作品页对应，未取媒体。

<a id="reverse"></a>
### StarKnightt/summer-cycle · reverse

Web / 互动场景 / 单指　[MIT](https://github.com/StarKnightt/summer-cycle/blob/7b0c25a61459ffea10361c1ea0e58a14dffaa199/LICENSE)　[7b0c25a61459](https://github.com/StarKnightt/summer-cycle/tree/7b0c25a61459ffea10361c1ea0e58a14dffaa199)　README 自述 AI 辅助

- `src/rider/controller.ts`　[L7-12](https://github.com/StarKnightt/summer-cycle/blob/7b0c25a61459ffea10361c1ea0e58a14dffaa199/src/rider/controller.ts#L7-L12) · [L76-98](https://github.com/StarKnightt/summer-cycle/blob/7b0c25a61459ffea10361c1ea0e58a14dffaa199/src/rider/controller.ts#L76-L98)
- `README.md`　[L16](https://github.com/StarKnightt/summer-cycle/blob/7b0c25a61459ffea10361c1ea0e58a14dffaa199/README.md#L16) · [L30](https://github.com/StarKnightt/summer-cycle/blob/7b0c25a61459ffea10361c1ea0e58a14dffaa199/README.md#L30) · [L55-58](https://github.com/StarKnightt/summer-cycle/blob/7b0c25a61459ffea10361c1ea0e58a14dffaa199/README.md#L55-L58) · [L271-275](https://github.com/StarKnightt/summer-cycle/blob/7b0c25a61459ffea10361c1ea0e58a14dffaa199/README.md#L271-L275) · [L279](https://github.com/StarKnightt/summer-cycle/blob/7b0c25a61459ffea10361c1ea0e58a14dffaa199/README.md#L279)

**所见**　未锁车时按住刹车，速度大于每秒 0.05 米时以每秒平方 4.2 米减至零，否则平滑过渡到每秒 −0.8 米。倒车松手后每秒回升 3 米每秒至零。

**对照**　固定 1/60 秒步长，分别从每秒 0.06 与 0.05 米起步，比较第一次更新的分支。

**边界**　此处是单键复用，未核触屏。X 为他人分享线索，README 另述 AI 迭代。
