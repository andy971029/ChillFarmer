window.ChillFarmer = window.ChillFarmer || {};

(function (CF) {
  const TILE = CF.TILE;

  const Game = {
    canvas: null,
    ctx: null,
    running: false,
    started: false,
    lastTime: 0,
    timeSec: 0,
    zoom: 1.45,
    stepSoundCooldown: 0,
    camX: 0,
    camY: 0,
    keys: {},
    joy: { active: false, pointerId: null, ox: 0, oy: 0, dx: 0, dy: 0, dragged: false, isTouchJoy: false },
    moveTarget: null,
    movePath: null,
    tappedPet: null,
    fishHolding: false,
    stuckTimer: 0,
    lastProgressDist: Infinity,
    particles: [],
    fireworks: [],
    floatingTexts: [],
    shakeTimer: 0,
    cameraFlash: 0,
    fadeAlpha: 0,
    fadeDir: 0,
    fadeCallback: null,
    _timers: [],

    scheduleTimeout(fn, ms) {
      const id = setTimeout(() => {
        this._timers = this._timers.filter((t) => t !== id);
        fn();
      }, ms);
      this._timers.push(id);
      return id;
    },

    clearTimers() {
      this._timers.forEach((id) => clearTimeout(id));
      this._timers = [];
    },

    init() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.resize();
      window.addEventListener('resize', () => this.resize());
      this.bindInput();
      CF.UI.init();

      if (CF.State.hasSave()) CF.State.load();
      else { CF.State.data = CF.State.newGame(); CF.State.clearSave(); }
      this.seedAmbientParticles();
      this.snapCamera();

      this.running = true;
      this.lastTime = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    },

    resetSessionTransients() {
      this.clearTimers();
      this.keys = {};
      this.moveTarget = null;
      this.movePath = null;
      this.tappedPet = null;
      this.fishHolding = false;
      this.stuckTimer = 0;
      this.lastProgressDist = Infinity;
      this.particles = [];
      this.fireworks = [];
      this.floatingTexts = [];
      this.shakeTimer = 0;
      this.cameraFlash = 0;
      this.fadeAlpha = 0;
      this.fadeDir = 0;
      this.fadeCallback = null;
      if (CF.UI.dialogueOpen) CF.UI.closeDialogue();
      CF.UI.updateFishingUI({ active: false });
    },

    startNewGame() {
      this.resetSessionTransients();
      CF.State.newGame();
      this.started = true;
      this.seedAmbientParticles();
      this.snapCamera();
      CF.UI.showGameHUD();
      // Authentic JRLA opening: Village Head greets you right outside your overgrown kominka!
      this.scheduleTimeout(() => this.talkVillageHead(), 350);
    },

    continueGame() {
      this.resetSessionTransients();
      CF.State.load();
      this.started = true;
      this.seedAmbientParticles();
      this.snapCamera();
      CF.UI.showGameHUD();
      CF.UI.toast('歡迎回到青葉村古民家');
    },

    resize() {
      const dpr = Math.max(1, Math.min(2, Math.round(window.devicePixelRatio || 1)));
      this.viewW = window.innerWidth;
      this.viewH = window.innerHeight;
      this.dpr = dpr;
      this.canvas.width = Math.floor(this.viewW * dpr);
      this.canvas.height = Math.floor(this.viewH * dpr);
      this.updateZoomForScene();
    },

    updateZoomForScene() {
      const s = CF.State && CF.State.data;
      if (s && s.scene === 'house') {
        // Fit spacious 576x342 indoor room gracefully on both Desktop (1280x720) & Mobile (390x844)!
        this.zoom = this.viewW < 600 ? 1.08 : this.viewW < 960 ? 1.38 : 1.68;
      } else {
        this.zoom = this.viewW < 600 ? 1.05 : this.viewW < 960 ? 1.25 : 1.45;
      }
    },

    enterHouse() {
      const s = CF.State.data;
      if (!s || s.scene === 'house' || this.fadeDir !== 0) return;
      CF.Audio.play('ui');
      this.movePath = null;
      this.moveTarget = null;
      this.tappedPet = null;
      s.activeChore = null;
      s.player.moving = false;
      s.player.sitting = false;
      s.outdoorReturn = {
        x: Math.max(20.6 * TILE, Math.min(24.2 * TILE, s.player.x)),
        y: 15.15 * TILE
      };
      this.fadeDir = 1;
      this.fadeCallback = () => {
        s.scene = 'house';
        s.player.x = 13.2 * TILE;
        s.player.y = 8.15 * TILE;
        s.player.dir = 'up';
        s.player.sitting = false;
        this.updateZoomForScene();
        this.snapCamera();
        CF.State.save();
        CF.UI.refreshHUD();
        const tier = s.homeTier || 1;
        const label = tier >= 3 ? '職人雅居（Lv.3）' : tier >= 2 ? '溫馨古民家（Lv.2）' : '老舊古民家（Lv.1）';
        CF.UI.toast(`進入 ${label} — 可於屋內「家居整修帳」逐步升級裝潢！`);
      };
    },

    exitHouse() {
      const s = CF.State.data;
      if (!s || s.scene !== 'house' || this.fadeDir !== 0) return;
      CF.Audio.play('ui');
      this.movePath = null;
      this.moveTarget = null;
      s.activeChore = null;
      s.player.moving = false;
      s.player.sitting = false;
      this.fadeDir = 1;
      this.fadeCallback = () => {
        s.scene = 'outdoor';
        const ret = s.outdoorReturn || { x: 22.4 * TILE, y: 15.2 * TILE };
        s.player.x = ret.x;
        s.player.y = ret.y;
        s.player.dir = 'down';
        s.player.sitting = false;
        this.updateZoomForScene();
        this.snapCamera();
        CF.State.save();
        CF.UI.refreshHUD();
      };
    },

    bindInput() {
      window.addEventListener('keydown', (e) => {
        if (!this.started) return;
        CF.Audio.unlock();

        if (e.code === 'Escape') {
          if (CF.UI.modalOpen) CF.UI.closeModal();
          else if (CF.UI.dialogueOpen) CF.UI.closeDialogue();
          else if (CF.State.data.fishing && CF.State.data.fishing.active) this.cancelFishing();
          return;
        }
        if (CF.UI.modalOpen || CF.UI.dialogueOpen || this.fadeDir > 0) return;

        if (e.code === 'KeyJ') { CF.UI.openJournal('calendar'); return; }
        if (e.code === 'KeyB') { CF.UI.openBag(); return; }
        if (e.code === 'KeyM') { CF.UI.openMap(); return; }

        if (e.key >= '1' && e.key <= '6') {
          const idx = parseInt(e.key, 10) - 1;
          const slots = CF.UI.getQuickbarItems();
          if (idx < slots.length) {
            CF.State.data.selectedQuickIndex = idx;
            CF.Audio.play('ui');
            CF.UI.renderQuickbar();
          }
          return;
        }

        if ((e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter' || e.code === 'ArrowUp' || e.code === 'KeyW') && CF.State.data.fishing && CF.State.data.fishing.active) {
          e.preventDefault();
          if (!e.repeat) this.handleFishingPress();
          if (CF.State.data.fishing && CF.State.data.fishing.active) this.fishHolding = true;
          return;
        }
        if ((e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) {
          e.preventDefault();
          this.triggerPrimaryAction();
          return;
        }

        this.keys[e.code] = true;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
          this.moveTarget = null;
          this.movePath = null;
          this.tappedPet = null;
          CF.State.data.player.sitting = false;
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys[e.code] = false;
        if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter' || e.code === 'ArrowUp' || e.code === 'KeyW') {
          this.fishHolding = false;
        }
      });
      window.addEventListener('blur', () => { this.fishHolding = false; this.keys = {}; });
      window.addEventListener('pointerup', () => { this.fishHolding = false; });
      window.addEventListener('pointercancel', () => { this.fishHolding = false; });

      // Dynamic Virtual Thumbstick (drag on left side) + Click-on-Release Tap-to-Walk!
      const joyBase = document.getElementById('joystick-base');
      const joyKnob = document.getElementById('joystick-knob');

      this.canvas.addEventListener('pointerdown', (e) => {
        if (!this.started || CF.UI.modalOpen || CF.UI.dialogueOpen || this.fadeDir > 0) return;
        if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
        CF.Audio.unlock();
        CF.UI.closeDrawer();
        if (CF.State.data.fishing && CF.State.data.fishing.active) {
          e.preventDefault();
          this.fishHolding = true;
          this.handleFishingPress();
          return;
        }

        const isTouchJoy = e.pointerType === 'touch' && e.clientX < this.viewW * 0.55;
        this.joy = {
          active: true,
          pointerId: e.pointerId,
          ox: e.clientX,
          oy: e.clientY,
          dx: 0,
          dy: 0,
          dragged: false,
          isTouchJoy
        };
        try { this.canvas.setPointerCapture(e.pointerId); } catch (err) {}
      });

      this.canvas.addEventListener('pointermove', (e) => {
        if (!this.joy.active || e.pointerId !== this.joy.pointerId) return;
        const rx = e.clientX - this.joy.ox;
        const ry = e.clientY - this.joy.oy;
        const dist = Math.hypot(rx, ry);
        if (dist > 12) {
          if (!this.joy.dragged && this.joy.isTouchJoy) {
            joyBase.style.left = `${this.joy.ox}px`;
            joyBase.style.top = `${this.joy.oy}px`;
            joyBase.classList.remove('hidden');
          }
          this.joy.dragged = true;
          if (this.joy.isTouchJoy) {
            this.moveTarget = null;
            this.movePath = null;
            CF.State.data.player.sitting = false;
          }
        }
        if (this.joy.isTouchJoy && this.joy.dragged) {
          const maxR = 42;
          const clamped = Math.min(maxR, dist);
          const ang = Math.atan2(ry, rx);
          const kx = Math.cos(ang) * clamped;
          const ky = Math.sin(ang) * clamped;
          this.joy.dx = kx / maxR;
          this.joy.dy = ky / maxR;
          joyKnob.style.transform = `translate(calc(-50% + ${kx}px), calc(-50% + ${ky}px))`;
        }
      });

      const endPointer = (e, cancelled) => {
        this.fishHolding = false;
        if (!this.joy.active || e.pointerId !== this.joy.pointerId) return;
        const wasClick = !cancelled && !this.joy.dragged;
        const cx = e.clientX;
        const cy = e.clientY;
        this.joy.active = false;
        this.joy.dx = 0;
        this.joy.dy = 0;
        this.joy.isTouchJoy = false;
        joyBase.classList.add('hidden');
        joyKnob.style.transform = 'translate(-50%, -50%)';
        if (wasClick) this.handleCanvasTap(cx, cy);
      };
      this.canvas.addEventListener('pointerup', (e) => endPointer(e, false));
      this.canvas.addEventListener('pointercancel', (e) => endPointer(e, true));
    },

    findPath(startPx, startPy, goalPx, goalPy) {
      const s = CF.State.data;
      const inHouse = s && s.scene === 'house';
      const W = inHouse ? CF.HOUSE_MAP.w : CF.MAP_W;
      const H = inHouse ? CF.HOUSE_MAP.h : CF.MAP_H;
      const sx = Math.max(0, Math.min(W - 1, Math.floor(startPx / TILE)));
      const sy = Math.max(0, Math.min(H - 1, Math.floor(startPy / TILE)));
      const gx0 = Math.max(0, Math.min(W - 1, Math.floor(goalPx / TILE)));
      const gy0 = Math.max(0, Math.min(H - 1, Math.floor(goalPy / TILE)));

      const walkable = (tx, ty) => !this.collidesPlayer(tx * TILE + 16, ty * TILE + 16);

      // Build candidate goal tiles: exact tile if walkable; if solid interactive object (well/pond/bridge/house/furniture), pick adjacent walkable tile
      const goals = [];
      let clickedSolid = false;
      if (walkable(gx0, gy0)) {
        goals.push([gx0, gy0]);
      } else {
        if (!inHouse) {
          const clickedTile = CF.World.tiles[gy0][gx0];
          const isPureBarrier = clickedTile === CF.T.WATER || clickedTile === CF.T.WATERFALL || clickedTile === CF.T.CLIFF;
          if (isPureBarrier) return null;
        }
        clickedSolid = true;
        // Prefer the 4 cardinal adjacent tiles first (~32px from object center, guaranteed inside tightened interaction radii!)
        const cardinals = [[0, 1], [0, -1], [-1, 0], [1, 0]];
        cardinals.forEach(([dx, dy]) => {
          const nx = gx0 + dx, ny = gy0 + dy;
          if (nx >= 0 && ny >= 0 && nx < W && ny < H && walkable(nx, ny)) goals.push([nx, ny]);
        });
        if (!goals.length) {
          const diags = [[-1, 1], [1, 1], [-1, -1], [1, -1]];
          diags.forEach(([dx, dy]) => {
            const nx = gx0 + dx, ny = gy0 + dy;
            if (nx >= 0 && ny >= 0 && nx < W && ny < H && walkable(nx, ny)) goals.push([nx, ny]);
          });
        }
        if (!inHouse) {
          const clickedTile = CF.World.tiles[gy0][gx0];
          const pe = CF.POND_ELLIPSE;
          const inPondEllipse = ((goalPx - pe.cx) / (pe.rx + 6)) ** 2 + ((goalPy - pe.cy) / (pe.ry + 6)) ** 2 <= 1;
          if (!goals.length && (clickedTile === CF.T.POND || clickedTile === CF.T.BRIDGE || inPondEllipse)) {
            for (let dy = -2; dy <= 2; dy++) {
              for (let dx = -2; dx <= 2; dx++) {
                if (Math.max(Math.abs(dx), Math.abs(dy)) !== 2) continue;
                const nx = gx0 + dx, ny = gy0 + dy;
                if (nx >= 0 && ny >= 0 && nx < W && ny < H && walkable(nx, ny)) goals.push([nx, ny]);
              }
            }
          }
        }
      }
      if (!goals.length) return null;

      // Pick best reachable path among candidate goal tiles using fast A*
      const key = (x, y) => y * W + x;
      const goalSet = new Set(goals.map(([x, y]) => key(x, y)));
      const startKey = key(sx, sy);
      if (goalSet.has(startKey)) {
        return clickedSolid
          ? { points: [{ x: sx * TILE + 16, y: sy * TILE + 16 }], autoInteract: true }
          : { points: [{ x: goalPx, y: goalPy }], autoInteract: false };
      }

      const gScore = new Float32Array(W * H).fill(Infinity);
      const cameFrom = new Int32Array(W * H).fill(-1);
      const closed = new Uint8Array(W * H);
      gScore[startKey] = 0;

      const heur = (x, y) => {
        let best = Infinity;
        for (let i = 0; i < goals.length; i++) {
          const d = Math.hypot(x - goals[i][0], y - goals[i][1]);
          if (d < best) best = d;
        }
        return best;
      };

      const open = [{ k: startKey, x: sx, y: sy, f: heur(sx, sy) }];
      const dirs = [
        [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
        [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414]
      ];

      let foundKey = -1;
      let steps = 0;
      while (open.length > 0 && steps < 1800) {
        steps++;
        // Pop lowest f
        let bestIdx = 0;
        for (let i = 1; i < open.length; i++) {
          if (open[i].f < open[bestIdx].f) bestIdx = i;
        }
        const cur = open.splice(bestIdx, 1)[0];
        if (closed[cur.k]) continue;
        closed[cur.k] = 1;

        if (goalSet.has(cur.k)) {
          foundKey = cur.k;
          break;
        }

        for (let i = 0; i < dirs.length; i++) {
          const nx = cur.x + dirs[i][0];
          const ny = cur.y + dirs[i][1];
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          if (!walkable(nx, ny)) continue;
          // Prevent diagonal corner-clipping into walls/water/trees
          if (dirs[i][0] !== 0 && dirs[i][1] !== 0) {
            if (!walkable(cur.x + dirs[i][0], cur.y) || !walkable(cur.x, cur.y + dirs[i][1])) continue;
          }
          const nk = key(nx, ny);
          if (closed[nk]) continue;
          const ng = gScore[cur.k] + dirs[i][2];
          if (ng < gScore[nk]) {
            gScore[nk] = ng;
            cameFrom[nk] = cur.k;
            open.push({ k: nk, x: nx, y: ny, f: ng + heur(nx, ny) });
          }
        }
      }

      if (foundKey === -1) return null;

      // Reconstruct world-pixel waypoints
      const rev = [];
      let curr = foundKey;
      while (curr !== -1 && curr !== startKey) {
        const tx = curr % W;
        const ty = Math.floor(curr / W);
        rev.push({ x: tx * TILE + 16, y: ty * TILE + 16 });
        curr = cameFrom[curr];
      }
      rev.reverse();
      if (!clickedSolid && rev.length > 0) {
        // Snap final point cleanly to clicked pixel if not colliding
        if (!this.collidesPlayer(goalPx, goalPy)) {
          rev[rev.length - 1] = { x: goalPx, y: goalPy };
        }
      }
      return { points: rev, autoInteract: clickedSolid };
    },

    handleCanvasTap(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const wx = this.camX + (clientX - rect.left) / this.zoom;
      const wy = this.camY + (clientY - rect.top) / this.zoom;
      const s = CF.State.data;
      const p = s.player;
      p.sitting = false;

      if (Math.hypot(wx - p.x, wy - p.y) < 20) {
        this.movePath = null;
        this.triggerPrimaryAction();
        return;
      }

      const isInteractiveTap = this.isTapOnInteractable(wx, wy, s);
      // Remember explicit tap on Azuki/Hana so direct pet tap ALWAYS lets you pet them even near other objects!
      if (s.scene !== 'house' && Math.hypot(s.dog.x - wx, (s.dog.y - 8) - wy) <= 22) this.tappedPet = 'dog';
      else if (s.scene !== 'house' && Math.hypot(s.cat.x - wx, (s.cat.y - 8) - wy) <= 22) this.tappedPet = 'cat';
      else this.tappedPet = null;

      // Redirect taps on the upper painted Kominka doorway/porch cleanly to the front doorstep!
      let goalX = wx, goalY = wy;
      if (s.scene !== 'house' && wx >= 20.2 * TILE && wx <= 24.4 * TILE && wy >= 13.0 * TILE && wy <= 15.2 * TILE) {
        goalX = CF.World.stations.houseDoor.x * TILE;
        goalY = 15.35 * TILE;
      }
      const res = this.findPath(p.x, p.y, goalX, goalY);
      if (!res || !res.points.length) {
        this.movePath = null;
        this.moveTarget = null;
        this.spawnBurst(wx, wy, '#e06b5c', 6);
        this.spawnFloatingText('無法到達', wx, wy - 10, '#ffccc4');
        return;
      }

      this.movePath = res.points;
      this.moveTarget = {
        x: res.points[res.points.length - 1].x,
        y: res.points[res.points.length - 1].y,
        autoInteract: isInteractiveTap
      };
      this.stuckTimer = 0;
      this.lastProgressDist = Infinity;
      this.spawnBurst(this.moveTarget.x, this.moveTarget.y, '#fff5cc', 5);
    },

    isTapOnInteractable(wx, wy, s) {
      const hit = (x, y, r = 20) => Math.hypot(x - wx, y - wy) <= r;
      if (s.scene === 'house') {
        const hs = CF.HOUSE_STATIONS;
        if (s.dust.some((d) => !d.cleaned && hit((d.x + 0.45) * TILE, (d.y + 0.45) * TILE, 22))) return true;
        const indoorRadii = [
          ['exitDoor', 36], ['homeDesk', 28], ['futon', 34], ['teaTable', 34],
          ['irori', 44], ['kamado', 36], ['waterJar', 28], ['workbench', 32], ['stoneMill', 26]
        ];
        for (let i = 0; i < indoorRadii.length; i++) {
          const pt = hs[indoorRadii[i][0]];
          if (pt && hit(pt.x * TILE, pt.y * TILE, indoorRadii[i][1])) return true;
        }
        if (s.homeUpgrades && s.homeUpgrades.pantry && hit(hs.pantry.x * TILE, hs.pantry.y * TILE, 28)) return true;
        return false;
      }

      const st = CF.World.stations;
      const month = CF.MONTHS[s.monthIndex];
      const npcs = CF.World.getNpcPositions(s);
      if (hit(npcs.villageHead.x, npcs.villageHead.y - 16, 22) || hit(npcs.oldLady.x, npcs.oldLady.y - 16, 22) || hit(npcs.peddler.x, npcs.peddler.y - 16, 22) || hit(npcs.miko.x, npcs.miko.y - 16, 22)) return true;
      if (hit(s.dog.x, s.dog.y - 8, 20) || hit(s.cat.x, s.cat.y - 8, 20)) return true;
      if (s.weeds.some((w) => !w.cleared && hit((w.x + 0.5) * TILE, (w.y + 0.55) * TILE, 18))) return true;
      if (s.logs.some((l) => !l.chopped && hit((l.x + 0.5) * TILE, (l.y + 0.55) * TILE, 20))) return true;
      if (s.forage.some((f) => !f.picked && hit((f.x + 0.5) * TILE, (f.y + 0.55) * TILE, 18))) return true;
      if (s.bugs.some((b) => !b.caught && !(b.fleeTimer > 0) && hit(b.x, b.y, 20))) return true;
      if (s.wildlife.some((w) => w.visible && hit(w.x, w.y - 6, 22))) return true;
      if (CF.World.signposts && CF.World.signposts.some((sg) => hit((sg.x + 0.5) * TILE, (sg.y + 0.5) * TILE, 18))) return true;
      // Exact curved Koi pond ellipse tap check
      const pe = CF.POND_ELLIPSE;
      if (((wx - pe.cx) / 84) ** 2 + ((wy - pe.cy) / 62) ** 2 <= 1) return true;
      // Front doorway to enter house!
      if (wx >= 20.2 * TILE && wx <= 24.4 * TILE && wy >= 13.0 * TILE && wy <= 15.2 * TILE) return true;
      const stationRadii = [
        ['houseDoor', 32], ['well', 26], ['shrine', 30], ['bellTower', 26], ['pier', 24]
      ];
      for (let i = 0; i < stationRadii.length; i++) {
        const pt = st[stationRadii[i][0]];
        if (pt && hit(pt.x * TILE, pt.y * TILE, stationRadii[i][1])) return true;
      }
      if (hit((st.bench.x + 0.5) * TILE, (st.bench.y + 0.5) * TILE, 26)) return true;
      if (hit((st.festivalBench.x + 0.5) * TILE, (st.festivalBench.y + 0.5) * TILE, 26)) return true;
      if (!s.restorations.repair_house && hit(st.houseRepair.x * TILE, st.houseRepair.y * TILE, 24)) return true;
      if (!s.restorations.repair_bridge && hit(st.bridgeRepair.x * TILE, st.bridgeRepair.y * TILE, 24)) return true;
      if ((month.num === 6 || month.num === 7) && hit((st.hydrangea.x + 0.5) * TILE, (st.hydrangea.y + 0.5) * TILE, 22)) return true;
      if ((month.num === 7 || (month.num === 5 && s.crafted.koinobori)) && hit((st.flagpole.x + 0.5) * TILE, st.flagpole.y * TILE, 22)) return true;
      if (month.num === 10 && st.bonfire && hit(st.bonfire.x * TILE, st.bonfire.y * TILE, 22)) return true;
      if (month.num === 8 && st.festivalStall && hit(st.festivalStall.x * TILE, (st.festivalStall.y - 0.8) * TILE, 32)) return true;
      const dr = s.dryingRack || { drying: 0, ready: 0 };
      if ((dr.ready > 0 || dr.drying > 0 || CF.State.getCount('persimmon') > 0 || month.season === 'autumn') && hit(st.dryingRack.x * TILE, st.dryingRack.y * TILE, 24)) return true;
      const ftx = Math.floor(wx / TILE), fty = Math.floor(wy / TILE);
      const plot = s.plots[`${ftx},${fty}`];
      if (plot && !s.weeds.some((w) => !w.cleared && w.x === plot.x && w.y === plot.y) && this.getFarmActionInfo(plot)) return true;
      return false;
    },

    snapCamera() {
      const s = CF.State.data;
      const p = s.player;
      this.updateZoomForScene();
      const vw = this.viewW / this.zoom;
      const vh = this.viewH / this.zoom;
      if (s.scene === 'house') {
        const mw = CF.HOUSE_MAP.pxW;
        const mh = CF.HOUSE_MAP.pxH;
        this.camX = vw >= mw ? (mw - vw) / 2 : Math.max(-24, Math.min(mw - vw + 24, p.x - vw / 2));
        this.camY = vh >= mh ? (mh - vh) / 2 : Math.max(-24, Math.min(mh - vh + 24, p.y - vh / 2));
        return;
      }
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
        this.fadeAlpha += this.fadeDir * dt * 2.1;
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

      if (!this.started || CF.UI.modalOpen || CF.UI.dialogueOpen || this.fadeDir > 0) return;

      // Unhurried countryside clock
      s.timeMinutes = Math.min(1410, s.timeMinutes + dt * 0.65);

      const month = CF.MONTHS[s.monthIndex];
      if (month.num === 8 && s.timeMinutes >= 1060 && Math.random() < dt * 0.85) this.launchFirework();

      if (s.fishing && s.fishing.active) {
        this.updateFishing(dt);
        CF.UI.updateActionFAB(null, null);
        CF.UI.refreshHUD();
        return;
      }

      // Active tactile chore animation & progress ring!
      if (s.activeChore) {
        this.updateChore(dt);
        this.updateCamera(dt);
        CF.UI.updateActionFAB(s.activeTarget, s.activeChore);
        CF.UI.refreshHUD();
        return;
      }

      this.updatePlayer(dt);
      if (s.scene !== 'house') {
        this.updateDog(dt);
        this.updateCat(dt);
        this.updateBugs(dt);
      }
      this.updateCamera(dt);
      this.updateContextTarget();
      CF.UI.updateActionFAB(s.activeTarget, null);
      CF.UI.refreshHUD();
    },

    // Tactile JRLA chore execution: plays rhythmic tool swing, SFX, flying debris, fills radial progress ring!
    startChore(opts) {
      const s = CF.State.data;
      if (s.activeChore) return;
      s.player.moving = false;
      s.player.sitting = false;
      this.moveTarget = null;
      this.movePath = null;
      s.activeChore = {
        tool: opts.tool || 'hand',
        shortLabel: opts.shortLabel || '作業中',
        sfx: opts.sfx || 'sickle',
        particleColor: opts.particleColor || '#d4b483',
        tx: opts.tx !== undefined ? opts.tx : s.player.x,
        ty: opts.ty !== undefined ? opts.ty : s.player.y,
        duration: opts.duration || 0.72,
        elapsed: 0,
        progress: 0,
        tickTimer: 0,
        onComplete: opts.onComplete
      };
      CF.Audio.play(s.activeChore.sfx);
      this.spawnBurst(s.activeChore.tx, s.activeChore.ty, s.activeChore.particleColor, 6);
    },

    updateChore(dt) {
      const s = CF.State.data;
      const ch = s.activeChore;
      ch.elapsed += dt;
      ch.progress = Math.min(1, ch.elapsed / ch.duration);
      ch.tickTimer += dt;
      if (ch.tickTimer >= 0.34 && ch.progress < 0.92) {
        ch.tickTimer = 0;
        CF.Audio.play(ch.sfx);
        this.spawnBurst(ch.tx, ch.ty, ch.particleColor, 5);
      }
      if (ch.elapsed >= ch.duration) {
        const done = ch.onComplete;
        s.activeChore = null;
        if (done) done();
        CF.UI.refreshHUD();
        CF.UI.renderQuickbar();
      }
    },

    updatePlayer(dt) {
      const s = CF.State.data;
      const p = s.player;
      let vx = 0, vy = 0;

      if (this.keys.KeyW || this.keys.ArrowUp) vy -= 1;
      if (this.keys.KeyS || this.keys.ArrowDown) vy += 1;
      if (this.keys.KeyA || this.keys.ArrowLeft) vx -= 1;
      if (this.keys.KeyD || this.keys.ArrowRight) vx += 1;

      if (vx === 0 && vy === 0 && this.joy.active && this.joy.isTouchJoy && this.joy.dragged) {
        vx = this.joy.dx;
        vy = this.joy.dy;
      }

      if (vx === 0 && vy === 0 && this.movePath && this.movePath.length > 0) {
        const wp = this.movePath[0];
        const dx = wp.x - p.x;
        const dy = wp.y - p.y;
        const d = Math.hypot(dx, dy);

        if (d < 9) {
          this.movePath.shift();
          this.stuckTimer = 0;
          this.lastProgressDist = Infinity;
          if (this.movePath.length === 0) {
            const shouldAct = this.moveTarget && this.moveTarget.autoInteract;
            this.movePath = null;
            this.moveTarget = null;
            if (shouldAct) {
              this.updateContextTarget();
              if (s.activeTarget && s.activeTarget.priority > 1) this.triggerPrimaryAction();
            }
          }
        } else {
          // Anti-stuck progress watchdog: guarantees player NEVER walks in place forever!
          if (d < this.lastProgressDist - 3) {
            this.lastProgressDist = d;
            this.stuckTimer = 0;
          } else {
            this.stuckTimer += dt;
            if (this.stuckTimer > 0.32) {
              this.movePath = null;
              this.moveTarget = null;
              this.stuckTimer = 0;
            }
          }
          if (this.movePath) {
            vx = dx / d;
            vy = dy / d;
          }
        }
      }

      const len = Math.hypot(vx, vy);
      if (len > 0.04) {
        if (len > 1) { vx /= len; vy /= len; }
        p.moving = true;
        p.sitting = false;
        if (Math.abs(vx) > Math.abs(vy)) p.dir = vx > 0 ? 'right' : 'left';
        else p.dir = vy > 0 ? 'down' : 'up';

        const speed = 132;
        const nx = p.x + vx * speed * dt;
        const ny = p.y + vy * speed * dt;

        let moved = false;
        if (!this.collidesPlayer(nx, p.y)) { p.x = nx; moved = true; }
        if (!this.collidesPlayer(p.x, ny)) { p.y = ny; moved = true; }
        if (!moved && this.movePath) {
          this.movePath = null;
          this.moveTarget = null;
        }

        this.stepSoundCooldown -= dt;
        if (moved && this.stepSoundCooldown <= 0) {
          let surface = 'wood';
          if (s.scene === 'house') {
            surface = p.x >= 10.2 * TILE ? 'dirt' : 'wood';
          } else {
            const tx = Math.floor(p.x / TILE);
            const ty = Math.floor(p.y / TILE);
            const tType = (CF.World.tiles[ty] && CF.World.tiles[ty][tx] !== undefined) ? CF.World.tiles[ty][tx] : CF.T.GRASS;
            surface = (tType === CF.T.HOUSE_FLOOR || tType === CF.T.BRIDGE || tType === CF.T.PIER) ? 'wood'
              : (tType === CF.T.STONE_STEP || tType === CF.T.SHRINE_FLOOR || tType === CF.T.PLAZA) ? 'stone'
              : (tType === CF.T.PATH || tType === CF.T.FARM) ? 'dirt' : 'grass';
          }
          CF.Audio.playStep(surface);
          this.stepSoundCooldown = 0.28;
        }
      } else {
        p.moving = false;
      }
    },

    collidesPlayer(px, py) {
      return CF.World.collidesWorldRect(px - 8, py, px + 8, py + 7, CF.State.data);
    },

    updateDog(dt) {
      const s = CF.State.data;
      const d = s.dog;
      if (!d.adopted) return;
      const p = s.player;
      const hr = CF.HOUSE_RECT;
      const playerInside = p.x >= hr.x1 * TILE && p.x <= (hr.x2 + 1) * TILE && p.y >= hr.y1 * TILE && p.y <= (hr.y2 + 1) * TILE;
      // When player is inside or at evening and doghouse is crafted, Shiba trots home to nap by its cedar doghouse!
      const goHome = s.crafted.doghouse && (playerInside || s.timeMinutes >= 1120);
      if (goHome) {
        const dx = 14.3 * TILE - d.x;
        const dy = 15.8 * TILE - d.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 10) {
          d.resting = false;
          const spd = dist > 130 ? 122 : 84;
          const nx = d.x + (dx / dist) * spd * dt;
          const ny = d.y + (dy / dist) * spd * dt;
          if (!CF.World.collidesWorldRect(nx - 6, ny - 2, nx + 6, ny + 5, s)) { d.x = nx; d.y = ny; }
          d.facing = dx >= 0 ? 1 : -1;
        } else {
          d.resting = true;
        }
        return;
      }

      // Polite trailing behavior: stay comfortably behind the player (~56px) and yield space if crowding!
      const behindX = p.dir === 'left' ? 56 : p.dir === 'right' ? -56 : 24;
      const behindY = p.dir === 'up' ? 54 : p.dir === 'down' ? -48 : 38;
      const targetX = p.x + behindX;
      const targetY = p.y + behindY;
      const pDist = Math.hypot(d.x - p.x, d.y - p.y);
      const tdx = targetX - d.x;
      const tdy = targetY - d.y;
      const tDist = Math.hypot(tdx, tdy);

      const nearOther = s.activeTarget && s.activeTarget.tool !== 'dog' && s.activeTarget.priority > 5;
      if ((pDist < 26 || (nearOther && pDist < 44)) && this.tappedPet !== 'dog') {
        // Softly step away from player's feet so Azuki NEVER blocks crops, wells, doors or NPCs!
        d.resting = false;
        const awayX = pDist > 1 ? (d.x - p.x) / pDist : 1;
        const awayY = pDist > 1 ? (d.y - p.y) / pDist : 0.4;
        const nx = d.x + awayX * 48 * dt;
        const ny = d.y + awayY * 48 * dt;
        if (!CF.World.collidesWorldRect(nx - 6, ny - 2, nx + 6, ny + 5, s)) {
          d.x = nx; d.y = ny;
          d.facing = awayX >= 0 ? 1 : -1;
        }
      } else if (pDist > 72 && tDist > 16) {
        d.resting = false;
        const spd = pDist > 140 ? 122 : 84;
        const nx = d.x + (tdx / tDist) * spd * dt;
        const ny = d.y + (tdy / tDist) * spd * dt;
        if (!CF.World.collidesWorldRect(nx - 6, ny - 2, nx + 6, ny + 5, s)) { d.x = nx; d.y = ny; }
        d.facing = tdx >= 0 ? 1 : -1;
      } else {
        d.resting = false;
      }
    },

    updateCat(dt) {
      const s = CF.State.data;
      const c = s.cat;
      if (!c.befriended) return;
      // Gently patrol & nap along the sunny wooden Kominka Engawa once living at home!
      if (c.y < 20 * TILE) {
        const cycle = this.timeSec % 14;
        if (cycle < 8) {
          c.resting = true;
        } else {
          c.resting = false;
          const targetX = (22.6 + Math.sin(this.timeSec * 0.25) * 1.4) * TILE;
          const dx = targetX - c.x;
          if (Math.abs(dx) > 2) c.x += Math.sign(dx) * 26 * dt;
        }
      }
    },

    updateBugs(dt) {
      const s = CF.State.data;
      const p = s.player;
      for (let i = 0; i < s.bugs.length; i++) {
        const b = s.bugs[i];
        if (b.caught) continue;
        if (b.fleeTimer > 0) {
          b.fleeTimer = Math.max(0, b.fleeTimer - dt);
          b.alert = 0;
          continue;
        }
        const dist = Math.hypot(b.x - p.x, b.y - p.y);
        if (dist < 56 && p.moving) {
          b.alert = Math.min(1, (b.alert || 0) + dt * (dist < 32 ? 1.8 : 0.7));
          if (b.alert >= 1) {
            b.fleeTimer = 5.5;
            b.alert = 0;
            this.spawnBurst(b.x, b.y, '#fff5cc', 6);
            this.spawnFloatingText('嚇跑了！（放慢靠近）', b.x, b.y - 14, '#ffd9a8');
          }
        } else {
          b.alert = Math.max(0, (b.alert || 0) - dt * 0.9);
        }
      }
    },

    updateCamera(dt) {
      const s = CF.State.data;
      const p = s.player;
      const vw = this.viewW / this.zoom;
      const vh = this.viewH / this.zoom;
      let tx, ty;
      if (s.scene === 'house') {
        const mw = CF.HOUSE_MAP.pxW;
        const mh = CF.HOUSE_MAP.pxH;
        tx = vw >= mw ? (mw - vw) / 2 : Math.max(-24, Math.min(mw - vw + 24, p.x - vw / 2));
        ty = vh >= mh ? (mh - vh) / 2 : Math.max(-24, Math.min(mh - vh + 24, p.y - vh / 2));
      } else {
        tx = Math.max(0, Math.min(Math.max(0, CF.MAP_W * TILE - vw), p.x - vw / 2));
        ty = Math.max(0, Math.min(Math.max(0, CF.MAP_H * TILE - vh), p.y - vh / 2));
      }
      const lerp = 1 - Math.exp(-8 * dt);
      this.camX += (tx - this.camX) * lerp;
      this.camY += (ty - this.camY) * lerp;
    },

    updateContextTarget() {
      const s = CF.State.data;
      const p = s.player;
      const month = CF.MONTHS[s.monthIndex];
      const candidates = [];
      const add = (dist, priority, shortLabel, tool, action, tileX, tileY, wx, wy, hint) =>
        candidates.push({ dist, priority, shortLabel, tool, action, tileX, tileY, wx, wy, hint: hint || '' });

      // Dedicated Indoor House Scene Interactions!
      if (s.scene === 'house') {
        const hs = CF.HOUSE_STATIONS;

        // 1. Exit Genkan Doorway (bottom-right steps)
        const exDist = Math.hypot(hs.exitDoor.x * TILE - p.x, hs.exitDoor.y * TILE - p.y);
        if (exDist < 42 || p.y > 8.45 * TILE) {
          add(exDist, 14, '出門', 'hand', () => this.exitHouse(), undefined, undefined, hs.exitDoor.x * TILE, (hs.exitDoor.y - 0.5) * TILE, '返回古民家庭院');
        }

        // 2. Home Renovation & Furnishing Desk (家居整修帳)
        const hdDist = Math.hypot(hs.homeDesk.x * TILE - p.x, hs.homeDesk.y * TILE - p.y);
        if (hdDist < 46) {
          add(hdDist, 13, '裝潢升級', 'hammer', () => CF.UI.openHomeUpgrades(), undefined, undefined, hs.homeDesk.x * TILE, (hs.homeDesk.y - 0.85) * TILE, `古民家 Lv.${s.homeTier || 1}・升級房間與添購家具`);
        }

        // 3. Indoor Dust Mounds
        s.dust.forEach((d) => {
          if (d.cleaned) return;
          const dist = Math.hypot((d.x + 0.45) * TILE - p.x, (d.y + 0.45) * TILE - p.y);
          if (dist < 42) add(dist, 12, '打掃', 'broom', () => this.cleanDust(d), undefined, undefined, (d.x + 0.45) * TILE, (d.y - 0.15) * TILE, '掃除積灰（耗4體力）');
        });

        // 4. Kamado Stove & Sunken Irori Hearth
        const kmDist = Math.hypot(hs.kamado.x * TILE - p.x, hs.kamado.y * TILE - p.y);
        const irDist = Math.hypot(hs.irori.x * TILE - p.x, hs.irori.y * TILE - p.y);
        if (kmDist < 54 || irDist < 66) {
          const useK = kmDist <= irDist;
          const hx = (useK ? hs.kamado.x : hs.irori.x) * TILE;
          const hy = ((useK ? hs.kamado.y : hs.irori.y) - 0.7) * TILE;
          add(Math.min(kmDist, irDist), 12, s.restorations.light_hearth ? '料理' : '點灶火', 'cook', () => this.interactHearth(), undefined, undefined, hx, hy, s.restorations.light_hearth ? `柴火 ${s.hearthFuel}/${s.maxHearthFuel}｜水甕 ${s.kamadoWater}/${s.maxKamadoWater}` : '需 2 杉木點燃灶火');
        }

        // 5. Doma Ceramic Water Jar
        const wjDist = Math.hypot(hs.waterJar.x * TILE - p.x, hs.waterJar.y * TILE - p.y);
        if (wjDist < 48) {
          add(wjDist, 12, s.kamadoWater >= s.maxKamadoWater ? '水甕已滿' : '填水入甕', 'water', () => this.interactWaterJar(), undefined, undefined, hs.waterJar.x * TILE, (hs.waterJar.y - 0.7) * TILE, `土間水甕 ${s.kamadoWater}/${s.maxKamadoWater}`);
        }

        // 6. Carpentry Workbench
        const wbDist = Math.hypot(hs.workbench.x * TILE - p.x, hs.workbench.y * TILE - p.y);
        if (wbDist < 50) {
          add(wbDist, 12, 'DIY製作', 'hammer', () => CF.UI.openWorkbench(), undefined, undefined, hs.workbench.x * TILE, (hs.workbench.y - 0.8) * TILE, '木工作業台（耗6體力）');
        }

        // 7. Granite Stone Mill
        const millDist = Math.hypot(hs.stoneMill.x * TILE - p.x, hs.stoneMill.y * TILE - p.y);
        if (millDist < 44) {
          add(millDist, 12, '脫穀石臼', 'mill', () => CF.UI.openStoneMill(), undefined, undefined, hs.stoneMill.x * TILE, (hs.stoneMill.y - 0.7) * TILE, `稻穗碾米（持有${CF.State.getCount('rice')}）`);
        }

        // 8. Futon Bed (Sleep)
        const futonDist = Math.hypot(hs.futon.x * TILE - p.x, hs.futon.y * TILE - p.y);
        if (futonDist < 54) {
          add(futonDist, 12, '就寢', 'sleep', () => CF.UI.openSleepConfirm(), undefined, undefined, hs.futon.x * TILE, (hs.futon.y - 0.7) * TILE, '回滿體力・推進隔日/下月');
        }

        // 9. Low Tea Table / Kotatsu / Seasonal Indoor Rituals (Feb Setsubun, Sep Tsukimi)
        const ttDist = Math.hypot(hs.teaTable.x * TILE - p.x, hs.teaTable.y * TILE - p.y);
        if (ttDist < 54) {
          if (month.num === 2 && !s.setsubunDone) {
            add(ttDist, 12, '節分撒豆', 'sakura', () => this.doSetsubun(), undefined, undefined, hs.teaTable.x * TILE, (hs.teaTable.y - 0.8) * TILE, '2月節分行事（+30文）');
          } else {
            const restAmt = s.upgrades.tea_set ? 25 : s.upgrades.kotatsu ? 18 : 12;
            const lbl = month.num === 9 ? '和室賞月' : s.upgrades.kotatsu ? '暖桌品茗' : '品茶小憩';
            add(ttDist, 10, lbl, s.upgrades.tea_set ? 'tea_cup' : 'sit', () => this.sitScenic('engawa'), undefined, undefined, hs.teaTable.x * TILE, (hs.teaTable.y - 0.8) * TILE, s.dailyFlags.satScenic ? '和室茶桌歇息' : `品茶歇息 +${restAmt}體力`);
          }
        }

        // 10. Upgraded Artisan Pantry Cabinet
        if (s.homeUpgrades && s.homeUpgrades.pantry) {
          const pnDist = Math.hypot(hs.pantry.x * TILE - p.x, hs.pantry.y * TILE - p.y);
          if (pnDist < 48) {
            add(pnDist, 11, '儲藏茶櫃', 'bag', () => CF.UI.openPantryModal(), undefined, undefined, hs.pantry.x * TILE, (hs.pantry.y - 0.9) * TILE, '原木茶櫃・查看行囊估值');
          }
        }

        const slot = CF.UI.getSelectedSlot();
        if (slot && slot.type === 'item' && CF.ITEMS[slot.id].category === 'dish') {
          add(34, 1, '食用', CF.ITEMS[slot.id].icon, () => CF.UI.eatItem(slot.id), undefined, undefined, undefined, undefined, `${CF.ITEMS[slot.id].name} +${CF.ITEMS[slot.id].stamina}體力`);
        }

        if (!candidates.length) { s.activeTarget = null; return; }
        candidates.sort((a, b) => (b.priority - a.priority) || (a.dist - b.dist));
        s.activeTarget = candidates[0];
        return;
      }

      const st = CF.World.stations;

      // NPCs (All villagers use unified "交談" interaction — actions/rewards/shop/chat chosen inside dialogue!)
      const npcs = CF.World.getNpcPositions(s);
      const unclaimedCnt = CF.State.getUnclaimedVillageQuests().length;
      const vhDist = Math.hypot(npcs.villageHead.x - p.x, npcs.villageHead.y - p.y);
      if (vhDist < 42) add(vhDist, 14, '交談', 'talk', () => this.talkVillageHead(), undefined, undefined, npcs.villageHead.x, npcs.villageHead.y - 52, unclaimedCnt > 0 ? `青葉村村長（有 ${unclaimedCnt} 項謝禮）` : '青葉村村長');

      const olDist = Math.hypot(npcs.oldLady.x - p.x, npcs.oldLady.y - p.y);
      if (olDist < 44) add(olDist, 13, '交談', 'talk', () => this.talkOldLady(), undefined, undefined, npcs.oldLady.x, npcs.oldLady.y - 52, '駄菓子屋婆婆');

      const pedDist = Math.hypot(npcs.peddler.x - p.x, npcs.peddler.y - p.y);
      if (pedDist < 42) add(pedDist, 13, '交談', 'talk', () => this.talkPeddler(), undefined, undefined, npcs.peddler.x, npcs.peddler.y - 52, '行商大叔');

      const mikoDist = Math.hypot(npcs.miko.x - p.x, npcs.miko.y - p.y);
      if (mikoDist < 42) add(mikoDist, 13, '交談', 'talk', () => this.talkMiko(), undefined, undefined, npcs.miko.x, npcs.miko.y - 52, '稻荷神社巫女・楓');

      // Remove legacy outdoor dust check (dust is now strictly inside the dedicated house scene!)

      // Overgrown Tall Grass
      s.weeds.forEach((w) => {
        if (w.cleared) return;
        const dist = Math.hypot((w.x + 0.5) * TILE - p.x, (w.y + 0.5) * TILE - p.y);
        if (dist < 36) add(dist, 10, '割草', 'sickle', () => this.clearWeed(w), w.x, w.y, (w.x + 0.5) * TILE, (w.y - 0.1) * TILE, '割除高草（耗3體力）');
      });

      // Cedar Logs / Stones / Bamboo
      s.logs.forEach((l) => {
        if (l.chopped) return;
        const dist = Math.hypot((l.x + 0.5) * TILE - p.x, (l.y + 0.55) * TILE - p.y);
        if (dist < 38) {
          const lbl = l.kind === 'stone' ? '採石' : l.kind === 'bamboo' ? '砍竹' : '劈柴';
          const hint = l.kind === 'stone' ? '溪石 +2（耗6體力）' : l.kind === 'bamboo' ? '青竹 +2（耗6體力）' : '杉木 +2（耗6體力）';
          add(dist, 10, lbl, l.kind === 'stone' ? 'hammer' : 'axe', () => this.harvestNode(l), l.x, l.y, (l.x + 0.5) * TILE, (l.y - 0.15) * TILE, hint);
        }
      });

      // Forageables
      s.forage.forEach((f) => {
        if (f.picked) return;
        const dist = Math.hypot((f.x + 0.5) * TILE - p.x, (f.y + 0.5) * TILE - p.y);
        if (dist < 34) add(dist, 10, '採集', CF.ITEMS[f.itemId].icon, () => this.pickForage(f), f.x, f.y, (f.x + 0.5) * TILE, (f.y - 0.15) * TILE, `採集 ${CF.ITEMS[f.itemId].name}`);
      });

      // Catchable Bugs (skip currently startled/fleeing bugs!)
      s.bugs.forEach((b) => {
        if (b.caught || b.fleeTimer > 0) return;
        const dist = Math.hypot(b.x - p.x, b.y - p.y);
        if (dist < 42) add(dist, 11, '捕蟲', 'bug_net', () => this.catchBug(b), undefined, undefined, b.x, b.y - 18, s.upgrades.bug_net ? `${CF.ITEMS[b.itemId].name}（耗3體力）` : '需於雜貨舖購捕蟲網');
      });

      // Photographable Wildlife
      s.wildlife.forEach((w) => {
        if (!w.visible) return;
        const dist = Math.hypot(w.x - p.x, w.y - p.y);
        if (dist < 48) add(dist, 11, '拍照', 'camera', () => this.snapWildlife(w), undefined, undefined, w.x, w.y - 28, s.crafted.camera ? `拍攝 ${w.name}` : '需先DIY底片相機');
      });

      // June Hydrangea
      const hydDist = Math.hypot((st.hydrangea.x + 0.5) * TILE - p.x, (st.hydrangea.y + 0.6) * TILE - p.y);
      if (hydDist < 40 && (month.num === 6 || month.num === 7)) {
        add(hydDist, 10, '賞繡球', 'camera', () => this.interactHydrangea(), undefined, undefined, (st.hydrangea.x + 0.5) * TILE, (st.hydrangea.y - 0.5) * TILE, s.crafted.camera ? '拍攝梅雨繡球花' : '欣賞梅雨繡球花');
      }

      // Pets (Lower priority than world objects/crops so Azuki NEVER blocks other interactions; direct tap boosts priority!)
      const dogDist = Math.hypot(s.dog.x - p.x, s.dog.y - p.y);
      if (dogDist < 36) {
        const dogPrio = this.tappedPet === 'dog' ? 15 : (s.dog.adopted ? 5 : 10);
        add(dogDist, dogPrio, s.dog.adopted ? '撫摸小豆' : '收養小柴', 'dog', () => { this.tappedPet = null; this.interactDog(); }, undefined, undefined, s.dog.x, s.dog.y - 42, s.dog.adopted ? `柴犬小豆 ♥${s.dog.affection || 0}/5` : '餵飯糰或溪魚收養');
      }

      const catDist = Math.hypot(s.cat.x - p.x, s.cat.y - p.y);
      if (catDist < 36) {
        const catPrio = this.tappedPet === 'cat' ? 15 : (s.cat.befriended ? 5 : 10);
        add(catDist, catPrio, s.cat.befriended ? '撫摸小花' : '餵三花貓', 'cat', () => { this.tappedPet = null; this.interactCat(); }, undefined, undefined, s.cat.x, s.cat.y - 36, s.cat.befriended ? `三花貓小花 ♥${s.cat.affection || 0}/5` : '餵新鮮溪魚收服');
      }

      // Kominka Front Doorway (Enter dedicated indoor house scene!) & Outdoor Porch Stations
      const doorDist = Math.hypot(st.houseDoor.x * TILE - p.x, st.houseDoor.y * TILE - p.y);
      const atHouseDoor = (p.x >= 20.4 * TILE && p.x <= 24.4 * TILE && p.y >= 14.4 * TILE && p.y <= 15.9 * TILE) || doorDist < 42;
      if (atHouseDoor) {
        add(doorDist, 14, '進屋', 'hand', () => this.enterHouse(), undefined, undefined, st.houseDoor.x * TILE, 13.75 * TILE, `進入古民家（Lv.${s.homeTier || 1}・裝潢／料理／就寢）`);
      }

      if (!s.restorations.repair_house) {
        const repDist = Math.hypot(st.houseRepair.x * TILE - p.x, st.houseRepair.y * TILE - p.y);
        if (repDist < 42 && p.x >= 23.6 * TILE) add(repDist, 13, '修繕古民家', 'hammer', () => this.repairHouse(), undefined, undefined, st.houseRepair.x * TILE, 13.9 * TILE, '需 2 杉木＋1 和紙（亦可進屋升級）');
      }

      const dr = s.dryingRack || { drying: 0, ready: 0 };
      const drDist = Math.hypot(st.dryingRack.x * TILE - p.x, st.dryingRack.y * TILE - p.y);
      if (drDist < 42 && (dr.ready > 0 || dr.drying > 0 || CF.State.getCount('persimmon') > 0 || month.season === 'autumn')) {
        add(drDist, 11, dr.ready > 0 ? '收吊柿乾' : '庭院吊柿', 'persimmon', () => CF.UI.openDryingRack(), undefined, undefined, st.dryingRack.x * TILE, (st.dryingRack.y - 0.9) * TILE, dr.ready > 0 ? `可收 ${dr.ready} 串柿乾` : `晾曬中 ${dr.drying}/4`);
      }

      // Courtyard Flagpole Ceremonies (May Koinobori & July Tanabata Wish!)
      const fpDist = Math.hypot((st.flagpole.x + 0.5) * TILE - p.x, (st.flagpole.y + 0.5) * TILE - p.y);
      if (fpDist < 38 && (month.num === 5 || month.num === 7)) {
        if (month.num === 7) add(fpDist, 11, '七夕許願', 'bamboo', () => CF.UI.openTanabataWish(), undefined, undefined, (st.flagpole.x + 0.5) * TILE, (st.flagpole.y - 1.5) * TILE, '掛五色短冊獲四季祝福');
        else if (s.crafted.koinobori) add(fpDist, 11, '升鯉魚旗', 'koi', () => this.celebrateKoinobori(), undefined, undefined, (st.flagpole.x + 0.5) * TILE, (st.flagpole.y - 1.5) * TILE, '5月端午鯉魚旗儀式');
      }

      // October Yard Leaf-Bonfire Yakiimo Roasting!
      if (month.num === 10 && st.bonfire) {
        const bfDist = Math.hypot(st.bonfire.x * TILE - p.x, st.bonfire.y * TILE - p.y);
        if (bfDist < 40) add(bfDist, 12, '焚火烤地瓜', 'sweetpotato', () => this.roastAtBonfire(), undefined, undefined, st.bonfire.x * TILE, (st.bonfire.y - 0.8) * TILE, CF.State.getCount('sweetpotato') > 0 ? '烤金黃地瓜（耗2體力）' : '10月落葉焚火暖手');
      }

      // August Summer Festival Goldfish Scooping Yatai Stall!
      if (month.num === 8 && st.festivalStall) {
        const stDist = Math.hypot(st.festivalStall.x * TILE - p.x, st.festivalStall.y * TILE - p.y);
        if (stDist < 46) add(stDist, 13, '撈金魚屋台', 'koi', () => CF.UI.openGoldfishGame(), undefined, undefined, st.festivalStall.x * TILE, (st.festivalStall.y - 1.8) * TILE, '15文・4體力（金魚すくい）');
      }

      // Well (aligned to stone curb center 21.5, 17.5!)
      const wellDist = Math.hypot(st.well.x * TILE - p.x, (st.well.y - 0.5) * TILE - p.y);
      if (wellDist < 46) {
        add(wellDist, 12, s.restorations.repair_well ? '打水' : '修古井', s.restorations.repair_well ? 'watering_can' : 'hammer', () => this.interactWell(), undefined, undefined, st.well.x * TILE, (st.well.y - 1.7) * TILE, s.restorations.repair_well ? `補滿水壺（${s.water}/${s.maxWater}）` : '需 2 杉木修繕古井');
      }

      // Koi Pond (exact smooth elliptical perimeter covering all cardinal & corner A* arrival tiles!)
      const pe = CF.POND_ELLIPSE;
      const nearPond = ((p.x - pe.cx) / 108) ** 2 + ((p.y - pe.cy) / 88) ** 2 <= 1;
      if (nearPond) {
        if (!s.restorations.restore_pond) add(24, 10, '修池塘', 'hammer', () => this.interactPond(), undefined, undefined, pe.cx, pe.cy - 44, '需 3 杉木＋2 溪石');
        else if (CF.State.getCount('koi_red') > 0 || CF.State.getCount('koi_gold') > 0) add(18, 12, '放流錦鯉', 'koi', () => this.releaseKoi(), undefined, undefined, pe.cx, pe.cy - 44, `放養錦鯉入池（現有${s.pondKoi.length}尾）`);
        else if (CF.State.getCount('koi_food') > 0) add(20, 11, '餵錦鯉', 'koi_food', () => this.feedKoi(), undefined, undefined, pe.cx, pe.cy - 44, '餵食錦鯉助其成長');
        else add(28, 7, '賞錦鯉', 'koi', () => this.admirePond(), undefined, undefined, pe.cx, pe.cy - 44, `庭院錦鯉池（${s.pondKoi.length}尾）`);
      }

      // Broken Village Bridge
      if (!s.restorations.repair_bridge) {
        const brDist = Math.hypot(st.bridgeRepair.x * TILE - p.x, st.bridgeRepair.y * TILE - p.y);
        if (brDist < 44) add(brDist, 13, '修村橋', 'hammer', () => this.repairBridge(), undefined, undefined, st.bridgeRepair.x * TILE, (st.bridgeRepair.y - 0.6) * TILE, '需 3 杉木修通青葉村');
      }

      // Shrine & Temple Bell Tower
      const shrineDist = Math.hypot(st.shrine.x * TILE - p.x, (st.shrine.y + 0.5) * TILE - p.y);
      if (shrineDist < 48) add(shrineDist, 12, s.omikujiDoneThisMonth ? '參拜' : '抽御神籤', 'shrine', () => this.interactShrine(), undefined, undefined, st.shrine.x * TILE, (st.shrine.y - 2.2) * TILE, s.omikujiDoneThisMonth ? '山丘稻荷神社參拜' : '5文抽取本月御神籤');

      const bellDist = Math.hypot(st.bellTower.x * TILE - p.x, (st.bellTower.y + 0.6) * TILE - p.y);
      if (bellDist < 46) add(bellDist, 12, '敲梵鐘', 'bell', () => this.ringTempleBell(), undefined, undefined, st.bellTower.x * TILE, (st.bellTower.y - 2.0) * TILE, month.num === 12 ? `除夕梵鐘（${s.joyaStrikes || 0}/3響）` : '山丘古剎梵鐘');

      // Benches & Fishing Pier
      const benchDist = Math.hypot((st.bench.x + 0.5) * TILE - p.x, (st.bench.y + 0.5) * TILE - p.y);
      if (benchDist < 38) add(benchDist, 9, '賞櫻賞月', 'sit', () => this.sitScenic('bench'), undefined, undefined, (st.bench.x + 0.5) * TILE, (st.bench.y - 0.5) * TILE, '河畔櫻樹長椅');

      const festDist = Math.hypot((st.festivalBench.x + 0.5) * TILE - p.x, (st.festivalBench.y + 0.5) * TILE - p.y);
      if (festDist < 40) add(festDist, 11, month.num === 8 ? '放煙火' : '眺望', month.num === 8 ? 'firework' : 'sit', () => this.sitScenic('festival'), undefined, undefined, (st.festivalBench.x + 0.5) * TILE, (st.festivalBench.y - 0.5) * TILE, month.num === 8 ? '八月夏祭夜空煙火' : '南岸展望台長椅');

      const pierDist = Math.hypot(st.pier.x * TILE - p.x, st.pier.y * TILE - p.y);
      if (pierDist < 40) add(pierDist, 12, '釣魚', 'fishing_rod', () => this.startFishing(), undefined, undefined, st.pier.x * TILE, st.pier.y * TILE - 14, s.upgrades.bamboo_rod ? '名匠和竿垂釣（耗5體）' : '清溪垂釣（耗5體力）');

      // Readable Village Signposts
      if (CF.World.signposts) {
        CF.World.signposts.forEach((sg) => {
          const sgDist = Math.hypot((sg.x + 0.5) * TILE - p.x, (sg.y + 0.6) * TILE - p.y);
          if (sgDist < 36) add(sgDist, 6, '讀路牌', 'book', () => CF.UI.openSignpost(sg), undefined, undefined, (sg.x + 0.5) * TILE, (sg.y - 0.6) * TILE, sg.title);
        });
      }

      // Farm Plot
      const offX = p.dir === 'left' ? -18 : p.dir === 'right' ? 18 : 0;
      const offY = p.dir === 'up' ? -18 : p.dir === 'down' ? 18 : 0;
      const ftx = Math.floor((p.x + offX) / TILE);
      const fty = Math.floor((p.y + offY) / TILE);
      const plot = s.plots[`${ftx},${fty}`] || s.plots[`${Math.floor(p.x / TILE)},${Math.floor(p.y / TILE)}`];
      if (plot && !s.weeds.some((w) => !w.cleared && w.x === plot.x && w.y === plot.y)) {
        const info = this.getFarmActionInfo(plot);
        if (info) add(18, 8, info.label, info.tool, () => this.interactFarmPlot(plot), plot.x, plot.y, (plot.x + 0.5) * TILE, (plot.y - 0.1) * TILE, info.hint || '庭院農田作業');
      }

      // Quick eat dish if selected
      const slot = CF.UI.getSelectedSlot();
      if (slot && slot.type === 'item' && CF.ITEMS[slot.id].category === 'dish') {
        add(34, 1, '食用', CF.ITEMS[slot.id].icon, () => CF.UI.eatItem(slot.id), undefined, undefined, undefined, undefined, `${CF.ITEMS[slot.id].name} +${CF.ITEMS[slot.id].stamina}體力`);
      }

      if (!candidates.length) { s.activeTarget = null; return; }
      candidates.sort((a, b) => (b.priority - a.priority) || (a.dist - b.dist));
      s.activeTarget = candidates[0];
    },

    getFarmActionInfo(plot) {
      if (plot.cropId) {
        const crop = CF.CROPS[plot.cropId];
        if (plot.growth >= crop.days) return { label: `收成`, tool: crop.itemId === 'rice' ? 'sickle' : 'hand', hint: `收成 ${crop.name}` };
        if (!plot.watered) return { label: '澆水', tool: 'watering_can', hint: `澆灌 ${crop.name}（${CF.State.data.water}/${CF.State.data.maxWater}）` };
        return null;
      }
      if (!plot.tilled) return { label: '耕地', tool: 'hoe', hint: '翻土整地（耗4體力）' };
      const slot = CF.UI.getSelectedSlot();
      const seedId = (slot && slot.type === 'item' && CF.ITEMS[slot.id].category === 'seed') ? slot.id : this.findBestSeed();
      if (seedId) return { label: '播種', tool: CF.ITEMS[seedId].icon, hint: `播種 ${CF.ITEMS[seedId].name}` };
      return null;
    },

    findBestSeed() {
      const s = CF.State.data;
      const curSeason = CF.MONTHS[s.monthIndex].season;
      const owned = Object.keys(s.inventory).filter((id) => s.inventory[id] > 0 && CF.ITEMS[id] && CF.ITEMS[id].category === 'seed');
      return owned.find((id) => CF.ITEMS[id].seasons.includes(curSeason)) || owned[0] || null;
    },

    triggerPrimaryAction() {
      const t = CF.State.data.activeTarget;
      if (t && t.action) t.action();
    },

    // --- Reactive Seasonal & Festival NPC Dialogues (Always "交談" -> In-Dialogue Choice Menu!) ---

    talkVillageHead() {
      const s = CF.State.data;
      const m = CF.MONTHS[s.monthIndex];
      if (s.storyStep === 0) {
        s.storyStep = 1;
        CF.State.save();
        CF.UI.openDialogue(
          'village_head',
          '青葉村村長',
          '歡迎搬來青葉村！這棟老古民家雖然空置多年、院子長滿高草，但只要用鐮刀除草、進屋打掃、補好屋瓦與障子，一定能重現往日溫暖。南邊的斷橋修好後，記得過河來村裡逛逛喔！',
          [
            { label: '我會好好整修這裡！', primary: true, onClick: () => { CF.UI.closeDialogue(); CF.UI.toast('提示：先割除高草、走進古民家打掃，或用 3 杉木修好南側村橋'); } }
          ]
        );
        return;
      }
      const done = CF.RESTORATIONS.filter((r) => s.restorations[r.id]).length;
      const unclaimed = CF.State.getUnclaimedVillageQuests();
      const totalReward = unclaimed.reduce((acc, q) => acc + q.reward, 0);
      const greeting =
        unclaimed.length > 0 ? `辛苦啦！我聽說你已經完成了「${unclaimed[0].title}」${unclaimed.length > 1 ? `等 ${unclaimed.length} 項委託` : ''}，村裡備好了謝禮等你領取喔！`
        : m.num === 8 ? '今晚夏祭廣場好不熱鬧啊！大夥全都聚來撈金魚、等著看夜空煙火呢！'
        : m.num === 1 ? '新年快樂！我特地冒雪走上山丘陪大家一起初詣，願青葉村今年也五穀豐收！'
        : s.weather === 'rain' ? '綿綿細雨正好滋潤農田，不必急著忙農活，泡杯綠茶聽聽雨聲也很愜意。'
        : done >= 8 ? '古民家和青葉村都因你的細心打理煥然一新，大家逢人就誇你呢！'
        : `早安啊！現在是 ${m.num}月（${m.jp}），古民家整修得越來越有朝氣了（進度 ${done}/${CF.RESTORATIONS.length}）。有什麼需要幫忙的嗎？`;

      const choices = [];
      if (unclaimed.length > 0) {
        choices.push({
          label: `領取謝禮（+${totalReward} 文）`,
          primary: true,
          onClick: () => {
            unclaimed.forEach((q) => {
              s.villageRewardsClaimed[q.id] = true;
              s.coins += q.reward;
            });
            CF.Audio.play('restore');
            this.spawnBurst(s.player.x, s.player.y - 16, '#ffe57f', 20);
            this.spawnFloatingText(`+${totalReward} 文振興謝禮`, s.player.x, s.player.y - 36, '#ffe57f');
            CF.State.save();
            CF.UI.refreshHUD();
            CF.UI.openDialogue(
              'village_head',
              '青葉村村長',
              `這 ${totalReward} 文請收下！青葉村因為你的努力變得越來越溫暖有活力了，之後還有新的振興委託也請多指教喔！`,
              [
                { label: '查看振興委託', onClick: () => { CF.UI.closeDialogue(); CF.UI.openJournal('village'); } },
                { label: '謝謝村長！', primary: true, onClick: () => CF.UI.closeDialogue() }
              ]
            );
          }
        });
      }
      choices.push({
        label: '查看振興委託',
        primary: unclaimed.length === 0,
        onClick: () => { CF.UI.closeDialogue(); CF.UI.openJournal('village'); }
      });
      choices.push({
        label: '聊聊青葉村',
        onClick: () => {
          const tip = !s.restorations.repair_bridge
            ? '南邊的清溪木橋只要收集 3 份杉木柴火就能修好，過橋就能去婆婆的駄菓子屋買種子與工具喔！'
            : !s.restorations.light_hearth
              ? '古民家右側土間的竈門只要 2 份杉木就能生火，記得幫旁邊的陶水甕倒滿古井清泉，就能煮熱呼呼的料理！'
              : `這個月是 ${m.num}月「${m.title}」，別忘了體驗本月的年中行事「${m.eventName}」喔！`;
          CF.UI.openDialogue('village_head', '青葉村村長', tip, [
            { label: '回到選單', onClick: () => this.talkVillageHead() },
            { label: '離開', primary: true, onClick: () => CF.UI.closeDialogue() }
          ]);
        }
      });
      choices.push({ label: '離開', onClick: () => CF.UI.closeDialogue() });
      CF.UI.openDialogue('village_head', '青葉村村長', greeting, choices);
    },

    talkOldLady() {
      const s = CF.State.data;
      const m = CF.MONTHS[s.monthIndex];
      const greeting =
        m.num === 8 ? '夏祭的夜晚最需要一碗宇治黑糖刨冰啦！婆婆我把雜貨攤也搬來廣場擺囉！'
        : s.weather === 'snow' ? '外頭下雪好冷呀，進來暖暖身子！白蘿蔔、味噌和職人銅製水壺我都備齊了喔！'
        : m.season === 'spring' ? `春暖花開的 ${m.num}月（${m.jp}），草莓苗、越光稻苗和緣廊茶道茶具正熱賣呢！`
        : m.season === 'autumn' ? `秋意正濃的 ${m.num}月（${m.jp}），紅薯種塊、大白菜和松樹盆栽都剛進貨喔！`
        : `哎呀，是古民家的新鄰居呀！現在是 ${m.num}月（${m.jp}），當季種子、名匠竹製釣竿、茶具與和紙都備齊了喔！`;
      CF.UI.openDialogue(
        'old_lady',
        '駄菓子屋婆婆',
        greeting,
        [
          { label: '進入雜貨店', primary: true, onClick: () => { CF.UI.closeDialogue(); CF.UI.openShop('buy'); } },
          {
            label: '聊聊天',
            onClick: () => {
              const chat = m.season === 'autumn'
                ? '秋天在東山撿到橙紅甜柿的話，可以掛在古民家緣廊的吊柿架上，吹過一夜山風就會變成超甜的吊るし柿喔！'
                : m.season === 'summer'
                  ? '夏天的樹幹上常有獨角仙和油蟬，帶著竹柄捕蟲網放慢腳步靠近，就不容易把牠們嚇跑啦！'
                  : '買支「名匠竹製和竿」去清溪垂釣，拉線的綠色浮標條會變寬，更容易釣起珍貴錦鯉喔！';
              CF.UI.openDialogue('old_lady', '駄菓子屋婆婆', chat, [
                { label: '進入雜貨店', primary: true, onClick: () => { CF.UI.closeDialogue(); CF.UI.openShop('buy'); } },
                { label: '離開', onClick: () => CF.UI.closeDialogue() }
              ]);
            }
          },
          { label: '離開', onClick: () => CF.UI.closeDialogue() }
        ]
      );
    },

    talkPeddler() {
      const s = CF.State.data;
      const m = CF.MONTHS[s.monthIndex];
      const fishCount = Object.keys(s.fishRecords || {}).length;
      const line =
        m.num === 8 ? '夏祭人潮滿滿，正是採購鄉土特產的好時機！手邊有料理、甲蟲或寫真都可以高價交給我喔！'
        : m.num === 1 ? '新的一年也要跑遍山村收購好貨！剛上神社祈完福，順便看看你有沒有新鮮冬作或公魚？'
        : fishCount >= 3 ? `聽說你在清溪已經釣過 ${fishCount} 種魚啦？真有兩下子！農作、溪魚、柿乾和山野寫真我都公道收購喔！`
        : `早安啊！${m.num}月（${m.jp}）的山村物產最受城裡人歡迎了，不論農作、溪魚、昆蟲或底片寫真，我都高價收購喔！`;
      CF.UI.openDialogue(
        'peddler',
        '行商大叔',
        line,
        [
          { label: '出售物產', primary: true, onClick: () => { CF.UI.closeDialogue(); CF.UI.openShop('sell'); } },
          {
            label: '打聽山野見聞',
            onClick: () => {
              const tip = '聽說清溪河畔常有翠鳥停駐、東山竹林裡有狸貓出沒、西北神社偶爾還能見到夜梟！在作業台做出底片相機，拍下特寫寫真能賣好價錢呢！';
              CF.UI.openDialogue('peddler', '行商大叔', tip, [
                { label: '出售物產', primary: true, onClick: () => { CF.UI.closeDialogue(); CF.UI.openShop('sell'); } },
                { label: '離開', onClick: () => CF.UI.closeDialogue() }
              ]);
            }
          },
          { label: '離開', onClick: () => CF.UI.closeDialogue() }
        ]
      );
    },

    talkMiko() {
      const s = CF.State.data;
      const m = CF.MONTHS[s.monthIndex];
      const lore =
        m.num === 1 ? '新春平安，歡迎登上覆雪石階前來稻荷神社初詣。搖響拜殿鈴鐺、抽支御神籤，開啟溫柔的新一年吧。'
        : m.num === 8 ? '今晚我特地從山上神社下來逛夏祭呢！撈金魚屋台的燈火和夜空煙火，真是青葉村最美的夏夜景色。'
        : m.num === 12 ? '歲末寒雪已至，山丘鐘樓正靜待著十二月的三響除夕梵鐘。願鐘聲為古民家拂去一年辛勞。'
        : s.weather === 'rain' ? '雨珠敲打鳥居的聲音格外寧靜。山中稻荷神一直守護著這座山谷與勤懇打理古民家的你喔。'
        : `日安，我是守護山丘稻荷神社的巫女・楓。${m.num}月（${m.jp}）的山風很柔和，若務農累了，隨時可以上來歇口氣。`;

      const choices = [];
      if (!s.dailyFlags.mikoBlessed) {
        choices.push({
          label: '領受稻荷祈福（+15體力）',
          primary: true,
          onClick: () => {
            s.dailyFlags.mikoBlessed = true;
            CF.State.recoverStamina(15);
            CF.Audio.play('bell');
            this.spawnBurst(s.player.x, s.player.y - 16, '#ffe58f', 16);
            this.spawnFloatingText('稻荷祈福 +15體力', s.player.x, s.player.y - 36, '#ffe58f');
            CF.State.save();
            CF.UI.closeDialogue();
            CF.UI.toast('領受巫女・楓的稻荷御幣祈福，身心舒暢（+15體力）！');
          }
        });
      }
      choices.push({
        label: '聊聊山村節氣',
        primary: !!s.dailyFlags.mikoBlessed,
        onClick: () => {
          CF.UI.openDialogue('miko', '稻荷神社巫女・楓', `本月是「${m.num}月・${m.jp}（${m.title}）」，山村的年中行事是「${m.eventName}」。${m.eventDesc}`, [
            { label: '離開', primary: true, onClick: () => CF.UI.closeDialogue() }
          ]);
        }
      });
      choices.push({ label: '離開', onClick: () => CF.UI.closeDialogue() });
      CF.UI.openDialogue('miko', '稻荷神社巫女・楓', lore, choices);
    },

    // --- Tactile Chores (with animated tools & radial progress ring!) ---

    clearWeed(w) {
      if (!CF.State.spendStamina(3)) return this.warnTired();
      this.startChore({
        tool: 'sickle', shortLabel: '割草中', sfx: 'sickle', particleColor: '#66ab52',
        tx: w.x * TILE + 16, ty: w.y * TILE + 16, duration: 0.62,
        onComplete: () => {
          w.cleared = true;
          CF.State.addItem('weeds', 1);
          CF.State.data.stats.weedsCleared += 1;
          this.spawnBurst(w.x * TILE + 16, w.y * TILE + 16, '#7ac462', 12);
          this.spawnFloatingText('+1 乾草雜草', w.x * TILE + 16, w.y * TILE, '#d8f5c4');
          if (CF.State.data.stats.weedsCleared >= 5) CF.State.completeRestoration('clean_yard');
          CF.State.save();
        }
      });
    },

    cleanDust(d) {
      if (!CF.State.spendStamina(4)) return this.warnTired();
      this.startChore({
        tool: 'broom', shortLabel: '打掃中', sfx: 'broom', particleColor: '#e0d9c8',
        tx: d.x * TILE + 14, ty: d.y * TILE + 14, duration: 0.72,
        onComplete: () => {
          d.cleaned = true;
          this.spawnBurst(d.x * TILE + 14, d.y * TILE + 14, '#fff7d6', 12);
          this.spawnFloatingText('擦拭乾淨！', d.x * TILE + 14, d.y * TILE, '#fff5b8');
          if (CF.State.data.dust.every((x) => x.cleaned)) CF.State.completeRestoration('clean_house');
          CF.State.save();
        }
      });
    },

    harvestNode(l) {
      if (!CF.State.spendStamina(6)) return this.warnTired();
      const itemId = l.kind === 'stone' ? 'stone' : l.kind === 'bamboo' ? 'bamboo' : 'wood';
      const col = itemId === 'stone' ? '#b0aca3' : itemId === 'bamboo' ? '#70b858' : '#b37646';
      this.startChore({
        tool: l.kind === 'stone' ? 'hammer' : 'axe',
        shortLabel: l.kind === 'stone' ? '採石中' : l.kind === 'bamboo' ? '砍竹中' : '劈柴中',
        sfx: l.kind === 'stone' ? 'hammer' : 'chop',
        particleColor: col, tx: l.x * TILE + 16, ty: l.y * TILE + 16, duration: 0.85,
        onComplete: () => {
          l.chopped = true;
          CF.State.addItem(itemId, 2);
          this.shakeTimer = 0.14;
          this.spawnBurst(l.x * TILE + 16, l.y * TILE + 16, col, 14);
          this.spawnFloatingText(`+2 ${CF.ITEMS[itemId].name}`, l.x * TILE + 16, l.y * TILE, '#ffe7b3');
          CF.State.save();
        }
      });
    },

    pickForage(f) {
      f.picked = true;
      const it = CF.ITEMS[f.itemId];
      CF.State.addItem(f.itemId, 1);
      CF.Audio.play('harvest');
      this.spawnBurst(f.x * TILE + 16, f.y * TILE + 16, '#a8e68c', 10);
      this.spawnFloatingText(`+1 ${it.name}`, f.x * TILE + 16, f.y * TILE, '#d6ffbf');
      if (f.itemId === 'bamboo_shoot' && CF.MONTHS[CF.State.data.monthIndex].num === 3) CF.State.completeEvent('m03_bamboo');
      CF.State.save();
    },

    catchBug(b) {
      const s = CF.State.data;
      if (b.caught || b.fleeTimer > 0) return;
      if (!s.upgrades.bug_net) { CF.UI.toast('需要「竹柄捕蟲網」才能捕蟲（於駄菓子屋購買）'); return; }
      if (!CF.State.spendStamina(3)) return this.warnTired();
      this.startChore({
        tool: 'bug_net', shortLabel: '揮網中', sfx: 'net', particleColor: '#ffe680',
        tx: b.x, ty: b.y, duration: 0.42,
        onComplete: () => {
          if (b.caught) return;
          b.caught = true;
          const it = CF.ITEMS[b.itemId];
          CF.State.addItem(b.itemId, 1);
          s.stats.bugsCaught += 1;
          this.spawnBurst(b.x, b.y, '#ffe680', 14);
          this.spawnFloatingText(`捕獲 ${it.name}！`, b.x, b.y - 12, '#fff29e');
          if (CF.MONTHS[s.monthIndex].num === 7) CF.State.completeEvent('m07_tanabata');
          CF.State.save();
        }
      });
    },

    snapWildlife(w) {
      const s = CF.State.data;
      if (!s.crafted.camera) { CF.UI.toast('需先在土間木工作業台製作「復古底片相機」'); return; }
      const spriteMap = {
        photo_kingfisher: 'assets/wildlife_kingfisher.png',
        photo_tanuki: 'assets/wildlife_tanuki.png',
        photo_owl: 'assets/wildlife_owl.png'
      };
      CF.UI.openCameraViewfinder({
        photoId: w.photoId,
        name: w.name,
        icon: 'photo',
        spritePath: spriteMap[w.photoId],
        wildlifeRef: w
      });
    },

    completeCameraPhoto(subject, rating, perfect) {
      const s = CF.State.data;
      const month = CF.MONTHS[s.monthIndex];
      if (subject.wildlifeRef) subject.wildlifeRef.visible = false;
      const it = CF.ITEMS[subject.photoId];
      CF.State.addItem(subject.photoId, 1);
      s.stats.photosTaken += 1;
      if (!Array.isArray(s.photoAlbum)) s.photoAlbum = [];
      s.photoAlbum.push({ id: subject.photoId, name: it.name, icon: it.icon, year: s.year, monthNum: month.num, rating });
      if (s.photoAlbum.length > 48) s.photoAlbum = s.photoAlbum.slice(-48);
      if (perfect) s.coins += 15;
      this.cameraFlash = 1.0;
      CF.Audio.play('shutter');
      this.spawnFloatingText(`${rating}！${it.name}${perfect ? ' +15文' : ''}`, s.player.x, s.player.y - 34, '#ffffff');
      CF.UI.toast(`已收入寫真冊：${it.name}（${rating}${perfect ? '，特寫加獎 +15文' : ''}）`);
      if (month.num === 11) CF.State.completeEvent('m11_momiji');
      if (month.num === 6 && subject.photoId === 'photo_hydrangea') CF.State.completeEvent('m06_hydrangea');
      CF.State.save();
      CF.UI.refreshHUD();
    },

    interactHydrangea() {
      const s = CF.State.data;
      if (s.crafted.camera) {
        CF.UI.openCameraViewfinder({
          photoId: 'photo_hydrangea',
          name: '梅雨繡球花',
          icon: 'photo',
          spritePath: 'assets/prop_hydrangea_bloom.png'
        });
        return;
      }
      CF.Audio.play('harvest');
      CF.UI.toast('梅雨季的藍紫繡球花正悄悄盛開（帶上底片相機還能拍成寫真！）');
      if (CF.MONTHS[s.monthIndex].num === 6) CF.State.completeEvent('m06_hydrangea');
      CF.State.save();
    },

    doSetsubun() {
      const s = CF.State.data;
      s.setsubunDone = true;
      CF.Audio.play('restore');
      this.spawnBurst(s.player.x, s.player.y - 8, '#f5d98e', 24);
      this.spawnFloatingText('鬼は外、福は内！節分招福', s.player.x, s.player.y - 36, '#ffe58f');
      CF.UI.toast('二月節分撒豆驅邪完成！獲得新春福錢 +30 文');
      s.coins += 30;
      CF.State.completeEvent('m02_irori');
      CF.State.save();
      CF.UI.refreshHUD();
    },

    celebrateKoinobori() {
      CF.Audio.play('restore');
      this.spawnBurst(29.5 * TILE, 13.5 * TILE, '#69bfe8', 20);
      this.spawnFloatingText('端午鯉魚旗迎風高揚！', 29.5 * TILE, 12.6 * TILE, '#fff2ad');
      CF.State.completeEvent('m05_koinobori');
      CF.State.save();
    },

    roastAtBonfire() {
      const s = CF.State.data;
      const hasSp = CF.State.getCount('sweetpotato') > 0;
      if (hasSp && !CF.State.spendStamina(2)) return this.warnTired();
      this.startChore({
        tool: 'cook', shortLabel: '落葉烤地瓜', sfx: 'cook', particleColor: '#ff9d3b',
        tx: 28.8 * TILE, ty: 16.4 * TILE, duration: 0.85,
        onComplete: () => {
          if (hasSp) {
            CF.State.addItem('sweetpotato', -1);
            CF.State.addItem('yakiimo', 1);
            this.spawnFloatingText('香噴噴炭火烤地瓜！', 28.8 * TILE, 15.2 * TILE, '#ffd27d');
            CF.UI.toast('用庭院落葉焚火烤出了熱呼呼的「炭火烤地瓜」！');
          } else if (!s.dailyFlags.warmedBonfire) {
            s.dailyFlags.warmedBonfire = true;
            CF.State.recoverStamina(8);
            this.spawnFloatingText('秋日落葉焚火暖手 +8體力', 28.8 * TILE, 15.2 * TILE, '#ffd27d');
            CF.UI.toast('十月落葉焚火香氣撲鼻（帶著紅薯來還能直接烤出烤地瓜！）');
          } else {
            this.spawnFloatingText('焚火暖意融融（今日已取暖）', 28.8 * TILE, 15.2 * TILE, '#ffe3a8');
            CF.UI.toast('帶著金黃地瓜來焚火堆即可現場烤出「炭火烤地瓜」！');
          }
          CF.State.completeEvent('m10_harvest');
          CF.State.save();
        }
      });
    },

    interactFarmPlot(plot) {
      const s = CF.State.data;
      const month = CF.MONTHS[s.monthIndex];
      if (plot.cropId) {
        const crop = CF.CROPS[plot.cropId];
        if (plot.growth >= crop.days) {
          this.startChore({
            tool: crop.itemId === 'rice' ? 'sickle' : 'hand', shortLabel: '收成中', sfx: 'harvest',
            particleColor: crop.color, tx: plot.x * TILE + 16, ty: plot.y * TILE + 16, duration: 0.55,
            onComplete: () => {
              CF.State.addItem(crop.itemId, 1);
              s.stats.cropsHarvested += 1;
              let bonusMsg = '';
              if (s.tanabataWish === 'harvest' && Math.random() < 0.45) {
                CF.State.addItem(crop.itemId, 1);
                bonusMsg = '（七夕豐收＋1！）';
              }
              plot.cropId = null; plot.growth = 0;
              this.shakeTimer = 0.1;
              this.spawnBurst(plot.x * TILE + 16, plot.y * TILE + 16, crop.color, 14);
              this.spawnFloatingText(`收成 ${crop.name}！${bonusMsg}`, plot.x * TILE + 16, plot.y * TILE, '#fff099');
              if (crop.itemId === 'rice') CF.UI.toast('收到帶殼稻穗！帶回土間石臼脫穀就能碾成白米');
              if (month.num === 10) CF.State.completeEvent('m10_harvest');
              CF.State.save();
            }
          });
          return;
        }
        if (!plot.watered) {
          if (s.water <= 0) { CF.UI.toast('水壺空了，請去庭院古井打水'); return; }
          if (!CF.State.spendStamina(2)) return this.warnTired();
          this.startChore({
            tool: 'watering_can', shortLabel: '澆水中', sfx: 'water', particleColor: '#6ec8eb',
            tx: plot.x * TILE + 16, ty: plot.y * TILE + 16, duration: 0.52,
            onComplete: () => {
              s.water -= 1;
              plot.watered = true;
              this.spawnBurst(plot.x * TILE + 16, plot.y * TILE + 16, '#8ce0ff', 10);
              CF.State.save();
            }
          });
        }
        return;
      }

      if (!plot.tilled) {
        if (!CF.State.spendStamina(4)) return this.warnTired();
        this.startChore({
          tool: 'hoe', shortLabel: '翻土中', sfx: 'dig', particleColor: '#8a5d36',
          tx: plot.x * TILE + 16, ty: plot.y * TILE + 16, duration: 0.65,
          onComplete: () => {
            plot.tilled = true;
            if (s.weather === 'rain') plot.watered = true;
            CF.State.save();
          }
        });
        return;
      }

      const slot = CF.UI.getSelectedSlot();
      const seedId = (slot && slot.type === 'item' && CF.ITEMS[slot.id].category === 'seed') ? slot.id : this.findBestSeed();
      if (!seedId || CF.State.getCount(seedId) <= 0) { CF.UI.toast('行囊裡沒有種子了，過橋去駄菓子屋買吧'); return; }
      const seedItem = CF.ITEMS[seedId];
      if (!seedItem.seasons.includes(month.season)) { CF.UI.toast(`${seedItem.name} 不適合在${month.seasonName}季播種`); return; }

      CF.State.addItem(seedId, -1);
      plot.cropId = seedItem.cropId;
      plot.growth = 0;
      CF.Audio.play('dig');
      this.spawnBurst(plot.x * TILE + 16, plot.y * TILE + 16, '#8fd16a', 10);
      this.spawnFloatingText(`播種 ${CF.CROPS[plot.cropId].name}`, plot.x * TILE + 16, plot.y * TILE, '#c8f5a6');
      CF.State.save();
    },

    repairHouse() {
      if (CF.State.getCount('wood') < 2 || CF.State.getCount('washi_paper') < 1) {
        CF.UI.toast('修繕屋頂與障子門需要：2 杉木柴火＋1 手漉和紙');
        return;
      }
      const hr = CF.World.stations.houseRepair;
      this.startChore({
        tool: 'hammer', shortLabel: '修繕中', sfx: 'hammer', particleColor: '#f5e8cc',
        tx: hr.x * TILE, ty: hr.y * TILE, duration: 1.15,
        onComplete: () => {
          CF.State.addItem('wood', -2);
          CF.State.addItem('washi_paper', -1);
          CF.State.data.homeTier = Math.max(CF.State.data.homeTier || 1, 2);
          this.shakeTimer = 0.16;
          CF.State.completeRestoration('repair_house');
          this.spawnBurst(hr.x * TILE, (hr.y - 0.4) * TILE, '#fff5cc', 24);
        }
      });
    },

    interactHearth() {
      const s = CF.State.data;
      const km = CF.HOUSE_STATIONS.kamado;
      if (!s.restorations.light_hearth) {
        if (CF.State.getCount('wood') < 2) { CF.UI.toast('點燃土間竈門需要 2 份杉木柴火'); return; }
        this.startChore({
          tool: 'cook', shortLabel: '生火中', sfx: 'cook', particleColor: '#ff9d3b',
          tx: km.x * TILE, ty: km.y * TILE, duration: 0.9,
          onComplete: () => {
            CF.State.addItem('wood', -2);
            s.hearthFuel = Math.min(s.maxHearthFuel, Math.max(s.hearthFuel, 5));
            CF.State.completeRestoration('light_hearth');
            this.spawnBurst(km.x * TILE, km.y * TILE, '#ffb74d', 20);
            CF.UI.toast('竈門與圍爐裏燃起暖火！記得幫旁邊的水甕倒滿山泉就能烹煮熱食！');
          }
        });
        return;
      }
      CF.UI.openCooking();
    },

    interactWaterJar() {
      const s = CF.State.data;
      const wj = CF.HOUSE_STATIONS.waterJar;
      if (s.kamadoWater >= s.maxKamadoWater) {
        CF.UI.toast(`土間水甕已裝滿山泉水（${s.kamadoWater}/${s.maxKamadoWater}），可直接至竈門料理！`);
        return;
      }
      if (s.water <= 0) {
        CF.UI.toast('水壺空了，請先到庭院古井汲水再倒入土間水甕');
        return;
      }
      this.startChore({
        tool: 'watering_can', shortLabel: '倒水中', sfx: 'water', particleColor: '#7ad6f5',
        tx: wj.x * TILE, ty: wj.y * TILE, duration: 0.55,
        onComplete: () => {
          s.water = Math.max(0, s.water - 1);
          s.kamadoWater = Math.min(s.maxKamadoWater, s.kamadoWater + 3);
          s.kamadoWaterFilled = s.kamadoWater > 0;
          this.spawnFloatingText(`水甕山泉 ${s.kamadoWater}/${s.maxKamadoWater}`, wj.x * TILE, (wj.y - 0.8) * TILE, '#9ee8ff');
          CF.UI.toast(`已將古井清泉倒入土間水甕（${s.kamadoWater}/${s.maxKamadoWater}）`);
          CF.State.save();
        }
      });
    },

    interactWell() {
      const s = CF.State.data;
      if (!s.restorations.repair_well) {
        if (CF.State.getCount('wood') < 2) { CF.UI.toast('修繕古井轆轤需要 2 份杉木柴火'); return; }
        this.startChore({
          tool: 'hammer', shortLabel: '修井中', sfx: 'hammer', particleColor: '#d4a674',
          tx: 21.5 * TILE, ty: 18.0 * TILE, duration: 0.95,
          onComplete: () => {
            CF.State.addItem('wood', -2);
            s.water = s.maxWater;
            CF.State.completeRestoration('repair_well');
          }
        });
        return;
      }
      this.startChore({
        tool: 'watering_can', shortLabel: '打水中', sfx: 'water', particleColor: '#7ad6f5',
        tx: 21.5 * TILE, ty: 18.0 * TILE, duration: 0.58,
        onComplete: () => {
          s.water = s.maxWater;
          this.spawnFloatingText('水壺補滿！', 21.5 * TILE, 17.0 * TILE, '#9ee8ff');
          CF.State.save();
        }
      });
    },

    interactPond() {
      if (CF.State.getCount('wood') < 3 || CF.State.getCount('stone') < 2) {
        CF.UI.toast('開鑿整修錦鯉池需要：3 杉木柴火＋2 溪谷石塊');
        return;
      }
      this.startChore({
        tool: 'hammer', shortLabel: '開鑿中', sfx: 'hammer', particleColor: '#7ad6f5',
        tx: 26 * TILE, ty: 18.5 * TILE, duration: 1.15,
        onComplete: () => {
          CF.State.addItem('wood', -3);
          CF.State.addItem('stone', -2);
          CF.State.data.pondKoi.push({ color: '#e64732', size: 1 });
          CF.State.completeRestoration('restore_pond');
          this.spawnBurst(26 * TILE, 18.5 * TILE, '#9ee8ff', 24);
        }
      });
    },

    releaseKoi() {
      const isGold = CF.State.getCount('koi_gold') > 0;
      const id = isGold ? 'koi_gold' : 'koi_red';
      CF.State.addItem(id, -1);
      CF.State.data.pondKoi.push({ color: isGold ? '#f7c531' : '#e64732', size: 1 });
      CF.Audio.play('water');
      CF.UI.toast(`放流${CF.ITEMS[id].name}！池塘現有 ${CF.State.data.pondKoi.length} 尾錦鯉`);
      CF.State.save();
    },

    feedKoi() {
      CF.State.addItem('koi_food', -1);
      CF.State.data.pondKoi.forEach((k) => { k.size = Math.min(3, (k.size || 1) + 1); });
      CF.Audio.play('water');
      this.spawnFloatingText('錦鯉長大了！', 26 * TILE, 17.5 * TILE, '#ffe794');
      CF.State.save();
    },

    admirePond() {
      const s = CF.State.data;
      CF.Audio.play('water');
      if (!s.dailyFlags.admiredPond) {
        s.dailyFlags.admiredPond = true;
        CF.State.recoverStamina(5);
        this.spawnFloatingText('悠閒賞魚 +5體力', 26 * TILE, 17.5 * TILE, '#a8ecff');
        CF.State.save();
      } else {
        this.spawnFloatingText('錦鯉悠游（今日已歇息）', 26 * TILE, 17.5 * TILE, '#d6f4ff');
      }
    },

    repairBridge() {
      if (CF.State.getCount('wood') < 3) { CF.UI.toast('修復通往青葉村的木橋需要 3 份杉木柴火'); return; }
      this.startChore({
        tool: 'hammer', shortLabel: '修橋中', sfx: 'hammer', particleColor: '#d49a62',
        tx: 23.5 * TILE, ty: 24.8 * TILE, duration: 1.15,
        onComplete: () => {
          CF.State.addItem('wood', -3);
          this.shakeTimer = 0.18;
          CF.State.completeRestoration('repair_bridge');
          CF.UI.toast('村橋修好了！過河就能拜訪駄菓子屋婆婆、行商大叔與村長！');
        }
      });
    },

    interactDog() {
      const s = CF.State.data;
      if (!s.dog.adopted) {
        const treats = ['grilled_ayu', 'onigiri', 'yamame', 'ayu', 'carp', 'iwana', 'salmon', 'wakasagi'];
        const found = treats.find((id) => CF.State.getCount(id) > 0);
        if (!found) {
          CF.Audio.play('bark');
          CF.UI.openDialogue('shiba', '紙箱裡的小柴犬', '嗚嗚……（圓滾滾的小柴犬縮在紙箱裡，看起來餓壞了。拿飯糰或溪魚餵牠吧！）');
          return;
        }
        CF.State.addItem(found, -1);
        s.dog.adopted = true;
        s.dog.affection = 1;
        CF.Audio.play('bark');
        CF.State.completeRestoration('adopt_shiba');
        CF.UI.openDialogue('shiba', '柴犬「小豆」', `汪汪！（小柴犬開心地吃掉 ${CF.ITEMS[found].name}，搖著尾巴繫上紅領巾，從今以後就是你的家人了！）`);
        return;
      }
      CF.Audio.play('bark');
      if (!s.dog.pettedToday) {
        s.dog.pettedToday = true;
        s.dog.affection = Math.min(5, (s.dog.affection || 0) + 1);
        CF.State.recoverStamina(10);
        if (s.dog.affection >= 3) {
          CF.State.addItem('wood', 1);
          this.spawnFloatingText('汪！小豆叼來 1 杉木 +10體力', s.dog.x, s.dog.y - 28, '#ffb3c1');
          CF.UI.toast(`小豆親密度 ♥${s.dog.affection}/5！開心地叼來 1 份杉木柴火送你！`);
        } else {
          this.spawnFloatingText(`汪！♥${s.dog.affection} +10體力`, s.dog.x, s.dog.y - 24, '#ffb3c1');
        }
      } else {
        this.spawnFloatingText('汪汪！', s.dog.x, s.dog.y - 24, '#ffb3c1');
      }
      this.spawnBurst(s.dog.x, s.dog.y - 12, '#ff6b81', 10);
      CF.State.save();
    },

    interactCat() {
      const s = CF.State.data;
      if (!s.cat.befriended) {
        const treats = ['grilled_ayu', 'yamame', 'ayu', 'carp', 'iwana', 'salmon', 'wakasagi'];
        const found = treats.find((id) => CF.State.getCount(id) > 0);
        if (!found) {
          CF.Audio.play('meow');
          CF.UI.openDialogue('cat', '青葉村三花貓「小花」', '喵嗚～（三花貓歪著頭輕蹭你的褲腳，圓眼睛盯著清溪方向，看來很想吃新鮮溪魚或烤香魚呢！）');
          return;
        }
        CF.State.addItem(found, -1);
        s.cat.befriended = true;
        s.cat.affection = 1;
        CF.Audio.play('meow');
        CF.State.completeRestoration('befriend_cat');
        CF.UI.openDialogue('cat', '三花貓「小花」', `喵嗚～！（小花滿足地吃掉 ${CF.ITEMS[found].name}，開心地發出呼嚕聲！下個月起牠就會常來古民家緣廊散步打盹喔！）`);
        return;
      }
      CF.Audio.play('meow');
      if (!s.cat.pettedToday) {
        s.cat.pettedToday = true;
        s.cat.affection = Math.min(5, (s.cat.affection || 0) + 1);
        CF.State.recoverStamina(8);
        if (s.cat.affection >= 3) {
          s.coins += 20;
          this.spawnFloatingText('喵～小花招財 +20文 +8體力', s.cat.x, s.cat.y - 26, '#ffd6e0');
          CF.UI.toast(`小花親密度 ♥${s.cat.affection}/5！帶來了幸運招財 +20 文！`);
        } else {
          this.spawnFloatingText(`喵～ ♥${s.cat.affection} +8體力`, s.cat.x, s.cat.y - 22, '#ffd6e0');
        }
      } else {
        this.spawnFloatingText('呼嚕呼嚕', s.cat.x, s.cat.y - 22, '#ffd6e0');
      }
      CF.State.save();
    },

    interactShrine() {
      const s = CF.State.data;
      const month = CF.MONTHS[s.monthIndex];
      CF.Audio.play('bell');
      s.stats.shrineVisits += 1;
      this.spawnBurst(6.8 * TILE, 6.2 * TILE, '#ffe082', 16);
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
        if (!s.dailyFlags.prayedShrine) {
          s.dailyFlags.prayedShrine = true;
          CF.State.recoverStamina(12);
          this.spawnFloatingText('搖鈴參拜 +12體力', 6.8 * TILE, 5.5 * TILE, '#ffe794');
        } else {
          this.spawnFloatingText('虔誠參拜（今日已祈福）', 6.8 * TILE, 5.5 * TILE, '#fff3c4');
        }
        CF.State.save();
      }
    },

    ringTempleBell() {
      const s = CF.State.data;
      const month = CF.MONTHS[s.monthIndex];
      s.bellSwing = 1.6;
      this.shakeTimer = 0.22;
      CF.Audio.play('gong');
      this.spawnBurst(12.2 * TILE, 5.6 * TILE, '#ffe699', 18);
      if (month.num === 12) {
        s.joyaStrikes = Math.min(3, (s.joyaStrikes || 0) + 1);
        const chants = ['', '一響除舊（1/3）…', '二響祈安（2/3）…', '三響迎春！除夕梵鐘祈願圓滿！'];
        this.spawnFloatingText(chants[s.joyaStrikes], 12.2 * TILE, 4.8 * TILE, '#fff3b8');
        if (s.joyaStrikes >= 3) {
          if (CF.State.completeEvent('m12_joya')) {
            s.coins += 50;
            CF.UI.toast('除夕三響梵鐘圓滿！獲得迎春賀禮 +50 文');
          }
        } else {
          CF.UI.toast(`除夕梵鐘第 ${s.joyaStrikes}/3 響，共敲滿 3 響完成歲末祈願！`);
        }
      } else {
        this.spawnFloatingText('嗡——山丘梵鐘迴盪山谷', 12.2 * TILE, 4.8 * TILE, '#fff3b8');
      }
      CF.State.save();
      CF.UI.refreshHUD();
    },

    sitScenic(spot) {
      const s = CF.State.data;
      const month = CF.MONTHS[s.monthIndex];
      // September Tsukimi requires evening moonrise — offer to wait peacefully until dusk if currently daytime!
      if (month.num === 9 && s.timeMinutes < 960 && spot !== 'festival') {
        CF.UI.openDialogue('village_head', '十五夜月見', '現在天色尚亮，十五夜的滿月會在傍晚升起並倒映在清溪上。要在緣廊泡壺茶、靜靜等到月出嗎？', [
          {
            label: '靜候滿月升起賞月', primary: true,
            onClick: () => {
              CF.UI.closeDialogue();
              s.timeMinutes = 1110;
              this.sitScenic(spot);
            }
          },
          { label: '稍後再來', onClick: () => CF.UI.closeDialogue() }
        ]);
        return;
      }

      s.player.sitting = true;
      s.player.dir = 'down';
      const canRecover = !s.dailyFlags.satScenic;
      const recoverAmt = (spot === 'engawa' && s.upgrades.tea_set) ? 25 : (spot === 'engawa' && s.upgrades.kotatsu) ? 18 : 12;
      if (canRecover) {
        s.dailyFlags.satScenic = true;
        CF.State.recoverStamina(recoverAmt);
      }
      const stamTag = canRecover ? ` +${recoverAmt}體力${spot === 'engawa' && s.upgrades.tea_set ? '（茶道香茗）' : ''}` : '（今日已歇息）';
      CF.Audio.play('harvest');

      if (spot === 'festival' && month.num === 8) {
        s.timeMinutes = Math.max(s.timeMinutes, 1140);
        for (let i = 0; i < 4; i++) this.scheduleTimeout(() => this.launchFirework(), i * 380);
        CF.State.completeEvent('m08_festival');
        CF.UI.toast('八月夏祭夜空煙火大會燦爛綻放！');
      } else if (month.num === 4) {
        this.spawnBurst(s.player.x, s.player.y - 24, '#ffd1e3', 18);
        CF.State.completeEvent('m04_hanami');
        this.spawnFloatingText(`櫻花野餐花見${stamTag}`, s.player.x, s.player.y - 36, '#ffd1e3');
      } else if (month.num === 9) {
        CF.State.completeEvent('m09_tsukimi');
        this.spawnFloatingText(`十五夜滿月月見${stamTag}`, s.player.x, s.player.y - 36, '#fff2ad');
      } else {
        this.spawnFloatingText(`靜享${month.title}${stamTag}`, s.player.x, s.player.y - 36, '#d6ffbf');
      }
      CF.State.save();
    },

    // --- Authentic Stardew Valley Vertical Fishing Minigame ---

    rollSeasonalFish() {
      const s = CF.State.data;
      const month = CF.MONTHS[s.monthIndex];
      const pool = (CF.SEASONAL_FISH && CF.SEASONAL_FISH[month.season]) || CF.SEASONAL_FISH.spring;
      let totalW = 0;
      const rareMult = (s.tanabataWish === 'fishing' ? 1.6 : 1) * (s.upgrades.bamboo_rod ? 1.45 : 1);
      pool.forEach((e) => { totalW += (e.id === 'koi_red' || e.id === 'koi_gold') ? e.weight * rareMult : e.weight; });
      let roll = Math.random() * totalW;
      let fishId = pool[0].id;
      for (let i = 0; i < pool.length; i++) {
        const w = (pool[i].id === 'koi_red' || pool[i].id === 'koi_gold') ? pool[i].weight * rareMult : pool[i].weight;
        roll -= w;
        if (roll <= 0) { fishId = pool[i].id; break; }
      }
      const profiles = {
        wakasagi: { pattern: 'smooth', speed: 0.36, agility: 1.5, drain: 0.13 },
        ayu:      { pattern: 'smooth', speed: 0.44, agility: 1.35, drain: 0.14 },
        carp:     { pattern: 'smooth', speed: 0.48, agility: 1.25, drain: 0.145 },
        yamame:   { pattern: 'mixed',  speed: 0.62, agility: 1.05, drain: 0.155 },
        salmon:   { pattern: 'mixed',  speed: 0.68, agility: 0.95, drain: 0.16 },
        iwana:    { pattern: 'dart',   speed: 0.84, agility: 0.78, drain: 0.17 },
        koi_red:  { pattern: 'dart',   speed: 0.88, agility: 0.72, drain: 0.175 },
        koi_gold: { pattern: 'boss',   speed: 1.02, agility: 0.62, drain: 0.185 }
      };
      return { fishId, profile: profiles[fishId] || profiles.ayu };
    },

    startFishing() {
      if (!CF.State.spendStamina(5)) return this.warnTired();
      const s = CF.State.data;
      s.player.dir = 'down';
      this.fishHolding = false;
      const rolled = this.rollSeasonalFish();
      const hasTreasure = Math.random() < 0.28;
      s.fishing = {
        active: true,
        state: 'waiting', // waiting -> bite -> reeling
        waitTimer: 1.0 + Math.random() * 1.4,
        biteTimer: 2.4,
        bobberX: 16.5 * TILE + (Math.random() * 14 - 7),
        bobberY: 26.5 * TILE,
        // Stardew vertical bar state (0 = bottom, 1 = top)
        fishId: rolled.fishId,
        profile: rolled.profile,
        barHeight: s.upgrades.bamboo_rod ? 0.36 : 0.28,
        barPos: 0.12,
        barVel: 0,
        fishPos: 0.32,
        fishTarget: 0.52,
        fishTimer: 0.8,
        progress: 0.28,
        catching: false,
        tickTimer: 0,
        hasTreasure,
        treasurePos: 0.22 + Math.random() * 0.56,
        treasureProgress: 0,
        treasureCaught: false
      };
      CF.Audio.play('cast');
      CF.UI.updateActionFAB(null, null);
      CF.UI.updateFishingUI(s.fishing);
    },

    handleFishingPress() {
      const f = CF.State.data.fishing;
      if (!f || !f.active) return;
      if (f.state === 'waiting') {
        CF.UI.toast('魚兒還沒咬鉤，看見驚嘆號「！」再拉竿！');
        this.cancelFishing();
        return;
      }
      if (f.state === 'bite') {
        f.state = 'reeling';
        f.barPos = Math.max(0, Math.min(1 - f.barHeight, f.fishPos - f.barHeight * 0.45));
        f.barVel = 0.25;
        CF.Audio.play('bite');
        this.spawnBurst(f.bobberX, f.bobberY, '#bfefff', 14);
        CF.UI.updateFishingUI(f);
      }
    },

    reelFishing() {
      this.handleFishingPress();
    },

    updateFishing(dt) {
      const s = CF.State.data;
      const f = s.fishing;
      if (!f || !f.active) return;

      if (f.state === 'waiting') {
        f.waitTimer -= dt;
        if (f.waitTimer <= 0) {
          f.state = 'bite';
          f.biteTimer = 2.4;
          CF.Audio.play('bite');
          this.spawnBurst(f.bobberX, f.bobberY, '#ffffff', 12);
        }
        CF.UI.updateFishingUI(f);
        return;
      }

      if (f.state === 'bite') {
        f.biteTimer -= dt;
        if (f.biteTimer <= 0) {
          CF.UI.toast('魚兒咬鉤後游走了…');
          this.cancelFishing();
          return;
        }
        CF.UI.updateFishingUI(f);
        return;
      }

      // Phase 3: Stardew Valley Vertical Catch-Bar Physics!
      const holding = !!this.fishHolding;
      if (holding) {
        f.barVel += 2.65 * dt;
      } else {
        f.barVel -= 2.25 * dt;
      }
      f.barVel = Math.max(-1.55, Math.min(1.55, f.barVel));
      f.barPos += f.barVel * dt;

      // Soft bottom bounce & top clamp (iconic Stardew feel!)
      if (f.barPos <= 0) {
        f.barPos = 0;
        if (f.barVel < -0.22) f.barVel = -f.barVel * 0.34;
        else f.barVel = 0;
      } else if (f.barPos >= 1 - f.barHeight) {
        f.barPos = 1 - f.barHeight;
        if (f.barVel > 0) f.barVel = 0;
      }

      // Species-specific Fish AI movement
      const prof = f.profile;
      f.fishTimer -= dt;
      if (f.fishTimer <= 0 || Math.abs(f.fishTarget - f.fishPos) < 0.03) {
        if (prof.pattern === 'smooth') {
          f.fishTarget = Math.max(0.08, Math.min(0.92, f.fishPos + (Math.random() - 0.5) * 0.45));
          f.fishTimer = prof.agility * (0.7 + Math.random() * 0.8);
        } else if (prof.pattern === 'mixed') {
          f.fishTarget = 0.08 + Math.random() * 0.84;
          f.fishTimer = prof.agility * (0.55 + Math.random() * 0.85);
        } else {
          // dart / boss: sharper vertical leaps across the column
          const leap = (Math.random() > 0.5 ? 1 : -1) * (0.28 + Math.random() * 0.45);
          f.fishTarget = Math.max(0.06, Math.min(0.94, f.fishPos + leap));
          if (Math.abs(f.fishTarget - f.fishPos) < 0.14) f.fishTarget = f.fishPos > 0.5 ? 0.14 : 0.86;
          f.fishTimer = prof.agility * (0.45 + Math.random() * 0.65);
        }
      }
      const diff = f.fishTarget - f.fishPos;
      const maxStep = prof.speed * dt;
      f.fishPos += Math.sign(diff) * Math.min(Math.abs(diff), maxStep);
      f.fishPos = Math.max(0.05, Math.min(0.95, f.fishPos));

      // Overlap check (with small forgiving 0.025 margin for crisp tactile feel)
      const inBar = f.fishPos >= (f.barPos - 0.028) && f.fishPos <= (f.barPos + f.barHeight + 0.028);
      f.catching = inBar;
      if (inBar) {
        f.progress = Math.min(1, f.progress + 0.27 * dt);
        f.tickTimer += dt;
        if (f.tickTimer >= 0.26) {
          f.tickTimer = 0;
          CF.Audio.play('ui');
        }
      } else {
        const drainRate = prof.drain * (s.upgrades.bamboo_rod ? 0.82 : 1.0);
        f.progress = Math.max(0, f.progress - drainRate * dt);
      }

      // Bonus Treasure Chest tracking
      if (f.hasTreasure && !f.treasureCaught) {
        const inChest = f.treasurePos >= (f.barPos - 0.02) && f.treasurePos <= (f.barPos + f.barHeight + 0.02);
        if (inChest) {
          f.treasureProgress = Math.min(1, f.treasureProgress + 0.44 * dt);
          if (f.treasureProgress >= 1) {
            f.treasureCaught = true;
            CF.Audio.play('bell');
            this.spawnBurst(f.bobberX, f.bobberY, '#ffe26a', 14);
          }
        } else {
          f.treasureProgress = Math.max(0, f.treasureProgress - 0.16 * dt);
        }
      }

      CF.UI.updateFishingUI(f);

      if (f.progress >= 1) {
        this.completeFishingCatch(f);
      } else if (f.progress <= 0) {
        CF.UI.toast('魚兒掙脫魚線游走了！');
        this.cancelFishing();
      }
    },

    completeFishingCatch(f) {
      const s = CF.State.data;
      const fishId = f.fishId;
      const item = CF.ITEMS[fishId];
      const minCm = item.minCm || 16;
      const maxCm = item.maxCm || 36;
      const luckBoost = (s.tanabataWish === 'fishing' ? 0.18 : 0) + (s.upgrades.bamboo_rod ? 0.15 : 0);
      const sizeCm = Number((minCm + Math.min(1, Math.random() + luckBoost) * (maxCm - minCm)).toFixed(1));
      if (!s.fishRecords) s.fishRecords = {};
      const isRecord = !s.fishRecords[fishId] || sizeCm > s.fishRecords[fishId];
      if (isRecord) s.fishRecords[fishId] = sizeCm;

      CF.State.addItem(fishId, 1);
      s.stats.fishCaught += 1;
      let bonusText = '';
      if (f.treasureCaught) {
        const bonusCoins = 25 + Math.floor(Math.random() * 21);
        s.coins += bonusCoins;
        CF.State.addItem('koi_food', 1);
        bonusText = ` ＋ 寶箱 ${bonusCoins}文與錦鯉飼料！`;
      }
      CF.Audio.play('catch');
      this.shakeTimer = 0.16;
      this.spawnBurst(f.bobberX, f.bobberY, '#9ee8ff', 20);
      this.spawnFloatingText(`釣起 ${item.name} ${sizeCm}cm！`, s.player.x, s.player.y - 36, '#9ee8ff');
      CF.UI.toast(`釣起 ${sizeCm}cm 的「${item.name}」${isRecord ? '（新紀錄！）' : ''}${bonusText}`);
      CF.State.save();
      this.cancelFishing();
    },

    cancelFishing() {
      this.fishHolding = false;
      CF.State.data.fishing = { active: false };
      CF.UI.updateFishingUI(CF.State.data.fishing);
      CF.UI.refreshHUD();
      CF.UI.renderQuickbar();
    },

    sleepUntilNextDay() {
      this.clearTimers();
      if (CF.State.data) CF.State.data.activeChore = null;
      this.movePath = null; this.moveTarget = null;
      CF.Audio.play('sleep');
      this.fadeDir = 1;
      this.fadeCallback = () => {
        const res = CF.State.advanceDay();
        const month = res.month;
        const part = CF.DAY_PARTS[res.dayPart] || '上旬';
        this.particles = [];
        this.fireworks = [];
        this.seedAmbientParticles();
        this.updateZoomForScene();
        this.snapCamera();
        CF.UI.refreshHUD();
        CF.UI.renderQuickbar();
        CF.UI.toast(`早安！【第 ${CF.State.data.year} 年・${month.num}月 ${part}（${month.jp}）】${res.monthChanged ? month.title : '清新的一天'}`);
      };
    },

    sleepUntilNextMonth() {
      this.clearTimers();
      if (CF.State.data) CF.State.data.activeChore = null;
      this.movePath = null; this.moveTarget = null;
      CF.Audio.play('sleep');
      this.fadeDir = 1;
      this.fadeCallback = () => {
        const month = CF.State.advanceMonth();
        this.particles = [];
        this.fireworks = [];
        this.seedAmbientParticles();
        this.updateZoomForScene();
        this.snapCamera();
        CF.UI.refreshHUD();
        CF.UI.renderQuickbar();
        CF.UI.toast(`迎來【第 ${CF.State.data.year} 年・${month.num}月 ${month.jp}】${month.title}`);
      };
    },

    warnTired() { CF.UI.toast('體力不足！吃料理、坐緣廊或回和室就寢吧'); },

    // --- Fireworks & Particles ---

    launchFirework() {
      CF.Audio.play('firework');
      const cx = this.viewW * (0.2 + Math.random() * 0.6);
      const cy = this.viewH * (0.14 + Math.random() * 0.28);
      const colors = ['#ff6b6b', '#ffd93d', '#6bcbff', '#ff9ff3', '#7bed9f'];
      const col = colors[Math.floor(Math.random() * colors.length)];
      for (let i = 0; i < 26; i++) {
        const ang = (Math.PI * 2 * i) / 26;
        const spd = 45 + Math.random() * 68;
        this.fireworks.push({ x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 1.25, maxLife: 1.25, color: col });
      }
    },

    updateFireworks(dt) {
      for (let i = this.fireworks.length - 1; i >= 0; i--) {
        const fw = this.fireworks[i];
        fw.x += fw.vx * dt; fw.y += fw.vy * dt; fw.vy += 42 * dt; fw.life -= dt;
        if (fw.life <= 0) this.fireworks.splice(i, 1);
      }
    },

    seedAmbientParticles() {
      for (let i = 0; i < 46; i++) this.particles.push(this.makeSeasonParticle(true));
    },

    makeSeasonParticle(randomY) {
      const month = CF.MONTHS[CF.State.data.monthIndex];
      return {
        ambient: true, kind: month.particle,
        x: Math.random() * CF.MAP_W * TILE,
        y: randomY ? Math.random() * CF.MAP_H * TILE : -12,
        vx: month.particle === 'firefly' ? (Math.random() - 0.5) * 22 : -14 - Math.random() * 20,
        vy: month.particle === 'firefly' ? (Math.random() - 0.5) * 16 : 16 + Math.random() * 22,
        phase: Math.random() * Math.PI * 2,
        size: month.particle === 'snow' ? 3 : 4
      };
    },

    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 28 + Math.random() * 48;
        this.particles.push({
          ambient: false, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 22,
          life: 0.45 + Math.random() * 0.25, maxLife: 0.7, color, size: 3 + Math.floor(Math.random() * 2)
        });
      }
    },

    spawnFloatingText(text, x, y, color) {
      this.floatingTexts.push({ text, x, y, color: color || '#fff9e0', life: 1.45, maxLife: 1.45 });
    },

    updateParticles(dt) {
      const month = CF.MONTHS[CF.State.data.monthIndex];
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        if (pt.ambient) {
          pt.kind = month.particle;
          pt.x += (pt.vx + Math.sin(this.timeSec * 2 + pt.phase) * 12) * dt;
          pt.y += pt.vy * dt;
          if (pt.y > CF.MAP_H * TILE + 12 || pt.x < -16 || pt.x > CF.MAP_W * TILE + 16 || pt.y < -18) {
            this.particles[i] = this.makeSeasonParticle(pt.kind === 'firefly');
          }
        } else {
          pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 85 * dt; pt.life -= dt;
          if (pt.life <= 0) this.particles.splice(i, 1);
        }
      }
    },

    updateFloatingTexts(dt) {
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.y -= 22 * dt; ft.life -= dt;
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
      const inHouse = s.scene === 'house';
      ctx.fillStyle = inHouse ? '#18130f' : '#1b2419';
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      // World Space
      ctx.save();
      ctx.scale(this.zoom, this.zoom);
      const sxShake = this.shakeTimer > 0 ? Math.sin(this.timeSec * 65) * 2.2 : 0;
      const syShake = this.shakeTimer > 0 ? Math.cos(this.timeSec * 55) * 1.8 : 0;
      ctx.translate(-Math.floor(this.camX) + sxShake, -Math.floor(this.camY) + syShake);

      CF.Renderer.drawWorld(ctx, s, this.camX, this.camY, this.viewW, this.viewH, this.zoom, this.timeSec);

      // Outdoor-only cloud shadows & rain splashes (never bleed inside the dedicated house scene!)
      if (!inHouse) {
        CF.Terrain.drawCloudShadows(ctx, this.timeSec, s.weather);
        CF.Terrain.drawRainSplashes(ctx, s, this.camX, this.camY, this.viewW, this.viewH, this.zoom, this.timeSec);
      }

      // Ambient & burst particles (suppress outdoor ambient petals/snow inside house!)
      const isEvening = s.timeMinutes >= 960;
      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        if (pt.ambient) {
          if (inHouse) continue;
          if (pt.kind === 'sakura') { ctx.fillStyle = '#ffd1e2'; ctx.fillRect(pt.x, pt.y, 4, 3); }
          else if (pt.kind === 'petal_green' || pt.kind === 'rain_leaf') { ctx.fillStyle = '#9be07b'; ctx.fillRect(pt.x, pt.y, 3, 3); }
          else if (pt.kind === 'maple') { ctx.fillStyle = pt.phase > 3 ? '#d94826' : '#eb8d2c'; ctx.fillRect(pt.x, pt.y, 4, 3); }
          else if (pt.kind === 'snow') { ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fillRect(pt.x, pt.y, 3, 3); }
          else if (pt.kind === 'firefly') {
            const g = (0.35 + 0.65 * Math.abs(Math.sin(this.timeSec * 3 + pt.phase))) * (isEvening ? 1 : 0.45);
            ctx.fillStyle = `rgba(215, 255, 120, ${g.toFixed(2)})`;
            ctx.fillRect(pt.x, pt.y, 4, 4);
          }
        } else {
          ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
          ctx.fillStyle = pt.color;
          ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
          ctx.globalAlpha = 1;
        }
      }
      ctx.restore();

      // Lighting & Weather: outdoor full day/night+rain vs indoor cozy evening amber warmth!
      if (inHouse) {
        if (s.timeMinutes >= 1060) {
          const t = Math.min(1, (s.timeMinutes - 1060) / 140);
          ctx.fillStyle = `rgba(22, 16, 28, ${(0.22 * t).toFixed(3)})`;
          ctx.fillRect(0, 0, this.viewW, this.viewH);
        }
      } else {
        CF.Terrain.drawLightingAndWeather(ctx, this.viewW, this.viewH, s, this.camX, this.camY, this.zoom, this.timeSec);
      }

      // Fireworks (outdoors only)
      if (!inHouse) {
        this.fireworks.forEach((fw) => {
          ctx.globalAlpha = Math.max(0, fw.life / fw.maxLife);
          ctx.fillStyle = fw.color;
          ctx.fillRect(fw.x, fw.y, 4, 4);
          ctx.globalAlpha = 1;
        });
      }

      // Clean World Overlays: NO permanent NPC/Pet name clutter!
      if (this.started && !CF.UI.dialogueOpen && !CF.UI.modalOpen) {
        const tgt = s.activeTarget;
        if (!inHouse) {
          const npcs = CF.World.getNpcPositions(s);
          const unclaimedCnt = CF.State.getUnclaimedVillageQuests().length;
          const targetingVH = tgt && tgt.shortLabel === '交談' && tgt.wx === npcs.villageHead.x;

          if ((unclaimedCnt > 0 || s.storyStep === 0) && !targetingVH) {
            const bob = Math.sin(this.timeSec * 4.5) * 3;
            const qx = Math.round((npcs.villageHead.x - this.camX) * this.zoom);
            const qy = Math.round((npcs.villageHead.y - 54 - this.camY) * this.zoom + bob);
            if (qx > 24 && qx < this.viewW - 24 && qy > 54 && qy < this.viewH - 110) {
              ctx.save();
              ctx.fillStyle = '#3b2416';
              ctx.beginPath(); ctx.arc(qx, qy, 12, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = unclaimedCnt > 0 ? '#c44230' : '#e5b13a';
              ctx.beginPath(); ctx.arc(qx, qy, 9.8, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = '#fff5cc';
              ctx.lineWidth = 1.4;
              ctx.stroke();
              ctx.fillStyle = '#fffdf5';
              ctx.font = '900 13px "Noto Sans TC", sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('!', qx, qy + 4.5);
              ctx.restore();
            }
          }
        }

        // Unified 16-bit Washi Interaction Indicator above EVERY active interactable target!
        if (tgt && tgt.priority > 1 && !s.activeChore && !(s.fishing && s.fishing.active) && tgt.wx !== undefined) {
          const bob = Math.sin(this.timeSec * 5.2) * 2.5;
          const sx = Math.round((tgt.wx - this.camX) * this.zoom);
          const sy = Math.round((tgt.wy - this.camY) * this.zoom - 10 + bob);
          if (sx > 30 && sx < this.viewW - 30 && sy > 58 && sy < this.viewH - 110) {
            const tag = tgt.shortLabel || '互動';
            ctx.font = 'bold 13px "Noto Sans TC", sans-serif';
            const pw = Math.max(48, Math.ceil(ctx.measureText(tag).width) + 20);
            const ph = 24;
            const rx = sx - pw / 2;
            const ry = sy - ph;
            ctx.save();
            // Drop shadow
            ctx.fillStyle = 'rgba(28, 18, 10, 0.34)';
            ctx.beginPath(); ctx.roundRect(rx - 1, ry + 2, pw + 2, ph + 2, 7); ctx.fill();
            // Warm cedar border + cream Washi body
            ctx.fillStyle = '#3b2416';
            ctx.beginPath(); ctx.roundRect(rx - 2, ry - 2, pw + 4, ph + 4, 8); ctx.fill();
            ctx.fillStyle = '#fbf4e2';
            ctx.beginPath(); ctx.roundRect(rx, ry, pw, ph, 6); ctx.fill();
            ctx.strokeStyle = '#c99744';
            ctx.lineWidth = 1.4;
            ctx.stroke();
            // Small downward tail
            ctx.fillStyle = '#3b2416';
            ctx.beginPath(); ctx.moveTo(sx, sy + 8); ctx.lineTo(sx - 6, sy + 1); ctx.lineTo(sx + 6, sy + 1); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#fbf4e2';
            ctx.beginPath(); ctx.moveTo(sx, sy + 5.5); ctx.lineTo(sx - 4.2, sy + 0.5); ctx.lineTo(sx + 4.2, sy + 0.5); ctx.closePath(); ctx.fill();
            // Crisp dark-ink label
            ctx.fillStyle = '#362215';
            ctx.textAlign = 'center';
            ctx.fillText(tag, sx, ry + 16.5);
            ctx.restore();
          }
        }
      }

      // Floating texts
      ctx.font = 'bold 15px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      this.floatingTexts.forEach((ft) => {
        const sx = (ft.x - this.camX) * this.zoom;
        const sy = (ft.y - this.camY) * this.zoom;
        ctx.globalAlpha = Math.min(1, ft.life / 0.4);
        ctx.fillStyle = 'rgba(28, 18, 10, 0.8)';
        ctx.fillText(ft.text, sx + 1, sy + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, sx, sy);
        ctx.globalAlpha = 1;
      });

      if (this.cameraFlash > 0.02) {
        ctx.fillStyle = `rgba(255, 255, 250, ${(this.cameraFlash * 0.78).toFixed(3)})`;
        ctx.fillRect(0, 0, this.viewW, this.viewH);
      }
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
