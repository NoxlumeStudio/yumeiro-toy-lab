import {assets,isFinal,resolveAssetId} from '../assets.mjs';

/* ==========================================================================
   STORY ASSET REGISTRY & FALLBACK RESOLVER (Ver.3.2)
   - Preserves all 132 existing official assets in /art/final/ untouched.
   - Integrates the 14 Ver.3.1–3.2 official story/scene/portrait/prop assets
     (total 146 official assets) while retaining safe fallbacks if an image fails.
   ========================================================================== */

export const storyAssetCatalog = Object.freeze({
  'celestia-portrait': {
    id: 'celestia-portrait',
    filename: 'celestia-portrait.webp',
    path: './art/final/celestia-portrait.webp',
    priority: 'required',
    kind: 'portrait',
    alt: 'セレスティア・メルレット（研究時代の肖像）',
    aspect: '4:5',
    genResolution: '1024x1280',
    deliveryResolution: '768x960',
    transparent: true,
    layer: 'actor',
    fallbackKind: 'svg-celestia-portrait',
    fallbackExistingId: null,
    status: 'final',
    usedIn: ['ch3_04_celestia_storage_notes', 'ch5_05_truth_of_great_seal', 'ch6_06_celestia_final_log']
  },
  'celestia-echo': {
    id: 'celestia-echo',
    filename: 'celestia-echo.webp',
    path: './art/final/celestia-echo.webp',
    priority: 'required',
    kind: 'portrait',
    alt: 'セレスティアの夢の残響（月光に浮かぶ過去の光影）',
    aspect: '4:5',
    genResolution: '1024x1280',
    deliveryResolution: '768x960',
    transparent: true,
    layer: 'actor',
    fallbackKind: 'svg-celestia-echo',
    fallbackExistingId: null,
    status: 'final',
    usedIn: ['ch5_04_celestia_dream_echo', 'ch6_06_celestia_final_log']
  },
  'item-celestia-letter': {
    id: 'item-celestia-letter',
    filename: 'item-celestia-letter.webp',
    path: './art/final/item-celestia-letter.webp',
    priority: 'required',
    kind: 'item',
    alt: 'セレスティアからの封蝋付きの手紙とハートの魔法鍵',
    aspect: '4:3',
    genResolution: '1024x768',
    deliveryResolution: '800x600',
    transparent: true,
    layer: 'prop',
    fallbackKind: 'svg-letter',
    fallbackExistingId: null,
    status: 'final',
    usedIn: ['ch0_01_grandmothers_letter', 'ch5_05_truth_of_great_seal']
  },
  'item-celestia-journal': {
    id: 'item-celestia-journal',
    filename: 'item-celestia-journal.webp',
    path: './art/final/item-celestia-journal.webp',
    priority: 'recommended',
    kind: 'item',
    alt: 'セレスティアのアンティーク革装研究日誌',
    aspect: '4:3',
    genResolution: '1024x768',
    deliveryResolution: '800x600',
    transparent: true,
    layer: 'prop',
    fallbackKind: 'svg-journal',
    fallbackExistingId: null,
    status: 'final',
    usedIn: ['ch0_03_three_sleeping_toys', 'ch3_04_celestia_storage_notes', 'ch4_05_tuning_trace', 'ch6_06_celestia_final_log', 'ch7_04_workshop_journal']
  },
  'item-memory-album': {
    id: 'item-memory-album',
    filename: 'item-memory-album.webp',
    path: './art/final/item-memory-album.webp',
    priority: 'recommended',
    kind: 'item',
    alt: '星屑工房の思い出アルバム',
    aspect: '4:3',
    genResolution: '1024x768',
    deliveryResolution: '800x600',
    transparent: true,
    layer: 'prop',
    fallbackKind: 'svg-journal',
    fallbackExistingId: null,
    status: 'final',
    usedIn: ['story-memory-album-ui', 'bond_13_album_memories']
  },
  'event-great-seal': {
    id: 'event-great-seal',
    filename: 'event-great-seal.webp',
    path: './art/final/event-great-seal.webp',
    priority: 'required',
    kind: 'still',
    alt: '大封夢の回想（星屑の循環を静かに閉じる銀の鍵光）',
    aspect: '16:9',
    genResolution: '1920x1080',
    deliveryResolution: '1280x720',
    transparent: false,
    layer: 'bg',
    fallbackKind: 'svg-great-seal',
    fallbackExistingId: 'area-4',
    status: 'final',
    usedIn: ['ch5_05_truth_of_great_seal', 'ch6_06_celestia_final_log']
  },
  'event-dream-spring': {
    id: 'event-dream-spring',
    filename: 'event-dream-spring.webp',
    path: './art/final/event-dream-spring.webp',
    priority: 'recommended',
    kind: 'still',
    alt: '夢の大ぜんまいが六地域の光を結び直す瞬間',
    aspect: '16:9',
    genResolution: '1920x1080',
    deliveryResolution: '1280x720',
    transparent: false,
    layer: 'bg',
    fallbackKind: 'svg-dream-spring',
    fallbackExistingId: 'area-5',
    status: 'final',
    usedIn: ['ch6_09_mainspring_reserved', 'ch6_10_world_regeneration_climax']
  },
  'event-workshop-gathering': {
    id: 'event-workshop-gathering',
    filename: 'event-workshop-gathering.webp',
    path: './art/final/event-workshop-gathering.webp',
    priority: 'recommended',
    kind: 'still',
    alt: '午後の星屑工房に集まるぬくもり',
    aspect: '16:9',
    genResolution: '1920x1080',
    deliveryResolution: '1280x720',
    transparent: false,
    layer: 'bg',
    fallbackKind: 'svg-generic',
    fallbackExistingId: 'scene-lab',
    status: 'final',
    usedIn: ['v32-daily-events', 'v32-friendship-bond']
  },
  'scene-lab-night': {
    id: 'scene-lab-night',
    filename: 'scene-lab-night.webp',
    path: './art/final/scene-lab-night.webp',
    priority: 'recommended',
    kind: 'still',
    alt: '夜の星屑工房（星窓とランタン）',
    aspect: '16:9',
    genResolution: '1920x1080',
    deliveryResolution: '1280x720',
    transparent: false,
    layer: 'bg',
    fallbackKind: 'svg-generic',
    fallbackExistingId: 'scene-lab',
    status: 'final',
    usedIn: ['lab-home-night', 'ch7_04_workshop_journal', 'v32-daily-events', 'v32-friendship-bond']
  },
  'titi-thoughtful': {
    id: 'titi-thoughtful',
    filename: 'titi-thoughtful.webp',
    path: './art/final/titi-thoughtful.webp',
    priority: 'recommended',
    kind: 'expression',
    alt: 'ティティ・メルレット（思案・葛藤）',
    aspect: '4:5',
    genResolution: '1024x1280',
    deliveryResolution: '768x960',
    transparent: true,
    layer: 'actor',
    fallbackKind: 'existing-titi',
    fallbackExistingId: 'titi',
    status: 'final',
    usedIn: ['ch3_05_storage_vs_circulation', 'ch5_06_titi_conflict', 'ch6_06_celestia_final_log']
  },
  'titi-determined': {
    id: 'titi-determined',
    filename: 'titi-determined.webp',
    path: './art/final/titi-determined.webp',
    priority: 'recommended',
    kind: 'expression',
    alt: 'ティティ・メルレット（決意・希望）',
    aspect: '4:5',
    genResolution: '1024x1280',
    deliveryResolution: '768x960',
    transparent: true,
    layer: 'actor',
    fallbackKind: 'existing-titi',
    fallbackExistingId: 'titi-smile',
    status: 'final',
    usedIn: ['ch5_08_garden_restored', 'ch6_08_titi_final_choice', 'ch6_10_world_regeneration_climax']
  },
  'titi-surprised': {
    id: 'titi-surprised',
    filename: 'titi-surprised.webp',
    path: './art/final/titi-surprised.webp',
    priority: 'optional',
    kind: 'expression',
    alt: 'ティティ・メルレット（驚き・発見）',
    aspect: '4:5',
    genResolution: '1024x1280',
    deliveryResolution: '768x960',
    transparent: true,
    layer: 'actor',
    fallbackKind: 'existing-titi',
    fallbackExistingId: 'titi-explore',
    status: 'final',
    usedIn: ['ch0_05_first_awakening', 'ch1_03_wild_toimel_encounter', 'ch2_04_tuning_similarity']
  },
  'titi-gentle': {
    id: 'titi-gentle',
    filename: 'titi-gentle.webp',
    path: './art/final/titi-gentle.webp',
    priority: 'recommended',
    kind: 'expression',
    alt: 'ティティ・メルレット（穏やか・優しい）',
    aspect: '4:5',
    genResolution: '1024x1280',
    deliveryResolution: '768x960',
    transparent: true,
    layer: 'actor',
    fallbackKind: 'existing-titi',
    fallbackExistingId: 'titi-smile',
    status: 'final',
    usedIn: ['ch7_04_workshop_journal', 'v32-daily-events', 'v32-friendship-bond', 'v32-individual-stories']
  }
});

export function isStoryAssetRegistered(id) {
  if (!id || typeof id !== 'string') return false;
  return Object.hasOwn(assets, id) || Object.hasOwn(storyAssetCatalog, id);
}

export function getStoryAsset(id) {
  if (!id) return null;
  if (Object.hasOwn(storyAssetCatalog, id)) {
    const entry = storyAssetCatalog[id];
    const installedAsFinal = isFinal(id);
    return {
      ...entry,
      isNewStoryAsset: true,
      isInstalled: installedAsFinal,
      effectiveStatus: installedAsFinal ? 'final' : 'placeholder'
    };
  }
  if (Object.hasOwn(assets, id)) {
    const resolved = resolveAssetId(id);
    const base = assets[resolved] ?? assets[id];
    return {
      ...base,
      id,
      resolvedId: resolved,
      isNewStoryAsset: false,
      isInstalled: isFinal(resolved),
      effectiveStatus: isFinal(resolved) ? 'final' : 'placeholder'
    };
  }
  return null;
}

export function resolveStoryVisual(id, failedSet = null) {
  const info = getStoryAsset(id);
  if (!info) {
    return {
      id: id || '',
      found: false,
      mode: 'fallback-svg',
      fallbackKind: 'svg-generic',
      alt: '物語の情景',
      imgPath: null,
      isPlaceholder: true
    };
  }

  // Official image installed and not failed
  if (info.isInstalled && !(failedSet && failedSet.has(info.resolvedId || info.id))) {
    return {
      id: info.id,
      found: true,
      mode: 'image',
      imgPath: info.path,
      alt: info.alt,
      isPlaceholder: false
    };
  }

  // New story asset falling back to an existing official image (e.g., Titi expression -> titi / titi-smile)
  if (info.isNewStoryAsset && info.fallbackExistingId) {
    const fbResolved = resolveAssetId(info.fallbackExistingId);
    if (isFinal(fbResolved) && !(failedSet && failedSet.has(fbResolved))) {
      return {
        id: info.id,
        found: true,
        mode: info.kind === 'still' ? 'image-with-overlay' : 'image-fallback',
        imgPath: assets[fbResolved].path,
        fallbackKind: info.fallbackKind,
        alt: info.alt,
        isPlaceholder: true,
        expressionTone: info.id
      };
    }
  }

  return {
    id: info.id,
    found: true,
    mode: 'fallback-svg',
    fallbackKind: info.fallbackKind || 'svg-generic',
    alt: info.alt,
    imgPath: null,
    isPlaceholder: true
  };
}

export function storyFallbackSvg(kind) {
  switch (kind) {
    case 'svg-letter':
      return `<svg class="story-prop-svg" viewBox="0 0 320 220" role="img" aria-label="祖母セレスティアからの手紙と魔法鍵">
        <defs>
          <linearGradient id="stParch" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f7ecd4"/><stop offset="100%" stop-color="#e3cca0"/>
          </linearGradient>
          <radialGradient id="stWax" cx="50%" cy="40%" r="55%">
            <stop offset="0%" stop-color="#e87996"/><stop offset="100%" stop-color="#8c2648"/>
          </radialGradient>
        </defs>
        <rect x="28" y="24" width="264" height="172" rx="12" fill="url(#stParch)" stroke="#b89352" stroke-width="3"/>
        <path d="M28 36 L160 124 L292 36" fill="none" stroke="#c7a568" stroke-width="2.5"/>
        <path d="M28 186 L124 108 M292 186 L196 108" fill="none" stroke="#d5b880" stroke-width="1.8" opacity="0.7"/>
        <circle cx="160" cy="118" r="24" fill="url(#stWax)" stroke="#f6d58f" stroke-width="2"/>
        <path d="M160 107 C155 101 146 105 148 113 C150 120 160 127 160 127 C160 127 170 120 172 113 C174 105 165 101 160 107 Z" fill="#fce4ec"/>
        <g transform="translate(226,134) rotate(-26)">
          <circle cx="0" cy="0" r="14" fill="none" stroke="#f5d487" stroke-width="4"/>
          <path d="M14 0 L52 0 M38 0 L38 10 M48 0 L48 8" stroke="#f5d487" stroke-width="4" stroke-linecap="round"/>
        </g>
      </svg>`;
    case 'svg-journal':
      return `<svg class="story-prop-svg" viewBox="0 0 320 220" role="img" aria-label="セレスティアの研究日誌">
        <defs>
          <linearGradient id="stCover" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#533267"/><stop offset="100%" stop-color="#2c193b"/>
          </linearGradient>
        </defs>
        <rect x="52" y="18" width="216" height="184" rx="10" fill="url(#stCover)" stroke="#e6c37a" stroke-width="3"/>
        <rect x="68" y="30" width="184" height="160" rx="6" fill="none" stroke="#d7b269" stroke-width="1.5" stroke-dasharray="4 3"/>
        <circle cx="160" cy="96" r="30" fill="none" stroke="#f3d693" stroke-width="2"/>
        <path d="M160 72 L166 90 L184 96 L166 102 L160 120 L154 102 L136 96 L154 90 Z" fill="#f7e2a8"/>
        <line x1="108" y1="146" x2="212" y2="146" stroke="#d7b269" stroke-width="2"/>
        <line x1="124" y1="160" x2="196" y2="160" stroke="#c39d58" stroke-width="1.5"/>
      </svg>`;
    case 'svg-celestia-portrait':
      return `<svg class="story-portrait-svg" viewBox="0 0 240 320" role="img" aria-label="セレスティア・メルレットの肖像（仮素材）">
        <defs>
          <radialGradient id="celAura" cx="50%" cy="38%" r="54%">
            <stop offset="0%" stop-color="#f8e1a6" stop-opacity="0.55"/>
            <stop offset="65%" stop-color="#7c569e" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#261734" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="celRobe" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#6b4988"/><stop offset="100%" stop-color="#2c1c3e"/>
          </linearGradient>
        </defs>
        <circle cx="120" cy="128" r="102" fill="url(#celAura)"/>
        <path d="M52 310 C58 228 84 196 120 196 C156 196 182 228 188 310 Z" fill="url(#celRobe)" stroke="#e6c37a" stroke-width="2"/>
        <path d="M90 198 L120 226 L150 198" fill="none" stroke="#f5d996" stroke-width="2.5"/>
        <circle cx="120" cy="118" r="42" fill="#f2dfd0" stroke="#c8a78e" stroke-width="1.5"/>
        <path d="M74 126 C72 78 96 62 120 62 C144 62 168 78 166 126 C156 96 142 86 120 86 C98 86 84 96 74 126 Z" fill="#dfd5e8" stroke="#b9a8ca" stroke-width="1.5"/>
        <circle cx="106" cy="122" r="3" fill="#4f3768"/><circle cx="134" cy="122" r="3" fill="#4f3768"/>
        <path d="M111 138 Q120 145 129 138" fill="none" stroke="#8a5a68" stroke-width="2" stroke-linecap="round"/>
        <path d="M120 232 C116 227 110 230 112 236 C114 241 120 245 120 245 C120 245 126 241 128 236 C130 230 124 227 120 232 Z" fill="#f6d58f"/>
      </svg>`;
    case 'svg-celestia-echo':
      return `<svg class="story-portrait-svg is-echo" viewBox="0 0 240 320" role="img" aria-label="セレスティアの夢の残響（仮素材）">
        <defs>
          <radialGradient id="echoGlow" cx="50%" cy="40%" r="55%">
            <stop offset="0%" stop-color="#d7ecff" stop-opacity="0.85"/>
            <stop offset="55%" stop-color="#9e87e8" stop-opacity="0.35"/>
            <stop offset="100%" stop-color="#201438" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <circle cx="120" cy="134" r="106" fill="url(#echoGlow)"/>
        <path d="M60 308 C66 228 88 196 120 196 C152 196 174 228 180 308 Z" fill="#b7c6ff" fill-opacity="0.34" stroke="#e4f2ff" stroke-width="1.8" stroke-dasharray="5 3"/>
        <circle cx="120" cy="118" r="40" fill="#e8f3ff" fill-opacity="0.52" stroke="#ffffff" stroke-width="1.6"/>
        <path d="M78 122 C78 76 100 62 120 62 C140 62 162 76 162 122" fill="none" stroke="#eef7ff" stroke-width="3" opacity="0.8"/>
        <circle cx="72" cy="84" r="4" fill="#fff6d0"/><circle cx="174" cy="96" r="3" fill="#cfe9ff"/><circle cx="164" cy="184" r="3.5" fill="#fff6d0"/>
      </svg>`;
    case 'svg-great-seal':
      return `<svg class="story-still-svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id="gsBg" cx="50%" cy="45%" r="65%">
            <stop offset="0%" stop-color="#3a2866"/><stop offset="60%" stop-color="#1d1438"/><stop offset="100%" stop-color="#0d081c"/>
          </radialGradient>
        </defs>
        <rect width="960" height="540" fill="url(#gsBg)"/>
        <circle cx="480" cy="240" r="170" fill="none" stroke="#c8b0ff" stroke-width="2" stroke-dasharray="8 6" opacity="0.55"/>
        <circle cx="480" cy="240" r="126" fill="none" stroke="#f5d487" stroke-width="2.5" opacity="0.72"/>
        <circle cx="480" cy="240" r="78" fill="none" stroke="#9cc6ff" stroke-width="1.8" opacity="0.6"/>
        <g stroke="#f5d487" stroke-width="2" opacity="0.5">
          <line x1="480" y1="70" x2="480" y2="112"/><line x1="480" y1="368" x2="480" y2="410"/>
          <line x1="310" y1="240" x2="352" y2="240"/><line x1="608" y1="240" x2="650" y2="240"/>
        </g>
        <path d="M480 202 C466 184 438 194 444 218 C450 240 480 264 480 264 C480 264 510 240 516 218 C522 194 494 184 480 202 Z" fill="#f6d893" fill-opacity="0.28" stroke="#f6d893" stroke-width="2.5"/>
      </svg>`;
    case 'svg-dream-spring':
      return `<svg class="story-still-svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <radialGradient id="dsBg" cx="50%" cy="46%" r="65%">
            <stop offset="0%" stop-color="#7c4ea8"/><stop offset="45%" stop-color="#35205a"/><stop offset="100%" stop-color="#140c29"/>
          </radialGradient>
        </defs>
        <rect width="960" height="540" fill="url(#dsBg)"/>
        <circle cx="480" cy="240" r="185" fill="none" stroke="#ffe49c" stroke-width="3" opacity="0.75"/>
        <circle cx="480" cy="240" r="130" fill="none" stroke="#ffb7d5" stroke-width="2" stroke-dasharray="10 5" opacity="0.7"/>
        <circle cx="480" cy="240" r="64" fill="#ffe6a8" fill-opacity="0.26" stroke="#fff3cd" stroke-width="2.5"/>
        <g stroke="#fff0be" stroke-width="2.2" opacity="0.65">
          <line x1="480" y1="55" x2="480" y2="425"/><line x1="295" y1="240" x2="665" y2="240"/>
          <line x1="350" y1="110" x2="610" y2="370"/><line x1="610" y1="110" x2="350" y2="370"/>
        </g>
      </svg>`;
    default:
      return `<svg class="story-prop-svg" viewBox="0 0 240 160" aria-hidden="true">
        <circle cx="120" cy="80" r="52" fill="none" stroke="#e6c37a" stroke-width="2" opacity="0.6"/>
        <path d="M120 44 L128 72 L156 80 L128 88 L120 116 L112 88 L84 80 L112 72 Z" fill="#f7e2a8" opacity="0.75"/>
      </svg>`;
  }
}
