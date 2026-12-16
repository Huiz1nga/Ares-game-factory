// Stylistic illustrations by Zaochang. No originals, screenshots or commercial game art.
const themes=[
 [/使命召唤|战地[：0-9]|Delta Force|反恐精英|二战|冷战|战术射击/i,[67,80,81,82,83,84,86,87,93]],
 [/战锤40|星际战士|太空废船|机械神教|战锤：荷鲁斯|40,000/i,[66,88,85,90,92]],
 [/战锤|暗黑破坏神|流放之路|黑暗奇幻|暗黑奇幻|魂系|地下城/i,[70,85,89,91,102,66]],
 [/极限竞速|竞速|飙车|赛车|汽车|Forza|漂移/i,[64,76,77,78,79,109]],
 [/地平线|机械兽/i,[65,69,94]],
 [/无人深空|太空|星系|星际|宇宙|外星|深空|Space|星球/i,[68,92,95,93]],
 [/赛博朋克|霓虹|未来都市|街头|都市犯罪|侠盗猎车/i,[71,78,84,103]],
 [/西游|大圣|黑神话/i,[74]], [/西部|牛仔|荒野大镖客/i,[72]],
 [/机甲|高达|机器|机器人|钢铁|钢甲/i,[88,90,105]],
 [/海盗|航海|航行|海战|潜艇|海洋|深海|钓鱼/,[99,87,13]],
 [/战国|幕府|武士|忍者|剑侠|武侠|水墨|仙侠|江湖|修仙/,[96,73,74]],
 [/田园|农场|种田|牧场|农业|乡村|园艺|种植/,[75,111,29]],
 [/猫咪|小猫|猫|动物|宠物|萌宠/,[110,111,48]],
 [/恋爱|青春|列车|校园|乙女|视觉小说|二次元|动漫/,[98,11,42,97]],
 [/恐怖|惊悚|吸血鬼|丧尸|黑暗|诡异|悬疑|生化危机|灵异/,[80,85,104,12]],
 [/卡牌|桌游|牌组|棋牌|棋盘|麻将|扑克|纸牌|德州/,[106,100,25,58]],
 [/篮球|足球|球类|体育|摔跤|网球|棒球|运动/,[108,39,40]],
 [/音乐|节奏|舞蹈|乐队/,[107,41]], [/雪|极限运动/,[76,37,81]],
 [/魔法|魔幻|龙与|霍格沃茨|魔导|巫师|法术/,[97,100,89]],
 [/侦探|推理|调查|案件|解密|寻物/,[104,18,19]],
 [/中世纪|骑士|王国|城堡|古代|史诗|神话/,[102,89,73,70]],
 [/沙盒|体素|像素世界|方块|我的世界/,[101,44,31]],
 [/城市|建设|建造|商业|工厂|工业|建筑/,[30,44,31]],
 [/飞机|飞行|空战/,[86,38,82]], [/科幻|未来|实验室/,[105,17,92,90]],
 [/射击|生存竞技|竞技场/,[54,4,83,84,80,82]]
]
const slots=[[0,2,3,6,96,102],[7,8,10,55,89,73],[14,16,17,20,100],[21,22,23,24,25,27],[28,29,30,31,34],[35,36,37,38,39,41],[42,43,44,47,48],[49,51,52,53,54]]
export function tile(g,groups){
 if(g.id==='lore-no-mans-sky')return 68
 if(g.id==='console-horizon-forbidden-west')return 65
 if(g.id==='cod-bo6')return 67
 const unique={'console-horizon-zero-dawn':94,'console-horizon-zero-dawn-remastered':69,'console-horizon-call-of-the-mountain':73,'console-lego-horizon-adventures':101,'fill-horizon-burning-shores':65,'console-forza-horizon':78,'console-forza-horizon-2':64,'console-forza-horizon-3':79,'console-forza-horizon-4':76,'console-forza-horizon-6':77}
 if(unique[g.id])return unique[g.id]
 if(g.sequence)return [82,81,83,80,86,93,84,87,67,81,86,83,93,82,80,84,87,86,82,80,67,83,93][g.sequence-1]
 if(g.id==='west-cyberpunk-2077')return 71
 const code=Array.from(g.id).reduce((a,c)=>(a*31+c.codePointAt(0))>>>0,0)
 const title=[g.title,g.en,g.series].join(' ')
 const test=t=>themes.find(([rx])=>rx.test(t))?.[1]
 const arr=test(title)||test([g.genre,...g.play,...g.art].join(' '))||slots[groups.indexOf(g.group)]||[100]
 return arr[code%arr.length]
}
