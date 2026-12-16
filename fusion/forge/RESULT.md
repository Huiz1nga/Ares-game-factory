# 三款档案编排

入口为 [index.mjs](index.mjs)，仅导出同步纯函数 `compose(rows, options = {})`。不依赖页面、网络、存储、时钟或旧运行时。未改动既有创作室和旧版融合流程。

## 接入

在 `studio/forge/` 下的入口模块中使用下列导入。调用方保留三行原始档案及排序，作者换行或改选后，用新数组重新调用。

```js
import {compose} from '../../fusion/forge/index.mjs'

const plan = compose(rows, {difficulty:'normal', seed:417, target:5})
if (plan.status === 'ready') {
  const scene = createScene(plan.config)
}
```

宿主按 `config.engine` 选择对应的 `createScene`。`blocked` 时 `config` 恒为 `null`，不要挂载、导出或自动调序。仅将 `config` 传给运行时，所有说明使用纯文本呈现。

| 位置 | 决定的场景字段 | 对应档案文案 |
|---|---|---|
| 第 1 行，玩法 | `engine` 和 `pattern` | `play` |
| 第 2 行，画面 | `world` | `art` |
| 第 3 行，操控 | `feel` | `touch` |

- 要求三个不同的档案编号。第一行无玩法、重复编号、缺少对应字段、无效枚举或非法关卡选项均阻断。第二、三行可以没有玩法。可行的调序只写入 `alternatives`，以原始行号描述，需作者同意后由宿主执行。
- 可选字段仅有 `difficulty`、`seed`、`target`。本批缺省值选为 `normal`、`1`、`5`。支持 `easy / normal / hard`、整数 `1..9999` 和数值 `3 / 5 / 7`。其他选项忽略，不能覆盖三行决定的字段。操控参考以 `flow` 为默认对照，第三行明确选择该值会提示与默认一致，缺少手感仍会阻断。
- `title` 取自 12 个原创玩法与场景组合名，调节种子、难度、目标不会改名。`summary` 含操作、关卡节奏、目标及简化范围。`contributions` 始终为与原顺序对应的三个字符串。档案标题、原描述和来源链接都不驱动玩法，模块不访问 `source`。
- `gaps` 先列阻断原因，再列各档案 `limit` 指定的限制。可用方案也会保留限制，宿主请按 `status` 分支。`alternatives` 为建议文本数组，不包含自动执行的方案。

## 复验

从工程根目录运行。根测试清单未修改。

```powershell
node --test fusion/forge/tests/*.test.mjs
node fusion/forge/tests/browser.mjs --evidence
```

- 12 项 Node 测试通过。包含 512 种角色可用性组合，逐一对照六种排列，验证原次序不能使用时不会自动换位。
- Node 24.16.0 与隔离 Chrome 分别核验 108 种档案参数组合，乘以三档难度、三种目标和种子 1、417、9999，共 2,916 份配置。另比对初版、首项无玩法、重复编号、手动改序四份完整返回值。模块 SHA-256 前十二位为 `b679b5fa6147`。
- [合成档案](tests/cases.json)与[核验结果](tests/evidence.json)保留在本目录。第二条命令用独立临时浏览器目录和本地文件载入相同模块字节，无需服务。可用 `GAME_CHROME` 指定浏览器路径。去掉 `--evidence` 可只核验，不刷新记录。

本批边界为纯编排。尚未联合其他组验证三个场景的实际输入响应、地形、得分、难度和导出。`ready` 表示配置可交给场景，没有真人或通关结论。
