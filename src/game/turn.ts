import type { Person, Relationship, Squad, WorldEvent, WorldState } from "./world";
import { settleTerritoryCompetition } from "./competition.ts";
export type PolicyAction = "community" | "governance" | "development";
export type TurnResult = { world: WorldState; message: string };
const clamp=(n:number,min=0,max=100)=>Math.max(min,Math.min(max,n));
export function initialPlayerStats(){return {cash:120,reputation:20,trust:52,publicPressure:8,dailyIncome:5,dailyUpkeep:2};}
function statusFor(score:number):Relationship["status"]{return score>=65?"allied":score>=30?"friendly":score<=-65?"hostile":score<=-30?"rival":"neutral";}
function pairKey(a:string,b:string){return [a,b].sort().join("|");}
function setRelation(world:WorldState,a:string,b:string,score:number):Relationship[]{const key=pairKey(a,b);const rest=world.relationships.filter(r=>pairKey(r.fromFactionId,r.toFactionId)!==key);return [...rest,{fromFactionId:a,toFactionId:b,score:clamp(score,-100,100),status:statusFor(clamp(score,-100,100))}];}
function relationScore(world:WorldState,a:string,b:string){return world.relationships.find(r=>pairKey(r.fromFactionId,r.toFactionId)===pairKey(a,b))?.score??0;}
function event(world:WorldState,category:WorldEvent["category"],title:string,description:string):WorldEvent{return {id:"event-"+world.day+"-"+(world.events.length+1),day:world.day,category,title,description};}
function record(world:WorldState,message:string){return [message,...world.history].slice(0,150);}
export function advanceDay(world:WorldState):TurnResult{
 if(!world.player)return {world,message:"請先建立你的義軍，再開始每日軍議。"};
 const current=world.playerStats??initialPlayerStats();let player=world.player?{...world.player}:undefined;const controlled=world.districts.filter(d=>d.controllerId==="player");
 const income=current.dailyIncome+controlled.reduce((sum,d)=>{const manager=world.people.find(p=>p.id===d.managerPersonId&&p.status==="active");const deputies=(d.deputyPersonIds??[]).map(id=>world.people.find(p=>p.id===id&&p.status==="active")).filter((p):p is Person=>!!p);const managementBonus=manager?Math.floor(manager.management/25):0;const deputyBonus=deputies.reduce((n,p)=>n+Math.floor(p.management/50),0);return sum+Math.floor(d.economy*.025)+managementBonus+deputyBonus;},0);const upkeep=current.dailyUpkeep+Math.max(0,Math.floor((controlled.length-1)/4));const cash=Math.max(0,current.cash+income-upkeep);const day=world.day+1;
 const playerStats={...current,cash,reputation:clamp(current.reputation+(controlled.length?1:0)),trust:clamp(current.trust+(current.cash>=upkeep?1:-2)),publicPressure:clamp(current.publicPressure+(controlled.some(d=>d.stability<42)?2:-1))};
 const districts=world.districts.map(d=>{const playerControlled=d.controllerId==="player";const attention=playerControlled?clamp(d.governmentAttention+(playerStats.publicPressure>=55?2:playerStats.publicPressure<=25?-1:0)):d.governmentAttention;const manager=world.people.find(p=>p.id===d.managerPersonId&&p.status==="active");const deputyCount=(d.deputyPersonIds??[]).filter(id=>world.people.some(p=>p.id===id&&p.status==="active")).length;const stabilityBonus=playerControlled?(manager?Math.floor(manager.leadership/35):0)+deputyCount:0;return {...d,governmentAttention:attention,stability:clamp(d.stability+(stabilityBonus>0?1:0)-(playerControlled&&attention>=80?1:0)),influences:{...d.influences}};});const factions=world.factions.map(f=>({...f}));let relationships=[...world.relationships];let people=world.people.map(p=>{const age=p.age+(day%365===0?1:0);const health=clamp(p.health-(day%180===0?1:0));const retired=p.status==="active"&&(age>=78||health<=0);return {...p,age,health,status:retired?"retired" as const:p.status};});const generatedEvents:WorldEvent[]=[];
 const retiredLeaders=people.filter((p,i)=>(p.role==="勢力之主"||p.role==="義軍盟主"||p.role==="新任盟主")&&p.status==="retired"&&world.people[i].status==="active");
 for(const retired of retiredLeaders){let successor=people.find(p=>p.factionId===retired.factionId&&p.familyId===retired.familyId&&p.status==="active");if(successor){people=people.map(p=>p.id===successor?.id?{...p,age:Math.max(18,Math.min(p.age,retired.age-18)),generation:retired.generation+1,parentIds:[retired.id],role:"新任盟主",status:"active" as const}:p);}else{const id="person-successor-"+retired.id+"-"+day;successor={id,name:["林懷瑾","陳清晏","周景行","許安瀾","沈知微"][((world.seed+day+retired.id.length)%5)],age:18,generation:retired.generation+1,factionId:retired.factionId,familyId:retired.familyId,parentIds:[retired.id],role:"新任盟主",combat:38,intelligence:54,leadership:45,charisma:50,management:48,loyalty:85,health:100,status:"active"};people.push(successor);}if(retired.factionId==="player"&&player)player.leaderName=successor.name;generatedEvents.push(event({...world,day,events:[...world.events,...generatedEvents]},"organization","世代承繼",retired.name+"卸下盟主之位，"+(successor?.name??"新任繼承者")+"接掌旗號，承繼大業。"));}
 if(day%365===0){
  for(const faction of factions.filter(f=>f.isMajor&&f.id!=="player")){
   const turnoverSignal=(world.seed+day+faction.id.length*17)%7;
   const cadres=people.filter(p=>p.factionId===faction.id&&p.role==="核心英傑"&&p.status==="active").sort((a,b)=>a.loyalty-b.loyalty);
   if(cadres.length&&faction.cohesion<58&&turnoverSignal===0){
    const departing=cadres[0];people=people.map(p=>p.id===departing.id?{...p,status:"retired" as const,role:"卸任英傑"}:p);
    const candidates=people.filter(p=>p.factionId===faction.id&&p.role==="帳下英傑"&&p.status==="active").sort((a,b)=>(b.management+b.leadership+b.intelligence)-(a.management+a.leadership+a.intelligence));
    if(candidates[0])people=people.map(p=>p.id===candidates[0].id?{...p,role:"核心英傑",loyalty:clamp(p.loyalty+5)}:p);
    const eventText=departing.name+"辭去帳下要職，勢力依現有人才重新分派職司。";
    generatedEvents.push(event({...world,day,events:[...world.events,...generatedEvents]},"organization","帳下英傑人事調整",faction.name+"："+eventText));
   }
  }
 }
 for(const faction of factions.filter(f=>f.id!=="player")){
  const target=districts.filter(d=>d.status!=="controlled"||d.controllerId===faction.id||(d.controllerId==="player"&&relationScore({...world,relationships},faction.id,"player")<=-30)).sort((a,b)=>(a.influences[faction.id]??0)-(b.influences[faction.id]??0))[0];
  if(target){const drift=1+((world.seed+day*11+faction.id.length*7+target.id.length)%3);target.influences[faction.id]=clamp((target.influences[faction.id]??0)+drift);if(target.controllerId==="player")target.influences.player=clamp((target.influences.player??0)-Math.max(1,Math.floor(drift/2)));
   if(target.controllerId===null&&target.influences[faction.id]>=66){target.controllerId=faction.id;target.status="controlled";faction.strength=clamp(faction.strength+1,0,100);generatedEvents.push(event({...world,day,events:[...world.events,...generatedEvents]},"territory","新勢力據城而立",faction.name+"在"+target.name+"站穩腳跟，旗號初立。"));}else if(target.controllerId==="player"&&target.influences[faction.id]>=70&&(target.influences.player??0)<55){target.controllerId=faction.id;target.status="controlled";generatedEvents.push(event({...world,day,events:[...world.events,...generatedEvents]},"territory","城池據守出現變化",faction.name+"在"+target.name+"聲勢大盛，原據守關係就此變動。"));}
  }
  if(day%7===0)faction.cohesion=clamp(faction.cohesion+(faction.treasury>60?1:-1));faction.treasury=Math.max(0,faction.treasury+Math.floor(faction.strength*.04)-3);
 }

 // AI factions now make one bounded, deterministic management decision each week.
 if(day%7===0){
  for(const faction of factions.filter(f=>f.id!=="player")){
   const owned=districts.filter(d=>d.controllerId===faction.id);
   const roster=people.filter(p=>p.factionId===faction.id&&p.status==="active");
   const available=roster.filter(p=>!districts.some(d=>d.managerPersonId===p.id||(d.deputyPersonIds??[]).includes(p.id)));
   const profile=faction.archetype.includes("商幫")||faction.archetype.includes("世家")?"business":faction.archetype.includes("義軍")||faction.archetype.includes("武林")?"community":faction.archetype.includes("書院")?"diplomatic":faction.archetype.includes("藩鎮")||faction.archetype.includes("邊軍")?"cohesion":"balanced";
   const roll=(world.seed+day*31+faction.id.length*17+faction.strength*3)%100;
   let actionText="";
   const understaffed=owned.find(d=>!d.managerPersonId&&available.length>0);
   const recruitNeeded=roster.length<7&&faction.treasury>=18;
   const developmentTarget=owned.slice().sort((a,b)=>a.development-b.development)[0];
   const stabilityTarget=owned.slice().sort((a,b)=>a.stability-b.stability)[0];
   if(understaffed&&faction.treasury>=6&&(profile==="business"||profile==="balanced"||profile==="community")){
    const manager=available.slice().sort((a,b)=>b.management-a.management)[0];
    understaffed.managerPersonId=manager.id;faction.treasury-=6;
    actionText="任命"+manager.name+"鎮守"+understaffed.name+"，總理軍政";
   }else if(recruitNeeded&&(profile==="cohesion"||profile==="community"||roll<28)){
    const n=roster.length+1;const id="ai-"+faction.id+"-member-"+day;
    const surnames=["林","陳","周","許","黃","吳","張","李"];const names=["懷瑾","守拙","長風","清晏","景行","疏影","既明","安瀾"];
    const pick=(offset:number,items:string[])=>items[(world.seed+day+faction.id.length*7+offset)%items.length];
    people.push({id,name:pick(n,surnames)+pick(n*3,names),age:24+(roll%25),factionId:faction.id,familyId:"family-"+faction.id,generation:1,parentIds:[],role:"帳下英傑",combat:30+roll%45,intelligence:38+(roll*3)%55,leadership:35+(roll*5)%55,charisma:35+(roll*7)%55,management:35+(roll*11)%55,loyalty:65+roll%31,health:100,status:"active"});
    faction.treasury-=18;actionText="招賢納士，擴充帳下英傑";
   }else if(owned.length&&faction.treasury>=8&&(profile==="business"||profile==="balanced"||roll<45)){
    developmentTarget.development=clamp(developmentTarget.development+2);developmentTarget.economy=clamp(developmentTarget.economy+1);
    faction.treasury-=8;actionText="撥銀修繕"+developmentTarget.name+"，興修水利市集";
   }else if(owned.length&&faction.treasury>=6){
    stabilityTarget.stability=clamp(stabilityTarget.stability+2);faction.cohesion=clamp(faction.cohesion+1);
    faction.treasury-=6;actionText="整頓"+stabilityTarget.name+"的關防與鄉里秩序";
   }else{
    faction.cohesion=clamp(faction.cohesion+(faction.treasury>=20?1:-1));
    actionText="清點府庫糧草，整軍備戰";
   }
   if(actionText){
    generatedEvents.push(event({...world,day,events:[...world.events,...generatedEvents]},"organization","勢力自主發展",faction.name+"："+actionText+"。"));
   }
  }
 }
 const playerFaction=factions.find(f=>f.id==="player");
 if(playerFaction){playerFaction.treasury=playerStats.cash;playerFaction.cohesion=clamp(Math.round((playerStats.trust+100-playerStats.publicPressure)/2));playerFaction.strength=clamp(24+controlled.length*3+Math.floor(playerStats.reputation*.2));}
 if(day%14===0){const ai=factions.filter(f=>f.id!=="player");for(let i=0;i<ai.length;i++){for(let j=i+1;j<ai.length;j++){const old=relationScore({...world,relationships},""+ai[i].id,""+ai[j].id);const drift=((world.seed+day+i*13+j*7)%3)-1;relationships=setRelation({...world,relationships},ai[i].id,ai[j].id,old+drift);}}}
 if(day%30===0&&factions.filter(f=>!f.isMajor&&f.id!=="player").length<18&&districts.some(d=>d.status==="unclaimed"&&!d.controllerId)){
  const n=factions.filter(f=>!f.isMajor&&f.id!=="player").length+1;const id="emergent-"+day;const name=["青禾義社","海風船幫","城南義盟","山海聯寨","歸鄉互助社"][n%5]+"・第"+n+"寨";
  factions.push({id,name,archetype:"新興義軍",description:"由鄉里百姓與年輕豪傑自然凝聚的虛構義軍。",strength:16+((world.seed+day)%18),founded:154+Math.floor(day/365),isMajor:false,cohesion:60,treasury:55});
  people.push({id:"person-"+id+"-leader",name:["葉行舟","陳疏影","高克己","林含章","周望舒"][n%5],age:25+(n%18),factionId:id,familyId:"family-"+id,generation:1,parentIds:[],role:"勢力之主",combat:35+(n%36),intelligence:45+(n%31),leadership:45+(n%25),charisma:52+(n%24),management:48+(n%27),loyalty:80,health:100,status:"active"});
  for(const other of factions.filter(f=>f.id!==id))relationships.push({fromFactionId:id,toFactionId:other.id,score:0,status:"neutral"});
  generatedEvents.push(event({...world,day,events:[...world.events,...generatedEvents]},"organization","新興義軍揭竿",name+"由鄉里百姓逐步凝聚成形，成為逐鹿天下的新勢力。"));
 }
 const competition=settleTerritoryCompetition(world,districts,factions,day);
 districts.splice(0,districts.length,...competition.districts);
 generatedEvents.push(...competition.events);
 if(day%7===0){const stable=districts.filter(d=>d.stability>=65).length;generatedEvents.push({...event({...world,day,events:[...world.events,...generatedEvents]},"community","州府邸報","本週共有 "+stable+" 座城池維持安定。鄉里父老邀請你的義軍參與賑濟與祭典。"),choices:[{id:"support",label:"開倉賑濟鄉里（12）"},{id:"organize",label:"召開軍議整軍（8）"},{id:"decline",label:"婉拒邀請"}],resolved:false});}
 if(day%365===0)generatedEvents.push(event({...world,day,events:[...world.events,...generatedEvents]},"organization","歲首軍議","新的一年開始，各勢力重新檢視英傑職司與承繼安排。"));
 const history=generatedEvents.reduce((h,e)=>[e.title+"："+e.description,...h].slice(0,150),record(world,"第 "+day+" 日結算：進項 "+income+" 兩、軍費支出 "+upkeep+" 兩，府庫存銀 "+cash+" 兩。"));
 return {world:{...world,day,player,playerStats,districts,factions,people,relationships,events:[...generatedEvents,...world.events].slice(0,80),history},message:"第 "+day+" 日軍議結算完成：進項 "+income+" 兩、支出 "+upkeep+" 兩，各方勢力與天下事件已更新。"};
}
export function applyPolicy(world:WorldState,action:PolicyAction):TurnResult{
 if(!world.player)return {world,message:"請先建立你的義軍。"};const current=world.playerStats??initialPlayerStats();
 const policy:Record<PolicyAction,{cost:number;label:string}>={community:{cost:8,label:"賑濟鄉里"},governance:{cost:6,label:"整軍肅紀"},development:{cost:14,label:"屯田建設"}};
 const item=policy[action];if(current.cash<item.cost)return {world,message:"府庫存銀不足：此項政令需要 "+item.cost+" 兩。"};
 const playerStats={...current,cash:current.cash-item.cost,reputation:clamp(current.reputation+(action==="community"?4:action==="development"?1:0)),trust:clamp(current.trust+(action==="governance"?5:action==="community"?2:1)),publicPressure:clamp(current.publicPressure-(action==="community"?3:action==="governance"?1:0)),dailyIncome:current.dailyIncome+(action==="development"?2:0)};
 return {world:{...world,playerStats,history:record(world,"盟主頒下政令："+item.label+"。")},message:"已施行「"+item.label+"」，軍心民望已更新。"};
}
export function claimDistrict(world:WorldState,districtId:string):TurnResult{
 if(!world.player)return {world,message:"請先建立你的義軍。"};const district=world.districts.find(d=>d.id===districtId);if(!district)return {world,message:"找不到指定城池。"};if(district.controllerId)return {world,message:"此城已有據守勢力，請透過外交縱橫或聲勢競爭改變局勢。"};
 const current=world.playerStats??initialPlayerStats();const cost=district.status==="neutral"?32:22;if(current.cash<cost)return {world,message:"府庫存銀不足，需要 "+cost+" 兩。"};
 const playerStats={...current,cash:current.cash-cost,reputation:clamp(current.reputation+2),publicPressure:clamp(current.publicPressure+(district.status==="neutral"?2:1))};
 const districts=world.districts.map(d=>d.id===districtId?{...d,controllerId:"player",status:"controlled" as const,influences:{...d.influences,player:78},stability:clamp(d.stability-2),reformStage:"reforming" as const,reformProgress:0,localSupport:clamp(Math.round(d.stability*.45)),recruitPool:Math.max(3,Math.min(12,Math.floor(d.population/8)))}:d);const msg="你的義軍取得「"+district.name+"」的據守權，旗號就此立起。";
 return {world:{...world,playerStats,districts,history:record(world,msg)},message:msg};
}
export function negotiate(world:WorldState,factionId:string):TurnResult{
 if(!world.player)return {world,message:"請先建立你的義軍。"};const faction=world.factions.find(f=>f.id===factionId);if(!faction||factionId==="player")return {world,message:"找不到可交涉的勢力。"};
 const current=world.playerStats??initialPlayerStats();if(current.cash<5)return {world,message:"府庫存銀不足，遣使交涉需要 5 兩。"};const negotiator=world.people.filter(p=>p.factionId==="player"&&p.status==="active").reduce((best,p)=>Math.max(best,p.charisma??p.diplomacy??50),0);const score=clamp(relationScore(world,"player",factionId)+8+Math.round(negotiator*.08),-100,100);const relationships=setRelation(world,"player",factionId,score);
 const playerStats={...current,cash:current.cash-5,trust:clamp(current.trust+1)};const msg="遣使與「"+faction.name+"」會盟交涉，雙方關係目前為「"+({allied:"同盟",friendly:"友好",neutral:"中立",rival:"競爭",hostile:"敵對"}[statusFor(score)])+"」。";
 return {world:{...world,playerStats,relationships,history:record(world,msg)},message:msg};
}
export function recruitPerson(world:WorldState):TurnResult{
 if(!world.player)return {world,message:"請先建立你的義軍。"};const current=world.playerStats??initialPlayerStats();const roster=world.people.filter(p=>p.factionId==="player"&&p.status==="active");
 if(roster.length>=8)return {world,message:"核心英傑已達 8 人上限。"};if(current.cash<30)return {world,message:"府庫存銀不足，招募英傑需要 30 兩。"};
 const names=["沈懷瑾","方守拙","江疏影","葉行舟","高清晏","邱長風","宋含章","杜既明","簡望舒","許景行"];const index=(world.seed+world.day+roster.length*7)%names.length;
 const person:Person={id:"person-player-"+(roster.length+1),name:names[index],age:24+(world.seed+world.day)%24,factionId:"player",familyId:"family-staff-"+(roster.length+1),generation:1,parentIds:[],role:"核心英傑",combat:30+((world.seed+11)%51),intelligence:40+((world.seed+23)%41),leadership:40+(world.seed%31),charisma:40+((world.seed+29)%41),management:45+((world.seed+17)%31),loyalty:68,health:100,status:"active"};
 const playerStats={...current,cash:current.cash-30,trust:clamp(current.trust+2),dailyUpkeep:current.dailyUpkeep+1};const msg="英傑「"+person.name+"」慕名來投，入帳下聽用，擅長政務與縱橫。";
 return {world:{...world,people:[...world.people,person],playerStats,history:record(world,msg)},message:msg};
}
export function resolveDispute(world:WorldState,districtId:string):TurnResult{
 if(!world.player)return {world,message:"請先建立你的義軍。"};const district=world.districts.find(d=>d.id===districtId);if(!district||!district.controllerId||district.controllerId==="player")return {world,message:"請選擇由其他勢力據守的城池。"};
 const current=world.playerStats??initialPlayerStats();const opponent=world.factions.find(f=>f.id===district.controllerId);if(!opponent)return {world,message:"無法辨識對方勢力。"};if(current.cash<35)return {world,message:"府庫存銀不足，遣使周旋需要 35 兩。"};
 const own=world.factions.find(f=>f.id==="player");const leaders=world.people.filter(p=>p.factionId==="player"&&p.status==="active");const talent=leaders.reduce((n,p)=>n+p.combat*.08+p.intelligence*.12+p.leadership*.12+(p.loyalty>=60?2:0),0);
 const roll=((world.seed+world.day*31+district.id.length*17+world.history.length*13)%21)-10;const score=(own?.strength??22)+current.reputation*.3+current.trust*.2+talent*.6+roll;const defense=opponent.strength*.55+district.stability*.15+(100-(district.influences.player??0))*.08;const won=score>=defense;
 const playerStats={...current,cash:current.cash-35,publicPressure:clamp(current.publicPressure+(won?5:9)),trust:clamp(current.trust+(won?2:-5)),reputation:clamp(current.reputation+(won?3:-2))};
 const relationships=setRelation(world,"player",opponent.id,relationScore(world,"player",opponent.id)+(won?-5:-15));const districts=world.districts.map(d=>d.id!==districtId?d:won?{...d,controllerId:"player",status:"controlled" as const,influences:{...d.influences,player:82,[opponent.id]:Math.min(35,d.influences[opponent.id]??20)}}:{...d,stability:clamp(d.stability-5),influences:{...d.influences,player:clamp((d.influences.player??0)+8)}});
 const msg=won?"周旋得利：你的義軍取得「"+district.name+"」的據守權。":"周旋未果：「"+district.name+"」的局勢更加緊張。";
 return {world:{...world,playerStats,districts,relationships,history:record(world,msg)},message:msg};
}
export function assignDistrictStaff(world:WorldState,districtId:string,personId:string|null,role:"manager"|"deputy"="manager"):TurnResult{
 if(!world.player)return {world,message:"請先建立你的義軍。"};
 const district=world.districts.find(d=>d.id===districtId);
 if(!district||district.controllerId!=="player")return {world,message:"只能安排自己據守城池的人員。"};
 if(personId!==null){
  const person=world.people.find(p=>p.id===personId&&p.factionId==="player"&&p.status==="active");
  if(!person)return {world,message:"只能任命在任的帳下英傑。"};
  const occupied=world.districts.find(d=>d.id!==districtId&&(d.managerPersonId===personId||(d.deputyPersonIds??[]).includes(personId)));
  if(occupied)return {world,message:"此英傑已鎮守他城，請先調整原職司。"};
  if(role==="deputy"&&district.managerPersonId===personId)return {world,message:"鎮守主將不能同時擔任副將。"};
  if(role==="deputy"&&(district.deputyPersonIds??[]).includes(personId))return {world,message:"此英傑已是本城副將。"};
  if(role==="manager"&&(district.deputyPersonIds??[]).includes(personId))return {world,message:"此英傑目前是本城副將，請先解除副將職司。"};
 }
 if(role==="deputy"&&personId&&(district.deputyPersonIds??[]).filter(id=>id!==personId).length>=2)return {world,message:"每座城池最多安排兩名副將。"};
 const districts=world.districts.map(d=>{if(d.id!==districtId)return d;if(role==="manager")return {...d,managerPersonId:personId};const deputies=(d.deputyPersonIds??[]).filter(id=>id!==personId);return {...d,deputyPersonIds:personId?[...deputies,personId]:deputies};});
 const name=personId?world.people.find(p=>p.id===personId)?.name??"英傑":"職司空缺";
 const msg=(role==="manager"?"鎮守主將":"副將")+"已更新："+name+"。";
 return {world:{...world,districts,history:record(world,msg)},message:msg};
}
export function developDistrict(world:WorldState,districtId:string):TurnResult{
 if(!world.player)return {world,message:"請先建立你的義軍。"};const district=world.districts.find(d=>d.id===districtId);if(!district||district.controllerId!=="player")return {world,message:"只能修繕自己據守的城池。"};
 const current=world.playerStats??initialPlayerStats();if(current.cash<18)return {world,message:"府庫存銀不足，修繕城池需要 18 兩。"};
 const playerStats={...current,cash:current.cash-18,reputation:clamp(current.reputation+1)};const districts=world.districts.map(d=>d.id===districtId?{...d,development:clamp(d.development+7),stability:clamp(d.stability+4),economy:clamp(d.economy+3)}:d);
 const msg="完成「"+district.name+"」的城防修繕與市集整頓，繁榮與安定提升。";return {world:{...world,playerStats,districts,history:record(world,msg)},message:msg};
}

export function reformDistrict(world:WorldState,districtId:string):TurnResult{
 if(!world.player)return {world,message:"請先建立你的義軍。"};
 const district=world.districts.find(d=>d.id===districtId);
 if(!district||district.controllerId!=="player")return {world,message:"只能整頓自己據守的城池。"};
 const current=world.playerStats??initialPlayerStats();const cost=16;
 if(current.cash<cost)return {world,message:"府庫存銀不足，整頓城池需要 "+cost+" 兩。"};
 const progress=Math.min(4,(district.reformProgress??0)+1);
 const stage=progress>=4?"established" as const:progress>=2?"developing" as const:"reforming" as const;
 const districts=world.districts.map(d=>d.id===districtId?{...d,reformStage:stage,reformProgress:progress,stability:clamp(d.stability+5),development:clamp(d.development+3),localSupport:clamp((d.localSupport??35)+7),governmentAttention:clamp(d.governmentAttention+(progress===1?1:0))}:d);
 const playerStats={...current,cash:current.cash-cost,reputation:clamp(current.reputation+1),trust:clamp(current.trust+2),publicPressure:clamp(current.publicPressure-1)};
 const label=stage==="established"?"固若金湯":stage==="developing"?"百廢俱興":"初定人心";
 const msg="「"+district.name+"」完成一項整頓，進度 "+progress+"/4，進入「"+label+"」階段。";
 return {world:{...world,playerStats,districts,history:record(world,msg)},message:msg};
}
export function recruitLocalMembers(world:WorldState,districtId:string):TurnResult{
 if(!world.player)return {world,message:"請先建立你的義軍。"};
 const district=world.districts.find(d=>d.id===districtId);
 if(!district||district.controllerId!=="player")return {world,message:"只能在自己據守的城池招募鄉勇義士。"};
 if((district.reformProgress??0)<1)return {world,message:"請先完成至少一項城池整頓，贏得基本民心。"};
 const pool=district.recruitPool??Math.max(3,Math.min(12,Math.floor(district.population/8)));
 if(pool<=0)return {world,message:"此城目前沒有可招募的鄉勇人選，請先持續經營民心。"};
 const current=world.playerStats??initialPlayerStats();if(current.cash<12)return {world,message:"府庫存銀不足，招募鄉勇需要 12 兩。"};
 const roster=world.people.filter(p=>p.factionId==="player"&&p.status==="active");
 if(roster.length>=30)return {world,message:"帳下人馬已達 30 人上限。"};
 const count=Math.min(pool,30-roster.length,1+((world.seed+world.day+district.id.length)%2));
 const people:Person[]=Array.from({length:count},(_,i)=>{const n=roster.length+i+1;return {id:"local-"+district.id+"-"+(district.recruitPool??pool)+"-"+world.day+"-"+i,name:["林長風","陳守拙","張疏影","黃既白","吳扶搖","李含章","周景行","許清晏"][(world.seed+world.day+n)%8],age:20+((world.seed+world.day+n*3)%25),factionId:"player",familyId:"local-family-"+district.id+"-"+n,generation:1,parentIds:[],role:"鄉勇義士",combat:25+((world.seed+n*7)%46),intelligence:35+((world.seed+n*11)%51),leadership:20+((world.seed+n*5)%45),charisma:35+((world.seed+n*13)%56),management:25+((world.seed+n*17)%51),loyalty:55+((world.seed+n*3)%36),health:100,status:"active" as const};});
 const districts=world.districts.map(d=>d.id===districtId?{...d,recruitPool:pool-count,localSupport:clamp((d.localSupport??40)+count*3)}:d);
 const playerStats={...current,cash:current.cash-12,trust:clamp(current.trust+count*2),dailyUpkeep:current.dailyUpkeep+count};
 const msg="從「"+district.name+"」招募 "+count+" 位鄉勇義士入伍，已登入英雄名冊。";
 return {world:{...world,people:[...world.people,...people],districts,playerStats,history:record(world,msg)},message:msg};
}
export function resolveWorldEvent(world:WorldState,eventId:string,choiceId:string):TurnResult{
 if(!world.player)return {world,message:"請先建立你的義軍。"};
 const target=world.events.find(e=>e.id===eventId);if(!target||target.resolved||!target.choices?.some(c=>c.id===choiceId))return {world,message:"這項事件已處理或選項不存在。"};
 const current=world.playerStats??initialPlayerStats();
 const cost=choiceId==="support"?12:choiceId==="organize"?8:0;
 if(current.cash<cost)return {world,message:"府庫存銀不足，無法執行這項決策。"};
 const playerStats={...current,cash:current.cash-cost,reputation:clamp(current.reputation+(choiceId==="support"?4:choiceId==="organize"?1:0)),trust:clamp(current.trust+(choiceId==="support"?3:choiceId==="organize"?5:-2)),publicPressure:clamp(current.publicPressure+(choiceId==="support"?-3:choiceId==="decline"?2:-1))};
 const events=world.events.map(e=>e.id===eventId?{...e,resolved:true}:e);
 const label=target.choices.find(c=>c.id===choiceId)?.label??choiceId;
 const msg="軍議決策「"+target.title+"」：選擇"+label+"。";
 return {world:{...world,playerStats,events,history:record(world,msg)},message:msg};
}


export function createSquad(world:WorldState,name:string):TurnResult{
 if(!world.player)return {world,message:"請先建立你的義軍。"};
 const roster=world.people.filter(p=>p.factionId==="player"&&p.status==="active"&&p.role!=="義軍盟主");
 const assigned=new Set((world.squads??[]).flatMap(s=>s.memberPersonIds));
 const available=roster.filter(p=>!assigned.has(p.id));
 if(available.length<2)return {world,message:"至少需要兩名尚未編營的在任英傑。"};
 const members=available.slice(0,Math.min(5,available.length));
 const leader=[...members].sort((a,b)=>(b.leadership+(b.prestige??b.charisma))-(a.leadership+(a.prestige??a.charisma)))[0];
 const squad:Squad={id:"squad-"+world.day+"-"+((world.squads??[]).length+1),name:name.trim()||"義軍營伍 "+((world.squads??[]).length+1),leaderPersonId:leader.id,memberPersonIds:members.map(p=>p.id),morale:Math.round(members.reduce((n,p)=>n+p.loyalty,0)/members.length),locationDistrictId:world.player.startDistrictId,purpose:"district"};
 const msg="已編成「"+squad.name+"」，由 "+leader.name+" 擔任營將，共 "+members.length+" 人。營伍可用於鎮守城池、屯田建設與遣使周旋。";
 return {world:{...world,squads:[...(world.squads??[]),squad],history:[msg,...world.history].slice(0,150)},message:msg};
}
