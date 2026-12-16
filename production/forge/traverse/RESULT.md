# 灯火巡山 · 第三人称探索组件

2026-12-15，基线 `58d10b7`。本目录内独立交付，未修改服务或外壳。所有景物、灯站和角色均由本地 Canvas 2D 代码绘制。未引入外部素材、上游代码或运行时依赖。

## 集成与操作

运行时只带 [index.mjs](index.mjs)，唯一命名导出 `createScene`。配置由外壳按枚举与数值范围提供。可按 ES 模块导入，或去掉导出关键字后放入独立闭包。

```js
import {createScene} from './production/forge/traverse/index.mjs'
const game = createScene({
  engine:'traverse', world:'alpine', feel:'flow', pattern:'sweep',
  difficulty:'normal', seed:173, target:3
})
game.draw(ctx) // 不推进逻辑，逻辑画布 960 × 540
game.step(1/60, {left:false,right:false,up:true,down:false,action:false})
game.draw(ctx)
const state = game.snapshot()
game.reset()
```

推荐外壳显示“前后左右移动 · 方向加冲刺 · 蓝泉补油 · 金灯旁停步”。请开放全部方向与动作键，触屏需要能同时按方向和冲刺。暂停时停止 `step`，换配置时重新创建场景。截屏、计数、结算和重开控件由外壳管理。

- 向上前进，左右移动，向下慢退。朝向随运动方向改变。按住方向点一下动作键冲刺，放开方向可提前结束。一次最长约 0.82 秒，从触发起冷却 2.1 秒，长按不会重复触发。
- 琥珀箭头指向近路，蓝色水滴一侧绕远但可补油。大岩台和城市机房会挡路，撞上后可以横移绕行。草木、小碎石和路牌主要提供方向与空间感，不承担额外碰撞。离开小径后速度降到 74%，每米耗油增加 43%。
- 灯油按距离扣除，超过跑速的有效冲刺额外耗油。背包中亮条显示余量，底部青条显示冲刺冷却。静止不耗油。当前段蓝泉只生效一次，最多补 34，点亮营灯补 4。油尽为 `lost`。
- 在金灯台范围内降速到 0.36 米每秒以下，连续停留 18 帧才点亮。旗帜转青色，分数加一。走过不计分，可以倒退再停。按顺序点亮 3、5 或 7 盏即 `won`。终局冻结，重开复现初始状态。
- `snapshot()` 除通用字段外，`x,z,vx,vz,speed` 为世界米制坐标和速度，`+z` 向前。`next.goal / spring / near / rock` 给出当前目标、补给点、近路中点和障碍。`branches` 记每段首次到达岔路中部时的实际选边，`springs` 记成功补给，`charging` 为停步累计秒数。另有 `blocked / onPath / fuel / capacity / travel / spent / dash / cooldown / dashes / arm / tick` 等观测值。

## 固定输入复验

上述参数重置后，每行执行固定帧数，未列出的键均松开，全程无需冲刺。实测第 157 帧已补一次油，第 382 帧得分 1，坐标约为 (2.20, 15.40)。

| 帧数 | 持续按下 |
| ---: | --- |
| 94 | 上、左 |
| 63 | 上 |
| 174 | 上、右 |
| 15 | 上 |
| 36 | 全松开 |

[回放辅助](tests/replay.mjs) 的 `route(state, 'spring', true)` 读取公开快照产生下一帧布尔输入。`play(game, policy, sprint)` 返回终局。policy 也可用 `near` 或逐段的字符串数组。测试辅助不进入交付包。

### 取舍与数值

固定雪岭、长弧、平顺、普通、种子 173、7 站，不用冲刺。相同的转向和停车逻辑下只改选路策略。

| 策略 | 首站帧 | 首段里程 | 首站剩油 | 结果 |
| --- | ---: | ---: | ---: | --- |
| 每段近路 | 322 | 17.48 米 | 52.52 | 第 1,508 帧油尽，4 站 |
| 每段蓝泉 | 391 | 18.99 米 | 55.62 | 第 2,789 帧完成 7 站 |
| 近路起步，之后交替 | — | — | — | 访问 3 泉，完成 7 站 |

按 [研究组角色数值建议](../../../research/opensource/engine-notes/RESULT.md) 在本地重新实现。前进 3.75 米每秒，后退 1.75，短冲 6.5。积分用步首、步末速度均值，反向先制动至零。相机追距从 6.55 米起，满速增加 12%，每帧向目标追近 5%。画面透视随深度缩放，以下仅按研究表的 80 逻辑像素每米做等值核对。

| 手感 | 达速帧数 | 第 6 帧等值速度 | 松开至停 | 等值滑行距离 |
| --- | ---: | ---: | ---: | ---: |
| flow | 12 | 150 | 8 帧 | 20 |
| snap | 6 | 300 | 4 帧 | 10 |
| weight | 20 | 90 | 16 帧 | 40 |

`sweep` 平缓弧线，`switch` 营灯左右交替，`pulse` 路段长短交替。难度改变油箱容量、通行带宽度、岩台半径与站点判定。种子固定地点与选边，景物随机序列与路线分开。远近物按深度绘制，贴近镜头且遮住行者的景物淡出。角色使用转身关节投影，跑步、后退、冲刺时摆臂、步幅、围巾与脚印跟随实际移动。

## 命令与证据

在项目根目录运行。浏览器命令使用独立临时目录和随机本机端口。默认调用 Chrome，可设置 `CHROME`。若要保留新一轮图像，给第二条命令附加 `--save=run-new` 一类未使用过的目录名。

```powershell
node --test production/forge/traverse/tests/traverse.test.mjs
node production/forge/traverse/tests/browser.mjs
```

9 项测试通过，包含 4 世界 × 3 手感 × 3 地形 × 3 难度 × 3 目标 × 3 种子的 972 条蓝泉冲刺路线，全部获胜并完成重置检查，924 至 2,629 帧。另有同种子失败对照、混合选路、碰撞、掠过后返回、补给去重与手感复核。

[最终 LF 版复验记录](evidence/final/lf-verification.json) 对应 `index.mjs` 的 SHA-256 `dd43aad92cb6e5c39c8a397e8f6add9732e3175e6144e5db39235a7cf077d7ff`。按仓库约定将文件末尾唯一的 CRLF 统一为 LF 后，重跑 9 项测试和浏览器全流程。两次的输入类型、状态、访问次数、冲刺次数、计分帧、绘制次数、重置结果逐一相同。反算末尾 CRLF 版摘要亦吻合。

[浏览器记录与图片摘要](evidence/final/checks.json) 绑定换行规范化前截屏版的 SHA-256 `b8a5a51088f0304e36204018322d269183298269161b4e460c768b0a309fef81`。已复核模块和 27 张图。独立 Chrome 159，键盘 4 组和触控 1 组先持续横向移动至油尽，再重置、通关和重置。无页面脚本异常、无站外请求。桌面加载 ES 模块，390 像素宽触控模拟使用去掉导出的内联闭包。

| 世界与交互 | 首帧 | 动作 | 补给 | 到达 | 计分帧 |
| --- | --- | --- | --- | --- | --- |
| 雪岭 · 冰川、松林、积雪岩台 | [起点](evidence/final/alpine-start.png) | [冲刺](evidence/final/alpine-dash.png) | [蓝泉](evidence/final/alpine-spring.png) | [青旗](evidence/final/alpine-camp.png) | 360 / 741 / 1105 |
| 暖色沙海 · 风蚀台地、棕榈与长影 | [起点](evidence/final/dusk-start.png) | [冲刺](evidence/final/dusk-dash.png) | [蓝泉](evidence/final/dusk-spring.png) | [青旗](evidence/final/dusk-camp.png) | 312 / 731 / 1045 |
| 夜色都市 · 城楼、机房与发光地砖 | [起点](evidence/final/neon-start.png) | [冲刺](evidence/final/neon-dash.png) | [蓝泉](evidence/final/neon-spring.png) | [青旗](evidence/final/neon-camp.png) | 353 / 678 / 985 |
| 水墨江山 · 远塔、竹林与灯笼 | [起点](evidence/final/ink-start.png) | [冲刺](evidence/final/ink-dash.png) | [蓝泉](evidence/final/ink-spring.png) | [青旗](evidence/final/ink-camp.png) | 360 / 741 / 1105 |
| 都市触控模拟 | [起点](evidence/final/touch-start.png) | [冲刺](evidence/final/touch-dash.png) | [蓝泉](evidence/final/touch-spring.png) | [青旗](evidence/final/touch-camp.png) | 353 / 678 / 985 |

[直冲受阻](evidence/final/alpine-blocked.png) · [左转脱离](evidence/final/alpine-clear.png) · [停步等待](evidence/final/alpine-stop.png)。`first`、`play-01`、`play-02` 保留为过程资料。首次触控测试在第 348 帧出现坐标差异，原因是测试页未清除释放的上下触点，已修复并重放。封存本批证据时只需 `evidence/final/`。

**验收边界**。全为内部合成输入，测试页将键盘或触点映射到按键状态，在多个逻辑步后抽帧绘制。未验收外壳控件、整包下载、实体手机表现、真人难度与审美。未操作现有站点。
