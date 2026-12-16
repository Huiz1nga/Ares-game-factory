# 融合编译器 · 第一阶段交接

2026-12-14 已冻结。只在 `fusion/` 新增文件，未提交、部署或联网。所有例句、操作轨迹和组合均为合成测试，不是访谈记录，也不用于估计真实成功率。

## 调用与复现

工作台只需从 `fusion/index.mjs` 导入同步函数 `compile({text, picks})`。该入口静态引用正式目录，返回 PROJECT.md 约定的八个字段。没有网络、存储、DOM 或第三方运行时依赖。原话仅作文本处理，显示证据时请继续按纯文本渲染。

在项目根目录使用 PowerShell 和 Node 运行。冻结时使用 Node v24.16.0。

```powershell
Set-Location -LiteralPath '.'
node --test fusion/tests/core.test.mjs
node --test fusion/tests/catalog.test.mjs
node --input-type=module -e 'import {compile} from "./fusion/index.mjs"; console.log(compile({text:"采收，别自动交货，完成七单",picks:[]}))'
```

- 独立测试 15 组通过。使用注入的合成目录，无需百科或工作台。覆盖 60 条合成微调表达、否定范围、硬冲突、空输入、超额参考、失效标识、数值和移除单项。
- 正式目录测试 4 组通过。冻结时目录有 59 款，其中 24 款提供 56 个时刻。每个时刻都检查了三种优先级。覆盖三款同时选择、单项移除和全部 144 种玩法与参数组合。
- 另用工作台模型和生产组当前的纯逻辑执行了 144 条合成获胜轨迹。每条均核对实际目标数和终局，另核对订单配齐后仍须手动交付、计时超时会失败。下方附本次复现片段。未进行浏览器画面、触控、音频或真人盲测验收。

## 如何裁决

- `rules.mjs` 是可编辑词典，`parse.mjs` 识别原话和修饰范围，`core.mjs` 负责取舍与证据。无参考时可以只说“选路”“收菜”或“走格子”。只给气氛或作品名会追问动作，不自动采用整款作品。
- 按不同 `gameId` 限制三款。同款可选多个时刻。超额或无效引用暂停。排除项先限制可选值，锁定与排除冲突、互斥锁定、同级多玩法或不给任何可选值时，返回 `engine: null`，同时列出冲突和追问。
- 其余偏好依次看明确目标、口语微调、普通原话、参考偏好、原话中的“最好”。同级参数偏好优先保留先出现的一项，说明未采用项并追问。没有明确玩法时不随意分配引擎。
- 只在可选范围内使用默认值。明确的目标数不在 3、5、7 内会暂停确认。时长、步数和地块不当作过关数。“别自动交货”对应手动发货。“不要倒计时”与订单玩法冲突并暂停。“两块地”列入暂不能设定的地块需求。
- `applied` 和 `gaps` 保留原话片段或作品、时刻和优先级。对采用的参考时刻，移除该项后重算所影响的维度，注明变化、重复依据或与默认值相同。要看完整的新方案，删掉指定选择后重新调用即可。
- “太飘”建议舒缓，“没爽感”建议明快。航线调整速度，订单改变时限，方格改变步数余量。惯性、打击音效等没有改动。规则只读本次输入，无法得知上一版本是否已在相同档位。
- 研究时刻与能力外请求列入差距。未满足的必选项暂停，允许舍去的偏好可以只试已支持部分。作品名仅用于证据。没有授权、原作素材或复刻能力的承诺。

## 已知边界

本地规则只识别收录的表达。复杂长句、反讽、跨句指代或已识别句子中夹杂的新要求仍可能漏读。否定范围、参数近似和单项移除结果需结合原话核对。未接触留出样本，不将合成测试计作研究结果。

## 附加复现

下面是一次性的本地逻辑核验。它只用于检查交接当时的工作台和生产规则，内部函数变化时需要同步更新。正式编译器和两套测试均不依赖这些内部函数。将代码作为 ES 模块用 `node --input-type=module` 从标准输入运行。

```js
import assert from "node:assert/strict";
import {games} from "./library/catalog.mjs";
import {makePlan} from "./studio/model.mjs";
import {compile} from "./fusion/index.mjs";
import {createGame,shortestPath} from "./production/rules.mjs";
console.log('目录',games.length,'含时刻游戏',games.filter(g=>g.moments.length).length,'时刻',games.flatMap(g=>g.moments).length);
let n=0;
for(const play of ["选路","采收","走格子"])
for(const palette of ["薄荷","霓虹","墨线","暮色"])
for(const pace of ["慢节奏","快节奏"])
for(const penalty of ["可以重试","严格"])
for(const number of [3,5,7]){
  const text=[play,palette,pace,penalty,"目标"+number].join("，");
  const p=makePlan({text,picks:[]},games,compile);
  assert.ok(p.playable,text);
  const game=createGame(p);
  const s=game.state;
  assert.deepEqual(s.params,p.params);
  if (s.engine==="grid") for(const key of shortestPath(s.target))game.input(key);
  if (s.engine==="garden") for(let i=0;i<number;i++){
    for(const [idx,qty] of s.order.entries())for(let j=0;j<qty;j++)game.input(["berry","pear","grape"][idx]);
    assert.equal(s.score,i);
    game.input("ship");
  }
  if (s.engine==="route") for(let i=0;i<number;i++){
    game.input(s.gate.lane);game.input(s.gate.speed);game.tick(s.slowMs);
  }
  assert.equal(s.score,number,text);
  assert.equal(s.status,"won",text);
  n++;
}
const clock=createGame(compile({text:"收菜，别自动交货，严格"}));
clock.input("berry");clock.tick(clock.state.limitMs+1);
assert.equal(clock.state.status,"lost");
const picks=[{gameId:"E2",momentId:games.find(g=>g.id==="E2").moments.find(m=>m.tag==="garden").id,priority:"must"}];
for (const text of ["不要倒计时，也别自动交货","两块地，别自动交货"]) console.log(text,makePlan({text,picks},games,compile));
console.log(n,"合成组合通过工作台模型和生产规则胜利路径，另测手动提交与计时超时");
```
