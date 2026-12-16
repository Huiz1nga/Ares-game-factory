// Resolve only the installed Playwright dependency, without copying it into a source archive.
import {registerHooks} from 'node:module'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
if(process.env.PW){
 const entry=pathToFileURL(resolve(process.env.PW,'index.mjs')).href
 registerHooks({resolve(name,ctx,next){
   return name==='playwright'?{url:entry,shortCircuit:true}:next(name,ctx)
 }})
}
