# 第 11 轮 D 批 · 公开游戏截图色彩测量

全库 3,341 款中，2,810 款有截图测量值，占 84.1%。全部来自 Steam 公开全年龄截图，每款交付首个合规序号的一帧，封面 0 张。其余 531 款查询返回 null。仅用于画面线索，未改编排、渲染、端口或共享索引。

## 接线

```js
import {paletteFor} from './library/photometry/index.mjs'
import {records} from './library/live-catalog.mjs'
const r = records.find(row => paletteFor(row))
console.log(paletteFor(r))
```

入口只依赖同目录 facts.mjs，同时核对百科 id 和数值型 steamId。每次返回新对象，字段为 colors、light、chroma、contrast、temperature、samples、source、digest、kind。实际样本固定 `samples=1`，`kind` 为 `screens`。source 是公开产品详情页，digest 是该帧 JPEG 字节的 SHA-256。查无数据请保留空缺。没有把插图、题材、游戏名或代码哈希转换为颜色。

## 样本去向

| 检查 | 款数 |
|---|---:|
| 无可用 Steam 编号 | 347 |
| 商店不可见、未返回或有访问限制等 | 90 |
| 应用、链接或名称不一致 | 44 |
| 无公开全年龄截图列表 | 42 |
| 通过商店元数据检查 | 2,818 |
| 首次采样触发大小上限，未生成统计 | 3 |
| 缩略图尺寸或色彩模式不符 | 3 |
| 近空白或有效像素不足 | 1 |
| 已出现过的帧摘要 | 1 |
| 实测入表 | 2,810 |

首轮图片请求共 2,818 次，除 5 个明确拒收结果外，另有 3 次收到 HTTP 200 且 curl 返回 63，触发 128 KiB 限制。首轮未将这 3 次错误逐条写入缓存，清单标为 missing-statistics，统计项为 absent。后续采样脚本将此类错误记录为 size-limit。本次未重新请求这些图片。

在 2,994 个 Steam 编号中，接收率 93.9%。按顺序核对规范化后的商店名称，百科主名匹配 846 款、英文名匹配 1,941 款、已有别名匹配 23 款。名称须完整一致，去除大小写、标点、空白、商标与组合音标差异。每条还须同时通过应用编号、商品类型、商店详情路径和截图目录检查。

应用号取自项目内已有公开商品编号。元数据使用 [Steam 公开商品查询](https://api.steampowered.com/IStoreBrowseService/GetItems/v1/) 的 include_screenshots，地区随匿名商店页面实际返回值。只从 all_ages_screenshots 选择，并剔除同时出现在成熟内容列表的路径。无登录、Cookie、地区覆写、跳转跟随、代理切换、原尺寸回退或非官方镜像。详见 [Steamworks 截图规范](https://partner.steamgames.com/doc/store/assets/standard)。

只接受商店页面直接展示的 116×65 规格缩略图，校验 HTTPS、域名、应用目录、文件名、200 状态、image/jpeg、JPEG 头与 RGB 解码尺寸。保持比例时实际宽高可能略小。正文和图片没有写入交付物，原始 JPEG 只在内存中统计。忽略目录 .local/photometry/ 仅保留匿名元数据索引、时间、摘要、无坐标直方图和聚合量。

## 指标和解释边界

统计 20,781,955 个有效像素，124 张仅在相对两边同时接近纯黑时排除边缘。每条边须至少 97.5% 的像素三通道均不超过 13，每侧最多排除该方向的五分之一。近空白、异常比例或重复字节不入表。共 2,810 个不同 JPEG 摘要、2,788 种有序三色组，49 款内部存在重复色块，其中 4 款三色相同。另有 6 款对比度小于 0.05。渲染侧应单独保障操作提示和目标的可读性。不同作品出现相近或重复量化颜色可属正常。

| 字段 | 计算方法 | P10 | 中位数 | P90 |
|---|---|---:|---:|---:|
| light | 编码亮度 Y′ 的均值除以 255 | 0.1466 | 0.3425 | 0.5857 |
| chroma | 每像素 RGB 最大值减最小值，求均值除以 255 | 0.0569 | 0.1459 | 0.3032 |
| contrast | 整数 Y′ 的 P90 减 P10 后除以 255 | 0.2235 | 0.4392 | 0.6902 |
| temperature | R 减 B 的均值除以 255 | -0.112 | 0.0408 | 0.2075 |

Y′ = 0.2126R + 0.7152G + 0.0722B，直接使用解码的 8 位 RGB 通道。前 3 个指标在 0 至 1，temperature 在 −1 至 1，负偏蓝、正偏红。这里只比较显示编码值，无法推断物理照度、开尔文色温、具体光源方向或场景结构。

colors 按阴影、中间调、亮部或强调色排列。把 RGB 各通道降为 5 位，按亮度排序后分别取累计像素第 3% 到 28%、37% 到 65%、78% 到 98% 的区间。在每组选择像素最多的 3 位通道色群，亮部按通道跨度增加权重，最多 2 倍。输出离该群中心最近且实际出现的 5 位颜色桶并扩回 8 位。单个通道量化误差最多 7 级，色块不保证原始像素恰好等于显示的十六进制值。

## 独立复算和换帧抽样

Python 独立复算全部 2,810 份聚合量，核对量化上下界、直方图分位和三色所在区间。可供换帧的 2,808 款按首帧亮度四等分，组内按固定种子 20261215 随机各抽 12 款。另取公开列表中部的一帧，逐坐标复核二次解码与直方图。有效 47/48 对，第二组有 1 张比较帧近空白，未补抽。第二帧仅用于检查稳定性，不混入主表。

| 两帧绝对差 | 中位数 | P90 | 最大值 |
|---|---:|---:|---:|
| light | 0.0726 | 0.2784 | 0.5265 |
| chroma | 0.0309 | 0.1316 | 0.279 |
| contrast | 0.1177 | 0.353 | 0.5726 |
| temperature | 0.0785 | 0.2862 | 0.5393 |

其中 12 对亮度相差至少 0.15，14 对的冷暖方向相反且两侧绝对值均达到 0.04。这两个阈值只用于描述本次抽样。商店截图由发行方挑选，可能包含 UI、菜单、过场、天气或特殊场景。无法保证它代表整款游戏、真实玩家视角或某关卡常态。分层抽样用于观察换帧风险，不能据此宣称全库画面还原率。

## 复验

在项目根目录执行，浏览器模块无外部依赖。前两条检查交付物及离线模拟的请求边界。后两条需本机 .local/photometry/ 中的原有非空间统计缓存，均不联网。交付时 8 项 Node 测试、5 项 Python 边界测试通过。

```powershell
node --test library/photometry/index.test.mjs
python -B library/photometry/boundary.test.py -v
node library/photometry/build.mjs --verify
python -B library/photometry/crosscheck.py --verify
```

离线构建使用 Node.js 24，独立复算使用 Python 3.11 标准库。边界测试和可选采样还需要本机 Pillow 解码器，本次为 12.2.0。facts.mjs 是查询表，summary.json 存放覆盖、分位和文件摘要，manifest.json 记录应用号、规范名称摘要、商店响应批次、截图序号、缩略图 URL 摘要、尺寸及排除记录。validation.json 记录抽样和二帧数值。商店可能更新截图，摘要只证明本次字节对应性。

仅在另行确认需要重新采集时，按下面顺序运行。已有检查点会跳过，请勿并行启动两个图片队列。--save 会重建本目录的统计文件，正常验收无需执行。

```powershell
node library/photometry/source.mjs --fetch-public-metadata
python -B library/photometry/sample.py --fetch-public-thumbs
node library/photometry/build.mjs --save
python -B library/photometry/crosscheck.py --fetch-comparison --save
```

元数据每批最多 22 款，批次间隔 1.5 秒。图片单请求串行，间隔至少 0.52 秒，每百次额外休息 3 秒。比较帧间隔至少 0.64 秒。遇 HTTP 401、403、407、429、451、Retry-After 或重定向等访问拦截保留停止标记，不尝试绕行。单次连接失败按次数退避，连续三次传输失败终止。
