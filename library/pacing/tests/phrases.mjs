// 仅用于本目录 review.mjs 的短句对照组。
import {pacingFor as full} from '../index.mjs'
export const pacingFor=record=>full(record).filter(x=>x.archive?.field!=='play')
