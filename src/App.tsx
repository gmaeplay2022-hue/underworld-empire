import {useState,useRef,useEffect} from "react";
import {homeBgImg} from "./homeBg";
import {setAudioConfig,setMusicMode,unlockAudio,playSfx} from "./audio";
// 其餘圖片進遊戲時才 dynamic import（見 loadImgs），首頁載入不下載。
type GameImgs={heroImg:string;heroBattleImg:string;liImg:string;wangFullImg:string;wangTalkImg:string;bgInImg:string;heroTalkInkImg:string;battleBgImg:string;storyBgImg:string;qingheBgImg:string;fortBgImg:string;countyBgImg:string;mapBgImg:string;chentengImg:string;chentengTalkImg:string;lihanfengTalkImg:string;wangBattleImg:string;militiaImg:string;archerImg:string;spearImg:string;banditImg:string;cavalryImg:string;xiangyongImg:string;yiyongImg:string;tiebiImg:string;tiexueImg:string;xySpearImg:string;changqiangImg:string;pozhenImg:string;pozhenweiImg:string;xyArcherImg:string;changgongImg:string;shensheImg:string;shengongweiImg:string;maBattleImg:string;maTalkImg:string;luoshaTalkImg:string;luoshaBattleImg:string;zhaodehaiTalkImg:string;zhaodehaiBattleImg:string;countyGuardImg:string;yamenTalkImg:string;yamenBattleImg:string;bukuaBattleImg:string;jiaTalkImg:string;jiaBattleImg:string};

const SAVE_VERSION=3;
const GAME_VERSION="v1.0";
const SETTINGS_KEY="luanshi-settings";
const RESUME_KEY="luanshi-resume"; // 重新整理記住目前畫面（2026-12-27使用者要求），與手動存檔槽分開
const slotKey=(i:number)=>`luanshi-manual-slot-${i+1}`;
type Phase="world"|"explore"|"talk"|"srpg"|"story"|"map"|"lost";
type BattleCtx="wang"|"neighbor"|"fort"|"county"|"city";
type UnitType="步兵"|"槍兵"|"弓兵"|"騎兵"|"醫療兵";
type Unit={id:string;name:string;side:"ally"|"enemy";type:UnitType;troop:number;max:number;x:number;y:number;move:number;minRange:number;maxRange:number;atk:number;def?:number;spd?:number;lead?:number;int?:number;charm?:number;atkBonus?:number;img?:string;acted:boolean;moved:boolean;buff:number;leader?:boolean;row?:number;energy?:number;skillCd?:number;thirdCd?:number;status?:StatusFx[]};
type StatusKind="paralyze"|"seal"|"stun"|"burn"|"fear"|"break"|"inspire"|"shield"|"slow";type StatusFx={kind:StatusKind;turns:number};
const STATUS_INFO:Record<StatusKind,{icon:string;name:string}>={paralyze:{icon:"⚡",name:"麻痺"},seal:{icon:"🔒",name:"封印"},stun:{icon:"💫",name:"眩暈"},burn:{icon:"🔥",name:"燃燒"},fear:{icon:"😱",name:"恐懼"},break:{icon:"💥",name:"破甲"},inspire:{icon:"🚩",name:"鼓舞"},shield:{icon:"🛡️",name:"護盾"},slow:{icon:"🐌",name:"減速"}};
const hasStatus=(u:Unit,k:StatusKind)=>!!u.status?.some(x=>x.kind===k&&x.turns>0);
const addStatus=(u:Unit,k:StatusKind,turns:number):Unit=>({...u,status:[...(u.status||[]).filter(x=>x.kind!==k),{kind:k,turns}]});
const tickStatus=(u:Unit,keep?:StatusKind):Unit=>({...u,status:(u.status||[]).map(x=>x.kind===keep?x:{...x,turns:x.turns-1}).filter(x=>x.turns>0)});
const SKILL_STATUS:Record<string,{kind:StatusKind;chance:number;turns:number;self?:boolean}>={"守村一刀":{kind:"shield",chance:100,turns:2,self:true},"柴刀破敵":{kind:"fear",chance:50,turns:2},"威震四方":{kind:"fear",chance:50,turns:2},"君王一刀":{kind:"break",chance:100,turns:2},"破陣一棍":{kind:"stun",chance:50,turns:1},"虎將衝鋒":{kind:"inspire",chance:100,turns:2,self:true},"虎嘯破陣":{kind:"stun",chance:100,turns:1},"狂棍亂舞":{kind:"burn",chance:50,turns:2},"狂戰破天":{kind:"burn",chance:100,turns:2},"寒鋒齊射":{kind:"slow",chance:50,turns:2},"一箭破敵":{kind:"paralyze",chance:50,turns:1},"弓箭齊射":{kind:"break",chance:50,turns:2},"一箭封喉":{kind:"seal",chance:100,turns:1},"看破弱點":{kind:"break",chance:100,turns:2},"天羅地網":{kind:"paralyze",chance:100,turns:1},"放火燒村":{kind:"burn",chance:50,turns:2},"火燒連營":{kind:"burn",chance:100,turns:2},"黑風突襲":{kind:"slow",chance:50,turns:2},"黑風騎襲":{kind:"paralyze",chance:100,turns:1},"黑風斬":{kind:"break",chance:50,turns:2},"黑風滅門":{kind:"fear",chance:100,turns:2},"官威壓人":{kind:"fear",chance:100,turns:2},"滅口令":{kind:"seal",chance:100,turns:1},"太守威壓":{kind:"fear",chance:100,turns:2},"斬首令":{kind:"seal",chance:100,turns:1}};
type Stats={hp:number;atk:number;def:number;spd:number;lead:number;int:number;charm:number;age?:number;title:string;weapon:string;active:string;passive:string;normal:string;personality:string;heroType?:string};
type HeroRoutes={chen:number;li:number;teng:number};
type HeroRouteLocked={chen:boolean;li:boolean;teng:boolean};
type HeroTroopTier={chen:number;li:number;teng:number};
type Save={chapter?:number;formationOrder?:(string|null)[];resumeTroopView?:string|null;resumeTroopFrom?:string;resumeHeroSel?:string;resumeFormationTab?:string;resumeMapSel?:string|null;taxUsed?:boolean;heroRoutes?:HeroRoutes;heroRouteLocked?:HeroRouteLocked;heroTroopTier?:HeroTroopTier;heroTroopUnlocked?:HeroTroopTier;version:number;savedAt:string;phase:Phase;identity:string;grain:number;gold:number;owned:string[];generals:{chen:number;li:number;teng:number};pos:{x:number;y:number};talk:number;talkKind:string;defeatedWang:boolean;units:Unit[];battleCtx:BattleCtx;fortStage?:number;cityStage?:number;turn:number;day:number;msg:string};
type Slot=Save|null|"corrupt";
const phases:Phase[]=["world","explore","talk","srpg","story","map","lost"];
const COLS=9,ROWS=6;
const nodes=[
 {id:"yuanshan",name:"員山村",icon:"house",x:11,y:50,desc:"陳翔的家鄉・糧倉",income:"糧+30 金+10",enemy:"無（我方領地）",reward:"徵收糧+30・金+10",info:"陳翔的家鄉，糧倉所在。已佔領，徵收糧稅時糧+30、金+10。"},
 {id:"neighbor",name:"青河村",icon:"waves",x:32,y:50,desc:"靠河產糧・被山賊威脅",income:"糧+30 金+10",enemy:"馬四＋盜賊甲乙",reward:"糧+60・金+40・災民投靠",info:"員山村東邊，青河邊靠河產糧：稻田、水車、石橋，糧食產量高。黑風寨小頭目馬四堵住石橋逼糧，村民日夜不安。出征先進求援劇情；勝利青河村成為受保護領地，糧食+60、金錢+40，災民投靠、民兵增加；之後徵收糧稅糧+30、金+10，可招農民兵。"},
 {id:"fort",name:"黑風寨",icon:"flag",x:55,y:30,desc:"寨主羅煞・官匪勾結",income:"糧+20 金+30",enemy:"三連戰：盜賊甲乙／王三馬四／羅煞",reward:"糧+60・金+80・密信帳冊",info:"黑風寨巢穴，寨主羅煞坐鎮，王三、馬四的老巢。三連戰：夜襲糧倉盜賊甲乙、山道王三馬四與手下、寨門羅煞與盜賊甲乙；若先打山河縣，第三戰趙德海支援變四敵。勝利搜出縣令密信帳冊，糧食+60、金錢+80，災民投靠。與山河縣分開兩條路線可選擇。"},
 {id:"city",name:"山河城",icon:"wall",x:84,y:50,desc:"太守賈萬金・太守府",income:"糧+40 金+40",enemy:"三連戰：府衛衙役捕快／守衛羅煞趙德海／賈萬金羅煞趙德海",reward:"糧+80・金+100・暫管山河城",info:"第一章節最後關卡。黑風寨與山河縣兩條路線都打敗後，羅煞趙德海逃入山河城投靠太守賈萬金，誣告陳翔造反。太守派府衛圍員山村，陳翔被迫起義：第一戰員山村外、第二戰山河城城門、第三戰太守府。勝利暫管山河城，仍是員山村村長。"},
 {id:"county",name:"山河縣",icon:"wall",x:55,y:70,desc:"縣令趙德海・官匪勾結",income:"糧+20 金+20",enemy:"趙德海＋衙役＋捕快",reward:"糧+40・金+60・開倉放糧",info:"縣令趙德海坐鎮，與黑風寨勾結。出征先進抓人與縣衙對峙劇情，決戰趙德海與衙役捕快；若先打黑風寨，羅煞逃來山河縣支援，變成四敵。勝利開倉放糧，糧食+40、金錢+60，陳翔身份不變，仍是員山村村長。與黑風寨分開兩條路線可選擇。"},
];
const DEFEAT_LINES=["義軍暫退，回去吃飽再來！","這次沒帶夠糧，下次加倍！","地板好涼，先躺為敬。"];
const WORLD_LINES=["大曜王朝，立國三百年。", "開國先祖馬上得天下，百姓安居，萬邦來朝。", "三百年後，江山搖搖欲墜。", "末代皇帝昏庸無道，沉迷酒色，不理朝政。", "宦官專權，忠臣被殺，朝堂只剩阿諛奉承之徒。", "賦稅一年比一年沉重，百姓賣兒賣女，餓殍遍野。", "旱災三年，赤地千里，井水乾涸，田地龜裂。", "蝗蟲過境，遮天蔽日，寸草不生。", "朝廷不管百姓死活，縣令搜刮民脂民膏，肥了自己，苦了百姓。", "地方豪強擁兵自重，互相攻伐，戰火連年。", "盜賊四起，流民成群，易子而食，人間煉獄。", "天下大亂，民不聊生。", "亂世之中，誰能救百姓於水火？", "誰，又能結束這場亂世——", "故事，就從這一夜開始。"];
const WORLD_LINE_MS=2500;const WORLD_MS=(WORLD_LINES.length-1)*WORLD_LINE_MS+5000; // 每行2.5秒,最後一行停留4秒+漸暗1秒,全部跑完約40秒才進劇情
const introTalk=(im:GameImgs)=>[
 {name:"旁白",img:"",text:"員山村，清晨。炊煙緩緩升起，村民開始一天的生活。"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"呼……砍完這捆柴，送去糧倉那邊。今天天氣好，正好把糧曬一曬。"},
 {name:"陳騰",img:im.chentengTalkImg,text:"哥！你又一早就上山？娘說今晚煮粥，叫你別忙太晚！"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"知道了。騰兒，糧倉那邊你先去看著，別讓麻雀偷吃。"},
 {name:"陳騰",img:im.chentengTalkImg,text:"放心交給我！誰敢偷糧，我一棍子趕走！"},
 {name:"李寒鋒",img:im.lihanfengTalkImg,text:"翔子，今天山裡又沒打到什麼。獵物越來越少，這日子……越來越難過了。"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"旱災三年，能活著就不容易。糧倉那點糧，是全村人最後的希望。"},
 {name:"李寒鋒",img:im.lihanfengTalkImg,text:"希望……哼，這世道，光靠希望可活不下去。"},
 {name:"旁白",img:"",text:"糧倉裡的糧，是全村人熬過旱災的希望。誰也不知道，危險正在靠近。"},
 {name:"旁白",img:"",text:"黃昏，村口傳來馬蹄聲，火把一支支亮起，狗叫聲響成一片。"},
 {name:"村民",img:"",text:"不好了！盜賊來了！好多人，往糧倉這邊來了！"},
 {name:"王三",img:im.wangTalkImg,text:"都給老子聽著！老子是黑風寨小頭目王三，今天來搶糧！糧倉交出來，不然今晚燒了員山村！"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"王三！這糧是全村人活命的，你搶走了，老弱婦孺怎麼辦？"},
 {name:"王三",img:im.wangTalkImg,text:"少廢話！老子只認糧，不認人！不交，就別怪我不客氣！"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"民兵集合！拿鋤頭的農民兵跟我守糧倉——糧倉沒了，全村都得餓死！"},
 {name:"陳騰",img:im.chentengTalkImg,text:"竹槍隊跟我衝！糧倉門我守著，誰也別想從我這裡過去！"},
 {name:"李寒鋒",img:im.lihanfengTalkImg,text:"獵戶弓手上屋頂！我掩護你們，弓箭隨時放！"},
 {name:"旁白",img:"",text:"農民兵、竹槍民兵、獵戶弓手集合在糧倉前。員山村這一夜，退無可退。"},
];
const victoryTalk=(im:GameImgs)=>[
 {name:"旁白",img:"",text:"戰鬥結束，糧倉保住了。村民扶起傷者，村口還留著火把的煙。"},
 {name:"王三",img:im.wangTalkImg,text:"饒命！是縣令派我來搶糧的，搶到糧要拿去賣……"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"縣令？他為什麼要搶自己百姓的糧？"},
 {name:"李寒鋒",img:im.lihanfengTalkImg,text:"仁義救不了亂世，他只認錢。陳翔，這筆帳他不會就這樣算了。"},
 {name:"村民",img:"",text:"不好了！老村長剛才護糧倉受傷，現在還昏著，村裡沒人主持！"},
 {name:"村民",img:"",text:"陳翔，是你帶大家守住糧倉的。老村長醒來之前，請你先代管村子！"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"我只是個村民，怎麼能代管全村？"},
 {name:"李寒鋒",img:im.lihanfengTalkImg,text:"亂世裡，總要有人站出來。你不站，縣令的人還會再來。"},
 {name:"陳騰",img:im.chentengTalkImg,text:"哥，我跟你！竹槍隊也跟你，誰再來搶糧，我們就打回去！"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"好，我先暫代守村。招兵、修糧倉，防縣令報復——等老村長醒來，再由他決定。"},
 {name:"旁白",img:"",text:"危機還沒有結束。縣令若知道王三失敗，隨時可能報復員山村。"},
];
const qingheTalk=(im:GameImgs)=>[
 {name:"旁白",img:"",text:"員山村一戰後，陳翔暫代守村，招兵修糧倉，防縣令報復。"},
 {name:"村民",img:"",text:"翔子，青河村有人來了，渾身是傷，說要見你！"},
 {name:"青河村民",img:"",text:"陳翔兄弟，救救青河村！黑風寨的人堵住石橋，逼我們交糧，不交就燒水車、搶稻田！"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"慢慢說，黑風寨來了多少人？帶頭的是誰？"},
 {name:"青河村民",img:"",text:"帶頭叫馬四，是黑風寨小頭目，與王三同級。他說王三在員山村栽了，要從青河村把糧補回去！"},
 {name:"陳騰",img:im.chentengTalkImg,text:"哥，又是黑風寨！這次不能讓他們得逞！"},
 {name:"李寒鋒",img:im.lihanfengTalkImg,text:"救青河村，縣令就會知道員山村有兵。你想清楚，這一步踏出去，就回不了頭。"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"不救，青河村的糧被搶，下一個就是員山村。大家都是靠糧活命的人，不能看著不管。"},
 {name:"李寒鋒",img:im.lihanfengTalkImg,text:"哼，我就知道你會這樣。弓手我帶，石橋那邊我先探路。"},
 {name:"陳騰",img:im.chentengTalkImg,text:"竹槍隊跟我走！這次換我們去救人！"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"農民兵集合，帶上乾糧。去青河村，守住石橋和稻田！"},
 {name:"旁白",img:"",text:"青河村，石橋邊。稻田被踩亂，水車停了，村民躲在屋裡不敢出門。"},
 {name:"馬四",img:im.maTalkImg,text:"陳翔？王三那廢物就是栽在你手上？識相的滾回員山村，青河村的糧，老子要定了！"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"馬四，青河村的糧是村民一年的命。你搶走，他們怎麼活？"},
 {name:"馬四",img:im.maTalkImg,text:"亂世裡，誰拳頭大誰吃飯！黑風寨的規矩，你不懂？"},
 {name:"李寒鋒",img:im.lihanfengTalkImg,text:"他的弓手在橋頭，別衝太快。"},
 {name:"陳騰",img:im.chentengTalkImg,text:"哥，我守橋頭，誰過來我一槍攔住！"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"好。李寒鋒掩護，陳騰守橋，農民兵護住村民。馬四，今天這糧，你一粒也帶不走！"},
];
const qingheVictoryTalk=(im:GameImgs)=>[
 {name:"馬四",img:im.maTalkImg,text:"撤！快撤！回去告訴寨主，員山村的陳翔不好惹！"},
 {name:"旁白",img:"",text:"黑風寨退去，青河村石橋保住了，水車重新轉動。"},
 {name:"青河村長",img:"",text:"陳翔兄弟，你救了全村。這些糧你帶回去，往後青河村願意跟員山村互相照應。"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"糧我只收一半，剩下的留給村民過冬。黑風寨還會再來，我們一起守。"},
 {name:"村民",img:"",text:"翔子！老村長醒了！他說你守住員山村，又救了青河村，員山村村長的位置，正式交給你！"},
 {name:"陳騰",img:im.chentengTalkImg,text:"哥！你現在是真正的村長了！"},
 {name:"李寒鋒",img:im.lihanfengTalkImg,text:"村長只是開始。縣令、黑風寨寨主，都不會放過你。"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"那就一步一步來。先守住兩個村子，讓百姓有飯吃。"},
];

const fortTalk=(im:GameImgs,owned:string[]=[])=>[
 {name:"旁白",img:"",text:"青河村得救後，馬四帶傷逃回黑風寨。"},
 {name:"馬四",img:im.maTalkImg,text:"寨主！員山村陳翔壞了我們搶糧，青河村也投靠他了！"},
 {name:"羅煞",img:im.luoshaTalkImg,text:"王三馬四兩個廢物。陳翔不除，縣令那邊沒法交代。"},
 ...(owned.includes("county")?[{name:"旁白",img:"",text:"山河縣一敗，趙德海連夜逃進黑風寨，投靠羅煞。"},{name:"趙德海",img:im.zhaodehaiTalkImg,text:"羅煞，陳翔奪了山河縣！你我官匪一體，今天必須除掉他！"},{name:"羅煞",img:im.luoshaTalkImg,text:"縣令大人放心，黑風寨就是你的退路。這筆帳，今天一起算！"}]:[]),
 {name:"羅煞",img:im.luoshaTalkImg,text:"今晚夜襲員山村糧倉，燒了他的糧！"},
 {name:"旁白",img:"",text:"深夜，黑影摸近糧倉。"},
 {name:"李寒鋒",img:im.lihanfengTalkImg,text:"有人。黑風寨的人。"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"守住糧倉！騰兒守門，寒鋒上屋頂！"},
];
const fort2Talk=(im:GameImgs,owned:string[]=[])=>[
 {name:"旁白",img:"",text:"夜襲失敗，盜賊退回山道。"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"黑風寨不除，員山青河永無寧日。我們主動攻寨！"},
 {name:"陳騰",img:im.chentengTalkImg,text:"哥，我跟你！"},
 {name:"李寒鋒",img:im.lihanfengTalkImg,text:"山道必有埋伏，小心。"},
 {name:"旁白",img:"",text:"攻山前往中，山道兩側，王三、馬四帶黑風寨手下殺出。"},
 {name:"王三",img:im.wangTalkImg,text:"陳翔！員山村的帳，今天在山道一起算！"},
 {name:"馬四",img:im.maTalkImg,text:"寨主有令，留下糧食人頭，休想上山！"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"搶糧害民，今天清算！"},
];
const fort3Talk=(im:GameImgs,owned:string[]=[])=>[
 {name:"旁白",img:"",text:"擊退埋伏，眾人攻到寨門。"},
 {name:"羅煞",img:im.luoshaTalkImg,text:"陳翔，你敢攻我黑風寨？"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"你派王三馬四搶糧，害了多少百姓！"},
 {name:"羅煞",img:im.luoshaTalkImg,text:"縣令每年給我糧錢，我幫他搶糧收保護費，天經地義！"},
 {name:"李寒鋒",img:im.lihanfengTalkImg,text:"官匪勾結。"},
 ...(owned.includes("county")?[{name:"趙德海",img:im.zhaodehaiTalkImg,text:"陳翔，你奪我山河縣，今天休想活著下山！"},{name:"李寒鋒",img:im.lihanfengTalkImg,text:"縣令逃來山賊窩，官匪勾結，百姓都看見了。"}]:[]),
 {name:"陳翔",img:im.heroTalkInkImg,text:"羅煞，今天斷你這條爪牙！"},
];
const fortVictoryTalk=(im:GameImgs,owned:string[]=[])=>[
 {name:"旁白",img:"",text:owned.includes("county")?"決戰寨門，羅煞與趙德海雙雙敗逃，往府城投靠太守。":"決戰寨門，羅煞敗逃。"},
 ...(owned.includes("county")?[{name:"趙德海",img:im.zhaodehaiTalkImg,text:"太守大人不會放過你！"},{name:"羅煞",img:im.luoshaTalkImg,text:"陳翔，這筆帳我記下了！"}]:[{name:"羅煞",img:im.luoshaTalkImg,text:"縣令不會放過你！我去山河縣搬救兵！"}]),
 {name:"陳騰",img:im.chentengTalkImg,text:"哥，寨裡搜出密信帳冊！"},
 {name:"李寒鋒",img:im.lihanfengTalkImg,text:"縣令跟黑風寨分贓，全記在這裡。"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"收好帳冊。黑風寨糧倉金庫，分給受害百姓。"},
 {name:"旁白",img:"",text:owned.includes("county")?"黑風寨與山河縣都已平定，官匪勾結揭穿。太守的報復，正在路上。":"黑風寨佔領，羅煞逃往山河縣投靠縣令；縣令得知帳冊被奪，殺機已起。"},
];
const countyTalk=(im:GameImgs,owned:string[]=[])=>[
 {name:"旁白",img:"",text:"青河村得救消息傳到山河縣，縣令趙德海坐不住了。"},
 {name:"趙德海",img:im.zhaodehaiTalkImg,text:"陳翔救青河，百姓都向著他。黑風寨的事要是曝光，本官就完了！"},
 {name:"趙德海",img:im.zhaodehaiTalkImg,text:"來人，以抗稅叛亂罪名，抓陳翔！"},
 {name:"旁白",img:"",text:"衙役來到員山村。"},
 {name:"衙役",img:im.yamenTalkImg,text:"陳翔抗稅叛亂，縣令有令，拿下！"},
 {name:"村民",img:"",text:"陳翔救了我們，他不是叛賊！"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"我去山河縣討公道。青河村民跟我作證。"},
 {name:"陳騰",img:im.chentengTalkImg,text:"哥，我跟你去！"},
 {name:"李寒鋒",img:im.lihanfengTalkImg,text:"縣衙必有埋伏，小心。"},
 {name:"旁白",img:"",text:"山河縣城門，衙役阻擋。"},
 {name:"衙役",img:im.yamenTalkImg,text:"叛賊陳翔，還敢進城？"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"我來問縣令，為何派王三搶糧！"},
 {name:"旁白",img:"",text:"縣衙大堂，趙德海高坐。"},
 {name:"趙德海",img:im.zhaodehaiTalkImg,text:"大膽陳翔，抗稅叛亂，還敢污衊本官！"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"王三親口說，是你派他搶糧賣糧！"},
 ...(owned.includes("fort")?[
  {name:"陳翔",img:im.heroTalkInkImg,text:"黑風寨搜出的密信帳冊在此，你跟羅煞分贓，一筆一筆都記著！"},
  {name:"趙德海",img:im.zhaodehaiTalkImg,text:"你、你竟敢奪本官帳冊！來人，滅口！"},
  {name:"旁白",img:"",text:"縣衙側門衝出一人，正是從黑風寨敗逃來投靠縣令的羅煞。"},
  {name:"羅煞",img:im.luoshaTalkImg,text:"陳翔，縣令大人收留我，今天替我報仇！"},
  {name:"李寒鋒",img:im.lihanfengTalkImg,text:"羅煞逃來山河縣，官匪勾結，證據確鑿。"},
 ]:[
  {name:"趙德海",img:im.zhaodehaiTalkImg,text:"黑風寨與本官無關！來人，拿下叛賊！"},
  {name:"旁白",img:"",text:"原來趙德海早已暗中派人通知羅煞，說陳翔帶證人進城討公道。"},
  {name:"旁白",img:"",text:"羅煞怕分贓之事曝光，派盜賊趕來支援，要在縣衙滅口。"},
  {name:"旁白",img:"",text:"縣衙外忽然殺聲四起，羅煞派來的盜賊衝進來支援縣令。"},
  {name:"李寒鋒",img:im.lihanfengTalkImg,text:"黑風寨的人來救縣令，勾結不打自招。"},
 ]),
 {name:"李寒鋒",img:im.lihanfengTalkImg,text:"他要滅口。"},
 {name:"陳騰",img:im.chentengTalkImg,text:"哥，他們圍上來了！"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"趙德海，你勾結黑風寨害民，今天百姓都在看！"},
];
const countyVictoryTalk=(im:GameImgs,owned:string[]=[])=>[
 {name:"旁白",img:"",text:owned.includes("fort")?"縣衙決戰，趙德海與羅煞雙雙敗逃，往府城投靠太守。":"縣衙決戰，趙德海敗逃，連夜逃往黑風寨投靠羅煞。"},
 ...(owned.includes("fort")?[{name:"趙德海",img:im.zhaodehaiTalkImg,text:"太守大人會為我報仇！"},{name:"羅煞",img:im.luoshaTalkImg,text:"陳翔，這筆帳我記下了！"}]:[{name:"趙德海",img:im.zhaodehaiTalkImg,text:"羅煞會替我報仇！黑風寨不會放過你！"}]),
 {name:"陳翔",img:im.heroTalkInkImg,text:"開倉放糧，分給百姓。"},
 {name:"長者",img:"",text:"陳村長救了山河縣，我們推舉你管山河縣！"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"我只是員山村村長。山河縣交給長者管理，我回員山村。"},
 {name:"旁白",img:"",text:owned.includes("fort")?"陳翔威望大增，身份不變。黑風寨與山河縣都已平定，太守殺機已起。":"陳翔威望大增，身份不變。趙德海逃進黑風寨，官匪聯手，殺機已起。"},
];

const cityTalk=(im:GameImgs)=>[
 {name:"旁白",img:"",text:"羅煞與趙德海逃入山河城，投靠太守賈萬金。"},
 {name:"趙德海",img:im.zhaodehaiTalkImg,text:"太守大人，陳翔造反，打縣衙、燒黑風寨！"},
 {name:"羅煞",img:im.luoshaTalkImg,text:"他還搶糧，百姓都怕他！"},
 {name:"賈萬金",img:im.jiaTalkImg,text:"好大膽子。府衛聽令，圍員山村，抓陳翔！"},
 {name:"旁白",img:"",text:"府衛來到員山村外，衙役捕快隨行。"},
 {name:"府衛",img:"",text:"太守有令，陳翔造反，拿下！"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"我守村護糧，何來造反？"},
 {name:"陳騰",img:im.chentengTalkImg,text:"你們聽羅煞趙德海誣告！"},
 {name:"李寒鋒",img:im.lihanfengTalkImg,text:"他們要滅村，戰吧。"},
 {name:"府衛",img:"",text:"殺！"},
];
const city2Talk=(im:GameImgs)=>[
 {name:"旁白",img:"",text:"陳翔帶帳冊進山河城對質，城門緊閉。"},
 {name:"守衛",img:"",text:"太守有令，陳翔不得入城！"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"開城門，我要見太守，證據在此！"},
 {name:"趙德海",img:im.zhaodehaiTalkImg,text:"他要攻城，造反！"},
 {name:"羅煞",img:im.luoshaTalkImg,text:"放箭，殺了他！"},
 {name:"陳騰",img:im.chentengTalkImg,text:"你們勾結搶糧，還敢誣告！"},
 {name:"李寒鋒",img:im.lihanfengTalkImg,text:"城門開了，衝！"},
];
const city3Talk=(im:GameImgs)=>[
 {name:"旁白",img:"",text:"陳翔攻入太守府。"},
 {name:"賈萬金",img:im.jiaTalkImg,text:"陳翔，你真敢起義？"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"太守包庇貪官盜賊，百姓無路可走，我們自己守家園！"},
 {name:"羅煞",img:im.luoshaTalkImg,text:"太守，今日滅了他！"},
 {name:"趙德海",img:im.zhaodehaiTalkImg,text:"滅口令！"},
 {name:"賈萬金",img:im.jiaTalkImg,text:"不是你死，就是我亡！"},
];
const cityVictoryTalk=(im:GameImgs)=>[
 {name:"賈萬金",img:im.jiaTalkImg,text:"我輸了，山河城歸你……"},
 {name:"旁白",img:"",text:"太守敗逃，百姓推舉陳翔守城。"},
 {name:"陳翔",img:im.heroTalkInkImg,text:"我只是員山村村長，暫管山河城。"},
 {name:"陳騰",img:im.chentengTalkImg,text:"大哥，我們起義了！"},
 {name:"李寒鋒",img:im.lihanfengTalkImg,text:"朝廷會派兵討伐，準備。"},
];
const talkLinesFor=(kind:string,im:GameImgs,owned:string[]=[])=>kind==="intro"?introTalk(im):kind==="qinghe"?qingheTalk(im):kind==="qingheVictory"?qingheVictoryTalk(im):kind==="fort"?fortTalk(im,owned):kind==="fort2"?fort2Talk(im,owned):kind==="fort3"?fort3Talk(im,owned):kind==="fortVictory"?fortVictoryTalk(im,owned):kind==="county"?countyTalk(im,owned):kind==="countyVictory"?countyVictoryTalk(im,owned):kind==="city"?cityTalk(im):kind==="city2"?city2Talk(im):kind==="city3"?city3Talk(im):kind==="cityVictory"?cityVictoryTalk(im):victoryTalk(im);
function validSave(s:any):s is Save{
 return !!s&&s.version===SAVE_VERSION&&typeof s.savedAt==="string"&&!isNaN(Date.parse(s.savedAt))
  &&phases.includes(s.phase)&&typeof s.identity==="string"&&Number.isFinite(s.grain)&&Number.isFinite(s.gold)
  &&Array.isArray(s.owned)&&s.generals&&Number.isFinite(s.generals.chen)
  &&s.pos&&Number.isFinite(s.pos.x)&&Array.isArray(s.units)&&Number.isFinite(s.turn);
}
function readSlots():Slot[]{return [0,1,2].map(i=>{try{const r=localStorage.getItem(slotKey(i));if(!r)return null;const s=JSON.parse(r);return validSave(s)?s:"corrupt"}catch{return "corrupt"}})}
function parseImportedSave(text:string):Save|null{
 try{const data=JSON.parse(text);
  if(data&&typeof data==="object"&&"save" in data){
   if(data.game!=="亂世英雄"||data.type!=="luanshi-save")return null;
   return validSave(data.save)?{...data.save,units:data.save.units.map((u:Unit)=>({...u,img:undefined}))}:null;
  }
  return validSave(data)?{...data,units:data.units.map((u:Unit)=>({...u,img:undefined}))}:null;
 }catch{return null}
}
const phaseLabel=(p:Phase)=>p==="world"?"世界觀":p==="explore"?"員山村探索":p==="talk"?"劇情對話":p==="srpg"?"戰鬥中":p==="story"?"劇情推進":p==="map"?"天下地圖":"敗北";
const dist=(a:{x:number;y:number},b:{x:number;y:number})=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
function counterMul(a:UnitType,d:UnitType){
 // 兵種相剋（2026-12-25確認）：槍剋騎、騎剋弓、弓剋步、步剋槍，剋制+30%、被剋-20%
 const beats:Partial<Record<UnitType,UnitType>>={槍兵:"騎兵",騎兵:"弓兵",弓兵:"步兵",步兵:"槍兵"};
 if(d==="醫療兵"&&(a==="騎兵"||a==="弓兵"))return{ mul:1.3,label:`${a}剋醫療兵 ×1.3`};
 if(beats[a]===d)return{ mul:1.3,label:`${a}剋${d} ×1.3`};
 if(beats[d]===a)return{ mul:0.8,label:`${a}被${d}剋 ×0.8`};
 return{mul:1,label:"無相剋"};
}
const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));
// 四武將屬性（2026-12-25確認，設計總綱）：生命/攻擊/防禦/速度/統率/智力/魅力
const GENERAL_STATS:Record<string,Stats>={
 chen:{hp:85,atk:70,def:60,spd:55,lead:80,int:65,charm:85,age:18,title:"員山村村民・字子浚",weapon:"柴刀",active:"守村一刀（攻擊+8）",passive:"村民守護（生命低於50%防禦+3）",normal:"揮刀斬",personality:"仁義沉穩",heroType:"主將型"},
 li:{hp:65,atk:80,def:45,spd:85,lead:55,int:70,charm:60,age:18,title:"獵戶弓手・字子銳",weapon:"長弓（左手持弓）",active:"寒鋒齊射（攻擊+8）",passive:"百步穿楊（攻擊+3）",normal:"獵戶一箭",personality:"冷靜銳利",heroType:"輕騎型"},
 teng:{hp:80,atk:75,def:60,spd:60,lead:50,int:50,charm:70,age:16,title:"陳翔弟弟・字子騰",weapon:"木棍（右手）",active:"衝鋒（攻擊+8）",passive:"越戰越勇（生命低於50%攻擊+3）",normal:"木棍揮打",personality:"活潑熱血",heroType:"猛將型"},
 wang:{hp:70,atk:65,def:50,spd:50,lead:40,int:45,charm:30,age:35,title:"黑風寨小頭目",weapon:"長彎刀",active:"放火燒村（攻擊+8）",passive:"貪生怕死（生命低於50%閃避+10%）",normal:"彎刀砍",personality:"貪婪膽小",heroType:"猛將型"},
};
const HERO_ROUTES:Record<string,{type:string;routes:{name:string;active:string;passive:string;third:string;desc:string;bonus:Partial<Record<"hp"|"atk"|"def"|"spd"|"lead"|"int"|"charm",number>>;bonusLabel:string}[]}>={
 chen:{type:"主將型",routes:[
  {name:"仁君路線",active:"振奮軍心",passive:"天下興亡，匹夫有責",third:"萬民歸心",desc:"普攻揮刀斬（無CD）；振奮軍心（CD3回合）全隊下次攻擊+10；天下興亡，匹夫有責被動生命低於50%攻擊、防禦+5；萬民歸心（CD5回合）全隊回復生命15、淨化解狀態",bonus:{hp:5,def:2,lead:5,charm:5},bonusLabel:"生命90、攻擊70、防禦62、速度55、統率85、智力65、魅力90"},
  {name:"霸主路線",active:"威震四方",passive:"君威壓陣",third:"君王一刀",desc:"普攻揮刀斬（無CD）；威震四方（CD3回合）攻擊+12、50%恐懼攻-5；君威壓陣被動閃避+10%；君王一刀（CD5回合）攻擊+25",bonus:{atk:4,spd:3,int:-5,charm:-5},bonusLabel:"生命85、攻擊74、防禦60、速度58、統率80、智力60、魅力80"}]},
 teng:{type:"猛將型",routes:[
  {name:"虎將路線",active:"虎將衝鋒",passive:"虎威",third:"虎嘯破陣",desc:"普攻木棍揮打（無CD）；虎將衝鋒（CD3回合）攻擊+12；虎威被動攻擊+5；虎嘯破陣（CD5回合）攻擊+25",bonus:{atk:4,spd:3},bonusLabel:"攻擊+4、速度+3"},
  {name:"狂戰路線",active:"狂棍亂舞",passive:"狂戰",third:"狂戰破天",desc:"普攻木棍揮打（無CD）；狂棍亂舞（CD3回合）攻擊+10；狂戰被動生命低於50%攻擊+8；狂戰破天（CD5回合）攻擊+28",bonus:{hp:5,def:4},bonusLabel:"生命+5、防禦+4"}]},
 li:{type:"輕騎型",routes:[
  {name:"神射路線",active:"弓箭齊射",passive:"神射",third:"一箭封喉",desc:"普攻獵戶一箭（無CD）；弓箭齊射（CD3回合）攻擊+12；神射被動攻擊+5；一箭封喉（CD5回合）攻擊+25",bonus:{atk:4,spd:2},bonusLabel:"攻擊+4、速度+2"},
  {name:"疾風路線",active:"看破弱點",passive:"疾風",third:"天羅地網",desc:"普攻獵戶一箭（無CD）；看破弱點（CD3回合）攻擊+10；疾風被動閃避+10%；天羅地網（CD5回合）攻擊+22",bonus:{def:2,spd:2,int:10},bonusLabel:"防禦+2、速度+2、智力+10"}]},
};
const BASIC_ROUTES:Record<string,any>={chen:{name:"基本招式",active:"守村一刀",passive:"村民守護",third:"柴刀破敵",desc:"普攻揮刀斬（無CD）；守村一刀（CD3回合）攻擊+8；村民守護被動生命低於50%防禦+3；柴刀破敵（CD5回合）攻擊+18",bonus:{},bonusLabel:"基本屬性"},teng:{name:"基本招式",active:"衝鋒",passive:"越戰越勇",third:"破陣一棍",desc:"普攻木棍揮打（無CD）；衝鋒（CD3回合）攻擊+8；越戰越勇被動生命低於50%攻擊+3；破陣一棍（CD5回合）攻擊+18",bonus:{},bonusLabel:"基本屬性"},li:{name:"基本招式",active:"寒鋒齊射",passive:"百步穿楊",third:"一箭破敵",desc:"普攻獵戶一箭（無CD）；寒鋒齊射（CD3回合）攻擊+8；百步穿楊被動攻擊+3；一箭破敵（CD5回合）攻擊+18",bonus:{},bonusLabel:"基本屬性"}};
const CHEN_BASIC={name:"基本招式",active:"守村一刀",passive:"村民守護",third:"柴刀破敵",desc:"普攻揮刀斬（無CD）；守村一刀（CD3回合）攻擊+8；村民守護被動生命低於50%防禦+3；柴刀破敵（CD5回合）攻擊+18",bonus:{},bonusLabel:"基本屬性：生命85、攻擊70、防禦60、速度55、統率80、智力65、魅力85"};
const HERO_TYPE_NOTE="英雄類型戰鬥效果：主將型全隊攻擊+3、猛將型傷害+15%、軍師型技能傷害+6並使敵人下次攻擊-3、輕騎型傷害+10%且閃避+10%、守將型自身受傷-25%並使全隊受傷-10%、醫者型每新回合為生命最低隊友回復8。英雄路線與兵種階級是兩條不同路線，不混在一起。";
// 出戰編制以英雄路線為主；未設定路線用基本兵種。兵種階級獨立進化，不與英雄路線混在一起。
type RouteTroop={name:string;type:UnitType;line:string;tier:number;weapon:string;imgKey:"militiaImg"|"archerImg"|"spearImg"|"cavalryImg"|"xiangyongImg"|"yiyongImg"|"tiebiImg"|"tiexueImg"|"xySpearImg"|"changqiangImg"|"pozhenImg"|"pozhenweiImg"|"xyArcherImg"|"changgongImg"|"shensheImg"|"shengongweiImg";shadow?:boolean;next:string};
const ROUTE_TROOPS:Record<string,RouteTroop[]> ={
 chen:[{name:"農民兵",type:"步兵",line:"步兵線",tier:1,weapon:"鋤頭、粗布衣",imgKey:"militiaImg",next:"下一階：鄉勇兵"},{name:"鄉勇騎手",type:"騎兵",line:"騎兵線",tier:1,weapon:"農馬、短刀、布衣",imgKey:"cavalryImg",next:"下一階：輕騎兵"}],
 teng:[{name:"竹槍民兵",type:"槍兵",line:"槍兵線",tier:1,weapon:"竹槍、粗布衣",imgKey:"spearImg",next:"下一階：鄉勇槍兵"},{name:"竹槍民兵",type:"槍兵",line:"槍兵線",tier:1,weapon:"竹槍、粗布衣",imgKey:"spearImg",next:"下一階：鄉勇槍兵"}],
 li:[{name:"獵戶弓手",type:"弓兵",line:"弓兵線",tier:1,weapon:"獵弓、獸皮衣",imgKey:"archerImg",next:"下一階：鄉勇弓手"},{name:"獵戶弓手",type:"弓兵",line:"弓兵線",tier:1,weapon:"獵弓、獸皮衣",imgKey:"archerImg",next:"下一階：鄉勇弓手"}],
};
const BASIC_TROOPS:Record<string,RouteTroop>={chen:ROUTE_TROOPS.chen[0],teng:ROUTE_TROOPS.teng[0],li:ROUTE_TROOPS.li[0]};
const TIER_LABEL=["一階","二階","三階","四階","五階"];
// 兵種進化條件（2026-12-26確認）：章節+糧金達成進化，佔地身分不算；現在第一章節，二階以上鎖定
const CURRENT_CHAPTER=1; // 初始章節；完成第一章後由玩家按開始第二章節切換
const EVOLVE_REQ:({chapter:number;grain:number;gold:number}|null)[]=[null,{chapter:2,grain:150,gold:80},{chapter:3,grain:300,gold:150},{chapter:4,grain:600,gold:350},{chapter:5,grain:1200,gold:700}];
const CHAPTER_LABEL=["","一","二","三","四","五"];
const evolveLabel=(tier:number)=>{const r=EVOLVE_REQ[tier-1];return r?`第${CHAPTER_LABEL[r.chapter]}章節・扣除糧${r.grain}・金${r.gold}`:"已編制"};
const evolveMet=(tier:number,grain=0,gold=0,chapter=CURRENT_CHAPTER)=>{const r=EVOLVE_REQ[tier-1];return !r||(chapter>=r.chapter&&grain>=r.grain&&gold>=r.gold)};
// 兵種圖鑑未解鎖黑影子+？？？，扣除達成才解鎖顯示，編制中可更換已解鎖階；兵種解鎖逐階（2026-12-27確認）：進下一階段前，前面每一階的開啟條件（已開發+章節+糧+金）必須全部達成，不能跳階；解鎖按鍵扣除糧金付出，不是擁有資源就達成，已付階級存heroTroopUnlocked不重複扣
const troopChainMet=(cards:{unlocked:boolean}[],tier:number,grain=0,gold=0,chapter=CURRENT_CHAPTER)=>tier>=1&&tier<=cards.length&&cards.slice(0,tier).every((c,i)=>c.unlocked&&evolveMet(i+1,grain,gold,chapter));
const troopChapterChainMet=(cards:{unlocked:boolean}[],tier:number,chapter=CURRENT_CHAPTER)=>tier>=1&&tier<=cards.length&&cards.slice(0,tier).every((c,i)=>c.unlocked&&chapter>=(EVOLVE_REQ[i]?.chapter||1));
const troopLineCards=(line:string)=>TROOP_ROUTES.find(r=>r.label===line)?.cards||[];
const formationTroop=(id:string,routes:HeroRoutes,locked?:HeroRouteLocked,tiers?:HeroTroopTier,res?:{grain:number;gold:number;chapter?:number;unlocked?:HeroTroopTier}):RouteTroop|undefined=>{
 const base=locked?.[id as keyof HeroRouteLocked]?ROUTE_TROOPS[id]?.[routes[id as keyof HeroRoutes]===1?1:0]:BASIC_TROOPS[id];
 if(!base)return undefined;
 const cards=troopLineCards(base.line);
 const want=Math.min(5,Math.max(1,Math.floor(tiers?.[id as keyof HeroTroopTier]||1)));
 const paid=Math.min(5,Math.max(1,Math.floor(res?.unlocked?.[id as keyof HeroTroopTier]||want)));let idx=0;for(let i=1;i<Math.min(want,paid)&&i<cards.length;i++){if(!troopChapterChainMet(cards,i+1,res?.chapter||CURRENT_CHAPTER))break;idx=i}
 const card=cards[idx];
 return card?{...base,name:card.name,weapon:card.weapon,imgKey:card.imgKey,tier:idx+1,shadow:!card.unlocked,next:idx<4?`下一階：${cards[idx+1].name}`:"已最高階"}:base;
};
const routeStats=(id:string,routes:HeroRoutes,locked?:HeroRouteLocked):Stats=>{const base=GENERAL_STATS[id];if(locked&&!locked[id as keyof HeroRouteLocked])return base;const r=HERO_ROUTES[id]?.routes[routes[id as keyof HeroRoutes]===1?1:0];if(!base||!r)return base;const b=r.bonus;return{...base,active:r.active,passive:r.passive,hp:Math.min(100,base.hp+(b.hp||0)),atk:Math.min(100,base.atk+(b.atk||0)),def:Math.min(100,base.def+(b.def||0)),spd:Math.min(100,base.spd+(b.spd||0)),lead:Math.min(100,base.lead+(b.lead||0)),int:Math.min(100,base.int+(b.int||0)),charm:Math.min(100,base.charm+(b.charm||0))}};
const ENEMY_STATS:Record<BattleCtx,Record<string,Stats>>={
 wang:{
  b1:{hp:50,atk:55,def:45,spd:45,lead:30,int:35,charm:20,title:"黑風寨盜賊",weapon:"短刀",active:"—",passive:"—",normal:"砍擊",personality:"欺軟怕硬",heroType:"猛將型"},
  b2:{hp:50,atk:55,def:45,spd:45,lead:30,int:35,charm:20,title:"黑風寨盜賊",weapon:"短刀",active:"—",passive:"—",normal:"砍擊",personality:"欺軟怕硬",heroType:"猛將型"}},
 neighbor:{
  chief:{hp:75,atk:65,def:55,spd:75,lead:45,int:50,charm:35,age:32,title:"黑風寨小頭目",weapon:"長槍",active:"黑風突襲（技能傷害+12）",passive:"欺軟怕硬（攻擊弓兵／醫療兵傷害+20%；被槍兵剋）",normal:"長槍衝鋒",personality:"陰狠貪糧",heroType:"輕騎型"},
  daoA:{hp:50,atk:55,def:45,spd:50,lead:30,int:35,charm:20,title:"黑風寨盜賊",weapon:"短彎刀",active:"搶糧突襲（技能傷害+8）",passive:"欺軟怕硬（攻擊弓兵／醫療兵傷害+20%）",normal:"短彎刀砍",personality:"欺軟怕硬",heroType:"猛將型"},
  daoB:{hp:50,atk:55,def:45,spd:50,lead:30,int:35,charm:20,title:"黑風寨盜賊",weapon:"短彎刀",active:"搶糧突襲（技能傷害+8）",passive:"欺軟怕硬（攻擊弓兵／醫療兵傷害+20%）",normal:"短彎刀砍",personality:"欺軟怕硬",heroType:"猛將型"}},
 fort:{
  chief:{hp:95,atk:85,def:65,spd:55,lead:60,int:55,charm:40,title:"黑風寨寨主",weapon:"黑風刀",active:"黑風斬（攻擊+12）",passive:"寨主威壓（攻擊+5）",normal:"黑風刀",personality:"兇悍貪婪",heroType:"猛將型"},
  daoA:{hp:50,atk:55,def:45,spd:50,lead:30,int:35,charm:20,title:"黑風寨盜賊",weapon:"短彎刀",active:"搶糧突襲（技能傷害+8）",passive:"欺軟怕硬（攻擊弓兵／醫療兵傷害+20%）",normal:"短彎刀砍",personality:"欺軟怕硬",heroType:"猛將型"},
  daoB:{hp:50,atk:55,def:45,spd:50,lead:30,int:35,charm:20,title:"黑風寨盜賊",weapon:"短彎刀",active:"搶糧突襲（技能傷害+8）",passive:"欺軟怕硬（攻擊弓兵／醫療兵傷害+20%）",normal:"短彎刀砍",personality:"欺軟怕硬",heroType:"猛將型"},
  ma:{hp:75,atk:65,def:55,spd:75,lead:45,int:50,charm:35,age:32,title:"黑風寨小頭目",weapon:"長槍",active:"黑風突襲（技能傷害+12）",passive:"欺軟怕硬（攻擊弓兵／醫療兵傷害+20%；被槍兵剋）",normal:"長槍衝鋒",personality:"陰狠貪糧",heroType:"輕騎型"},
  support:{hp:85,atk:60,def:60,spd:45,lead:65,int:70,charm:40,title:"山河縣縣令",weapon:"官刀",active:"官威壓人（攻擊+10、敵攻-5）",passive:"縣令威嚴（防禦+5）",normal:"官刀",personality:"貪婪陰險",heroType:"主將型"}},
 county:{
  chief:{hp:85,atk:60,def:60,spd:45,lead:65,int:70,charm:40,title:"縣令",weapon:"官刀",active:"官威壓人（攻擊+10、敵攻-5）",passive:"縣令威嚴（防禦+5）",normal:"官刀",personality:"貪婪陰險",heroType:"主將型"},
  daoA:{hp:55,atk:60,def:50,spd:55,lead:35,int:40,charm:25,title:"縣衙衙役",weapon:"水火棍",active:"圍捕（技能傷害+8）",passive:"欺軟怕硬（攻擊弓兵／醫療兵傷害+20%）",normal:"水火棍打",personality:"仗勢欺人",heroType:"猛將型"},
  daoB:{hp:55,atk:60,def:50,spd:55,lead:35,int:40,charm:25,title:"縣衙捕快",weapon:"鐵尺",active:"鎖拿（技能傷害+8）",passive:"欺軟怕硬（攻擊弓兵／醫療兵傷害+20%）",normal:"鐵尺打",personality:"仗勢欺人",heroType:"猛將型"},
  support:{hp:95,atk:85,def:65,spd:55,lead:60,int:55,charm:40,title:"黑風寨寨主",weapon:"黑風刀",active:"黑風斬（攻擊+12）",passive:"寨主威壓（攻擊+5）",normal:"黑風刀",personality:"兇悍貪婪",heroType:"猛將型"}},
 city:{
  jia:{hp:90,atk:70,def:65,spd:50,lead:75,int:75,charm:35,title:"山河城太守",weapon:"官刀",active:"太守威壓（攻擊+12、恐懼）",passive:"太守威嚴（防禦+5）",normal:"官刀",personality:"貪婪包庇官匪",heroType:"主將型"},
  fuwei:{hp:60,atk:65,def:55,spd:55,lead:40,int:45,charm:25,title:"太守府府衛",weapon:"長刀圓盾",active:"圍捕（技能傷害+8）",passive:"欺軟怕硬（攻擊弓兵／醫療兵傷害+20%）",normal:"長刀砍",personality:"仗勢欺人",heroType:"猛將型"},
  guard:{hp:60,atk:65,def:55,spd:55,lead:40,int:45,charm:25,title:"山河城守衛",weapon:"長槍",active:"守城（技能傷害+8）",passive:"欺軟怕硬（攻擊弓兵／醫療兵傷害+20%）",normal:"長槍刺",personality:"仗勢欺人",heroType:"猛將型"},
  yamen:{hp:55,atk:60,def:50,spd:55,lead:35,int:40,charm:25,title:"縣衙衙役",weapon:"水火棍",active:"圍捕（技能傷害+8）",passive:"欺軟怕硬（攻擊弓兵／醫療兵傷害+20%）",normal:"水火棍打",personality:"仗勢欺人",heroType:"猛將型"},
  bukua:{hp:55,atk:60,def:50,spd:55,lead:35,int:40,charm:25,title:"縣衙捕快",weapon:"鐵尺",active:"鎖拿（技能傷害+8）",passive:"欺軟怕硬（攻擊弓兵／醫療兵傷害+20%）",normal:"鐵尺打",personality:"仗勢欺人",heroType:"猛將型"},
  luosha:{hp:95,atk:85,def:65,spd:55,lead:60,int:55,charm:40,title:"黑風寨寨主",weapon:"黑風刀",active:"黑風斬（攻擊+12）",passive:"寨主威壓（攻擊+5）",normal:"黑風刀",personality:"兇悍貪婪",heroType:"猛將型"},
  zhao:{hp:85,atk:60,def:60,spd:45,lead:65,int:70,charm:40,title:"山河縣縣令",weapon:"官刀",active:"官威壓人（攻擊+10、敵攻-5）",passive:"縣令威嚴（防禦+5）",normal:"官刀",personality:"貪婪陰險",heroType:"主將型"}},
};
const statsFor=(u:{id:string},ctx:BattleCtx,routes?:HeroRoutes,locked?:HeroRouteLocked):Stats=>(routes&&HERO_ROUTES[u.id]?routeStats(u.id,routes,locked):GENERAL_STATS[u.id])||ENEMY_STATS[ctx][u.id]||ENEMY_STATS.wang.b1;
const enemyTroopLabel=(u:{id:string;name:string},ctx:BattleCtx)=>u.name==="賈萬金"||u.name==="府衛"||u.name==="守衛"?"府衛":u.name==="趙德海"?"縣衙親兵":u.name==="衙役"?"衙役":u.name==="捕快"?"捕快":"黑風寨手下";
const isBanditEnemy=(u:{id:string;name:string},ctx:BattleCtx)=>enemyTroopLabel(u,ctx)==="黑風寨手下";
const troopAtkBonus=(id:string,g:{chen:number;li:number;teng:number})=>{
 const base=id==="chen"?50:id==="li"?30:id==="teng"?35:0;
 const cur=id==="chen"?g.chen:id==="li"?g.li:id==="teng"?g.teng:base;
 return Math.min(5,Math.max(0,Math.floor((cur-base)/10)));
};
// 舊存檔相容：舊單位沒有防禦/速度等屬性，依新屬性補齊，生命按舊比例換算
function normalizeUnit(u:Unit,ctx:BattleCtx,g={chen:50,li:30,teng:35},routes:HeroRoutes={chen:0,li:0,teng:0},locked:HeroRouteLocked={chen:false,li:false,teng:false},tiers:HeroTroopTier={chen:1,li:1,teng:1}):Unit{
 const st=statsFor(u,ctx,routes,locked);const bonus=troopAtkBonus(u.id,g);
 const ratio=u.max>0?Math.min(1,Math.max(0,u.troop/u.max)):1;
 const hp=u.troop<=0?0:Math.max(1,Math.round(st.hp*2*ratio));
 return{...u,name:ctx==="neighbor"&&u.id==="chief"?"馬四":ctx==="fort"&&u.id==="chief"?"羅煞":ctx==="county"&&u.id==="chief"?"趙德海":ctx==="county"&&u.id==="daoA"?"衙役":ctx==="county"&&u.id==="daoB"?"捕快":ctx==="fort"&&u.id==="support"?"趙德海":ctx==="county"&&u.id==="support"?"羅煞":ctx==="city"&&u.id==="jia"?"賈萬金":ctx==="city"&&u.id==="fuwei"?"府衛":ctx==="city"&&u.id==="guard"?"守衛":ctx==="city"&&u.id==="yamen"?"衙役":ctx==="city"&&u.id==="bukua"?"捕快":ctx==="city"&&u.id==="luosha"?"羅煞":ctx==="city"&&u.id==="zhao"?"趙德海":ctx==="wang"&&u.id==="b1"?"盜賊":ctx==="wang"&&u.id==="b2"?"盜賊弓手":u.name,type:formationTroop(u.id,routes,locked,tiers)?.type||(u.id==="chen"?"步兵":u.id==="li"?"弓兵":u.id==="teng"?"槍兵":u.id==="b2"?"弓兵":u.id==="chief"&&ctx==="neighbor"?"騎兵":u.id==="wang"||u.id==="chief"?"步兵":u.type),skillCd:Math.min(3,Math.max(0,Math.floor(Number.isFinite(u.skillCd)?u.skillCd!:0))),thirdCd:Math.min(5,Math.max(0,Math.floor(Number.isFinite(u.thirdCd)?u.thirdCd!:0))),status:Array.isArray(u.status)?u.status.filter(x=>x&&STATUS_INFO[x.kind as StatusKind]&&x.turns>0).slice(0,6):[],troop:hp,max:st.hp*2,atk:st.atk,atkBonus:bonus,def:st.def,spd:st.spd,lead:st.lead,int:st.int,charm:st.charm};
}
// 任意攻擊任意敵人；主將倒下勝利。技能回合CD制：普攻無CD、主動CD3回合、第三招CD5回合，每新回合-1
const skillCdOf=(u:Unit)=>Math.min(3,Math.max(0,Math.floor(u.skillCd||0)));
const thirdCdOf=(u:Unit)=>Math.min(5,Math.max(0,Math.floor(u.thirdCd||0)));
const skillBonus=(u:Unit)=>8+Math.floor((u.int||0)/20);
const dodgeChance=(a:Unit,d:Unit)=>Math.min(15,Math.max(0,(((d.spd||0)-(hasStatus(d,"slow")?15:0))-((a.spd||0)-(hasStatus(a,"slow")?15:0)))/2));
const troopCap=(lead:number)=>lead;
const charmRecruitBonus=(charm:number)=>Math.floor(charm/20);
const militiaCount=(u:Unit)=>u.troop<=0?0:u.troop/u.max>0.5?2:1;
// 兵種五線五階段（2026-12-25確認）：英雄共用、慢慢進化；已編制一階顯示母圖，未開發黑色影子
type TroopCard={name:string;weapon:string;leader:string;cond:string;unlocked:boolean;shadow?:boolean;imgKey:"militiaImg"|"archerImg"|"spearImg"|"cavalryImg"|"xiangyongImg"|"yiyongImg"|"tiebiImg"|"tiexueImg"|"xySpearImg"|"changqiangImg"|"pozhenImg"|"pozhenweiImg"|"xyArcherImg"|"changgongImg"|"shensheImg"|"shengongweiImg";hp:number;atk:number;def:number;spd:number;heal?:number};
type TroopRoute={id:string;label:string;intro:string;cards:TroopCard[]};
const TROOP_ROUTES:TroopRoute[]=[
 {id:"infantry",label:"步兵線",intro:"剋槍兵・被弓兵剋",cards:[
  {name:"農民兵",weapon:"鋤頭、粗布衣",leader:"英雄共用",cond:"已編制",unlocked:true,imgKey:"militiaImg",hp:30,atk:6,def:5,spd:8},
  {name:"鄉勇兵",weapon:"短刀、木盾",leader:"英雄共用",cond:evolveLabel(2),unlocked:true,imgKey:"xiangyongImg",hp:38,atk:8,def:8,spd:8},
  {name:"義勇軍",weapon:"長刀、皮甲",leader:"英雄共用",cond:evolveLabel(3),unlocked:true,imgKey:"yiyongImg",hp:46,atk:11,def:11,spd:9},
  {name:"鐵壁步兵",weapon:"鋼刀、大盾鐵甲",leader:"英雄共用",cond:evolveLabel(4),unlocked:true,imgKey:"tiebiImg",hp:56,atk:14,def:15,spd:8},
  {name:"鐵血衛隊",weapon:"重甲、長刀大盾",leader:"英雄共用",cond:evolveLabel(5),unlocked:true,imgKey:"tiexueImg",hp:68,atk:18,def:20,spd:9}]},
 {id:"spear",label:"槍兵線",intro:"剋騎兵・被步兵剋",cards:[
  {name:"竹槍民兵",weapon:"竹槍、粗布衣",leader:"英雄共用",cond:"已編制",unlocked:true,imgKey:"spearImg",hp:28,atk:8,def:4,spd:9},
  {name:"鄉勇槍兵",weapon:"木柄鐵槍頭、布甲",leader:"英雄共用",cond:evolveLabel(2),unlocked:true,imgKey:"xySpearImg",hp:36,atk:11,def:6,spd:10},
  {name:"長槍兵",weapon:"長槍、皮甲",leader:"英雄共用",cond:evolveLabel(3),unlocked:true,imgKey:"changqiangImg",hp:44,atk:14,def:9,spd:10},
  {name:"破陣槍兵",weapon:"鋼槍、鐵甲",leader:"英雄共用",cond:evolveLabel(4),unlocked:true,imgKey:"pozhenImg",hp:52,atk:18,def:12,spd:11},
  {name:"破陣槍衛",weapon:"重甲、長槍",leader:"英雄共用",cond:evolveLabel(5),unlocked:true,imgKey:"pozhenweiImg",hp:62,atk:23,def:16,spd:12}]},
 {id:"archer",label:"弓兵線",intro:"剋步兵・被騎兵剋",cards:[
  {name:"獵戶弓手",weapon:"獵弓、獸皮衣",leader:"英雄共用",cond:"已編制",unlocked:true,imgKey:"archerImg",hp:24,atk:10,def:3,spd:11},
  {name:"鄉勇弓手",weapon:"木弓、布甲",leader:"英雄共用",cond:evolveLabel(2),unlocked:true,imgKey:"xyArcherImg",hp:30,atk:13,def:5,spd:11},
  {name:"長弓兵",weapon:"長弓、皮甲",leader:"英雄共用",cond:evolveLabel(3),unlocked:true,imgKey:"changgongImg",hp:36,atk:17,def:7,spd:12},
  {name:"神射手",weapon:"強弓、輕鐵甲",leader:"英雄共用",cond:evolveLabel(4),unlocked:true,imgKey:"shensheImg",hp:42,atk:22,def:9,spd:13},
  {name:"神弓衛",weapon:"精鋼強弓、輕重甲",leader:"英雄共用",cond:evolveLabel(5),unlocked:true,imgKey:"shengongweiImg",hp:50,atk:28,def:12,spd:14}]},
 {id:"cavalry",label:"騎兵線",intro:"剋弓兵・被槍兵剋",cards:[
  {name:"鄉勇騎手",weapon:"農馬、短刀、布衣",leader:"英雄共用",cond:"已編制",unlocked:true,imgKey:"cavalryImg",hp:32,atk:9,def:4,spd:14},
  {name:"輕騎兵",weapon:"戰馬、長刀、皮甲",leader:"英雄共用",cond:evolveLabel(2),unlocked:false,imgKey:"cavalryImg",hp:40,atk:13,def:6,spd:16},
  {name:"騎兵",weapon:"長槍、長刀、輕鐵甲",leader:"英雄共用",cond:evolveLabel(3),unlocked:false,imgKey:"cavalryImg",hp:48,atk:17,def:9,spd:17},
  {name:"精銳騎兵",weapon:"鋼槍、鐵甲戰馬",leader:"英雄共用",cond:evolveLabel(4),unlocked:false,imgKey:"cavalryImg",hp:58,atk:22,def:13,spd:18},
  {name:"鐵血鐵騎",weapon:"重甲、騎槍、披甲戰馬",leader:"英雄共用",cond:evolveLabel(5),unlocked:false,imgKey:"cavalryImg",hp:70,atk:28,def:18,spd:19}]},
 {id:"medic",label:"醫療兵線",intro:"回血・不剋兵種・被騎弓剋",cards:[
  {name:"救護民",weapon:"布條、草藥",leader:"英雄共用",cond:"未編制",unlocked:false,imgKey:"archerImg",hp:26,atk:3,def:4,spd:9,heal:6},
  {name:"醫護民兵",weapon:"藥袋",leader:"英雄共用",cond:evolveLabel(2),unlocked:false,imgKey:"archerImg",hp:32,atk:4,def:6,spd:10,heal:10},
  {name:"軍中醫護",weapon:"藥箱",leader:"英雄共用",cond:evolveLabel(3),unlocked:false,imgKey:"archerImg",hp:38,atk:5,def:8,spd:10,heal:15},
  {name:"戰地醫護",weapon:"精藥箱",leader:"英雄共用",cond:evolveLabel(4),unlocked:false,imgKey:"archerImg",hp:45,atk:7,def:11,spd:11,heal:22},
  {name:"仁心醫護衛",weapon:"金針、藥箱",leader:"英雄共用",cond:evolveLabel(5),unlocked:false,imgKey:"archerImg",hp:54,atk:9,def:14,spd:12,heal:30}]},
];
const FORMATION=[
 {id:"chen",hero:"陳翔"},
 {id:"li",hero:"李寒鋒"},
 {id:"teng",hero:"陳騰"},
];
// 出戰編隊六位置（2026-12-27確認拖曳換位置）：前排1-3、後排4-6，null=待招募空位；戰鬥站位照此位置
const DEFAULT_FORMATION:(string|null)[]=["chen","li","teng",null,null,null];
const normalizeFormation=(v:any):(string|null)[]=>{const ids=FORMATION.map(f=>f.id);const out:(string|null)[]=[null,null,null,null,null,null];if(Array.isArray(v))v.slice(0,6).forEach((x,i)=>{if(typeof x==="string"&&ids.includes(x)&&!out.includes(x))out[i]=x});ids.forEach(id=>{if(!out.includes(id)){const e=out.indexOf(null);if(e>=0)out[e]=id}});return out};
const autoTarget=(list:Unit[],atk:Unit)=>{const foes=list.filter(u=>u.side!==atk.side&&u.troop>0);return foes.find(u=>u.leader)||foes[0]};
const pendingAlly=(list:Unit[])=>list.find(u=>u.side==="ally"&&u.troop>0&&!u.acted);


const MapNodeIcon=({icon}:{icon:string})=><svg className="mapNodeSvg" viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
 {icon==="house"&&<><path d="M8 24 24 10l16 14"/><path d="M13 22v16h22V22"/><path d="M20 38V28h8v10"/></>}
 {icon==="waves"&&<><path d="M6 17c5-5 10-5 15 0s10 5 15 0 5-4 6-3"/><path d="M6 27c5-5 10-5 15 0s10 5 15 0 5-4 6-3"/><path d="M6 37c5-5 10-5 15 0s10 5 15 0 5-4 6-3"/></>}
 {icon==="flag"&&<><path d="M14 42V8"/><path d="M14 10h22l-6 7 6 7H14"/><path d="M7 42h28"/></>}
 {icon==="wall"&&<><path d="M8 40V18h7v-6h7v6h4v-6h7v6h7v22"/><path d="M8 40h32"/><path d="M19 40V29a5 5 0 0 1 10 0v11"/></>}
</svg>;
export default function App(){
 const [screen,setScreen]=useState("home");
 const [imgs,setImgs]=useState<GameImgs|null>(null);
 const [loading,setLoading]=useState<"new"|"continue"|null>(null);
 const imgsRef=useRef<GameImgs|null>(null);
 const loadImgs=async(action:"new"|"continue"|null=null):Promise<GameImgs>=>{
  if(imgsRef.current)return imgsRef.current;
  setLoading(action);
  try{const m=await import("./gameImgs");imgsRef.current=m;setImgs(m);return m}
  finally{setLoading(null)}
 };
 const heroImg=imgs?.heroImg||"",liImg=imgs?.liImg||"",wangFullImg=imgs?.wangFullImg||"",wangBattleImg=imgs?.wangBattleImg||"",maBattleImg=imgs?.maBattleImg||"",luoshaBattleImg=imgs?.luoshaBattleImg||"",zhaodehaiBattleImg=imgs?.zhaodehaiBattleImg||"",
  bgInImg=imgs?.bgInImg||"",battleBgImg=imgs?.battleBgImg||"",storyBgImg=imgs?.storyBgImg||imgs?.battleBgImg||"",qingheBgImg=imgs?.qingheBgImg||imgs?.storyBgImg||"",fortBgImg=imgs?.fortBgImg||imgs?.storyBgImg||"",countyBgImg=imgs?.countyBgImg||imgs?.storyBgImg||"",mapBgImg=imgs?.mapBgImg||homeBgImg,tengImg=imgs?.chentengImg||"";
 const [phase,setPhase]=useState<Phase>("explore");
 const [worldBright,setWorldBright]=useState(false);const [worldFast,setWorldFast]=useState(false);const worldTimersRef=useRef<number[]>([]);
 const [identity,setIdentity]=useState("村民");const [chapter,setChapter]=useState(CURRENT_CHAPTER);
 const [grain,setGrain]=useState(120);const [gold,setGold]=useState(80);
 const [owned,setOwned]=useState<string[]>(["yuanshan"]);
 const [generals,setGenerals]=useState({chen:50,li:30,teng:35});
 const [heroRoutes,setHeroRoutes]=useState<HeroRoutes>({chen:0,li:0,teng:0});
 const [heroRouteLocked,setHeroRouteLocked]=useState<HeroRouteLocked>({chen:false,li:false,teng:false});
 const [heroTroopTier,setHeroTroopTier]=useState<HeroTroopTier>({chen:1,li:1,teng:1});
 const [heroTroopUnlocked,setHeroTroopUnlocked]=useState<HeroTroopTier>({chen:1,li:1,teng:1});
 const [pendingRoute,setPendingRoute]=useState<{id:string;index:number}|null>(null);
 const [pos,setPos]=useState({x:44,y:60});
 const [talk,setTalk]=useState(0);const [talkKind,setTalkKind]=useState("intro");
 const [defeatedWang,setDefeatedWang]=useState(false);
 const [units,setUnits]=useState<Unit[]>([]);
 const [battleCtx,setBattleCtx]=useState<BattleCtx>("wang");
 const [fortStage,setFortStage]=useState(1);const [cityStage,setCityStage]=useState(1);
 const [turn,setTurn]=useState(1);const [day,setDay]=useState(1);const [taxUsed,setTaxUsed]=useState(false);
 const [selected,setSelected]=useState<string|null>(null);
 const [targetId,setTargetId]=useState<string|null>(null);
 const [pendingSkill,setPendingSkill]=useState(false);
 const [anim,setAnim]=useState<{id:string;target:string;dmg:number;crit?:boolean}|null>(null);
 const [guard,setGuard]=useState(false);
 const crisis=false;const crisisDone=true;const setCrisis=(_:boolean)=>{};const setCrisisDone=(_:boolean)=>{};
 const [attrUnitId,setAttrUnitId]=useState<string|null>(null);
 const [troopView,setTroopView]=useState<null|"tutorial"|"formation"|"codex"|"heroCodex">(null);
 const [heroSel,setHeroSel]=useState("chen");
 const [troopFrom,setTroopFrom]=useState<"tutorial"|"map">("tutorial");
 const [codexRoute,setCodexRoute]=useState("infantry");
 const [codexSel,setCodexSel]=useState(0);
 const [codexUnlock,setCodexUnlock]=useState<{route:string;tier:number}|null>(null);
 const [formationTab,setFormationTab]=useState<"deploy"|"troop">("deploy");
 const [formationOrder,setFormationOrder]=useState<(string|null)[]>(DEFAULT_FORMATION);
 const [dragInfo,setDragInfo]=useState<{id:string;from:number;dx:number;dy:number;over:number|null}|null>(null);
 const deployDragRef=useRef<{id:string;from:number;x:number;y:number;moved:boolean}|null>(null);
 const deploySuppressRef=useRef(0);
 const [mapSel,setMapSel]=useState<string|null>(null);
 const [busy,setBusy]=useState(false);
 const [defeatLine,setDefeatLine]=useState(DEFEAT_LINES[0]);
 const [msg,setMsg]=useState("旱災三年，糧倉是全村活命糧。點地面移動，前往村口。");
 const [slots,setSlots]=useState<Slot[]>(readSlots);
 const [saveMenu,setSaveMenu]=useState(false);
 const [settingsOpen,setSettingsOpen]=useState(false);
 const [audioCfg,setAudioCfg]=useState<{musicOn:boolean;sfxOn:boolean;volume:number}>(()=>{try{const v=JSON.parse(localStorage.getItem(SETTINGS_KEY)||"{}");const legacy=v.sound!==false;return{musicOn:v.music!==undefined?v.music!==false:legacy,sfxOn:v.sfx!==undefined?v.sfx!==false:legacy,volume:Number.isFinite(v.volume)?Math.min(1,Math.max(0,v.volume)):0.8}}catch{return{musicOn:true,sfxOn:true,volume:0.8}}});
 const [saveNotice,setSaveNotice]=useState("");
 const importTargetRef=useRef(0);const importInputRef=useRef<HTMLInputElement>(null);
 const [confirmBox,setConfirmBox]=useState<{title:string;text:string;action:()=>void}|null>(null);
 const [view,setView]=useState({scale:1,x:0,y:0});
 const boardRef=useRef<HTMLDivElement>(null);const dragRef=useRef<any>(null);
 const pinchRef=useRef<any>(null);const suppressRef=useRef(false);
 const unitsRef=useRef<Unit[]>([]);unitsRef.current=units;
 const preBattle=useRef({chen:50,li:30,teng:35});
 // 手動存檔槽不自動存檔；RESUME_KEY只記住目前畫面供重新整理還原（2026-12-27）
 useEffect(()=>{if(screen!=="game"||phase!=="world")return;setWorldBright(false);setWorldFast(false);const goTalk=()=>{setPhase("talk");setMsg("劇情：王三夜襲員山村，守住糧倉！點畫面繼續對話。")};worldTimersRef.current=[window.setTimeout(()=>setWorldBright(true),WORLD_MS),window.setTimeout(goTalk,WORLD_MS+3200)];return()=>{worldTimersRef.current.forEach(clearTimeout);worldTimersRef.current=[]}},[screen,phase]);
 const skipWorld=()=>{worldTimersRef.current.forEach(clearTimeout);setWorldFast(true);setWorldBright(true);worldTimersRef.current=[window.setTimeout(()=>{setPhase("talk");setMsg("劇情：王三夜襲員山村，守住糧倉！點畫面繼續對話。")},1100)]};
 const updateAudio=(patch:Partial<{musicOn:boolean;sfxOn:boolean;volume:number}>)=>{unlockAudio();setAudioCfg(prev=>{const next={...prev,...patch};try{localStorage.setItem(SETTINGS_KEY,JSON.stringify({music:next.musicOn,sfx:next.sfxOn,volume:next.volume}))}catch{}return next})};
 useEffect(()=>{setAudioConfig(audioCfg)},[audioCfg]);
 useEffect(()=>{setMusicMode(screen==="home"?"home":phase==="srpg"||phase==="lost"?"battle":phase==="map"?"map":"story")},[screen,phase]);
 useEffect(()=>{const unlock=()=>unlockAudio();const click=(e:Event)=>{unlockAudio();if((e.target as HTMLElement)?.closest?.("button"))playSfx("click")};window.addEventListener("pointerdown",unlock);window.addEventListener("keydown",unlock);window.addEventListener("click",click);return()=>{window.removeEventListener("pointerdown",unlock);window.removeEventListener("keydown",unlock);window.removeEventListener("click",click)}},[]);

 const clampView=(v:any)=>{const el=boardRef.current;const w=el?el.clientWidth:0,h=el?el.clientHeight:0;const scale=Math.min(3,Math.max(1,v.scale));const mx=w*(scale-1)/2,my=h*(scale-1)/2;return{scale,x:Math.min(mx,Math.max(-mx,v.x)),y:Math.min(my,Math.max(-my,v.y))}};
 const onWheel=(e:any)=>{const el=boardRef.current;if(!el)return;const r=el.getBoundingClientRect();const cx=e.clientX-r.left-r.width/2,cy=e.clientY-r.top-r.height/2;setView(v=>{const ns=Math.min(3,Math.max(1,v.scale*(e.deltaY<0?1.12:0.89)));const k=ns/v.scale;return clampView({scale:ns,x:cx-(cx-v.x)*k,y:cy-(cy-v.y)*k})})};
 const onPointerDown=(e:any)=>{if(e.pointerType==="touch"){const pts=pinchRef.current?.pts||{};pts[e.pointerId]={x:e.clientX,y:e.clientY};pinchRef.current={pts};if(Object.keys(pts).length===2){const a:any=Object.values(pts);pinchRef.current.dist=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);pinchRef.current.view=view;suppressRef.current=true}return}dragRef.current={x:e.clientX,y:e.clientY,vx:view.x,vy:view.y}};
 const onPointerMove=(e:any)=>{if(e.pointerType==="touch"&&pinchRef.current?.pts?.[e.pointerId]){pinchRef.current.pts[e.pointerId]={x:e.clientX,y:e.clientY};const a:any=Object.values(pinchRef.current.pts);if(a.length===2&&pinchRef.current.dist){const d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);setView(clampView({...pinchRef.current.view,scale:pinchRef.current.view.scale*d/pinchRef.current.dist}))}return}const d=dragRef.current;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.abs(dx)+Math.abs(dy)>6){suppressRef.current=true;setView(v=>clampView({...v,x:d.vx+dx,y:d.vy+dy}))}};
 const onPointerUp=(e:any)=>{if(pinchRef.current?.pts)delete pinchRef.current.pts[e.pointerId];dragRef.current=null;setTimeout(()=>suppressRef.current=false,80)};
 const fullscreen=()=>{const el=document.documentElement as any;if(document.fullscreenElement)document.exitFullscreen();else if(el.requestFullscreen)el.requestFullscreen()};

 const enemyPos={x:66,y:76};
 const moveTo=(e:any)=>{
  if(suppressRef.current||phase!=="explore"||busy)return;
  const el=boardRef.current;if(!el)return;const r=el.getBoundingClientRect();
  const px=((e.clientX-r.left-r.width/2-view.x)/view.scale+r.width/2)/r.width*100;
  const py=((e.clientY-r.top-r.height/2-view.y)/view.scale+r.height/2)/r.height*100;
  let tx=Math.min(94,Math.max(6,px)),ty=Math.min(90,Math.max(20,py));
  if(!defeatedWang&&Math.hypot(tx-enemyPos.x,ty-enemyPos.y)<9){tx=enemyPos.x-9;ty=enemyPos.y}
  setPos({x:tx,y:ty});setMsg("陳翔前往目的地…");
  if(!defeatedWang&&Math.hypot(tx-enemyPos.x,ty-enemyPos.y)<15){setBusy(true);setTimeout(()=>{setBusy(false);setTalkKind("intro");setTalk(0);setPhase("talk");setMsg("王三帶盜賊攔在村口！")},800)}
 };

 function makeUnits(ctx:BattleCtx,g=generals,stage=fortStage):Unit[]{
  const mk=(id:string,name:string,side:"ally"|"enemy",type:UnitType,x:number,y:number,img:string|undefined,leader=false):Unit=>{
   const st=statsFor({id},ctx,heroRoutes,heroRouteLocked);const bonus=side==="ally"?troopAtkBonus(id,g):0;
   return{id,name,side,type,troop:st.hp*2,max:st.hp*2,x,y,move:3,minRange:type==="弓兵"?2:1,maxRange:type==="弓兵"?3:1,atk:st.atk,atkBonus:bonus,def:st.def,spd:st.spd,lead:st.lead,int:st.int,charm:st.charm,img,acted:false,moved:false,buff:0,leader,skillCd:0,thirdCd:0};
  };
  const allyDef:Record<string,()=>Unit>={chen:()=>mk("chen","陳翔","ally",formationTroop("chen",heroRoutes,heroRouteLocked,heroTroopTier,{grain,gold,chapter,unlocked:heroTroopUnlocked})?.type||"步兵",1,2,imgs?.heroBattleImg||heroImg,true),li:()=>mk("li","李寒鋒","ally",formationTroop("li",heroRoutes,heroRouteLocked,heroTroopTier,{grain,gold,chapter,unlocked:heroTroopUnlocked})?.type||"弓兵",0,1,liImg),teng:()=>mk("teng","陳騰","ally",formationTroop("teng",heroRoutes,heroRouteLocked,heroTroopTier,{grain,gold,chapter,unlocked:heroTroopUnlocked})?.type||"槍兵",1,4,tengImg)};
  const ally:Unit[]=formationOrder.flatMap((id,idx)=>id&&allyDef[id]?[{...allyDef[id](),row:idx}]:[]);
  const foes:Record<BattleCtx,Unit[]> ={
   wang:[mk("wang","王三","enemy","步兵",7,2,wangBattleImg,true)],
   neighbor:[mk("daoA","黑風寨盜賊甲","enemy","步兵",7,0,imgs?.banditImg),mk("chief","馬四","enemy","騎兵",7,2,maBattleImg,true),mk("daoB","黑風寨盜賊乙","enemy","步兵",7,4,imgs?.banditImg)],
   fort:stage===1?[mk("daoA","黑風寨盜賊甲","enemy","步兵",7,0,imgs?.banditImg,true),mk("daoB","黑風寨盜賊乙","enemy","步兵",7,4,imgs?.banditImg)]:stage===2?[mk("wang","王三","enemy","步兵",7,0,wangBattleImg,true),mk("ma","馬四","enemy","騎兵",7,2,maBattleImg),mk("daoA","黑風寨手下","enemy","步兵",7,4,imgs?.banditImg)]:[mk("daoA","黑風寨盜賊甲","enemy","步兵",7,0,imgs?.banditImg),mk("chief","羅煞","enemy","步兵",7,2,luoshaBattleImg||undefined,true),...(owned.includes("county")?[mk("support","趙德海","enemy","步兵",7,3,zhaodehaiBattleImg||undefined)]:[]),mk("daoB","黑風寨盜賊乙","enemy","步兵",7,4,imgs?.banditImg)],
   city:stage===1?[mk("yamen","衙役","enemy","步兵",7,0,imgs?.yamenBattleImg),mk("fuwei","府衛","enemy","步兵",7,2,imgs?.countyGuardImg,true),mk("bukua","捕快","enemy","步兵",7,4,imgs?.bukuaBattleImg)]:stage===2?[mk("guard","守衛","enemy","步兵",7,0,imgs?.countyGuardImg),mk("luosha","羅煞","enemy","步兵",7,2,luoshaBattleImg||undefined,true),mk("zhao","趙德海","enemy","步兵",7,4,zhaodehaiBattleImg||undefined)]:[mk("luosha","羅煞","enemy","步兵",7,0,luoshaBattleImg||undefined),mk("jia","賈萬金","enemy","步兵",7,2,imgs?.jiaBattleImg,true),mk("zhao","趙德海","enemy","步兵",7,4,zhaodehaiBattleImg||undefined)],
   county:[mk("daoA","衙役","enemy","步兵",7,0,imgs?.yamenBattleImg),mk("chief","趙德海","enemy","步兵",7,2,zhaodehaiBattleImg||undefined,true),...(owned.includes("fort")?[mk("support","羅煞","enemy","步兵",7,3,luoshaBattleImg||undefined)]:[]),mk("daoB","捕快","enemy","步兵",7,4,imgs?.bukuaBattleImg)],
  };
  return [...ally,...foes[ctx]];
 }
 const startBattle=(ctx:BattleCtx,g=generals,stage=1)=>{
  if(ctx==="fort")setFortStage(stage);if(ctx==="city")setCityStage(stage);
  const made=makeUnits(ctx,g,stage);
  preBattle.current={...g};setBattleCtx(ctx);setUnits(made);setTurn(1);setSelected("chen");setTargetId(made.find(u=>u.side==="enemy"&&u.leader)?.id||null);setPendingSkill(false);setTroopView(null);setGuard(false);setCrisis(false);setCrisisDone(false);setAnim(null);setAttrUnitId(null);setBusy(false);setPhase("srpg");
  setMsg(ctx==="wang"?"第1回合，我方行動中。守糧倉戰開始！陳翔：農民兵，跟我守村！選武將技能，擊敗王三！":ctx==="neighbor"?"第1回合，我方行動中。青河村石橋戰：擊敗黑風寨小頭目馬四與兩個盜賊，守住石橋和稻田！":ctx==="fort"?(stage===1?"第1回合，我方行動中。第一戰夜襲糧倉：擊敗盜賊甲乙，守住員山村糧倉！":stage===2?"第1回合，我方行動中。第二戰山道攻寨：擊敗王三、馬四與黑風寨手下！":owned.includes("county")?"第1回合，我方行動中。第三戰寨門決戰：趙德海逃來支援，擊敗羅煞、趙德海與盜賊甲乙四敵，搜出縣令帳冊！":"第1回合，我方行動中。第三戰寨門決戰：擊敗寨主羅煞與盜賊甲乙，搜出縣令帳冊！"):ctx==="city"?(stage===1?"第1回合，我方行動中。山河城第一戰員山村外：府衛圍村，擊敗府衛、衙役、捕快！":stage===2?"第1回合，我方行動中。山河城第二戰城門：擊敗守衛、羅煞、趙德海！":"第1回合，我方行動中。山河城第三戰太守府：擊敗太守賈萬金、羅煞、趙德海！"):(owned.includes("fort")?"第1回合，我方行動中。縣衙決戰：羅煞逃來支援，擊敗趙德海、羅煞與衙役捕快四敵，開倉放糧！":"第1回合，我方行動中。縣衙決戰：擊敗縣令趙德海與衙役捕快，開倉放糧！"));
 };
 const finishTalk=()=>{
  if(talkKind==="intro"){setTroopFrom("tutorial");setHeroSel("chen");setPendingRoute(null);setTroopView("heroCodex");setMsg("員山村眾人集結：教學依序看角色圖鑑、兵種圖鑑、戰前準備佈陣。雙路線不用現在決定。")}
  else if(talkKind==="qinghe"){startBattle("neighbor")}
  else if(talkKind==="qingheVictory"){setPhase("map");setMsg("青河村成為受保護領地，陳翔正式成為員山村村長。黑風寨與山河縣分開兩條路線，可自由選擇。")}
  else if(talkKind==="fort"){startBattle("fort",generals,1)}
  else if(talkKind==="fort2"){startBattle("fort",generals,2)}
  else if(talkKind==="fort3"){startBattle("fort",generals,3)}
  else if(talkKind==="county"){startBattle("county")}
  else if(talkKind==="city"){startBattle("city",generals,1)}
  else if(talkKind==="city2"){startBattle("city",generals,2)}
  else if(talkKind==="city3"){startBattle("city",generals,3)}
  else if(talkKind==="cityVictory"){setPhase("map");setMsg("山河城暫管，第一章節完成。陳翔仍是員山村村長，朝廷討伐將至。")}
  else if(talkKind==="fortVictory"){setPhase("map");setMsg(owned.includes("county")?"黑風寨與山河縣都已平定，羅煞趙德海逃往府城，山河城路線出現。":"黑風寨佔領，密信帳冊到手。羅煞逃往山河縣投靠縣令，殺機已起。")}
  else if(talkKind==="countyVictory"){setPhase("map");setMsg(owned.includes("fort")?"山河縣開倉放糧，陳翔身份不變。黑風寨與山河縣都已平定，山河城路線出現。":"山河縣開倉放糧，陳翔身份不變，仍是員山村村長。趙德海逃進黑風寨，官匪聯手。")}
  else{setPhase("map");setMsg("天下地圖開啟：招募民兵、徵收糧稅，防縣令報復！")}
 };
 const advanceTalk=()=>{
  if(!imgs)return;const lines=talkLinesFor(talkKind,imgs,owned);
  if(talk+1<lines.length){setTalk(talk+1);return}
  finishTalk();
 };

 const sel=units.find(u=>u.id===selected&&u.side==="ally"&&u.troop>0&&!u.acted);
 const panelAlly=units.find(u=>u.id===selected&&u.side==="ally")||units.find(u=>u.side==="ally");
 const panelEnemy=units.find(u=>u.id===targetId&&u.side==="enemy")||units.find(u=>u.side==="enemy"&&u.leader)||units.find(u=>u.side==="enemy");
 const talkPortrait=(u:Unit)=>!imgs?u.img:u.id==="chen"?imgs.heroTalkInkImg:u.id==="li"?imgs.lihanfengTalkImg:u.id==="teng"?imgs.chentengTalkImg:u.name==="馬四"?imgs.maTalkImg:u.name==="王三"?imgs.wangTalkImg:u.name==="羅煞"?imgs.luoshaTalkImg:u.name==="趙德海"?imgs.zhaodehaiTalkImg:u.name==="衙役"?imgs.yamenTalkImg:u.name==="捕快"?imgs.bukuaBattleImg:u.name==="賈萬金"?imgs.jiaTalkImg:u.name==="府衛"||u.name==="守衛"?undefined:battleCtx==="fort"&&u.id==="chief"?undefined:(u.id==="daoA"||u.id==="daoB")?imgs.banditImg:u.side==="enemy"?imgs.wangTalkImg:u.img;
 const moveCells=new Set<string>(),attackIds=new Set<string>();
 if(sel&&phase==="srpg"&&!sel.acted&&!busy){
  if(!sel.moved)for(let x=0;x<COLS;x++)for(let y=0;y<ROWS;y++){
   if(dist(sel,{x,y})<=sel.move&&!units.some(u=>u.troop>0&&u.x===x&&u.y===y))moveCells.add(x+","+y);
  }
  units.filter(u=>u.side==="enemy"&&u.troop>0).forEach(u=>{const d=dist(sel,u);const mx=pendingSkill&&sel.id==="li"?4:sel.maxRange;if(d>=sel.minRange&&d<=mx)attackIds.add(u.id)});
 }

 function applyDamage(list:Unit[],atkId:string,defId:string,bonus:number,skill=false,cdKind:"none"|"skill"|"third"="none",noDodge=false,mark=0,skillName=""){
  const a=list.find(u=>u.id===atkId)!,d=list.find(u=>u.id===defId)!;
  const c=counterMul(a.type,d.type);
  const passiveMul=(a.name==="馬四"||a.name==="羅煞"||a.id==="daoA"||a.id==="daoB")&&(d.type==="弓兵"||d.type==="醫療兵")?1.2:1;
  let passiveBonus=0,passiveLabel="";
  if(a.id==="chen"&&heroRouteLocked.chen&&heroRoutes.chen===0&&a.troop<a.max/2){passiveBonus+=5;passiveLabel+="，天下興亡攻擊+5"}
  if(a.id==="teng"&&!heroRouteLocked.teng&&a.troop<a.max/2){passiveBonus+=3;passiveLabel+="，越戰越勇+3"}
  if(a.id==="teng"&&heroRouteLocked.teng&&heroRoutes.teng===0){passiveBonus+=5;passiveLabel+="，虎威攻擊+5"}
  if(a.id==="teng"&&heroRouteLocked.teng&&heroRoutes.teng===1&&a.troop<a.max/2){passiveBonus+=8;passiveLabel+="，狂戰攻擊+8"}
  if(a.id==="li"&&!heroRouteLocked.li){passiveBonus+=3;passiveLabel+="，百步穿楊+3"}
  if(a.id==="li"&&heroRouteLocked.li&&heroRoutes.li===0){passiveBonus+=5;passiveLabel+="，神射攻擊+5"}
  if(a.name==="羅煞"){passiveBonus+=5;passiveLabel+="，寨主威壓攻擊+5"}
  const aType=statsFor(a,battleCtx,heroRoutes,heroRouteLocked).heroType,dType=statsFor(d,battleCtx,heroRoutes,heroRouteLocked).heroType;
  const typeOf=(u:Unit)=>statsFor(u,battleCtx,heroRoutes,heroRouteLocked).heroType;
  const mainAura=list.some(u=>u.side===a.side&&u.troop>0&&typeOf(u)==="主將型")?3:0;
  const strategistBonus=aType==="軍師型"&&skill?6:0;
  if(mainAura)passiveLabel+="，主將全隊攻擊+3";
  if(aType==="猛將型")passiveLabel+="，猛將傷害+15%";
  if(strategistBonus)passiveLabel+="，軍師看破弱點+6、敵攻-3";
  if(aType==="輕騎型")passiveLabel+="，輕騎快攻+10%";
  const dodgeBase=dodgeChance(a,d)+(d.id==="li"&&heroRouteLocked.li&&heroRoutes.li===1?10:0)+(d.name==="王三"&&d.troop<d.max/2?10:0)+(d.id==="chen"&&heroRouteLocked.chen&&heroRoutes.chen===1?10:0)+(dType==="輕騎型"?10:0);
  const dodged=!noDodge&&Math.random()*100<Math.min(35,dodgeBase);
  const defBonus=(d.id==="chen"&&d.troop<d.max/2?(!heroRouteLocked.chen?3:heroRoutes.chen===0?5:0):0)+(d.name==="趙德海"||d.name==="賈萬金"?5:0);if(defBonus)passiveLabel+=d.name==="趙德海"?"，縣令威嚴防禦+5":d.name==="賈萬金"?"，太守威嚴防禦+5":heroRouteLocked.chen?"，天下興亡防禦+5":"，村民守護防禦+3";
  const typeMul=(aType==="猛將型"?1.15:1)*(aType==="輕騎型"?1.1:1);
  const fearPen=hasStatus(a,"fear")?5:0;if(fearPen)passiveLabel+="，恐懼攻擊-5";const breakPen=hasStatus(d,"break")?5:0;if(breakPen)passiveLabel+="，破甲防禦-5";const shieldBonus=hasStatus(d,"shield")?3:0;if(shieldBonus)passiveLabel+="，護盾防禦+3";
  const intBonus=skill?Math.floor((a.int||0)/20):0;if(intBonus)passiveLabel+=`，智力技能+${intBonus}`;
  let dmg=dodged?0:Math.max(1,Math.round((a.atk/4+(a.atkBonus||0)-fearPen+bonus+intBonus+passiveBonus+mainAura+strategistBonus+a.buff-((d.def||0)/10+defBonus+shieldBonus-breakPen))*c.mul*passiveMul*typeMul));
  if(dmg>0&&dType==="守將型"){dmg=Math.max(1,Math.ceil(dmg*0.75));passiveLabel+="，守將減傷-25%"}
  else if(dmg>0&&list.some(u=>u.side===d.side&&u.id!==d.id&&u.troop>0&&typeOf(u)==="守將型")){dmg=Math.max(1,Math.ceil(dmg*0.9));passiveLabel+="，守將護隊減傷-10%"}
  const nextMark=(mark||0)-(strategistBonus?3:0);
  const spec=skill?SKILL_STATUS[skillName]:undefined;const applied=!!spec&&!dodged&&Math.random()*100<spec.chance;
  const statusLabel=applied?`，${spec!.self?a.name:d.name}${STATUS_INFO[spec!.kind].icon}${STATUS_INFO[spec!.kind].name}`:"";
  let next=list.map(u=>u.id===defId?{...u,troop:Math.max(0,u.troop-dmg),buff:nextMark?nextMark:u.buff}:u.id===atkId?{...u,buff:0,status:(u.status||[]).filter(x=>x.kind!=="inspire"),skillCd:cdKind==="skill"?3:skillCdOf(u),thirdCd:cdKind==="third"?5:thirdCdOf(u)}:u);
  if(applied&&spec){const tid=spec.self?atkId:defId;next=next.map(u=>u.id===tid&&u.troop>0?spec.kind==="inspire"?{...addStatus(u,"inspire",spec.turns),buff:5}:addStatus(u,spec.kind,spec.turns):u)}
  return{next,dmg,label:c.label+(passiveMul>1?"，欺軟怕硬+20%":"")+passiveLabel+statusLabel,aName:a.name,dName:d.name,dodged,appliedKind:applied?spec!.kind:undefined};
 }
 async function finishBattle(next:Unit[],ctx:BattleCtx){
  playSfx("victory");setAttrUnitId(null);setTaxUsed(false);
  if(ctx==="wang"){
   setDefeatedWang(true);setIdentity("村民・暫代守村");setGenerals({...preBattle.current});setTalkKind("victory");setTalk(0);setPhase("story");
   setMsg("勝利！王三供出縣令，老村長受傷，村民推舉陳翔暫代守村。");
  }else if(ctx==="city"&&cityStage<3){
   setTalkKind(cityStage===1?"city2":"city3");setTalk(0);setPhase("story");
   setMsg(cityStage===1?"第一戰勝利！府衛退去，陳翔帶帳冊進山河城對質。":"第二戰勝利！攻破城門，眾人進太守府。");
  }else if(ctx==="fort"&&fortStage<3){
   setTalkKind(fortStage===1?"fort2":"fort3");setTalk(0);setPhase("story");
   setMsg(fortStage===1?"第一戰勝利！夜襲失敗，陳翔決定主動攻黑風寨。":"第二戰勝利！擊退王三馬四，眾人攻到寨門。");
  }else{
   const nodeId=ctx;
   setOwned(o=>o.includes(nodeId)?o:[...o,nodeId]);
   setGrain(v=>v+(ctx==="city"?80:ctx==="county"?40:60));setGold(v=>v+(ctx==="city"?100:ctx==="fort"?80:ctx==="county"?60:40));
   const g={...preBattle.current};const join=15+charmRecruitBonus(routeStats("chen",heroRoutes,heroRouteLocked).charm);const before=g.chen;g.chen=Math.min(troopCap(routeStats("chen",heroRoutes,heroRouteLocked).lead),g.chen+join);setGenerals(g);
   if(ctx==="neighbor"){
    setIdentity("員山村村長");setTalkKind("qingheVictory");setTalk(0);setPhase("story");
    setMsg(`勝利！馬四撤退，青河村成為受保護領地：糧食+60、金錢+40，災民投靠民兵+${g.chen-before}。`);
   }else if(ctx==="fort"){
    setTalkKind("fortVictory");setTalk(0);setPhase("story");
    setMsg(owned.includes("county")?`勝利！羅煞趙德海雙雙敗逃府城，搜出密信帳冊：糧食+60、金錢+80，災民投靠民兵+${g.chen-before}。`:`勝利！羅煞敗逃山河縣，搜出密信帳冊：糧食+60、金錢+80，災民投靠民兵+${g.chen-before}。`);
   }else if(ctx==="city"){
    setTalkKind("cityVictory");setTalk(0);setPhase("story");
    setMsg(`勝利！太守賈萬金敗逃，暫管山河城：糧食+80、金錢+100，災民投靠民兵+${g.chen-before}。陳翔仍是員山村村長。`);
   }else{
    setTalkKind("countyVictory");setTalk(0);setPhase("story");
    setMsg(owned.includes("fort")?`勝利！趙德海羅煞雙雙敗逃府城，開倉放糧：糧食+40、金錢+60，災民投靠民兵+${g.chen-before}。身份不變，仍是員山村村長。`:`勝利！趙德海敗逃黑風寨，開倉放糧：糧食+40、金錢+60，災民投靠民兵+${g.chen-before}。身份不變，仍是員山村村長。`);
   }
  }
  setSelected(null);setPendingSkill(false);setBusy(false);
 }
 const loseBattle=(extra="")=>{const line=DEFEAT_LINES[Math.floor(Math.random()*DEFEAT_LINES.length)];setDefeatLine(line);playSfx("defeat");setPhase("lost");setAttrUnitId(null);setMsg(`敗北：${line}${extra}`);setBusy(false)};
 // 我方回合任意順序：3武將各行動一次，全員行動完才敵方依序反擊（不分速度先後）
 async function advanceBattle(next:Unit[],ctx:BattleCtx=battleCtx,turnNo:number=turn,guardActive:boolean=guard,crisisAlready:boolean=crisisDone){
  const foesLeft=next.filter(u=>u.side==="enemy"&&u.troop>0);
  if(next.some(u=>u.side==="enemy")&&foesLeft.length===0){setBusy(true);setTimeout(()=>finishBattle(next,ctx),700);return}
  if(!next.some(u=>u.side==="ally"&&u.troop>0)){loseBattle();return}
  const stunnedAlly=next.find(u=>u.side==="ally"&&u.troop>0&&!u.acted&&hasStatus(u,"stun"));
  if(stunnedAlly){const skipped=next.map(u=>u.id===stunnedAlly.id?{...tickStatus(u),acted:true}:u);setUnits(skipped);setMsg(`${stunnedAlly.name}💫眩暈，跳過行動。`);setBusy(true);await sleep(700);await advanceBattle(skipped,ctx,turnNo,guardActive,crisisAlready);return}
  const pending=pendingAlly(next);
  if(pending){setSelected(pending.id);setTargetId(t=>next.find(u=>u.id===t&&u.side==="enemy"&&u.troop>0)?t:(next.find(u=>u.side==="enemy"&&u.leader&&u.troop>0)?.id||next.find(u=>u.side==="enemy"&&u.troop>0)?.id||null));setBusy(false);return}
  // 敵方回合
  setBusy(true);
  let cur=next;
  for(const foe of next.filter(u=>u.side==="enemy"&&u.troop>0&&!u.acted)){
   const actor=cur.find(u=>u.id===foe.id);
   if(!actor||actor.troop<=0)continue;
   if(!cur.some(u=>u.side==="ally"&&u.troop>0))break;
   await sleep(500);
   if(hasStatus(actor,"burn")){cur=cur.map(u=>u.id===actor.id?{...u,troop:Math.max(0,u.troop-6)}:u);setUnits(cur);setMsg(`${actor.name}🔥燃燒，扣血6。`);await sleep(600);if(cur.find(u=>u.id===actor.id)!.troop<=0){cur=cur.map(u=>u.id===actor.id?{...tickStatus(u),acted:true}:u);continue}}
   if(hasStatus(actor,"stun")){cur=cur.map(u=>u.id===actor.id?{...tickStatus(u),acted:true}:u);setUnits(cur);setMsg(`${actor.name}💫眩暈，跳過行動。`);await sleep(700);continue}
   const targets=cur.filter(u=>u.side==="ally"&&u.troop>0);
   if(!targets.length)break;
   const target=targets[Math.floor(Math.random()*targets.length)];
   const foeThird=!hasStatus(actor,"paralyze")&&!hasStatus(actor,"seal")&&thirdCdOf(actor)===0&&(actor.troop<actor.max*0.6||turnNo>=3)&&["王三","馬四","羅煞","趙德海","賈萬金"].includes(actor.name);
   const foeActive=!foeThird&&!hasStatus(actor,"paralyze")&&skillCdOf(actor)===0;
   const foeSkill=foeThird||foeActive;
   const foeBonus=foeThird?(actor.name==="王三"?18:actor.name==="馬四"?22:actor.name==="羅煞"?25:actor.name==="賈萬金"?25:22):foeActive?(actor.name==="馬四"||actor.name==="羅煞"?12:actor.name==="趙德海"?10:actor.name==="賈萬金"?12:8):0;
   const foeSkillName=foeThird?(actor.name==="王三"?"火燒連營":actor.name==="馬四"?"黑風騎襲":actor.name==="羅煞"?"黑風滅門":actor.name==="賈萬金"?"斬首令":"滅口令"):actor.name==="王三"?"放火燒村":actor.name==="馬四"?"黑風突襲":actor.name==="羅煞"?"黑風斬":actor.name==="趙德海"?"官威壓人":actor.name==="賈萬金"?"太守威壓":ctx==="county"||ctx==="city"?(actor.id==="daoA"?"圍捕":"鎖拿"):"搶糧突襲";
   let r=applyDamage(cur,actor.id,target.id,foeBonus,foeSkill,foeThird?"third":foeActive?"skill":"none",false,0,foeSkillName);
   cur=r.next;
   if(guardActive){
    const half=Math.ceil(r.dmg/2);
    cur=cur.map(u=>u.id===target.id?{...u,troop:Math.max(0,u.troop-half)}:u);
    r={...r,dmg:half};
   }
   cur=cur.map(u=>u.id===actor.id?{...tickStatus(u,r.appliedKind),acted:true}:u);
   playSfx(foeSkill?"skill":actor.type==="弓兵"?"arrow":"slash");setTimeout(()=>playSfx("hit"),180);
   setAnim({id:actor.id,target:target.id,dmg:r.dmg});setUnits(cur);
   setMsg(r.dodged?`${r.dName}速度閃避，避開${r.aName}的${foeSkill?foeSkillName:"反擊"}！`:foeSkill?`${foeSkillName}！${r.aName}${statsFor(actor,ctx).normal}${r.dName}，造成${r.dmg}傷害（技能+${foeBonus}，${r.label}）${guardActive?"（結陣減傷）":""}`:`${r.aName}反擊${r.dName}，造成${r.dmg}傷害（${r.label}）${guardActive?"（結陣減傷）":""}`);
   await sleep(800);setAnim(null);
  }
  if(!cur.some(u=>u.side==="ally"&&u.troop>0)){loseBattle();return}
  let medicNote="";
  const healed=cur.map(u=>({...u}));
  for(const medic of healed.filter(u=>u.troop>0&&statsFor(u,ctx,heroRoutes,heroRouteLocked).heroType==="醫者型")){
   const allies=healed.filter(u=>u.side===medic.side&&u.troop>0&&u.troop<u.max).sort((x,y)=>x.troop/x.max-y.troop/y.max);
   if(allies.length){const t=allies[0];const amt=Math.min(8,t.max-t.troop);t.troop+=amt;medicNote+=` ${medic.name}醫者回血，${t.name}回復${amt}。`;}
  }
  let burnNote="";for(const bu of healed.filter(u=>u.side==="ally"&&u.troop>0&&hasStatus(u,"burn"))){bu.troop=Math.max(0,bu.troop-6);burnNote+=` ${bu.name}🔥燃燒扣血6。`}
  if(!healed.some(u=>u.side==="ally"&&u.troop>0)){setUnits(healed);loseBattle(burnNote);return}
  const reset=healed.map(u=>({...u,acted:false,moved:false,skillCd:Math.max(0,skillCdOf(u)-1),thirdCd:Math.max(0,thirdCdOf(u)-1)}));
  const nt=turnNo+1;setUnits(reset);setGuard(false);setTurn(nt);setSelected(pendingAlly(reset)?.id||null);setTargetId(t=>reset.find(u=>u.id===t&&u.side==="enemy"&&u.troop>0)?t:(reset.find(u=>u.side==="enemy"&&u.leader&&u.troop>0)?.id||reset.find(u=>u.side==="enemy"&&u.troop>0)?.id||null));setBusy(false);
  setMsg(`第${nt}回合，我方行動中，任意順序行動。點場上武將切換面板，任意攻擊敵人。${medicNote}${burnNote}`);
 }
 const attackEnemy=async(enemyId:string,bonus=0,skillName="攻擊",skill=false,cdKind:"none"|"skill"|"third"="none",noDodge=false,mark=0)=>{
  if(!sel||busy||crisis||sel.acted)return;
  const defUnit=units.find(u=>u.id===enemyId);
  if(!defUnit||defUnit.troop<=0)return;
  const crit=false;
  const totalBonus=bonus;
  setBusy(true);
  const r=applyDamage(units,sel.id,enemyId,totalBonus,skill,cdKind,noDodge,mark,skillName);
  const next=r.next.map(u=>u.id===sel.id?{...tickStatus(u,r.appliedKind),acted:true}:u);
  playSfx(skill?"skill":sel.id==="li"?"arrow":sel.id==="teng"?"thrust":"slash");setTimeout(()=>playSfx("hit"),200);
  setAnim({id:sel.id,target:enemyId,dmg:r.dmg,crit});setUnits(next);setPendingSkill(false);
  setMsg(r.dodged?`${r.dName}速度閃避，避開${r.aName}的${skillName}！`:`${r.aName}${skillName}${r.dName}，造成${r.dmg}傷害（${r.label}${bonus?"，技能+"+bonus:""}${sel.buff?"，振奮+"+sel.buff:""}）`);
  await sleep(900);setAnim(null);
  await advanceBattle(next);
 };
 const chosenTarget=()=>{const t=units.find(u=>u.id===targetId&&u.side==="enemy"&&u.troop>0);return t||(sel?autoTarget(units,sel):undefined)};
 const mainAttack=()=>{if(!sel)return;const t=chosenTarget();if(t)attackEnemy(t.id,0,GENERAL_STATS[sel.id]?.normal||"攻擊")};
 const selectAlly=(u:Unit)=>{
  setSelected(u.id);
  setMsg(u.troop<=0?`${u.name}已倒下。`:u.acted?`${u.name}本回合已行動，面板顯示其生命與技能CD。`:`選中${u.name}，點場上敵人選目標，再按攻擊或技能。`);
 };
 const selectTarget=(u:Unit)=>{
  setTargetId(u.id);
  setMsg(u.troop<=0?`${u.name}已倒下。`:`目標：${u.name}，任意攻擊，按攻擊或技能出手。`);
 };
 const routeOf=(id:string)=>HERO_ROUTES[id]&&!heroRouteLocked[id as keyof HeroRouteLocked]?BASIC_ROUTES[id]:HERO_ROUTES[id]?.routes[heroRoutes[id as keyof HeroRoutes]||0];
 const skillEffect=(u:Unit,kind:"active"|"third")=>{const r=routeOf(u.id);if(!r)return"";const n=kind==="active"?r.active:r.third;const m:Record<string,string>={"守村一刀":"攻擊+8・🛡️護盾","柴刀破敵":"攻擊+18・50%😱恐懼","振奮軍心":"🚩鼓舞全隊攻+10","威震四方":"攻擊+12・50%😱恐懼","萬民歸心":"回復15・✨淨化","君王一刀":"攻擊+25・💥破甲","衝鋒":"攻擊+8","破陣一棍":"攻擊+18・50%💫眩暈","虎將衝鋒":"攻擊+12・🚩攻+5","虎嘯破陣":"攻擊+25・💫眩暈","狂棍亂舞":"攻擊+10・50%🔥燃燒","狂戰破天":"攻擊+28・🔥燃燒","寒鋒齊射":"攻擊+8・50%減速","一箭破敵":"攻擊+18・50%⚡麻痺","弓箭齊射":"攻擊+12・50%💥破甲","一箭封喉":"攻擊+25・🔒封印","看破弱點":"攻擊+10・💥破甲","天羅地網":"攻擊+22・⚡麻痺"};return m[n]||`攻擊+${skillBonus(u)}`};
 const thirdReady=(u:Unit)=>thirdCdOf(u)===0;
 const useSkill=async()=>{
  if(!sel||busy||crisis)return;
  if(hasStatus(sel,"paralyze")){setMsg(`${sel.name}⚡麻痺，不可使用技能，只能普攻。`);return}
  if(skillCdOf(sel)>0){setMsg(`${sel.name}的${routeOf(sel.id)?.active}冷卻中，剩餘${skillCdOf(sel)}回合。普攻無CD。`);return}
  const route=routeOf(sel.id);const t=chosenTarget();
  if(sel.id==="chen"&&heroRouteLocked.chen&&heroRoutes.chen===0){
   playSfx("skill");setUnits(units.map(u=>u.side==="ally"&&u.troop>0?{...addStatus(u,"inspire",2),buff:10,skillCd:u.id==="chen"?3:skillCdOf(u)}:u));
   setMsg("振奮軍心！全隊下次攻擊+10，技能CD3回合。");return;
  }
  if(!t||!route)return;
  const bonus=!heroRouteLocked[sel.id as keyof HeroRouteLocked]?8:sel.id==="chen"?12:sel.id==="teng"?(heroRoutes.teng===0?12:10):heroRoutes.li===0?12:10;
  attackEnemy(t.id,bonus,route.active,true,"skill");
 };
 const useThird=async()=>{
  if(!sel||busy||crisis||sel.acted)return;
  if(hasStatus(sel,"paralyze")){setMsg(`${sel.name}⚡麻痺，不可使用技能，只能普攻。`);return}
  if(hasStatus(sel,"seal")){setMsg(`${sel.name}🔒封印，不可使用第三招。`);return}
  if(!thirdReady(sel)){setMsg(`${routeOf(sel.id)?.third}冷卻中，剩餘${thirdCdOf(sel)}回合。`);return}
  const route=routeOf(sel.id);if(!route)return;
  const t=chosenTarget();
  if(sel.id==="chen"&&heroRouteLocked.chen&&heroRoutes.chen===0){
   const heal=15;playSfx("skill");setBusy(true);
   const next=units.map(u=>u.side==="ally"&&u.troop>0?{...(u.id===sel.id?tickStatus(u):u),status:(u.status||[]).filter(x=>["inspire","shield"].includes(x.kind)),troop:Math.min(u.max,u.troop+heal),thirdCd:u.id===sel.id?5:thirdCdOf(u),acted:u.id===sel.id?true:u.acted}:u);
   setUnits(next);setMsg(`${route.third}！全隊回復生命${heal}，✨淨化解狀態。`);
   await sleep(700);await advanceBattle(next,battleCtx,turn,guard,crisisDone);return;
  }
  if(!t)return;
  const bonus=!heroRouteLocked[sel.id as keyof HeroRouteLocked]?18:sel.id==="chen"?25:sel.id==="teng"?(heroRoutes.teng===0?25:28):heroRoutes.li===0?25:22;
  attackEnemy(t.id,bonus,route.third,true,"third");
 };
 const waitUnit=async()=>{
  if(!sel||busy||crisis||sel.acted)return;
  const next=units.map(u=>u.id===sel.id?{...tickStatus(u),acted:true}:u);setUnits(next);setMsg(sel.name+"待機，觀察戰局。");
  await advanceBattle(next);
 };
 const retry=()=>{setGenerals(preBattle.current);startBattle(battleCtx,preBattle.current,battleCtx==="city"?cityStage:fortStage)};
 const retreatToMap=()=>{setGenerals(preBattle.current);setUnits([]);setSelected(null);setTargetId(null);setAttrUnitId(null);setBusy(false);setMapSel(null);setPhase("map");setMsg(!defeatedWang?"撤回天下地圖，整軍再戰。點員山村可再出征守村。":"撤回天下地圖，整軍再戰。")};

 // SLG map actions
 const recruit=()=>{
  const cap=troopCap(routeStats("chen",heroRoutes,heroRouteLocked).lead);
  if(generals.chen>=cap){setMsg(`陳翔統率${routeStats("chen",heroRoutes,heroRouteLocked).lead}，帶兵已達上限${cap}，暫時不能再招募。`);return}
  if(grain<20||gold<10){setMsg("招募民兵需要糧食20、金錢10，資源不足。先徵收糧稅。");return}
  const gain=Math.min(cap-generals.chen,10+charmRecruitBonus(routeStats("chen",heroRoutes,heroRouteLocked).charm));
  playSfx("recruit");setGrain(grain-20);setGold(gold-10);setGenerals(g=>({...g,chen:Math.min(cap,g.chen+gain)}));
  setMsg(`招募民兵+${gain}（陳翔魅力${routeStats("chen",heroRoutes,heroRouteLocked).charm}額外吸引投靠），花糧食20、金錢10。統率帶兵上限${cap}；民兵每+10，陳翔戰鬥攻擊+1（上限+5）。`);
 };
 const harvest=()=>{
  if(taxUsed){setMsg("本輪已徵收糧稅，不能重複徵收。出征勝利、佔領新地後才能再徵收。");return}
  const g=owned.reduce((s,id)=>s+(id==="city"?40:id==="fort"||id==="county"?20:30),0),m=owned.reduce((s,id)=>s+(id==="city"?40:id==="fort"?30:id==="county"?20:10),0);
  const upkeep=Math.ceil((generals.chen+generals.li+generals.teng)/10);
  playSfx("coin");setTaxUsed(true);setGrain(v=>Math.max(0,v+g-upkeep));setGold(v=>v+m);setDay(d=>d+1);
  setMsg(`徵收：糧+${g} 金+${m} 兵糧-${upkeep}`);
 };
 const selectNode=(id:string)=>setMapSel(id);
 const expedition=(id:string)=>{
  if(id==="yuanshan"&&!defeatedWang){setMapSel(null);startBattle("wang");return}
  if(id==="neighbor"&&!defeatedWang){setMsg("路線鎖定：先守員山村，打敗王三後才能救青河村。");return}
  if(owned.includes(id)){setMsg("此地已佔領。");return}
  if(grain<30){setMsg("出征需要糧食30，糧食不足。先徵收糧稅或招募前保留兵糧。");return}
  if((id==="fort"||id==="county")&&!owned.includes("neighbor")){setMsg("路線鎖定：青河村必打第一關不能跳，先救青河村；之後黑風寨與山河縣分開兩條路線可選擇。");return}
  setGrain(v=>v-30);
  if(id==="neighbor"){setMapSel(null);setTalkKind("qinghe");setTalk(0);setPhase("story");setMsg("青河村求援：黑風寨小頭目馬四堵住石橋逼糧。");return}
  if(id==="fort"){setMapSel(null);setTalkKind("fort");setTalk(0);setPhase("story");setFortStage(1);setMsg("黑風寨三連戰：夜襲糧倉、山道攻寨、寨門決戰，出征糧只扣一次。");return}
  if(id==="county"){setMapSel(null);setTalkKind("county");setTalk(0);setPhase("story");setMsg("縣令趙德海派衙役抓人，陳翔進山河縣討公道。");return}
  if(id==="city"){if(!(owned.includes("fort")&&owned.includes("county"))){setGrain(v=>v+30);setMsg("山河城路線未出現：先打敗黑風寨與山河縣兩條路線。");return}setMapSel(null);setTalkKind("city");setTalk(0);setPhase("story");setCityStage(1);setMsg("山河城三連戰：員山村外、城門、太守府，出征糧只扣一次。");return}
  startBattle(id as BattleCtx);
 };

 const resetGame=async()=>{await loadImgs("new");
  setPhase("world");setChapter(CURRENT_CHAPTER);setIdentity("村民");setGrain(120);setGold(80);setOwned(["yuanshan"]);
  setGenerals({chen:50,li:30,teng:35});setHeroRoutes({chen:0,li:0,teng:0});setHeroRouteLocked({chen:false,li:false,teng:false});setHeroTroopTier({chen:1,li:1,teng:1});setHeroTroopUnlocked({chen:1,li:1,teng:1});setPendingRoute(null);setPos({x:44,y:60});setTalk(0);setTalkKind("intro");
  setDefeatedWang(false);setTaxUsed(false);setFormationOrder(DEFAULT_FORMATION);setTroopView(null);setUnits([]);setTurn(1);setDay(1);setSelected(null);setBusy(false);
  setView({scale:1,x:0,y:0});setSaveMenu(false);setScreen("game");
  setMsg("世界觀敘述中");
 };
 const askNewGame=()=>resetGame();
 const applySave=async(s:Save,action:"continue"|null=null,resume=false)=>{
  const im=await loadImgs(action);
  const unitImg=(u:Unit)=>u.id==="chen"?im.heroBattleImg:u.id==="li"?im.liImg:u.id==="teng"?im.chentengImg:u.name==="馬四"?im.maBattleImg:u.name==="王三"?im.wangBattleImg:u.name==="羅煞"?im.luoshaBattleImg:u.name==="趙德海"?im.zhaodehaiBattleImg:u.name==="衙役"?im.yamenBattleImg:u.name==="捕快"?im.bukuaBattleImg:u.name==="賈萬金"?im.jiaBattleImg:u.name==="府衛"||u.name==="守衛"?im.countyGuardImg:s.battleCtx==="fort"&&u.id==="chief"?undefined:(u.id==="daoA"||u.id==="daoB")?im.banditImg:u.side==="enemy"?im.wangBattleImg:undefined;
  const loadedPhase:Phase=(s.phase==="explore"||s.phase==="world")?(s.defeatedWang?"map":"talk"):s.phase;
  const loadedKind=loadedPhase==="talk"?"intro":s.talkKind;
  const loadedLines=talkLinesFor(loadedKind,im,s.owned);
  setDefeatLine(DEFEAT_LINES.find(l=>(s.msg||"").includes(l))||DEFEAT_LINES[0]);setPhase(loadedPhase);setChapter(s.chapter===2?2:CURRENT_CHAPTER);setIdentity(s.identity);setGrain(s.grain);setGold(s.gold);setOwned(s.owned);
  const loadedRoutes:HeroRoutes={chen:s.heroRoutes?.chen===1?1:0,li:s.heroRoutes?.li===1?1:0,teng:s.heroRoutes?.teng===1?1:0};
  const loadedLocked:HeroRouteLocked=s.heroRouteLocked?{chen:!!s.heroRouteLocked.chen,li:!!s.heroRouteLocked.li,teng:!!s.heroRouteLocked.teng}:{chen:loadedRoutes.chen===1,li:loadedRoutes.li===1,teng:loadedRoutes.teng===1};
  const loadedUnlockedRaw:HeroTroopTier={chen:Math.max(s.heroTroopUnlocked?.chen||1,s.heroTroopTier?.chen||1),li:Math.max(s.heroTroopUnlocked?.li||1,s.heroTroopTier?.li||1),teng:Math.max(s.heroTroopUnlocked?.teng||1,s.heroTroopTier?.teng||1)};
  const loadedUnlocked:HeroTroopTier={chen:formationTroop("chen",loadedRoutes,loadedLocked,{chen:loadedUnlockedRaw.chen,li:1,teng:1},{grain:s.grain,gold:s.gold,chapter:s.chapter||CURRENT_CHAPTER,unlocked:loadedUnlockedRaw})?.tier||1,li:formationTroop("li",loadedRoutes,loadedLocked,{chen:1,li:loadedUnlockedRaw.li,teng:1},{grain:s.grain,gold:s.gold,chapter:s.chapter||CURRENT_CHAPTER,unlocked:loadedUnlockedRaw})?.tier||1,teng:formationTroop("teng",loadedRoutes,loadedLocked,{chen:1,li:1,teng:loadedUnlockedRaw.teng},{grain:s.grain,gold:s.gold,chapter:s.chapter||CURRENT_CHAPTER,unlocked:loadedUnlockedRaw})?.tier||1};
  const loadedTiers:HeroTroopTier={chen:Math.min(s.heroTroopTier?.chen||1,loadedUnlocked.chen),li:Math.min(s.heroTroopTier?.li||1,loadedUnlocked.li),teng:Math.min(s.heroTroopTier?.teng||1,loadedUnlocked.teng)};
  setGenerals(s.generals);setFormationOrder(normalizeFormation(s.formationOrder));setHeroRoutes(loadedRoutes);setHeroRouteLocked(loadedLocked);setHeroTroopTier(loadedTiers);setHeroTroopUnlocked(loadedUnlocked);setPendingRoute(null);setPos(s.pos);setTalk(Math.min(Math.max(0,s.talk||0),loadedLines.length-1));setTalkKind(loadedKind);setDefeatedWang(s.defeatedWang);
  let loadedUnits=s.units.filter(u=>!(u.side==="enemy"&&(u.id==="b1"||u.id==="b2"))).map(u=>normalizeUnit({...u,img:unitImg(u)},s.battleCtx,s.generals,loadedRoutes,loadedLocked,loadedTiers));
  if(s.battleCtx==="neighbor"&&loadedPhase==="srpg"&&loadedUnits.some(u=>u.id==="chief"&&u.troop>0)){
   const mkDao=(id:string,name:string,y:number):Unit=>{const st=ENEMY_STATS.neighbor[id];return{id,name,side:"enemy",type:"步兵",troop:st.hp*2,max:st.hp*2,x:7,y,move:3,minRange:1,maxRange:1,atk:st.atk,def:st.def,spd:st.spd,lead:st.lead,int:st.int,charm:st.charm,img:im.banditImg,acted:false,moved:false,buff:0,leader:false,skillCd:0,thirdCd:0}};
   if(!loadedUnits.some(u=>u.id==="daoA"))loadedUnits=[...loadedUnits.slice(0,3),mkDao("daoA","黑風寨盜賊甲",0),...loadedUnits.slice(3)];
   if(!loadedUnits.some(u=>u.id==="daoB"))loadedUnits=[...loadedUnits,mkDao("daoB","黑風寨盜賊乙",4)];
  }
  if(((s.battleCtx==="fort"&&(s.fortStage||3)===3)||s.battleCtx==="county")&&loadedPhase==="srpg"&&loadedUnits.some(u=>u.id==="chief"&&u.troop>0)&&!loadedUnits.some(u=>u.id==="support")){
   const other=s.battleCtx==="fort"?"county":"fort";
   if(s.owned.includes(other)){const st=ENEMY_STATS[s.battleCtx].support;const sup:Unit={id:"support",name:s.battleCtx==="fort"?"趙德海":"羅煞",side:"enemy",type:"步兵",troop:st.hp*2,max:st.hp*2,x:7,y:3,move:3,minRange:1,maxRange:1,atk:st.atk,def:st.def,spd:st.spd,lead:st.lead,int:st.int,charm:st.charm,img:s.battleCtx==="county"?im.luoshaBattleImg:im.zhaodehaiBattleImg,acted:false,moved:false,buff:0,leader:false,skillCd:0,thirdCd:0};const idx=loadedUnits.findIndex(u=>u.id==="daoB");loadedUnits=idx>=0?[...loadedUnits.slice(0,idx),sup,...loadedUnits.slice(idx)]:[...loadedUnits,sup]}
  }
  preBattle.current={...s.generals};
  setUnits(loadedUnits);setBattleCtx(s.battleCtx);setFortStage(s.fortStage||(s.battleCtx==="fort"?3:1));setCityStage(s.cityStage||(s.battleCtx==="city"?3:1));setTurn(s.turn);setDay(s.day||1);setTaxUsed(!!s.taxUsed);
  setGuard(false);setCrisis(false);setCrisisDone(s.turn>2);setAttrUnitId(null);setAnim(null);
  const resumeAlly=loadedPhase==="srpg"?pendingAlly(loadedUnits):undefined;
  setSelected(resumeAlly?.id||loadedUnits.find(u=>u.side==="ally")?.id||null);setTargetId(loadedUnits.find(u=>u.side==="enemy"&&u.leader)?.id||loadedUnits.find(u=>u.side==="enemy")?.id||null);setBusy(loadedPhase==="srpg"&&!resumeAlly);
  if(loadedPhase==="srpg"&&!resumeAlly)setTimeout(()=>advanceBattle(loadedUnits,s.battleCtx,s.turn,false,s.turn>2),50);
  setTroopView((s.resumeTroopView as any)||null);setTroopFrom(s.resumeTroopFrom==="map"||s.resumeTroopFrom==="tutorial"?s.resumeTroopFrom:(loadedPhase==="map"||s.defeatedWang?"map":"tutorial"));if(s.resumeHeroSel)setHeroSel(s.resumeHeroSel);if(s.resumeFormationTab)setFormationTab(s.resumeFormationTab as any);setMapSel(s.resumeMapSel||null);
  setSaveMenu(false);setScreen("game");setMsg(resume?(s.msg||phaseLabel(s.phase)):"讀檔完成："+(s.msg||phaseLabel(s.phase)));
 };
 const latestSave=():Save|null=>{const v=slots.filter((x):x is Save=>!!x&&x!=="corrupt");return v.length?v.sort((a,b)=>Date.parse(b.savedAt)-Date.parse(a.savedAt))[0]:null};
 const resumeTriedRef=useRef(false);
 useEffect(()=>{if(resumeTriedRef.current)return;resumeTriedRef.current=true;try{const r=localStorage.getItem(RESUME_KEY);if(!r)return;const s=JSON.parse(r);if(validSave(s))applySave(s,null,true)}catch{}},[]);
 useEffect(()=>{if(screen!=="game")return;try{const save:Save={chapter,formationOrder,resumeTroopView:troopView,resumeTroopFrom:troopFrom,resumeHeroSel:heroSel,resumeFormationTab:formationTab,resumeMapSel:mapSel,taxUsed,heroRoutes,heroRouteLocked,heroTroopTier,heroTroopUnlocked,version:SAVE_VERSION,savedAt:new Date().toISOString(),phase,identity,grain,gold,owned,generals,pos,talk,talkKind,defeatedWang,units:units.map(u=>{const{energy,...rest}=u;return{...rest,img:undefined}}),battleCtx,fortStage,cityStage,turn,day,msg};localStorage.setItem(RESUME_KEY,JSON.stringify(save))}catch{}},[screen,chapter,phase,identity,grain,gold,owned,generals,heroRoutes,heroRouteLocked,heroTroopTier,heroTroopUnlocked,pos,talk,talkKind,defeatedWang,units,battleCtx,fortStage,cityStage,turn,day,taxUsed,msg,troopView,troopFrom,heroSel,formationTab,mapSel,formationOrder]);
 const doSave=(i:number)=>{
  const save:Save={chapter,formationOrder,taxUsed,heroRoutes,heroRouteLocked,heroTroopTier,heroTroopUnlocked,version:SAVE_VERSION,savedAt:new Date().toISOString(),phase,identity,grain,gold,owned,generals,pos,talk,talkKind,defeatedWang,units:units.map(u=>{const{energy,...rest}=u;return{...rest,img:undefined}}),battleCtx,fortStage,cityStage,turn,day,msg};
  try{localStorage.setItem(slotKey(i),JSON.stringify(save));setSlots(readSlots());setMsg(`已儲存到存檔${i+1}`)}
  catch{setMsg("儲存失敗：瀏覽器儲存空間不可用")}
 };
 const askSave=(i:number)=>{if(slots[i])setConfirmBox({title:`覆蓋存檔${i+1}`,text:`存檔${i+1}已有進度，確定要覆蓋嗎？`,action:()=>doSave(i)});else doSave(i)};
 const askLoad=(i:number)=>{const s=slots[i];if(!s)return;if(s==="corrupt"){setMsg(`存檔${i+1}無法讀取：存檔損壞或版本不相容`);return}applySave(s)};
 const askDelete=(i:number)=>setConfirmBox({title:`刪除存檔${i+1}`,text:`確定要刪除存檔${i+1}嗎？刪除後無法復原。`,action:()=>{try{localStorage.removeItem(slotKey(i))}catch{}setSlots(readSlots());setMsg(`已刪除存檔${i+1}`)}});
 const exportSlot=(i:number)=>{
  const s=slots[i];if(!s||s==="corrupt")return;
  const payload={game:"亂世英雄",type:"luanshi-save",version:SAVE_VERSION,slot:i+1,exportedAt:new Date().toISOString(),save:s};
  const d=new Date(s.savedAt);const pad=(n:number)=>String(n).padStart(2,"0");
  const stamp=`${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}));
  const a=document.createElement("a");a.href=url;a.download=`亂世英雄儲存點${i+1}_${stamp}.json`;
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  setSaveNotice(`已匯出存檔${i+1}，請保存下載的存檔檔。`);
 };
 const askImport=(i:number)=>{importTargetRef.current=i;if(importInputRef.current){importInputRef.current.value="";importInputRef.current.click()}};
 const onImportFile=async(e:any)=>{
  const file=e.target.files?.[0];if(!file)return;
  const i=importTargetRef.current;
  const save=parseImportedSave(await file.text());
  if(!save){setSaveNotice("匯入失敗：這不是《亂世英雄》的有效儲存點檔案，現有存檔沒有被更改。");return}
  const write=()=>{try{localStorage.setItem(slotKey(i),JSON.stringify(save));setSlots(readSlots());setSaveNotice(`已匯入到存檔${i+1}，可用「繼續遊戲」或「讀取」進入。`);setMsg(`已匯入儲存點到存檔${i+1}`)}catch{setSaveNotice("匯入失敗：瀏覽器儲存空間不可用，現有存檔沒有被更改。")}};
  if(slots[i])setConfirmBox({title:`覆蓋存檔${i+1}`,text:`匯入的儲存點將覆蓋存檔${i+1}現有進度，確定嗎？`,action:write});
  else write();
 };
 const saveMenuBox=saveMenu&&<div className="modalShade" onClick={()=>setSaveMenu(false)}>
  <div className="saveMenu" onClick={e=>e.stopPropagation()}>
   <h2>儲存點</h2><p className="saveNote">手動存檔，沒有按儲存就不會存檔。每格可匯出存檔檔備份，或匯入存檔檔還原到該格。{screen==="home"?"首頁可讀取、匯出、匯入；儲存請進遊戲後按「儲存」。":""}</p>{saveNotice&&<p className="saveNotice">{saveNotice}</p>}
   {slots.map((s,i)=><div key={i} className="slotRow">
    <div className="slotInfo"><b>存檔{i+1}</b>
     {s===null&&<span>空</span>}
     {s==="corrupt"&&<span className="corrupt">無法讀取：存檔損壞或版本不相容</span>}
     {s&&s!=="corrupt"&&<span>陳翔・{s.identity}・{phaseLabel(s.phase)}<br/>佔地{s.owned.length}・糧{s.grain} 金{s.gold}・民兵{s.generals.chen}<br/>{new Date(s.savedAt).toLocaleString("zh-TW")}</span>}
    </div>
    <div className="slotBtns"><button disabled={screen==="home"} onClick={()=>askSave(i)}>儲存</button>
     <button disabled={!s||s==="corrupt"} onClick={()=>askLoad(i)}>讀取</button>
     <button disabled={!s||s==="corrupt"} onClick={()=>exportSlot(i)}>匯出</button>
     <button onClick={()=>askImport(i)}>匯入</button>
     <button disabled={!s} onClick={()=>askDelete(i)}>刪除</button></div>
   </div>)}
   <button className="closeMenu" onClick={()=>setSaveMenu(false)}>關閉</button>
   <input ref={importInputRef} type="file" accept=".json,application/json" style={{display:"none"}} onChange={onImportFile} aria-label="匯入儲存點檔案"/>
  </div></div>;
 const confirmModal=confirmBox&&<div className="modalShade confirmShade">
  <div className="confirmBox"><h2>{confirmBox.title}</h2><p>{confirmBox.text}</p>
   <div className="slotBtns"><button onClick={()=>{const a=confirmBox.action;setConfirmBox(null);a()}}>確定</button>
   <button onClick={()=>setConfirmBox(null)}>取消</button></div></div></div>;


 const attrUnit=attrUnitId?units.find(u=>u.id===attrUnitId):undefined;
 const attrStats=attrUnit?statsFor(attrUnit,battleCtx,heroRoutes,heroRouteLocked):null;
 const attrBox=attrUnit&&attrStats&&<div className="modalShade attrShade" onClick={()=>setAttrUnitId(null)}>
  <div className="saveMenu attrMenu" onClick={e=>e.stopPropagation()}>
   <h2>{attrUnit.name}角色資訊</h2>
   <div className="attrHead"><b>{attrUnit.name}</b></div>
   <div className="attrGrid">
    <span>生命<b>{attrUnit.troop} / {attrStats.hp}</b></span>
    <span>攻擊<b>{attrUnit.atk+(attrUnit.atkBonus||0)}{(attrUnit.atkBonus||0)>0?`（基礎${attrStats.atk}+民兵${attrUnit.atkBonus}）`:""}</b></span>
    <span>防禦<b>{attrUnit.def??attrStats.def}</b></span>
    <span>速度<b>{attrUnit.spd??attrStats.spd}</b></span>
    <span>統率<b>{attrUnit.lead??attrStats.lead}</b></span>
    <span>智力<b>{attrUnit.int??attrStats.int}</b></span>
    <span>魅力<b>{attrUnit.charm??attrStats.charm}</b></span>
    <span>技能CD<b>{attrUnit.side==="ally"?`主動${skillCdOf(attrUnit)>0?"剩餘"+skillCdOf(attrUnit)+"回合":"可用"}・第三招${thirdCdOf(attrUnit)>0?"剩餘"+thirdCdOf(attrUnit)+"回合":"可用"}`:`主動${skillCdOf(attrUnit)>0?"剩餘"+skillCdOf(attrUnit)+"回合":"可用"}・第三招${thirdCdOf(attrUnit)>0?"剩餘"+thirdCdOf(attrUnit)+"回合":"可用"}`}</b></span>
   </div>
   {HERO_ROUTES[attrUnit.id]?(()=>{const hr=HERO_ROUTES[attrUnit.id];const r=routeOf(attrUnit.id)!;return <p className="attrLines">普攻：{attrStats.normal}<br/>英雄類型：{hr.type}・英雄路線：{heroRouteLocked[attrUnit.id as keyof HeroRouteLocked]?r.name+"（已鎖定）":"尚未設定"}<br/>出戰兵種：{formationTroop(attrUnit.id,heroRoutes,heroRouteLocked,heroTroopTier,{grain,gold,chapter,unlocked:heroTroopUnlocked})?.name}（{formationTroop(attrUnit.id,heroRoutes,heroRouteLocked,heroTroopTier,{grain,gold,chapter,unlocked:heroTroopUnlocked})?.type}・{formationTroop(attrUnit.id,heroRoutes,heroRouteLocked,heroTroopTier,{grain,gold,chapter,unlocked:heroTroopUnlocked})?.line}{TIER_LABEL[(formationTroop(attrUnit.id,heroRoutes,heroRouteLocked,heroTroopTier,{grain,gold,chapter,unlocked:heroTroopUnlocked})?.tier||1)-1]}）<br/>兵種階級：獨立進化，與英雄路線分開<br/>主動：{r.active}（CD3回合）<br/>被動：{r.passive}<br/>{r.third}（CD5回合）<br/>特性：{attrStats.personality}<br/><small>{r.desc}。{HERO_TYPE_NOTE}</small></p>})():<p className="attrLines">普攻：{attrStats.normal}（無CD）<br/>主動：{attrStats.active}（CD3回合）<br/>被動：{attrStats.passive}{attrUnit.name==="王三"?<><br/>火燒連營（CD5回合）攻擊+18</>:attrUnit.name==="馬四"?<><br/>黑風騎襲（CD5回合）攻擊+22</>:attrUnit.name==="羅煞"?<><br/>黑風滅門（CD5回合）攻擊+25</>:attrUnit.name==="趙德海"?<><br/>滅口令（CD5回合）攻擊+22</>:""}<br/>特性：{attrStats.personality}{attrStats.heroType?<><br/>英雄類型：{attrStats.heroType}</>:""}{attrUnit.side==="enemy"?<><br/>兵種：{enemyTroopLabel(attrUnit,battleCtx)}</>:""}</p>}
   <p className="attrNote">屬性0~100：血量＝生命×2、傷害＝攻擊÷4＋技能＋智力÷20－防禦÷10、閃避＝速度差÷2%、統率決定帶兵上限、魅力÷20提高招募。英雄類型：主將全隊攻擊+3、猛將傷害+15%、軍師技能+6敵攻-3、輕騎傷害+10%閃避+10%、守將減傷護隊、醫者每回合回血8。技能回合CD制：普攻無CD、主動CD3回合、第三招CD5回合，每新回合冷卻-1，冷卻到0即可使用。</p>
   <button className="closeMenu" onClick={()=>setAttrUnitId(null)}>關閉</button>
  </div></div>;

 const heroEntries=[
  {id:"chen",name:"陳翔",img:imgs?.heroTalkInkImg,stats:routeStats("chen",heroRoutes,heroRouteLocked)},
  {id:"li",name:"李寒鋒",img:imgs?.lihanfengTalkImg,stats:routeStats("li",heroRoutes,heroRouteLocked)},
  {id:"teng",name:"陳騰",img:imgs?.chentengTalkImg,stats:routeStats("teng",heroRoutes,heroRouteLocked)},
 ];
 const heroEntry=heroEntries.find(h=>h.id===heroSel)||heroEntries[0];
 const HERO_INFO:Record<string,{identity:string;intro:string}>={chen:{identity:"員山村村民",intro:"守村護糧，仁義沉穩。"},li:{identity:"獵戶弓手",intro:"冷靜銳利，弓術精準。"},teng:{identity:"陳翔弟弟",intro:"活潑熱血，衝勁十足。"}};
 const heroCodexBox=troopView==="heroCodex"&&<div className="modalShade troopShade" onClick={e=>e.stopPropagation()}>
  <div className="saveMenu troopMenu heroMenu" onClick={e=>e.stopPropagation()}>
   <h2>角色圖鑑</h2>
   {(()=>{const st=heroEntry.stats;const hr=HERO_ROUTES[heroEntry.id];const r=routeOf(heroEntry.id)!;const t=formationTroop(heroEntry.id,heroRoutes,heroRouteLocked,heroTroopTier,{grain,gold,chapter,unlocked:heroTroopUnlocked})!;const info=HERO_INFO[heroEntry.id];const locked=heroRouteLocked[heroEntry.id as keyof HeroRouteLocked];return <div className="heroCodexLayout">
    <div className="heroCodexList">{heroEntries.map(h=><button key={h.id} className={"heroCodexItem"+(heroSel===h.id?" codexSel":"")} onClick={()=>{setHeroSel(h.id);setPendingRoute(null)}} aria-label={h.name} aria-pressed={heroSel===h.id}>
     <span className="heroCodexThumb"><img src={h.img} alt={h.name+"對話立繪"}/></span><span><b>{h.name}</b><small>{HERO_ROUTES[h.id].type}</small></span></button>)}</div>
    <div className="codexDetail heroDetail heroCodexDetail">
     <div className="heroCodexTop">
      <span className="heroCodexBig"><img src={heroEntry.img} alt={heroEntry.name+"對話立繪"}/></span>
      <div className="heroCodexInfo">
       <b>{heroEntry.name}・{hr.type}</b>
       <span>{st.age}歲・{info.identity}</span>
       <span>性格：{st.personality}・武器：{st.weapon}</span>
       <span>{info.intro}</span>
       <span className="heroTroopLine"><img src={imgs?.[t.imgKey]} alt={t.name}/>兵種：{t.name}（{t.type}・{TIER_LABEL[t.tier-1]}）</span>
      </div>
     </div>
     <div className="heroStatGrid">{[["生命",st.hp],["攻擊",st.atk],["防禦",st.def],["速度",st.spd],["統率",st.lead],["智力",st.int],["魅力",st.charm]].map(([k,v])=><span key={k as string}><small>{k}</small><b>{v}</b></span>)}</div>
     <span>普攻：{st.normal}（無CD）</span>
     <span>主動：{r.active}（CD3）・被動：{r.passive}</span>
     <span>第三招：{r.third}（CD5）</span>
     <span>路線：{locked?r.name+"（已鎖定）":"未選"}</span>
     <div className="routeBtns heroRouteBtns">{hr.routes.map((rr,i)=>{const rt=ROUTE_TROOPS[heroEntry.id][i];const chosen=locked?(heroRoutes[heroEntry.id as keyof HeroRoutes]||0)===i:pendingRoute?.id===heroEntry.id&&pendingRoute.index===i;return <button key={rr.name} className={chosen?"routeOn":""} aria-pressed={chosen} disabled={locked} onClick={()=>setPendingRoute({id:heroEntry.id,index:i})}>{rr.name}<small>{rt.name}・{rr.active}／{rr.passive}／{rr.third}</small>{locked&&chosen?"・已鎖定":""}</button>})}</div>
     {!locked&&pendingRoute?.id===heroEntry.id&&<div className="routeLockConfirm"><span>確定走{hr.routes[pendingRoute.index].name}？鎖定後不能改。</span><button onClick={()=>{const idx=pendingRoute.index;const rr=hr.routes[idx];const rt=ROUTE_TROOPS[heroEntry.id][idx];setHeroRoutes(v=>({...v,[heroEntry.id]:idx}));setHeroRouteLocked(v=>({...v,[heroEntry.id]:true}));setHeroTroopTier(v=>({...v,[heroEntry.id]:1}));setHeroTroopUnlocked(v=>({...v,[heroEntry.id]:1}));setPendingRoute(null);setMsg(`${heroEntry.name}路線已鎖定：${rr.name}，出戰兵種${rt.name}`)}}>確認鎖定</button><button onClick={()=>setPendingRoute(null)}>先不選</button></div>}
    </div>
   </div>})()}
   <div className="troopBtns">
    {troopFrom==="tutorial"
     ?<button className="troopPrimary" onClick={()=>{setPendingRoute(null);setCodexRoute("infantry");setCodexSel(0);setTroopView("codex")}}>看兵種圖鑑</button>
     :<button className="troopPrimary" onClick={()=>{setPendingRoute(null);setTroopView(null)}}>關閉</button>}
   </div>
  </div></div>;
 const troopImg=(key:TroopCard["imgKey"])=>imgs?imgs[key]:"";
 const deployPosAt=(x:number,y:number,exclude?:number):number|null=>{let hit:number|null=null;document.querySelectorAll("[data-deploy-pos]").forEach(el=>{const pos=Number(el.getAttribute("data-deploy-pos"));if(pos===exclude)return;const r=el.getBoundingClientRect();if(x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom)hit=pos});return hit};
 const deployPointerDown=(e:any,id:string,from:number)=>{deployDragRef.current={id,from,x:e.clientX,y:e.clientY,moved:false};try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}};
 const deployPointerMove=(e:any)=>{const d=deployDragRef.current;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(!d.moved&&Math.hypot(dx,dy)<8)return;d.moved=true;setDragInfo({id:d.id,from:d.from,dx,dy,over:deployPosAt(e.clientX,e.clientY,d.from)})};
 const deployPointerUp=(e:any)=>{const d=deployDragRef.current;deployDragRef.current=null;setDragInfo(null);if(!d||!d.moved)return;deploySuppressRef.current=Date.now()+250;const to=deployPosAt(e.clientX,e.clientY,d.from);if(to===null||to===d.from)return;setFormationOrder(prev=>{const next=[...prev];const tmp=next[to];next[to]=next[d.from];next[d.from]=tmp;return next});setHeroSel(d.id);const hero=FORMATION.find(f=>f.id===d.id)?.hero||"";setMsg(hero+"已換到位置"+(to+1)+(to<3?"（前排）":"（後排）"))};
 const formationBoard=<>
  <div className="deployBoard" aria-label="出戰編隊六位置，前排右、後排左，拖曳換位置">
   {formationOrder.map((id,i)=>{
    const f=id?FORMATION.find(v=>v.id===id):null;
    if(!f)return <div key={"empty"+i} data-deploy-pos={i} className={"deploySlot deployEmpty deployPos"+(i+1)+(dragInfo&&dragInfo.over===i?" deployDropOver":"")}><span className="deployNum">{i+1}</span><b>待招募</b><small>空位置</small></div>;
    const t=formationTroop(f.id,heroRoutes,heroRouteLocked,heroTroopTier,{grain,gold,chapter,unlocked:heroTroopUnlocked})!;const entry=heroEntries.find(h=>h.id===f.id)!;
    const dragging=dragInfo?.id===f.id;
    return <button key={f.id} data-deploy-pos={i} className={"deploySlot deployHeroSlot deployPos"+(i+1)+(heroSel===f.id?" deploySel":"")+(dragging?" deployDragging":"")+(dragInfo&&dragInfo.over===i&&!dragging?" deployDropOver":"")} style={dragging?{transform:`translate(${dragInfo.dx}px,${dragInfo.dy}px)`,zIndex:5}:undefined} onPointerDown={e=>deployPointerDown(e,f.id,i)} onPointerMove={deployPointerMove} onPointerUp={deployPointerUp} onPointerCancel={()=>{deployDragRef.current=null;setDragInfo(null)}} onClick={()=>{if(Date.now()<deploySuppressRef.current)return;setHeroSel(f.id)}} aria-pressed={heroSel===f.id} aria-label={"出戰編隊位置"+(i+1)+" "+f.hero+"，可拖曳換位置"}>
     <span className="deployNum">{i+1}</span>
     <span className="deployHero"><img src={entry.img} alt={f.hero+"對話立繪"} draggable={false}/></span>
     <b>{f.hero}</b><small>{t.name}・{TIER_LABEL[t.tier-1]}</small>
    </button>})}
  </div>
  {(()=>{const f=FORMATION.find(v=>v.id===heroSel)||FORMATION[0];const hr=HERO_ROUTES[f.id];const r=routeOf(f.id)!;const t=formationTroop(f.id,heroRoutes,heroRouteLocked,heroTroopTier,{grain,gold,chapter,unlocked:heroTroopUnlocked})!;const st=routeStats(f.id,heroRoutes,heroRouteLocked);return <div className="codexDetail deployDetail">
   <b>{f.hero}・{hr.type}</b>
   <span>技能：{st.normal}・{r.active} CD3・{r.passive}・{r.third} CD5</span>
   <span>兵種：{t.name}・{TIER_LABEL[t.tier-1]}{heroRouteLocked[f.id as keyof HeroRouteLocked]?"・"+r.name:""}</span>
   <span>生命{st.hp} 攻{st.atk} 防{st.def} 速{st.spd} 統{st.lead} 智{st.int} 魅{st.charm}</span>
  </div>})()}
 </>;
 const troopBoard=<>
  <div className="heroGrid troopHeroGrid">{heroEntries.map(h=>{const t=formationTroop(h.id,heroRoutes,heroRouteLocked,heroTroopTier,{grain,gold,chapter,unlocked:heroTroopUnlocked})!;return <button key={h.id} className={"codexCard heroCard"+(heroSel===h.id?" codexSel":"")} onClick={()=>setHeroSel(h.id)} aria-pressed={heroSel===h.id} aria-label={h.name+"兵種編制"}>
   <span className="heroPortrait"><img src={h.img} alt={h.name+"對話立繪"}/></span>
   <b>{h.name}</b><small>{t.name}・{TIER_LABEL[t.tier-1]}</small></button>})}</div>
  {(()=>{const f=FORMATION.find(v=>v.id===heroSel)||FORMATION[0];const hr=HERO_ROUTES[f.id];const r=routeOf(f.id)!;const t=formationTroop(f.id,heroRoutes,heroRouteLocked,heroTroopTier,{grain,gold,chapter,unlocked:heroTroopUnlocked})!;return <div className="codexDetail deployDetail">
   <b>{f.hero}・兵種編制</b>
   <span>兵種：{t.name}・{TIER_LABEL[t.tier-1]}{heroRouteLocked[f.id as keyof HeroRouteLocked]?"・"+r.name:""}</span>
   <div className="routeBtns troopPickBtns">{troopLineCards(t.line).map((c,i)=>{const tier=i+1;const paidMax=heroTroopUnlocked[f.id as keyof HeroTroopTier]||1;const next=tier===paidMax+1;const req=EVOLVE_REQ[tier-1];const canUnlock=next&&!!req&&troopChainMet(troopLineCards(t.line),tier,grain,gold,chapter);const ok=tier<=paidMax||canUnlock;return <button key={c.name} className={(t.tier===tier?"routeOn":"")+(i>0?(ok?" evolveReady":" evolveLocked"):"")} aria-pressed={t.tier===tier} disabled={!ok} onClick={()=>{if(canUnlock&&req){setGrain(v=>v-req.grain);setGold(v=>v-req.gold);setHeroTroopUnlocked(v=>({...v,[f.id]:tier}));setHeroTroopTier(v=>({...v,[f.id]:tier}));setMsg(`${f.hero}兵種已解鎖：${c.name}（${TIER_LABEL[i]}），扣除糧${req.grain}・金${req.gold}`)}else{setHeroTroopTier(v=>({...v,[f.id]:tier}));setMsg(`${f.hero}出戰兵種已選：${c.name}（${t.type}・${t.line}${TIER_LABEL[i]}）`)}}}>{tier<=paidMax?c.name:"？？？"}<small>{TIER_LABEL[i]}{i===0?"・已編制":tier===t.tier?"・目前":tier<=paidMax?"・已解鎖":next?(canUnlock?"・解鎖扣除":"・鎖定"):"・需先上一階"}{i>0?<><br/>{evolveLabel(tier)}</>:""}</small></button>})}</div>
   <span>第{CHAPTER_LABEL[chapter]}章節・糧{grain}・金{gold}</span>
  </div>})()}
 </>;
 const formationTabs=<div className="attrTabs formationTabs" role="tablist" aria-label="戰前準備佈陣分頁">
  <button role="tab" aria-selected={formationTab==="deploy"} className={formationTab==="deploy"?"attrTabOn":""} onClick={()=>setFormationTab("deploy")}>出戰編隊</button>
  <button role="tab" aria-selected={formationTab==="troop"} className={formationTab==="troop"?"attrTabOn":""} onClick={()=>setFormationTab("troop")}>兵種編制</button>
 </div>;
 const troopBox=troopView&&troopView!=="heroCodex"&&<div className="modalShade troopShade" onClick={e=>e.stopPropagation()}>
  <div className={"saveMenu troopMenu"+(troopView==="codex"?" codexMenu":"")} onClick={e=>e.stopPropagation()}>
   {(troopView==="formation"||troopView==="tutorial")&&<>
    <h2>戰前準備佈陣</h2>
    <p className="troopIntro">前排右・後排左・拖曳換位置</p>
    {formationTabs}
    {formationTab==="deploy"?formationBoard:troopBoard}
    <div className="troopBtns">
     {troopFrom==="tutorial"
      ?<button className="troopPrimary" onClick={()=>{setTroopView(null);startBattle("wang")}}>結束佈陣教學，開始守村戰鬥</button>
      :<button className="troopPrimary" onClick={()=>setTroopView(null)}>關閉佈陣</button>}
    </div></>}
   {troopView==="codex"&&<>
    <h2>兵種圖鑑</h2>
    <div className="attrTabs troopTabs">{TROOP_ROUTES.map(r=><button key={r.id} role="tab" aria-selected={codexRoute===r.id} className={codexRoute===r.id?"attrTabOn":""} onClick={()=>{setCodexRoute(r.id);setCodexSel(0);setCodexUnlock(null)}}>{r.label.replace("兵線","兵").replace("醫療兵","醫療")}</button>)}</div>
    <p className="troopIntro">{(TROOP_ROUTES.find(r=>r.id===codexRoute)||TROOP_ROUTES[0]).intro}</p>
    {(()=>{const route=TROOP_ROUTES.find(r=>r.id===codexRoute)||TROOP_ROUTES[0];const selTier=Math.min(codexSel,route.cards.length-1)+1;const card=route.cards[selTier-1];const paidTier=(tier:number)=>tier===1?route.cards[0].unlocked:FORMATION.some(h=>ROUTE_TROOPS[h.id]?.some(rt=>rt.line===route.label)&&(heroTroopUnlocked[h.id as keyof HeroTroopTier]||1)>=tier);const canPayTier=(tier:number)=>!paidTier(tier)&&troopChainMet(route.cards,tier,grain,gold,chapter);const codexOk=(tier:number)=>paidTier(tier);const lineHeroes=FORMATION.filter(h=>ROUTE_TROOPS[h.id]?.some(rt=>rt.line===route.label));const paidMaxLine=lineHeroes.length?Math.max(...lineHeroes.map(h=>heroTroopUnlocked[h.id as keyof HeroTroopTier]||1)):1;const req=EVOLVE_REQ[selTier-1];const canCodexUnlock=selTier>1&&selTier===paidMaxLine+1&&lineHeroes.length>0&&canPayTier(selTier);const unlockHint=selTier<=1||paidTier(selTier)?"":lineHeroes.length===0?"尚無英雄使用此兵種線":selTier>paidMaxLine+1?"需先解鎖上一階":!card.unlocked?"未開發":chapter<(req?.chapter||1)?`需第${CHAPTER_LABEL[req?.chapter||1]}章節`:grain<(req?.grain||0)||gold<(req?.gold||0)?"糧金不足":"可解鎖，扣除後圖鑑顯示，編制中可更換";return <>
     <div className="codexGrid">{route.cards.map((c,i)=>{const ok=codexOk(i+1);const locked=!ok;return <button key={c.name} aria-pressed={i===codexSel} className={"codexCard"+(i===codexSel?" codexSel":"")+(locked?" evolveLocked":i>0?" evolveReady":"")} onClick={()=>{setCodexSel(i);setCodexUnlock(null)}}>
      <span className="troopCrop"><img className={c.unlocked&&!c.shadow&&!locked?"":"troopShadow"} src={troopImg(c.imgKey)} alt={c.unlocked&&!locked?c.name:"未解鎖兵種影子"}/></span>
      <b>{c.unlocked&&!locked?c.name:"？？？"}</b><small>{TIER_LABEL[i]}{i===0?(locked?"・未編制":"・已編制"):paidTier(i+1)?"・已解鎖":canPayTier(i+1)?"・可解鎖扣除":"・🔒鎖定"}</small></button>})}</div>
     <div className="codexDetail">
      <b>{card.unlocked&&codexOk(selTier)?card.name:"？？？"}・{TIER_LABEL[selTier-1]}</b>
      <span>生命{card.hp}・攻{card.atk}・防{card.def}・速{card.spd}{card.heal?`・回血${card.heal}`:""}</span>
      <span>剋制：{route.intro}</span>
      <span>{selTier===1?(card.unlocked?"已編制":"未編制"):"進化："+card.cond+(paidTier(selTier)?"・已解鎖":canPayTier(selTier)?"・可解鎖扣除":"・🔒鎖定")}</span>
      {selTier>1&&!paidTier(selTier)&&<><button className="codexUnlockBtn" disabled={!canCodexUnlock} onClick={()=>setCodexUnlock({route:route.id,tier:selTier})}>{canCodexUnlock?"解鎖扣除":"🔒未達成條件"}</button><span>{unlockHint}</span></>}
      {codexUnlock?.route===route.id&&codexUnlock.tier===selTier&&req&&canCodexUnlock&&<div className="routeLockConfirm" role="dialog" aria-label="兵種解鎖扣除確認"><span>解鎖？？？・{TIER_LABEL[selTier-1]}？<br/>扣除糧{req.grain}・金{req.gold}（目前糧{grain}・金{gold}，扣除後糧{grain-req.grain}・金{gold-req.gold}）</span><button onClick={()=>{setGrain(v=>v-req.grain);setGold(v=>v-req.gold);setHeroTroopUnlocked(v=>{const n={...v};lineHeroes.forEach(h=>{n[h.id as keyof HeroTroopTier]=Math.max(n[h.id as keyof HeroTroopTier]||1,selTier)});return n});setCodexUnlock(null);setMsg(`兵種已解鎖：${card.name}（${TIER_LABEL[selTier-1]}），扣除糧${req.grain}・金${req.gold}，兵種編制中可更換`)}}>確認解鎖</button><button onClick={()=>setCodexUnlock(null)}>取消</button></div>}
     </div></>})()}
    <div className="troopBtns">
     {troopFrom==="tutorial"
      ?<button className="troopPrimary" onClick={()=>{setHeroSel("chen");setFormationTab("deploy");setTroopView("formation")}}>結束兵種圖鑑教學，看戰前準備佈陣</button>
      :<><button onClick={()=>{setHeroSel("chen");setPendingRoute(null);setTroopView("heroCodex")}}>角色圖鑑</button>
        <button onClick={()=>setTroopView("formation")}>返回佈陣</button>
        <button className="troopPrimary" onClick={()=>setTroopView(null)}>關閉圖鑑</button></>}
    </div></>}
  </div></div>;
 const settingsBox=settingsOpen&&<div className="modalShade" onClick={()=>setSettingsOpen(false)}>
  <div className="saveMenu settingsMenu" onClick={e=>e.stopPropagation()}>
   <h2>設定</h2>
   <div className="settingRow"><span>全螢幕</span><button onClick={fullscreen}>切換全螢幕</button></div>
   <div className="settingRow"><span>音樂</span><button aria-pressed={audioCfg.musicOn} onClick={()=>updateAudio({musicOn:!audioCfg.musicOn})}>音樂：{audioCfg.musicOn?"開":"關"}</button></div>
   <div className="settingRow"><span>音效</span><button aria-pressed={audioCfg.sfxOn} onClick={()=>updateAudio({sfxOn:!audioCfg.sfxOn})}>音效：{audioCfg.sfxOn?"開":"關"}</button></div>
   <div className="settingRow settingVolume"><span>音量</span><input type="range" min={0} max={100} step={1} value={Math.round(audioCfg.volume*100)} aria-label="音量" onChange={e=>updateAudio({volume:Number(e.target.value)/100})}/><b>{Math.round(audioCfg.volume*100)}%</b></div>
   <div className="settingRow"><span>儲存點</span><button onClick={()=>{setSettingsOpen(false);setSlots(readSlots());setSaveNotice("");setSaveMenu(true)}}>匯出 / 匯入儲存點</button></div>
   <button className="closeMenu" onClick={()=>setSettingsOpen(false)}>關閉</button>
  </div></div>;
 const latest=latestSave();
 if(screen==="home")return <div className="home" style={{backgroundImage:`url(${homeBgImg})`}}>
  <div className="homeShade">
   <div className="homeTitleWrap"><h1 className="homeTitle">亂世英雄</h1><span className="homeSeal" aria-hidden="true">亂</span></div>
   <div className="homeBtns">
    <button disabled={!!loading} onClick={askNewGame}>開始新遊戲</button>
    <button disabled={!!loading||!latest} onClick={()=>latest&&applySave(latest,"continue")}>繼續遊戲</button>
    <button onClick={()=>setSettingsOpen(true)}>設定</button>
   </div>
  </div>
  <span className="homeVersion">亂世英雄 {GAME_VERSION}</span>
  {settingsBox}{saveMenuBox}{confirmModal}
 </div>;

 const quest=phase==="map"?"搶佔地盤，壯大勢力為王":phase==="srpg"||phase==="lost"?"擊敗敵方頭目":phase==="story"?(talkKind==="qinghe"?"救援青河村，守住石橋":talkKind==="qingheVictory"?"青河村得救，老村長醒來":talkKind==="fort"?"守住糧倉，迎戰夜襲":talkKind==="fort2"?"主動攻黑風寨，山道迎戰王三馬四":talkKind==="fort3"?"寨門決戰羅煞，斷縣令爪牙":talkKind==="fortVictory"?"搜出密信帳冊":talkKind==="county"?"進山河縣討公道":talkKind==="countyVictory"?"開倉放糧，身份不變":talkKind==="city"?"府衛圍村，被迫起義":talkKind==="city2"?"攻山河城城門":talkKind==="city3"?"太守府決戰賈萬金":talkKind==="cityVictory"?"暫管山河城，仍是村長":"村民推舉陳翔暫代守村"):phase==="world"?"世界觀":phase==="talk"?"守住糧倉，迎戰王三":"守住糧倉，前往村口";
 const talkLines=imgs?talkLinesFor(talkKind,imgs,owned):[];
 const fortShift=owned.includes("county")?3:0;
 const storySceneBg=(talkKind==="qinghe"&&talk>=11)||talkKind==="qingheVictory"?qingheBgImg
  :talkKind==="fortVictory"?fortBgImg
  :talkKind==="fort"?(talk<4+fortShift?fortBgImg:storyBgImg)
  :talkKind==="fort2"||talkKind==="fort3"?fortBgImg
  :talkKind==="countyVictory"?countyBgImg
  :talkKind==="county"?(talk<3||talk>=9?countyBgImg:storyBgImg)
  :talkKind==="city"?storyBgImg
  :talkKind==="city2"||talkKind==="city3"||talkKind==="cityVictory"?countyBgImg
  :storyBgImg;
 const curTalk=talkLines.length?talkLines[Math.min(Math.max(0,talk),talkLines.length-1)]:null;
 const isNarration=curTalk?.name==="旁白";
 const totalTroop=generals.chen+generals.li+generals.teng;

 return <div className={"wrap"+(phase==="world"||phase==="talk"||phase==="story"?" storyMode":"")+(phase==="world"?" worldMode":"")}>
  <header className="topBar">
   <div className="topBrand"><h1>亂世英雄</h1></div>
   <div className="topRes" aria-label="資源">
    <span>佔地<b>{owned.length}</b></span><span>糧<b>{grain}</b></span><span>金<b>{gold}</b></span><span>兵<b>{totalTroop}</b></span>
   </div>
   <nav className="topBtns">
    <button onClick={()=>{setSlots(readSlots());setSaveNotice("");setSaveMenu(true)}}>儲存</button>
    <button onClick={fullscreen}>全螢幕</button>
    <button onClick={()=>{try{localStorage.removeItem(RESUME_KEY)}catch{}setScreen("home")}}>首頁</button>
   </nav>
  </header>

  <div className="board planD" ref={boardRef} onWheel={phase==="explore"?onWheel:undefined}
   onPointerDown={phase==="explore"?onPointerDown:undefined} onPointerMove={phase==="explore"?onPointerMove:undefined}
   onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onClick={phase==="explore"?moveTo:(phase==="talk"||phase==="story")?()=>advanceTalk():undefined}>

   {phase==="world"&&<div className={"worldScene"+(worldBright?" bright":"")+(worldFast?" fast":"")}>
     <div className="worldBg" style={{backgroundImage:`url(${storyBgImg})`}}/>
     <div className="worldShade"/>
     <div className="worldText" aria-label="世界觀敘述">
      <div className="worldScroll" style={{animationDuration:WORLD_MS+"ms"}}>
       {WORLD_LINES.map((line,i)=><p key={i} style={{animationDelay:(i*2.5)+"s"}}>{line}</p>)}
      </div>
     </div>
     <button className="skipWorld" onClick={e=>{e.stopPropagation();skipWorld()}}>跳過 ≫</button>
    </div>}
   {(phase==="talk"||phase==="story")&&<div className="storyScene" style={{backgroundImage:`url(${storySceneBg})`}}>
     <div className="storyShade"/>

    </div>}
   {phase==="explore"&&<>
    <div className="viewport village" style={{backgroundImage:`url(${bgInImg})`,transform:`translate(${view.x}px,${view.y}px) scale(${view.scale})`}}>
     <div className="unit exploreUnit heroWalk" style={{left:pos.x+"%",top:pos.y+"%"}}>
      <img src={heroImg} alt="陳翔"/><b className="troop blue">民兵 {generals.chen}</b></div>
     {!defeatedWang&&<div className="unit exploreUnit" style={{left:enemyPos.x+"%",top:enemyPos.y+"%"}}>
      <span className="questMark">！</span><img src={wangFullImg} alt="王三"/><b className="troop red">盜賊 80</b></div>}
    </div>
    <div className="questBox">{quest}</div>
   </>}

   {(phase==="srpg"||phase==="lost")&&<div className="srpgScene cineScene" style={{backgroundImage:`url(${battleBgImg})`}}>
    <div className="srpgShade cineShade">
     <h2 className="battleTitle"><span>{battleCtx==="wang"?"員山村口・守糧倉戰":battleCtx==="neighbor"?"出征青河村":battleCtx==="fort"?(fortStage===1?"黑風寨第一戰・夜襲糧倉":fortStage===2?"黑風寨第二戰・山道攻寨":"黑風寨第三戰・寨門決戰"):battleCtx==="city"?(cityStage===1?"山河城第一戰・員山村外":cityStage===2?"山河城第二戰・城門":"山河城第三戰・太守府"):"出征山河縣"}</span><span className="turnBadge">回合{turn}</span><span className="turnPhase">{phase==="lost"?"敗北":busy?"敵方行動中":"我方行動中"}</span></h2>
     <div className={"cineField"+(units.filter(u=>u.side==="enemy").length>=4?" fourEnemies":"")+(units.filter(u=>u.side==="ally").length>=4?" manyAllies":"")+(anim?" shaking":"")}>
      <div className="cineSide allySide">
       {units.filter(u=>u.side==="ally").map((u,i)=><button key={u.id} title="選取武將" aria-label={u.name} onClick={()=>selectAlly(u)}
        className={"cineUnit slot"+(u.row??i)+(selected===u.id?" cineSel":"")+((u.acted||u.troop<=0)?" acted":"")+(anim?.id===u.id?" charging":"")+(anim?.target===u.id?" hit":"")}>
        <span className={"cineHp"+(u.troop/u.max<=.3?" hpLow":u.troop/u.max<=.6?" hpMid":"")}><i style={{width:Math.max(0,u.troop/u.max*100)+"%"}}/><em>{Math.max(0,u.troop)}/{u.max}</em></span>
        {(()=>{const t=formationTroop(u.id,heroRoutes,heroRouteLocked,heroTroopTier,{grain,gold,chapter,unlocked:heroTroopUnlocked});if(!t||!imgs||militiaCount(u)<=0)return null;const strip=t.type==="弓兵"?" archerStrip":t.type==="槍兵"?" spearStrip":"";return <span className={"militiaStrip"+strip} aria-label={`${t.name}${militiaCount(u)}人`}>{[0,0].slice(0,militiaCount(u)).map((k,idx)=><span key={idx} className="militiaOne"><img className={"troopImg-"+t.imgKey+(t.shadow?" troopShadow":"")} src={imgs[t.imgKey]} alt=""/></span>)}</span>})()}
        {u.img?<img className={"mainBattleImg main-"+u.id} src={u.img} alt={u.name}/>:<span className="unitFace">{u.name[0]}</span>}
        {u.status&&u.status.length>0&&<span className="statusIcons">{u.status.map(x=><i key={x.kind} title={STATUS_INFO[x.kind].name}>{STATUS_INFO[x.kind].icon}{x.turns}</i>)}</span>}
        {u.buff>0&&<small>振奮+{u.buff}</small>}
        {anim?.target===u.id&&<span className="dmgFloat">-{anim.dmg}</span>}
       </button>)}
      </div>
      <div className="cineVs">戰</div>
      <div className="cineSide enemySide">
       {units.filter(u=>u.side==="enemy").map((u,i)=><button key={u.id} title="選取目標" aria-label={u.name} onClick={()=>selectTarget(u)}
        className={"cineUnit enemyUnit slot"+(battleCtx==="wang"?1:i)+(["守衛","府衛","王三","衙役","捕快"].includes(u.name)||u.id==="daoA"||u.id==="daoB"?" enemyNarrow":"")+(u.leader?" leaderUnit":isBanditEnemy(u,battleCtx)&&(u.id==="daoA"||u.id==="daoB"||u.id==="support")?" banditUnit":" oldEnemy")+(targetId===u.id?" cineSel":"")+(u.troop<=0?" acted":"")+(anim?.id===u.id?" chargingL":"")+(anim?.target===u.id?" hit":"")}>
        <span className={"cineHp enemyHp"+(u.troop/u.max<=.3?" hpLow":u.troop/u.max<=.6?" hpMid":"")}><i style={{width:Math.max(0,u.troop/u.max*100)+"%"}}/><em>{Math.max(0,u.troop)}/{u.max}</em></span>
        {isBanditEnemy(u,battleCtx)&&imgs?.banditImg&&militiaCount(u)>0&&<span className={"militiaStrip enemyTroopStrip"+((u.id==="daoA"||u.id==="daoB")?" daoTroopStrip":"")} aria-label={`黑風寨手下${militiaCount(u)}人`}>{[0,0].slice(0,militiaCount(u)).map((k,idx)=><span key={idx} className="militiaOne"><img className="troopImg-banditImg" src={imgs.banditImg} alt=""/></span>)}</span>}
        {enemyTroopLabel(u,battleCtx)!=="黑風寨手下"&&militiaCount(u)>0&&(()=>{const troopSrc=u.name==="賈萬金"||u.name==="府衛"||u.name==="守衛"?imgs?.countyGuardImg:u.name==="趙德海"?imgs?.countyGuardImg:u.name==="衙役"?imgs?.yamenBattleImg:u.name==="捕快"?imgs?.bukuaBattleImg:undefined;return troopSrc?<span className="militiaStrip enemyTroopStrip" aria-label={`${enemyTroopLabel(u,battleCtx)}${militiaCount(u)}人`}>{[0,0].slice(0,militiaCount(u)).map((k,idx)=><span key={idx} className="militiaOne"><img className={"troopImg-"+(u.name==="衙役"?"yamenBattleImg":u.name==="捕快"?"bukuaBattleImg":"countyGuardImg")} src={troopSrc} alt=""/></span>)}</span>:null})()}
        {u.img?<img className={"mainBattleImg"+(u.name==="王三"?" wangBattleImg":u.name==="馬四"?" maBattleImg":u.name==="羅煞"?" luoshaBattleImg":u.name==="趙德海"?" zhaodehaiBattleImg":u.name==="衙役"?" yamenBattleImg":u.name==="捕快"?" bukuaBattleImg":u.name==="賈萬金"?" jiaBattleImg":u.name==="府衛"||u.name==="守衛"?" countyGuardBattleImg":(u.id==="daoA"||u.id==="daoB")&&battleCtx!=="county"?" banditBattleImg":"")} src={u.img} alt={u.name}/>:<span className="shadowFigure" role="img" aria-label={u.name+"黑色影子"}><i/></span>}
        {u.status&&u.status.length>0&&<span className="statusIcons">{u.status.map(x=><i key={x.kind} title={STATUS_INFO[x.kind].name}>{STATUS_INFO[x.kind].icon}{x.turns}</i>)}</span>}
        {anim?.target===u.id&&<span className={"dmgFloat"+(anim.crit?" crit":"")}>-{anim.dmg}{anim.crit?" 暴擊":""}</span>}
       </button>)}
      </div>
     </div>
     {phase==="lost"&&<div className="defeatGroup"><div className="defeatDeclare" role="status" aria-label={"敗北宣言："+defeatLine}><b>敗北</b><p>{defeatLine}</p></div><div className="overBox"><button onClick={retry}>再戰一回</button><button onClick={retreatToMap}>撤回天下地圖</button></div></div>}
     <div className="battleBottom">
      <div className="charPanel allyPanel singlePanel panelSel" aria-label="我方角色面板">
       {panelAlly&&<div className="singlePanelInner">
        <div className="panelPortrait" aria-hidden="true">{talkPortrait(panelAlly)?<img src={talkPortrait(panelAlly)} alt={panelAlly.name+"對話立繪"}/>:<span className="unitFace">{panelAlly.name[0]}</span>}</div>
        <div className="panelInfo">
         <b className="panelName">{panelAlly.name}</b>
         {formationTroop(panelAlly.id,heroRoutes,heroRouteLocked,heroTroopTier,{grain,gold,chapter,unlocked:heroTroopUnlocked})&&<span className="panelTroop">{HERO_ROUTES[panelAlly.id]?.type}・{formationTroop(panelAlly.id,heroRoutes,heroRouteLocked,heroTroopTier,{grain,gold,chapter,unlocked:heroTroopUnlocked})!.name} ×{militiaCount(panelAlly)}</span>}
         <span className="panelBarLabel">生命 {panelAlly.troop} / {panelAlly.max}{panelAlly.troop<=0?"・已倒下":panelAlly.acted?"・已行動":""}</span>
         <span className="panelHp"><i style={{width:Math.max(0,panelAlly.troop/panelAlly.max*100)+"%"}}/></span>
         {panelAlly.status&&panelAlly.status.length>0&&<span className="panelBarLabel panelStatus">{panelAlly.status.map(x=>STATUS_INFO[x.kind].icon+STATUS_INFO[x.kind].name+x.turns+"回合").join("・")}</span>}
         <span className="panelBarLabel">CD：{routeOf(panelAlly.id)?.active} {skillCdOf(panelAlly)>0?skillCdOf(panelAlly):"可用"}・{routeOf(panelAlly.id)?.third} {thirdCdOf(panelAlly)>0?thirdCdOf(panelAlly):"可用"}</span>
         <button type="button" className="panelAttrBtn" onClick={()=>setAttrUnitId(panelAlly.id)}>屬性</button>
        </div>
       </div>}
      </div>
      <div className="battleCenter">
       {phase==="srpg"&&<p className="battleMsg">{msg}</p>}
       {phase==="srpg"
        ?<div className="acts battleActs">
          <button className="skillBtn skillReady" disabled={!sel||busy||crisis} onClick={mainAttack}><b>{sel?GENERAL_STATS[sel.id]?.normal||"攻擊":"攻擊"}</b><small>攻擊傷害</small></button>
          <button className={"skillBtn"+(sel&&skillCdOf(sel)===0?" skillReady":" skillCd")} disabled={!sel||busy||crisis||skillCdOf(sel)>0||hasStatus(sel,"paralyze")} onClick={useSkill}>{sel?<><b>{routeOf(sel.id)?.active}</b>{skillCdOf(sel)>0?<span className="skillCdNum">{skillCdOf(sel)}</span>:<small>{skillEffect(sel,"active")}</small>}</>:"技能"}</button>
          <button className={"skillBtn"+(sel&&thirdReady(sel)?" skillReady":" skillCd")} disabled={!sel||busy||crisis||!thirdReady(sel)||hasStatus(sel,"paralyze")||hasStatus(sel,"seal")} onClick={useThird}>{sel?<><b>{routeOf(sel.id)?.third}</b>{thirdCdOf(sel)>0?<span className="skillCdNum">{thirdCdOf(sel)}</span>:<small>{skillEffect(sel,"third")}</small>}</>:"—"}</button>
          <button className="skillBtn" disabled={!sel||busy||crisis} onClick={waitUnit}><b>待機</b><small>本回合休息</small></button>
         </div>
        :null}
      </div>
      <div className="charPanel enemyPanel singlePanel panelSel" aria-label="敵方角色面板">
       {panelEnemy&&<div className="singlePanelInner">
        <div className="panelPortrait" aria-hidden="true">{talkPortrait(panelEnemy)?<img src={talkPortrait(panelEnemy)} alt={panelEnemy.name+"對話立繪"}/>:<span className="shadowFigure panelShadow" role="img" aria-label={panelEnemy.name+"黑色影子"}><i/></span>}</div>
        <div className="panelInfo">
         <b className="panelName">{panelEnemy.name}</b>
         {<span className="panelTroop">{statsFor(panelEnemy,battleCtx).heroType||""}・{enemyTroopLabel(panelEnemy,battleCtx)} ×{militiaCount(panelEnemy)}</span>}
         <span className="panelBarLabel">生命 {panelEnemy.troop} / {panelEnemy.max}{panelEnemy.troop<=0?"・已倒下":""}</span>
         <span className="panelHp enemyHp"><i style={{width:Math.max(0,panelEnemy.troop/panelEnemy.max*100)+"%"}}/></span>
         {panelEnemy.status&&panelEnemy.status.length>0&&<span className="panelBarLabel panelStatus">{panelEnemy.status.map(x=>STATUS_INFO[x.kind].icon+STATUS_INFO[x.kind].name+x.turns+"回合").join("・")}</span>}
         <span className="panelBarLabel">CD：{statsFor(panelEnemy,battleCtx).active.split("（")[0]} {skillCdOf(panelEnemy)>0?skillCdOf(panelEnemy):"可用"}{["王三","馬四","羅煞","趙德海","賈萬金"].includes(panelEnemy.name)?`・${panelEnemy.name==="王三"?"火燒連營":panelEnemy.name==="馬四"?"黑風騎襲":panelEnemy.name==="羅煞"?"黑風滅門":panelEnemy.name==="賈萬金"?"斬首令":"滅口令"} ${thirdCdOf(panelEnemy)>0?thirdCdOf(panelEnemy):"可用"}`:""}</span>
         <button type="button" className="panelAttrBtn" onClick={()=>setAttrUnitId(panelEnemy.id)}>屬性</button>
        </div>
       </div>}
      </div>
     </div>
    </div>
   </div>}

   {phase==="map"&&<div className="mapScene" style={{backgroundImage:`url(${mapBgImg})`}}>
    <div className="mapShade">
     <div className="mapHead"><h2>天下地圖・搶佔地為王</h2><div className="resBar"><span>身份：{identity}</span><span>第{CHAPTER_LABEL[chapter]}章節</span><span>推進：{day}</span></div></div>
     <div className="mapField">
      <svg className="mapRoads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
       {[["yuanshan","neighbor"],["neighbor","fort"],["neighbor","county"],...(owned.includes("fort")&&owned.includes("county")?[["fort","city"],["county","city"]]:[])].map(([a,b])=>{
        const A=nodes.find(n=>n.id===a)!,B=nodes.find(n=>n.id===b)!;
        const solid=owned.includes(a)&&owned.includes(b);
        return <path key={a+"-"+b} className={solid?"roadOwned":"roadOpen"} d={`M${A.x} ${A.y} L${B.x} ${B.y}`}/>;
       })}
      </svg>
      {nodes.map(n=>{
       const isOwned=owned.includes(n.id)&&!(n.id==="yuanshan"&&!defeatedWang);
       const routeLocked=!isOwned&&((n.id==="neighbor"&&!defeatedWang)||((n.id==="fort"||n.id==="county")&&!owned.includes("neighbor"))||(n.id==="city"&&!(owned.includes("fort")&&owned.includes("county"))));
       const state=isOwned?"已佔領":routeLocked?(n.id==="city"?"路線未出現，先打敗黑風寨與山河縣":n.id==="neighbor"?"路線鎖定，先守員山村":"路線鎖定，先救青河村"):"敵方佔領，可出征";
       const sceneImg=n.id==="yuanshan"?storyBgImg:n.id==="neighbor"?qingheBgImg:n.id==="fort"?fortBgImg:countyBgImg;
       return <button key={n.id} className={"mapNode mapCard"+(isOwned?" owned":"")+(routeLocked?" locked":"")+(mapSel===n.id?" nodeSel":"")}
        style={{left:n.x+"%",top:n.y+"%"}} onClick={()=>selectNode(n.id)} aria-pressed={mapSel===n.id} aria-label={n.name+"，"+state}>
        <span className="mapCardImg" aria-hidden="true">{sceneImg&&<img src={sceneImg} alt=""/>}{routeLocked&&<i className="mapLock">🔒</i>}<i className="mapCardState">{isOwned?"已佔領":routeLocked?"未解鎖":"可出征"}</i></span><b>{n.name}</b>
       </button>;
      })}
     </div>
     {(()=>{const n=nodes.find(v=>v.id===mapSel);if(!n)return null;
      const isOwned=owned.includes(n.id)&&!(n.id==="yuanshan"&&!defeatedWang);
      const routeLocked=!isOwned&&((n.id==="neighbor"&&!defeatedWang)||((n.id==="fort"||n.id==="county")&&!owned.includes("neighbor"))||(n.id==="city"&&!(owned.includes("fort")&&owned.includes("county"))));
      return <aside className="mapInfo" aria-label={n.name+"資訊"}>
       <button className="mapInfoClose" onClick={()=>setMapSel(null)} aria-label="關閉資訊">×</button>
       <b>{n.name}</b><span className="mapInfoState">{isOwned?"我方已佔領":routeLocked?(n.id==="city"?"路線未出現・先打敗黑風寨與山河縣":n.id==="neighbor"?"路線鎖定・先守員山村":"路線鎖定・先救青河村"):"敵方佔領・可出征"}</span>
       <p>{routeLocked?(n.id==="neighbor"?"路線鎖定：先守員山村，打敗王三後才能救青河村。":n.id==="city"?"路線：員山村→青河村→黑風寨／山河縣兩條路線，兩條都打敗後出現山河城路線。太守賈萬金住山河城太守府，":"路線：員山村→青河村必打第一關不能跳；打完青河村後黑風寨與山河縣分開兩條路線可選擇。先救青河村，青河村成為受保護領地後解鎖黑風寨與山河縣。"):n.info}</p><small>敵人：{n.enemy}</small><small>獎勵：{n.reward}</small><small>{n.desc}・收入 {n.income}</small>
       {!isOwned&&!routeLocked&&<button className="mapGo" onClick={()=>expedition(n.id)}>出征{n.name}</button>}
      </aside>})()}
     {owned.includes("city")&&chapter<2&&<div className="chapterEnd" role="dialog" aria-label="第一章節結束"><h2>第一章節結束</h2><p>山河城暫管，朝廷討伐將至。</p><button onClick={()=>{setChapter(2);setMsg("第二章節開始：兵種二階進化開放，朝廷討伐將至。")}}>開始第二章節</button></div>}<p className="mapMsg">{msg}</p>
     <div className="acts mapActs">
      <button onClick={()=>{setTroopFrom("map");setHeroSel("chen");setPendingRoute(null);setTroopView("heroCodex")}}>角色圖鑑</button>
      <button onClick={()=>{setTroopFrom("map");setCodexRoute("infantry");setCodexSel(0);setTroopView("codex")}}>兵種圖鑑</button>
      <button onClick={()=>{setTroopFrom("map");setHeroSel("chen");setFormationTab("deploy");setTroopView("formation")}}>戰前佈陣</button>
      <button onClick={recruit}>招募民兵<span>民兵+10・糧20金10</span></button>
      <button onClick={harvest} disabled={taxUsed} aria-disabled={taxUsed}>徵收糧稅<span>{taxUsed?"本輪已徵收":"依佔地收糧金"}</span></button>
     </div>
    </div>
   </div>}

   {(phase==="talk"||phase==="story")&&curTalk&&<div className={"talkBar talkOverlay"+(isNarration?" narration":!curTalk.img?" textOnly":"")} onClick={e=>{e.stopPropagation();advanceTalk()}}>
    <button className="skipTalk" onClick={e=>{e.stopPropagation();finishTalk()}}>跳過劇情 ≫</button>
    {!isNarration&&curTalk.img&&<img className={curTalk.name==="陳騰"?"tengTalkImg":""} src={curTalk.img} alt={curTalk.name+"對話立繪"}/>}
    <div className="talkText">{!isNarration&&<b>{curTalk.name}</b>}<p>{curTalk.text}</p><small>{Math.min(talk,talkLines.length-1)+1} / {talkLines.length}　點一下繼續</small></div>
   </div>}
  </div>

  {phase==="explore"&&<div className="panel explorePanel">
   <div><b>陳翔・{identity}</b> 民兵{generals.chen}／李寒鋒弓兵{generals.li}／陳騰步兵{generals.teng}<br/>
   技能：守村一刀+8・寒鋒齊射+8・衝鋒+8</div>
   <div className="exploreHint">{phase==="explore"?"點地面移動・拖動視角・滾輪縮放":"劇情對話中，點對話框繼續"}</div>
  </div>}
  {phase!=="world"&&phase!=="talk"&&phase!=="story"&&phase!=="srpg"&&phase!=="lost"&&phase!=="map"&&<p className="msg">{msg}</p>}
  {saveMenuBox}{confirmModal}{attrBox}{troopBox}{heroCodexBox}
 </div>;
}
