window.ChillFarmer = window.ChillFarmer || {};

(function (CF) {
  const TILE = CF.TILE;
  const ZOOM = 3;

  const Game = {
    canvas: null,
    ctx: null,
    running: false,
    started: false,
    lastTime: 0,
    timeSec: 0,
    stepSoundCooldown: 0,
    camX: 0,
    camY: 0,
    keys: {},
    touchDirs: { up: false, down: false, left: false, right: false },
    moveTarget: null,
    particles: [],
    fireworks: [],
    floatingTexts: [],
    shakeTimer: 0,
    cameraFlash: 0,
    fadeAlpha: 0,
    fadeDir: 0,
    fadeCallback: null,

    init() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.resize();
      window.addEventListener('resize', () => this.resize());
      this.bindInput();
      CF.UI.init();

      if (CF.State.hasSave()) {
        CF.State.load();
      } else {
        CF.State.data = CF.State.newGame();
        CF.State.clearSave();
      }
      this.seedAmbientParticles();
      this.snapCamera();

      this.running = true;
      this.lastTime = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    },

    startNewGame() {
      CF.State.newGame();
      this.started = true;
      this.moveTarget = null;
      this.particles = [];
      this.fireworks = [];
      this.floatingTexts = [];
      this.seedAmbientParticles();
      this.snapCamera();
      CF.UI.showGameHUD();
      CF.UI.toast('🌸 四月卯月，歡迎入住古民家！先除草、打掃、修好村橋吧。');
    },

    continueGame() {
      CF.State.load();
      this.started = true;
      this.moveTarget = null;
      this.particles = [];
      this.fireworks = [];
      this.floatingTexts = [];
      this.seedAmbientParticles();
      this.snapCamera();
      CF.UI.showGameHUD();
      CF.UI.toast('🌿 歡迎回到山居歲月！');
    },

    resize() {
      const dpr = Math.max(1, Math.round(window.devicePixelRatio || 1));
      this.viewW = window.innerWidth;
      this.viewH = window.innerHeight;
      this.dpr = dpr;
      this.canvas.width = Math.floor(this.viewW * dpr);
      this.canvas.height = Math.floor(this.viewH * dpr);
    },

    bindInput() {
      window.addEventListener('keydown', (e) => {
        if (!this.started) return;
        CF.Audio.unlock();

        if (e.code === 'Escape') {
          if (CF.UI.modalOpen) CF.UI.closeModal();
          else if (CF.State.data.fishing && CF.State.data.fishing.active) this.cancelFishing();
          return;
        }
        if (CF.UI.modalOpen) return;

        if (e.code === 'KeyJ') { CF.UI.openJournal('calendar'); return; }
        if (e.code === 'KeyB') { CF.UI.openBag(); return; }
        if (e.code === 'KeyM') { CF.UI.openMap(); return; }

        if (e.key >= '1' && e.key <= '7') {
          const idx = parseInt(e.key, 10) - 1;
          const slots = CF.UI.getQuickbarItems();
          if (idx < slots.length) {
            CF.State.data.selectedQuickIndex = idx;
            CF.Audio.play('ui');
            CF.UI.renderQuickbar();
          }
          return;
        }

        if ((e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) {
          e.preventDefault();
          if (CF.State.data.fishing && CF.State.data.fishing.active) this.reelFishing();
          else this.triggerPrimaryAction();
          return;
        }

        this.keys[e.code] = true;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
          this.moveTarget = null;
          CF.State.data.player.sitting = false;
        }
      });

      window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });

      this.canvas.addEventListener('pointerdown', (e) => {
        if (!this.started || CF.UI.modalOpen) return;
        CF.Audio.unlock();
        if (CF.State.data.fishing && CF.State.data.fishing.active) { this.reelFishing(); return; }
        const rect = this.canvas.getBoundingClientRect();
        const wx = this.camX + (e.clientX - rect.left) / ZOOM;
        const wy = this.camY + (e.clientY - rect.top) / ZOOM;
        const p = CF.State.data.player;
        p.sitting = false;
        if (Math.hypot(wx - p.x, wy - p.y) < 26) {
          this.triggerPrimaryAction();
        } else {
          this.moveTarget = { x: wx, y: wy, autoInteract: true };
          this.spawnBurst(wx, wy, '#fff5cc', 5);
        }
      });
    },

    snapCamera() {
      const p = CF.State.data.player;
      const vw = this.viewW / ZOOM;
      const vh = this.viewH / ZOOM;
      this.camX = Math.max(0, Math.min(Math.max(0, CF.MAP_W * TILE - vw), p.x - vw / 2));
      this.camY = Math.max(0, Math.min(Math.max(0, CF.MAP_H * TILE - vh), p.y - vh / 2));
    },

    loop(now) {
      if (!this.running) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.timeSec += dt;
      this.update(dt);
      this.render();
      requestAnimationFrame((t) => this.loop(t));
    },

    update(dt) {
      const s = CF.State.data;
      if (!s) return;

      if (this.fadeDir !== 0) {
        this.fadeAlpha += this.fadeDir * dt * 2.2;
        if (this.fadeDir > 0 && this.fadeAlpha >= 1) {
          this.fadeAlpha = 1;
          this.fadeDir = -1;
          if (this.fadeCallback) { const cb = this.fadeCallback; this.fadeCallback = null; cb(); }
        } else if (this.fadeDir < 0 && this.fadeAlpha <= 0) {
          this.fadeAlpha = 0;
          this.fadeDir = 0;
        }
      }

      if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.cameraFlash > 0) this.cameraFlash = Math.max(0, this.cameraFlash - dt * 2.8);
      if (s.bellSwing > 0) s.bellSwing = Math.max(0, s.bellSwing - dt);

      this.updateParticles(dt);
      this.updateFireworks(dt);
      this.updateFloatingTexts(dt);

      if (!this.started || CF.UI.modalOpen) return;

      // Gentle unhurried time flow
      s.timeMinutes = Math.min(1410, s.timeMinutes + dt * 0.65);

      // August Summer Fireworks automatically sparkle in the evening sky!
      const month = CF.MONTHS[s.monthIndex];
      if (month.num === 8 && s.timeMinutes >= 1060 && Math.random() < dt * 0.85) {
        this.launchFirework();
      }

      // Sitting on Engawa slowly restores stamina
      if (s.player.sitting && Math.random() < dt * 0.8 && s.stamina < s.maxStamina) {
        CF.State.recoverStamina(1);
      }

      if (s.fishing && s.fishing.active) {
        this.updateFishing(dt);
        CF.UI.refreshHUD();
        return;
      }

      this.updatePlayer(dt);
      this.updateDog(dt);
      this.updateCamera(dt);
      this.updateContextTarget();
      CF.UI.refreshHUD();
    },

    updatePlayer(dt) {
      const s = CF.State.data;
      const p = s.player;
      if (p.actionTimer > 0) p.actionTimer = Math.max(0, p.actionTimer - dt);

      let vx = 0, vy = 0;
      if (this.keys.KeyW || this.keys.ArrowUp || this.touchDirs.up) vy -= 1;
      if (this.keys.KeyS || this.keys.ArrowDown || this.touchDirs.down) vy += 1;
      if (this.keys.KeyA || this.keys.ArrowLeft || this.touchDirs.left) vx -= 1;
      if (this.keys.KeyD || this.keys.ArrowRight || this.touchDirs.right) vx += 1;

      if (vx === 0 && vy === 0 && this.moveTarget) {
        const dx = this.moveTarget.x - p.x;
        const dy = this.moveTarget.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d < 8) {
          const shouldAct = this.moveTarget.autoInteract;
          this.moveTarget = null;
          if (shouldAct) {
            this.updateContextTarget();
            if (s.activeTarget) this.triggerPrimaryAction();
          }
        } else {
          vx = dx / d;
          vy = dy / d;
        }
      }

      const len = Math.hypot(vx, vy);
      if (len > 0.01) {
        vx /= len; vy /= len;
        p.moving = true;
        p.sitting = false;
        if (Math.abs(vx) > Math.abs(vy)) p.dir = vx > 0 ? 'right' : 'left';
        else p.dir = vy > 0 ? 'down' : 'up';

        const speed = 78;
        const nx = p.x + vx * speed * dt;
        const ny = p.y + vy * speed * dt;

        let moved = false;
        if (!this.collidesPlayer(nx, p.y)) { p.x = nx; moved = true; }
        if (!this.collidesPlayer(p.x, ny)) { p.y = ny; moved = true; }
        if (!moved && this.moveTarget) this.moveTarget = null;

        this.stepSoundCooldown -= dt;
        if (moved && this.stepSoundCooldown <= 0) {
          CF.Audio.play('step');
          this.stepSoundCooldown = 0.27;
        }
      } else {
        p.moving = false;
      }
    },

    collidesPlayer(px, py) {
      const r = 4.5;
      const pts = [[px - r, py + 1], [px + r, py + 1], [px - r, py + 6], [px + r, py + 6]];
      for (let i = 0; i < pts.length; i++) {
        const tx = Math.floor(pts[i][0] / TILE);
        const ty = Math.floor(pts[i][1] / TILE);
        if (CF.World.isSolidTile(tx, ty, CF.State.data)) return true;
      }
      return false;
    },

    updateDog(dt) {
      const s = CF.State.data;
      const d = s.dog;
      if (!d.adopted) return;
      const p = s.player;
      const dx = p.x - 16 - d.x;
      const dy = p.y + 4 - d.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 28) {
        const spd = dist > 80 ? 72 : 48;
        const nx = d.x + (dx / dist) * spd * dt;
        const ny = d.y + (dy / dist) * spd * dt;
        if (!CF.World.isSolidTile(Math.floor(nx / TILE), Math.floor(ny / TILE), s)) {
          d.x = nx; d.y = ny;
        }
        d.facing = dx >= 0 ? 1 : -1;
      }
    },

    updateCamera(dt) {
      const p = CF.State.data.player;
      const vw = this.viewW / ZOOM;
      const vh = this.viewH / ZOOM;
      const tx = Math.max(0, Math.min(Math.max(0, CF.MAP_W * TILE - vw), p.x - vw / 2));
      const ty = Math.max(0, Math.min(Math.max(0, CF.MAP_H * TILE - vh), p.y - vh / 2));
      const lerp = 1 - Math.exp(-8 * dt);
      this.camX += (tx - this.camX) * lerp;
      this.camY += (ty - this.camY) * lerp;
    },

    updateContextTarget() {
      const s = CF.State.data;
      const p = s.player;
      const st = CF.World.stations;
      const month = CF.MONTHS[s.monthIndex];
      const candidates = [];
      const add = (dist, priority, label, action, tileX, tileY) => candidates.push({ dist, priority, label, action, tileX, tileY });

      // Dust inside Kominka
      s.dust.forEach((d) => {
        if (d.cleaned) return;
        const dist = Math.hypot((d.x + 0.5) * TILE - p.x, (d.y + 0.5) * TILE - p.y);
        if (dist < 24) add(dist, 10, '🧹 清掃榻榻米灰塵', () => this.cleanDust(d), d.x, d.y);
      });

      // Weeds
      s.weeds.forEach((w) => {
        if (w.cleared) return;
        const dist = Math.hypot((w.x + 0.5) * TILE - p.x, (w.y + 0.5) * TILE - p.y);
        if (dist < 24) add(dist, 9, '🌿 拔除雜草', () => this.clearWeed(w), w.x, w.y);
      });

      // Resource Nodes (Wood / Stone / Bamboo)
      s.logs.forEach((l) => {
        if (l.chopped) return;
        const dist = Math.hypot((l.x + 0.5) * TILE - p.x, (l.y + 0.5) * TILE - p.y);
        if (dist < 26) {
          const lbl = l.kind === 'stone' ? '⛏️ 敲採溪谷石塊' : l.kind === 'bamboo' ? '🎋 砍伐青竹' : '🪓 劈取杉木柴火';
          add(dist, 9, lbl, () => this.harvestNode(l), l.x, l.y);
        }
      });

      // Forageables
      s.forage.forEach((f) => {
        if (f.picked) return;
        const dist = Math.hypot((f.x + 0.5) * TILE - p.x, (f.y + 0.5) * TILE - p.y);
        if (dist < 24) {
          const it = CF.ITEMS[f.itemId];
          add(dist, 10, `${it.icon} 採集 ${it.name}`, () => this.pickForage(f), f.x, f.y);
        }
      });

      // Catchable Bugs (requires Bug Net!)
      s.bugs.forEach((b) => {
        if (b.caught) return;
        const dist = Math.hypot(b.x - p.x, b.y - p.y);
        if (dist < 28) {
          const it = CF.ITEMS[b.itemId];
          const lbl = s.upgrades.bug_net ? `🕸️ 揮網捕捉 ${it.name}` : `🦋 發現 ${it.name}（需在駄菓子屋買捕蟲網）`;
          add(dist, 11, lbl, () => this.catchBug(b));
        }
      });

      // Photographable Wildlife (requires Vintage Camera!)
      s.wildlife.forEach((w) => {
        if (!w.visible) return;
        const dist = Math.hypot(w.x - p.x, w.y - p.y);
        if (dist < 38) {
          const lbl = s.crafted.camera ? `📷 拍攝 ${w.name}寫真` : `🐦 發現 ${w.name}（在作業台做相機即可拍照）`;
          add(dist, 10, lbl, () => this.snapWildlife(w));
        }
      });

      // June Hydrangea photography!
      const hydDist = Math.hypot((st.hydrangea.x + 0.5) * TILE - p.x, (st.hydrangea.y + 0.5) * TILE - p.y);
      if (hydDist < 28 && (month.num === 6 || month.num === 7)) {
        add(hydDist, 10, '💐 欣賞／拍攝梅雨繡球花', () => this.interactHydrangea(), st.hydrangea.x, st.hydrangea.y);
      }

      // Shiba Inu Dog
      const dogDist = Math.hypot(s.dog.x - p.x, s.dog.y - p.y);
      if (dogDist < 26) {
        add(dogDist, 12, s.dog.adopted ? '🐕 撫摸柴犬「小豆」' : '📦 餵食紙箱裡的小柴犬並收養', () => this.interactDog());
      }

      // Calico Cat
      const catDist = Math.hypot(s.cat.x - p.x, s.cat.y - p.y);
      if (catDist < 26) {
        add(catDist, 12, s.cat.befriended ? '🐈 撫摸三花貓「小花」' : '🐈 餵食三花貓「小花」', () => this.interactCat());
      }

      // Kominka Interior Stations
      const kamadoDist = Math.hypot((st.kamado.x + 0.5) * TILE - p.x, (st.kamado.y + 0.5) * TILE - p.y);
      const iroriDist = Math.hypot((st.irori.x + 0.5) * TILE - p.x, (st.irori.y + 0.5) * TILE - p.y);
      if (kamadoDist < 28 || iroriDist < 28) {
        const lbl = s.restorations.light_hearth ? '🔥 使用竈門與圍爐裏料理' : '🔥 投入 2 杉木柴火點燃灶台';
        add(Math.min(kamadoDist, iroriDist), 12, lbl, () => this.interactHearth(), kamadoDist < iroriDist ? st.kamado.x : st.irori.x, kamadoDist < iroriDist ? st.kamado.y : st.irori.y);
      }

      const wbDist = Math.hypot((st.workbench.x + 0.5) * TILE - p.x, (st.workbench.y + 0.5) * TILE - p.y);
      if (wbDist < 26) {
        add(wbDist, 12, '🔨 使用木工作業台（DIY製作）', () => CF.UI.openWorkbench(), st.workbench.x, st.workbench.y);
      }

      if (!s.restorations.repair_shoji) {
        const shojiDist = Math.hypot((st.shojiSpot.x + 0.5) * TILE - p.x, (st.shojiSpot.y + 0.5) * TILE - p.y);
        if (shojiDist < 24) {
          add(shojiDist, 11, '📜 用 2 柴火＋1 和紙修補障子與屋頂', () => this.repairShoji(), st.shojiSpot.x, st.shojiSpot.y);
        }
      }

      const futonDist = Math.hypot((st.futon.x + 0.5) * TILE - p.x, (st.futon.y + 0.5) * TILE - p.y);
      if (futonDist < 26) {
        add(futonDist, 12, '🛌 鋪床就寢（迎接下個月）', () => CF.UI.openSleepConfirm(), st.futon.x, st.futon.y);
      }

      const engawaDist = Math.hypot((st.engawaSeat.x + 0.5) * TILE - p.x, (st.engawaSeat.y + 0.5) * TILE - p.y);
      if (engawaDist < 22) {
        add(engawaDist, 8, `🍵 坐在古民家緣廊欣賞${month.title}`, () => this.sitScenic('engawa'), st.engawaSeat.x, st.engawaSeat.y);
      }

      // Well
      const wellDist = Math.hypot((st.well.x + 0.5) * TILE - p.x, (st.well.y + 0.5) * TILE - p.y);
      if (wellDist < 28) {
        const lbl = s.restorations.repair_well ? '🪣 汲取清涼井水（補滿水壺）' : '🔧 用 2 杉木柴火修繕古井';
        add(wellDist, 11, lbl, () => this.interactWell(), st.well.x, st.well.y);
      }

      // Koi Pond
      if (Math.abs(p.x - st.pond.x * TILE) < 58 && Math.abs(p.y - st.pond.y * TILE) < 44) {
        if (!s.restorations.restore_pond) {
          add(20, 10, '🔧 用 3 柴火＋2 溪谷石塊整修錦鯉池', () => this.interactPond());
        } else if (CF.State.getCount('koi_red') > 0 || CF.State.getCount('koi_gold') > 0) {
          add(16, 12, '🎏 將錦鯉放流進庭院池塘', () => this.releaseKoi());
        } else if (CF.State.getCount('koi_food') > 0) {
          add(18, 11, '🫧 撒錦鯉飼料餵魚長大', () => this.feedKoi());
        } else {
          add(24, 5, '🎏 駐足欣賞庭院錦鯉池', () => this.admirePond());
        }
      }

      // Broken Village Bridge Repair
      if (!s.restorations.repair_bridge) {
        const brDist = Math.hypot(st.bridgeRepair.x * TILE - p.x, st.bridgeRepair.y * TILE - p.y);
        if (brDist < 30) {
          add(brDist, 13, '🌉 用 3 杉木柴火修復村莊木橋', () => this.repairBridge());
        }
      }

      // Shrine & Bell Tower
      const shrineDist = Math.hypot((st.shrine.x + 0.5) * TILE - p.x, (st.shrine.y + 1.2) * TILE - p.y);
      if (shrineDist < 34) {
        const lbl = s.omikujiDoneThisMonth ? '⛩️ 搖鈴參拜稻荷神社' : '⛩️ 搖鈴參拜並抽御神籤（5 文）';
        add(shrineDist, 12, lbl, () => this.interactShrine(), st.shrine.x, st.shrine.y);
      }

      const bellDist = Math.hypot((st.bellTower.x + 0.5) * TILE - p.x, (st.bellTower.y + 1.1) * TILE - p.y);
      if (bellDist < 32) {
        add(bellDist, 12, '🔔 敲響山丘除夕梵鐘', () => this.ringTempleBell(), st.bellTower.x, st.bellTower.y);
      }

      // South Village NPCs & Benches
      const shopDist = Math.hypot((st.dagashiya.x + 0.5) * TILE - p.x, (st.dagashiya.y + 0.5) * TILE - p.y);
      if (shopDist < 32) {
        add(shopDist, 12, '🏮 與駄菓子屋婆婆交易（買賣）', () => CF.UI.openShop('buy'), st.dagashiya.x, st.dagashiya.y);
      }

      const headDist = Math.hypot((st.villageHead.x + 0.5) * TILE - p.x, (st.villageHead.y + 0.5) * TILE - p.y);
      if (headDist < 32) {
        add(headDist, 12, '🏛️ 拜訪村長（領取振興謝禮）', () => CF.UI.openVillageHead(), st.villageHead.x, st.villageHead.y);
      }

      const benchDist = Math.hypot((st.bench.x + 0.5) * TILE - p.x, (st.bench.y + 0.5) * TILE - p.y);
      if (benchDist < 24) {
        add(benchDist, 9, `🌸 坐上河畔長椅欣賞${month.title}`, () => this.sitScenic('bench'), st.bench.x, st.bench.y);
      }

      const festDist = Math.hypot((st.festivalBench.x + 0.5) * TILE - p.x, (st.festivalBench.y + 0.5) * TILE - p.y);
      if (festDist < 28) {
        const lbl = month.num === 8 ? '🎆 坐上展望台施放夏祭煙火大會！' : '🌅 坐上南岸展望台眺望山村';
        add(festDist, 11, lbl, () => this.sitScenic('festival'), st.festivalBench.x, st.festivalBench.y);
      }

      // Fishing Pier
      const pierDist = Math.hypot(st.pier.x * TILE - p.x, st.pier.y * TILE - p.y);
      if (pierDist < 26) {
        add(pierDist, 12, '🎣 在清溪木棧道拋竿釣魚', () => this.startFishing());
      }

      // Farm Plot
      const offX = p.dir === 'left' ? -10 : p.dir === 'right' ? 10 : 0;
      const offY = p.dir === 'up' ? -10 : p.dir === 'down' ? 10 : 0;
      const ftx = Math.floor((p.x + offX) / TILE);
      const fty = Math.floor((p.y + offY) / TILE);
      const plot = s.plots[`${ftx},${fty}`] || s.plots[`${Math.floor(p.x / TILE)},${Math.floor(p.y / TILE)}`];
      if (plot && !s.weeds.some((w) => !w.cleared && w.x === plot.x && w.y === plot.y)) {
        const lbl = this.getFarmActionLabel(plot);
        if (lbl) add(14, 8, lbl, () => this.interactFarmPlot(plot), plot.x, plot.y);
      }

      // Quick eat dish if selected
      const slot = CF.UI.getSelectedSlot();
      if (slot && slot.type === 'item' && CF.ITEMS[slot.id].category === 'dish') {
        add(30, 1, `😋 食用 ${CF.ITEMS[slot.id].name}`, () => CF.UI.eatItem(slot.id));
      }

      if (!candidates.length) {
        s.activeTarget = null;
        CF.UI.setActionPrompt(null);
        return;
      }
      candidates.sort((a, b) => (b.priority - a.priority) || (a.dist - b.dist));
      s.activeTarget = candidates[0];
      CF.UI.setActionPrompt(candidates[0].label);
    },

    getFarmActionLabel(plot) {
      if (plot.cropId) {
        const crop = CF.CROPS[plot.cropId];
        if (plot.growth >= crop.days) return `🧺 收成 ${crop.name}`;
        if (!plot.watered) return `💧 澆水灌溉 ${crop.name}`;
        return null;
      }
      if (!plot.tilled) return '⛏️ 翻土開墾農地';
      const slot = CF.UI.getSelectedSlot();
      if (slot && slot.type === 'item' && CF.ITEMS[slot.id].category === 'seed') {
        return `🌱 播種 ${CF.ITEMS[slot.id].name}`;
      }
      const anySeed = this.findBestSeed();
      if (anySeed) return `🌱 播種 ${CF.ITEMS[anySeed].name}`;
      return '🌱 （需向駄菓子屋婆婆購買種子）';
    },

    findBestSeed() {
      const s = CF.State.data;
      const curSeason = CF.MONTHS[s.monthIndex].season;
      const owned = Object.keys(s.inventory).filter((id) => s.inventory[id] > 0 && CF.ITEMS[id] && CF.ITEMS[id].category === 'seed');
      return owned.find((id) => CF.ITEMS[id].seasons.includes(curSeason)) || owned[0] || null;
    },

    triggerPrimaryAction() {
      const t = CF.State.data.activeTarget;
      if (t && t.action) {
        CF.State.data.player.actionTimer = 0.22;
        t.action();
        CF.UI.refreshHUD();
        CF.UI.renderQuickbar();
      }
    },

    // --- Actions ---

    clearWeed(w) {
      if (!CF.State.spendStamina(3)) return this.warnTired();
      w.cleared = true;
      CF.State.addItem('weeds', 1);
      CF.State.data.stats.weedsCleared += 1;
      CF.Audio.play('weed');
      this.spawnBurst(w.x * TILE + 8, w.y * TILE + 8, '#66a850', 8);
      this.spawnFloatingText('+1 雜草', w.x * TILE + 8, w.y * TILE, '#d8f5c4');
      if (CF.State.data.stats.weedsCleared >= 5) CF.State.completeRestoration('clean_yard');
      CF.State.save();
    },

    cleanDust(d) {
      if (!CF.State.spendStamina(4)) return this.warnTired();
      d.cleaned = true;
      CF.Audio.play('weed');
      this.spawnBurst(d.x * TILE + 8, d.y * TILE + 8, '#e3dccb', 10);
      this.spawnFloatingText('亮晶晶！', d.x * TILE + 8, d.y * TILE, '#fff5b8');
      if (CF.State.data.dust.every((x) => x.cleaned)) CF.State.completeRestoration('clean_house');
      CF.State.save();
    },

    harvestNode(l) {
      if (!CF.State.spendStamina(6)) return this.warnTired();
      l.chopped = true;
      const itemId = l.kind === 'stone' ? 'stone' : l.kind === 'bamboo' ? 'bamboo' : 'wood';
      CF.State.addItem(itemId, 2);
      CF.Audio.play('chop');
      this.shakeTimer = 0.14;
      const col = itemId === 'stone' ? '#b0aca3' : itemId === 'bamboo' ? '#70b858' : '#b37646';
      this.spawnBurst(l.x * TILE + 8, l.y * TILE + 8, col, 10);
      this.spawnFloatingText(`+2 ${CF.ITEMS[itemId].name}`, l.x * TILE + 8, l.y * TILE, '#ffe7b3');
      CF.State.save();
    },

    pickForage(f) {
      f.picked = true;
      const it = CF.ITEMS[f.itemId];
      CF.State.addItem(f.itemId, 1);
      CF.Audio.play('harvest');
      this.spawnBurst(f.x * TILE + 8, f.y * TILE + 8, '#a8e68c', 8);
      this.spawnFloatingText(`+1 ${it.name}`, f.x * TILE + 8, f.y * TILE, '#d6ffbf');
      if (f.itemId === 'bamboo_shoot' && CF.MONTHS[CF.State.data.monthIndex].num === 3) {
        CF.State.completeEvent('m03_bamboo');
      }
      CF.State.save();
    },

    catchBug(b) {
      const s = CF.State.data;
      if (!s.upgrades.bug_net) {
        CF.UI.toast('🕸️ 需要「竹柄捕蟲網」才能捕蟲！過橋去駄菓子屋購買吧。');
        return;
      }
      if (!CF.State.spendStamina(3)) return this.warnTired();
      b.caught = true;
      const it = CF.ITEMS[b.itemId];
      CF.State.addItem(b.itemId, 1);
      s.stats.bugsCaught += 1;
      CF.Audio.play('net');
      this.spawnBurst(b.x, b.y, '#ffe680', 12);
      this.spawnFloatingText(`捕獲 ${it.name}！`, b.x, b.y - 8, '#fff29e');
      CF.UI.toast(`🕸️ 抓到了「${it.name}」並收錄進圖鑑！`);
      if (CF.MONTHS[s.monthIndex].num === 7) CF.State.completeEvent('m07_tanabata');
      CF.State.save();
    },

    snapWildlife(w) {
      const s = CF.State.data;
      if (!s.crafted.camera) {
        CF.UI.toast('📷 需要「復古底片相機」才能拍攝野鳥與狸貓！去屋內作業台製作吧。');
        return;
      }
      w.visible = false;
      const it = CF.ITEMS[w.photoId];
      CF.State.addItem(w.photoId, 1);
      s.stats.photosTaken += 1;
      this.cameraFlash = 1.0;
      CF.Audio.play('shutter');
      this.spawnFloatingText(`📷 拍下 ${it.name}！`, w.x, w.y - 10, '#ffffff');
      CF.UI.toast(`📷 喀嚓！拍下了珍貴的「${it.name}」！`);
      if (CF.MONTHS[s.monthIndex].num === 11) CF.State.completeEvent('m11_momiji');
      CF.State.save();
    },

    interactHydrangea() {
      const s = CF.State.data;
      if (s.crafted.camera) {
        this.cameraFlash = 1.0;
        CF.Audio.play('shutter');
        CF.State.addItem('photo_hydrangea', 1);
        CF.UI.toast('📷 拍下了雨中盛開的「梅雨繡球寫真」！');
      } else {
        CF.Audio.play('harvest');
        CF.UI.toast('💐 藍紫色的繡球花在雨季開得真美！');
      }
      if (CF.MONTHS[s.monthIndex].num === 6) CF.State.completeEvent('m06_hydrangea');
      CF.State.save();
    },

    interactFarmPlot(plot) {
      const s = CF.State.data;
      const month = CF.MONTHS[s.monthIndex];
      if (plot.cropId) {
        const crop = CF.CROPS[plot.cropId];
        if (plot.growth >= crop.days) {
          CF.State.addItem(crop.itemId, 1);
          s.stats.cropsHarvested += 1;
          plot.cropId = null;
          plot.growth = 0;
          CF.Audio.play('harvest');
          this.shakeTimer = 0.1;
          this.spawnBurst(plot.x * TILE + 8, plot.y * TILE + 8, crop.color, 12);
          this.spawnFloatingText(`收成 ${crop.name}！`, plot.x * TILE + 8, plot.y * TILE, '#fff099');
          if (month.num === 10) CF.State.completeEvent('m10_harvest');
          CF.State.save();
          return;
        }
        if (!plot.watered) {
          if (s.water <= 0) { CF.UI.toast('💧 水壺空了！去庭院古井汲水吧。'); return; }
          if (!CF.State.spendStamina(2)) return this.warnTired();
          s.water -= 1;
          plot.watered = true;
          CF.Audio.play('water');
          this.spawnBurst(plot.x * TILE + 8, plot.y * TILE + 8, '#6ec8eb', 8);
          this.spawnFloatingText('澆水完成', plot.x * TILE + 8, plot.y * TILE, '#a6e4ff');
          CF.State.save();
        }
        return;
      }

      if (!plot.tilled) {
        if (!CF.State.spendStamina(4)) return this.warnTired();
        plot.tilled = true;
        if (s.weather === 'rain') plot.watered = true;
        CF.Audio.play('dig');
        this.spawnBurst(plot.x * TILE + 8, plot.y * TILE + 8, '#8a5d36', 8);
        CF.State.save();
        return;
      }

      const slot = CF.UI.getSelectedSlot();
      let seedId = (slot && slot.type === 'item' && CF.ITEMS[slot.id].category === 'seed') ? slot.id : this.findBestSeed();
      if (!seedId || CF.State.getCount(seedId) <= 0) {
        CF.UI.toast('🌱 背包裡沒有種子了，過橋去駄菓子屋購買吧！');
        return;
      }
      const seedItem = CF.ITEMS[seedId];
      if (!seedItem.seasons.includes(month.season)) {
        CF.UI.toast(`⚠️ ${seedItem.name} 不適合在${month.seasonName}季種植！`);
        return;
      }
      CF.State.addItem(seedId, -1);
      plot.cropId = seedItem.cropId;
      plot.growth = 0;
      CF.Audio.play('dig');
      this.spawnBurst(plot.x * TILE + 8, plot.y * TILE + 8, '#8fd16a', 8);
      this.spawnFloatingText(`播種 ${CF.CROPS[plot.cropId].name}`, plot.x * TILE + 8, plot.y * TILE, '#c8f5a6');
      CF.State.save();
    },

    repairShoji() {
      if (CF.State.getCount('wood') < 2 || CF.State.getCount('washi_paper') < 1) {
        CF.UI.toast('📜 修補障子與屋頂需要 2 杉木柴火＋1 手漉和紙！');
        return;
      }
      CF.State.addItem('wood', -2);
      CF.State.addItem('washi_paper', -1);
      CF.State.completeRestoration('repair_shoji');
      this.spawnBurst(24 * TILE + 8, 13 * TILE + 8, '#fff7e0', 18);
    },

    interactHearth() {
      if (!CF.State.data.restorations.light_hearth) {
        if (CF.State.getCount('wood') < 2) {
          CF.UI.toast('🪵 需要 2 份杉木柴火才能點燃竈門灶台！');
          return;
        }
        CF.State.addItem('wood', -2);
        CF.State.completeRestoration('light_hearth');
        this.spawnBurst(20 * TILE + 8, 9 * TILE + 8, '#ff9d3b', 16);
        return;
      }
      CF.UI.openCooking();
    },

    interactWell() {
      const s = CF.State.data;
      if (!s.restorations.repair_well) {
        if (CF.State.getCount('wood') < 2) { CF.UI.toast('🪵 修繕古井需要 2 份杉木柴火。'); return; }
        CF.State.addItem('wood', -2);
        CF.State.completeRestoration('repair_well');
        s.water = s.maxWater;
        this.spawnBurst(25 * TILE + 8, 18 * TILE + 8, '#7ad6f5', 14);
        return;
      }
      s.water = s.maxWater;
      CF.Audio.play('water');
      this.spawnBurst(25 * TILE + 8, 18 * TILE + 8, '#7ad6f5', 10);
      this.spawnFloatingText('水壺補滿！', 25 * TILE + 8, 17 * TILE, '#9ee8ff');
      CF.State.save();
    },

    interactPond() {
      if (CF.State.getCount('wood') < 3 || CF.State.getCount('stone') < 2) {
        CF.UI.toast('🪵 整修庭院錦鯉池需要 3 份杉木柴火＋2 份溪谷石塊！');
        return;
      }
      CF.State.addItem('wood', -3);
      CF.State.addItem('stone', -2);
      CF.State.data.pondKoi.push({ color: '#e84a35', size: 1 });
      CF.State.completeRestoration('restore_pond');
      this.spawnBurst(29.5 * TILE, 18.5 * TILE, '#7ad6f5', 22);
    },

    releaseKoi() {
      const isGold = CF.State.getCount('koi_gold') > 0;
      const id = isGold ? 'koi_gold' : 'koi_red';
      CF.State.addItem(id, -1);
      CF.State.data.pondKoi.push({ color: isGold ? '#f7c531' : '#e84a35', size: 1 });
      CF.Audio.play('water');
      CF.UI.toast(`🎏 放流了${CF.ITEMS[id].name}！池塘裡現在有 ${CF.State.data.pondKoi.length} 尾錦鯉。`);
      this.spawnBurst(29.5 * TILE, 18.5 * TILE, isGold ? '#ffe066' : '#ff7755', 14);
      CF.State.save();
    },

    feedKoi() {
      CF.State.addItem('koi_food', -1);
      CF.State.data.pondKoi.forEach((k) => { k.size = Math.min(3, (k.size || 1) + 1); });
      CF.Audio.play('water');
      this.spawnBurst(29.5 * TILE, 18.5 * TILE, '#b8f0ff', 14);
      this.spawnFloatingText('錦鯉長大了！✨', 29.5 * TILE, 17.5 * TILE, '#ffe794');
      CF.UI.toast('🫧 餵了錦鯉飼料，池裡的錦鯉長得更大更鮮豔了！');
      CF.State.save();
    },

    admirePond() {
      CF.State.recoverStamina(5);
      CF.Audio.play('water');
      this.spawnFloatingText('悠閒賞魚 +5體力', 29.5 * TILE, 17.5 * TILE, '#a8ecff');
    },

    repairBridge() {
      if (CF.State.getCount('wood') < 3) {
        CF.UI.toast('🪵 修復村莊木橋需要 3 份杉木柴火（院子與東邊竹林旁就有木頭喔！）。');
        return;
      }
      CF.State.addItem('wood', -3);
      CF.State.completeRestoration('repair_bridge');
      this.shakeTimer = 0.16;
      this.spawnBurst(26.5 * TILE, 26 * TILE, '#d49a62', 20);
      CF.UI.toast('🌉 木橋修好了！快過河拜訪駄菓子屋婆婆、村長與夏祭廣場吧！');
    },

    interactDog() {
      const s = CF.State.data;
      if (!s.dog.adopted) {
        const treats = ['grilled_ayu', 'onigiri', 'ayu', 'carp', 'iwana', 'rice'];
        const found = treats.find((id) => CF.State.getCount(id) > 0);
        if (!found) {
          CF.Audio.play('bark');
          CF.UI.toast('📦 紙箱裡的小柴犬好餓！拿飯糰或溪魚餵牠吧。');
          return;
        }
        CF.State.addItem(found, -1);
        s.dog.adopted = true;
        s.dog.affection = 1;
        CF.Audio.play('bark');
        CF.State.completeRestoration('adopt_shiba');
        CF.UI.toast(`❤️ 餵了 ${CF.ITEMS[found].name}，柴犬「小豆」開心地繫上紅領巾跟著你了！`);
        this.spawnBurst(s.dog.x, s.dog.y - 6, '#ff6b81', 14);
        return;
      }
      CF.Audio.play('bark');
      if (!s.dog.pettedToday) {
        s.dog.pettedToday = true;
        s.dog.affection += 1;
        CF.State.recoverStamina(10);
        this.spawnFloatingText('汪！❤️ +10體力', s.dog.x, s.dog.y - 12, '#ffb3c1');
      } else {
        this.spawnFloatingText('汪汪！❤️', s.dog.x, s.dog.y - 12, '#ffb3c1');
      }
      this.spawnBurst(s.dog.x, s.dog.y - 6, '#ff6b81', 8);
      CF.State.save();
    },

    interactCat() {
      const s = CF.State.data;
      if (!s.cat.befriended) {
        const treats = ['grilled_ayu', 'ayu', 'carp', 'iwana'];
        const found = treats.find((id) => CF.State.getCount(id) > 0);
        if (!found) {
          CF.Audio.play('meow');
          CF.UI.toast('🐈 三花貓「小花」喵喵叫著想吃溪魚！');
          return;
        }
        CF.State.addItem(found, -1);
        s.cat.befriended = true;
        s.cat.affection = 1;
        CF.Audio.play('meow');
        CF.State.completeRestoration('befriend_cat');
        CF.UI.toast('🐈 小花吃得心滿意足！明早起牠就會來古民家緣廊陪你曬太陽！');
        this.spawnBurst(s.cat.x, s.cat.y - 6, '#ffb3c1', 14);
        return;
      }
      CF.Audio.play('meow');
      if (!s.cat.pettedToday) {
        s.cat.pettedToday = true;
        CF.State.recoverStamina(8);
        this.spawnFloatingText('喵～❤️ +8體力', s.cat.x, s.cat.y - 12, '#ffd6e0');
      } else {
        this.spawnFloatingText('呼嚕呼嚕❤️', s.cat.x, s.cat.y - 12, '#ffd6e0');
      }
      CF.State.save();
    },

    interactShrine() {
      const s = CF.State.data;
      const month = CF.MONTHS[s.monthIndex];
      CF.Audio.play('bell');
      s.stats.shrineVisits += 1;
      this.spawnBurst(9 * TILE + 8, 4 * TILE + 4, '#ffe082', 14);
      CF.State.completeRestoration('restore_shrine');
      if (month.num === 1) CF.State.completeEvent('m01_hatsumode');

      if (!s.omikujiDoneThisMonth && s.coins >= 5) {
        s.coins -= 5;
        s.omikujiDoneThisMonth = true;
        const pick = CF.OMIKUJI[Math.floor(Math.random() * CF.OMIKUJI.length)];
        s.coins += pick.coins;
        CF.State.recoverStamina(pick.stamina);
        CF.State.save();
        CF.UI.openOmikujiResult(pick);
      } else {
        CF.State.recoverStamina(12);
        this.spawnFloatingText('搖鈴祈福 +12體力', 9 * TILE + 8, 4 * TILE, '#ffe794');
        CF.UI.toast('⛩️ 搖響清脆鈴聲，心境一片祥和。');
        CF.State.save();
      }
    },

    ringTempleBell() {
      const s = CF.State.data;
      s.bellSwing = 1.6;
      this.shakeTimer = 0.2;
      CF.Audio.play('gong');
      this.spawnBurst(13 * TILE + 8, 5 * TILE + 4, '#ffe699', 16);
      this.spawnFloatingText('嗡——除夕梵鐘響徹山谷', 13 * TILE + 8, 4 * TILE, '#fff3b8');
      if (CF.MONTHS[s.monthIndex].num === 12) CF.State.completeEvent('m12_joya');
      CF.UI.toast('🔔 渾厚的梵鐘聲在山谷間悠長迴盪。');
      CF.State.save();
    },

    sitScenic(spot) {
      const s = CF.State.data;
      const month = CF.MONTHS[s.monthIndex];
      s.player.sitting = true;
      s.player.dir = 'down';
      CF.State.recoverStamina(12);
      CF.Audio.play('harvest');

      if (spot === 'festival' && month.num === 8) {
        // Trigger joyful August Summer Fireworks Show!
        s.timeMinutes = Math.max(s.timeMinutes, 1140); // shift to starry festival night!
        for (let i = 0; i < 4; i++) setTimeout(() => this.launchFirework(), i * 380);
        CF.State.completeEvent('m08_festival');
        CF.UI.toast('🎆 八月夏祭夜空煙火大會燦爛綻放！');
      } else if (month.num === 4) {
        CF.State.completeEvent('m04_hanami');
        this.spawnFloatingText('🌸 櫻花樹下花見 +12體力', s.player.x, s.player.y - 14, '#ffd1e3');
      } else if (month.num === 9) {
        CF.State.completeEvent('m09_tsukimi');
        this.spawnFloatingText('🌕 十五夜賞月 +12體力', s.player.x, s.player.y - 14, '#fff2ad');
      } else {
        this.spawnFloatingText(`靜享${month.title} +12體力`, s.player.x, s.player.y - 14, '#d6ffbf');
      }
      CF.State.save();
    },

    // --- Fishing Minigame ---

    startFishing() {
      if (!CF.State.spendStamina(5)) return this.warnTired();
      const s = CF.State.data;
      s.player.dir = 'down';
      s.fishing = {
        active: true, state: 'waiting',
        waitTimer: 1.1 + Math.random() * 1.6,
        biteTimer: 3.4,
        bobberX: 18.5 * TILE + (Math.random() * 10 - 5),
        bobberY: 27.3 * TILE,
        zoneStart: 0.34 + Math.random() * 0.24,
        zoneWidth: 0.26,
        markerPos: 0.1, markerDir: 1
      };
      CF.Audio.play('cast');
      CF.UI.setActionPrompt(null);
      CF.UI.updateFishingUI(s.fishing);
    },

    updateFishing(dt) {
      const f = CF.State.data.fishing;
      if (!f || !f.active) return;
      if (f.state === 'waiting') {
        f.waitTimer -= dt;
        f.markerPos = 0.5 + Math.sin(this.timeSec * 2) * 0.08;
        if (f.waitTimer <= 0) {
          f.state = 'bite'; f.markerPos = 0.08; f.markerDir = 1;
          CF.Audio.play('bite');
          this.spawnBurst(f.bobberX, f.bobberY, '#ffffff', 10);
        }
      } else {
        f.markerPos += f.markerDir * dt * 0.92;
        if (f.markerPos >= 0.96) { f.markerPos = 0.96; f.markerDir = -1; }
        if (f.markerPos <= 0.04) { f.markerPos = 0.04; f.markerDir = 1; }
        f.biteTimer -= dt;
        if (f.biteTimer <= 0) { CF.UI.toast('🐟 魚兒游走了！'); this.cancelFishing(); return; }
      }
      CF.UI.updateFishingUI(f);
    },

    reelFishing() {
      const s = CF.State.data;
      const f = s.fishing;
      if (!f || !f.active) return;
      if (f.state === 'waiting') { CF.UI.toast('🎣 等魚兒咬鉤再拉！'); this.cancelFishing(); return; }
      if (f.markerPos >= f.zoneStart && f.markerPos <= f.zoneStart + f.zoneWidth) {
        const r = Math.random();
        const fishId = r < 0.38 ? 'ayu' : r < 0.64 ? 'carp' : r < 0.80 ? 'iwana' : r < 0.93 ? 'koi_red' : 'koi_gold';
        const item = CF.ITEMS[fishId];
        CF.State.addItem(fishId, 1);
        s.stats.fishCaught += 1;
        CF.Audio.play('catch');
        this.shakeTimer = 0.16;
        this.spawnBurst(f.bobberX, f.bobberY, '#9ee8ff', 16);
        this.spawnFloatingText(`釣到 ${item.name}！`, s.player.x, s.player.y - 16, '#9ee8ff');
        CF.UI.toast(`🎣 釣起了一尾「${item.name}」！`);
        CF.State.save();
      } else {
        CF.UI.toast('💦 差一點點！看準綠區再按下收竿。');
      }
      this.cancelFishing();
    },

    cancelFishing() {
      CF.State.data.fishing = { active: false };
      CF.UI.updateFishingUI(CF.State.data.fishing);
      CF.UI.refreshHUD();
      CF.UI.renderQuickbar();
    },

    sleepUntilNextMonth() {
      CF.Audio.play('sleep');
      this.fadeDir = 1;
      this.fadeCallback = () => {
        const month = CF.State.advanceMonth();
        this.particles = [];
        this.fireworks = [];
        this.seedAmbientParticles();
        this.snapCamera();
        CF.UI.refreshHUD();
        CF.UI.renderQuickbar();
        CF.UI.toast(`${month.icon} 迎來【第 ${CF.State.data.year} 年・${month.num}月（${month.jp}）】${month.title}！`);
      };
    },

    warnTired() {
      CF.UI.toast('😮‍💨 體力不足了！吃料理、坐緣廊或回和室就寢吧。');
    },

    // --- Fireworks & Particles ---

    launchFirework() {
      CF.Audio.play('firework');
      const cx = this.viewW * (0.2 + Math.random() * 0.6);
      const cy = this.viewH * (0.14 + Math.random() * 0.28);
      const colors = ['#ff6b6b', '#ffd93d', '#6bcbff', '#ff9ff3', '#7bed9f'];
      const col = colors[Math.floor(Math.random() * colors.length)];
      for (let i = 0; i < 24; i++) {
        const ang = (Math.PI * 2 * i) / 24;
        const spd = 45 + Math.random() * 65;
        this.fireworks.push({ x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 1.2, maxLife: 1.2, color: col });
      }
    },

    updateFireworks(dt) {
      for (let i = this.fireworks.length - 1; i >= 0; i--) {
        const fw = this.fireworks[i];
        fw.x += fw.vx * dt;
        fw.y += fw.vy * dt;
        fw.vy += 40 * dt;
        fw.life -= dt;
        if (fw.life <= 0) this.fireworks.splice(i, 1);
      }
    },

    seedAmbientParticles() {
      for (let i = 0; i < 42; i++) this.particles.push(this.makeSeasonParticle(true));
    },

    makeSeasonParticle(randomY) {
      const month = CF.MONTHS[CF.State.data.monthIndex];
      return {
        ambient: true, kind: month.particle,
        x: Math.random() * CF.MAP_W * TILE,
        y: randomY ? Math.random() * CF.MAP_H * TILE : -10,
        vx: month.particle === 'firefly' ? (Math.random() - 0.5) * 14 : -10 - Math.random() * 14,
        vy: month.particle === 'firefly' ? (Math.random() - 0.5) * 10 : 11 + Math.random() * 15,
        phase: Math.random() * Math.PI * 2,
        size: month.particle === 'snow' ? 2 : 3
      };
    },

    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 18 + Math.random() * 34;
        this.particles.push({
          ambient: false, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 12,
          life: 0.45 + Math.random() * 0.25, maxLife: 0.7, color, size: 2 + Math.floor(Math.random() * 2)
        });
      }
    },

    spawnFloatingText(text, x, y, color) {
      this.floatingTexts.push({ text, x, y, color: color || '#fff9e0', life: 1.4, maxLife: 1.4 });
    },

    updateParticles(dt) {
      const month = CF.MONTHS[CF.State.data.monthIndex];
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        if (pt.ambient) {
          pt.kind = month.particle;
          pt.x += (pt.vx + Math.sin(this.timeSec * 2 + pt.phase) * 8) * dt;
          pt.y += pt.vy * dt;
          if (pt.y > CF.MAP_H * TILE + 8 || pt.x < -12 || pt.x > CF.MAP_W * TILE + 12 || pt.y < -14) {
            this.particles[i] = this.makeSeasonParticle(pt.kind === 'firefly');
          }
        } else {
          pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 45 * dt; pt.life -= dt;
          if (pt.life <= 0) this.particles.splice(i, 1);
        }
      }
    },

    updateFloatingTexts(dt) {
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.y -= 14 * dt; ft.life -= dt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }
    },

    render() {
      const ctx = this.ctx;
      const s = CF.State.data;
      if (!s) return;

      ctx.save();
      ctx.scale(this.dpr, this.dpr);
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#1b2419';
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      // World Space
      ctx.save();
      ctx.scale(ZOOM, ZOOM);
      const sxShake = this.shakeTimer > 0 ? Math.sin(this.timeSec * 65) * 1.4 : 0;
      const syShake = this.shakeTimer > 0 ? Math.cos(this.timeSec * 55) * 1.1 : 0;
      ctx.translate(-Math.floor(this.camX) + sxShake, -Math.floor(this.camY) + syShake);

      CF.Renderer.drawWorld(ctx, s, this.camX, this.camY, this.viewW, this.viewH, ZOOM, this.timeSec);

      // Ambient & burst particles
      const isEvening = s.timeMinutes >= 960;
      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        if (pt.ambient) {
          if (pt.kind === 'sakura') {
            ctx.fillStyle = '#ffd1e2'; ctx.fillRect(pt.x, pt.y, 3, 2);
          } else if (pt.kind === 'petal_green' || pt.kind === 'rain_leaf') {
            ctx.fillStyle = '#9be07b'; ctx.fillRect(pt.x, pt.y, 2, 2);
          } else if (pt.kind === 'maple') {
            ctx.fillStyle = pt.phase > 3 ? '#d94826' : '#eb8d2c'; ctx.fillRect(pt.x, pt.y, 3, 2);
          } else if (pt.kind === 'snow') {
            ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillRect(pt.x, pt.y, 2, 2);
          } else if (pt.kind === 'firefly') {
            const g = (0.35 + 0.65 * Math.abs(Math.sin(this.timeSec * 3 + pt.phase))) * (isEvening ? 1 : 0.45);
            ctx.fillStyle = `rgba(215, 255, 120, ${g.toFixed(2)})`;
            ctx.fillRect(pt.x, pt.y, 2, 2);
          }
        } else {
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          ctx.fillStyle = pt.color;
          ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
          ctx.globalAlpha = 1;
        }
      }
      ctx.restore();

      // Atmospheric lighting & Rain overlay
      CF.Renderer.drawAtmosphere(ctx, this.viewW, this.viewH, s, this.timeSec);

      // Fireworks bursts in screen space
      this.fireworks.forEach((fw) => {
        ctx.globalAlpha = Math.max(0, fw.life / fw.maxLife);
        ctx.fillStyle = fw.color;
        ctx.fillRect(fw.x, fw.y, 4, 4);
        ctx.globalAlpha = 1;
      });

      // Crisp Landmark Name Tags
      if (this.started) {
        const st = CF.World.stations;
        const labels = [
          { text: '⛩️ 稻荷神社', x: (st.shrine.x + 0.5) * TILE, y: (st.shrine.y - 1.2) * TILE },
          { text: '🔔 除夕梵鐘', x: (st.bellTower.x + 0.5) * TILE, y: (st.bellTower.y - 1.1) * TILE },
          { text: '🏮 駄菓子屋婆婆', x: (st.dagashiya.x + 0.5) * TILE, y: (st.dagashiya.y - 1.4) * TILE },
          { text: '🏛️ 村長', x: (st.villageHead.x + 0.5) * TILE, y: (st.villageHead.y - 1.4) * TILE },
          { text: '🎣 清溪釣點', x: st.pier.x * TILE, y: 23.6 * TILE },
          { text: s.restorations.repair_bridge ? '🌉 往村莊木橋' : '🚧 斷裂村橋（3柴火）', x: st.bridgeRepair.x * TILE, y: 24.4 * TILE },
          { text: s.dog.adopted ? '🐕 小豆' : '📦 紙箱小柴犬', x: s.dog.x, y: s.dog.y - 14 },
          { text: s.cat.befriended ? '🐈 小花' : '🐈 三花貓', x: s.cat.x, y: s.cat.y - 13 }
        ];
        ctx.font = 'bold 11px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        labels.forEach((lb) => {
          const lx = (lb.x - this.camX) * ZOOM;
          const ly = (lb.y - this.camY) * ZOOM;
          if (lx > 45 && lx < this.viewW - 45 && ly > 74 && ly < this.viewH - 78) {
            const w = ctx.measureText(lb.text).width + 12;
            ctx.fillStyle = 'rgba(40, 27, 17, 0.74)';
            ctx.fillRect(lx - w / 2, ly - 11, w, 16);
            ctx.fillStyle = '#fff5dc';
            ctx.fillText(lb.text, lx, ly + 1);
          }
        });
      }

      // Floating feedback texts
      ctx.font = 'bold 14px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      this.floatingTexts.forEach((ft) => {
        const sx = (ft.x - this.camX) * ZOOM;
        const sy = (ft.y - this.camY) * ZOOM;
        ctx.globalAlpha = Math.min(1, ft.life / 0.4);
        ctx.fillStyle = 'rgba(28, 18, 10, 0.78)';
        ctx.fillText(ft.text, sx + 1, sy + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, sx, sy);
        ctx.globalAlpha = 1;
      });

      // Camera shutter flash
      if (this.cameraFlash > 0.02) {
        ctx.fillStyle = `rgba(255, 255, 250, ${(this.cameraFlash * 0.75).toFixed(3)})`;
        ctx.fillRect(0, 0, this.viewW, this.viewH);
      }

      // Sleep transition fade
      if (this.fadeAlpha > 0.01) {
        ctx.fillStyle = `rgba(14, 16, 26, ${this.fadeAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, this.viewW, this.viewH);
      }

      ctx.restore();
    }
  };

  CF.Game = Game;
  window.addEventListener('DOMContentLoaded', () => Game.init());
})(window.ChillFarmer);
