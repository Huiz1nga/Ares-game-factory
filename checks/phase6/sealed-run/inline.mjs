import assert from 'node:assert/strict'
import {registry} from './register.mjs'
function inline(src){
  assert.ok(!/\bimport\s*[\s({]|fetch\s*\(|XMLHttpRequest|WebSocket|<\/script|eval\s*\(|sendBeacon|window\.open|new\s+Worker/i.test(src))
  return src.replace(/\bexport (?=(function|const) )/g,'')
}
export function bind(files,engine){
  assert.ok(Object.hasOwn(registry,engine))
  return 'const app=(()=>{const factory=(()=>{'+inline(files['production/forge/'+engine+'/index.mjs'])+'\nreturn createScene})();\n'+
    inline(files['studio/forge/finish.mjs'])+'\nconst host=(()=>{let now=0,callback;const navigator={getGamepads:()=>[]},performance={now:()=>now},requestAnimationFrame=f=>(callback=f,1),cancelAnimationFrame=()=>callback=null;\n'+
    inline(files['studio/forge/runtime.mjs'])+'\nreturn {mountPlayer,clockRate,advanceClock,next(){now+=1000/60;callback(now)}}})();\n'+
    'return {factory:decorate(factory),...host}})();\n'
}
export const js=v=>JSON.stringify(v).replaceAll('<','\\u003c')
