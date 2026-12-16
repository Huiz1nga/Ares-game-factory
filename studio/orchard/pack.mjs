// The offline file is its own fresh template. Only the two whitelisted rules
// change when a player edits and downloads a new copy from file://.
export function saveVersion(template,config) {
  const {difficulty,target}=config
  if(!['easy','normal','hard'].includes(difficulty)||![3,5,7].includes(target)) throw Error('关卡设置无效')
  const html=template.replace(/data-target="[357]"/,`data-target="${target}"`)
    .replace(/data-difficulty="(easy|normal|hard)"/,`data-difficulty="${difficulty}"`)
  if(!html.includes(`data-target="${target}"`)||!html.includes(`data-difficulty="${difficulty}"`))
    throw Error('离线模板不匹配')
  const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}))
  const a=document.createElement('a')
  a.href=url
  a.download=`橘子山小铺-${({easy:'轻松',normal:'普通',hard:'挑战'})[difficulty]}-${target}瓶.html`
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}

export function packagePage(html,css,modules) {
  const functions=['createHarvest','createArt','mountOrchard','saveVersion']
  if(modules.length!==4||/<\/style/i.test(css))throw Error('素材不完整')
  const source=modules.map((module,i)=>{
    const signature='export function '+functions[i]+'('
    if(!module.includes(signature)||/<\/script/i.test(module))throw Error('模块格式不匹配')
    const body=module.replace(signature,'function '+functions[i]+'(')
    return `const ${functions[i]}=(()=>{\n${body}\nreturn ${functions[i]}\n})()`
  }).join(';\n')
  const script=`${source}
const template='<!doctype html>\\n'+document.documentElement.outerHTML
mountOrchard(createHarvest,createArt,config=>saveVersion(template,config))`
  if(!html.includes('<link rel="stylesheet" href="./style.css">')||!html.includes('<script type="module" src="./main.mjs"></script>'))
    throw Error('页面缺少入口')
  return html.replace('<html lang="zh-CN"', '<html data-offline="true" lang="zh-CN"')
    .replace(/[ \t]*<nav>.*?<\/nav>/,'')
    .replace('<link rel="stylesheet" href="./style.css">',()=>`<style>${css}</style>`)
    .replace('<script type="module" src="./main.mjs"></script>',()=>`<script type="module">${script}</script>`)
}
