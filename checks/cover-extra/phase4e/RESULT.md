# E 批封面复核

2026-12-14。接入前 3,341 条、索引 3,265 条。5 项候选都通过了来源检查，最终正式接入 4 项。2009 年的《怒火橄榄球》没有使用 2010 年版图。根目录执行 `node checks/cover-extra/phase4e/verify.mjs` 核对源表、缺项及图像请求快照。

[covers.json](covers.json) 每项对应 [proof.json](proof.json) 来源页的 og:image，按 HTML 属性解码。均用代理相同的 Accept 完整 GET、禁跳转、9.5 秒上限，内存解码并检查缩略预览，正文 SHA-256 各异，未存图。塔兰之战使用[同一 Steam 应用发行公告](https://steamcommunity.com/app/515980/allnews/)对应的 Iron Edition。怒火橄榄球取注册表别名明确归入的传奇版，并非 2009 首发包装。守望先锋取 2016 同期 Xbox Origins 包装。总控如只接受初印盒图可跳过相应版本。

未取战区手游的 octet-stream、战区 2020 首图 302、DS 页面 Wii 图、光环合集版、GTA 一二代通用图、战锤奥术魔法与复仇风暴的 Steam 通用图。其余 71 个缺项不计入本次候选。未修改代理或进行页面验收。
