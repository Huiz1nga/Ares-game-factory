# 第 90 条《雪峰巡灯》刹停与离线改版 · 第十五轮内测

[从发现页复现](http://127.0.0.1:47361/studio/highlights/?clip=clip-90) · [试跑脚本](run.mjs) · [七段按键、实际提示、触点、两份文件摘要](report.json)

本机 Edge 159 无头浏览器，桌面 1366×900，触控模拟 390×844。使用已运行的网页和两个实际下载的 HTML。每代文件换一个新的离线上下文，未发送给真人。只用页面按钮、键盘和触摸事件输入，读取显示文本、页面状态和导出配置。Playwright 时钟逐帧驱动原播放器，以下毫秒为相对操作开始的页面时钟，非真人反应时间。记录 109 条提示与分数变化，出现时文字框均在视口内。此检查不能证明玩家看清了短提示。

## 从险处接手

[接手第 360 步](images/01-join.jpg)时人已走过灯圈，应按 ↓ 返回。第一次故意同时按 ↓ 与空格 880 毫秒。335 毫秒已经提示松开，863 毫秒改为按 ↑，松手后[仍为 0/5](images/02-miss.jpg)。随后故意持续按 ↑＋→ 偏离小径，[耗尽灯油败局](images/03-lost.jpg)。冲过头本身可以补救。

点「重试这一刻」回到第 360 步。这次[只按 ↓](images/04-walk.jpg) 同样 880 毫秒。[提示松开](images/05-stop.jpg)后不按任何键，[保持松手等点亮](images/06-wait.jpg)，第 1231 毫秒[升到 1/5](images/07-score.jpg)。之后每 160 毫秒读取提示栏的方向箭头，无方向就松手，27.12 秒检查到[完成 5/5](images/08-finish.jpg)。

## 从头走向金灯

「做我的版本」从 [0/5](images/09-fresh.jpg) 开局。先玩平顺，再点「手感换成惯性」和[保存改版](images/10-remix.jpg)。保持雪岭、sweep、标准、种子 171、目标 5。两版均沿左侧蓝泉走，无冲刺。0 毫秒按 ↑＋←，1520 毫秒只按 ↑，2400 毫秒按 ↑＋→，5440 毫秒只按 ↑，5920 毫秒全部松开。

|版本|首次提示松手 ms|5920 ms 实拍|开始点灯 ms|升至 1/5 ms|
|---|---:|---|---:|---:|
|[平顺](images/flow-approach.jpg)|5903|[已经提示松手](images/flow-release.jpg)|[6063](images/flow-wait.jpg)|[6335](images/flow-lit.jpg)|
|[惯性](images/weight-approach.jpg)|5967|[仍提示按 ↑ 靠近](images/weight-release.jpg)|[6175](images/weight-wait.jpg)|[6463](images/weight-lit.jpg)|

同样输入，两版都能刹住，惯性版进入点灯晚 112 毫秒，首分晚 128 毫秒。表中链接为各阶段采样图，触发时刻来自 report.json 的 changes，截图时刻见 samples。6128 毫秒的两张对照中，平顺在等点亮，惯性还在滑行。

## 朋友再改

工作台点「导出分享版」，在断网上下文打开[惯性分享版](images/11-offline.jpg)，同输入得到 1/5。将操控改为[平顺](images/12-guest-changed.jpg)，重回 0/5 后再走到 1/5。点「下载我的版本」，第二份 HTML 的配置只变化 feel。留档时两档离线首灯提示及得分时刻均与各自网页记录一致，独立复跑一次，最大偏移 15 毫秒，网页两档首分仍相差 128 毫秒。第二份用另一断网触屏上下文打开，画布单指[向前拖动](images/13-touch-forward.jpg)、[松手](images/14-touch-stop.jpg)、[等待](images/15-touch-wait.jpg)、[点亮](images/16-touch-score.jpg)，再点重来回到 0/5。没有外部请求或页面异常。未验实体手机、真人反应和其他路线。

## 最小改进建议

- [败局前](images/02b-low.jpg)角色背灯已变红，提示栏从 5231 毫秒起一直只让绕障。直到结算才出现灯油耗尽原因。当前 [coach.mjs 的 makeCoach](../../../studio/forge/coach.mjs) 取 t.move，未显示已有 t.fuel，且所判断的 event、message 字段在 [巡灯公开快照](../../../production/forge/traverse/index.mjs) 中不存在。建议在低油且未停灯时给方向提示附上 t.fuel，补给时短显补油结果，保留转向箭头，停灯提示优先。
- 平顺的「现在松开方向和冲刺，借余速滑进灯圈」仅出现 16 毫秒，接着换成同义的「松开方向和冲刺，等滑行停下」。建议在同一 [coach 入口](../../../studio/forge/coach.mjs) 对连续 stop 阶段统一短句「松手，等停稳」，再显示 lighting 的点灯结果。无需更改判定或延迟控制。接线改动后重新导出文件再测，本批未改宿主。

## 复验

项目根目录，已有服务和本机 Playwright 1.65.2、Edge。PowerShell 如下。

```powershell
$env:PLAYWRIGHT_DIR='playwright'
node checks/phase6/traverse-stop15/run.mjs
```

若本地可以直接解析 playwright 则无需设置变量。默认写入项目 .local/15-3/ 的独立子目录，包含两份 HTML、截图和报告，控制台打印路径。添加 --evidence 才会更新本目录报告和截图。非零退出表示路径、得分、提示、配置、联网或页面异常等断言失败。显示时间受浏览器刷新边界影响，复验按阶段顺序和相对差异判定，离线与同手感网页允许 48 毫秒偏移。
