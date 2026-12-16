# 潮汐回路 · 给接入和验收同事

项目标识 tidebreak，协议版本 1。接入请挂载 play/ 目录下面的 index.html，静态资源保留相对路径。release/Tidebreak.html 是离线下载母版，需与 play 平级保留，供在线改版导出。不要将只允许外部脚本的站点直接指到带内嵌脚本的单文件。机库随单文件交付，无需纳入运行时。

## 游戏输入

| 字段 | 默认值 | 允许值 | 生效时间 |
|---|---|---|---|
| mode | valley | valley 或 duel | 进行中需要重开 |
| hull | 100 | 80 到 140 的整数，步长 10 | 进行中需要重开 |
| chargeMs | 850 | 550 到 1150 的整数，步长 50 | 下一次模拟步 |
| sky | sunrise | sunrise 或 dusk | 画面重绘时 |

首发读取 play/rules.json。入口哈希 s 可附带经过编码的合法规则。主页面和游戏均从 HTTP 或 HTTPS 同源加载，父页面等待子页面准备完毕再发消息。接收方同时核对 origin 和 source。只适用于可信同源模板，不能据此放开跨域或一般用户代码的同源执行。

```js
const frame = document.querySelector('iframe')
const destination = location.origin
const send = message => frame.contentWindow.postMessage(message, destination)
window.addEventListener('message', event => {
  if (event.origin !== destination || event.source !== frame.contentWindow) return
  const {type, payload} = event.data ?? {}
  if (payload?.slug !== 'tidebreak') return
  if (type === 'ZAOCHANG_READY') {
    send({type:'ZAOCHANG_APPLY_RULES', requestSeq:41,
      rules:{mode:'duel', hull:80, chargeMs:650, sky:'dusk'}})
  }
  if (type === 'ZAOCHANG_RULES_CHANGED' && payload.requestSeq === 41) {
    // 先向用户展示需要重开的字段，用户确认后再发 RESTART
    console.log(payload.rules, payload.pendingRestartKeys)
  }
  if (type === 'ZAOCHANG_RULES_REJECTED') console.warn(payload.reason)
  if (type === 'ZAOCHANG_PLAY_RECEIPT') console.log(payload.outcome, payload.score)
})
frame.src = '../play/'
```

APPLY_RULES 接受非空的局部更新。requestSeq 必须是非负安全整数，调用方用它匹配响应。字段拼错、越界或量级不对时整份拒绝并返回保留的设置。失败方也有回执。PLAY_RECEIPT 包括本局实际生效的 rules、outcome、score、seconds、beacons、parries、releases、full、chains、kills、perks。客户端回执只用于内测观察，不能直接作为排行发奖依据。

## 其他控制

- ZAOCHANG_PAUSE 和 ZAOCHANG_RESUME 分别暂停和继续。停在升级选择时不强制跳过。
- ZAOCHANG_RESTART 立即用当前配置开一局，进行中改模式或耐久前要让用户知道将清空本局。
- ZAOCHANG_DISPOSE 终止渲染、输入和声音，在父页面卸载时使用。要重新进入请重新挂载 iframe。

## 验收材料

review/host.html 提供同源测试宿主。tools/acceptance.cjs 从页面按钮进入、修改、导出、断网打开、二次改版，覆盖两模式和五种屏幕尺寸。随后检查规则更新、错误拒绝、暂停、重开、败局回执和卸载。review/acceptance/report.json 保存本次检查结果。review/bench.json 为同机性能取样，review/actor-pixel/rival/pairs.json 为双角色单项取样。

本地发现页把本作放在独立主推位，视频仅用于预览。现有 91 条接手片段有自己的状态协议，当前两种机甲玩法均由开头进入，未承诺高光跳入。部署公网前要单独接好正式域名下的静态资源、导出、触控与内容安全策略。
