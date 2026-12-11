import { GameStorage, BOOST_CONFIG } from './storage.js';
import { SoundEngine } from './audio.js';
import { ZhanarysGame, GOAL_DISTANCE } from './game.js';

const storage = new GameStorage();
const sound = new SoundEngine(storage.muted);

// DOM elements
const canvas = document.getElementById('game-canvas');
const hud = document.getElementById('hud');
const menuScreen = document.getElementById('menu-screen');
const pauseScreen = document.getElementById('pause-screen');
const shopScreen = document.getElementById('shop-screen');
const gameoverScreen = document.getElementById('gameover-screen');
const victoryScreen = document.getElementById('victory-screen');

const hudScore = document.getElementById('hud-score');
const hudCoins = document.getElementById('hud-coins');
const progressWrap = document.getElementById('progress-wrap');
const progressDistText = document.getElementById('progress-dist-text');
const progressFill = document.getElementById('progress-fill');
const progressPin = document.getElementById('progress-hero-pin');
const activeBoostsEl = document.getElementById('active-boosts');
const chaserAlertEl = document.getElementById('chaser-alert');
const toastEl = document.getElementById('toast');

const menuCoins = document.getElementById('menu-coins');
const menuHighscore = document.getElementById('menu-highscore');
const menuMamyr = document.getElementById('menu-mamyr');
const shopCoins = document.getElementById('shop-coins');
const shopList = document.getElementById('shop-list');

const btnMuteMenu = document.getElementById('btn-mute-menu');
const btnMuteHud = document.getElementById('btn-mute-hud');

let toastTimeout = null;
let shopReturnScreen = 'menu';

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastEl.classList.add('hidden');
  }, 2600);
}

function updateMuteButtons() {
  const icon = storage.muted ? '🔇' : '🔊';
  btnMuteMenu.textContent = icon;
  btnMuteHud.textContent = icon;
}

function refreshMenuStats() {
  menuCoins.textContent = storage.coins;
  menuHighscore.textContent = storage.highScore;
  menuMamyr.textContent = storage.mamyrVisits;
  refreshQuickBoostCounts();
}

function refreshQuickBoostCounts() {
  for (const id of ['kumys', 'magnet', 'board']) {
    const count = storage.getInventory(id);
    const badge = document.getElementById(`qb-count-${id}`);
    const btn = document.querySelector(`.quick-boost-btn[data-boost="${id}"]`);
    if (badge) badge.textContent = count;
    if (btn) btn.classList.toggle('empty', count <= 0);
  }
}

function renderShop() {
  shopCoins.textContent = storage.coins;
  shopList.innerHTML = '';

  for (const id of ['kumys', 'magnet', 'board']) {
    const cfg = BOOST_CONFIG[id];
    const lv = storage.getBoostLevel(id);
    const dur = storage.getBoostDuration(id);
    const upgCost = storage.getUpgradeCost(id);
    const count = storage.getInventory(id);

    const item = document.createElement('div');
    item.className = 'shop-item';
    item.innerHTML = `
      <div class="shop-item-top">
        <div class="shop-emoji">${cfg.emoji}</div>
        <div>
          <div class="shop-item-title">${cfg.name}</div>
          <div class="shop-item-desc">${cfg.shortDesc}</div>
        </div>
      </div>
      <div class="shop-meta">
        <span>Ур. ${lv}/${cfg.maxLevel} (${dur.toFixed(1)} сек)</span>
        <span>В рюкзаке: ${count} шт.</span>
      </div>
      <div class="shop-item-btns">
        <button class="shop-buy-btn" data-action="buy" data-id="${id}" ${storage.coins < cfg.packCost ? 'disabled' : ''}>
          +1 Заряд • ${cfg.packCost} П
        </button>
        <button class="shop-buy-btn upgrade" data-action="upgrade" data-id="${id}" ${upgCost === null || storage.coins < upgCost ? 'disabled' : ''}>
          ${upgCost === null ? 'МАКС. УРОВЕНЬ' : `Улучшить • ${upgCost} П`}
        </button>
      </div>
    `;
    shopList.appendChild(item);
  }
}

function hideAllScreens() {
  menuScreen.classList.add('hidden');
  pauseScreen.classList.add('hidden');
  shopScreen.classList.add('hidden');
  gameoverScreen.classList.add('hidden');
  victoryScreen.classList.add('hidden');
}

function openShop(returnTo = 'menu') {
  sound.unlock();
  sound.playClick();
  shopReturnScreen = returnTo;
  hideAllScreens();
  hud.classList.add('hidden');
  renderShop();
  shopScreen.classList.remove('hidden');
}

// Create core 3D game engine
const game = new ZhanarysGame({
  canvas,
  storage,
  sound,
  callbacks: {
    onToast: showToast,
    onHUD(data) {
      hudScore.textContent = data.score;
      hudCoins.textContent = data.runCoins;

      if (data.endlessMode) {
        progressDistText.textContent = `🔥 Бесконечный забег: ${data.distance} м`;
        progressFill.style.width = '100%';
        progressPin.style.left = '100%';
      } else {
        const left = Math.max(0, data.goalDistance - data.distance);
        const pct = Math.min(100, (data.distance / data.goalDistance) * 100);
        progressDistText.textContent = `🍜 Кафе Мамыр: ${left} м`;
        progressFill.style.width = `${pct}%`;
        progressPin.style.left = `${pct}%`;
      }

      chaserAlertEl.classList.toggle('hidden', !data.chaserDanger);

      // Active boost duration bars
      let barsHtml = '';
      for (const id of ['kumys', 'magnet', 'board']) {
        const rem = data.boosts[id];
        if (rem > 0.05) {
          const cfg = BOOST_CONFIG[id];
          const maxDur = storage.getBoostDuration(id);
          const pct = Math.min(100, (rem / maxDur) * 100);
          barsHtml += `
            <div class="boost-bar-item">
              <span>${cfg.emoji}</span>
              <div class="boost-bar-track">
                <div class="boost-bar-fill" style="width:${pct}%; background:${cfg.color}"></div>
              </div>
              <span style="font-size:11px;font-weight:900;">${rem.toFixed(1)}s</span>
            </div>
          `;
        }
      }
      activeBoostsEl.innerHTML = barsHtml;
      refreshQuickBoostCounts();
    },
    onGameOver(summary) {
      hud.classList.add('hidden');
      document.getElementById('gameover-reason').textContent = summary.reason;
      document.getElementById('go-score').textContent = summary.score;
      document.getElementById('go-dist').textContent = `${summary.distance} м`;
      document.getElementById('go-coins').textContent = `+${summary.coinsCollected} П`;
      refreshMenuStats();
      gameoverScreen.classList.remove('hidden');
    },
    onVictory(summary) {
      hud.classList.add('hidden');
      document.getElementById('vic-score').textContent = summary.score;
      document.getElementById('vic-coins').textContent = `+${summary.coinsCollected} П`;
      refreshMenuStats();
      victoryScreen.classList.remove('hidden');
    }
  }
});

// --- UI Button Bindings ---
function startRun() {
  sound.unlock();
  sound.playClick();
  hideAllScreens();
  hud.classList.remove('hidden');
  refreshQuickBoostCounts();
  game.startGame();
}

document.getElementById('btn-play').addEventListener('click', startRun);
document.getElementById('btn-retry').addEventListener('click', startRun);
document.getElementById('btn-pause-restart').addEventListener('click', startRun);
document.getElementById('btn-vic-restart').addEventListener('click', startRun);

document.getElementById('btn-shop').addEventListener('click', () => openShop('menu'));
document.getElementById('btn-go-shop').addEventListener('click', () => openShop('gameover'));
document.getElementById('btn-vic-shop').addEventListener('click', () => openShop('victory'));

document.getElementById('btn-close-shop').addEventListener('click', () => {
  sound.playClick();
  shopScreen.classList.add('hidden');
  refreshMenuStats();
  if (shopReturnScreen === 'gameover') gameoverScreen.classList.remove('hidden');
  else if (shopReturnScreen === 'victory') victoryScreen.classList.remove('hidden');
  else menuScreen.classList.remove('hidden');
});

shopList.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  const id = btn.dataset.id;
  let ok = false;
  if (action === 'buy') ok = storage.buyBoostCharge(id);
  else if (action === 'upgrade') ok = storage.upgradeBoost(id);

  if (ok) {
    sound.unlock();
    sound.playBuy();
    renderShop();
    refreshMenuStats();
  }
});

document.getElementById('btn-pause').addEventListener('click', () => {
  sound.playClick();
  if (game.togglePause()) {
    pauseScreen.classList.remove('hidden');
  }
});

document.getElementById('btn-resume').addEventListener('click', () => {
  sound.playClick();
  pauseScreen.classList.add('hidden');
  game.togglePause();
});

function goHome() {
  sound.playClick();
  hideAllScreens();
  hud.classList.add('hidden');
  game.returnToMenu();
  refreshMenuStats();
  menuScreen.classList.remove('hidden');
}

document.getElementById('btn-pause-menu').addEventListener('click', goHome);
document.getElementById('btn-go-menu').addEventListener('click', goHome);

document.getElementById('btn-endless').addEventListener('click', () => {
  sound.unlock();
  sound.playClick();
  hideAllScreens();
  hud.classList.remove('hidden');
  game.continueEndless();
});

function toggleMute() {
  sound.unlock();
  const next = !storage.muted;
  storage.setMuted(next);
  sound.setMuted(next);
  if (!next && game.state === 'playing') {
    sound.startMusic();
  }
  updateMuteButtons();
}

btnMuteMenu.addEventListener('click', toggleMute);
btnMuteHud.addEventListener('click', toggleMute);

// Quick Boost buttons on HUD
document.querySelectorAll('.quick-boost-btn').forEach((btn) => {
  btn.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    sound.unlock();
    game.activateOwnedBoost(btn.dataset.boost);
  });
});

// --- iPhone Touch Swipe + Double-Tap Hoverboard Controls ---
let touchStartX = 0;
let touchStartY = 0;
let swipeConsumed = false;
let lastTapTime = 0;
const SWIPE_THRESHOLD = 26;

canvas.addEventListener('touchstart', (e) => {
  if (game.state !== 'playing') return;
  if (e.touches.length !== 1) return;
  sound.unlock();
  const t = e.touches[0];
  touchStartX = t.clientX;
  touchStartY = t.clientY;
  swipeConsumed = false;
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
  if (game.state !== 'playing' || swipeConsumed) return;
  e.preventDefault();
  const t = e.touches[0];
  const dx = t.clientX - touchStartX;
  const dy = t.clientY - touchStartY;
  if (Math.abs(dx) < SWIPE_THRESHOLD && Math.abs(dy) < SWIPE_THRESHOLD) return;

  swipeConsumed = true;
  if (Math.abs(dx) > Math.abs(dy)) {
    if (dx > 0) game.moveRight();
    else game.moveLeft();
  } else {
    if (dy < 0) game.jump();
    else game.roll();
  }
}, { passive: false });

canvas.addEventListener('touchend', () => {
  if (game.state !== 'playing') return;
  if (!swipeConsumed) {
    const now = performance.now();
    if (now - lastTapTime < 310) {
      // Classic Subway Surfers Double-Tap -> Armored Hoverboard!
      game.activateOwnedBoost('board');
      lastTapTime = 0;
    } else {
      lastTapTime = now;
    }
  }
}, { passive: true });

// --- Desktop Keyboard Controls (WASD / Arrows / Space / 1-2-3 / Shift) ---
window.addEventListener('keydown', (e) => {
  if (game.state !== 'playing') {
    if ((e.code === 'Space' || e.code === 'Enter') && game.state === 'menu' && shopScreen.classList.contains('hidden')) {
      startRun();
    }
    return;
  }
  switch (e.code) {
    case 'ArrowLeft':
    case 'KeyA':
      e.preventDefault();
      game.moveLeft();
      break;
    case 'ArrowRight':
    case 'KeyD':
      e.preventDefault();
      game.moveRight();
      break;
    case 'ArrowUp':
    case 'KeyW':
    case 'Space':
      e.preventDefault();
      game.jump();
      break;
    case 'ArrowDown':
    case 'KeyS':
      e.preventDefault();
      game.roll();
      break;
    case 'ShiftLeft':
    case 'ShiftRight':
    case 'Digit3':
      game.activateOwnedBoost('board');
      break;
    case 'Digit1':
      game.activateOwnedBoost('kumys');
      break;
    case 'Digit2':
      game.activateOwnedBoost('magnet');
      break;
    case 'Escape':
      if (game.togglePause()) pauseScreen.classList.remove('hidden');
      break;
  }
});

// Prevent iOS Safari bounce/zoom gestures
document.addEventListener('gesturestart', (e) => e.preventDefault());

// Initial UI setup
updateMuteButtons();
refreshMenuStats();
