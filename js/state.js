window.ChillFarmer = window.ChillFarmer || {};

(function (CF) {
  const SAVE_KEY = 'chillfarmer_jrla_save_v2';

  function initialWeeds() {
    return [
      { id: 'w1', x: 16, y: 17, cleared: false },
      { id: 'w2', x: 17, y: 18, cleared: false },
      { id: 'w3', x: 19, y: 17, cleared: false },
      { id: 'w4', x: 20, y: 19, cleared: false },
      { id: 'w5', x: 18, y: 20, cleared: false },
      { id: 'w6', x: 21, y: 18, cleared: false },
      { id: 'w7', x: 24, y: 16, cleared: false },
      { id: 'w8', x: 15, y: 16, cleared: false },
      { id: 'ws1', x: 9, y: 12, cleared: false, shrine: true },
      { id: 'ws2', x: 9, y: 10, cleared: false, shrine: true }
    ];
  }

  function initialDust() {
    return [
      { id: 'd1', x: 23, y: 9, cleaned: false },
      { id: 'd2', x: 26, y: 10, cleaned: false },
      { id: 'd3', x: 25, y: 12, cleaned: false }
    ];
  }

  function initialResourceNodes() {
    return [
      // Fallen cedar logs (wood)
      { id: 'r1', x: 34, y: 14, kind: 'wood', chopped: false },
      { id: 'r2', x: 37, y: 16, kind: 'wood', chopped: false },
      { id: 'r3', x: 35, y: 18, kind: 'wood', chopped: false },
      { id: 'r4', x: 13, y: 18, kind: 'wood', chopped: false },
      { id: 'r5', x: 39, y: 13, kind: 'wood', chopped: false },
      { id: 'r6', x: 42, y: 12, kind: 'wood', chopped: false },
      // River/mountain stones (stone)
      { id: 's1', x: 34, y: 20, kind: 'stone', chopped: false },
      { id: 's2', x: 12, y: 20, kind: 'stone', chopped: false },
      { id: 's3', x: 38, y: 21, kind: 'stone', chopped: false },
      { id: 's4', x: 46, y: 15, kind: 'stone', chopped: false },
      // Harvestable green bamboo (bamboo)
      { id: 'b1', x: 42, y: 11, kind: 'bamboo', chopped: false },
      { id: 'b2', x: 44, y: 13, kind: 'bamboo', chopped: false },
      { id: 'b3', x: 46, y: 10, kind: 'bamboo', chopped: false }
    ];
  }

  function spawnMonthlyForage(month) {
    const s = month.season;
    const pool =
      month.num === 3 || month.num === 4
        ? ['bamboo_shoot', 'bamboo_shoot', 'tea_leaf', 'tea_leaf']
        : s === 'spring'
        ? ['tea_leaf', 'bamboo_shoot', 'tea_leaf', 'tea_leaf']
        : s === 'summer'
        ? ['tea_leaf', 'tea_leaf', 'tea_leaf', 'bamboo_shoot']
        : s === 'autumn'
        ? ['mushroom', 'persimmon', 'chestnut', 'mushroom']
        : ['tea_leaf', 'mushroom', 'chestnut', 'tea_leaf'];

    const spots = [
      { x: 43, y: 9 },
      { x: 46, y: 16 },
      { x: 39, y: 17 },
      { x: 6, y: 16 },
      { x: 12, y: 7 },
      { x: 36, y: 11 }
    ];
    return spots.map((pt, i) => ({
      id: `f_${month.num}_${i}`,
      x: pt.x,
      y: pt.y,
      itemId: pool[i % pool.length],
      picked: false
    }));
  }

  function spawnMonthlyBugs(month) {
    if (month.season === 'winter') return [];
    const list = [];
    if (month.season === 'spring') {
      list.push(
        { id: 'bug1', x: 17 * CF.TILE, y: 22 * CF.TILE, itemId: 'bug_butterfly', flying: true, seed: 1.2, caught: false },
        { id: 'bug2', x: 31 * CF.TILE, y: 15 * CF.TILE, itemId: 'bug_butterfly', flying: true, seed: 3.1, caught: false },
        { id: 'bug3', x: 37 * CF.TILE, y: 13 * CF.TILE, itemId: 'bug_butterfly', flying: true, seed: 4.5, caught: false }
      );
    } else if (month.season === 'summer') {
      list.push(
        { id: 'bug1', x: 38 * CF.TILE + 6, y: 11 * CF.TILE + 4, itemId: 'bug_cicada', flying: false, seed: 0.7, caught: false },
        { id: 'bug2', x: 43 * CF.TILE + 6, y: 16 * CF.TILE + 4, itemId: 'bug_kabuto', flying: false, seed: 2.1, caught: false },
        { id: 'bug3', x: 46 * CF.TILE + 6, y: 12 * CF.TILE + 4, itemId: 'bug_kabuto', flying: false, seed: 3.8, caught: false },
        { id: 'bug4', x: 17 * CF.TILE, y: 22 * CF.TILE, itemId: 'bug_butterfly', flying: true, seed: 5.0, caught: false }
      );
    } else if (month.season === 'autumn') {
      list.push(
        { id: 'bug1', x: 20 * CF.TILE, y: 23 * CF.TILE, itemId: 'bug_dragonfly', flying: true, seed: 1.5, caught: false },
        { id: 'bug2', x: 33 * CF.TILE, y: 22 * CF.TILE, itemId: 'bug_dragonfly', flying: true, seed: 2.8, caught: false },
        { id: 'bug3', x: 42 * CF.TILE, y: 34 * CF.TILE, itemId: 'bug_dragonfly', flying: true, seed: 4.2, caught: false }
      );
    }
    return list;
  }

  function spawnWildlife(month) {
    return [
      { id: 'wl_kingfisher', photoId: 'photo_kingfisher', name: '清溪翠鳥', x: 16 * CF.TILE + 8, y: 24.4 * CF.TILE, visible: true },
      { id: 'wl_tanuki', photoId: 'photo_tanuki', name: '山林狸貓', x: 45 * CF.TILE + 8, y: 9.5 * CF.TILE, visible: true },
      { id: 'wl_owl', photoId: 'photo_owl', name: '神社夜梟', x: 5 * CF.TILE + 8, y: 5.5 * CF.TILE, visible: true }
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

    const startMonthIndex = 3; // April (卯月 櫻花季) — iconic JRLA fresh start!
    const startMonth = CF.MONTHS[startMonthIndex];

    return {
      version: 2,
      year: 1,
      monthIndex: startMonthIndex,
      weather: 'clear',
      timeMinutes: 420, // 07:00
      coins: 150,
      stamina: 100,
      maxStamina: 100,
      water: 6,
      maxWater: 6,
      selectedQuickIndex: 0,
      player: {
        x: 24 * CF.TILE + 8,
        y: 15 * CF.TILE + 8,
        dir: 'down',
        moving: false,
        sitting: false,
        actionTimer: 0
      },
      dog: {
        x: 16 * CF.TILE + 8,
        y: 15 * CF.TILE + 5,
        facing: 1,
        adopted: false,
        affection: 0,
        pettedToday: false
      },
      cat: {
        x: 24 * CF.TILE + 8,
        y: 34 * CF.TILE + 8,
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
      wildlife: spawnWildlife(startMonth),
      pondKoi: [],
      restorations: {
        clean_yard: false,
        clean_house: false,
        repair_shoji: false,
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
        lanterns: false
      },
      eventsCompleted: {},
      villageRewardsClaimed: {},
      omikujiDoneThisMonth: false,
      discovered: {
        wood: true,
        stone: true,
        onigiri: true
      },
      stats: {
        weedsCleared: 0,
        cropsHarvested: 0,
        fishCaught: 0,
        bugsCaught: 0,
        photosTaken: 0,
        dishesCooked: 0,
        shrineVisits: 0
      },
      // Runtime transient fields
      roofAlpha: 1,
      bellSwing: 0,
      activeTarget: null,
      fishing: { active: false }
    };
  }

  const State = {
    data: null,

    hasSave() {
      try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
    },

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
        if (!parsed || parsed.version !== 2) return this.newGame();
        const fresh = createNewState();
        this.data = Object.assign(fresh, parsed);
        this.data.roofAlpha = 1;
        this.data.bellSwing = 0;
        this.data.activeTarget = null;
        this.data.fishing = { active: false };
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
        delete copy.fishing;
        localStorage.setItem(SAVE_KEY, JSON.stringify(copy));
      } catch (e) {}
    },

    clearSave() {
      try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    },

    addItem(itemId, qty = 1) {
      const inv = this.data.inventory;
      inv[itemId] = (inv[itemId] || 0) + qty;
      if (inv[itemId] <= 0) delete inv[itemId];
      if (qty > 0) this.data.discovered[itemId] = true;
    },

    getCount(itemId) {
      return this.data.inventory[itemId] || 0;
    },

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
        if (meta && CF.UI) CF.UI.toast(`✨ 完成里程碑：${meta.name}！`);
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
        if (m && CF.UI) CF.UI.toast(`🎋 達成年中行事：${m.eventName}！`);
        CF.Audio.play('restore');
        this.save();
        return true;
      }
      return false;
    },

    advanceMonth() {
      const s = this.data;
      s.monthIndex = (s.monthIndex + 1) % CF.MONTHS.length;
      if (s.monthIndex === 0) s.year += 1;

      const month = CF.MONTHS[s.monthIndex];
      s.weather = pickWeather(month);
      s.timeMinutes = 400; // 06:40 fresh morning
      s.stamina = s.maxStamina;
      s.dog.pettedToday = false;
      s.cat.pettedToday = false;
      s.omikujiDoneThisMonth = false;

      // Grow watered crops overnight, and auto-water all tilled crops if today is rainy!
      const raining = s.weather === 'rain';
      Object.values(s.plots).forEach((p) => {
        if (p.cropId && p.watered) {
          const crop = CF.CROPS[p.cropId];
          if (p.growth < crop.days) p.growth += 1;
        }
        p.watered = raining && p.tilled;
      });

      // Respawn logs, stones, bamboo, seasonal forage & bugs
      s.logs.forEach((l) => {
        if (l.chopped && Math.random() < 0.78) l.chopped = false;
      });
      s.forage = spawnMonthlyForage(month);
      s.bugs = spawnMonthlyBugs(month);
      s.wildlife = spawnWildlife(month);

      // If Cat befriended, move her cozily onto the Kominka Engawa veranda!
      if (s.cat.befriended) {
        s.cat.x = 27 * CF.TILE + 8;
        s.cat.y = 14 * CF.TILE + 6;
      }

      // Check May Koinobori auto-event if already crafted!
      if (month.num === 5 && s.crafted.koinobori) {
        this.completeEvent('m05_koinobori');
      }

      // Wake up by the Futon inside the Kominka
      s.player.x = 27 * CF.TILE + 8;
      s.player.y = 9 * CF.TILE + 8;
      s.player.dir = 'down';
      s.player.sitting = false;

      this.save();
      return month;
    },

    getNextObjective() {
      const s = this.data;
      const r = s.restorations;
      if (!r.clean_yard) return `清理庭院雜草（還差 ${Math.max(0, 5 - s.stats.weedsCleared)} 處）`;
      if (!r.clean_house) return '走進古民家清掃榻榻米灰塵';
      if (!r.light_hearth) return '在土間竈門投入 2 杉木柴火生火';
      if (!r.repair_shoji) return '用 2 柴火＋1 和紙修補古民家障子門';
      if (!r.repair_bridge) return '收集 3 份杉木柴火修復南側村莊木橋';
      if (!r.repair_well) return '用 2 杉木柴火修繕庭院古井';
      if (!r.adopt_shiba) return '到庭院紙箱餵食小柴犬「小豆」收養牠';
      if (!r.restore_pond) return '準備 3 柴火＋2 溪谷石塊整修錦鯉池';
      if (!r.restore_shrine) return '走上西北山階參拜山丘稻荷神社';
      if (!r.befriend_cat) return '過橋去村莊餵食三花貓「小花」';

      const m = CF.MONTHS[s.monthIndex];
      if (!s.eventsCompleted[m.eventId]) return `本月行事：${m.eventName}`;
      return '收集 12 個月年中行事與田園寫真圖鑑！';
    }
  };

  CF.State = State;
})(window.ChillFarmer);
