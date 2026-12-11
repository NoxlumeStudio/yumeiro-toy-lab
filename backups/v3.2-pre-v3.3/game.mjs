import {regionalResearch,skillStats,trainingMaterials,researchBalance,returnBalance} from './research.mjs';
import {areas,materials,toys,species,starters,evolution,fusion,craft,missions,stats,contests} from './data.mjs';
export const VERSION=3;
export const SAVE='yumeiro-toy-lab-v1';
export const LEGACY_BACKUP=SAVE+'-v1-backup';
export const VERSION2_BACKUP=SAVE+'-v2-backup';
export const MAX_XP=76;
export const TRAINING_CAP=10;
export {contests};
export const starterStock={cotton:3,thread:3,dust:2,silver:2,sugar:2,gear:2};
export const training={
 feed:{label:'おやつ',stat:0,bond:3,fatigue:-2,xp:1},
 play:{label:'遊ぶ',stat:4,bond:3,fatigue:1,xp:1},
 strength:{label:'力の訓練',stat:1,bond:1,fatigue:2,xp:3},
 magic:{label:'魔力の訓練',stat:3,bond:1,fatigue:2,xp:3},
 study:{label:'研究補助',stat:2,bond:1,fatigue:1,xp:2}
};
const counters=()=>areas.map(()=>0);
const acquisitionCounts=()=>({toys:counters(),postToy:0,royal:false,harvest:counters(),observations:counters()});
export const fresh=()=>({
 v:VERSION,stage:'opening',line:0,serial:0,pets:[],party:[],toys:[],inv:{...starterStock},important:[],rp:0,tick:0,
 catalog:{species:[],toys:[],materials:Object.keys(starterStock),recipes:[],evolution:[],fusion:[],wild:[],areas:[]},
 claimed:[],done:[],fieldToys:[],counts:{uses:0,evolutions:0},trip:null,starter:null,storageOpen:false,visits:areas.map(()=>0),wins:[],advancedWins:[],bestScores:{},acquired:acquisitionCounts(),legacyWildAreas:[],migrationNotice:null,regions:areas.map(()=>({records:[],toys:[],wild:[],materials:[]})),target:null
});
const remember=(list,id)=>{if(!list.includes(id))list.push(id);};
export const rank=g=>Math.min(6,1+Math.max(Math.floor(g.rp/30),g.done.length));
export const phase=g=>g.tick%3;
export const day=g=>1+Math.floor(g.tick/3);
export const owns=(g,id)=>(g.inv[id]??0)+(g.trip?.bag[id]??0);
export const has=(g,cost)=>Object.entries(cost).every(([id,qty])=>owns(g,id)>=qty);
export const missing=(g,cost)=>Object.entries(cost).filter(([id,n])=>owns(g,id)<n).map(([id,n])=>materials[id].name+' ×'+(n-owns(g,id))).join('、');
export function grant(g,goods,pending=false){
 for(const [id,qty] of Object.entries(goods)){
  const bag=pending?g.trip.bag:g.inv;
  bag[id]=(bag[id]??0)+qty;
  if(!pending)remember(g.catalog.materials,id);
 }
}
function spend(g,cost){
 if(!has(g,cost))return false;
 for(const [id,qty] of Object.entries(cost)){
  const fromBag=Math.min(qty,g.trip?.bag[id]??0);
  if(fromBag)g.trip.bag[id]-=fromBag;
  if(qty>fromBag)g.inv[id]-=qty-fromBag;
 }
 return true;
}
export function keepToy(g,id,pending=false){
 const item={uid:++g.serial,id,fixed:!Object.keys(toys[id].repair).length};
 (pending?g.trip.toys:g.toys).push(item);
 if(!pending)remember(g.catalog.toys,id);
 return item;
}
export function advanceOpening(g){
 if(g.stage!=='opening')return false;
 if(g.line===2)g.stage='choose';
 else g.line++;
 return true;
}
export function choose(g,id){
 if(g.stage!=='choose'||!starters.includes(id))return;
 g.starter=id;
 g.stage='tutorial';
 keepToy(g,species[id].toy);
}
export function repair(g,uid){
 const item=g.toys.find(t=>t.uid===uid);
 if(g.trip||!item||item.fixed||!spend(g,toys[item.id].repair))return false;
 item.fixed=true;
 return true;
}
export function whyRecipe(g,item,s){
 if(!s?.cost||item.id!==s.toy)return '原型玩具が一致しません';
 if(g.stage==='tutorial'&&g.starter!==s.id)return 'チュートリアル中';
 if(!item.fixed)return '修復が必要です';
 if(rank(g)<s.rank)return '研究ランク '+s.rank+' で解放';
 if(s.phase!==undefined&&s.phase!==phase(g))return '夜の研究所で覚醒';
 const pending=s.requiredClearedAreas.filter(id=>!g.done.includes(id));
 if(pending.length)return pending.map(id=>areas[id].name).join('・')+'の修復が必要です';
 return missing(g,s.cost);
}
export function recipeState(g,s){
 if(!s.cost)return null;
 if(g.catalog.recipes.includes(s.id))return '覚醒済み';
 if(!g.catalog.toys.includes(s.toy))return '未発見';
 return rank(g)>=s.rank?'条件判明':'候補判明';
}
function addPet(g,id){
 const s=species[id];
 const pet={uid:++g.serial,id,name:s.name,bond:2,xp:0,bonus:[0,0,0,0,0],fatigue:0,trips:0,legacyTrips:0,uses:0,history:[]};
 g.pets.push(pet);
 if(g.party.length<3)g.party.push(pet.uid);
 if(!g.catalog.species.includes(id)){g.catalog.species.push(id);g.rp+=2;}
 return pet;
}
export function awaken(g,uid,id,chosen){
 const item=g.toys.find(t=>t.uid===uid),s=species[id];
 if(g.trip||!item||!s||!chosen||whyRecipe(g,item,s))return null;
 if(Object.keys(chosen).length!==Object.keys(s.cost).length || Object.entries(s.cost).some(([key,n])=>chosen[key]!==n))return null;
 if(!spend(g,s.cost))return null;
 g.toys=g.toys.filter(t=>t.uid!==uid);
 remember(g.catalog.recipes,id);
 const pet=addPet(g,id);
 if(g.stage==='tutorial')g.stage='lab';
 return pet;
}
export const level=pet=>Math.min(20,1+Math.floor(pet.xp/4));
export const values=pet=>{
 const s=species[pet.id],lv=level(pet),milestones=Math.floor(lv/5);
 const growth=s.growthType==='均衡型'?[0,1,2,stats.indexOf(s.growthFinalStat)].slice(0,milestones):Array(milestones).fill(stats.indexOf(s.growthType.slice(0,-1)));
 return s.base.map((n,i)=>n+Math.min(TRAINING_CAP,pet.bonus[i])+Math.floor((lv-1)/3)+growth.filter(stat=>stat===i).length);
};
const gainXp=(pet,n)=>{pet.xp=Math.min(MAX_XP,pet.xp+n);};
const party=g=>g.party.map(uid=>g.pets.find(p=>p.uid===uid)).filter(Boolean);
export function equip(g,uid){
 if(g.trip||!g.pets.some(p=>p.uid===uid))return false;
 if(g.party.includes(uid)){
  if(g.party.length===1)return false;
  g.party=g.party.filter(n=>n!==uid);
 }else{
  if(g.party.length===3)return false;
  g.party.push(uid);
 }
 return true;
}
export const trainingFoods=(p,action)=>Object.hasOwn(trainingMaterials,action)?[...new Set([...trainingMaterials[action],species[p.id].favorite])]:[];
export function collectionGoal(g,id=g.target){
 if(!id||!Object.hasOwn(species,id))return null;
 const s=species[id], evo=evolution.find(e=>e.to===id), mix=fusion.find(f=>f.id===id);
 const origin=evo?species[evo.from]:s;
 const candidates=evo?g.pets.filter(p=>p.id===evo.from):[];
 const recipe=evo?(candidates.length?null:origin):mix??s;
 const toy=recipe?.toy??null;
 const fixed=toy&&g.toys.some(t=>t.id===toy&&t.fixed);
 const state=toy?(fixed?'修復済み':g.toys.some(t=>t.id===toy)?'破損玩具を所持':'未所持'):null;
 const repairCost=toy&&!fixed?toys[toy].repair:{};
 const cost=sumGoods(evo?.cost,recipe?.cost,repairCost);
 return {species:s,origin,evo,mix,candidates,recipe,toy,toyState:state,repairCost,cost,donors:mix?.donors.map(attr=>g.pets.filter(p=>species[p.id].attr===attr))};
}
export function setCollectionGoal(g,id){
 if(id!==null&&!Object.hasOwn(species,id))return false;
 g.target=id;
 return true;
}
const sumGoods=(...sources)=>{
 const goods={};
 for(const source of sources)for(const [id,n] of Object.entries(source??{}))goods[id]=(goods[id]??0)+n;
 return goods;
};
export function trainingWarning(g,food){
 const tracked=collectionGoal(g)?.cost[food]??0;
 const next=areas.find(a=>openArea(g,a.id)&&!g.done.includes(a.id));
 const reserved=tracked+(next?.nodes.goal.cost?.[food]??0);
 return [materials[food].rarity>=3?'★3以上の素材です':'',reserved>0&&owns(g,food)<=reserved?'収集・初回修復に必要な在庫が不足します':''].filter(Boolean).join('。');
}
export function recommendedFood(g,p,action){
 return trainingFoods(p,action).filter(id=>owns(g,id)>0).sort((a,b)=>
  Number(!!trainingWarning(g,a))-Number(!!trainingWarning(g,b))||materials[a].rarity-materials[b].rarity||owns(g,b)-owns(g,a))[0]??null;
}
export function trainingForecast(p,action,food){
 const t=training[action],next={...p,bonus:[...p.bonus]};
 if(next.bonus[t.stat]<TRAINING_CAP)next.bonus[t.stat]++;
 next.bond=Math.min(100,p.bond+t.bond+(food===species[p.id].favorite?2:0));
 next.fatigue=Math.max(0,p.fatigue+t.fatigue);
 gainXp(next,t.xp);
 return next;
}
export function trainingReason(g,p,action,food='sugar'){
 const t=Object.hasOwn(training,action)?training[action]:null;
 if(g.stage!=='lab'||g.trip||!g.pets.includes(p)||!t)return '育成できません';
 if(p.fatigue+t.fatigue>8)return '先に休息してください';
 if(!trainingFoods(p,action).includes(food))return 'この個体には使えない素材です';
 if(!has(g,{[food]:1}))return materials[food].name+' が1個必要です';
 if(p.bonus[t.stat]>=TRAINING_CAP&&p.bond>=100&&p.xp>=MAX_XP&&!(t.fatigue<0&&p.fatigue>0))return '育成による変化がありません';
 return '';
}
export function train(g,p,action,food='sugar'){
 if(trainingReason(g,p,action,food)||!spend(g,{[food]:1}))return false;
 Object.assign(p,trainingForecast(p,action,food));
 g.tick++;
 return true;
}
export function restLab(g){if(g.stage!=='lab'||g.trip)return;g.tick++;for(const p of g.pets)p.fatigue=Math.max(0,p.fatigue-4);}
export const effectiveTrips=p=>p.trips+(p.legacyTrips??0);
export function evolutionConditions(e){
 return 'R'+e.rank+'・Lv.'+e.level+'・親密度'+e.bond+'・有効探索'+e.trips+'回・'+e.stat+e.min;
}
export function evolveReason(g,p,e){
 if(rank(g)<e.rank||level(p)<e.level||p.bond<e.bond||effectiveTrips(p)<e.trips||values(p)[stats.indexOf(e.stat)]<e.min)return evolutionConditions(e)+' が必要';
 return missing(g,e.cost);
}
export function evolve(g,p,id){
 const e=evolution.find(a=>a.from===p?.id&&a.to===id);
 if(g.trip||!g.pets.includes(p)||!e||evolveReason(g,p,e)||!spend(g,e.cost))return false;
 p.history.push(p.id);
 p.id=id;
 remember(g.catalog.evolution,id);
 if(!g.catalog.species.includes(id)){remember(g.catalog.species,id);g.rp+=2;}
 g.counts.evolutions++;
 return true;
}
export function craftItem(g,id){
 const c=craft.find(a=>a.out===id);
 if(g.stage!=='lab'||g.trip||!c||!spend(g,c.cost))return false;
 grant(g,{[c.out]:1});
 return true;
}
export function fusionReason(g,f,a,b,item){
 if(rank(g)<f.rank)return '研究ランク '+f.rank+' が必要';
 if(!g.pets.includes(a)||!g.pets.includes(b)||a.uid===b.uid)return '別々のトイメルを２体選んでください';
 if([species[a.id].attr,species[b.id].attr].sort().join()!==f.donors.slice().sort().join())return '必要属性の組み合わせが異なります';
 if([a,b].some(p=>level(p)<f.level||p.bond<f.bond))return '両方の個体にLv.'+f.level+'・親密度'+f.bond+' が必要です';
 if(f.phase!==undefined&&phase(g)!==f.phase)return '研究所で休息して夜にしてください';
 if(!g.toys.includes(item)||!item.fixed||item.id!==f.toy)return '対応する修復済みの原型玩具が必要です';
 return missing(g,f.cost);
}
export function fuse(g,id,a,b,item){
 const f=fusion.find(f=>f.id===id);
 if(g.trip||!f||fusionReason(g,f,a,b,item)||!spend(g,f.cost))return null;
 g.toys=g.toys.filter(t=>t.uid!==item.uid);
 remember(g.catalog.fusion,id);
 return addPet(g,id);
}
export const missionProgress=(g,m)=>g.claimed.includes(m.id)?m.n:({
 starter:()=>Number(g.stage==='lab'),
 toysFound:()=>g.fieldToys.length,
 species:()=>g.catalog.species.length, uses:()=>g.counts.uses,evolutions:()=>g.counts.evolutions,
 materials:()=>g.catalog.materials.length,area:()=>Number(g.done.includes(m.index))
})[m.kind]();
export function claim(g,id){
 const m=missions.find(m=>m.id===id);
 if(g.trip||!m||g.claimed.includes(id)||missionProgress(g,m)<m.n)return false;
 g.claimed.push(id);
 grant(g,m.reward);
 g.rp+=m.rp;
 if(id==='zone0'&&!g.storageOpen){
  g.storageOpen=true;
  for(const key of starters.filter(key=>g.starter!==key))keepToy(g,species[key].toy);
 }
 return true;
}
export const openArea=(g,index)=>g.stage==='lab'&&!!areas[index]&&(index===0||g.done.includes(index-1));
export const partyPower=g=>Math.min(24,15+Math.floor(party(g).reduce((total,p)=>total+values(p)[0],0)/4));
export function worldResearch(g,index){
 const current=g.trip?.index===index?g.trip.research:[];
 const records=g.regions[index].records;
 return regionalResearch[index].required.map(r=>({...r,saved:records.includes(r.id),pending:current.includes(r.id)&&!records.includes(r.id)}));
}
export function regionStatus(g,index){
 if(g.done.includes(index))return '修復済み';
 if(worldResearch(g,index).every(r=>r.saved||r.pending))return '修復準備完了';
 return g.visits[index]||g.catalog.areas.includes(index)?'調査中':'未訪問';
}
export const skillValue=(p,skill=species[p.id].skill)=>values(p)[skillStats[skill]];
export function toyTargets(g,index){
 const node=areas[index]?.nodes.toy;
 if(!node||rank(g)<researchBalance.requiredForTargetRank)return [];
 const pool=g.done.includes(index)&&node.afterClearToys?node.afterClearToys:node.toys;
 return pool.filter(id=>g.regions[index].toys.includes(id));
}
export function depart(g,index,target=null){
 if(g.trip||!g.party.length||!openArea(g,index)||(target!==null&&!toyTargets(g,index).includes(target)))return false;
 const max=partyPower(g);
 g.trip={index,at:'start',visited:['start'],cleared:[],bag:{},goalReward:{},toys:[],observed:null,royalGuarantee:false,postToy:false,arrivedFrom:null,goal:false,power:max,max,phase:phase(g),moves:0,
  target,research:[],studied:[],effective:[],bonused:[],usedAt:{},reservation:[],repairUser:null};
 g.visits[index]++;
 return true;
}
export const adjacent=(g,id)=>!!g.trip&&areas[g.trip.index].edges.some(([a,b])=>(a===g.trip.at&&b===id)||(b===g.trip.at&&a===id));
export function moveReason(g,id){
 if(!adjacent(g,id))return '現在地からつながる地点を選んでください';
 const t=g.trip,a=areas[t.index];
 if(a.nodes[t.at].type==='障害'&&id!==t.arrivedFrom&&!t.cleared.includes(t.at))return a.nodes[t.at].name+'を調査すると通れます';
 return '';
}
export const moveCost=g=>party(g).some(p=>species[p.id].skill==='飛行'&&p.fatigue<6)&&g.trip.moves%3===2?0:1;
export function move(g,id){
 if(!g.trip||moveReason(g,id)||g.trip.power<moveCost(g)||g.trip.power===0)return false;
 g.trip.power-=moveCost(g);
 g.trip.moves++;
 g.trip.arrivedFrom=g.trip.at;
 g.trip.at=id;
 remember(g.trip.visited,id);
 return g.trip.power===0?'forced':true;
}
function grantResearch(g,ids){
 for(const id of ids)if(id&&!g.regions[g.trip.index].records.includes(id))remember(g.trip.research,id);
}
function researchChoices(g){
 const t=g.trip,r=regionalResearch[t.index],n=areas[t.index].nodes[t.at];
 const members=party(g),methods=[];
 const survey=r.survey;
 if(survey?.at===t.at&&!g.done.includes(t.index)&&!t.studied.includes('survey')&&!worldResearch(g,t.index).some(x=>x.id===survey.result&&(x.saved||x.pending))){
  methods.push({kind:'survey',type:'survey',label:'機構を調べる',cost:survey.cost,records:[survey.result]});
 }
 const at=r.studies.filter(s=>s.at===t.at);
 const studyOption=(steps,pets,type,material)=>{
  const margin=pets.every((p,i)=>skillValue(p)>=steps[i].min+researchBalance.discountMargin);
  const id=[type,...steps.map(s=>s.id),...pets.map(p=>p.uid),material].filter(v=>v!==undefined).join(':');
  const records=steps.map(s=>s.result);
  const label=(type==='pair'?'複合調査':'専門調査')+' ／ '+pets.map((p,i)=>p.name+'（'+species[p.id].skill+' '+skillValue(p)+'/'+steps[i].min+'）').join('＋')+(material?' ／ '+materials[material].name:'');
  return {kind:id,type,label,steps,pets,records,material,cost:researchBalance[type==='pair'?'pair':'single']-Number(margin)};
 };
 for(const s of at){
  if(s.pairOnly||t.studied.includes(s.id))continue;
  for(const p of members.filter(p=>s.skills.includes(species[p.id].skill))){
   const materials=s.selectMaterial?Object.keys(n.rewards):[undefined];
   for(const item of materials)methods.push(studyOption([s],[p],'single',item));
  }
 }
 for(const [first,second] of r.pairs){
  const steps=[first,second].map(id=>at.find(s=>s.id===id));
  if(steps.some(s=>!s)||steps.every(s=>t.studied.includes(s.id)))continue;
  for(const p of members.filter(p=>steps[0].skills.includes(species[p.id].skill))){
   for(const q of members.filter(q=>q.uid!==p.uid&&species[q.id].skill!==species[p.id].skill&&steps[1].skills.includes(species[q.id].skill))){
    methods.push(studyOption(steps,[p,q],'pair'));
   }
  }
 }
 return methods;
}
export function choices(g){
 if(!g.trip||g.trip.power===0)return [];
 const t=g.trip,a=areas[t.index],n=a.nodes[t.at];
 if(n.type==='入口')return [];
 if(n.type==='休息')return t.cleared.includes(t.at)?[]:[{kind:'rest',type:'rest',label:'休息する',cost:0}];
 const methods=[];
 if(!t.cleared.includes(t.at)){
  const members=party(g);
  const type=n.type==='修復'?(g.done.includes(t.index)?'maintenance':'repair'):'routine';
  const label=type==='maintenance'?regionalResearch[t.index].maintenance:type==='repair'?'環境を修復する':({採取:'手で集める',玩具:'宝箱を開く',観察:'静かに観察する',障害:'地形を調べて進む'})[n.type];
  for(const p of members){
   if(p.fatigue>=8)continue;
   const s=species[p.id];
   if(n.use?.includes(s.skill)||n.bonus===s.skill){
    const items=s.skill==='嗅覚'&&n.type==='採取'&&t.index!==0?Object.keys(n.rewards):[undefined];
    for(const material of items)methods.push({kind:material?p.uid+':'+material:String(p.uid),type,pet:p,material,
     label:(type==='routine'?'':label+' ／ ')+p.name+'の'+s.skill+(material?' ／ '+materials[material].name:''),
     cost:Math.max(1,2-Number(values(p)[n.stat??2]>=5||s.attr===a.aff))});
   }
  }
  if(n.permit)methods.push({kind:'permit',type,label:'道具を使う',cost:2,extra:n.permit});
  const best=Math.max(...members.map(p=>values(p)[n.stat??2]),0);
  if(n.allowPlain!==false)methods.push({kind:'plain',type,label,cost:n.use?Math.max(2,4-Number(best>=4)-Number(best>=8)):1});
 }
 return [...methods,...researchChoices(g)];
}
export function nextToy(g,a){
 const n=a.nodes.toy;
 const after=!!n.afterClearToys&&g.done.includes(a.id);
 const rotation=after?n.afterClearToys:n.toys;
 if(g.trip?.index===a.id&&g.trip.target)return {id:g.trip.target,royalGuarantee:false,postToy:after,rotation};
 if(after&&!g.acquired.royal)return {id:n.firstAfterClear,royalGuarantee:true,postToy:true,rotation};
 const count=after?g.acquired.postToy:g.acquired.toys[a.id];
 return {id:rotation[count%rotation.length],royalGuarantee:false,postToy:after,rotation};
}
export function actionPreview(g,choice){
 const t=g.trip,a=areas[t.index],n=a.nodes[t.at];
 const special=!!choice.steps||choice.type==='survey';
 const general=choice.type!=='rest'&&(!special||(n.type!=='修復'&&!t.cleared.includes(t.at)));
 const goods=sumGoods(general?n.cost:null,choice.extra);
 const spendSources=Object.entries(goods).map(([id,total])=>{
  const bag=Math.min(total,t.bag[id]??0);
  return {id,total,bag,lab:total-bag};
 });
 const basic=general?n.rewards:{},timed=general?n.phaseRewards?.[t.phase]??{}:{},rolling={};
 const ability=choice.type!=='survey'&&(choice.pet||choice.steps)&&!t.bonused.includes(t.at)?
  choice.material?{[choice.material]:1}:n.abilityReward??{}:{};
 if(general&&n.vary?.length)rolling[n.vary[g.acquired.harvest[t.index]%n.vary.length]]=1;
 const pool=general?n.observationSpecies:null;
 const observed=pool?.[g.acquired.observations[t.index]%pool.length]??null;
 if(observed&&(g.acquired.observations[t.index]+1)%2===0){
  const first=Object.keys(basic)[0];
  if(first)rolling[first]=1;
 }
 const records=[...(choice.records??[]),...(general&&regionalResearch[t.index].ordinary[t.at]?[regionalResearch[t.index].ordinary[t.at]]:[])];
 return {goods,spendSources,rewards:sumGoods(basic,timed,rolling,ability),parts:{basic,timed,rolling,ability},general,observed,records,expires:choice.type==='repair'&&t.power===choice.cost};
}
export function actionReason(g,choice){
 const t=g.trip,a=areas[t.index],n=a.nodes[t.at],special=!!choice.steps||choice.type==='survey';
 if(!special&&n.only!==undefined&&t.phase!==n.only)return '研究所で休息して夜に出発してください';
 if(choice.type!=='maintenance'&&n.needs?.some(id=>!t.cleared.includes(id)))return '同じ探索で「'+n.needs.filter(id=>!t.cleared.includes(id)).map(id=>a.nodes[id].name).join('」「')+'」を起動してください';
 const research=worldResearch(g,t.index),known=research.filter(r=>r.saved||r.pending).map(r=>r.id);
 if(choice.type==='repair'){
  const missing=research.filter(r=>!known.includes(r.id));
  if(missing.length)return '必要な研究：'+missing.map(r=>r.name).join('・');
 }
 for(const [i,s] of (choice.steps??[]).entries()){
  const p=choice.pets[i];
  if(s.phase!==undefined&&t.phase!==s.phase)return '夜に出発してください';
  const absent=(s.needs??[]).filter(id=>!known.includes(id)&&!choice.records.includes(id));
  if(absent.length)return '先に'+absent.map(id=>research.find(r=>r.id===id).name).join('・')+'を取得してください';
  if(p.fatigue>=8)return p.name+'の疲労が上限です';
  if(skillValue(p)<s.min)return p.name+'の'+stats[skillStats[species[p.id].skill]]+s.min+'以上が必要です';
 }
 if(t.power<choice.cost)return '行動力が不足しています';
 const {goods,expires}=actionPreview(g,choice);
 if(expires)return '行動力を1以上残して修復してください';
 return missing(g,goods);
}
function skillCredit(g,p,node){
 const t=g.trip,used=t.usedAt[node]??=[];
 if(used.includes(p.uid))return;
 t.usedAt[node]=[...used,p.uid];
 gainXp(p,researchBalance.skillXp);
 p.uses++;g.counts.uses++;
}
export function exploreAction(g,kind){
 if(!g.trip)return null;
 const t=g.trip,a=areas[t.index],n=a.nodes[t.at],choice=choices(g).find(c=>c.kind===kind);
 if(!choice||actionReason(g,choice))return null;
 const plan=actionPreview(g,choice);
 if(!spend(g,plan.goods))return null;
 t.power-=choice.cost;
 let toy=null;
 if(choice.type==='rest'){
  remember(t.cleared,t.at);
  t.power=Math.min(t.max,t.power+6);
  for(const p of party(g))p.fatigue=Math.max(0,p.fatigue-3);
 }
 if(plan.general)remember(t.cleared,t.at);
 if(choice.steps){
  for(const [i,s] of choice.steps.entries()){
   const p=choice.pets[i];
   p.fatigue+=researchBalance.fatigue;
   if(!t.studied.includes(s.id))skillCredit(g,p,t.at);
   remember(t.studied,s.id);
  }
 }else if(choice.pet){
  choice.pet.fatigue+=researchBalance.fatigue;
  if(choice.type==='repair')t.repairUser=choice.pet.uid;
  else skillCredit(g,choice.pet,t.at);
 }
 if(choice.type==='survey')remember(t.studied,'survey');
 grantResearch(g,plan.records);
 if(Object.keys(plan.parts.ability).length)remember(t.bonused,t.at);
 if(choice.type==='repair'){
  t.goal=true;
  t.goalReward=plan.rewards;
  t.reservation=plan.spendSources;
 }else{
  grant(g,plan.rewards,true);
  if(choice.type!=='rest')remember(t.effective,t.at);
 }
 if(plan.general&&n.toys){
  const next=nextToy(g,a);
  toy=keepToy(g,next.id,true);
  t.royalGuarantee=next.royalGuarantee;
  t.postToy=next.postToy;
 }
 if(plan.observed)t.observed=plan.observed;
 return {rewards:plan.rewards,toy,goal:choice.type==='repair',maintenance:choice.type==='maintenance',rest:choice.type==='rest',observed:plan.observed,records:plan.records,forced:t.power===0};
}
export function returnLab(g,forced=false){
 const t=g.trip;
 if(!t)return null;
 const a=areas[t.index],region=g.regions[t.index];
 forced ||= t.power===0;
 const newGoal=t.goal&&!forced&&!g.done.includes(t.index);
 if(forced){
  for(const {id,bag,lab} of t.reservation){
   if(bag)t.bag[id]=(t.bag[id]??0)+bag;
   if(lab)g.inv[id]=(g.inv[id]??0)+lab;
  }
 }
 const returned=Object.fromEntries(Object.entries(t.bag).filter(([,n])=>n>0));
 for(const id of Object.keys(t.bag)){remember(g.catalog.materials,id);remember(region.materials,id);}
 grant(g,returned);
 if(newGoal){
  grant(g,t.goalReward);
  for(const id of Object.keys(t.goalReward))remember(region.materials,id);
  if(t.repairUser!==null)skillCredit(g,g.pets.find(p=>p.uid===t.repairUser),'goal');
 }
 for(const toy of t.toys){
  g.toys.push(toy);remember(g.catalog.toys,toy.id);remember(g.fieldToys,toy.id);remember(region.toys,toy.id);
 }
 if(t.cleared.includes('gather'))g.acquired.harvest[t.index]++;
 if(t.toys.length&&!t.target){
  if(t.royalGuarantee)g.acquired.royal=true;
  else if(t.postToy)g.acquired.postToy++;
  else g.acquired.toys[t.index]++;
 }
 if(t.observed){remember(g.catalog.wild,t.observed);remember(region.wild,t.observed);g.acquired.observations[t.index]++;}
 remember(g.catalog.areas,t.index);
 const records=t.research.filter(id=>!region.records.includes(id));
 for(const id of records)region.records.push(id);
 if(newGoal){g.done.push(t.index);g.rp+=28;g.important.push(a.goal+'の記録');}
 const count=new Set([...t.effective,...(newGoal?['goal']:[])]).size;
 const expert=regionalResearch[t.index].studies.some(s=>t.studied.includes(s.id));
 const credit=count>=returnBalance.validTripMin||expert||newGoal;
 const xp=Math.min(returnBalance.xpCap,returnBalance.xp[Math.min(count,5)]+(records.length||newGoal?returnBalance.newResearchXp:0));
 const bond=credit?2:Number(count>0);
 for(const p of party(g)){
  gainXp(p,xp);p.bond=Math.min(100,p.bond+bond);p.trips+=Number(credit);p.fatigue=Math.max(0,p.fatigue-2);
 }
 g.trip=null;
 g.tick++;
 return {a,newGoal,ending:newGoal&&t.index===5,forced,canceledRepair:forced&&t.goal,rewards:sumGoods(returned,newGoal?t.goalReward:null),toys:t.toys,observed:t.observed,records,count,xp,bond,credit};
}
export function contestScore(p,c){
 const v=values(p);
 return v[c.stats[0]]*2+v[c.stats[1]]+Math.floor(p.bond/10)+(species[p.id].attr===c.attr?4:0);
}
export function enterContest(g,p,index,advanced=false){
 const c=contests[index];
 if(g.trip||!g.pets.includes(p)||!c||rank(g)<3||(advanced&&!g.wins.includes(index)))return null;
 const rules=advanced?c.advanced:c;
 const scores=advanced?g.advancedWins:g.wins;
 const score=contestScore(p,c),won=score>=rules.threshold;
 const key=index+':'+Number(advanced),best=Math.max(score,g.bestScores[key]??0);
 g.bestScores[key]=best;
 g.tick++;
 const prize=won&&!scores.includes(index);
 if(prize){
  remember(scores,index);
  grant(g,rules.reward);
  if(rules.toy)keepToy(g,rules.toy);
 }
 return {score,won,prize,best,advanced};
}
export function decode(raw){
 const g=JSON.parse(raw);
 const require=(condition)=>{if(!condition)throw new Error('このセーブデータは読み込めません。');};
 const legacy=g?.v===1;
 const migrate=legacy||g?.v===2;
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const n=x=>Number.isSafeInteger(x)&&x>=0&&x<=1_000_000_000;
 const list=(x,check)=>Array.isArray(x)&&x.every(check)&&new Set(x).size===x.length;
 const withKey=(table,k)=>typeof k==='string'&&Object.hasOwn(table,k);
 const bag=x=>obj(x)&&Object.entries(x).every(([k,v])=>withKey(materials,k)&&n(v));
 const area=x=>n(x)&&x<areas.length;
 const item=t=>obj(t)&&n(t.uid)&&t.uid>0&&t.uid<=g.serial&&withKey(toys,t.id)&&typeof t.fixed==='boolean';
 const pet=p=>obj(p)&&n(p.uid)&&p.uid>0&&p.uid<=g.serial&&withKey(species,p.id)&&typeof p.name==='string'&&p.name.length>0&&p.name.length<=20&&[p.bond,p.xp,p.fatigue,p.trips].every(n)&&p.fatigue<=8&&Array.isArray(p.bonus)&&p.bonus.length===5&&p.bonus.every(x=>n(x)&&x<=15)&&list(p.history,k=>withKey(species,k));
 require(obj(g)&&(migrate||g.v===VERSION)&&['opening','choose','tutorial','lab'].includes(g.stage)&&[g.line,g.serial,g.rp,g.tick].every(n)&&g.line<=2);
 require(bag(g.inv)&&list(g.toys,item)&&list(g.pets,pet)&&list(g.party,uid=>g.pets.some(p=>p.uid===uid))&&g.party.length<=3&&(g.stage!=='lab'||(g.party.length>0&&starters.includes(g.starter)))&&(g.stage!=='tutorial'||(starters.includes(g.starter)&&g.toys.some(t=>t.id===species[g.starter].toy))));
 require(obj(g.catalog)&&list(g.catalog.species,x=>withKey(species,x))&&list(g.catalog.toys,x=>withKey(toys,x))&&list(g.catalog.materials,x=>withKey(materials,x))&&list(g.catalog.recipes,x=>withKey(species,x)&&!!species[x].cost)&&list(g.catalog.fusion,x=>fusion.some(f=>f.id===x))&&list(g.catalog.wild,legacy?area:k=>withKey(species,k)&&areas.some(a=>a.nodes.wild.observationSpecies.includes(k)))&&list(g.catalog.areas,area));
 require(list(g.claimed,id=>missions.some(m=>m.id===id))&&list(g.done,area)&&list(g.important,s=>typeof s==='string')&&obj(g.counts)&&n(g.counts.uses)&&n(g.counts.evolutions)&&typeof g.storageOpen==='boolean'&&list(g.wins,i=>n(i)&&i<contests.length)&&Array.isArray(g.visits)&&g.visits.length===areas.length&&g.visits.every(n));
 // Version 1 saves made before field provenance was recorded retain earned credit
 // when the old catalogue gives evidence of a discovery outside the starter cabinet.
 if(!Object.hasOwn(g,'fieldToys')){
  const cabinet=starters.map(id=>species[id].toy);
  const prizes=g.wins.map(i=>contests[i].toy);
  g.fieldToys=g.catalog.toys.filter(id=>!cabinet.includes(id)&&!prizes.includes(id));
 }
 require(list(g.fieldToys,id=>withKey(toys,id)&&g.catalog.toys.includes(id)));
 if(legacy){
  g.legacyWildAreas=g.catalog.wild;
  g.catalog.wild=[];
  g.catalog.evolution=evolution.filter(e=>g.catalog.species.includes(e.to)).map(e=>e.to);
  g.acquired=acquisitionCounts();
  g.advancedWins=[];
  g.bestScores={};
  g.migrationNotice=g.trip?'旧版の探索を終了し、取得済みの素材と玩具を保護しました。未確定の環境修復は再挑戦できます。':'旧版の個体、持ち物、受取履歴を移行しました。玩具と観察の循環は先頭から始まります。';
  for(const p of g.pets){p.bond=Math.min(100,p.bond);p.xp=Math.min(MAX_XP,p.xp);p.uses=0;}
 }
 require(list(g.legacyWildAreas,area)&&list(g.catalog.evolution,id=>evolution.some(e=>e.to===id))&&list(g.advancedWins,i=>g.wins.includes(i))&&
  obj(g.bestScores)&&Object.entries(g.bestScores).every(([key,v])=>/^[0-2]:[01]$/.test(key)&&n(v))&&
  obj(g.acquired)&&['toys','harvest','observations'].every(k=>Array.isArray(g.acquired[k])&&g.acquired[k].length===areas.length&&g.acquired[k].every(n))&&n(g.acquired.postToy)&&typeof g.acquired.royal==='boolean'&&
  g.pets.every(p=>n(p.uses)&&p.xp<=MAX_XP&&p.bond<=100)&&
  (g.migrationNotice===null||typeof g.migrationNotice==='string'));
 if(migrate){
  g.regions=fresh().regions;
  g.target=null;
  for(const p of g.pets){p.legacyTrips=p.trips;p.trips=0;}
  for(const i of g.done)g.regions[i].records=regionalResearch[i].required.map(r=>r.id);
  if(g.acquired.harvest[0]>0)remember(g.regions[0].records,'forest-material');
  if(g.fieldToys.includes('cat')||g.catalog.wild.some(id=>areas[0].nodes.wild.observationSpecies.includes(id))||g.legacyWildAreas.includes(0)){
   remember(g.regions[0].records,'forest-ecology');
  }
  g.migrationNotice=g.trip?'探索途中の旧セーブを移行しました。確保済みの素材と玩具を研究所へ持ち帰り、未確定の修復は再挑戦できます。':
   '地域研究と有効探索に対応したセーブへ移行しました。従来の修復記録と個体の探索履歴を保持しました。';
 }
 require(g.pets.every(p=>n(p.legacyTrips))&&(g.target===null||withKey(species,g.target))&&Array.isArray(g.regions)&&g.regions.length===areas.length);
 for(const [i,r] of g.regions.entries()){
  const a=areas[i],valid=regionalResearch[i].required.map(q=>q.id);
  require(obj(r)&&list(r.records,id=>valid.includes(id))&&list(r.toys,id=>[...a.nodes.toy.toys,...(a.nodes.toy.afterClearToys??[])].includes(id))&&
   list(r.wild,id=>a.nodes.wild.observationSpecies.includes(id))&&list(r.materials,id=>withKey(materials,id)));
  if(g.done.includes(i))require(valid.every(id=>r.records.includes(id)));
 }
 if(g.stage==='tutorial'){
  const s=species[g.starter];
  const t=g.toys.find(t=>t.id===s.toy);
  require(!g.trip&&g.pets.length===0&&g.toys.length===1&&Object.keys(s.cost).every(id=>owns(g,id)>=s.cost[id]+(t.fixed?0:toys[t.id].repair[id]??0))&&
   (t.fixed||has(g,toys[t.id].repair)));
 }
 if(g.stage==='opening'||g.stage==='choose')require(g.starter===null&&!g.pets.length&&!g.toys.length&&!g.trip&&has(g,starterStock));
 if(g.trip){
  const t=g.trip;
  require(obj(t)&&g.stage==='lab'&&area(t.index));
  const nodes=areas[t.index].nodes;
  if(!Object.hasOwn(t,'goalReward'))t.goalReward={};
  require(bag(t.goalReward)&&(t.goal||Object.keys(t.goalReward).length===0)&&g.visits[t.index]>0&&openArea(g,t.index));
  require(withKey(nodes,t.at)&&list(t.visited,k=>withKey(nodes,k))&&t.visited.includes('start')&&t.visited.includes(t.at)&&list(t.cleared,k=>t.visited.includes(k))&&
   bag(t.bag)&&list(t.toys,item)&&[t.power,t.max,t.phase,t.moves].every(n)&&t.power<=t.max&&t.power>0&&t.phase<=2&&typeof t.goal==='boolean'&&
   (!t.goal||t.cleared.includes('goal'))&&(legacy?typeof t.observed==='boolean':(t.observed===null||nodes.wild.observationSpecies.includes(t.observed)))&&
   (legacy||(t.max<=24&&typeof t.postToy==='boolean'&&typeof t.royalGuarantee==='boolean'&&(t.arrivedFrom===null||withKey(nodes,t.arrivedFrom)))));
  if(!migrate){
   const r=regionalResearch[t.index];
   require(list(t.research,id=>r.required.some(q=>q.id===id))&&list(t.studied,id=>r.studies.some(q=>q.id===id)||(id==='survey'&&!!r.survey))&&
    list(t.effective,id=>t.visited.includes(id)&&nodes[id].type!=='休息'&&nodes[id].type!=='入口')&&list(t.bonused,id=>t.visited.includes(id))&&
    obj(t.usedAt)&&Object.entries(t.usedAt).every(([id,uids])=>t.visited.includes(id)&&list(uids,uid=>g.party.includes(uid)))&&
    (t.target===null||toyTargets(g,t.index).includes(t.target))&&(t.repairUser===null||g.party.includes(t.repairUser))&&Array.isArray(t.reservation)&&
    t.reservation.every(q=>obj(q)&&withKey(materials,q.id)&&n(q.total)&&n(q.bag)&&n(q.lab)&&q.total===q.bag+q.lab&&nodes.goal.cost[q.id]===q.total)&&
    new Set(t.reservation.map(q=>q.id)).size===t.reservation.length);
   require(t.goal?(!g.done.includes(t.index)&&t.reservation.length===Object.keys(nodes.goal.cost).length&&worldResearch(g,t.index).every(r=>r.saved||r.pending)):
    t.reservation.length===0&&t.repairUser===null);
  }
 }
 const ids=[...g.pets,...g.toys,...(g.trip?.toys??[])].map(x=>x.uid);
 require(new Set(ids).size===ids.length);
 if(migrate&&g.trip){
  const t=g.trip,region=g.regions[t.index];
  for(const [id,quantity] of Object.entries(t.bag)){
   if(quantity>0)grant(g,{[id]:quantity});
   else remember(g.catalog.materials,id);
   remember(region.materials,id);
  }
  for(const toy of t.toys){g.toys.push(toy);remember(g.catalog.toys,toy.id);remember(g.fieldToys,toy.id);remember(region.toys,toy.id);}
  if(!legacy&&t.toys.length){
   if(t.royalGuarantee)g.acquired.royal=true;
   else if(t.postToy)g.acquired.postToy++;
   else g.acquired.toys[t.index]++;
  }
  if(t.cleared.includes('gather'))g.acquired.harvest[t.index]++;
  if(t.index===0){
   if(t.cleared.includes('gather'))remember(region.records,'forest-material');
   if(t.toys.length||t.observed)remember(region.records,'forest-ecology');
  }
  if(t.observed){
   if(legacy)remember(g.legacyWildAreas,t.index);
   else{remember(g.catalog.wild,t.observed);remember(region.wild,t.observed);g.acquired.observations[t.index]++;}
  }
  remember(g.catalog.areas,t.index);
  g.trip=null;
 }
 g.v=VERSION;
 return g;
}
