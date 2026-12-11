/* ==========================================================================
   YUMEIRO TOY LAB — Unified 960x540 Display Scaling & Fullscreen Controller
   - Maintains strict 16:9 (960x540) aspect ratio across PC, tablet, and mobile.
   - Handles safe areas, mobile visualViewport resizing, rotation, and
     standard Fullscreen API (plus WebKit fallback & iOS standalone support).
   - Smartphone PWA mode: defaults to landscape fullscreen, safely attempts
     orientation lock, shows rotate prompt in portrait, and hides fullscreen
     toggle buttons with zero leftover spacing.
   - PC Browser, PC PWA, and Smartphone Browser preserve fullscreen toggle UI.
   ========================================================================== */

export const STAGE_WIDTH = 960;
export const STAGE_HEIGHT = 540;

const ICON_EXPAND =
  '<svg class="fs-btn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<polyline points="15 3 21 3 21 9"/>' +
  '<polyline points="9 21 3 21 3 15"/>' +
  '<line x1="21" y1="3" x2="14" y2="10"/>' +
  '<line x1="3" y1="21" x2="10" y2="14"/>' +
  '</svg>';

const ICON_COMPRESS =
  '<svg class="fs-btn-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<polyline points="4 14 10 14 10 20"/>' +
  '<polyline points="20 10 14 10 14 4"/>' +
  '<line x1="14" y1="10" x2="21" y2="3"/>' +
  '<line x1="3" y1="21" x2="10" y2="14"/>' +
  '</svg>';

export function isFullscreenActive() {
  if (typeof document === 'undefined') return false;
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

export function isFullscreenSupported() {
  if (typeof document === 'undefined') return false;
  const root = document.documentElement;
  const enabled = document.fullscreenEnabled ?? document.webkitFullscreenEnabled;
  if (enabled === false) return false;
  return Boolean(root && (typeof root.requestFullscreen === 'function' || typeof root.webkitRequestFullscreen === 'function'));
}

export function isStandaloneWebApp(env) {
  const win = env?.window ?? (typeof window !== 'undefined' ? window : null);
  if (!win) return false;
  return Boolean(
    win.matchMedia?.('(display-mode: standalone)').matches ||
    win.matchMedia?.('(display-mode: fullscreen)').matches ||
    win.navigator?.standalone === true,
  );
}

export function isIosDevice(env) {
  const nav = env?.navigator ?? (typeof navigator !== 'undefined' ? navigator : null);
  if (!nav) return false;
  const ua = nav.userAgent || '';
  return /iP(hone|ad|od)/.test(ua) || (nav.platform === 'MacIntel' && (nav.maxTouchPoints || 0) > 1);
}

/**
 * Distinguishes smartphones from PCs and large tablets.
 * - iPhone / iPod / Android Mobile -> true
 * - iPad / Android Tablet / PC Desktop -> false
 * - Fallback for coarse-pointer handheld viewports whose short edge <= 540px -> true
 */
export function isSmartphoneDevice(env) {
  const nav = env?.navigator ?? (typeof navigator !== 'undefined' ? navigator : null);
  const win = env?.window ?? (typeof window !== 'undefined' ? window : null);
  if (!nav && !win) return false;

  const ua = nav?.userAgent || '';
  const isIpad = /iPad/.test(ua) || (nav?.platform === 'MacIntel' && (nav?.maxTouchPoints || 0) > 1);
  if (isIpad) return false;

  if (/iPhone|iPod/.test(ua)) return true;
  if (/Android/.test(ua) && /Mobile/.test(ua)) return true;
  if (/Windows Phone|Mobile Safari/.test(ua) && !/Tablet/.test(ua)) return true;

  if (win) {
    const coarse = Boolean(win.matchMedia?.('(pointer: coarse)').matches);
    const shortSide = Math.min(
      win.screen?.width || win.innerWidth || 9999,
      win.screen?.height || win.innerHeight || 9999,
    );
    if (coarse && shortSide <= 540) return true;
  }
  return false;
}

export function isSmartphonePwa(env) {
  return isStandaloneWebApp(env) && isSmartphoneDevice(env);
}

/**
 * Fullscreen toggle UI policy:
 * - Smartphone PWA: hidden (already launched in standalone landscape mode)
 * - PC Browser, PC PWA, Tablet, Smartphone Browser: shown
 */
export function shouldShowFullscreenButton(env) {
  return !isSmartphonePwa(env);
}

export async function tryLockLandscapeOrientation() {
  if (typeof window === 'undefined') return false;
  const orientation = window.screen?.orientation;
  if (!orientation || typeof orientation.lock !== 'function') return false;
  try {
    await orientation.lock('landscape');
    return true;
  } catch {
    // Expected on iOS Safari, desktop browsers, or non-fullscreen contexts
    return false;
  }
}

export function getFullscreenButtonMarkup(variant = 'bar', extraClass = '') {
  if (!shouldShowFullscreenButton()) {
    return '';
  }
  const active = isFullscreenActive();
  const iconOnly = variant === 'bar' || variant === 'story';
  const label = active ? 'EXIT FULLSCREEN' : 'FULLSCREEN';
  const ariaLabel = active ? '全画面表示を解除（EXIT FULLSCREEN）' : '全画面表示に切り替え（FULLSCREEN）';
  const cls = [
    'fs-btn',
    `fs-btn--${variant}`,
    iconOnly ? 'is-icon-only' : '',
    active ? 'is-fullscreen' : '',
    extraClass,
  ].filter(Boolean).join(' ');
  return (
    `<button type="button" class="${cls}" data-fs-toggle="1" data-fs-variant="${variant}" aria-pressed="${active ? 'true' : 'false'}" aria-label="${ariaLabel}" title="${ariaLabel}">` +
      (active ? ICON_COMPRESS : ICON_EXPAND) +
      (iconOnly ? '' : `<span class="fs-btn-label">${label}</span>`) +
    '</button>'
  );
}

export function syncFullscreenButtons(root = document) {
  if (typeof document === 'undefined') return;
  const active = isFullscreenActive();
  const standalone = isStandaloneWebApp();
  const smartphone = isSmartphoneDevice();
  const smartphonePwa = standalone && smartphone;
  const supported = isFullscreenSupported();
  const html = document.documentElement;
  html.classList.toggle('is-fullscreen', active);
  html.classList.toggle('is-standalone', standalone);
  html.classList.toggle('is-smartphone', smartphone);
  html.classList.toggle('is-smartphone-pwa', smartphonePwa);
  html.classList.toggle('fs-unsupported', !supported && !standalone);

  const label = active ? 'EXIT FULLSCREEN' : 'FULLSCREEN';
  const ariaLabel = active ? '全画面表示を解除（EXIT FULLSCREEN）' : '全画面表示に切り替え（FULLSCREEN）';
  const iconHtml = active ? ICON_COMPRESS : ICON_EXPAND;

  for (const btn of root.querySelectorAll('[data-fs-toggle]')) {
    btn.hidden = smartphonePwa;
    btn.classList.toggle('is-fullscreen', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.setAttribute('aria-label', ariaLabel);
    btn.setAttribute('title', ariaLabel);
    const labelEl = btn.querySelector('.fs-btn-label');
    if (labelEl) labelEl.textContent = label;
    const oldIco = btn.querySelector('.fs-btn-ico');
    if (oldIco) {
      oldIco.outerHTML = iconHtml;
    } else {
      btn.insertAdjacentHTML('afterbegin', iconHtml);
    }
  }
}

export async function toggleFullscreen({ onNotice = () => {}, onSettled = () => {} } = {}) {
  if (typeof document === 'undefined') return false;

  if (isStandaloneWebApp() && !isFullscreenActive() && !isFullscreenSupported()) {
    onNotice('すでにホーム画面のWebアプリ全画面モードで表示しています。');
    syncFullscreenButtons();
    return true;
  }

  if (isFullscreenActive()) {
    try {
      if (typeof document.exitFullscreen === 'function') {
        await document.exitFullscreen();
      } else if (typeof document.webkitExitFullscreen === 'function') {
        document.webkitExitFullscreen();
      }
      syncFullscreenButtons();
      onSettled();
      return true;
    } catch {
      syncFullscreenButtons();
      onNotice('全画面表示を解除できませんでした。Escキーや端末の戻る操作をお試しください。');
      return false;
    }
  }

  if (!isFullscreenSupported()) {
    syncFullscreenButtons();
    if (isIosDevice()) {
      onNotice('iPhoneでは共有メニューから「ホーム画面に追加」すると全画面で遊べます。通常画面のままプレイできます。');
    } else {
      onNotice('このブラウザー環境では全画面表示に対応していません。通常画面のままプレイできます。');
    }
    return false;
  }

  const target = document.documentElement;
  try {
    if (typeof target.requestFullscreen === 'function') {
      try {
        await target.requestFullscreen({ navigationUI: 'hide' });
      } catch (err) {
        if (err && err.name === 'TypeError') {
          await target.requestFullscreen();
        } else {
          throw err;
        }
      }
    } else if (typeof target.webkitRequestFullscreen === 'function') {
      target.webkitRequestFullscreen();
    }
    if (isSmartphoneDevice()) {
      tryLockLandscapeOrientation();
    }
    syncFullscreenButtons();
    onSettled();
    return true;
  } catch {
    syncFullscreenButtons();
    if (isIosDevice()) {
      onNotice('iPhoneでは共有メニューから「ホーム画面に追加」すると全画面で遊べます。通常画面のままプレイできます。');
    } else {
      onNotice('全画面表示に切り替えられませんでした。通常画面のままプレイできます。');
    }
    return false;
  }
}

export function initDisplayController({
  viewport,
  app,
  rotate,
  getStoryLayer = () => null,
  isStoryActive = () => false,
  onPortrait = () => {},
} = {}) {
  const handheldQuery = window.matchMedia('(pointer: coarse), (max-width: 600px)');
  const standaloneQuery = window.matchMedia('(display-mode: standalone)');
  const fullscreenDisplayQuery = window.matchMedia('(display-mode: fullscreen)');
  let settleTimers = [];
  let lastMetrics = {
    viewportWidth: STAGE_WIDTH,
    viewportHeight: STAGE_HEIGHT,
    scale: 1,
    portrait: false,
    fullscreen: false,
    standalone: false,
    smartphone: false,
    smartphonePwa: false,
  };

  function measureAvailableSize() {
    const vpW = viewport?.clientWidth || window.innerWidth || STAGE_WIDTH;
    const vpH = viewport?.clientHeight || window.innerHeight || STAGE_HEIGHT;
    const vv = window.visualViewport;
    if (!vv || !vv.width || !vv.height) {
      return { width: vpW, height: vpH };
    }
    // Use the smaller dimension when mobile browser bars animate, while still
    // honoring safe-area insets applied to #game-viewport.
    return {
      width: Math.min(vpW, Math.round(vv.width)),
      height: Math.min(vpH, Math.round(vv.height)),
    };
  }

  function fitStage() {
    if (!viewport || !app) return lastMetrics;
    const { width, height } = measureAvailableSize();
    const safeW = Math.max(1, width);
    const safeH = Math.max(1, height);
    const smartphone = isSmartphoneDevice();
    const standalone = isStandaloneWebApp();
    const smartphonePwa = smartphone && standalone;
    const portrait = (handheldQuery.matches || smartphone) && safeH > safeW;
    const scale = Math.max(0.1, Math.min(safeW / STAGE_WIDTH, safeH / STAGE_HEIGHT));

    document.documentElement.style.setProperty('--game-scale', String(scale));
    app.hidden = portrait;
    const storyLayer = getStoryLayer();
    if (storyLayer) {
      storyLayer.hidden = portrait || !isStoryActive();
    }
    if (rotate) {
      rotate.hidden = !portrait;
    }
    if (portrait) {
      onPortrait();
    }

    syncFullscreenButtons();
    lastMetrics = {
      viewportWidth: safeW,
      viewportHeight: safeH,
      scale,
      portrait,
      fullscreen: isFullscreenActive(),
      standalone,
      smartphone,
      smartphonePwa,
    };
    return lastMetrics;
  }

  function scheduleFit() {
    fitStage();
    for (const id of settleTimers) clearTimeout(id);
    settleTimers = [];
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => fitStage());
    }
    settleTimers.push(setTimeout(fitStage, 120));
    settleTimers.push(setTimeout(fitStage, 340));
  }

  if (isSmartphonePwa()) {
    tryLockLandscapeOrientation();
    // Some mobile browsers only honor orientation.lock after the first user tap
    window.addEventListener(
      'pointerdown',
      () => {
        if (isSmartphonePwa()) tryLockLandscapeOrientation();
      },
      { once: true, passive: true },
    );
  }

  if (typeof ResizeObserver === 'function' && viewport) {
    const ro = new ResizeObserver(fitStage);
    ro.observe(viewport);
  }
  handheldQuery.addEventListener?.('change', scheduleFit);
  standaloneQuery.addEventListener?.('change', scheduleFit);
  fullscreenDisplayQuery.addEventListener?.('change', scheduleFit);
  window.addEventListener('resize', fitStage, { passive: true });
  window.addEventListener('orientationchange', scheduleFit, { passive: true });
  window.screen?.orientation?.addEventListener?.('change', scheduleFit);
  window.visualViewport?.addEventListener?.('resize', fitStage, { passive: true });
  window.visualViewport?.addEventListener?.('scroll', fitStage, { passive: true });
  document.addEventListener('fullscreenchange', scheduleFit);
  document.addEventListener('webkitfullscreenchange', scheduleFit);

  fitStage();

  return {
    fitStage,
    scheduleFit,
    isPortrait: () => lastMetrics.portrait,
    isSmartphonePwa: () => lastMetrics.smartphonePwa,
    getMetrics: () => ({ ...lastMetrics }),
  };
}
