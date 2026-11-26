import {areas,species,toys,materials} from './data.mjs';
import {installed} from './asset-files.mjs';

const placeholder = (id, alt, fallback) => ({
  id, path: './art/final/' + id + '.webp', status: 'placeholder', alt, fallback
});
const independent = (id, alt, fallback, size) => ({
  ...placeholder(id, alt, fallback), size, groundY: 1
});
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
  ...Object.values(materials).map(m=>independent('material-'+m.id,m.name,m.icon,192))
].map(a=>[a.id,a]));

const available=new Set(installed);
export const isFinal=id=>assets[id]?.status==='final'||available.has(id);
