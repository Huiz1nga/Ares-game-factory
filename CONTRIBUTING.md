# 一起开发造场

负责人从仓库的 [Settings → Collaborators](https://github.com/alonessares-bit/Ares-game-factory/settings/access) 邀请同事的 GitHub 用户名。同事接受后就能读写。个人账号下的私有仓库不适合给只需要看演示的人开权限，演示可单发通过验收的离线文件。不要分享个人凭据。

## 接任务

1. 先按 [README](README.md) 启动，跑 `npm run check:team`。Issue 写下给谁解决什么问题、操作步骤、预期结果及可观察的失败条件。
2. 从最新 main 建分支。平台、玩法、素材各自标出改动范围。一个任务由一人负责合并，同一二进制不要并行覆盖。
3. 提交改动和对应测试。提交前检查 `git status --short` 与 `git diff --cached --stat`。任何凭据、真人会话、私有留出题、浏览器数据、个人安装目录都留在仓库外。
4. 提交草稿 PR，附复现命令、前后对比、验收记录、未测设备与回退方式。找另一位同事从干净目录重跑。团队约定经审阅后合入 main，分支保护需另行配置。

```sh
git switch main
git pull --ff-only
git switch -c codex/topic
# 修改后只暂存此次任务涉及的文件
git add -- path/to/changed-file
git diff --cached --stat
git commit -m "描述可观察的变化"
git push -u origin HEAD
```

## 素材与版本

- 新增资产应记录作者、来源、可使用范围和许可证位置。先暂存确定要交付的资产，再运行 `node tools/assets.mjs --write` 并检查、提交清单。不要导入商业游戏的模型、贴图、音轨或未授权素材。
- 新版换版本号，保留上个版本的玩家包和散列。模型、大型原片、完整录屏等增长快的文件在私有对象存储按版本保存，仓库留下载说明、校验值和可用的最小样本。不要把缓存、构建输出或其他仓库直接打进来。
- 发现泄密立刻撤销相关凭据，暂停分发并通知负责人。发现玩法回归则用新提交回退，保留失败证据，不改历史测试成绩。
