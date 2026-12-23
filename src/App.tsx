import {useState} from "react";
import {img as heroImg} from "./chenxiang";
import {enemyImg} from "./enemy";
import {bgOutImg} from "./bgOut";
import {bgInImg} from "./bgIn";
const scenes=[{name:"員山村外",img:bgOutImg},{name:"員山村內",img:bgInImg}];
export default function App(){
 const [scene,setScene]=useState(1);const [battle,setBattle]=useState(false);const [pos,setPos]=useState({x:1,y:8});const [enemyPos]=useState({x:7,y:2});const [sel,setSel]=useState(false);
 const [heroTroop,setHeroTroop]=useState(50);const [enemyTroop,setEnemyTroop]=useState(80);const [turn,setTurn]=useState(1);
 const [buff,setBuff]=useState(0);const [guard,setGuard]=useState(false);const [msg,setMsg]=useState("點陳翔選取，藍格SLG移動，靠近王三戰鬥");const [over,setOver]=useState("");
 const near=scene===0&&enemyTroop>0&&Math.abs(pos.x-enemyPos.x)+Math.abs(pos.y-enemyPos.y)<=1;
 const move=(cx:number,cy:number)=>{if(over||battle)return;if(cx===pos.x&&cy===pos.y){setSel(!sel);setMsg(sel?"取消選取":"選取陳翔，藍格為移動範圍");return}if(!sel){setMsg("先點陳翔，再點藍格移動");return}if(Math.abs(cx-pos.x)+Math.abs(cy-pos.y)>3){setMsg("超出移動範圍（3格）");return}if(scene===0&&cx===enemyPos.x&&cy===enemyPos.y){setMsg("王三所在格不能進入，走到旁邊戰鬥");return}setPos({x:cx,y:cy});setSel(false);if(scene===0&&enemyTroop>0&&Math.abs(cx-enemyPos.x)+Math.abs(cy-enemyPos.y)<=1){setBattle(true);setMsg("遇到王三，進入戰鬥畫面")}else setMsg("陳翔移動到格子 "+(cx+1)+","+(cy+1))};
 const enemyTurn=(et:number)=>{if(et<=0){setBattle(false);setMsg("勝利：擊退王三，回到村外場景");return}const dmg=guard?4:8;const ht=heroTroop-dmg;setHeroTroop(ht);setGuard(false);setTurn(turn+1);if(ht<=0)setOver("失敗：民兵潰散");else setMsg(`王三反擊，民兵-${dmg}`)};
 const act=(k:string)=>{if(over||!battle)return;if(k==="振奮軍心"){setBuff(10);setMsg("振奮軍心！下次揮刀+10");enemyTurn(enemyTroop);return}if(k==="結陣"){setGuard(true);setMsg("結陣，本回合受傷減半");enemyTurn(enemyTroop);return}if(k==="待機"){enemyTurn(enemyTroop);return}const dmg=12+buff;setBuff(0);const et=enemyTroop-dmg;setEnemyTroop(et);setMsg(`揮刀命中，盜賊-${dmg}`);setTimeout(()=>enemyTurn(et),350)};
 const restart=()=>{setScene(1);setBattle(false);setPos({x:1,y:8});setSel(false);setHeroTroop(50);setEnemyTroop(80);setTurn(1);setBuff(0);setOver("");setMsg("重新開始")};
 return <div className="wrap"><header><h1>亂世英雄</h1><span>大曜王朝・RPG</span><span>{scenes[scene].name}・回合{turn}</span><button onClick={restart}>重新開始</button></header>
 <div className="sceneBtns">{scenes.map((s,i)=><button key={s.name} className={i===scene?"on":""} onClick={()=>{setScene(i);setMsg("場景更換："+s.name)}}>{s.name}</button>)}</div>
 <div className="board" style={{backgroundImage:`url(${scenes[scene].img})`}}>{Array.from({length:100},(_,i)=>{const cx=i%10,cy=Math.floor(i/10);const reach=sel&&Math.abs(cx-pos.x)+Math.abs(cy-pos.y)<=3&&!(cx===pos.x&&cy===pos.y);return <div key={i} className={"gridcell"+(reach?" reach":"")} style={{left:cx*10+"%",top:cy*10+"%"}} onClick={()=>move(cx,cy)}/>})}
  <div className="unit hero-unit" style={{left:(pos.x*10+5)+"%",top:(pos.y*10+5)+"%"}}><img src={heroImg}/><b className="troop blue">民兵 {Math.max(0,heroTroop)}</b></div>
  {scene===0&&enemyTroop>0&&<div className="unit" style={{left:(enemyPos.x*10+5)+"%",top:(enemyPos.y*10+5)+"%"}}><img src={enemyImg}/><b className="troop red">盜賊 {Math.max(0,enemyTroop)}</b></div>}
  {battle&&<div className="battle"><h2>戰鬥畫面・回合{turn}</h2><div className="battleUnits"><div className="unit hero-unit static"><img src={heroImg}/><b className="troop blue">民兵 {Math.max(0,heroTroop)}</b></div><b className="vs">VS</b><div className="unit static"><img src={enemyImg}/><b className="troop red">盜賊 {Math.max(0,enemyTroop)}</b></div></div><div className="acts">{["揮刀","振奮軍心","結陣","待機"].map(k=><button key={k} onClick={()=>act(k)}>{k}</button>)}</div><p>{msg}</p></div>}{over&&<div className="over">{over}<button onClick={restart}>再來</button></div>}
 </div>
 <div className="panel"><div><b>陳翔</b> 主動：振奮軍心（下次揮刀+10）<br/>被動：天下興亡，匹夫有責（兵力低不潰逃）</div>
 <div className="acts">{["揮刀","振奮軍心","結陣","待機"].map(k=><button key={k} disabled={!battle||!!over} onClick={()=>act(k)}>{k}</button>)}</div></div>
 <p className="msg">{msg}{scene===0&&!battle?"（走近王三進入戰鬥）":""}</p></div>}
