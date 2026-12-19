import { COUNTY_DEFINITIONS, type County, type District, type Faction, type Person, type Relationship, type Squad, type WorldEvent, type WorldState } from "./world.ts";
const DB_NAME="jianghu-local";const DB_VERSION=3;const LEGACY_STORE="worlds";const STORE="worldSaves";
function openDb():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{const request=indexedDB.open(DB_NAME,DB_VERSION);request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(LEGACY_STORE))db.createObjectStore(LEGACY_STORE,{keyPath:"slot"});if(!db.objectStoreNames.contains(STORE)){const store=db.createObjectStore(STORE,{keyPath:"id"});store.createIndex("worldId","worldId",{unique:false});store.createIndex("savedAt","savedAt",{unique:false});}};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
export type SaveSlot={slot:number;label:string;world:WorldState;savedAt:string};
export type SaveKind="auto"|"history"|"manual";
export type WorldSave={id:string;worldId:string;kind:SaveKind;slot?:number;label:string;world:WorldState;savedAt:string};
const clamp=(n:number)=>Math.max(0,Math.min(100,Number.isFinite(n)?n:50));
// --- Ancient-world migration -------------------------------------------------
// Saves from the former modern game (generatorVersion < 2.0.0, exported as
// "jianghu-save") are converted in place to the ancient 《山河聚義》 world:
// prefecture/city names, faction archetypes, hero roles and narrative text are
// remapped by stable internal IDs so old saves load instead of crashing.
const LEGACY_COUNTY_NAMES: Record<string,string> = {"台北市":"衡京府","新北市":"臨衡州","基隆市":"滄瀾州","桃園市":"青溪州","新竹市":"篁竹州","新竹縣":"雲嶺州","苗栗縣":"蒼梧州","台中市":"中衡州","彰化縣":"嘉禾州","南投縣":"南嶺州","雲林縣":"雲澤州","嘉義市":"義陽州","嘉義縣":"歸義州","台南市":"南衡州","高雄市":"高嶺州","屏東縣":"屏山州","宜蘭縣":"宜瀾州","花蓮縣":"花嶼州","台東縣":"東瀾州","澎湖縣":"蓬壺州","金門縣":"金嶼州","連江縣":"連嶼州"};
const ARCHETYPE_MAP: Record<string,string> = {"地方組織":"義軍聯盟","商業勢力":"商幫盟會","地方派系":"世家門閥","產業勢力":"商幫盟會","地下勢力":"武林門派","外來勢力":"邊軍世家","地方網絡":"鄉里豪強","新興地方網絡":"新興義軍","玩家組織":"玩家義軍"};
const ARCHETYPE_DESCRIPTIONS: Record<string,string> = {"藩鎮節度":"擁兵自重的一方節度，據州府、守關隘，與朝廷若即若離。","世家門閥":"累世簪纓的門閥世家，門生故吏遍布州府，聲望即是兵馬。","商幫盟會":"掌鹽鐵糧道與水陸商路的商幫盟會，銀兩與糧草源源不絕。","武林門派":"劍派刀門並立江湖，一紙英雄帖便能聚起各路好漢。","義軍聯盟":"因苛政揭竿而起的義軍聯盟，靠民心與義氣維繫軍心。","邊軍世家":"世代戍邊的將門世家，軍紀森嚴，最重糧道與關防。","書院清流":"書院清流與寒門士子結社議政，以清議與人心爭天下。","鄉里豪強":"由鄉里宗族、行會與地方豪傑逐步凝聚的虛構勢力。","新興義軍":"由鄉里百姓與年輕豪傑自然凝聚的虛構義軍。","玩家義軍":"由玩家立旗聚義、親自經營的虛構義軍。"};
const ROLE_MAP: Record<string,string> = {"領導者":"勢力之主","新任領導者":"新任盟主","組織領導者":"義軍盟主","核心幹部":"核心英傑","重要成員":"帳下英傑","地方成員":"鄉勇義士","地方關鍵人物":"在野賢才","政治人物":"朝廷命官","行政人物":"州府長史","執法人員":"邊關守將","司法人物":"御史言官","離任幹部":"卸任英傑"};
const SKILL_MAP: Record<string,string> = {"組織管理":"治軍練兵","溝通協調":"外交縱橫","財務規劃":"糧草調度","公共關係":"招賢納士","產業經營":"勸農興商","人才培育":"招賢納士","策略判斷":"兵法韜略","地方服務":"勸農興商"};
const TENDENCY_MAP: Record<string,string> = {"商業競逐型":"商路競逐型","地方派系型":"世家爭衡型","產業發展型":"商路競逐型","權力競爭型":"藩鎮割據型","外來勢力型":"武林結盟型"};
const MIGRATED_FACTION_NAMES = ["朔北節度府","蒼梧藩鎮","臨衡世家","九嶺商幫","青冥劍派","白馬義盟","鎮海軍府","衡麓書院","雲澤水寨","金嶼海盟","南嶺刀門","嘉禾糧盟","東瀾船幫","歸義聯寨","中衡鏢盟","蓬壺商會"];
const MIGRATED_LOCAL_NAMES = ["鄉里義社","山寨聯盟","渡口船幫","市集商會","宗族聯盟","驛路鏢局","漁鹽盟會","藥農互助社","鐵匠行會","書院門生會"];
const DISTRICT_SUFFIXES = [["城","關","渡"],["城","寨","驛"],["城","港","津"]];
function scrubText(text:string):string{
 let out=text;
 for(const [legacy,ancient] of Object.entries(LEGACY_COUNTY_NAMES)) out=out.split(legacy).join(ancient);
 const pairs:[string,string][]=[["新竹縣新豐鄉","雲嶺州青石驛"],["江湖世界","大衡天下"],["玩家組織","玩家義軍"],["新生組織","新立義軍"],["組織領導者","義軍盟主"],["新任領導者","新任盟主"],["核心幹部","核心英傑"],["重要成員","帳下英傑"],["地方成員","鄉勇義士"],["地方關鍵人物","在野賢才"],["地方行動小隊","義軍營伍"],["地方公益","賑濟鄉里"],["內部治理","整軍肅紀"],["長期建設","屯田建設"],["公共壓力","朝廷關注"],["團隊信任","軍心"],["地方支持","民心支持"],["政府關注","朝廷關注"],["領導者","勢力之主"],["領導人","盟主"],["幹部","英傑"],["組織","勢力"],["地盤","城池"],["資金","存銀"],["社區","鄉里"],["政府","朝廷"],["縣市","州府"],["商業","商幫"],["產業","行會"],["地下","草莽"],["派系","門閥"],["外來","外州"],["手機","書信"],["電話","傳書"],["茶行","茶肆"],["台灣","大衡"],["江湖","山河"],["世界","天下"],["地方","鄉里"]];
 for(const [legacy,ancient] of pairs) out=out.split(legacy).join(ancient);
 return out;
}
function ancientCounty(county:County):County{
 const definition=COUNTY_DEFINITIONS.find(c=>c.id===county.id);
 return definition?{...county,name:definition.name,region:definition.region,x:definition.x,y:definition.y}:{...county,name:scrubText(county.name),region:scrubText(county.region??"")};
}
function ancientDistricts(districts:District[],counties:County[]):District[]{
 const counters=new Map<string,number>();
 return districts.map(d=>{
  const county=counties.find(c=>c.id===d.countyId);
  const countyIndex=Math.max(0,COUNTY_DEFINITIONS.findIndex(c=>c.id===d.countyId));
  const j=counters.get(d.countyId)??0; counters.set(d.countyId,j+1);
  const base=(county?.name??"衡州").replace(/[府州]$/,"");
  return {...d,name:base+DISTRICT_SUFFIXES[countyIndex%3][j%3]};
 });
}

export function migrateWorld(input:unknown):WorldState{
 if(!input||typeof input!=="object")throw new Error("存檔格式錯誤");
 const raw=input as Partial<WorldState>&{factions?:Array<Partial<Faction>&{id:string}>;people?:Person[];relationships?:Relationship[];events?:WorldEvent[]};
 if(!Array.isArray(raw.counties)||!Array.isArray(raw.districts)||!Array.isArray(raw.factions))throw new Error("存檔缺少必要天下資料");
 if(!Number.isFinite(raw.seed)||!Number.isFinite(raw.day)||raw.day!<1||typeof raw.name!=="string")throw new Error("存檔基本資料不完整");
 const legacy=raw.generatorVersion!=="2.0.0";
 const counties=legacy?(raw.counties as County[]).map(ancientCounty):raw.counties as County[];
 const districts=legacy?ancientDistricts(raw.districts as District[],counties):raw.districts as District[];
 let majorIndex=0; let localIndex=0;
 const factions=raw.factions.map(f=>{
  const archetype=legacy?(ARCHETYPE_MAP[f.archetype??""]??f.archetype??"鄉里豪強"):(f.archetype??"鄉里豪強");
  let name=f.name??"無名勢力";
  if(legacy&&f.id!=="player"){
   name=f.isMajor?MIGRATED_FACTION_NAMES[majorIndex++%MIGRATED_FACTION_NAMES.length]:MIGRATED_LOCAL_NAMES[localIndex++%MIGRATED_LOCAL_NAMES.length]+"・第"+localIndex+"寨";
  }else if(legacy&&(name==="新生組織"||name==="玩家組織")) name="新立義軍";
  return {...f,name,archetype,description:legacy?(ARCHETYPE_DESCRIPTIONS[archetype]??scrubText(f.description??"")):f.description,goals:legacy?(f.goals??[]).map(scrubText):f.goals,worldRole:legacy?archetype:f.worldRole,founded:legacy&&Number.isFinite(f.founded)&&f.founded!>300?96+(f.founded!%58):(f.founded??154),cohesion:clamp(f.cohesion??60),treasury:Math.max(0,f.treasury??100)} as Faction;
 });
 const people=Array.isArray(raw.people)?raw.people.map(p=>({...p,role:legacy?(ROLE_MAP[p.role]??scrubText(p.role)):p.role,skills:legacy&&p.skills?p.skills.map(skill=>SKILL_MAP[skill]??skill):p.skills,values:legacy&&p.values?scrubText(p.values):p.values,ambition:legacy&&p.ambition?scrubText(p.ambition):p.ambition,background:legacy?"出身與經歷皆依天下種子生成的虛構古裝人物。":p.background,combat:clamp(Number.isFinite(p.combat)?p.combat:42),intelligence:clamp(Number.isFinite(p.intelligence)?p.intelligence:Math.round(((p.management??50)+(p.diplomacy??50))/2)),charisma:clamp(Number.isFinite(p.charisma)?p.charisma:(p.diplomacy??50)),leadership:clamp(p.leadership??50),management:clamp(p.management??50),prestige:clamp(p.prestige??p.charisma??50),loyalty:clamp(p.loyalty??50),familyId:p.familyId??"family-"+p.factionId,generation:p.generation??1,parentIds:p.parentIds??[]})):factions.map((f,i)=>({id:"migrated-"+f.id+"-leader",name:["陳懷瑾","周既明","林景行","許安瀾","郭守拙","黃長風"][i%6],age:42,factionId:f.id,familyId:"family-"+f.id,generation:1,parentIds:[],role:"勢力之主",combat:42,intelligence:55,leadership:55,charisma:50,management:55,prestige:50,loyalty:75,health:90,status:"active" as const}));
 const relationships=Array.isArray(raw.relationships)?raw.relationships:[];
 const squads=(Array.isArray((raw as any).squads)?(raw as any).squads:[]).map((squad:Squad)=>legacy?{...squad,name:scrubText(squad.name)}:squad);
 const events=(Array.isArray(raw.events)?raw.events:[{id:"migration-"+(raw.day??1),day:raw.day??1,category:"organization" as const,title:"卷宗資料升級",description:"舊版天下已升級至目前資料格式。"}])
  .map(e=>legacy?{...e,title:scrubText(e.title),description:scrubText(e.description),choices:e.choices?.map(c=>({...c,label:scrubText(c.label)}))}:e);
 const player=raw.player?{...raw.player,organizationName:legacy&&(raw.player.organizationName==="新生組織"||raw.player.organizationName==="玩家組織")?"新立義軍":raw.player.organizationName,birthplace:legacy?"雲嶺州青石驛":raw.player.birthplace}:raw.player;
 const name=legacy?scrubText(raw.name):raw.name;
 return {...raw,name,counties,districts,player,worldTendency:legacy&&raw.worldTendency?(TENDENCY_MAP[raw.worldTendency]??scrubText(raw.worldTendency)):raw.worldTendency,schemaVersion:2,generatorVersion:"2.0.0",day:Math.max(1,raw.day??1),factions,people,squads,relationships,events,history:Array.isArray(raw.history)?(legacy?raw.history.map(scrubText):raw.history):[],playerStats:raw.playerStats} as WorldState;
}
const writeQueues=new Map<string,Promise<void>>();
export function enqueueSlotWrite<K>(queues:Map<K,Promise<void>>,key:K,operation:()=>Promise<void>):Promise<void>{const previous=queues.get(key)??Promise.resolve();const current=previous.catch(()=>{}).then(operation);queues.set(key,current);return current.finally(()=>{if(queues.get(key)===current)queues.delete(key);});}
function worldIdentity(world:WorldState){return String(world.seed)+"-"+String(world.createdAt??"legacy").replace(/[^a-zA-Z0-9]/g,"");}
async function putRecord(record:WorldSave){await enqueueSlotWrite(writeQueues,record.id,async()=>{const db=await openDb();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).put(record);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}});}
async function getRecords(worldId?:string):Promise<WorldSave[]>{await Promise.all([...writeQueues.values()].map(p=>p.catch(()=>{})));const db=await openDb();try{return await new Promise<WorldSave[]>((resolve,reject)=>{const request=db.transaction(STORE).objectStore(STORE).getAll();request.onsuccess=()=>resolve((request.result as WorldSave[]).filter(r=>!worldId||r.worldId===worldId));request.onerror=()=>reject(request.error);});}finally{db.close();}}
async function deleteRecords(ids:string[]){if(!ids.length)return;const db=await openDb();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");for(const id of ids)tx.objectStore(STORE).delete(id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}finally{db.close();}}
export async function saveAuto(world:WorldState):Promise<void>{const snapshot=migrateWorld(structuredClone(world));const worldId=worldIdentity(snapshot);const now=new Date().toISOString();const history:WorldSave={id:worldId+":history:"+now,worldId,kind:"history",label:"第 "+snapshot.day+" 日・自動史冊",world:snapshot,savedAt:now};await putRecord({id:worldId+":auto",worldId,kind:"auto",label:snapshot.name,world:snapshot,savedAt:now});await putRecord(history);const retained=(await getRecords(worldId)).filter(r=>r.kind==="history").sort((a,b)=>b.savedAt.localeCompare(a.savedAt));await deleteRecords(retained.slice(30).map(r=>r.id));}
export async function saveManual(world:WorldState,slot:number):Promise<void>{if(!Number.isInteger(slot)||slot<1||slot>10)throw new Error("手動存檔槽必須介於 1 到 10");const snapshot=migrateWorld(structuredClone(world));const worldId=worldIdentity(snapshot);const now=new Date().toISOString();await putRecord({id:worldId+":manual:"+slot,worldId,kind:"manual",slot,label:snapshot.name+"・第 "+snapshot.day+" 日",world:snapshot,savedAt:now});}
export async function listAllWorldSaves():Promise<WorldSave[]>{const current=await getRecords();const db=await openDb();let legacy:SaveSlot[]=[];try{legacy=await new Promise<SaveSlot[]>((resolve,reject)=>{const request=db.transaction(LEGACY_STORE).objectStore(LEGACY_STORE).getAll();request.onsuccess=()=>resolve(request.result as SaveSlot[]);request.onerror=()=>reject(request.error);});}finally{db.close();}for(const old of legacy){try{const world=migrateWorld(old.world);const worldId=worldIdentity(world);const kind:SaveKind=old.slot===0?"auto":"manual";const record:WorldSave={id:worldId+":"+(kind==="auto"?"auto":"manual:"+old.slot),worldId,kind,slot:kind==="manual"?old.slot:undefined,label:old.label||world.name,world,savedAt:old.savedAt||new Date().toISOString()};if(!current.some(r=>r.id===record.id))await putRecord(record);}catch{/* skip malformed legacy slot; keep original untouched */}}return (await getRecords()).filter(r=>r.kind==="auto").sort((a,b)=>b.savedAt.localeCompare(a.savedAt));}
export async function listWorldSaves(world:WorldState):Promise<WorldSave[]>{const records=await getRecords(worldIdentity(world));return records.sort((a,b)=>{const order={auto:0,manual:1,history:2};return order[a.kind]-order[b.kind]||(b.savedAt.localeCompare(a.savedAt));});}
export async function loadWorldSave(id:string):Promise<WorldState|null>{const all=await getRecords();const record=all.find(r=>r.id===id);return record?migrateWorld(record.world):null;}
export async function restoreWorldSave(record:WorldSave,currentWorld?:WorldState):Promise<WorldState>{if(currentWorld)await saveAuto(currentWorld);return migrateWorld(structuredClone(record.world));}
export function exportWorld(world:WorldState){return JSON.stringify({format:"shanhe-save",formatVersion:1,exportedAt:new Date().toISOString(),world:migrateWorld(world)},null,2);}
export function parseWorldExport(json:string):WorldState{const parsed=JSON.parse(json) as unknown;if(!parsed||typeof parsed!=="object")throw new Error("存檔格式錯誤");const wrapped=parsed as {format?:string;formatVersion?:number;world?:unknown};return migrateWorld((wrapped.format==="shanhe-save"||wrapped.format==="jianghu-save")&&wrapped.formatVersion===1?wrapped.world:parsed);}
export async function importWorld(json:string):Promise<WorldState>{const world=parseWorldExport(json);await saveAuto(world);return world;}
// Legacy slot APIs remain for older clients and saved browser data.
export async function saveWorld(slot:number,world:WorldState):Promise<void>{if(!Number.isInteger(slot)||slot<0||slot>10)throw new Error("存檔槽必須介於 0 到 10");if(slot===0)return saveAuto(world);return saveManual(world,slot);}
export async function loadWorld(slot:number):Promise<WorldState|null>{const db=await openDb();try{const legacy=await new Promise<SaveSlot|undefined>((resolve,reject)=>{const request=db.transaction(LEGACY_STORE).objectStore(LEGACY_STORE).get(slot);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});if(legacy?.world)return migrateWorld(legacy.world);}finally{db.close();}return null;}
export async function listSaves():Promise<Array<{slot:number;label:string;savedAt:string}>>{const db=await openDb();try{const values=await new Promise<SaveSlot[]>((resolve,reject)=>{const request=db.transaction(LEGACY_STORE).objectStore(LEGACY_STORE).getAll();request.onsuccess=()=>resolve(request.result as SaveSlot[]);request.onerror=()=>reject(request.error);});return values.map(({slot,label,savedAt})=>({slot,label,savedAt})).sort((a,b)=>a.slot-b.slot);}finally{db.close();}}
