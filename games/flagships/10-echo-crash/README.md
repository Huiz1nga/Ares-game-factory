# 回声车场 · 弯道激斗赛 0.8.0

## 从仓库开始

本目录已带 `dist/index.html`。从上一级 `index.html` 选择「回声车场」可直接进弯道激斗赛。修改前执行 `npm ci`，修改后执行 `npm run build`，会更新 dist 并生成下文的 exports。需要联调宿主时再执行 `node tools/pack.mjs`。录制材料、外部对照与设计过程文件未随源码分发。

## 开始三圈混编赛

双击 exports/Echo-Crash-Mixed.html 或打开 http://127.0.0.1:47922/?pack 。默认驾驶 07 号长斗皮卡。7 名本地电脑车手从前后两侧一起进入直道。倒数结束时八辆车的起始速度都是 24.6 m/s（约 89 km/h）。三圈限时 165 秒，争取进前三。按住 W 可使用辅助驾驶，A/D 接管转向，F 切直控，S 刹车或倒车，空格手刹，E 归位罚停 2 秒，R 重新开始。按 B 在高速混编和货场折返赛间切换。?pack&classic 仍可进旧货场的 11 m/s 滚动发车。发车前按 1 至 4 或点车型换车。赛中 V 回放，K 换镜头。直接开车的引擎、对手、物理和录像一致。

- 新混编赛每圈 267.93 米，两段 46 米直道接带倾角的右弯。两处飞坡边缘另有单侧抬升。电脑车手根据相对速度提前变线、抢弯心、并排挤压或收油，遇到横车和残骸会重新选线。新赛道将壳体和护栏接触摩擦上限按 1/120 秒步长换算成冲量，飞坡旁有高挡网。车辆受困会检查后车，再尝试倒车和掉头。
- 车况按局部冲击与累积挤压、动力损失、脱落件、车轮受损计算。右上图标前方朝上，黄色表示局部受损，车轮变红且歪斜表示卡死，红叉为脱落。卡滞会产生拖拽和偏航，掉轮会失去该轮支撑、制动和驱动力。脱落的车轮可滚动、再碰撞。弯道激斗中失去全部前轮或后轮，或多轮失效且连续 6.5 秒无法起步会退赛。残车仍可撞击。E 归位保留损伤，不能复活退赛车辆。车型分区屈服与刚体耦合属于简化模拟。
- 车辆用独立扭矩、挡比、升降挡时机、油门和制动压力响应、转向响应与前后轴抓地参数。卡车六挡，另外三款四挡。按各轮速度、悬挂和载荷计算力，车轮按内外侧转弯半径取不同角度。损伤会改变转向、车轮定位和动力。分区车架、车顶横梁、前后舱、零件固定点与屈曲折痕因车而异。镜头和撞击声按冲量、实际质量和受力方向计算。牵引车使用低转速排气和增压声。
- 对手计算车尾扫过的范围、弯道里外距离、侧向空位和飞坡落地区域。受撞后收油反打，逆向时优先寻找转身空间。车群受阻会依次尝试倒车，脱困失败或翻覆才尝试归位。归位前还要检查短时间内接近的车辆。比赛可能堵塞，碰撞、翻覆和归位不会被隐藏。
- tools/fieldtest.mjs 可重现固定步长交通测试。参数依次为目录、std / dock / pack / fast（新混编）、车型索引 0–3、试次 0–2。0 持续给油，1、2 在第 2.7–3.35 秒、第 4.1–5.3 秒收油。结束条件是玩家完赛、退赛或超时。tools/handling.mjs 在无其他车辆干扰的压实土平面测试加速、制动、转向与纵向追尾，后者以 54 km/h 起始。tools/contactfilm.mjs 是另一组引擎定步对照，货场路面同速 55.7 km/h 起滑，滑行至碰撞后比较两车损毁。两种对照都是游戏内模拟，不代表真实车辆测试。
- 全程实机录屏命令为 node tools/record.mjs qa/full pack pickup 。需要本地服务、Chrome、FFmpeg。正常浏览器时钟，脚本通过键盘按住 W，倒数前开始录制，直到成绩页，保留游戏声音。

- node tools/wheel-lab.mjs 可复建货场双车侧撞的四分之一速近景。该独立试验的车位、初速度与相机固定，逐帧推进相同的轮损与刚体求解器。

## 货场折返赛与选车

打开 exports/Echo-Crash-Yard.html 或 http://127.0.0.1:47922/?dock&car=tractor 。货场在水电站下游，约 304 米一圈。长直道接起伏坡、积水和连续回头弯。与另外 7 名电脑车手跑 3 圈，165 秒内争取前三。N 在两条赛道间切换并重置比赛，B 在泥湾更改发车方式。切回泄洪谷用 G。

在倒数前点选或按数字选车。1 溜背跑车 1425 kg，2 长斗皮卡 1930 kg，3 短鼻面包车 2140 kg，4 三轴牵引车 5650 kg。R 重开后可以重新选择。地址参数 car 可选 coupe、pickup、van、tractor。四车有独立外形、轮距、重心、质量、制动、动力、钣金碰撞体和掉件。重车要提早减速，面包车要避免侧身上坡。牵引车仅有车头，后桥并胎共用轮毂接地点，后两桥分别判定轮毂损伤，同侧共享部分车架形变。各车共用按比例适配的局部损伤网格。

src/garage.js 定义整车和可脱落件，src/pickup.js、van.js、tractor.js 生成三款商用车，yard.js 生成货场设施。src/drivers.js 错开各车选线时刻，评估车宽、车速、车辙和弯心。遇到慢车会尝试越过，没空位时跟车。并排时保留横向间隔，接近交叉点时估计横穿车抵达时刻。受困时尝试倒车，持续受堵或翻覆会归位，仍可能发生挤压和连撞。默认为单人驾驶辅助，常规赛按住 W 且不打方向时还会尝试解困和归位。按 F 切直控可关闭。对手为本地模拟，不含联机。

## 泄洪谷

在雨后的封闭试车场里，选一拨横穿路口的靶车，从侧面切入，让第一辆车把冲量传给下一辆。默认卷入 4 辆就达标。撞上护栏可能提前结束试验。

## 交叉冲撞

打开 exports/Echo-Crash-Impact.html，或在本机地址后加 ?rush。两组老车分别从八字两环以约 100 km/h 的速度进入飞坡。默认按住 W，体验水坑上方交叉撞击。提前收油、踩刹车或换线会改变相遇时刻。外侧红色高坡容易抬起单侧车轮。按 E 扶正并保留损伤，按 R 换回完好的车。B 切换常规发车与交叉冲撞，K 循环追车、低侧与前视，V 慢放本局最近最多 5.7 秒，再按 V 返回驾驶并重新按油门。交叉冲撞开场回放用水坑旁机位。两处起点按各自起跑线计算三圈进度。断网版不需要安装依赖。

## 泥湾八字赛

直接打开 exports/Echo-Crash-Mud.html，或在本机入口后加 ?race，G 可在泄洪谷和泥湾间切换。3 圈 8 辆，限时 165 秒，前三名达标。每次切场地会开始新一局。W 启动倒数并加速，AD 转向，S 刹车倒车，空格拉手刹，E 退回附近空位并停驱两秒，R 重新发车，V 回看最近最多 5.7 秒。T 在起跑前切换均衡四驱和长挡后驱，F 在辅助和直控间切换。默认辅助会在持续给油且无方向输入时修正线路并协助过弯制动。触控按钮提供两种设定及切场地、归位。

赛道定义在 src/course.js。src/tyres.js 计算每个车轮接触位置、载荷变化、侧偏和纵横向力限额。src/race.js 管理八车竞赛、路径进度、分区损伤、AI 和本局尾段回放。src/dynamics.js 用 120 Hz 的 Cannon 刚体、分段碰撞盒及护底与车顶触点解算六自由度运动。各轮弹簧、阻尼、接地摩擦、侧偏和制动限额按轮独立计算。车身由 src/structure.js 的 69 节点和 392 根杆件以 480 Hz 近似局部屈服及断裂，带动外皮和前后舱、车顶碰撞盒收缩。车轮损伤改变转向和抓地，前舱损伤限制输出。四块可掉件继承原车的点速度，脱离后单独模拟 12 秒，最初 0.32 秒忽略与车辆的接触。

src/soil.js 在 12.5 厘米网格记录轮胎载荷、侧滑与行驶距离造成的泥地压陷与两侧堆积。后车轮胎读取实时高度与横坡，回放按时间还原网格变化。脱落零件和车顶接触另用较粗的基础地形。车壳局部损伤与整车刚体分开求解，没有整车软体、轮胎破损脱圈或流体力学。src/fastback.js、cars3d.js 生成原创溜背车、可拆件、泥污和反射，mudscape.js 生成赛道，roost.js 生成泥块与水花。原有三个宿主参数仍只调节泄洪谷玩法。

## 本机试玩

用支持 WebGL 2 的 Chrome 打开 dist/index.html 即可断网游玩。源代码包需要 Node.js 24、npm 和系统 tar，另装 Chrome 才能做自动操作测试。

```sh
npm ci
npm run build
node tools/pack.mjs
npm start
```

打开 http://127.0.0.1:47922/ 。单页没有外部资源请求。/host.html 用于本地隔离联调。/review.html 是保留的 0.2.0 审片页，需要独立保留的 art-direction 和 qa 目录，源码包和玩家包不携带审片素材。设置环境变量 PORT 可另开本机端口。

| 按键 | 用法 |
|---|---|
| W / ↑ | 加速。按住 W 的同时点 R 可从相同车流相位起跑 |
| A、D / ←、→ | 转向 |
| S / ↓ | 刹车，继续按住倒车 |
| 空格 | 刹车并放松侧向抓地，配合转向漂移 |
| R | 立即重新布置场地与车流 |
| V | 圈赛中或结算后看本局慢动作，再按退出 |
| F | 圈赛切换辅助与直控。泄洪谷切换自由驾驶和连锁挑战并重置 |
| C | 按住看向后方 |
| M、P | 静音、暂停或继续 |

触屏用画面两侧按钮，可同时加速转向。横屏看得更远。声音在首次操作后开启。车流循环通过路口，等待会改变切入时间。未达标可按 R 重来。

## 制作与测试

- src/config.js 管理参数与米制场地。goal 2–7、acceleration 8–14、trafficSpeed 9–16，均为整数。可在独立页地址末加 ?acceleration=8 试玩，非法值回到默认值。
- 泄洪谷的 src/rules.js 用 Planck 在地面上按 120 Hz 解算刚体、角动量、摩擦及多次接触。撞后弹跳、俯仰及侧倾由额外的弹簧与高度状态驱动。车身形变驱动顶点，碰撞壳保持近似凸多边形。滚桶倒伏后用圆形底面近似。没有整车有限元或全三维翻滚求解。
- 泄洪谷每次重击后继续模拟 3.1 秒。按首次卷入的靶车数和碰撞冲量累计分数。每次重开都新建物理世界。最多保存 368 个约 60 Hz 的快照，回放从碰撞前约 1.26 秒起读取同一条轨迹。碎屑按事件重新绘制，声响由接触记录合成，微小音色变化不影响碰撞结果。
- src/coupe.js 与 finish.js 负责主车曲面、局部水珠和动态环境反射。alpine.js、hydro.js、sky.js 与 road.js 负责山林、水电设施、天气与路面。optics.js 在支持浮点帧缓冲的桌面设备上进行高动态范围合成。触控设备使用低分辨率环境反射并省去这层合成。geo.js、vehicles.js、valley.js、view.js 组织场地与车队。src/audio.js 实时合成音乐和效果，src/main.js 负责控制、状态及宿主消息。画面检查可用 ?clean、?draft、?clay、?shot=reverse、?shot=gate、?shot=survey。
- tools/build.mjs 合并脚本、样式及许可证。tools/export.mjs 另存改参独立版。三包结构和沙箱测试见 handoff/PACK.md。
- 历史版本留在原工程 rollback/v0.7.0、rollback/v0.6.0、rollback/v0.5.0、rollback/v0.4.0、rollback/v0.3.0、rollback/v0.2.0 与 rollback/v0.1.0。直接打开该处 index.html 可回试，用该处 workspace.tar.gz 解到一个空目录复建。不要覆盖当前版本。

```sh
npm test
node tools/export.mjs 4 8 12
node tests/pack.mjs
node tests/drive.mjs qa/new-run desktop touch touch-portrait variant file custom
node tools/record.mjs qa/new-clip
node tools/bench.mjs
node tests/race-drive.mjs qa/new-race
node tools/record.mjs qa/new-lap race
node tools/record.mjs qa/crossing rush
node tests/impact-drive.mjs qa/offline
node tests/garage-drive.mjs qa/garage
node tools/handling.mjs
node tools/fieldtest.mjs qa/traffic std 2 2
node tools/contactfilm.mjs qa/test-sequences
node tools/record.mjs qa/cab dock tractor
node tools/record.mjs qa/van rush van
node tools/record.mjs qa/pickup race pickup
node tools/compare.mjs dist/index.html qa/fleet mud_beauty_0_pickup dock_face_0_van dock_face_0_tractor rush_cross_225_van
node tools/compare.mjs dist/index.html qa/hits race-start mud_face_0 rush_cross_224 rush_face_776_recover
node tools/compare.mjs dist/index.html qa/new-mud race-start race-grid race-water race-bend race-gravel
node tools/compare.mjs dist/index.html qa/new-camera chase gate run hit normal
```

导出顺序为目标、加速度、横向基速。独立默认页与导出版分开保存。操作与录屏脚本默认访问本机 47922，录屏需 FFmpeg。帧间隔来自浏览器 requestAnimationFrame，不能代表实体手机、显示器最终呈现或长期发热。重新验收请用新目录。对比脚本固定 1920×1080，手动推进浏览器帧时钟，起步、前侧和带界面均为初帧，加速与碰撞分别按住 W 推进 150 和 248 帧。用相同命令替换为旧版页面和另一个输出目录即可复拍。固定时钟截图不用于帧率统计。
