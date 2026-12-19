import { useState } from "react";
import RpgMode from "./RpgMode";
import {cover} from "./cover";
import {toggleMusic} from "./music";
export default function App(){
 const [mode,setMode]=useState<"home"|"rpg">("home");const [music,setMusic]=useState(false);
 if(mode==="rpg")return <RpgMode onBack={()=>setMode("home")}/>;
 let save:any=null;try{save=JSON.parse(localStorage.getItem("pojun")||"null")}catch{}
 return <main className="shell"><section className="panel">
 <img src={cover} alt="破軍行封面" style={{width:"100%",height:"auto",display:"block",borderRadius:"8px"}}/><div className="kicker">破軍行 POJUN XING・武俠RPG</div>
 <h1>變身附體，獸魂覺醒</h1>
 <p>陳破軍，邊關將門之後。父親戰死被誣通敵，陳家被抄，他持父親斷刀與半塊兵符下山，查冤案、闖江湖、戰群雄。</p>
 <p>主角等級 Lv{save?.level??1}｜生命 {save?.hp??120}/{save?.maxHp??120}｜內力 {save?.mp??30}/{save?.maxMp??30}｜第一章・斷刀覺醒</p>
 <button className="primary" onClick={()=>setMode("rpg")}>進入第一章・斷刀覺醒 →</button>
 <button onClick={()=>{localStorage.removeItem("pojun");setMode("rpg")}}>重新開始</button>
 <button onClick={()=>{const n=!music;setMusic(n);toggleMusic(n)}}>{music?"音樂：開":"音樂：關"}</button>
 <p>破軍刀法・回合制戰鬥・升級成長・江湖章節</p>
 <details><summary>世界觀</summary><p>大衡末年，鎮北將軍陳鎮山戰死被誣通敵，陳家被抄。丐幫、唐門、少林、血衣樓、錦衣衛五大勢力崛起，陳破軍持斷刀與半塊兵符下山查冤案。地圖：員山村→青石鎮→洛陽擂台→唐門蜀道→少林寺→血衣樓→京城皇宮。</p></details>
 <details><summary>章節劇本</summary><p>第一章斷刀覺醒：護村夜戰，母親揭身世，鐵鏈覺醒。<br/>第二章青石鎮客棧：丐幫阿蘿、錦衣衛夜襲。<br/>第三章洛陽擂台：連勝三場，唐門暗器。<br/>第四章唐門蜀道：機關毒霧，父親舊部。<br/>第五章少林寺：銅人陣，學鎮山訣。<br/>第六章血衣樓：奪冤案證據，戰樓主。<br/>第七章京城皇宮：兵符合一，洗冤決戰，結局抉擇。</p></details>
 <details><summary>武功圖鑑</summary><p>劈砍、破軍斬（Lv1）、疾風連斬（Lv3）、熱血爆發（Lv5）、斷浪一刀（Lv8）</p></details>
 </section></main>}
