import { useState } from "react";
import RpgMode from "./RpgMode";
export default function App(){
 const [mode,setMode]=useState<"home"|"rpg">("home");
 if(mode==="rpg")return <RpgMode onBack={()=>setMode("home")}/>;
 let save:any=null;try{save=JSON.parse(localStorage.getItem("pojun")||"null")}catch{}
 return <main className="shell"><section className="panel">
 <div className="kicker">破軍行 POJUN XING・武俠RPG</div>
 <h1>斷刀少年，熱血江湖</h1>
 <p>陳破軍，邊關將門之後。父親戰死被誣通敵，陳家被抄，他持父親斷刀與半塊兵符下山，查冤案、闖江湖、戰群雄。</p>
 <p>主角等級 Lv{save?.level??1}｜生命 {save?.hp??120}/{save?.maxHp??120}｜內力 {save?.mp??30}/{save?.maxMp??30}｜第一章・斷刀覺醒</p>
 <button className="primary" onClick={()=>setMode("rpg")}>進入第一章・斷刀覺醒 →</button>
 <button onClick={()=>{localStorage.removeItem("pojun");setMode("rpg")}}>重新開始</button>
 <p>破軍刀法・回合制戰鬥・升級成長・江湖章節</p>
 </section></main>}
