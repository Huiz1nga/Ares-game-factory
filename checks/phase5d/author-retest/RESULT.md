# 工作台自定功能复测 · P 批

**原三项风险均通过复测。** 四条实际页面路径共 68 个界面状态、46 份配方记录。新增的手机和桌面手感下拉对照均保留先前的紧凑速度。未发现新的状态丢失或页面脚本异常。

采集于北京时间 2026-12-15 04:06:14 至 04:06:33，基线 `d82e151` 加现场改动。`app.mjs` SHA-256 前缀 `a5e45f872c48`，`intent.mjs` 前缀 `b3076a74bd5a`，`studio/highlights/share/index.mjs` 前缀 `44666a54f96a`。十个关键文件采集前后未变，每条路径实际加载的受检文件均与磁盘散列相符。`previous.json` 记录本轮开始前 N 批目录的 50 个文件散列，复测结束逐一核对一致。

## 实测链路

|视口|操作和对照|实际结果与证据|
|---|---|---|
|320 × 640 触控|驾驶中将手感设为平顺、紧凑，玩法切到节奏演奏，重新打开自定手感。先不动选项，再只改「操作响应」为惯性。两条路径均切到折返跳跃。|[未更改](tiny-untouched.jpg)时提交禁用，关闭后版本和配方不动。[仅改响应](tiny-newSpeed-pending.jpg)时拍速框禁用，保存 `~weight.quick`，刷新后仍在。[跳跃惯性](tiny-withNewFeel.jpg)和[跳跃平顺](tiny-after.jpg)均显示 112%，两份配置仅 `feel` 不同。撤销、重做及[断网 HTML](tiny-withNewFeelOffline.jpg)与配方一致。|
|390 × 844 触控|玩法、画面、手感逐项自定。将导入按钮滚到屏幕中部，导入首项无效的配方，随后再导入正确版本。|[错误提示](phone-invalid.jpg)自动进入视口，旧版未丢，文字两行纵向约 13 至 53 像素。[正确导入](phone-imported.jpg)也可见。复测记录真实文字行框和遮挡，提示容器顶缘有约 0.016 像素的滚动舍入，文字完全可见。三项自定、取消编辑、关闭对照、刷新后重做和离线导出仍通过。|
|1366 × 850 桌面|使用 N 批记录的原分享链接，分别只切玩法变体、只改路线编号、两项都改，然后将变体自定回原参数。另从已保存的改版切到固定拍速，只将平顺换为灵敏，再回驾驶。|依次为[已改玩法](share-sameEngine.jpg)、[已改路线](share-onlySeed.jpg)、[两项](share-both.jpg)。[同参数自定](share-returned.jpg)明确显示「试玩参数相同 · 玩法由你指定，可存配方」，保留自定归属，不重复保存改版。[回到驾驶](share-deskReturn.jpg)仍是 `~snap.quick`、112%，三次撤销回到改版配方。已有分享、错误链接恢复、制作单和断网可改版均通过。|
|360 × 740 触控|主稿撤销后另开样片，调整玩法、刷新、回主稿重做并后退。再从缺少玩法依据和缺少参考两种状态操作。|[主稿](sample-mainAgain.jpg)保留重做分支，[样片](sample-back.jpg)保持单独版本。无依据时可明确自定，缺失作品时阻止导出，空搜索可取消。|

## 复验

项目根目录执行 `node checks/phase5d/author-retest/verify.mjs --strict`，本次退出码 0，`findings` 为空。校验程序会在旧证据变化、现场受检文件变化、配置不一致或上述风险再次出现时返回非零。四份 JSON 保留每一步的可见文字、几何位置、下载配置、选择来源、模块摘要及时间。

以下命令用本机已安装的 Chrome 和 Playwright 重采本目录证据。只读现有 47361 服务和 N 批旧链接，不改原证据或产品。临时浏览器目录及下载均留在本轮目录下，运行结束清理浏览器临时文件。

```powershell
$env:PW=(Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
foreach ($suite in 'phone','tiny','share','sample') {
  node checks/phase5d/author-retest/audit.mjs $suite
  if ($LASTEXITCODE -ne 0) { throw "采集失败 $suite" }
}
node checks/phase5d/author-retest/verify.mjs --strict
```

范围限 Chrome 159 隔离上下文的内部合成操作。手机用触控视口模拟，未覆盖实体设备、其他浏览器或系统原生下拉菜单绘制。112% 依据页面、运行配置和下载文件核对，未测量真实音乐播放速率。
