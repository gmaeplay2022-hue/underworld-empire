import { useState } from "react";
import RpgMode from "./RpgMode";
import {toggleMusic} from "./music";
import {masterImg} from "./master";
export default function App(){
 const [mode,setMode]=useState<"home"|"rpg">("home");const [music,setMusic]=useState(false);
 if(mode==="rpg")return <RpgMode onBack={()=>setMode("home")}/>;
 let save:any=null;try{save=JSON.parse(localStorage.getItem("pojun")||"null")}catch{}
 return <main className="shell"><section className="panel">
 <div className="hero-title">機甲獸魂</div><div className="kicker">MECHA BEAST SOUL・現代SLG戰棋</div>
 <h1>變身附體，獸魂覺醒</h1>
 <p>陳破軍，現代都市獸甲駕駛員。獸甲失控事件後白虎甲覺醒，變身附體追查血衣集團核心陰謀，事因從小到大，無結局持續擴充。</p>
 <p>主角等級 Lv{save?.level??1}｜生命 {save?.hp??120}/{save?.maxHp??120}｜能量 {save?.mp??30}/{save?.maxMp??30}｜關卡1・都市覺醒</p>
 <button className="primary" onClick={()=>setMode("rpg")}>進入關卡1・都市覺醒 →</button>
 <button onClick={()=>{localStorage.removeItem("pojun");setMode("rpg")}}>重新開始</button>
 <button onClick={()=>{const n=!music;setMusic(n);toggleMusic(n)}}>{music?"音樂：開":"音樂：關"}</button>
 <p>獸甲變身・SLG走格子戰棋・升級成長・關卡擴充</p>
 <details><summary>世界觀</summary><p>現代文明都市，動物機甲「獸甲」是科技核心。血衣集團操控獸甲核心引發失控，陳破軍白虎甲覺醒變身附體，事因從小到大追查陰謀，無結局持續擴充新關卡。</p></details>
 <details><summary>角色圖鑑</summary><img src={masterImg} alt="陳破軍母圖" style={{width:"100%",borderRadius:"8px"}}/><p>陳破軍・18歲・破軍白虎甲・變身附體<br/>技能：虎爪擊、獸魂斬、虎尾鏈擊、獸魂爆發（共4招）<br/>戰棋3頭身Q版，對話半身立繪，新角色統一以此母圖為參考。</p></details>
 <details><summary>關卡劇本</summary><p>關卡1都市覺醒：獸甲失控救人，鬣狗甲逃走留標誌。<br/>關卡2霓虹客棧：阿蘿線索，狼甲夜襲奪核心。<br/>關卡3競技擂台：核心黑市，猩甲守擂。<br/>關卡4峽谷工廠：量產失控核心，蛇甲機關。<br/>關卡5獸甲基地：犀甲試煉，學獸魂爆發。<br/>關卡6血衣大樓：奪名單，蝠甲阻攔。<br/>關卡7首都決戰：龍甲決戰，首腦逃走，新獸魂訊號，持續擴充。</p></details>
 <details><summary>技能圖鑑</summary><p>虎爪擊（1格）、獸魂斬（直線2格）、虎尾鏈擊（拉敵人）、獸魂爆發（變身強化），共4招。</p></details>
 </section></main>}
