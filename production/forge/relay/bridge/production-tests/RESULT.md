# 同屏接力自选接入 · AE

在项目根目录运行 `node --experimental-vm-modules production/forge/relay/bridge/production-tests/verify.mjs`。通过时退出码为 0。Node 会提示 VM Modules 为实验接口。无需网络、端口、浏览器或外部数据。

## 已接的规则与说明

- `fusion/weave/{intent,catalog,evidence}.mjs` 仅让作者菜单的玩法槽读入 `~relay.sweep`、`~relay.switch`、`~relay.pulse`。沿用 bridge 的自选记录，标签、具体动作、节奏说明和边界能展示。候选生成阶段先剔除接力，证据层独立拒绝自动候选，旧菜单读入也不能通过默认项、裸键、@、? 或异名恢复成匹配。
- `library/decision-contracts/index.mjs` 和 `studio/forge/{intent,decision,controls,feel-meter}.mjs` 复用 author 的规则、两条走法、首步短句、可序列化手势工厂和手感测量。作者切到接力只更新预览，点应用后才提交。原有 games、available、presets 及排序逻辑未登记新类别。
- `studio/forge/lens/index.mjs` 使用原 adapter 的按键和测量方法，仅将步行演示从 55 屏幕帧延长至 112 帧。划桨仍为 56 帧。`studio/forge/observed-effects/index.mjs` 将完整快照转给 author，保留旧精简计数格式。生产分派不依赖验证目录或走法脚本，author 和 bridge 不反向依赖宿主。

## 可复查结果

1. `baseline.json` 是改动前的原 25 类 × 3 分支合成摘要。固定配置为松岚、普通、目标 5、平顺、种子 137。比较选项、原描述、决策、首步、手势可用性、手感、演示按键和合成变化提示，25 组摘要以及注册表、合成目录摘要均原样匹配。未读取真实库，不能据此断言全库逐条验收。
2. `fixture.mjs` 以白名单装入实际模块，使用三个自造记录、简化菜单元素及模拟上游。给原有两条驾驶选择和一个空位插入高权重接力及伪档案，候选与顺序完全不变。实跑工作台 all 的 plan、validatePicks、compact、readRecipe 和 bridge 的 isRelayPlan，三分支重读均是明确自选。旧版 compact 底层仅模拟提取 version、ids、options。未调用真实存储。
3. `verify.mjs` 用公开场景与工作台 paired 复播。三分支、三难度、七种时钟设定、三对手感、四组自造环境共 756 对。四组种子 1、137、8543、9999 分别对应雪峰、松岚、夜城、锦沙，目标分别为 3、5、7、5，未做种子和环境的全笛卡尔积。504 对步行中有 24 对到第 55 帧读数相同，延长后全部 756 对都能区分，末帧无动作悬而未决。这只证明输入响应有差异。
4. 108 项实测读数与三档描述一致。走一格用 7、12、19 个局内帧，按下到落桨用 0、4、9 帧。另做 108 次键位与单指点按换手对照，快照一致，重开后原样还原，旧快照反向比较无提示。
5. 三次连续点按演练确认踩盘后搭档过桥常开、两人到中列交灯后余 8 枚、划空损失两点后休息补回两点。每次只传公开触点，由实际场景逐帧结算。

## 待总控

核验时 `studio/forge/guidance.mjs` 的 `explainFeel` 对合法接力配置仍返回「暂无对照」，影响 `compare.mjs` 的说明。建议在该函数开头对 relay 分派到 `../../production/forge/relay/adapter.mjs` 的 `explainFeel`，保留无效参数回退。该文件超出本批权限，未改。总控另核自选目录、请求限制、首步与运行时、离线嵌入及发布包。以上为合成记录和实际场景程序验证，未做浏览器真人、设备或整包验收。
