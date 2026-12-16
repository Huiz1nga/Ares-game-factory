// 内部制作单选项。仅返回设计及验证建议，不改变游戏状态。
const options={
  "store": {
    "key": "capacity",
    "input": "同样先拿两件原料，再拿一件辅料。切换容量后按原顺序重放。",
    "expect": "2 格在第二步受阻，3 格可继续。原路线受阻必须报告首个动作，不自动丢货。",
    "falsePositive": "库存若按品类分仓或在途另占位，先重写容量约束。",
    "label": "共享容量",
    "variants": [
      "小仓 2 格",
      "大仓 3 格"
    ],
    "rule": "捞木最多拿 2 根，采花拿 1 朵。两种货共用仓位。缺空间就少拿，腾 1 格会损失一步。",
    "advice": "把分仓改成共享容量。让作者能看见采错货后，缺的材料还剩几个空位可放。",
    "sources": [
      "https://github.com/zerone0x/beltworks/blob/93c41c20ccccbba304b1e445109251a6171a2187/src/sim/inventory.ts#L14",
      "https://github.com/chandanritvik/factory-game/blob/7d0374433a08eec31ab996f61b5d564127741470/scripts/factory_sim.gd#L290-L314",
      "https://github.com/QuantumMidnightStudio/InventorySystemPlugin/blob/58aa3bf0b399e173f0e05ad86075bcbbaec910fb/Source/InventorySystem/Private/Crafting/CraftingUtils.cpp#L24-L51",
      "https://github.com/peroksai2-arch/Stockpile/blob/54afae7b62dfd77ad8ed2c02ae65d72cd2502ed5/Source/Stockpile/Private/StockpileInventoryComponent.cpp#L78-L87",
      "https://github.com/ExpressoBits/inventory-system/blob/f716e2c1d762988ca37bdc92a2fdc4df29a7835c/src/craft/craft_station.cpp#L232-L251"
    ]
  },
  "map": {
    "key": "flask",
    "input": "固定先访绿泉再走三岛，与先取松岛再补水比较。",
    "expect": "容量 6 时前者有三印却无法归港，后者带三印归港。容量 8 时前者也有水回港。",
    "falsePositive": "只看采集数量会把没能交付的尝试记成成功。不会重复补给的标记必须随状态回放。",
    "label": "一次性补给",
    "variants": [
      "水袋 6 格",
      "水袋 8 格"
    ],
    "rule": "每段耗 2 水。初次到绿泉补 4，不超过水袋上限。岛印各取一次，6 段内必须到港。",
    "advice": "先显示实际能补几格，再选走哪条路。改补给点时检查回头路和首次领取状态。",
    "sources": [
      "https://github.com/navyoo2006/chestQuest/blob/3e5a74020f66ff118d4c592284530357f2f61f7d/chestQuest.pyw#L25-L36",
      "https://github.com/mauArtavia/FairyLights/blob/7fcb7c9a7a2a634dd3c1fc9977acbc2635f55126/src/game/Lantern.cpp#L157-L170",
      "https://github.com/Wsh7Ash/rail-tangle/blob/3ef2df42489bfc43e6623569bea252738c56ffc2/src/engine.js#L65-L96",
      "https://github.com/acroca/pwagames/blob/9d23ff4fbf7fdd8f5748865aff3b30f5f4295254/src/games/bridges/logic.ts#L57-L69",
      "https://github.com/The-XSS-Rat/railyard/blob/d336ff2da0b165619103c7f79824e972a564dc90/src/core/sim.ts#L79-L106"
    ]
  },
  "queue": {
    "key": "recycle",
    "input": "按相同左右键走九手，两路只在第八手分开。分别测试先弃先回和后弃先回。",
    "expect": "前四手相同，首次回流时补入牌不同。两路由 3 比 2 变 2 比 3，上限保持 3 分。",
    "falsePositive": "生产组件若使用洗牌，必须锁随机流并复查各分支，不强求固定牌序。",
    "label": "弃牌回流",
    "variants": [
      "先弃先回",
      "后弃先回"
    ],
    "rule": "从手中二选一。先补空位，再把用过的牌放进回收列。待抽用完才回流。缺原料也可出牌，但会空转。",
    "advice": "明确先抽后弃。用相同的前几手比较首次回流顺序，别把换序误判为多发了牌。",
    "sources": [
      "https://github.com/vib80/baseball-deck-game/blob/2f8bb923808047bf5117c8a7ed3bd4bfe9ec46e8/src/engine/rng.ts#L21-L39",
      "https://github.com/laichao2018/HanabiGame/blob/e790d2a5c58ce7cc2076672348b60efd9087b912/packages/game-engine/src/index.ts#L81-L112",
      "https://github.com/BuggedButPlayable/seed118/blob/d066ff9c5bbac6e3280fa29657fccbb92763edab/game/packages/sim/src/systems/transfer_system.ts#L29-L56"
    ]
  },
  "proof": {
    "key": "questions",
    "input": "轮换六封来信，分别以三问、四问预算计算最坏分支。",
    "expect": "首问星徽最坏总需四问，其余三种首问都能找到三问内必定确认的策略。",
    "falsePositive": "只试一封来信会误把碰巧猜中当作唯一可解。提示不能读取答案。",
    "label": "有限核验",
    "variants": [
      "3 次提问",
      "4 次提问"
    ],
    "rule": "每问一次花 1 次机会。只有一种解释时自动归档。少数船独有的记号能走捷径，也可能浪费最后一问。",
    "advice": "换证据后，检查每一种真实答案能否在预算内被确认。单个幸运结果不能证明所有题都有解。",
    "sources": [
      "https://github.com/JamesPortman/beyond-doubt/blob/a670452ac647b26a25e765833b65b97f2318c689/engine/src/core/solver.ts#L62-L75",
      "https://github.com/NPLMSHJTR/nonogram-lab/blob/0a6d5a5a4d0dcf04008f8d79428d21ea7442dccf/python/src/nonogram/solver.py#L8-L26",
      "https://github.com/VideoGameOutlaw/tessera/blob/3f0e295b2183c72b79a0f39dac90f4b88812da96/src/core/line.ts#L19-L24",
      "https://github.com/bstnfrmry/hanabi/blob/9a9ce26ab14680cc48f7a105c32faec0cf002804/src/lib/actions.ts#L41-L79"
    ]
  },
  "pay": {
    "key": "horizon",
    "input": "第四日只换一次开窑或寄售，闭市从七日延至十日，两路末尾都补寄售、摆摊、寄售。",
    "expect": "双窑对单窑从 25 比 28 变为 45 比 42。投资日和预热日不得提前发放新增收入。",
    "falsePositive": "只比较机器累计收入会漏掉付出的本金和放弃的交易。",
    "label": "延后回本",
    "variants": [
      "营业 7 日",
      "营业 10 日"
    ],
    "rule": "摆摊赚 4，连续摆摊只赚 1。寄售固定赚 2。开窑花 5 并占当天，隔天预热，再下一天起每天自动赚 2。最多两座。",
    "advice": "把开窑本金、空过一天的收益和预热时间分开。逐日核净现金，也比较不开窑的路线。",
    "sources": [
      "https://github.com/shkarsmode/infinity-factory/blob/61c3037e25ac29c2647546a1bde428aa7553b231/src/game/sim/economy.ts#L28-L48",
      "https://github.com/artinbahmani/merchant-tycoon/blob/e167c1d680cdfef039f481237ec395e3af46013f/app.js#L86-L110",
      "https://github.com/quangphung218/coffee-shop-tycoon-3d/blob/68b4de44a761a682a6b9dcf5aa9965454b2f4832/src/sim/inventory.ts#L19-L29",
      "https://github.com/ChrisAkridge/Supermarket/blob/cafe88b0a9b61ba0d49102a2fb77bd18e83b0709/src/supermarket/src/Core/Department.js#L16-L24",
      "https://github.com/traderxael/pueblo-loco/blob/527ed49cfa665c65951abf483d7584e275c1f69f/core/economy.js#L365-L374"
    ]
  }
}
const components={
  "circuit": {
    "fit": "direct",
    "axes": [
      "map"
    ],
    "note": "switch 转动联动齿轮再接分支，核对两端端口与通电数量。没有行走补给。",
    "fields": [
      "tiles",
      "remaining"
    ],
    "patterns": [
      "switch"
    ],
    "check": {
      "input": "转动一组联动齿轮，查看双方端口、供电和已点亮分支，再逆向操作。",
      "expect": "两端都接通才导电。断开原支路会让失去电源的灯熄灭。"
    },
    "extra": {}
  },
  "deck": {
    "fit": "direct",
    "axes": [
      "queue"
    ],
    "note": "出牌换槽解除限制，抽空才洗。检验先抽后弃，不能承诺按固定顺序回流。",
    "fields": [
      "hand",
      "resting",
      "drawPile",
      "discard",
      "shuffles"
    ],
    "patterns": [
      "sweep",
      "switch",
      "pulse"
    ],
    "check": {
      "input": "离开选牌阶段，连续试同槽，再换槽出牌，观察牌袋抽空后的回流。",
      "expect": "普通和困难模式拒绝立即复用补牌槽，出另一槽才解锁。简单模式不锁。核对先抽后弃。"
    },
    "extra": {}
  },
  "deduce": {
    "fit": "direct",
    "axes": [
      "proof"
    ],
    "note": "逐条排除后交唯一解。提交缺证免费退回，缺少按问题定价与最坏情形预算。",
    "fields": [
      "proof",
      "clue",
      "options",
      "errors",
      "lives",
      "clean"
    ],
    "patterns": [
      "sweep",
      "switch"
    ],
    "check": {
      "input": "只排除一道矛盾就提交，再排除另一道并提交交集中的唯一候选。",
      "expect": "缺证不让过关且不扣误判机会，完整证据与正确结论才能推进。"
    },
    "extra": {}
  },
  "dispatch": {
    "fit": "direct",
    "axes": [
      "store"
    ],
    "note": "switch 先分采果纸，再按单调艇。两库存各限 3，双果单派两艇会堵。没有共享总仓。",
    "fields": [
      "stock",
      "order",
      "nextOrder",
      "packSlots",
      "crew",
      "used"
    ],
    "patterns": [
      "switch"
    ],
    "check": {
      "input": "给双果单派两艇装箱，再撤一艇，比较下一单是否仍可使用原料。",
      "expect": "单槽遇双艇时拥堵，调走一艇可继续。核对库存和已消耗量，不能凭空多交付。"
    },
    "extra": {}
  },
  "idle": {
    "fit": "direct",
    "axes": [
      "store"
    ],
    "note": "先扩容，再运输和熔炼。在途占容量，核对投入与到货时差，不套用共享仓公式。",
    "fields": [
      "ore",
      "crystals",
      "cargo",
      "capacity",
      "buildCrystals",
      "smelt"
    ],
    "patterns": [
      "sweep"
    ],
    "check": {
      "input": "晶仓将满时观察在途货物，比较预留容量和真正到货后的余量。",
      "expect": "两矿一炉。在途晶体也占容量，到货不应重复占位。"
    },
    "extra": {}
  },
  "logic": {
    "fit": "direct",
    "axes": [
      "map"
    ],
    "note": "switch 按序踩板改变可走边，错序不耗步。开关依奇偶，没有一次性泉眼。",
    "fields": [
      "gates",
      "closed",
      "current",
      "lit",
      "previews",
      "remaining"
    ],
    "patterns": [
      "switch"
    ],
    "check": {
      "input": "按序踩板，记录改变的桥，试走关闭边并撤销上一次有效移动。",
      "expect": "闭桥不消耗步数，撤销恢复上一状态的可达边与步数。"
    },
    "extra": {}
  },
  "settle": {
    "fit": "direct",
    "axes": [
      "map",
      "store"
    ],
    "note": "switch 接通供电与矿场，再安排工坊。网络之间不共享库存，不能只看总电量。",
    "fields": [
      "networks",
      "output",
      "preview"
    ],
    "patterns": [
      "switch"
    ],
    "check": {
      "input": "把矿场与工坊放在两个断开的网络，再连接两块区域，比较可用电与等待数。",
      "expect": "只能在共享边连通的网络里调度，先供矿场。全图总电量足够不代表每个工坊都有电。"
    },
    "extra": {
      "store": {
        "input": "在同一电网记录供电、开工的矿场和工坊，再接一个工坊。",
        "expect": "在产工坊数不得超过工坊总数、供电减开工矿场数、开工矿场数乘 4 三者中的最小值。"
      }
    }
  },
  "traverse": {
    "fit": "direct",
    "axes": [
      "map"
    ],
    "note": "分岔比较近道与绕泉恢复。每段泉仅一次，另有停车充能，不照套离散步数。",
    "fields": [
      "fuel",
      "branches",
      "springs",
      "charging",
      "next"
    ],
    "patterns": [
      "sweep",
      "switch",
      "pulse"
    ],
    "check": {
      "input": "同一段路先后两次经过同一泉眼，保持移动以排除驻足恢复。",
      "expect": "每段泉只给一次补给。比较第一次与第二次到达时的燃料变化，另计行走成本。"
    },
    "extra": {}
  },
  "workshop": {
    "fit": "direct",
    "axes": [
      "pay",
      "store"
    ],
    "note": "switch 留周转钱再花 6 添炉，单件增收 2，三份才抵投入。还须算付出动作的机会成本。",
    "fields": [
      "raw",
      "goods",
      "order",
      "upgrade",
      "coins"
    ],
    "patterns": [
      "switch"
    ],
    "check": {
      "input": "升级前留足下一批的进货钱。升级后追踪额外收益和投入，比较售两份与三份。",
      "expect": "添炉花 6，单件增收 2，售三份才抵升级本金。另算被占用的一次行动。"
    },
    "extra": {
      "store": {
        "input": "在原料与成品都为空时，试把可用资金花在添炉上。对比扣除费用后是否够下一次进货。",
        "expect": "升级会令下次进货钱不足时必须拒绝，不能扣费后留下无货可售的死局。"
      }
    }
  }
}
export function optionsFor(config={}){
  const engine=config?.engine
  if(typeof engine!=='string'||!Object.hasOwn(components,engine))return []
  const row=components[engine]
  if(config.pattern!==undefined&&!row.patterns.includes(config.pattern))return []
  return row.axes.map(axis=>{
    const t=options[axis]
    return {
      id:'constraints-'+axis,name:t.label,fit:row.fit,variants:[...t.variants],
      observed:row.note,watch:[...row.fields],patterns:[...row.patterns],current:{...(row.extra[axis]||row.check)},proposal:t.advice,
      experiment:t.rule,input:t.input,expect:t.expect,limit:t.falsePositive,
      sources:[...t.sources]
    }
  })
}
