# Parabox 游戏接入样例 · 燃雪山脊

供消费端本地联调，作品标识 `alpine-line`。两版共用同一份游戏代码。无需登录。请在本地解压后使用。

- **直接玩**　打开 `demo.html`，点「出发」。左右控制方向，空格按提示操作，P 暂停。该文件便于单独试玩，不发宿主消息。
- **测切换**　在解压目录运行 `node compare.mjs`，用桌面 Chrome 或 Edge 打开终端打印的本机地址。已用 Node 24 验证。可用 `node compare.mjs 0` 自动选空闲端口，Ctrl+C 退出服务。
- **测接入**　查看 `events.d.ts` 和 `compare.html`。本文件说明此样例实装行为，平台字段与事件以双方最终合并的契约为准。只含两个玩家包，不含创作包或原始工程归档。

## 1　首轮验收

依次打开双板暮光 → 摩托夜场 → 双板暮光 → 退出。预期读取 2 个玩家包，收到 3 次释放确认，退出后页面内不再有游戏框。切回双板应恢复原始参数，从大厅重新开局。

| 版本 | 首项 | 场景 | 基准速度 | 门宽 |
| --- | --- | --- | ---: | ---: |
| tour22-create | 双板 | 暮光 | 22 m/s | 9 m |
| tour22-night | 越野摩托 | 夜场 | 18 m/s | 13 m |

两版均为 `course=tour`，36 道，过 21 道算完赛。旧源码说明的表格漏列 tour，当前以此处及玩家包为准。其他赛制见 events.d.ts。比赛结束时的花式分、时间和过门数分开记录。短练习不写正式成绩。

## 2　加载和实例

1. 从 manifest.json 取当前版本、大小和 SHA-256。宿主服务只提供首页和两个版本的 `play.json.gz`。示例按原始 gzip 字节读取并解压一次。若平台网关已解压，前端应直接读取 JSON。
2. 玩家包有 asset_map、game_code、game_config、persistent_storage_config、game_metadata、task_plan 六项。当前素材内联，asset_map 为空。校验作品号、版本及包内容后，向隔离 iframe 提供 window.gameConfig，再调用 window.run("play")。示例开 allow-scripts 和挑战文件下载权限，未授予同源。源码和创作包不参与首屏加载。
3. 本例消息只接受 event.source 等于当前 iframe.contentWindow、event.origin 为字符串 "null" 且 data.slug 为 alpine-line 的事件。这个来源值来自无同源权限的沙箱，不能单独用来认证实例。切换时按实例分开处理迟到回调。消息本身不含全局实例 ID，平台按作品号、版本和当前窗口关联。

## 3　消息清单

游戏回报包含 type、slug 和对应字段。方向按宿主视角说明。示例页演示切版与退出，其余控制项可由接入方经 postMessage 发送。

| 操作或命令 | 游戏回报 | 预期行为 |
| --- | --- | --- |
| 初始化、ZAOCHANG_HELLO 或 ZAOCHANG_PING | ZAOCHANG_READY | 返回 rules，大厅已就绪。可重复回报，不记为游玩。 |
| 点出发或 ZAOCHANG_RESTART | ZAOCHANG_STARTED | 返回 rules。重开开始新一局。 |
| ZAOCHANG_PAUSE、ZAOCHANG_RESUME | ZAOCHANG_PAUSED | 比赛中分别回 paused 为 true、false，同一局继续。 |
| 自然结算 | ZAOCHANG_END | win、timeMs（含罚时）、score、passed、course、ruleKey。客户端值仅供联调。 |
| ZAOCHANG_DISPOSE | ZAOCHANG_DISPOSED | 等待确认后移除旧框。示例 2.4 秒超时，清理并报错。 |
| ZAOCHANG_APPLY_RULES | ZAOCHANG_RULES_CHANGED 或 ZAOCHANG_RULES_REJECTED | 带严格递增正整数 requestSeq 和部分 rules。比赛中改动看 nextRules 和 pendingRestartKeys，下一局生效。 |
| 高光接手、换装 | ALPINE_PRACTICE、ALPINE_SPORT | 前者带 status 和 sport，后者报告当前 sport。详见类型文件。 |

## 4　还要一起确认的行为

- 分别统计首帧、可操作和实际开始比赛。当前没有专用首帧事件，READY 不能用来推算真实游玩。建议首次联调记录首个有效操作及对应状态变化。
- 同一实例暂停后可继续。切版再回来会重新载入。沙箱未注入 gameStorage 时用页内内存。跨实例保留个人最佳、断点续玩和跨账号隔离需另验，不能从参数恢复推断存档恢复。
- 请工程侧按作品及版本区分存储授权，验证旧包读取失败、当前包超时与错误恢复。先在测试环境通过一款实际游戏，再定线上资源地址和回退方案。本包不包含正式发布服务。
