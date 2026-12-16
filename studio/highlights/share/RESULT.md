# 本地改版链接

`toPath(recipe, postId)` 只把经过工作台校验的三条参考和难度、路线、目标编码到 `mix` 参数中，返回同站点的相对地址。

`fromParams(searchParams)` 只接受一个 `mix` 参数，并返回 `{recipe, postId}`。支持的精彩瞬间编号固定为 `clip-01` 至 `clip-12`。用户文字、账号、封面、素材、凭据和外部链接均不进入载荷。

`changed(before, after)` 比较实际生成配置，返回 `玩法`、`画面`、`手感`、`路线`、`难度`、`目标` 中真正改变的项目。

此链接仅在同站点的浏览器中打开。跨电脑保存或分享成品应导出 JSON 或 HTML，不能把本地链接写成公网发布链接。

验证命令：

```powershell
node --test studio/highlights/share/index.test.mjs
```
