import { bootLastRideGame } from './main.js';
import { saveSystem } from './systems/SaveSystem.js';

const landingScreen = document.getElementById('landing-screen');
const loadStatusText = document.getElementById('load-status-text');
const loadProgressFill = document.getElementById('load-progress-fill');
const retryBtn = document.getElementById('btn-retry-load');

const modal = document.getElementById('landing-modal');
const modalTitle = document.getElementById('modal-title');
const modalBody = document.getElementById('modal-body');

const orientationOverlay = document.getElementById('orientation-overlay');
let orientationDismissed = false;
let deferredInstallPrompt = null;

function openModal(title, html) {
  modalTitle.textContent = title;
  modalBody.innerHTML = html;
  modal.classList.add('open');
}

function closeModal() {
  modal.classList.remove('open');
}

document.getElementById('btn-modal-close')?.addEventListener('click', closeModal);
modal?.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});

// Register Service Worker for PWA offline support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}

// Capture PWA install prompt
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
});

function checkOrientation() {
  const s = saveSystem.getData().settings;
  if (!s.landscapeGuidance || orientationDismissed) {
    orientationOverlay.style.display = 'none';
    return;
  }
  const isMobilePortrait = window.innerHeight > window.innerWidth && window.innerWidth <= 900;
  orientationOverlay.style.display = isMobilePortrait ? 'flex' : 'none';
}

window.addEventListener('resize', checkOrientation);
window.addEventListener('orientationchange', checkOrientation);
window.addEventListener('last-ride-settings-updated', checkOrientation);
document.getElementById('btn-dismiss-rotate')?.addEventListener('click', () => {
  orientationDismissed = true;
  orientationOverlay.style.display = 'none';
});
checkOrientation();

// Boot Phaser in background so Play Now is instant
bootLastRideGame();

window.addEventListener('last-ride-load-progress', (e) => {
  const pct = Math.round((e.detail || 0) * 100);
  if (loadProgressFill) loadProgressFill.style.width = `${pct}%`;
  if (loadStatusText) loadStatusText.textContent = `Loading assets... ${pct}%`;
});

window.addEventListener('last-ride-ready', () => {
  if (loadProgressFill) loadProgressFill.style.width = '100%';
  if (loadStatusText) loadStatusText.textContent = 'Ready to ride';
  if (retryBtn) retryBtn.style.display = 'none';
});

window.addEventListener('last-ride-load-error', () => {
  if (loadStatusText) loadStatusText.textContent = 'Asset load error — tap Retry';
  if (retryBtn) retryBtn.style.display = 'inline-block';
});

retryBtn?.addEventListener('click', () => {
  window.location.reload();
});

const gameContainer = document.getElementById('game-container');
gameContainer?.classList.add('input-locked');

async function launchGame(mode = 'auto', event = null) {
  event?.preventDefault?.();
  event?.stopPropagation?.();

  if (mode === 'mobile') {
    saveSystem.updateSetting('touchMode', 'always');
  } else if (mode === 'desktop') {
    saveSystem.updateSetting('touchMode', 'auto');
  }

  const game = bootLastRideGame();
  gameContainer?.classList.add('input-locked');

  // Defer hiding the overlay past the current pointerup/click event frame so Phaser never sees it
  setTimeout(() => {
    landingScreen?.classList.add('hidden');
    requestAnimationFrame(() => {
      game?.scale?.updateBounds?.();
      game?.scale?.refresh?.();
    });
  }, 160);

  setTimeout(() => {
    gameContainer?.classList.remove('input-locked');
  }, 420);

  if (mode === 'mobile') {
    Promise.resolve()
      .then(() => document.documentElement.requestFullscreen?.())
      .then(() => screen.orientation?.lock?.('landscape'))
      .catch(() => {});
  }
}

document.getElementById('btn-play-now')?.addEventListener('click', (e) => launchGame('auto', e));
document.getElementById('btn-mobile-ver')?.addEventListener('click', (e) => launchGame('mobile', e));
document.getElementById('btn-desktop-ver')?.addEventListener('click', (e) => launchGame('desktop', e));

document.getElementById('btn-fullscreen')?.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen();
    }
  } catch {
    openModal('Fullscreen Unavailable', '<p>Your browser blocked automatic fullscreen. You can enter fullscreen from your browser menu (or press F11 on desktop).</p>');
  }
});

document.getElementById('btn-install-pwa')?.addEventListener('click', async () => {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    const res = await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    if (res?.outcome === 'accepted') {
      if (loadStatusText) loadStatusText.textContent = 'Installed to device!';
    }
    return;
  }

  openModal(
    'INSTALL LAST RIDE',
    `<p>Install <strong>LAST RIDE: Beyond the Horizon</strong> to your home screen for fullscreen offline play:</p>
     <ul>
       <li><strong>Android (Chrome / Edge):</strong> Tap the browser <strong>⋮ Menu</strong> → <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li>
       <li><strong>iPhone / iPad (Safari):</strong> Tap the <strong>Share</strong> icon → <strong>Add to Home Screen</strong>.</li>
       <li><strong>Desktop (Chrome / Edge):</strong> Click the <strong>Install icon</strong> inside the address bar.</li>
     </ul>`
  );
});

document.getElementById('btn-controls')?.addEventListener('click', () => {
  openModal(
    'GAME CONTROLS',
    `<p><strong>Desktop Keyboard:</strong></p>
     <ul>
       <li><strong>D / Right Arrow:</strong> Accelerate</li>
       <li><strong>A / Left Arrow:</strong> Brake / Reverse</li>
       <li><strong>W / Up Arrow:</strong> Lean Forward (Front Flip in air)</li>
       <li><strong>S / Down Arrow:</strong> Lean Back (Wheelie / Backflip in air)</li>
       <li><strong>Space:</strong> Jump &nbsp;|&nbsp; <strong>Shift:</strong> Nitro Boost &nbsp;|&nbsp; <strong>Esc:</strong> Pause</li>
       <li><strong>E:</strong> Enter Roadside Rest Stop Camp</li>
     </ul>
     <p style="margin-top:12px;"><strong>Mobile Touch Controls:</strong> Multi-touch buttons appear automatically on phones/tablets or when launching <em>PLAY ON MOBILE</em>. Customize layout, size, and opacity anytime in Settings.</p>`
  );
});

document.getElementById('btn-about')?.addEventListener('click', () => {
  openModal(
    'ABOUT LAST RIDE',
    `<p><strong>LAST RIDE: Beyond the Horizon</strong> is a hand-painted 2D motorcycle adventure racing game across 5 distinct chapters and 15 playable stages, plus Endless Highway mode, interactive Garage customization, dynamic weather, stunt combos, and roadside Rest Stops.</p>
     <p style="margin-top:10px;">Built with Phaser 3, Vite, Progressive Web App (PWA) offline caching, and Capacitor Android packaging support.</p>`
  );
});
