import { useEffect, useRef, useState } from "react";
type Stage=0|1|2|3|4|5;
const houses=[{x:60,y:60,w:110,h:80},{x:430,y:50,w:130,h:90},{x:90,y:320,w:120,h:85},{x:450,y:330,w:120,h:80}];
const npcs=[
 {id:"chief",x:320,y:140,n:"村長宋前",c:"#888"},
 {id:"amei",x:180,y:240,n:"阿妹",c:"#a55"},
 {id:"zhicheng",x:500,y:230,n:"宋秩丞",c:"#55a"}];
export default function RpgMode({onBack}:{onBack:()=>void}){
 const ref=useRef<HTMLCanvasElement>(null);
 const keys=useRef<Record<string,number>>({});
 const pos=useRef({x:320,y:300});
 const [stage,setStage]=useState<Stage>(()=>{try{return (JSON.parse(localStorage.getItem("shanhe-rpg")||"{}").stage??0) as Stage}catch{return 0}});
 const [stats,setStats]=useState(()=>{try{return JSON.parse(localStorage.getItem("shanhe-rpg")||"null")?.stats??{heart:50,food:300,fame:10}}catch{return{heart:50,food:300,fame:10}}});
 const [msg,setMsg]=useState("第一章・村口流民：去找村長宋前。方向鍵/WASD或觸控移動，靠近按空白鍵/對話。");
 const [battle,setBattle]=useState<null|{enemy:number,hero:number,log:string}>(null);
 const save=(s:Stage,st:any)=>localStorage.setItem("shanhe-rpg",JSON.stringify({stage:s,stats:st}));
 const talk=()=>{
  const p=pos.current;const n=npcs.find(n=>Math.hypot(n.x-p.x,n.y-p.y)<60);
  if(!n){setMsg("附近沒有人。");return}
  if(stage===0&&n.id==="chief"){setStage(1);save(1,stats);setMsg("村長宋前：「翔浚，村口來了流民，糧倉又快空了。先去找宋秩丞商量分糧。」任務更新：找宋秩丞。")}
  else if(stage===1&&n.id==="zhicheng"){setMsg("宋秩丞：「糧倉剩三百石。開倉分糧，民心升、糧食減；限糧保倉，糧食穩、民心降。你選哪個？」")}
  else if(stage===2&&n.id==="amei"){setStage(3);save(3,stats);setMsg("阿妹：「山裡鳥叫不對，山賊今夜要襲糧倉！」任務更新：準備夜戰，點下方開始戰鬥。")}
  else if(stage===4){setMsg("阿妹：「我跟你們走，做你們的斥候。」阿妹加入隊伍！官軍徵糧令已到村口——第二章待續。")}
  else setMsg(n.n+"：「先完成眼前的事吧。」")};
 const choose=(open:boolean)=>{
  const st=open?{...stats,heart:stats.heart+20,food:stats.food-80,fame:stats.fame+10}:{...stats,heart:stats.heart-15,food:stats.food-20};
  setStats(st);setStage(2);save(2,st);
  setMsg(open?"你開倉分糧，流民跪謝，民心大振。去找阿妹，她在村西。":"你限糧保倉，村民沉默散去。去找阿妹，她在村西。")};
 const attack=(skill:boolean)=>{
  if(!battle)return;
  const dmg=skill?28+Math.floor(Math.random()*12):16+Math.floor(Math.random()*10);
  const enemy=battle.enemy-dmg;
  if(enemy<=0){const st={...stats,fame:stats.fame+20,heart:stats.heart+10};setStats(st);setStage(4);save(4,st);setBattle(null);setMsg("夜戰勝利！糧倉保住了，阿妹決定加入。去找阿妹說話。");return}
  const hurt=8+Math.floor(Math.random()*8);
  setBattle({enemy,hero:battle.hero-hurt,log:`翔浚${skill?"使出雙劍連斬":"揮劍攻擊"}，山賊頭目受 ${dmg} 傷；敵人反擊，你受 ${hurt} 傷。`})};
 useEffect(()=>{const cv=ref.current!,x=cv.getContext("2d")!;
  const kd=(e:KeyboardEvent)=>{keys.current[e.key.toLowerCase()]=1;if(e.key===" "){e.preventDefault();talk()}};
  const ku=(e:KeyboardEvent)=>keys.current[e.key.toLowerCase()]=0;
  addEventListener("keydown",kd);addEventListener("keyup",ku);
  let f={x:290,y:330},trail:{x:number,y:number}[]=[],frame=0,raf=0;const p=pos.current;
  const hit=(nx:number,ny:number)=>houses.some(h=>nx>h.x-14&&nx<h.x+h.w+14&&ny>h.y-10&&ny<h.y+h.h+18)||nx<20||nx>620||ny<30||ny>460;
  const person=(px:number,py:number,c:string,label:string)=>{const bob=Math.sin(frame/6)*2;
   x.fillStyle="rgba(0,0,0,.25)";x.beginPath();x.ellipse(px,py+18,14,5,0,0,7);x.fill();
   x.fillStyle=c;x.fillRect(px-10,py-6+bob,20,24);x.fillStyle="#f2c79b";x.beginPath();x.arc(px,py-16+bob,10,0,7);x.fill();
   x.fillStyle="#222";x.fillRect(px-10,py-26+bob,20,7);x.fillRect(px-9,py+18,7,12);x.fillRect(px+2,py+18,7,12);
   x.fillStyle="#fff";x.font="12px sans-serif";x.textAlign="center";x.fillText(label,px,py-34+bob)};
  const loop=()=>{frame++;const k=keys.current;
   const dx=(k.arrowright||k.d?3:0)-(k.arrowleft||k.a?3:0),dy=(k.arrowdown||k.s?3:0)-(k.arrowup||k.w?3:0);
   if(dx||dy){if(!hit(p.x+dx,p.y))p.x+=dx;if(!hit(p.x,p.y+dy))p.y+=dy;trail.push({x:p.x,y:p.y});if(trail.length>28)trail.shift()}
   const t=trail[0]||p;f.x+=(t.x-24-f.x)*.12;f.y+=(t.y+8-f.y)*.12;
   x.fillStyle=stage>=3?"#3d4a3a":"#7a9a5b";x.fillRect(0,0,640,480);
   x.fillStyle="#c2a878";x.fillRect(0,215,640,55);x.fillRect(295,0,55,480);
   x.fillStyle="#5b8db8";x.fillRect(0,430,640,50);
   houses.forEach(h=>{x.fillStyle="#e8dcc0";x.fillRect(h.x,h.y,h.w,h.h);x.fillStyle="#6b4a2f";x.beginPath();x.moveTo(h.x-8,h.y);x.lineTo(h.x+h.w/2,h.y-32);x.lineTo(h.x+h.w+8,h.y);x.fill();x.fillStyle="#4a3220";x.fillRect(h.x+h.w/2-12,h.y+h.h-34,24,34)});
   npcs.forEach((n,i)=>person(n.x+Math.sin(frame/40+i*2)*14,n.y,n.c,n.n));
   person(f.x,f.y,"#445","彥騰");person(p.x,p.y,"#333","翔浚");raf=requestAnimationFrame(loop)};
  loop();return()=>{cancelAnimationFrame(raf);removeEventListener("keydown",kd);removeEventListener("keyup",ku)}});
 const hold=(key:string)=>(e:any)=>{e.preventDefault();keys.current[key]=e.type.includes("down")||e.type==="touchstart"?1:0};
 return <main className="shell"><section className="panel">
 <div className="kicker">第一章・村口流民</div>
 <p>民心 {stats.heart}｜糧食 {stats.food}石｜名望 {stats.fame}｜進度 {stage}/4</p>
 <canvas ref={ref} width={640} height={480} style={{maxWidth:"100%",height:"auto"}}/>
 <p>{msg}</p>
 {stage===1&&<><button onClick={()=>choose(true)}>開倉分糧</button><button onClick={()=>choose(false)}>限糧保倉</button></>}
 {stage===3&&!battle&&<button className="primary" onClick={()=>setBattle({enemy:90,hero:100,log:"山賊夜襲糧倉！翔浚拔劍，彥騰在旁指揮。"})}>開始夜戰</button>}
 {battle&&<div><p>山賊頭目 HP {battle.enemy}｜翔浚 HP {battle.hero}</p><p>{battle.log}</p>
 <button onClick={()=>attack(false)}>攻擊</button><button onClick={()=>attack(true)}>雙劍連斬</button></div>}
 <div>
  <button onPointerDown={hold("arrowup")} onPointerUp={hold("arrowup")} onPointerLeave={hold("arrowup")}>↑</button><br/>
  <button onPointerDown={hold("arrowleft")} onPointerUp={hold("arrowleft")} onPointerLeave={hold("arrowleft")}>←</button>
  <button onClick={talk}>對話</button>
  <button onPointerDown={hold("arrowright")} onPointerUp={hold("arrowright")} onPointerLeave={hold("arrowright")}>→</button><br/>
  <button onPointerDown={hold("arrowdown")} onPointerUp={hold("arrowdown")} onPointerLeave={hold("arrowdown")}>↓</button>
 </div>
 <button onClick={()=>{localStorage.removeItem("shanhe-rpg");setStage(0);setStats({heart:50,food:300,fame:10});setMsg("已重開第一章：去找村長宋前。")}}>重開第一章</button>
 <button onClick={onBack}>返回天下入口</button>
 </section></main>}
