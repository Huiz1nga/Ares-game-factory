# AF · 玩法排除范围

仅修改 `studio/forge/boundaries.mjs`。在项目根目录运行以下命令。

```powershell
node --test studio/forge/avoidance-tests/boundaries.test.mjs
node studio/forge/avoidance-tests/compare.mjs
```

## 结果

7 组动作测试通过。其中 6 种排除对象两两相接、每对换 4 种连接方式，共 144 种组合。另查 8 条自造短句的断句、局部排除和上游误拦。脚本只读公开函数、手动动作行和自造输入。未调用真实库、旧测评或完整工作台。

- `excludedMoves(phrase)` 仍返回可修改的 Set。入参是已经决定要排除的短语，允许开头的否定词已经由上层去掉。连续否定逐项求并集，具体动作只在本项内缩小范围。整类拒绝仍然生效。
- `blocksRule(set,value)` 优先使用 engine、pattern，也接受 code、选择键或动作代码字符串。拒绝踢球只排射门，保留网球回击和高尔夫推杆。拒绝球类则排整个 sport。分开处理换牌、手牌回能与花色连锁。
- 在三条 deck 路线均以真实场景按一次确认键，抽牌堆从 3 张降至 2 张，手牌数保持不变。拒绝抽牌或自动补牌会排除整类。要求手动出牌且绝不补牌时，现有机制无法兼得，需由上层说明冲突。
- 拒绝自动向前会排除固定前进的 drive、fly；拒绝自动转向、交货或推箱会保留手动操作。拒绝同屏接力会阻止三个自选动作，拒绝划桨只排 relay.pulse。工序接力对应 dispatch.switch。没有新增接力推断或候选。
- 单独的形容、场地、角色行为或条件句仍须由上游定范围。这里只解释已否决动作，不能单凭一个短语决定整句的正反意图。

## 总控接线

1. `request.mjs` 的 checksFor 中，把取排除集和空集二次匹配的两行整体换为下行。可选第二参数在每段未命中时才调用，跳过被明确保留的动作、代操作和已识别的场地。命名作品依旧不启用词典兜底。

```js
const moves=excludedMoves(s,tokens.mentions.length?null:operationSuggestions)
```

2. `compare.mjs` 的 blockedByOuterFallback 重现原有空集兜底顺序。自动交货、自动推箱、自动开车三例分别错误封掉 workshop.sweep、logic.sweep、drive.sweep。按上述接法，三例局部排除均为空。
3. blockedBySpeech 直读 `parseActions`。在本轮现场，“拒绝自动换牌，但我要自己换牌”仍额外封掉 deck.switch。请核对 `library/action-context/index.mjs` 的 deny，特别是重新排名和无条件换牌分支。建议先区分代操作再补充动作，避免手动换牌再次误拦。
4. 需要上游保留互斥要求的追问。排除层只交付禁用集合，不能据此确认已消除冲突、已同意简化或已正确选出新玩法。
