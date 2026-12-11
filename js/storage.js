// Persistent player progress & Pindosh Coin economy
const STORAGE_KEY = 'zhanarys_surfer_save_v1';

export const BOOST_CONFIG = {
  kumys: {
    id: 'kumys',
    name: 'Турбо Кумыс',
    emoji: '🥛',
    shortDesc: 'Реактивный полёт над Альфардами + дождь Пиндош Коинов!',
    baseDuration: 6.5,
    durationPerLevel: 1.5,
    maxLevel: 5,
    upgradeCosts: [60, 120, 220, 380],
    packCost: 45,
    packAmount: 1,
    color: '#00e5ff'
  },
  magnet: {
    id: 'magnet',
    name: 'Магнит Байтерека',
    emoji: '🌐',
    shortDesc: 'Притягивает все Пиндош Коины с 3 полос + x2 очки!',
    baseDuration: 9.0,
    durationPerLevel: 2.0,
    maxLevel: 5,
    upgradeCosts: [50, 110, 200, 340],
    packCost: 35,
    packAmount: 1,
    color: '#ffd600'
  },
  board: {
    id: 'board',
    name: 'Броне-Борд «Астана»',
    emoji: '🛹',
    shortDesc: 'Щит от Альфардов + супер-прыжок! Двойной тап в забеге.',
    baseDuration: 11.0,
    durationPerLevel: 2.5,
    maxLevel: 5,
    upgradeCosts: [70, 140, 240, 400],
    packCost: 30,
    packAmount: 1,
    color: '#ff4081'
  }
};

const DEFAULT_SAVE = {
  coins: 120, // Welcome bonus so player can immediately test the shop!
  highScore: 0,
  bestDistance: 0,
  mamyrVisits: 0,
  totalRuns: 0,
  muted: false,
  levels: {
    kumys: 1,
    magnet: 1,
    board: 1
  },
  inventory: {
    kumys: 1,
    magnet: 1,
    board: 2
  }
};

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export class GameStorage {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return deepClone(DEFAULT_SAVE);
      const parsed = JSON.parse(raw);
      return {
        ...deepClone(DEFAULT_SAVE),
        ...parsed,
        levels: { ...DEFAULT_SAVE.levels, ...(parsed.levels || {}) },
        inventory: { ...DEFAULT_SAVE.inventory, ...(parsed.inventory || {}) }
      };
    } catch {
      return deepClone(DEFAULT_SAVE);
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota / private mode issues
    }
  }

  get coins() { return this.data.coins; }
  get highScore() { return this.data.highScore; }
  get bestDistance() { return this.data.bestDistance; }
  get mamyrVisits() { return this.data.mamyrVisits; }
  get muted() { return this.data.muted; }

  setMuted(val) {
    this.data.muted = !!val;
    this.save();
  }

  addCoins(amount) {
    this.data.coins = Math.max(0, Math.floor(this.data.coins + amount));
    this.save();
  }

  spendCoins(amount) {
    if (this.data.coins < amount) return false;
    this.data.coins -= amount;
    this.save();
    return true;
  }

  getBoostLevel(id) {
    return this.data.levels[id] || 1;
  }

  getBoostDuration(id) {
    const cfg = BOOST_CONFIG[id];
    const lv = this.getBoostLevel(id);
    return cfg.baseDuration + (lv - 1) * cfg.durationPerLevel;
  }

  getUpgradeCost(id) {
    const cfg = BOOST_CONFIG[id];
    const lv = this.getBoostLevel(id);
    if (lv >= cfg.maxLevel) return null;
    return cfg.upgradeCosts[lv - 1];
  }

  upgradeBoost(id) {
    const cost = this.getUpgradeCost(id);
    if (cost === null) return false;
    if (!this.spendCoins(cost)) return false;
    this.data.levels[id] = this.getBoostLevel(id) + 1;
    this.save();
    return true;
  }

  getInventory(id) {
    return this.data.inventory[id] || 0;
  }

  buyBoostCharge(id) {
    const cfg = BOOST_CONFIG[id];
    if (!this.spendCoins(cfg.packCost)) return false;
    this.data.inventory[id] = this.getInventory(id) + cfg.packAmount;
    this.save();
    return true;
  }

  consumeBoost(id) {
    if (this.getInventory(id) <= 0) return false;
    this.data.inventory[id] -= 1;
    this.save();
    return true;
  }

  recordRun({ score, distance, coinsCollected, reachedMamyr }) {
    this.data.totalRuns += 1;
    if (score > this.data.highScore) this.data.highScore = Math.floor(score);
    if (distance > this.data.bestDistance) this.data.bestDistance = Math.floor(distance);
    if (reachedMamyr) this.data.mamyrVisits += 1;
    this.data.coins += Math.floor(coinsCollected);
    this.save();
  }
}
