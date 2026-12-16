# 本地三包样板

在造场平台工程根目录执行下列命令。Node.js 24 原生打包，完整复验另用现有 Edge、Playwright 和 Windows tar。可用 PW_PATH 指向 Playwright 的 index.mjs，BROWSER_PATH 指向 Edge 可执行文件。

```powershell
node production/shipping/import-original.mjs
node --test production/shipping/sample/tests/rules.test.mjs
node production/shipping/verify.mjs
node "output/交付/技术对齐-1216/三包联调/host.mjs"
```

- [一页说明](handoff.md) 给接入同事。正式样板在 `output/交付/技术对齐-1216/三包联调`。已有版本请直接复验。需要从头试打，运行 `node production/shipping/verify.mjs --trial`，它只在本目录临时构建并清理自己的临时文件。
- [导入器](import-original.mjs) 校验第 19 轮「朋友接力」02 原 HTML、03 设置的固定散列，并解码内嵌模块，与现有工坊和美术源文件比对。初次提取后再次运行会核对，不覆盖改动。原模块只读。画面沿用自绘雪山远景、工位角色和粉彩调色。输入壳改为点工位、按钮和键盘，首次操作才开钟。
- [打包器](pack.mjs) 面向与 [sample](sample) 相同目录约定的已审查纯 JS 游戏。启动参数由宿主注入，业务规则归各游戏。源码白名单中包括启动模板、单个纯规则模块、渲染、游戏壳、配置、元数据、测试、说明。打包时自动带入 tools/pack.mjs，源码归档可独立重建。未做任意依赖图、远程资产或不可信代码接入。
- [验证器](verify.mjs) 检查三包字段和一致性、拒绝覆盖、全新目录重建、逐步规则对比、键盘和触控输入、沙箱、网络记录和销毁回执。首帧按 960×540 的 RGBA 比较，透明度须完全相同，RGB 每通道最大差不超过 8、平均差不超过 0.1。Edge 的不同页面可有微小像素差，实际值记在 results.json。归档重建要求逐字节相同。
- 第一次生成本目录约定的交付件才使用 `node production/shipping/build.mjs` 和 `node production/shipping/verify.mjs --record`。包、证明目录及校验表均拒绝覆盖。不要把输出目录当作网页根目录直接公开。

## 单独打包与二创

下面两条示例生成到本目录下的新目录，已有同名版本会拒绝写入。二创直接读取原版 full，无需访问原游戏目录。

```powershell
node production/shipping/pack.mjs build production/shipping/sample production/shipping/test-versions
node production/shipping/pack.mjs fork production/shipping/test-versions/snow-juice/v1/full.json.gz v3 target 7 production/shipping/test-versions
```
