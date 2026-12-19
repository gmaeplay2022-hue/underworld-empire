import {useState} from "react";
import {portraitImg} from "./portrait";
import {mechaImg} from "./mecha";
import {dirs} from "./dirs";
import {transformedImg} from "./transformed";
import {fusionGif} from "./fusion";
export default function RpgMode({onBack}:{onBack:()=>void}){
 const [hero,setHero]=useState({x:1,y:4,hp:120});const [enemy,setEnemy]=useState({x:6,y:1,hp:90});
 const [sel,setSel]=useState(false);const [msg,setMsg]=useState("關卡1都市覺醒：獸甲失控，點陳破軍移動，藍格移動、紅格攻擊鬣狗甲。");
 const [turn,setTurn]=useState(1);const [acted,setActed]=useState(false);const [origin,setOrigin]=useState({x:1,y:4});const [fusion,setFusion]=useState(false);const [transformed,setTransformed]=useState(false);const [dir,setDir]=useState("down");const [skill,setSkill]=useState("");
 const dist=(a:any,b:any)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
 function cell(x:number,y:number){
  if(x===enemy.x&&y===enemy.y){if(sel&&dist(hero,enemy)<=2){const hp=enemy.hp-25;setEnemy({...enemy,hp});setMsg(hp<=0?"鬣狗甲擊退，留下血衣標誌，事因擴大！":"虎爪擊命中，敵人生命 "+hp);setSel(false);enemyTurn()}else setMsg("敵人鬣狗甲，先移動靠近再攻擊");return}
  if(sel&&dist(origin,{x,y})<=3&&dist(hero,{x,y})>0){setDir(x>hero.x?"right":x<hero.x?"left":y>hero.y?"down":"up");setHero({...hero,x,y});setActed(true);setMsg("本回合已移動一次，點敵人攻擊或結束回合");setSel(false)}
 }
 function enemyTurn(){setTimeout(()=>{setEnemy(e=>{if(dist(e,hero)<=1)return e;let nx=e.x,ny=e.y;if(Math.abs(hero.x-e.x)>=Math.abs(hero.y-e.y))nx+=hero.x>e.x?1:-1;else ny+=hero.y>e.y?1:-1;if(nx===hero.x&&ny===hero.y)return e;return{...e,x:nx,y:ny}});setHero(h=>({...h,hp:Math.max(1,h.hp-10)}));setTurn(t=>t+1);setActed(false);setOrigin({x:hero.x,y:hero.y});setMsg("敵人回合攻擊，停在相鄰格，輪到你")},600)}
 return <main className="shell"><section className="panel">
 <div className="slg-top"><span>回合 {turn}｜勝利：擊退鬣狗甲</span><button onClick={enemyTurn}>結束回合</button><button onClick={onBack}>返回首頁</button></div>
 <div className="slg-board">{Array.from({length:48},(_,i)=>{const x=i%8,y=Math.floor(i/8);const move=sel&&dist(origin,{x,y})<=3&&dist(hero,{x,y})>0;const atk=sel&&x===enemy.x&&y===enemy.y;
  return <div key={i} onClick={()=>cell(x,y)} className={"slg-cell"+(move?" move":"")+(atk?" atk":"")}>
   {x===hero.x&&y===hero.y&&<div onClick={e=>{e.stopPropagation();setSel(true);setMsg("陳破軍移動3格，點藍格移動")}} className="unit"><img src={transformed?transformedImg:dirs.down}/><span>{transformed?"狂虎":"陳破軍"} {hero.hp}</span></div>}
   {x===enemy.x&&y===enemy.y&&enemy.hp>0&&<div className="unit enemy"><img src={mechaImg}/><span>鬣狗甲 {enemy.hp}</span></div>}
  </div>})}</div>
 {enemy.hp<=0&&<div className="tab-panel"><h2>勝利！擊退鬣狗甲</h2><p>獎勵經驗+50，留下血衣標誌，關卡2霓虹客棧解鎖。</p><button onClick={onBack}>返回首頁</button></div>}
 {skill&&<div className="fusion-overlay"><div className="tab-panel"><h2>確認使用技能：{skill}</h2><p>確定施放或取消，不消耗回合。</p><button className="primary" onClick={()=>{const k=skill;setSkill("");if(k==="獸魂爆發"&&!transformed){setFusion(true);setTransformed(true);setTimeout(()=>setFusion(false),10000)}setSel(true);setMsg(k+"已確定，請選取紅格敵人攻擊，範圍外先移動靠近")}}>確定使用</button> <button onClick={()=>setSkill("")}>取消</button></div></div>}
 {fusion&&<div className="fusion-overlay"><img src={fusionGif} alt="合體動畫"/></div>}
 <div className="slg-bottom"><img src={portraitImg} className="slg-face"/><div>{msg}<br/>陳破軍 Lv1 生命{hero.hp}/120 能量30/30</div>
 <div className="slg-skills">{["虎爪擊","獸魂斬","虎尾鏈","獸魂爆發"].map(k=><button key={k} onClick={()=>setSkill(k)}>{k}</button>)}</div></div>
 </section></main>}
