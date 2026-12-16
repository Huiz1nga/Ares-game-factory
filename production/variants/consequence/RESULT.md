# V 批 · 连选券

[直接打开双局对照](index.html) · [可嵌入模块](index.mjs) · [双局记录](replay.json) · [浏览器记录](browser.json)

2026-12-15，内部合成演练。适配 `story.sweep` 的送信和 `quest.sweep` 的委托，均用公开场景原件。只在自己的目录生成独立候选，尚未接入生产选择页、保存格式或正式导出流程。

## 怎样看到下一幕发生了什么

1. 打开本目录的 `index.html`，选「送信」「原版」，点开始。第一次点左下帮阿柚，回信时点右下继续。第二、三次帮阿柚都在右侧，每次再点右下继续。原版能走到 3 / 5。
2. 切到「连选券」再开始。第一幕帮阿柚，下一幕继续帮她要用 1 券，改帮小砚免费。若开局先帮小砚，下一幕收费对象随之改变。认同伴身份，左右顺序可能互换。
3. 第二次帮阿柚并确认后余券变成 0。第三次点她会显示锁和补券提示，仍停在第 2 幕已完成的状态。点左下换人，再确认才会到 3 / 5，并补回一张。改口不扣券。换人会导致原场景立即失败且原路仍安全时，本次原路免券。
4. 「委托」按果园采收或追星快递区分，不看位置或这次配给谁。接单就确定费用。向右走，跳起摘星、低路拿果，到站后继续。连续两趟果园会用完券，第三次须换单。跑动途中不会拦截方向或跳跃。失败仍由原场景判定。

两种规则切换会从相同配置重开。固定练习参数为 seed 73、目标 5、普通难度、平顺、送信水墨与委托雪岭。核心模块没有判断种子或题目。两局对照由同一个原场景工厂生成，只有装饰器开关不同。

## 可观察的真实变化

|同样的一组选择|送信|委托|
|---|---|---|
|A 代表第一种选择|阿柚|果园采收|
|B 代表另一种选择|小砚|追星快递|
|原版 A A A B A|进度 1、2、3、4、5，获胜|进度 1、2、3、4、5，获胜|
|启用 A A A B A B|进度 1、2、2、3、4、5，获胜|进度 1、2、2、3、4、5，获胜|
|首次改为 B|下幕连选小砚收费|下单连续追星收费|

收费使用独立的 1 张连选券。首次免费，连续选择相同身份会用掉券，余额不足时拒绝该操作。换选后补满，上限 1。首次选择就能改变次幕成本，实际拒绝可从第三次发生。中间还会出现原场景本身的信任、灯油、伙伴与路线变化。券的收支单列，不改这些数值。此设计没有生成额外地点或剧情分支，不适合承诺“阵营决定后续故事内容”的需求。

## 接法

```js
import {withConsequence} from './index.mjs'
import {createScene} from '../../forge/story/index.mjs'
const config = {engine:'story', pattern:'sweep', world:'ink', feel:'flow',
                seed:73, difficulty:'normal', target:5}
const factory = withConsequence(createScene, true)
const scene = factory(config)
const {consequence} = scene.snapshot()
// 在现有播放器中也可传入 factory 替代 createScene。
// mountPlayer(host, factory, config, createGestures)
```

- 保持 `step(1/60,input)`、`draw(ctx)`、`snapshot()`、`reset()`。按键、手柄、触屏和生产点选沿用原接口。画布仍是 960×540。关掉开关时返回原工厂本身。启用时错误引擎、非 sweep、身份或提交字段不明确会抛错。
- `snapshot().consequence` 包括 balance、last、entries、preview、ledger、rejected、notice。每个选项的 `consequence` 有 key、cost、gain、allowed、mercy 和 label。`allowed` 只代表券规则的许可，原生风险仍看 `warning`。锁定项保留可点反馈，触控不会自动改选。由封装层过滤确认沿，继续把方向交给原场景。
- 送信只在 history 增长后记账。回信预览、延迟确认取消与改口都不记账。委托在 contract → run 后用 mission.decision 记账。连续长按拒绝一次后，须松开再按。重开清空余额历史、待确认和拒绝计数，初始余额 1。
- 迁移条件为稳定的二选一身份、明确的确认提交点、能预判同帧方向落点、可检测退回、风险及另一条可走路径。生产接入时请由用户主动选择，旧配方默认关。与其他进阶目标、额外覆盖层叠加及旧存档中途恢复尚未验证。未做完整剧情编排。

## 复验

在项目根目录运行。Node 使用内置测试，Windows 浏览器复验使用 Python 标准库和已安装的 Chrome 或 Edge。无需启动服务器。

```powershell
node --test production/variants/consequence/trials.test.mjs production/variants/consequence/gestures.test.mjs
node production/variants/consequence/build.mjs
python -B production/variants/consequence/screen.py
```

14 项通过，含 36 组跨世界、手感、难度和目标的赢局，两种原生失败路径、改口与取消、改方向并确认、锁定长按与解除、重置、篡改快照、唯一安全项免券、拒绝错配及两类正式手势。36 组为有界抽样，未穷举全参数。模拟输入只读快照，无隐藏状态注入。若要刷新 `replay.json`，给测试进程设置 `SAVE_CONSEQUENCE=1`。`build.mjs` 默认比对离线文件，仅显式加 `--write` 时重建本目录的 `index.html`。可单独复制该 HTML，所有源码与样式内联，禁外连。

[桌面第二幕](story-next-1152.png) · [手机第二幕](story-next-352.png) · [桌面锁定](story-locked-1152.png) · [手机锁定](story-locked-352.png) · [桌面委托](quest-1152.png) · [手机委托](quest-352.png)

Chrome 159 在离线上下文打开两次本地文件，网页网络请求为零。1152×850 鼠标、352×740 触屏模拟都操作了送信的原版和开启版，验证重复点击被拦、换人、重开与任务切换，并点选委托进入跑动后暂停。委托完整多幕与拒绝后重新点单另由 Node 真实引擎和手势模块验证。浏览器通过继承管道控制，本目录临时隔离配置在退出后清理。未用真人或实体手机验收。

