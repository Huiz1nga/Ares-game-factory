// Shared assertions for Node and a disconnected browser. No game runtime here.
export function matrix(compose) {
  const engines={drive:'驾驶',jump:'跳跃',fly:'滑翔'}
  const worlds={alpine:'雪岭',dusk:'暖色沙海',neon:'夜色都市',ink:'水墨江山'}
  const feels={flow:'平顺宽容',snap:'灵敏快响应',weight:'惯性厚重'}
  const patterns={sweep:'长弧顺行',switch:'交替折返',pulse:'疏密交替'}
  const families=new Set(), names=new Set(), cases=new Set()
  const seeds=[1,417,9999]
  for (const engine of Object.keys(engines))
    for (const world of Object.keys(worlds))
      for (const feel of Object.keys(feels))
        for (const pattern of Object.keys(patterns)) {
          const rows=[
            {id:'a',title:'合成动作',engine,pattern},
            {id:'b',title:'合成画面',engine:null,world},
            {id:'c',title:'合成操控',engine:null,feel}
          ]
          for (const difficulty of ['easy','normal','hard'])
            for (const seed of seeds)
              for (const target of [3,5,7]) {
                const result=compose(rows,{difficulty,seed,target})
                const expected={engine,world,feel,pattern,difficulty,seed,target}
                const config=result.config
                if (result.status!=='ready' || !config || Object.keys(config).length!==7 ||
                    Object.entries(expected).some(([key,value])=>config[key]!==value)) {
                  throw Error('配置不符 '+JSON.stringify(expected))
                }
                const [action,scene,control]=result.contributions
                if (!action.includes(engines[engine]) || !action.includes(patterns[pattern]) ||
                    !scene.includes(worlds[world]) || !control.includes(feels[feel]) ||
                    control.includes('与默认一致')!==(feel==='flow') ||
                    !result.summary.includes('目标 '+target+' 分')) {
                  throw Error('配置和说明不一致 '+JSON.stringify(expected))
                }
                cases.add(JSON.stringify(config))
                families.add([config.engine,config.world,config.feel,config.pattern].join('/'))
                names.add(result.title)
              }
        }
  return {seeds,configurations:cases.size,roleCombinations:families.size,distinctTitles:names.size}
}
