import {areas,species,toys,materials} from './data.mjs';
import {installed} from './asset-files.mjs';

const placeholder = (id, alt, fallback, extra = {}) => ({
  id, path: './art/final/' + id + '.webp', status: 'placeholder', alt, fallback, ...extra
});
const independent = (id, alt, fallback, size) => ({
  ...placeholder(id, alt, fallback), size, groundY: 1
});

// Core 88 official asset registry (preserved verbatim) + optional Phase 2 enhancement hooks
// Optional hooks automatically fall back to core assets or CSS/SVG until installed in /art/final/.
export const assets = Object.fromEntries([
  placeholder('scene-title','ティティと三匹のおもちゃたち','✦'),
  placeholder('scene-lab','魔法のおもちゃ研究所','✧'),
  placeholder('scene-awaken','魔法の研究台','✧'),
  placeholder('scene-book','トイメルの研究図鑑','▧'),
  placeholder('titi','ティティ・メルレット','✧'),
  placeholder('event-opening','古い研究所を訪れたティティ','☾'),
  placeholder('event-discovery','探索で見つけた宝箱','✦'),
  placeholder('event-ending','夢の循環が戻った遊園地','✦'),
  ...areas.map(a=>placeholder('area-'+a.id,a.name,'✧')),
  ...Object.values(species).map(s=>independent('species-'+s.id,s.name,['✦','♧','♫','◌','✿','◈'][['星','雲','夢','水','花','結晶'].indexOf(s.attr)],768)),
  ...Object.values(toys).map(t=>independent('toy-'+t.id,t.name,t.icon,768)),
  ...Object.values(materials).map(m=>independent('material-'+m.id,m.name,m.icon,192)),
  // Phase 2 optional/recommended visual enhancement slots (non-breaking, fallback-safe)
  placeholder('titi-icon','ティティ・メルレット（アイコン）','✧',{optional:true,fallbackId:'titi'}),
  placeholder('titi-smile','ティティ・メルレット（笑顔）','✧',{optional:true,fallbackId:'titi'}),
  placeholder('titi-explore','ティティ・メルレット（探索姿）','✧',{optional:true,fallbackId:'titi'}),
  placeholder('fg-lab-lantern','研究所前景ランプ','✧',{optional:true}),
  placeholder('fg-lab-belljar','研究所ガラスドーム前景','✧',{optional:true}),
  placeholder('fg-book-props','研究図鑑前景小物','✧',{optional:true}),
  placeholder('scene-expedition-atlas','夢の世界地図','✦',{optional:true}),
  placeholder('scene-contest','コンテスト舞台','♕',{optional:true}),
  placeholder('scene-care','トイメル交流サロン','♥',{optional:true}),
  placeholder('scene-workbench','アンティーク修復作業台','⚙',{optional:true}),
  placeholder('ui-magic-circle','高精細魔法陣','✧',{optional:true,uiComponent:true}),
  // UI Graphic Components (drop-in skins — automatically activate when installed in /art/final/ + asset-files.mjs)
  placeholder('ui-title-logo','タイトルロゴ装飾プレート','✦',{optional:true,uiComponent:true}),
  placeholder('ui-panel-ornate','共通オーナメント装飾パネル枠','◈',{optional:true,uiComponent:true}),
  placeholder('ui-panel-parchment','羊皮紙ノート・メモ装飾枠','▤',{optional:true,uiComponent:true}),
  placeholder('ui-dialog-frame','モーダル重厚金細工枠','◈',{optional:true,uiComponent:true}),
  placeholder('ui-rail-frame','左縦レール装飾枠','◈',{optional:true,uiComponent:true}),
  placeholder('ui-title-arch','タイトルアーチ装飾枠','✦',{optional:true,uiComponent:true}),
  placeholder('ui-grimoire-book','見開きアンティーク魔導書ベース','▤',{optional:true,uiComponent:true}),
  placeholder('ui-portrait-frame','円形プロフィール真鍮額縁','✧',{optional:true,uiComponent:true}),
  placeholder('ui-btn-jewel-cta','宝石ジュエル大型CTAボタン','✧',{optional:true,uiComponent:true}),
  placeholder('ui-btn-gold','横長アンティークゴールドボタン','✦',{optional:true,uiComponent:true}),
  placeholder('ui-btn-violet','横長ベルベット紫ボタン','✧',{optional:true,uiComponent:true}),
  placeholder('ui-btn-circle','円形真鍮ユーティリティボタン','⚙',{optional:true,uiComponent:true}),
  placeholder('ui-ribbon-banner','羊皮紙＆真鍮リボンラベル帯','▤',{optional:true,uiComponent:true}),
  placeholder('ui-hud-capsule','上部HUDステータスカプセル枠','◈',{optional:true,uiComponent:true}),
  placeholder('ui-gauge-frame','ランク・行動力オーナメントゲージ枠','✦',{optional:true,uiComponent:true}),
  placeholder('ui-bookmark-tab','研究図鑑しおりタブ','▤',{optional:true,uiComponent:true}),
  placeholder('ui-medallion-disc','下部ドック施設メダリオン台座（通常）','✧',{optional:true,uiComponent:true}),
  placeholder('ui-medallion-primary','下部ドック主役メダリオン台座（探索強調）','✦',{optional:true,uiComponent:true}),
  placeholder('ui-jewel-slot','覚醒・六角宝石素材スロット（通常）','◈',{optional:true,uiComponent:true}),
  placeholder('ui-jewel-slot-active','覚醒・六角宝石素材スロット（充填発光）','✦',{optional:true,uiComponent:true}),
  placeholder('ui-map-node','探索マップ地点ノード台座（通常）','✦',{optional:true,uiComponent:true}),
  placeholder('ui-map-node-current','探索マップ現在地ノード台座（黄金発光）','✧',{optional:true,uiComponent:true}),
  placeholder('ui-wax-seal','研究課題達成済み赤蝋封スタンプ','✓',{optional:true,uiComponent:true}),
  placeholder('ui-fx-burst','魔法光バーストエフェクト','✦',{optional:true,uiComponent:true}),
  placeholder('ui-fx-sparkle','星屑光粒スプライト','✧',{optional:true,uiComponent:true}),
  placeholder('ui-icon-map','施設アイコン：探索','✦',{optional:true,uiComponent:true}),
  placeholder('ui-icon-pets','施設アイコン：トイメル','♥',{optional:true,uiComponent:true}),
  placeholder('ui-icon-repair','施設アイコン：玩具修復','⚙',{optional:true,uiComponent:true}),
  placeholder('ui-icon-awaken','施設アイコン：覚醒','✧',{optional:true,uiComponent:true}),
  placeholder('ui-icon-craft','施設アイコン：素材加工','❖',{optional:true,uiComponent:true}),
  placeholder('ui-icon-evolve','施設アイコン：進化','✺',{optional:true,uiComponent:true}),
  placeholder('ui-icon-fusion','施設アイコン：夢融合','◈',{optional:true,uiComponent:true}),
  placeholder('ui-icon-book','施設アイコン：研究図鑑','▤',{optional:true,uiComponent:true}),
  placeholder('ui-icon-story','施設アイコン：物語・日誌','▤',{optional:true,uiComponent:true}),
  // Ver.3.1–3.2 Story & Living-World official assets
  placeholder('celestia-portrait','セレスティア・メルレット（研究時代の肖像）','✧',{optional:true}),
  placeholder('celestia-echo','セレスティアの夢の残響（月光に浮かぶ過去の光影）','☾',{optional:true}),
  placeholder('item-celestia-letter','セレスティアからの封蝋付きの手紙とハートの魔法鍵','✉',{optional:true}),
  placeholder('item-celestia-journal','セレスティアのアンティーク革装研究日誌','▤',{optional:true}),
  placeholder('item-memory-album','星屑工房の思い出アルバム','▤',{optional:true}),
  placeholder('event-great-seal','大封夢の回想（星屑の循環を静かに閉じる銀の鍵光）','☾',{optional:true,fallbackId:'area-4'}),
  placeholder('event-dream-spring','夢の大ぜんまいが六地域の光を結び直す瞬間','✦',{optional:true,fallbackId:'area-5'}),
  placeholder('event-workshop-gathering','午後の星屑工房に集まるぬくもり','✧',{optional:true,fallbackId:'scene-lab'}),
  placeholder('scene-lab-night','夜の星屑工房（星窓とランタン）','☾',{optional:true,fallbackId:'scene-lab'}),
  placeholder('titi-surprised','ティティ・メルレット（驚き・発見）','✧',{optional:true,fallbackId:'titi'}),
  placeholder('titi-thoughtful','ティティ・メルレット（思案・葛藤）','✧',{optional:true,fallbackId:'titi'}),
  placeholder('titi-determined','ティティ・メルレット（決意・希望）','✧',{optional:true,fallbackId:'titi-smile'}),
  placeholder('titi-gentle','ティティ・メルレット（穏やか・優しい）','✧',{optional:true,fallbackId:'titi-smile'}),
].map(a=>[a.id,a]));

const available=new Set(installed);
export const isFinal=id=>assets[id]?.status==='final'||available.has(id);
export const resolveAssetId=id=>(isFinal(id)||!assets[id]?.fallbackId)?id:assets[id].fallbackId;
export const uiComponentIds=Object.values(assets).filter(a=>a.uiComponent).map(a=>a.id);

