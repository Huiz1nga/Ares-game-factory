import {makeLunch,replay} from './market.mjs'
import {orchardArt} from './scene.mjs'
import {openShop} from './app.mjs'

export function packageLunch(delay,modules,css){
  if(![1,2,3].includes(delay))throw RangeError('运输须为 1、2 或 3 步')
  const source=modules.map(fn=>Function.prototype.toString.call(fn)).join(',\n').replace(/\r\n?/g,'\n')
  if(/<\/script/i.test(source))throw Error('请检查内联组件')
  return `<!doctype html>
<html lang="zh-CN" data-delay="${delay}"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'">
<link rel="icon" href="data:,">
<title>橘子山午市</title></head><body>
<noscript>请用启用 JavaScript 的浏览器打开。</noscript>
\x3cscript type="module">
const modules=[${source}]
modules[0](Number(document.documentElement.dataset.delay),modules,${JSON.stringify(css.replace(/\r\n?/g,'\n')).replaceAll('<','\\u003c')})
<\/script>
</body></html>
`
}

export const modules=[openShop,makeLunch,replay,orchardArt,packageLunch]
export const makePage=(delay,css)=>packageLunch(delay,modules,css)
