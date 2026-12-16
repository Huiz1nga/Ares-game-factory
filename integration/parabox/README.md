# Ares → Parabox 自动交接

把 Ares 的游戏源码转为三个真实可运行的玩家包，按 Parabox 的[平台清单草案](https://github.com/megaCooker/parabox-monorepo/blob/94a33f85a3881fd1f401de35468e866f23930342/docs/drafts/game-manifest.schema.json)分别校验。每个游戏一份清单、两个启动入口。[试玩方法和行为表](HANDOFF.md)说明重开、返回、完成条件与存档范围。平台团队仍需审核适配器登记、实际 Feed、账号和上线行为。

## 从干净目录开始

以下命令在 Ares 根目录执行。使用 Node.js 24、npm、Git 和 Chromium。需要完整提交历史以核实子模块没有倒退。节省空间可以使用 `git clone --filter=blob:none --sparse`，再执行 `git sparse-checkout set games/flagships integration/parabox`，保留根目录依赖锁文件。

```sh
npm ci
npx --no-install playwright install chromium
npm run parabox:prepare
```

已有 Chrome 时可将环境变量 `GAME_CHROME` 设为其可执行文件，跳过浏览器下载。Windows PowerShell 可用 `npm.cmd` 和 `npx.cmd`。每次会用三个游戏各自的锁文件重装其开发依赖。请在独立检出目录运行，避免与同目录的开发服务争用依赖。雪山跨浏览器成绩榜为额外可选测试，在具备 Chrome 和 Edge 的环境中设置 `RANKING_BROWSERS=1` 启用。

| 根目录命令 | 行为 |
| --- | --- |
| `npm run parabox:check` | 本地开发自测，允许未提交改动。记录 Git 状态，不生成跨仓补丁。 |
| `npm run parabox:record -- <kit目录>` | 将当前干净提交的实际浏览器验收记录转为可审阅的 `runtime-baseline.json`。只更新本地文件。 |
| `npm run parabox:cloud` | 云端运行规则与契约测试，重建玩家包并核对实玩基线。不能替代真机测试或用于提交 PR。 |
| `npm run parabox:candidate` | 校验干净的当前提交，生成候选补丁。尚未发布到 Ares main 时仅供预演。 |
| `npm run parabox:prepare` | 校验已发布的 Ares main，重建交接包和补丁，只读访问两个远端。 |
| `npm run parabox:verify -- <解压目录>` | 对照当前草案校验三份清单和玩家包，不执行其中的游戏。 |
| `npm run parabox:submit` | 获得授权后重新验收，向 Parabox 推送独立分支并向 uat 发起草稿 PR。需要该仓库的 Git 推送权限，以及已登录且可创建 PR 的 GitHub CLI。 |

## 自动运行与交付物

GitHub 托管运行器不承担高画质 WebGL 试玩。云端单独核验每个原始压缩包，再比较解压后的完整 JSON、适配器源码、宿主编译结果和测试脚本，避开 gzip 系统标记的差异。任何变化都会阻止生成云端交接包。更新基线时，先在有 WebGL 的机器上从干净的游戏变更提交执行 `npm run parabox:check`，查看该轮截图，再执行 `npm run parabox:record -- <该轮的kit目录>`，审查基线差异并提交。云端报告使用不同的格式标识，提交 Parabox 前仍须本机重新实测。

[GitHub Actions 工作流](../../.github/workflows/parabox.yml)在指定的游戏、联调代码或依赖变更推到 Ares main 时运行，也可从 Actions 手动启动。工作流只读，生成候选文件供下载，不需要 Parabox 的写权限。非 main 分支的补丁仅供预演。CI 不会代替维护者合并或部署。可在[工作流运行记录](https://github.com/alonessares-bit/Ares-game-factory/actions/workflows/parabox.yml)查看实际运行结果。

每轮写入独立的 `.local/parabox/<提交前缀>-<随机后缀>/`，不覆盖上轮。交接时先确认 `complete.json` 和 SHA-256，失败轮次留有 `failed.json`，不得作为交付版。ZIP 不包含原始工程、凭据或上传权限。

- `kit/index.html` 可双击离线运行，`kit/host.html` 通过 HTTP 按需读取清单和玩家包。
- `kit/verification.json` 记录 Ares 提交、Parabox 规范来源、测试范围和每包 SHA-256。本机实测时 `evidence/` 保留画面，云端报告另附实际验收的来源提交。
- `proposal/report.json` 记录旧引用、新引用、主仓基线和提交状态。仅需更新时才生成 .patch 文件。补丁只修改 `ares-game-factory` 的 gitlink，普通克隆仍无需下载游戏。
- 维护者可在 Parabox 新建自最新 main 的任务分支，核对基线后用 `git apply --check --index <补丁路径>` 和 `git am <补丁路径>` 应用，再走 `uat` 验收。不要把 ZIP、截图或整个子仓提交给 Parabox。若 main 已变更，先重新生成，避免覆盖同事的新引用。

## 发布和回退

1. 先检查 Parabox 最新 main 的清单 Git 对象是否仍为 `270116c6bcee8b2ba690ca79ee655216145258e9`。未知版本中止。若只做离线规范复核，可设置 `PARABOX_REPO` 指向已有克隆，使用其 `origin/main`，需自行保证该引用新鲜。实际提案始终查询远端。
2. 重建游戏，核验六字段、配置、资源路径、压缩包散列和解压大小。发行 ID 含玩家包内容散列。通过离线入口和本地 HTTP 复测切换、暂停、继续、重开、释放、机甲战败、触控视口及坏包恢复。没有替换 Parabox 的 Ego Lite 验收。
3. 在临时克隆中生成差异并在第二份克隆试应用。地址、路径、分支、历史或提交不匹配时停止。默认不推送。提交模式限定 `megaCooker/parabox-monorepo` 的 `codex/ares-pin-…` 分支和目标 `uat`。若 CLI 提示推送成功但 PR 创建失败，应先查已有分支，避免重复发送。
4. 上游验收或部署失败时保留原版。未合并的草稿可关闭。已合并时由维护者从最新 main 建回退分支，恢复上一个已知良好的引用并经 uat 复验。工具会拒绝自动降级。

版本报告用于复现本次验收，不是数字签名。发布方应从已审核的 Ares 提交独立复建，平台需独立管理可信资源目录、授权和发布审批。
