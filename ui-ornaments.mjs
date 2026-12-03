// Shared fantasy UI SVG icons, filigree ornaments, magic circle, and rich scenic fallback layers.
// All graphics are inline SVG so the app stays 100% static and GitHub Pages compatible.
// Every scenic fallback automatically yields to official .webp art once installed in /art/final/.

const ICONS = {
  lab: '<path d="M4 11.5 12 4.5l8 7"/><path d="M6.5 10.5V19h11v-8.5"/><path d="M10.2 19v-4.5h3.6V19"/><circle cx="12" cy="8.7" r="1.1" fill="currentColor" stroke="none"/>',
  map: '<circle cx="12" cy="12" r="8"/><path d="m15.6 8.4-2.2 5-5 2.2 2.2-5 5-2.2Z"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
  pets: '<circle cx="7.5" cy="7.2" r="2.2"/><circle cx="16.5" cy="7.2" r="2.2"/><circle cx="12" cy="13" r="6"/><circle cx="10" cy="12.2" r=".8" fill="currentColor" stroke="none"/><circle cx="14" cy="12.2" r=".8" fill="currentColor" stroke="none"/><path d="M10.8 14.8c.7.6 1.7.6 2.4 0"/>',
  repair: '<path d="M14.5 5.5a4 4 0 0 0-4.9 4.9L5 15l2 2 4.6-4.6a4 4 0 0 0 4.9-4.9l-2.3 2.3-2-2 2.3-2.3Z"/><path d="M16.5 14.5 19 17"/><circle cx="17.5" cy="17.5" r="2"/>',
  awaken: '<path d="M12 3.2 14 9l5.8 2-5.8 2-2 5.8-2-5.8L4.2 11 10 9l2-5.8Z"/><circle cx="12" cy="11" r="7.4" stroke-dasharray="2.4 2.2" opacity=".75"/>',
  craft: '<path d="M9.5 4h5"/><path d="M10.5 4v4.4L6.2 16a2.4 2.4 0 0 0 2.1 3.5h7.4a2.4 2.4 0 0 0 2.1-3.5l-4.3-7.6V4"/><path d="M8.1 14.2h7.8"/>',
  evolve: '<path d="M12 18V7"/><path d="M12 12c-3.8-.3-6.5-2.5-6.5-5.6 2.8.2 5.2 1.8 6.5 4.2 1.3-2.4 3.7-4 6.5-4.2 0 3.1-2.7 5.3-6.5 5.6Z"/><path d="m9.5 17 2.5 2.5 2.5-2.5"/>',
  fusion: '<path d="m8.2 5.5 3.6 4.2-3.6 4.2-3.6-4.2 3.6-4.2Z"/><path d="m15.8 10.1 3.6 4.2-3.6 4.2-3.6-4.2 3.6-4.2Z"/>',
  book: '<path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H12v16H7.5A2.5 2.5 0 0 0 5 21V5.5Z"/><path d="M19 5.5A2.5 2.5 0 0 0 16.5 3H12v16h4.5a2.5 2.5 0 0 1 2.5 2V5.5Z"/><path d="M8 7.5h2M14 7.5h2M14 11h2"/>',
  quest: '<path d="M18.2 4.8c-3.8.5-7.4 2.8-9.8 6.6L6.8 16l4.6-1.6c3.8-2.4 6.1-6 6.8-9.6Z"/><path d="M5.5 19.5h13"/>',
  contest: '<path d="M4.5 16.5 6 8l4 3.4L12 6l2 5.4L18 8l1.5 8.5h-15Z"/><path d="M5.5 19h13"/>',
  bag: '<rect x="4.5" y="8" width="15" height="11" rx="2"/><path d="M8 8V6.5a4 4 0 0 1 8 0V8"/><path d="M4.5 12.5h15"/><circle cx="12" cy="12.5" r="1.4" fill="currentColor" stroke="none"/>',
  rest: '<path d="M16.8 14.6A6.5 6.5 0 0 1 9.4 7.2a6.5 6.5 0 1 0 7.4 7.4Z"/><path d="M16.5 5.5v2.4M15.3 6.7h2.4"/>',
  settings: '<circle cx="12" cy="12" r="3.1"/><path d="M12 4.2v2.1M12 17.7v2.1M4.2 12h2.1M17.7 12h2.1M6.5 6.5l1.5 1.5M16 16l1.5 1.5M17.5 6.5 16 8M8 16l-1.5 1.5"/>',
  title: '<path d="M9.5 6H6a1.5 1.5 0 0 0-1.5 1.5v9A1.5 1.5 0 0 0 6 18h3.5"/><path d="M14.5 8.5 19 12l-4.5 3.5"/><path d="M10 12h9"/>',
  back: '<path d="M15.5 6.5 9.5 12l6 5.5"/><path d="M10 12h8"/>',
  key: '<circle cx="8.5" cy="12" r="3.5"/><path d="M12 12h7.5M16.5 12v2.6M19 12v2"/>',
  sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 4.2v2M12 17.8v2M4.2 12h2M17.8 12h2M6.5 6.5l1.4 1.4M16.1 16.1l1.4 1.4M17.5 6.5l-1.4 1.4M7.9 16.1l-1.4 1.4"/>',
  sunset: '<path d="M4.5 16.5h15"/><path d="M7.5 16.5a4.5 4.5 0 0 1 9 0"/><path d="M12 7v2.2M6.8 10.5l1.5 1.5M17.2 10.5l-1.5 1.5"/>',
  moon: '<path d="M16.5 14.8A6.3 6.3 0 0 1 9.2 7.5a6.3 6.3 0 1 0 7.3 7.3Z"/>',
  gem: '<path d="M7.5 5h9l3.5 5-8 9.5L4 10l3.5-5Z"/><path d="M4 10h16M9.5 5l-1 5 3.5 9.5M14.5 5l1 5-3.5 9.5"/>',
  star: '<path d="M12 3.5 14.3 9.2l5.7.6-4.4 3.8 1.3 5.8L12 16.3l-4.9 3.1 1.3-5.8L4 9.8l5.7-.6L12 3.5Z"/>',
  sparkles: '<path d="M12 3.5 13.6 8.4 18.5 10l-4.9 1.6L12 16.5l-1.6-4.9L5.5 10l4.9-1.6L12 3.5Z"/><path d="M18.2 15.2 19 17.5l2.3.8-2.3.8-.8 2.3-.8-2.3-2.3-.8 2.3-.8.8-2.3Z"/>',
  heart: '<path d="M12 19.5s-6.5-4.3-8.2-8.2C2.6 8.5 4.4 5.5 7.4 5.5c1.8 0 3.3 1 4.6 2.5 1.3-1.5 2.8-2.5 4.6-2.5 3 0 4.8 3 3.6 5.8-1.7 3.9-8.2 8.2-8.2 8.2Z"/>',
  leaf: '<path d="M6 18C6 11 11 6 19 5c-1 8-6 13-13 13Z"/><path d="M6 18c3-3 6-6 9-9"/>',
  chest: '<rect x="4" y="8" width="16" height="11" rx="2"/><path d="M4 12h16M9 8v4m6-4v4"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
  eye: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.7"/>',
  obstacle: '<path d="M12 4 20 18.5H4L12 4Z"/><path d="M12 10v4"/><circle cx="12" cy="16" r=".8" fill="currentColor" stroke="none"/>',
  food: '<path d="M5 13h14a6 6 0 0 1-12 0Z"/><path d="M8 10c0-2 1.8-3.5 4-3.5s4 1.5 4 3.5"/><circle cx="12" cy="5.5" r="1.1" fill="currentColor" stroke="none"/>',
  play: '<circle cx="12" cy="12" r="7.5"/><path d="M9.5 9.5 15 12l-5.5 2.5Z" fill="currentColor" stroke="none"/>',
  strength: '<path d="M6 15.5 15.5 6M14 5l5 5M5 14l5 5"/>',
  study: '<path d="M5 6h14v12H5z"/><path d="M8 10h8M8 14h5"/>',
  magic: '<path d="m14.5 6.5 3 3-9.5 9.5-3-3 9.5-9.5Z"/><path d="M16 4v2M19 7h2"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  seal: '<circle cx="12" cy="12" r="6.5"/><path d="m9.2 12 2 2 3.8-4"/>',
};

export function svgIcon(name, cls = 'ico') {
  const body = ICONS[name] ?? ICONS.star;
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export function nodeIcon(type) {
  const map = {
    '入口': 'lab',
    '採取': 'gem',
    '玩具': 'chest',
    '観察': 'eye',
    '障害': 'obstacle',
    '修復': 'sparkles',
    '休息': 'leaf',
  };
  return svgIcon(map[type] ?? 'star', 'ico node-ico');
}

export function trainingIcon(key) {
  const map = { feed: 'food', play: 'heart', strength: 'strength', magic: 'magic', study: 'study' };
  return svgIcon(map[key] ?? 'sparkles', 'ico');
}

export function phaseIcon(phaseIndex) {
  return svgIcon(phaseIndex === 0 ? 'sun' : phaseIndex === 1 ? 'sunset' : 'moon', 'ico ico-phase');
}

export function filigreeCorners() {
  return '<span class="filigree tl" aria-hidden="true"></span><span class="filigree tr" aria-hidden="true"></span><span class="filigree bl" aria-hidden="true"></span><span class="filigree br" aria-hidden="true"></span>';
}

// Title fallback scene (yields automatically to scene-title.webp)
export function titleBackdropSvg() {
  return `<svg class="scene-fallback-svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <radialGradient id="tl-sky" cx="68%" cy="34%" r="68%">
        <stop offset="0%" stop-color="#966bb5"/>
        <stop offset="38%" stop-color="#53356d"/>
        <stop offset="76%" stop-color="#2a183b"/>
        <stop offset="100%" stop-color="#180e25"/>
      </radialGradient>
      <radialGradient id="tl-moon" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#fff8e0" stop-opacity=".95"/>
        <stop offset="45%" stop-color="#f7d7a8" stop-opacity=".42"/>
        <stop offset="100%" stop-color="#f3a6c3" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="tl-lamp" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ffe7b0" stop-opacity=".82"/>
        <stop offset="45%" stop-color="#e9a578" stop-opacity=".28"/>
        <stop offset="100%" stop-color="#e9a578" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="tl-glass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#cfc0ff" stop-opacity=".46"/>
        <stop offset="52%" stop-color="#f6bad8" stop-opacity=".32"/>
        <stop offset="100%" stop-color="#ffe6bc" stop-opacity=".2"/>
      </linearGradient>
      <linearGradient id="tl-table" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#693b5c"/>
        <stop offset="100%" stop-color="#2b1632"/>
      </linearGradient>
    </defs>
    <rect width="960" height="540" fill="url(#tl-sky)"/>
    <g opacity=".92">
      <path d="M505 420V165C505 74 592 24 686 24S867 74 867 165v255Z" fill="url(#tl-glass)" stroke="#ecc88b" stroke-opacity=".55" stroke-width="3"/>
      <path d="M538 420V172C538 102 604 58 686 58s148 44 148 114v248" fill="none" stroke="#f7dca9" stroke-opacity=".32" stroke-width="1.6"/>
      <line x1="686" y1="26" x2="686" y2="420" stroke="#e2bc82" stroke-opacity=".36" stroke-width="2"/>
      <line x1="600" y1="62" x2="600" y2="420" stroke="#e2bc82" stroke-opacity=".26" stroke-width="1.5"/>
      <line x1="772" y1="62" x2="772" y2="420" stroke="#e2bc82" stroke-opacity=".26" stroke-width="1.5"/>
      <path d="M505 198h362M505 296h362" stroke="#e2bc82" stroke-opacity=".26" stroke-width="1.5"/>
      <polygon points="686,74 728,126 686,178 644,126" fill="#ffe7bd" fill-opacity=".25" stroke="#f7d89f" stroke-opacity=".46"/>
      <polygon points="600,114 630,152 600,190 570,152" fill="#f3a6c3" fill-opacity=".24" stroke="#f5d59c" stroke-opacity=".36"/>
      <polygon points="772,114 802,152 772,190 742,152" fill="#a8d8ff" fill-opacity=".24" stroke="#f5d59c" stroke-opacity=".36"/>
    </g>
    <circle cx="686" cy="140" r="145" fill="url(#tl-moon)"/>
    <g stroke="#ecc98c" stroke-opacity=".34" fill="none">
      <circle cx="836" cy="118" r="56" stroke-width="1.6" stroke-dasharray="6 4"/>
      <circle cx="836" cy="118" r="42" stroke-width="1.1"/>
      <circle cx="485" cy="95" r="32" stroke-width="1.2" stroke-dasharray="4 4"/>
    </g>
    <path d="M555 370v-62l16-34 16 34v62M615 370v-90l22-46 22 46v90M674 370v-112l12-30 12 30v112M724 370v-78l18-36 18 36v78M782 370v-52l14-26 14 26v52" fill="#b49be0" fill-opacity=".24"/>
    <g fill="#fff0c9" opacity=".82">
      <circle cx="565" cy="82" r="2.5"/><circle cx="745" cy="70" r="3"/><circle cx="820" cy="186" r="2.2"/>
      <circle cx="495" cy="215" r="2.5"/><circle cx="638" cy="222" r="2"/><circle cx="888" cy="148" r="2.8"/>
      <path d="M532 128l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/>
      <path d="M798 84l2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.5Z"/>
    </g>
    <path d="M0 398 Q480 374 960 398 L960 540 L0 540 Z" fill="url(#tl-table)"/>
    <path d="M0 398 Q480 374 960 398" fill="none" stroke="#ecc98c" stroke-opacity=".62" stroke-width="2.5"/>
    <path d="M0 406 Q480 382 960 406" fill="none" stroke="#f3a6c3" stroke-opacity=".3" stroke-width="1"/>
    <circle cx="685" cy="390" r="200" fill="url(#tl-lamp)"/>
  </svg>`;
}

// Lab fallback scene (yields automatically to scene-lab.webp)
export function labBackdropSvg(phase = 0) {
  const sky = [
    ['#d7d2ff', '#f7cde2', '#ffe9cb'],
    ['#9f6ba0', '#e99eb2', '#ffd39d'],
    ['#36285c', '#5b3974', '#221535'],
  ][phase] ?? ['#d7d2ff', '#f7cde2', '#ffe9cb'];
  const wall = phase === 2 ? '#281837' : phase === 1 ? '#3b2442' : '#3d2848';
  return `<svg class="scene-fallback-svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="lb-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${sky[0]}"/>
        <stop offset="56%" stop-color="${sky[1]}"/>
        <stop offset="100%" stop-color="${sky[2]}"/>
      </linearGradient>
      <radialGradient id="lb-warm" cx="52%" cy="56%" r="54%">
        <stop offset="0%" stop-color="#ffe7b5" stop-opacity=".44"/>
        <stop offset="50%" stop-color="#f3a6c3" stop-opacity=".16"/>
        <stop offset="100%" stop-color="#21122e" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="lb-lantern" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#fff4c7" stop-opacity=".95"/>
        <stop offset="35%" stop-color="#f5b878" stop-opacity=".45"/>
        <stop offset="100%" stop-color="#f5b878" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="lb-table" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#703f60"/>
        <stop offset="38%" stop-color="#4e2948"/>
        <stop offset="100%" stop-color="#29152f"/>
      </linearGradient>
      <linearGradient id="lb-brass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fff0c5"/>
        <stop offset="50%" stop-color="#d8a25e"/>
        <stop offset="100%" stop-color="#875632"/>
      </linearGradient>
    </defs>
    <rect width="960" height="540" fill="${wall}"/>
    <g>
      <path d="M475 350V108C475 44 532 10 595 10s120 34 120 98v242Z" fill="url(#lb-sky)" stroke="#d9aa6c" stroke-width="3.5"/>
      <path d="M685 350V128C685 68 738 30 798 30s112 38 112 98v222Z" fill="url(#lb-sky)" opacity=".88" stroke="#d9aa6c" stroke-width="3"/>
      <path d="M520 340v-74l18-42 18 42v74M565 340v-112l24-52 24 52v112M622 340v-86l16-34 16 34v86M730 340v-65l20-38 20 38v65" fill="#7c63a5" fill-opacity="${phase === 2 ? '.52' : '.28'}"/>
      <g stroke="#e6c086" stroke-opacity=".58" stroke-width="2" fill="none">
        <line x1="595" y1="12" x2="595" y2="350"/><line x1="535" y1="40" x2="535" y2="350"/><line x1="655" y1="40" x2="655" y2="350"/>
        <line x1="475" y1="170" x2="715" y2="170"/><line x1="475" y1="260" x2="715" y2="260"/>
        <line x1="798" y1="30" x2="798" y2="350"/><line x1="685" y1="190" x2="910" y2="190"/>
      </g>
      <polygon points="595,48 625,92 595,136 565,92" fill="#f7b2d4" fill-opacity=".34" stroke="#ffe5b4" stroke-opacity=".55"/>
      <polygon points="535,96 558,128 535,160 512,128" fill="#a8d8ff" fill-opacity=".3" stroke="#ffe5b4" stroke-opacity=".45"/>
      <polygon points="655,96 678,128 655,160 632,128" fill="#ffe4a3" fill-opacity=".3" stroke="#ffe5b4" stroke-opacity=".45"/>
    </g>
    <g fill="#2b1936" stroke="#8a6255" stroke-opacity=".55" stroke-width="1.5">
      <rect x="64" y="68" width="248" height="295" rx="6" fill-opacity=".72"/>
      <line x1="64" y1="150" x2="312" y2="150" stroke-width="4" stroke="#7d534a"/>
      <line x1="64" y1="234" x2="312" y2="234" stroke-width="4" stroke="#7d534a"/>
      <rect x="92" y="106" width="16" height="42" rx="2" fill="#633a6b"/><rect x="111" y="112" width="14" height="36" rx="2" fill="#894c6e"/>
      <rect x="128" y="102" width="18" height="46" rx="2" fill="#4f3b72"/>
      <circle cx="235" cy="128" r="18" fill="#b483df" fill-opacity=".35" stroke="#ecc98c"/>
      <circle cx="272" cy="133" r="13" fill="#f3a6c3" fill-opacity=".35" stroke="#ecc98c"/>
      <rect x="208" y="196" width="22" height="36" rx="6" fill="#77b6e8" fill-opacity=".35"/>
      <rect x="240" y="204" width="18" height="28" rx="5" fill="#f3a6c3" fill-opacity=".4"/>
    </g>
    <g stroke="url(#lb-brass)" fill="none" opacity=".82">
      <circle cx="852" cy="124" r="46" stroke-width="3.5" stroke-dasharray="10 6"/>
      <circle cx="852" cy="124" r="30" stroke-width="2"/>
      <circle cx="852" cy="242" r="44" fill="#a274f5" fill-opacity=".22" stroke-width="3"/>
      <ellipse cx="852" cy="256" rx="34" ry="12" fill="#d8a8ff" fill-opacity=".45" stroke="none"/>
      <line x1="792" y1="124" x2="792" y2="352" stroke-width="4"/>
      <line x1="792" y1="242" x2="808" y2="242" stroke-width="3"/>
    </g>
    <rect width="960" height="540" fill="url(#lb-warm)"/>
    <path d="M0 364 Q480 342 960 364 L960 540 L0 540 Z" fill="url(#lb-table)"/>
    <path d="M0 364 Q480 342 960 364" fill="none" stroke="#ecc98c" stroke-opacity=".72" stroke-width="2.5"/>
    <path d="M0 374 Q480 352 960 374" fill="none" stroke="#f3a6c3" stroke-opacity=".32" stroke-width="1.2" stroke-dasharray="6 4"/>
    <circle cx="144" cy="402" r="126" fill="url(#lb-lantern)"/>
    <g transform="translate(116 358)">
      <path d="M12 18h32l5 42H7l5-42Z" fill="#ffe7b0" fill-opacity=".34" stroke="url(#lb-brass)" stroke-width="2.4"/>
      <path d="M14 18C18 4 38 4 42 18" fill="none" stroke="url(#lb-brass)" stroke-width="2.4"/>
      <ellipse cx="28" cy="42" rx="10" ry="14" fill="#fff9dd" opacity=".92"/>
      <rect x="4" y="58" width="48" height="8" rx="4" fill="url(#lb-brass)"/>
    </g>
    ${phase === 2 ? `<g fill="#fff1c4" opacity=".88"><circle cx="520" cy="68" r="2.2"/><circle cx="630" cy="56" r="2.6"/><circle cx="760" cy="78" r="2"/><circle cx="842" cy="64" r="2.4"/><path d="M578 148l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5Z"/></g>` : ''}
  </svg>`;
}

// Awakening fallback scene (yields automatically to scene-awaken.webp)
export function awakenBackdropSvg() {
  return `<svg class="scene-fallback-svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <radialGradient id="aw-bg" cx="46%" cy="48%" r="65%">
        <stop offset="0%" stop-color="#6e4796"/>
        <stop offset="48%" stop-color="#382252"/>
        <stop offset="100%" stop-color="#1a0f28"/>
      </radialGradient>
      <radialGradient id="aw-aura" cx="46%" cy="54%" r="38%">
        <stop offset="0%" stop-color="#f7c8ff" stop-opacity=".48"/>
        <stop offset="52%" stop-color="#a875e6" stop-opacity=".22"/>
        <stop offset="100%" stop-color="#221336" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="aw-lamp" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#fff0bc" stop-opacity=".88"/>
        <stop offset="45%" stop-color="#e99f68" stop-opacity=".35"/>
        <stop offset="100%" stop-color="#e99f68" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="960" height="540" fill="url(#aw-bg)"/>
    <path d="M350 355V86C350 28 408 2 475 2s125 26 125 84v269Z" fill="#7c63a8" fill-opacity=".28" stroke="#ecc98c" stroke-opacity=".42" stroke-width="2.5"/>
    <line x1="475" y1="6" x2="475" y2="355" stroke="#ecc98c" stroke-opacity=".25" stroke-width="1.5"/>
    <line x1="350" y1="168" x2="600" y2="168" stroke="#ecc98c" stroke-opacity=".22" stroke-width="1.5"/>
    <g stroke="#ecc98c" fill="#ffe8b0" opacity=".82">
      <line x1="258" y1="0" x2="258" y2="96" stroke-width="1.2" opacity=".6"/>
      <path d="M258 96l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" stroke="none"/>
      <line x1="305" y1="0" x2="305" y2="56" stroke-width="1.2" opacity=".5"/>
      <path d="M312 68a14 14 0 1 1-14-14 10 10 0 0 0 14 14Z" stroke="none"/>
      <line x1="650" y1="0" x2="650" y2="74" stroke-width="1.2" opacity=".5"/>
      <path d="M650 74l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5Z" stroke="none"/>
    </g>
    <rect width="960" height="540" fill="url(#aw-aura)"/>
    <path d="M0 378 Q460 336 960 378 L960 540 L0 540 Z" fill="#2d1a3e"/>
    <path d="M0 378 Q460 336 960 378" fill="none" stroke="#ecc98c" stroke-opacity=".58" stroke-width="2"/>
    <circle cx="88" cy="434" r="105" fill="url(#aw-lamp)"/>
  </svg>`;
}

// Book desk fallback scene (yields automatically to scene-book.webp)
export function bookBackdropSvg() {
  return `<svg class="scene-fallback-svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <radialGradient id="bk-bg" cx="50%" cy="35%" r="72%">
        <stop offset="0%" stop-color="#603e7d"/>
        <stop offset="55%" stop-color="#321f48"/>
        <stop offset="100%" stop-color="#1a0f28"/>
      </radialGradient>
      <radialGradient id="bk-glow" cx="12%" cy="86%" r="34%">
        <stop offset="0%" stop-color="#ffdfa0" stop-opacity=".7"/>
        <stop offset="50%" stop-color="#e39d72" stop-opacity=".22"/>
        <stop offset="100%" stop-color="#221232" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="960" height="540" fill="url(#bk-bg)"/>
    <g stroke="#ecc98c" stroke-opacity=".22" fill="none">
      <circle cx="140" cy="70" r="46" stroke-dasharray="5 5"/>
      <circle cx="835" cy="76" r="54" stroke-dasharray="6 5"/>
    </g>
    <path d="M0 448 Q480 430 960 448 L960 540 L0 540 Z" fill="#261534"/>
    <rect width="960" height="540" fill="url(#bk-glow)"/>
    <g fill="#fff1c4" opacity=".7">
      <circle cx="260" cy="36" r="2.2"/><circle cx="480" cy="24" r="2.8"/><circle cx="712" cy="38" r="2.2"/>
    </g>
  </svg>`;
}

// Event opening fallback scene (yields automatically to event-opening.webp)
export function openingBackdropSvg(line = 0) {
  const glowX = [50, 56, 46][line] ?? 50;
  return `<svg class="scene-fallback-svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <radialGradient id="op-sky" cx="${glowX}%" cy="34%" r="65%">
        <stop offset="0%" stop-color="#ffe7b5" stop-opacity=".55"/>
        <stop offset="40%" stop-color="#6b4488"/>
        <stop offset="85%" stop-color="#281639"/>
        <stop offset="100%" stop-color="#170c22"/>
      </radialGradient>
    </defs>
    <rect width="960" height="540" fill="url(#op-sky)"/>
    <path d="M350 410V152C350 74 408 32 480 32s130 42 130 120v258Z" fill="#ffe6ba" fill-opacity=".14" stroke="#ecc88b" stroke-opacity=".65" stroke-width="3"/>
    <path d="M372 410V158C372 95 420 58 480 58s108 37 108 100v252" fill="none" stroke="#fff2cc" stroke-opacity=".35" stroke-width="1.5"/>
    <circle cx="480" cy="146" r="56" fill="#fff2cc" fill-opacity=".22"/>
    <path d="M0 370 Q480 348 960 370 L960 540 L0 540 Z" fill="#2b1736"/>
    <g fill="#fff1c6" opacity=".82">
      <path d="M250 112l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/>
      <path d="M720 128l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/>
      <circle cx="310" cy="84" r="2.4"/><circle cx="655" cy="92" r="2.6"/><circle cx="480" cy="88" r="3"/>
    </g>
  </svg>`;
}

// 6 distinct thematic regional SVG backdrops (yield automatically to area-0.webp .. area-5.webp)
export function areaBackdropSvg(index = 0) {
  const themes = [
    // 0: こんぺいとうの森 (Pastel Blossom & Confeito Sugar Forest)
    {
      sky: ['#d8c4ff', '#f7bed8', '#ffe7c4'],
      hill1: '#7c5e94',
      hill2: '#4d3b66',
      water: '#9ed5f5',
      accent: '#ffb5d5',
      extra: `<g fill="#ffb6d8" opacity=".46"><circle cx="160" cy="110" r="88"/><circle cx="290" cy="86" r="76"/><circle cx="770" cy="118" r="92"/></g>
        <path d="M410 385 Q480 345 550 385" fill="none" stroke="#ecc88b" stroke-width="6" opacity=".75"/>
        <g fill="#ffe8aa" opacity=".85"><path d="M240 245l4 9 9 4-9 4-4 9-4-9-9-4 9-4Z"/><path d="M710 218l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/></g>`,
    },
    // 1: マシュマロ雲海 (Pastel Marshmallow Clouds & Rainbow)
    {
      sky: ['#a8c9ff', '#e4c7ff', '#ffe2da'],
      hill1: '#f5dff2',
      hill2: '#cbb7ea',
      water: '#f9e8ff',
      accent: '#fff3e6',
      extra: `<path d="M120 330 C270 110 690 110 840 330" fill="none" stroke="#ffb7d5" stroke-width="18" opacity=".32"/>
        <path d="M138 330 C282 128 678 128 822 330" fill="none" stroke="#ffe5a3" stroke-width="14" opacity=".3"/>
        <path d="M156 330 C294 146 666 146 804 330" fill="none" stroke="#a7e6ff" stroke-width="12" opacity=".3"/>
        <g fill="#fff7fb" opacity=".76"><circle cx="180" cy="390" r="74"/><circle cx="280" cy="405" r="86"/><circle cx="490" cy="420" r="95"/><circle cx="720" cy="395" r="84"/><circle cx="850" cy="410" r="72"/></g>`,
    },
    // 2: ジュエルクリスタル洞窟 (Luminous Amethyst & Sapphire Crystal Cavern)
    {
      sky: ['#1b234d', '#312f6e', '#593d80'],
      hill1: '#282d5e',
      hill2: '#1b1d40',
      water: '#6eb4f5',
      accent: '#c2a6ff',
      extra: `<g opacity=".72">
        <polygon points="110,410 148,185 196,410" fill="#7fc8ff" fill-opacity=".35" stroke="#dff2ff" stroke-width="1.5"/>
        <polygon points="172,410 215,245 258,410" fill="#d29eff" fill-opacity=".38" stroke="#f3e2ff" stroke-width="1.5"/>
        <polygon points="735,410 785,170 840,410" fill="#9bd8ff" fill-opacity=".36" stroke="#dff2ff" stroke-width="1.5"/>
        <polygon points="680,410 722,250 762,410" fill="#f3a6d8" fill-opacity=".32" stroke="#ffe4f5" stroke-width="1.5"/>
      </g>`,
    },
    // 3: 人魚のソーダ湖 (Sparkling Aqua Soda Lake & Pearls)
    {
      sky: ['#89d3e8', '#a5dff2', '#e8d8ff'],
      hill1: '#32728b',
      hill2: '#1c4d64',
      water: '#7ce5ec',
      accent: '#fff2cf',
      extra: `<g fill="none" stroke="#e9fdff" stroke-opacity=".55">
        <circle cx="210" cy="240" r="22" stroke-width="2"/><circle cx="250" cy="192" r="12" stroke-width="1.5"/>
        <circle cx="720" cy="210" r="26" stroke-width="2"/><circle cx="764" cy="166" r="11" stroke-width="1.5"/>
        <circle cx="515" cy="148" r="16" stroke-width="1.5"/>
      </g>
      <path d="M0 375 Q240 345 480 375 T960 375 L960 540 L0 540 Z" fill="#2c758c" fill-opacity=".6"/>`,
    },
    // 4: 月うさぎの花園 (Moonlit Lavender Blossom Garden)
    {
      sky: ['#231a44', '#493170', '#815699'],
      hill1: '#3a2757',
      hill2: '#24173c',
      water: '#d4c2ff',
      accent: '#fff3c4',
      extra: `<circle cx="715" cy="118" r="64" fill="#fff4cf" fill-opacity=".86"/>
        <circle cx="715" cy="118" r="110" fill="#ffe9b0" fill-opacity=".2"/>
        <g fill="#f6c7e2" opacity=".55"><circle cx="195" cy="390" r="12"/><circle cx="235" cy="405" r="10"/><circle cx="640" cy="395" r="13"/><circle cx="780" cy="382" r="11"/></g>`,
    },
    // 5: 忘れられた夢の遊園地 (Twilight Carousel & Ferris Wheel)
    {
      sky: ['#301b4a', '#683978', '#c97896'],
      hill1: '#442657',
      hill2: '#271538',
      water: '#f4c095',
      accent: '#ffe29c',
      extra: `<g stroke="#f5d292" fill="none" opacity=".52">
        <circle cx="265" cy="210" r="96" stroke-width="2.5"/>
        <circle cx="265" cy="210" r="68" stroke-width="1.4" stroke-dasharray="6 5"/>
        <line x1="265" y1="114" x2="265" y2="306"/><line x1="169" y1="210" x2="361" y2="210"/>
        <line x1="197" y1="142" x2="333" y2="278"/><line x1="333" y1="142" x2="197" y2="278"/>
        <path d="M620 345 L725 225 L830 345 Z" fill="#9c5a8a" fill-opacity=".35" stroke-width="2.5"/>
      </g>`,
    },
  ];
  const t = themes[index] ?? themes[0];
  return `<svg class="scene-fallback-svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="ar-sky-${index}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${t.sky[0]}"/>
        <stop offset="56%" stop-color="${t.sky[1]}"/>
        <stop offset="100%" stop-color="${t.sky[2]}"/>
      </linearGradient>
    </defs>
    <rect width="960" height="540" fill="url(#ar-sky-${index})"/>
    ${t.extra}
    <path d="M0 365 Q240 315 480 358 T960 348 L960 540 L0 540 Z" fill="${t.hill1}" fill-opacity=".86"/>
    <path d="M0 422 Q290 375 560 416 T960 404 L960 540 L0 540 Z" fill="${t.hill2}" fill-opacity=".92"/>
  </svg>`;
}

// Ornate animated SVG magic circle for Awakening / Evolution / Fusion.
export function magicCircleSvg(ready = false) {
  return `<svg class="magic-circle-svg ${ready ? 'is-ready' : ''}" viewBox="0 0 320 320" aria-hidden="true">
    <defs>
      <radialGradient id="mc-core" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#fff8de" stop-opacity="${ready ? '.92' : '.52'}"/>
        <stop offset="45%" stop-color="#e7b6ff" stop-opacity="${ready ? '.5' : '.24'}"/>
        <stop offset="100%" stop-color="#a270e8" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="160" cy="160" r="146" fill="url(#mc-core)"/>
    <g class="mc-ring-outer" stroke="#f5d59c" fill="none" opacity="${ready ? '.96' : '.68'}">
      <circle cx="160" cy="160" r="142" stroke-width="2.4"/>
      <circle cx="160" cy="160" r="130" stroke-width="1.3" stroke-dasharray="8 6"/>
      <circle cx="160" cy="160" r="112" stroke-width="1.6" stroke="#d8b6ff"/>
    </g>
    <g class="mc-ring-inner" stroke="#ffe7b5" fill="none" opacity="${ready ? '.96' : '.72'}">
      <polygon points="160,34 268,222 52,222" stroke-width="1.6"/>
      <polygon points="160,286 268,98 52,98" stroke-width="1.6" stroke="#e4b8ff"/>
      <circle cx="160" cy="160" r="64" stroke-width="1.4" stroke-dasharray="4 4"/>
    </g>
    <path d="M160 112 L171 149 L208 160 L171 171 L160 208 L149 171 L112 160 L149 149 Z" fill="#fff3ce" fill-opacity="${ready ? '.8' : '.42'}" stroke="#ffe3a2" stroke-width="1.2"/>
  </svg>`;
}
