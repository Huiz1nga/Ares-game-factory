# 造场口袋工作室 · 第十五轮并行任务

**当前判断**　值得立项验证，先把创作、离线作品库、保存和分享做好。原生渲染只拿一个高频玩法作对照。统一作品配方、网页兼容和原生运行三个部分可分别演进，避免为 25 类玩法同时维护两份规则。

## 已交付

[Mac 工程包](../../output/交付/第15轮/Zaochang-iOS-Pocket-15.zip) · [浏览器实测页](../../output/交付/第15轮/雪峰巡灯-手机画质实测.html) · [实测清单](../../ios-lab/MEASURE.md) · [工程说明](../../ios-lab/README.md) · [设备传输回执](evidence/round15/ios-transfer.json)

[横屏网页实拍](../../ios-lab/Evidence/scene-844.jpg) · [窄屏网页实拍](../../ios-lab/Evidence/scene-320.jpg) · [停稳得分](../../ios-lab/Evidence/success-390.jpg)

来自 Windows 的证据包括 4 个自有样例、4 段真实录制、原规则 568 步逐帧比对、36 组雪峰巡灯玩法通关和 144 组序列化往返。四份网页都完成了收到七目标、改为三、下载并重开。运行软件模拟图形环境时出现过低帧率下倒退不足的问题，原始失败没有计成通过。改进后在默认浏览器模式重试了触屏与键盘。没有把桌面数据当成 iPhone 数据。

## 分工

Windows 侧造场继续做生产、原意核验和网页分享。独立项目 ios-lab 使用已有规则的副本和编辑部实录，未替换主平台的渲染器。此次工程包含 SwiftUI、WKWebView、JavaScriptCore、Metal、XCTest 与本地对比工具。只有雪峰巡灯提供原生绘图试验，其他三款使用本地网页。编译、模拟器运行和真机结果待 Mac 侧回传。

## 传递状态

北京时间 15:56 和 16:27 分别向同一账号、在线的 Ares 的 MacBook Pro 发送了 Zaochang-iOS-START-15.md 和 Zaochang-iOS-Pocket-15.zip。两次 Taildrop 均返回成功。后者为 8,544,230 字节，含 53 个文件，解压后重新生成的产物逐字节相同。摘要为 `5c656e064d47af4ecc1a28b0f9e8de985f99a577cbe5d1d543773a98233d4877`。按 [Tailscale 的 macOS 收件规则](https://tailscale.com/docs/features/taildrop)，收件目录为 ~/Downloads。

本机 Codex 可见 18 个 Windows 项目，另列的 ChatGPT 项目没有可选 Mac 主机。没有打开其他人的会话，也未迁移原任务。**传输成功不代表 Mac 侧已解包、已接单或已启动。** 当前无远端文件回读、模型回执或 Mac 构建结果。发给指定电脑的包内附有可选的本机启动脚本，要求现有 Codex 环境与 gpt-6.3-astra、ultra，无法确认时不降档。没有设置自启动、开端口或申请新权限。

在手机 Codex 远程页切到该 Mac，选 6.3 Astra Ultra 并在独立会话发送这一句即可开始。

> 请在 MacBook 的下载目录读取 Zaochang-iOS-START-15.md，把 Zaochang-iOS-Pocket-15.zip 解压到独立项目，先写 MAC-RECEIPT.md 确认接单，再按任务书编译、试玩并继续开发，返回工程路径和实测结果。
