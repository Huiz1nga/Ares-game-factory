# J 可观察动作登记草案

这是公开合成的固定输入方案，尚未冻结。实测列可对照 [独立汇总](summary-e3e5445291626b12.json)。

L、R、U、D 对应方向键，A 对应空格，点号表示全部松开。数字是持续的 60 Hz 显示帧数。同组字母表示同时按下。每段循环填满 270 帧或到达终局。第二列默认三变体共用，第三列仅列替换的变体。全部玩法额外记录 status 与 score。

| 玩法 | 按键序列 | 变体替换 | 观察字段 | 主要误差 |
| --- | --- | --- | --- | --- |
| drive | R20 .8 LA16 .14 L12 .16 R19 | 同左 | offset speed distance lateralSpeed offRoad | 可能错过弯心，位移不代表过门 |
| jump | RA15 R22 .5 RA9 R23 L13 .5 | 同左 | x y vx vy jumps landings platform | 长按可跨空，也可能提前落下 |
| fly | UR14 .8 DA16 .12 L19 .5 UA15 | 同左 | x y z vx vy speed misses | 转向和加速不保证对准航门 |
| traverse | UA20 U18 .12 R28 .13 LA16 .20 | 同左 | x z vx vz fuel dashes visited | 未按目标导航，补给可能未触发 |
| survive | RA12 D22 L22 UA14 .12 R18 | 同左 | x y hp shield gold dashes hits | 移动和闪避可有效但未拾取 |
| circuit | A3 .15 R3 .14 A3 .18 D3 .18 A3 .12 | 同左 | moves peak tiles | 能转不等于连通，重复受冷却影响 |
| story | R3 .22 A4 .27 A4 .39 L3 .19 A4 .25 A4 .35 | 同左 | committed stock turns history revisions | 预览、提交和改口处在不同阶段 |
| workshop | A4 .24 R4 .20 A4 .28 R4 .22 U4 .10 A4 .14 | 同左 | raw goods picked batches produced shipped coins | 短段可能只完成备料 |
| tactics | R4 .13 A3 .22 U4 .13 A3 .23 L4 .18 A3 .20 | 同左 | turn hp unit lamps land lit denied | 空过一回合也是行动，不能算布局成功 |
| deck | D4 .12 A4 .26 R4 .18 U4 .12 A4 .31 | 同左 | energy light plays generated recovered swaps additions | 可能只回收，组牌要更长时间 |
| collect | A4 .15 R3 .15 A3 .18 D3 .18 A3 .18 L4 .14 A3 .16 | 同左 | board turn hp loose done album | 错放扣心也算输入影响，需另看正向进度 |
| duel | R15 .31 L13 .28 A4 .15 R14 .20 A4 .11 | 同左 | hp lane x jumps dodges attempts charge | 时窗错过会漏拍或掉心 |
| pulse | .143 A55 .17 A3 .32 A3 .19 | switch .143 L3 .33 R3 .33 L3 .33 R3 .16<br>pulse .143 A3 .33 A3 .33 A3 .33 A3 .16 | hits misses lives combo holding attempts | 固定音乐时钟，首拍与长度依难度而变 |
| stealth | R26 .26 D19 .12 A3 .20 L24 .22 U20 | 同左 | x y steps mail lives exposed | 等待和移动都重要，未靠近信箱时不能投递 |
| quest | A4 .20 R21 RA11 R30 .12 RA11 R24 | 同左 | team x height stamina jumps fruits stars experience | 选队后才进入移动段 |
| idle | A4 .9 A4 .14 R4 .20 A4 .18 R4 .20 A3 .27 | 同左 | coins ore crystals invested builtCost actions taps bursts | 自动产出必须扣除静置基线 |
| sport | R9 .9 A34 .48 L12 .14 A46 .50 | switch L23 .32 R15 RA5 .24 R20 .24 L13 LA5 .32 | shots hp velocity ball player attempt | 蓄力松开不保证命中，回球走另一节拍 |
| merge | A3 .10 R3 .12 A3 .24 A3 .12 D3 .14 A3 .22 A3 .10 L3 .12 A3 .25 | pulse A4 .10 R4 .12 D4 .12 L4 .13 A4 .29 | moves cleared refills board chain earned | 尝试交换可能无效，不数光标和选择 |
| settle | A4 .19 D4 .18 A4 .26 R4 .23 A4 .17 U3 .18 A4 .31 | 同左 | placed replaced removed tiles money output population | 打开菜单不算建成 |
| logic | R4 .15 U4 .17 A4 .18 D4 .15 L4 .18 | 同左 | player turn rewinds boxes lit presses | 移动和撤销不表示解出机关 |
| dispatch | L3 .14 A3 .20 R3 .12 A3 .26 R3 .19 D3 .26 U3 .15 | 同左 | dispatches recalls transfers stock used misses | 错过订单也可能改变库存 |
| deduce | R3 .18 A3 .24 D3 .15 L3 .14 A3 .29 | 同左 | proof errors lives clean lastDelivery | 交叉核对失败不能冒充推理正确 |
| construct | A3 .15 R3 .15 A3 .19 A3 .17 D3 .13 A3 .15 | 同左 | stock placed removed refunds built connected water | 搭建和退料不等于交付 |
| expedition | D26 DL19 .4 A4 .8 U29 UR15 .34 | 同左 | x y airUsed load dives cargo returns rescues saved stock | 接近方向不保证采集，未卸货不计得分 |
| aim | R18 D13 .6 A3 .17 L17 U12 .7 A3 .21 | 同左 | x y captured clicks misses streak | 准星移动与拍摄成功分列 |

这些探针检验输入与状态之间的因果关系。选项移动、动态提示、选择光标、计时单独变化均不足以证明通关。决策型玩法的正确操作依赖状态，固定序列可能只触发错误。
