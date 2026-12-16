# 参考用途筛选与复验

## 接入

`library/support.mjs` 导出 `readyGame`、`startsDeck`、`rolesForGame` 和 `roleForMoment`。后两个也可从 `library/facets.mjs` 导入。请传入同一库版本的作品和该作品下的原始时刻对象。作品级用途数组按 `play / art / feel` 排列并去重。时刻级返回单个字符串，空串表示仅记入设计单。

```js
import {search} from '/library/explore.mjs'
import {facets, rolesForGame, roleForMoment} from '/library/facets.mjs'

function results(query, filters = {}) {
  // role 取 ''、'play'、'art'、'feel'。原有 play 和 art 仍筛选百科标签。
  const {role = '', momentsOnly = false} = filters
  // 先获取未套筛选条件的结果，才能看见同一菜单下的其他选项数。
  const {counts} = facets(search(query), filters)
  const menu = ['play','art','feel'].map(key => [key, counts.role.get(key) ?? 0])
  // 保留榜单和系列的专用排序。只用普通排序时也可直接取 facets 的 list。
  const rows = search(query, filters).map(game => ({
    game,
    roles: rolesForGame(game),
    moments: game.moments.filter(moment => {
      const key = roleForMoment(game, moment)
      return role ? key === role : !momentsOnly || Boolean(key)
    })
  }))
  return {menu, rows}
}

results('游戏王：大师决斗', {role:'play', momentsOnly:true})
```

`momentsOnly` 通过 `readyGame` 判定，包含只提供组牌的作品。能独立起牌局的时刻归入玩法，其他生效的 `rule` 归入手感。`transfer.mjs` 生成的简化动作按自己的用途列出，同款原始标签不会继承资格。平台和商店互斥时，用途计数清零，仍可改选可用平台或商店。

用途只说明该项可在某个原型生效。最终组合、优先级、同默认设置及冲突，仍交给创作室按实际选择核对。筛选不替换或自动勾选参考。本批没有修改界面、数据库或交接格式。

## 复验

在项目根目录执行。第二项使用独立 Chrome 临时目录和随机本机端口，不需要现有站点。可用 `CHROME` 环境变量指定浏览器可执行文件。

```powershell
node --test checks/role-facets/coverage.test.mjs
node checks/role-facets/browser.mjs
```

2026-12-14 的并行工作区，内部合成核对。以实际组牌编译器逐项试算，非组牌通过原编译器验证，画风和手感配合方格基底。4 项通过，含 987 次交叉筛选复算。另有既有 atlas 与 discovery 计分测试 15 项，以及 release-catalog 的 visible options count 1 项通过。

| 用途 | 去重作品 | 可用时刻 | 其中带 basis 的简化选项 |
| --- | ---: | ---: | ---: |
| 玩法 | 641 | 649 | 531 |
| 画风 | 245 | 245 | 170 |
| 手感 | 358 | 362 | 260 |

3,261 款共 26,582 项，1,019 款至少有一个可用时刻。1,256 项可用，25,326 项仅记入设计单。组牌识别 63 款 64 项，其中 49 款仅靠组牌进入可试玩筛选。不同用途的作品数有重叠，不能相加。独立 Chrome 159 与 Node 对全库计数及游戏王、塔兰之战、幽灵行者、使命召唤的示例选项返回一致。塔兰之战仅列方格玩法，阵营切换仍属设计项。该验证只加载模块，未验收最终界面和组合下载。

原有 120 条搜索约束及另外 40 条既有查询通过。改前改后对每个查询及其完整有序作品 ID 列表计算的 SHA-256 一致。测试会重新打印摘要，扩库后按当前数据核对。

- 120 条 `34978cedab89b589f9e36040fc3b3da45bb994b3bb3c2b3bc5603b6ff4bb9d5a`
- 40 条 `998b1f457fa4b4fd8caaff7d6b2c762ee69902215506cf9939feb4f3be021d5f`
