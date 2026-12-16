# 橘子山小铺 · 可改分享版（AH 内测）

双击 [轻松 3 瓶版](橘子山小铺-可改版-轻松-3瓶.html) 即可游玩。HTML 大小 65,336 字节，SHA-256 为 `280af9fc677e7e1f281e67e98bc9c3d80a8a49d70e4a55ad2f2c530974978546`。只需传递这一个文件。

## 给试玩者

按住拉枝，指针进到绿区偏右时松手，回退到绿区偏左再按。累计 0.9 秒摘一颗。两颗榨一瓶，再点交付。苗圃浇水后换轮，两轮可摘。树上只有 12 果，做 7 瓶还要从苗圃收两颗。

点「改一版」选 3、5、7 瓶与轻松、普通、挑战。连续过载上限分别为 4、3、2 次。

- **另存新文件**只下载刚选择的规则。点取消继续原局，已有订单和果袋保留。
- **应用并重开**用新规则从零开始。顶部「下载本版」保存已生效规则。通关后也能继续改版。
- 新文件打开后始终从零开始，可以重复改版。浏览器若提示保存，请保留 HTML 扩展名。

## 给接入者

旧入口已经能应用后重开并下载。这里沿用旧版的 `createHarvest`、`createArt`、`mountOrchard` 以及静态页面布局和样式，新增无需清空当前局的另存方式。旧入口、原运行时、美术、原打包器均未改动。

从项目根目录运行，参数缺省为轻松 3 瓶。生成位置固定在本目录。遇到同名内容不同的文件会停止，不覆盖。

```powershell
node studio/orchard/pass-along/build.mjs 3 easy
node studio/orchard/pass-along/build.mjs 7 hard
```

[构建器](index.mjs) 的 Node 接口返回 `{html,filename,label}`。仅打包时需要仓库源文件，普通收件人不需要 Node、站点或本地服务器。已有工具若需调用，可直接按 UTF-8 保存 `html`。

```js
import {buildPassAlong} from './studio/orchard/pass-along/index.mjs'
const {html,filename}=await buildPassAlong({target:5,difficulty:'normal'})
```

站内若要增加链接，直接链接成品 HTML 即可。需要动态打包时可给 `buildPassAlong(config,read)` 传一个可信构建期读取器，按 URL 提供相邻 `index.html` 与 `style.css` 的源码字符串。三个函数从静态相对导入取得，需保留其自包含源码。离线再保存只用内置静态布局、样式、函数及两项有效规则，不序列化活动 DOM、存档、输入文本或用户标识。无外链、外部脚本或第三方包，CSP 禁止网络连接。

## 实机复验

[完整读数与摘要](evidence/run1/report.json) · [开局](evidence/run1/start.webp) · [桌面另存](evidence/run1/choice.webp) · [390 宽收件](evidence/run1/second.webp) · [320 宽改版](evidence/run1/touch-edit.webp) · [苗圃成熟](evidence/run1/garden.webp) · [七瓶通关](evidence/run1/win.webp)

| 离线文件 | 实际操作与结果 |
| --- | --- |
| 轻松 3 瓶 | 拉枝采果、榨汁、交付一瓶后，直接另存普通 5 瓶。取消后仍是 1/3 和 8 币。 |
| 普通 5 瓶 | 从实际下载件重开为 0/5。触控采果后改为挑战 7 瓶，应用重开清空果袋，从顶部下载。 |
| 挑战 7 瓶 | 再从实际下载件重开为 0/7。连续两次过载失败后重试。12 颗树果交 6 瓶，两块苗圃各浇水两次并换轮，采下两果，榨汁交付后为 7/7 和 56 币。 |
| 回到轻松 3 瓶 | 在结算窗口改版另存，重开归零。该文件与第一份成品逐字节一致。 |

三次浏览器下载均与独立干净构建逐字节相同，原网页插入的测试标记也未带入。测试使用 Chrome 159 隔离临时目录、网络离线、真实文件路径、原生动画时钟、键鼠及触屏模拟。仅读取界面提供的力度与进度，不直接写入游戏状态。四次打开均显示浏览器断网，未记录 HTTP(S) 请求或页面脚本错误。构建测试覆盖 9 种组合及错误参数。未测实体手机、其他浏览器或真人操作。

```powershell
node --test studio/orchard/pass-along/tests/build.test.mjs
node studio/orchard/pass-along/tests/relay.mjs
```

浏览器复测可用环境变量 `CHROME` 指定本机 Chrome 路径。需要保存新截图时在最后一条命令末尾加新目录名，例如 `repeat`，结果写入本目录的 `evidence/repeat/`，既有记录不会被覆盖。
