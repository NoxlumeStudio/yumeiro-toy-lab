// Research IDs are independent of the unchanged map node IDs.
export const skillStats={'発光':3,'飛行':0,'水泳':0,'嗅覚':2,'魔法操作':3,'歌唱':4,'怪力':1,'夢占い':2};
const record=(id,name)=>({id,name});
const study=(id,at,result,skills,min,options={})=>({id,at,result,skills,min,...options});
export const regionalResearch=[
 {required:[record('forest-material','森の素材調査'),record('forest-ecology','森の生態調査')],
  ordinary:{gather:'forest-material',toy:'forest-ecology',wild:'forest-ecology'},
  studies:[
   study('forest-scent','gather','forest-material',['嗅覚'],4,{selectMaterial:true}),
   study('forest-light','dark','forest-ecology',['発光'],4),
   study('forest-flight','bridge','forest-ecology',['飛行'],4),
   study('forest-song','wild','forest-ecology',['歌唱'],4)
  ],pairs:[],maintenance:'砂糖花の観察と夢結晶の採取'},
 {required:[record('cloud-wind','風の経路記録'),record('cloud-rainbow','虹の機構解析')],
  ordinary:{},survey:{at:'goal',result:'cloud-rainbow',cost:1},
  studies:[study('cloud-bridge','bridge','cloud-wind',['飛行'],4),study('cloud-wild','wild','cloud-wind',['飛行'],4)],
  pairs:[],maintenance:'虹の流れの再調律'},
 {required:[record('crystal-structure','結晶構造記録'),record('crystal-flow','魔力経路記録')],
  ordinary:{},studies:[
   study('crystal-gate','gate','crystal-structure',['発光','怪力'],5),
   study('crystal-echo','wild','crystal-structure',['発光','怪力'],5),
   study('crystal-magic','gate','crystal-flow',['魔法操作'],5)
  ],pairs:[['crystal-gate','crystal-magic']],maintenance:'結晶共鳴の研究'},
 {required:[record('lake-depth','水中機構記録'),record('lake-song','貝殻共鳴記録')],
  ordinary:{},studies:[
   study('lake-swim','dive','lake-depth',['水泳'],5),
   study('lake-duet','dive','lake-song',['歌唱'],5,{pairOnly:true}),
   study('lake-wild','wild','lake-song',['歌唱'],5),
   study('lake-stage','goal','lake-song',['歌唱'],5)
  ],pairs:[['lake-swim','lake-duet']],maintenance:'貝殻の旋律の調整'},
 {required:[record('garden-clock','月時計構造記録'),record('garden-dream','月夜の夢記録')],
  ordinary:{},studies:[
   study('garden-hedge','gate','garden-clock',['発光','魔法操作'],5),
   study('garden-clock','goal','garden-clock',['発光','魔法操作'],5),
   study('garden-night','goal','garden-dream',['夢占い'],6,{phase:2}),
   study('garden-moon','wild','garden-dream',['夢占い'],6,{phase:2})
  ],pairs:[['garden-clock','garden-night']],maintenance:'月光周期の観測'},
 {required:[record('park-large','大型機構記録'),record('park-memory','夢の記憶記録'),record('park-flow','循環機構記録')],
  ordinary:{},studies:[
   study('park-wheel','stage1','park-large',['怪力','飛行'],6),
   study('park-tower','stage2','park-memory',['夢占い','歌唱'],6),
   study('park-signal','stage2','park-flow',['魔法操作','発光'],7,{needs:['park-large','park-memory'],pairOnly:true}),
   study('park-circulation','goal','park-flow',['魔法操作','発光'],7,{needs:['park-large','park-memory']})
  ],pairs:[['park-tower','park-signal']],maintenance:'夢の循環の維持研究'}
];
export const trainingMaterials={
 feed:['sugar','berry','foam','pollen','fluff'],
 play:['cotton','thread','fluff','feather','sugar'],
 strength:['gear','chip','metal','wind','sugar'],
 magic:['dust','silver','quartz','glow','sugar'],
 study:['thread','quartz','shell','pollen','sugar']
};
export const researchBalance={single:2,pair:3,discountMargin:2,fatigue:1,skillXp:1,requiredForTargetRank:3};
export const returnBalance={xp:[0,1,1,2,2,3],newResearchXp:1,xpCap:4,validTripMin:2};
