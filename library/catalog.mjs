// 离线百科。url 仅供人工核对，导入时无请求。版本、地区与补充出处见 SOURCES.md。
// year 指本条所述作品或版本正式发行的年份。平台和渠道为已核实的子集。
// aliases 包含玩家检索词，Origin 只用于查找 EA app，不能据此推断该作在旧客户端发行过。
// question 用于询问玩家偏好。没有时刻的词条仅供查阅，unsupported 仅供研究。
// 其余标签只描述可提取的单个体验，是否能做由融合与制作环节另行判断。

export const games = [
  {
    id: "A1", title: "蔚蓝", en: "Celeste", year: 2018,
    aliases: ["塞莱斯特", "蔚蓝山"],
    group: "我想凭手感过关", genre: "精准平台跳跃",
    platforms: ["Windows", "macOS", "Linux", "Switch", "PlayStation"],
    stores: ["Steam", "Epic", "itch.io", "Nintendo eShop", "PlayStation Store"],
    summary: "在山壁间起跳，借一次空中冲刺够到下一个落脚点，跌落后很快就能再试。",
    question: "你更想反复练准一个落点，还是失手后马上再来？",
    url: "https://store.steampowered.com/app/504230/",
    moments: [
      {
        id: "A1-forgiving", kind: "feel", tag: "forgiving",
        label: "失手马上再试",
        description: "刚才差一点才够到目标，趁手还记得那一下，再给我机会重试。"
      },
      {
        id: "A1-unsupported", kind: "play", tag: "unsupported",
        label: "空中冲刺落上窄台",
        description: "起跳后等到合适的高度再改方向，刚好擦过边缘。需要另做跳跃和落点判断。"
      }
    ]
  },
  {
    id: "A2", title: "地铁跑酷", en: "Subway Surfers", year: 2012,
    aliases: ["地铁冲浪", "地铁酷跑", "Subway Surfer"],
    group: "我想凭手感过关", genre: "跑酷与避障",
    platforms: ["iOS", "Android"],
    stores: ["App Store", "Google Play"],
    summary: "在铁轨间左右换道，跳起或翻滚避开障碍，追着一串串金币往前跑。",
    question: "看见一串金币拐进窄路，你想冒险去拿，还是保住这趟的距离？",
    url: "https://subwaysurfers.com/",
    moments: [
      {
        id: "A2-brisk", kind: "feel", tag: "brisk",
        label: "刚躲开就要再判断",
        description: "一个障碍刚从身边掠过，下一个选择已经到了眼前，节奏要紧凑。"
      },
      {
        id: "A2-long", kind: "rule", tag: "long",
        label: "多坚持几个目标",
        description: "想把连续成功的那段拉长一点，试着完成七个目标再结束这一局。"
      },
      {
        id: "A2-unsupported", kind: "play", tag: "unsupported",
        label: "滑动换道再翻滚",
        description: "左右滑动切换跑道，接着下滑钻过障碍。需要另做跑道和连续手势。"
      }
    ]
  },
  {
    id: "A3", title: "空洞骑士", en: "Hollow Knight", year: 2017,
    aliases: ["空洞", "HK"],
    group: "我想凭手感过关", genre: "连通地图与动作探索",
    platforms: ["Windows", "macOS", "Linux"],
    stores: ["Steam", "GOG"],
    summary: "沿岔路深入地下王国，学会新的移动本领，再回到曾经够不到的高台。",
    question: "你更期待打过守关的对手，还是从门背后打开一条熟悉的近路？",
    url: "https://store.steampowered.com/app/367520/",
    moments: [
      {
        id: "A3-unsupported", kind: "play", tag: "unsupported",
        label: "回到旧路开新门",
        description: "带着刚学会的本领折返，跨过先前的缺口，发现两片区域连在一起。需要另做能力解锁和地图连通。"
      }
    ]
  },
  {
    id: "A4", title: "街头霸王 6", en: "Street Fighter 6", year: 2023,
    aliases: ["街霸6", "街霸 6", "SF6", "Street Fighter VI"],
    group: "我想凭手感过关", genre: "格斗与连段",
    platforms: ["Windows"],
    stores: ["Steam"],
    summary: "在一对一的较量里试探距离，抓住对方落空的瞬间反击，把几下动作连起来。",
    question: "精彩的一刻是猜对了对手的动作，还是自己一下没断地打完整套？",
    url: "https://store.steampowered.com/app/1364780/",
    moments: []
  },
  {
    id: "A5", title: "守望先锋", en: "Overwatch", year: 2022,
    aliases: ["守望先锋 2", "守望先锋归来", "守望先锋：归来", "Overwatch 2", "OW", "OW2"],
    group: "我想凭手感过关", genre: "第一、三人称射击",
    platforms: ["Windows", "PlayStation", "Xbox", "Switch"],
    stores: ["Steam", "Battle.net"],
    summary: "选择职责不同的英雄和队友争夺目标，局势改变时也能换人应对。这里收录 2022 年以《守望先锋 2》上线的版本。",
    question: "你更想亲自抓住一瞬间的机会，还是和队友一起扭转局面？",
    url: "https://store.steampowered.com/app/2357570/",
    moments: []
  },
  {
    id: "A6", title: "吸血鬼幸存者", en: "Vampire Survivors", year: 2022,
    aliases: ["吸血鬼生还者", "Vampire Survivor"],
    group: "我想凭手感过关", genre: "清群生存与弹幕",
    platforms: ["Windows", "macOS"],
    stores: ["Steam"],
    summary: "攻击自动发动，你负责在围拢的怪群间走位、收集经验，升级时挑选新的能力组合。",
    question: "你想把注意力都放在走位上，还是每次出手也由自己控制？",
    url: "https://store.steampowered.com/app/1794680/",
    moments: []
  },
  {
    id: "A7", title: "耻辱", en: "Dishonored", year: 2012,
    aliases: ["羞辱", "耻辱1", "羞辱1"],
    group: "我想凭手感过关", genre: "潜行与绕行",
    platforms: ["Windows"],
    stores: ["Steam"],
    summary: "在一座港城完成任务，既可以走街面，也可以借特殊能力从高处绕路。",
    question: "你喜欢先观察再动身，还是走到半路发现另一条路？",
    url: "https://store.steampowered.com/app/205100/",
    moments: []
  },
  {
    id: "B1", title: "艾尔登法环", en: "ELDEN RING", year: 2022,
    aliases: ["老头环", "艾尔登", "法环", "EldenRing"],
    group: "我想去另一个世界生活", genre: "开放探索与高挑战",
    platforms: ["Windows"],
    stores: ["Steam"],
    summary: "远处的城堡和近旁的洞穴都能成为下一站，遇上难关可以先去别处历练。",
    question: "你想追着远处的地标走，还是留在原地反复挑战强敌？",
    url: "https://store.steampowered.com/app/1245620/",
    moments: []
  },
  {
    id: "B2", title: "博德之门 3", en: "Baldur's Gate 3", year: 2023,
    aliases: ["博德3", "博德之门III", "BG3", "博德之门3", "Baldur’s Gate 3"],
    group: "我想去另一个世界生活", genre: "队伍扮演与回合 RPG",
    platforms: ["Windows", "macOS"],
    stores: ["Steam", "GOG"],
    summary: "带着同伴周游各地，交谈时尝试说服对方，交锋时按回合安排每个人的行动。",
    question: "遇到同一道难题，你希望换一个同伴开口，还是换一种队伍站位？",
    url: "https://store.steampowered.com/app/1086940/",
    moments: []
  },
  {
    id: "B3", title: "无主之地 3", en: "Borderlands 3", year: 2019,
    aliases: ["无主之地", "无主3", "无主之地3", "边缘禁地3", "BL3"],
    group: "我想去另一个世界生活", genre: "动作成长与掉落",
    platforms: ["Windows", "PlayStation", "Xbox"],
    stores: ["Steam", "Epic"],
    summary: "在粗线勾边的异星世界接任务，和伙伴分享战利品，用新掉落的装备试出不同搭配。",
    question: "最让你记住的是漫画般的轮廓，还是捡到新装备就想换个玩法？",
    url: "https://store.steampowered.com/app/397540/",
    moments: [
      {
        id: "B3-ink", kind: "art", tag: "ink",
        label: "用深色勾出轮廓",
        description: "远看也能分清前景和背景，想保留墨色和纸色的强烈反差。这里只取配色。"
      },
      {
        id: "B3-unsupported", kind: "rule", tag: "unsupported",
        label: "捡到新东西就换搭配",
        description: "完成挑战后挑一件新装备，下一次行动就能看出差别。需要另做掉落与装备效果。"
      }
    ]
  },
  {
    id: "B4", title: "幻兽帕鲁", en: "Palworld", year: 2026,
    aliases: ["帕鲁", "幻兽帕卢", "Pal World"],
    group: "我想去另一个世界生活", genre: "抓宠、培育与伙伴",
    platforms: ["Windows"],
    stores: ["Steam"],
    summary: "到野外结识各有本领的伙伴，带它们出门探索，或留在据点分工照料农田和工坊。2024 年开放抢先体验，2026 年推出正式版。",
    question: "如果只能留下一个环节，你选寻找新伙伴、一起旅行，还是给伙伴安排工作？",
    url: "https://store.steampowered.com/app/1623730/",
    moments: []
  },
  {
    id: "B5", title: "奇异人生", en: "Life is Strange", year: 2015,
    aliases: ["奇异人生1", "奇异人生 第一章", "Life is Strange - Episode 1", "LiS"],
    group: "我想去另一个世界生活", genre: "分支叙事与关系",
    platforms: ["Windows"],
    stores: ["Steam"],
    summary: "第一季从校园里的一桩失踪事件展开，倒转时间重试刚才的对话，再决定接受哪种后果。",
    question: "你想立刻倒回去试另一句回答，还是隔了很久才发现一句话的分量？",
    url: "https://store.steampowered.com/app/319630/",
    moments: []
  },
  {
    id: "B6", title: "返校", en: "Detention", year: 2017,
    aliases: ["返校 Detention", "返校游戏"],
    group: "我想去另一个世界生活", genre: "恐怖、悬疑与逃脱",
    platforms: ["Windows"],
    stores: ["Steam"],
    summary: "在熟悉又陌生的校园中翻找线索，解开旧物和教室里的谜题，慢慢拼出往事。",
    question: "如果关掉突然响起的声音，你希望靠哪处变化让人开始不安？",
    url: "https://store.steampowered.com/app/555220/",
    moments: []
  },
  {
    id: "B7", title: "深海迷航 冰点之下", en: "Subnautica: Below Zero", year: 2021,
    aliases: ["深海迷航：冰点之下", "深海迷航零度之下", "深海迷航冰点之下", "美丽水世界冰点之下", "Below Zero"],
    group: "我想去另一个世界生活", genre: "环境探索与资源管理",
    platforms: ["Windows", "macOS"],
    stores: ["Steam"],
    summary: "从冰面潜入陌生的海域，寻找材料建造基地，探索深处时还得给返程留足氧气。",
    question: "看到更深处有东西发光，你想停下来看风景，还是权衡剩余氧气再下潜？",
    url: "https://store.steampowered.com/app/848450/",
    moments: [
      {
        id: "B7-calm", kind: "feel", tag: "calm",
        label: "慢下来看看水下",
        description: "经过一片陌生的景色时，想有余裕看清周围，再决定往哪里走。"
      },
      {
        id: "B7-unsupported", kind: "rule", tag: "unsupported",
        label: "留够返程的氧气",
        description: "眼看就要拿到样本，还得判断够不够时间回去。需要另算耗氧和返程距离。"
      }
    ]
  },
  {
    id: "C1", title: "怪兽远征", en: "A Monster's Expedition", year: 2020,
    aliases: ["A Monster’s Expedition", "怪物的远征", "怪物远征", "怪兽的远征", "怪兽探险"],
    group: "我想解开一个巧妙的谜", genre: "推箱与格子规划",
    platforms: ["Windows", "macOS", "Linux", "Switch", "PlayStation", "iOS", "Android"],
    stores: ["Steam", "Epic", "itch.io", "Nintendo eShop", "PlayStation Store", "App Store", "Google Play"],
    summary: "在小岛上推倒树木，换一个方向滚动原木，把它架成通往下一座岛的桥。",
    question: "你在意每一步落在哪一格，还是把原木滚到水里搭成桥的那一下？",
    url: "https://store.steampowered.com/app/1052990/",
    moments: [
      {
        id: "C1-grid", kind: "play", tag: "grid",
        label: "先看格子再落脚",
        description: "先看清目标和障碍隔了几格，再一格格绕到合适的位置，收齐沿途目标。"
      },
      {
        id: "C1-calm", kind: "feel", tag: "calm",
        label: "走一步想一步",
        description: "刚走完一步，想先看清局面有什么变化，再慢慢考虑下一步。"
      },
      {
        id: "C1-unsupported", kind: "rule", tag: "unsupported",
        label: "滚动原木架成桥",
        description: "绕到另一侧再推一下，让横放的原木滚进水里，接通两岸。需要另做滚动和架桥。"
      }
    ]
  },
  {
    id: "C2", title: "糖果传奇", en: "Candy Crush Saga", year: 2012,
    aliases: ["糖果粉碎传奇", "Candy Crush"],
    group: "我想解开一个巧妙的谜", genre: "三消与连线",
    platforms: ["iOS", "Android"],
    stores: ["App Store", "Google Play"],
    summary: "交换相邻糖果，凑出同色的一行或一列，在有限步数里清掉指定目标。",
    question: "你更享受一次交换引发连续消除，还是算好最后几步刚好达标？",
    url: "https://www.king.com/game/candycrush",
    moments: []
  },
  {
    id: "C3", title: "2048", en: "2048", year: 2014,
    aliases: ["二零四八", "数字2048", "2048小游戏", "2048 by Gabriele Cirulli"],
    group: "我想解开一个巧妙的谜", genre: "合并与数字",
    platforms: ["浏览器"],
    stores: ["网页"],
    summary: "滑一下，整盘数字一起靠边，相同的两块碰在一起就会合成更大的数。",
    question: "你喜欢整盘一起滑动，还是只要看到两件相同的东西合出新东西就开心？",
    url: "https://play2048.co/",
    moments: [
      {
        id: "C3-calm", kind: "feel", tag: "calm",
        label: "落定再想下一手",
        description: "一次变化结束后，留出时间看看哪些位置空了，再决定下一步。"
      },
      {
        id: "C3-unsupported", kind: "play", tag: "unsupported",
        label: "一滑整盘合并",
        description: "选定方向后所有方块一齐滑动，相同数字相碰翻倍。需要另做整盘移动、合并和补块。"
      }
    ]
  },
  {
    id: "C4", title: "传送门 2", en: "Portal 2", year: 2011,
    aliases: ["传送门2", "传送门二代", "Portal II"],
    group: "我想解开一个巧妙的谜", genre: "空间机关与密室",
    platforms: ["Windows", "Linux"],
    stores: ["Steam"],
    summary: "在合适的表面开出一对相连的门，利用落下时的速度越过原本到不了的地方。",
    question: "你想先在脑中推演出口的位置，还是试跳一次就能看懂哪里出了错？",
    url: "https://store.steampowered.com/app/620/",
    moments: []
  },
  {
    id: "C5", title: "奥伯拉丁的回归", en: "Return of the Obra Dinn", year: 2018,
    aliases: ["奥伯拉丁号的回归", "奥伯拉丁号", "Obra Dinn"],
    group: "我想解开一个巧妙的谜", genre: "线索推理与探案",
    platforms: ["Windows", "macOS"],
    stores: ["Steam"],
    summary: "回看船上某人生命的最后一刻，对照名单、口音与站位，查清每个人的身份和遭遇。",
    question: "你想自己对照几段证词找矛盾，还是跟着故事看到谜底揭开？",
    url: "https://store.steampowered.com/app/653530/",
    moments: []
  },
  {
    id: "C6", title: "隐藏的家伙", en: "Hidden Folks", year: 2017,
    aliases: ["隐藏之人", "隐藏的家伙们", "HiddenFolks"],
    group: "我想解开一个巧妙的谜", genre: "找物、找茬与观察",
    platforms: ["Windows", "macOS", "Linux"],
    stores: ["Steam"],
    summary: "放大黑白线描的人群与街巷，掀起帐篷、拨开草丛，找出提示里说的那个人。",
    question: "如果只能挑一项，你要黑白手绘的样子，还是动手翻开遮挡物的惊喜？",
    url: "https://store.steampowered.com/app/435400/",
    moments: [
      {
        id: "C6-ink", kind: "art", tag: "ink",
        label: "只看黑白对比",
        description: "把颜色收起来，让浅底上的深色图形最先被看见。这里只取明暗关系。"
      },
      {
        id: "C6-unsupported", kind: "play", tag: "unsupported",
        label: "掀开遮挡找人",
        description: "对照一句线索，点开帐篷才看见里面的人。需要另做藏物场景和逐层互动。"
      }
    ]
  },
  {
    id: "C7", title: "涂鸦冒险家：无限", en: "Scribblenauts Unlimited", year: 2012,
    aliases: ["涂鸦冒险家", "涂鸦冒险家无限", "涂鸦冒险家 无限"],
    group: "我想解开一个巧妙的谜", genre: "词语、联想与问答",
    platforms: ["Windows"],
    stores: ["Steam"],
    summary: "写下名词让物件出现，再用形容词改变它的性质，帮遇到困难的人想办法。",
    question: "一道题该有唯一的答案，还是几种说得通的办法都能过关？",
    url: "https://store.steampowered.com/app/218680/",
    moments: []
  },
  {
    id: "D1", title: "文明 VI", en: "Sid Meier's Civilization VI", year: 2016,
    aliases: ["文明6", "文明六", "文明 6", "Civ6", "Civilization 6", "席德·梅尔的文明6"],
    group: "我想赢在选择和布局", genre: "探索扩张与 4X",
    platforms: ["Windows", "macOS", "Linux"],
    stores: ["Steam"],
    summary: "从一座城起步，在一轮轮取舍中扩张领土、发展科技与文化，选择通向胜利的方向。",
    question: "看到一块好地，你更想马上派人去占，还是先把手头的城发展起来？",
    url: "https://store.steampowered.com/app/289070/",
    moments: []
  },
  {
    id: "D2", title: "帝国时代 II 决定版", en: "Age of Empires II: Definitive Edition", year: 2019,
    aliases: ["帝国时代 II", "帝国时代2", "帝国时代2决定版", "帝国2", "AOE2 DE", "AOE2"],
    group: "我想赢在选择和布局", genre: "即时战略 RTS",
    platforms: ["Windows", "macOS"],
    stores: ["Steam"],
    summary: "分派村民采集食物和木材，建造设施，让城镇在对手不断变化的行动中发展。",
    question: "你喜欢同时照看几支队伍，还是排好建造顺序看城镇长大？",
    url: "https://store.steampowered.com/app/813780/",
    moments: []
  },
  {
    id: "D3", title: "陷阵之志", en: "Into the Breach", year: 2018,
    aliases: ["陷阵", "ITB", "IntoTheBreach"],
    group: "我想赢在选择和布局", genre: "战棋与 SRPG",
    platforms: ["Windows", "macOS", "Linux", "iOS", "Android"],
    stores: ["Steam", "GOG", "App Store", "Google Play"],
    summary: "每回合先看敌人预告的行动，再挪动机甲、改变双方站位，把城市从危险中解出来。",
    question: "你最想留下逐格规划的过程，还是提前看到对手下一步并改写结果？",
    url: "https://store.steampowered.com/app/590380/",
    moments: [
      {
        id: "D3-grid", kind: "play", tag: "grid",
        label: "先想好下一格",
        description: "看清哪些格子挡路，想好绕行的先后顺序，再一步步走到目标旁。"
      },
      {
        id: "D3-unsupported", kind: "rule", tag: "unsupported",
        label: "让对手的预告落空",
        description: "读懂下一回合的危险范围，改变站位，让原先会受影响的地方安全下来。需要另做敌方行动和回合结算。"
      }
    ]
  },
  {
    id: "D4", title: "气球塔防 6", en: "Bloons TD 6", year: 2018,
    aliases: ["气球塔防6", "猴子塔防6", "猴子塔防", "BTD6"],
    group: "我想赢在选择和布局", genre: "塔防、布阵与守线",
    platforms: ["Windows", "macOS"],
    stores: ["Steam"],
    summary: "把各有本领的猴子摆在弯道旁，花有限的钱升级，让一波波气球尽量走不到出口。",
    question: "钱只够花一次，你想找更好的摆放位置，还是让已有的一位变强？",
    url: "https://store.steampowered.com/app/960090/",
    moments: []
  },
  {
    id: "D5", title: "杀戮尖塔", en: "Slay the Spire", year: 2019,
    aliases: ["杀戮尖塔1", "STS", "SlayTheSpire"],
    group: "我想赢在选择和布局", genre: "卡组构筑与卡牌对战",
    platforms: ["Windows", "macOS", "Linux", "iOS", "Android"],
    stores: ["Steam", "GOG", "App Store", "Google Play"],
    summary: "每走一段路就有机会选牌，拿一张看似很强的牌，也可能让下一轮更难抽到需要的组合。",
    question: "让你想再开一局的是换条路，还是从第一张牌开始试一套新组合？",
    url: "https://store.steampowered.com/app/646570/",
    moments: [
      {
        id: "D5-calm", kind: "feel", tag: "calm",
        label: "出手前算清得失",
        description: "有两个选择都不错时，想多留一点时间考虑下一步会遇到什么。"
      },
      {
        id: "D5-unsupported", kind: "rule", tag: "unsupported",
        label: "边走边改一副牌",
        description: "这一轮选了新牌，下一轮就有机会抽到它。需要另做牌库、抽取和组合效果。"
      }
    ]
  },
  {
    id: "D6", title: "云顶之弈", en: "Teamfight Tactics", year: 2019,
    aliases: ["云顶", "TFT", "英雄联盟云顶之弈", "Team Fight Tactics"],
    group: "我想赢在选择和布局", genre: "自走棋与阵容搭配",
    platforms: ["Windows", "iOS", "Android"],
    stores: ["Riot 客户端", "Epic", "App Store", "Google Play"],
    summary: "在准备时间里招募棋子、调整站位、凑出羁绊，开局后看阵容自动交锋。",
    question: "结果揭晓前，你想把时间花在换人、调整站位，还是留钱等下一轮？",
    url: "https://teamfighttactics.leagueoflegends.com/",
    moments: []
  },
  {
    id: "D7", title: "卡坦岛宇宙", en: "Catan Universe", year: 2017,
    aliases: ["卡坦岛", "卡坦宇宙", "卡坦岛在线", "CATAN"],
    group: "我想赢在选择和布局", genre: "桌游、棋类与牌局",
    platforms: ["Windows", "macOS", "iOS", "Android", "浏览器"],
    stores: ["Steam", "网页", "App Store", "Google Play"],
    summary: "看地形和点数选择落脚处，等资源到手，与别人交换缺少的材料，接着修路建镇。",
    question: "最有意思的是抢到一块好地方，还是说服别人交换那份缺少的资源？",
    url: "https://store.steampowered.com/app/544730/",
    moments: []
  },
  {
    id: "E1", title: "可口的披萨，美味的披萨", en: "Good Pizza, Great Pizza", year: 2014,
    aliases: ["可口的披萨", "美味的披萨", "可口的比萨美味的比萨", "GPGP"],
    group: "我想让一间店或一座城运转", genre: "订单与手作服务",
    platforms: ["Windows", "macOS", "iOS", "Android"],
    stores: ["Steam", "App Store", "Google Play"],
    summary: "听懂顾客有时拐弯抹角的点单，把配料铺上面饼，烤好、切开，再看对方满不满意。",
    question: "你最喜欢猜懂客人的话、亲手铺料，还是把配对的一单递出去？",
    url: "https://store.steampowered.com/app/770810/",
    moments: [
      {
        id: "E1-garden", kind: "play", tag: "garden",
        label: "看单配齐再交付",
        description: "先看清客人要什么，再按单收齐相应食材，核对后交出去。"
      },
      {
        id: "E1-unsupported", kind: "play", tag: "unsupported",
        label: "从铺料一直做到切片",
        description: "把配料摆在面饼上，等烤好再按要求切开。需要另做摆放、火候和切片判断。"
      }
    ]
  },
  {
    id: "E2", title: "星露谷物语", en: "Stardew Valley", year: 2016,
    aliases: ["星露谷", "星露谷物語", "SDV"],
    group: "我想让一间店或一座城运转", genre: "种田、生活与关系",
    platforms: ["Windows", "macOS", "Linux", "Switch", "PlayStation", "Xbox", "iOS", "Android"],
    stores: ["Steam", "GOG", "Nintendo eShop", "PlayStation Store", "Xbox Store", "App Store", "Google Play"],
    summary: "接手一座旧农场，按季节播种收获，用一天余下的时间钓鱼、进矿洞或拜访邻居。",
    question: "如果今天只够做一件事，你会收菜交单、装点农场，还是去找一位朋友？",
    url: "https://store.steampowered.com/app/413150/",
    moments: [
      {
        id: "E2-garden", kind: "play", tag: "garden",
        label: "收下作物去交单",
        description: "先读一张委托，找到要收的作物，凑齐这一单再交出去。"
      },
      {
        id: "E2-mint", kind: "art", tag: "mint",
        label: "春日田里的嫩绿",
        description: "新叶从浅色的地面上冒出来，画面想用明亮、清爽的薄荷绿。"
      },
      {
        id: "E2-unsupported", kind: "rule", tag: "unsupported",
        label: "今天的照料影响明天",
        description: "把有限的时间留给一块地，隔天回来看到作物长大。需要另做跨天生长和时间分配。"
      }
    ]
  },
  {
    id: "E3", title: "城市：天际线", en: "Cities: Skylines", year: 2015,
    aliases: ["城市 天际线", "都市天际线", "都市：天际线", "城市天际线", "天际线1"],
    group: "我想让一间店或一座城运转", genre: "城市与空间经营",
    platforms: ["Windows", "macOS", "Linux"],
    stores: ["Steam"],
    summary: "铺好路网，划出住宅和商业用地，沿着拥堵的车流找出城市哪里需要改变。",
    question: "你想从远处看一座美丽的城，还是追着一辆堵住的车找到问题？",
    url: "https://store.steampowered.com/app/255710/",
    moments: []
  },
  {
    id: "E4", title: "异星工厂", en: "Factorio", year: 2020,
    aliases: ["异星工厂1"],
    group: "我想让一间店或一座城运转", genre: "工厂与自动化",
    platforms: ["Windows", "macOS", "Linux"],
    stores: ["Steam", "GOG"],
    summary: "从手动采矿开始，把机器和传送带接成生产线，沿着堆积不动的材料找到瓶颈。",
    question: "你更享受接通第一条自动生产线，还是找出后来卡住的那道工序？",
    url: "https://store.steampowered.com/app/427520/",
    moments: []
  },
  {
    id: "E5", title: "饥荒联机版", en: "Don't Starve Together", year: 2016,
    aliases: ["饥荒联机", "饥荒：联机版", "饥荒多人版", "DST", "Don’t Starve Together"],
    group: "我想让一间店或一座城运转", genre: "生存、采集与制作",
    platforms: ["Windows", "macOS", "Linux"],
    stores: ["Steam"],
    summary: "和朋友在荒野里分头搜集物资，天黑前生火，提前准备下一季要用的东西。",
    question: "你最想留下大家各自分工的过程，还是一起熬过缺少物资的夜晚？",
    url: "https://store.steampowered.com/app/322330/",
    moments: []
  },
  {
    id: "E6", title: "欧洲卡车模拟 2", en: "Euro Truck Simulator 2", year: 2012,
    aliases: ["欧洲卡车模拟2", "欧卡2", "欧卡", "ETS2"],
    group: "我想让一间店或一座城运转", genre: "职业与运输模拟",
    platforms: ["Windows", "macOS", "Linux"],
    stores: ["Steam"],
    summary: "接一单货，沿公路穿越不同城市，进站时慢慢把拖车倒进指定位置。",
    question: "你想一路自己控制车速、选择岔路，还是要最后倒车入位才算完成？",
    url: "https://store.steampowered.com/app/227300/",
    moments: [
      {
        id: "E6-route", kind: "play", tag: "route",
        label: "选一条路把速度稳住",
        description: "在岔口先挑路，再按前方路况调快调慢，沿选好的方向抵达终点。"
      },
      {
        id: "E6-unsupported", kind: "play", tag: "unsupported",
        label: "把拖车倒进车位",
        description: "到站后慢慢修正拖车角度，直到整辆车停进框里。需要另做倒车和车身转向。"
      }
    ]
  },
  {
    id: "E7", title: "双点医院", en: "Two Point Hospital", year: 2018,
    aliases: ["双点医院1", "TPH"],
    group: "我想让一间店或一座城运转", genre: "人员与设施调度",
    platforms: ["Windows", "macOS", "Linux"],
    stores: ["Steam"],
    summary: "给古怪的病症安排诊室、聘请员工，看着门口的队伍调整房间位置与人手。",
    question: "队伍排到门口时，你想挪一间诊室，还是把空闲的人叫来帮忙？",
    url: "https://store.steampowered.com/app/535930/",
    moments: []
  },
  {
    id: "F1", title: "极品飞车 热度", en: "Need for Speed Heat", year: 2019,
    aliases: ["极品飞车", "极品飞车：热度", "极品飞车21", "极品飞车热焰", "NFS", "NFS Heat", "NFS21", "Need for Speed", "极品飞车热度", "极品飞车21热度", "Origin"],
    group: "我喜欢速度、比赛和节奏", genre: "街机竞速与漂移",
    platforms: ["Windows", "PlayStation", "Xbox"],
    stores: ["Steam", "EA app", "PlayStation Store", "Xbox Store"],
    summary: "白天上赛道赚奖金，夜晚穿过霓虹街道积攒声望，跑完一场还得决定何时收手。",
    question: "你想要过弯后突然提速、夜晚的亮色灯带，还是多跑一场的冒险？",
    url: "https://store.steampowered.com/app/1222680/Need_for_Speed_Heat/",
    moments: [
      {
        id: "F1-route", kind: "play", tag: "route",
        label: "过弯前先收速度",
        description: "在弯道前控速，选好方向再提速往前走。这里只取选路和控速，漂移需要另做。"
      },
      {
        id: "F1-neon", kind: "art", tag: "neon",
        label: "夜色里的霓虹灯带",
        description: "在暗色背景上让鲜亮的颜色跳出来，一眼看到前方的方向。这里只取夜间配色。"
      },
      {
        id: "F1-brisk", kind: "feel", tag: "brisk",
        label: "出弯后节奏加快",
        description: "刚做完一次判断，就要紧接着处理下一个变化，想要这种停不下来的速度感。"
      }
    ]
  },
  {
    id: "F2", title: "极限竞速 地平线 5", en: "Forza Horizon 5", year: 2021,
    aliases: ["极限竞速：地平线5", "地平线5", "FH5", "极限竞速地平线5"],
    group: "我喜欢速度、比赛和节奏", genre: "自由驾驶与赛道",
    platforms: ["Windows", "Xbox", "PlayStation"],
    stores: ["Steam", "Microsoft Store", "PlayStation Store"],
    summary: "在墨西哥的开放地图上开车，从公路拐入沙地看风景，也能参加有明确赛道的比赛。",
    question: "看到远处的山坡，你想临时拐过去，还是沿着赛道刷新自己的成绩？",
    url: "https://store.steampowered.com/app/1551360/",
    moments: [
      {
        id: "F2-route", kind: "play", tag: "route",
        label: "沿途自己挑路",
        description: "看到前方有两种走法，临时选一条再调整速度，看看这条路通向哪里。"
      },
      {
        id: "F2-unsupported", kind: "play", tag: "unsupported",
        label: "随时驶离赛道",
        description: "看见远处的山就能掉头开过去。需要另做可以任意转向的地形和车辆。"
      }
    ]
  },
  {
    id: "F3", title: "极限国度", en: "Riders Republic", year: 2021,
    aliases: ["RidersRepublic", "RR", "极限国度 Riders Republic"],
    group: "我喜欢速度、比赛和节奏", genre: "滑雪、单车与特技",
    platforms: ["Windows", "PlayStation", "Xbox"],
    stores: ["Steam", "Epic", "Ubisoft Store"],
    summary: "从山地车换到滑雪板，沿山坡加速下行，挑一条能抢先抵达或腾空做动作的路线。",
    question: "你要的是一路下坡的速度，还是最后落地那一下恰好站稳？",
    url: "https://store.steampowered.com/app/2290180/",
    moments: [
      {
        id: "F3-route", kind: "play", tag: "route",
        label: "下坡选线控速",
        description: "迎面出现岔路，提前选一边，调整速度通过，再看下一个路口。"
      },
      {
        id: "F3-brisk", kind: "feel", tag: "brisk",
        label: "一路下坡的冲劲",
        description: "沿途的选择接连出现，刚做完一个动作就得准备下一个。"
      },
      {
        id: "F3-unsupported", kind: "play", tag: "unsupported",
        label: "腾空后刚好站稳",
        description: "借坡飞起，空中调整姿态，落地时正好顺着坡面。需要另做腾空和着地判断。"
      }
    ]
  },
  {
    id: "F4", title: "微软模拟飞行 2020", en: "Microsoft Flight Simulator (2020)", year: 2020,
    aliases: ["微软模拟飞行", "微软飞行模拟", "模拟飞行2020", "MSFS", "MSFS 2020", "Microsoft Flight Simulator (2020) 40th Anniversary Edition"],
    group: "我喜欢速度、比赛和节奏", genre: "航海、飞行与载具",
    platforms: ["Windows"],
    stores: ["Steam", "Microsoft Store"],
    summary: "在 2020 版模拟飞行中从机场起飞，沿地标和仪表规划航程，在变化的天气里调整姿态，最后进场降落。",
    question: "你想自在地看窗外地貌，还是专注于一次平稳的降落？",
    url: "https://store.steampowered.com/app/1250410/",
    moments: []
  },
  {
    id: "F5", title: "EA SPORTS FC 26", en: "EA SPORTS FC 26", year: 2025,
    aliases: ["EA SPORTS FC", "EA FC 26", "FC26", "EAFC26", "EA足球26", "EA 足球 26", "Origin"],
    group: "我喜欢速度、比赛和节奏", genre: "球类与体育竞技",
    platforms: ["Windows", "PlayStation", "Xbox", "Switch"],
    stores: ["Steam", "EA app", "Epic", "PlayStation Store", "Xbox Store", "Nintendo eShop"],
    summary: "操控球员在场上传接、跑位和射门，也可以从教练的角度安排球队阵容与战术。",
    question: "到了门前，你想亲自踢出关键一脚，还是看之前安排的跑位奏效？",
    url: "https://www.ea.com/games/ea-sports-fc/fc-26/buy",
    moments: []
  },
  {
    id: "F6", title: "足球经理 26", en: "Football Manager 26", year: 2025,
    aliases: ["Football Manager", "足球经理", "足球经理2026", "FM26", "FM 2026", "FM2026"],
    group: "我喜欢速度、比赛和节奏", genre: "体育经理与赛季",
    platforms: ["Windows", "macOS"],
    stores: ["Steam", "Epic", "Microsoft Store"],
    summary: "以主教练的身份挑选球员、安排训练和战术，比赛中再按场上表现调整阵容。",
    question: "你更关心临场换人有没有效果，还是一位新秀几个赛季后的成长？",
    url: "https://www.footballmanager.com/news/football-manager-26-out-now-across-platforms",
    moments: []
  },
  {
    id: "F7", title: "冰与火之舞", en: "A Dance of Fire and Ice", year: 2019,
    aliases: ["冰火之舞", "冰与火舞", "ADOFAI"],
    group: "我喜欢速度、比赛和节奏", genre: "音游与节拍动作",
    platforms: ["Windows", "macOS", "Linux"],
    stores: ["Steam"],
    summary: "两颗球轮流绕着对方转，在它们对准下一格时按下一个键，转角一变，节拍也跟着变。",
    question: "你喜欢听着节拍按键，还是从弯道形状提前猜到下一拍？",
    url: "https://store.steampowered.com/app/977950/",
    moments: [
      {
        id: "F7-strict", kind: "rule", tag: "strict",
        label: "失手就重新挑战",
        description: "想把一段动作完整连起来，做错一次就结束这次尝试，从头再来。"
      },
      {
        id: "F7-unsupported", kind: "play", tag: "unsupported",
        label: "跟着每一拍按键",
        description: "根据音乐和转角找准按下的时刻，知道自己早了还是晚了。需要另做音轨同步与节拍判定。"
      }
    ]
  },
  {
    id: "G1", title: "无限暖暖", en: "Infinity Nikki", year: 2024,
    aliases: ["暖暖", "无限暖", "InfinityNikki"],
    group: "我想放松、装扮或做个小东西", genre: "穿搭、换装与展示",
    platforms: ["Windows", "PlayStation", "iOS", "Android"],
    stores: ["Steam", "Epic", "官网", "PlayStation Store", "App Store", "Google Play"],
    summary: "穿上不同的能力套装去漂浮、捕虫和探索，再挑好衣服、姿势与光线拍一张照片。",
    question: "如果衣服不改变能力，你还想花时间搭配和拍照吗？",
    url: "https://infinitynikki.infoldgames.com/en/home",
    moments: []
  },
  {
    id: "G2", title: "拆箱", en: "Unpacking", year: 2021,
    aliases: ["拆箱人生", "开箱", "拆包"],
    group: "我想放松、装扮或做个小东西", genre: "收纳与装修",
    platforms: ["Windows", "macOS", "Linux", "Switch", "PlayStation", "Xbox", "iOS", "Android"],
    stores: ["Steam", "GOG", "Nintendo eShop", "PlayStation Store", "Xbox Store", "App Store", "Google Play"],
    summary: "一箱箱取出搬家物品，给它们找合适的位置，从几次搬家时带走的东西读出一个人的生活。",
    question: "你喜欢慢慢整理的安静，还是某样东西终于放对位置时的满足？",
    url: "https://store.steampowered.com/app/1135690/",
    moments: [
      {
        id: "G2-calm", kind: "feel", tag: "calm",
        label: "慢慢安顿每件东西",
        description: "处理完一样东西，先看它放好后的样子，再不慌不忙地继续。"
      },
      {
        id: "G2-unsupported", kind: "play", tag: "unsupported",
        label: "给旧物找到新位置",
        description: "把箱子里的物件拖到合适的架子上，放不下就换个地方。需要另做摆放、尺寸和遮挡。"
      }
    ]
  },
  {
    id: "G3", title: "城镇叠叠乐", en: "Townscaper", year: 2021,
    aliases: ["小镇叠叠乐", "Town Scaper"],
    group: "我想放松、装扮或做个小东西", genre: "自由建造与沙盒",
    platforms: ["Windows", "macOS", "iOS", "Android"],
    stores: ["Steam", "App Store", "Google Play"],
    summary: "在水面上点出彩色房块，随着相邻位置增减，屋顶、拱门和小巷会自己长出来。",
    question: "你想慢慢挑颜色，还是更在意多放一块就能变出拱门？",
    url: "https://store.steampowered.com/app/1291340/",
    moments: [
      {
        id: "G3-calm", kind: "feel", tag: "calm",
        label: "搭一块看一会儿",
        description: "每次只做一个小改动，想先欣赏刚刚发生的变化，再继续下一步。"
      },
      {
        id: "G3-mint", kind: "art", tag: "mint",
        label: "海边的浅绿和亮色",
        description: "想保留海面衬着浅色小屋的清新感，让明亮的薄荷绿成为主色。"
      },
      {
        id: "G3-unsupported", kind: "play", tag: "unsupported",
        label: "添一块就长出拱门",
        description: "在两间屋子中间再添一块，让周围的结构跟着变化。需要另做相邻建筑的生成规则。"
      }
    ]
  },
  {
    id: "G4", title: "饼干点击器", en: "Cookie Clicker", year: 2013,
    aliases: ["曲奇点击器", "点击饼干", "饼干点点乐", "CookieClicker"],
    group: "我想放松、装扮或做个小东西", genre: "放置与增量",
    platforms: ["浏览器", "Windows", "macOS"],
    stores: ["网页", "Steam"],
    summary: "先靠点击烤出饼干，再把积攒的饼干换成自动生产的设施，让产量不断增加。",
    question: "你喜欢每点一次都有回应，还是过一会回来发现又攒够了一笔？",
    url: "https://store.steampowered.com/app/1454400/",
    moments: []
  },
  {
    id: "G5", title: "幻幻球 豪华版", en: "Peggle Deluxe", year: 2007,
    aliases: ["幻幻球", "幻幻球豪华版", "Peggle", "Origin"],
    group: "我想放松、装扮或做个小东西", genre: "弹射、弹珠与街机",
    platforms: ["Windows"],
    stores: ["Steam", "EA app"],
    summary: "选好起始方向放出一颗小球，看它在钉子间接连反弹，用有限的球清掉橙色目标。",
    question: "你更想仔细瞄准一次，还是在小球弹跳的途中也能出手调整？",
    url: "https://store.steampowered.com/app/3480/",
    moments: []
  },
  {
    id: "G6", title: "艺术家模拟器", en: "SuchArt: Genius Artist Simulator", year: 2022,
    aliases: ["SuchArt", "天才艺术家模拟器", "SuchArt 艺术家模拟器"],
    group: "我想放松、装扮或做个小东西", genre: "绘画与自由表达",
    platforms: ["Windows"],
    stores: ["Steam"],
    summary: "在自己的工作室调颜料、换画具、完成委托，把画好的作品搬进展厅。",
    question: "你想留下每一笔混色的痕迹，还是把力气花在布置自己的画展上？",
    url: "https://store.steampowered.com/app/1293180/",
    moments: []
  },
  {
    id: "G7", title: "短途旅行", en: "A Short Hike", year: 2019,
    aliases: ["短途远足", "短途徒步", "小小远足"],
    group: "我想放松、装扮或做个小东西", genre: "轻探索、摄影与陪伴",
    platforms: ["Windows", "macOS", "Linux", "Switch", "PlayStation", "Xbox"],
    stores: ["Steam", "Epic", "GOG", "itch.io", "Nintendo eShop", "PlayStation Store", "Xbox Store"],
    summary: "沿山路徒步、攀爬和滑翔，爬向山顶的路上随时可以去钓鱼、寻宝或与路人聊天。",
    question: "你想随心逛一会儿就停下，还是完成一个小目标再结束？",
    url: "https://store.steampowered.com/app/1055540/",
    moments: [
      {
        id: "G7-short", kind: "rule", tag: "short",
        label: "一段小旅程就够了",
        description: "只给自己定三个小目标，完成就收尾，不把轻松的散步拖成长任务。"
      },
      {
        id: "G7-forgiving", kind: "rule", tag: "forgiving",
        label: "没走好就再试",
        description: "刚才差一步才上去，想再试一次，不用因为这一回失手结束整趟旅行。"
      },
      {
        id: "G7-calm", kind: "feel", tag: "calm",
        label: "慢慢看沿途风景",
        description: "遇到想多看一眼的地方，希望有余裕欣赏，再继续往前走。"
      }
    ]
  },
  {
    id: "H1", title: "胡闹厨房", en: "Overcooked", year: 2016,
    aliases: ["分手厨房", "胡闹厨房1", "煮糊了", "煮过头", "Overcooked!"],
    group: "我想跟别人一起玩", genre: "分工合作",
    platforms: ["Windows"],
    stores: ["Steam", "Epic"],
    summary: "在不断变换的厨房里分头切菜、烹调和上菜，端错盘或挡住同伴都可能耽误下一单。",
    question: "你想留下看单配菜的忙碌，还是两个人传错盘子时的笑声？",
    url: "https://store.steampowered.com/app/448510/",
    moments: [
      {
        id: "H1-garden", kind: "play", tag: "garden",
        label: "按订单配菜上桌",
        description: "看清客人点了什么，备齐相应食材，把完成的一单交出去。这里只取单人配货。"
      },
      {
        id: "H1-brisk", kind: "feel", tag: "brisk",
        label: "递完这一单就忙下一单",
        description: "刚交出一份，注意力就得转到下一份，想留下忙而有序的节奏。"
      },
      {
        id: "H1-unsupported", kind: "play", tag: "unsupported",
        label: "两个人交接同一盘菜",
        description: "一人备料，一人接手上菜，传错盘子两边都能看到。需要另做同局协作和共享物品。"
      }
    ]
  },
  {
    id: "H2", title: "传话游戏", en: "Gartic Phone", year: 2020,
    aliases: ["画画传话", "传画游戏", "画画接龙", "你画我猜传话版", "GarticPhone"],
    group: "我想跟别人一起玩", genre: "绘画、猜词与派对",
    platforms: ["浏览器"],
    stores: ["网页"],
    summary: "每人写一句话，交给下一位画出来，再让别人看图写话，最后翻看整串变化。",
    question: "最期待的是动笔那一轮，还是最后一起看一句话被传成什么样？",
    url: "https://garticphone.com/",
    moments: []
  },
  {
    id: "H3", title: "太空狼人杀", en: "Among Us", year: 2018,
    aliases: ["我们之中", "在我们之中", "AmongUs", "太空狼人"],
    group: "我想跟别人一起玩", genre: "隐藏身份与社交推理",
    platforms: ["Windows", "iOS", "Android"],
    stores: ["Steam", "Epic", "App Store", "Google Play"],
    summary: "船员分头完成任务，有人暗中干扰，大家通过观察、讨论和投票找出冒名者。",
    question: "你更喜欢找行为上的破绽，还是开会时试着说服其他人？",
    url: "https://store.steampowered.com/app/945360/",
    moments: []
  },
  {
    id: "H4", title: "糖豆人", en: "Fall Guys", year: 2020,
    aliases: ["糖豆人：终极淘汰赛", "糖豆人终极淘汰赛", "Fall Guys: Ultimate Knockout", "FallGuys"],
    group: "我想跟别人一起玩", genre: "多人闯关与淘汰",
    platforms: ["Windows", "PlayStation", "Xbox", "Switch"],
    stores: ["Epic", "PlayStation Store", "Xbox Store", "Nintendo eShop"],
    summary: "一群选手挤上摇晃的障碍赛道，跳过缺口、躲开转杆，一轮轮争夺晋级机会。电脑版可从 Epic 获取，Steam 已下架。",
    question: "你需要大家同时挤过一个路口，还是各跑一遍比时间也好玩？",
    url: "https://store.epicgames.com/en-US/p/fall-guys",
    moments: []
  },
  {
    id: "H5", title: "英雄联盟", en: "League of Legends", year: 2009,
    aliases: ["LOL", "撸啊撸", "英雄联盟端游"],
    group: "我想跟别人一起玩", genre: "团队分路竞技 MOBA",
    platforms: ["Windows", "macOS"],
    stores: ["Riot 客户端", "Epic"],
    summary: "两队各选五名英雄，分路积累优势，再集合争夺地图上的目标，最终攻破对方基地。",
    question: "你想练好一路的个人操作，还是让队友在关键时刻会合？",
    url: "https://www.leagueoflegends.com/en-us/how-to-play/",
    moments: []
  },
  {
    id: "H6", title: "绝地求生", en: "PUBG: BATTLEGROUNDS", year: 2017,
    aliases: ["PUBG", "吃鸡", "绝地求生大逃杀", "PlayerUnknown's Battlegrounds"],
    group: "我想跟别人一起玩", genre: "生存淘汰与撤离",
    platforms: ["Windows"],
    stores: ["Steam"],
    summary: "从空中选择落点，在逐渐缩小的活动范围里寻找补给、转移位置，争取留到最后。",
    question: "最吸引你的是落地时的未知，还是最后剩下很少人时的紧张？",
    url: "https://store.steampowered.com/app/578080/",
    moments: []
  },
  {
    id: "H7", title: "最终幻想 XIV", en: "FINAL FANTASY XIV Online", year: 2013,
    aliases: ["FF14", "FFXIV", "最终幻想14", "最终幻想14重生之境", "Final Fantasy XIV: A Realm Reborn"],
    group: "我想跟别人一起玩", genre: "大型多人角色世界",
    platforms: ["Windows", "macOS", "PlayStation", "Xbox"],
    stores: ["Steam"],
    summary: "从《重生之境》展开冒险，在持续运转的世界里推进故事，切换职业，与其他冒险者分工完成副本。",
    question: "你希望约上固定朋友一起过关，还是随时在世界里遇见陌生人？",
    url: "https://na.finalfantasyxiv.com/product",
    moments: []
  },
  {
    id: "SKY", title: "光遇", en: "Sky: Children of the Light", year: 2019,
    aliases: ["Sky", "Sky光遇", "光·遇", "光 遇", "Sky Children of the Light"],
    group: "我想放松、装扮或做个小东西", genre: "滑翔探索与结伴旅行",
    platforms: ["Windows", "iOS", "Android", "Switch", "PlayStation"],
    stores: ["Steam", "App Store", "Google Play", "Nintendo eShop", "PlayStation Store"],
    summary: "在发亮的云层间展翅滑翔，沿途点亮烛火，也可以向另一位旅人伸手，结伴走一段。",
    question: "你最舍不得的是慢慢飞的节奏、傍晚的云光，还是有人牵手同行？",
    url: "https://www.thatskygame.com/",
    moments: [
      {
        id: "SKY-calm", kind: "feel", tag: "calm",
        label: "像乘风一样舒缓",
        description: "飞出云层后，想先慢慢看清前面的景色，再决定下一步。这里只取舒缓的节奏。"
      },
      {
        id: "SKY-dusk", kind: "art", tag: "dusk",
        label: "傍晚的云边透着暖光",
        description: "把视线放到远处，暮蓝衬出一抹暖色。这里只取傍晚的冷暖配色。"
      },
      {
        id: "SKY-unsupported", kind: "play", tag: "unsupported",
        label: "和另一个人牵手同行",
        description: "向遇到的旅人伸手，对方回应后一起滑翔。需要另做多人同局、牵手和飞行。"
      }
    ]
  },
  {
    id: "GTA", title: "侠盗猎车手 V", en: "Grand Theft Auto V", year: 2013,
    aliases: ["GTA", "GTA5", "GTA 5", "GTA V", "GTAV", "给他爱", "给他爱5", "侠盗猎车5", "侠盗猎车手5", "侠盗飞车5", "三男一狗", "Grand Theft Auto 5", "侠盗猎车手 5"],
    group: "我想去另一个世界生活", genre: "开放世界与自由驾驶",
    platforms: ["Windows", "PlayStation", "Xbox"],
    stores: ["Steam", "Epic", "Rockstar 商店"],
    summary: "故事模式让你在三位主角之间切换，驾车穿过城市和郊野，任务之外也可以沿小路闲逛。",
    question: "你想在几个岔路口自己选方向，还是需要一整座能随时掉头探索的城市？",
    url: "https://www.rockstargames.com/gta-v",
    moments: [
      {
        id: "GTA-route", kind: "play", tag: "route",
        label: "岔路口自己挑方向",
        description: "沿途看见两条路，选好方向再调节速度。这里只取几个路口的选择。"
      },
      {
        id: "GTA-unsupported", kind: "play", tag: "unsupported",
        label: "整座城市随便逛",
        description: "路过感兴趣的街角就掉头，沿陌生小巷一直探索。需要另做自由行驶的城市地图。"
      }
    ]
  },
  {
    id: "BAL", title: "小丑牌", en: "Balatro", year: 2024,
    aliases: ["小丑扑克", "小丑卡牌", "Balatro 小丑牌"],
    group: "我想赢在选择和布局", genre: "牌型组合与倍率构筑",
    platforms: ["Windows", "macOS", "Switch", "PlayStation", "Xbox", "iOS", "Android"],
    stores: ["Steam", "Nintendo eShop", "PlayStation Store", "Xbox Store", "App Store", "Google Play"],
    summary: "用有限的出牌和弃牌次数凑出牌型，搭配效果各异的小丑牌，让筹码和倍率一起增长。",
    question: "你看重组合触发时接连加分的爽快，还是慢慢算出最佳出牌顺序的过程？",
    url: "https://store.steampowered.com/app/2379780/",
    moments: [
      {
        id: "BAL-unsupported", kind: "rule", tag: "unsupported",
        label: "搭配一变就连着加分",
        description: "换一张牌，让几种效果依次触发，眼看得分越滚越高。需要另做牌型、倍率和触发顺序。"
      },
      {
        id: "BAL-calm", kind: "feel", tag: "calm",
        label: "出牌前慢慢心算",
        description: "拿不准该保留哪一张时，想从容地比较几个选择再出手。这里只取思考的节奏。"
      }
    ]
  }
]
