import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {validate} from '../src/config.js'
const [goal=4,acceleration=8,trafficSpeed=12]=process.argv.slice(2).map(Number)
const config=validate({goal,acceleration,trafficSpeed})
if(config.goal!==goal||config.acceleration!==acceleration||config.trafficSpeed!==trafficSpeed)throw Error('整数范围为目标 2 到 7，加速度 8 到 14，车流速度 9 到 16')
const html=readFileSync('work/embedded.html','utf8')
const version=JSON.parse(readFileSync('package.json','utf8')).version
mkdirSync('exports',{recursive:true})
const file='exports/echo-'+version+'-'+goal+'-'+acceleration+'-'+trafficSpeed+'.html'
writeFileSync(file,html.replace('</body>',()=>'<script>window.gameConfig='+JSON.stringify(config)+';window.run("play")</script></body>'))
console.log(file)
