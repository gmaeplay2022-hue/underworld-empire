import {useState} from "react";
import {portraitImg} from "./portrait";
import {enemyImg} from "./enemy";
import {hyenaImg} from "./hyena";
import {heroTalkImg} from "./heroTalk";
import {bg1Img} from "./bg1";
import {kuangTalkImg} from "./kuangTalk";
import {dirs} from "./dirs";
import {transformedImg} from "./transformed";
import {aluoUnit} from "./aluoUnit";
import {fusionGif} from "./fusion";
export default function RpgMode({onBack}:{onBack:()=>void}){
 const [hero,setHero]=useState({x:1,y:4,hp:120});const [enemy,setEnemy]=useState({x:6,y:1,hp:90});
 const [sel,setSel]=useState(false);const [msg,setMsg]=useState("關卡1都市覺醒：獸甲失控，點陳破軍移動，藍格移動、紅格攻擊鬣狗甲。");
 const [turn,setTurn]=useState(1);const [level,setLevel]=useState(1);const [acted,setActed]=useState(false);const [origin,setOrigin]=useState({x:1,y:4});const [fusion,setFusion]=useState(false);const [transformed,setTransformed]=useState(false);const [dir,setDir]=useState("down");const [skill,setSkill]=useState("");const [pending,setPending]=useState("");const [energy,setEnergy]=useState(30);const [aluo,setAluo]=useState({x:1,y:5,hp:90});const [aluoSel,setAluoSel]=useState(false);const [aluoOrigin,setAluoOrigin]=useState({x:1,y:5});const [aluoMoved,setAluoMoved]=useState(false);const [ask,setAsk]=useState("");const [talk,setTalk]=useState(0);
 const dist=(a:any,b:any)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
 function cell(x:number,y:number){
  if(aluoSel&&dist(aluoOrigin,{x,y})<=4&&dist(aluo,{x,y})>0&&!(x===hero.x&&y===hero.y)&&!(x===enemy.x&&y===enemy.y)){setAluo({...aluo,x,y});setAluoSel(false);setAsk("阿蘿");setMsg("阿蘿行動決定：第一段：選技能或待機？第二段確認結束才灰暗");return}
  if(x===enemy.x&&y===enemy.y&&enemy.hp>0){
   if(!pending){setMsg("已選取敵人鬣狗甲，請選技能再決定施放");return}
   const k=pending;const d=dist(hero,enemy);const straight=hero.x===enemy.x||hero.y===enemy.y;
   const ok=k==="虎爪擊"?d<=1:k==="獸魂斬"?(straight&&d<=2):k==="虎尾鏈"?d<=2:false;
   if(!ok){setMsg(k+"範圍不足，先移動靠近");return}
   const cost=k==="獸魂斬"?10:k==="虎尾鏈"?12:0;
   if(energy<cost){setMsg("能量不足");return}
   setEnergy(e=>e-cost);
   const dmg=(k==="虎爪擊"?25:k==="獸魂斬"?35:20)+(transformed?10:0);
   const hp=enemy.hp-dmg;
   let ex=enemy.x,ey=enemy.y;
   if(k==="虎尾鏈"&&d>1){ex+=hero.x>enemy.x?1:hero.x<enemy.x?-1:0;if(ex===enemy.x)ey+=hero.y>enemy.y?1:-1}
   setEnemy({x:ex,y:ey,hp});setPending("");setSel(false);
   setMsg(hp<=0?"鬣狗甲擊退，留下血衣標誌！":k+"命中傷害"+dmg+"，敵人生命"+hp);
   if(hp>0)enemyTurn();return}
  if(sel&&dist(origin,{x,y})<=3&&dist(hero,{x,y})>0&&!(x===enemy.x&&y===enemy.y)&&!(level===2&&x===aluo.x&&y===aluo.y)){setHero({...hero,x,y});setAsk("陳破軍");setMsg("陳破軍行動決定：第一段：選技能或待機？第二段確認結束才灰暗");setSel(false)}
 }
 localStorage.setItem("autosave",JSON.stringify({level,turn,hero,aluo,enemy,energy,transformed}));
 function enemyTurn(){setTimeout(()=>{setEnemy(e=>{if(dist(e,hero)<=1)return e;let nx=e.x,ny=e.y;if(Math.abs(hero.x-e.x)>=Math.abs(hero.y-e.y))nx+=hero.x>e.x?1:-1;else ny+=hero.y>e.y?1:-1;if(nx===hero.x&&ny===hero.y)return e;return{...e,x:nx,y:ny}});if(dist(enemy,hero)<=1)setHero(h=>({...h,hp:Math.max(0,h.hp-10)}));setTurn(t=>t+1);setActed(false);setAluoMoved(false);setAluoOrigin({x:aluo.x,y:aluo.y});setOrigin({x:hero.x,y:hero.y});setMsg("敵人回合攻擊，停在相鄰格，輪到你")},600)}
 return <main className="shell"><section className="panel">
 <div className="slg-top"><span>關卡{level}｜回合 {turn}｜勝利：擊退{level===1?"鬣狗甲":"狼甲追兵"}</span><button onClick={enemyTurn}>結束回合</button><button onClick={()=>{const d=localStorage.getItem("autosave")||"{}";const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([d],{type:"application/json"}));a.download="機甲獸魂儲存點.json";a.click()}}>匯出儲存</button><label className="save-btn">匯入儲存<input style={{display:"none"}} type="file" accept=".json" onChange={e=>{const f=e.target.files?.[0];if(f)f.text().then(t=>{localStorage.setItem("autosave",t);try{const d=JSON.parse(t);if(d.level)setLevel(d.level);if(d.turn)setTurn(d.turn);if(d.hero)setHero(d.hero);if(d.aluo)setAluo(d.aluo);if(d.enemy)setEnemy(d.enemy);if(d.energy!==undefined)setEnergy(d.energy);setTransformed(!!d.transformed);setMsg("匯入儲存點完成，已還原")}catch{setMsg("匯入失敗，檔案錯誤")}})}}/></label><button onClick={onBack}>返回首頁</button></div>
 <div className="slg-board">{Array.from({length:48},(_,i)=>{const x=i%8,y=Math.floor(i/8);const move=(sel&&dist(origin,{x,y})<=3&&dist(hero,{x,y})>0)||(aluoSel&&dist(aluoOrigin,{x,y})<=4&&dist(aluo,{x,y})>0);const atk=sel&&x===enemy.x&&y===enemy.y;
  return <div key={i} onClick={()=>cell(x,y)} className={"slg-cell"+(move?" move":"")+(atk?" atk":"")}>
   {x===hero.x&&y===hero.y&&<div onClick={e=>{e.stopPropagation();if(!acted)setSel(true);setMsg(acted?"陳破軍已結束行動，灰暗待機":"陳破軍移動3格，點藍格移動")}} className={"unit"+(acted?" done":"")}><span className="hpbar"><i style={{width:(hero.hp/120*100)+"%"}}/></span><img src={transformed?transformedImg:dirs.down}/><span>{transformed?"狂虎":"陳破軍"} {hero.hp}</span></div>}
   {level===2&&x===5&&y===0&&<div className="unit"><span className="hpbar enemy-hp"><i style={{width:"100%"}}/></span><img src={enemyImg}/><span>鼠甲小兵 50</span></div>}
   {level===2&&x===7&&y===2&&<div className="unit"><span className="hpbar enemy-hp"><i style={{width:"100%"}}/></span><img src={enemyImg}/><span>鴉甲小兵 45</span></div>}
   {level===2&&x===aluo.x&&y===aluo.y&&<div onClick={e=>{e.stopPropagation();if(!aluoMoved){setAluoSel(true);setSel(false)};setMsg("阿蘿移動4格，點藍格移動")}} className={"unit"+(aluoMoved?" done":"")}><span className="hpbar"><i style={{width:"100%"}}/></span><img src={aluoUnit}/><span>阿蘿 90</span></div>}
   {x===enemy.x&&y===enemy.y&&enemy.hp>0&&<div className="unit enemy"><span className="hpbar enemy-hp"><i style={{width:(enemy.hp/90*100)+"%"}}/></span><img src={enemyImg}/><span>{level===1?"鬣狗甲":"狼甲BOSS"} {enemy.hp}</span></div>}
  </div>})}</div>
 {enemy.hp<=0&&<div className="fusion-overlay"><div className="tab-panel"><h2>勝利！擊退鬣狗甲</h2><p>陳破軍：鬣狗甲逃了，留下血衣標誌。父親的線索，我一定追到底！獎勵經驗+50</p><button className="primary" onClick={()=>{setLevel(2);setEnemy({x:6,y:1,hp:120});setHero({x:1,y:4,hp:120});setOrigin({x:1,y:4});setTurn(1);setEnergy(30);setTransformed(false);setMsg("關卡2霓虹客棧：鼠甲小兵、鴉甲小兵、狼甲追兵BOSS共3位敵人，擊退全部")}}>進入關卡2・霓虹客棧</button> <button onClick={onBack}>返回首頁</button></div></div>}
 {skill&&<div className="fusion-overlay"><div className="tab-panel"><h2>確認使用技能：{skill}</h2><p>確定施放或取消，不消耗回合。</p><button className="primary" onClick={()=>{const k=skill;setSkill("");if(k==="獸魂爆發"){if(!transformed){setFusion(true);setTransformed(true);setTimeout(()=>setFusion(false),10000)}setMsg("獸魂爆發變身狂虎型態，不需選敵人")}else{setPending(k);setMsg("已選取敵人，決定施放"+k+"：點敵人施放，或選其他技能取消")}}}>確定使用</button> <button onClick={()=>setSkill("")}>取消</button></div></div>}
 {talk<6&&level===1&&<div className="fusion-overlay"><div className="tab-panel" style={{backgroundImage:`url(${bg1Img})`,backgroundSize:"cover",backgroundPosition:"center"}}><div style={{display:"flex",gap:12,alignItems:"flex-end",justifyContent:"space-between"}}><img src={heroTalkImg} style={{width:"30%",opacity:[[" ","雨夜都市獸甲失控，陳破軍救人，父親遺留吊墜狂虎核心覺醒。"],["陳破軍","吊墜在發光…這是父親留下的？"],["狂虎","破軍，我是狂虎，獸魂覺醒，我來保護你！"],["陳破軍","狂虎，變身附體，一起戰鬥！"],["鬣狗甲","核心交出來！"],["陳破軍","想搶核心，先過我這關！"]][talk][0]===" "||[[" ","雨夜都市獸甲失控，陳破軍救人，父親遺留吊墜狂虎核心覺醒。"],["陳破軍","吊墜在發光…這是父親留下的？"],["狂虎","破軍，我是狂虎，獸魂覺醒，我來保護你！"],["陳破軍","狂虎，變身附體，一起戰鬥！"],["鬣狗甲","核心交出來！"],["陳破軍","想搶核心，先過我這關！"]][talk][1].includes("吊墜在發光")?0:1,filter:[[" ","雨夜都市獸甲失控，陳破軍救人，父親遺留吊墜狂虎核心覺醒。"],["陳破軍","吊墜在發光…這是父親留下的？"],["狂虎","破軍，我是狂虎，獸魂覺醒，我來保護你！"],["陳破軍","狂虎，變身附體，一起戰鬥！"],["鬣狗甲","核心交出來！"],["陳破軍","想搶核心，先過我這關！"]][talk][0]==="陳破軍"?"brightness(1.2)":"brightness(.5)"}}/><img src={[[" ","雨夜都市獸甲失控，陳破軍救人，父親遺留吊墜狂虎核心覺醒。"],["陳破軍","吊墜在發光…這是父親留下的？"],["狂虎","破軍，我是狂虎，獸魂覺醒，我來保護你！"],["陳破軍","狂虎，變身附體，一起戰鬥！"],["鬣狗甲","核心交出來！"],["陳破軍","想搶核心，先過我這關！"]][talk][0]==="狂虎"?kuangTalkImg:hyenaImg} style={{width:"30%",opacity:[[" ","雨夜都市獸甲失控，陳破軍救人，父親遺留吊墜狂虎核心覺醒。"],["陳破軍","吊墜在發光…這是父親留下的？"],["狂虎","破軍，我是狂虎，獸魂覺醒，我來保護你！"],["陳破軍","狂虎，變身附體，一起戰鬥！"],["鬣狗甲","核心交出來！"],["陳破軍","想搶核心，先過我這關！"]][talk][0]===" "||[[" ","雨夜都市獸甲失控，陳破軍救人，父親遺留吊墜狂虎核心覺醒。"],["陳破軍","吊墜在發光…這是父親留下的？"],["狂虎","破軍，我是狂虎，獸魂覺醒，我來保護你！"],["陳破軍","狂虎，變身附體，一起戰鬥！"],["鬣狗甲","核心交出來！"],["陳破軍","想搶核心，先過我這關！"]][talk][1].includes("吊墜在發光")?0:1,filter:[[" ","雨夜都市獸甲失控，陳破軍救人，父親遺留吊墜狂虎核心覺醒。"],["陳破軍","吊墜在發光…這是父親留下的？"],["狂虎","破軍，我是狂虎，獸魂覺醒，我來保護你！"],["陳破軍","狂虎，變身附體，一起戰鬥！"],["鬣狗甲","核心交出來！"],["陳破軍","想搶核心，先過我這關！"]][talk][0]==="鬣狗甲"?"brightness(1.2)":"brightness(.5)"}}/></div><h2>{[[" ","雨夜都市獸甲失控，陳破軍救人，父親遺留吊墜狂虎核心覺醒。"],["陳破軍","吊墜在發光…這是父親留下的？"],["狂虎","破軍，我是狂虎，獸魂覺醒，我來保護你！"],["陳破軍","狂虎，變身附體，一起戰鬥！"],["鬣狗甲","核心交出來！"],["陳破軍","想搶核心，先過我這關！"]][talk][0]}</h2><p>{[[" ","雨夜都市獸甲失控，陳破軍救人，父親遺留吊墜狂虎核心覺醒。"],["陳破軍","吊墜在發光…這是父親留下的？"],["狂虎","破軍，我是狂虎，獸魂覺醒，我來保護你！"],["陳破軍","狂虎，變身附體，一起戰鬥！"],["鬣狗甲","核心交出來！"],["陳破軍","想搶核心，先過我這關！"]][talk][1]}</p><button className="primary" onClick={()=>setTalk(talk+1)}>繼續</button></div></div>}
 {ask&&<div className="fusion-overlay"><div className="tab-panel"><h2>{ask}行動選擇</h2><p>第一段選技能或待機，第二段確認結束才灰暗。</p><button className="primary" onClick={()=>setAsk("")}>選技能</button> <button onClick={()=>{if(ask==="陳破軍")setActed(true);else setAluoMoved(true);setAsk("");setMsg(ask+"待機，行動結束灰暗")}}>待機結束</button> <button onClick={()=>setAsk("")}>取消</button></div></div>}
 {fusion&&<div className="fusion-overlay"><img src={fusionGif} alt="合體動畫"/></div>}
 <div className="slg-bottom"><img src={portraitImg} className="slg-face"/><div>{msg}<br/>陳破軍 Lv1 生命{hero.hp}/120 能量{energy}/30</div>
 <div className="slg-skills">{(aluoSel?["兔跳踢","雷達掃描","月光治療","兔甲變身"]:["虎爪擊","獸魂斬","虎尾鏈","獸魂爆發"]).map(k=><button key={k} onClick={()=>setSkill(k)}>{k}</button>)}</div></div>
 </section></main>}
