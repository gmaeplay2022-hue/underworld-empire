export type County = { id: string; name: string; region: string; districts: number; x: number; y: number; economy: number; population: number };
export type Faction = { id: string; name: string; archetype: string; description: string; strength: number; founded: number; isMajor: boolean; cohesion: number; treasury: number; headquartersCountyId?: string; influenceCountyIds?: string[]; goals?: string[]; internalTension?: number; worldRole?: string };
export type Person = { id: string; name: string; age: number; factionId: string; familyId: string; generation: number; parentIds: string[]; role: string; combat: number; intelligence: number; leadership: number; charisma: number; management: number; prestige?: number; loyalty: number; diplomacy?: number; health: number; status: "active" | "retired"; personality?: string; values?: string; ambition?: string; skills?: string[]; trust?: number; affinity?: number; respect?: number; fear?: number; background?: string; };
export type Relationship = { fromFactionId: string; toFactionId: string; score: number; status: "allied" | "friendly" | "neutral" | "rival" | "hostile" };
export type WorldEvent = { id: string; day: number; category: "community" | "organization" | "diplomacy" | "economy" | "territory"; title: string; description: string; choices?: Array<{id:string;label:string}>; resolved?: boolean };
export type District = { id: string; countyId: string; name: string; population: number; economy: number; development: number; stability: number; governmentAttention: number; controllerId: string | null; influences: Record<string, number>; status: "controlled" | "neutral" | "unclaimed"; reformStage?: "unmanaged" | "reforming" | "developing" | "established"; reformProgress?: number; localSupport?: number; recruitPool?: number; managerPersonId?: string | null; deputyPersonIds?: string[]; }
export type Squad = { id:string; name:string; leaderPersonId:string; memberPersonIds:string[]; morale:number; locationDistrictId:string | null; purpose:"district"|"development"|"liaison" };
export type PlayerStats = { cash: number; reputation: number; trust: number; publicPressure: number; dailyIncome: number; dailyUpkeep: number };
export type WorldState = { player?: { organizationName: string; leaderName: string; startDistrictId: string; birthplace?: string }; playerStats?: PlayerStats; schemaVersion: 2; generatorVersion: "1.0.0" | "1.1.0" | "1.2.0" | "1.3.0" | "2.0.0"; seed: number; name: string; day: number; difficulty: "standard"; worldTendency?: string; counties: County[]; factions: Faction[]; districts: District[]; people: Person[]; squads?: Squad[]; relationships: Relationship[]; events: WorldEvent[]; history: string[]; createdAt: string };

const countyRows: Array<[string,string,number,number,number]> = [
  ["taipei","衡京府",3,8,2],["new-taipei","臨衡州",3,7,3],["keelung","滄瀾州",3,12,2],["taoyuan","青溪州",3,5,4],["hsinchu-city","篁竹州",3,4,6],["hsinchu-county","雲嶺州",3,7,5],
  ["miaoli","蒼梧州",3,4,8],["taichung","中衡州",3,8,7],["changhua","嘉禾州",3,6,9],["nantou","南嶺州",3,10,8],["yunlin","雲澤州",3,4,11],
  ["chiayi-city","義陽州",3,7,11],["chiayi-county","歸義州",3,10,11],["tainan","南衡州",3,7,13],["kaohsiung","高嶺州",3,11,13],["pingtung","屏山州",3,13,14],
  ["yilan","宜瀾州",3,13,5],["hualien","花嶼州",3,14,8],["taitung","東瀾州",3,13,11],["penghu","蓬壺州",3,2,10],["kinmen","金嶼州",3,2,13],["lienchiang","連嶼州",3,3,2]
];
export const COUNTY_DEFINITIONS: County[] = countyRows.map(([id,name,districts,x,y],i)=>({id,name,region:i<6?"京畿北境":i<11?"中原":i<16?"江南嶺南":i<19?"東海之濱":"海外諸島",districts,x,y,economy:0,population:0}));
export const INITIAL_DISTRICT_COUNT = COUNTY_DEFINITIONS.reduce((n,c)=>n+c.districts,0);

const archetypes = [
  {type:"藩鎮節度",description:"擁兵自重的一方節度，據州府、守關隘，與朝廷若即若離。",size:"large",count:2},
  {type:"世家門閥",description:"累世簪纓的門閥世家，門生故吏遍布州府，聲望即是兵馬。",size:"medium",count:1},
  {type:"商幫盟會",description:"掌鹽鐵糧道與水陸商路的商幫盟會，銀兩與糧草源源不絕。",size:"large",count:1},
  {type:"武林門派",description:"劍派刀門並立江湖，一紙英雄帖便能聚起各路好漢。",size:"medium",count:1},
  {type:"義軍聯盟",description:"因苛政揭竿而起的義軍聯盟，靠民心與義氣維繫軍心。",size:"medium",count:1},
  {type:"邊軍世家",description:"世代戍邊的將門世家，軍紀森嚴，最重糧道與關防。",size:"medium",count:1},
  {type:"書院清流",description:"書院清流與寒門士子結社議政，以清議與人心爭天下。",size:"small",count:1}
] as const;
const factionNames = ["朔北節度府","蒼梧藩鎮","臨衡世家","九嶺商幫","青冥劍派","白馬義盟","鎮海軍府","衡麓書院","雲澤水寨","金嶼海盟","南嶺刀門","嘉禾糧盟","東瀾船幫","歸義聯寨","中衡鏢盟","蓬壺商會"];
const localNames = ["鄉里義社","山寨聯盟","渡口船幫","市集商會","宗族聯盟","驛路鏢局","漁鹽盟會","藥農互助社","鐵匠行會","書院門生會"];
const districtSuffixes = [["城","關","渡"],["城","寨","驛"],["城","港","津"]];
const surnames=["陳","林","黃","張","李","王","吳","劉","蔡","楊","許","鄭","謝","郭","洪","曾","邱","廖","周","徐"];
const givenNames=["懷瑾","守拙","長風","既白","清晏","望舒","行舟","歸塵","聽雨","扶搖","知微","慎行","懷玉","疏影","明夷","既明","允文","克己","安瀾","景行","思齊","若谷","含章","嘉樹"];
const personalities=["沉穩持重","俠義豪爽","果斷剛烈","謹慎多謀","重義輕財","冷靜善算","心懷蒼生","外柔內剛","銳意進取","深藏不露"];
const values=["重信義、守然諾","重綱紀、安鄉里","重名節、惜羽毛","重宗族、續香火","重實效、濟民生","重自立、不受制於人"];
const ambitions=["保境安民、守一方太平","結盟諸侯、擴大聲勢","招賢納士、培養繼承者","開倉賑濟、贏得民心","執掌州府、號令一方","匡扶社稷、再造乾坤"];
const skills=["兵法韜略","治軍練兵","糧草調度","築城守備","外交縱橫","勸農興商","招賢納士","機關器械"];
const tendencies=["藩鎮割據型","世家爭衡型","商路競逐型","武林結盟型","義軍四起型"];
function rng(seed:number){let a=seed>>>0;return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function pick<T>(r:()=>number,items:readonly T[]):T{return items[Math.floor(r()*items.length)];}
function shuffle<T>(r:()=>number,items:T[]):T[]{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function personName(r:()=>number){return pick(r,surnames)+pick(r,givenNames);}
function makePerson(r:()=>number,id:string,factionId:string,role:string,age:number,familyId:string,generation=1,parentIds:string[]=[]):Person{
 const personality=pick(r,personalities);
 return {id,name:personName(r),age,factionId,familyId,generation,parentIds,role,combat:25+Math.floor(r()*71),intelligence:35+Math.floor(r()*61),leadership:35+Math.floor(r()*61),charisma:30+Math.floor(r()*66),management:35+Math.floor(r()*61),prestige:30+Math.floor(r()*66),loyalty:45+Math.floor(r()*51),health:75+Math.floor(r()*26),status:"active",personality,values:pick(r,values),ambition:pick(r,ambitions),skills:shuffle(r,skills).slice(0,2+Math.floor(r()*2)),trust:35+Math.floor(r()*61),affinity:25+Math.floor(r()*71),respect:25+Math.floor(r()*71),fear:Math.floor(r()*41),background:"出身與經歷皆依天下種子生成的虛構古裝人物。"};
}
export function createWorld(seed:number,difficulty:"standard"="standard"):WorldState{
 const r=rng(seed); const counties=COUNTY_DEFINITIONS.map(c=>({...c,population:Math.round((35+r()*165)*1000),economy:Math.round(25+r()*75)}));
 const usedFactionNames=new Set<string>();
 const specs=archetypes.flatMap(a=>Array.from({length:a.count},()=>a));
 const shuffledSpecs=shuffle(r,[...specs]);const headquartersOrder=shuffle(r,counties);
 const factions:Faction[]=shuffledSpecs.map((a,i)=>{let name=pick(r,factionNames);while(usedFactionNames.has(name))name=pick(r,factionNames);usedFactionNames.add(name);const headquarters=headquartersOrder[i];const size=a.size;const strength=size==="large"?62+Math.floor(r()*20):size==="small"?25+Math.floor(r()*20):42+Math.floor(r()*27);return {id:"major-"+(i+1),name,archetype:a.type,description:a.description,strength,founded:96+Math.floor(r()*58),isMajor:true,cohesion:50+Math.floor(r()*46),treasury:size==="large"?380+Math.floor(r()*220):size==="small"?90+Math.floor(r()*100):190+Math.floor(r()*210),headquartersCountyId:headquarters.id,influenceCountyIds:[headquarters.id,...shuffle(r,counties.filter(c=>c.id!==headquarters.id)).slice(0,1+Math.floor(r()*3)).map(c=>c.id)],goals:shuffle(r,ambitions).slice(0,2),internalTension:Math.floor(r()*46),worldRole:a.type};});
 const localCount=8+Math.floor(r()*3);
 for(let i=0;i<localCount;i++){const headquarters=pick(r,counties);factions.push({id:"local-"+(i+1),name:localNames[i%localNames.length]+"・"+pick(r,["東寨","西寨","南寨","北寨","河寨","山寨"]),archetype:"鄉里豪強",description:"由鄉里宗族、行會與地方豪傑逐步凝聚的虛構勢力。",strength:12+Math.floor(r()*24),founded:132+Math.floor(r()*24),isMajor:false,cohesion:50+Math.floor(r()*35),treasury:45+Math.floor(r()*100),headquartersCountyId:headquarters.id,influenceCountyIds:[headquarters.id],goals:shuffle(r,ambitions).slice(0,1),internalTension:Math.floor(r()*35)});}
 const districts:District[]=[];let index=0;
 for(const [countyIndex,county] of counties.entries()){for(let j=0;j<county.districts;j++){const name=county.name.replace(/[府州]$/,"")+districtSuffixes[countyIndex%3][j];districts.push({id:"d-"+String(++index).padStart(3,"0"),countyId:county.id,name,population:Math.round(8+r()*52),economy:Math.round(15+r()*85),development:Math.round(20+r()*80),stability:Math.round(45+r()*50),governmentAttention:Math.round(5+r()*55),controllerId:null,influences:{},status:"unclaimed"});}}
 const order=shuffle(r,districts);const activeMajors=shuffle(r,factions.slice(0,8)).slice(0,6+Math.floor(r()*3));
 const headquarterDistricts:District[]=[];for(const faction of activeMajors){const home=shuffle(r,districts.filter(d=>d.countyId===faction.headquartersCountyId&&!d.controllerId))[0];if(home)headquarterDistricts.push(home);}
 headquarterDistricts.forEach((d,i)=>{const f=activeMajors[i];d.controllerId=f.id;d.status="controlled";d.influences[f.id]=65+Math.floor(r()*26);});
 const remainingMajorDistricts=order.filter(d=>!d.controllerId).slice(0,Math.max(0,28-headquarterDistricts.length));
 remainingMajorDistricts.forEach((d,i)=>{const f=activeMajors[i%activeMajors.length];d.controllerId=f.id;d.status="controlled";d.influences[f.id]=55+Math.floor(r()*36);});
 const remainingAfterMajor=shuffle(r,districts.filter(d=>!d.controllerId));
 remainingAfterMajor.slice(0,8).forEach((d,i)=>{const f=factions[8+(i%localCount)];d.controllerId=f.id;d.status="controlled";d.influences[f.id]=50+Math.floor(r()*35);});
 remainingAfterMajor.slice(8,26).forEach(d=>{d.status="neutral";d.stability=65+Math.floor(r()*30);});
 for(const d of districts){if(d.controllerId){for(const f of shuffle(r,factions.filter(f=>f.id!==d.controllerId)).slice(0,1+Math.floor(r()*2)))d.influences[f.id]=8+Math.floor(r()*24);}}
 const people:Person[]=[];
 for(const f of factions){const leader=makePerson(r,"person-"+f.id+"-leader",f.id,"勢力之主",38+Math.floor(r()*24),"family-"+f.id);people.push(leader);const cadreCount=2+Math.floor(r()*2);for(let i=0;i<cadreCount;i++)people.push(makePerson(r,"person-"+f.id+"-cadre-"+(i+1),f.id,"核心英傑",29+Math.floor(r()*27),"family-"+f.id));const memberCount=3+Math.floor(r()*3);for(let i=0;i<memberCount;i++)people.push(makePerson(r,"person-"+f.id+"-member-"+(i+1),f.id,"帳下英傑",22+Math.floor(r()*35),"family-"+f.id));}
 for(let i=0;i<6;i++)people.push(makePerson(r,"person-local-key-"+(i+1),"independent-local","在野賢才",32+Math.floor(r()*35),"family-local-"+(i+1)));
 const institutionRoles=["朝廷命官","州府長史","邊關守將","御史言官"];
 institutionRoles.forEach((role,i)=>people.push(makePerson(r,"person-institution-"+(i+1),"institution-"+(i+1),role,40+Math.floor(r()*20),"family-institution-"+(i+1))));
 const relations=factions.flatMap((f,i)=>factions.slice(i+1).map(other=>{let score=Math.floor(r()*61)-30;const sameRegion=f.headquartersCountyId===other.headquartersCountyId;if(sameRegion)score-=12;const businessPair=["商幫盟會","世家門閥"].includes(f.archetype)&&["商幫盟會","世家門閥"].includes(other.archetype);if(businessPair)score+=18;score=Math.max(-85,Math.min(85,score));return {fromFactionId:f.id,toFactionId:other.id,score,status:(score>=65?"allied":score>=30?"friendly":score<=-65?"hostile":score<=-30?"rival":"neutral") as Relationship["status"]};}));
 const events:WorldEvent[]=[{id:"event-1",day:1,category:"community",title:"大衡末年，天下初亂",description:"朝廷詔令不出衡京，各州府藩鎮、世家、商幫與義軍彼此觀望，新的結盟與爭衡逐漸浮現。"}];
 return {schemaVersion:2,generatorVersion:"2.0.0",seed,name:"大衡天下・"+seed,day:1,difficulty,worldTendency:pick(r,tendencies),counties,factions,districts,people,relationships:relations,events,history:["天下初定：八大勢力、鄉里豪強與各路英傑已依天下種子形成初始局勢。"],createdAt:new Date().toISOString()};
}
export function seedFromNow(){return (Date.now() ^ Math.floor(Math.random()*0xffffffff))>>>0;}
export function countWorld(world:WorldState){return {districts:world.districts.length,controlled:world.districts.filter(d=>d.controllerId).length,neutral:world.districts.filter(d=>d.status==="neutral").length,unclaimed:world.districts.filter(d=>d.status==="unclaimed").length,factions:world.factions.length};}
