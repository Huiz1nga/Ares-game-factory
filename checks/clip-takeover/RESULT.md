# 精彩瞬间接手验收

执行浏览器验收：

```powershell
$env:PW='playwright'
node checks/clip-takeover/browser.mjs
```

检查每条 `clip-01` 至 `clip-12` 的实际 MP4 播放和中段暂停。用当前视频秒数换算 `firstTick + 2 × floor(seconds × 30)`，再以冻结输入重放，核对接手的 tick、Canvas 和分数。

接手后检查方向与动作输入带来画面变化，重开得分回到 0，从头试玩 tick 回到 0。本测试只验证本机浏览器录制、接手和交互流程，不代表真人观看、分享或留存数据。

## 2026-12-15 首轮失败与复验

首轮发现 47361 的 MP4 响应无法让 Edge 在中段定位。12 条中有 11 条将 `currentTime` 写入中段后回到 `0`，页面会把“从这儿接手”错误地变成片段起点。

站点加入字节范围响应后，浏览器复验通过。12 条均实际播放、暂停、定位到中段，接手 tick 等于 `firstTick + 2 × floor(videoTime × 30)`，Canvas 已绘制，分数与冻结输入回放一致。接手后键盘输入改变画面，重开均回到 0 分，从头试玩均为 tick 0。

复验记录位于 `.local/clip-takeover/report.json`。本批中段分数依次为 `1, 2, 2, 1, 2, 1, 1, 3, 1, 1, 2, 2`。
