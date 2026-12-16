import {marketEngine} from './market.mjs'
import {openShop} from './app.mjs'
import {orchardArt} from './scene.mjs'
import {theme} from './theme.mjs'

// Both the builder and its offline copies use the very same whitelist and trusted code.
// Only public makeMarketHTML accepts inputs. No DOM, storage, query or CSS from the caller.
function packageMarket(config,modules,css){
  const rules=modules[1]().marketConfig(config)
  const code=modules.map(fn=>Function.prototype.toString.call(fn)).join(',\n').replace(/\r\n?/g,'\n')
  if(/<\/script/i.test(code))throw Error('不可内联的源码')
  return `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<link rel="icon" href="data:,">
<title>橘子山果铺 · 九步定价</title></head><body>
<div id="launch" style="max-width:26rem;margin:12vh auto;padding:24px;color:#173d34;background:#fff6dd;border-radius:24px;font:16px/1.65 system-ui">
<h1 style="font-size:24px">橘子山果铺</h1><p>站内预览请走下方入口。下载后的单文件可以直接双击，需启用 JavaScript。</p>
<a href="./play.html?crowd=${rules.crowd}&amp;delay=${rules.delay}&amp;goal=${rules.goal}" style="display:inline-block;background:#136448;color:white;border-radius:12px;padding:10px 20px;text-decoration:none">站内开店 →</a></div>
\x3cscript type="module">
const modules=[${code}]
modules[0](${JSON.stringify(rules)},modules,${JSON.stringify(css.replace(/\r\n?/g,'\n')).replaceAll('<','\\u003c')})
<\/script>
</body></html>
`
}

const modules=[openShop,marketEngine,orchardArt,packageMarket]
export function makeMarketHTML(config){
  return packageMarket(config,modules,theme)
}
// Intended for a dedicated document, once per page. Compatible with the studio CSP.
export function mountMarket(config){
  openShop(config,modules,theme)
}
