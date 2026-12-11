import {attributes,skills,stats,phases,materials,toys,species,starters,evolution,fusion,craft,areas,missions,materialSources,materialUses,toySources,wildRoster} from './data.mjs';
import {regionalResearch,skillStats,researchBalance} from './research.mjs';
import {assets,isFinal,resolveAssetId,uiComponentIds} from './assets.mjs';
import * as game from './game.mjs';
import {defaults,wake,music,sound} from './audio.mjs';
import {svgIcon,nodeIcon,trainingIcon,phaseIcon,filigreeCorners,titleBackdropSvg,labBackdropSvg,awakenBackdropSvg,bookBackdropSvg,openingBackdropSvg,areaBackdropSvg,magicCircleSvg} from './ui-ornaments.mjs';
import {SimulationManager} from './sim/simulation-manager.mjs';
import {simSettingsDefaults} from './sim/simulation-config.mjs';
import {ensureSimState} from './sim/simulation-save.mjs';
import {ensureStoryState,recordAreaRestorationHistory} from './story/story-save.mjs';
import {createMainStoryEngine} from './story/story-registry.mjs';
import {getCurrentStoryObjective} from './story/story-chapters.mjs';
import {renderStoryOverlay,renderStoryJournalScreen,renderLabLifeNotice,renderMapEcologyNotice,renderExpeditionEcologyBar} from './story/story-ui.mjs';
import {getAvailableLifeStories,getAmbientWorkshopNote,startLifeStoryCandidate} from './story/life-story-director.mjs';
import {buildMemoryAlbumView} from './story/memory-album.mjs';
import {
 ensureV33State,
 syncPostGameUnlock,
 isPostGameUnlocked,
 recordObservation,
 setSelectedResearchTask,
 confirmResearchTask,
 observePhenomenonRecord,
 scanObservablePhenomena,
 equipResearchTitle,
 evaluateAllResearchTasks,
 getEquippedTitleLabel
} from './story/v33-research-engine.mjs';
import {initDisplayController,getFullscreenButtonMarkup,syncFullscreenButtons,toggleFullscreen,isFullscreenSupported,isStandaloneWebApp,isIosDevice,isSmartphonePwa,shouldShowFullscreenButton} from './display.mjs';
import {initPwaController,getInstallGuideContent} from './pwa.mjs';

const app=document.querySelector('#app'), dialog=document.querySelector('#dialog'), status=document.querySelector('#toast'), imports=document.querySelector('#import');
const viewport=document.querySelector('#game-viewport'), rotate=document.querySelector('#rotate');
let storyLayer=document.querySelector('#story-layer');
let storyEngine=null;
if(!storyLayer&&viewport){
 storyLayer=document.createElement('div');
 storyLayer.id='story-layer';
 storyLayer.hidden=true;
 viewport.appendChild(storyLayer);
}
const displayCtrl=initDisplayController({
 viewport,
 app,
 rotate,
 getStoryLayer:()=>storyLayer,
 isStoryActive:()=>Boolean(storyEngine?.isActive()),
 onPortrait:()=>{if(dialog.open)dialog.close();}
});
if(typeof window!=='undefined')window.__yumeiroDisplay=displayCtrl;
const prefKey=game.SAVE+'-settings';
const storageGet=key=>{try{return localStorage.getItem(key);}catch{return null;}};
const safeSettings=value=>{
 const volume=key=>typeof value?.[key]==='number'&&Number.isFinite(value[key])?Math.min(100,Math.max(0,value[key])):defaults[key];
 const pickEnum=(key,allowed)=>allowed.includes(value?.[key])?value[key]:simSettingsDefaults[key];
 return {
  music:volume('music'),sfx:volume('sfx'),reduce:value?.reduce===true,mute:value?.mute===true,
  simEnabled:typeof value?.simEnabled==='boolean'?value.simEnabled:simSettingsDefaults.simEnabled,
  envIntensity:pickEnum('envIntensity',['low','normal','high']),
  particleDensity:pickEnum('particleDensity',['low','normal','high']),
  simAudio:typeof value?.simAudio==='boolean'?value.simAudio:simSettingsDefaults.simAudio,
  debugPanel:value?.debugPanel===true
 };
};
let settings={...defaults,...simSettingsDefaults};
try{settings=safeSettings(JSON.parse(storageGet(prefKey)));}catch{}
let g=null,lastSave=storageGet(game.SAVE),invalidSave=false;
try{if(lastSave){g=game.decode(lastSave);ensureSimState(g);ensureStoryState(g);ensureV33State(g);syncPostGameUnlock(g);}}catch{invalidSave=true;}
function readBackup(raw){
 const file=JSON.parse(raw);
 if(file&&Object.hasOwn(file,'backupVersion')){
  if(![1,2,3,4].includes(file.backupVersion))throw new Error('Unknown backup version');
  const st=game.decode(JSON.stringify(file.state));
  ensureSimState(st);
  ensureStoryState(st);
  ensureV33State(st);
  syncPostGameUnlock(st);
  return {state:st,settings:safeSettings(file.settings)};
 }
 const st=game.decode(raw);
 ensureSimState(st);
 ensureStoryState(st);
 ensureV33State(st);
 syncPostGameUnlock(st);
 return {state:st,settings:null};
}
function persistSettings(){
 try{localStorage.setItem(prefKey,JSON.stringify(settings));}catch{}
}
const sim=new SimulationManager({
 onPersist:()=>{if(g)save();},
 onPlaySound:(cue)=>{if(!settings.mute&&settings.sfx)sound(cue,settings);}
});
sim.configure(settings);
if(g)sim.bindGameState(g);
sim.eventBus.on('lab:residents_rotated',()=>{syncLabResidentNodes();});
if(typeof window!=='undefined')window.__yumeiroSim=sim;

let storyBacklogOpen=false, storyChapterId='', storyJournalTab='chapters', storyAlbumCategory='all', storyAlbumPetUid=null, cachedLifeCandidates=[], cachedMapEcoCandidates=[], cachedExpEcoCandidates=[];
let storyLifeCategory='all', storyLifePage=1, v33FieldId='L', v33TaskId=null, v33PhenomId=null, v33ArchiveSub='records', v33CachedObservable=[];
let storyTypeTimer=null, storyAutoTimer=null, storyShownLen=0, storyFullText='', storyPausedSimByOverlay=false, pendingReturnToast='';
function getAllActivePhenomena(){
 try{
  const labP=sim.getActivePhenomena?.('lab')||[];
  const regP=sim.getActivePhenomena?.('region')||[];
  return [...labP,...regP];
 }catch{return [];}
}
function recordV33GameplayObs(obs){
 if(!g)return null;
 const res=recordObservation(g,obs,{simStory:sim.story,simEnabled:settings.simEnabled});
 if(res?.notices?.length){
  setTimeout(()=>{if(!storyEngine?.isActive())toast(res.notices[0]);},220);
 }
 return res;
}
function clearStoryUiTimers(){
 if(storyTypeTimer){clearInterval(storyTypeTimer);storyTypeTimer=null;}
 if(storyAutoTimer){clearTimeout(storyAutoTimer);storyAutoTimer=null;}
}
function renderStoryLayer(vs){
 if(!storyLayer)return;
 const active=Boolean(vs&&vs.active);
 if(!active){
  clearStoryUiTimers();
  storyBacklogOpen=false;
  storyLayer.hidden=true;
  storyLayer.innerHTML='';
  if(storyPausedSimByOverlay){
   storyPausedSimByOverlay=false;
   if(!settings.debugPanel)sim.clock?.setPaused?.(false);
  }
  return;
 }
 if(!storyPausedSimByOverlay&&sim.clock&&!sim.clock.paused){
  storyPausedSimByOverlay=true;
  sim.clock.setPaused(true);
 }
 sim.setObservedLabPet?.(null);
 const portrait=displayCtrl.isPortrait();
 storyLayer.hidden=portrait;
 const text=vs.text||'';
 const instant=settings.reduce||vs.fastForward||vs.stepType==='memoryMontage'||vs.stepType==='choice'||text.length===0;
 clearStoryUiTimers();
 storyFullText=text;
 storyShownLen=instant?text.length:Math.min(text.length,2);
 const draw=()=>{
  storyLayer.innerHTML=renderStoryOverlay(vs,{
   failedArt,
   showBacklog:storyBacklogOpen,
   displayedText:storyShownLen>=storyFullText.length?storyFullText:storyFullText.slice(0,storyShownLen)
  });
 };
 draw();
 const scheduleAuto=()=>{
  if(storyAutoTimer){clearTimeout(storyAutoTimer);storyAutoTimer=null;}
  if(typeof document==='undefined'||!storyEngine.isActive()||vs.stepType==='choice'||storyBacklogOpen||document.hidden)return;
  if(vs.fastForward){
   storyAutoTimer=setTimeout(()=>{if(typeof document!=='undefined'&&storyEngine.isActive()&&!storyBacklogOpen)storyEngine.next();},130);
  }else if(vs.autoMode){
   const waitMs=Math.min(4200,Math.max(1300,storyFullText.length*48));
   storyAutoTimer=setTimeout(()=>{if(typeof document!=='undefined'&&storyEngine.isActive()&&!storyBacklogOpen)storyEngine.next();},waitMs);
  }
 };
 if(storyShownLen<storyFullText.length){
  storyTypeTimer=setInterval(()=>{
   if(typeof document==='undefined'){clearInterval(storyTypeTimer);storyTypeTimer=null;return;}
   storyShownLen=Math.min(storyFullText.length,storyShownLen+2);
   const txtEl=storyLayer.querySelector('.story-text');
   if(txtEl)txtEl.innerHTML=escape(storyFullText.slice(0,storyShownLen)).replace(/\n/g,'<br>');
   if(storyShownLen>=storyFullText.length){
    clearInterval(storyTypeTimer);storyTypeTimer=null;
    scheduleAuto();
   }
  },24);
 }else{
  scheduleAuto();
 }
}
storyEngine=createMainStoryEngine({
 onStateChange:(vs)=>{renderStoryLayer(vs);},
 onPersist:()=>{if(g&&!storyEngine.isReplay())save();},
 onBgm:(track)=>{if(track&&track!==audioScreen){audioScreen=track;music(track,settings);}},
 onSe:(cue)=>{if(cue&&!settings.mute&&settings.sfx)sound(cue,settings);},
 onComplete:({event,mode,chainedTo})=>{
  if(chainedTo)return;
  if(mode==='live'&&event?.id==='ch0_03_three_sleeping_toys'&&g?.stage==='opening'){
   while(g.stage==='opening')game.advanceOpening(g);
   save();
   resume();
   return;
  }
  if(mode==='live'&&pendingReturnToast){
   const msg=pendingReturnToast;
   pendingReturnToast='';
   toast(msg);
  }
  if(g)render();
 }
});
if(g)storyEngine.bindContext({g,simStory:sim.story,simEnabled:settings.simEnabled});
if(typeof window!=='undefined')window.__yumeiroStory=storyEngine;
let screen='title', choiceId=null, slots={}, petId=null, selection='', bookTab='species', bookSelected='', ownFilter='', petSort='recent', fusionId='fusea', donors=['',''], fusionToy='', exploredSelection=null, contestPet='', settingsParent=false;
let simPausedByBg=false;
let pwaState={supported:false,online:true,installed:isStandaloneWebApp(),installMode:isStandaloneWebApp()?'installed':'unsupported',updateAvailable:false,updateDismissed:false,checkingUpdate:false,applyingUpdate:false,version:'',remoteVersion:'',artCached:0,artTotal:0,offlineReady:false};
const PWA_INSTALL_ICO='<svg class="pwa-btn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><polyline points="7 10 12 15 17 10"/><path d="M5 19h14"/></svg>';
let pwaStatusLayer=document.querySelector('#pwa-status-layer');
if(!pwaStatusLayer&&viewport){
 pwaStatusLayer=document.createElement('div');
 pwaStatusLayer.id='pwa-status-layer';
 pwaStatusLayer.className='pwa-status-layer';
 viewport.appendChild(pwaStatusLayer);
}
function getTitleInstallButtonMarkup(){
 if(pwaState.installed||pwaState.installMode==='installed')return '';
 return '<button type="button" class="btn pwa-install-btn" data-pwa-act="install">'+PWA_INSTALL_ICO+'<span>アプリとしてインストール</span></button>';
}
function renderPwaOverlay(){
 if(!pwaStatusLayer)return;
 const parts=[];
 if(!pwaState.online){
  parts.push('<div class="pwa-offline-pill" role="status" aria-live="polite"><span class="pwa-offline-dot" aria-hidden="true"></span><span>オフラインモード</span></div>');
 }
 if(pwaState.updateAvailable&&!pwaState.updateDismissed){
  const safeNow=screen==='title'&&!storyEngine?.isActive();
  parts.push(
   '<div class="pwa-update-bar" role="status" aria-live="polite">'+
    '<span class="pwa-update-text">'+(pwaState.applyingUpdate?'新しいバージョンを反映しています…':(safeNow?'新しいバージョンが利用可能です':'新しいバージョンがあります（タイトル画面で更新できます）'))+'</span>'+
    '<div class="pwa-update-actions">'+
     (safeNow
      ?'<button type="button" class="btn pwa-update-btn" data-pwa-act="applyUpdate"'+(pwaState.applyingUpdate?' disabled':'')+'>今すぐ更新</button>'
      :'<button type="button" class="btn pwa-update-btn" data-pwa-act="titleAndUpdate"'+(pwaState.applyingUpdate?' disabled':'')+'>タイトルで更新</button>')+
     '<button type="button" class="btn pwa-update-close" data-pwa-act="dismissUpdate" aria-label="閉じる" title="あとで">×</button>'+
    '</div>'+
   '</div>'
  );
 }
 pwaStatusLayer.innerHTML=parts.join('');
 const titleControls=app?.querySelector('.title-top-controls');
 if(titleControls){
  const existingBtn=titleControls.querySelector('.pwa-install-btn');
  const shouldShow=!(pwaState.installed||pwaState.installMode==='installed');
  if(!shouldShow&&existingBtn){
   existingBtn.remove();
  }else if(shouldShow&&!existingBtn){
   titleControls.insertAdjacentHTML('beforeend',getTitleInstallButtonMarkup());
  }
 }
}
const pwaCtrl=initPwaController({
 onStateChange:(next)=>{
  pwaState=next;
  renderPwaOverlay();
 },
 onNotice:(msg)=>{if(msg)toast(msg);},
 onBeforeReload:()=>{
  if(g){try{sim.flushSave();}catch{} save();}
  persistSettings();
 },
 isSafeToAutoApply:()=>screen==='title'&&!dialog.open&&!storyEngine?.isActive()
});
if(typeof window!=='undefined')window.__yumeiroPwa=pwaCtrl;
function handlePageBackground(){
 if(storyAutoTimer){clearTimeout(storyAutoTimer);storyAutoTimer=null;}
 if(g){try{sim.flushSave();}catch{} save();}
 persistSettings();
 if(sim.clock&&!sim.clock.paused&&!storyPausedSimByOverlay&&!settings.debugPanel){
  simPausedByBg=true;
  sim.clock.setPaused(true);
 }
}
function handlePageForeground(){
 if(simPausedByBg){
  simPausedByBg=false;
  if(sim.clock&&!storyPausedSimByOverlay&&!settings.debugPanel){
   sim.clock.setPaused(false);
  }
 }
 displayCtrl.scheduleFit();
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)handlePageBackground();
 else handlePageForeground();
});
if(typeof window!=='undefined'){
 window.addEventListener('pagehide',handlePageBackground,{passive:true});
 window.addEventListener('pageshow',handlePageForeground,{passive:true});
}
let audioScreen='', timer, chosenToy='', selectedFood='', awakenAnim=null, awakenAnimTimer=null, labInteraction=null;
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
function art(id,cls='',label=false,{lazy=false,hidden=false,decorative=false,fallbackHtml=''}={}){
 const resolved=resolveAssetId(id);
 const a=assets[resolved]??assets[id];
 const name=hidden?'未発見のトイメル':a.alt;
 const final=isFinal(resolved)&&!failedArt.has(resolved);
 const image=final?'<img src="'+a.path+'" alt="" decoding="async"'+(lazy?' loading="lazy"':'')+'>':'';
 const access=decorative?' aria-hidden="true"':' role="img" aria-label="'+escape(name)+(final?'':' 仮素材')+'"';
 const fallback=fallbackHtml?fallbackHtml:'<span class="symbol" aria-hidden="true">'+(hidden?'?':a.fallback)+'</span>';
 return '<span class="art '+cls+(hidden?' silhouette':'')+(fallbackHtml?' has-scene-fallback':'')+'" data-asset="'+resolved+'" data-art-name="'+escape(name)+'"'+access+'>'+
  fallback+image+
  (label&&!fallbackHtml?'<span class="asset-label" aria-hidden="true">仮素材</span>':'')+'</span>';
}
const optionalArt=(id,cls='')=>isFinal(id)&&!failedArt.has(id)?art(id,'optional-art '+cls,false,{decorative:true}):'';
const facilityIcon=(id,cls='ico',fallbackSvgId=id)=>{
 const artId='ui-icon-'+id;
 return isFinal(artId)&&!failedArt.has(artId)?art(artId,'sprite facility-icon-art',false,{decorative:true}):svgIcon(fallbackSvgId,cls);
};
function applyUiComponentSkins(){
 const root=document.documentElement;
 for(const id of uiComponentIds){
  if(isFinal(id)&&!failedArt.has(id)){
   root.classList.add('has-'+id);
   root.style.setProperty('--img-'+id,'url("./art/final/'+id+'.webp")');
  }
 }
}
applyUiComponentSkins();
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
const assetIcon=(id)=>isFinal(resolveAssetId(id))?art(id,'inline-art',false,{decorative:true}):'';
const materialIcon=id=>assetIcon(materials[id].assetId);
const subject=(asset,name)=>'<span class="subject">'+assetIcon(asset)+name+'</span>';
const cost=(goods,owned=true)=>'<div class="cost">'+Object.entries(goods).map(([id,n])=>'<span class="cost-item '+(owned&&game.owns(g,id)<n?'lack':'')+'">'+materialIcon(id)+materials[id].name+' ×'+n+(owned?' / '+game.owns(g,id):'')+'</span>').join('')+'</div>';
const giftText=goods=>Object.entries(goods).map(([id,n])=>materials[id].name+' ×'+n).join('、');
const gift=goods=>Object.entries(goods).map(([id,n])=>subject(materials[id].assetId,materials[id].name+' ×'+n)).join('、');
const meter=(value,max)=>'<div class="meter" aria-hidden="true"><i style="width:'+Math.min(100,value/max*100)+'%"></i></div>';
const statline=v=>'<div class="statline">'+stats.map((name,i)=>'<span>'+name+'<b>'+v[i]+'</b></span>').join('')+'</div>';
const speciesMeta=s=>'<div class="meta-line">'+star(s.rarity)+'<span>'+s.attr+'属性</span><span aria-hidden="true">·</span><span>'+s.skill+'</span></div>';
const select=(id,opts,current,label)=>'<select class="field" id="'+id+'" aria-label="'+label+'">'+opts.map(([key,name])=>'<option value="'+escape(key)+'" '+(String(key)===String(current)?'selected':'')+'>'+escape(name)+'</option>').join('')+'</select>';
const nav=[
 ['lab','⌂','研究所'],['map','✦','探索'],['pets','♥','トイメル'],['repair','⚙','玩具修復'],['awaken','✧','覚醒'],['craft','❖','素材加工'],
 ['evolve','✺','進化',2],['fusion','◈','夢融合',4],['book','▤','研究図鑑'],['story','☾','物語・日誌'],['quest','✎','研究課題'],['contest','♕','コンテスト',3],['bag','▧','持ち物']
];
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
 dialog.innerHTML='<div class="dialog-inner '+extra+'">'+filigreeCorners()+'<h2 id="dialog-title">'+title+'</h2><div class="dialog-content">'+body+'</div><div class="dialog-actions">'+actions+'</div></div>';
 if(!dialog.open)dialog.showModal();
}
function announce(title,text,type='magic',asset=''){
 sound(type,settings);
 const artHtml=asset?art(asset,(asset.startsWith('event-')?'dialog-event-art':'portrait sprite-stage')+' flash',false):'';
 popup(title,artHtml+'<p>'+text+'</p>',button('閉じる','close','','primary'));
}
function resetScroll(selector){
 const pane=app.querySelector(selector);
 if(pane)pane.scrollTop=0;
}
function route(next,selected=''){
 if(next!=='lab')sim.setObservedLabPet?.(null);
 screen=next;choiceId=null;slots={};selection=selected;exploredSelection=null;
 storyEngine?.setCurrentScreen?.(next);
 render(false);
}
function resume(){
 ensureStoryState(g);
 storyEngine.bindContext({g,simStory:sim.story,simEnabled:settings.simEnabled});
 const nextScreen=g.stage==='lab'?(g.trip?'map':'lab'):g.stage;
 route(nextScreen);
 if(g.migrationNotice)popup('セーブデータを更新しました','<p>'+escape(g.migrationNotice)+'</p>',button('確認','ackMigration','','primary'));
 const resumed=storyEngine.resumeSavedSession();
 if(!resumed&&nextScreen==='opening'){
  storyEngine.evaluateTriggers({screen:'opening',trigger:'opening'});
 }
}

/* ==========================================================================
   1. TITLE SCREEN
   ========================================================================== */
function title(){
 const saveHint=g?'研究ランク '+game.rank(g)+' ／ '+game.day(g)+'日目・'+phases[game.phase(g)]+' ／ トイメル '+g.pets.length+'体':'';
 return '<main class="title stage-root">'+
  '<div class="stage-layer layer-bg">'+art('scene-title','title-picture',false,{decorative:true,fallbackHtml:titleBackdropSvg()})+'</div>'+
  '<div class="stage-layer layer-env" aria-hidden="true"><span class="sparkle s1"></span><span class="sparkle s2"></span><span class="sparkle s3"></span><span class="sparkle s4"></span><span class="sparkle s5"></span></div>'+
  '<div class="stage-layer layer-actor title-cast" aria-hidden="true">'+
   '<div class="cast-figure cast-pap" data-ground-y="1">'+art('species-pap','sprite',false,{decorative:true})+'</div>'+
   '<div class="cast-figure cast-por" data-ground-y="1">'+art('species-por','sprite',false,{decorative:true})+'</div>'+
   '<div class="cast-figure cast-mel" data-ground-y="1">'+art('species-mel','sprite',false,{decorative:true})+'</div>'+
  '</div>'+
  '<div class="stage-layer layer-hud title-hud">'+
   '<div class="title-top-controls">'+
    getFullscreenButtonMarkup('title')+
    '<div class="fs-recommend-note" aria-live="polite">✦ 全画面モードでのプレイを推奨</div>'+
    getTitleInstallButtonMarkup()+
   '</div>'+
   '<div class="title-frame">'+filigreeCorners()+
    '<div class="title-crest" aria-hidden="true">'+svgIcon('key','ico ico-crest')+'</div>'+
    '<div class="title-eyebrow">YUMEIRO TOY LAB</div>'+
    (isFinal('ui-title-logo')?'<h1 class="sr-only">ゆめいろトイラボ</h1><div class="title-logo-slot">'+art('ui-title-logo','sprite title-logo-art',false,{decorative:false})+'</div>':'<h1>ゆめいろ<br>トイラボ</h1>')+
    '<p class="title-tagline">眠ったおもちゃに、もう一度夢を。</p>'+
    '<div class="title-buttons">'+
     '<button type="button" class="btn jewel-cta jewel-gold" data-act="new" data-arg="">'+svgIcon('sparkles','ico')+'<span>はじめから</span></button>'+
     '<button type="button" class="btn jewel-cta jewel-violet" data-act="continue" data-arg="" '+(!g?'disabled':'')+'>'+svgIcon('key','ico')+'<span>つづきから</span></button>'+
     (saveHint?'<div class="title-save-meta">'+saveHint+'</div>':'')+
     '<div class="title-sub-actions">'+
      '<button type="button" class="btn brass-btn" data-act="help" data-arg="">'+svgIcon('book','ico')+'<span>遊び方</span></button>'+
      '<button type="button" class="btn brass-btn" data-act="settings" data-arg="">'+svgIcon('settings','ico')+'<span>設定</span></button>'+
     '</div>'+
    '</div>'+
   '</div>'+
  '</div>'+
 '</main>';
}

/* ==========================================================================
   2. PROLOGUE / VISUAL NOVEL STAGE
   ========================================================================== */
function opening(){
 const [line,desc]=lines[g.line];
 const dots=lines.map((_,i)=>'<span class="vn-dot'+(i===g.line?' is-active':i<g.line?' is-done':'')+'" aria-hidden="true"></span>').join('');
 return '<main class="vn-stage stage-root">'+
  '<div class="stage-layer layer-bg">'+art('event-opening','vn-still',false,{decorative:false,fallbackHtml:openingBackdropSvg(g.line)})+'</div>'+
  '<div class="stage-layer layer-env" aria-hidden="true"><span class="sparkle s1"></span><span class="sparkle s3"></span><span class="sparkle s5"></span></div>'+
  '<div class="stage-layer layer-hud vn-hud">'+
   '<header class="vn-topbar">'+
    '<div class="ritual-title-banner"><span class="ritual-kicker">Prologue</span><h2>ひみつの研究所</h2></div>'+
    '<div class="row topbar-right-actions">'+getFullscreenButtonMarkup('bar')+'<button type="button" class="btn brass-btn vn-title-btn" data-act="title" data-arg="">'+svgIcon('title','ico')+'<span>タイトルへ</span></button></div>'+
   '</header>'+
   '<section class="vn-dialogue ornate-panel">'+filigreeCorners()+
    '<div class="vn-portrait">'+art(g.line===2?'titi-smile':'titi-icon','ws-portrait-art',false,{decorative:true,fallbackHtml:'<span class="ws-portrait-crest">'+svgIcon('key','ico')+'</span>'})+'</div>'+
    '<div class="vn-text">'+
     '<div class="vn-speaker-ribbon">ティティ・メルレット</div>'+
     '<p class="vn-line">'+line+'</p>'+
     '<p class="vn-narration">'+desc+'</p>'+
    '</div>'+
    '<div class="vn-controls">'+
     '<div class="vn-progress" aria-label="ページ '+(g.line+1)+' / '+lines.length+'">'+dots+'<span>'+(g.line+1)+' / '+lines.length+'</span></div>'+
     '<button type="button" class="btn jewel-cta jewel-gold vn-next-btn" data-act="next" data-arg=""><span>'+(g.line===2?'玩具を選ぶ':'次へ')+'</span></button>'+
    '</div>'+
   '</section>'+
  '</div>'+
 '</main>';
}

/* ==========================================================================
   3. STARTER TOYMEL SELECTION (3 Tall Luminous Showcase Alcoves)
   ========================================================================== */
function starterScreen(){
 const details={
  por:'暗い場所を照らす。魔力と知性が得意。',
  pap:'低い崖を越え、長い移動も助ける。体力と魅力が得意。',
  mel:'歌で野生のトイメルを安心させる。魅力と魔力が得意。'
 };
 return '<main class="starter-stage stage-root">'+
  '<div class="stage-layer layer-bg">'+art('scene-lab','workshop-bg',false,{decorative:true,fallbackHtml:labBackdropSvg(0)})+'</div>'+
  '<div class="stage-layer layer-env starter-scrim" aria-hidden="true"></div>'+
  '<div class="stage-layer layer-hud starter-hud">'+
   '<header class="starter-topbar">'+
    '<div class="ritual-title-banner"><span class="ritual-kicker">First Partner</span><h2>最初の眠った玩具を選ぶ</h2></div>'+
    '<div class="row topbar-right-actions">'+getFullscreenButtonMarkup('bar')+'<button type="button" class="btn brass-btn" data-act="title" data-arg="">'+svgIcon('title','ico')+'<span>タイトル</span></button></div>'+
   '</header>'+
   '<p class="starter-subtitle">研究台に置く玩具を一つ選んでください。選ばなかった2つも森の修復後に仲間にできます。</p>'+
   '<div class="starter-alcoves">'+
    starters.map(id=>{
     const s=species[id],t=toys[s.toy];
     return '<article class="starter-card ornate-panel">'+filigreeCorners()+
      '<div class="starter-showcase">'+
       '<span class="starter-halo" aria-hidden="true"></span>'+
       art('species-'+id,'sprite starter-sprite',false,{decorative:false})+
       '<span class="starter-origin-chip">'+art('toy-'+t.id,'sprite starter-toy-mini',false,{decorative:true})+'<span>'+t.name+'</span></span>'+
      '</div>'+
      '<div class="starter-info">'+
       '<h3>'+s.name+'</h3>'+
       speciesMeta(s)+
       '<p class="starter-desc">'+details[id]+'</p>'+
       statline(s.base)+
       button('この玩具を調べる','pick',id,'jewel-cta jewel-gold starter-pick-btn')+
      '</div>'+
     '</article>';
    }).join('')+
   '</div>'+
  '</div>'+
 '</main>';
}

/* ==========================================================================
   SHARED SUB-SCREEN WORKSHOP SHELL
   ========================================================================== */
function shell(content,sceneId=''){
 const unclaimed=missions.filter(m=>!g.claimed.includes(m.id)&&game.missionProgress(g,m)>=m.n).length;
 const side=nav.map(([id,_ch,label,lock])=>'<button class="tab '+(id===screen?'active':'')+'" data-act="nav" data-arg="'+id+'" '+(id===screen?'aria-current="page"':'')+'>' +'<span class="nav-ico" aria-hidden="true">'+(id==='story'?facilityIcon('story','ico','book'):svgIcon(id,'ico'))+'</span><span>'+label+'</span>'+(id==='quest'&&unclaimed?'<small class="nav-badge" aria-label="受け取れる報酬">'+unclaimed+'</small>':'')+(lock>game.rank(g)?'<small class="nav-lock">R'+lock+'</small>':'')+'</button>');
 const bgHook=sceneId?optionalArt(sceneId,'shell-scene-bg'):'';
 return '<div class="shell">'+
  '<header class="bar">'+
   '<button type="button" class="brand" data-act="nav" data-arg="lab"><span class="brand-crest" aria-hidden="true">'+svgIcon('lab','ico')+'</span><span><strong>ゆめいろトイラボ</strong><small>YUMEIRO TOY LAB</small></span></button>'+
   '<div class="bar-hud"><span class="hud-chip">'+svgIcon('star','ico')+'研究ランク <b>'+game.rank(g)+'</b></span><span class="hud-chip">'+phaseIcon(game.phase(g))+game.day(g)+'日目・'+phases[game.phase(g)]+'</span><span class="hud-chip">'+svgIcon('gem','ico')+'研究 <b>'+g.rp+'</b> pt</span></div>'+
   '<div class="row bar-actions">'+getFullscreenButtonMarkup('bar')+'<button type="button" class="icon-circle-btn" data-act="settings" data-arg="" title="設定" aria-label="設定">'+svgIcon('settings','ico')+'</button><button type="button" class="icon-circle-btn" data-act="title" data-arg="" title="タイトルへ" aria-label="タイトルへ">'+svgIcon('title','ico')+'</button></div>'+
  '</header>'+
  '<div class="shell-body">'+
   '<aside class="side"><small>研究所の設備</small><nav aria-label="研究所の設備">'+side.slice(0,8).join('')+'<hr>'+side.slice(8).join('')+'</nav></aside>'+
   '<main class="view view--'+(screen==='map'&&g.trip?'trip':screen)+'">'+bgHook+content+'</main>'+
  '</div>'+
 '</div>';
}

function labLeaderHtml(leader,petTapAct){
 return '<button type="button" class="workshop-actor actor-leader belljar-display'+(isFinal('fg-lab-belljar')?' has-belljar-img':'')+'" data-act="'+petTapAct+'" data-arg="'+leader.uid+'" data-sim-uid="'+leader.uid+'" data-actor="party-0" data-ground-y="1" style="--actor-x:52%;--actor-y:52%;--actor-z:3" title="'+escape(leader.name)+(settings.simEnabled?'に呼びかける':'の詳細を見る')+'">'+
  '<span class="belljar-halo" aria-hidden="true"></span>'+
  (isFinal('fg-lab-belljar')?optionalArt('fg-lab-belljar','belljar-img-back'):'')+
  art(species[leader.id].assetId,'sprite leader-sprite sim-anim-sprite',false,{decorative:true})+
  (isFinal('fg-lab-belljar')?optionalArt('fg-lab-belljar','belljar-img-overlay'):'<span class="belljar-glass" aria-hidden="true"></span><span class="belljar-base" aria-hidden="true"></span>')+
  (settings.simEnabled?'<span class="sim-emotion-badge" aria-hidden="true">✦</span>':'')+
  '<span class="actor-nameplate">'+escape(leader.name)+' <small>Lv.'+game.level(leader)+'</small></span>'+
 '</button>';
}
function labCompanionHtml(p,idx,petTapAct){
 const fallbackPos=['--actor-x:68%;--actor-y:69%;--actor-z:14','--actor-x:36%;--actor-y:71%;--actor-z:15','--actor-x:60%;--actor-y:74%;--actor-z:16','--actor-x:28%;--actor-y:72%;--actor-z:15'][idx]||'--actor-x:50%;--actor-y:72%;--actor-z:14';
 return '<button type="button" class="workshop-actor actor-companion sim-roamer" data-act="'+petTapAct+'" data-arg="'+p.uid+'" data-sim-uid="'+p.uid+'" data-actor="party-'+(idx+1)+'" data-ground-y="1" style="'+fallbackPos+'" title="'+escape(p.name)+(settings.simEnabled?'に呼びかける':'の詳細を見る')+'">'+
  art(species[p.id].assetId,'sprite companion-sprite sim-anim-sprite',false,{decorative:true})+
  '<span class="actor-shadow" aria-hidden="true"></span>'+
  (settings.simEnabled?'<span class="sim-emotion-badge" aria-hidden="true">✦</span>':'')+
  '<span class="actor-nameplate">'+escape(p.name)+'</span>'+
 '</button>';
}
function syncLabResidentNodes(){
 if(!g||screen!=='lab'||awakenAnim||!settings.simEnabled)return;
 const actorLayer=app.querySelector('.workshop-actors');
 if(!actorLayer)return;
 let liveAgents=[];
 try{liveAgents=sim.getLabResidents?.()||[];}catch{return;}
 const activePets=liveAgents.map(a=>g.pets.find(p=>p.uid===a.uid)).filter(Boolean);
 if(!activePets.length)return;
 const activeUidSet=new Set(activePets.map(p=>p.uid));
 const petTapAct=settings.simEnabled?'greetLabPet':'inspectPet';

 const existingByUid=new Map();
 const existingNodes=[...actorLayer.querySelectorAll('[data-sim-uid]')];
 for(const node of existingNodes){
  const uid=Number(node.getAttribute?.('data-sim-uid')??node.dataset?.simUid);
  if(!activeUidSet.has(uid)||existingByUid.has(uid)){
   node.remove();
  }else{
   existingByUid.set(uid,node);
  }
 }

 const createNodeFromHtml=html=>{
  const wrap=document.createElement('div');
  wrap.innerHTML=html;
  return wrap.firstElementChild;
 };
 activePets.forEach((p,idx)=>{
  const isLeader=p.uid===g.party?.[0]||idx===0;
  const existing=existingByUid.get(p.uid);
  if(existing){
   const wasLeader=existing.classList?.contains('actor-leader');
   if(Boolean(wasLeader)===isLeader){
    existing.dataset.actor='party-'+idx;
    existing.dataset.act=petTapAct;
    existing.dataset.arg=String(p.uid);
    return;
   }
   existing.remove();
  }
  const html=isLeader?labLeaderHtml(p,petTapAct):labCompanionHtml(p,idx-1,petTapAct);
  const node=createNodeFromHtml(html);
  if(node)actorLayer.appendChild(node);
 });

 if(labInteraction&&!activeUidSet.has(labInteraction.uid)){
  labInteraction=null;
  sim.setObservedLabPet?.(null);
  const card=app.querySelector('.ws-note-card');
  if(card){
   const w=card.querySelector('.ws-whisper');
   const defaultLine=g.done.includes(5)?'戻ってきた夢を、図鑑にもっと集めよう。':g.done.length?'次の場所にも、眠っている玩具が待ってるよ。':'最初はこんぺいとうの森へ。今日はどんな夢に会えるかな？';
   if(w)w.innerHTML='<b>ティティ</b>「'+defaultLine+'」';
   card.querySelector('.ws-sim-actions')?.remove();
  }
 }

 const rotBtn=app.querySelector('.ws-rotate-btn');
 if(rotBtn){
  const benchCount=Math.max(0,g.pets.length-activePets.length);
  rotBtn.textContent='工房の仲間を交代（控え'+benchCount+'体）';
 }

 try{sim.syncLabDOMNow?.(settings.reduce);}catch(err){console.error('[sim.syncLabDOMNow]',err);}
}

/* ==========================================================================
   4. LIVING MAGICAL WORKSHOP HOME (lab)
   ========================================================================== */
function lab(){
 const currentRank=game.rank(g), currentPhase=game.phase(g);
 const nextRankRp=currentRank>=6?180:currentRank*30;
 const rankPct=currentRank>=6?100:Math.min(100,Math.round(((g.rp%30)/30)*100));
 const upcoming=missions.find(m=>!g.claimed.includes(m.id)&&game.missionProgress(g,m)>=m.n)??missions.find(m=>!g.claimed.includes(m.id));
 const unclaimed=missions.filter(m=>!g.claimed.includes(m.id)&&game.missionProgress(g,m)>=m.n).length;
 const unfixedCount=g.toys.filter(t=>!t.fixed).length;
 const fixedCount=g.toys.filter(t=>t.fixed).length;
 const partyPets=g.party.map(uid=>g.pets.find(p=>p.uid===uid)).filter(Boolean);
 const leader=partyPets[0];
 let residents=partyPets.slice(1);
 if(settings.simEnabled){
  try{
   residents=(sim.getLabResidents?.()||[]).slice(1).map(a=>g.pets.find(p=>p.uid===a.uid)).filter(Boolean);
  }catch{residents=partyPets.slice(1);}
 }
 const workshopLine=labInteraction?.line||(g.done.includes(5)?'戻ってきた夢を、図鑑にもっと集めよう。':g.done.length?'次の場所にも、眠っている玩具が待ってるよ。':'最初はこんぺいとうの森へ。今日はどんな夢に会えるかな？');
 const petTapAct=settings.simEnabled?'greetLabPet':'inspectPet';
 const dockItems=[
  {id:'map',label:'探索',primary:true,badge:''},
  {id:'pets',label:'トイメル',badge:g.party.length+'/3'},
  {id:'repair',label:'玩具修復',badge:unfixedCount?String(unfixedCount):''},
  {id:'awaken',label:'覚醒',glow:fixedCount>0,badge:fixedCount?String(fixedCount):''},
  {id:'craft',label:'素材加工',badge:''},
  {id:'evolve',label:'進化',lock:2},
  {id:'fusion',label:'夢融合',lock:4},
  {id:'book',label:'研究図鑑',badge:g.catalog.species.length+'/32'}
 ];
 const v33Open=isPostGameUnlocked(g);
 const v33ClaimCount=v33Open?evaluateAllResearchTasks(g,{simStory:sim.story,simEnabled:settings.simEnabled}).filter(t=>t.status==='claimable').length:0;
 const v33ObsPhenCount=scanObservablePhenomena(g,{simStory:sim.story,simEnabled:settings.simEnabled,activePhenomena:getAllActivePhenomena()}).filter(o=>!o.alreadyObserved).length;
 const storyRailBadge=(v33ClaimCount+v33ObsPhenCount)>0?String(v33ClaimCount+v33ObsPhenCount):'';
 const railItems=[
  {act:'nav',arg:'story',ico:'story',fallbackIco:'book',label:'物語・日誌',badge:storyRailBadge,highlight:v33ClaimCount>0},
  {act:'nav',arg:'quest',ico:'quest',label:'研究課題',badge:unclaimed?String(unclaimed):'',highlight:unclaimed>0},
  {act:'nav',arg:'contest',ico:'contest',label:'コンテスト',lock:3},
  {act:'nav',arg:'bag',ico:'bag',label:'持ち物'},
  {act:'restLab',arg:'',ico:'rest',label:'休息する'}
 ];
 const storyObj=getCurrentStoryObjective(g);
 cachedLifeCandidates=getAvailableLifeStories(storyEngine,{screen:'lab',maxTotal:8});
 const ambientNote=getAmbientWorkshopNote(storyEngine);
 const labLifeHtml=renderLabLifeNotice(cachedLifeCandidates,ambientNote);
 const equippedTitle=getEquippedTitleLabel(g);
 const useNightLabArt=currentPhase===2&&isFinal('scene-lab-night')&&!failedArt.has('scene-lab-night');
 const labBgId=useNightLabArt?'scene-lab-night':'scene-lab';
 return '<main class="workshop-stage stage-root'+(useNightLabArt?' is-night-art':'')+'" data-phase="'+currentPhase+'">'+
  '<div class="stage-layer layer-bg">'+art(labBgId,'workshop-bg',false,{decorative:true,fallbackHtml:labBackdropSvg(currentPhase)})+'</div>'+
  '<div class="stage-layer layer-env workshop-env" aria-hidden="true">'+(settings.simEnabled?'<canvas class="sim-fx-canvas" width="960" height="540"></canvas>':'')+'<span class="sparkle s1"></span><span class="sparkle s2"></span><span class="sparkle s3"></span><span class="sparkle s4"></span></div>'+
  '<div class="stage-layer layer-actor workshop-actors" data-walkable-area="workbench">'+
   '<div class="workshop-actor actor-titi" data-actor="titi" data-ground-y="1" style="--actor-x:22.5%;--actor-y:69%;--actor-z:2">'+
    art(unclaimed>0?'titi-smile':'titi','sprite titi-figure',false,{decorative:true,fallbackHtml:'<span class="titi-emblem" aria-hidden="true">'+svgIcon('key','ico')+'<span>Titi</span></span>'})+
   '</div>'+
   (leader?labLeaderHtml(leader,petTapAct):'')+
   residents.map((p,idx)=>labCompanionHtml(p,idx,petTapAct)).join('')+
  '</div>'+
  '<div class="stage-layer layer-fg" aria-hidden="true">'+optionalArt('fg-lab-lantern','fg-lantern-layer')+'</div>'+
  '<div class="stage-layer layer-hud workshop-hud">'+
   '<header class="ws-topbar">'+
    '<div class="ws-profile"'+(equippedTitle?' title="称号：'+escape(equippedTitle)+'"':'')+'>'+
     '<div class="ws-portrait">'+art('titi-icon','ws-portrait-art',false,{decorative:true,fallbackHtml:'<span class="ws-portrait-crest">'+svgIcon('sparkles','ico')+'</span>'})+'</div>'+
     '<div class="ws-rank-box">'+
      '<div class="ws-rank-row"><strong>研究ランク '+currentRank+'</strong><span>'+g.rp+' / '+nextRankRp+' pt</span></div>'+
      '<div class="ws-rank-bar" aria-hidden="true"><i style="width:'+rankPct+'%"></i></div>'+
     '</div>'+
    '</div>'+
    '<div class="ws-capsules">'+
     '<div class="hud-capsule"><span class="hud-gem">'+phaseIcon(currentPhase)+'</span><span class="hud-val">'+game.day(g)+'日目・'+phases[currentPhase]+'</span></div>'+
     '<div class="hud-capsule"><span class="hud-gem">'+svgIcon('gem','ico')+'</span><span class="hud-val">研究 <b>'+g.rp+'</b> pt</span></div>'+
     '<div class="hud-capsule"><span class="hud-gem">'+svgIcon('book','ico')+'</span><span class="hud-val">図鑑 <b>'+g.catalog.species.length+'</b>/32</span></div>'+
    '</div>'+
    '<div class="ws-top-actions">'+
     getFullscreenButtonMarkup('bar')+
     '<button type="button" class="icon-circle-btn" data-act="settings" data-arg="" title="設定" aria-label="設定">'+svgIcon('settings','ico')+'</button>'+
     '<button type="button" class="icon-circle-btn" data-act="title" data-arg="" title="タイトルへ" aria-label="タイトルへ">'+svgIcon('title','ico')+'</button>'+
    '</div>'+
   '</header>'+
   '<aside class="ws-left-rail" aria-label="研究所メニュー">'+
    railItems.map(item=>{
     const locked=item.lock&&item.lock>currentRank;
     return '<button type="button" class="rail-btn'+(item.highlight?' is-highlight':'')+(locked?' is-locked':'')+'" data-act="'+item.act+'" data-arg="'+item.arg+'" title="'+item.label+'">'+
      '<span class="rail-ico">'+(item.ico==='story'?facilityIcon('story','ico',item.fallbackIco||'book'):svgIcon(item.ico,'ico'))+'</span>'+
      '<span class="rail-label">'+item.label+'</span>'+
      (item.badge?'<span class="rail-badge">'+item.badge+'</span>':'')+
      (locked?'<span class="rail-lock">R'+item.lock+'</span>':'')+
     '</button>';
    }).join('')+
   '</aside>'+
   '<aside class="ws-note-card" aria-label="研究所のメモ">'+
    '<button type="button" class="ws-story-link" data-act="nav" data-arg="story" title="研究日誌・物語回想を開く"><span class="ws-story-chapter">'+escape(storyObj.chapter.code)+'</span><span class="ws-story-goal">'+escape(storyObj.label)+'</span></button>'+
    '<p class="ws-whisper"><b>'+(labInteraction?escape(labInteraction.petName):'ティティ')+'</b>'+(labInteraction?'　'+escape(labInteraction.line):'「'+workshopLine+'」')+'</p>'+
    (labInteraction?'<div class="ws-sim-actions"><small class="ws-sim-state">'+escape(labInteraction.actionLabel)+'</small><button type="button" class="ws-sim-detail-btn" data-act="inspectPet" data-arg="'+labInteraction.uid+'">詳細・思い出</button></div>':'')+
    labLifeHtml+
    (settings.simEnabled?'<div class="sim-phenomenon-pill" hidden></div>':'')+
    (settings.simEnabled&&g.pets.length>5?'<div class="ws-rotate-row"><button type="button" class="ws-rotate-btn" data-act="rotateLab" data-arg="" title="控えのトイメルと工房の仲間を安全に交代します">工房の仲間を交代（控え'+(g.pets.length-Math.min(5,g.pets.length))+'体）</button></div>':'')+
    (upcoming?'<button type="button" class="ws-quest-link" data-act="nav" data-arg="quest"><span class="ws-quest-kicker">'+(unclaimed?'報酬受取可':'次の研究課題')+'</span><span class="ws-quest-title">'+upcoming.title+'</span><span class="ws-quest-prog">'+game.missionProgress(g,upcoming)+' / '+upcoming.n+'</span></button>':'<div class="ws-quest-done">現在の研究課題をすべて達成しました</div>')+
   '</aside>'+
   '<nav class="ws-bottom-dock" aria-label="研究所の施設">'+
    dockItems.map(item=>{
     const locked=item.lock&&item.lock>currentRank;
     return '<button type="button" class="medallion-btn'+(item.primary?' is-primary':'')+(item.glow?' is-glow':'')+(locked?' is-locked':'')+'" data-act="nav" data-arg="'+item.id+'">'+
      '<span class="medallion-disc">'+
       '<span class="medallion-star" aria-hidden="true">✦</span>'+
       facilityIcon(item.id,'ico medallion-ico')+
       (item.badge?'<span class="medallion-badge">'+item.badge+'</span>':'')+
       (locked?'<span class="medallion-lock">R'+item.lock+'</span>':'')+
      '</span>'+
      '<span class="medallion-ribbon">'+item.label+'</span>'+
     '</button>';
    }).join('')+
   '</nav>'+
  '</div>'+
 '</main>';
}

/* ==========================================================================
   5. ANTIQUE TOY REPAIR WORKBENCH (repairScreen)
   ========================================================================== */
function repairScreen(tutorial=false){
 const list=g.toys;
 const header=heading('玩具修復',tutorial?'「まずは傷を直そう。必要な素材は研究台にあるよ。」':'持ち帰った原型玩具を修復台で整え、夢を宿せる状態にします。',
  '<span class="hud-chip">'+svgIcon('repair','ico')+'所持玩具 <b>'+list.length+'</b> 個</span>');
 const body=list.length?'<div class="workbench-grid">'+list.map(t=>{
  const a=toys[t.id];
  return '<article class="workbench-card ornate-panel'+(t.fixed?' is-fixed':' is-damaged')+'">'+filigreeCorners()+
   '<div class="workbench-stage-pad'+(isFinal('scene-workbench')?' has-scene-workbench':'')+'">'+
    '<span class="workbench-halo" aria-hidden="true"></span>'+
    art(a.assetId,'sprite workbench-toy-sprite '+(t.fixed?'toy-fixed':'toy-damaged'),false,{lazy:!tutorial})+
    '<span class="workbench-state-tag '+(t.fixed?'is-fixed':'is-damaged')+'">'+(t.fixed?'修復済み':'要修復')+'</span>'+
   '</div>'+
   '<div class="workbench-body">'+
    '<div class="workbench-head"><small>'+a.family+' · 適性 '+a.tendency+'</small><h3>'+a.name+'</h3></div>'+
    (t.fixed
     ?'<p class="mint workbench-ready-note">魔法研究台に置いて覚醒できます。</p>'+button(svgIcon('awaken','ico')+'<span>覚醒台に置く</span>','toAwake',t.uid,'violet workbench-btn')
     :'<div class="workbench-cost-label">修復に使う道具・素材</div>'+cost(a.repair)+button(svgIcon('repair','ico')+'<span>素材を使って修復</span>','repair',t.uid,'primary workbench-btn',!game.has(g,a.repair)))+
   '</div>'+
  '</article>';
 }).join('')+'</div>':none('原型玩具がありません。探索の宝箱や玩具発見地点を調べましょう。');
 return header+body;
}

/* ==========================================================================
   6. AWAKENING RITUAL TABLE (awakenScreen) + SKIPPABLE PHASED CINEMATIC
   ========================================================================== */
function awakenScreen(tutorial=false){
 const repaired=g.toys.filter(t=>t.fixed);
 const item=repaired.find(t=>String(t.uid)===selection)??repaired[0];
 const backBtn=tutorial
  ?'<button type="button" class="icon-circle-btn ritual-back-btn" data-act="title" data-arg="" title="タイトルへ" aria-label="タイトルへ">'+svgIcon('back','ico')+'</button>'
  :'<button type="button" class="icon-circle-btn ritual-back-btn" data-act="nav" data-arg="lab" title="研究所へ戻る" aria-label="研究所へ戻る">'+svgIcon('back','ico')+'</button>';
 const topHeader='<header class="ritual-topbar">'+
  '<div class="ritual-title-cluster">'+backBtn+'<div class="ritual-title-banner"><span class="ritual-kicker">Awakening Ritual</span><h2>魔法の研究台・覚醒</h2></div></div>'+
  '<div class="ritual-top-tools">'+
   '<span class="hud-chip">'+phaseIcon(game.phase(g))+game.day(g)+'日目・'+phases[game.phase(g)]+'</span>'+
   (!tutorial?'<button type="button" class="btn brass-btn ritual-mini-btn" data-act="restLab" data-arg="">'+svgIcon('rest','ico')+'<span>休息</span></button>':'')+
   getFullscreenButtonMarkup('bar')+
   '<button type="button" class="icon-circle-btn" data-act="settings" data-arg="" title="設定" aria-label="設定">'+svgIcon('settings','ico')+'</button>'+
  '</div>'+
 '</header>';
 if(!item){
  return '<main class="ritual-stage stage-root">'+
   '<div class="stage-layer layer-bg">'+art('scene-awaken','ritual-scene-bg',false,{decorative:true,fallbackHtml:awakenBackdropSvg()})+'</div>'+
   '<div class="stage-layer layer-hud ritual-empty-hud">'+topHeader+
    '<div class="ritual-empty-card ornate-panel">'+filigreeCorners()+
     '<div class="ritual-empty-circle">'+magicCircleSvg(false)+'</div>'+
     '<h3>修復済みの原型玩具がありません</h3>'+
     '<p class="muted">持ち帰った原型玩具を「玩具修復」で整えてから、魔法研究台に置いてください。</p>'+
     '<div class="row">'+button('玩具修復を開く','nav','repair','primary')+button('研究所へ戻る','nav','lab','brass-btn')+'</div>'+
    '</div>'+
   '</div>'+
  '</main>';
 }
 const toy=toys[item.id];
 const options=Object.values(species).filter(s=>s.cost&&s.toy===item.id&&(!tutorial||s.id===g.starter));
 const recipe=options.find(s=>s.id===choiceId)??options[0];
 if(!recipe){
  return '<main class="ritual-stage stage-root"><div class="stage-layer layer-bg">'+art('scene-awaken','ritual-scene-bg',false,{decorative:true,fallbackHtml:awakenBackdropSvg()})+'</div><div class="stage-layer layer-hud ritual-empty-hud">'+topHeader+'<div class="ritual-empty-card ornate-panel">'+filigreeCorners()+'<h3>通常の覚醒レシピがない玩具です</h3>'+button('研究所へ戻る','nav','lab','primary')+'</div></div></main>';
 }
 choiceId=recipe.id;
 const reason=game.whyRecipe(g,item,recipe);
 const match=Object.keys(recipe.cost).length===Object.keys(slots).length&&Object.entries(recipe.cost).every(([k,n])=>slots[k]===n);
 const ready=!reason&&match;
 const state=game.recipeState(g,recipe),visible=tutorial||['条件判明','覚醒済み'].includes(state);
 const previewKnown=tutorial||g.catalog.species.includes(recipe.id)||g.catalog.wild.includes(recipe.id);
 const costEntries=Object.entries(recipe.cost);
 const orbitCoords={
  1:[[50,18]],
  2:[[23,31],[77,31]],
  3:[[17,40],[50,16],[83,40]],
  4:[[15,50],[31,20],[69,20],[85,50]],
  5:[[14,56],[26,24],[50,14],[74,24],[86,56]]
 }[Math.min(5,costEntries.length)]??[[50,18]];
 const placedCount=Object.values(slots).reduce((a,b)=>a+b,0);
 const beamSvg=visible?'<svg class="ritual-beams" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+
  costEntries.map(([id,need],idx)=>{
   const [x,y]=orbitCoords[idx]??[50,18];
   const active=(slots[id]??0)>=need;
   return '<line x1="'+x+'" y1="'+y+'" x2="50" y2="56" class="ritual-beam'+(active?' is-active':'')+'" />';
  }).join('')+'</svg>':'';
 const jewelSlots=visible?costEntries.map(([id,need],idx)=>{
  const [x,y]=orbitCoords[idx]??[50,18];
  const placed=slots[id]??0, owned=game.owns(g,id), full=placed>=need, canAdd=placed<Math.min(owned,need);
  return '<div class="jewel-slot-wrap'+(full?' is-full':'')+(owned<need?' is-short':'')+'" style="left:'+x+'%;top:'+y+'%">'+
   '<button type="button" class="jewel-slot" data-act="slotAdd" data-arg="'+id+'" '+(canAdd?'':'disabled')+' title="'+materials[id].name+'を1個配置（所持 '+owned+'）">'+
    '<span class="jewel-gem-bg" aria-hidden="true"></span>'+
    art(materials[id].assetId,'jewel-mat-art',false,{decorative:true})+
    '<span class="jewel-count">'+placed+'/'+need+'</span>'+
   '</button>'+
   (placed>0?'<button type="button" class="jewel-remove" data-act="slotRemove" data-arg="'+id+'" title="1個外す" aria-label="'+materials[id].name+'を1個外す">−</button>':'')+
   '<span class="jewel-label">'+materials[id].name+'<small>所持'+owned+'</small></span>'+
  '</div>';
 }).join(''):'<div class="ritual-locked-hint">研究ランク '+recipe.rank+' で必要素材が判明します</div>';
 const statusBanner=reason
  ?'<div class="ritual-status is-warn">'+escape(reason)+'</div>'
  :ready
   ?'<div class="ritual-status is-ready">魔法鍵を回して覚醒できます</div>'
   :'<div class="ritual-status">'+(tutorial?'素材スロットを押してセットし、ハートの鍵を回してね。':'光る宝石スロットを押して素材を必要数セットしてください。')+'</div>';
 const circleGraphic=isFinal('ui-magic-circle')?optionalArt('ui-magic-circle','magic-circle-img'+(ready?' is-ready':'')):magicCircleSvg(ready);
 return '<main class="ritual-stage stage-root'+(ready?' is-ready':'')+'">'+
  '<div class="stage-layer layer-bg">'+art('scene-awaken','ritual-scene-bg',false,{decorative:true,fallbackHtml:awakenBackdropSvg()})+'</div>'+
  '<div class="stage-layer layer-env" aria-hidden="true"><span class="sparkle s1"></span><span class="sparkle s2"></span><span class="sparkle s3"></span><span class="sparkle s4"></span></div>'+
  '<div class="stage-layer layer-fg" aria-hidden="true">'+optionalArt('fg-lab-lantern','fg-lantern-layer')+'</div>'+
  '<div class="stage-layer layer-hud ritual-layout">'+
   topHeader+
   '<div class="ritual-body">'+
    '<section class="ritual-altar" aria-label="魔法儀式台">'+
     '<div class="ritual-titi-whisper">'+
      '<div class="ritual-titi-mini">'+art(ready?'titi-smile':'titi-icon','ws-portrait-art',false,{decorative:true,fallbackHtml:'<span class="ws-portrait-crest">'+svgIcon('sparkles','ico')+'</span>'})+'</div>'+
      statusBanner+
     '</div>'+
     '<div class="ritual-circle-stage">'+
      beamSvg+
      '<div class="ritual-pedestal">'+circleGraphic+'</div>'+
      '<div class="ritual-toy-focus" data-ground-y="1">'+art('toy-'+toy.id,'sprite ritual-toy-sprite',false,{decorative:false})+'<span class="ritual-toy-name">'+toy.name+'</span></div>'+
      jewelSlots+
     '</div>'+
     '<div class="ritual-cta-row">'+
      '<button type="button" class="btn jewel-cta ritual-trigger'+(ready?' is-ready':'')+'" data-act="awaken" data-arg="'+item.uid+'" '+(ready?'':'disabled')+' title="'+escape(reason||'素材スロットを埋めてください')+'">'+
       svgIcon('key','ico ico-key')+'<span>魔法鍵を回して覚醒</span>'+
      '</button>'+
     '</div>'+
    '</section>'+
    '<aside class="ritual-side">'+
     '<section class="ritual-grimoire ornate-panel">'+filigreeCorners()+
      '<div class="ritual-preview-pair">'+
       '<div class="preview-node">'+art('toy-'+toy.id,'sprite preview-sprite',false,{decorative:true})+'<small>'+toy.name+'</small></div>'+
       '<span class="preview-arrow" aria-hidden="true">→</span>'+
       '<div class="preview-node">'+art(recipe.assetId,'sprite preview-sprite',false,{hidden:!previewKnown,decorative:true})+'<small>'+recipe.name+'</small></div>'+
      '</div>'+
      '<div class="ritual-recipe-meta">'+
       '<div><h3>'+recipe.name+'</h3><div class="ritual-meta-line"><span>'+recipe.attr+'属性</span><span>·</span><span>'+recipe.skill+'</span><span>·</span><span class="gold">'+state+'</span></div></div>'+
       star(recipe.rarity)+
      '</div>'+
      '<label class="ritual-select-label"><span>覚醒レシピ</span>'+select('awake-recipe',options.map(s=>[s.id,s.name+' ／ '+s.attr]),recipe.id,'覚醒レシピ')+'</label>'+
      '<div class="ritual-recipe-scroll">'+recipeDetails(recipe,visible)+'</div>'+
      (visible?'<div class="ritual-slot-actions">'+
       '<button type="button" class="btn brass-btn" data-act="slotFill" data-arg="'+recipe.id+'" '+(!game.has(g,recipe.cost)?'disabled':'')+'>必要素材をまとめて置く</button>'+
       (placedCount>0?'<button type="button" class="btn plain" data-act="slotClear" data-arg="">戻す</button>':'')+
      '</div>':'')+
     '</section>'+
     '<section class="ritual-tray ornate-panel" aria-label="修復済みの原型玩具">'+
      '<div class="ritual-tray-head"><span>原型玩具（'+repaired.length+'）</span>'+select('awake-toy',repaired.map(t=>[t.uid,toys[t.id].name]),item.uid,'原型玩具')+'</div>'+
      '<div class="ritual-tray-list">'+
       repaired.map(t=>'<button type="button" class="tray-toy-btn'+(t.uid===item.uid?' is-active':'')+'" data-act="pickAwakeToy" data-arg="'+t.uid+'" title="'+toys[t.id].name+'">'+art('toy-'+t.id,'sprite tray-toy-art',false,{decorative:true})+'<span>'+toys[t.id].name+'</span></button>').join('')+
      '</div>'+
     '</section>'+
    '</aside>'+
   '</div>'+
  '</div>'+
 '</main>';
}
function awakenCinematicScreen(){
 return '<main class="ritual-stage stage-root is-ready">'+
  '<div class="stage-layer layer-bg">'+art('scene-awaken','ritual-scene-bg',false,{decorative:true,fallbackHtml:awakenBackdropSvg()})+'</div>'+
  '<div class="stage-layer layer-fx ritual-cinematic" role="status" aria-live="polite">'+
   '<div class="cin-backdrop"></div>'+
   '<div class="cin-ring">'+magicCircleSvg(true)+'</div>'+
   '<div class="cin-key" aria-hidden="true">'+svgIcon('key','ico')+'</div>'+
   '<div class="cin-toy">'+art(awakenAnim.toyAsset,'sprite',false,{decorative:true})+'</div>'+
   '<div class="cin-burst" aria-hidden="true">'+optionalArt('ui-fx-burst','cin-burst-img')+'</div>'+
   '<div class="cin-species">'+art(awakenAnim.speciesAsset,'sprite',false,{decorative:true})+'</div>'+
   '<div class="cin-caption"><span class="eyebrow">Awakening</span><strong>'+escape(awakenAnim.speciesName)+' が目を覚ましました</strong></div>'+
   '<button type="button" class="btn brass-btn cin-skip" data-act="skipAwaken" data-arg="">スキップ</button>'+
  '</div>'+
 '</main>';
}

/* ==========================================================================
   HELPERS (Recipes, Research, Region Details, Collection Goal, Training)
   ========================================================================== */
function recipeDetails(s,visible){
 const lock='研究ランク '+s.rank;
 if(!visible)return '<small>'+lock+' で素材と条件を公開</small>';
 const conditions=[lock,s.phase===2?'夜（研究所で休息）':'',...s.requiredClearedAreas.map(i=>areas[i].name+'の修復')].filter(Boolean);
 return '<p>'+conditions.join(' ／ ')+'</p>'+cost(s.cost)+'<details><summary>素材の入手先と使用後の残数</summary>'+
  Object.entries(s.cost).map(([id,n])=>'<p><b>'+materials[id].name+'</b> ／ 残り '+Math.max(0,game.owns(g,id)-n)+'個<br><small>'+origin(id)+'</small></p>').join('')+'</details>';
}
function researchChecklist(i){
 const rows=game.worldResearch(g,i);
 return '<ul class="research-list">'+rows.map(r=>'<li class="'+(r.saved?'is-saved':r.pending?'is-pending':'')+'">'+r.name+' ／ '+(r.saved?'記録済み':r.pending?'仮成果':'未取得')+'</li>').join('')+'</ul>';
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
 popup(a.name+'への出発準備',
  '<div class="dialog-region-banner">'+art('area-'+i,'dialog-region-art',false,{decorative:true,fallbackHtml:areaBackdropSvg(i)})+'<span class="pill">'+game.regionStatus(g,i)+'</span></div>'+
  '<p>行動力 <b>'+game.partyPower(g)+'</b> ／ '+phases[game.phase(g)]+' ／ '+roster+'</p>'+
  researchChecklist(i)+'<p>修復・維持研究に必要な素材</p>'+cost(a.nodes.goal.cost)+studyDetails(i)+
  (game.nextToy(g,a).royalGuarantee?'<p class="gold">通常探索の次の発見は記憶を抱くうさぎです。</p>':'')+
  '<label>探す玩具'+select('expedition-target',[['','通常の循環'],...targets.map(id=>[id,toys[id].name])],'','探す玩具')+'</label>'+
  (!targets.length?'<small>指定探索は研究ランク'+researchBalance.requiredForTargetRank+'以上で、この地域で探索から持ち帰った玩具が対象です。</small>':''),
  button('戻る','close')+button('このエリアに出発','depart',i,'primary'));
}
function regionDetails(i){
 const a=areas[i],r=g.regions[i],eco=sim.getRegionEcologyInfo(i);
 popup(a.name,
  '<div class="dialog-region-banner">'+art('area-'+i,'dialog-region-art',false,{decorative:true,fallbackHtml:areaBackdropSvg(i)})+'<span class="pill">'+game.regionStatus(g,i)+'</span></div>'+
  researchChecklist(i)+
  (eco?'<div class="sim-eco-summary"><small>夢の気配：'+escape(eco.atmosphere)+'</small><span>夢エネルギー '+eco.dreamEnergy+'（'+eco.energyLabel+'） ／ '+eco.signatureLabel+' '+eco.signatureValue+' ／ 野生 '+eco.wildLabel+'</span></div>':'')+
  (g.done.includes(i)?'<p>回復した夢の流れ ／ '+regionalResearch[i].maintenance+'</p>':'')+
  '<p>発見した玩具 '+(r.toys.map(id=>toys[id].name).join('、')||'記録なし')+'</p>'+
  '<p>観察したトイメル '+(r.wild.map(id=>species[id].name).join('、')||'記録なし')+'</p>'+
  '<p>取得した素材 '+(r.materials.map(id=>materials[id].name).join('、')||'記録なし')+'</p>'+studyDetails(i));
}
function collectionGoalDetails(){
 const goal=game.collectionGoal(g);
 if(!goal)return '';
 const {evo,mix,origin:base,candidates,recipe,toy,toyState,repairCost,donors}=goal;
 const mode=mix?'夢融合':evo?'進化':'通常覚醒';
 const seed=evo?'<p>進化元 '+base.name+' ／ '+game.evolutionConditions(evo)+'</p>'+
  (candidates.length?'<p>'+candidates.map(p=>escape(p.name)+' Lv.'+game.level(p)+'・親密度'+p.bond+'・有効探索'+game.effectiveTrips(p)).join('、')+'</p>':'<p>進化元を先に通常覚醒してください。</p>'):'';
 const fusionInfo=mix?'<p>融合元は消費しません。各Lv.'+mix.level+'・親密度'+mix.bond+'</p>'+mix.donors.map((attr,i)=>{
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
 return '<details class="goal-details"><summary>'+subject(goal.species.assetId,'追跡中：'+goal.species.name)+'（'+mode+'）</summary>'+seed+fusionInfo+conditions+
  (toy?'<p>玩具 '+subject(toys[toy].assetId,toys[toy].name)+' ／ '+toyState+' ／ '+toyOrigin(toy)+'</p>':'')+
  (Object.keys(repairCost).length?'<p>修復素材 '+gift(repairCost)+'</p>':'')+
  (recipe?.cost?'<p>'+(mix?'融合':'覚醒')+'素材 '+gift(recipe.cost)+'</p>':'')+
  '<p>必要素材の合計</p>'+cost(goal.cost)+'<ul>'+sources+'</ul>'+button('追跡を解除','clearTarget','','plain')+'</details>';
}
function showTraining(id){
 const p=pickedPet(),t=game.training[id];
 if(!t)return;
 const recommended=game.recommendedFood(g,p,id);
 const options=[['','素材を選択'],...game.trainingFoods(p,id).map(food=>[food,materials[food].name+' ×'+game.owns(g,food)+(food===recommended?'・推奨':'')])];
 const reason=selectedFood?game.trainingReason(g,p,id,selectedFood):'使用する素材を選んでください';
 const next=selectedFood?game.trainingForecast(p,id,selectedFood):p;
 const warn=selectedFood?game.trainingWarning(g,selectedFood):'';
 popup(t.label+' — '+escape(p.name),
  '<label>使う素材'+select('training-food',options,selectedFood,'使う素材').replace('<select ','<select data-training="'+id+'" ')+'</label>'+
  '<div class="training-forecast">'+
   '<span>'+stats[t.stat]+' <b>'+game.values(p)[t.stat]+' → '+game.values(next)[t.stat]+'</b></span>'+
   '<span>経験値 <b>'+p.xp+' → '+next.xp+'</b></span>'+
   '<span>親密度 <b>'+p.bond+' → '+next.bond+'</b></span>'+
   '<span>疲労 <b>'+p.fatigue+' → '+next.fatigue+'</b></span>'+
  '</div>'+
  (selectedFood?'<p>消費 '+subject(materials[selectedFood].assetId,materials[selectedFood].name+' ×1')+'</p>':'')+(warn?'<p class="pink">'+warn+'</p>':'')+
  (reason?'<p class="muted">'+escape(reason)+'</p>':''),button('戻る','close')+button('この素材で育てる','train',id+':'+selectedFood,'primary',!!reason));
}

/* ==========================================================================
   7. EXPLORATION: ATLAS (Region Select) & FULL-STAGE EXPEDITION MAP (Ref Image 3)
   ========================================================================== */
function mapAtlas(){
 cachedMapEcoCandidates=getAvailableLifeStories(storyEngine,{screen:'map',maxTotal:4,includeDailyEpisodes:false}).filter(c=>c.category==='ecology');
 const ecoNotice=renderMapEcologyNotice(cachedMapEcoCandidates);
 return heading('探索 — 夢の世界地図','修復したい地域を選び、最大3体のトイメルと出かけます。',
  '<span class="hud-chip">'+svgIcon('sparkles','ico')+'修復済み <b>'+g.done.length+'</b> / '+areas.length+'</span>')+
 ecoNotice+
 '<div class="atlas-grid">'+areas.map((a,i)=>{
  const can=game.openArea(g,i), restored=g.done.includes(i);
  const doneRec=game.worldResearch(g,i).filter(r=>r.saved).length, totalRec=regionalResearch[i].required.length;
  return '<article class="atlas-card ornate-panel'+(restored?' is-restored':'')+(can?'':' is-locked')+'">'+
   '<div class="atlas-card-bg">'+art('area-'+i,'atlas-area-art',false,{decorative:true,fallbackHtml:areaBackdropSvg(i)})+'</div>'+
   '<div class="atlas-card-overlay">'+
    '<div class="atlas-card-top"><span class="atlas-status '+(restored?'is-restored':'')+'">'+game.regionStatus(g,i)+'</span><span class="atlas-aff">'+a.aff+'の記憶</span></div>'+
    '<div class="atlas-card-bottom">'+
     '<h3>'+a.name+'</h3>'+
     '<p>'+a.subtitle+'</p>'+
     '<div class="atlas-card-foot">'+
      '<small>地域研究 '+doneRec+'/'+totalRec+'</small>'+
      (can?button(svgIcon('map','ico')+'<span>出発準備</span>','prepare',i,'primary atlas-go-btn'):'<small class="atlas-lock-note">前の地域の修復で解放</small>')+
     '</div>'+
    '</div>'+
   '</div>'+
  '</article>';
 }).join('')+'</div>';
}

function expeditionStage(){
 const t=g.trip,a=areas[t.index];
 const picked=exploredSelection&&a.nodes[exploredSelection]?exploredSelection:t.at;
 const destination=a.nodes[picked], isCurrent=picked===t.at;
 const blocked=isCurrent?'':game.moveReason(g,picked);
 const powerPct=Math.round((t.power/t.max)*100);
 const links=a.edges.map(([k,l])=>{
  const n=a.nodes[k],m=a.nodes[l];
  const lit=t.visited.includes(k)&&t.visited.includes(l);
  return '<line x1="'+n.x+'" y1="'+n.y+'" x2="'+m.x+'" y2="'+m.y+'" class="exp-edge'+(lit?' is-lit':'')+'" />';
 }).join('');
 const partyStrip=g.party.map(uid=>{
  const p=g.pets.find(p=>p.uid===uid);
  const pct=Math.max(0,Math.round(((8-p.fatigue)/8)*100));
  return '<div class="exp-party-medallion" title="'+escape(p.name)+' 疲労 '+p.fatigue+'/8">'+
   '<div class="exp-party-disc">'+art(species[p.id].assetId,'sprite',false,{decorative:true})+'</div>'+
   '<span class="exp-party-name">'+escape(p.name)+'</span>'+
   '<div class="exp-fatigue-bar"><i style="width:'+pct+'%"></i></div>'+
   '<small>疲労 '+p.fatigue+'/8</small>'+
  '</div>';
 }).join('');
 const lootCount=Object.values(t.bag).reduce((sum,v)=>sum+v,0)+t.toys.length;
 const ecoInfo=sim.getRegionEcologyInfo(a.id,t.phase);
 const activeRegPhen=sim.getActivePhenomena('region')[0];
 const lastRegionReact=sim.getLastRegionReaction?.();
 const wildAgents=settings.simEnabled?sim.getWildlifeList():[];
 cachedExpEcoCandidates=getAvailableLifeStories(storyEngine,{screen:'map',areaId:a.id,unbounded:true,includeDailyEpisodes:false}).filter(c=>c.category==='ecology'||c.category==='postgame');
 const activePhenKey=activeRegPhen?(activeRegPhen.eventId||`active:${activeRegPhen.id}:${activeRegPhen.areaId??a.id}:${Math.floor(activeRegPhen.startedAt||0)}`):null;
 const phenAlreadyObserved=Boolean(activeRegPhen&&activePhenKey&&g.story?.v33?.phenomena?.[activeRegPhen.id]?.observedEventIds?.includes(activePhenKey));
 const expEcoBarHtml=renderExpeditionEcologyBar(cachedExpEcoCandidates,{areaId:a.id,postGameUnlocked:isPostGameUnlocked(g),activeRegPhen,phenAlreadyObserved});
 return '<main class="expedition-stage stage-root" data-phase="'+t.phase+'">'+
  '<div class="stage-layer layer-bg">'+art('area-'+a.id,'exp-bg-art',false,{decorative:true,fallbackHtml:areaBackdropSvg(a.id)})+'</div>'+
  '<div class="stage-layer layer-env exp-env" aria-hidden="true">'+(settings.simEnabled?'<canvas class="sim-fx-canvas" width="960" height="540"></canvas>':'')+'<span class="sparkle s1"></span><span class="sparkle s2"></span><span class="sparkle s4"></span></div>'+
  '<div class="stage-layer layer-actor exp-titi-layer" aria-hidden="true">'+optionalArt('titi-explore','exp-titi-figure')+'</div>'+
  (wildAgents.length?'<div class="stage-layer layer-actor exp-wildlife-layer">'+wildAgents.map(w=>'<button type="button" class="sim-wild-actor" data-act="greetWild" data-arg="'+w.id+'" data-wild-id="'+w.id+'" style="left:'+((w.x/960)*100).toFixed(2)+'%;top:'+((w.y/540)*100).toFixed(2)+'%" title="野生の'+escape(w.name)+'に挨拶する">'+art(species[w.speciesId].assetId,'sprite sim-wild-sprite',false,{decorative:true})+'<span class="sim-wild-badge" aria-hidden="true">✦</span></button>').join('')+'</div>':'')+
  '<div class="stage-layer layer-hud exp-hud">'+
   '<header class="exp-topbar">'+
    '<div class="exp-power-cluster">'+
     '<div class="ws-portrait exp-portrait">'+art('titi-icon','ws-portrait-art',false,{decorative:true,fallbackHtml:'<span class="ws-portrait-crest">'+svgIcon('map','ico')+'</span>'})+'</div>'+
     '<div class="exp-power-box">'+
      '<div class="exp-power-head"><strong>'+a.name+'</strong><span>行動力 <b>'+t.power+'</b> / '+t.max+'</span></div>'+
      '<div class="exp-power-bar"><i style="width:'+powerPct+'%"></i></div>'+
      '<div class="exp-power-sub"><span>'+(g.done.includes(a.id)?regionalResearch[a.id].maintenance:a.goal)+'</span><span>·</span><span>移動 '+game.moveCost(g)+'消費</span></div>'+
     '</div>'+
    '</div>'+
    '<div class="exp-top-right">'+
     '<span class="hud-chip">'+phaseIcon(t.phase)+phases[t.phase]+(a.nodes.goal.only===2&&t.phase!==2?'（修復は夜）':'')+'</span>'+
     '<button type="button" class="btn brass-btn exp-return-btn" data-act="returnAsk" data-arg="">'+svgIcon('lab','ico')+'<span>研究所へ帰還</span></button>'+
     getFullscreenButtonMarkup('bar')+
     '<button type="button" class="icon-circle-btn" data-act="settings" data-arg="" title="設定" aria-label="設定">'+svgIcon('settings','ico')+'</button>'+
    '</div>'+
   '</header>'+
   '<div class="exp-body">'+
    '<section class="exp-map-zone" aria-label="探索マップ">'+
     '<div class="exp-chart">'+
      '<svg class="exp-edges" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+links+'</svg>'+
      Object.entries(a.nodes).map(([id,n])=>{
       const cls=id===t.at?'current':!game.moveReason(g,id)?'available':'';
       const details=(id===t.at?'現在地':t.cleared.includes(id)?'調査済み':t.visited.includes(id)?'訪問済み':game.adjacent(g,id)?'移動可能':'未訪問');
       return '<button type="button" class="exp-node '+cls+(t.cleared.includes(id)?' cleared':'')+'" style="left:'+n.x+'%;top:'+n.y+'%" title="'+n.name+'／'+details+'" aria-label="'+n.name+'／'+details+'" aria-pressed="'+(id===picked)+'" data-act="node" data-arg="'+id+'">'+
        '<span class="exp-node-disc">'+nodeIcon(n.type)+'</span>'+
        '<span class="exp-node-label">'+n.name+'</span>'+
       '</button>';
      }).join('')+
     '</div>'+
     '<div class="exp-bottom-bar">'+
      '<div class="exp-party-strip" aria-label="探索パーティー">'+partyStrip+'</div>'+
      '<details class="trip-loot exp-loot-pouch"><summary>'+svgIcon('bag','ico')+'<span>見つけたもの（'+lootCount+'）</span></summary><div class="trip-loot-content">'+
       '<p>'+(gift(Object.fromEntries(Object.entries(t.bag).filter(([,v])=>v>0)))||'素材はまだありません。')+'</p>'+
       '<div class="row">'+t.toys.map(item=>pill(subject(toys[item.id].assetId,toys[item.id].name))).join('')+'</div>'+
       (t.goal&&Object.keys(t.goalReward).length?'<small class="gold">通常帰還で確保 '+gift(t.goalReward)+'</small>':'')+
      '</div></details>'+
     '</div>'+
    '</section>'+
    '<aside class="exp-journal ornate-panel trip-detail" aria-label="地点の詳細">'+filigreeCorners()+
     '<div class="exp-journal-tags"><span class="exp-tag '+(isCurrent?'is-current':!blocked?'is-ready':'')+'">'+(isCurrent?'現在地':!blocked?'移動可能':game.adjacent(g,picked)?'障害あり':'経路外')+'</span><span class="exp-tag-type">'+destination.type+'</span></div>'+
     '<h3>'+destination.name+'</h3>'+
     '<p class="muted exp-desc">'+(picked==='goal'&&g.done.includes(a.id)?'回復した夢の流れを観察します。':destination.desc)+'</p>'+
     expEcoBarHtml+
     (ecoInfo?'<details class="sim-eco-box"><summary>地域の夢の気配（夢エネルギー '+ecoInfo.dreamEnergy+'）</summary><div class="sim-eco-lines"><span>'+escape(ecoInfo.atmosphere)+'</span><span>'+escape(ecoInfo.signatureLabel)+'：<b>'+ecoInfo.signatureValue+'</b> ／ 魔法活性：<b>'+ecoInfo.magicActivity+'</b></span><span>野生の仲間：'+escape(ecoInfo.wildLabel)+' ／ 資源の気配：'+escape(ecoInfo.resourceLabel)+'</span>'+(lastRegionReact&&lastRegionReact.areaId===a.id&&lastRegionReact.line?'<span class="sim-eco-skill-note">'+escape(lastRegionReact.line)+'</span>':'')+'<span class="sim-region-phen-live"'+(activeRegPhen?'':' hidden')+'>'+(activeRegPhen?'発生中：'+escape(activeRegPhen.name)+' — '+escape(activeRegPhen.desc):'')+'</span></div></details>':'')+
     (picked==='goal'?researchChecklist(a.id):'')+
     (regionalResearch[a.id].studies.some(s=>s.at===picked)?studyDetails(a.id,picked):'')+
     (destination.toys?'<small class="exp-hint">玩具候補：'+[...new Set(game.nextToy(g,a).rotation)].map(id=>toys[id].name).join('・')+'<br>次の発見：<b>'+toys[game.nextToy(g,a).id].name+'</b></small>':'')+
     (destination.allowPlain===false?'<small class="exp-hint">水泳個体または歌う貝殻が必要です。人魚の回廊から人形棚へも進めます。</small>':'')+
     '<div class="exp-actions-list">'+
     (isCurrent?(t.cleared.includes(picked)?'<p class="mint exp-cleared-note">一般調査済み</p>':'')+game.choices(g).map(c=>{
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
     }).join(''):button(svgIcon('map','ico')+'<span>ここへ移動する</span>','move',picked,'jewel-cta jewel-gold exp-move-btn',!!blocked)+(blocked?'<p class="muted">'+escape(blocked)+'</p>':''))+
     '</div>'+
    '</aside>'+
   '</div>'+
  '</div>'+
 '</main>';
}

function map(){
 return g.trip?expeditionStage():mapAtlas();
}

/* ==========================================================================
   8. TOYMEL CARE & BONDING SALON (pets)
   ========================================================================== */
const pickedPet=()=>g.pets.find(p=>p.uid===Number(petId))??g.pets[0];
function pets(){
 const p=pickedPet(),s=species[p.id],lv=game.level(p);
 const group=g.pets.filter(x=>!ownFilter||[species[x.id].attr,species[x.id].skill,String(species[x.id].rarity)].includes(ownFilter));
 group.sort((a,b)=>petSort==='level'?game.level(b)-game.level(a):petSort==='name'?a.name.localeCompare(b.name,'ja'):b.uid-a.uid);
 const inParty=g.party.includes(p.uid);
 const labStatus=settings.simEnabled?sim.getLabParticipationStatus?.(p.uid):null;
 const canEvo=evolution.some(x=>x.from===p.id);
 const xpInLv=lv>=20?4:(p.xp%4);
 return heading('トイメル交流サロン','仲間たちと触れ合い、育成や探索パーティーの編成を行います。',
  '<span class="hud-chip">'+svgIcon('pets','ico')+'探索編成 <b>'+g.party.length+'</b> / 3</span>')+
 '<div class="salon-layout">'+
  '<section class="pet-roster ornate-panel">'+
   '<div class="roster-filters">'+
    select('pet-filter',[['','すべて'],...attributes.map(a=>[a,a+'属性']),...skills.map(k=>[k,k]),...Array.from({length:6},(_,i)=>[i+1,'★'+(i+1)])],ownFilter,'絞り込み')+
    select('pet-sort',[['recent','入手順'],['level','レベル順'],['name','名前順']],petSort,'並び替え')+
   '</div>'+
   '<div class="pet-list stack" role="region" aria-label="所持トイメル">'+
    (group.length?group.map(x=>{
     const xPin=settings.simEnabled&&sim.getLabParticipationStatus?.(x.uid)?.isPinned;
     return '<button type="button" class="roster-card'+(x.uid===p.uid?' is-active':'')+'" data-act="pet" data-arg="'+x.uid+'">'+
     '<div class="roster-thumb">'+art(species[x.id].assetId,'sprite',false,{lazy:true,decorative:true})+'</div>'+
     '<div class="roster-meta"><b>'+escape(x.name)+'</b><small>Lv.'+game.level(x)+' · '+species[x.id].skill+'</small></div>'+
     (g.party.includes(x.uid)?'<span class="roster-party-badge" title="編成中">編成</span>':'')+
     (xPin&&!g.party.includes(x.uid)?'<span class="roster-lab-badge" title="工房で観察中">観察</span>':'')+
    '</button>';
    }).join(''):none('条件に合うトイメルがいません。'))+
   '</div>'+
  '</section>'+
  '<section class="salon-stage ornate-panel pet-detail">'+filigreeCorners()+
   '<div class="salon-hero'+(isFinal('scene-care')?' has-scene-care':'')+'">'+
    '<div class="salon-showcase'+(isFinal('scene-care')?' has-scene-care':'')+'">'+
     '<span class="salon-aura" aria-hidden="true"></span>'+
     art('species-'+s.id,'sprite salon-sprite',false,{decorative:false})+
     '<span class="salon-cushion" aria-hidden="true"></span>'+
     '<span class="salon-lv-badge">Lv.'+lv+'</span>'+
    '</div>'+
    '<div class="salon-profile">'+
     '<div class="salon-title-row"><div><small>'+s.name+' · '+s.growthType+'</small><h3>'+escape(p.name)+'</h3></div>'+speciesMeta(s)+'</div>'+
     '<p class="salon-traits">'+s.personality+' ／ 好物 '+subject(materials[s.favorite].assetId,materials[s.favorite].name)+'</p>'+
     '<div class="salon-gauges">'+
      '<div class="salon-gauge"><span>親密度 <b>'+p.bond+'</b>/100</span>'+meter(p.bond,100)+'</div>'+
      '<div class="salon-gauge"><span>疲労 <b>'+p.fatigue+'</b>/8</span>'+meter(p.fatigue,8)+'</div>'+
      '<div class="salon-gauge"><span>次Lv経験値 <b>'+xpInLv+'</b>/4</span>'+meter(xpInLv,4)+'</div>'+
     '</div>'+
     statline(game.values(p))+
     '<div class="salon-sub-meta"><span>有効探索 '+p.trips+'回</span>'+(p.legacyTrips?'<span>· 旧探索 '+p.legacyTrips+'回</span>':'')+(p.history.length?'<span>· 進化歴 '+p.history.map(id=>species[id].name).join('→')+'</span>':'')+'</div>'+
     '<div class="row salon-utility-row">'+
      button(inParty?'編成から外す':'パーティーに加える','equip',p.uid,inParty?'brass-btn':'violet',inParty?g.party.length===1:g.party.length===3)+
      (settings.simEnabled&&p.uid!==g.party[0]?button(labStatus?.isPinned?'工房で観察中':'工房に呼ぶ','toggleLabPin',p.uid,labStatus?.isPinned?'brass-btn':'plain'):'')+
      button('名前をつける','rename',p.uid,'plain')+
      button('思い出アルバム','openPetAlbum',p.uid,'plain')+
      button(svgIcon('rest','ico')+'<span>一緒に休む</span>','restLab','','plain')+
      (canEvo?button(svgIcon('evolve','ico')+'<span>進化を確認</span>','nav','evolve','primary'):'')+
     '</div>'+
    '</div>'+
   '</div>'+
   '<div class="divider"></div>'+
   '<div class="salon-care-block">'+
    '<div class="salon-care-head"><h4>ふれあい・育成</h4><small>素材を1つ選んで一緒に過ごします</small></div>'+
    '<div class="care-actions-grid">'+
     Object.entries(game.training).map(([k,t])=>'<button type="button" class="care-tile" data-act="trainAsk" data-arg="'+k+'" title="'+stats[t.stat]+' が伸びます">'+
      '<span class="care-tile-ico">'+trainingIcon(k)+'</span>'+
      '<strong>'+t.label+'</strong>'+
      '<small>'+stats[t.stat]+'↑</small>'+
     '</button>').join('')+
    '</div>'+
   '</div>'+
   (()=>{
    const life=sim.getPetProfile(p.uid);
    if(!life)return '';
    const tags=life.summary.tags.map(t=>'<span class="sim-trait-chip">'+escape(t)+'</span>').join('');
    const rels=life.relations.length
     ?life.relations.map(r=>'<span class="sim-rel-chip"><b>'+escape(r.name)+'</b><small>'+escape(r.label)+'</small></span>').join('')
     :'<small class="muted">研究所で一緒に過ごすと仲間との関係が育まれます。</small>';
    const imp=life.importantMemories.length?life.importantMemories.map(m=>'<li>'+escape(m)+'</li>').join(''):'<li class="muted">これから大切な思い出が増えていきます。</li>';
    const rec=life.recentMemories.length?life.recentMemories.map(m=>'<li>'+escape(m)+'</li>').join(''):'<li class="muted">まだ最近の出来事はありません。</li>';
    return '<div class="divider"></div>'+
     '<div class="salon-life-block">'+
      '<div class="salon-life-head"><h4>個性と日々の記録</h4><div class="sim-trait-row">'+tags+'</div></div>'+
      '<p class="salon-life-blurb">'+escape(life.summary.blurb)+'</p>'+
      '<div class="salon-life-meta"><span>好きな行動：<b>'+escape(life.favorites.favoriteActionName)+'</b></span><span>お気に入り：<b>'+escape(life.favorites.favoriteSpotName)+'</b></span></div>'+
      '<div class="salon-life-rels"><small>仲間のきずな</small><div class="sim-rel-row">'+rels+'</div></div>'+
      '<details class="salon-memory-box"><summary>思い出ノート（大切 '+life.counts.important+' ／ 最近 '+life.counts.recent+'）</summary>'+
       '<div class="salon-memory-cols"><div><b>大切な思い出</b><ul>'+imp+'</ul></div><div><b>最近の出来事</b><ul>'+rec+'</ul></div></div>'+
      '</details>'+
     '</div>';
   })()+
  '</section>'+
 '</div>';
}

/* ==========================================================================
   9. ALCHEMICAL MATERIAL CRAFTING SHELF (craftScreen)
   ========================================================================== */
function craftScreen(){
 return heading('素材加工 — 調合棚','集めた素材を組み合わせて、覚醒や探索に役立つ特別な触媒を作ります。')+
 '<div class="craft-shelf">'+craft.map(c=>{
  const out=materials[c.out], owned=game.owns(g,c.out);
  return '<article class="craft-pedestal ornate-panel">'+filigreeCorners()+
   '<div class="craft-gem-stage'+(isFinal('scene-workbench')?' has-scene-workbench':'')+'">'+
    '<span class="craft-halo" aria-hidden="true"></span>'+
    art('material-'+c.out,'sprite craft-mat-sprite',false,{decorative:true})+
    '<span class="craft-owned-badge">所持 ×'+owned+'</span>'+
   '</div>'+
   '<div class="craft-info">'+
    '<small>'+out.type+' · '+star(out.rarity)+'</small>'+
    '<h3>'+out.name+'</h3>'+
    '<p class="muted">'+out.desc+'</p>'+
    '<div class="craft-formula-label">必要な素材</div>'+
    cost(c.cost)+
    button(svgIcon('craft','ico')+'<span>1個を加工する</span>','craft',c.out,'primary craft-btn',!game.has(g,c.cost))+
   '</div>'+
  '</article>';
 }).join('')+'</div>';
}

/* ==========================================================================
   10. LUMINOUS EVOLUTION STAGE (evolveScreen)
   ========================================================================== */
function evolveScreen(){
 const p=pickedPet(), before=species[p.id];
 const opts=evolution.filter(x=>x.from===p.id);
 return heading('進化 — 星屑の成長舞台','名前と育成の記録を引き継いで、新しい姿へ成長します。',
  '<div class="evo-selector">'+assetIcon(before.assetId)+select('evolve-pet',g.pets.map(x=>[x.uid,x.name+'（Lv.'+game.level(x)+'）']),p.uid,'進化させる個体')+'</div>')+
 (opts.length?'<div class="evo-grid">'+opts.map(e=>{
  const reason=game.evolveReason(g,p,e), s=species[e.to];
  const curVals=game.values(p), nextVals=game.values({...p,id:s.id});
  return '<article class="evo-stage-card ornate-panel">'+filigreeCorners()+
   '<div class="evo-compare">'+
    '<div class="evo-fig">'+art(before.assetId,'sprite evo-sprite',false,{decorative:true})+'<small>'+before.name+'</small></div>'+
    '<div class="evo-arrow-crest" aria-hidden="true">'+svgIcon('evolve','ico')+'<span>→</span></div>'+
    '<div class="evo-fig is-after"><span class="evo-after-halo" aria-hidden="true"></span>'+art(s.assetId,'sprite evo-sprite',false,{decorative:false})+'<small>'+s.name+'</small></div>'+
   '</div>'+
   '<div class="evo-meta-head"><h3>'+s.name+'</h3>'+speciesMeta(s)+'</div>'+
   '<p class="muted evo-shift">'+before.attr+'・'+before.skill+' → <b class="gold">'+s.attr+'・'+s.skill+'</b> ／ '+s.growthType+'</p>'+
   '<div class="statline evo-statline">'+stats.map((name,i)=>'<span>'+name+'<b>'+nextVals[i]+'</b>'+(nextVals[i]>curVals[i]?'<em class="mint">+'+(nextVals[i]-curVals[i])+'</em>':'')+'</span>').join('')+'</div>'+
   '<div class="evo-cond-box"><small>条件：'+game.evolutionConditions(e)+'</small>'+cost(e.cost)+'</div>'+
   (reason?'<p class="pink evo-reason">'+escape(reason)+'</p>':'<p class="mint evo-reason">進化の準備が整っています</p>')+
   button(svgIcon('evolve','ico')+'<span>この姿に進化させる</span>','evolveAsk',s.id,'jewel-cta jewel-gold evo-cta',!!reason)+
  '</article>';
 }).join('')+'</div>':none('この個体には進化先がありません。別のトイメルを選んで確認してください。'));
}

/* ==========================================================================
   11. TWIN-DREAM FUSION ALTAR (fusionScreen)
   ========================================================================== */
function fusionScreen(){
 const f=fusion.find(x=>x.id===fusionId)??fusion[0], s=species[f.id];
 const a=g.pets.find(p=>String(p.uid)===donors[0]), b=g.pets.find(p=>String(p.uid)===donors[1]), item=g.toys.find(t=>String(t.uid)===fusionToy);
 const opts=[['','選択してください'],...g.pets.map(p=>[p.uid,p.name+' ／ '+species[p.id].attr+'・Lv.'+game.level(p)+'・親密度'+p.bond])];
 const reason=game.fusionReason(g,f,a,b,item);
 const known=g.catalog.fusion.includes(f.id)||g.catalog.species.includes(f.id);
 return heading('夢融合 — 双星の儀式台','2体の夢のエネルギーと原型玩具から新たな夢の核を生み出します。',
  '<span class="hud-chip">'+svgIcon('heart','ico')+'融合元は消滅せず研究所に残ります</span>')+
 '<div class="fusion-layout">'+
  '<section class="fusion-controls ornate-panel">'+filigreeCorners()+
   '<label class="ritual-select-label"><span>融合レシピ</span>'+select('fusion-recipe',fusion.map(x=>[x.id,species[x.id].name+'（'+x.donors.join('×')+'）']),f.id,'融合レシピ')+'</label>'+
   '<div class="fusion-triad">'+
    '<div class="fusion-node">'+(a?art(species[a.id].assetId,'sprite fusion-mini-sprite',false,{decorative:true}):'<span class="fusion-empty-disc">'+f.donors[0]+'</span>')+'<small>'+(a?escape(a.name):f.donors[0]+'属性')+'</small></div>'+
    '<span class="fusion-op" aria-hidden="true">×</span>'+
    '<div class="fusion-node">'+(b?art(species[b.id].assetId,'sprite fusion-mini-sprite',false,{decorative:true}):'<span class="fusion-empty-disc">'+f.donors[1]+'</span>')+'<small>'+(b?escape(b.name):f.donors[1]+'属性')+'</small></div>'+
    '<span class="fusion-op" aria-hidden="true">＋</span>'+
    '<div class="fusion-node">'+(item?art(toys[item.id].assetId,'sprite fusion-mini-sprite',false,{decorative:true}):'<span class="fusion-empty-disc">玩具</span>')+'<small>'+(item?toys[item.id].name:toys[f.toy].name)+'</small></div>'+
   '</div>'+
   '<label class="ritual-select-label"><span>1体目（'+f.donors[0]+' / '+f.donors[1]+'）</span>'+select('donor-a',opts,donors[0],'１体目')+'</label>'+
   '<label class="ritual-select-label"><span>2体目</span>'+select('donor-b',opts,donors[1],'２体目')+'</label>'+
   '<label class="ritual-select-label"><span>触媒となる修復済み原型玩具（'+toys[f.toy].name+'）</span>'+select('fusion-toy',[['','修復済みの玩具を選ぶ'],...g.toys.filter(t=>t.fixed).map(t=>[t.uid,toys[t.id].name])],fusionToy,'融合原型玩具')+'</label>'+
  '</section>'+
  '<section class="fusion-result ornate-panel">'+filigreeCorners()+
   '<div class="fusion-result-stage">'+
    '<div class="fusion-circle">'+(isFinal('ui-magic-circle')?optionalArt('ui-magic-circle','magic-circle-img'+(!reason?' is-ready':'')):magicCircleSvg(!reason))+'</div>'+
    art('species-'+s.id,'sprite fusion-result-sprite',false,{hidden:!known,decorative:false})+
   '</div>'+
   '<div class="fusion-result-info">'+
    '<h3>'+s.name+'</h3>'+speciesMeta(s)+
    '<small>必要条件：研究ランク '+f.rank+' ／ '+f.donors.join('×')+' ／ 両個体 Lv.'+f.level+'・親密度'+f.bond+(f.phase===2?' ／ 夜':'')+'</small>'+
    cost(f.cost)+
    (reason?'<p class="pink">'+escape(reason)+'</p>':'<p class="mint">双星の共鳴が整いました</p>')+
    button(svgIcon('fusion','ico')+'<span>夢の核を作って覚醒</span>','fuse',f.id,'jewel-cta jewel-gold fusion-cta',!!reason)+
   '</div>'+
  '</section>'+
 '</div>';
}

/* ==========================================================================
   12. OPEN ANTIQUE MAGIC GRIMOIRE ENCYCLOPEDIA (book — Ref Image 4)
   ========================================================================== */
const bookKinds=[
 ['species','トイメル','pets'],
 ['toys','原型玩具','repair'],
 ['materials','素材','gem'],
 ['recipes','覚醒レシピ','awaken'],
 ['evolution','進化','evolve'],
 ['fusion','夢融合','fusion'],
 ['areas','探索エリア','map'],
 ['wild','野生観察','eye']
];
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
  (details?art(s.assetId,'portrait sprite-stage',false):'')+speciesMeta(s)+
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
 const tabIndex=bookKinds.findIndex(([id])=>id===bookTab);
 const totalPct=Math.floor(g.catalog.species.length/counts[0]*100);
 let items=[], leftPage='';

 if(bookTab==='species'||bookTab==='wild'){
  const list=Object.values(species).filter(s=>bookTab!=='wild'||wildRoster.includes(s.id));
  const cur=list.find(s=>s.id===bookSelected)??list.find(s=>profileState(s)!=='未発見')??list[0];
  bookSelected=cur?.id??'';
  items=list.map(s=>{
   const state=profileState(s), shown=bookTab==='wild'?g.catalog.wild.includes(s.id):state!=='未発見';
   return '<button type="button" class="grimoire-sticker'+(s.id===bookSelected?' is-selected':'')+(shown?'':' is-unknown')+'" data-act="bookPick" data-arg="'+s.id+'" title="'+(shown?s.name:'未発見のトイメル')+'">'+
    art(s.assetId,'sprite sticker-art',false,{lazy:true,hidden:!shown,decorative:true})+
    '<span>'+(shown?s.name:'？？？')+'</span>'+
   '</button>';
  });
  if(cur){
   const state=profileState(cur), shown=bookTab==='wild'?g.catalog.wild.includes(cur.id):state!=='未発見';
   const owned=state==='所有履歴あり', details=owned||state==='野生観察済み';
   const from=evolution.find(e=>e.to===cur.id), paths=evolution.filter(e=>e.from===cur.id), mix=fusion.find(f=>f.id===cur.id);
   const originToy=cur.toy??mix?.toy??species[from?.from]?.toy;
   const recipeState=game.recipeState(g,cur);
   leftPage='<div class="grimoire-portrait-frame">'+filigreeCorners()+
    art(cur.assetId,'sprite grimoire-hero-sprite',false,{hidden:!shown,decorative:false})+
   '</div>'+
   '<div class="grimoire-detail-head"><div><small>'+(shown?cur.englishName:'Undiscovered')+'</small><h3>'+(shown?cur.name:'未発見のトイメル')+'</h3></div><span class="grimoire-state-stamp">'+(shown?(bookTab==='wild'?'野生観察済み':state):'未発見')+'</span></div>'+
   (shown?speciesMeta(cur):'<p class="grimoire-muted">探索や覚醒、進化を通じて出会いましょう。</p>')+
   '<div class="grimoire-detail-body">'+
    (details?'<p><b>外見：</b>'+cur.appearance+'</p><p><b>生態：</b>'+cur.ecology+'</p>':'')+
    (owned?'<p><b>性格：</b>'+cur.personality+' ／ '+cur.growthType+' ／ 好物：'+materials[cur.favorite].name+'</p><p><b>行動傾向：</b>'+cur.behaviorTendencies.join('、')+'</p>':'')+
    (shown&&originToy?'<p><b>原型玩具：</b>'+toys[originToy].name+'</p>':'')+
    (shown&&cur.cost?recipeDetails(cur,['条件判明','覚醒済み'].includes(recipeState)):'')+
    (owned&&from?'<p><b>進化元：</b>'+species[from.from].name+'</p>':'')+
    (owned&&paths.length?paths.map(e=>'<p><b>進化先：</b>'+species[e.to].name+'（'+game.evolutionConditions(e)+'）</p>').join(''):'')+
    (owned&&mix?'<p><b>夢融合：</b>'+mix.donors.join('×')+' ／ R'+mix.rank+'</p>'+cost(mix.cost,false):'')+
   '</div>';
  }
 } else if(bookTab==='toys'){
  const list=Object.values(toys);
  const cur=list.find(t=>t.id===bookSelected)??list[0];
  bookSelected=cur.id;
  items=list.map(t=>{
   const known=g.catalog.toys.includes(t.id);
   return '<button type="button" class="grimoire-sticker'+(t.id===bookSelected?' is-selected':'')+(known?'':' is-unknown')+'" data-act="bookPick" data-arg="'+t.id+'">'+
    art(t.assetId,'sprite sticker-art',false,{lazy:true,hidden:!known,decorative:true})+
    '<span>'+(known?t.name:'未発見')+'</span>'+
   '</button>';
  });
  const known=g.catalog.toys.includes(cur.id);
  const candidates=Object.values(species).filter(s=>s.toy===cur.id).map(s=>s.name);
  const mixes=fusion.filter(f=>f.toy===cur.id).map(f=>species[f.id].name);
  leftPage='<div class="grimoire-portrait-frame">'+filigreeCorners()+art(cur.assetId,'sprite grimoire-hero-sprite',false,{hidden:!known,decorative:false})+'</div>'+
   '<div class="grimoire-detail-head"><div><small>'+cur.family+' · 適性 '+cur.tendency+'</small><h3>'+(known?cur.name:'未発見の玩具')+'</h3></div><span class="grimoire-state-stamp">'+(known?'発見済み':'未発見')+'</span></div>'+
   '<div class="grimoire-detail-body"><p><b>入手先：</b>'+toyOrigin(cur.id)+'</p>'+
   (known?'<p><b>外見：</b>'+cur.appearance+'</p><p><b>入手難易度：</b>'+cur.acquisitionDifficulty+'</p><p><b>通常覚醒：</b>'+candidates.join('、')+'</p>'+(mixes.length?'<p><b>夢融合：</b>'+mixes.join('、')+'</p>':''):'<p class="grimoire-muted">探索で宝箱や玩具地点を調べて見つけましょう。</p>')+'</div>';
 } else if(bookTab==='materials'){
  const list=Object.values(materials);
  const cur=list.find(m=>m.id===bookSelected)??list[0];
  bookSelected=cur.id;
  items=list.map(m=>{
   const known=g.catalog.materials.includes(m.id);
   return '<button type="button" class="grimoire-sticker is-mat'+(m.id===bookSelected?' is-selected':'')+(known?'':' is-unknown')+'" data-act="bookPick" data-arg="'+m.id+'">'+
    art(m.assetId,'sprite sticker-art',false,{lazy:true,hidden:!known,decorative:true})+
    '<span>'+(known?m.name:'未登録')+'</span>'+
   '</button>';
  });
  const known=g.catalog.materials.includes(cur.id);
  leftPage='<div class="grimoire-portrait-frame is-compact">'+filigreeCorners()+art(cur.assetId,'sprite grimoire-hero-sprite',false,{hidden:!known,decorative:false})+'</div>'+
   '<div class="grimoire-detail-head"><div><small>'+cur.type+' · '+star(cur.rarity)+'</small><h3>'+(known?cur.name:'未登録の素材')+'</h3></div><span class="grimoire-state-stamp">所持 ×'+game.owns(g,cur.id)+'</span></div>'+
   '<div class="grimoire-detail-body"><p><b>入手先：</b>'+origin(cur.id)+'</p>'+
   (known?'<p><b>特徴：</b>'+cur.appearance+'</p><p><b>説明：</b>'+cur.desc+'</p><p><b>用途：</b>'+materialUses(cur.id).join('、')+'</p>':'<p class="grimoire-muted">探索や報酬で入手すると詳細が記されます。</p>')+'</div>';
 } else if(bookTab==='recipes'){
  const list=Object.values(species).filter(s=>s.cost);
  const cur=list.find(s=>s.id===bookSelected)??list[0];
  bookSelected=cur.id;
  items=list.map(s=>{
   const st=game.recipeState(g,s);
   return '<button type="button" class="grimoire-row-card'+(s.id===bookSelected?' is-selected':'')+'" data-act="bookPick" data-arg="'+s.id+'">'+
    '<b>'+(st==='未発見'?'未発見のレシピ':s.name)+'</b><small>'+toys[s.toy].name+' · '+st+'</small>'+
   '</button>';
  });
  const st=game.recipeState(g,cur);
  leftPage='<div class="grimoire-portrait-frame is-compact">'+filigreeCorners()+art(cur.assetId,'sprite grimoire-hero-sprite',false,{hidden:st==='未発見'||!g.catalog.species.includes(cur.id),decorative:true})+'</div>'+
   '<div class="grimoire-detail-head"><div><small>'+toys[cur.toy].name+'</small><h3>'+(st==='未発見'?'未発見のレシピ':cur.name)+'</h3></div><span class="grimoire-state-stamp">'+st+'</span></div>'+
   '<div class="grimoire-detail-body">'+(st==='未発見'?'<p class="grimoire-muted">対応する原型玩具を見つけると候補が記されます。</p>':recipeDetails(cur,st!=='候補判明'))+'</div>';
 } else if(bookTab==='evolution'){
  const cur=evolution.find(e=>e.to===bookSelected)??evolution[0];
  bookSelected=cur.to;
  items=evolution.map(e=>'<button type="button" class="grimoire-row-card'+(e.to===bookSelected?' is-selected':'')+'" data-act="bookPick" data-arg="'+e.to+'"><b>'+species[e.from].name+' → '+species[e.to].name+'</b><small>'+(g.catalog.evolution.includes(e.to)?'進化記録あり':'未達成')+'</small></button>');
  leftPage='<div class="grimoire-evo-pair">'+art(species[cur.from].assetId,'sprite',false,{decorative:true})+'<span>→</span>'+art(species[cur.to].assetId,'sprite',false,{hidden:!g.catalog.evolution.includes(cur.to),decorative:true})+'</div>'+
   '<div class="grimoire-detail-head"><div><small>進化の記録</small><h3>'+species[cur.from].name+' → '+species[cur.to].name+'</h3></div><span class="grimoire-state-stamp">'+(g.catalog.evolution.includes(cur.to)?'記録済み':'未達成')+'</span></div>'+
   '<div class="grimoire-detail-body"><p><b>条件：</b>'+game.evolutionConditions(cur)+'</p>'+cost(cur.cost,false)+'</div>';
 } else if(bookTab==='fusion'){
  const cur=fusion.find(f=>f.id===bookSelected)??fusion[0];
  bookSelected=cur.id;
  items=fusion.map(f=>'<button type="button" class="grimoire-row-card'+(f.id===bookSelected?' is-selected':'')+'" data-act="bookPick" data-arg="'+f.id+'"><b>'+(g.catalog.fusion.includes(f.id)?species[f.id].name:'未検証の夢融合')+'</b><small>'+f.donors.join(' × ')+' · R'+f.rank+'</small></button>');
  const known=g.catalog.fusion.includes(cur.id);
  leftPage='<div class="grimoire-portrait-frame is-compact">'+filigreeCorners()+art(species[cur.id].assetId,'sprite grimoire-hero-sprite',false,{hidden:!known,decorative:true})+'</div>'+
   '<div class="grimoire-detail-head"><div><small>'+cur.donors.join(' × ')+' · 研究ランク '+cur.rank+'</small><h3>'+(known?species[cur.id].name:'未検証の夢融合')+'</h3></div><span class="grimoire-state-stamp">'+(known?'検証済み':'未検証')+'</span></div>'+
   '<div class="grimoire-detail-body"><p>融合元の個体は消滅せず研究所に残ります。</p>'+(known?cost(cur.cost,false):'<p class="grimoire-muted">夢融合を行うと記録が開示されます。</p>')+'</div>';
 } else if(bookTab==='areas'){
  const cur=areas.find(a=>String(a.id)===String(bookSelected))??areas[0];
  bookSelected=String(cur.id);
  items=areas.map(a=>'<button type="button" class="grimoire-row-card'+(String(a.id)===String(bookSelected)?' is-selected':'')+'" data-act="bookPick" data-arg="'+a.id+'"><b>'+a.name+'</b><small>'+game.regionStatus(g,a.id)+'</small></button>');
  leftPage='<div class="grimoire-area-thumb">'+art('area-'+cur.id,'',false,{decorative:true,fallbackHtml:areaBackdropSvg(cur.id)})+'</div>'+
   '<div class="grimoire-detail-head"><div><small>'+cur.aff+'の記憶</small><h3>'+cur.name+'</h3></div><span class="grimoire-state-stamp">'+game.regionStatus(g,cur.id)+'</span></div>'+
   '<div class="grimoire-detail-body">'+researchChecklist(cur.id)+(g.done.includes(cur.id)?'<p>'+regionalResearch[cur.id].maintenance+'</p>':'')+button('地域の詳細を見る','region',cur.id,'brass-btn')+'</div>';
 }

 const isListGrid=['recipes','evolution','fusion','areas'].includes(bookTab);
 return '<main class="grimoire-stage stage-root'+(isFinal('fg-book-props')?' has-fg-book-props':'')+'">'+
  '<div class="stage-layer layer-bg">'+art('scene-book','grimoire-bg-art',false,{decorative:true,fallbackHtml:bookBackdropSvg()})+'</div>'+
  '<div class="stage-layer layer-fg grimoire-props-fg" aria-hidden="true">'+optionalArt('fg-book-props','fg-book-props-layer')+'</div>'+
  '<div class="stage-layer layer-hud grimoire-hud">'+
   '<header class="grimoire-topbar">'+
    '<div class="ritual-title-cluster">'+
     '<button type="button" class="icon-circle-btn ritual-back-btn" data-act="nav" data-arg="lab" title="研究所へ戻る" aria-label="研究所へ戻る">'+svgIcon('back','ico')+'</button>'+
     '<div class="ritual-title-banner"><span class="ritual-kicker">Research Grimoire</span><h2>トイメルの研究図鑑</h2></div>'+
    '</div>'+
    '<div class="grimoire-top-tools">'+
     '<span class="hud-chip">'+svgIcon('book','ico')+'総達成率 <b>'+totalPct+'%</b></span>'+
     '<span class="hud-chip">'+bookKinds[tabIndex][1]+' <b>'+g.catalog[bookTab].length+'</b> / '+counts[tabIndex]+'</span>'+
     '<div class="grimoire-goal-select">'+select('target-species',[['','収集目標：なし'],...Object.values(species).map(s=>[s.id,'目標：'+s.name])],g.target??'','収集目標')+'</div>'+
     getFullscreenButtonMarkup('bar')+
    '</div>'+
   '</header>'+
   '<div class="grimoire-desk">'+
    '<nav class="grimoire-bookmarks" aria-label="図鑑カテゴリ">'+
     bookKinds.map(([id,label,ico])=>'<button type="button" class="bookmark-tab'+(id===bookTab?' is-active':'')+'" data-act="bookTab" data-arg="'+id+'">'+svgIcon(ico,'ico')+'<span>'+label+'</span></button>').join('')+
    '</nav>'+
    '<div class="grimoire-spread">'+
     '<section class="grimoire-page grimoire-left" aria-label="詳細ページ">'+leftPage+collectionGoalDetails()+'</section>'+
     '<div class="grimoire-spine" aria-hidden="true"></div>'+
     '<section class="grimoire-page grimoire-right book-scroll" aria-label="一覧ページ">'+
      (bookTab==='wild'&&g.legacyWildAreas.length?'<div class="grimoire-legacy-note">旧版の地域観察記録：'+g.legacyWildAreas.map(i=>areas[i].name).join('、')+'</div>':'')+
      '<div class="'+(isListGrid?'grimoire-row-grid':'grimoire-sticker-grid')+'">'+items.join('')+'</div>'+
     '</section>'+
    '</div>'+
   '</div>'+
  '</div>'+
 '</main>';
}

/* ==========================================================================
   13. PARCHMENT RESEARCH NOTEBOOK (quest)
   ========================================================================== */
function quest(){
 const doneCount=g.claimed.length;
 return heading('研究課題 — ティティの研究ノート','課題を達成して報酬を受け取ると研究ポイントが加算されます。',
  '<span class="hud-chip">'+svgIcon('quest','ico')+'達成 <b>'+doneCount+'</b> / '+missions.length+'</span>')+
 '<div class="ledger-grid">'+missions.map(m=>{
  const done=g.claimed.includes(m.id), progress=Math.min(m.n,game.missionProgress(g,m)), ready=!done&&progress>=m.n;
  return '<article class="ledger-card paper'+(done?' is-done':ready?' is-ready':'')+'"'+(done?' aria-label="'+escape(m.title)+'（達成済み）"':'')+'>'+
   '<div class="ledger-main">'+
    '<div class="ledger-head"><h3>'+m.title+(done?'<span class="sr-only">（達成済み）</span>':'')+'</h3><span class="ledger-stamp '+(done?'is-done':ready?'is-ready':'')+'">'+(done?'達成済み':ready?'達成・受取可':progress+' / '+m.n)+'</span></div>'+
    '<p class="ledger-desc">'+m.desc+'</p>'+
    meter(progress,m.n)+
    '<div class="ledger-reward">'+gift(m.reward)+' <span class="ledger-rp">研究 +'+m.rp+' pt</span></div>'+
   '</div>'+
   '<div class="ledger-action">'+
    (done?'<span class="wax-seal" aria-hidden="true">'+(isFinal('ui-wax-seal')?art('ui-wax-seal','sprite wax-seal-art',false,{decorative:true}):svgIcon('seal','ico'))+'</span>':button('報酬を受取','claim',m.id,'primary',!ready))+
   '</div>'+
  '</article>';
 }).join('')+'</div>';
}

/* ==========================================================================
   14. VELVET TREASURE BOX & MATERIAL CABINET (bag)
   ========================================================================== */
function bag(){
 const known=Object.values(materials).filter(m=>g.catalog.materials.includes(m.id));
 const records='<details class="cabinet-drawer"><summary>'+svgIcon('quest','ico')+'<span>重要な研究記録（'+g.important.length+'件）</span></summary>'+
  (g.important.length?'<div class="row cabinet-pills">'+g.important.map(s=>pill(escape(s))).join('')+'</div>':'<p class="muted">まだ記録がありません。</p>')+'</details>';
 const toyBox='<details class="cabinet-drawer"><summary>'+svgIcon('repair','ico')+'<span>保管中の原型玩具（'+g.toys.length+'個）</span></summary>'+
  (g.toys.length?'<div class="row cabinet-pills">'+g.toys.map(t=>pill(subject(toys[t.id].assetId,toys[t.id].name)+(t.fixed?' · 修復済':''))).join('')+'</div>':'<p class="muted">保管中の原型玩具はありません。</p>')+'</details>';
 return heading('持ち物 — 宝石箱と素材棚','集めた素材・原型玩具・重要な研究記録を一覧できます。',
  '<span class="hud-chip">'+svgIcon('bag','ico')+'発見素材 <b>'+known.length+'</b> / '+Object.keys(materials).length+'</span>')+
 '<div class="cabinet-top ornate-panel">'+records+toyBox+'</div>'+
 '<div class="cabinet-grid">'+known.map(m=>{
  const qty=game.owns(g,m.id);
  return '<article class="cabinet-cell ornate-panel'+(qty===0?' is-empty':'')+'">'+
   '<div class="cabinet-cell-head">'+
    '<div class="cabinet-gem-frame">'+art('material-'+m.id,'sprite cabinet-mat-sprite',false,{lazy:true,decorative:true})+'</div>'+
    '<div class="cabinet-cell-title"><h3>'+m.name+'</h3><small>'+m.type+' · '+star(m.rarity)+'</small></div>'+
    '<span class="cabinet-qty">×'+qty+'</span>'+
   '</div>'+
   '<details class="cabinet-detail"><summary>説明・入手先</summary><p>'+m.desc+'</p><small>'+origin(m.id)+'</small></details>'+
  '</article>';
 }).join('')+'</div>';
}

/* ==========================================================================
   15. GRAND FAIRY-TALE RECITAL HALL (contest)
   ========================================================================== */
function contest(){
 const p=g.pets.find(x=>String(x.uid)===contestPet)??g.pets[0], s=species[p.id];
 const themes=['rose','crystal','moon'];
 return heading('コンテスト — 夢色の発表会','部門ごとのテーマに合うトイメルを舞台へ送り出しましょう。')+
 '<section class="contest-banner ornate-panel">'+filigreeCorners()+
  '<div class="contest-pet-preview">'+art(s.assetId,'sprite contest-pet-sprite',false,{decorative:true})+'</div>'+
  '<div class="contest-pet-select">'+
   '<label class="ritual-select-label"><span>参加するトイメル</span>'+select('contest-pet',g.pets.map(x=>[x.uid,x.name+'（'+species[x.id].attr+' · Lv.'+game.level(x)+' · 親密度'+x.bond+'）']),p.uid,'参加するトイメル')+'</label>'+
   statline(game.values(p))+
  '</div>'+
 '</section>'+
 '<div class="contest-stages">'+game.contests.map((c,i)=>
  '<article class="contest-card ornate-panel is-'+themes[i]+'">'+filigreeCorners()+
   '<div class="contest-card-head"><div><small>テーマ：'+c.attr+'属性</small><h3>'+c.name+'</h3></div><span class="contest-forecast">見込み <b>'+game.contestScore(p,c)+'</b>点</span></div>'+
   '<p class="muted contest-criteria">審査：'+c.stats.map(k=>stats[k]).join('・')+'・親密度</p>'+
   '<div class="contest-tiers">'+[false,true].map(advanced=>{
    const r=advanced?c.advanced:c, won=(advanced?g.advancedWins:g.wins).includes(i);
    const best=g.bestScores[i+':'+Number(advanced)];
    return '<div class="contest-tier'+(won?' is-won':'')+'">'+
     '<div class="contest-tier-head"><strong>'+(advanced?'上級審査':'通常審査')+'</strong><span>合格 '+r.threshold+'点 ／ 最高 '+(best??'—')+'</span></div>'+
     (won?'<div class="contest-title-ribbon">'+svgIcon('contest','ico')+'称号「'+r.title+'」</div>':'<small class="contest-prize">初回報酬：'+gift(r.reward)+(r.toy?'、'+subject(toys[r.toy].assetId,toys[r.toy].name):'')+'</small>')+
     button(advanced?'上級審査に参加':'通常審査に参加','contest',i+':'+Number(advanced),advanced?'violet':'primary',advanced&&!g.wins.includes(i))+
     (advanced&&!g.wins.includes(i)?'<small class="muted">通常審査に合格すると解放</small>':'')+
    '</div>';
   }).join('')+'</div>'+
  '</article>').join('')+'</div>';
}

/* ==========================================================================
   ROUTER & RENDER PIPELINE
   ========================================================================== */
function storyScreen(){
 cachedLifeCandidates=getAvailableLifeStories(storyEngine,{screen:'lab',unbounded:true});
 const activePhen=getAllActivePhenomena();
 v33CachedObservable=scanObservablePhenomena(g,{simStory:sim.story,simEnabled:settings.simEnabled,activePhenomena:activePhen}).filter(o=>!o.alreadyObserved);
 return renderStoryJournalScreen(g,storyEngine,{
  selectedChapterId:storyChapterId||null,
  journalTab:storyJournalTab,
  albumCategory:storyAlbumCategory,
  albumPetUid:storyAlbumPetUid,
  lifeCandidates:cachedLifeCandidates,
  lifeCategory:storyLifeCategory,
  lifePage:storyLifePage,
  v33FieldId,
  v33TaskId,
  v33PhenomId,
  v33ArchiveSub,
  activePhenomena:activePhen,
  failedArt
 });
}
const sections={lab,map,pets,repair:repairScreen,awaken:awakenScreen,craft:craftScreen,evolve:evolveScreen,fusion:fusionScreen,book,story:storyScreen,quest,contest,bag};
const shellScenes={map:'scene-expedition-atlas',pets:'scene-care',repair:'scene-workbench',craft:'scene-workbench',contest:'scene-contest'};

function render(preserveScroll=true){
 const musicContext=
  screen==='title'||screen==='opening'?'title'
  :screen==='map'&&g?.trip?'map'
  :awakenAnim||screen==='awaken'||screen==='evolve'||screen==='fusion'||(screen==='tutorial'&&g?.toys?.some(t=>t.fixed))?'ritual'
  :screen==='pets'||screen==='book'?'salon'
  :screen==='contest'?'contest'
  :'lab';
 if(musicContext!==audioScreen){audioScreen=musicContext;music(musicContext,settings);}
 document.documentElement.dataset.reduce=String(settings.reduce);
 let html;
 if(awakenAnim)html=awakenCinematicScreen();
 else if(screen==='title')html=title();
 else if(screen==='opening')html=opening();
 else if(screen==='choose')html=starterScreen();
 else if(screen==='tutorial'){
  html=g.toys.some(t=>t.fixed)?awakenScreen(true):'<main class="tutorial stack"><div class="row spread"><span class="ritual-kicker">Tutorial</span><div class="row topbar-right-actions">'+getFullscreenButtonMarkup('bar')+button('タイトル','title','','brass-btn')+'</div></div>'+repairScreen(true)+'</main>';
 }else if(screen==='lab'){
  html=lab();
 }else if(screen==='awaken'){
  html=awakenScreen(false);
 }else if(screen==='map'&&g.trip){
  html=expeditionStage();
 }else if(screen==='book'){
  html=book();
 }else{
  const n=nav.find(n=>n[0]===screen);
  html=shell(n?.[3]>game.rank(g)?heading(n[2],'研究ランク '+n[3]+' で解放')+none('探索先の環境修復、新種の発見、研究課題の報酬で研究ポイントを集めます。'):sections[screen]?.()??lab(),shellScenes[screen]??'');
 }
 const focused=document.activeElement;
 const focusAction=app.contains(focused)&&focused?.dataset.act;
 const focusArg=focused?.dataset?.arg;
 const focusId=app.contains(focused)&&focused?.id;
 const selectors=['.view','.tutorial','.trip-detail','.pet-list','.pet-detail','.book-scroll','.grimoire-left','.ritual-recipe-scroll'];
 const openLoot=preserveScroll&&app.querySelector('.trip-loot')?.open;
 const positions=selectors.map(sel=>app.querySelector(sel)?.scrollTop??0);
 app.innerHTML=html;
 if(openLoot){const loot=app.querySelector('.trip-loot');if(loot)loot.open=true;}
 if(preserveScroll)selectors.forEach((sel,i)=>{const el=app.querySelector(sel);if(el)el.scrollTop=positions[i];});
 if(focusId)document.getElementById(focusId)?.focus({preventScroll:true});
 else if(focusAction){
  [...app.querySelectorAll('[data-act]')].find(el=>el.dataset.act===focusAction&&el.dataset.arg===focusArg&&!el.disabled)?.focus({preventScroll:true});
 }
 const simScreen=awakenAnim?'awaken':(screen==='map'&&g?.trip?'expedition':screen);
 try{sim.syncContext(g,simScreen,app);}catch(err){console.error('[sim.syncContext]',err);}
 if(simScreen==='lab'&&settings.simEnabled)syncLabResidentNodes();
 renderPwaOverlay();
 ensureDebugDrawer();
}

function ensureDebugDrawer(){
 let el=document.getElementById('sim-debug');
 if(!settings.debugPanel){if(el)el.hidden=true;return;}
 if(!el){
  el=document.createElement('aside');
  el.id='sim-debug';
  el.className='sim-debug-drawer';
  el.innerHTML='<div class="sim-debug-bar"><strong>Ver.3.0.2 Sim Debug</strong><div class="sim-debug-btns"><button type="button" data-simdbg="pause">一時停止/再開</button><button type="button" data-simdbg="step">+1秒</button><button type="button" data-simdbg="seed">Seed=42</button><button type="button" data-simdbg="phenom">現象発生</button><button type="button" data-simdbg="close">閉じる</button></div></div><pre class="sim-debug-pre"></pre>';
  el.addEventListener('click',e=>{
   const cmd=e.target.closest('[data-simdbg]')?.dataset.simdbg;
   if(!cmd)return;
   if(cmd==='pause')sim.clock.setPaused(!sim.clock.paused);
   else if(cmd==='step')sim.stepSimulation(10,0.1);
   else if(cmd==='seed')sim.setSeed(42);
   else if(cmd==='phenom')sim.triggerDebugPhenomenon();
   else if(cmd==='close'){settings.debugPanel=false;sim.configure(settings);persistSettings();el.hidden=true;}
   sim._renderDebugPanel();
  });
  document.body.appendChild(el);
 }
 el.hidden=false;
 sim.attachDebugPanel(el);
}

function settingsDialog(){
 const smartphonePwa=isSmartphonePwa();
 const fsHint=smartphonePwa
  ?'ホーム画面のアプリモード（横画面・全画面）で起動中です。'
  :isStandaloneWebApp()
   ?'ホーム画面のWebアプリ全画面モードで起動中です。'
   :(!isFullscreenSupported()&&isIosDevice()
    ?'iPhoneではSafariの共有メニューから「ホーム画面に追加」すると全画面で遊べます。'
    :'全画面表示と通常表示をいつでも切り替えられます。');
 const fsBtnHtml=shouldShowFullscreenButton()?getFullscreenButtonMarkup('dialog'):'';
 const offlineSummary=!pwaState.online
  ?'オフライン動作中'
  :pwaState.artTotal>0
   ?(pwaState.offlineReady
    ?'オフライン対応完了（公式画像 '+pwaState.artCached+' / '+pwaState.artTotal+'）'
    :'オフライン素材を準備中（'+pwaState.artCached+' / '+pwaState.artTotal+'）')
   :'オンライン接続中';
 const pwaVersionText=pwaState.version?'（'+escape(pwaState.version)+'）':'';
 const pwaActions=[
  !(pwaState.installed||pwaState.installMode==='installed')
   ?'<button type="button" class="btn plain" data-pwa-act="install">アプリとしてインストール</button>'
   :'',
  pwaState.updateAvailable
   ?'<button type="button" class="btn primary" data-pwa-act="'+(screen==='title'?'applyUpdate':'titleAndUpdate')+'">'+(screen==='title'?'今すぐ更新を反映':'タイトルへ戻って更新')+'</button>'
   :'',
  '<button type="button" class="btn plain" data-pwa-act="checkUpdate"'+(pwaState.checkingUpdate?' disabled':'')+'>'+(pwaState.checkingUpdate?'確認中…':'アップデート確認')+'</button>'
 ].filter(Boolean).join('');
 const body='<div class="fs-setting-row"><div><strong>画面表示</strong><small class="muted">'+fsHint+'</small></div>'+fsBtnHtml+'</div>'+
 '<div class="pwa-setting-box"><div class="pwa-setting-head"><strong>アプリ・アップデート</strong><span class="pwa-version-chip">'+(pwaState.installed?'PWAアプリ':'ブラウザー版')+pwaVersionText+'</span></div><small class="muted">'+offlineSummary+'</small><div class="row pwa-setting-actions">'+pwaActions+'</div></div>'+
 '<div class="divider"></div>'+
 '<label>BGM <output>'+settings.music+'%</output><input type="range" id="music" min="0" max="100" value="'+settings.music+'"></label><label>効果音 <output>'+settings.sfx+'%</output><input type="range" id="sfx" min="0" max="100" value="'+settings.sfx+'"></label>'+
 '<label class="row"><input type="checkbox" id="mute" '+(settings.mute?'checked':'')+'>音をミュートする</label><label class="row"><input type="checkbox" id="reduce" '+(settings.reduce?'checked':'')+'>演出を軽減する</label>'+
 '<div class="divider"></div>'+
 '<label class="row"><input type="checkbox" id="simEnabled" '+(settings.simEnabled?'checked':'')+'>トイメルの自律生活を有効にする</label>'+
 '<label class="row"><input type="checkbox" id="simAudio" '+(settings.simAudio?'checked':'')+'>自律行動の小さな効果音を鳴らす</label>'+
 '<div class="row sim-setting-selects"><label>環境演出'+select('envIntensity',[['low','ひかえめ'],['normal','標準'],['high','華やか']],settings.envIntensity,'環境演出の強度')+'</label><label>粒子量'+select('particleDensity',[['low','少なめ'],['normal','標準'],['high','多め']],settings.particleDensity,'パーティクル量')+'</label></div>'+
 '<label class="row"><input type="checkbox" id="debugPanel" '+(settings.debugPanel?'checked':'')+'>開発用シミュレーション監視パネルを表示</label>'+
 '<div class="divider"></div><p class="muted">進行はこの端末に自動保存されます。ブラウザー版とアプリ版の間でセーブを移す際は書き出し・読み込みをご利用ください。</p><div class="row">'+button('セーブを書き出す','export','','plain',!g)+button('セーブを読み込む','import','','plain')+(storageGet(game.LEGACY_BACKUP)?button('旧v1セーブを書き出す','exportLegacy',1):'')+(storageGet(game.VERSION2_BACKUP)?button('移行前のVer.2.0を書き出す','exportLegacy',2):'')+'</div>';
 popup('設定',body);
}
function newGame(){
 close();storyEngine.resetTransient();renderStoryLayer({active:false});
 g=game.fresh();ensureSimState(g);ensureStoryState(g);ensureV33State(g);sim.bindGameState(g);storyEngine.bindContext({g,simStory:sim.story,simEnabled:settings.simEnabled});
 sim.setObservedLabPet?.(null);labInteraction=null;petId=null;ownFilter='';donors=['',''];fusionToy='';contestPet='';bookSelected='';storyChapterId='';storyJournalTab='chapters';storyAlbumCategory='all';storyAlbumPetUid=null;cachedLifeCandidates=[];cachedMapEcoCandidates=[];cachedExpEcoCandidates=[];storyLifeCategory='all';storyLifePage=1;v33FieldId='L';v33TaskId=null;v33PhenomId=null;v33ArchiveSub='records';v33CachedObservable=[];pendingReturnToast='';
 save();resume();
}
function changed(){save();render();}
function celebration(p,verb){
 const s=species[p.id];
 sound(s.rarity>=4||verb==='夢融合'||verb==='進化'?'rare':'magic',settings);
 popup(verb+'！ '+s.name,art('species-'+p.id,'portrait sprite-stage flash',false)+speciesMeta(s)+statline(game.values(p)),button('つづける','close','','primary'));
}
function finishExpedition(forced=false){
 close();
 const preReturnContext=g?.trip?{
  areaId:g.trip.index,
  repairUserUid:g.trip.repairUser??null,
  tripPartyUids:Array.isArray(g.party)?[...g.party]:[]
 }:null;
 const result=game.returnLab(g,forced);
 if(!result)return;
 if(result.newGoal&&preReturnContext){
  recordAreaRestorationHistory(g,preReturnContext);
 }
 sim.onGameEvent('returnLab',{result});
 syncPostGameUnlock(g);
 if(!forced&&preReturnContext&&Number.isInteger(preReturnContext.areaId)){
  recordV33GameplayObs({
   dedupeKey:'return:'+g.step+':'+preReturnContext.areaId,
   kind:'returnLab',
   areaId:preReturnContext.areaId,
   phase:game.phase(g),
   petUids:preReturnContext.tripPartyUids,
   summary:result.a.name+'の探索から帰還し、再生後の地域の様子と仲間たちの歩みを記録した。'
  });
 }
 save();route('lab');
 storyEngine.bindContext({g,simStory:sim.story,simEnabled:settings.simEnabled,screen:'lab'});
 const storyStarted=storyEngine.evaluateTriggers({
  screen:'lab',
  trigger:'returnLab',
  triggerPayload:{
   result,
   repairUserUid:preReturnContext?.repairUserUid??null,
   tripPartyUids:preReturnContext?.tripPartyUids??null
  }
 });
 if(storyStarted){
  const records=result.records.map(id=>regionalResearch[result.a.id].required.find(r=>r.id===id).name);
  pendingReturnToast=result.ending
   ?'世界に夢の光が戻りました！ 持ち帰り素材と記録を研究所へ収めました。'
   :result.a.name+'の環境修復が確定しました！'+(records.length?'（新規研究：'+records.join('・')+'）':'');
  return;
 }
 const titleText=result.ending?'エンディング　夢が帰る場所':result.newGoal?'環境修復完了':result.forced?'強制帰還':'探索の成果';
 const records=result.records.map(id=>regionalResearch[result.a.id].required.find(r=>r.id===id).name);
 const summaryLines=[result.newGoal?'ティティ「'+result.a.line+'」':'',
  result.count?'調査 '+result.count+'地点 ／ 経験値 +'+result.xp+' ／ 親密度 +'+result.bond+' ／ 有効探索 '+Number(result.credit)+'回':'有効な成果がないため、経験値・親密度・有効探索回数の加算はありません。',
  result.canceledRepair?'未確定の修復は取り消し、予約した素材を返却しました。':'',
  result.ending?'世界に夢の光が戻りました。研究と収集はこれからも続けられます。':''];
 const detail=[Object.keys(result.rewards).length?'持ち帰り素材 '+gift(result.rewards):'',
  result.toys.length?'原型玩具 '+result.toys.map(t=>subject(toys[t.id].assetId,toys[t.id].name)).join('・'):'',
  result.observed?'野生観察 '+species[result.observed].name:'',
  records.length?'新規研究 '+records.join('・'):''];
 const returnSe=result.ending?'rare':result.newGoal?'goal':result.forced?'cancel':'reward';
 announce(titleText,summaryLines.filter(Boolean).join('<br>')+(detail.some(Boolean)?'<br>'+detail.filter(Boolean).join('<br>'):''),returnSe,result.ending?'event-ending':'');
}
const actions={
 new(){if(g||invalidSave)popup('最初から遊ぶ','<p>現在のセーブデータを上書きします。</p>',button('キャンセル','close')+button('上書きしてはじめる','newConfirm','','primary'));else newGame();},
 newConfirm:newGame,
 continue(){if(g)resume();},
 ackMigration(){g.migrationNotice=null;close();save();},
 title(){storyEngine.resetTransient();renderStoryLayer({active:false});route('title');},
 help(){popup('遊び方','<ol><li>眠った玩具を修復し、素材を研究台に置いて覚醒させます。</li><li>探索で地図の隣接する地点を選び、行動力を使って調査します。</li><li>見つけたものを研究所に持ち帰り、育成して別のルートを試しましょう。</li><li>環境を修復して帰還すると、次のエリアへ進めます。</li><li>研究所の「物語・日誌」から全8章の進行確認とイベント回想を行えます。</li></ol>');},
 settings:settingsDialog,close,
 next(){if(game.advanceOpening(g)){save();if(g.stage==='choose')resume();else render();}},
 pick(id){const s=species[id];if(!starters.includes(id))return;popup(toys[s.toy].name,art('toy-'+s.toy,'portrait sprite-stage',false)+'<p>'+s.name+'の夢の核が眠っています。</p>',button('選び直す','close')+button('この玩具を選ぶ','pickConfirm',id,'primary'));},
 pickConfirm(id){game.choose(g,id);close();save();resume();storyEngine.evaluateTriggers({screen:'tutorial',trigger:'chooseConfirm',triggerPayload:{starterId:id}});},
 nav(id){if(!Object.hasOwn(sections,id))return;if(g.trip&&id!=='map'){toast('研究所の設備は帰還後に使えます。');return;}route(id);},
 storyChapter(id){storyChapterId=id;render();},
 storyTab(id){storyJournalTab=id;render();},
 storyReplay(id){if(!storyEngine.startReplay(id))toast('この物語はまだ回想できません。');},
 storyLifeStart(idx){
  const cand=cachedLifeCandidates[Number(idx)];
  if(!cand||!startLifeStoryCandidate(storyEngine,cand))toast('いまはこの物語を開けませんでした。');
 },
 mapEcoStart(idx){
  const cand=cachedMapEcoCandidates[Number(idx)];
  if(!cand||!startLifeStoryCandidate(storyEngine,cand))toast('いまはこの観察記録を開けませんでした。');
 },
 expEcoStart(idx){
  const cand=cachedExpEcoCandidates[Number(idx)];
  if(!cand||!startLifeStoryCandidate(storyEngine,cand))toast('いまはこの観察記録を開けませんでした。');
 },
 v33LifeCat(id){storyLifeCategory=id||'all';storyLifePage=1;render();},
 v33LifePage(p){storyLifePage=Math.max(1,Number(p)||1);render();},
 v33Field(id){v33FieldId=id||'L';v33TaskId=null;render();},
 v33Task(id){v33TaskId=id||null;render();},
 v33SelectTask(id){
  if(setSelectedResearchTask(g,id||null)){sound('slot',settings);changed();toast(id?'観察対象に設定しました。':'観察対象を解除しました。');}
 },
 v33ConfirmTask(id){
  const res=confirmResearchTask(g,id,{simStory:sim.story,simEnabled:settings.simEnabled});
  if(!res.ok){sound('notice',settings);toast('まだ成果確認の条件を満たしていません。');return;}
  sound('goal',settings);changed();
  const achNote=res.newAchievements?.length?('（功績「'+res.newAchievements[0].title+'」獲得）'):'';
  toast('高度研究「'+res.task.title+'」の成果をまとめました！'+achNote);
 },
 v33ObserveNow(){
  const res=recordObservation(g,{
   dedupeKey:'manual_lab:'+g.step+':'+game.phase(g)+':'+(g.party||[]).join(','),
   kind:'coplay',
   areaId:null,
   phase:game.phase(g),
   petUids:g.party||[],
   isFreeObservation:true,
   summary:'星屑工房で'+((g.party||[]).map(u=>g.pets.find(p=>p.uid===u)?.name).filter(Boolean).join('・')||'仲間たち')+'の様子をじっくり観察し、日誌へ書き留めた。'
  },{simStory:sim.story,simEnabled:settings.simEnabled});
  if(res.duplicate){toast('この時間帯の工房観察はすでに記録済みです。探索や育成・休息のあとにまた観察しましょう。');return;}
  sound('care',settings);changed();
  toast(res.notices?.[0]||'いまの星屑工房の様子を観察記録へ収めました。');
 },
 v33MapObserve(id){
  const aId=Number(id);
  if(!Number.isInteger(aId)||!areas[aId])return;
  const phase=g.trip?.phase??game.phase(g);
  const res=recordObservation(g,{
   dedupeKey:'manual_area:'+g.step+':'+aId+':'+phase+':'+(g.party||[]).join(','),
   kind:'explore',
   areaId:aId,
   phase,
   petUids:g.party||[],
   isFreeObservation:true,
   summary:areas[aId].name+'（'+phases[phase]+'）の再生後の様子を現地で観察・記録した。'
  },{simStory:sim.story,simEnabled:settings.simEnabled});
  if(res.duplicate){toast('この地点・時間帯の観察はすでに記録済みです。');return;}
  sound('care',settings);changed();
  toast(res.notices?.[0]||areas[aId].name+'の再生後観察を記録しました。');
 },
 v33Phenomenon(id){v33PhenomId=id||null;render();},
 v33ObservePhenom(idx){
  const cand=v33CachedObservable[Number(idx)];
  if(!cand){toast('観察できる魔法現象が見つかりませんでした。');return;}
  const res=observePhenomenonRecord(g,cand,{simStory:sim.story,simEnabled:settings.simEnabled});
  if(!res.ok){toast(res.duplicate?'この現象はすでに記録済みです。':'記録できませんでした。');return;}
  v33PhenomId=res.defId;sound('rare',settings);changed();
  toast(res.isFirstDiscovery?'魔法現象「'+res.name+'」を図鑑へ初記録しました！':(res.comparisonLogged?'魔法現象「'+res.name+'」の比較観察を記録しました！':'魔法現象「'+res.name+'」を再観察しました。'));
 },
 v33ObserveActivePhenom(defId){
  const act=getAllActivePhenomena().find(p=>p.id===defId);
  if(!act){toast('現在発生中の現象が見つかりませんでした。');return;}
  const evKey=act.eventId||`active:${act.id}:${act.areaId??(g.trip?.index??'lab')}:${Math.floor(act.startedAt||0)}`;
  const res=observePhenomenonRecord(g,{
   defId:act.id,
   eventId:evKey,
   areaId:Number.isInteger(act.areaId)?act.areaId:(g.trip?.index??null),
   phase:g.trip?.phase??game.phase(g),
   summary:act.desc
  },{simStory:sim.story,simEnabled:settings.simEnabled});
  if(!res.ok){toast(res.duplicate?'この現象はすでに記録済みです。':'記録できませんでした。');return;}
  sound('rare',settings);changed();
  toast(res.isFirstDiscovery?'魔法現象「'+res.name+'」を図鑑へ初記録しました！':'魔法現象「'+res.name+'」の観察を記録しました。');
 },
 v33EquipTitle(id){
  if(equipResearchTitle(g,id||null)){sound('slot',settings);changed();toast(id?'称号を設定しました。':'称号表示を外しました。');}
 },
 v33ArchiveSub(id){v33ArchiveSub=id||'records';render();},
 v33StartPostGame(evId){
  if(!evId||storyEngine.isActive())return;
  const ev=storyEngine.getEvent(evId);
  if(!ev){toast('物語が見つかりませんでした。');return;}
  if(storyEngine.startEvent(evId,{mode:'live',triggerPayload:Number.isInteger(ev.areaId)?{areaId:ev.areaId}:{}}))return;
  toast('まだ発生条件を満たしていません。関連する研究や地域観察を進めましょう。');
 },
 storyAlbumCat(id){storyAlbumCategory=id||'all';render();},
 storyAlbumPet(uid){storyAlbumPetUid=uid===''?null:Number(uid);render();},
 openPetAlbum(uid){storyJournalTab='album';storyAlbumCategory='all';storyAlbumPetUid=Number(uid);route('story');},
 storyAlbumReplay(entryId){
  const view=buildMemoryAlbumView(g,{engine:storyEngine,simStory:sim.story,simEnabled:settings.simEnabled});
  const entry=view.entries.find(e=>e.id===entryId);
  if(!entry||!storyEngine.startAlbumReplay(entry))toast('この思い出は回想再生できません。');
 },
 repair(id){
  const t=g.toys.find(t=>t.uid===Number(id));
  if(!game.repair(g,Number(id)))return;
  recordV33GameplayObs({dedupeKey:'repair:'+g.step+':'+t.uid,kind:'repair',petUids:g.party||[],summary:toys[t.id].name+'を丁寧に修復し、夢の核の響きを確かめた。'});
  selection=id;changed();
  announce('修復完了',toys[t.id].name+'が覚醒できる状態になりました。','repair','toy-'+t.id);
 },
 toAwake(id){route('awaken',id);},
 inspectPet(id){petId=id;route('pets');},
 greetLabPet(id){
  const res=sim.greetLabPet(Number(id));
  if(!res){petId=id;route('pets');return;}
  labInteraction={uid:res.pet.uid,petName:res.pet.name,line:res.line,actionLabel:res.actionLabel};
  recordV33GameplayObs({dedupeKey:'lab_greet:'+g.step+':'+res.pet.uid,kind:'lab_greet',petUids:[res.pet.uid],summary:'星屑工房で'+res.pet.name+'に声をかけ、暮らしの仕草を観察した。'});
  save();
  const card=app.querySelector('.ws-note-card');
  if(card){
   const w=card.querySelector('.ws-whisper');
   if(w)w.innerHTML='<b>'+escape(res.pet.name)+'</b>　'+escape(res.line);
   let actRow=card.querySelector('.ws-sim-actions');
   if(!actRow){
    actRow=document.createElement('div');
    actRow.className='ws-sim-actions';
    w?.after(actRow);
   }
   actRow.innerHTML='<small class="ws-sim-state">'+escape(res.actionLabel)+'</small><button type="button" class="ws-sim-detail-btn" data-act="inspectPet" data-arg="'+res.pet.uid+'">詳細・思い出</button>';
  }
 },
 greetWild(id){
  const res=sim.greetWildlife(id);
  if(res){
   recordV33GameplayObs({dedupeKey:'wild:'+g.step+':'+(g.trip?.index??0)+':'+id,kind:'explore',areaId:g.trip?.index??null,phase:g.trip?.phase??game.phase(g),petUids:g.party||[],summary:res.text});
   save();
   toast(res.text);
  }
 },
 pickAwakeToy(id){selection=id;choiceId=null;slots={};render();},
 slotAdd(id){const r=species[choiceId];if(!r?.cost[id]||(slots[id]??0)>=Math.min(game.owns(g,id),r.cost[id]))return;slots[id]=(slots[id]??0)+1;render();},
 slotRemove(id){if((slots[id]??0)<=1)delete slots[id];else slots[id]--;render();},
 slotFill(id){const r=species[id];if(r?.cost&&game.has(g,r.cost)){slots={...r.cost};render();}},
 slotClear(){slots={};render();},
 awaken(id){
  if(awakenAnim)return;
  const item=g.toys.find(t=>t.uid===Number(id));
  const tutorial=g.stage==='tutorial',newEntry=!g.catalog.species.includes(choiceId),p=game.awaken(g,Number(id),choiceId,slots);
  if(!p)return;
  sim.onGameEvent('awaken',{pet:p});
  recordV33GameplayObs({dedupeKey:'awaken:'+p.uid,kind:'awaken',petUids:[p.uid],summary:species[p.id].name+'の'+p.name+'を星屑工房で目覚めさせた。'});
  save();
  const skipMotion=settings.reduce||window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const completeAwaken=(isTut)=>{
   route(isTut?'lab':'awaken');
   if(isTut){
    storyEngine.bindContext({g,simStory:sim.story,simEnabled:settings.simEnabled});
    const started=storyEngine.evaluateTriggers({screen:'lab',trigger:'awaken',triggerPayload:{isStarter:true,pet:p}});
    if(started)return;
   }
   celebration(p,newEntry?'覚醒・新種登録':'覚醒');
  };
  const finish=()=>{
   clearTimeout(awakenAnimTimer);awakenAnimTimer=null;
   const done=awakenAnim;awakenAnim=null;
   completeAwaken(Boolean(done?.tutorial));
  };
  if(skipMotion){completeAwaken(tutorial);return;}
  sound('awaken',settings);
  awakenAnim={tutorial,toyAsset:'toy-'+item.id,speciesAsset:'species-'+p.id,speciesName:species[p.id].name,finish};
  render();
  awakenAnimTimer=setTimeout(finish,2150);
 },
 skipAwaken(){if(awakenAnim)awakenAnim.finish();},
 prepare(id){chosenToy='';prepareRegion(Number(id));},
 depart(id){
  if(game.depart(g,Number(id),chosenToy||null)){
   chosenToy='';close();sim.onGameEvent('depart',{areaId:Number(id)});save();sound('step',settings);render(false);
   storyEngine.bindContext({g,simStory:sim.story,simEnabled:settings.simEnabled});
   storyEngine.evaluateTriggers({screen:'map',trigger:'depart',triggerPayload:{areaId:Number(id)}});
  }else{sound('notice',settings);toast('出発条件を確認してください。');}
 },
 node(id){exploredSelection=id;render();resetScroll('.trip-detail');},
 move(id){
  const result=game.move(g,id);
  if(result==='forced'){finishExpedition(true);return;}
  if(result){
   exploredSelection=null;sound('step',settings);changed();resetScroll('.trip-detail');
   storyEngine.bindContext({g,simStory:sim.story,simEnabled:settings.simEnabled});
   storyEngine.evaluateTriggers({screen:'map',trigger:'move',triggerPayload:{areaId:g.trip?.index,nodeId:id}});
  }
 },
 explore(id){
  const areaId=g.trip?.index;
  const nodeAt=g.trip?.at;
  const phaseAt=g.trip?.phase??game.phase(g);
  const choiceObj=game.choices(g).find(c=>c.kind===id)??null;
  const result=game.exploreAction(g,id);
  if(!result)return;
  sim.onGameEvent('explore',{areaId,result});
  if(Number.isInteger(areaId)){
   const usedSkills=choiceObj?.skill?[choiceObj.skill]:[];
   recordV33GameplayObs({
    dedupeKey:'explore:'+g.step+':'+areaId+':'+nodeAt+':'+id,
    kind:'explore',
    areaId,
    phase:phaseAt,
    petUids:g.party||[],
    skills:usedSkills,
    summary:areas[areaId].name+'の'+areas[areaId].nodes[nodeAt].name+'で「'+(choiceObj?.label||'調査')+'」を実施・観察した。'
   });
  }
  if(result.forced){finishExpedition(true);return;}
  changed();
  storyEngine.bindContext({g,simStory:sim.story,simEnabled:settings.simEnabled});
  const storyStarted=storyEngine.evaluateTriggers({screen:'map',trigger:'explore',triggerPayload:{areaId,result,choice:choiceObj}});
  if(storyStarted){
   if(result.toy)toast('眠った玩具「'+toys[result.toy.id].name+'」を見つけました。');
   else if(result.goal)toast('環境修復を予約しました（通常帰還で確定します）。');
   else if(result.observed)toast('野生の'+species[result.observed].name+'を観察しました。');
   return;
  }
  if(result.toy){announce('眠った玩具を発見','ティティ「こんなところで待っていたんだね。」<br>'+toys[result.toy.id].name+'を見つけました。<br>'+toys[result.toy.id].discoveryText,'toy',isFinal('event-discovery')?'event-discovery':'toy-'+result.toy.id);}
  else if(result.goal){announce('環境修復を予約しました','通常帰還で修復と素材消費が確定します。','goal');}
  else if(result.rest){sound('rest',settings);toast('行動力を６回復し、疲労がやわらぎました。');}
  else if(result.observed){const s=species[result.observed];announce('野生の'+s.name,s.ecology+'<br>'+gift(result.rewards),'gather',s.assetId);}
  else {sound('gather',settings);if(Object.keys(result.rewards).length)toast(gift(result.rewards),true);else toast('調査を終えました。');}
 },
 returnAsk(){popup('研究所へ帰還','<p>採取した素材と玩具を持ち帰ります。この探索を終了しますか？</p>',button('探索を続ける','close')+button('帰還する','returnConfirm','','primary'));},
 returnConfirm(){finishExpedition();},
 restLab(){game.restLab(g);sim.onGameEvent('restLab');sound('rest',settings);changed();toast(phases[game.phase(g)]+'になりました。トイメルの疲労が回復しました。');},
 pet(id){petId=id;render();resetScroll('.pet-detail');},
 equip(id){if(game.equip(g,Number(id))){sound('slot',settings);changed();}},
 toggleLabPin(id){
  const res=sim.togglePinLabPet?.(Number(id));
  if(!res?.ok)return;
  const p=g.pets.find(x=>x.uid===Number(id));
  sound('slot',settings);changed();
  toast(p?(res.pinned?p.name+'を工房の観察枠に呼びました。':p.name+'の観察枠固定を解除しました。'):'工房の観察設定を更新しました。');
 },
 rotateLab(){
  const res=sim.rotateLabResidents?.({count:1,forceSafe:true,reason:'manual_button'});
  if(res?.rotated){
   labInteraction=null;
   sim.setObservedLabPet?.(null);
   sound('page',settings);changed();
   const inPet=g.pets.find(x=>x.uid===res.inUids[0]);
   toast(inPet?inPet.name+'が工房へ遊びに来ました。':'工房の仲間を交代しました。');
  }else{
   toast('いま交代できる控えのトイメルがいません。');
  }
 },
 rename(id){const p=g.pets.find(p=>p.uid===Number(id));if(p)popup('名前をつける','<label>トイメルの名前<input maxlength="20" type="text" id="newName" value="'+escape(p.name)+'"></label>',button('キャンセル','close')+button('名前を保存','renameSave',id,'primary'));},
 renameSave(id){const p=g.pets.find(p=>p.uid===Number(id)),name=document.querySelector('#newName')?.value.trim().slice(0,20);if(!p||!name){sound('notice',settings);toast('名前を入力してください。');return;}p.name=name;sound('care',settings);close();changed();},
 trainAsk(id){selectedFood=game.recommendedFood(g,pickedPet(),id)??'';showTraining(id);},
 train(arg){
  const [id,food]=arg.split(':');
  const p=pickedPet();
  if(game.train(g,p,id,food)){
   sim.onGameEvent('train',{pet:p,action:id,label:game.training[id]?.label});
   recordV33GameplayObs({dedupeKey:'train:'+g.step+':'+p.uid+':'+id,kind:'train',petUids:[p.uid],summary:p.name+'を'+materials[food].name+'で育成し、成長の変化を観察した。'});
   sound('care',settings);close();changed();toast(p.name+'を'+materials[food].name+'で育成しました。');
  }
  else{sound('notice',settings);toast(game.trainingReason(g,p,id,food));showTraining(id);}
 },
 craft(id){if(game.craftItem(g,id)){sound('craft',settings);changed();toast(materials[id].name+'を加工しました。');}},
 evolveAsk(id){const p=pickedPet(),e=evolution.find(e=>e.from===p.id&&e.to===id);if(e&&!game.evolveReason(g,p,e))popup('進化を確定','<div class="evolution-art">'+art(species[p.id].assetId,'sprite',false)+'<span>→</span>'+art(species[id].assetId,'sprite',false)+'</div><p>'+escape(p.name)+'の属性・探索能力 '+species[p.id].attr+'・'+species[p.id].skill+' → '+species[id].attr+'・'+species[id].skill+'</p>',button('キャンセル','close')+button('進化する','evolveConfirm',id,'primary'));},
 evolveConfirm(id){const p=pickedPet();if(game.evolve(g,p,id)){sim.onGameEvent('evolve',{pet:p});recordV33GameplayObs({dedupeKey:'evolve:'+p.uid+':'+id,kind:'evolve',petUids:[p.uid],summary:p.name+'が'+species[p.id].name+'へと進化した歩みを記録した。'});close();changed();celebration(p,'進化');}},
 fuse(id){const dA=g.pets.find(p=>String(p.uid)===donors[0]),dB=g.pets.find(p=>String(p.uid)===donors[1]);const p=game.fuse(g,id,dA,dB,g.toys.find(t=>String(t.uid)===fusionToy));if(p){sim.onGameEvent('fuse',{pet:p,donorA:dA,donorB:dB});recordV33GameplayObs({dedupeKey:'fuse:'+p.uid,kind:'fuse',petUids:[p.uid],summary:'夢融合により'+species[p.id].name+'の'+p.name+'が誕生した記録を残した。'});fusionToy='';changed();celebration(p,'夢融合');}},
 bookTab(id){bookTab=id;bookSelected='';render();resetScroll('.book-scroll');resetScroll('.grimoire-left');},
 bookPick(id){bookSelected=id;render();resetScroll('.grimoire-left');},
 region(id){const i=Number(id);if(areas[i])regionDetails(i);},
 clearTarget(){if(game.setCollectionGoal(g,null))changed();},
 profile(id){if(Object.hasOwn(species,id))profileDetails(species[id]);},
 claim(id){const before=game.rank(g);if(game.claim(g,id)){changed();if(game.rank(g)>before)announce('研究ランク '+game.rank(g),'研究成果が認められました。探索・設備で新しい解放条件を確認できます。','goal');else if(id==='zone0')announce('保管棚が開きました','最初に選ばなかった二つの原型玩具が、修復できるようになりました。','reward');else{sound('reward',settings);toast('研究報酬を受け取りました。');}}},
 contest(id){
  const [index,advanced]=id.split(':').map(Number);
  const p=g.pets.find(p=>String(p.uid)===contestPet)??g.pets[0],r=game.enterContest(g,p,index,advanced===1);
  if(r){
   sim.onGameEvent('contest',{pet:p,index,result:r});
   recordV33GameplayObs({dedupeKey:'contest:'+g.step+':'+p.uid+':'+index+':'+advanced,kind:'care',petUids:[p.uid],summary:p.name+'と'+game.contests[index].name+'へ参加し、成長の成果を記録した。'});
   changed();
   announce(r.won?'入賞しました':'審査結果',game.contests[index].name+' ／ '+r.score+' 点（最高 '+r.best+' 点）'+(r.prize?'。初回合格報酬を獲得しました。':''),r.won?'goal':'care');
  }
 },
 export(){if(g){sim.flushSave();downloadSave(JSON.stringify({backupVersion:4,state:g,settings},null,2),'yumeiro-toy-lab-save-v3.3.json');}},
 exportLegacy(version){const old=storageGet(version==='2'?game.VERSION2_BACKUP:game.LEGACY_BACKUP);if(old)downloadSave(old,'yumeiro-toy-lab-legacy-'+version+'.json');},
 import(){imports.value='';imports.click();},
 importConfirm(){
  if(!pendingImport)return;
  storyEngine.resetTransient();renderStoryLayer({active:false});
  g=pendingImport.state;
  ensureSimState(g);
  ensureStoryState(g);
  ensureV33State(g);
  syncPostGameUnlock(g);
  sim.bindGameState(g);
  storyEngine.bindContext({g,simStory:sim.story,simEnabled:settings.simEnabled});
  if(pendingImport.settings){settings=pendingImport.settings;sim.configure(settings);persistSettings();music(audioScreen,settings);}
  pendingImport=null;labInteraction=null;storyAlbumCategory='all';storyAlbumPetUid=null;cachedLifeCandidates=[];cachedMapEcoCandidates=[];cachedExpEcoCandidates=[];storyLifeCategory='all';storyLifePage=1;v33FieldId='L';v33TaskId=null;v33PhenomId=null;v33ArchiveSub='records';v33CachedObservable=[];sim.setObservedLabPet?.(null);close();save();resume();toast('セーブを読み込みました。');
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
 lastSave=raw;pendingImport=null;invalidSave=false;labInteraction=null;sim.setObservedLabPet?.(null);
 storyEngine.resetTransient();renderStoryLayer({active:false});
 try{g=raw?game.decode(raw):null;if(g){ensureSimState(g);ensureStoryState(g);sim.bindGameState(g);storyEngine.bindContext({g,simStory:sim.story,simEnabled:settings.simEnabled});}}catch{g=null;invalidSave=true;}
 close();
 if(g&&screen!=='title')resume();else route('title');
 toast('別のタブのセーブに切り替えました。');
 return true;
}
window.addEventListener('storage',event=>{if(event.key===game.SAVE||event.key===null)reloadIfChanged();});
dialog.addEventListener('close',()=>{if(!dialog.open)pendingImport=null;});

const actionClickSound={
 close:'cancel',slotRemove:'cancel',slotClear:'cancel',clearTarget:'cancel',
 bookTab:'page',bookPick:'page',next:'page',help:'page',storyChapter:'page',storyTab:'page',storyAlbumCat:'page',storyAlbumPet:'page',openPetAlbum:'page',
 slotAdd:'slot',slotFill:'slot',
 repair:null,awaken:null,craft:null,train:null,restLab:null,explore:null,move:null,depart:null,claim:null,evolveConfirm:null,fuse:null,contest:null,returnConfirm:null,equip:null,renameSave:null,greetLabPet:null,greetWild:null
};
const wakeAudioOnce=()=>{
 wake();
 if(!settingsParent){settingsParent=true;music(audioScreen,settings);}
};
document.addEventListener('pointerdown',wakeAudioOnce,{once:true,passive:true});
document.addEventListener('touchstart',wakeAudioOnce,{once:true,passive:true});
document.addEventListener('keydown',wakeAudioOnce,{once:true});
function handleStoryAction(act,arg=''){
 if(!storyEngine.isActive())return;
 wakeAudioOnce();
 if(act==='advance'||act==='next'){
  if(storyShownLen<storyFullText.length){
   clearStoryUiTimers();
   storyShownLen=storyFullText.length;
   const txtEl=storyLayer?.querySelector('.story-text');
   if(txtEl)txtEl.innerHTML=escape(storyFullText).replace(/\n/g,'<br>');
   return;
  }
  sound('page',settings);
  storyEngine.next();
 }else if(act==='choose'){
  storyEngine.choose(arg);
 }else if(act==='skip'){
  sound('tap',settings);
  storyEngine.skip({stopAtChoice:true});
 }else if(act==='ff'){
  sound('tap',settings);
  storyEngine.toggleFastForward();
 }else if(act==='auto'){
  sound('tap',settings);
  storyEngine.toggleAutoMode();
 }else if(act==='backlog'){
  sound('page',settings);
  storyBacklogOpen=true;
  clearStoryUiTimers();
  renderStoryLayer(storyEngine.getViewState());
 }else if(act==='backlogClose'){
  sound('cancel',settings);
  storyBacklogOpen=false;
  renderStoryLayer(storyEngine.getViewState());
 }else if(act==='exitReplay'){
  sound('cancel',settings);
  storyEngine.exitReplay();
 }
}
document.addEventListener('keydown',evt=>{
 if(evt.ctrlKey&&evt.shiftKey&&(evt.key==='D'||evt.key==='d')){
  evt.preventDefault();
  settings.debugPanel=!settings.debugPanel;
  sim.configure(settings);
  persistSettings();
  ensureDebugDrawer();
  return;
 }
 if(storyEngine.isActive()){
  if(evt.key==='Escape'){
   evt.preventDefault();
   if(storyBacklogOpen)handleStoryAction('backlogClose');
   else if(storyEngine.isReplay())handleStoryAction('exitReplay');
  }else if((evt.key==='Enter'||evt.key===' ')&&!storyBacklogOpen){
   const vs=storyEngine.getViewState();
   if(vs.stepType!=='choice'){
    evt.preventDefault();
    handleStoryAction('advance');
   }
  }
 }
});

document.addEventListener('click',evt=>{
 const pwaBtn=evt.target.closest('[data-pwa-act]');
 if(pwaBtn&&!pwaBtn.disabled){
  wakeAudioOnce();
  sound('tap',settings);
  const pwaAct=pwaBtn.dataset.pwaAct;
  if(pwaAct==='install'){
   pwaCtrl.promptInstall().then((res)=>{
    if(res?.outcome==='guide'){
     const guide=getInstallGuideContent(res.mode);
     popup(guide.title,guide.html,button('閉じる','close','','primary'));
    }
   });
  }else if(pwaAct==='applyUpdate'){
   close();
   if(!pwaCtrl.applyUpdate({force:true}))toast('現在お使いのバージョンは最新です。');
  }else if(pwaAct==='titleAndUpdate'){
   close();
   if(g){try{sim.flushSave();}catch{} save();}
   storyEngine.resetTransient();
   renderStoryLayer({active:false});
   route('title');
   setTimeout(()=>{pwaCtrl.applyUpdate({force:true});},80);
  }else if(pwaAct==='dismissUpdate'){
   pwaCtrl.dismissUpdateBanner();
  }else if(pwaAct==='checkUpdate'){
   pwaCtrl.checkForUpdates({manual:true}).then(()=>{
    if(dialog.open&&dialog.querySelector('.pwa-setting-box'))settingsDialog();
   });
  }
  return;
 }
 const fsBtn=evt.target.closest('[data-fs-toggle]');
 if(fsBtn&&!fsBtn.disabled){
  wakeAudioOnce();
  sound('tap',settings);
  toggleFullscreen({
   onNotice:(msg)=>{if(msg)toast(msg);},
   onSettled:()=>{displayCtrl.scheduleFit();syncFullscreenButtons();}
  });
  return;
 }
 const storyBtn=evt.target.closest('[data-story-act]');
 if(storyBtn&&!storyBtn.disabled){
  handleStoryAction(storyBtn.dataset.storyAct,storyBtn.dataset.storyArg||'');
  return;
 }
 const target=evt.target.closest('[data-act]');
 if(!target||target.disabled)return;
 if(storyEngine.isActive())return;
 if(target.dataset.act!=='close'&&reloadIfChanged())return;
 wakeAudioOnce();
 const act=target.dataset.act;
 const clickSe=Object.hasOwn(actionClickSound,act)?actionClickSound[act]:'tap';
 if(clickSe)sound(clickSe,settings);
 actions[act]?.(target.dataset.arg);
});
document.addEventListener('change',evt=>{
 const {id,value}=evt.target;
 if(id==='sfx'){wakeAudioOnce();sound('slot',settings);return;}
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
 else if(id==='reduce'||id==='mute'||id==='simEnabled'||id==='simAudio'||id==='debugPanel'){
  settings[id]=evt.target.checked;
  if(id==='mute')music(audioScreen,settings);
  document.documentElement.dataset.reduce=String(settings.reduce);
  sim.configure(settings);
  if(g)storyEngine.bindContext({g,simStory:sim.story,simEnabled:settings.simEnabled});
  persistSettings();
  if(id==='debugPanel')ensureDebugDrawer();
  if(id==='simEnabled'){labInteraction=null;sim.setObservedLabPet?.(null);render();}
  return;
 }else if(id==='envIntensity'||id==='particleDensity'){
  settings[id]=value;
  sim.configure(settings);
  persistSettings();
  return;
 }else return;
 render();
});
dialog.addEventListener('input',evt=>{
 const {id,value}=evt.target;
 if(id!=='music'&&id!=='sfx')return;
 wakeAudioOnce();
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
