import {writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {makeMarketHTML} from './page.mjs'
const html=makeMarketHTML()
await writeFile(new URL('./index.html',import.meta.url),html)
console.log('index.html',Buffer.byteLength(html),createHash('sha256').update(html).digest('hex'))
