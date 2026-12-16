# 第十六轮 · 渡口回放室

[试接手](http://127.0.0.1:47361/research/opensource/causal-replay16/lab.html) · [试承诺与线索](http://127.0.0.1:47361/research/opensource/causal-replay16/lab.html?case=story) · [单文件离线演练](offline.html) · [机器复验数据](verification.json)

**建议先接入两条检查。** 接手时以逻辑帧为坐标，同时核对已按住的键和下一帧的动作。恢复剧情时用稳定的动作标识重查当前条件，找不到原动作就停在选择前。下面是独立原创小模型的内部对照，没有改造场主线、旧索引或游戏存档。

## 一分钟可复现的差异

| 试法 | 观察 | 解释 |
|---|---|---|
| 选原版，拖到第 10 帧后 | 原输入和完整恢复停在 342 像素，漏按键停在 435 | 持续按住被误读为又按了一次，位置从第 11 帧偏移 |
| 切到第 17 帧后 | 存档已经不同，位置却始终相同 | 第 18 帧立刻松手。只比停点会漏报 |
| 切到改版，再回第 10 帧后 | 改版原输入停在 380，沿用旧档停在 361 | 正确复演也可能没进站。修改规则后要区分复演一致性与旧操作能否达标 |
| 先查秤单再见船长，交换一次顺序 | 先查有 3 个发船动作，后查只有 2 个 | 访问机会只有一次，签发时是否已查决定许可 |
| 合运许可到手，再答应果园独运 | 发船菜单只剩运水果 | 承诺排除了另两项，收益从可选两户 6 币转成一户 7 币 |
| 点「沿用第一项」再点「核对原动作」 | 两版各有 1 项。按位置会把运水果改成运书箱，按旧标识会要求重选 | 菜单长度相同不能证明玩家的决定仍然有效 |

## 原创实验的参数与覆盖

### 接手时机

[model.mjs](model.mjs) 的 `run` 固定计算 60 个逻辑帧，每秒 60 帧。帧 5 按下、18 松开、35 按下、48 松开，每帧只读最终按键电平。上升沿将当帧速度设为 18 或 19 像素/帧，更新位置后速度每帧衰减 1，最低为 0。第 60 帧须在 332–352 像素内停稳。两次原版划桨的位移为 2 × (18 + 17 + … + 1) = 342。改版为 380。全部为自拟数值。

`compare(k, boost)` 表示第 k 帧已经完成，从下一帧接手。每种速度遍历 0 至 60 共 61 个接手点。用等差求和独立核位置，用逐帧对象比较核位置、下帧速度、上帧按键和划桨次数。前缀输入仍提供物理按键电平。漏存模拟仅清掉上一帧的按键记忆。

| 路径 | 原版 18 | 改版 19 |
|---|---:|---:|
| 同版本完整存档与从头重算一致 | 61/61 | 61/61 |
| 漏存按键产生状态差异 | 26/61 | 26/61 |
| 其中产生可见位置差异 | 24/61 | 24/61 |
| 不核版本就接着用原版存档，发生差异 | 0/61 | 56/61 |
| 版本不同先重算，结果与当前版一致 | 61/61 | 61/61 |

四个事件丢失帧号并挤到第一帧时，本模型按最终电平读成松开，划桨 0 次。这是一个刻意的反例。完整存档仍需后续输入，不能从一个停点复原原操作。这里的前进步数不包含读取和反序列化成本，未测性能。只校验了封闭模型的规则标签，不提供外部存档载入或兼容保证。真实接入还需核对初态、随机数状态、计时、已发奖励和录制前缀。

### 承诺与调查

`trace(inputs)` 只从空白初态接收动作，`menu(state)` 给当前可用发船动作，`act` 会在执行时再核资格。准备动作含查秤单、见船长、两类互斥的独运承诺。普通单运 4 币，合运 6 币，独运承诺兑现 7 币，每局只发一次。先见船长时缺秤单，之后补查也无法补签。即使后来签了合运，先前承诺仍优先。局内不能反悔，试验工具撤一步只重算缩短后的输入串。

遍历全部 27 条合法准备前缀，得到 33 条可发船路径和 130 次无效输入，拒绝均未改状态。结算后重发任何动作都不再给币。4 种不同菜单按旧菜单、旧座位、新菜单交叉检查共 28 组，含自身对照。按序号恢复有 12 组动作换义、7 组座位消失，另 9 组仍在原位置。按标识恢复有 19 组仍可执行原动作、9 组必须重选。两组等长菜单依然换义。枚举计数没有真人频率含义。稳定标识本身也有前提，同一标识不能被复用来代表另一份承诺。

## 上游固定证据

### GGRS · 检查点和逐帧重演

[gschup/ggrs · 5ad0e634f](https://github.com/gschup/ggrs/commit/5ad0e634f98ddb7dd80aff9329a4b454e8945b45)　Georg Schuppe（Cargo.toml 署名）　[MIT OR Apache-2.0](https://github.com/gschup/ggrs/blob/5ad0e634f98ddb7dd80aff9329a4b454e8945b45/LICENSE#L1-L6)  
提交页列名为 multiemu contributors。仅核 GGRS 核心与文档，双许可可择其一。依赖、图标、示例媒体未采纳。包作者和当前修订提交者分别记录。

**原实现**　0.13.0 的默认帧率参数 60 帧/秒，预测窗口 8 帧，检查距离 2 帧。同步测试会在条件满足时加载较早状态并重新推进，保留相同帧的校验值作对照。同步测试要求检查距离小于预测窗口，不支持稀疏存档。官方源码注释建议比较校验值时距离至少为 2。循环由使用方驱动，不能推断设备渲染速度。

**迁移限制**　没有指定帧的状态单元时，源码的局部检查会通过。这不构成检验了那一帧的证据。状态需要覆盖会影响下一步的输入锁存、随机源、计时和已发奖励。

- `src/sessions/sync_test_session.rs`　[L119-L138](https://github.com/gschup/ggrs/blob/5ad0e634f98ddb7dd80aff9329a4b454e8945b45/src/sessions/sync_test_session.rs#L119-L138) · [L155-L167](https://github.com/gschup/ggrs/blob/5ad0e634f98ddb7dd80aff9329a4b454e8945b45/src/sessions/sync_test_session.rs#L155-L167) · [L203-L220](https://github.com/gschup/ggrs/blob/5ad0e634f98ddb7dd80aff9329a4b454e8945b45/src/sessions/sync_test_session.rs#L203-L220) · [L222-L246](https://github.com/gschup/ggrs/blob/5ad0e634f98ddb7dd80aff9329a4b454e8945b45/src/sessions/sync_test_session.rs#L222-L246)
- `src/sessions/builder.rs`　[L17-L19](https://github.com/gschup/ggrs/blob/5ad0e634f98ddb7dd80aff9329a4b454e8945b45/src/sessions/builder.rs#L17-L19) · [L424-L435](https://github.com/gschup/ggrs/blob/5ad0e634f98ddb7dd80aff9329a4b454e8945b45/src/sessions/builder.rs#L424-L435) · [L447-L456](https://github.com/gschup/ggrs/blob/5ad0e634f98ddb7dd80aff9329a4b454e8945b45/src/sessions/builder.rs#L447-L456)
- `docs/main-loop.md`　[L55](https://github.com/gschup/ggrs/blob/5ad0e634f98ddb7dd80aff9329a4b454e8945b45/docs/main-loop.md#L55)
- `Cargo.toml`　[L3-L4](https://github.com/gschup/ggrs/blob/5ad0e634f98ddb7dd80aff9329a4b454e8945b45/Cargo.toml#L3-L4) · [L8](https://github.com/gschup/ggrs/blob/5ad0e634f98ddb7dd80aff9329a4b454e8945b45/Cargo.toml#L8)
- `LICENSE-MIT`　[L1-L19](https://github.com/gschup/ggrs/blob/5ad0e634f98ddb7dd80aff9329a4b454e8945b45/LICENSE-MIT#L1-L19)
- `LICENSE-APACHE`　[L1-L3](https://github.com/gschup/ggrs/blob/5ad0e634f98ddb7dd80aff9329a4b454e8945b45/LICENSE-APACHE#L1-L3) · [L176](https://github.com/gschup/ggrs/blob/5ad0e634f98ddb7dd80aff9329a4b454e8945b45/LICENSE-APACHE#L176)

### Hollowmere Vigil · 选择承诺和回放恢复

[Omercanbasboga/hollowmere-vigil · b738ee79c](https://github.com/Omercanbasboga/hollowmere-vigil/commit/b738ee79cd5d22f2b7a39ab51625afa83585063e)　Omercanbasboga　[MIT](https://github.com/Omercanbasboga/hollowmere-vigil/blob/b738ee79cd5d22f2b7a39ab51625afa83585063e/LICENSE#L1-L21)  
提交页列名为 Omercanbasboga、claude。仅核 MIT 代码的条件和检查点。项目另列 CC0 与 CC BY 3.0 音频。音频、故事、图像、第三方解释器、角色与文本均不移入。

**原实现**　以一条优先级 120 的规则为例，需一次特定选择、echoes 至少 3、names_known 至少 5，单位为故事内计数。按优先级从高到低取首条全部条件满足的规则。选择后存状态与随机抽取记录。更新选项的局部路径会回放旧抽取值，抽取不足或选项数变化走异常回退。它核对数量，未据此证明项目实际会投错选项。

**迁移限制**　两个菜单的数量相同，含义仍可能变。跨版本不能靠旧索引自动选择。应保留稳定动作 ID，消失时停下重选。

- `src/rules/endings.js`　[L8-L9](https://github.com/Omercanbasboga/hollowmere-vigil/blob/b738ee79cd5d22f2b7a39ab51625afa83585063e/src/rules/endings.js#L8-L9) · [L23-L24](https://github.com/Omercanbasboga/hollowmere-vigil/blob/b738ee79cd5d22f2b7a39ab51625afa83585063e/src/rules/endings.js#L23-L24) · [L30-L38](https://github.com/Omercanbasboga/hollowmere-vigil/blob/b738ee79cd5d22f2b7a39ab51625afa83585063e/src/rules/endings.js#L30-L38) · [L41-L49](https://github.com/Omercanbasboga/hollowmere-vigil/blob/b738ee79cd5d22f2b7a39ab51625afa83585063e/src/rules/endings.js#L41-L49)
- `src/engine.js`　[L52-L64](https://github.com/Omercanbasboga/hollowmere-vigil/blob/b738ee79cd5d22f2b7a39ab51625afa83585063e/src/engine.js#L52-L64) · [L138-L155](https://github.com/Omercanbasboga/hollowmere-vigil/blob/b738ee79cd5d22f2b7a39ab51625afa83585063e/src/engine.js#L138-L155) · [L191-L197](https://github.com/Omercanbasboga/hollowmere-vigil/blob/b738ee79cd5d22f2b7a39ab51625afa83585063e/src/engine.js#L191-L197) · [L202-L205](https://github.com/Omercanbasboga/hollowmere-vigil/blob/b738ee79cd5d22f2b7a39ab51625afa83585063e/src/engine.js#L202-L205) · [L214-L225](https://github.com/Omercanbasboga/hollowmere-vigil/blob/b738ee79cd5d22f2b7a39ab51625afa83585063e/src/engine.js#L214-L225)
- `README.md`　[L37-L39](https://github.com/Omercanbasboga/hollowmere-vigil/blob/b738ee79cd5d22f2b7a39ab51625afa83585063e/README.md#L37-L39)
- `assets/CREDITS.md`　[L12-L17](https://github.com/Omercanbasboga/hollowmere-vigil/blob/b738ee79cd5d22f2b7a39ab51625afa83585063e/assets/CREDITS.md#L12-L17)

### The A11y Game · 证物改变操作菜单

[bolonio/thea11ygame · 8e9052368](https://github.com/bolonio/thea11ygame/commit/8e90523680a7a1626f9809eedf47b53a1f369f1a)　Adrián Bolonio　[MIT](https://github.com/bolonio/thea11ygame/blob/8e90523680a7a1626f9809eedf47b53a1f369f1a/LICENSE#L1-L21)  
提交页列名为 bolonio、claude。仅核 MIT 条件代码与配置中引用关系。没有采纳原始剧情、人物、翻译、声音、场景、素材或依赖。

**原实现**　所核示例第 419 行要求 1 项，第 528 行要求 2 项，后者分别引用第 102 行的物件线索和第 386 行的对话授予项。对话视图对必需集合做全部满足判断，重复收集不会增加同一 ID。无要求的选项直接可用。这里核的是呈现可用选项的条件，未证明前后两条收集路径一定互斥。

**迁移限制**　若只按已查总数开启，不相关线索也可能错误放行。客户端隐藏按钮仍需提交时再次验证。一次性签发和永久独运在本地演练另行设计。

- `src/components/game/DialogueView.tsx`　[L29-L34](https://github.com/bolonio/thea11ygame/blob/8e90523680a7a1626f9809eedf47b53a1f369f1a/src/components/game/DialogueView.tsx#L29-L34) · [L47-L63](https://github.com/bolonio/thea11ygame/blob/8e90523680a7a1626f9809eedf47b53a1f369f1a/src/components/game/DialogueView.tsx#L47-L63)
- `src/engine/reducer.ts`　[L37-L54](https://github.com/bolonio/thea11ygame/blob/8e90523680a7a1626f9809eedf47b53a1f369f1a/src/engine/reducer.ts#L37-L54) · [L65-L70](https://github.com/bolonio/thea11ygame/blob/8e90523680a7a1626f9809eedf47b53a1f369f1a/src/engine/reducer.ts#L65-L70) · [L82-L102](https://github.com/bolonio/thea11ygame/blob/8e90523680a7a1626f9809eedf47b53a1f369f1a/src/engine/reducer.ts#L82-L102) · [L104-L112](https://github.com/bolonio/thea11ygame/blob/8e90523680a7a1626f9809eedf47b53a1f369f1a/src/engine/reducer.ts#L104-L112)
- `src/engine/types.ts`　[L53-L64](https://github.com/bolonio/thea11ygame/blob/8e90523680a7a1626f9809eedf47b53a1f369f1a/src/engine/types.ts#L53-L64)
- `src/episodes/the-gathering/en.ts`　[L102](https://github.com/bolonio/thea11ygame/blob/8e90523680a7a1626f9809eedf47b53a1f369f1a/src/episodes/the-gathering/en.ts#L102) · [L386](https://github.com/bolonio/thea11ygame/blob/8e90523680a7a1626f9809eedf47b53a1f369f1a/src/episodes/the-gathering/en.ts#L386) · [L419](https://github.com/bolonio/thea11ygame/blob/8e90523680a7a1626f9809eedf47b53a1f369f1a/src/episodes/the-gathering/en.ts#L419) · [L524-L528](https://github.com/bolonio/thea11ygame/blob/8e90523680a7a1626f9809eedf47b53a1f369f1a/src/episodes/the-gathering/en.ts#L524-L528)
- `README.md`　[L93-L95](https://github.com/bolonio/thea11ygame/blob/8e90523680a7a1626f9809eedf47b53a1f369f1a/README.md#L93-L95)

## 官方说明与证据边界

- [Unity Input System 1.4.3 ReplayController](https://docs.unity3d.com/ja/Packages/com.unity.inputsystem%401.4/api/UnityEngine.InputSystem.LowLevel.InputEventTrace.ReplayController.html) 的逐帧播放方法要求帧标记，否则事件会集中进入首帧。输入系统的更新帧不能直接当作游戏逻辑步。这里额外模拟的最终电平取样属于本地设计，不推断 Unity 必然漏读按键。
- [Unreal Engine Replay System](https://dev.epicgames.com/documentation/unreal-engine/using-the-replay-system-in-unreal-engine) 使用 DemoNetDriver 传递的复制数据来重建事件。[Epic 的检查点说明](https://dev.epicgames.com/documentation/en-us/unreal-engine/demonetdriver-and-streamers-in-unreal-engine) 记述默认间隔 30 秒，以及录制体积与跳转耗时的取舍。该间隔不能换算成本模型的推荐值。复制数据播放与原始按键重演能回答的问题不同，两份引擎资料仅作交叉核对。
- 2026-12-15 两轮中英文公开 X 搜索，检查 `site:x.com inurl:status` 搭配输入回放、分支线索、GitHub、GGRS、Narrat、evidence unlock dialogue 等组合。未找到能对应本批原仓和固定提交的作者原帖，X 归因 0。未重试上批隔离的证物仓。GitHub 公开仓、提交页、许可及目标文件均另行核对。未执行上游程序，没有导入源码正文、对白、图片或音频。
- [GGRS 定位](proof-g.json)、[承诺定位](proof-h.json)、[线索定位](proof-a.json) 合计 18 份文本、39 处行链接，含实现 7、配置 1、许可 5、文档 3、包清单 1、素材声明 1。首次与再次核对摘要一致。记录原字节 SHA-256，blob 由 Git 文件对象格式本地计算。项目作者和当前提交列名分开。个别资源的许可只核项目声明，未复审每个第三方文件，全部排除。
- [records.json](records.json) 为可选索引补丁。与 472 仓按 GitHub 仓主和仓名忽略大小写排重，新增一个库、两款游戏的局部机制。现有查询接口内存合并预览 475 仓、510 条依据，固定实现仍为 450 仓，历次扩展 10 仓单列。没有新增三款交付游戏，未修改旧统计。

## 复验

在本目录执行。前两项离线只读，第三项使用已有本机服务核对正文并更新本目录截图，最后一项可选，只读核对本批公开来源。

```powershell
node build.mjs --check
node verify.mjs
python -B -X utf8 edge.py --service
python -B -X utf8 recheck.py --check
```

服务版只需同放 `lab.html`、`lab.js`。离线版只需 `offline.html`。两版由同一模型和交互生成，检查脚本核内容一致。Edge 159.0.4402.55 自动检查本机服务 [桌面](web.png)、[320 宽](web-small.png)、[故事直开](service.png)，本地单文件内容以 srcdoc 检查 [桌面](desktop.png)、[390 宽](mobile.png)、[320 宽](small.png)。检查滑块、换版、补选、独运锁定、撤销、重开、选项恢复与横向溢出。绿条为检查框架。**没有实体手机、真实玩家、实际引擎运行或跨设备录制数据。** 这些结果只适用于内部演练。
