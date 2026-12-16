import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {makePage} from './package.mjs'
const html=makePage(2,await readFile(new URL('./style.css',import.meta.url),'utf8'))
await writeFile(new URL('./橘子山午市.html',import.meta.url),html)
console.log(Buffer.byteLength(html),createHash('sha256').update(html).digest('hex'))
