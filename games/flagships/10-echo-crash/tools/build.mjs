import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write,mkdirSync as mkdir} from 'node:fs'
for(const dir of ['work','dist','exports'])mkdir(dir,{recursive:true})
const js=(await build({entryPoints:['src/main.js'],bundle:true,write:false,minify:true,legalComments:'inline',target:'es2022',format:'iife'})).outputFiles[0].text
const notice=['three/LICENSE','planck/LICENSE.txt','cannon-es/LICENSE'].map(f=>read('node_modules/'+f,'utf8').replaceAll('*/','* /')).join('\n')
const base=read('src/index.html','utf8').replace('/*style*/',()=>read('src/main.css','utf8')).replace('/*bundle*/',()=>js+'\n/*\n'+notice+'\n*/')
write('work/embedded.html',base)
const playable=base.replace('</body>',()=>'<script>window.run("play")</script></body>')
write('dist/index.html',playable)
write('exports/Echo-Crash-Impact.html',playable.replace('<body>','<body data-rush>'))
write('exports/Echo-Crash-Yard.html',playable.replace('<body>','<body data-yard>'))
write('exports/Echo-Crash-Mixed.html',playable.replace('<body>','<body data-pack>'))
write('exports/Echo-Crash-Mud.html',playable.replace('<body>','<body data-mud>'))
