# 造场出品 · 第十季《最后一步改变下一步》

[直接打开试玩](index.html) · [切入、接手、精彩帧、片尾](review.jpg) · [双路结果对照](contrast.jpg) · [手机尺寸试玩画面](mobile.jpg)

六条独立交付。造场编辑部以真实按键驱动本地原创场景，未使用第三方封面、真人、热度或联机数据。所有原片停在可以继续游玩的时刻。仅使用第十季目录，无须服务器。发现页登记、对外发布不在本次交付内。

## 先试哪一条

建议先看 [79 掉头](index.html#clip-79)。两条路都拿到两分，改向后同样往右跑，只有拿盾这条还保着最后一颗心。再看 [82 多串一颗](index.html#clip-82)，把手里的四连延长到五连，片尾左侧的下一单也跟着换了。

打开页面先看原片，再点「从这步接手」。局面会暂停，第一次操作开始计时。想等果子成熟，先点「继续计时」。方向键控制，空格对应右侧动作键。也能拖动视频进度条，点「从当前画面接手」。点两个选择按钮可从同一局面重放两种结果。未结束的路线会显示「顺着这条路玩」。配方可以下载到工作台导入改版，导入从开局开始。

## 六个决策

T 是从游戏开局算起的 60 Hz 逻辑步。F 是成片从零开始的帧号。表中秒数为接手帧中点，精确值见 [manifest.mjs](manifest.mjs) 的 handoff.seek。精彩帧单独保留 1280 × 720 无损图。

|片号与栏目|接手 F / T / 秒|第一步|最重要的镜头和下一步|
|---|---|---|---|
|[77 小店对账单](index.html#clip-77)|53 / 118 / 1.783333|等树上再长出苹果，按确认|[T398](stills/clip-77.png) 两轮共四颗苹果，榨两杯交大单，到账九币。T137 采早了只有一杯。两路再同样往右确认，只有前者够钱升精酿。|
|[78 灯油报销处](index.html#clip-78)|140 / 304 / 4.683333|按住 ↑ 到金灯圈，松手站稳|[T402](stills/clip-78.png) 站稳后目标移到前方。多跑 50 步才松手就会越过第一盏，继续往前只会离它更远。|
|[79 尾巴别跟了](index.html#clip-79)|114 / 286 / 3.816667|往左下拿盾，向左跑一段再向右折返|[T486](stills/clip-79.png) T416 拿盾，T479 盾挡下一击。改往左上拿双箭头，虽有提速，T477 仍被追上。两路位置、能力和后续追兵位置都可能不同，只说明这次实测。|
|[80 就差这格](index.html#clip-80)|121 / 556 / 4.05|按 ↓ 换风塔，再确认|[T732](stills/clip-80.png) 两间工坊亮起，片尾累计四件货，再等一秒变六件。换成 ↑ 加矿场，等同样时间仍无电，产量为零。|
|[81 摆件打包站](index.html#clip-81)|66 / 200 / 2.216667|在邮局按搭拆发第一份礼物|[T470](stills/clip-81.png) 第一间礼屋变码头，第二份从这里发。另一条路先搭桥，第一份还等在邮局。片尾两路桥板格子相同，下一间礼屋的可选出发点却是两个和零个。|
|[82 这招留着](index.html#clip-82)|109 / 242 / 3.65|再往左串一颗葡萄，确认|[T368](stills/clip-82.png) 五连加两分，下一单收青梨。四连直接确认只得一分，下一单收柠檬。水果顺序只对当前配置和输入成立。|

## 原始资料和复验记录

- [catalog.mjs](catalog.mjs) 复用六个官方栏目。每条配方的玩法、场景、手感都固定选择键。[recipes.json](recipes.json) 记录原始来源、证据状态、组件 SHA-256、时间和得分。77 使用已注册的果园工坊采收与交单。独立 harvest 只有逻辑接口，未用于本片。81 的 construct.sweep 需要确认，已明确手选改编。其余五条玩法及六条画面与手感在录制时均通过来源判断。
- [takes.mjs](takes.mjs) 保存开局输入和两种走法。[timeline.json](timeline.json) 按片号提供原片按键和采样时间。[choices.json](choices.json) 保存同一接手前缀、两路真实后缀、终点、状态摘要和下一步试验。每组只在一个小于一秒的区间变更输入，此后时间对齐，游戏提前结束就停止。79 折返的验证已在片中完成，另外五组在片尾用相同输入额外验证，未拼入成片。
- [choreography.mjs](choreography.mjs) 复用 reel-maker 的 prepare、play 和 schedule。原始推荐保留在 proposal，编辑重新选取决策时刻和前后余量。剪辑没有重排输入、跳分、叠加假操作或加速。正式交付用源组件原生绘制，不追加额外远景。
- [origins.json](origins.json) 记录源组件、媒体和帧亮度摘要。六段静音 H.264，1280 × 720，30 fps，合计 1,387 帧、46.23 秒、11,717,184 字节。海报取各自第一帧。另有 12 张接手和精彩帧 PNG。[逐帧验收](acceptance.json) 逐帧解码并与原生绘制对比，128 × 72 亮度图的最差单帧平均绝对差为 1.7845 / 255。每帧实走 takeOver 并继续一步，校验首次接手、片尾、重置、两路结果、签名错误和空按键拒绝。[状态复核](precision.json) 中 Node 与 Chrome 的全程状态摘要逐条一致。
- [浏览器记录](local.json) 在 390 × 844 模拟窗口按原速从头播到自然结束。六段均检查拖动定位、定点接手、真实触控事件、键盘、重开和双路演示。12 路中有 11 路可以继续游玩，79 加速路线已输掉。[键盘复演](keyboard.json) 使用受控时钟和浏览器键盘事件精确重走 12 路，终点步数、状态、提示和画布 RGBA 摘要与演示一致。没有做物理手机和真人体验测试。
- [工作台导入](imports.json) 使用空白浏览器目录，由本地管道读取公开静态文件，无监听端口。六份配方都已导入、换种子并撤销。工作台可将默认选项存为 null，实际解析出的三项键逐条匹配。[回流记录](links.json) 只含当前可用入口。独立阶段 registered 为 false，未伪造主站链接。
- [防重复检查](original.mjs) 与前 76 条公开片逐个比较，本季未复用相同的 MP4 或完整按键记录。该检查不表示题材或玩法从未出现。

## 复跑

在项目根目录使用 Node、Chrome、FFmpeg 和 FFprobe。下列命令均不覆盖交付素材。打开 index.html 游玩只需保留本季目录。

~~~powershell
node studio/highlights/season10/quick.mjs
node studio/highlights/season10/episode.mjs
node studio/highlights/season10/original.mjs
node studio/highlights/season10/verify.mjs
node studio/highlights/season10/local-check.mjs
node studio/highlights/season10/keyboard-check.mjs
node studio/highlights/season10/import-check.mjs
node studio/highlights/season10/contrast.mjs
~~~

接入时按旧季方式登记 catalog.mjs 与基址 ./season10/。主站登记后可给 quick.mjs 和 episode.mjs 加 --registered 检查真实入口。reels/metadata.json 与既有片库字段对齐，本季 episode.mjs 支持独立检查。公共索引的季号白名单留给总控处理。

从本季源文件重建时，先在可写副本中运行 build.mjs --record，再依次运行 verify.mjs、local-check.mjs、keyboard-check.mjs、import-check.mjs、contrast.mjs 并分别附加 --record，最后运行 board.mjs 和 episode.mjs --write。制作工具会检查源组件指纹，组件改变时应保留已有成片并单独复核。
