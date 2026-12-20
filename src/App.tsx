import { useState } from "react";
import RpgMode from "./RpgMode";
import {toggleMusic} from "./music";
import {portraitImg} from "./portrait";
import {aluoImg} from "./aluo";
import {mechaImg} from "./mecha";import {tiaotiaoImg} from "./tiaotiao";
import {fusionGif} from "./fusion";
import {aluoFusionGif} from "./aluoFusion";
export default function App(){
 const [mode,setMode]=useState<"home"|"rpg">(()=>localStorage.getItem("mode")==="rpg"?"rpg":"home");const [music,setMusic]=useState(false);const [tab,setTab]=useState("角色圖鑑");const [char,setChar]=useState("陳破軍");const [mecha,setMecha]=useState("狂虎");const [slots,setSlots]=useState(false);const [,force]=useState(0);
 if(mode==="rpg")return <RpgMode onBack={()=>{localStorage.setItem("mode","home");setMode("home")}}/>;
 let save:any=null;try{save=JSON.parse(localStorage.getItem("pojun")||"null")}catch{} let auto:any=null;try{auto=JSON.parse(localStorage.getItem("autosave")||"null")}catch{} const lv=auto?.level||1;const lvName=lv===2?"關卡2・霓虹客棧":"關卡1・都市覺醒";
 return <main className="shell"><section className="panel">
 <div className="hero-title">機甲獸魂</div><div className="kicker">MECHA BEAST SOUL・現代SLG戰棋</div>
 <h1>變身附體，獸魂覺醒</h1>
 <p>陳破軍，現代都市獸魂武裝者。獸甲失控事件後白虎甲覺醒，變身附體追查血衣集團核心陰謀，事因從小到大，無結局持續擴充。</p>
 <p>主角等級 Lv{save?.level??1}｜生命 {save?.hp??120}/{save?.maxHp??120}｜能量 {save?.mp??30}/{save?.maxMp??30}｜{lvName}</p>
 <button className="primary" onClick={()=>{localStorage.setItem("mode","rpg");setMode("rpg")}}>進入{lvName} →</button>{localStorage.getItem("autosave")&&<button className="primary" onClick={()=>{localStorage.setItem("mode","rpg");setMode("rpg")}}>繼續戰鬥紀錄</button>}<button onClick={()=>setSlots(!slots)}>儲存點</button>
 <button onClick={()=>{localStorage.removeItem("pojun");localStorage.removeItem("autosave");localStorage.setItem("mode","rpg");setMode("rpg")}}>重新開始</button>
 <button onClick={()=>{const n=!music;setMusic(n);toggleMusic(n)}}>{music?"音樂：開":"音樂：關"}</button>
 {slots&&<div className="tab-panel"><h2>手動儲存點（10個儲存槽）</h2>{Array.from({length:10},(_,i)=>{let d:any=null;try{d=JSON.parse(localStorage.getItem("slot"+(i+1))||"null")}catch{}return <div key={i} style={{display:"flex",gap:8,alignItems:"center",margin:"8px 0"}}><b>儲存槽{i+1}</b><span style={{flex:1}}>{d?`關卡${d.level||1}・回合${d.turn||1}・${d.time||""}`:"空槽"}</span><button onClick={()=>{const a=localStorage.getItem("autosave");if(a){const o=JSON.parse(a);o.time=new Date().toLocaleString();localStorage.setItem("slot"+(i+1),JSON.stringify(o));force(x=>x+1)}}}>儲存</button><button disabled={!d} onClick={()=>{localStorage.setItem("autosave",localStorage.getItem("slot"+(i+1))||"");localStorage.setItem("mode","rpg");setMode("rpg")}}>讀取</button><button disabled={!d} onClick={()=>{localStorage.removeItem("slot"+(i+1));force(x=>x+1)}}>刪除</button></div>})}</div>}<p>獸甲變身・SLG走格子戰棋・升級成長・關卡擴充</p>
 <div className="home-btns">{["世界觀","角色圖鑑","機甲圖鑑","關卡劇本","技能圖鑑"].map(t=><button key={t} className={tab===t?"primary":""} onClick={()=>setTab(t)}>{t}</button>)}</div>
 {tab==="世界觀"&&<div className="tab-panel"><p>現代文明都市，動物機甲「獸甲」是科技核心。血衣集團操控獸甲核心引發失控，陳破軍白虎甲覺醒變身附體，事因從小到大追查陰謀，無結局持續擴充新關卡。</p></div>}
 {tab==="角色圖鑑"&&<div className="tab-panel"><div className="home-btns">{["陳破軍","阿蘿"].map(c=><button key={c} className={char===c?"primary":""} onClick={()=>setChar(c)}>{c}</button>)}</div>{char==="陳破軍"?<div className="codex-layout"><div className="codex-left"><img src={portraitImg} className="codex-portrait"/><video src={fusionGif} className="codex-fusion" autoPlay muted loop playsInline/></div><div className="codex-info"><div className="codex-name">陳破軍</div><p>狂虎獸魂武裝者・SSR主角・18歲</p><p>生命 ★★★★<br/>攻擊 ★★★★★<br/>移動 3格<br/>能量 30</p><p>技能（共4招）虎爪擊・獸魂斬・虎尾鏈擊・獸魂爆發</p><p>「獸魂覺醒，我的路自己殺出來！」</p></div></div>:<div className="codex-layout"><div className="codex-left"><img src={aluoImg} className="codex-portrait"/><video src={aluoFusionGif} className="codex-fusion" autoPlay muted loop playsInline/></div><div className="codex-info"><div className="codex-name">阿蘿</div><p>跳跳獸魂武裝者・關卡2新同伴・16歲</p><p>生命 ★★★<br/>攻擊 ★★★<br/>移動 4格<br/>能量 25</p><p>技能：兔跳踢・雷達掃描・月光治療・兔甲變身</p><p>身世：霓虹客棧偵察員，掌握血衣集團核心線索。</p></div></div>}</div>}
 {tab==="機甲圖鑑"&&<div className="tab-panel"><button className={mecha==="狂虎"?"primary":""} onClick={()=>setMecha("狂虎")}>狂虎</button> <button className={mecha==="跳跳"?"primary":""} onClick={()=>setMecha("跳跳")}>跳跳</button><div className="codex-layout"><img src={mecha==="跳跳"?tiaotiaoImg:mechaImg} className="codex-portrait"/><div className="codex-info"><div className="codex-name">{mecha}</div>{mecha==="跳跳"?<p>兔子動物機甲・阿蘿專屬<br/>粉白可愛，長耳雷達，圓尾能量燈<br/>移動 4格<br/>技能：兔跳踢、雷達掃描、月光治療</p>:<p>白虎動物機甲・陳破軍專屬<br/>尚未穿上，變身附體合體<br/>攻擊 ★★★★★ 防禦 ★★★★ 速度 ★★★★ 移動 3格<br/>武器：虎爪、虎尾鏈、獸魂核心</p>}</div></div></div>}
 {tab==="關卡劇本"&&<div className="tab-panel"><button className="primary" onClick={()=>{localStorage.setItem("mode","rpg");setMode("rpg")}}>挑選關卡1・都市覺醒</button> <button onClick={()=>{localStorage.setItem("mode","rpg");setMode("rpg")}}>挑選關卡2・霓虹客棧</button><p>關卡1都市覺醒：獸甲失控救人，噬血鬣狗逃走留標誌。<br/>關卡2霓虹客棧：阿蘿線索，狂血狼夜襲奪核心。<br/>關卡3競技擂台：核心黑市，猩甲守擂。<br/>關卡4峽谷工廠：量產失控核心，蛇甲機關。<br/>關卡5獸甲基地：犀甲試煉，學獸魂爆發。<br/>關卡6血衣大樓：奪名單，蝠甲阻攔。<br/>關卡7首都決戰：龍甲決戰，首腦逃走，新獸魂訊號，持續擴充。</p></div>}
 {tab==="技能圖鑑"&&<div className="tab-panel"><p>虎爪擊（1格）、獸魂斬（直線2格）、虎尾鏈擊（拉敵人）、獸魂爆發（變身強化），共4招。</p></div>}
 </section></main>}
