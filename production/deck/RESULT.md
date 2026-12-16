# 云港邮路 · 第四个回合选择组件

2026-12-14，生产第 5 组。独立实验，全部记录为合成演练。只写入 `production/deck/`，未接入旧编译器、工作台、旧封存或服务配置。

## 第四阶段第二批

[组牌交接页、版本设计单 API 与六组实际下载](SHELF.md) 已完成本组验证。两道 PM 回归题均可在组牌交接页保存、改版、刷新、从创作室「我的作品」找回第 2 版、恢复并下载。设计单复核与断网试玩通过。总控可从 `api.mjs` 导入 `verifyBrief` 复核所选版本。

## 第四阶段新增

[Node 版本、离线交付与证据](DELIVERY.md) 已完成本组独立验证。入口为 `delivery.mjs`，直接接受创作室 `{text,picks}` 原稿。两条新需求的初版、修改及恢复均已在断网 Chromium 从单文件打开并通关，恢复后与各自初版字节一致。合并回归 13 项通过，统一 CLI 接入由总控完成。下文记录先前独立预览阶段。

## 先试玩

在已运行的本地服务进入 [云港邮路](http://127.0.0.1:47361/production/deck/)。页头的「← 返回工作台」在当前页打开 [/studio/](http://127.0.0.1:47361/studio/)。离开页面后不会保存本局。桌面右边和手机下方可以切换开局、用一句话生成、试改并重开、恢复首版。点牌组查看抽牌堆、弃牌和投递账本。界面和插画都在本地，几何图形为本次原创 SVG，使用系统字体，不加载外部素材。

**三单胜路**　清晨短邮开局，选近岸、补给桶、出发。选左边云鲸帆入组，到白桦港选跨岭、云鲸帆、出发。选左边满载桶入组，到栖风谷选跨岭、满载桶、出发。三单共 12 金币，剩 5 燃料。键盘聚焦牌桌后按 `A 2 Enter 1 D 1 Enter 1 D 1 Enter`。R 重开。

**组牌差异**　第一站近岸出顺风帆，再选右侧金铃件，第二站跨岭出这张牌。基础 5、牌面 3、余风 1，共收入 9 金币，余额从 2 到 11。若第一站改用补给桶，同一张金铃件只赚 8。该差异写入 `ledger[].relay`。每站从两张牌中挑一张，新牌置于下次手牌首位，再补两张。用过的牌和当轮剩下的牌依次进入弃牌堆，牌抽空后依序循环。

**两种失败**　清晨短邮先跨岭出急件袋，选云鲸帆，再跨岭出引航灯。此时燃料不足，第一次不扣资源，重选引航灯再出发会失败。霓虹急件如果全程近岸且不赚额外金币，最后一单将因总收入不够被拒。最后一单结算前检查金币目标，因此账本只记成功送达的单数。

## 创作室原稿交接

同源同一标签页在 sessionStorage 的 `zaochang.deck.v1` 中保存 JSON 字符串 `{text,picks}` 后跳转至 [/production/deck/?brief=1](http://127.0.0.1:47361/production/deck/?brief=1)。两字段均需提供，无参考使用空数组。页面仅读该键，展示原话与每一项参考，完整调用 `compile(packet)`。只有核对通过且编译来源数等于原参考数才挂载。交接模式隐藏示例和仅按文本重新生成的表单。失败时给出原因和返回创作室链接，不挂载默认牌局。原稿保留在当前页签的会话存储内，试改和恢复不写回。

`node production/deck/tests/browser.mjs` 已验证同源临时会话合成交接 9 组。有效原话与两条参考生成 7 单、霓虹、严格的可操作牌局。联机、含战斗的组合参考、未知参考、配色冲突、含 HTML 的未知文本、缺参考字段、损坏 JSON、无原稿均退回。8 个退回场景无牌局、无状态事件，存储原文保持不变，返回链接可达。截图为 `tests/draft-ready.png` 和 `tests/draft-blocked.png`。这些用例直接按约定设置测试会话，未覆盖创作室发送按钮。

## 实测结果

Node v24.16.0 原生测试 8 项通过。4 配色 × 2 风力档 × 2 容错档 × 3 长度，共 48 个配置。每个配置从初始状态用公开动作搜索并重放胜路，另外构造燃料和金币各一条败路，共 144 条轨迹。配色只改变画面，余下 12 种规则组合各有确定性结果。回放检查牌张守恒、账本、金币、资源与胜负。搜索上限 12000 个状态，轨迹上限 40 步，失败直接抛错。

| 演练 | 配色 / 风力 / 重选 | 通关单数 | 金币 | 余燃料 | 新牌 |
| --- | --- | ---: | ---: | ---: | ---: |
| 清晨短邮 | 薄荷 / 标准 / 一次 | 3 | 12 | 5 | 2 |
| 试改 | 暮色 / 每条 +1 / 无 | 5 | 20 | 3 | 4 |
| 恢复首版 | 薄荷 / 标准 / 一次 | 3 | 12 | 5 | 2 |
| 霓虹急件 | 霓虹 / 每条 +1 / 无 | 5 | 20 | 3 | 4 |
| 墨岭长途 | 墨线 / 标准 / 一次 | 7 | 30 | 6 | 6 |

三套示例通过 `samples.mjs` 的原话和具体参考时刻调用同一编译器。分别使用 `D5`、`BAL`、`steam-2868840` 的牌组构建时刻，再组合不同配色、长度、严格判定与航路时刻。删除各自的组牌参考后均回到 `needs_input`。没有在原参考库上修改标签。未识别的组合标签如卡牌对战、牌型倍率没有拆成部分命中。

Chrome 159.0.8154.58 的空白临时配置通过本地站点跑完上表五局。使用 360 × 800 模拟触摸逐次点选按钮并比对事件快照，另验两种失败、余风奖励、账本、键盘、帮助弹窗、硬锁、退回保留旧局、重复挂载与销毁。320、360、390、768、820、1024 像素宽初始布局未发现页面或主操作区横向溢出。在 320 与 1320 像素宽度下点击页头「返回工作台」，均成功进入 `/studio/`。私有截图保存在 `tests/desktop.png`、`tests/mobile.png` 和 `tests/won.png`。未使用实体手机或真人盲测，未评估商业授权、用户偏好或线上兼容性。

## 在项目根目录复跑

```powershell
node --test production/deck/tests/deck.test.mjs
node production/deck/tests/report.mjs
node production/deck/tests/report.mjs --json
node production/deck/tests/browser.mjs
```

前三条离线运行，JSON 直接输出全部来源、计划、动作、轨迹与负例。末条要求已有 `127.0.0.1:47361` 和本机 Chromium 浏览器，仅连接回环地址，独立临时配置用后清理。附加 `--captures` 会刷新上述三张本组测试截图。浏览器测试不会启动或停止平台服务。

## 组件边界与接法

```js
import {compile,editions} from './production/deck/compiler.mjs'
import {mount,prove} from './production/deck/index.mjs'
const plan=compile({
  text:'选路线，送3单，允许重选。',
  picks:[{gameId:'D5',momentId:'D5-play-jt3h3n',priority:'must'}]
})
if(plan.status==='ready') {
  const versions=editions(plan)
  const proof=prove(plan.params)
  const el=document.querySelector('#player')
  el.addEventListener('zc:state',e=>console.log(e.detail))
  let handle=mount(el,versions.getPlan())
  handle=mount(el,versions.edit({target:5,pace:'brisk'}))
  handle=mount(el,versions.restore())
  console.log(handle.getState(),proof.win.actions)
  // 宿主离开页面时调用 handle.destroy()
}
```

- `compiler.mjs` 读取现有 `library/database.mjs` 的 `games`，也可把兼容的可信目录作为 `compile(input, catalog)` 第二参数。输入为 500 字以内原话和至多三款、24 项参考，优先级为 `must / prefer / exclude`。只接受完整识别的有限词组。原话可写「组牌，选路线，送五单，薄荷，紧凑，严格」。除明确组牌外，其余未指定项使用暮色、标准、一次重选、5 单。
- 仅 `ready` 返回 `engine:'deck'` 和可挂载参数。硬锁、排除传递至试改。冲突、缺少组牌意图、无效字段或参考编号返回 `needs_input`。未知原话或无法落地的参考返回 `unsupported`。本次演练的联机、9 单、卡牌对战、牌型倍率、压缩决策时间均被拒绝。失败保留当前牌局。
- `index.mjs` 为纯预览入口，支持 `mount(el,{engine:'deck',params})`，返回 `getState() / reset() / destroy()`。相同宿主再次挂载会销毁先前实例。组件自带样式并在宿主上派发冒泡的 `zc:state`。首个送达事件摘录为 `{type:'delivered',action:'send',state:{phase:'draft',score:1,coins:2,fuel:5,offers:['whale','bell'],status:'playing'}}`。完整状态还含 `params,seq,round,ledger,hand,draw,discard,added,retries,mistakes` 等。
- `rules.mjs` 的 `createGame(params)` 提供 `input(action) / snapshot() / reset()`。可用动作是 `near, far, card1, card2, card3, send, pick1, pick2`。`replay.mjs` 导出 `winningPath, replay, prove`，与网页共用相同结算。恢复会按首版配置重新开局，不保留中途手牌。版本只存在于当前页面内存。
- 固定邮路和十张原创牌，支持选路、风力与资源取舍、二选一补牌和一种跨回合加成。紧凑档只把每条航线风力门槛提高 1，未实现限时或即时移动。未提供任意卡牌编辑、战斗、自由地图、多人、存档或发布功能。新入口由总控决定是否接入。
