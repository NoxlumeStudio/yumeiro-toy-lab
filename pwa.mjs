/* ==========================================================================
   YUMEIRO TOY LAB — PWA Install, Auto-Update & Offline Controller
   - GitHub Pages subdirectory compatible (uses relative ./sw.js & ./ scope)
   - Captures beforeinstallprompt for supported browsers, provides clear
     guidance on iOS Safari and unsupported browsers, auto-hides when installed
   - Automatic update detection on launch, resume, reconnect, and interval
   - Waits until new SW finishes precaching before offering update
   - Never force-reloads mid-gameplay; safely flushes save data before applying
   ========================================================================== */

import { isIosDevice, isStandaloneWebApp } from './display.mjs';

const UPDATE_CHECK_INTERVAL_MS = 30 * 60 * 1000;
const MIN_CHECK_GAP_MS = 45 * 1000;

export function getInstallMode({
  standalone = isStandaloneWebApp(),
  hasDeferredPrompt = false,
  ios = isIosDevice(),
  installedFlag = false,
} = {}) {
  if (standalone || installedFlag) return 'installed';
  if (hasDeferredPrompt) return 'prompt';
  if (ios) return 'ios';
  return 'unsupported';
}

export function getInstallGuideContent(mode = 'ios') {
  if (mode === 'ios') {
    return {
      title: 'ホーム画面に追加（iPhone / iPad）',
      html:
        '<div class="pwa-guide-body">' +
        '<p>Safariからホーム画面に追加すると、アドレスバーなしのアプリとしてすぐに起動できます。</p>' +
        '<ol class="pwa-guide-steps">' +
        '<li>画面下部（または上部）の<strong>「共有」ボタン</strong>（四角から上向き矢印）をタップします。</li>' +
        '<li>メニューを下にスクロールし、<strong>「ホーム画面に追加」</strong>を選びます。</li>' +
        '<li>右上の<strong>「追加」</strong>をタップすると、ホーム画面にアイコンが作成されます。</li>' +
        '</ol>' +
        '<p class="pwa-guide-note"><strong>セーブデータの引き継ぎについて：</strong>iPhone/iPadではSafariとホーム画面アプリで保存領域が分かれる場合があります。アプリへ移行する際は、設定画面の<strong>「セーブを書き出す」→「セーブを読み込む」</strong>をご利用ください。</p>' +
        '</div>',
    };
  }
  return {
    title: 'アプリとしてインストール',
    html:
      '<div class="pwa-guide-body">' +
      '<p>お使いのブラウザーではアプリ内ボタンからの直接インストールに対応していないか、すでにインストール可能です。</p>' +
      '<ul class="pwa-guide-steps">' +
      '<li><strong>Chrome / Edge（PC・Android）：</strong>アドレスバー右端のインストールアイコン、またはブラウザーメニューの「アプリをインストール」「ホーム画面に追加」から追加できます。</li>' +
      '<li><strong>iPhone / iPad：</strong>Safariで開き、「共有」→「ホーム画面に追加」を選んでください。</li>' +
      '<li>インストールせずに、このままブラウザー上でもすべての機能をお楽しみいただけます。</li>' +
      '</ul>' +
      '</div>',
  };
}

export function initPwaController({
  onStateChange = () => {},
  onNotice = () => {},
  onBeforeReload = () => {},
  isSafeToAutoApply = () => false,
} = {}) {
  const state = {
    supported: typeof navigator !== 'undefined' && 'serviceWorker' in navigator,
    online: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
    installed: isStandaloneWebApp(),
    installMode: getInstallMode({ standalone: isStandaloneWebApp() }),
    updateAvailable: false,
    updateDismissed: false,
    checkingUpdate: false,
    applyingUpdate: false,
    version: '',
    remoteVersion: '',
    artCached: 0,
    artTotal: 0,
    offlineReady: false,
    lastCheckedAt: 0,
  };

  let deferredPrompt = null;
  let registration = null;
  let waitingWorker = null;
  let reloading = false;
  let checkIntervalId = null;

  function emit() {
    state.installed = isStandaloneWebApp() || state.installMode === 'installed';
    state.installMode = getInstallMode({
      standalone: isStandaloneWebApp(),
      hasDeferredPrompt: Boolean(deferredPrompt),
      ios: isIosDevice(),
      installedFlag: state.installed,
    });
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('is-offline', !state.online);
      document.documentElement.classList.toggle('has-pwa-update', state.updateAvailable);
    }
    onStateChange({ ...state });
  }

  function requestSwStatus(worker) {
    const target = worker || navigator.serviceWorker?.controller || registration?.active;
    if (!target || typeof target.postMessage !== 'function') return;
    try {
      target.postMessage({ type: 'GET_STATUS' });
    } catch {
      // Ignore transient messaging errors
    }
  }

  function triggerArtWarmup() {
    if (!state.online) return;
    const target = navigator.serviceWorker?.controller || registration?.active;
    if (!target || typeof target.postMessage !== 'function') return;
    try {
      target.postMessage({ type: 'PRECACHE_ART' });
    } catch {
      // Ignore transient messaging errors
    }
  }

  function markWaitingWorker(worker) {
    if (!worker) return;
    waitingWorker = worker;
    state.updateAvailable = true;
    state.updateDismissed = false;
    emit();
  }

  function bindInstallingWorker(worker) {
    if (!worker) return;
    worker.addEventListener('statechange', () => {
      // Wait until the new SW has completely finished installing & precaching!
      if (worker.state === 'installed') {
        if (navigator.serviceWorker.controller) {
          markWaitingWorker(worker);
        } else {
          // First-time install completed; warm offline art assets in the background
          requestSwStatus(worker);
          setTimeout(triggerArtWarmup, 1800);
        }
      }
    });
  }

  async function fetchRemoteVersion() {
    if (!state.online || typeof fetch !== 'function') return null;
    try {
      const res = await fetch(`./pwa-version.json?t=${Date.now()}`, {
        cache: 'no-store',
        credentials: 'same-origin',
      });
      if (!res.ok) return null;
      const data = await res.json();
      if (data && typeof data.version === 'string') {
        state.remoteVersion = data.version;
        if (!state.version) state.version = data.version;
        return data;
      }
    } catch {
      // Offline or unreachable — stay gracefully on cached build
    }
    return null;
  }

  async function checkForUpdates({ manual = false } = {}) {
    if (!state.online) {
      if (manual) onNotice('オフラインのため更新を確認できません。オンライン時に自動で再確認します。');
      return { status: 'offline' };
    }
    const now = Date.now();
    if (!manual && now - state.lastCheckedAt < MIN_CHECK_GAP_MS) {
      return { status: 'throttled' };
    }
    state.lastCheckedAt = now;
    state.checkingUpdate = true;
    emit();

    try {
      await fetchRemoteVersion();
      if (registration && typeof registration.update === 'function') {
        await registration.update();
        if (registration.waiting) {
          markWaitingWorker(registration.waiting);
          if (manual) onNotice('新しいバージョンが見つかりました。「今すぐ更新」から反映できます。');
          return { status: 'update-ready' };
        }
        if (registration.installing) {
          bindInstallingWorker(registration.installing);
          if (manual) onNotice('新しいバージョンをバックグラウンドで準備中です…');
          return { status: 'downloading' };
        }
      }
      if (manual) {
        onNotice('現在お使いのバージョンは最新です。');
      }
      return { status: 'up-to-date' };
    } catch {
      if (manual) {
        onNotice('更新の確認に失敗しました。時間をおいて再度お試しください。');
      }
      return { status: 'error' };
    } finally {
      state.checkingUpdate = false;
      emit();
    }
  }

  function applyUpdate({ force = false } = {}) {
    if (reloading) return false;
    const target = waitingWorker || registration?.waiting;
    if (!target) {
      if (force) {
        try {
          onBeforeReload();
        } catch {}
        reloading = true;
        window.location.reload();
        return true;
      }
      return false;
    }
    if (!force && !isSafeToAutoApply()) {
      return false;
    }
    state.applyingUpdate = true;
    emit();
    try {
      onBeforeReload();
    } catch {
      // Never block update if callback throws
    }
    try {
      target.postMessage({ type: 'SKIP_WAITING' });
      // Safety fallback in case controllerchange does not fire in an edge browser
      setTimeout(() => {
        if (!reloading) {
          reloading = true;
          window.location.reload();
        }
      }, 3500);
      return true;
    } catch {
      state.applyingUpdate = false;
      emit();
      return false;
    }
  }

  function dismissUpdateBanner() {
    state.updateDismissed = true;
    emit();
  }

  async function promptInstall() {
    if (state.installMode === 'installed') {
      return { outcome: 'already-installed' };
    }
    if (deferredPrompt && typeof deferredPrompt.prompt === 'function') {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice?.outcome === 'accepted') {
          deferredPrompt = null;
          state.installed = true;
          state.installMode = 'installed';
          emit();
          onNotice('アプリのインストールを開始しました。');
          return { outcome: 'accepted' };
        }
        emit();
        return { outcome: 'dismissed' };
      } catch {
        emit();
        return { outcome: 'error' };
      }
    }
    return { outcome: 'guide', mode: state.installMode };
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      deferredPrompt = event;
      emit();
    });

    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      state.installed = true;
      state.installMode = 'installed';
      emit();
      onNotice('「ゆめいろトイラボ」をアプリとしてインストールしました。');
    });

    window.addEventListener('online', () => {
      state.online = true;
      emit();
      onNotice('オンラインに復帰しました。更新を確認しています…');
      checkForUpdates({ manual: false });
      setTimeout(triggerArtWarmup, 2000);
    });

    window.addEventListener('offline', () => {
      state.online = false;
      emit();
      onNotice('オフライン状態です。キャッシュ済みデータでそのままプレイできます。');
    });

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && state.online) {
        checkForUpdates({ manual: false });
      }
    });

    const standaloneMql = window.matchMedia?.('(display-mode: standalone)');
    standaloneMql?.addEventListener?.('change', () => emit());
  }

  async function registerServiceWorker() {
    if (!state.supported || typeof window === 'undefined') {
      await fetchRemoteVersion();
      emit();
      return null;
    }

    // Service Workers require HTTPS or localhost; gracefully skip on file://
    const isSecureOrigin =
      window.isSecureContext ||
      window.location?.hostname === 'localhost' ||
      window.location?.hostname === '127.0.0.1';
    if (!isSecureOrigin) {
      await fetchRemoteVersion();
      emit();
      return null;
    }

    navigator.serviceWorker.addEventListener('message', (event) => {
      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'SW_STATUS') {
        if (msg.version) state.version = msg.version;
        state.artCached = Number(msg.artCached) || 0;
        state.artTotal = Number(msg.artTotal) || 0;
        state.offlineReady = Boolean(msg.ready);
        emit();
      } else if (msg.type === 'ART_CACHE_PROGRESS') {
        if (msg.version) state.version = msg.version;
        state.artCached = Number(msg.cached) || 0;
        state.artTotal = Number(msg.total) || 0;
        state.offlineReady = Boolean(msg.ready);
        emit();
      }
    });

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloading) return;
      if (state.applyingUpdate) {
        reloading = true;
        window.location.reload();
      } else {
        requestSwStatus();
      }
    });

    try {
      registration = await navigator.serviceWorker.register('./sw.js', {
        scope: './',
        updateViaCache: 'none',
      });

      if (registration.waiting) {
        markWaitingWorker(registration.waiting);
      }
      if (registration.installing) {
        bindInstallingWorker(registration.installing);
      }
      registration.addEventListener('updatefound', () => {
        bindInstallingWorker(registration.installing);
      });

      requestSwStatus(registration.active);
      await fetchRemoteVersion();

      // Warm remaining official artwork in background once page settles
      setTimeout(() => {
        requestSwStatus(registration?.active);
        if (state.online && !state.offlineReady) {
          triggerArtWarmup();
        }
      }, 2400);

      // Periodic update checks while online
      checkIntervalId = setInterval(() => {
        if (state.online && !document.hidden) {
          checkForUpdates({ manual: false });
        }
      }, UPDATE_CHECK_INTERVAL_MS);

      emit();
      return registration;
    } catch {
      // Never prevent the game from running if SW registration fails
      await fetchRemoteVersion();
      emit();
      return null;
    }
  }

  registerServiceWorker();
  emit();

  return {
    getState: () => ({ ...state }),
    promptInstall,
    checkForUpdates,
    applyUpdate,
    dismissUpdateBanner,
    triggerArtWarmup,
    getInstallGuideContent,
    destroy: () => {
      if (checkIntervalId) {
        clearInterval(checkIntervalId);
        checkIntervalId = null;
      }
    },
  };
}
