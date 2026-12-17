const SAVE_KEY = 'last_ride_beyond_horizon_save_v1';

const DEFAULT_SAVE = {
  coins: 150,
  mysteryKeys: 0,
  introSeen: false,
  storySeenChapters: {},
  unlockedLevelId: 1,
  lastPlayedLevelId: 1,
  upgrades: {
    engine: 0,
    tires: 0,
    suspension: 0,
    nitro: 0,
    fuel: 0,
    brakes: 0
  },
  customization: {
    model: 'shadow_07',
    paint: 'obsidian',
    wheels: 'classic_spoke',
    exhaust: 'vintage_pipe',
    headlight: 'warm_halogen'
  },
  ownedItems: {
    models: ['shadow_07'],
    paints: ['obsidian'],
    wheels: ['classic_spoke'],
    exhausts: ['vintage_pipe'],
    headlights: ['warm_halogen']
  },
  stuntRecords: {
    bestStuntScore: 0,
    bestCombo: 0,
    totalStunts: 0,
    mostFlipsInRun: 0,
    longestAirSec: 0,
    longestWheelieSec: 0
  },
  endlessRecords: {
    bestDistance: 0,
    highScore: 0,
    bestStuntScore: 0,
    runsPlayed: 0
  },
  restStopData: {
    collectedPhotos: [],
    unlockedDiaryEntries: [1],
    visitedChapters: [],
    nextRunBuff: false
  },
  levelStats: {},
  settings: {
    musicVolume: 0.65,
    sfxVolume: 0.85,
    muted: false,
    graphicsQuality: 'high', // 'low' | 'medium' | 'high'
    cameraShake: true,
    showControlsHint: true,
    landscapeGuidance: true,
    resolutionScale: 'fit', // 'fit' | 'fill'
    controlLayout: 'standard', // 'standard' | 'swapped' | 'compact'
    buttonScale: 1.0,
    buttonOpacity: 0.78,
    vibration: true,
    touchMode: 'auto' // 'auto' | 'always' | 'off'
  }
};

function cloneDefaults() {
  return JSON.parse(JSON.stringify(DEFAULT_SAVE));
}

class SaveSystem {
  constructor() {
    this.data = this.load();
  }

  load() {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return cloneDefaults();
      const parsed = JSON.parse(raw);
      const base = cloneDefaults();
      return {
        ...base,
        ...parsed,
        upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
        customization: { ...base.customization, ...(parsed.customization || {}) },
        ownedItems: {
          models: parsed.ownedItems?.models || [...base.ownedItems.models],
          paints: parsed.ownedItems?.paints || [...base.ownedItems.paints],
          wheels: parsed.ownedItems?.wheels || [...base.ownedItems.wheels],
          exhausts: parsed.ownedItems?.exhausts || [...base.ownedItems.exhausts],
          headlights: parsed.ownedItems?.headlights || [...base.ownedItems.headlights]
        },
        stuntRecords: { ...base.stuntRecords, ...(parsed.stuntRecords || {}) },
        endlessRecords: { ...base.endlessRecords, ...(parsed.endlessRecords || {}) },
        restStopData: {
          ...base.restStopData,
          ...(parsed.restStopData || {}),
          collectedPhotos: parsed.restStopData?.collectedPhotos || [],
          unlockedDiaryEntries: parsed.restStopData?.unlockedDiaryEntries || [1],
          visitedChapters: parsed.restStopData?.visitedChapters || []
        },
        levelStats: { ...(parsed.levelStats || {}) },
        storySeenChapters: { ...(parsed.storySeenChapters || {}) },
        settings: { ...base.settings, ...(parsed.settings || {}) }
      };
    } catch {
      return cloneDefaults();
    }
  }

  save() {
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota errors
    }
  }

  getData() {
    return this.data;
  }

  getCoins() {
    return this.data.coins;
  }

  addCoins(amount) {
    this.data.coins = Math.max(0, this.data.coins + Math.floor(amount));
    this.save();
    return this.data.coins;
  }

  spendCoins(amount) {
    if (this.data.coins < amount) return false;
    this.data.coins -= amount;
    this.save();
    return true;
  }

  addMysteryKey(count = 1) {
    this.data.mysteryKeys += count;
    this.save();
  }

  getUpgradeLevel(key) {
    return this.data.upgrades[key] || 0;
  }

  setUpgradeLevel(key, level) {
    this.data.upgrades[key] = level;
    this.save();
  }

  isOwned(categoryPlural, id) {
    const list = this.data.ownedItems[categoryPlural] || [];
    return list.includes(id);
  }

  unlockItem(categoryPlural, id) {
    if (!this.data.ownedItems[categoryPlural]) {
      this.data.ownedItems[categoryPlural] = [];
    }
    if (!this.data.ownedItems[categoryPlural].includes(id)) {
      this.data.ownedItems[categoryPlural].push(id);
      this.save();
    }
  }

  equipItem(slot, id) {
    this.data.customization[slot] = id;
    this.save();
  }

  recordStuntRun({ stuntScore = 0, maxCombo = 0, totalStunts = 0, flips = 0, longestAir = 0, longestWheelie = 0 }) {
    const r = this.data.stuntRecords;
    r.bestStuntScore = Math.max(r.bestStuntScore, Math.floor(stuntScore));
    r.bestCombo = Math.max(r.bestCombo, maxCombo);
    r.totalStunts += totalStunts;
    r.mostFlipsInRun = Math.max(r.mostFlipsInRun, flips);
    r.longestAirSec = Math.max(r.longestAirSec, Number(longestAir.toFixed(2)));
    r.longestWheelieSec = Math.max(r.longestWheelieSec, Number(longestWheelie.toFixed(2)));
    this.save();
  }

  recordEndlessRun({ distance = 0, score = 0, stuntScore = 0 }) {
    const e = this.data.endlessRecords;
    e.bestDistance = Math.max(e.bestDistance, Math.floor(distance));
    e.highScore = Math.max(e.highScore, Math.floor(score));
    e.bestStuntScore = Math.max(e.bestStuntScore, Math.floor(stuntScore));
    e.runsPlayed += 1;
    this.save();
  }

  collectPhoto(photoId) {
    if (!this.data.restStopData.collectedPhotos.includes(photoId)) {
      this.data.restStopData.collectedPhotos.push(photoId);
      this.save();
      return true;
    }
    return false;
  }

  unlockDiaryEntry(chapterId) {
    if (!this.data.restStopData.unlockedDiaryEntries.includes(chapterId)) {
      this.data.restStopData.unlockedDiaryEntries.push(chapterId);
      this.save();
    }
  }

  markRestStopVisited(chapterId) {
    if (!this.data.restStopData.visitedChapters.includes(chapterId)) {
      this.data.restStopData.visitedChapters.push(chapterId);
    }
    this.unlockDiaryEntry(chapterId);
    this.save();
  }

  setNextRunBuff(active) {
    this.data.restStopData.nextRunBuff = Boolean(active);
    this.save();
  }

  consumeNextRunBuff() {
    const had = Boolean(this.data.restStopData.nextRunBuff);
    if (had) {
      this.data.restStopData.nextRunBuff = false;
      this.save();
    }
    return had;
  }

  isLevelUnlocked(levelId) {
    return levelId <= this.data.unlockedLevelId;
  }

  getLevelStat(levelId) {
    return this.data.levelStats[levelId] || { completed: false, stars: 0, bestTime: null, bestCoins: 0 };
  }

  recordLevelComplete(levelId, { stars, time, coins }) {
    const prev = this.getLevelStat(levelId);
    const bestTime = prev.bestTime === null ? time : Math.min(prev.bestTime, time);
    this.data.levelStats[levelId] = {
      completed: true,
      stars: Math.max(prev.stars || 0, stars),
      bestTime,
      bestCoins: Math.max(prev.bestCoins || 0, coins)
    };
    if (levelId >= this.data.unlockedLevelId && levelId < 15) {
      this.data.unlockedLevelId = levelId + 1;
    }
    this.data.lastPlayedLevelId = Math.min(15, Math.max(this.data.lastPlayedLevelId, this.data.unlockedLevelId));
    const unlockedChapter = Math.ceil(this.data.unlockedLevelId / 3);
    this.unlockDiaryEntry(unlockedChapter);
    this.save();
  }

  setLastPlayedLevel(levelId) {
    this.data.lastPlayedLevelId = levelId;
    this.save();
  }

  getContinueLevelId() {
    return Math.min(15, Math.max(1, this.data.unlockedLevelId));
  }

  getTotalStars() {
    return Object.values(this.data.levelStats).reduce((acc, s) => acc + (s.stars || 0), 0);
  }

  markIntroSeen() {
    this.data.introSeen = true;
    this.save();
  }

  markChapterStorySeen(chapterNum) {
    this.data.storySeenChapters[chapterNum] = true;
    this.save();
  }

  hasChapterStorySeen(chapterNum) {
    return Boolean(this.data.storySeenChapters[chapterNum]);
  }

  updateSetting(key, value) {
    this.data.settings[key] = value;
    this.save();
  }

  resetProgress() {
    const settings = { ...this.data.settings };
    this.data = cloneDefaults();
    this.data.settings = settings;
    this.save();
  }
}

export const saveSystem = new SaveSystem();
