import {marketEngine} from '../market16/market.mjs'
import {orchardArt} from '../market16/scene.mjs'
import {decisionDay} from './day.mjs'
import {renderDay} from './ui.mjs'
import {theme} from './theme.mjs'

function single(goal,parts,css){
  if(![null,'capital','volume'].includes(goal))throw RangeError('目标无效')
  const source=parts.map(p=>Function.prototype.toString.call(p)).join(',\n').replace(/\r\n?/g,'\n')
  if(/<\/script/i.test(source))throw Error('无法内联源码')
  return `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<title>橘子山果铺 · 第一口价</title>
<link rel="icon" href="data:,"></head><body>
<div id="fallback" style="max-width:26rem;margin:12vh auto;padding:24px;font:16px/1.6 system-ui;color:#17483d;background:#fff5d7;border-radius:24px">
<h1>第一口价</h1><p>站内预览请点下方入口。保存到本机后，用启用 JavaScript 的浏览器直接打开这个文件。</p>
<a href="./play.html${goal?'?goal='+goal:''}">进果铺 →</a></div>
\x3cscript type="module">
const parts=[${source}]
parts[0](${JSON.stringify(goal)},parts,${JSON.stringify(css.replace(/\r\n?/g,'\n')).replaceAll('<','\\u003c')})
<\/script>
</body></html>
`
}

const parts=[renderDay,marketEngine,orchardArt,decisionDay,single]
export function makeDecisionHTML(goal=null){return single(goal,parts,theme)}
export function mountDecision(goal=null){return renderDay(goal,parts,theme)}
