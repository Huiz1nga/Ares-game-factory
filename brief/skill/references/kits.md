# 纯规则与浏览器工具

源文件见 ../kits。各返回实例可并存，状态副本可以读取，不能通过改副本控制游戏。单位为秒。角色、美术、过场、UI 和按钮由作者制作。用确定的关卡数据，保证每一档都能赢。以下代码只示范接口，不提供画面。

## 共用工具

- ZC.clock((dt,t)=>模拟, (delta,t,alpha)=>绘制, {hz:120,suspend:()=>{}}) 返回 pause()、resume()、dispose()。固定步长，隐藏时暂停，恢复不追帧。delta 是真实绘制帧时长，alpha 是子步比例。不要把规则帧率与绘制帧率挂钩。
- ZC.input({ArrowRight:'right',KeyD:'right',Space:'jump'}, (action,down)=>{}) 返回 bind(元素,动作名)、held(动作名)、edge(动作名)、clear()、dispose()。bind 用指针捕获，支持同时按左右和跳跃，edge 首次读取后消费当前按下。对按钮点击与连续按住择一，不要同时处理 click 和 pointerdown。失焦会释放输入。注意键盘焦点在普通按钮时 Space 激活按钮。
- ZC.surface(canvas,{maxDpr:2,pixels:3200000}) 管理 2D canvas 的像素密度与 ResizeObserver。画布 CSS 尺寸由外部布局决定，使用返回对象的 .ctx 绘制，.width 和 .height 为 CSS 像素，可能在初次挂载时暂为 0。坐标用 .point(pointerEvent)；.resize() 立即更新尺寸，.dispose() 释放。若需要自设变换请自行使用 getContext 并处理尺寸。ZC.seed(整数) 返回确定性随机函数，装饰和规则各自用独立种子。ZC.clamp(x,min,max)。
- 在 Node 验证规则时先 import './skill/kits/runtime.js' 再 import './skill/kits/grid.js' 等，无需 DOM。

## 网格 grid

```js
const g=ZC.grid({map:['#####','#@$.#','#####'],maxMoves:0,allowUndo:true})
const event=g.move('R')
const state=g.state()
```

- 等宽字符地图。# 墙，- 或空格地面，@ 起点，$ 箱，. 目标，* 已在目标的箱，+ 站在目标的玩家，o 收集物，k 钥匙，D 门，! 危险，E 出口。收齐所有 k 开门。所有箱子放到目标、收齐 k 和 o，若有出口再抵达任一出口即胜。可以没有箱子。x 向右，y 向下，从零开始。
- g.w / g.h / g.cell(x,y) 为原地图，动态状态从 g.state() 读。player、boxes[]、goals[]、exits[] 都是 {x,y}，loot[] 加 kind。另有 moves、pushes、matched、doorsOpen、maxMoves、status、reason、canUndo。status 为 playing/won/lost，超步数 limit 或进入危险 hazard 失败，maxMoves=0 不限步。胜利优先于耗尽最后一步。
- move('U'|'D'|'L'|'R') 返回 {ok,type,from,to,box,picked,matched,status}，box 为 null 或 {index,from,to}，matched 是变化量。撞墙、连推、越界、已结算返回 {ok:false,type}，不耗步。undo() 返回是否撤销，reset() 完全复位。用事件插值动作，连按时避免把新输入画成旧格子。solve({fromStart:true,limit:50000}) 返回 {result:'solved',path:'UR…',visited}，也可能为 unsolvable 或 budget。只在关卡验证、玩家明确请求提示时做搜索，不要每帧求解。若规则有拓展，另外核实它们不会改变可解性。

### 连续移动

新版网格可选 slide:true。单次 move 会滑到前面是边界、墙、未解锁的门或本局结束。可沿途拾取多个物品、顺序开门，踩中危险格会立即停下。抵达有效出口时停止。整段只算一步，maxMoves、undo 和 solve 都按整次滑行处理。成功事件的 trail 是沿途经过的 {x,y,picked} 数组，适合插值绘制和逐个反馈。滑行不与箱子同开。起步受阻不耗步。默认每次一格。

## 横向平台 platform

```js
const game=ZC.platform({width:720,killY:530,start:{x:50,y:320},
 solids:[{x:0,y:320,w:360,h:40},{x:420,y:290,w:300,h:40,oneWay:true}],
 flags:[{x:250,y:260,w:46,h:60,spawn:{x:270,y:320}}],
 hazards:[],items:[{x:490,y:257,w:25,h:25}],exit:{x:660,y:220,w:38,h:70}})
const events=game.step(dt,{axis:1,jump:isHeld,press:justPressed})
const p=game.state()
```

- 世界坐标 x 向右 y 向下。玩家位置为双脚中心，其余矩形左上角 {x,y,w,h}。solids 是平台，oneWay 只在下降时承载。flags 按顺序编号，落地经过才点亮，建议指定有效平台上的 spawn。hazards、掉下 killY 后从最近存档点复活。items 与 flags 的 index 从零起。集齐 required 个物品后触碰 exit 即胜。required 默认全部，lives 默认 0 表示不限次，keepItems 默认 true，false 则死亡回滚到存档点库存。
- 可选 body:{w:26,h:40},gravity:1750,speed:265,jumpSpeed:625,accel:2200,brake:2700,coyote:0.105,buffer:0.14。用实际控制器实测跳高和跳远，留容错距离。不能只用理论极限估算。step 内部 120Hz 固定步长，axis 范围 -1 到 1，jump 持续按住可跳更高，press 只在新按下时给一次。支持松手短跳、离台宽限和落地前预输入。
- step 返回事件数组，可能为空。每项有 type,x,y，类型 jump、land(impact)、bump、item(index)、flag(index)、locked(missing)、fall、respawn、lost、won。state() 返回 x,y,vx,vy,facing,grounded,rect,collected(编号数组),required,deaths,lives,checkpoint(初始 -1),respawn,time,status。reset() 重开。建议短按和长按路线都可控，坠落后恢复镜头和操作，检查手机能同时移动和跳跃。不要用调试传送替代实玩。

### 弹跳着陆

在任意平台的矩形上选填 bounce，数值为正的起跳初速，上限 4000。角色从空中接触其上表面时先发 land，随即发 bounce，后者含 index 与 speed。无需额外按跳跃，不因松键缩短弹跳，升高期间仍受重力、天花板和水平输入影响。弹跳面不设置复活旗，复活点应能站稳。普通跳跃保留松手短跳。

## 经营 market

```js
const m=ZC.market({stock:{a:4},cash:0,duration:90,target:10,goalOrders:1,stations:2,earlyClose:true,
 recipes:[{id:'mix',takes:{a:2},gives:{b:1},seconds:1,cost:0}],
 orders:[{id:'first',need:{b:1},price:10,at:0,ttl:50}],
 events:[{id:'restock',at:30,add:{a:1}}]})
m.craft('mix'); m.advance(1); m.serve('first',{b:1})
```

- 使用离散整数库存、售价和余额。配方、订单、事件各自的 id 唯一。craft(recipeId) 一次性扣 takes 和 cost，等 seconds（缺省 0）后产出 gives，可做采购、加工、合成。stations 默认 1，约束非即时任务并发。serve(orderId,offered) 要求 offered 与 need 完全相等且有可用库存，成功才扣货和入账。当无需选择餐盘时可省略 offered。均返回 {ok:true,id,...} 或 {ok:false,reason}。失败原因含 closed、unknown、busy、funds、stock、inactive、wrong。不能在渲染里重复执行。
- advance(seconds) 按秒或按回合推进，订单 at 默认 0，ttl 缺省到打烊，事件按时增加 add、income 或扣 cost。先完成加工，再处理事件和过期，再按目标结算。达到现金 target 与订单数 goalOrders 后，earlyClose:true 可提早获胜，否则等到 duration。目标和订单要有明确可行的经济路线，时间允许第一次上手。不要把一大堆菜单堆成经营游戏。
- state() 含 time,duration,status,reason,stock,cash,jobs({id,start,end,gives}数组),active(可见订单数组，有 until,available),served,missed(编号数组),sales,spent,target,goalOrders,stations,reached。drain() 读取并清空真实事件数组，包含 type 为 arrive、craft、ready、served、expire、event、won、lost。reset() 重开。可画顾客、产品、手势、交易与相应环境动态，勿只画按钮和数字。

### 订单预付

可选 orders[].deposit，范围 0 至 price，price 表示含预付在内的总售价。订单出现时自动收到预付，cash 为手头可用资金，deposits 为已收但尚未完成交付的预付总额，earnedCash 为两者之差。目标按 earnedCash 及订单数判断。未履约预付款不能算作盈利。交付时收尾款 balance，sales 只计一次全价。过期退还预付，同一时刻多张订单一起结算，无法退款时结束为 lost / debt。事件 deposit、refund 带 id 和 amount。默认未填写 deposit 时维持一次性到账。

## 按钮与快速触摸

按下持续生效的方向、跳跃仍用 ZC.input 的 bind。撤销、交付、重开等单次操作可在 scene.html 用 ZC.tap(button, handler)，只绑定一次，不再给同一动作另加 click 或 pointerup。手指抬起仍在按钮内时恰好执行一次，拖出范围或触摸取消无效。保留鼠标和键盘激活。返回值是解除绑定的函数。按钮用 type="button" 的原生元素。

## 按材质与场景设计声音

新游戏优先用 ZC.score 替代旧 ZC.sound。二者事件名、绑定、静音、销毁方法相同。一局只用一个混音器，重开不创建新实例。画面与声音用同一真实事件，听得出触地和碰壁、准备和交货的差别。用具体材质决定起音、余响和节奏，稀有事件用有节制的乐句。按场景选择陶瓷 ceramic、拨弦 lute、潮水 tide、电子 relay 或鼓皮 hide。内置噪声纹理、音高滑动、共振分音、节奏与声部上限。提示音、落地声与旋律都从零合成。检查连续输入时的听感，不要用持续的循环音覆盖玩家操作。

~~~js
const fx=ZC.score({color:'ceramic',root:293.66,volume:.34})
fx.bind(document.getElementById('sound'))
if (ev.type==='land') fx.play('land',-3)
~~~

## 旧版交互声音

在 scene.html 的脚本中用字面调用 ZC.sound( 即可自动包含合成音效组件。用原生 button 绘制一个不挡操作或信息的声音开关，内部图标根据 aria-pressed 切换，可使用内联 SVG。不要和其它按键争夺 Enter 或 Space。不要另写自动播放或接入外部声音。

~~~js
const fx=ZC.sound({color:'wood',root:293.66,volume:.28})
fx.bind(document.getElementById('sound'))
// 只在已经发生的游戏事件中调用
if (picked) fx.play('pick',2)
~~~

color 可用 glass、wood、sky、harbor，root 为 100–880 Hz，volume 为 0–0.65。只在首次玩家按键或指针交互时开启，不要让开场动画产生声音。内置事件有 step、push、undo、block、jump、land、pick、prepare、serve、flag、alert、fail、win。可传 -12 到 12 个半音微调。声音跟随有效操作、拒绝、阶段进展与结算，不要每帧触发。静音用 fx.mute(true)，销毁用 fx.dispose()。画面反馈单独有效，浏览器禁音也能完整玩。正式 plan 设 sound 为 true。验收脚本监听 Chromium Web Audio 图的上下文、音源和连接创建，无法证明听感或扬声器实际音量。
