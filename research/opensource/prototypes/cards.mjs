// 浏览器无依赖。只给在两份公开组件上复验过的组合输出建议。
const cards=[
  {
    "key": "span",
    "name": "木桥或填堤",
    "refs": [
      "truck",
      "chunk",
      "soil"
    ],
    "status": "需扩充",
    "engine": "construct",
    "pattern": "sweep",
    "action": "先计算剩余收租次数，将即时币和今后每潮币分行预览。",
    "check": "同样完成五处渡口。全填与前两座架桥收益不同。",
    "limit": "已有连通与可拆材料，没有地块收入、断水与独立账本。不能用换皮实现。",
    "sources": [
      "https://github.com/Deseteral/cargo-trek/blob/027de278a4642076a988c408ff79c8d881bff925/src/game/truck.ts#L35-L68",
      "https://github.com/Thundbirdok/3DVoxelSandboxGame/blob/6a85d766147ca48f4a7e66e58ef5d61a59788874/Game/Assets/Scripts/Chunk.cs#L202-L235",
      "https://github.com/straker/terraform/blob/01de149d380b28229136e44a2e2e15fdf85c8938/js/game.js#L484-L499"
    ]
  },
  {
    "key": "dive",
    "name": "重载返航",
    "refs": [
      "hive",
      "orbit",
      "dig"
    ],
    "status": "已测近似",
    "engine": "expedition",
    "pattern": "sweep",
    "action": "拾取前预告新增重量。返航时把货值和已交分开，靠港展示连续卸货进度。",
    "check": "浅货上船分数不变。停靠 10 帧后离港，再停 47 帧不得分，第 48 帧才入账。",
    "limit": "仅限 sweep。实验按步扣氧，组件有惯性、深度和气泉，不能宣称直线距离能保证返航。",
    "sources": [
      "https://github.com/zernonia/hivebound/blob/be10166e44f3d89db922ebb90671c10b89cd3e62/app/stores/hive.ts#L112-L120",
      "https://github.com/AksharP5/pocket-orbit/blob/0e038b67f3cb5b472f0f4b3752f4da189ae6a735/src/game/rules.ts#L252-L284",
      "https://github.com/yjin94606-art/deepmine/blob/558f8bc5bf74518cdd8c775f66ef496415f43ec6/dist/expedition-app.js#L183-L187"
    ]
  },
  {
    "key": "press",
    "name": "转产清半批",
    "refs": [
      "factory",
      "town",
      "life",
      "hive"
    ],
    "status": "需扩充",
    "engine": null,
    "pattern": null,
    "action": "把下班单价、余料和半批拆开。换模前点明会清空进度。",
    "check": "同样完成半批，整备保留进度，换模失去进度。过热时不可连续赶工。",
    "limit": "需另建原料账、批次进度和冷却状态。本批不推断其他组件已经支持。",
    "sources": [
      "https://github.com/Kiril-P/floating-island-factory/blob/4a94a53cd193c9cef33f638c32d68d12a968d7ef/src/simulation.ts#L99-L108",
      "https://github.com/SandroMaglione/inkline-town/blob/e67c0e6205695ebaac134d59b8210ec660754e34/src/game/rules/land.ts#L5-L9",
      "https://github.com/lancerlsy/life-crossroads/blob/b504b4b207e59b456a0e5c122e3773c1fa2210fc/src/simulation/core.ts#L263-L267",
      "https://github.com/zernonia/hivebound/blob/be10166e44f3d89db922ebb90671c10b89cd3e62/app/stores/hive.ts#L112-L120"
    ]
  },
  {
    "key": "woods",
    "name": "保种一季",
    "refs": [
      "town",
      "shade",
      "cells",
      "plot"
    ],
    "status": "需扩充",
    "engine": null,
    "pattern": null,
    "action": "标出当季成树、次季幼苗，先按采后快照判邻居，再统一换代。",
    "check": "对同一片林，正序和逆序统计芽点完全相同。移除一棵母树会改变下代。",
    "limit": "未见可直接接入的代际演算。成熟格数不能代替邻接关系。",
    "sources": [
      "https://github.com/SandroMaglione/inkline-town/blob/e67c0e6205695ebaac134d59b8210ec660754e34/src/game/rules/land.ts#L5-L9",
      "https://github.com/karak/sim-bio/blob/0d57eb062595eec4a345bd3a25f76541830d27fa/src/simulation/vegetation.ts#L68-L94",
      "https://github.com/AlexDaProgrammer/cellarium/blob/b26a529b227be7eb040aaf1fb7fb6f3b4a4209ee/src/core/ecosystem.ts#L117-L118",
      "https://github.com/heisencoder/farm-game/blob/6b3751151c4f3b12f123b726ca88b0aff5c76f94/src/game/Grid.ts#L86-L94"
    ]
  },
  {
    "key": "pool",
    "name": "围塘校验",
    "refs": [
      "water",
      "voxel",
      "chunk"
    ],
    "status": "已测近似",
    "engine": "construct",
    "pattern": "pulse",
    "action": "先标漏口，再给围水格数与目标的差值。泉眼计入，材料不足允许拆回。",
    "check": "先只封泉眼，面积不符时首按警告不应得分。拆改到恰好达标后确认，32 帧到达才入账。",
    "limit": "仅限 pulse。组件按四邻围合与格数验收，无捡贝和自动收租，不能用河流跨度替代。",
    "sources": [
      "https://github.com/Albizu189/eco-masters/blob/3fc96d3f4d21d8037df5279065f0edbd2eef741d/scripts/rules.gd#L5-L6",
      "https://github.com/ArtemIyX/VoxelLandUnreal/blob/441e7fe80ed8771a03c75f0373639c7562e99401/Source/VoxelLand/Private/World/Terrain/Controls/VoxelLandOverrideValidation.cpp#L7-L12",
      "https://github.com/Thundbirdok/3DVoxelSandboxGame/blob/6a85d766147ca48f4a7e66e58ef5d61a59788874/Game/Assets/Scripts/Chunk.cs#L202-L235"
    ]
  }
]
export function experiments(){
  return cards.map(c=>({...c,sources:[...c.sources],refs:[...c.refs]}))
}
function matched(config){
  return experiments().filter(c=>c.status==='已测近似'&&config?.engine===c.engine&&config?.pattern===c.pattern)
}
export function checksFor(config){
  return matched(config).map(c=>({id:'tide-'+c.key,name:c.name,do:c.action,expect:c.check,limit:c.limit,source:c.sources[0]}))
}
export function transferFor(config){
  return matched(config).map(c=>({id:'tide-'+c.key,title:c.name,action:c.action,test:c.check,limit:c.limit,sources:c.sources}))
}
