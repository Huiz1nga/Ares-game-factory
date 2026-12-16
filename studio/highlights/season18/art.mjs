// 与工作台共用完整绘制层。送给隔离画布的源码直接来自当前工作台。
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {base,hash} from './choreography.mjs'
const path='studio/forge/finish.mjs'
const readArt=()=>readFileSync(base('../../../'+path))
const source=readArt()
export const art='data:text/javascript;base64,'+source.toString('base64')
export const renderer={path,sha256:hash(source),layered:true,native:[960,540],output:[1280,720]}
export const stable=()=>assert.equal(hash(readArt()),renderer.sha256,'工作台画面组件已变化，先核查录制来源')
