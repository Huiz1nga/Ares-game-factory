# AE · 独立解压试用记录

2026-12-15 · 内部自造需求 · 未接触外部作者

**会用 Node 24、PowerShell 和 JSON 的同事可以独立完成制作、离线试玩和单项改版。** 收到单个分享网页的人也能离线改场景、下载、重新打开并通关。此次仅演练了两件小样和一条停止制作的需求。实际同事能否看懂建议、是否满意仍未知。

## 环境与边界

- 完整包 `造场-本地网页制作工具-研发内部-20261215.zip`，1,882,052 字节。解压前核对 SHA-256，结束时再次核对，均为 `5f16260837ed1511dff8f6118e106d69e11e7caf05f4174ebfe5d1cc475114cf`。
- 在单独的系统临时目录完整解压，进入 `zaochang-author`。仅按包内 START.md 和 production/authoring/SKILL.md 操作。Windows、PowerShell 7、Node v24.16.0。无安装步骤，无创作站点、第三方服务或账号依赖。
- 作品从本地文件打开。独立临时 WebView2 环境模拟离线，禁用缓存，阻断 HTTP(S)，确认浏览器报告离线。桌面 1350×900，模拟触屏 390×844。通过浏览器键盘、点击或触摸事件逐步操作并读画面，没有向游戏写分数、计时或状态。没有物理手机、第二台机器或真人参与。
- 为避免使用既有题目，没有运行内置例题或测试集。包中不含站点，本次没有做站点与命令行同方案的文件对比。下文“网页下载”专指独立 remix.html 内的按钮。

## 三个首答与决定

| 本次文件与原话 | 实际建议及边界 | 作出的决定 |
|---|---|---|
| idea1.json · 星露谷物语、纪念碑谷、蔚蓝 | 原顺序。玩法为联想，采果、榨汁、交订单，没有种植和农时。画面冷光柔彩和灵敏手感标为有局部依据。 | 选采果加工，先交小单。生成《松岚风车集》。 |
| idea2.json · 转动几块弯镜，让一束光沿管道点亮终点。 | 建议逐块转动石片，光路接到灯才计分。玩法为联想，画面与手感沿用建议值。默认参考依次为神秘海域 3 德雷克的诡计、赛博朋克 2077、极品飞车 热度。 | 接受固定管路点灯的小样范围。生成《夜城星灯局》。没有验证镜面光学。 |
| idea3.json · 想和朋友一起开一家烘焙铺，轮到谁就接单做面包。 | 返回 clarify，提示只有一套玩家输入。问“要把这一步做成一局吗？”，唯一选项为“看时限派两艘飞艇送货”。 | 烘焙、轮流操作两个核心意图都未落实。保留未确认状态，无确认指纹可用，未选飞艇，未制作。 |

前两条首答直接进入 review。我在看到作用、代价、默认值和缺口后选取上述动作，再用对应 review 制作。未换位、未代填澄清答案、未使用部分制作开关。每次生成的收据里短操作诊断均为 observed，主动输入得分也都为 0。下列通关结果来自另行实玩。

## 实玩与复验

**果汁店**　首局无果先按右和空格，未得分。等至收市，显示“还差5单”。点“再来一局”，按空格、右、空格、右、空格，交首单后 1/5、10 币。此后左两次回采果，等树上原料足够，重复小单。逐单观察到 2、3、4、5，结算 27 币。再来一局回到 0/5、5 币、0 苹果、0 成品，画面显示 89 秒。[桌面结算](fruit-late.png)

触屏先点灰色“榨汁”，两次新开局均未见缺料解释。改用屏幕方向键选榨汁并按确认，显示[还缺 2 份苹果](touch-wrong.png)。随后用屏幕方向键和确认完成 5/5，触摸重开回到 0/5。重开后按采果、榨汁、交单的正确顺序直接点画面也能交出 1 单。缺料时两种入口的反馈有差别。

**星灯局**　起始 21 步、5 盏灯，向左选固定光源按空格，提示固定格不耗步，仍有 21 步，向右回起始格。下表从默认选中的底行第二格开始。数字为当前格连续按空格的次数，箭头每次移动一格。点“开始试玩”后按下列顺序操作。

| 操作 | 实际累计亮灯 |
|---|---|
| 2 ↑ 1 ↑ 3 → 2 | 1/5，余 13 步 |
| ↓ ↓ 3 → 2 ↑ 1 | 3/5 |
| → 1 → 1 ↑ 1 | 5/5，余 4 步，挑战完成 |

命令行从原件配方锁玩法和操控，只将世界从 neon 改为 alpine。旧 review 配新输入退出码 1，提示“本次方案尚未确认或已经改变，请重新查看制作单。”，没有创建输出目录。重新检查并确认才生成《雪峰星灯局》。配置其余六项保持 circuit、sweep、snap、normal、42、5。画面标为“由你指定”。changed 为空只表示没有换位，读者需另看 config 和 rows 确认手改。

| [夜城固定版，余 13 步](city-progress.png) | [雪峰固定版，余 13 步](snow-progress.png) |
|---|---|
| ![夜城第一盏灯](city-progress.png) | ![雪峰第一盏灯](snow-progress.png) |

可见摩天轮、霓虹轨道换成雪峰、灯塔、松林，两格障碍也换了图案。棋盘、选格与已通路径在同一步一致。上述三段在夜城固定版、雪峰固定版和接收方实际下载的雪岭分享版上均完成。夜城和接收方各按“再来一局”后归零并恢复 21 步。未量化掉帧和响应延时。

**单文件交接**　另一空白离线环境打开夜城 remix.html，只选“场景 → 雪岭晨光”，核对逐块转动、灵敏、标准未变，点“下载我的版本”。在新的空白离线环境仅打开下载目录中的 `zaochang-remix-circuit-b2f627ca.html`，核实仍是雪岭且可编辑，完成上述三段。[下载件结算与右侧设置](received-win.png)

## 文件一致性

三份命令行输出的 play.html、remix.html、recipe.json、production.md 分别与其 receipt.json 的 SHA-256 相符，共 12/12。每份 humanAcceptance 为空，未发布、无付费模型调用。

| 分享页文件来源 | 字节 | SHA-256 |
|---|---:|---|
| 夜城命令行原件 | 387463 | `bfaacc13bc3f779cb26bc9b4da1852a76dfa640c0d7c3efa99079f2c9c264cb0` |
| 夜城页面不改直接下载，或改后复原再下载 | 387501 | `cd6a844e4e93d8a6f8822f62fc3d93c3c714ae7956bb8d700dfb982a49b331b3` |
| 雪峰命令行原件 | 387465 | `0851dc1cc0b1d2ebdc4c25be20580bfa0c1794c4e27cf60e5c0f0eabebfcac96` |
| 夜城改雪岭后下载、雪峰直接下载、接收方不改再次下载 | 387503 | `8186666eee4b8429a8c5982f973b9487cf5ca4d26ba65b912fdb5d474a57a917` |

两种场景中，网页重导出都比各自命令行原件多 38 字节。同场景的各条网页下载路径字节摘要一致。原收据仅能核对原件。没有读代码推定差异原因，也没有发现这 38 字节造成上述关卡的行为差异。

## 独立复现的最短步骤

在全新目录中把包解压到 unpacked，进入 unpacked/zaochang-author。以下命令写入其上两级的同一试用目录。输出目录不能预先存在。每次 inspect 后先查看方案，以下 make 只复现本次已明确选取的小样。

~~~powershell
node -v
$cli = 'production/authoring/cli.mjs'
'{"version":1,"references":["星露谷物语","纪念碑谷","蔚蓝"]}' | Set-Content ../../idea1.json -Encoding utf8NoBOM
'{"version":1,"idea":"转动几块弯镜，让一束光沿管道点亮终点。"}' | Set-Content ../../idea2.json -Encoding utf8NoBOM
'{"version":1,"idea":"想和朋友一起开一家烘焙铺，轮到谁就接单做面包。"}' | Set-Content ../../idea3.json -Encoding utf8NoBOM
$p = node $cli inspect ../../idea1.json | ConvertFrom-Json
$q = node $cli inspect ../../idea2.json | ConvertFrom-Json
$p, $q | ConvertTo-Json -Depth 15
node $cli inspect ../../idea3.json
~~~

第三条应停在澄清。确认前两条后执行。

~~~powershell
node $cli make ../../idea1.json $p.review ../../work1
node $cli make ../../idea2.json $q.review ../../work2
[ordered]@{
  version = 1
  base = (Get-Content -Raw ../../work2/recipe.json | ConvertFrom-Json)
  locked = @($true,$false,$true)
  manual = @{world='alpine'}
} | ConvertTo-Json -Depth 20 | Set-Content ../../edit.json -Encoding utf8NoBOM
$edit = node $cli inspect ../../edit.json | ConvertFrom-Json
$edit | ConvertTo-Json -Depth 15
~~~

核对雪岭与锁定项后执行，打开各输出目录中的 play.html 和 remix.html。只给接收者分享版单文件即可重现上面的离线操作。

~~~powershell
node $cli make ../../edit.json $edit.review ../../edited
foreach ($d in 'work1','work2','edited') {
  $r = Get-Content -Raw "../../$d/receipt.json" | ConvertFrom-Json
  foreach ($pfile in $r.sha256.psobject.Properties) {
    $h = Get-FileHash -Algorithm SHA256 -LiteralPath "../../$d/$($pfile.Name)"
    "$d $($pfile.Name) $($h.Hash -eq $pfile.Value)"
  }
}
~~~

## 建议总控接入

1. **先问清共同游玩。** 当唯一建议连动作和对象都不相符时，先问“两个人必须在同一局轮流接单，还是各自玩一份也可以？”保留烘焙原意，不默认接受飞艇替代。
2. **把改版和验件说清。** 制作单单列“改了画面，未换位”。分享说明标明原件收据的适用范围，需要校验下载件时给出该次下载的摘要。建议在 START 中附上最小自写 JSON 配合 PowerShell 7 的命令，避免同事误以为要从平台仓库启动。
3. **统一缺料反馈。** 直接点未解锁的工位时同样提示还差多少原料和下一步。用零苹果点榨汁，再以方向键选中确认作对照。

