# 接入协议

## 按意图分流

所有脚本用 Node.js 22 以上，示例默认从技能目录运行。先装依赖 `npm install --include=dev` 后运行 `npx playwright install chromium`，已有 Chrome 可以只设置环境变量 GAME_CHROME。外置运行目录也可以用脚本的绝对路径，Playwright 优先从当前工作目录解析，其次从技能目录解析。若在独立工作目录安装，可运行 `npm install --no-save playwright@1.65.2`。可选的 --film 使用 Playwright 的 FFmpeg。没有运行权限时说明缺失的证据。

catalog.json 来自造场 3.4 的模板与改编选项，含公开名称、意图词、预设和字段，不含运行时。find 只按词召回，describe 用 slug 或模板 ID。找不到玩法就新做垂直切片，不能承诺名词相近就能一键生成。原有三个旧名称会映射到现有模板。validate 对整数或小数检查范围与步长，对选项检查枚举，允许精确恢复原始默认值。

## 操作计划

创建纯静态网页目录，入口 index.html。使用本地相对资源。计划、输出、决定都放在游戏目录外。独立 HTML Canvas 或 WebGL 游戏需要可读的 DOM 状态，例如“完成 1 次”。纯画布可以同步增加可见的计分栏或可访问状态。用已有控件，禁止专供测试的假计分。不要将密钥、个人信息或其他目录映射到服务。

最小计划如下，页面应有 #start 按钮，按下后 canvas 可见。在画布中间点击或按空格可获得分数。

```json
{
  "slug":"light-run","author":"game-builder","brief":"控制光点穿过一座桥，每次穿过加一分",
  "reference":{"title":"视觉参照的作品名","url":"https://example.org/game","observe":"看清接触阴影和桥身轮廓"},
  "scene":"canvas","start":["#start"],"hud":"body",
  "desktop":{"inputs":"Space 250 ! 550 !","expect":"[1-9] 分"},
  "phone":{"inputs":"640,360:90 250 ! 550 !","expect":"[1-9] 分"}
}
```

- 默认桌面 1280×720，横屏触控 844×390，触屏 DPR 1.5。各模式可在 size 指定 width、height。scene 确定坐标系，缺省为视口。画布必须已挂载。start 为依次点击的按钮文字或以 # 开头的选择器。没有菜单可省略。wait 为启动前毫秒，settle 为点击前延时，ready 为开始后应可见的元素选择器。
- 坐标统一按 1280 × 720 归一化。点 (640,360) 永远对应 scene 包围盒中心，省略 scene 时对应视口中心。横屏手机也是同一算法，不要乘设备像素比。留黑的画面先核实边界。
- inputs 用空格隔开。两位及以上整数为等待毫秒，一位数字为按键。Space 短按，+Space 和 -Space 为按下与松开。640,360 为点击或轻触，640,360:300 为长按，140,392>389,304:100 为拖拽，@640,360 只移动鼠标。button=确认 或 test=submit 通过可见控件或测试定位符点击。! 截取当前画面和 HUD，每种输入至少两次，间隔要足够看清因果。phone 使用触控，不能靠键盘。
- expect 用正则匹配真实输入后才出现的结果，避免匹配静态按钮、标题和倒计时。优先检查分数、完成次数、回合或明确状态。HUD 只保存前 2200 字。小样本 RAF 只辅助排错，不能作为整局帧率。启用 --film 时默认从开局录到至少 10 秒，可以设 filmSeconds。
- 单个 expect 只证明有一帧出现目标。多阶段操作可以和 expect 并列填写 stages 字符串数组，逐项按正则匹配每个 !，数量必须一致。示例包含落空、再试、回应、复位和第二次回应。未核对参照时填写 reference.checked 为 false，可以试跑，不能签收。查阅后记录具体镜头和局部差异。
- 建议保留原始截图、失败录屏和一次恢复操作。对节奏、音频或多人玩法，额外保存同步检查或第二个实际客户端的结果。运行过程静音。严禁用模拟触控替代实体手机续航结论。

## 持续与同时触屏输入

在可见的普通控制按钮加 data-testid，例如 left 和 jump。手机输入 `+test=left 230 +test=jump 310 -test=jump 180 -test=left 150 !` 同时模拟两个真实触点，松开后再截图。手指按住期间只使用等待、截图和其他带加减号的 test 控件。桌面可用 `+ArrowRight 180 +Space 290 -Space 130 -ArrowRight !`。按钮只在 click 事件生效时用普通 `test=名称`。若动画时长不稳定，可用 `until=本轮完成` 等待 HUD 包含对应正则，最多 12 秒，等待不算操作。不要以截图次数控制真实时间。

## 复核

先执行 inspect。审阅者打开 desktop 和 phone 下面的图片并检查对应 JSON 的事件、时间、屏幕文字和错误。观察基线和新版，不用作者自评代替画面。以零为起始帧号，选择 matches 列出的帧，在 witness 中逐字填写该帧 HUD 中能证明交互结果的文字。手工记录如下字段。保留真实差距，退回时写 revise 和 blockers，再次拍摄后再签。

```json
{
  "schema":1, "slug":"light-run", "reviewer":"external-review",
  "reviewKey":"inspect 输出的完整编号", "decision":"revise", "deviceScope":"chromium-touch-emulation",
  "blockers":["光点入桥后被计分栏遮挡"],
  "gap":"和参照相比，落点和背景混成同一亮度。",
  "change":"桥面边缘压暗，光点增加接触反射。",
  "observation":"实测空格和触摸都能加分，但入桥后看不清光点。",
  "limitation":"初次测试只有一个镜头，尚未覆盖过关动画。",
  "desktop":{"frame":0,"witness":"1 分"},"phone":{"frame":0,"witness":"1 分"}
}
```

如果计划包含 reject 数组，决定中必须按顺序为每个条件提交 checks。每项含原文 rule，desktop 与 phone 对应证据帧号，observation 记录如何判断，clear 只有确认没有触发该项才为 true。可参照 examples/decision.example.json。验收工具只接受模拟触控范围 chromium-touch-emulation。物理设备要另做记录，不得修改标签冒充。

同意发布才设置 decision 为 accept 且 blockers 为空。verify 复核构建和证据的 SHA-256、计划、时间顺序、截图差异、动作、结果、审阅人和剩余问题。双方共用一个有写权限的目录时，哈希不能证明真人身份或排除伪造。外部团队应由独立 CI 保护计划、审核身份、签收记录和最终发布权限。隔离不可信代码。支持纯本地静态网页，不自动接入外部服务、音频分析、原生引擎、联机服务器或云账号。

## 验收边界

1.1 起，正式 verify 必须有 reference.checked 为 true 和至少两个不同的 reject 条目。每条都要有桌面与触控证据。新作采用可观察的失败、恢复、重开和再操作阶段。缺少证据就保留待复核。用脚本检验文件一致性只能发现意外替换和一部分伪造。作者与审阅者字符串不等就是弱检查，不能证明不同的真实身份。付费自动交付还需要隔离账户下的审阅签名、产物和版本签名、不可修改的日志。
