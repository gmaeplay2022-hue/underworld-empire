import { useEffect, useRef, useState } from "react";
type Hero={level:number,exp:number,hp:number,maxHp:number,mp:number,maxMp:number,atk:number,def:number,potion:number,stage:number};
const init:Hero={level:1,exp:0,hp:120,maxHp:120,mp:30,maxMp:30,atk:18,def:6,potion:3,stage:0};
const houses=[{x:60,y:60,w:110,h:80},{x:430,y:50,w:130,h:90},{x:90,y:320,w:120,h:85},{x:450,y:330,w:120,h:80}];
const npcs=[{id:"mom",x:320,y:140,n:"母親",c:"#855"},{id:"chief",x:180,y:240,n:"村長",c:"#888"},{id:"bandit",x:500,y:230,n:"山賊頭目",c:"#622"}];
export default function RpgMode({onBack}:{onBack:()=>void}){
 const ref=useRef<HTMLCanvasElement>(null);const keys=useRef<Record<string,number>>({});const pos=useRef({x:320,y:300});
 const [hero,setHero]=useState<Hero>(()=>{try{return{...init,...JSON.parse(localStorage.getItem("pojun")||"{}")}}catch{return init}});
 const [msg,setMsg]=useState("《破軍行》第一章：陳破軍，去找母親說話。方向鍵/WASD或觸控移動，靠近按對話。");
 const [panel,setPanel]=useState("");const [battle,setBattle]=useState<null|{name:string,hp:number,max:number,atk:number,exp:number,log:string}>(null);
 const save=(h:Hero)=>{setHero(h);localStorage.setItem("pojun",JSON.stringify(h))};
 const talk=()=>{const p=pos.current;const n=npcs.find(n=>Math.hypot(n.x-p.x,n.y-p.y)<60);
  if(!n){setMsg("附近沒有人。");return}
  if(hero.stage===0&&n.id==="mom"){save({...hero,stage:1});setMsg("母親：「破軍，你爹的斷刀和半塊兵符，娘藏了十年。今夜山賊襲村，你若拔刀，就再也回不了頭。」任務：找村長。")}
  else if(hero.stage===1&&n.id==="chief"){save({...hero,stage:2});setMsg("村長：「山賊頭目在村東糧倉！破軍，村子靠你了！」任務：去村東挑戰山賊頭目。")}
  else if(hero.stage===2&&n.id==="bandit"){setBattle({name:"山賊頭目",hp:110,max:110,atk:16,exp:60,log:"山賊頭目：「小子，交出糧倉，饒你不死！」陳破軍拔出斷刀：「我陳破軍的路，自己殺出來！」"})}
  else if(hero.stage>=3)setMsg("村長：「你救了全村。下山吧，查清你爹的冤案。」第一章完成，第二章待續。");
  else setMsg(n.n+"：「先完成眼前的事。」")};
 const gainExp=(h:Hero,exp:number)=>{let n={...h,exp:h.exp+exp};let up="";
  while(n.exp>=n.level*50){n.exp-=n.level*50;n.level++;n.maxHp+=25;n.maxMp+=8;n.atk+=5;n.def+=2;n.hp=n.maxHp;n.mp=n.maxMp;up+=` 升級！Lv${n.level}，生命與內力回滿。${n.level===3?"學會疾風連斬！":n.level===5?"學會熱血爆發！":""}`}
  return{n,up}};
 const act=(kind:string)=>{if(!battle)return;let h={...hero};let dmg=0,label="";
  if(kind==="atk"){dmg=h.atk+Math.floor(Math.random()*8);label="劈砍"}
  if(kind==="skill"){if(h.mp<10){setBattle({...battle,log:"內力不足！"});return}h.mp-=10;dmg=h.atk*2+Math.floor(Math.random()*10);label="破軍斬"}
  if(kind==="chain"){if(h.mp<12){setBattle({...battle,log:"內力不足！"});return}h.mp-=12;dmg=h.atk*2+18;label="鐵鏈飛斬"}
  if(kind==="combo"){if(h.level<3){setBattle({...battle,log:"Lv3才學會疾風連斬。"});return}if(h.mp<14){setBattle({...battle,log:"內力不足！"});return}h.mp-=14;dmg=h.atk*3;label="疾風連斬"}
  if(kind==="defend"){label="防禦";const hurt=Math.max(1,Math.floor((battle.atk-hero.def)/2));const h2={...hero,hp:hero.hp-hurt};save(h2);setBattle({...battle,log:`陳破軍橫刀防禦，只受 ${hurt} 傷。`});return}
  if(kind==="flee"){setBattle(null);setMsg("陳破軍退回村裡，保命要緊。再去挑戰山賊頭目！");return}
  if(kind==="potion"){if(h.potion<=0){setBattle({...battle,log:"沒有金創藥了。"});return}h.potion--;h.hp=Math.min(h.maxHp,h.hp+50);label="金創藥"}
  const enemyHp=battle.hp-dmg;
  if(enemyHp<=0){const{n,up}=gainExp({...h,stage:3},battle.exp);save(n);setBattle(null);setMsg(`勝利！獲得經驗 ${battle.exp}。${up} 山賊退去，村民歡呼。去找村長。`);return}
  const hurt=Math.max(1,battle.atk-h.def+Math.floor(Math.random()*6));h.hp-=hurt;
  if(h.hp<=0){h.hp=Math.floor(h.maxHp/2);save(h);setBattle(null);setMsg("陳破軍倒下了……母親把他拖回家，生命恢復一半。再去挑戰山賊頭目！");return}
  save(h);setBattle({...battle,hp:enemyHp,log:`陳破軍${label}${dmg?`，造成 ${dmg} 傷害`:"，恢復生命"}；${battle.name}反擊，你受 ${hurt} 傷。`})};
 useEffect(()=>{const cv=ref.current!,x=cv.getContext("2d")!;
  const kd=(e:KeyboardEvent)=>{keys.current[e.key.toLowerCase()]=1;if(e.key===" "){e.preventDefault();talk()}};
  const ku=(e:KeyboardEvent)=>keys.current[e.key.toLowerCase()]=0;
  addEventListener("keydown",kd);addEventListener("keyup",ku);
  let frame=0,raf=0;const p=pos.current;
  const hit=(nx:number,ny:number)=>houses.some(h=>nx>h.x-14&&nx<h.x+h.w+14&&ny>h.y-10&&ny<h.y+h.h+18)||nx<20||nx>620||ny<30||ny>460;
  const person=(px:number,py:number,c:string,label:string,big=false)=>{const bob=Math.sin(frame/6)*2,s=big?1.4:1;
   x.fillStyle="rgba(0,0,0,.25)";x.beginPath();x.ellipse(px,py+18*s,14*s,5,0,0,7);x.fill();
   x.fillStyle=c;x.fillRect(px-10*s,py-6*s+bob,20*s,24*s);x.fillStyle="#f2c79b";x.beginPath();x.arc(px,py-16*s+bob,10*s,0,7);x.fill();
   x.fillStyle="#222";x.fillRect(px-10*s,py-26*s+bob,20*s,7*s);x.fillRect(px-9*s,py+18*s,7*s,12*s);x.fillRect(px+2*s,py+18*s,7*s,12*s);
   x.fillStyle="#ddd";x.fillRect(px+12*s,py-4*s+bob,16*s,4*s);
   x.fillStyle="#fff";x.font="12px sans-serif";x.textAlign="center";x.fillText(label,px,py-34*s+bob)};
  const loop=()=>{frame++;const k=keys.current;
   if(!battle){const dx=(k.arrowright||k.d?3:0)-(k.arrowleft||k.a?3:0),dy=(k.arrowdown||k.s?3:0)-(k.arrowup||k.w?3:0);
    if(dx||dy){if(!hit(p.x+dx,p.y))p.x+=dx;if(!hit(p.x,p.y+dy))p.y+=dy}}
   x.fillStyle="#6f8f52";x.fillRect(0,0,640,480);x.fillStyle="#c2a878";x.fillRect(0,215,640,55);x.fillRect(295,0,55,480);
   x.fillStyle="#5b8db8";x.fillRect(0,430,640,50);
   houses.forEach(h=>{x.fillStyle="#e8dcc0";x.fillRect(h.x,h.y,h.w,h.h);x.fillStyle="#6b4a2f";x.beginPath();x.moveTo(h.x-8,h.y);x.lineTo(h.x+h.w/2,h.y-32);x.lineTo(h.x+h.w+8,h.y);x.fill();
    x.fillStyle="#4a3220";x.fillRect(h.x+h.w/2-12,h.y+h.h-36,24,36);x.fillStyle="#ffd98a";x.fillRect(h.x+14,h.y+22,18,18);x.fillRect(h.x+h.w-32,h.y+22,18,18);
    x.fillStyle="#c33";x.beginPath();x.arc(h.x+h.w/2-22,h.y+8,6,0,7);x.arc(h.x+h.w/2+22,h.y+8,6,0,7);x.fill()});
   [[30,180],[600,180],[30,400],[600,400],[200,40],[440,420]].forEach(([tx,ty])=>{x.fillStyle="#5a3d22";x.fillRect(tx-4,ty,8,24);x.fillStyle="#2f6b2f";x.beginPath();x.arc(tx,ty-14,24,0,7);x.fill()});
   x.fillStyle="rgba(255,255,255,.35)";for(let i=0;i<8;i++)x.fillRect(40+i*75,448+((frame+i*13)%10),34,3);
   if(battle){x.fillStyle="rgba(20,10,10,.88)";x.fillRect(0,0,640,480);
    person(150,300,"#333","陳破軍",true);person(490,300,"#622",battle.name,true);
    x.fillStyle="#fff";x.font="bold 22px sans-serif";x.textAlign="center";x.fillText("回合制戰鬥",320,70)}
   else{npcs.forEach((n,i)=>person(n.x+Math.sin(frame/40+i*2)*12,n.y,n.c,n.n));person(p.x,p.y,"#333","陳破軍")}
   raf=requestAnimationFrame(loop)};
  loop();return()=>{cancelAnimationFrame(raf);removeEventListener("keydown",kd);removeEventListener("keyup",ku)}});
 const hold=(key:string)=>(e:any)=>{e.preventDefault();keys.current[key]=e.type==="pointerdown"?1:0};
 const bar=(v:number,m:number,c:string)=><div style={{background:"#333",height:14,width:260,maxWidth:"80vw"}}><div style={{background:c,height:14,width:`${Math.max(0,v/m*100)}%`}}/></div>;
 return <main className="shell"><section className="panel">
 <div className="kicker">《破軍行》第一章・斷刀覺醒</div>
 <p>陳破軍 Lv{hero.level}｜經驗 {hero.exp}/{hero.level*50}｜攻擊 {hero.atk} 防禦 {hero.def}｜金創藥 {hero.potion}</p>
 <p>生命 {hero.hp}/{hero.maxHp}</p>{bar(hero.hp,hero.maxHp,"#c33")}
 <p>內力 {hero.mp}/{hero.maxMp}</p>{bar(hero.mp,hero.maxMp,"#36c")}
 <div className="game-wrap">
 <div className="hud">陳破軍 Lv{hero.level}<div className="bar"><div className="hp" style={{width:`${hero.hp/hero.maxHp*100}%`}}/></div>生命 {hero.hp}/{hero.maxHp}<div className="bar"><div className="mp" style={{width:`${hero.mp/hero.maxMp*100}%`}}/></div>內力 {hero.mp}/{hero.maxMp}</div>
 <div className="menu-btns">{["地圖","任務","背包","武功","系統"].map(b=><button key={b} onClick={()=>setPanel(panel===b?"":b)}>{b}</button>)}</div>
 <canvas ref={ref} width={640} height={480} style={{maxWidth:"100%",height:"auto"}}/>
 <div>{["地圖","任務","背包","武功","系統"].map(b=><button key={b} onClick={()=>setPanel(panel===b?"":b)}>{b}</button>)}</div>
 {panel==="地圖"&&<p>員山村（目前）→青石鎮→洛陽擂台→唐門蜀道→少林寺→血衣樓→京城皇宮</p>}
 {panel==="任務"&&<p>{hero.stage===0?"找母親說話":hero.stage===1?"找村長":hero.stage===2?"挑戰村東山賊頭目":"第一章完成，準備下山"}</p>}
 {panel==="背包"&&<p>斷刀、半塊兵符、金創藥 x{hero.potion}</p>}
 {panel==="武功"&&<p>劈砍、破軍斬{hero.level>=3?"、疾風連斬":"（Lv3解鎖）"}{hero.level>=5?"、熱血爆發":"（Lv5解鎖）"}</p>}
 {panel==="系統"&&<p>自動存檔中。方向鍵/WASD移動，空白鍵對話，手機用觸控按鈕。</p>}
 <div className="msg-bar">{battle?battle.log:msg}</div>
 {!battle&&<><div className="dpad"><button onPointerDown={hold("arrowup")} onPointerUp={hold("arrowup")} onPointerLeave={hold("arrowup")}>↑</button><br/>
 <button onPointerDown={hold("arrowleft")} onPointerUp={hold("arrowleft")} onPointerLeave={hold("arrowleft")}>←</button>
 <button onPointerDown={hold("arrowright")} onPointerUp={hold("arrowright")} onPointerLeave={hold("arrowright")}>→</button><br/>
 <button onPointerDown={hold("arrowdown")} onPointerUp={hold("arrowdown")} onPointerLeave={hold("arrowdown")}>↓</button></div>
 <button className="talk-btn" onClick={talk}>對話</button></>}
 </div>
 {battle&&<><p>{battle.name} 生命 {battle.hp}/{battle.max}</p>{bar(battle.hp,battle.max,"#c33")}
 <div><button onClick={()=>act("atk")}>劈砍</button><button onClick={()=>act("skill")}>破軍斬（內力10）</button>
 <button onClick={()=>act("chain")}>鐵鏈飛斬（內力12）</button><button onClick={()=>act("combo")}>疾風連斬 Lv3</button><button onClick={()=>act("potion")}>金創藥</button><button onClick={()=>act("defend")}>防禦</button><button onClick={()=>act("flee")}>逃跑</button></div></>}
 {!battle&&<div>
  <button onPointerDown={hold("arrowup")} onPointerUp={hold("arrowup")} onPointerLeave={hold("arrowup")}>↑</button><br/>
  <button onPointerDown={hold("arrowleft")} onPointerUp={hold("arrowleft")} onPointerLeave={hold("arrowleft")}>←</button>
  <button onClick={talk}>對話</button>
  <button onPointerDown={hold("arrowright")} onPointerUp={hold("arrowright")} onPointerLeave={hold("arrowright")}>→</button><br/>
  <button onPointerDown={hold("arrowdown")} onPointerUp={hold("arrowdown")} onPointerLeave={hold("arrowdown")}>↓</button></div>}
 <button onClick={()=>{localStorage.removeItem("pojun");save(init);setBattle(null);setMsg("重新開始：陳破軍，去找母親。")}}>重新開始</button>
 <button onClick={onBack}>返回首頁</button>
 </section></main>}
