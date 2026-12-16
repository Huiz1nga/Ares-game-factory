// 隔离浏览器打包器的文件读取。worker 内只允许读取现有运行时清单，不访问网络。
import {parentPort,workerData} from 'node:worker_threads'
import {makeGame} from '../../lab/export.mjs'
import {runtimeFiles} from './archive.mjs'
import {sha} from './input.mjs'

const files=await runtimeFiles()
const sources=new Map([...files].map(([path,bytes])=>[new URL('..'+path,import.meta.url).href,bytes]))
globalThis.fetch=async url=>{
  const data=sources.get(url.href)
  if(!data)throw Error('未登记的离线文件')
  return new Response(data)
}
const html=await makeGame(workerData)
parentPort.postMessage({html,sha256:sha(html),bytes:Buffer.byteLength(html)})
