import {useState,useRef,useEffect} from "react";
import {img as heroImg} from "./chenxiang";
import {wangFullImg} from "./wangFull";
import {wangTalkImg} from "./wangTalk";
import {bgInImg} from "./bgIn";
import {homeBgImg} from "./homeBg";
import {heroTalkInkImg} from "./heroTalkInk";

const SAVE_VERSION=2;
const slotKey=(i:number)=>`luanshi-manual-slot-${i+1}`;
type Stage="explore"|"talk"|"battle"|"won"|"lost";
type Save={version:number;savedAt:string;chapter:string;stage:Stage;heroTroop:number;enemyTroop:number;turn:number;pos:{x:number;y:number};buff:number;guard:boolean;talk:number;defeatedWang:boolean};
type Slot=Save|null|"corrupt";
const fresh={stage:"explore" as Stage,heroTroop:50,enemyTroop:80,turn:1,pos:{x:44,y:60},buff:0,guard:false,talk:0};
const stages:Stage[]=["explore","talk","battle","won","lost"];
function validSave(s:any):s is Save{
  return !!s&&s.version===SAVE_VERSION&&typeof s.savedAt==="string"&&!isNaN(Date.parse(s.savedAt))
    &&stages.includes(s.stage)&&Number.isFinite(s.heroTroop)&&Number.isFinite(s.enemyTroop)
    &&Number.isFinite(s.turn)&&s.pos&&Number.isFinite(s.pos.x)&&Number.isFinite(s.pos.y)
    &&Number.isFinite(s.buff)&&typeof s.guard==="boolean"&&Number.isFinite(s.talk);
}
function readSlots():Slot[]{
  return [0,1,2].map(i=>{
    try{
      const raw=localStorage.getItem(slotKey(i));
      if(!raw)return null;
      const s=JSON.parse(raw);
      return validSave(s)?s:"corrupt";
    }catch{return "corrupt"}
  });
}
const stageLabel=(st:Stage)=>st==="explore"?"探索":st==="talk"?"劇情對話":st==="battle"?"戰鬥中":st==="won"?"已擊敗王三":"敗北";
const enemyPos={x:66,y:76};
const talkLines=[
  {name:"王三",img:wangTalkImg,text:"糧倉交出來，不然燒了員山村！"},
  {name:"陳翔",img:heroTalkInkImg,text:"糧倉沒了，全村都得餓死！民兵，跟我守村！"},
];

export default function App(){
  const [screen,setScreen]=useState("home");
  const [stage,setStage]=useState<Stage>(fresh.stage);
  const [pos,setPos]=useState(fresh.pos);
  const [heroTroop,setHeroTroop]=useState(fresh.heroTroop);
  const [enemyTroop,setEnemyTroop]=useState(fresh.enemyTroop);
  const [turn,setTurn]=useState(fresh.turn);
  const [buff,setBuff]=useState(fresh.buff);
  const [guard,setGuard]=useState(fresh.guard);
  const [talk,setTalk]=useState(fresh.talk);
  const [slots,setSlots]=useState<Slot[]>(readSlots);
  const [saveMenu,setSaveMenu]=useState(false);
  const [confirmBox,setConfirmBox]=useState<{title:string;text:string;action:()=>void}|null>(null);
  const [busy,setBusy]=useState(false);
  const [fx,setFx]=useState<{side:string;dmg:number;key:number}|null>(null);
  const [msg,setMsg]=useState("點地面移動，前往村口找王三");
  const [view,setView]=useState({scale:1,x:0,y:0});
  const boardRef=useRef<HTMLDivElement>(null);
  const dragRef=useRef<any>(null);
  const pinchRef=useRef<any>(null);
  const suppressRef=useRef(false);
  const timers=useRef<number[]>([]);

  // 手動存檔：沒有按「儲存」就不寫入任何存檔（無自動存檔）
  useEffect(()=>()=>{timers.current.forEach(clearTimeout)},[]);
  const later=(fn:()=>void,ms:number)=>{timers.current.push(window.setTimeout(fn,ms))};

  const clampView=(v:any)=>{
    const el=boardRef.current;const w=el?el.clientWidth:0,h=el?el.clientHeight:0;
    const scale=Math.min(3,Math.max(1,v.scale));
    const mx=w*(scale-1)/2,my=h*(scale-1)/2;
    return{scale,x:Math.min(mx,Math.max(-mx,v.x)),y:Math.min(my,Math.max(-my,v.y))};
  };
  const onWheel=(e:any)=>{
    const el=boardRef.current;if(!el)return;
    const r=el.getBoundingClientRect();
    const cx=e.clientX-r.left-r.width/2,cy=e.clientY-r.top-r.height/2;
    setView(v=>{const ns=Math.min(3,Math.max(1,v.scale*(e.deltaY<0?1.12:0.89)));const k=ns/v.scale;return clampView({scale:ns,x:cx-(cx-v.x)*k,y:cy-(cy-v.y)*k})});
  };
  const onPointerDown=(e:any)=>{
    if(e.pointerType==="touch"){
      const pts=pinchRef.current?.pts||{};pts[e.pointerId]={x:e.clientX,y:e.clientY};pinchRef.current={pts};
      if(Object.keys(pts).length===2){const a:any=Object.values(pts);pinchRef.current.dist=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);pinchRef.current.view=view;suppressRef.current=true}
      return;
    }
    dragRef.current={x:e.clientX,y:e.clientY,vx:view.x,vy:view.y,moved:false};
  };
  const onPointerMove=(e:any)=>{
    if(e.pointerType==="touch"&&pinchRef.current?.pts?.[e.pointerId]){
      pinchRef.current.pts[e.pointerId]={x:e.clientX,y:e.clientY};
      const a:any=Object.values(pinchRef.current.pts);
      if(a.length===2&&pinchRef.current.dist){const d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);setView(clampView({...pinchRef.current.view,scale:pinchRef.current.view.scale*d/pinchRef.current.dist}))}
      return;
    }
    const d=dragRef.current;if(!d)return;
    const dx=e.clientX-d.x,dy=e.clientY-d.y;
    if(Math.abs(dx)+Math.abs(dy)>6){d.moved=true;suppressRef.current=true;setView(v=>clampView({...v,x:d.vx+dx,y:d.vy+dy}))}
  };
  const onPointerUp=(e:any)=>{
    if(pinchRef.current?.pts)delete pinchRef.current.pts[e.pointerId];
    dragRef.current=null;setTimeout(()=>suppressRef.current=false,80);
  };
  const fullscreen=()=>{
    const el=document.documentElement as any;
    if(document.fullscreenElement)document.exitFullscreen();
    else if(el.requestFullscreen)el.requestFullscreen();
  };

  const moveTo=(e:any)=>{
    if(suppressRef.current||stage!=="explore"||busy)return;
    const el=boardRef.current;if(!el)return;
    const r=el.getBoundingClientRect();
    // undo pan/zoom (transform-origin center) to get scene percent
    const px=((e.clientX-r.left-r.width/2-view.x)/view.scale+r.width/2)/r.width*100;
    const py=((e.clientY-r.top-r.height/2-view.y)/view.scale+r.height/2)/r.height*100;
    let tx=Math.min(94,Math.max(6,px));
    let ty=Math.min(90,Math.max(20,py));
    const distEnemy=Math.hypot(tx-enemyPos.x,ty-enemyPos.y);
    if(enemyTroop>0&&distEnemy<9){tx=enemyPos.x-9;ty=enemyPos.y;}
    setPos({x:tx,y:ty});
    setMsg("陳翔前往目的地…");
    if(enemyTroop>0&&Math.hypot(tx-enemyPos.x,ty-enemyPos.y)<15){
      setBusy(true);
      later(()=>{setBusy(false);setTalk(0);setStage("talk");setMsg("王三攔在村口！")},800);
    }
  };

  const advanceTalk=()=>{
    if(talk+1<talkLines.length){setTalk(talk+1);return}
    setStage("battle");setMsg("戰鬥開始：選擇指令");
  };

  const enemyTurn=(et:number,currentGuard:boolean)=>{
    if(et<=0){
      setEnemyTroop(0);setStage("won");setBusy(false);setFx(null);
      setMsg("勝利！村民推陳翔當村長，下一關待續");
      return;
    }
    const dmg=currentGuard?4:8;
    setFx({side:"hero",dmg,key:Date.now()});
    later(()=>{
      const ht=heroTroop-dmg;
      setHeroTroop(Math.max(0,ht));setGuard(false);setTurn(t=>t+1);setBusy(false);
      if(ht<=0){setStage("lost");setMsg("敗北：民兵潰散")}
      else setMsg(`王三反擊，民兵-${dmg}${currentGuard?"（結陣減傷）":""}`);
      later(()=>setFx(null),700);
    },650);
  };

  const act=(k:string)=>{
    if(stage!=="battle"||busy)return;
    setBusy(true);
    if(k==="振奮軍心"){
      setBuff(10);setMsg("振奮軍心！下次揮刀+10");
      later(()=>enemyTurn(enemyTroop,false),750);return;
    }
    if(k==="結陣"){
      setGuard(true);setMsg("結陣！本回合受傷減半");
      later(()=>enemyTurn(enemyTroop,true),750);return;
    }
    if(k==="待機"){
      setMsg("待機，觀察敵勢");
      later(()=>enemyTurn(enemyTroop,false),750);return;
    }
    const dmg=12+buff;
    setBuff(0);
    const et=enemyTroop-dmg;
    setFx({side:"enemy",dmg,key:Date.now()});
    setMsg(`揮刀命中，盜賊-${dmg}${dmg>12?"（含振奮+10）":""}`);
    later(()=>{
      setEnemyTroop(Math.max(0,et));
      later(()=>{setFx(null);enemyTurn(et,false)},500);
    },650);
  };

  const resetGame=()=>{
    timers.current.forEach(clearTimeout);timers.current=[];
    setStage("explore");setPos(fresh.pos);setHeroTroop(50);setEnemyTroop(80);
    setTurn(1);setBuff(0);setGuard(false);setTalk(0);setBusy(false);setFx(null);
    setView({scale:1,x:0,y:0});setSaveMenu(false);setScreen("game");
    setMsg("新遊戲：點地面移動，前往村口找王三");
  };
  const askNewGame=()=>setConfirmBox({title:"開始新遊戲",text:"確定要開始新遊戲嗎？未手動儲存的進度會消失，手動存檔不會被刪除。",action:resetGame});
  const applySave=(s:Save)=>{
    timers.current.forEach(clearTimeout);timers.current=[];
    setStage(s.stage);setPos(s.pos);setHeroTroop(s.heroTroop);setEnemyTroop(s.enemyTroop);
    setTurn(s.turn);setBuff(s.buff);setGuard(s.guard);setTalk(Math.min(s.talk,talkLines.length-1));
    setBusy(false);setFx(null);setView({scale:1,x:0,y:0});setSaveMenu(false);setScreen("game");
    setMsg(s.stage==="won"?"讀檔完成：村民推陳翔當村長，下一關待續":s.stage==="battle"?"讀檔完成：戰鬥繼續，選擇指令":s.stage==="lost"?"讀檔完成：敗北，可重打":"讀檔完成：點地面移動，前往村口找王三");
  };
  const latestSave=():Save|null=>{
    const valid=slots.filter((x):x is Save=>!!x&&x!=="corrupt");
    if(!valid.length)return null;
    return valid.sort((a,b)=>Date.parse(b.savedAt)-Date.parse(a.savedAt))[0];
  };
  const doSave=(i:number)=>{
    const save:Save={version:SAVE_VERSION,savedAt:new Date().toISOString(),chapter:"第一章・員山村",stage,heroTroop,enemyTroop,turn,pos,buff,guard,talk,defeatedWang:enemyTroop<=0||stage==="won"};
    try{localStorage.setItem(slotKey(i),JSON.stringify(save));setSlots(readSlots());setMsg(`已儲存到存檔${i+1}`)}
    catch{setMsg("儲存失敗：瀏覽器儲存空間不可用")}
  };
  const askSave=(i:number)=>{
    if(slots[i])setConfirmBox({title:`覆蓋存檔${i+1}`,text:`存檔${i+1}已有進度，確定要覆蓋嗎？`,action:()=>doSave(i)});
    else doSave(i);
  };
  const askLoad=(i:number)=>{
    const s=slots[i];
    if(!s)return;
    if(s==="corrupt"){setMsg(`存檔${i+1}無法讀取：存檔損壞或版本不相容`);return}
    applySave(s);
  };
  const askDelete=(i:number)=>setConfirmBox({title:`刪除存檔${i+1}`,text:`確定要刪除存檔${i+1}嗎？刪除後無法復原。`,action:()=>{
    try{localStorage.removeItem(slotKey(i))}catch{}
    setSlots(readSlots());setMsg(`已刪除存檔${i+1}`);
  }});
  const saveMenuBox=saveMenu&&<div className="modalShade" onClick={()=>setSaveMenu(false)}>
    <div className="saveMenu" onClick={e=>e.stopPropagation()}>
      <h2>手動存檔</h2><p className="saveNote">沒有按儲存就不會存檔。選一格儲存、讀取或刪除。</p>
      {slots.map((s,i)=><div key={i} className="slotRow">
        <div className="slotInfo"><b>存檔{i+1}</b>
          {s===null&&<span>空</span>}
          {s==="corrupt"&&<span className="corrupt">無法讀取：存檔損壞或版本不相容</span>}
          {s&&s!=="corrupt"&&<span>{s.chapter}・{stageLabel(s.stage)}<br/>民兵{s.heroTroop}／盜賊{s.enemyTroop}・回合{s.turn}<br/>{new Date(s.savedAt).toLocaleString("zh-TW")}</span>}
        </div>
        <div className="slotBtns">
          <button onClick={()=>askSave(i)}>儲存</button>
          <button disabled={!s||s==="corrupt"} onClick={()=>askLoad(i)}>讀取</button>
          <button disabled={!s} onClick={()=>askDelete(i)}>刪除</button>
        </div>
      </div>)}
      <button className="closeMenu" onClick={()=>setSaveMenu(false)}>關閉</button>
    </div>
  </div>;
  const confirmModal=confirmBox&&<div className="modalShade confirmShade">
    <div className="confirmBox"><h2>{confirmBox.title}</h2><p>{confirmBox.text}</p>
      <div className="slotBtns"><button onClick={()=>{const a=confirmBox.action;setConfirmBox(null);a()}}>確定</button>
      <button onClick={()=>setConfirmBox(null)}>取消</button></div>
    </div>
  </div>;
  const retryBattle=()=>{
    setHeroTroop(50);setEnemyTroop(80);setTurn(1);setBuff(0);setGuard(false);setFx(null);
    setStage("battle");setMsg("重打：戰鬥開始，選擇指令");
  };

  const latest=latestSave();
  if(screen==="home")return <div className="home" style={{backgroundImage:`url(${homeBgImg})`}}><div className="homeShade"><p className="homeSub">大曜王朝・末日亂世</p><h1 className="homeTitle">亂世英雄</h1><div className="homeBtns">{latest&&<button onClick={()=>applySave(latest)}>繼續遊戲</button>}<button onClick={askNewGame}>開始新遊戲</button><button onClick={()=>setScreen("info")}>角色資訊</button></div></div>{confirmModal}</div>;
  if(screen==="info")return <div className="home" style={{backgroundImage:`url(${homeBgImg})`}}><div className="infoCard"><img src={heroImg} alt="陳翔"/><h2>陳翔，字子浚</h2><p>2026年現代人，穿越回大曜王朝末年員山村。帶現代科技文明知識，在古代發揮專長：水車灌溉、改良農具、製藥防疫、火藥兵器、村莊防禦。</p><p>帶民兵50守村，逐步走向統一天下。</p><p><b>主動：振奮軍心</b>（下次揮刀+10）<br/><b>被動：天下興亡，匹夫有責</b>（兵力低不潰逃）</p><div className="homeBtns">{latest&&<button onClick={()=>applySave(latest)}>繼續遊戲</button>}<button onClick={askNewGame}>開始新遊戲</button><button onClick={()=>setScreen("home")}>回首頁</button></div></div>{confirmModal}</div>;

  const quest=stage==="won"?"第一章完成・陳翔當村長，下一關待續":stage==="battle"||stage==="lost"?"第一章・擊退王三，守住糧倉":"第一章・守住糧倉，前往村口";
  const phalanx=(img:string,cls:string)=>(<div className={"phalanx "+cls}>{Array.from({length:10},(_,i)=><img key={i} src={img} alt=""/>)}</div>);

  return <div className="wrap">
    <header><h1>亂世英雄</h1><span>大曜王朝・陳翔2026穿越</span><button onClick={()=>setScreen("home")}>首頁</button><span>員山村・回合{turn}</span><button onClick={()=>{setSlots(readSlots());setSaveMenu(true)}}>儲存</button><button onClick={askNewGame}>重新開始</button><button onClick={fullscreen}>全螢幕</button><button onClick={()=>setView({scale:1,x:0,y:0})}>重置視角</button></header>

    <div className="board planD" ref={boardRef} onWheel={onWheel} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onClick={moveTo}>
      {stage!=="battle"&&stage!=="lost"&&<>
        <div className="viewport village" style={{backgroundImage:`url(${bgInImg})`,transform:`translate(${view.x}px,${view.y}px) scale(${view.scale})`}}>
          <div className="unit exploreUnit heroWalk" style={{left:pos.x+"%",top:pos.y+"%"}}>
            <img src={heroImg} alt="陳翔"/><b className="troop blue">民兵 {Math.max(0,heroTroop)}</b>
          </div>
          {enemyTroop>0&&stage!=="won"&&<div className="unit exploreUnit" style={{left:enemyPos.x+"%",top:enemyPos.y+"%"}}>
            <span className="questMark">！</span><img src={wangFullImg} alt="王三"/><b className="troop red">盜賊 {Math.max(0,enemyTroop)}</b>
          </div>}
        </div>
        <div className="questBox">{quest}</div>
        {stage==="won"&&<div className="storyBanner">勝利！村民推陳翔當村長<br/><small>下一關待續</small></div>}
      </>}

      {(stage==="battle"||stage==="lost")&&<div className="battleScene" style={{backgroundImage:`url(${bgInImg})`}}>
        <div className="battleShade">
          <h2>員山村口・戰鬥　回合{turn}</h2>
          <div className="troopBars">
            <div className="troopBar"><span>陳翔・民兵 {Math.max(0,heroTroop)}/50</span><div className="bar"><i className="fillBlue" style={{width:Math.max(0,heroTroop/50*100)+"%"}}/></div>{buff>0&&<em>振奮軍心：下次揮刀+10</em>}</div>
            <div className="troopBar right"><span>王三・盜賊 {Math.max(0,enemyTroop)}/80</span><div className="bar"><i className="fillRed" style={{width:Math.max(0,enemyTroop/80*100)+"%"}}/></div></div>
          </div>
          <div className="battleField">
            <div className={"side left"+(fx?.side==="enemy"?" chargeRight":"")}>
              {phalanx(heroImg,"ally")}
              <div className="general"><img src={heroImg} alt="陳翔"/><b className="troop blue">陳翔・民兵 {Math.max(0,heroTroop)}</b></div>
              {fx?.side==="hero"&&<span key={fx.key} className="dmgFloat">-{fx.dmg}</span>}
            </div>
            <b className="vs">VS</b>
            <div className={"side right"+(fx?.side==="hero"?" chargeLeft":"")}>
              <div className="general"><img src={wangFullImg} alt="王三"/><b className="troop red">王三・盜賊 {Math.max(0,enemyTroop)}</b></div>
              {phalanx(wangFullImg,"enemy")}
              {fx?.side==="enemy"&&<><span className="slash"/><span key={fx.key} className="dmgFloat">-{fx.dmg}</span></>}
              {fx?.side==="hero"&&<span className="slash reverse"/>}
            </div>
          </div>
          <p className="battleMsg">{msg}</p>
          {stage==="battle"
            ?<div className="acts battleActs">{["揮刀","振奮軍心","結陣","待機"].map(k=><button key={k} disabled={busy} onClick={()=>act(k)}>{k}{k==="揮刀"&&buff>0?" +10":""}</button>)}</div>
            :<div className="overBox">敗北：民兵潰散<button onClick={retryBattle}>重打</button><button onClick={()=>{setSlots(readSlots());setSaveMenu(true)}}>儲存</button><button onClick={askNewGame}>重新開始</button></div>}
        </div>
      </div>}

      {stage==="talk"&&<div className="talkBar talkOverlay" onClick={(e)=>{e.stopPropagation();advanceTalk()}}>
        <img src={talkLines[talk].img} alt={talkLines[talk].name+"對話立繪"}/>
        <div className="talkText"><b>{talkLines[talk].name}</b><p>{talkLines[talk].text}</p><small>{talk+1} / {talkLines.length}　點一下繼續</small></div>
      </div>}
    </div>

    {stage!=="battle"&&stage!=="lost"&&<div className="panel explorePanel">
      <div><b>陳翔</b> 2026穿越・現代科技知識<br/>主動：振奮軍心（下次揮刀+10）<br/>被動：天下興亡，匹夫有責（兵力低不潰逃）</div>
      <div className="exploreHint">{stage==="talk"?"劇情對話中，點對話框繼續":stage==="won"?"第一章完成，下一關待續":"點地面移動・拖動視角・滾輪縮放"}</div>
    </div>}
    <p className="msg">{msg}</p>
    {saveMenuBox}{confirmModal}
  </div>;
}
