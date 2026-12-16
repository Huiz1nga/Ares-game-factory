# 浮岛寻星 · 选个背景

双击 [本地样例](index.html)。选择水墨或夜城，点出发前、向右走或起跳时，两幅画同步更新。点图只预选，点「用水车试玩」才采用并从头试玩。可以重新比较，或直接下载选定的一版。样例固定委托玩法、普通难度、目标 5、种子 734。没有借用商用图片，没有调用外部服务。现有游戏、工作台和导出器未改动。

- [桌面水墨](evidence/verified/ink-choose.webp) 对照茶阁和水车。请看第一颗星背后从楼台过渡到水面。
- [320 宽夜城](evidence/verified/neon-choose.webp) 与 [起跳](evidence/verified/neon-jump.webp) 对照飞鲸和高架站。高架站更靠上，两侧增加街道。没有新增可碰撞或可收集物。
- [水车下载后试玩](evidence/verified/ink-loaded.webp) 和 [高架站下载后试玩](evidence/verified/neon-loaded.webp)。可直接打开实测下载的 [水车成品](evidence/verified/浮岛寻星-水车.html)、[高架站成品](evidence/verified/浮岛寻星-高架站.html)。

## 最小接口

[index.mjs](index.mjs) 是 8,626 字节的比较界面，静态导入 [composition.mjs](composition.mjs) 的有限选项和回退。后者 2,245 字节，无依赖。背景复用已交付的 [selectScene](../scene-selection/index.mjs)。世界和画法仍来自工作台的画面槽。新增的构图是作者选择，不能归因给参考作品。

|输入|默认，省略字段|唯一可选的 composition|
|---|---|---|
|quest + ink|茶阁|waterwheel|
|quest + neon|飞鲸|station|
|其他组合|原有画面|无，比较接口返回 null|

未知值、错误世界和旧配方缺失字段都回到原有画面。若设备不支持额外地景，默认显示引擎自身的水墨或夜城。切换参考或世界时应清掉旧选择，避免下一款作品无意继承。现有 `artFor` 负责参考来源，建议把作者的构图另列在画面槽下。

接入以下示意时，`p` 是当前工作台计划，`create` 沿用未套后期的引擎工厂，有挑战目标时保留原有 `wrapGoal`。对照只在作者打开时创建，先暂停原有播放器。销毁对照且未采用时不改原局。

```js
const panel = mountVisualChoice(host, {
  config: p.config, create, decorate, selectScene,
  valid: () => token === revision,
  onApply(c) {
    const next = composedPlan(p, c.composition)
    set(next.ids, next.options, '已采用所选背景，从头试玩。')
  }
})
// 关闭时 panel?.destroy()
```

**接入前需补三处传递。** 下列改动只在样例内验证，没有写回生产。

1. 在 `all.mjs` 为可玩计划的两种返回路径都调用 `composedPlan(p, options.composition)`。它返回新对象，明确写入或同步移除 options 和 config 中的字段。实测现有 compact 可写出此 options 字段，但 readRecipe 重新 plan 时丢失。禁用旧读取路径单独承接新增选择。历史和分享若另有参数白名单，需要各自保留该有限字段。
2. 在 `finish.mjs` 将工厂扩为 `decorate(create, layered=true, choose=null)`。从 core 同时剥离 composition。原地景先算 `const base=placesFor(core,layered)`，再用 `const vista=choose && layered===true ? choose(config,base) : base`。其余绘制顺序不动。预览模块内部会切换地景。正式试玩、画面预览和对比入口使用 `decorate(create,true,(c,base)=>compositionLayer(c,base,selectScene))`。可选第四参 `{still,quality,onFallback}`，由调用方报告实际回退。原两参数工厂无法保证两幅画不同，界面会禁用采用。
3. 在 `embed.mjs` 的 gameSource 里仅当 `compositionFor(c)!=='original'` 时额外装入 composition.mjs 和 scene-selection/index.mjs，向 decorate 传入上面的回调，保留原引擎、目标与触控。导出配置使用完成读回的 config，不打包比较 UI。同步更新离线工作台可读的本地模块清单。样例 [组装器](tests/build.mjs) 在内存中应用第 2 项，复用公开 playerSource。[下载实现](tests/demo.html) 只封装本样例两种世界的固定玩法，不代替生产 assemble、配方签名与分享协议。

## 成本和风险

比较使用一局独立模拟。每次换时刻重置并按同一输入走到 0、37、61 步，先画原景再画候选，前后比对快照。预选卡片不重算。没有常驻双路动画。正式成品每帧只跑一份模拟、画一版。候选先在 960 × 540 离屏画布完成，成功才复制，额外约 1.98 MiB 加一次画布复制。首次失败在干净的目标画布画原景，以后跳过候选，不多推进状态。成品默认约 324 KB，候选约 350 KB。

- [实操与首帧摘要](evidence/verified/result.json) 含四个实际下载文件的摘要。桌面 1250 × 770 鼠标和键盘、320 × 710 触摸模拟均检查预选、切时刻、确认、返回、下载、重新打开、启动及出发。四份预览、试玩、下载后开局 RGB 像素一致。无横向溢出、页面错误和联网请求。
- [54 组对照和故障注入](evidence/safe/guard.json) 使用另一种子 489，两世界 × 三模式 × 三手感 × 三个时刻，snap 搭配黑白。A 与未改造的实际生产绘制逐像素相同，B 均发生变化。故意让候选涂半幅洋红后返回失败，连续三次绘制均与默认画面、快照一致，只尝试一次。过期的采用回调未触发。
- 反例 [禁用离屏画布的早期错误标注](evidence/final/fallback.webp) 显示引擎原生背景却仍标「茶阁」。现版 [禁用对照](evidence/verified/unsupported.webp) 后可 [用默认背景继续](evidence/verified/fallback.webp)。未验证实体手机帧率、所有画法或真人偏好。运行时仍依赖原生背景缓存边界，若引擎改变同尺寸缓存的内容，需要复核。

项目根目录复验，需本机 Node 和 Chrome。以下使用新的保存目录，测试不启动服务器。最后两条可直接用留存页，去掉 `--recheck` 即可。

```powershell
node --test studio/forge/visual-choice/tests/choice.test.mjs
node studio/forge/visual-choice/tests/build.mjs --recheck
node studio/forge/visual-choice/tests/live.mjs --cpu --recheck --save=repeat-live
node studio/forge/visual-choice/tests/guard.mjs --cpu --recheck --save=repeat-guard
```
