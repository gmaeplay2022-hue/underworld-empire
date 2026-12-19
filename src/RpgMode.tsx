import { useEffect, useRef, useState } from "react";
const houses=[{x:60,y:60,w:110,h:80},{x:430,y:50,w:130,h:90},{x:90,y:320,w:120,h:85},{x:450,y:330,w:120,h:80}];
const npcs=[{x:320,y:140,n:"村長宋前",t:"翔浚，村口來了流民，先去看看。",c:"#888"},{x:180,y:240,n:"阿妹",t:"山裡鳥叫不對，今夜別睡死。",c:"#a55"},{x:500,y:230,n:"宋秩丞",t:"糧倉還剩三百石，要省著分。",c:"#55a"}];
export default function RpgMode({onBack}:{onBack:()=>void}){
 const ref=useRef<HTMLCanvasElement>(null);const [msg,setMsg]=useState("方向鍵 / WASD 移動，靠近村民按空白鍵對話");
 useEffect(()=>{const cv=ref.current!,x=cv.getContext("2d")!,k:Record<string,number>={};
  const talk=()=>{const n=npcs.find(n=>Math.hypot(n.x-p.x,n.y-p.y)<55);setMsg(n?`${n.n}：「${n.t}」`:"附近沒有人。")};
  const kd=(e:KeyboardEvent)=>{k[e.key]=1;if(e.key===" ")talk()};const ku=(e:KeyboardEvent)=>k[e.key]=0;
  addEventListener("keydown",kd);addEventListener("keyup",ku);
  let p={x:320,y:300},f={x:290,y:330},trail:{x:number,y:number}[]=[],frame=0,raf=0;
  const hit=(nx:number,ny:number)=>houses.some(h=>nx>h.x-14&&nx<h.x+h.w+14&&ny>h.y-10&&ny<h.y+h.h+18)||nx<20||nx>620||ny<30||ny>460;
  const person=(px:number,py:number,c:string,label:string)=>{const bob=Math.sin(frame/6)*2;
   x.fillStyle="rgba(0,0,0,.25)";x.beginPath();x.ellipse(px,py+18,14,5,0,0,7);x.fill();
   x.fillStyle=c;x.fillRect(px-10,py-6+bob,20,24);x.fillStyle="#f2c79b";x.beginPath();x.arc(px,py-16+bob,10,0,7);x.fill();
   x.fillStyle="#222";x.fillRect(px-10,py-26+bob,20,7);x.fillRect(px-9,py+18,7,12);x.fillRect(px+2,py+18,7,12);
   x.fillStyle="#fff";x.font="12px sans-serif";x.textAlign="center";x.fillText(label,px,py-34+bob)};
  const loop=()=>{frame++;const dx=(k.ArrowRight||k.d?3:0)-(k.ArrowLeft||k.a?3:0),dy=(k.ArrowDown||k.s?3:0)-(k.ArrowUp||k.w?3:0);
   if(dx||dy){if(!hit(p.x+dx,p.y))p.x+=dx;if(!hit(p.x,p.y+dy))p.y+=dy;trail.push({x:p.x,y:p.y});if(trail.length>28)trail.shift()}
   const t=trail[0]||p;f.x+=(t.x-24-f.x)*.12;f.y+=(t.y+8-f.y)*.12;
   x.fillStyle="#7a9a5b";x.fillRect(0,0,640,480);x.fillStyle="#c2a878";x.fillRect(0,215,640,55);x.fillRect(295,0,55,480);
   x.fillStyle="#5b8db8";x.fillRect(0,430,640,50);
   houses.forEach(h=>{x.fillStyle="#e8dcc0";x.fillRect(h.x,h.y,h.w,h.h);x.fillStyle="#6b4a2f";x.beginPath();x.moveTo(h.x-8,h.y);x.lineTo(h.x+h.w/2,h.y-32);x.lineTo(h.x+h.w+8,h.y);x.fill();x.fillStyle="#4a3220";x.fillRect(h.x+h.w/2-12,h.y+h.h-34,24,34)});
   npcs.forEach((n,i)=>person(n.x+Math.sin(frame/40+i*2)*18,n.y,n.c,n.n));
   person(f.x,f.y,"#445","彥騰");person(p.x,p.y,"#333","翔浚");raf=requestAnimationFrame(loop)};
  loop();return()=>{cancelAnimationFrame(raf);removeEventListener("keydown",kd);removeEventListener("keyup",ku)}},[]);
 return <main className="shell"><section className="panel"><div className="kicker">RPG模式・員山村</div>
 <canvas ref={ref} width={640} height={480} style={{maxWidth:"100%",height:"auto",background:"#7a9a5b"}}/>
 <p>{msg}</p><button onClick={onBack}>返回天下入口</button></section></main>}
