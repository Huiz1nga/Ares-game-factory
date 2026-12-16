// Build an isolated visual fixture from the actual engine, without a server.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const root = new URL('../../../../.local/forge-deduce/', import.meta.url)
mkdirSync(root,{recursive:true})
const read = path=>readFileSync(new URL(path,import.meta.url),'utf8')
const scene = read('../index.mjs').replace('export function','function')
const driver = read('./replay.mjs').replace('export function','function')
const cases = [
  ['ink','sweep','easy',51,0], ['alpine','switch','normal',8,0],
  ['dusk','pulse','normal',411,0], ['neon','pulse','hard',32,0],
  ['ink','sweep','hard',89,2], ['alpine','switch','normal',9,3],
  ['dusk','pulse','hard',412,1], ['neon','sweep','normal',212,1],
  ['ink','sweep','normal',1,0], ['ink','sweep','normal',2,0], ['ink','sweep','normal',3,0]
]
const cols = Number(process.argv[2]||2), w = Number(process.argv[3]||960)
const ids = process.argv[4]?.split(',').map(Number)??[0,1,2,3]
const showHud=process.argv[5]==='hud'
let page = `<!DOCTYPE html><html lang="zh"><meta charset=utf-8>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'">
<style>*{margin:0;padding:0}body{display:grid;grid-template-columns:repeat(${cols},${w}px)}div{position:relative}canvas{width:${w}px;display:block}
b,span{position:absolute;top:3.5%;background:#081625b8;color:white;padding:5px 11px;border-radius:9px;font:500 11px/1.5 'Microsoft YaHei UI',sans-serif}
b{left:2.5%;font:bold 14px/1.25 monospace}span{right:2.5%}</style><body><script>
${scene}
${driver}
for (const [world,pattern,difficulty,seed,phase] of ${JSON.stringify(ids.map(i=>cases[i]))}){
  const config={world,pattern,difficulty,seed,target:5,engine:'deduce'}
  const game=createScene(config)
  const driver=makeDriver(config)
  for(let i=0;i<80;i++){
    const s=game.snapshot()
    if(phase===3 ? s.settling : s.phase===phase) break
    game.step(1/60,driver(s,i))
  }
  if(phase) for(let i=0;i<14;i++)game.step(1/60,{})
  const root=document.createElement('div')
  document.body.appendChild(root)
  const canvas=document.createElement('canvas')
  root.appendChild(canvas)
  canvas.width=960;canvas.height=540
  game.draw(canvas.getContext('2d'))
  if(${showHud}){
    const s=game.snapshot()
    const b=document.createElement('b'), span=document.createElement('span')
    root.append(b,span);b.textContent=s.score+' / '+s.target;span.textContent=s.hint
  }
}
</script></body></html>`
writeFileSync(new URL('capture.html',root),page)
