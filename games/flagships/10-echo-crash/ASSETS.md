# 制作来源与使用范围

| 类别 | 来源与实现 | 范围 |
|---|---|---|
| 07 主车、靶车与设施 | 本作程序几何，src/coupe.js、finish.js、vehicles.js、hydro.js、valley.js、geo.js | 米制，可修改。无品牌无人测试车 |
| 峡谷与路面 | 本作程序化山体、针叶林图集、岩石与草甸，混凝土和水幕材质，程序天空、动态环境反射、积水镜面和泛光。树冠为交叉裁切面，雾气由着色器与精灵合成，详见 alpine.js、hydro.js、sky.js、road.js、optics.js 和 view.js | 浏览器实时生成，无外链 |
| 泥湾八字赛 | 自写中心线、轮位地面受力与对手控制，程序生成 70 年代风格的老车、编号、笼架、泥污、护墙、轮胎、帐篷和飞溅。src/course.js、tyres.js、race.js、fastback.js、cars3d.js、dynamics.js、structure.js、soil.js、mudscape.js、roost.js | 无第三方商业模型、图像、字体文件或音轨 |
| 货场与混编车队 | src/yard.js、garage.js、pickup.js、van.js、tractor.js、drivers.js。自建货运吊架、货箱、工业储罐、三种无品牌商用车及驾驶逻辑 | 程序建模与材质，无外部车型文件、车标、实车录音或竞品代码 |
| 混编赛与物理对照 | garage.js、tyres.js、drivers.js、race.js、structure.js、dynamics.js、audio.js、view.js 和 tools 内的实录及碰撞测试工具 | 车型、动力参数、排气音和损毁均为自制游戏内容。侧向对照取自同一物理和渲染程序，另加设备字体标注。无外部录音 |
| 对手驾驶研究 | [Wreckfest 2 开发更新](https://store.steampowered.com/news/app/1203190/view/649244263790412252) | 参考选线、制动和车流交互等通用设计 |
| 山雾 | hydro.js 的局部密度场沿视线采样，alpine.js 的针阔叶树群按坡面分布 | 自写程序渲染，无贴图下载 |
| 新玩法研究 | https://wreckfest2.thqnordic.com/ 与 https://www.beamng.com/game/about/physics/ 及其公开玩法、技术文档、开发者更新 | 只研究通用机制与公开技术原理，无相关游戏文件进入本作 |
| 音乐、引擎与碰撞 | 本作 Web Audio 合成器、节奏和噪声包络 | 无采样音轨或外部授权服务 |
| UI | 本作 HTML、CSS 与 SVG 按钮，设备字体栈 | 不嵌入商业字库 |
| 设计图 | 任务授权的内置 image_gen。原工程 art-direction/valley-v1.png、car-v1.png、yard-v1.png，提示词 prompts.json | 项目设计与本地审片，未当作运行时贴图或背景 |
| 研究 | https://github.com/lovisdotio/low-sun 、对应技术笔记及公开实机预告，仅观察流程和通用玩法 | 无其代码、角色、资产或音轨进入游戏。研究抽帧仅留在工作目录 |
| Three.js 0.180.0 | npm three，MIT，详见 node_modules/three/LICENSE | 构建时附完整声明 |
| 70 年代美式车造型 | [MotorCities 设计史一](https://www.motorcities.org/story-of-the-week/2019/the-1970-mustang-models-offered-a-sporty-design)、[设计史二](https://motorcities.org/story-of-the-week/2024/the-1970-pontiac-gto-was-a-great-american-design) | 参考时代比例。车型、涂装、车灯和车身曲面自行设计，未引入相关图像、商标或模型。未作商业发行法律清查 |
| cannon-es 0.20.0 | npm cannon-es，MIT，详见 node_modules/cannon-es/LICENSE | 构建时附许可与署名 |
| Planck 1.4.2 | npm planck，MIT，详见 node_modules/planck/LICENSE.txt | 构建时附完整声明 |
| 构建与测试 | esbuild 0.25.11、Playwright 1.56.1、系统 Chrome 和 FFmpeg | 工具不嵌入玩家页，npm 依赖版本见锁文件 |

0.8 增补的弯道激斗赛、倾斜弯道、飞坡挡网、轮端损坏模型、车身剥漆和状态图示均为本工程原创。整场录像直接采集自可玩页。轮毂近景由独立双车试验拍摄，无外部车模、商标、合成冲撞画面或参考游戏音轨。

本次公开源码供协作开发与复核。原始设计图和短片未随源码发布。第三方依赖遵循各自的许可，原创素材的再分发请另行确认。
