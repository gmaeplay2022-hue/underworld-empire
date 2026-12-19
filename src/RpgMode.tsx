import {useState,useEffect} from "react";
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
 let saved:any=null;try{saved=JSON.parse(localStorage.getItem("autosave")||"null")}catch{}
 const [hero,setHero]=useState<{x:number;y:number;hp:number}>(saved?.hero||{x:1,y:4,hp:120});const [enemy,setEnemy]=useState<{x:number;y:number;hp:number}>(saved?.enemy||{x:6,y:1,hp:90});
 const [sel,setSel]=useState(false);const [msg,setMsg]=useState("關卡1都市覺醒：獸甲失控，點陳破軍移動，藍格移動、紅格攻擊鬣狗甲。");
 const [turn,setTurn]=useState<number>(saved?.turn||1);const [level,setLevel]=useState<number>(saved?.level||1);const [acted,setActed]=useState(false);const [origin,setOrigin]=useState(saved?.hero?{x:saved.hero.x,y:saved.hero.y}:{x:1,y:4});const [fusion,setFusion]=useState(false);const [transformed,setTransformed]=useState(!!saved?.transformed);const [dir,setDir]=useState("down");const [skill,setSkill]=useState("");const [pending,setPending]=useState("");const [energy,setEnergy]=useState<number>(saved?.energy??30);const [aluo,setAluo]=useState<{x:number;y:number;hp:number}>(saved?.aluo||{x:1,y:5,hp:90});const [aluoSel,setAluoSel]=useState(false);const [aluoOrigin,setAluoOrigin]=useState({x:1,y:5});const [aluoMoved,setAluoMoved]=useState(false);const [ask,setAsk]=useState("");const [talk,setTalk]=useState<number>(saved?.talk??0);const [learned,setLearned]=useState(!!saved?.learned);const [midTalk,setMidTalk]=useState(-1);const [guard,setGuard]=useState(false);
 const dist=(a:any,b:any)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
 function cell(x:number,y:number){
  if(aluoSel&&dist(aluoOrigin,{x,y})<=4&&dist(aluo,{x,y})>0&&!(x===hero.x&&y===hero.y)&&!(x===enemy.x&&y===enemy.y)){setAluo({...aluo,x,y});setAluoSel(false);setAsk("阿蘿");setMsg("阿蘿行動決定：第一段：選技能或待機？第二段確認結束才灰暗");return}
  if(x===enemy.x&&y===enemy.y&&enemy.hp>0){
   if(!pending){setMsg("已選取敵人鬣狗甲，請選技能再決定施放");return}
   const k=pending;const d=dist(hero,enemy);const straight=hero.x===enemy.x||hero.y===enemy.y;
   const ok=k==="拳擊"||k==="虎爪擊"?d<=1:k==="獸魂斬"?(straight&&d<=2):k==="虎尾鏈"?d<=5:false;
   if(!ok){setMsg(k+"範圍不足，先移動靠近");return}
   const cost=k==="獸魂斬"?10:k==="虎尾鏈"?12:0;
   if(energy<cost){setMsg("能量不足");return}
   setEnergy(e=>e-cost);
   const dmg=(k==="拳擊"?12:k==="虎爪擊"?25:k==="獸魂斬"?35:20)+(transformed?10:0);
   const hp=enemy.hp-dmg;
   let ex=enemy.x,ey=enemy.y;
   if(k==="虎尾鏈"&&d>1){if(Math.abs(enemy.x-hero.x)>=Math.abs(enemy.y-hero.y)){ex=hero.x+(enemy.x>hero.x?1:-1);ey=hero.y}else{ey=hero.y+(enemy.y>hero.y?1:-1);ex=hero.x}}
   setEnemy({x:ex,y:ey,hp});setPending("");setSel(false);
   setMsg(hp<=0?"鬣狗甲擊退，留下血衣標誌！":k+"命中傷害"+dmg+"，敵人生命"+hp);
   if(hp>0)enemyTurn();return}
  if(sel&&dist(origin,{x,y})<=3&&dist(hero,{x,y})>0&&!(x===enemy.x&&y===enemy.y)&&!(level===2&&x===aluo.x&&y===aluo.y)){setHero({...hero,x,y});setAsk("陳破軍");setMsg("陳破軍行動決定：第一段：選技能或待機？第二段確認結束才灰暗");setSel(false)}
 }
 localStorage.setItem("autosave",JSON.stringify({level,turn,hero,aluo,enemy,energy,transformed,talk,learned}));
 function enemyTurn(){setTimeout(()=>{setEnemy(e=>{if(dist(e,hero)<=1)return e;let nx=e.x,ny=e.y;if(Math.abs(hero.x-e.x)>=Math.abs(hero.y-e.y))nx+=hero.x>e.x?1:-1;else ny+=hero.y>e.y?1:-1;if(nx===hero.x&&ny===hero.y)return e;return{...e,x:nx,y:ny}});if(dist(enemy,hero)<=1)setHero(h=>({...h,hp:Math.max(0,h.hp-(guard?5:10))}));setTurn(t=>t+1);setGuard(false);setActed(false);setAluoMoved(false);setAluoOrigin({x:aluo.x,y:aluo.y});setOrigin({x:hero.x,y:hero.y});setMsg("敵人回合攻擊，停在相鄰格，輪到你")},600)}
 const skillDesc:Record<string,string>={"拳擊":"1格・傷害12","格擋":"本回合敵人傷害減半","獸魂爆發":"與狂虎合體變身","虎爪擊":"1格・傷害25","獸魂斬":"直線2格・傷害35・能量10","虎尾鏈":"5格內敵人，尾鏈纏住拉到身邊・傷害20・能量12","兔跳踢":"1格・跳踢攻擊","雷達掃描":"標記敵人位置","月光治療":"回復我方生命","兔甲變身":"與跳跳合體"};
const talkLines:[string,string][]=[["","雨夜，現代都市霓虹閃爍，獸甲突然失控衝上街道，市民驚慌逃散。"],["","陳破軍逆著人群衝進危險區救人，他父親是獸甲工程師，多年前失蹤，只留下腰間一枚吊墜。"],["","危急時刻吊墜發光，裡面沉睡的力量甦醒，白虎機甲現身保護他，血衣集團鬣狗甲也盯上了他腰間的吊墜。"],["陳破軍","吊墜在發光…這是父親留下的？"],["狂虎","破軍，我是狂虎，獸魂覺醒，我來保護你！"],["陳破軍","狂虎…我還不會用你的力量，怎麼戰鬥？"],["狂虎","別怕，跟著我的節奏，先擋住他！"],["鬣狗甲","核心交出來！"],["陳破軍","核心？什麼核心？我身上只有父親留下的吊墜，誰都別想搶！"]];
 const speaker=talk<talkLines.length?talkLines[talk][0]:"";
 const rightImg=talk>=7?hyenaImg:kuangTalkImg;
 const rightName=talk>=7?"鬣狗甲":"狂虎";
 const midLines:[string,string][]=[["鬣狗甲","沒用的小子，核心是我的了！"],["狂虎","破軍，把手放在吊墜上，相信我，把力量交給我！"],["陳破軍","吊墜在回應我…狂虎，合體！"]];
 useEffect(()=>{if(level===1&&talk>=talkLines.length&&!learned&&midTalk<0&&enemy.hp>0&&(turn>=3||hero.hp<=60))setMidTalk(0)},[level,talk,learned,midTalk,enemy.hp,turn,hero.hp]);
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
 {skill&&<div className="fusion-overlay"><div className="tab-panel"><h2>確認使用技能：{skill}</h2><p>{skillDesc[skill]||""}。確定施放或取消，不消耗回合。</p><button className="primary" onClick={()=>{const k=skill;setSkill("");if(k==="格擋"){setGuard(true);setMsg("陳破軍格擋，本回合敵人傷害減半")}else if(k==="獸魂爆發"){if(!transformed){setFusion(true);setTransformed(true);setTimeout(()=>setFusion(false),10000)}setMsg("獸魂爆發變身狂虎型態，不需選敵人")}else{setPending(k);setMsg("已選取敵人，決定施放"+k+"：點敵人施放，或選其他技能取消")}}}>確定使用</button> <button onClick={()=>setSkill("")}>取消</button></div></div>}
 {talk<talkLines.length&&level===1&&<div className="fusion-overlay"><div className="tab-panel talk-panel" style={{backgroundImage:`url(${bg1Img})`,backgroundSize:"cover",backgroundPosition:"center"}}><div className="talk-stage"><img src={heroTalkImg} alt="陳破軍" className="talk-img" style={{filter:speaker==="陳破軍"||speaker===""?"brightness(1.15) drop-shadow(0 0 14px rgba(80,180,255,.8))":"brightness(.55)"}}/>{talk>=4?<img src={rightImg} alt={rightName} className="talk-img" style={{filter:speaker===rightName?"brightness(1.15) drop-shadow(0 0 14px rgba(255,200,80,.85))":"brightness(.55)"}}/>:<div className="talk-img"/>}</div><h2>{speaker||"　"}</h2><p>{talkLines[talk][1]}</p><button className="primary" onClick={()=>setTalk(talk+1)}>繼續</button></div></div>}
 {midTalk>=0&&<div className="fusion-overlay"><div className="tab-panel talk-panel" style={{backgroundImage:`url(${bg1Img})`,backgroundSize:"cover",backgroundPosition:"center"}}><div className="talk-stage"><img src={heroTalkImg} alt="陳破軍" className="talk-img" style={{filter:midLines[midTalk][0]==="陳破軍"?"brightness(1.15) drop-shadow(0 0 14px rgba(80,180,255,.8))":"brightness(.55)"}}/><img src={midTalk===0?hyenaImg:kuangTalkImg} alt={midLines[midTalk][0]} className="talk-img" style={{filter:midLines[midTalk][0]!=="陳破軍"?"brightness(1.15) drop-shadow(0 0 14px rgba(255,200,80,.85))":"brightness(.55)"}}/></div><h2>{midLines[midTalk][0]}</h2><p>{midLines[midTalk][1]}</p><button className="primary" onClick={()=>{if(midTalk<midLines.length-1)setMidTalk(midTalk+1);else{setMidTalk(-1);setLearned(true);setTransformed(true);setFusion(true);setTimeout(()=>setFusion(false),10000);setMsg("學會獸魂爆發，陳破軍與狂虎合體戰鬥！")}}}>繼續</button></div></div>}
 {ask&&<div className="fusion-overlay"><div className="tab-panel"><h2>{ask}行動選擇</h2><p>第一段選技能或待機，第二段確認結束才灰暗。</p><button className="primary" onClick={()=>setAsk("")}>選技能</button> <button onClick={()=>{if(ask==="陳破軍")setActed(true);else setAluoMoved(true);setAsk("");setMsg(ask+"待機，行動結束灰暗")}}>待機結束</button> <button onClick={()=>setAsk("")}>取消</button></div></div>}
 {fusion&&<div className="fusion-overlay"><img src={fusionGif} alt="合體動畫"/></div>}
 <div className="slg-bottom"><img src={portraitImg} className="slg-face"/><div>{msg}<br/>陳破軍 Lv1 生命{hero.hp}/120 能量{energy}/30</div>
 <div className="slg-skills">{(aluoSel?["兔跳踢","雷達掃描","月光治療","兔甲變身"]:transformed?["虎爪擊","獸魂斬","虎尾鏈"]:["拳擊","格擋","獸魂爆發"]).map(k=><button key={k} onClick={()=>{if(k==="獸魂爆發"&&level===1&&!learned){setMsg("狂虎的力量還不會使用，獸魂爆發尚未掌握");return}setSkill(k)}}><b>{k}</b><small>{skillDesc[k]||""}</small></button>)}</div></div>
 </section></main>}
