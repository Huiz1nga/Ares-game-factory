# 工作台「自己设计」产品验收 · N 批

采集于北京时间 2026-12-15 03:59:40 至 04:00:01，基线 `d82e151` 加现场未提交改动。页面显示 3341 款、23 种玩法。`app.mjs` 摘要前 12 位为 `b91fa6df5a37`，`intent.mjs` 为 `83b9045948a7`。四份记录均保留七个关键模块的 SHA-256，采集前后相同。

本机 Chrome 独立临时上下文，三个触控模拟视口和一个桌面视口。使用页面按钮、原生选择框、文件选择器、下载和浏览器导航。未注入存档或替换页面，未访问外网。4 条路径共 61 个界面状态、35 份实际下载的配方记录，未捕获页面脚本异常。以下是内部合成检查，未做真人、物理手机、跨浏览器或盲评验收。原生系统下拉弹层未做像素评估。

## 1 · P1　固定拍速下直接应用会丢掉之前的速度选择

320 × 640。打开 `/studio/forge/?mode=drive`，手感选自己设计的平顺、紧凑。玩法改为节奏演奏的左右轨音符。再开修改自定手感，不改选项，直接点「应用到这一局」。最后把玩法改成平台跳跃的折返摘星。

- 音游遵循固定拍速，这一步符合预期。此时弹窗只显示平顺、按乐曲拍速，速度下拉禁用，应用按钮却可点。确认后多出一个历史版本，手感从 `~flow.quick` 改为 `~flow.standard`。转到跳跃后速度是常速。
- 对照路径退回两步，省掉这次无改动的确认，直接换到相同跳跃。三款、玩法、画面、难度、路线和目标均相同，手感保留 `~flow.quick`，界面显示常速的 112%。可撤销恢复。风险在于看不见的速度偏好被改写，音游本身并未加速。
- 建议检查 `studio/forge/intent.mjs` 53、61、67 行。固定拍速时用当前可编辑项判断有无变化。无变化禁用提交，未开放的时间选项保留旧值或明确提示会清除。
- 证据见 [未操作的弹窗](tiny-untouched.jpg)、[直接应用后切回跳跃](tiny-latent.jpg)、[不作确认的对照](tiny-after.jpg) 和 [tiny.json](tiny.json) 中 `extra.untouched`、`receipts.beat / noInput / latent / after`。另测在引导第 2 步关闭，配方完整保留。未发现页面横向越界。

## 2 · P2　手机导入失败的提示在视口外

390 × 844。弯道驾驶起步，三项依次设为 `~deduce.switch`、`~ink.paper`、`~weight.relaxed`。导出配方，将首项替换为不支持的 `~missing.no`。滚到「导入配方」位于视口中部，导入修改后的本地文件。

- 1.1 秒后按钮位于纵向 400 至 444 像素，错误提示位于 −141 至 −97 像素，原地看不到结果。手动滚回上方才看到失败信息。旧配方完整保留。建议将导入结果放在按钮附近或确保错误提示进入视口。`app.mjs` 23、690 行目前只更新顶部状态栏。
- [原地截图](phone-invalid.jpg)、[滚回顶部](phone-foundError.jpg)、[phone.json](phone.json) 中 `steps.invalid.rects` 和 `receipts.invalid` 可复查。
- 三步自定后原三款 ID 均保留，三行及[展开说明](phone-explain.jpg)能辨认自定归属。[参考组合](phone-all.jpg)下撤销、刷新后重做、关掉未提交的弹窗、关闭对比、导入正确配方均还原选择。离线 HTML 断网打开，配置与下载配方一致，文件 SHA-256 匹配。

## 3 · P2　分享页把参数一致写成了「原版配方」

1366 × 850。在已有驾驶原片的改版入口进入，链接见 [share.json](share.json) 的 `extra.path`。先从连续反向弯改为大弧过门，再用「修改自定玩法」选回连续反向弯。两次都用自己的设计提交。

- 原始 `drive.switch` 来自档案，返回后 `~drive.switch` 为作者设计，运行参数相同。标题和右栏标注「自定试作」「弯道驾驶 · 自定」，上方却写「原版配方」，保存改版禁用。尚未丢失下载配方。即使不收录参数相同的改版，也建议写明「试玩参数与原版相同，玩法由你指定，可存配方」。
- 仅切换同类玩法变体时，也会同时看到「玩法已改为你的设定」和「已改 路线」。`studio/highlights/share/index.mjs` 80 至 87 行只比运行参数，将 `pattern` 和 `seed` 合并成路线。`studio/forge/app.mjs` 265 行把无参数差异直接解释成原版。建议区分玩法变体、路线编号和归属。
- [同类变体](share-sameEngine.jpg)、[返回相同参数](share-returned.jpg)及 `receipts.old / returned` 可复查。另测三项实际改动后保存、还原原版、撤销、从「我的改版」继续编辑、错误链接均保留应有配方。制作单三处标明自定，[可改分享版](share-portable.jpg)在断网环境打开且配置一致。

## 4 · 样片、缺项与非传统游戏参考未见阻断性问题

360 × 740。主稿改两次后撤销一步，进入公开样片 `/studio/forge/?sample=t01a`，另定玩法后刷新。回到工作台仍是主稿第 2 / 3 版，可以重做。浏览器后退又回到修改过的样片。该记录见 [sample.json](sample.json) 的 `receipts.main / mainAgain / redone / edited / back`。

补查百科中无玩法候选的桌面伴侣类条目。页面明确标注缺少操作依据，未把建议算成原作玩法。自定建造后可导出。无效作品 ID 仍留空，其他槽自定不能绕过缺项直接导出，空搜索有恢复入口。证据见 [依据不足](sample-unsupported.jpg)、[画面缺位](sample-stillMissing.jpg)、[空搜索](sample-unknown.jpg)。此处没有推断桌面伴侣都是非游戏。非试玩状态也检查了来源说明、制作单、保存和错误提示。

## 复验

项目根目录运行 `node checks/phase5d/author-desk/verify.mjs` 可核对已保存的状态和配方。默认输出复现问题，`--strict` 会在存在上述风险或现场模块变化时返回非零。现场若已更新，重采会替换本目录同名证据。需要本机已有的 47361 服务、Chrome 和 Playwright，无需安装或开端口。

```powershell
$env:PW=(Resolve-Path "$env:USERPROFILE/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright").Path
foreach ($suite in 'phone','tiny','share','sample') {
  node checks/phase5d/author-desk/audit.mjs $suite
}
node checks/phase5d/author-desk/verify.mjs --strict
```
