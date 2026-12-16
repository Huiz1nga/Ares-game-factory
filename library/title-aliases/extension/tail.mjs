// Optional for speech only. Run after choosing the longest name, never inside find().
// Pass the real titleAliases and the speech parser's own normalize function.
// True means ask the author, never silently choose a shorter game or infer a DLC.
import { extension } from './index.mjs'

export function makeTailGuard(titleAliases,normalize) {
  const keys=new Map(extension.map(([id,[, ...aliases]])=>[
    id,new Set(titleAliases({aliases}).map(normalize))
  ]))
  // The suffix is from the same clause. Allow clear role assignments and connectors.
  // Otherwise callers should show the whole original clause for clarification.
  const connector=/^(?:的|玩法|核心机制|机制|画面|画风|美术|色调|风格|颜色|光影|场景|视觉|配色|手感|操控|操作感|操作节奏|节奏|打击感|响应|操纵感|负责|提供|作为|用作|做成|来做|那种|这种|一样的|配上|加上|搭配|再用|再加|结合|和|以及|或者|但|只借|不要|\+|与)/
  return (id,key,suffix)=>Boolean(suffix && keys.get(id)?.has(key) && !connector.test(suffix))
}
