# 燃雪山脊六赛制编辑器

这是可移植的“看高光，做我的比赛”编辑器外壳。它把审核过的
`play.json.gz` 内嵌到单页中，并保留同一套菜单、接手入口、编辑卡、
实机片段和原创雪山画面。运行时不下载素材，不读取旧发行 ZIP，也不需要
打包器或 npm 依赖。

## 目录

- `editor.template.html` 是编辑器外壳。只有 11 个占位符，分别对应一个玩家包和十份媒体资产。
- `assets/` 是原始 JPEG 与 MP4。`assets.json` 固定每份文件的大小和 SHA-256。
- `build.mjs` 是唯一构建命令，使用 Node 内置模块。

资产来自已审核的《燃雪山脊》内部演示版本。游戏玩家包的授权、署名和第三方许可证须随游戏源码或发布清单一起交付。编辑器本身不允许把商业参考图、商店封面或用户个人数据打进成品。

## 在正式仓库的建议位置

```text
games/editor/
  assets/
  assets.json
  editor.template.html
  build.mjs
integration/alpine/versions/alpine-line/tour22-create/play.json.gz
```

从 `games/editor` 运行即可使用默认玩家包路径。

```powershell
node build.mjs
```

也可显式换入兼容玩家包和输出位置。

```powershell
node build.mjs ..\..\integration\alpine\versions\alpine-line\tour22-night\play.json.gz .\dist\燃雪山脊-摩托夜场.html
```

输入包必须是 gzip JSON，且只含 `asset_map`、`game_code`、`game_config`、`persistent_storage_config`、`game_metadata`、`task_plan` 六项。作品标识必须为 `alpine-line`，并且 `game_code` 要有 `window.run`。构建会核验每个媒体资产散列。已有不同内容的输出文件会被拒绝覆盖。

## 复验

本次抽取时，标准双板玩家包重建后的 HTML 与已验收版逐字节相同。

```powershell
node ..\editor-test\rebuild.test.mjs <已验收编辑器.html> <tour22-create play.json.gz> .\dist\checked.html
node ..\editor-test\replacement.test.mjs <tour22-night play.json.gz> .\dist\checked-night.html
```

第一个命令应输出 `byteIdentical: true`。第二个命令只验证玩家包替换、元数据和嵌入载荷一致。两者都不代表真实用户、真机性能或视觉验收已经通过。
