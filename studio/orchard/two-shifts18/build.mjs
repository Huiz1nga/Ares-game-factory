import {makeShiftsHTML} from './page.mjs'
import {writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const html=makeShiftsHTML()
await writeFile(new URL('./index.html',import.meta.url),html)
console.log('index.html',Buffer.byteLength(html),createHash('sha256').update(html).digest('hex'))
