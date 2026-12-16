# 山地赛事工坊　｜　造场本地样例

`production/mountain` 是独立目录。工程约定造场平台与燃雪山脊两个项目位于同一级。平台上一轮的线上包、原版游戏源文件和已交接 v1 的三个压缩文件不参与写入。无需云端模型、密钥或游戏素材服务。

## 用户体验

- [打开赛事工坊](../../output/交付/技术对齐-1216/一山四项-赛事工坊.html)。运动、路线、光照和难度是初始选择。微调可改基准速度与门宽，只有山脊闪降可改门数。翼装专场会收起不适用的地面路线。
- 先调参数，再点「生成新试玩」。若前一局已开赛，会询问是否结束。尚未应用的参数不能下载。点「保存设置」产生六字段 JSON，点「导出游戏」产生独立 HTML。与官网对接前，所有文件只留在本机。
- [设备复测](../../output/交付/技术对齐-1216/燃雪山脊-设备复测.html)按浏览器呈现的游戏帧累计滑行时间。用户进入后台、暂停或返回大厅会结束当前采样段。没有主动采集手机型号或传感器信息。每个版本的计时结果始终需要团队再核实。

## 构建与回归

需要 Node.js 24，独立雪山项目已有锁文件对应的 esbuild 和 Playwright，Windows 已有 Edge 与 Chrome。必须先取得经过审核的原始输入。构建工具核对 player/full 与四张原始截图的 SHA-256，拒绝其他输入。工坊的导出功能只组合内置程序和经校验的六项参数，不执行用户导入的源码。

从造场平台工程根目录运行下列命令。

```powershell
node production/mountain/build.mjs
node production/mountain/matrix.mjs
node production/mountain/check.mjs maker03 desktop
$env:GAME_CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe'
node production/mountain/check.mjs maker03 phone
Remove-Item Env:GAME_CHROME
node production/mountain/check-field.mjs field02
node production/mountain/check-field.mjs field-long 602
```

模拟器依赖统一的进程像素比和触控上下文像素比。两种比例不同会导致跨进程画框误报宽度减半，且触控落点偏移。回归会同时验证内外宽高。设备表的“电脑或触屏模拟”避免把浏览器自动化误记为物理设备。工坊与手机页面可直接离线打开。演示的 9.65 秒八门挑战使用宽门，方便开会时快速复演。

## 工坊到二创三包

[二创交接](二创交接.md)介绍标准目录。生成新版本需要固定 v1 全量包、工坊保存的设置、已批准的构建依赖。下例使用实际试玩工坊产生的两个文件。脚本还原到本机独立临时工作区，逐字节验证后再写入版本路径。它不执行传入的 HTML。

```powershell
$env:RANKING_BROWSERS='1'
node production/mountain/remix.mjs ../燃雪山脊/qa/maker03/desktop/blue.json output/交付/技术对齐-1216/山地赛事二创/versions/alpine-line ../燃雪山脊/qa/maker03/desktop/blue.html
```

`compare.mjs` 的散列锁定本轮原版与八门样例。切换其他项目先单独复核新的输入，切勿沿用原版判定。原版三个文件需在 `versions/alpine-line/v1`。同级存放独立版本、compare.html、compare.mjs 和二创说明。运行 `node production/mountain/check-compare.mjs` 核实这一对实际交付件的切换和服务范围。

`handoff.py` 只用于此次证据汇编，依赖已生成的 maker03、field02、field-long 与两组版本数据。所有验证用本机目录，交付 ZIP 内剔除了测试机路径。交付包中的复建无需访问原项目目录。

## 已知边界

固定运动规则可以重组，未接自由文本模型生成任意新运动。独立演示页的四卡与五个出发点属于观众入口，不写入竞技版本。个人存档、浏览器间本机计时榜、正式账号的服务端存档是不同范围。视频导出用独立游戏页面完成，隔离沙箱不开放下载权限。未用实体手机验证，也未替产品审核人更新验收表。
