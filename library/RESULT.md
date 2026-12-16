# 百科组交接

2026 年 12 月 14 日 · 第一阶段本地验证

[目录模块](./catalog.mjs) 按项目约定命名导出 `games`。保留原清单的 56 个编号、分组和类型，另收录光遇、侠盗猎车手 V、小丑牌。合计 59 款、8 个入口。每款有独立简介和一个供工作台直接取用的 `question` 字符串。原名可以从 `title`、`en` 或 `aliases` 找回。

## 怎么使用

从工作台或融合模块引入数据时，用作品和时刻各自的编号保存选择。不要用数组顺序或中文显示名代替编号。

```js
import { games } from '../library/catalog.mjs'

const game = games.find(g => g.id === 'E2')
const moment = game.moments.find(m => m.tag === 'garden')
const pick = { gameId: game.id, momentId: moment.id, priority: 'must' }
```

| 数据范围 | 数量 | 交互含义 |
| --- | ---: | --- |
| 仅百科 | 35 款 | 时刻为空，可用提问继续描述 |
| 只有研究时刻 | 1 款 | 空洞骑士的能力解锁和折返探索需另做 |
| 只有体验偏好或另含研究项 | 13 款 | 可选配色、节奏、容错或目标长度，仍需确定核心玩法 |
| 含核心玩法标签 | 10 款 | 航线 5 款、订单 3 款、方格 2 款，只提取选中部分 |

共有 24 款提供 56 个时刻，含全部指定的 15 款。10 个时刻对应核心玩法，24 个对应偏好，22 个标记为 `unsupported`。例如整盘滑动合并、多人牵手、自由城市和牌型连锁都需另做。保留研究项的原意并交给融合环节提示差距。能检索、能表达意愿和已经能玩是三项独立判断。

## 资料与限制

[来源表](./SOURCES.md) 按编号列出英文身份、年份、版本依据、主链接和必要的补充链接。资料采用已核实的部分设备与渠道，未穷举各地商品。遇到系列入口时，F5、F6 分别选用 EA SPORTS FC 26 和 Football Manager 26。年份以所述版本正式发行为主，详情见来源表。

- `Origin` 是指向 EA app 的历史搜索词，不能把它当成现行商店。H4 保留 Steam 历史页供核对，渠道列表移除了 Steam。
- 目录只含本地文字和链接字符串。未获取商业素材或授权。导入时无请求，离线工作台无需打开任何来源页。
- 测试核对结构、原始清单、检索冲突、标签、边界和资料表的一致性。未购买或安装原作，未实测各地区渠道、工作台联调、游戏制作效果或手机浏览器。未产生参与者数据。

## 本地复现

在项目根目录运行，验证环境为 Node.js v24.16.0。无需安装依赖。

```powershell
node --check library/catalog.mjs
node --test library/catalog.test.mjs
```

本轮语法检查通过，9 项测试全部通过。另在没有网络接口、浏览器对象和 Node 全局对象的独立上下文中加载同一份模块，拒绝所有依赖导入。下列命令应输出 `evaluated 59 56`，Node 可能提示虚拟机模块处于实验阶段。

```powershell
@'
import { SourceTextModule, createContext } from 'node:vm'
import { readFile } from 'node:fs/promises'
const code = await readFile('library/catalog.mjs', 'utf8')
const mod = new SourceTextModule(code, { context: createContext(Object.create(null)) })
await mod.link(() => { throw Error('目录不应引入依赖') })
await mod.evaluate({ timeout: 1000 })
const { games } = mod.namespace
console.log(mod.status, games.length, games.flatMap(g => g.moments).length)
'@ | node --experimental-vm-modules --input-type=module -
```
