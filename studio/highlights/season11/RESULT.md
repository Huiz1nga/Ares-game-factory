# 第十一季 · 这一步，你选哪边？

造场编辑部出品。三段实机只在本目录交付，未在主站注册。演示由编辑部按键脚本驱动。没有真人试用、联机或热度数据。

[打开试片页](index.html) · [开头、接手、精彩帧、结束](review.jpg) · [两条路线的终点对照](contrast.jpg)

## 手动验收

直接打开本目录 index.html。点「从这步接手」后画面暂停，首次输入才继续计时。用方向键加空格，或点画布下方的方向与动作按钮。两个演示按钮可对照同一局面，各自走完之后点「顺着这条路玩」。也可以暂停视频，选「从当前画面接手」。

|片号和问题|接手与第一步|建议亲手试的反例|
|---|---|---|
|[83 猫都挨着垫子角了，还不算？](index.html#clip-83) · [手机图](mobile-clip-83.jpg)|猫在软垫斜上方，还剩一颗心。按 ←、确认，把猫移到软垫正上方。接着按 ←、↓、确认，把茶壶放在茶桌旁。片尾三分。|第一次改按 →，再确认。猫离垫子更远，最后一颗心用完，在 T297 一分出局。|
|[84 都瞄准了，多蓄半秒能差多远？](index.html#clip-84) · [手机图](mobile-clip-84.jpg)|方向已对准，不用转向。按住蓄力，第一次进绿区时松手，T346 进洞得一分。|按住至越过绿区后再松。演示中只晚松半秒，T376 球滚过洞口，掉一颗心。指针会折返，按太久可能再次回到绿区。|
|[85 这列再挪一下，刚亮的星还在吗？](index.html#clip-85) · [手机图](mobile-clip-85.jpg)|现在亮一颗星。先轻点 →，再按移列，原来那颗保住，另亮两颗。|直接按移列，金光接到月亮上，红叉出现，一颗星也不亮。两路都还剩五步。|

按键区的「等」是演示里留给判断的时间。自己玩可以直接做决定。83 的反例结束后不能再输入，其余五个终点均已实测继续游玩。

## 时序和成因

T 为从开局算起已执行的 60 Hz 逻辑步，F 为从零开始的成片帧号。首尾均计入。接手秒数取帧中点，正式调用用 [manifest.mjs](manifest.mjs) 中的 handoff.seek。

|片号|机制|取景 T|接手 F / T / 秒|两条路唯一不同的输入区间|精彩帧|
|---|---|---|---|---|---|
|83|collect.sweep|26–494|88 / 202 / 2.950|T251–253 左或右。两路都在 T297 确认。|[T324 猫就位](stills/clip-83.png)|
|84|sport.pulse|18–400|52 / 122 / 1.750|同在 T179 开始蓄力。原片 T243 松，反例 T273 松。瞄准值相同。|[T356 进洞](stills/clip-84.png)|
|85|circuit.pulse|18–484|134 / 286 / 4.483333|T335–337 向右选列或留在原列。两路同在 T391 移列。|[T428 三星亮起](stills/clip-85.png)|

[输入原稿](takes.mjs) 保留两路时序。每组共用开局输入、配置、引擎和接手状态，只在一段连续时间内改变一种决定。之后的操作时刻相同，提前结束即停。[choices.json](choices.json) 的 proposal 是通用工具建议，decision 才是原片对照采用的选择。beforeRuns 从开局到接手，afterRuns 和 alternateRuns 分别在接手后消费。

## 片外也能继续

三条正片都停在 playing。额外从正式接手点重演原片，核对片尾哈希后继续输入，三局都达到五分。续玩未拼入视频，原始记录见 [continuation.json](continuation.json)。

- 83 片尾按 ↑、→、→、确认，再按 →、→、确认。T621 通关。
- 84 片尾接着推四杆，新旗位依次在左、右、左、右。各杆对准后在绿区松开，完整时长见按键记录，T1808 通关。
- 85 片尾按 ←、←、移列、移列、←、移列、移列。途中三颗星会先熄灭，T611 五灯同时接通。

## 证据与边界

- [片源](origins.json) 和 [配方](recipes.json) 固定组件指纹、三款参考及每项选择键。九项选择当前均为 pass。与公开片库前 82 条比对，这三个机制此前都没有独立原片，视频和完整按键序列也没有重复。
- [逐帧复验](acceptance.json) 覆盖静音 H.264、1280 × 720、30 fps、661 帧，合计 22.03 秒、4,363,075 字节。三个 JPG 都取首帧，另有六幅接手和精彩帧 PNG。每帧从 takeOver 回到对应状态，并向前实际运行一步。解码后以 128 × 72 亮度图比对，最差单帧平均绝对差 1.6036 / 255。[Chrome 与 Node 状态摘要](precision.json) 一致。
- [浏览器记录](local.json) 覆盖三个 390 × 844 模拟手机首屏、全片原速播放、拖动和定点接手、两路结果、触控、键盘和重开。[键盘复演](keyboard.json) 使用受控逻辑时钟，从接手点发送键盘事件，六个终点的画布像素、状态和提示与演示吻合。[工作台记录](imports.json) 覆盖三份配方的正式导入、换种子和撤销。没有物理手机或真人验收。工作台验证在无界面临时浏览器内通过本地管道应答，没有开启服务或使用个人资料。

## 最少接入

1. 片库按现有季的结构引入 [catalog.mjs](catalog.mjs)，基址 ./season11/，复用 pack、court、move 三个栏目。接手沿用 [timeline.json](timeline.json)，原片使用组件原生绘制。
2. 本季 [reels/metadata.json](reels/metadata.json) 按三条生成。公共索引校验若只允许旧季或固定六条，需由总控将第十一季纳入并按本季三条检查。未改公共文件。登记后给 quick.mjs 和 episode.mjs 加 --registered 核对真实入口。

在项目根目录运行下列命令。默认不重录证据。浏览器和媒体检查使用本地 Chrome、FFmpeg 和 FFprobe，临时浏览器目录只在本季生成并按次清理。

~~~powershell
node studio/highlights/season11/quick.mjs
node studio/highlights/season11/episode.mjs
node studio/highlights/season11/original.mjs
node studio/highlights/season11/continuation.mjs
node studio/highlights/season11/contrast.mjs
node studio/highlights/season11/verify.mjs
node studio/highlights/season11/local-check.mjs
node studio/highlights/season11/keyboard-check.mjs
node studio/highlights/season11/import-check.mjs
~~~

如需在独立副本重建，先运行 build.mjs --record，依次运行 verify.mjs、local-check.mjs、keyboard-check.mjs、import-check.mjs、continuation.mjs 和 contrast.mjs 并分别附加 --record，再运行 board.mjs 和 episode.mjs --write。源组件若已变化，先单独核实差异，保留原始成片。
