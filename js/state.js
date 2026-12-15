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
    // Placed cleanly across the dedicated indoor Kominka room (18x11 tiles)!
    return [
      { id: 'd1', x: 4.8, y: 7.4, cleaned: false },
      { id: 'd2', x: 9.0, y: 6.9, cleaned: false },
      { id: 'd3', x: 12.8, y: 6.4, cleaned: false }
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
      version: 7,
      scene: 'outdoor', // 'outdoor' | 'house' (dedicated indoor scene!)
      homeTier: 1,      // 1: Old Kominka, 2: Renovated Kominka, 3: Deluxe Artisan Ryokan
      homeUpgrades: { big_kamado: false, big_jar: false, tokonoma_art: false, pantry: false },
      outdoorReturn: { x: 22.4 * T, y: 15.2 * T },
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
        if (merged.scene !== 'house' && merged.scene !== 'outdoor') merged.scene = 'outdoor';
        // Sync homeTier & upgraded capacities cleanly across legacy saves!
        if (merged.restorations && merged.restorations.repair_house && (merged.homeTier || 1) < 2) {
          merged.homeTier = 2;
        }
        if (!Number.isInteger(merged.homeTier) || merged.homeTier < 1 || merged.homeTier > 3) merged.homeTier = 1;
        merged.maxStamina = merged.homeTier >= 3 ? 120 : 100;
        if (merged.stamina > merged.maxStamina) merged.stamina = merged.maxStamina;
        merged.maxHearthFuel = (merged.homeUpgrades && merged.homeUpgrades.big_kamado) ? 14 : 8;
        merged.maxKamadoWater = (merged.homeUpgrades && merged.homeUpgrades.big_jar) ? 12 : 6;
        merged.maxWater = merged.upgrades && merged.upgrades.copper_can ? 12 : 6;
        if (merged.water > merged.maxWater) merged.water = merged.maxWater;
        // Migrate legacy v3-v6 outdoor dust coords (x > 16) into the dedicated indoor room map!
        if (Array.isArray(merged.dust)) {
          const freshDust = initialDust();
          merged.dust.forEach((d, idx) => {
            if (!isPlainObject(d)) return;
            if (d.x > 15.5 && freshDust[idx]) {
              d.x = freshDust[idx].x;
              d.y = freshDust[idx].y;
            }
          });
        }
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
        // Anti-stuck spawn rescue & legacy indoor-rect migration!
        if (CF.World && merged.player) {
          const px = merged.player.x, py = merged.player.y;
          const hr = CF.HOUSE_RECT;
          const inLegacyHouse = merged.scene === 'outdoor' && px >= hr.x1 * CF.TILE && px <= (hr.x2 + 1) * CF.TILE && py >= hr.y1 * CF.TILE && py <= (hr.y2 + 0.6) * CF.TILE;
          if (inLegacyHouse) {
            merged.scene = 'house';
            merged.player.x = 13.2 * CF.TILE;
            merged.player.y = 7.9 * CF.TILE;
          } else {
            const stuck = CF.World.collidesWorldRect
              ? CF.World.collidesWorldRect(px - 8, py, px + 8, py + 7, merged)
              : false;
            if (stuck) {
              merged.player.x = (merged.scene === 'house' ? 9.2 : 22.0) * CF.TILE;
              merged.player.y = (merged.scene === 'house' ? 7.4 : 15.6) * CF.TILE;
            }
          }
          // Rescue legacy pets trapped inside the now-solid outdoor Kominka footprint!
          const inSolidHouse = (pt) => pt && pt.x >= 15.85 * CF.TILE && pt.x <= 27.15 * CF.TILE && pt.y >= 7.0 * CF.TILE && pt.y <= 14.6 * CF.TILE;
          if (inSolidHouse(merged.cat)) { merged.cat.x = 24.5 * CF.TILE; merged.cat.y = 15.2 * CF.TILE; }
          if (inSolidHouse(merged.dog)) { merged.dog.x = 20.5 * CF.TILE; merged.dog.y = 15.6 * CF.TILE; }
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
        const rewardQuest = this.getVillageQuests().find((q) => (q.restorationId === id || (Array.isArray(q.restorationIds) && q.restorationIds.includes(id))) && q.done && !this.data.villageRewardsClaimed[q.id]);
        if (rewardQuest && CF.UI) {
          CF.UI.toast(`振興委託完成！請找「青葉村村長」領取 +${rewardQuest.reward} 文謝禮！`);
        }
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
        const rewardQuest = this.getVillageQuests().find((q) => q.eventId === eventId && q.done && !this.data.villageRewardsClaimed[q.id]);
        if (rewardQuest && CF.UI) {
          CF.UI.toast(`振興委託完成！請找「青葉村村長」領取 +${rewardQuest.reward} 文謝禮！`);
        }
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
          s.cat.x = 24.5 * CF.TILE;
          s.cat.y = 15.2 * CF.TILE;
        }
      }
      if (month.num === 5 && s.crafted.koinobori) this.completeEvent('m05_koinobori');
      if (month.num === 7 && s.crafted.tanabata) this.completeEvent('m07_tanabata');

      // Upgraded Tokonoma scroll grants a morning blessing!
      if (s.homeUpgrades && s.homeUpgrades.tokonoma_art) {
        s.coins += 15;
      }

      // Wake up cleanly inside your dedicated Kominka room right beside the Futon!
      s.scene = 'house';
      s.player.x = 5.5 * CF.TILE;
      s.player.y = 5.5 * CF.TILE;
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

    getVillageQuests() {
      const s = this.data;
      const fishCount = Object.keys(s.fishRecords || {}).length;
      const photoCount = Array.isArray(s.photoAlbum) ? s.photoAlbum.length : 0;
      const petCount = (s.dog.adopted ? 1 : 0) + (s.cat.befriended ? 1 : 0);
      return [
        { id: 'v_bridge', restorationId: 'repair_bridge', title: '修復通往青葉村的木橋', done: !!s.restorations.repair_bridge, progress: `${s.restorations.repair_bridge ? 1 : 0}/1`, reward: 80, desc: '讓古民家與青葉村重新連結起來！' },
        { id: 'v_house', restorationId: 'repair_house', title: '修繕古民家破洞屋頂與障子', done: !!s.restorations.repair_house, progress: `${s.restorations.repair_house ? 1 : 0}/1`, reward: 95, desc: '讓百年古民家重新遮風擋雨！' },
        { id: 'v_shrine', restorationId: 'restore_shrine', title: '整理山丘稻荷神社', done: !!s.restorations.restore_shrine, progress: `${s.restorations.restore_shrine ? 1 : 0}/1`, reward: 90, desc: '祈求青葉村四季風調雨順。' },
        { id: 'v_pond', restorationId: 'restore_pond', title: '整修庭院錦鯉池', done: !!s.restorations.restore_pond, progress: `${s.restorations.restore_pond ? 1 : 0}/1`, reward: 100, desc: '打造典雅的日式山水池塘。' },
        { id: 'v_pets', restorationIds: ['adopt_shiba', 'befriend_cat'], title: '收養小柴犬並收服三花貓', done: !!(s.dog.adopted && s.cat.befriended), progress: `${petCount}/2`, reward: 100, desc: '讓小豆與小花陪伴你度過山居四季。' },
        { id: 'v_fish', title: '收集 3 種清溪魚種圖鑑', done: fishCount >= 3, progress: `${Math.min(3, fishCount)}/3`, reward: 110, desc: `清溪木棧道垂釣不同季節魚種（目前 ${fishCount}/3 種）。` },
        { id: 'v_photo', title: '拍攝 2 張青葉村山野寫真', done: photoCount >= 2, progress: `${Math.min(2, photoCount)}/2`, reward: 110, desc: `製作底片相機拍攝野生動物或繡球花（目前 ${photoCount}/2 張）。` },
        { id: 'v_festival', eventId: 'm08_festival', title: '參加八月夏祭夜空煙火大會', done: !!s.eventsCompleted.m08_festival, progress: `${s.eventsCompleted.m08_festival ? 1 : 0}/1`, reward: 120, desc: '八月造訪南岸夏祭廣場撈金魚或欣賞煙火！' }
      ];
    },

    getUnclaimedVillageQuests() {
      const s = this.data;
      return this.getVillageQuests().filter((q) => q.done && !s.villageRewardsClaimed[q.id]);
    },

    getVillageHeadLocationLabel() {
      const s = this.data;
      const m = CF.MONTHS[s.monthIndex];
      if (m.num === 8) return '南岸夏祭廣場';
      if (m.num === 1) return '西北山丘稻荷神社';
      return s.storyStep < 2 ? '古民家門前' : '南岸青葉村東側村長家';
    },

    getObjectiveInfo() {
      const s = this.data;
      const r = s.restorations;
      const st = CF.World.stations;
      const npcs = CF.World.getNpcPositions(s);
      const T = CF.TILE;

      // Priority 1: If ANY Village Revitalization Quest is done & unclaimed, softly guide to Village Head!
      const unclaimed = this.getUnclaimedVillageQuests();
      if (unclaimed.length > 0) {
        const q = unclaimed[0];
        const vhLoc = this.getVillageHeadLocationLabel();
        return {
          isRewardReady: true,
          count: unclaimed.length,
          badge: `${unclaimed.length}項`,
          shortTitle: `找村長領取「${q.title.slice(0, 8)}」謝禮`,
          text: `找青葉村村長領取「${q.title}」+${q.reward}文`,
          location: vhLoc,
          targetX: npcs.villageHead.x,
          targetY: npcs.villageHead.y
        };
      }

      const doneSteps = CF.RESTORATIONS.filter((x) => r[x.id]).length;
      const totalSteps = CF.RESTORATIONS.length;
      const inHouse = s.scene === 'house';
      const doorX = st.houseDoor.x * T, doorY = st.houseDoor.y * T;
      if (s.storyStep === 0) {
        return { isRewardReady: false, badge: '序章', shortTitle: '與門前的青葉村村長交談', text: '與門前的青葉村村長交談', location: '古民家門前', targetX: npcs.villageHead.x, targetY: npcs.villageHead.y };
      }
      if (!r.clean_yard) {
        const w = s.weeds.find((x) => !x.cleared) || { x: 16, y: 18 };
        const n = Math.min(5, s.stats.weedsCleared);
        return { isRewardReady: false, badge: `${n}/5`, shortTitle: inHouse ? '出門割除庭院高草' : '割除庭院高草', text: `割除庭院高草（${n}/5）`, location: '庭院農田', targetX: (w.x + 0.5) * T, targetY: (w.y + 0.5) * T };
      }
      if (!r.clean_house) {
        const cleanCnt = s.dust.filter((d) => d.cleaned).length;
        return { isRewardReady: false, badge: `${cleanCnt}/${s.dust.length}`, shortTitle: inHouse ? '清掃屋內積灰' : '進屋打掃古民家積灰', text: `進屋打掃古民家積灰（${cleanCnt}/${s.dust.length}）`, location: '古民家屋內', targetX: doorX, targetY: doorY };
      }
      if (!r.repair_house) {
        const w = Math.min(2, this.getCount('wood')), p = Math.min(1, this.getCount('washi_paper'));
        return { isRewardReady: false, badge: `${doneSteps}/${totalSteps}`, shortTitle: inHouse ? '在家居整修帳翻新古民家' : '進屋或於門前翻新古民家', text: `修繕古民家（杉木 ${w}/2・和紙 ${p}/1）`, location: '古民家', targetX: doorX, targetY: doorY };
      }
      if (!r.light_hearth) {
        const w = Math.min(2, this.getCount('wood'));
        return { isRewardReady: false, badge: `木${w}/2`, shortTitle: inHouse ? '在右側土間竈門生火' : '進屋點燃土間竈門', text: `進屋在土間竈門生火（杉木 ${w}/2）`, location: '古民家土間', targetX: doorX, targetY: doorY };
      }
      if (!r.repair_bridge) {
        const w = Math.min(3, this.getCount('wood'));
        return { isRewardReady: false, badge: `木${w}/3`, shortTitle: '修復南側清溪村橋', text: `修復南側斷橋（杉木 ${w}/3）`, location: '南側清溪橋頭', targetX: st.bridgeRepair.x * T, targetY: st.bridgeRepair.y * T };
      }
      if (!r.repair_well) {
        const w = Math.min(2, this.getCount('wood'));
        return { isRewardReady: false, badge: `木${w}/2`, shortTitle: '修繕庭院古井轆轤', text: `修繕庭院古井（杉木 ${w}/2）`, location: '庭院中央古井', targetX: st.well.x * T, targetY: st.well.y * T };
      }
      if (!r.adopt_shiba) {
        return { isRewardReady: false, badge: `${doneSteps}/${totalSteps}`, shortTitle: '餵食紙箱小柴犬收養', text: '餵食紙箱小柴犬（需飯糰或溪魚）', location: '古民家西側庭院', targetX: s.dog.x, targetY: s.dog.y };
      }
      if (!r.restore_pond) {
        const w = Math.min(3, this.getCount('wood')), stn = Math.min(2, this.getCount('stone'));
        return { isRewardReady: false, badge: `${doneSteps}/${totalSteps}`, shortTitle: '開鑿整修庭院錦鯉池', text: `開鑿錦鯉池（杉木 ${w}/3・溪石 ${stn}/2）`, location: '庭院東側池塘', targetX: st.pond.x * T, targetY: st.pond.y * T };
      }
      if (!r.restore_shrine) {
        return { isRewardReady: false, badge: `${doneSteps}/${totalSteps}`, shortTitle: '登石階參拜稻荷神社', text: '登石階參拜稻荷神社', location: '西北山丘神社', targetX: st.shrine.x * T, targetY: st.shrine.y * T };
      }
      if (!r.befriend_cat) {
        return { isRewardReady: false, badge: `${doneSteps}/${totalSteps}`, shortTitle: '餵食青葉村三花貓', text: '餵食青葉村三花貓（需溪魚）', location: '南岸青葉村口', targetX: s.cat.x, targetY: s.cat.y };
      }

      const m = CF.MONTHS[s.monthIndex];
      const evDone = CF.MONTHS.filter((x) => s.eventsCompleted[x.eventId]).length;
      if (!s.eventsCompleted[m.eventId]) {
        const evPos = m.num === 1 ? st.shrine
          : m.num === 12 ? st.bellTower
          : m.num === 8 ? st.festivalStall
          : m.num === 10 ? st.bonfire
          : m.num === 5 || m.num === 7 ? st.flagpole
          : m.num === 6 ? st.hydrangea
          : m.num === 4 ? st.bench
          : st.houseDoor;
        return { isRewardReady: false, badge: `${m.num}月`, shortTitle: m.eventName, text: `${m.eventName}`, location: evPos.name || '青葉村', targetX: evPos.x * T, targetY: evPos.y * T };
      }
      return { isRewardReady: false, badge: `${evDone}/12`, shortTitle: '悠閒山居慢活', text: `田園慢活中（行事 ${evDone}/12）`, location: '青葉村', targetX: null, targetY: null };
    },

    getNextObjective() {
      return this.getObjectiveInfo().text;
    }
  };

  CF.State = State;
})(window.ChillFarmer);
