import { useState } from "react";
import RpgMode from "./RpgMode";
import {cover} from "./cover";
import {toggleMusic} from "./music";
import {masterImg} from "./master";
export default function App(){
 const [mode,setMode]=useState<"home"|"rpg">("home");const [music,setMusic]=useState(false);
 if(mode==="rpg")return <RpgMode onBack={()=>setMode("home")}/>;
 let save:any=null;try{save=JSON.parse(localStorage.getItem("pojun")||"null")}catch{}
 return <main className="shell"><section className="panel">
 <img src={cover} alt="破軍行封面" style={{width:"100%",height:"auto",display:"block",borderRadius:"8px"}}/><div className="kicker">破軍行 POJUN XING・武俠RPG</div>
 <h1>變身附體，獸魂覺醒</h1>
 <p>陳破軍，邊關將門之後。父親戰死被誣通敵，陳家被抄，他持父親斷刀與半塊兵符下山，查冤案、闖江湖、戰群雄。</p>
 <p>主角等級 Lv{save?.level??1}｜生命 {save?.hp??120}/{save?.maxHp??120}｜能量 {save?.mp??30}/{save?.maxMp??30}｜關卡1・都市覺醒</p>
 <button className="primary" onClick={()=>setMode("rpg")}>進入關卡1・都市覺醒 →</button>
 <button onClick={()=>{localStorage.removeItem("pojun");setMode("rpg")}}>重新開始</button>
 <button onClick={()=>{const n=!music;setMusic(n);toggleMusic(n)}}>{music?"音樂：開":"音樂：關"}</button>
 <p>破軍刀法・回合制戰鬥・升級成長・江湖章節</p>
 <details><summary>世界觀</summary><p>大衡末年，鎮北將軍陳鎮山戰死被誣通敵，陳家被抄。丐幫、唐門、少林、血衣大樓、錦衣衛五大勢力崛起，陳破軍持斷刀與半塊兵符下山查冤案。地圖：現代都市→青石鎮→競技擂台→峽谷工廠→獸甲基地→血衣大樓→首都。</p></details>
 <details><summary>角色圖鑑</summary><img src={masterImg} alt="陳破軍母圖" style={{width:"100%",borderRadius:"8px"}}/><p>陳破軍・18歲・破軍白虎甲・變身附體<br/>技能：虎爪擊、獸魂斬、虎尾鏈擊、獸魂爆發（共4招）<br/>戰棋3頭身Q版，對話半身立繪，新角色統一以此母圖為參考。</p></details>
 <details><summary>關卡劇本</summary><p>第一章斷刀覺醒：護村夜戰，指揮官揭身世，鐵鏈覺醒。<br/>第二章霓虹客棧：丐幫阿蘿、錦衣衛夜襲。<br/>第三章競技擂台：連勝三場，唐門暗器。<br/>第四章峽谷工廠：機關毒霧，父親舊部。<br/>第五章獸甲基地：銅人陣，學鎮山訣。<br/>第六章血衣大樓：奪冤案證據，戰樓主。<br/>第七章首都：兵符合一，洗冤決戰，結局抉擇。</p></details>
 <details><summary>武功圖鑑</summary><p>虎爪擊、獸魂斬（Lv1）、連鎖爪擊（Lv3）、熱血爆發（Lv5）、斷浪一刀（Lv8）</p></details>
 </section></main>}
