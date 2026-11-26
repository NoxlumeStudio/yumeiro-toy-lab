import {attributes,skills,stats,phases,materials,toys,species,starters,evolution,fusion,craft,areas,missions,materialSources,materialUses,toySources,wildRoster} from './data.mjs';
import {regionalResearch,skillStats,researchBalance} from './research.mjs';
import {assets,isFinal} from './assets.mjs';
import * as game from './game.mjs';
import {defaults,wake,music,sound} from './audio.mjs';

const app=document.querySelector('#app'), dialog=document.querySelector('#dialog'), status=document.querySelector('#toast'), imports=document.querySelector('#import');
const viewport=document.querySelector('#game-viewport'), rotate=document.querySelector('#rotate');
const handheld=window.matchMedia('(pointer: coarse), (max-width: 600px)');
function fitStage(){
 const {clientWidth:width,clientHeight:height}=viewport;
 const portrait=handheld.matches&&height>width;
 const scale=Math.min(width/960,height/540);
 document.documentElement.style.setProperty('--game-scale',String(scale));
 app.hidden=portrait;
 rotate.hidden=!portrait;
 if(portrait&&dialog.open)dialog.close();
}
new ResizeObserver(fitStage).observe(viewport);
handheld.addEventListener('change',fitStage);
fitStage();
const prefKey=game.SAVE+'-settings';
const storageGet=key=>{try{return localStorage.getItem(key);}catch{return null;}};
const safeSettings=value=>{
 const volume=key=>typeof value?.[key]==='number'&&Number.isFinite(value[key])?Math.min(100,Math.max(0,value[key])):defaults[key];
 return {music:volume('music'),sfx:volume('sfx'),reduce:value?.reduce===true,mute:value?.mute===true};
};
let settings={...defaults};
try{settings=safeSettings(JSON.parse(storageGet(prefKey)));}catch{}
let g=null,lastSave=storageGet(game.SAVE),invalidSave=false;
try{if(lastSave)g=game.decode(lastSave);}catch{invalidSave=true;}
function readBackup(raw){
 const file=JSON.parse(raw);
 if(file&&Object.hasOwn(file,'backupVersion')){
  if(![1,2,3].includes(file.backupVersion))throw new Error('Unknown backup version');
  return {state:game.decode(JSON.stringify(file.state)),settings:safeSettings(file.settings)};
 }
 return {state:game.decode(raw),settings:null};
}
function persistSettings(){
 try{localStorage.setItem(prefKey,JSON.stringify(settings));}catch{}
}

let screen='title', choiceId=null, slots={}, petId=null, selection='', bookTab='species', ownFilter='', petSort='recent', fusionId='fusea', donors=['',''], fusionToy='', exploredSelection=null, contestPet='', settingsParent=false;
let audioScreen='', timer, chosenToy='', selectedFood='';
const escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function button(label,action,arg='',cls='',disabled=false,tip=''){
 return '<button type="button" class="btn '+cls+'" data-act="'+action+'" data-arg="'+escape(arg)+'" '+(disabled?'disabled ':'')+(tip?'title="'+escape(tip)+'"':'')+'>'+label+'</button>';
}
const icon=ch=>'<span class="glyph" aria-hidden="true">'+ch+'</span>';
const pill=label=>'<span class="pill">'+label+'</span>';
const star=n=>'<span class="stars" aria-label="希少度 '+n+'">'+('★'.repeat(n))+'</span>';
const heading=(title,sub='',right='')=>'<div class="heading"><div><h2>'+title+'</h2>'+(sub?'<p class="muted">'+sub+'</p>':'')+'</div>'+right+'</div>';
const none=txt=>'<div class="notice">'+txt+'</div>';
const panel=(html,cls='')=>'<section class="surface '+cls+'">'+html+'</section>';
const failedArt=new Set();
function art(id,cls='',label=false,{lazy=false,hidden=false,decorative=false}={}){
 const a=assets[id];
 const name=hidden?'未発見のトイメル':a.alt;
 const final=isFinal(id)&&!failedArt.has(id);
 const image=final?'<img src="'+a.path+'" alt="" decoding="async"'+(lazy?' loading="lazy"':'')+'>':'';
 const access=decorative?' aria-hidden="true"':' role="img" aria-label="'+escape(name)+' 仮素材"';
 return '<span class="art '+cls+(hidden?' silhouette':'')+'" data-asset="'+id+'" data-art-name="'+escape(name)+'"'+access+'>'+
  '<span class="symbol" aria-hidden="true">'+(hidden?'?':a.fallback)+'</span>'+image+
  (label?'<span class="asset-label" aria-hidden="true">仮素材</span>':'')+'</span>';
}
function artResult(event){
 const image=event.target;
 const frame=image.parentElement;
 if(image.tagName!=='IMG'||!frame?.dataset.asset)return;
 if(event.type==='error'){
  failedArt.add(frame.dataset.asset);
  image.remove();
 }else{
  frame.classList.add('has-art');
  if(frame.hasAttribute('aria-label'))frame.setAttribute('aria-label',frame.dataset.artName);
 }
}
document.addEventListener('load',artResult,true);
document.addEventListener('error',artResult,true);
const assetIcon=(id)=>isFinal(id)?art(id,'inline-art',false,{decorative:true}):'';
const materialIcon=id=>assetIcon(materials[id].assetId);
const subject=(asset,name)=>'<span class="subject">'+assetIcon(asset)+name+'</span>';
const cost=(goods,owned=true)=>'<div class="cost">'+Object.entries(goods).map(([id,n])=>'<span class="cost-item '+(owned&&game.owns(g,id)<n?'lack':'')+'">'+materialIcon(id)+materials[id].name+' ×'+n+(owned?' / '+game.owns(g,id):'')+'</span>').join('')+'</div>';
const giftText=goods=>Object.entries(goods).map(([id,n])=>materials[id].name+' ×'+n).join('、');
const gift=goods=>Object.entries(goods).map(([id,n])=>subject(materials[id].assetId,materials[id].name+' ×'+n)).join('、');
const meter=(value,max)=>'<div class="meter" aria-hidden="true"><i style="width:'+Math.min(100,value/max*100)+'%"></i></div>';
const statline=v=>'<div class="statline">'+stats.map((name,i)=>'<span>'+name+'<b>'+v[i]+'</b></span>').join('')+'</div>';
const speciesMeta=s=>'<div class="row">'+star(s.rarity)+pill(s.attr)+pill(s.skill)+'</div>';
const select=(id,opts,current,label)=>'<select class="field" id="'+id+'" aria-label="'+label+'">'+opts.map(([key,name])=>'<option value="'+escape(key)+'" '+(String(key)===String(current)?'selected':'')+'>'+escape(name)+'</option>').join('')+'</select>';
const nav=[
 ['lab','⌂','研究所'],['map','✦','探索'],['pets','♥','トイメル'],['repair','⚙','玩具修復'],['awaken','✧','覚醒'],['craft','❖','素材加工'],
 ['evolve','✺','進化',2],['fusion','◈','夢融合',4],['book','▤','研究図鑑'],['quest','✎','研究課題'],['contest','♕','コンテスト',3],['bag','▧','持ち物']
];
const icons={入口:'⌂',採取:'❖',玩具:'♢',観察:'☾',障害:'◇',修復:'✧',休息:'✿'};
const lines=[
 ['「ここが、受け継いだ研究所……。まだ、ランプが灯ってる。」','星明かりの下、ティティはハートの魔法鍵で扉を開けた。'],
 ['「『大切にされた玩具には夢の核が宿る』……前の研究者が残した記録だ。」','机には小さな玩具が三つ。夢の光が弱まり、どの玩具も深く眠っている。'],
 ['「まずは一つ、傷を直してみよう。きみたちと一緒なら、森の光も取り戻せるかも。」','ティティが研究台に手を伸ばすと、魔法鍵があたたかくなった。']
];
function save(){
 if(!g)return;
 try{
  if(lastSave&&!invalidSave){
   const version=JSON.parse(lastSave).v, key=version===1?game.LEGACY_BACKUP:version===2?game.VERSION2_BACKUP:null;
   if(key&&!storageGet(key))localStorage.setItem(key,lastSave);
  }
  const raw=JSON.stringify(g);localStorage.setItem(game.SAVE,raw);lastSave=raw;invalidSave=false;
 }
 catch{toast('ブラウザーに保存できません。設定からセーブを書き出せます。');}
}
function toast(message,markup=false){
 clearTimeout(timer);
 if(markup)status.innerHTML=message;else status.textContent=message;
 timer=setTimeout(()=>{status.textContent='';},3900);
}
function close(){if(dialog.open)dialog.close();}
function popup(title,body,actions=button('閉じる','close','','primary'),extra=''){
 dialog.innerHTML='<div class="dialog-inner '+extra+'"><h2 id="dialog-title">'+title+'</h2><div class="dialog-content">'+body+'</div><div class="dialog-actions">'+actions+'</div></div>';
 if(!dialog.open)dialog.showModal();
}
function announce(title,text,type='magic',asset=''){
 sound(type,settings);
 popup(title,(asset?art(asset,'portrait flash',true):'')+'<p>'+text+'</p>',button('閉じる','close','','primary'));
}
function resetScroll(selector){
 const pane=app.querySelector(selector);
 if(pane)pane.scrollTop=0;
}
function route(next,selected=''){
 screen=next;choiceId=null;slots={};selection=selected;exploredSelection=null;
 render(false);
}
function resume(){
 route(g.stage==='lab'?(g.trip?'map':'lab'):g.stage);
 if(g.migrationNotice)popup('セーブデータを更新しました','<p>'+escape(g.migrationNotice)+'</p>',button('確認','ackMigration','','primary'));
}
function title(){
 return '<main class="title">'+art('scene-title','title-picture')+'<div class="title-frame"><div class="crest" aria-hidden="true">✧</div><h1>ゆめいろ<br>トイラボ</h1><div class="eyebrow">Yumeiro Toy Lab</div><p>眠ったおもちゃに、もう一度夢を。</p><div class="title-buttons">'+button('はじめから','new','','primary')+button('つづきから','continue','','violet',!g)+'<div class="row">'+button('遊び方','help')+button('設定','settings')+'</div></div></div>'+'</main>';
}
function opening(){
 const [line,desc]=lines[g.line];
 return '<main class="story"><header class="story-head"><div><div class="eyebrow">Prologue</div><h2>ひみつの研究所</h2></div>'+button('タイトルへ','title','','plain')+'</header>'+
 art('event-opening','story-scene',true)+panel('<div class="flexcard">'+art('titi','thumb')+'<div class="speaker"><b class="gold">ティティ・メルレット</b><p>'+line+'</p><p class="muted">'+desc+'</p></div></div>','story-dialogue')+
 '<footer class="row spread"><span class="pill">'+(g.line+1)+' / '+lines.length+'</span>'+button(g.line===2?'玩具を選ぶ':'次へ','next','','primary')+'</footer></main>';
}
function starterScreen(){
 return '<main class="tutorial tutorial--choose stack">'+heading('最初の眠った玩具','研究台に置く玩具を一つ選んでください。')+
 '<div class="grid">'+starters.map(id=>{
  const s=species[id],t=toys[s.toy];
  const detail={por:'暗い場所を照らす。魔力と知性が得意。',pap:'低い崖を越え、長い移動も助ける。体力と魅力が得意。',mel:'歌で野生のトイメルを安心させる。魅力と魔力が得意。'}[id];
  return panel(art('species-'+id,'portrait',true)+'<div><small>'+t.name+'から目覚める姿</small><h3>'+s.name+'</h3></div>'+speciesMeta(s)+'<p>'+detail+'</p>'+statline(s.base)+button('この玩具を調べる','pick',id,'primary'),'stack');
 }).join('')+'</div>'+button('タイトル','title','','plain')+'</main>';
}
function shell(content){
 const unclaimed=missions.filter(m=>!g.claimed.includes(m.id)&&game.missionProgress(g,m)>=m.n).length;
 const side=nav.map(([id,ch,label,lock])=>'<button class="tab '+(id===screen?'active':'')+'" data-act="nav" data-arg="'+id+'" '+(id===screen?'aria-current="page"':'')+'>' +icon(ch)+label+(id==='quest'&&unclaimed?'<small aria-label="受け取れる報酬">'+unclaimed+'</small>':'')+(lock>game.rank(g)?'<small>R'+lock+'</small>':'')+'</button>');
 return '<div class="shell"><header class="bar"><button type="button" class="brand" data-act="nav" data-arg="lab">'+icon('✧')+'<span><strong>ゆめいろトイラボ</strong><small>YUMEIRO TOY LAB</small></span></button><div class="row meta">'+pill('研究ランク '+game.rank(g))+pill(game.day(g)+'日目 / '+phases[game.phase(g)])+pill('研究 '+g.rp+' pt')+'</div><div class="row">'+button('設定','settings','','plain')+button('タイトル','title','','plain')+'</div></header><div class="shell-body"><aside class="side"><small>研究所の設備</small><nav aria-label="研究所の設備">'+side.slice(0,8).join('')+'<hr>'+side.slice(8).join('')+'</nav></aside><main class="view view--'+(screen==='map'&&g.trip?'trip':screen)+'">'+content+'</main></div></div>';
}
function lab(){
 const upcoming=missions.find(m=>!g.claimed.includes(m.id)&&game.missionProgress(g,m)>=m.n)??missions.find(m=>!g.claimed.includes(m.id));
 const t=g.pets.find(p=>p.uid===g.party[0]);
 return '<div class="hero">'+art('scene-lab','',true)+'<div class="hero-copy"><p class="eyebrow">Titi’s Workshop</p><h2>魔法玩具研究所</h2><p>「'+(g.done.includes(5)?'戻ってきた夢を、図鑑にもっと集めよう。':g.done.length?'次の場所にも、眠っている玩具が待ってるよ。':'最初はこんぺいとうの森へ。今日はどんな夢に会えるかな？')+'」</p><div class="row">'+button('探索へ出かける','nav','map','primary')+button('休息して時間を進める','restLab','','plain')+'</div></div></div>'+
 '<div class="split">'+
 panel('<h3>研究課題</h3>'+(upcoming?'<p>'+upcoming.title+' ／ '+game.missionProgress(g,upcoming)+' / '+upcoming.n+'</p>'+button('研究課題を見る','nav','quest','',''):'<p>現在の研究課題を達成しました。</p>'),'stack')+
 panel('<h3>探索パーティー '+g.party.length+' / 3</h3><div class="row">'+g.party.map(uid=>{const p=g.pets.find(p=>p.uid===uid);return pill(subject(species[p.id].assetId,escape(p.name)));}).join('')+'</div>'+(t?button('パーティーを編成','nav','pets'):''),'stack')+'</div>';
}
function repairScreen(tutorial=false){
 const list=g.toys;
 const ret=heading('玩具修復',tutorial?'「まずは傷を直そう。必要な素材は研究台にあるよ。」':'持ち帰った原型玩具を鑑定し、覚醒できる状態に整えます。');
 return ret+(list.length?'<div class="grid">'+list.map(t=>{
  const a=toys[t.id];
  return panel(art(a.assetId,t.fixed?'toy-fixed':'toy-damaged',true,{lazy:!tutorial})+'<div><small>'+a.family+'</small><h3>'+a.name+'</h3></div><p class="muted">適性 '+a.tendency+'</p>'+
   (t.fixed?'<p class="mint">修復済み</p>'+button('覚醒台に置く','toAwake',t.uid,'violet'):cost(a.repair)+button('素材を使って修復','repair',t.uid,'primary',!game.has(g,a.repair))),
   'stack');
 }).join('')+'</div>':none('原型玩具がありません。探索の宝箱や玩具発見地点を調べましょう。'));
}
function awakenScreen(tutorial=false){
 const repaired=g.toys.filter(t=>t.fixed);
 const item=repaired.find(t=>String(t.uid)===selection)??repaired[0];
 if(!item)return heading('覚醒','修復済みの原型玩具を魔法研究台に置きます。')+none('修復済みの原型玩具がありません。')+button('玩具修復を開く','nav','repair');
 const toy=toys[item.id];
 const options=Object.values(species).filter(s=>s.cost&&s.toy===item.id&&(!tutorial||s.id===g.starter));
 const recipe=options.find(s=>s.id===choiceId)??options[0];
 if(!recipe)return heading('覚醒','通常の覚醒レシピがない玩具です。');
 choiceId=recipe.id;
 const reason=game.whyRecipe(g,item,recipe);
 const match=Object.keys(recipe.cost).length===Object.keys(slots).length&&Object.entries(recipe.cost).every(([k,n])=>slots[k]===n);
 const chosen=Object.entries(slots);
 const state=game.recipeState(g,recipe),visible=tutorial||['条件判明','覚醒済み'].includes(state);
 return heading('覚醒',tutorial?'「素材をセットしたら、ハートの鍵を回してね。」':'原型玩具と素材の組み合わせで目覚める種族が決まります。')+
 '<div class="split"><section class="ritual stack">'+art('scene-awaken','ritual-back',true)+art('toy-'+toy.id,'portrait',true)+'<h3 style="text-align:center">'+toy.name+'</h3><div class="sockets">'+(chosen.length?chosen.map(([id,n])=>'<button class="socket" data-act="slotRemove" data-arg="'+id+'" title="１個外す"><b>'+(materialIcon(id)||materials[id].icon)+' ×'+n+'</b>'+materials[id].name+'</button>').join(''):'<span class="socket">素材未配置</span>')+'</div>'+
 button('魔法鍵を回して覚醒','awaken',item.uid,'primary',!!reason||!match,reason||'素材スロットを埋めてください')+'</section>'+
 panel('<label>原型玩具'+select('awake-toy',repaired.map(t=>[t.uid,toys[t.id].name]),item.uid,'原型玩具')+'</label><label>レシピ'+select('awake-recipe',options.map(s=>[s.id,s.name+' ／ '+s.attr]),recipe.id,'覚醒レシピ')+'</label>'+
 '<p>覚醒結果 '+recipe.name+' ／ '+recipe.attr+'属性 '+pill(state)+'</p>'+recipeDetails(recipe,visible)+
 (visible?'<div class="ritual-grid">'+Object.keys(recipe.cost).map(id=>button(subject(materials[id].assetId,materials[id].name+'を置く'),'slotAdd',id,'violet',(slots[id]??0)>=Math.min(game.owns(g,id),recipe.cost[id]))).join('')+'</div>'+
 button('必要素材をまとめて置く','slotFill',recipe.id,'plain',!game.has(g,recipe.cost)):'')+(reason?'<p class="pink">'+escape(reason)+'</p>':match?'<p class="mint">魔法鍵を回せます。</p>':'<p class="muted">光る素材を必要数スロットに入れてください。</p>'),'stack')+'</div>';
}
function recipeDetails(s,visible){
 const lock='研究ランク '+s.rank;
 if(!visible)return '<small>'+lock+' で素材と条件を公開</small>';
 const conditions=[lock,s.phase===2?'夜（研究所で休息）':'',...s.requiredClearedAreas.map(i=>areas[i].name+'の修復')].filter(Boolean);
 return '<p>'+conditions.join(' ／ ')+'</p>'+cost(s.cost)+'<details><summary>素材の入手先と使用後の残数</summary>'+
 Object.entries(s.cost).map(([id,n])=>'<p><b>'+materials[id].name+'</b> ／ 残り '+Math.max(0,game.owns(g,id)-n)+'個<br><small>'+origin(id)+'</small></p>').join('')+'</details>';
}
function researchChecklist(i){
 const rows=game.worldResearch(g,i);
 return '<ul class="research-list">'+rows.map(r=>'<li>'+r.name+' ／ '+(r.saved?'記録済み':r.pending?'仮成果':'未取得')+'</li>').join('')+'</ul>';
}
function studyDetails(i,node=null){
 const a=areas[i],r=regionalResearch[i],members=g.party.map(uid=>g.pets.find(p=>p.uid===uid));
 const rows=r.studies.filter(s=>!node||s.at===node).map(s=>{
  const ready=members.some(p=>s.skills.includes(species[p.id].skill)&&p.fatigue<8&&game.skillValue(p)>=s.min);
  const hints=s.skills.map(skill=>{
   const pref=Object.values(species).filter(x=>x.skill===skill&&x.cost&&x.rank<=game.rank(g)&&x.requiredClearedAreas.every(id=>g.done.includes(id))).slice(0,3);
   return skill+'・'+stats[skillStats[skill]]+s.min+'（'+game.training[['feed','strength','study','magic','play'][skillStats[skill]]].label+'）'+
    (pref.length?' 候補 '+pref.map(p=>p.name+'：'+toys[p.toy].name+'／'+giftText(p.cost)+'／'+toyOrigin(p.toy)+'／'+Object.keys(p.cost).map(id=>materials[id].name+'は'+origin(id)).join('、')).join('｜'):'');
  });
  return '<li>'+a.nodes[s.at].name+' ／ '+r.required.find(r=>r.id===s.result).name+(s.phase===2?'（夜）':'')+(s.pairOnly?'（複合のみ）':'')+' ／ '+(ready?'能力と疲労は条件内':'編成・育成を確認')+'<br><small>'+hints.join('<br>')+'</small></li>';
 });
 if(r.survey&&(!node||node===r.survey.at))rows.push('<li>'+a.nodes[r.survey.at].name+' ／ 機構を調べる（行動力'+r.survey.cost+'、専門能力不要）</li>');
 return rows.length?'<details><summary>研究手順と編成のヒント</summary><ul class="research-list">'+rows.join('')+'</ul></details>':'';
}
function prepareRegion(i){
 const a=areas[i];
 if(!a||!game.openArea(g,i))return;
 const targets=game.toyTargets(g,i);
 const roster=g.party.map(uid=>g.pets.find(p=>p.uid===uid)).map(p=>subject(species[p.id].assetId,escape(p.name)+'・疲労'+p.fatigue+'/8')).join('、');
 popup(a.name+'への出発準備',pill(game.regionStatus(g,i))+'<p>行動力 '+game.partyPower(g)+' ／ '+phases[game.phase(g)]+' ／ '+roster+'</p>'+
  researchChecklist(i)+'<p>修復・維持研究に必要な素材</p>'+cost(a.nodes.goal.cost)+studyDetails(i)+
  (game.nextToy(g,a).royalGuarantee?'<p class="gold">通常探索の次の発見は記憶を抱くうさぎです。</p>':'')+
  '<label>探す玩具'+select('expedition-target',[['','通常の循環'],...targets.map(id=>[id,toys[id].name])],'','探す玩具')+'</label>'+
  (!targets.length?'<small>指定探索は研究ランク'+researchBalance.requiredForTargetRank+'以上で、この地域で探索から持ち帰った玩具が対象です。</small>':''),
  button('戻る','close')+button('このエリアに出発','depart',i,'primary'));
}
function regionDetails(i){
 const a=areas[i],r=g.regions[i];
 popup(a.name,pill(game.regionStatus(g,i))+researchChecklist(i)+
  (g.done.includes(i)?'<p>回復した夢の流れ ／ '+regionalResearch[i].maintenance+'</p>':'')+
  '<p>発見した玩具 '+(r.toys.map(id=>toys[id].name).join('、')||'記録なし')+'</p>'+
  '<p>観察したトイメル '+(r.wild.map(id=>species[id].name).join('、')||'記録なし')+'</p>'+
  '<p>取得した素材 '+(r.materials.map(id=>materials[id].name).join('、')||'記録なし')+'</p>'+studyDetails(i));
}
function collectionPanel(){
 const goal=game.collectionGoal(g);
 const selectBox='<label>収集目標'+select('target-species',[['','追跡なし'],...Object.values(species).map(s=>[s.id,s.name])],g.target??'','収集目標')+'</label>';
 if(!goal)return panel(selectBox,'stack');
 const {evo,mix,origin:base,candidates,recipe,toy,toyState,repairCost,donors}=goal;
 const heading=mix?'夢融合':evo?'進化':'通常覚醒';
 const seed=evo?'<p>進化元 '+base.name+' ／ '+game.evolutionConditions(evo)+'</p>'+
  (candidates.length?'<p>'+candidates.map(p=>escape(p.name)+' Lv.'+game.level(p)+'・親密度'+p.bond+'・有効探索'+game.effectiveTrips(p)).join('、')+'</p>':'<p>進化元を先に通常覚醒してください。</p>'):'';
 const fusion=mix?'<p>融合元は消費しません。各Lv.'+mix.level+'・親密度'+mix.bond+'</p>'+mix.donors.map((attr,i)=>{
  const found=donors[i].map(p=>escape(p.name)+' Lv.'+game.level(p)+'・親密度'+p.bond);
  const options=Object.values(species).filter(s=>s.attr===attr&&s.cost&&s.rank<=game.rank(g)&&s.requiredClearedAreas.every(i=>g.done.includes(i))).map(s=>s.name+'：'+toys[s.toy].name+'、'+gift(s.cost)+(s.phase===2?'（夜）':''));
  return '<p>'+attr+'属性：'+(found.length?found.join('、'):options.length?'覚醒候補 '+options.join('／'):'候補の解放条件を確認してください。')+'</p>';
 }).join(''):'';
 const conditions=recipe?'<p>研究ランク '+recipe.rank+' ／ '+(recipe.phase===2?'夜（研究所で休息）':'時間帯指定なし')+
  (recipe.requiredClearedAreas?.length?' ／ 修復 '+recipe.requiredClearedAreas.map(i=>areas[i].name).join('・'):'')+'</p>':'';
 const sources=Object.keys(goal.cost).map(id=>{
  const c=craft.find(c=>c.out===id);
  return '<li>'+materials[id].name+' ／ '+origin(id)+(c?'（加工：'+gift(c.cost)+'）':'')+'</li>';
 }).join('');
 return panel(selectBox+'<details><summary>'+subject(goal.species.assetId,goal.species.name)+' ／ '+heading+'</summary>'+seed+fusion+conditions+
  (toy?'<p>玩具 '+subject(toys[toy].assetId,toys[toy].name)+' ／ '+toyState+' ／ '+toyOrigin(toy)+'</p>':'')+
  (Object.keys(repairCost).length?'<p>修復素材 '+gift(repairCost)+'</p>':'')+
  (recipe?.cost?'<p>'+(mix?'融合':'覚醒')+'素材 '+gift(recipe.cost)+'</p>':'')+
  '<p>必要素材の合計</p>'+cost(goal.cost)+'<ul>'+sources+'</ul></details>'+button('追跡を解除','clearTarget'),'stack');
}
function showTraining(id){
 const p=pickedPet(),t=game.training[id];
 if(!t)return;
 const recommended=game.recommendedFood(g,p,id);
 const options=[['','素材を選択'],...game.trainingFoods(p,id).map(food=>[food,materials[food].name+' ×'+game.owns(g,food)+(food===recommended?'・推奨':'')])];
 const reason=selectedFood?game.trainingReason(g,p,id,selectedFood):'使用する素材を選んでください';
 const next=selectedFood?game.trainingForecast(p,id,selectedFood):p;
 const warn=selectedFood?game.trainingWarning(g,selectedFood):'';
 popup(t.label,
  '<label>使う素材'+select('training-food',options,selectedFood,'使う素材').replace('<select ','<select data-training="'+id+'" ')+'</label>'+
  '<p>'+stats[t.stat]+' '+game.values(p)[t.stat]+' → '+game.values(next)[t.stat]+' ／ 経験値 '+p.xp+' → '+next.xp+
  ' ／ 親密度 '+p.bond+' → '+next.bond+' ／ 疲労 '+p.fatigue+' → '+next.fatigue+'</p>'+
  (selectedFood?'<p>消費 '+subject(materials[selectedFood].assetId,materials[selectedFood].name+' ×1')+'</p>':'')+(warn?'<p class="pink">'+warn+'</p>':'')+
  (reason?'<p>'+escape(reason)+'</p>':''),button('戻る','close')+button('この素材で育てる','train',id+':'+selectedFood,'primary',!!reason));
}
function map(){
 if(!g.trip)return heading('探索','修復したい場所を選び、最大３体のトイメルと出かけます。')+'<div class="grid area-grid">'+areas.map((a,i)=>{
  const can=game.openArea(g,i);
  return panel(art('area-'+i,'',true)+'<div><small class="gold">'+game.regionStatus(g,i)+'</small><h3>'+a.name+'</h3><p>'+a.subtitle+'</p></div>'+
   (can?button('出発準備','prepare',i,'primary'):'<small>前のエリアの初回修復で解放</small>'),'zone stack'+(g.done.includes(i)?' restored':''));

 }).join('')+'</div>';
 const t=g.trip,a=areas[t.index];
 const picked=exploredSelection&&a.nodes[exploredSelection]?exploredSelection:t.at;
 const destination=a.nodes[picked], isCurrent=picked===t.at;
 const blocked=isCurrent?'':game.moveReason(g,picked);
 const links=a.edges.map(([k,l])=>{
   const n=a.nodes[k],m=a.nodes[l];
   return '<line x1="'+n.x+'" y1="'+n.y+'" x2="'+m.x+'" y2="'+m.y+'" stroke="'+(t.visited.includes(k)&&t.visited.includes(l)?'#ffdda7':'#d2b9d2')+'" stroke-width=".38" stroke-dasharray="1 .85" stroke-linecap="round" />';
 }).join('');
 return heading(a.name,(g.done.includes(a.id)?regionalResearch[a.id].maintenance:a.goal)+' ／ 出発時刻 '+phases[t.phase]+(a.nodes.goal.only===2&&t.phase!==2?' ／ 修復は夜のみ':''),button('研究所へ帰還','returnAsk','','plain'))+
 '<div class="row spread">'+pill('行動力 '+t.power+' / '+t.max)+'<div style="flex:1;max-width:300px">'+meter(t.power,t.max)+'</div>'+pill('移動 '+game.moveCost(g)+' 消費')+'</div>'+
 '<div class="trip-layout"><section class="trip-overview" aria-label="探索マップ"><div class="chart" style="--zone:'+a.color+'">'+art('area-'+a.id)+'<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+links+'</svg>'+Object.entries(a.nodes).map(([id,n])=>{
  const cls=id===t.at?'current':!game.moveReason(g,id)?'available':'';
  const details=(id===t.at?'現在地':t.cleared.includes(id)?'調査済み':t.visited.includes(id)?'訪問済み':game.adjacent(g,id)?'移動可能':'未訪問');
  return '<button class="node '+cls+(t.cleared.includes(id)?' cleared':'')+'" style="left:'+n.x+'%;top:'+n.y+'%" title="'+n.name+'／'+details+'" aria-label="'+n.name+'／'+details+'" aria-pressed="'+(id===picked)+'" data-act="node" data-arg="'+id+'">'+icon(icons[n.type])+'<span>'+n.name+'</span></button>';
 }).join('')+'</div><div class="row trip-fatigue"><small>疲労 / 8</small>'+g.party.map(uid=>{
  const p=g.pets.find(p=>p.uid===uid);return pill(subject(species[p.id].assetId,escape(p.name)+' '+p.fatigue));
 }).join('')+'</div><details class="trip-loot"><summary>この探索で見つけたもの</summary><div class="trip-loot-content">'+
 '<p>'+(gift(Object.fromEntries(Object.entries(t.bag).filter(([,v])=>v>0)))||'素材はまだありません。')+'</p><div class="row">'+t.toys.map(t=>pill(subject(toys[t.id].assetId,toys[t.id].name))).join('')+'</div>'+
 (t.goal&&Object.keys(t.goalReward).length?'<small class="gold">通常帰還で確保 '+gift(t.goalReward)+'</small>':'')+'</div></details></section>'+
 panel('<div class="row">'+pill(isCurrent?'現在地':!blocked?'移動可能':game.adjacent(g,picked)?'障害あり':'経路外')+pill(destination.type)+'</div><h3>'+destination.name+'</h3><p class="muted">'+(picked==='goal'&&g.done.includes(a.id)?'回復した夢の流れを観察します。':destination.desc)+'</p>'+
 (picked==='goal'?researchChecklist(a.id):'')+
 (regionalResearch[a.id].studies.some(s=>s.at===picked)?studyDetails(a.id,picked):'')+
 (destination.toys?'<small>玩具の候補 '+[...new Set(game.nextToy(g,a).rotation)].map(id=>toys[id].name).join('・')+'<br>次の発見 '+toys[game.nextToy(g,a).id].name+'</small>':'')+
 (destination.allowPlain===false?'<small>水泳個体または歌う貝殻が必要です。人魚の回廊から人形棚へも進めます。</small>':'')+
 (isCurrent?(t.cleared.includes(picked)?'<p class="mint">一般調査済み</p>':'')+game.choices(g).map(c=>{
  const note=game.actionReason(g,c), preview=game.actionPreview(g,c);
  const hints=[
   preview.observed?'観察 '+species[preview.observed].name:'',
   Object.keys(preview.rewards).length?'獲得 '+gift(preview.rewards):'',
   Object.keys(preview.parts.ability).length?'能力追加 '+gift(preview.parts.ability):'',
   preview.spendSources.map(({id,bag,lab})=>materials[id].name+' バッグ'+bag+'／研究所'+lab).join('、'),
   preview.records.length?'研究成果 '+preview.records.map(id=>regionalResearch[t.index].required.find(r=>r.id===id).name).join('・'):'',
   preview.expires?'行動力を1以上残す必要があります。':'',
   c.type==='repair'?'素材は予約し、通常帰還で確定。強制帰還時は返却。':''
  ].filter(Boolean);
  return '<div class="trip-action">'+button(escape(c.label)+' ／ 行動力'+c.cost+(c.pets?'・各疲労+1':c.pet?'・疲労+1':''),'explore',c.kind,(c.pets||c.pet)?'violet':'primary',!!note,note)+
  (note?'<small class="pink">'+escape(note)+'</small>':'')+
  (hints.length?'<details><summary>報酬・条件</summary><small>'+hints.join('<br>')+'</small></details>':'')+'</div>';
 }).join(''):button('ここへ移動する','move',picked,'primary',!!blocked)+(blocked?'<p class="muted">'+escape(blocked)+'</p>':'')),'stack trip-detail')+'</div>';
}
const pickedPet=()=>g.pets.find(p=>p.uid===Number(petId))??g.pets[0];
function pets(){
 const p=pickedPet(),s=species[p.id];
 const group=g.pets.filter(p=>!ownFilter||[species[p.id].attr,species[p.id].skill,String(species[p.id].rarity)].includes(ownFilter));
 group.sort((a,b)=>petSort==='level'?game.level(b)-game.level(a):petSort==='name'?a.name.localeCompare(b.name,'ja'):b.uid-a.uid);
 const info='<div class="flexcard"><div><small>'+s.name+' ／ Lv.'+game.level(p)+'</small><h3>'+escape(p.name)+'</h3></div>'+speciesMeta(s)+'</div><p>'+s.personality+' ／ '+s.growthType+' ／ 好物 '+materials[s.favorite].name+'</p>';
 return heading('トイメル','個体ごとの育成と探索パーティーを管理します。',pill('編成 '+g.party.length+' / 3'))+
 '<div class="split pet-layout">'+panel('<div class="row"><div style="flex:1">'+select('pet-filter',[['','すべて'],...attributes.map(s=>[s,s+'属性']),...skills.map(s=>[s,s]),...Array.from({length:6},(_,i)=>[i+1,'★'+(i+1)])],ownFilter,'絞り込み')+'</div><div style="flex:1">'+select('pet-sort',[['recent','入手順'],['level','レベル順'],['name','名前順']],petSort,'並び替え')+'</div></div><div class="pet-list stack" role="region" aria-label="所持トイメル">'+
 (group.length?group.map(p=>'<button class="btn flexcard '+(p.uid===pickedPet().uid?'violet':'plain')+'" data-act="pet" data-arg="'+p.uid+'">'+art(species[p.id].assetId,'thumb',false,{lazy:true,decorative:true})+'<div style="text-align:left"><b>'+escape(p.name)+'</b><br><small>Lv.'+game.level(p)+' ／ '+species[p.id].skill+(g.party.includes(p.uid)?' ／ 編成中':'')+'</small></div></button>').join(''):none('条件に合うトイメルがいません。'))+'</div>','pet-roster')+
 panel('<div class="pet-profile">'+art('species-'+s.id,'portrait',true)+'<div>'+info+'</div></div>'+statline(game.values(p))+'<div class="row">'+pill('親密度 '+p.bond)+pill('疲労 '+p.fatigue+' / 8')+pill('有効探索 '+p.trips+'回')+(p.legacyTrips?pill('旧探索 '+p.legacyTrips+'回'):'')+'</div>'+
 '<div class="row">'+button(g.party.includes(p.uid)?'編成から外す':'パーティーに加える','equip',p.uid,'violet',g.party.includes(p.uid)?g.party.length===1:g.party.length===3)+button('名前をつける','rename',p.uid)+button('トイメルと休む','restLab')+'</div>'+
 '<div class="divider"></div><h3>育成</h3><div class="row">'+Object.entries(game.training).map(([k,t])=>button(t.label,'trainAsk',k,'plain',false,stats[t.stat]+' が伸びます')).join('')+'</div>'+
 (evolution.some(x=>x.from===p.id)?button('進化条件を確認','nav','evolve'):'')+(p.history.length?'<p class="muted">進化の記録 '+p.history.map(id=>species[id].name).join(' → ')+'</p>':''),'stack pet-detail')+'</div>';
}
function craftScreen(){
 return heading('素材加工','加工した素材は覚醒や探索に使えます。')+'<div class="grid">'+craft.map(c=>panel('<h3>'+art('material-'+c.out)+' '+materials[c.out].name+'</h3><p>'+materials[c.out].desc+'</p>'+cost(c.cost)+button('１個を加工','craft',c.out,'primary',!game.has(g,c.cost)),'stack')).join('')+'</div>';
}
function evolveScreen(){
 const p=pickedPet();
 const opts=evolution.filter(x=>x.from===p.id);
 return heading('進化','名前と育成の記録を引き継いで、新しい姿になります。')+select('evolve-pet',g.pets.map(p=>[p.uid,p.name]),p.uid,'進化させる個体')+
 (opts.length?'<div class="grid">'+opts.map(e=>{
  const reason=game.evolveReason(g,p,e),s=species[e.to],before=species[p.id];
  return panel('<div class="evolution-art">'+art(before.assetId,'portrait',true)+'<span aria-hidden="true">→</span>'+art(s.assetId,'portrait',true)+'</div><h3>'+s.name+'</h3>'+speciesMeta(s)+'<p>'+before.attr+'・'+before.skill+' → '+s.attr+'・'+s.skill+' ／ '+s.growthType+'</p>'+statline(game.values({...p,id:s.id}))+
   '<small>'+game.evolutionConditions(e)+'</small>'+cost(e.cost)+(reason?'<p class="pink">'+escape(reason)+'</p>':'')+button('この姿に進化','evolveAsk',s.id,'primary',!!reason),'stack');
 }).join('')+'</div>':none('この個体には進化先がありません。'));
}
function fusionScreen(){
 const f=fusion.find(f=>f.id===fusionId)??fusion[0],s=species[f.id],a=g.pets.find(p=>String(p.uid)===donors[0]),b=g.pets.find(p=>String(p.uid)===donors[1]),item=g.toys.find(t=>String(t.uid)===fusionToy);
 const opts=[['','選択してください'],...g.pets.map(p=>[p.uid,p.name+' ／ '+species[p.id].attr+'・Lv.'+game.level(p)+'・親密度'+p.bond])];
 const reason=game.fusionReason(g,f,a,b,item);
 return heading('夢融合','２体の夢のエネルギーと触媒から、新しい夢の核を作ります。融合元のトイメルは研究所に残ります。')+
 '<div class="split">'+panel('<label>融合レシピ'+select('fusion-recipe',fusion.map(f=>[f.id,species[f.id].name]),f.id,'融合レシピ')+'</label><label>１体目'+select('donor-a',opts,donors[0],'１体目')+'</label><label>２体目'+select('donor-b',opts,donors[1],'２体目')+'</label><label>原型玩具'+select('fusion-toy',[['','修復済みの玩具を選ぶ'],...g.toys.filter(t=>t.fixed).map(t=>[t.uid,toys[t.id].name])],fusionToy,'融合原型玩具')+'</label><div class="row">'+[a,b].filter(Boolean).map(p=>subject(species[p.id].assetId,escape(p.name))).join('')+(item?subject(toys[item.id].assetId,toys[item.id].name):'')+'</div>','stack')+
 panel(art('species-'+s.id,'portrait',true)+'<h3>'+s.name+'</h3>'+speciesMeta(s)+'<p>'+f.donors.join(' × ')+' ／ '+toys[f.toy].name+'</p><small>研究ランク '+f.rank+' ／ 両個体 Lv.'+f.level+'・親密度'+f.bond+(f.phase===2?' ／ 夜':'')+'</small>'+cost(f.cost)+(reason?'<p class="pink">'+escape(reason)+'</p>':'')+button('夢の核を作って覚醒','fuse',f.id,'primary',!!reason),'stack')+'</div>';
}
const bookKinds=[['species','トイメル'],['toys','原型玩具'],['materials','素材'],['recipes','覚醒レシピ'],['evolution','進化'],['fusion','夢融合'],['areas','探索エリア'],['wild','野生観察']];
const origin=id=>materialSources(id).join('、');
const toyOrigin=id=>toySources(id).join('、');
function profileState(s){
 if(g.catalog.species.includes(s.id))return '所有履歴あり';
 if(g.catalog.wild.includes(s.id))return '野生観察済み';
 return ['候補判明','条件判明'].includes(game.recipeState(g,s))?'候補判明':'未発見';
}
function profileDetails(s){
 const state=profileState(s),owned=state==='所有履歴あり';
 if(state==='未発見')return;
 const from=evolution.find(e=>e.to===s.id),paths=evolution.filter(e=>e.from===s.id),mix=fusion.find(f=>f.id===s.id);
 const details=owned||state==='野生観察済み';
 const recipeState=game.recipeState(g,s);
 const originToy=s.toy??mix?.toy??species[from?.from]?.toy;
 const fuseUse=fusion.filter(f=>f.donors.includes(s.attr)).map(f=>species[f.id].name);
 popup(s.name+' ／ '+s.englishName,
  (details?art(s.assetId,'portrait',true):'')+speciesMeta(s)+
  (details?'<h3>外見</h3><p>'+s.appearance+'</p><h3>生態</h3><p>'+s.ecology+'</p>':'')+
  (owned?'<p>性格 '+s.personality+' ／ '+s.growthType+'</p><p>好物 '+materials[s.favorite].name+'</p><p>行動傾向 '+s.behaviorTendencies.join('、')+'</p>':'')+
  (originToy?'<p>原型玩具 '+toys[originToy].name+'</p>':'')+
  (s.cost?recipeDetails(s,['条件判明','覚醒済み'].includes(recipeState)):'')+
  (owned&&from?'<p>進化元 '+species[from.from].name+'</p>':'')+
  (owned&&paths.length?paths.map(e=>'<p>進化先 '+species[e.to].name+' ／ '+game.evolutionConditions(e)+'</p>').join(''):'')+
  (owned&&mix?'<p>夢融合 '+mix.donors.join(' × ')+' ／ R'+mix.rank+'</p>'+cost(mix.cost,false):'')+
  (owned&&fuseUse.length?'<p>融合に使える属性のレシピ '+fuseUse.join('、')+'</p>':''));
}
function book(){
 const counts=[Object.keys(species).length,Object.keys(toys).length,Object.keys(materials).length,Object.values(species).filter(s=>s.cost).length,evolution.length,fusion.length,areas.length,wildRoster.length];
 const index=bookKinds.findIndex(([id])=>id===bookTab);
 const cards=[];
 const unknown='<div class="art unknown"><span class="symbol" aria-hidden="true">?</span></div>';
 if(bookTab==='species'||bookTab==='wild'){
  for(const s of Object.values(species)){
   if(bookTab==='wild'&&!wildRoster.includes(s.id))continue;
   const state=profileState(s),shown=bookTab==='wild'?g.catalog.wild.includes(s.id):state!=='未発見';
   cards.push(panel(art(s.assetId,'',shown,{lazy:true,hidden:!shown})+'<h3>'+(shown?s.name:'未発見のトイメル')+'</h3>'+
    (shown?speciesMeta(s):'')+pill(shown?(bookTab==='wild'?'野生観察済み':state):'未観察・未発見')+(shown?button('詳細を見る','profile',s.id):''),'paper collection-card'));
  }
 }
 if(bookTab==='toys'){
  for(const item of Object.values(toys)){
   const known=g.catalog.toys.includes(item.id);
   const candidates=Object.values(species).filter(s=>s.toy===item.id).map(s=>s.name);
   const mixes=fusion.filter(f=>f.toy===item.id).map(f=>species[f.id].name);
   cards.push(panel((known?art(item.assetId,'',true,{lazy:true}):unknown)+'<h3>'+(known?item.name:'未発見の玩具')+'</h3><p>'+item.family+' ／ '+item.tendency+'</p><small class="muted">'+toyOrigin(item.id)+'</small>'+
    (known?'<details><summary>外見と覚醒候補</summary><p>'+item.appearance+'</p><p>入手難易度 '+item.acquisitionDifficulty+'</p><p>通常覚醒 '+candidates.join('、')+'</p>'+(mixes.length?'<p>夢融合 '+mixes.join('、')+'</p>':'')+'</details>':''),'paper collection-card'));
  }
 }
 if(bookTab==='materials'){
  for(const m of Object.values(materials)){
   const known=g.catalog.materials.includes(m.id);
   cards.push(panel('<h3>'+(known?art(m.assetId,'',false,{lazy:true,decorative:true})+' '+m.name:'未登録の素材')+'</h3><p>'+m.type+' ／ ★'+m.rarity+'</p><small class="muted">'+origin(m.id)+'</small>'+
    (known?'<p>'+m.appearance+'</p><small>用途 '+materialUses(m.id).join('、')+'</small>':''),'paper collection-card'));
  }
 }
 if(bookTab==='recipes'){
  for(const s of Object.values(species).filter(s=>s.cost)){
   const state=game.recipeState(g,s);
   cards.push(panel('<h3>'+(state==='未発見'?'未発見のレシピ':s.name+' ／ '+s.attr)+'</h3>'+pill(state)+'<p>'+toys[s.toy].name+'</p>'+
    (state==='未発見'?'<small>対応する玩具を見つけると候補を公開</small>':recipeDetails(s,state!=='候補判明')),'paper collection-card'));
  }
 }
 if(bookTab==='evolution'){
  for(const e of evolution)cards.push(panel('<h3>'+species[e.from].name+' → '+species[e.to].name+'</h3>'+pill(g.catalog.evolution.includes(e.to)?'進化記録あり':'未達成')+'<p>'+game.evolutionConditions(e)+'</p>'+cost(e.cost,false),'paper collection-card'));
 }
 if(bookTab==='fusion'){
  for(const f of fusion)cards.push(panel('<h3>'+(g.catalog.fusion.includes(f.id)?species[f.id].name:'未検証の夢融合')+'</h3><p>'+f.donors.join(' × ')+' ／ 研究ランク '+f.rank+'</p>'+(g.catalog.fusion.includes(f.id)?cost(f.cost,false):''),'paper collection-card'));
 }
 if(bookTab==='areas'){
  for(const a of areas)cards.push(panel('<h3>'+a.name+'</h3>'+pill(game.regionStatus(g,a.id))+researchChecklist(a.id)+
   (g.done.includes(a.id)?'<p>'+regionalResearch[a.id].maintenance+'</p>':'')+button('地域の詳細','region',a.id),'paper collection-card'));
 }
 return heading('研究図鑑','',pill('総達成率 '+Math.floor(g.catalog.species.length/counts[0]*100)+'%（所有）'))+
 '<div class="book-tabs">'+bookKinds.map(([id,label])=>button(label,'bookTab',id,id===bookTab?'violet':'plain')).join('')+pill(g.catalog[bookTab].length+' / '+counts[index]+' 登録')+'</div>'+
 '<div class="book-scroll" role="region" aria-label="図鑑の記録"><div class="book-tools">'+collectionPanel()+art('scene-book','book-banner',true)+'</div>'+
 (bookTab==='wild'&&g.legacyWildAreas.length?none('旧版の地域観察記録 '+g.legacyWildAreas.map(i=>areas[i].name).join('、')+'。新しい種族別観察は再調査で登録できます。'):'')+
 '<div class="grid">'+cards.join('')+'</div></div>';
}
function quest(){
 return heading('研究課題','達成後に報酬を受け取ると研究ポイントが加算されます。')+'<div class="grid quest-grid">'+missions.map(m=>{
  const done=g.claimed.includes(m.id), progress=Math.min(m.n,game.missionProgress(g,m));
  const info='<div><h3>'+m.title+'</h3><div class="row">'+pill(done?'受取済':progress===m.n?'達成済・報酬未受取':progress+' / '+m.n)+
   '<details><summary>条件・報酬</summary><p>'+m.desc+'</p>'+meter(progress,m.n)+'<small>'+gift(m.reward)+' ／ 研究 '+m.rp+' pt</small></details></div></div>';
  return panel(info+button('報酬を受け取る','claim',m.id,'primary',done||progress<m.n),'quest-card');
 }).join('')+'</div>';
}
function bag(){
 const known=Object.values(materials).filter(m=>g.catalog.materials.includes(m.id));
 const records='<details><summary>重要な研究記録 '+g.important.length+'件</summary>'+
  (g.important.length?'<div class="row">'+g.important.map(s=>pill(escape(s))).join('')+'</div>':'<p class="muted">まだありません。</p>')+'</details>';
 const items='<details><summary>原型玩具 '+g.toys.length+'個</summary><div class="row">'+g.toys.map(t=>pill(subject(toys[t.id].assetId,toys[t.id].name)+(t.fixed?' ／ 修復済み':''))).join('')+'</div></details>';
 return heading('持ち物','素材、原型玩具、研究記録を確認できます。')+panel(records+items,'bag-groups')+
 '<div class="grid">'+known.map(m=>panel('<div class="row spread"><h3>'+art('material-'+m.id)+' '+m.name+'</h3>'+pill('×'+game.owns(g,m.id))+'</div><small>'+m.type+' ／ ★'+m.rarity+'</small>'+
  '<details><summary>詳細・入手先</summary><p>'+m.desc+'</p><small>'+origin(m.id)+'</small></details>','stack')).join('')+'</div>';
}
function contest(){
 const p=g.pets.find(p=>String(p.uid)===contestPet)??g.pets[0];
 return heading('コンテスト','部門ごとに得意なトイメルを送り出しましょう。')+
 '<div class="row">'+assetIcon(species[p.id].assetId)+'<div style="flex:1">'+select('contest-pet',g.pets.map(p=>[p.uid,p.name]),p.uid,'参加するトイメル')+'</div></div><div class="grid">'+game.contests.map((c,i)=>panel(
 '<h3>'+c.name+'</h3><p>審査 '+c.stats.map(k=>stats[k]).join('・')+'・親密度 ／ テーマ '+c.attr+'</p><small>見込み得点 '+game.contestScore(p,c)+' 点</small>'+
 [false,true].map(advanced=>{
  const r=advanced?c.advanced:c, won=(advanced?g.advancedWins:g.wins).includes(i);
  const best=g.bestScores[i+':'+Number(advanced)];
  return '<div class="stack"><h4>'+(advanced?'上級審査':'通常審査')+' ／ 合格 '+r.threshold+'点</h4><p>最高 '+(best??'記録なし')+'</p>'+
  (won?pill('称号「'+r.title+'」'):'<small>初回報酬 '+gift(r.reward)+(r.toy?'、'+subject(toys[r.toy].assetId,toys[r.toy].name):'')+'</small>')+
  button(advanced?'上級審査に参加':'通常審査に参加','contest',i+':'+Number(advanced),'primary',advanced&&!g.wins.includes(i))+
  (advanced&&!g.wins.includes(i)?'<small>通常審査に合格すると解放</small>':'')+'</div>';
 }).join(''),'stack')).join('')+'</div>';
}
const sections={lab,map,pets,repair:repairScreen,awaken:awakenScreen,craft:craftScreen,evolve:evolveScreen,fusion:fusionScreen,book,quest,contest,bag};
function render(preserveScroll=true){
 const musicContext=screen==='title'?'title':screen==='map'&&g.trip?'map':'lab';
 if(musicContext!==audioScreen){audioScreen=musicContext;music(musicContext,settings);}
 document.documentElement.dataset.reduce=String(settings.reduce);
 let html;
 if(screen==='title')html=title();
 else if(screen==='opening')html=opening();
 else if(screen==='choose')html=starterScreen();
 else if(screen==='tutorial'){
  html='<main class="tutorial stack">'+button('タイトル','title','','plain')+(g.toys.some(t=>t.fixed)?awakenScreen(true):repairScreen(true))+'</main>';
 }else{
  const n=nav.find(n=>n[0]===screen);
  html=shell(n?.[3]>game.rank(g)?heading(n[2],'研究ランク '+n[3]+' で解放')+none('探索先の環境修復、新種の発見、研究課題の報酬で研究ポイントを集めます。'):sections[screen]?.()??lab());
 }
 const focused=document.activeElement;
 const focusAction=app.contains(focused)&&focused?.dataset.act;
 const focusArg=focused?.dataset?.arg;
 const focusId=app.contains(focused)&&focused?.id;
 const selectors=['.view','.tutorial','.trip-detail','.pet-list','.pet-detail','.book-scroll'];
 const openLoot=preserveScroll&&app.querySelector('.trip-loot')?.open;
 const positions=selectors.map(sel=>app.querySelector(sel)?.scrollTop??0);
 app.innerHTML=html;
 if(openLoot){const loot=app.querySelector('.trip-loot');if(loot)loot.open=true;}
 if(preserveScroll)selectors.forEach((sel,i)=>{const el=app.querySelector(sel);if(el)el.scrollTop=positions[i];});
 if(focusId)document.getElementById(focusId)?.focus({preventScroll:true});
 else if(focusAction){
  [...app.querySelectorAll('[data-act]')].find(el=>el.dataset.act===focusAction&&el.dataset.arg===focusArg&&!el.disabled)?.focus({preventScroll:true});
 }
}
function settingsDialog(){
 const body='<label>BGM <output>'+settings.music+'%</output><input type="range" id="music" min="0" max="100" value="'+settings.music+'"></label><label>効果音 <output>'+settings.sfx+'%</output><input type="range" id="sfx" min="0" max="100" value="'+settings.sfx+'"></label>'+
 '<label class="row"><input type="checkbox" id="mute" '+(settings.mute?'checked':'')+'>音をミュートする</label><label class="row"><input type="checkbox" id="reduce" '+(settings.reduce?'checked':'')+'>演出を軽減する</label>'+
 '<div class="divider"></div><p class="muted">進行はこのブラウザーに自動保存されます。</p><div class="row">'+button('セーブを書き出す','export','','plain',!g)+button('セーブを読み込む','import','','plain')+(storageGet(game.LEGACY_BACKUP)?button('旧v1セーブを書き出す','exportLegacy',1):'')+(storageGet(game.VERSION2_BACKUP)?button('移行前のVer.2.0を書き出す','exportLegacy',2):'')+'</div>';
 popup('設定',body);
}
function newGame(){
 close();g=game.fresh();petId=null;ownFilter='';donors=['',''];fusionToy='';contestPet='';save();resume();
}
function changed(){save();render();}
function celebration(p,verb){
 const s=species[p.id];
 sound(s.rarity>=4?'rare':'magic',settings);
 popup(verb+'！ '+s.name,art('species-'+p.id,'portrait flash',true)+speciesMeta(s)+statline(game.values(p)),button('つづける','close','','primary'));
}
function finishExpedition(forced=false){
 close();
 const result=game.returnLab(g,forced);
 if(!result)return;
 save();route('lab');
 const title=result.ending?'エンディング　夢が帰る場所':result.newGoal?'環境修復完了':result.forced?'強制帰還':'探索の成果';
 const records=result.records.map(id=>regionalResearch[result.a.id].required.find(r=>r.id===id).name);
 const lines=[result.newGoal?'ティティ「'+result.a.line+'」':'',
  result.count?'調査 '+result.count+'地点 ／ 経験値 +'+result.xp+' ／ 親密度 +'+result.bond+' ／ 有効探索 '+Number(result.credit)+'回':'有効な成果がないため、経験値・親密度・有効探索回数の加算はありません。',
  result.canceledRepair?'未確定の修復は取り消し、予約した素材を返却しました。':'',
  result.ending?'世界に夢の光が戻りました。研究と収集はこれからも続けられます。':''];
 const detail=[Object.keys(result.rewards).length?'持ち帰り素材 '+gift(result.rewards):'',
  result.toys.length?'原型玩具 '+result.toys.map(t=>subject(toys[t.id].assetId,toys[t.id].name)).join('・'):'',
  result.observed?'野生観察 '+species[result.observed].name:'',
  records.length?'新規研究 '+records.join('・'):''];
 announce(title,lines.filter(Boolean).join('<br>')+(detail.some(Boolean)?'<br>'+detail.filter(Boolean).join('<br>'):''),result.newGoal?'goal':'tap',result.ending?'event-ending':'');
}
const actions={
 new(){if(g||invalidSave)popup('最初から遊ぶ','<p>現在のセーブデータを上書きします。</p>',button('キャンセル','close')+button('上書きしてはじめる','newConfirm','','primary'));else newGame();},
 newConfirm:newGame,
 continue(){if(g)resume();},
 ackMigration(){g.migrationNotice=null;close();save();},
 title(){route('title');},
 help(){popup('遊び方','<ol><li>眠った玩具を修復し、素材を研究台に置いて覚醒させます。</li><li>探索で地図の隣接する地点を選び、行動力を使って調査します。</li><li>見つけたものを研究所に持ち帰り、育成して別のルートを試しましょう。</li><li>環境を修復して帰還すると、次のエリアへ進めます。</li></ol>');},
 settings:settingsDialog,close,
 next(){if(game.advanceOpening(g)){save();if(g.stage==='choose')resume();else render();}},
 pick(id){const s=species[id];if(!starters.includes(id))return;popup(toys[s.toy].name,art('toy-'+s.toy,'portrait',true)+'<p>'+s.name+'の夢の核が眠っています。</p>',button('選び直す','close')+button('この玩具を選ぶ','pickConfirm',id,'primary'));},
 pickConfirm(id){game.choose(g,id);close();save();resume();},
 nav(id){if(!Object.hasOwn(sections,id))return;if(g.trip&&id!=='map'){toast('研究所の設備は帰還後に使えます。');return;}route(id);},
 repair(id){
  const t=g.toys.find(t=>t.uid===Number(id));
  if(!game.repair(g,Number(id)))return;
  selection=id;changed();
  announce('修復完了',toys[t.id].name+'が覚醒できる状態になりました。','magic','toy-'+t.id);
 },
 toAwake(id){route('awaken',id);},
 slotAdd(id){const r=species[choiceId];if(!r?.cost[id]||(slots[id]??0)>=Math.min(game.owns(g,id),r.cost[id]))return;slots[id]=(slots[id]??0)+1;render();},
 slotRemove(id){if((slots[id]??0)<=1)delete slots[id];else slots[id]--;render();},
 slotFill(id){const r=species[id];if(r?.cost&&game.has(g,r.cost)){slots={...r.cost};render();}},
 awaken(id){
  const tutorial=g.stage==='tutorial',newEntry=!g.catalog.species.includes(choiceId),p=game.awaken(g,Number(id),choiceId,slots);
  if(!p)return;
  save();route(tutorial?'lab':'awaken');celebration(p,newEntry?'覚醒・新種登録':'覚醒');
 },
 prepare(id){chosenToy='';prepareRegion(Number(id));},
 depart(id){if(game.depart(g,Number(id),chosenToy||null)){chosenToy='';close();save();render(false);}else toast('出発条件を確認してください。');},
 node(id){exploredSelection=id;render();resetScroll('.trip-detail');},
 move(id){const result=game.move(g,id);if(result==='forced'){finishExpedition(true);return;}if(result){exploredSelection=null;changed();resetScroll('.trip-detail');}},
 explore(id){
  const result=game.exploreAction(g,id);
  if(!result)return;
  if(result.forced){finishExpedition(true);return;}
  changed();
  if(result.toy){announce('眠った玩具を発見','ティティ「こんなところで待っていたんだね。」<br>'+toys[result.toy.id].name+'を見つけました。<br>'+toys[result.toy.id].discoveryText,'toy',isFinal('event-discovery')?'event-discovery':'toy-'+result.toy.id);}
  else if(result.goal){announce('環境修復を予約しました','通常帰還で修復と素材消費が確定します。','goal');}
  else if(result.rest){toast('行動力を６回復し、疲労がやわらぎました。');}
  else if(result.observed){const s=species[result.observed];announce('野生の'+s.name,s.ecology+'<br>'+gift(result.rewards),'gather',s.assetId);}
  else {sound('gather',settings);if(Object.keys(result.rewards).length)toast(gift(result.rewards),true);else toast('調査を終えました。');}
 },
 returnAsk(){popup('研究所へ帰還','<p>採取した素材と玩具を持ち帰ります。この探索を終了しますか？</p>',button('探索を続ける','close')+button('帰還する','returnConfirm','','primary'));},
 returnConfirm(){finishExpedition();},
 restLab(){game.restLab(g);changed();toast(phases[game.phase(g)]+'になりました。トイメルの疲労が回復しました。');},
 pet(id){petId=id;render();resetScroll('.pet-detail');},
 equip(id){if(game.equip(g,Number(id)))changed();},
 rename(id){const p=g.pets.find(p=>p.uid===Number(id));if(p)popup('名前をつける','<label>トイメルの名前<input maxlength="20" type="text" id="newName" value="'+escape(p.name)+'"></label>',button('キャンセル','close')+button('名前を保存','renameSave',id,'primary'));},
 renameSave(id){const p=g.pets.find(p=>p.uid===Number(id)),name=document.querySelector('#newName')?.value.trim().slice(0,20);if(!p||!name){toast('名前を入力してください。');return;}p.name=name;close();changed();},
 trainAsk(id){selectedFood=game.recommendedFood(g,pickedPet(),id)??'';showTraining(id);},
 train(arg){
  const [id,food]=arg.split(':');
  const p=pickedPet();
  if(game.train(g,p,id,food)){close();changed();toast(p.name+'を'+materials[food].name+'で育成しました。');}
  else{toast(game.trainingReason(g,p,id,food));showTraining(id);}
 },
 craft(id){if(game.craftItem(g,id)){changed();toast(materials[id].name+'を加工しました。');}},
 evolveAsk(id){const p=pickedPet(),e=evolution.find(e=>e.from===p.id&&e.to===id);if(e&&!game.evolveReason(g,p,e))popup('進化を確定','<div class="evolution-art">'+art(species[p.id].assetId,'portrait')+'<span aria-hidden="true">→</span>'+art(species[id].assetId,'portrait')+'</div><p>'+escape(p.name)+'の属性・探索能力 '+species[p.id].attr+'・'+species[p.id].skill+' → '+species[id].attr+'・'+species[id].skill+'</p>',button('キャンセル','close')+button('進化する','evolveConfirm',id,'primary'));},
 evolveConfirm(id){const p=pickedPet();if(game.evolve(g,p,id)){close();changed();celebration(p,'進化');}},
 fuse(id){const p=game.fuse(g,id,...donors.map(d=>g.pets.find(p=>String(p.uid)===d)),g.toys.find(t=>String(t.uid)===fusionToy));if(p){fusionToy='';changed();celebration(p,'夢融合');}},
 bookTab(id){bookTab=id;render();resetScroll('.book-scroll');},
 region(id){const i=Number(id);if(areas[i])regionDetails(i);},
 clearTarget(){if(game.setCollectionGoal(g,null))changed();},
 profile(id){if(Object.hasOwn(species,id))profileDetails(species[id]);},
 claim(id){const before=game.rank(g);if(game.claim(g,id)){changed();if(game.rank(g)>before)announce('研究ランク '+game.rank(g),'研究成果が認められました。探索・設備で新しい解放条件を確認できます。','goal');else if(id==='zone0')announce('保管棚が開きました','最初に選ばなかった二つの原型玩具が、修復できるようになりました。');else toast('研究報酬を受け取りました。');}},
 contest(id){
  const [index,advanced]=id.split(':').map(Number);
  const p=g.pets.find(p=>String(p.uid)===contestPet)??g.pets[0],r=game.enterContest(g,p,index,advanced===1);
  if(r){
   changed();
   announce(r.won?'入賞しました':'審査結果',game.contests[index].name+' ／ '+r.score+' 点（最高 '+r.best+' 点）'+(r.prize?'。初回合格報酬を獲得しました。':''),r.won?'goal':'tap');
  }
 },
 export(){if(g)downloadSave(JSON.stringify({backupVersion:3,state:g,settings},null,2),'yumeiro-toy-lab-save-v2.1.json');},
 exportLegacy(version){const old=storageGet(version==='2'?game.VERSION2_BACKUP:game.LEGACY_BACKUP);if(old)downloadSave(old,'yumeiro-toy-lab-legacy-'+version+'.json');},
 import(){imports.value='';imports.click();},
 importConfirm(){
  if(!pendingImport)return;
  g=pendingImport.state;
  if(pendingImport.settings){settings=pendingImport.settings;persistSettings();music(audioScreen,settings);}
  pendingImport=null;close();save();resume();toast('セーブを読み込みました。');
 }
};
function downloadSave(raw,name){
 const blob=new Blob([raw],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
let pendingImport=null;
function reloadIfChanged(){
 const raw=storageGet(game.SAVE);
 if(raw===lastSave)return false;
 lastSave=raw;pendingImport=null;invalidSave=false;
 try{g=raw?game.decode(raw):null;}catch{g=null;invalidSave=true;}
 close();
 if(g&&screen!=='title')resume();else route('title');
 toast('別のタブのセーブに切り替えました。');
 return true;
}
window.addEventListener('storage',event=>{if(event.key===game.SAVE||event.key===null)reloadIfChanged();});
dialog.addEventListener('close',()=>{if(!dialog.open)pendingImport=null;});

document.addEventListener('click',evt=>{
 const target=evt.target.closest('[data-act]');
 if(!target||target.disabled)return;
 if(target.dataset.act!=='close'&&reloadIfChanged())return;
 wake();
 if(!settingsParent){settingsParent=true;music(audioScreen,settings);}
 sound('tap',settings);
 actions[target.dataset.act]?.(target.dataset.arg);
});
document.addEventListener('change',evt=>{
 const {id,value}=evt.target;
 if(id==='target-species'){if(game.setCollectionGoal(g,value||null))changed();return;}
 if(id==='expedition-target'){chosenToy=value;return;}
 if(id==='training-food'){selectedFood=value;showTraining(evt.target.dataset.training);return;}
 if(id==='awake-toy'){selection=value;choiceId=null;slots={};}
 else if(id==='awake-recipe'){choiceId=value;slots={};}
 else if(id==='pet-filter')ownFilter=value;
 else if(id==='pet-sort')petSort=value;
 else if(id==='evolve-pet')petId=value;
 else if(id==='fusion-recipe')fusionId=value;
 else if(id==='donor-a')donors[0]=value;
 else if(id==='donor-b')donors[1]=value;
 else if(id==='fusion-toy')fusionToy=value;
 else if(id==='contest-pet')contestPet=value;
 else if(id==='reduce'||id==='mute'){
  settings[id]=evt.target.checked;
  if(id==='mute')music(audioScreen,settings);
  document.documentElement.dataset.reduce=String(settings.reduce);
  persistSettings();
  return;
 }else return;
 render();
});
dialog.addEventListener('input',evt=>{
 const {id,value}=evt.target;
 if(id!=='music'&&id!=='sfx')return;
 settings[id]=Number(value);
 evt.target.parentElement.querySelector('output').textContent=value+'%';
 if(id==='music')music(audioScreen,settings);
 persistSettings();
});
imports.addEventListener('change',async()=>{
 const file=imports.files[0];
 if(!file)return;
 try{
  if(file.size>2_000_000)throw new Error('ファイルが大きすぎます。');
  const decoded=readBackup(await file.text());
  reloadIfChanged();
  pendingImport=decoded;
  if(g||invalidSave)popup('読み込みを確定','<p>現在のセーブデータを読み込むファイルの内容で上書きします。</p>',button('キャンセル','close')+button('読み込む','importConfirm','','primary'));
  else actions.importConfirm();
 }catch{popup('読み込みできません','<p>対応するバージョンのセーブファイルを選び直してください。</p>');}
});
render();
if(invalidSave)toast('セーブを読み込めませんでした。設定からバックアップを読み込めます。');
