// Started only by an authorized host. Importing this module in the main thread is inert.
import {parentPort} from 'node:worker_threads'
import {loadPublic,clean} from '../bridge/plan.mjs'
import {inspectOnce} from './candidate.mjs'
import {requireClock} from './run.mjs'
let api
parentPort?.on('message',async({ids,prepare})=>{
  try{
    api??=await loadPublic()
    requireClock(api)
    if(api.missing.length||!api.byId)throw Error('missing production interface')
    parentPort.postMessage({value:prepare?true:await inspectOnce(ids,api)})
  }catch(e){parentPort.postMessage({error:clean(e)})}
})
