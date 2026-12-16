import {readFile} from 'node:fs/promises'
import {reviewRecipe} from './index.mjs'

async function local(path){
  if(!path||/^[/\\]{2}/.test(path)||!path.toLowerCase().endsWith('.json'))throw Error()
  return JSON.parse((await readFile(path,'utf8')).replace(/^\uFEFF/,''))
}
const args=process.argv.slice(2)
if(!args.length||args.length>2||args.includes('--help')){
  console.error('node cli.mjs recipe.json [recording.json | --lens]')
  process.exitCode=args.includes('--help')?0:2
}else{
  const [file,input]=args
  const recipe=await local(file).catch(()=>null)
  const recording=input&&input!=='--lens'?await local(input).catch(()=>null):undefined
  const review=await reviewRecipe(recipe,recording,{mode:input==='--lens'?'lens':'auto'})
  console.log(JSON.stringify(review,null,2))
  if(!review.run)process.exitCode=2
}
