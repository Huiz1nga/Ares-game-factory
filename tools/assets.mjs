import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
const root=fileURLToPath(new URL('../',import.meta.url))
const manifest=resolve(root,'ASSETS.json')
const flagshipAsset=path=>/^games\/flagships\/[^/]+\/(?:(?:output|dist|release|baseline)\/[^/]+\.html|game\/(?:CREDITS|THREE-LICENSE|Inter-OFL)\.txt)$/.test(path)
const selected=path=>flagshipAsset(path)||/\.(?:mp4|webm|mov|ogg|wav|mp3|webp|jpe?g|avif|png|svg|gif|ico|woff2?|ttf|otf|glb|gltf|fbx|obj|gz|ktx2|blend|hdr|exr|bin)$/i.test(path)||/^games\/alpine\/game\/(?:CREDITS|THREE-LICENSE|Inter-OFL)\.txt$/.test(path)||['games/editor/editor.template.html','integration/alpine/demo.html','lab/tidebreak/release/Stacks.html','lab/tidebreak/release/Tidebreak.html'].includes(path)
const sources={
 flagships:'三款游戏的本地试玩页、实机截图及配套资产。来源与许可见 games/flagships/README.md。',
 mountain:'雪山游戏自研素材、内嵌依赖及署名。见 games/alpine/game/CREDITS.txt、THREE-LICENSE.txt、Inter-OFL.txt。',
 samples:'团队原型、演示与对应玩家包。仅用于内部联调。来源见各项目 README 和版本清单。',
 feed:'发现页团队实录、封面及剪辑。仅用于内部演示与测试。',
 evidence:'回归截图、历史样本与测试材料。只作核验，不作为创作资产分发。',
 editor:'六赛制编辑器模板与原始媒体。来源散列见 games/editor/assets.json。仅限内部协作。'
}
function group(p){
 if(p.startsWith('games/flagships/'))return 'flagships'
 if(p.startsWith('games/editor/'))return 'editor'
 if(p.startsWith('games/alpine/')||p.startsWith('integration/alpine/'))return 'mountain'
 if(p.startsWith('studio/highlights/')&&!/\/(review|evidence|tests)\//.test(p))return 'feed'
 if(/^(media|integration|lab\/tidebreak\/release)\//.test(p))return 'samples'
 return 'evidence'
}
function record(path){
 if(!selected(path)||path.startsWith('/')||path.split('/').some(s=>!s||s==='.'||s==='..')||/[\\:]/.test(path))throw Error('Invalid asset path: '+path)
 const bytes=readFileSync(resolve(root,path))
 return {path,group:group(path),bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')}
}
const write=process.argv.includes('--write')
function list(){
 return execFileSync('git',['ls-files','-z'],{cwd:root,maxBuffer:16e6}).toString().split('\0').filter(selected).sort()
}
let data
if(write){
 const files=list().map(record)
 data={version:1,sources,files}
 writeFileSync(manifest,JSON.stringify(data,null,2)+'\n')
}else{
 data=JSON.parse(readFileSync(manifest,'utf8'))
 if(data.version!==1||!data.files.length)throw Error('Invalid ASSETS.json')
 const paths=data.files.map(f=>f.path)
 if(new Set(paths).size!==paths.length)throw Error('Duplicate asset')
 if(existsSync(resolve(root,'.git'))&&JSON.stringify(paths)!==JSON.stringify(list()))throw Error('Tracked assets changed. Review assets before rebuilding ASSETS.json.')
 for(const file of data.files){
  const actual=record(file.path)
  if(actual.sha256!==file.sha256||actual.bytes!==file.bytes||actual.group!==file.group)throw Error('Asset mismatch: '+file.path)
 }
}
console.log(write?'清单生成完成':'资产校验通过',data.files.length,'项，',data.files.reduce((s,f)=>s+f.bytes,0),'字节')
