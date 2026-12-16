# 控制证据清单

按应用号、原作名称、语言和内容摘要核验。点击标题查看对应语言的官方商店说明。位置为摘要加 LF 加正文的 UTF-16 起点和长度，零起算。多处采用各自定位，不引用中间文案。

“直接”仅指动作与反馈可以查到。所有选择仍须作者批准。“相同”仅在现有首选分支内比较按键手感与四种时钟状态，不按名称合计增量。完整旧候选、来源与区段 SHA-256 在 [复验数据](./coverage.json)。

| 作品 | 原文定位与原词 | 能核到的关系 | 首选 | 对照与原来相同的选项 | 处理 | 限制 |
|---|---|---|---|---|---|---|
| [冰与火之舞](https://store.steampowered.com/app/977950/?l=english) | english 242+40 Press · every · beat · move | 跟着指定拍点按下，动作要和音乐对上 | pulse.pulse | snap.steady，相同 snap.standard / snap.steady / snap.strike / snap.quick | 已有手感依据（confirm） | 只取按拍输入。本局有早晚宽限，未复现原曲和原判定。 |
| [雷曼：传奇](https://store.steampowered.com/app/242550/?l=english) | english 1011+26 Jump · beat · drum | 动作必须配合乐曲的拍点 | jump.pulse | snap.steady，本局不可用 | 已有手感依据（confirm） | 这里只把动作换成点按，缺少原来的移动或其他动作。 |
| [真·三国无双 8](https://store.steampowered.com/app/730310/?l=schinese) | schinese 548+38 敌人 · 状态 · 变化 · 玩家 · 时机 · 反应攻击 | 可做的回应随对方状态和时机而变 | duel.sweep | flow.steady，无同操作 | 只可类比（confirm） | 这里只在提示后开回弹窗口，不能重现招式切换和状态组合。 |
| [同步音律喵赛克](https://store.steampowered.com/app/952040/?l=schinese) | schinese 274+35 按键音 · 音符 · KEY音 | 按键演奏时，音符会发出对应的声音 | pulse.pulse | snap.steady，相同 snap.quick / snap.strike | 已有手感依据（confirm） | 只借按键有声音回应。启用声音后按判定播放原创提示音，没有逐音符采样或延迟测量。 |
| [节奏地牢](https://store.steampowered.com/app/247080/?l=english) | english 332+28 Move · beat · navigate | 动作必须配合乐曲的拍点 | pulse.pulse | snap.steady，相同 snap.standard / snap.steady / snap.strike / snap.quick | 已有手感依据（confirm） | 这里只把动作换成点按，缺少原来的移动或其他动作。 |
| [东方弹幕神乐 失落幻想](https://store.steampowered.com/app/2190220/?l=schinese) | schinese 313+8 节奏 · 敲击 · 音符 | 跟着指定拍点按下，动作要和音乐对上 | pulse.pulse | snap.steady，相同 snap.standard / snap.quick / snap.strike | 已有手感依据（confirm） | 只取按拍输入。本局有早晚宽限，未复现原曲和原判定。 |
| [Cinderwake](https://store.steampowered.com/app/5404010/?l=schinese) | schinese 1537+14 闪避 · 再行 · 反击 | 躲开一次回击后接另一个动作 | duel.switch | flow.steady，相同 flow.standard | 已有手感依据（confirm） | 只比较前后两次操作。本局会亮出落点，没有原作技能与状态。 |
| [血之诗：月之蚀](https://store.steampowered.com/app/2372330/?l=schinese) | schinese 254+12 时机 · 格挡 · 反击 | 把握时机避让或防住，接着反击 | duel.pulse | flow.steady，相同 flow.steady | 已有手感依据（confirm） | 只试先换位再回应。朝向、预告次数和输入宽限由本局设定。 |
| [Sea of Stars 星之海](https://store.steampowered.com/app/1244090/?l=english) | english 558+71 Pressing · action button · in sync with · animations · increases · damage | 看到动画时按键，合时会有额外效果 | tactics.switch | flow.steady，本局不可用 | 已有手感依据（confirm） | 本局改成看圈按回弹，多了前置换位，没有原作奖励。 |
| [我独自升级：起立·觉醒](https://store.steampowered.com/app/2373990/?l=schinese) | schinese 218+14 格挡 · 发动 · 反击 | 把握时机避让或防住，接着反击 | duel.switch | flow.steady，无同操作 | 已有手感依据（confirm） | 只试先换位再回应。朝向、预告次数和输入宽限由本局设定。 |
| [秘影曼德拉](https://store.steampowered.com/app/1721060/?l=schinese) | schinese 718+20 闪避 · 反击 · 时机 | 把握时机避让或防住，接着反击 | duel.pulse | flow.steady，无同操作 | 已有手感依据（confirm） | 只试先换位再回应。朝向、预告次数和输入宽限由本局设定。 |
| [Rhythm Doctor 节奏医生](https://store.steampowered.com/app/774181/?l=schinese) | schinese 208+12 第七拍 · 按下 · 空格键 | 跟着指定拍点按下，动作要和音乐对上 | pulse.pulse | snap.steady，相同 snap.standard / snap.steady / snap.strike / snap.quick | 已有手感依据（confirm） | 只取按拍输入。本局有早晚宽限，未复现原曲和原判定。 |
| [太鼓之达人 咚咚雷音祭](https://store.steampowered.com/app/2288630/?l=schinese) | schinese 10+11 乐曲 · 节奏 · 敲打 · 和太鼓 | 跟着指定拍点按下，动作要和音乐对上 | pulse.pulse | snap.steady，相同 snap.strike / snap.quick | 已有手感依据（confirm） | 只取按拍输入。本局有早晚宽限，未复现原曲和原判定。 |
| [Hi-Fi RUSH](https://store.steampowered.com/app/1817230/?l=schinese) | schinese 351+40 配合 · 加速 · BPM · 作战<br>392+28 击败 · BPM · 加快 | 要跟上逐步加快的音乐节拍 | pulse.pulse | 无 | 分支不支持 | 关键要求是中途提速，本局整段速度固定，不能提供这项手感。 |
| [猫咪斗恶龙 Cat Quest](https://store.steampowered.com/app/593280/?l=english) | english 664+53 dodge · avoid · counter-attack · finish | 躲开一次回击后接另一个动作 | duel.sweep | flow.steady，无同操作 | 另有前项待核（confirm） | 只比较前后两次操作。本局会亮出落点，没有原作技能与状态。 |
| [同步音律喵赛克:回归](https://store.steampowered.com/app/3988570/?l=schinese) | schinese 217+16 按键音 · 音符 · 乐器音效<br>387+32 演奏数据统计系统 · 误差提示器 · 演奏数据 | 按键有声音回应，还能核对演奏偏差 | pulse.pulse | snap.steady，相同 snap.strike / snap.quick | 直接关系待确认（confirm） | 只试按早、合拍及判定音，不含逐音符采样、精度调节或多轨统计。 |
| [卓乐新声](https://store.steampowered.com/app/1626170/?l=schinese) | schinese 487+17 跟着 · 节拍 · 攻击 · 更高伤害 | 动作必须配合乐曲的拍点 | pulse.pulse | snap.steady，相同 snap.standard / snap.quick / snap.strike | 已有手感依据（confirm） | 这里只把动作换成点按，缺少原来的移动或其他动作。 |
