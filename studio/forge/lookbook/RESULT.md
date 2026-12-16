# 一局两景 · 四类玩法的第二套构图

双击[离线试玩页](index.html)即可比较。上方或左侧是可操作的画面，另一幅同步显示另一套构图。点「互换构图」保留当前进度。暂停后也可切换，便于细看正在发生的动作。另有[原取色簿](prototype.html)，用途是核对来源和首帧颜色，独立保留。

**建议先把纸景作为收集和潜水的可选项，沿用现有构图作为默认。** 素材来自项目已有的 [scene-craft](../scene-craft/index.mjs)，采用 Canvas 绘制。纸景替换天际线、桌面、海床和中景，沿用同一套角色、交互物件、碰撞、镜头和画法。没有引入外部图片或商业角色。

|玩法|对照与取舍|
|---|---|
|[檐下小集 · 手机](evidence/play-1/live-390-collect.webp)|织毯、莲叶漆面、裂冰纹和斜反光改变托盘之间的留白。摆放最值得先接。排架时托盘挡去大半桌面，收益较小。画外提示能分清同种家具所在列。|
|[潜湾归航 · 桌面](evidence/play-1/layout-1320.webp) / [手机](evidence/play-1/live-390-expedition.webp)|桥与花枝代替两侧楼塔，水下多了沉楼、冰洞等暗轮廓。建议先试水墨，雪岭在窄屏上的水下差别较轻。保留原礁柱与气泡，画外可读背包、换潮和低氧提示。|
|[夜渡信局 · 桌面](evidence/play-1/live-1320-story.webp)|花枝、折鹤与拱桥围住两名收信人，原画楼塔更醒目。适合作为不同叙事气质的备选。|
|[浮岛寻星 · 桌面](evidence/play-1/live-1320-quest.webp)|夜港换成环塔和水母。水母紧邻星星，视觉上会争夺注意力。保留原画优先，建议先把水母移出星星上方再考虑默认启用。|

## 主站最小接法

仅在作者选中「纸景」时传入构图选择。旧配方缺省为现有构图，是否需要把选择保存到草稿与离线成品由接入方统一处理。只把 [sceneCraft](../scene-craft/index.mjs) 和可选的 [createSignalAid](../legibility/index.mjs) 带到单画面运行时。不要打包本对照页或同时运行两套后期。

在现有 `finish.mjs` 的 `decorate` 工厂中增加一个可选参数，替换创建地景的那一行即可。保留原有 `drawScene` 分支、角色绘制与后期保护顺序。

```js
// decorate(create, layered = true, { composition = 'current', still = false } = {})
const candidate = layered === true && composition === 'theatre'
  ? sceneCraft(config, { still }) : null
const vista = candidate || placesFor(core, layered)
```

- 用完整配置创建纸景。每局只创建一次。启用减少动态时可传 `still: true`。不支持的玩法、设备或关闭选项会返回空值，走原有地景。
- 纸景依赖原引擎的背景绘制顺序。若缓存尺寸或绘制边界改变，`drawScene` 返回 false 时已画完基础场景。不得再画一次或事后覆盖。对照页此时显示 A 并禁用互换。生产中可在下一帧切回原地景。
- 另建 `const aid = createSignalAid(config)`。仅对收集和潜水，在 HUD 以外的短文本位置使用 `aid?.read(scene.snapshot())?.text || ''`，空值清除。避免覆盖画布。故事与伙伴保留原提示。其他玩法的提示能力未在此页验证。
- 对照工具 [pair.mjs](pair.mjs) 只推进一次游戏逻辑，第二次绘制共用同一局，独立计算背景与后期。双绘有额外成本。正式试玩只需选一套构图。独立页通过[组装脚本](tests/assemble.mjs)在内存中传入候选地景，未写回主站、玩家、打包脚本或旧游戏。

## 本地复核

- [384 帧对照](evidence/matrix-final/matrix.json)覆盖 4 类 × 4 世界 × 3 分支 × 原画、纸本、幽夜、黑白 × 开场与第 96 步。固定种子 467、目标 5、普通难度。每帧 A 与独立常规渲染逐像素相同，B 均成功插入，绘制前后和独立运行的快照一致，重置通过。B 与 A 差异的最下行，潜水 466、收集 430、故事 314、伙伴 387。分别自 468、432、315、388 起的底部保护区差异为零。另验无候选时回到 A。
- [桌面与触摸操作](evidence/play-1/summary.json)在独立 Chrome 软件绘制下，1320、980、390、320 宽的准备页均无横向溢出。1320 宽键盘与 390、320 宽触控模拟各跑四类玩法，12 次均实际下潜、移动摆件光标、进入回信或出发。游玩时互换、暂停时互换、继续、重开均通过。检查原生控件、额外提示与游戏画布没有重叠。无网页联网请求。可看[最窄手机布局](evidence/play-1/layout-320.webp)。
- 这是本地自动化与画面对照，未覆盖所有动作时刻、全屏、实体手机性能或真人审美盲测。底部像素一致也不能保证画面里的所有装饰都不会分散注意力。
- 此次 [index.html](index.html) 的 SHA-256 为 `60f375bdf79395c581618acae3f40313463648f848c665adc235105e99bedd50`。运行时源文件摘要随页面与两份复核结果保存。其他组可继续独立修改生产代码，重新组装后需要重新核对。

在项目根目录复验，先确认保存目录名未使用。需要本机 Node 与 Chrome。

```powershell
node studio/forge/lookbook/tests/assemble.mjs
node studio/forge/lookbook/tests/matrix.mjs --cpu --save=repeat-matrix
node studio/forge/lookbook/tests/review.mjs --cpu --save=repeat-play
```
