window.ChillFarmer = window.ChillFarmer || {};

(function (CF) {
  const SAVE_KEY = 'chillfarmer_jrla_save_v3';

  function initialWeeds() {
    return [
      { id: 'w1', x: 14, y: 17, cleared: false },
      { id: 'w2', x: 15, y: 18, cleared: false },
      { id: 'w3', x: 17, y: 17, cleared: false },
      { id: 'w4', x: 18, y: 19, cleared: false },
      { id: 'w5', x: 16, y: 20, cleared: false },
      { id: 'w6', x: 19, y: 18, cleared: false },
      { id: 'w7', x: 15, y: 16, cleared: false },
      { id: 'w8', x: 18, y: 16, cleared: false },
      { id: 'ws1', x: 4, y: 13, cleared: false, shrine: true },
      { id: 'ws2', x: 11, y: 13, cleared: false, shrine: true }
    ];
  }

  function initialDust() {
    return [
      { id: 'd1', x: 18.5, y: 11.8, cleaned: false },
      { id: 'd2', x: 21.8, y: 10.6, cleaned: false },
      { id: 'd3', x: 24.1, y: 12.1, cleaned: false }
    ];
  }

  function initialResourceNodes() {
    return [
      { id: 'r1', x: 29, y: 15, kind: 'wood', chopped: false },
      { id: 'r2', x: 32, y: 16, kind: 'wood', chopped: false },
      { id: 'r3', x: 34, y: 13, kind: 'wood', chopped: false },
      { id: 'r4', x: 11, y: 17, kind: 'wood', chopped: false },
      { id: 'r5', x: 36, y: 15, kind: 'wood', chopped: false },
      { id: 's1', x: 30, y: 19, kind: 'stone', chopped: false },
      { id: 's2', x: 10, y: 19, kind: 'stone', chopped: false },
      { id: 's3', x: 35, y: 20, kind: 'stone', chopped: false },
      { id: 'b1', x: 39, y: 11, kind: 'bamboo', chopped: false },
      { id: 'b2', x: 42, y: 13, kind: 'bamboo', chopped: false },
      { id: 'b3', x: 39, y: 16, kind: 'bamboo', chopped: false }
    ];
  }

  function spawnMonthlyForage(month) {
    const s = month.season;
    const pool =
      month.num === 3 || month.num === 4 ? ['bamboo_shoot', 'bamboo_shoot', 'tea_leaf', 'tea_leaf']
        : s === 'spring' ? ['tea_leaf', 'bamboo_shoot', 'tea_leaf']
        : s === 'summer' ? ['tea_leaf', 'tea_leaf', 'bamboo_shoot']
        : s === 'autumn' ? ['mushroom', 'persimmon', 'mushroom']
        : ['tea_leaf', 'mushroom'];

    const spots = [
      { x: 38, y: 10 }, { x: 42, y: 16 }, { x: 35, y: 18 },
      { x: 5, y: 15 }, { x: 10, y: 7 }
    ];
    return spots.map((pt, i) => ({
      id: `f_${month.num}_${i}`, x: pt.x, y: pt.y, itemId: pool[i % pool.length], picked: false
    }));
  }

  function spawnMonthlyBugs(month) {
    if (month.season === 'winter') return [];
    const T = CF.TILE;
    if (month.season === 'spring') {
      return [
        { id: 'bug1', x: 15 * T, y: 21 * T, itemId: 'bug_butterfly', flying: true, seed: 1.2, caught: false },
        { id: 'bug2', x: 28 * T, y: 15 * T, itemId: 'bug_butterfly', flying: true, seed: 3.1, caught: false }
      ];
    }
    if (month.season === 'summer') {
      return [
        { id: 'bug1', x: 34 * T + 12, y: 8 * T, itemId: 'bug_cicada', flying: false, seed: 0.7, caught: false },
        { id: 'bug2', x: 42 * T + 12, y: 19 * T, itemId: 'bug_kabuto', flying: false, seed: 2.1, caught: false },
        { id: 'bug3', x: 15 * T, y: 21 * T, itemId: 'bug_butterfly', flying: true, seed: 4.1, caught: false }
      ];
    }
    return [
      { id: 'bug1', x: 19 * T, y: 22 * T, itemId: 'bug_dragonfly', flying: true, seed: 1.5, caught: false },
      { id: 'bug2', x: 30 * T, y: 21 * T, itemId: 'bug_dragonfly', flying: true, seed: 2.8, caught: false }
    ];
  }

  function spawnWildlife() {
    const T = CF.TILE;
    return [
      { id: 'wl_kingfisher', photoId: 'photo_kingfisher', name: '清溪翠鳥', x: 14.5 * T, y: 23.6 * T, visible: true },
      { id: 'wl_tanuki', photoId: 'photo_tanuki', name: '山林狸貓', x: 41.5 * T, y: 10.5 * T, visible: true },
      { id: 'wl_owl', photoId: 'photo_owl', name: '神社夜梟', x: 4.5 * T, y: 6.0 * T, visible: true }
    ];
  }

  function pickWeather(month) {
    const pool = month.weatherPool || ['clear'];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function createNewState() {
    const plots = {};
    for (let y = CF.FARM_RECT.y1; y <= CF.FARM_RECT.y2; y++) {
      for (let x = CF.FARM_RECT.x1; x <= CF.FARM_RECT.x2; x++) {
        plots[`${x},${y}`] = { x, y, tilled: false, watered: false, cropId: null, growth: 0 };
      }
    }

    const startMonthIndex = 3; // April (卯月 Sakura Season)
    const startMonth = CF.MONTHS[startMonthIndex];
    const T = CF.TILE;

    return {
      version: 6,
      year: 1,
      monthIndex: startMonthIndex,
      dayPart: 1, // 1 = 上旬, 2 = 中旬, 3 = 下旬 (3 days per month so multi-day crops mature in-season!)
      weather: 'clear',
      timeMinutes: 420,
      coins: 150,
      stamina: 100,
      maxStamina: 100,
      water: 6,
      maxWater: 6,
      kamadoWaterFilled: false,
      kamadoWater: 0,
      maxKamadoWater: 6,
      hearthFuel: 0,
      maxHearthFuel: 8,
      dryingRack: { drying: 0, ready: 0 },
      dailyFlags: { admiredPond: false, satScenic: false, prayedShrine: false, warmedBonfire: false, wonFestivalKoi: false, mikoBlessed: false },
      storyStep: 0, // 0: intro not greeted by Village Head yet, 1: greeted, 2+: moved to village
      selectedQuickIndex: 0,
      player: {
        x: 21.2 * T,
        y: 16.0 * T,
        dir: 'left',
        moving: false,
        sitting: false
      },
      dog: {
        x: 14.6 * T,
        y: 15.6 * T,
        facing: 1,
        adopted: false,
        affection: 0,
        pettedToday: false
      },
      cat: {
        x: 21.2 * T,
        y: 33.0 * T,
        befriended: false,
        affection: 0,
        pettedToday: false
      },
      inventory: {
        seed_daikon: 4,
        seed_rice: 3,
        seed_strawberry: 2,
        wood: 3,
        stone: 1,
        washi_paper: 1,
        miso: 1,
        onigiri: 1
      },
      plots,
      weeds: initialWeeds(),
      dust: initialDust(),
      logs: initialResourceNodes(),
      forage: spawnMonthlyForage(startMonth),
      bugs: spawnMonthlyBugs(startMonth),
      wildlife: spawnWildlife(),
      pondKoi: [],
      restorations: {
        clean_yard: false,
        clean_house: false,
        repair_house: false,
        light_hearth: false,
        repair_well: false,
        restore_pond: false,
        adopt_shiba: false,
        repair_bridge: false,
        restore_shrine: false,
        befriend_cat: false
      },
      crafted: {
        doghouse: false,
        shishi_odoshi: false,
        koinobori: false,
        tanabata: false,
        shimenawa: false,
        camera: false
      },
      upgrades: {
        bug_net: false,
        windchime: false,
        kotatsu: false,
        lanterns: false,
        copper_can: false,
        bamboo_rod: false,
        tea_set: false,
        garden_bonsai: false
      },
      eventsCompleted: {},
      villageRewardsClaimed: {},
      fishRecords: {},
      photoAlbum: [],
      joyaStrikes: 0,
      tanabataWish: null,
      setsubunDone: false,
      omikujiDoneThisMonth: false,
      discovered: { wood: true, stone: true, onigiri: true },
      stats: {
        weedsCleared: 0, cropsHarvested: 0, fishCaught: 0,
        bugsCaught: 0, photosTaken: 0, dishesCooked: 0, shrineVisits: 0
      },
      // Runtime transient fields
      roofAlpha: 1,
      bellSwing: 0,
      activeTarget: null,
      activeChore: null,
      fishing: { active: false }
    };
  }

  function isPlainObject(v) {
    return v && typeof v === 'object' && !Array.isArray(v);
  }

  const FORBIDDEN_KEYS = { __proto__: true, constructor: true, prototype: true };

  function deepMerge(base, saved) {
    if (!isPlainObject(base) || !isPlainObject(saved)) return base;
    const out = Object.assign({}, base);
    Object.keys(saved).forEach((k) => {
      if (FORBIDDEN_KEYS[k] || !Object.prototype.hasOwnProperty.call(saved, k)) return;
      const sv = saved[k];
      if (sv === undefined || sv === null) return;
      const bv = base[k];
      if (isPlainObject(bv)) {
        if (isPlainObject(sv)) out[k] = deepMerge(bv, sv);
      } else if (Array.isArray(bv)) {
        if (Array.isArray(sv)) out[k] = sv.slice();
      } else if (bv === null || bv === undefined || typeof sv === typeof bv) {
        out[k] = sv;
      }
    });
    return out;
  }

  const State = {
    data: null,
    hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } },

    newGame() {
      this.data = createNewState();
      this.save();
      return this.data;
    },

    load() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return this.newGame();
        const parsed = JSON.parse(raw);
        if (!isPlainObject(parsed)) return this.newGame();
        const fresh = createNewState();
        // Recursive deep-merge preserves player progress across schema updates while backfilling new keys!
        const merged = deepMerge(fresh, parsed);
        merged.version = fresh.version;
        if (!Number.isInteger(merged.monthIndex) || merged.monthIndex < 0 || merged.monthIndex >= CF.MONTHS.length) {
          merged.monthIndex = fresh.monthIndex;
        }
        if (!Number.isInteger(merged.dayPart) || merged.dayPart < 1 || merged.dayPart > 3) {
          merged.dayPart = 1;
        }
        // Migrate legacy v3 (or unversioned) saves that already lit the hearth so players immediately have starter fuel & water
        if ((!parsed.version || parsed.version < 4) && merged.restorations.light_hearth) {
          if (merged.hearthFuel <= 0) merged.hearthFuel = 5;
          if (merged.kamadoWater <= 0) { merged.kamadoWater = 4; merged.kamadoWaterFilled = true; }
        }
        merged.kamadoWaterFilled = merged.kamadoWater > 0;
        merged.maxWater = merged.upgrades && merged.upgrades.copper_can ? 12 : 6;
        if (merged.water > merged.maxWater) merged.water = merged.maxWater;
        // Inventory & plots should keep saved user counts/crop progress rather than merging starter defaults back in
        if (isPlainObject(parsed.inventory)) {
          const cleanInv = {};
          Object.keys(parsed.inventory).forEach((id) => {
            const n = parsed.inventory[id];
            if (!FORBIDDEN_KEYS[id] && typeof n === 'number' && Number.isFinite(n) && n > 0) cleanInv[id] = Math.floor(n);
          });
          merged.inventory = cleanInv;
        }
        if (isPlainObject(parsed.plots)) {
          const nextPlots = Object.assign({}, fresh.plots);
          Object.keys(parsed.plots).forEach((k) => {
            if (!FORBIDDEN_KEYS[k] && nextPlots[k] && isPlainObject(parsed.plots[k])) {
              nextPlots[k] = deepMerge(nextPlots[k], parsed.plots[k]);
              if (parsed.plots[k].cropId === null || typeof parsed.plots[k].cropId === 'string') {
                nextPlots[k].cropId = parsed.plots[k].cropId;
              }
            }
          });
          merged.plots = nextPlots;
        }
        // Sanitize legacy shrine weeds that used to overlap stone steps or stair-base lanterns
        if (Array.isArray(merged.weeds)) {
          merged.weeds.forEach((w) => {
            if (!isPlainObject(w)) return;
            if (w.id === 'ws1' && ((w.x === 8 && w.y === 11) || (w.x === 6 && w.y === 14))) { w.x = 4; w.y = 13; }
            if (w.id === 'ws2' && ((w.x === 8 && w.y === 10) || (w.x === 10 && w.y === 14))) { w.x = 11; w.y = 13; }
          });
        }
        merged.roofAlpha = 1;
        merged.bellSwing = 0;
        merged.activeTarget = null;
        merged.activeChore = null;
        merged.fishing = { active: false };
        // Anti-stuck spawn rescue: if a saved player overlaps any solid tile, nudge onto safe open floor!
        if (CF.World && merged.player) {
          const r = 8;
          const px = merged.player.x, py = merged.player.y;
          const pts = [[px - r, py], [px + r, py], [px - r, py + 7], [px + r, py + 7]];
          const stuck = pts.some(([cx, cy]) => CF.World.isSolidTile(Math.floor(cx / CF.TILE), Math.floor(cy / CF.TILE), merged));
          if (stuck) {
            const hr = CF.HOUSE_RECT;
            const inHouse = px >= hr.x1 * CF.TILE && px <= (hr.x2 + 1) * CF.TILE && py >= hr.y1 * CF.TILE && py <= (hr.y2 + 1) * CF.TILE;
            merged.player.x = (inHouse ? 24.7 : 21.2) * CF.TILE;
            merged.player.y = (inHouse ? 11.4 : 16.0) * CF.TILE;
          }
        }
        this.data = merged;
        return this.data;
      } catch (e) {
        return this.newGame();
      }
    },

    save() {
      if (!this.data) return;
      try {
        const copy = Object.assign({}, this.data);
        delete copy.activeTarget;
        delete copy.activeChore;
        delete copy.fishing;
        localStorage.setItem(SAVE_KEY, JSON.stringify(copy));
      } catch (e) {}
    },

    clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} },

    addItem(itemId, qty = 1) {
      const inv = this.data.inventory;
      inv[itemId] = (inv[itemId] || 0) + qty;
      if (inv[itemId] <= 0) delete inv[itemId];
      if (qty > 0) this.data.discovered[itemId] = true;
    },

    getCount(itemId) { return this.data.inventory[itemId] || 0; },

    spendStamina(amount) {
      if (this.data.stamina < amount) return false;
      this.data.stamina = Math.max(0, this.data.stamina - amount);
      return true;
    },

    recoverStamina(amount) {
      this.data.stamina = Math.min(this.data.maxStamina, this.data.stamina + amount);
    },

    completeRestoration(id) {
      if (!this.data.restorations[id]) {
        this.data.restorations[id] = true;
        const meta = CF.RESTORATIONS.find((r) => r.id === id);
        if (meta && CF.UI) CF.UI.toast(`完成整修里程碑：${meta.name}`);
        CF.Audio.play('restore');
        this.save();
        return true;
      }
      return false;
    },

    completeEvent(eventId) {
      if (!this.data.eventsCompleted[eventId]) {
        this.data.eventsCompleted[eventId] = true;
        const m = CF.MONTHS.find((x) => x.eventId === eventId);
        if (m && CF.UI) CF.UI.toast(`達成年中行事：${m.eventName}`);
        CF.Audio.play('restore');
        this.save();
        return true;
      }
      return false;
    },

    advanceDay() {
      const s = this.data;
      let monthChanged = false;
      if (s.dayPart < 3) {
        s.dayPart += 1;
      } else {
        s.dayPart = 1;
        s.monthIndex = (s.monthIndex + 1) % CF.MONTHS.length;
        if (s.monthIndex === 0) s.year += 1;
        monthChanged = true;
      }
      if (monthChanged && s.storyStep < 2) s.storyStep = 2;

      const month = CF.MONTHS[s.monthIndex];
      s.weather = pickWeather(month);
      s.timeMinutes = 400;
      s.stamina = s.maxStamina;
      s.dog.pettedToday = false;
      s.cat.pettedToday = false;
      s.dailyFlags = { admiredPond: false, satScenic: false, prayedShrine: false, warmedBonfire: false, wonFestivalKoi: false, mikoBlessed: false };

      // Persimmons hanging on the sunny Engawa finish drying overnight!
      if (s.dryingRack && s.dryingRack.drying > 0) {
        s.dryingRack.ready += s.dryingRack.drying;
        s.dryingRack.drying = 0;
      }

      const raining = s.weather === 'rain';
      Object.values(s.plots).forEach((p) => {
        if (p.cropId && p.watered) {
          const crop = CF.CROPS[p.cropId];
          if (p.growth < crop.days) p.growth += 1;
        }
        p.watered = raining && p.tilled;
      });

      s.logs.forEach((l) => { if (l.chopped && Math.random() < (monthChanged ? 0.8 : 0.45)) l.chopped = false; });

      if (monthChanged) {
        s.omikujiDoneThisMonth = false;
        if (s.monthIndex === 0) {
          s.joyaStrikes = 0;
          s.setsubunDone = false;
          s.tanabataWish = null;
        }
        s.forage = spawnMonthlyForage(month);
        s.bugs = spawnMonthlyBugs(month);
        s.wildlife = spawnWildlife();
        if (s.cat.befriended) {
          s.cat.x = 24.4 * CF.TILE;
          s.cat.y = 13.8 * CF.TILE;
        }
      }
      if (month.num === 5 && s.crafted.koinobori) this.completeEvent('m05_koinobori');
      if (month.num === 7 && s.crafted.tanabata) this.completeEvent('m07_tanabata');

      // Wake up cleanly on open Tatami right beside the Futon (well clear of solid Irori at tile 23,11!)
      s.player.x = 24.7 * CF.TILE;
      s.player.y = 11.4 * CF.TILE;
      s.player.dir = 'down';
      s.player.sitting = false;

      this.save();
      return { month, dayPart: s.dayPart, monthChanged };
    },

    advanceMonth() {
      const s = this.data;
      const startMonth = s.monthIndex;
      let res = this.advanceDay();
      let safety = 0;
      while (s.monthIndex === startMonth && safety < 4) {
        res = this.advanceDay();
        safety++;
      }
      return res.month;
    },

    getNextObjective() {
      const s = this.data;
      const r = s.restorations;
      if (s.storyStep === 0) return '與門前的青葉村村長交談';
      if (!r.clean_yard) return `持鐮刀割除庭院高草（還差 ${Math.max(0, 5 - s.stats.weedsCleared)} 處）`;
      if (!r.clean_house) return '走進古民家清掃屋內積灰';
      if (!r.repair_house) return '備妥 2 杉木＋1 和紙修繕古民家屋頂與障子';
      if (!r.light_hearth) return '在土間竈門投入 2 杉木生火';
      if (!r.repair_bridge) return '收集 3 杉木修復南側通往青葉村的斷橋';
      if (!r.repair_well) return '用 2 杉木修繕庭院古井轆轤';
      if (!r.adopt_shiba) return '餵食庭院紙箱旁的小柴犬「小豆」收養牠';
      if (!r.restore_pond) return '用 3 杉木＋2 溪石開鑿整修錦鯉池';
      if (!r.restore_shrine) return '走上西北山階穿過雙鳥居參拜稻荷神社';
      if (!r.befriend_cat) return '過橋去青葉村餵食三花貓「小花」';

      const m = CF.MONTHS[s.monthIndex];
      if (!s.eventsCompleted[m.eventId]) return `本月行事：${m.eventName}`;
      return '享受四季田園慢活，收集完整十二月圖鑑！';
    }
  };

  CF.State = State;
})(window.ChillFarmer);
