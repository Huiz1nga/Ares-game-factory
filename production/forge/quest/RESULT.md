# 浮岛寻星队 · 小队冒险养成

[单文件入口](index.mjs)　[委托](evidence/contract-960.png)　[招募](evidence/third-352.png)　[搭档](evidence/pair-352.png)　[跳起双收](evidence/magic-960.png)　[升级](evidence/upgrade-352.png)

每站选人或整备，带两名队员亲自跑到终点。路口上方的星能换经验，下方的果能恢复体力。委托缺星、缺果或耗尽体力后仍去摘星会失败。按站结算，每交付一站计 1 分。角色是原创松鼠栗宝、树蛙青豆、小羊绒绒和小鲵泡芙。队伍、经验、已过路线和搭档默契都保留到本局结束。

## 总控接入

```js
import {createScene} from './production/forge/quest/index.mjs'
const config = {engine:'quest',world:'ink',feel:'flow',pattern:'sweep',
  difficulty:'normal',seed:42,target:5}
const game = createScene(config)
game.draw(ctx)
game.step(1/60,{left:false,right:false,up:false,down:false,action:true})
const state = game.snapshot()
```

- 共用外壳已将动作键标为 **行动**，用于确认与跳跃。按键说明为「左右选队伍或移动，空格确认或跳跃。向右走，跳起摘星」。技能线上屏提示空中再按。移动与跳跃可同时按，触屏需要同时按住方向键和点动作键。上下键无绑定。标签、映射、工作台和导出由总控处理。
- 标准 ES 模块，只有命名导出 `createScene`。无外部依赖、DOM、网络、外部资产和自带音源。适配 960 × 540 Canvas 2D、Path2D 和系统中文字体，可用 OffscreenCanvas 缓存背景。创建后直接读快照、绘制或重开均可。绘制不改状态，不改画布尺寸。每秒 60 个逻辑步，按键边沿由场景自行判定。
- 营地左右选择，动作键确认。二选一直接选左项或右项，多组搭档循环切换。上路与低路的判定以领队通过分岔线时离地至少 42 像素为界，适合在黄色起跳标记处按一下。每处只判一次，回头不重复领。每处分岔消耗 1 体力，果子当场恢复 2 点，最低可以用尽到零。零体力仍可取果恢复。抵达驿站后松开再按确认才会进入下一站。最后一站结算后终局冻结。
- 快照有 `phase`、`selected/options`、`team/active`、`skills/bonds`、`levelUps`、`stamina/maxStamina`、`experience/charges/activated/casts`、`mission`、`next/nodes/cursor`、`stars/fruits`、`x/vx/height/vy`、`history`、`hint/advice`、`reason` 等。队员描述和历史均为副本。队员编号 0 至 3 分别对应栗宝、青豆、绒绒、泡芙。体力为当站结算值，`skills` 反映等级变化后的能力。

| 路线 | 决策和后效 |
| --- | --- |
| `sweep` 旅行接委托 | `contract` 在果园和追星快递间选。果园需同时交星和果，快递需要更多星。先借用委托伙伴，送达后才入队。同行者、任务和采果数会影响后续路径及候选。 |
| `switch` 招募配队 | `recruit` 先邀一名新人，第二站起进 `pair` 换搭档。四人齐备有六组搭档。最后一个名额也可暂缓招募，改全员加 2 经验。熟搭档下一次共同出发时首次摘星得双星。 |
| `pulse` 体力和技能 | 固定栗宝和泡芙。过站翻山扣 1 体力，困难扣 2，最低至零，末站免扣。`supply` 可野炊回 3，或用队伍经验训练较少经验的伙伴并存一次双收。空中再按，下一处分岔同时拿星和果。开局 2 队伍经验，交付按星数补充。第 1–2、3–4、5–7 站分别花 2、3、4。经验不足可改选野炊。 |

三线都进入 `run` 和 `report`。同行者按星数获个人经验，栗宝额外加 1。4 和 8 经验升二、三级，佩星、光点和小冠会出现。任一同行者二级后出发体力上限加 1。绒绒额外提高上限，青豆提高果子恢复量，泡芙提高起跳速度，后两人三级进一步增强特长。冒险只有一条横向跑道，岔口根据实际跳跃轨迹结算。

- 简单、普通、困难的基础体力为 6、5、4，追星需 2、3、4 颗。目标 3、5、7 站。种子 1 至 9999 改变候选、选项顺序、岔口间距和风景细节。
- 灵敏、平顺、厚重的加速度为 3450、1560、860 像素每平方秒，最高速度、制动、重力、落地前的起跳缓冲也不同。配队长按重发间隔为 19、26、33 帧。
- 竹海有山谷、飞雁和屋舍，雪岭有雪松、飘雪和缆车，沙湾有岩拱与热气球，夜港有楼群和移动列车。四景共享跑图规则。

## 内部复验

从项目根目录执行。前三条只需 Node，图形与按键演练用本机 Edge 和已有 Playwright。可通过环境变量 `PW` 指定已安装的 Playwright 目录。页面与模块从本机读入，使用隔离的断网临时上下文，无需启动服务。

```powershell
node --test production/forge/quest/tests/quest.test.mjs
node production/forge/quest/tests/matrix.mjs
node production/forge/quest/tests/evidence.mjs
node production/forge/quest/tests/screens.mjs
node production/forge/quest/tests/live.mjs
```

1. [12 项规则测试](tests/quest.test.mjs) 包含同招募不同搭档、低体力最后一跳、双收资源结转、经验不足恢复、回头防重领、失败冻结与重开。另对 5 个种子、三线、三手感、普通与困难，分别在距岔口 65、143 像素时起跳，180 局均能通关。公开驱动 [makeDriver(config)](tests/replay.mjs) 只接收快照和帧号，返回五个布尔按键。无改分或胜利接口。
2. [324 组矩阵](evidence/matrix.json) 覆盖四景、三线、三手感、三难度、三局长的组合。每组分配一个种子，含边界 1 和 9999。全部通关，重开后按原按键序列复播得到一致结果。每组原地等 600 步零分，另测确认后只走不跳，全部缺星失败。五站用时 1570 至 2414 步，七站最长 3361 步。脚本反应时间不代表玩家用时。
3. [20 张定帧图](evidence/screens.json) 比对 960 × 540 与 352 × 198 下的浏览器及 Node 快照，检查首帧绘制不改状态、重置后像素一致及同输入再画一致。另有 3 张包含共用外壳的截图。[证据校验](tests/evidence.mjs) 核对引擎哈希及 23 个 PNG 的 SHA-256。
4. [实时演练](evidence/live.json) 通过当前共用外壳发实际浏览器输入，不改时钟。Edge 159 普通五站、种子 42，[桌面键盘委托](evidence/live-sweep-960.png) 30.54 秒，[352 宽模拟多点触屏配队](evidence/live-switch-352.png) 30.73 秒，[352 宽模拟多点触屏整备](evidence/live-pulse-352.png) 31.22 秒。三局均胜且重开归零，技能线五站各触发一次双收。外壳、样式及源码哈希见记录。矩阵、定帧和实时脚本加 `--record` 才更新相应留证。

范围限本机单人短局、四名原创队员、六种二人搭档。无跨局存档、自由大地图、战斗、联网或商业素材。这里只验证单个场景和原样挂载共用外壳。未改共享映射或导出，未计全库覆盖率。桌面与模拟触屏均为内部合成输入，未做真机或真人体验验收。
