import {trainingMaterials} from './research.mjs';
import {speciesProfiles,toyProfiles,materialProfiles,awakening} from './formal-data.mjs';
export {awakening};
export const attributes=['星','雲','夢','水','花','結晶'];
export const skills=['発光','飛行','水泳','嗅覚','魔法操作','歌唱','怪力','夢占い'];
export const stats=['体力','力','知性','魔力','魅力'];
export const phases=['昼','夕方','夜'];
export const materials=Object.fromEntries([
 ['cotton','修復','✿'],['thread','修復','⋈'],['silver','覚醒','⋈'],['dust','覚醒','✧'],['sugar','育成','❖'],['berry','覚醒','♥'],
 ['gear','修復','⚙'],['fluff','覚醒','☁'],['rain','覚醒','◈'],['feather','覚醒','❧'],['wind','修復','⚙'],
 ['quartz','覚醒','◇'],['metal','修復','⚙'],['glow','覚醒','✧'],['chip','修復','◈'],
 ['pearl','覚醒','○'],['foam','育成','◌'],['aqua','覚醒','❖'],['shell','研究','♫'],
 ['moon','覚醒','✿'],['moonpearl','覚醒','○'],['dew','覚醒','◈'],['pollen','育成','✺'],
 ['phantom','修復','⚙'],['eternal','触媒','❖'],['heart','覚醒','♥'],['angel','覚醒','❧'],['dreamthread','覚醒','⋈'],
 ['star','覚醒','✦'],['prism','触媒','❖'],['cloth','探索補助','▧']
].map(([id,type,icon])=>[id,{id,type,icon,...materialProfiles[id]}]));
export const toys=Object.fromEntries([
 ['rabbit','ぬいぐるみ','♧','星・花・夢'],
 ['pup','ゼンマイ玩具','❧','雲・花'],
 ['bear','オルゴール','♫','夢・花'],
 ['cat','ぬいぐるみ','♧','花・夢'],
 ['bird','ぜんまい人形','❧','雲・星'],
 ['wand','魔法のステッキ','✧','結晶・星'],
 ['doll','陶器人形','♛','水・花'],
 ['globe','スノードーム','◉','水・結晶'],
 ['mirror','アンティークミラー','☾','夢・星'],
 ['clock','人形時計','◷','結晶・夢'],
 ['royal','特別なぬいぐるみ','♕','星・夢']
].map(([id,family,icon,tendency])=>[id,{id,family,icon,tendency,...toyProfiles[id]}]));
export const species=Object.fromEntries(Object.entries(speciesProfiles).map(([id,s])=>[id,{...s,...awakening[id]}]));
export const starters=['por','pap','mel'];
export const evolution=[
 ['por','pors','魔力',6,{dust:2}],['por','pord','知性',5,{dust:1,silver:1}],
 ['pap','pape','体力',6,{feather:1}],['mel','mele','魅力',6,{sugar:2}],['mia','miae','力',4,{berry:1}],
 ['gem','geme','魔力',6,{star:1,prism:1},{rank:3,level:5,bond:12,trips:2}]
].map(([from,to,stat,min,cost,conditions={rank:2,level:3,bond:8,trips:1}])=>({from,to,stat,min,cost,...conditions}));
export const fusion=[
 {id:'fusea',donors:['星','雲'],toy:'wand',cost:{prism:1,glow:2,rain:1},rank:4,level:5,bond:10},
 {id:'fuseb',donors:['水','夢'],toy:'mirror',cost:{prism:1,moon:2,aqua:2,moonpearl:1},rank:5,level:5,bond:10,phase:2}
];
export const craft=[
 {out:'star',cost:{dust:1,metal:1}},{out:'prism',cost:{rain:1,quartz:1}},{out:'cloth',cost:{cotton:1,silver:1}}
];
const node=(name,type,x,y,desc,rewards={},options={})=>({name,type,x,y,desc,rewards,...options});
export const areas=[
 {name:'こんぺいとうの森',subtitle:'砂糖花がしおれ、木漏れ日が消えかけている。',goal:'砂糖花を咲かせる',color:'#36264e',aff:'花',line:'咲いた花から、あったかい夢の光がこぼれてる……！',nodes:{
  start:node('研究所の小径','入口',10,57,'森の入り口。研究所へ持ち帰るものを探そう。'),
  gather:node('こんぺいとう畑','採取',31,22,'星型の実と裁縫素材が採れる。',{cotton:3,thread:3,silver:2,dust:2,sugar:2,berry:2,gear:2},{bonus:'嗅覚',vary:['dust','berry']}),
  toy:node('リボンの宝箱','玩具',37,70,'落ち葉の下に、リボンのかかった宝箱がある。',{cotton:1,berry:1},{toys:['cat','rabbit','pup','bear']}),
  dark:node('薄暗い花畑','障害',57,17,'しおれた花の間に隠された文字を探す。',{dust:2,silver:1},{use:['発光'],stat:2}),
  bridge:node('こわれた小橋','障害',61,48,'浅瀬を渡るか、枝を足場にする。',{thread:2,sugar:1},{use:['飛行','怪力'],stat:1}),
  wild:node('ひつじの木陰','観察',61,79,'甘い香りのする葉陰に野生の仲間が隠れている。',{berry:2},{use:['歌唱'],stat:4}),
  rest:node('綿雲のベンチ','休息',82,25,'甘い香りに包まれてひと休みできる。'),
  goal:node('砂糖花の泉','修復',88,62,'砂糖結晶を一つ戻し、花に夢の光を届けよう。',{dust:2},{cost:{sugar:1},use:['発光','飛行','歌唱'],stat:3})
 },edges:['start:gather','start:toy','gather:dark','gather:bridge','toy:bridge','toy:wild','dark:rest','bridge:rest','bridge:goal','wild:goal','rest:goal']},
 {name:'マシュマロ雲海',subtitle:'途切れた虹の下で小鳥たちが羽を休めている。',goal:'途切れた虹を再生する',color:'#45336c',aff:'雲',line:'羽ばたいた先まで虹が届く。あの子たち、もう迷わないね。',nodes:{
  start:node('雲の桟橋','入口',10,49,'風に乗って漂う桟橋。'),
  gather:node('綿雲の巣','採取',30,50,'足元に軽い綿と羽が集まっている。',{fluff:3,feather:3,wind:2,rain:2,gear:2},{bonus:'飛行',vary:['feather','rain']}),
  bridge:node('風の切れ目','障害',49,21,'飛行で渡るか、風を読みながら雲を足場にする。',{wind:2},{use:['飛行','魔法操作'],stat:2,permit:{cloth:1}}),
  rest:node('ふくらむ雲','休息',50,78,'足元から雲が湧き出す安全な場所。'),
  wild:node('風見鳥の高台','観察',68,69,'小鳥が虹の続きを探している。',{rain:2},{use:['歌唱','飛行'],stat:4}),
  toy:node('羽ばたきの巣箱','玩具',72,24,'羽を閉じた玩具が眠っている。',{feather:1},{toys:['bird','pup']}),
  goal:node('虹の紡ぎ台','修復',91,48,'虹のしずくと雲の綿毛を使って空の道をつなぐ。',{rain:2},{cost:{rain:1,fluff:1},use:['飛行','魔法操作'],stat:3})
 },edges:['start:gather','gather:bridge','gather:rest','bridge:toy','rest:wild','wild:toy','wild:goal','toy:goal']},
 {name:'ジュエルクリスタル洞窟',subtitle:'光を失った結晶柱が地下へ続いている。',goal:'結晶柱に光を戻す',color:'#252c57',aff:'結晶',line:'どの結晶も、昔だれかが大切にしたガラス玉みたい。',nodes:{
  start:node('青晶の坑口','入口',10,22,'地底のひんやりした空気が流れる。'),
  gather:node('水晶の割れ目','採取',25,55,'薄くはがれる水晶を拾える。',{quartz:3,metal:3,glow:3,chip:3},{bonus:'発光',vary:['glow','metal']}),
  wild:node('反響の窪み','観察',25,82,'結晶の光を追う仲間がいる。',{quartz:2},{use:['発光','歌唱'],stat:4}),
  gate:node('かみ合う結晶扉','障害',46,46,'魔法で模様をそろえるか、結晶の重みを利用する。',{chip:2},{use:['魔法操作','怪力','発光'],stat:1}),
  toy:node('鏡柱の宝庫','玩具',65,17,'古い杖が光の跡を刻んでいる。',{metal:1},{toys:['wand']}),
  rest:node('静水の間','休息',69,70,'湧き水の音が疲れをほぐす。'),
  goal:node('沈黙の結晶柱','修復',89,46,'柱に光の結晶を戻し、洞窟全体へ光を通す。',{metal:2},{cost:{glow:1},use:['発光','魔法操作','怪力'],stat:3})
 },edges:['start:gather','gather:wild','gather:gate','wild:gate','gate:toy','gate:rest','toy:goal','rest:goal']},
 {name:'人魚のソーダ湖',subtitle:'沈んだおもちゃの歌が泡になって浮かぶ。',goal:'貝の合唱を取り戻す',color:'#163f53',aff:'水',line:'沈んだ玩具の歌に合わせて、湖ぜんぶが歌ってる。',nodes:{
  start:node('泡の浜辺','入口',9,70,'真珠色の泡が波打ち際ではじける。'),
  gather:node('ソーダ浅瀬','採取',29,63,'波打ち際でも素材が拾える。',{pearl:3,foam:3,aqua:2,shell:2},{bonus:'水泳',vary:['foam','pearl']}),
  dive:node('水中の宝石庭園','障害',45,25,'潜水して近道するか、貝殻で泡の足場を作る。',{aqua:2},{use:['水泳'],stat:0,permit:{shell:1},allowPlain:false}),
  wild:node('人魚の回廊','観察',48,83,'遠くから聞こえる声に静かに応える。',{shell:2},{use:['歌唱','水泳'],stat:4}),
  toy:node('沈んだ人形棚','玩具',69,31,'貝の箱に陶器人形が守られている。',{foam:1},{toys:['doll','globe']}),
  rest:node('浮き葉の休憩所','休息',71,78,'浮き葉に腰掛けてひと休み。'),
  goal:node('貝殻の舞台','修復',90,60,'貝に歌を返して湖に響かせる。',{aqua:2},{cost:{shell:1,pearl:1},use:['歌唱','水泳'],stat:4})
 },edges:['start:gather','gather:dive','gather:wild','dive:toy','wild:rest','wild:toy','rest:goal','toy:goal']},
 {name:'月うさぎの花園',subtitle:'月が出るまで、記憶を宿す花は静かに眠っている。',goal:'月時計を合わせる',color:'#392749',aff:'夢',line:'花の中の夢が目を覚ました。研究所の鍵と同じ光だね。',nodes:{
  start:node('月桂樹の門','入口',11,50,'月明かりで小径の形が変わる。'),
  gather:node('まどろみ花壇','採取',32,26,'昼は花粉、夜は月光花と夜の雫を採れる。',{pollen:2,silver:2,moonpearl:2},{bonus:'夢占い',phaseRewards:{2:{moon:3,dew:3}},vary:['pollen','moonpearl']}),
  rest:node('星見の長椅子','休息',31,77,'夕闇を待ちながら静かに休める。'),
  gate:node('眠れる生垣','障害',53,19,'夢を読んで通るか、花の魔法を観察する。',{pollen:1},{use:['夢占い','発光','魔法操作'],stat:2}),
  toy:node('銀の池','玩具',53,55,'水面に映る忘れ物を手に取る。',{moonpearl:1},{toys:['mirror','bear','rabbit']}),
  wild:node('月兎の円舞','観察',71,81,'夜だけ野生の仲間が集い、夢の欠片を見せてくれる。',{dew:2},{use:['夢占い','歌唱'],stat:4,only:2}),
  goal:node('止まった月時計','修復',87,40,'月光花と雫を置いて、時計を月の位置に合わせる。',{moonpearl:2},{cost:{moon:1,dew:1},use:['夢占い','魔法操作','発光'],stat:2,only:2})
 },edges:['start:gather','start:rest','rest:gather','rest:toy','gather:gate','gather:toy','gate:goal','toy:wild','toy:goal']},
 {name:'忘れられた夢の遊園地',subtitle:'最後の灯りは、止まったメリーゴーラウンドの奥に。',goal:'夢の循環を再生する',color:'#4b294e',aff:'星',line:'前任者が夢を閉じ込めたのは、忘れられた玩具を守るため。これからは夢がどこへでも帰れるよ。',nodes:{
  start:node('色褪せた正門','入口',8,48,'名札を外された人形が門を見つめている。'),
  gather:node('思い出の屋台','採取',26,21,'遊園地の思い出を宿した素材が残る。',{phantom:3,heart:2,angel:2,dreamthread:2,metal:2},{bonus:'嗅覚',vary:['heart','angel']}),
  toy:node('人形の劇場','玩具',29,76,'舞台に最後の玩具が置かれている。',{phantom:1},{toys:['clock','globe'],afterClearToys:['clock','royal','globe'],firstAfterClear:'royal'}),
  stage1:node('止まった観覧車','障害',50,24,'歯車をはめ直して夢の送風機を起動する。',{eternal:1},{cost:{phantom:1},use:['怪力','飛行','魔法操作'],stat:1,stage:true}),
  wild:node('木馬の番小屋','観察',50,80,'ここに集う仲間は前任者の記憶を大事に守っている。',{heart:1},{use:['歌唱','夢占い'],stat:4}),
  stage2:node('記憶の時計塔','障害',70,67,'観覧車から光が届くと、前任者が残した鍵穴が現れる。',{dreamthread:1},{cost:{heart:1},use:['発光','夢占い','歌唱'],stat:3,stage:true,needs:['stage1']}),
  rest:node('一休みの回転木馬','休息',71,20,'小さな灯りのそばで疲れを癒やせる。'),
  goal:node('夢の大ぜんまい','修復',91,45,'二つの設備を起動したあと、夢の結晶で循環をつなぐ。',{eternal:2},{cost:{eternal:1},use:['発光','魔法操作','夢占い','歌唱'],stat:3,needs:['stage1','stage2']})
 },edges:['start:gather','start:toy','gather:stage1','toy:wild','wild:stage2','stage1:rest','stage1:stage2','rest:goal','stage2:goal']}
];
const abilityRewards=[{"gather": "cotton", "dark": "dust", "bridge": "thread", "wild": "berry", "goal": "dust"}, {"gather": "feather", "bridge": "wind", "wild": "rain", "goal": "rain"}, {"gather": "glow", "wild": "quartz", "gate": "chip", "goal": "metal"}, {"gather": "aqua", "dive": "aqua", "wild": "shell", "goal": "aqua"}, {"gather": "pollen", "gate": "pollen", "wild": "dew", "goal": "moonpearl"}, {"gather": "phantom", "stage1": "eternal", "wild": "heart", "stage2": "dreamthread", "goal": "eternal"}];
const wildSpecies=[["cot", "mia"], ["vel", "arc"], ["gem", "gran"], ["mer", "sod"], ["lun", "noa"], ["tock", "reine"]];
for(const [index,area] of areas.entries()){
  for(const [id,n] of Object.entries(area.nodes)){
    const item=abilityRewards[index][id];
    if(item)n.abilityReward={[item]:1};
  }
  area.nodes.wild.observationSpecies=wildSpecies[index];
  area.id=index;
  area.barriers=[{"dark:rest":"dark","bridge:goal":"bridge"},{"bridge:toy":"bridge"},{"gate:toy":"gate","gate:rest":"gate"},{"dive:toy":"dive"},{"gate:goal":"gate"},{}][index];
  area.edges=area.edges.map(edge=>edge.split(':'));
}
export const missions=[
 {id:'bond',title:'はじめての目覚め',desc:'最初のトイメルを迎える',kind:'starter',n:1,reward:{cotton:2,thread:2},rp:5},
 {id:'toy',title:'落とし物の調査',desc:'探索から原型玩具を１種類持ち帰る',kind:'toysFound',n:1,reward:{berry:2,gear:2},rp:10},
 {id:'friend',title:'研究所の仲間',desc:'２種のトイメルを図鑑に記録する',kind:'species',n:2,reward:{sugar:2,silver:2},rp:12},
 {id:'ability',title:'小さな魔法の観察',desc:'探索能力を３回使う',kind:'uses',n:3,reward:{dust:2,rain:1},rp:10},
 {id:'growth',title:'育成の記録',desc:'トイメルを１体進化させる',kind:'evolutions',n:1,reward:{quartz:2,glow:1},rp:15},
 {id:'study',title:'素材の標本帳',desc:'異なる素材を15種類集める',kind:'materials',n:15,reward:{metal:2},rp:12},
 ...areas.map((a,i)=>({id:'zone'+i,title:a.goal,desc:a.name+'の環境を修復して研究所に帰る',kind:'area',index:i,n:1,reward:[{gear:2,fluff:2,rain:1},{metal:2,chip:2},{pearl:2,foam:2},{silver:2,pollen:2},{phantom:2,heart:1},{eternal:1,angel:1}][i],rp:30}))
];

export const contests=[
 {name:'リボンの舞踏会',stats:[4,0],attr:'花',threshold:20,reward:{pollen:3,berry:2},title:'花冠のともだち',toy:'rabbit',advanced:{threshold:40,reward:{pollen:3,berry:3},title:'夢色の舞踏家'}},
 {name:'宝石の研究発表',stats:[2,3],attr:'結晶',threshold:20,reward:{star:2,quartz:2},title:'きらめき博士',toy:'wand',advanced:{threshold:40,reward:{prism:1,quartz:3},title:'夢結晶の研究者'}},
 {name:'月夜の音楽会',stats:[3,4],attr:'夢',threshold:20,reward:{dew:2,prism:1},title:'夜の小さな指揮者',toy:'mirror',advanced:{threshold:40,reward:{dew:3,moonpearl:2},title:'星空の楽団長'}}
];

export function materialSources(id){
 const sources=[];
 for(const a of areas)for(const n of Object.values(a.nodes)){
  if(id in n.rewards||n.vary?.includes(id)||id in (n.abilityReward??{}))sources.push(a.name+'・'+n.name);
  else if(Object.values(n.phaseRewards??{}).some(goods=>id in goods))sources.push(a.name+'・'+n.name+'（夜）');
 }
 if(craft.some(c=>c.out===id))sources.push('研究所の素材加工');
 if(missions.some(m=>id in m.reward))sources.push('研究課題の報酬');
 if(contests.some(c=>id in c.reward||id in c.advanced.reward))sources.push('コンテストの初回報酬');
 return sources;
}
export function materialUses(id){
 const uses=[];
 if(Object.values(toys).some(t=>id in t.repair))uses.push('玩具修復');
 if(Object.values(awakening).some(r=>id in r.cost))uses.push('通常覚醒');
 if(evolution.some(r=>id in r.cost))uses.push('進化');
 if(fusion.some(r=>id in r.cost))uses.push('夢融合');
 if(craft.some(c=>id in c.cost))uses.push('素材加工');
 if(Object.values(trainingMaterials).some(items=>items.includes(id))||Object.values(species).some(s=>s.favorite===id))uses.push('育成');
 if(areas.some(a=>Object.values(a.nodes).some(n=>id in (n.cost??{})||id in (n.permit??{}))))uses.push('探索・環境修復');
 return uses;
}
export function toySources(id){
 const sources=[];
 if(starters.some(s=>species[s].toy===id))sources.push('初期選択・森の研究課題');
 for(const a of areas){
  const n=a.nodes.toy;
  if(n.toys.includes(id))sources.push(a.name+'・'+n.name);
  else if(n.afterClearToys?.includes(id))sources.push(a.name+'・'+n.name+'（環境修復後）');
 }
 if(contests.some(c=>c.toy===id))sources.push('コンテストの初回報酬');
 return sources;
}
export const wildRoster=[...new Set(areas.flatMap(a=>a.nodes.wild.observationSpecies))];
