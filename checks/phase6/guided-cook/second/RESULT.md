# AG · 先保住作者要求的动作

**独立交付，尚未接入。** [规则模块](../../../../studio/forge/handwork/index.mjs) 是无依赖、无副作用的 ES 模块。它标出需要先问的动作、商品、参与方式和能力限制，不创建作品、不推断同意。主干的实际结果和新规则的单独试算分开保存。

## 主干观察

对照沿用 [AF 的 18 条原话与预期](../expected.json)。在开发页以 390×844 模拟触摸打开“写一句想法”，逐条输入，点“匹配三款参考”，不编辑预置作品。另一端用相同原话调用 CLI inspect。只对 S3、M7 点选作者原本就要求的榨汁交单动作，没有接受改编或生成。设备为 Windows 上隔离的 Chrome 159，Node v24.16.0。只观察本机，没有真人和物理手机。

- **派艇误推荐下降。** AF 时出现飞艇的 S1、M3、C1 三条中，AG 只剩明确需要两艇调度的 C1。现在 [面包店备货](baseline/S1.png) 改给蛋糕报价、采苹果榨汁两个可选方向。它们仍需作者同意改商品。[异地烘焙店](baseline/M3.png) 保留不能同步同局的说明。
- **有些首答仍换掉了最重要的动作。** [沿轮廓挤奶油](baseline/H2.png) 得到蛋糕生意，没说裱花轨迹做不到。[两人轮流擀面](baseline/M1.png) 只给划桨、过桥、交灯。网页确实让作者选，没有自动制作。[只说手作坊](baseline/Q2.png) 直接建议榨汁。双人分开按键 M2 仍在动作选择前被拆成五个片段。
- **单人分享误判有复现。** S3 点榨汁后正常 review。M7 增加“单人、网页发给朋友各玩一份”后，点同样的榨汁仍返回 partial，并出现[先试单人版](baseline/M7-choice.png)。不能据此去掉真正的在线限制。

## 接入建议

从 `studio/forge/request.mjs` 引入两个命名导出。下例只说明数据流，宿主未改。

~~~js
import {handwork, handworkLimits} from './handwork/index.mjs'

const current = positive.map(p => p.text).join('，')
const marker = handwork(current, identify(current).mentions.length > 0)
// 先按原流程保留拒绝项、未知作品、既有锁及冲突检查。
const limits = handworkLimits(marker, existingLimits)
~~~

1. 在拿到本轮有效、排除项已过滤的正向语句后计算标记。应早于拆分 focus、调用 offersFor 或选默认动作，避免将“两人一台电脑”当成独立玩法。保留完整参与条件到后续确认。布尔参数只用于保护已点名的参考和抑制纯主题猜测，不会解除明确的手作或联机限制。
2. 返回 null 表示本模块不干预。非空返回 activity、play、steps、shop、dispatch、keepReference、mode、reason、question、limits。mode 为 hold 时保留原话和全部限制，禁止默认替换。ask 一次只问一个决定。两者均先停在澄清，不要把动作目录的近似项当作接受。对明确改口重新计算，不能沿用上一版同意。
3. check 只要求核对商品及操作对象。shop 不能仅凭“交订单”推成配送，dispatch 仍要核对运输方式。mixed 先问经营还是分派。pass 只表示各玩一份，没有判断玩法是否可行。以上都没有生产授权。
4. 将手作限制合入首答和选后两处。建议先合并宿主的 unmet / scopedLimits，再调用 handworkLimits，最后计算 partial。该函数只在明确单人分发且无 online、local 时移除通用 together，保留诸如续玩、其他手作和联机限制。线上优先于分享。若已有相同 id，则保留原说明。需要追问的 unknown 与 local 在 question 中提示，不能直接把未明确关系当作者已接受单人。

## 独立规则试算

[逐项结果](projected.json) 使用第一次采集保存的实际正向片段。按原预期，7 条手作、7 条经营、3 条待问、1 条明确派单，18 条在动作与参与方式两维均匹配。9 条 hold、4 条 ask、5 条 check。M1 同时保留 local 与 handwork，M3 保留 online，M6 文件分发仍保留手作缺口，M7 试算移除 together。**这不是接线后的网页表现。** 测试按公开条件设计，不能外推全库准确率。

规则依赖词语、操作对象和施事者，无法恢复上游已删的意图。仍可能误读同一短句里先说店员代做又转回自己操作的情况。暂未覆盖的工序或歧义必须保留原话。已有功能演进时，应按实际可用操作重新核对限制。模块不按游戏名、作品编号或用例特判。

## 证据及复验

| 北京时间 2026-12-15 | request 摘要前缀 | tradeoffs 摘要前缀 | 结果 |
|---|---|---|---|
| [10:59:50–11:01:18](baseline/observations.json) | 83b83ffa0cd2 | e8494323fa44 | 15 clarify、2 review、1 partial |
| [11:04:29–11:06:04](current/observations.json) | 75481baed9ed | 50f9d54aac28 | 同上，保存的逐项结果相同 |

每次采集前后核对两份入口文件及命令行 cli、plan 的字节摘要，批内一致，未锁整个主干。两次均在网页中找到 18 条首答的 45 个命令行字段，选择后另两条的 4 个字段也能对应。字段是非空的问题、理由、动作短语、焦点或限制，按文字包含核对。不检验通关和作者满意度。

项目根目录执行以下命令。前两条只读，第三条需要已运行的本机开发页、Node 24 和 Chrome 或 Edge，约 90 秒。第三条会自动在 second 下新建时间戳批次，也可另传新的英文目录名。第四条演示核对第二批，重采后将 current 换成新批次名即可。

~~~powershell
node --test checks/phase6/guided-cook/second/test.mjs
node checks/phase6/guided-cook/second/evaluate.mjs baseline
node checks/phase6/guided-cook/second/observe.mjs
node checks/phase6/guided-cook/second/evaluate.mjs current
~~~

8 组测试覆盖原 18 条的两维期望、手势与参考共存、布景和词义反例、委托店员、订单分派、合作与分发优先级、分享不消除手作、限制合并幂等。脚本的 trial 结果只代表规则标记。接线后请另核对 M7 点选应不再因 together 变为 partial，M3 保留在线缺口，M1 不再跳到接力动作，C1 仍提供明确要求的派艇。
