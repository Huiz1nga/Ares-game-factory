# V 批 · 三种镜头里的四处地标

独立候选 [index.mjs](index.mjs) 共 26,824 字节。只有一个自包含导出 `worldLayer`。本轮只写 `studio/forge/horizons/`，没有改工作台、可见性保护、游戏、导出或旧样本。

**建议先接故事和伙伴旅程，岔路探索作为可选项。** 原版故事已有水碓、灯塔、港口和摩天轮，伙伴旅程已有街景与缆车。小屏的两位角色、委托牌和星果会分走背景空间。新图将大轮廓放进纸船两侧或伙伴跳起时的上方。探索原本的林木、街道、道路与太阳就很鲜明，只给天际线补远处目的地。深色下的云鲸和小亭较淡，探索收益弱于前两类。

## 看实绘

先看 [原版四地](evidence/software/plain.webp) 与 [候选四地](evidence/final-art/plain.webp)，再看 [深色原版](evidence/software/deep.webp) 与 [深色候选](evidence/final-art/deep.webp)。每两行分别是故事、伙伴、探索的开场与同输入第 130 步。列顺序为水墨、雪岭、沙海、夜城。原版故事与伙伴已打开旧地标，探索保留原引擎。

逐局比较时左或上为原版，右或下为候选。两边使用同一个按键流。桌面各 960×540，使用 `spectrum`。模拟手机每块画布 352×198，使用 `deep` 加同一组自拟取色。游戏本身在下方或右侧有一套真实控制键。对白确认、伙伴选项与开跑、探索前进均由公开播放器驱动。

| 模式 | 水墨 | 雪岭 | 沙海 | 夜城 |
| --- | --- | --- | --- | --- |
|信船故事|[桌面](evidence/final-play/desktop-story-ink.webp) · [手机](evidence/final-play/mobile-story-ink.webp)|[桌面](evidence/final-play/desktop-story-alpine.webp) · [手机](evidence/final-play/mobile-story-alpine.webp)|[桌面](evidence/final-play/desktop-story-dusk.webp) · [手机](evidence/final-play/mobile-story-dusk.webp)|[桌面](evidence/final-play/desktop-story-neon.webp) · [手机](evidence/final-play/mobile-story-neon.webp)|
|伙伴旅程|[桌面](evidence/final-play/desktop-quest-ink.webp) · [手机](evidence/final-play/mobile-quest-ink.webp)|[桌面](evidence/final-play/desktop-quest-alpine.webp) · [手机](evidence/final-play/mobile-quest-alpine.webp)|[桌面](evidence/final-play/desktop-quest-dusk.webp) · [手机](evidence/final-play/mobile-quest-dusk.webp)|[桌面](evidence/final-play/desktop-quest-neon.webp) · [手机](evidence/final-play/mobile-quest-neon.webp)|
|岔路探索|[桌面](evidence/final-play/desktop-traverse-ink.webp) · [手机](evidence/final-play/mobile-traverse-ink.webp)|[桌面](evidence/final-play/desktop-traverse-alpine.webp) · [手机](evidence/final-play/mobile-traverse-alpine.webp)|[桌面](evidence/final-play/desktop-traverse-dusk.webp) · [手机](evidence/final-play/mobile-traverse-dusk.webp)|[桌面](evidence/final-play/desktop-traverse-neon.webp) · [手机](evidence/final-play/mobile-traverse-neon.webp)|

- **涧上茶阁**。右侧红日映过石桥，深色峰丛和叠崖托住飞檐。茶旗短摆，双瀑持续落水。
- **雪顶观星台**。左上冷光落在冰脊和雪屋上，拱桥横穿山谷。铜穹上观星筒缓慢抬落，原缆车从前面经过。
- **风帆磨坊**。夕阳穿过天然岩拱，深浅岩壁分开迎光面和背光面。双色帆叶持续转动。
- **鲸游星港**。月牙从侧面照亮塔群，桥底和码头有冷光反射。云鲸横向浮行，尾鳍摆动快于艇身。

## 接入

在 `placesFor(config,layered)` 里，保留现有关闭、legacy 和其他引擎的处理。一般模式且确定采用时优先取候选，返回空再走原分支。不要把旧地标再盖一遍。`finish.mjs` 的内联副本需由集成方同步，避免外部入口已变而下载沿用旧版。可用别名规避现有同名导出。

```js
import {worldLayer as horizon} from './horizons/index.mjs'
// 放在原 placesFor 的普通模式分支
const extra = layered === true && horizon(config)
if (extra) return extra
// 其余仍走原有选择
```

现有 `vista.drawScene(ctx, scene, elapsed)` 调用即可，时间为本局秒数。也可创建 `horizon(config, scene)` 后调用 `draw(ctx, snapshot, elapsed)`。未绑定时 `draw` 返回 false，不向已画好的角色上叠图。`drawScene` 每次只调用一次原场景绘制，返回是否采用。动画取传入秒数，`reducedMotion:true` 只冻结新增动画，原游戏正常运行。建议由外壳传入减少动态偏好。

拦截仅限第一次匹配的天空缓存绘制。故事 960×340，伙伴 1540×415 且接受同一缓存的下一张连续卷轴，探索 1180×284 且保留镜头偏移。新底图各缓存一次，故事、伙伴、探索缓存高度分别为 328、351、187。夜城伙伴另复用一张 320×225 的局部云鲸画布。前景、操作区和文字仍由原引擎随后绘制。不读取场景像素、私有数据或输入。缺少 OffscreenCanvas、Proxy、Path2D、roundRect 或缓存布局变化时保留原引擎画面，不能保证回到上一套地标。没有新滤镜、随机噪声或描边后处理。

## 验证与反例

- [同机位核对](evidence/final/results.json) 共 144 次绘制。三类 × 四地 × 三模式，每组开局、72 步、187 步、重置。分别用原色、deep、noir 加合成取色。所有公开快照一致，原 `finish` 与仅替换入口为公开 `placesFor` 的原景逐像素一致。候选在故事 y≥316、伙伴 y≥352、探索 y≥188 的区域与原版逐像素一致。
- 未调色的试验另取原引擎在透明画布上省去天空后的不透明前景。上半区累计 3,779,661 个样本中有 1,238 个差异，最大通道差为 1/255，未声称全部像素相同。半透明发光、雨雪和亮牌背景透色会变化。墨色旧茶楼、霓虹旧摩天轮等已有识别点会被替换，保留旧版入口有价值。
- [隔离浏览器实机记录](evidence/final-play/results.json) 共 24 局短操作，922 次绘制回调无状态分歧，页面 HTTP 请求为零。使用内存中的播放器试接层，未接正式工作台。模拟触屏与键盘均在本机 Chrome，未测真机或真人辨识率。
- [初次合成对照](evidence/initial/records.json) 默认浏览器模式下仅 7/48 组编码完全相等，无法据此确认是否换层。保留该次结果。固定软件渲染后 [基线复查](evidence/software/records.json) 48/48 相同。初稿 [卷轴重复日轮](evidence/contact/plain.webp) 已纠正。卷轴平移试验首次发现 [云鲸颜色不稳](evidence/wrap-check/results.json)，局部栅格化后 [复验](evidence/wrap-final/results.json) 四地第二瓦片的 861×351 重叠区零差异。这一项使用空白缓存检验平移，不作游戏截图。12 个引擎与世界组合均可冻结局面仅改新增动效，回拨时间可还原，减少动态模式保持静止。
- 同机软件绘制，未调色、缓存预热后每组 5 次取中位。原版/候选故事 0.2–0.3 / 0.2–0.3 ms，伙伴 0.3–0.4 / 0.4–0.9 ms，探索 2.8–4.7 / 2.6–6.1 ms。探索水墨本次多 1.4 ms，低端设备建议优先关探索候选。只计调用耗时，不能推算整页或真机帧率。

## 复验

本目录运行，Node 24.16.0、Chrome 159。浏览器为隔离临时配置和调试管道，不开服务器。可用 `CHROME` 指定本机浏览器，每次保存换新目录名。脚本只读本模块和公开渲染源码。各次源摘要随结果记录。

```powershell
node --test tests/module.test.mjs
node tests/baseline.mjs --cpu --save=base-02
node tests/contact.mjs --cpu --save=art-02
node tests/verify.mjs --cpu --save=pixels-02
node tests/motion.mjs --cpu --save=motion-02
node tests/duet.mjs --cpu --save=live-02
```
