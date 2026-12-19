import {scenes} from "./scenes";
import {heroImg} from "./hero";
import {npcImgs} from "./npcs";
import { useEffect, useRef, useState } from "react";
type Hero={level:number,exp:number,hp:number,maxHp:number,mp:number,maxMp:number,atk:number,def:number,potion:number,stage:number};
const init:Hero={level:1,exp:0,hp:120,maxHp:120,mp:30,maxMp:30,atk:18,def:6,potion:3,stage:0};
const houses=[{x:60,y:60,w:110,h:80},{x:430,y:50,w:130,h:90},{x:90,y:320,w:120,h:85},{x:450,y:330,w:120,h:80}];
const npcSets=[["指揮官","工程師","鬣狗甲頭目"],["阿蘿","客棧掌櫃","狼甲追兵"],["擂台主持","唐門弟子","鐵掌猩甲"],["老兵","機關師","蛇甲長老"],["方丈","武僧","犀甲首領"],["阿蘿","殺手","血衣大樓主"],["鎮北舊部","宰相","龍甲指揮使"]];
const npcs=[{id:"mom",x:320,y:140,n:"指揮官",c:"#855"},{id:"chief",x:180,y:240,n:"工程師",c:"#888"},{id:"bandit",x:500,y:230,n:"鬣狗甲頭目",c:"#622"}];
const chapters=[
 {name:"關卡2・霓虹客棧",npc:"阿蘿",boss:"狼甲追兵",hp:150,atk:20,exp:90,talk:"阿蘿：「兵符借我看看！錦衣衛來了，先打退他們！」",intro:"陳破軍下山投宿霓虹客棧，丐幫少女阿蘿盯上兵符。",clue:"阿蘿：「兵符是鎮北軍的！錦衣衛已經進鎮了。」",choice:"你決定護住阿蘿，錦衣衛破門夜襲！",ending:"阿蘿加入隊伍：「我陪你查冤案。」"},
 {name:"關卡3・競技擂台",npc:"擂台主持",boss:"鐵掌猩甲",hp:190,atk:24,exp:120,talk:"主持：「擂台連勝者，鐵掌猩甲親自下場！」",intro:"競技擂台比武招親，破軍登台連勝，江湖揚名。",clue:"唐門弟子暗器偷襲，阿蘿擋下毒針。",choice:"鐵掌猩甲親自下場：「小子，擂台不是你揚名的地方！」",ending:"破軍奪擂，學會連鎖爪擊。"},
 {name:"關卡4・峽谷工廠",npc:"老兵",boss:"蛇甲長老",hp:240,atk:28,exp:160,talk:"老兵：「少主，蛇甲長老守著棧道，小心暗器！」",intro:"蜀道棧道機關重重，毒霧瀰漫。",clue:"父親舊部老兵現身：「少主，兵符另一半在京城。」",choice:"蛇甲長老守棧道：「過此道，先過老夫暗器陣！」",ending:"老兵交出鎮北軍名冊。"},
 {name:"關卡5・基地試煉",npc:"方丈",boss:"犀甲首領",hp:300,atk:32,exp:210,talk:"方丈：「破銅人陣，方能學鎮山訣。」",intro:"少林方丈接見破軍，道出冤案主謀是宰相。",clue:"方丈：「破銅人陣，傳你鎮山訣。」",choice:"銅人陣啟動，十八銅人圍攻！",ending:"破軍學會熱血爆發，能量大增。"},
 {name:"關卡6・血衣大樓",npc:"阿蘿",boss:"血衣大樓主",hp:380,atk:38,exp:280,talk:"阿蘿：「證據在樓主身上，今夜奪回來！」",intro:"夜闖血衣大樓總壇，尋冤案證據密函。",clue:"阿蘿身世揭曉：她是鎮北軍副將之女。",choice:"血衣大樓主現身：「證據在這，命留下！」",ending:"奪得密函，冤案證據到手。"},
 {name:"關卡7・首都決戰",npc:"鎮北舊部",boss:"龍甲指揮使",hp:480,atk:45,exp:400,talk:"舊部：「少主，兵符合一，洗冤就在今夜！」",intro:"兵符合一，鎮北舊部集結京城。",clue:"宰相派龍甲指揮使截殺破軍。",choice:"指揮使：「陳家餘孽，今夜了結！」",ending:"冤案洗清，陳破軍封將，江湖傳名。"}];
export default function RpgMode({onBack}:{onBack:()=>void}){
 const ref=useRef<HTMLCanvasElement>(null);const keys=useRef<Record<string,number>>({});const pos=useRef({x:320,y:300});
 const [hero,setHero]=useState<Hero>(()=>{try{return{...init,...JSON.parse(localStorage.getItem("pojun")||"{}")}}catch{return init}});
 const [msg,setMsg]=useState("《機甲獸魂》第一章：陳破軍，去找指揮官說話。方向鍵/WASD或觸控移動，靠近按對話。");
 const [panel,setPanel]=useState("");const [sub,setSub]=useState(0);const [grid,setGrid]=useState({hx:1,hy:4,ex:6,ey:1,moved:false});const [battle,setBattle]=useState<null|{name:string,hp:number,max:number,atk:number,exp:number,log:string}>(null);
 const save=(h:Hero)=>{setHero(h);localStorage.setItem("pojun",JSON.stringify(h))};
 const talk=()=>{const p=pos.current;const n=npcs.find(n=>Math.hypot(n.x-p.x,n.y-p.y)<60);
  if(!n){setMsg("附近沒有人。");return}
  if(hero.stage===0&&n.id==="mom"){save({...hero,stage:1});setMsg("指揮官：「破軍，你爹的斷刀和半塊兵符，娘藏了十年。今夜山賊襲村，你若拔刀，就再也回不了頭。」任務：找工程師。")}
  else if(hero.stage===1&&n.id==="chief"){save({...hero,stage:2});setMsg("工程師：「鬣狗甲頭目在村東糧倉！破軍，村子靠你了！」任務：去村東挑戰鬣狗甲頭目。")}
  else if(hero.stage===2&&n.id==="bandit"){setBattle({name:"鬣狗甲頭目",hp:110,max:110,atk:16,exp:60,log:"鬣狗甲頭目：「小子，交出糧倉，饒你不死！」陳破軍拔出斷刀：「我陳破軍的路，自己殺出來！」"})}
  else if(hero.stage>=3&&hero.stage<9){const ch:any=chapters[hero.stage-3];
   if(sub===0){setSub(1);setMsg(ch.name+"："+ch.intro+"（再找NPC繼續）")}
   else if(sub===1){setSub(2);setMsg(ch.clue+"（再找NPC繼續）")}
   else{setSub(0);setGrid({hx:1,hy:4,ex:6,ey:1,moved:false});setBattle({name:ch.boss,hp:ch.hp,max:ch.hp,atk:ch.atk,exp:ch.exp,log:ch.choice})}}
  else if(hero.stage>=9)setMsg("冤案洗清，陳破軍封將。江湖路遠，破軍行全章完成！");
  else setMsg(n.n+"：「先完成眼前的事。」")};
 const gainExp=(h:Hero,exp:number)=>{let n={...h,exp:h.exp+exp};let up="";
  while(n.exp>=n.level*50){n.exp-=n.level*50;n.level++;n.maxHp+=25;n.maxMp+=8;n.atk+=5;n.def+=2;n.hp=n.maxHp;n.mp=n.maxMp;up+=` 升級！Lv${n.level}，生命與能量回滿。${n.level===3?"學會連鎖爪擊！":n.level===5?"學會熱血爆發！":""}`}
  return{n,up}};
 const act=(kind:string)=>{if(!battle)return;const dist=Math.abs(grid.hx-grid.ex)+Math.abs(grid.hy-grid.ey);
  const range=kind==="chain"||kind==="skill"?2:1;
  if(["atk","skill","chain","combo"].includes(kind)&&dist>range){setBattle({...battle,log:`距離太遠！先走格子靠近（目前距離${dist}，攻擊範圍${range}）`});return}let h={...hero};let dmg=0,label="";
  if(kind==="atk"){dmg=h.atk+Math.floor(Math.random()*8);label="虎爪擊"}
  if(kind==="skill"){if(h.mp<10){setBattle({...battle,log:"能量不足！"});return}h.mp-=10;dmg=h.atk*2+Math.floor(Math.random()*10);label="獸魂斬"}
  if(kind==="chain"){if(h.mp<12){setBattle({...battle,log:"能量不足！"});return}h.mp-=12;dmg=h.atk*2+18;label="虎尾鏈擊"}
  if(kind==="combo"){if(h.level<3){setBattle({...battle,log:"Lv3才學會連鎖爪擊。"});return}if(h.mp<14){setBattle({...battle,log:"能量不足！"});return}h.mp-=14;dmg=h.atk*3;label="連鎖爪擊"}
  if(kind==="defend"){label="防禦";const hurt=Math.max(1,Math.floor((battle.atk-hero.def)/2));const h2={...hero,hp:hero.hp-hurt};save(h2);setBattle({...battle,log:`陳破軍橫刀防禦，只受 ${hurt} 傷。`});return}
  if(kind==="flee"){setBattle(null);setMsg("陳破軍退回村裡，保命要緊。再去挑戰鬣狗甲頭目！");return}
  if(kind==="potion"){if(h.potion<=0){setBattle({...battle,log:"沒有能量修復了。"});return}h.potion--;h.hp=Math.min(h.maxHp,h.hp+50);label="能量修復"}
  const enemyHp=battle.hp-dmg;
  if(enemyHp<=0){const{n,up}=gainExp({...h,stage:Math.min(9,h.stage+1)},battle.exp);save(n);setBattle(null);setMsg(`勝利！獲得經驗 ${battle.exp}。${up} ${(chapters[Math.max(0,hero.stage-3)] as any)?.ending||""} 繼續找NPC推進下一章。`);return}
  const hurt=Math.max(1,battle.atk-h.def+Math.floor(Math.random()*6));h.hp-=hurt;
  if(h.hp<=0){h.hp=Math.floor(h.maxHp/2);save(h);setBattle(null);setMsg("陳破軍倒下了……指揮官把他拖回家，生命恢復一半。再去挑戰鬣狗甲頭目！");return}
  setGrid(g=>{let{ex,ey}=g;for(let i=0;i<2;i++){if(Math.abs(ex-g.hx)+Math.abs(ey-g.hy)<=1)break;if(ex>g.hx)ex--;else if(ex<g.hx)ex++;else if(ey>g.hy)ey--;else if(ey<g.hy)ey--}return{...g,ex,ey,moved:false}});
  save(h);setBattle({...battle,hp:enemyHp,log:`陳破軍${label}${dmg?`，造成 ${dmg} 傷害`:"，恢復生命"}；${battle.name}反擊，你受 ${hurt} 傷。`})};
 useEffect(()=>{const cv=ref.current!,x=cv.getContext("2d")!;
  const kd=(e:KeyboardEvent)=>{keys.current[e.key.toLowerCase()]=1;if(e.key===" "){e.preventDefault();talk()}};
  const ku=(e:KeyboardEvent)=>keys.current[e.key.toLowerCase()]=0;
  addEventListener("keydown",kd);addEventListener("keyup",ku);
  let frame=0,raf=0;const p=pos.current;
  const hit=(nx:number,ny:number)=>houses.some(h=>nx>h.x-14&&nx<h.x+h.w+14&&ny>h.y-10&&ny<h.y+h.h+18)||nx<20||nx>620||ny<30||ny>460;
  const person=(px:number,py:number,c:string,label:string,big=false)=>{const bob=Math.sin(frame/6)*2,s=big?1.4:1;
   x.fillStyle="rgba(0,0,0,.25)";x.beginPath();x.ellipse(px,py+18*s,14*s,5,0,0,7);x.fill();
   x.fillStyle=c;x.beginPath();x.moveTo(px-12*s,py+20*s);x.lineTo(px-8*s,py-8*s+bob);x.lineTo(px+8*s,py-8*s+bob);x.lineTo(px+12*s,py+20*s);x.fill();
   x.fillStyle="#a83226";x.fillRect(px-9*s,py+4*s+bob,18*s,4*s);x.fillStyle="#f2c79b";x.beginPath();x.arc(px,py-16*s+bob,10*s,0,7);x.fill();
   x.fillStyle="#222";x.fillRect(px-10*s,py-26*s+bob,20*s,7*s);x.fillRect(px-9*s,py+18*s,7*s,12*s);x.fillRect(px+2*s,py+18*s,7*s,12*s);
   x.fillStyle="#ddd";x.fillRect(px+12*s,py-4*s+bob,16*s,4*s);
   x.fillStyle="#fff";x.font="12px sans-serif";x.textAlign="center";x.fillText(label,px,py-34*s+bob)};
  const loop=()=>{frame++;const k=keys.current;
   if(!battle){const dx=(k.arrowright||k.d?3:0)-(k.arrowleft||k.a?3:0),dy=(k.arrowdown||k.s?3:0)-(k.arrowup||k.w?3:0);
    if(dx||dy){if(!hit(p.x+dx,p.y))p.x+=dx;if(!hit(p.x,p.y+dy))p.y+=dy}}
   x.clearRect(0,0,640,480);
   const scenes=["現代都市","霓虹客棧","競技擂台","峽谷工廠","獸甲基地","血衣大樓","首都"];
   const si=Math.min(6,Math.max(0,hero.stage-2));
   x.fillStyle="rgba(20,12,8,.72)";x.fillRect(240,8,160,34);x.strokeStyle="#b98a3e";x.strokeRect(240,8,160,34);
   x.fillStyle="#ffe9bb";x.font="bold 18px sans-serif";x.textAlign="center";x.fillText(scenes[si],320,31);
   if(si>=1){x.fillStyle="rgba(60,30,20,.25)";x.fillRect(0,0,640,480)}
   if(battle){x.fillStyle="rgba(20,10,10,.88)";x.fillRect(0,0,640,480);
    const hi2=(window as any).__heroImg;if(hi2&&hi2.complete){const hh=200,hw=hh*hi2.width/hi2.height;x.drawImage(hi2,150-hw/2,320-hh,hw,hh)}else person(150,300,"#333","陳破軍",true);person(490,300,"#622",battle.name,true);
    x.fillStyle="#fff";x.font="bold 22px sans-serif";x.textAlign="center";x.fillText("回合制戰鬥",320,70)}
   else{npcs.forEach((n,i)=>{const nx=n.x+Math.sin(frame/40+i*2)*12;const im=(window as any)["__npc"+i]||((window as any)["__npc"+i]=new Image(),(window as any)["__npc"+i].src=npcImgs[i],(window as any)["__npc"+i]);
    if(im.complete){const hh=104,hw=hh*im.width/im.height;x.fillStyle="rgba(0,0,0,.3)";x.beginPath();x.ellipse(nx,n.y+18,hw/3,6,0,0,7);x.fill();x.shadowColor="rgba(255,220,150,.9)";x.shadowBlur=12;x.drawImage(im,nx-hw/2,n.y-hh+18,hw,hh);x.shadowBlur=0;
    x.fillStyle="rgba(20,12,8,.85)";x.fillRect(nx-26,n.y-104,52,20);x.strokeStyle="#b98a3e";x.strokeRect(nx-26,n.y-104,52,20);x.fillStyle="#ffe9bb";x.font="bold 13px sans-serif";x.textAlign="center";x.fillText(npcSets[Math.min(6,Math.max(0,hero.stage-2))][i],nx,n.y-90)}else person(nx,n.y,n.c,n.n)});
    const hi=(window as any).__heroImg||((window as any).__heroImg=new Image(),(window as any).__heroImg.src=heroImg,(window as any).__heroImg);
    if(hi.complete){const hh=124,hw=hh*hi.width/hi.height;x.fillStyle="rgba(0,0,0,.3)";x.beginPath();x.ellipse(p.x,p.y+18,hw/3,6,0,0,7);x.fill();x.shadowColor="rgba(255,220,150,.95)";x.shadowBlur=14;x.drawImage(hi,p.x-hw/2,p.y-hh+18+Math.sin(frame/6)*2,hw,hh);x.shadowBlur=0}else person(p.x,p.y,"#333","陳破軍");
    x.fillStyle="rgba(20,12,8,.85)";x.fillRect(p.x-30,p.y-132,60,20);x.strokeStyle="#e0a458";x.strokeRect(p.x-30,p.y-132,60,20);x.fillStyle="#ffe9bb";x.font="bold 13px sans-serif";x.textAlign="center";x.fillText("陳破軍",p.x,p.y-118)}
   raf=requestAnimationFrame(loop)};
  loop();return()=>{cancelAnimationFrame(raf);removeEventListener("keydown",kd);removeEventListener("keyup",ku)}});
 const hold=(key:string)=>(e:any)=>{e.preventDefault();keys.current[key]=e.type==="pointerdown"?1:0};
 const bar=(v:number,m:number,c:string)=><div style={{background:"#333",height:14,width:260,maxWidth:"80vw"}}><div style={{background:c,height:14,width:`${Math.max(0,v/m*100)}%`}}/></div>;
 return <main className="shell"><section className="panel">
 <div className="kicker">《機甲獸魂》{["關卡1・都市覺醒","關卡2・霓虹客棧","關卡3・競技擂台","關卡4・峽谷工廠","關卡5・基地試煉","關卡6・血衣大樓","關卡7・首都決戰"][Math.min(6,Math.max(0,hero.stage-2))]}</div>
 <div className="game-wrap" style={{backgroundImage:`url(${scenes[Math.min(6,Math.max(0,hero.stage-2))]})`,backgroundSize:"cover",backgroundPosition:"center"}}>
 <div className="hud">陳破軍 Lv{hero.level}<div className="bar"><div className="hp" style={{width:`${hero.hp/hero.maxHp*100}%`}}/></div>生命 {hero.hp}/{hero.maxHp}<div className="bar"><div className="mp" style={{width:`${hero.mp/hero.maxMp*100}%`}}/></div>能量 {hero.mp}/{hero.maxMp}</div>
 <div className="menu-btns">{["地圖","任務","背包","武功","系統"].map(b=><button key={b} onClick={()=>setPanel(panel===b?"":b)}>{b}</button>)}</div>
 <canvas ref={ref} width={640} height={480} style={{maxWidth:"100%",height:"auto"}}/>
 {panel==="地圖"&&<p>現代都市（目前）→青石鎮→競技擂台→峽谷工廠→獸甲基地→血衣大樓→首都</p>}
 {panel==="任務"&&<p>{hero.stage===0?"找指揮官說話":hero.stage===1?"找工程師":hero.stage===2?"挑戰村東鬣狗甲頭目":hero.stage<9?chapters[hero.stage-3].name+"：找NPC挑戰Boss":"全章完成"}</p>}
 {panel==="背包"&&<p>斷刀、半塊兵符、能量修復 x{hero.potion}</p>}
 {panel==="武功"&&<p>虎爪擊、獸魂斬{hero.level>=3?"、連鎖爪擊":"（Lv3解鎖）"}{hero.level>=5?"、熱血爆發":"（Lv5解鎖）"}</p>}
 {panel==="系統"&&<p>自動存檔中。方向鍵/WASD移動，空白鍵對話，手機用觸控按鈕。</p>}
 {battle&&<div className="grid-board">{Array.from({length:48},(_,i)=>{const gx=i%8,gy=Math.floor(i/8);
   const isH=gx===grid.hx&&gy===grid.hy,isE=gx===grid.ex&&gy===grid.ey;
   const d=Math.abs(gx-grid.hx)+Math.abs(gy-grid.hy);
   const cls=isH?"cell hero":isE?"cell enemy":!grid.moved&&d<=3?"cell move":d<=2?"cell atk":"cell";
   return <button key={i} className={cls} onClick={()=>{if(!grid.moved&&d<=3&&!isE){setGrid({...grid,hx:gx,hy:gy,moved:true});setBattle({...battle,log:"陳破軍移動完成，選擇攻擊技能。"})}}}>{isH?"破軍":isE?battle.name.slice(0,2):""}</button>})}</div>}
 <div className="msg-bar">{battle?battle.log:msg}</div>
 {!battle&&<><div className="dpad"><button onPointerDown={hold("arrowup")} onPointerUp={hold("arrowup")} onPointerLeave={hold("arrowup")}>↑</button><br/>
 <button onPointerDown={hold("arrowleft")} onPointerUp={hold("arrowleft")} onPointerLeave={hold("arrowleft")}>←</button>
 <button onPointerDown={hold("arrowright")} onPointerUp={hold("arrowright")} onPointerLeave={hold("arrowright")}>→</button><br/>
 <button onPointerDown={hold("arrowdown")} onPointerUp={hold("arrowdown")} onPointerLeave={hold("arrowdown")}>↓</button></div>
 <button className="talk-btn" onClick={talk}>對話</button></>}
 </div>
 {battle&&<><p>{battle.name} 生命 {battle.hp}/{battle.max}</p>{bar(battle.hp,battle.max,"#c33")}
 <div><button onClick={()=>act("atk")}>虎爪擊</button><button onClick={()=>act("skill")}>獸魂斬（能量10）</button>
 <button onClick={()=>act("chain")}>虎尾鏈擊（能量12）</button><button onClick={()=>act("combo")}>連鎖爪擊 Lv3</button><button onClick={()=>act("potion")}>能量修復</button><button onClick={()=>act("defend")}>防禦</button><button onClick={()=>act("flee")}>逃跑</button></div></>}
 <button onClick={()=>{localStorage.removeItem("pojun");save(init);setBattle(null);setMsg("重新開始：陳破軍，去找指揮官。")}}>重新開始</button>
 <button onClick={onBack}>返回首頁</button>
 </section></main>}
