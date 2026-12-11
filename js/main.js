import { SaveSystem, BOOST_CONFIG } from './core/SaveSystem.js';
import { AudioManager } from './core/AudioManager.js';
import { ZhanarysEngine } from './core/Engine.js';
import { loadGameAssets } from './core/AssetLoader.js';

const storage = new SaveSystem();
const audio = new AudioManager(storage.muted);

// DOM elements
const canvas = document.getElementById('game-canvas');
const loaderEl = document.getElementById('loader');
const loaderBar = document.getElementById('loader-bar');
const loaderText = document.getElementById('loader-text');
const hud = document.getElementById('hud');
const menuScreen = document.getElementById('menu-screen');
const pauseScreen = document.getElementById('pause-screen');
const shopScreen = document.getElementById('shop-screen');
const gameoverScreen = document.getElementById('gameover-screen');
const victoryScreen = document.getElementById('victory-screen');
const speedLines = document.getElementById('speed-lines');

const hudScore = document.getElementById('hud-score');
const hudCoins = document.getElementById('hud-coins');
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
  toastTimeout = setTimeout(() => toastEl.classList.add('hidden'), 2600);
}

function updateMuteButtons() {
  const icon = storage.muted ? '🔇' : '🔊';
  btnMuteMenu.textContent = icon;
  btnMuteHud.textContent = icon;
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

function refreshMenuStats() {
  menuCoins.textContent = storage.coins;
  menuHighscore.textContent = storage.highScore;
  menuMamyr.textContent = storage.mamyrVisits;
  refreshQuickBoostCounts();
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
  audio.unlock();
  audio.playClick();
  shopReturnScreen = returnTo;
  hideAllScreens();
  hud.classList.add('hidden');
  speedLines.classList.add('hidden');
  renderShop();
  shopScreen.classList.remove('hidden');
}

let engine = null;

function startRun() {
  if (!engine) return;
  audio.unlock();
  audio.playClick();
  hideAllScreens();
  hud.classList.remove('hidden');
  refreshQuickBoostCounts();
  engine.startGame();
}

function handlePauseToggle() {
  if (!engine) return;
  audio.playClick();
  const paused = engine.togglePause();
  pauseScreen.classList.toggle('hidden', !paused);
}

async function boot() {
  const assets = await loadGameAssets((pct, label) => {
    if (loaderBar) loaderBar.style.width = `${pct}%`;
    if (loaderText && label) loaderText.textContent = label;
  });

  engine = new ZhanarysEngine({
    canvas,
    assets,
    storage,
    audio,
    callbacks: {
      onToast: showToast,
      onCanvasTapInMenu() {
        if (!menuScreen.classList.contains('hidden')) startRun();
      },
      onTogglePauseKey: handlePauseToggle,
      onHUD(data) {
        hudScore.textContent = data.score;
        hudCoins.textContent = data.runCoins;
        speedLines.classList.toggle('hidden', !data.highSpeed);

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
        speedLines.classList.add('hidden');
        document.getElementById('gameover-reason').textContent = summary.reason;
        document.getElementById('go-score').textContent = summary.score;
        document.getElementById('go-dist').textContent = `${summary.distance} м`;
        document.getElementById('go-coins').textContent = `+${summary.coinsCollected} П`;
        refreshMenuStats();
        gameoverScreen.classList.remove('hidden');
      },
      onVictory(summary) {
        hud.classList.add('hidden');
        speedLines.classList.add('hidden');
        document.getElementById('vic-score').textContent = summary.score;
        document.getElementById('vic-coins').textContent = `+${summary.coinsCollected} П`;
        refreshMenuStats();
        victoryScreen.classList.remove('hidden');
      }
    }
  });

  if (loaderEl) loaderEl.classList.add('hidden');

  const previewMode = new URLSearchParams(window.location.search).get('preview');
  if (previewMode === 'play') {
    startRun();
  } else if (previewMode === 'shop') {
    openShop('menu');
  }
}

boot().catch((err) => {
  console.error('Boot error:', err);
  if (loaderText) loaderText.textContent = 'Ошибка загрузки 3D-моделей. Обнови страницу.';
});

// UI bindings
document.getElementById('btn-play').addEventListener('click', startRun);
document.getElementById('btn-retry').addEventListener('click', startRun);
document.getElementById('btn-pause-restart').addEventListener('click', startRun);
document.getElementById('btn-vic-restart').addEventListener('click', startRun);

// Classic Subway Surfers tap-anywhere on open menu space to sprint immediately!
menuScreen.addEventListener('click', (e) => {
  if (e.target === menuScreen) startRun();
});

document.getElementById('btn-shop').addEventListener('click', () => openShop('menu'));
document.getElementById('btn-go-shop').addEventListener('click', () => openShop('gameover'));
document.getElementById('btn-vic-shop').addEventListener('click', () => openShop('victory'));

document.getElementById('btn-close-shop').addEventListener('click', () => {
  audio.playClick();
  shopScreen.classList.add('hidden');
  refreshMenuStats();
  if (shopReturnScreen === 'gameover') gameoverScreen.classList.remove('hidden');
  else if (shopReturnScreen === 'victory') victoryScreen.classList.remove('hidden');
  else menuScreen.classList.remove('hidden');
});

shopList.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const ok =
    btn.dataset.action === 'buy'
      ? storage.buyBoostCharge(btn.dataset.id)
      : storage.upgradeBoost(btn.dataset.id);
  if (ok) {
    audio.unlock();
    audio.playBuy();
    renderShop();
    refreshMenuStats();
  }
});

document.getElementById('btn-pause').addEventListener('click', handlePauseToggle);
document.getElementById('btn-resume').addEventListener('click', handlePauseToggle);

function goHome() {
  if (!engine) return;
  audio.playClick();
  hideAllScreens();
  hud.classList.add('hidden');
  speedLines.classList.add('hidden');
  engine.returnToMenu();
  refreshMenuStats();
  menuScreen.classList.remove('hidden');
}

document.getElementById('btn-pause-menu').addEventListener('click', goHome);
document.getElementById('btn-go-menu').addEventListener('click', goHome);

document.getElementById('btn-endless').addEventListener('click', () => {
  if (!engine) return;
  audio.unlock();
  audio.playClick();
  hideAllScreens();
  hud.classList.remove('hidden');
  engine.continueEndless();
});

function toggleMute() {
  audio.unlock();
  const next = !storage.muted;
  storage.setMuted(next);
  audio.setMuted(next);
  if (!next && engine && engine.state === 'playing') audio.startMusic();
  updateMuteButtons();
}

btnMuteMenu.addEventListener('click', toggleMute);
btnMuteHud.addEventListener('click', toggleMute);

document.querySelectorAll('.quick-boost-btn').forEach((btn) => {
  btn.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
  btn.addEventListener('click', (e) => {
    if (!engine) return;
    e.stopPropagation();
    audio.unlock();
    engine.activateOwnedBoost(btn.dataset.boost);
  });
});

// Space/Enter quick-start from Menu
window.addEventListener('keydown', (e) => {
  if ((e.code === 'Space' || e.code === 'Enter') && engine && engine.state === 'menu' && shopScreen.classList.contains('hidden')) {
    e.preventDefault();
    startRun();
  }
});

updateMuteButtons();
refreshMenuStats();
