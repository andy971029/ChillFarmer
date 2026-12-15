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

    startNewGame() {
      CF.State.newGame();
      this.started = true;
      this.moveTarget = null;
      this.movePath = null;
      this.particles = [];
      this.fireworks = [];
      this.floatingTexts = [];
      this.seedAmbientParticles();
      this.snapCamera();
      CF.UI.showGameHUD();
      // Authentic JRLA opening: Village Head greets you right outside your overgrown kominka!
      setTimeout(() => this.talkVillageHead(), 350);
    },

    continueGame() {
      CF.State.load();
      this.started = true;
      this.moveTarget = null;
      this.movePath = null;
      this.particles = [];
      this.fireworks = [];
      this.floatingTexts = [];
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
      // Responsive cinematic zoom: mobile portrait sees full Kominka + yard cleanly!
      this.zoom = this.viewW < 600 ? 1.05 : this.viewW < 960 ? 1.25 : 1.45;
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
        if (CF.UI.modalOpen || CF.UI.dialogueOpen) return;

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

        if ((e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) {
          e.preventDefault();
          if (CF.State.data.fishing && CF.State.data.fishing.active) this.reelFishing();
          else this.triggerPrimaryAction();
          return;
        }

        this.keys[e.code] = true;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
          this.moveTarget = null;
          this.movePath = null;
          CF.State.data.player.sitting = false;
        }
      });

      window.addEventListener('keyup', (e) => { this.keys[e.code] = false; });

      // Dynamic Virtual Thumbstick (drag on left side) + Click-on-Release Tap-to-Walk!
      const joyBase = document.getElementById('joystick-base');
      const joyKnob = document.getElementById('joystick-knob');

      this.canvas.addEventListener('pointerdown', (e) => {
        if (!this.started || CF.UI.modalOpen || CF.UI.dialogueOpen) return;
        if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
        CF.Audio.unlock();
        CF.UI.closeDrawer();
        if (CF.State.data.fishing && CF.State.data.fishing.active) { this.reelFishing(); return; }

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
      const W = CF.MAP_W, H = CF.MAP_H;
      const sx = Math.max(0, Math.min(W - 1, Math.floor(startPx / TILE)));
      const sy = Math.max(0, Math.min(H - 1, Math.floor(startPy / TILE)));
      const gx0 = Math.max(0, Math.min(W - 1, Math.floor(goalPx / TILE)));
      const gy0 = Math.max(0, Math.min(H - 1, Math.floor(goalPy / TILE)));

      const walkable = (tx, ty) => !CF.World.isSolidTile(tx, ty, s);

      // Build candidate goal tiles: exact tile if walkable; if solid interactive object (well/pond/bridge/house), pick adjacent walkable tile; if pure water/cliff, unreachable!
      const goals = [];
      let clickedSolid = false;
      if (walkable(gx0, gy0)) {
        goals.push([gx0, gy0]);
      } else {
        const clickedTile = CF.World.tiles[gy0][gx0];
        const isPureBarrier = clickedTile === CF.T.WATER || clickedTile === CF.T.WATERFALL || clickedTile === CF.T.CLIFF;
        if (isPureBarrier) return null;
        clickedSolid = true;
        const nbrs = [[0, 1], [0, -1], [-1, 0], [1, 0], [-1, 1], [1, 1], [-1, -1], [1, -1]];
        nbrs.forEach(([dx, dy]) => {
          const nx = gx0 + dx, ny = gy0 + dy;
          if (nx >= 0 && ny >= 0 && nx < W && ny < H && walkable(nx, ny)) {
            goals.push([nx, ny]);
          }
        });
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
      const p = CF.State.data.player;
      p.sitting = false;

      if (Math.hypot(wx - p.x, wy - p.y) < 34) {
        this.movePath = null;
        this.triggerPrimaryAction();
        return;
      }

      const res = this.findPath(p.x, p.y, wx, wy);
      if (!res || !res.points.length) {
        this.movePath = null;
        this.moveTarget = null;
        this.spawnBurst(wx, wy, '#e06b5c', 6);
        this.spawnFloatingText('無法到達', wx, wy - 10, '#ffccc4');
        return;
      }

      this.movePath = res.points;
      this.moveTarget = { x: res.points[res.points.length - 1].x, y: res.points[res.points.length - 1].y, autoInteract: res.autoInteract };
      this.stuckTimer = 0;
      this.lastProgressDist = Infinity;
      this.spawnBurst(this.moveTarget.x, this.moveTarget.y, '#fff5cc', 5);
    },

    snapCamera() {
      const p = CF.State.data.player;
      const vw = this.viewW / this.zoom;
      const vh = this.viewH / this.zoom;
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

      if (!this.started || CF.UI.modalOpen || CF.UI.dialogueOpen) return;

      // Unhurried countryside clock
      s.timeMinutes = Math.min(1410, s.timeMinutes + dt * 0.65);

      const month = CF.MONTHS[s.monthIndex];
      if (month.num === 8 && s.timeMinutes >= 1060 && Math.random() < dt * 0.85) this.launchFirework();
      if (s.player.sitting && Math.random() < dt * 0.85 && s.stamina < s.maxStamina) CF.State.recoverStamina(1);

      if (s.fishing && s.fishing.active) {
        this.updateFishing(dt);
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
      this.updateDog(dt);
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
              if (s.activeTarget) this.triggerPrimaryAction();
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
          CF.Audio.play('step');
          this.stepSoundCooldown = 0.28;
        }
      } else {
        p.moving = false;
      }
    },

    collidesPlayer(px, py) {
      const r = 8;
      const pts = [[px - r, py], [px + r, py], [px - r, py + 7], [px + r, py + 7]];
      for (let i = 0; i < pts.length; i++) {
        if (CF.World.isSolidTile(Math.floor(pts[i][0] / TILE), Math.floor(pts[i][1] / TILE), CF.State.data)) return true;
      }
      return false;
    },

    updateDog(dt) {
      const s = CF.State.data;
      const d = s.dog;
      if (!d.adopted) return;
      const p = s.player;
      const dx = p.x - 30 - d.x;
      const dy = p.y + 6 - d.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 46) {
        const spd = dist > 130 ? 125 : 88;
        const nx = d.x + (dx / dist) * spd * dt;
        const ny = d.y + (dy / dist) * spd * dt;
        if (!CF.World.isSolidTile(Math.floor(nx / TILE), Math.floor(ny / TILE), s)) { d.x = nx; d.y = ny; }
        d.facing = dx >= 0 ? 1 : -1;
      }
    },

    updateCamera(dt) {
      const p = CF.State.data.player;
      const vw = this.viewW / this.zoom;
      const vh = this.viewH / this.zoom;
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
      const add = (dist, priority, shortLabel, tool, action, tileX, tileY) =>
        candidates.push({ dist, priority, shortLabel, tool, action, tileX, tileY });

      // NPCs (Village Head, Old Lady, Traveling Peddler)
      const vhPos = s.storyStep < 2 ? { x: 20 * TILE + 16, y: 15.6 * TILE } : { x: st.villageHead.x * TILE, y: st.villageHead.y * TILE };
      const vhDist = Math.hypot(vhPos.x - p.x, vhPos.y - p.y);
      if (vhDist < 54) add(vhDist, 14, '村長', 'talk', () => this.talkVillageHead());

      const olDist = Math.hypot(st.dagashiya.x * TILE - p.x, st.dagashiya.y * TILE - p.y);
      if (olDist < 56) add(olDist, 13, '雜貨舖', 'shop', () => this.talkOldLady());

      const pedDist = Math.hypot(st.peddler.x * TILE - p.x, st.peddler.y * TILE - p.y);
      if (pedDist < 54) add(pedDist, 13, '行商', 'coin', () => this.talkPeddler());

      // Interior Dust
      s.dust.forEach((d) => {
        if (d.cleaned) return;
        const dist = Math.hypot((d.x + 0.4) * TILE - p.x, (d.y + 0.4) * TILE - p.y);
        if (dist < 46) add(dist, 11, '打掃', 'broom', () => this.cleanDust(d));
      });

      // Overgrown Tall Grass
      s.weeds.forEach((w) => {
        if (w.cleared) return;
        const dist = Math.hypot((w.x + 0.5) * TILE - p.x, (w.y + 0.5) * TILE - p.y);
        if (dist < 44) add(dist, 10, '割草', 'sickle', () => this.clearWeed(w), w.x, w.y);
      });

      // Cedar Logs / Stones / Bamboo
      s.logs.forEach((l) => {
        if (l.chopped) return;
        const dist = Math.hypot((l.x + 0.5) * TILE - p.x, (l.y + 0.5) * TILE - p.y);
        if (dist < 46) {
          const lbl = l.kind === 'stone' ? '採石' : l.kind === 'bamboo' ? '砍竹' : '劈柴';
          add(dist, 10, lbl, l.kind === 'stone' ? 'hammer' : 'axe', () => this.harvestNode(l), l.x, l.y);
        }
      });

      // Forageables
      s.forage.forEach((f) => {
        if (f.picked) return;
        const dist = Math.hypot((f.x + 0.5) * TILE - p.x, (f.y + 0.5) * TILE - p.y);
        if (dist < 44) add(dist, 10, '採集', CF.ITEMS[f.itemId].icon, () => this.pickForage(f), f.x, f.y);
      });

      // Catchable Bugs
      s.bugs.forEach((b) => {
        if (b.caught) return;
        const dist = Math.hypot(b.x - p.x, b.y - p.y);
        if (dist < 52) add(dist, 11, '捕蟲', 'bug_net', () => this.catchBug(b));
      });

      // Photographable Wildlife
      s.wildlife.forEach((w) => {
        if (!w.visible) return;
        const dist = Math.hypot(w.x - p.x, w.y - p.y);
        if (dist < 68) add(dist, 11, '拍照', 'camera', () => this.snapWildlife(w));
      });

      // June Hydrangea
      const hydDist = Math.hypot(st.hydrangea.x * TILE - p.x, st.hydrangea.y * TILE - p.y);
      if (hydDist < 50 && (month.num === 6 || month.num === 7)) {
        add(hydDist, 10, '賞繡球', 'camera', () => this.interactHydrangea());
      }

      // Pets
      const dogDist = Math.hypot(s.dog.x - p.x, s.dog.y - p.y);
      if (dogDist < 48) add(dogDist, 12, s.dog.adopted ? '撫摸小豆' : '收養小柴', 'dog', () => this.interactDog());

      const catDist = Math.hypot(s.cat.x - p.x, s.cat.y - p.y);
      if (catDist < 48) add(catDist, 12, s.cat.befriended ? '撫摸小花' : '餵三花貓', 'cat', () => this.interactCat());

      // Kominka Interior Stations
      const kamadoDist = Math.hypot(st.kamado.x * TILE - p.x, st.kamado.y * TILE - p.y);
      const iroriDist = Math.hypot(st.irori.x * TILE - p.x, st.irori.y * TILE - p.y);
      if (kamadoDist < 54 || iroriDist < 54) {
        add(Math.min(kamadoDist, iroriDist), 12, s.restorations.light_hearth ? '料理' : '點灶火', 'cook', () => this.interactHearth());
      }

      const wbDist = Math.hypot(st.workbench.x * TILE - p.x, st.workbench.y * TILE - p.y);
      if (wbDist < 48) add(wbDist, 12, 'DIY製作', 'hammer', () => CF.UI.openWorkbench());

      const millDist = Math.hypot(st.stoneMill.x * TILE - p.x, st.stoneMill.y * TILE - p.y);
      if (millDist < 48) add(millDist, 12, '脫穀石臼', 'mill', () => CF.UI.openStoneMill());

      if (!s.restorations.repair_house) {
        const repDist = Math.hypot(st.houseRepair.x * TILE - p.x, st.houseRepair.y * TILE - p.y);
        if (repDist < 46) add(repDist, 12, '修繕古民家', 'hammer', () => this.repairHouse());
      }

      const futonDist = Math.hypot(st.futon.x * TILE - p.x, st.futon.y * TILE - p.y);
      if (futonDist < 48) add(futonDist, 12, '就寢', 'sleep', () => CF.UI.openSleepConfirm());

      const engawaDist = Math.hypot(st.engawaSeat.x * TILE - p.x, st.engawaSeat.y * TILE - p.y);
      if (engawaDist < 40) add(engawaDist, 8, '坐緣廊', 'sit', () => this.sitScenic('engawa'));

      // Well
      const wellDist = Math.hypot(st.well.x * TILE - p.x, st.well.y * TILE - p.y);
      if (wellDist < 56) {
        add(wellDist, 12, s.restorations.repair_well ? '打水' : '修古井', s.restorations.repair_well ? 'watering_can' : 'hammer', () => this.interactWell());
      }

      // Koi Pond
      if (Math.abs(p.x - st.pond.x * TILE) < 95 && Math.abs(p.y - st.pond.y * TILE) < 76) {
        if (!s.restorations.restore_pond) add(24, 10, '修池塘', 'hammer', () => this.interactPond());
        else if (CF.State.getCount('koi_red') > 0 || CF.State.getCount('koi_gold') > 0) add(18, 12, '放流錦鯉', 'koi', () => this.releaseKoi());
        else if (CF.State.getCount('koi_food') > 0) add(20, 11, '餵錦鯉', 'koi_food', () => this.feedKoi());
        else add(28, 5, '賞錦鯉', 'koi', () => this.admirePond());
      }

      // Broken Village Bridge
      if (!s.restorations.repair_bridge) {
        const brDist = Math.hypot(st.bridgeRepair.x * TILE - p.x, st.bridgeRepair.y * TILE - p.y);
        if (brDist < 56) add(brDist, 13, '修村橋', 'hammer', () => this.repairBridge());
      }

      // Shrine & Temple Bell Tower
      const shrineDist = Math.hypot(st.shrine.x * TILE - p.x, (st.shrine.y + 0.8) * TILE - p.y);
      if (shrineDist < 62) add(shrineDist, 12, s.omikujiDoneThisMonth ? '參拜' : '抽御神籤', 'shrine', () => this.interactShrine());

      const bellDist = Math.hypot(st.bellTower.x * TILE - p.x, (st.bellTower.y + 0.9) * TILE - p.y);
      if (bellDist < 58) add(bellDist, 12, '敲梵鐘', 'bell', () => this.ringTempleBell());

      // Benches & Fishing Pier
      const benchDist = Math.hypot(st.bench.x * TILE - p.x, st.bench.y * TILE - p.y);
      if (benchDist < 44) add(benchDist, 9, '賞櫻賞月', 'sit', () => this.sitScenic('bench'));

      const festDist = Math.hypot(st.festivalBench.x * TILE - p.x, st.festivalBench.y * TILE - p.y);
      if (festDist < 50) add(festDist, 11, month.num === 8 ? '放煙火' : '眺望', month.num === 8 ? 'firework' : 'sit', () => this.sitScenic('festival'));

      const pierDist = Math.hypot(st.pier.x * TILE - p.x, st.pier.y * TILE - p.y);
      if (pierDist < 48) add(pierDist, 12, '釣魚', 'fishing_rod', () => this.startFishing());

      // Farm Plot
      const offX = p.dir === 'left' ? -18 : p.dir === 'right' ? 18 : 0;
      const offY = p.dir === 'up' ? -18 : p.dir === 'down' ? 18 : 0;
      const ftx = Math.floor((p.x + offX) / TILE);
      const fty = Math.floor((p.y + offY) / TILE);
      const plot = s.plots[`${ftx},${fty}`] || s.plots[`${Math.floor(p.x / TILE)},${Math.floor(p.y / TILE)}`];
      if (plot && !s.weeds.some((w) => !w.cleared && w.x === plot.x && w.y === plot.y)) {
        const info = this.getFarmActionInfo(plot);
        if (info) add(18, 8, info.label, info.tool, () => this.interactFarmPlot(plot), plot.x, plot.y);
      }

      // Quick eat dish if selected
      const slot = CF.UI.getSelectedSlot();
      if (slot && slot.type === 'item' && CF.ITEMS[slot.id].category === 'dish') {
        add(34, 1, '食用', CF.ITEMS[slot.id].icon, () => CF.UI.eatItem(slot.id));
      }

      if (!candidates.length) { s.activeTarget = null; return; }
      candidates.sort((a, b) => (b.priority - a.priority) || (a.dist - b.dist));
      s.activeTarget = candidates[0];
    },

    getFarmActionInfo(plot) {
      if (plot.cropId) {
        const crop = CF.CROPS[plot.cropId];
        if (plot.growth >= crop.days) return { label: `收成`, tool: crop.itemId === 'rice' ? 'sickle' : 'hand' };
        if (!plot.watered) return { label: '澆水', tool: 'watering_can' };
        return null;
      }
      if (!plot.tilled) return { label: '耕地', tool: 'hoe' };
      const slot = CF.UI.getSelectedSlot();
      const seedId = (slot && slot.type === 'item' && CF.ITEMS[slot.id].category === 'seed') ? slot.id : this.findBestSeed();
      if (seedId) return { label: '播種', tool: CF.ITEMS[seedId].icon };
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

    // --- NPC Dialogues ---

    talkVillageHead() {
      const s = CF.State.data;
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
      CF.UI.openDialogue(
        'village_head',
        '青葉村村長',
        `最近古民家整理得越來越有朝氣了呢！（目前整修進度 ${done}/${CF.RESTORATIONS.length}）若有完成山村振興委託，別忘了領取村裡的謝禮喔。`,
        [
          { label: '查看振興委託與謝禮', primary: true, onClick: () => { CF.UI.closeDialogue(); CF.UI.openVillageQuests(); } },
          { label: '先告辭了', onClick: () => CF.UI.closeDialogue() }
        ]
      );
    },

    talkOldLady() {
      const m = CF.MONTHS[CF.State.data.monthIndex];
      CF.UI.openDialogue(
        'old_lady',
        '駄菓子屋婆婆',
        `哎呀，是住進古民家的新鄰居呀！現在正是 ${m.num}月（${m.jp}），當季種子、捕蟲網、手漉和紙和江戶風鈴我都備齊了，慢慢挑吧！`,
        [
          { label: '逛逛駄菓子屋', primary: true, onClick: () => { CF.UI.closeDialogue(); CF.UI.openShop('buy'); } },
          { label: '下次再來', onClick: () => CF.UI.closeDialogue() }
        ]
      );
    },

    talkPeddler() {
      CF.UI.openDialogue(
        'peddler',
        '行商大叔',
        '早安啊！不論是剛割下的農作、清溪釣起來的香魚、林間抓到的甲蟲，或是用底片拍下的山野寫真，我全都會用公道價收購喔！',
        [
          { label: '出售行囊物產', primary: true, onClick: () => { CF.UI.closeDialogue(); CF.UI.openShop('sell'); } },
          { label: '再見', onClick: () => CF.UI.closeDialogue() }
        ]
      );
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
      if (!s.upgrades.bug_net) { CF.UI.toast('需要「竹柄捕蟲網」才能捕蟲（於駄菓子屋購買）'); return; }
      if (!CF.State.spendStamina(3)) return this.warnTired();
      b.caught = true;
      const it = CF.ITEMS[b.itemId];
      CF.State.addItem(b.itemId, 1);
      s.stats.bugsCaught += 1;
      CF.Audio.play('net');
      this.spawnBurst(b.x, b.y, '#ffe680', 14);
      this.spawnFloatingText(`捕獲 ${it.name}！`, b.x, b.y - 12, '#fff29e');
      if (CF.MONTHS[s.monthIndex].num === 7) CF.State.completeEvent('m07_tanabata');
      CF.State.save();
    },

    snapWildlife(w) {
      const s = CF.State.data;
      if (!s.crafted.camera) { CF.UI.toast('需先在土間木工作業台製作「復古底片相機」'); return; }
      w.visible = false;
      const it = CF.ITEMS[w.photoId];
      CF.State.addItem(w.photoId, 1);
      s.stats.photosTaken += 1;
      this.cameraFlash = 1.0;
      CF.Audio.play('shutter');
      this.spawnFloatingText(`拍下 ${it.name}！`, w.x, w.y - 14, '#ffffff');
      if (CF.MONTHS[s.monthIndex].num === 11) CF.State.completeEvent('m11_momiji');
      CF.State.save();
    },

    interactHydrangea() {
      const s = CF.State.data;
      if (s.crafted.camera) {
        this.cameraFlash = 1.0;
        CF.Audio.play('shutter');
        CF.State.addItem('photo_hydrangea', 1);
        CF.UI.toast('拍下了雨中盛開的「梅雨繡球寫真」');
      } else {
        CF.Audio.play('harvest');
        CF.UI.toast('梅雨季的藍紫繡球花正悄悄盛開');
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
          this.startChore({
            tool: crop.itemId === 'rice' ? 'sickle' : 'hand', shortLabel: '收成中', sfx: 'harvest',
            particleColor: crop.color, tx: plot.x * TILE + 16, ty: plot.y * TILE + 16, duration: 0.55,
            onComplete: () => {
              CF.State.addItem(crop.itemId, 1);
              s.stats.cropsHarvested += 1;
              plot.cropId = null; plot.growth = 0;
              this.shakeTimer = 0.1;
              this.spawnBurst(plot.x * TILE + 16, plot.y * TILE + 16, crop.color, 14);
              this.spawnFloatingText(`收成 ${crop.name}！`, plot.x * TILE + 16, plot.y * TILE, '#fff099');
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
      this.startChore({
        tool: 'hammer', shortLabel: '修繕中', sfx: 'hammer', particleColor: '#f5e8cc',
        tx: 21.3 * TILE, ty: 13.5 * TILE, duration: 1.15,
        onComplete: () => {
          CF.State.addItem('wood', -2);
          CF.State.addItem('washi_paper', -1);
          this.shakeTimer = 0.16;
          CF.State.completeRestoration('repair_house');
          this.spawnBurst(21.3 * TILE, 13.0 * TILE, '#fff5cc', 24);
        }
      });
    },

    interactHearth() {
      if (!CF.State.data.restorations.light_hearth) {
        if (CF.State.getCount('wood') < 2) { CF.UI.toast('點燃土間竈門需要 2 份杉木柴火'); return; }
        this.startChore({
          tool: 'cook', shortLabel: '生火中', sfx: 'cook', particleColor: '#ff9d3b',
          tx: 18.1 * TILE, ty: 10.4 * TILE, duration: 0.9,
          onComplete: () => {
            CF.State.addItem('wood', -2);
            CF.State.completeRestoration('light_hearth');
            this.spawnBurst(18.1 * TILE, 10.4 * TILE, '#ffb74d', 20);
          }
        });
        return;
      }
      CF.UI.openCooking();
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
      CF.State.recoverStamina(5);
      CF.Audio.play('water');
      this.spawnFloatingText('悠閒賞魚 +5體力', 26 * TILE, 17.5 * TILE, '#a8ecff');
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
        const treats = ['grilled_ayu', 'onigiri', 'ayu', 'carp', 'iwana'];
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
        s.dog.affection += 1;
        CF.State.recoverStamina(10);
        this.spawnFloatingText('汪！+10體力', s.dog.x, s.dog.y - 24, '#ffb3c1');
      } else {
        this.spawnFloatingText('汪汪！', s.dog.x, s.dog.y - 24, '#ffb3c1');
      }
      this.spawnBurst(s.dog.x, s.dog.y - 12, '#ff6b81', 10);
      CF.State.save();
    },

    interactCat() {
      const s = CF.State.data;
      if (!s.cat.befriended) {
        const treats = ['grilled_ayu', 'ayu', 'carp', 'iwana'];
        const found = treats.find((id) => CF.State.getCount(id) > 0);
        if (!found) { CF.Audio.play('meow'); CF.UI.toast('三花貓「小花」喵喵叫著想吃新鮮溪魚'); return; }
        CF.State.addItem(found, -1);
        s.cat.befriended = true;
        CF.Audio.play('meow');
        CF.State.completeRestoration('befriend_cat');
        CF.UI.toast('小花吃得好滿足！下個月起牠就會來古民家緣廊打盹');
        return;
      }
      CF.Audio.play('meow');
      if (!s.cat.pettedToday) {
        s.cat.pettedToday = true;
        CF.State.recoverStamina(8);
        this.spawnFloatingText('喵～ +8體力', s.cat.x, s.cat.y - 22, '#ffd6e0');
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
        CF.State.recoverStamina(12);
        this.spawnFloatingText('搖鈴參拜 +12體力', 6.8 * TILE, 5.5 * TILE, '#ffe794');
        CF.State.save();
      }
    },

    ringTempleBell() {
      const s = CF.State.data;
      s.bellSwing = 1.6;
      this.shakeTimer = 0.22;
      CF.Audio.play('gong');
      this.spawnBurst(12.2 * TILE, 5.6 * TILE, '#ffe699', 18);
      this.spawnFloatingText('嗡——除夕梵鐘迴盪山谷', 12.2 * TILE, 4.8 * TILE, '#fff3b8');
      if (CF.MONTHS[s.monthIndex].num === 12) CF.State.completeEvent('m12_joya');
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
        s.timeMinutes = Math.max(s.timeMinutes, 1140);
        for (let i = 0; i < 4; i++) setTimeout(() => this.launchFirework(), i * 380);
        CF.State.completeEvent('m08_festival');
        CF.UI.toast('八月夏祭夜空煙火大會燦爛綻放！');
      } else if (month.num === 4) {
        CF.State.completeEvent('m04_hanami');
        this.spawnFloatingText('櫻花樹下花見 +12體力', s.player.x, s.player.y - 36, '#ffd1e3');
      } else if (month.num === 9) {
        CF.State.completeEvent('m09_tsukimi');
        this.spawnFloatingText('十五夜賞月 +12體力', s.player.x, s.player.y - 36, '#fff2ad');
      } else {
        this.spawnFloatingText(`靜享${month.title} +12體力`, s.player.x, s.player.y - 36, '#d6ffbf');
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
        waitTimer: 1.1 + Math.random() * 1.5,
        biteTimer: 3.4,
        bobberX: 16.5 * TILE + (Math.random() * 14 - 7),
        bobberY: 26.5 * TILE,
        zoneStart: 0.34 + Math.random() * 0.24,
        zoneWidth: 0.26,
        markerPos: 0.1, markerDir: 1
      };
      CF.Audio.play('cast');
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
          this.spawnBurst(f.bobberX, f.bobberY, '#ffffff', 12);
        }
      } else {
        f.markerPos += f.markerDir * dt * 0.9;
        if (f.markerPos >= 0.96) { f.markerPos = 0.96; f.markerDir = -1; }
        if (f.markerPos <= 0.04) { f.markerPos = 0.04; f.markerDir = 1; }
        f.biteTimer -= dt;
        if (f.biteTimer <= 0) { CF.UI.toast('魚兒游走了'); this.cancelFishing(); return; }
      }
      CF.UI.updateFishingUI(f);
    },

    reelFishing() {
      const s = CF.State.data;
      const f = s.fishing;
      if (!f || !f.active) return;
      if (f.state === 'waiting') { CF.UI.toast('等魚兒咬鉤再拉竿！'); this.cancelFishing(); return; }
      if (f.markerPos >= f.zoneStart && f.markerPos <= f.zoneStart + f.zoneWidth) {
        const r = Math.random();
        const fishId = r < 0.38 ? 'ayu' : r < 0.64 ? 'carp' : r < 0.80 ? 'iwana' : r < 0.93 ? 'koi_red' : 'koi_gold';
        const item = CF.ITEMS[fishId];
        CF.State.addItem(fishId, 1);
        s.stats.fishCaught += 1;
        CF.Audio.play('catch');
        this.shakeTimer = 0.16;
        this.spawnBurst(f.bobberX, f.bobberY, '#9ee8ff', 18);
        this.spawnFloatingText(`釣到 ${item.name}！`, s.player.x, s.player.y - 36, '#9ee8ff');
        CF.UI.toast(`釣起了一尾「${item.name}」！`);
        CF.State.save();
      } else {
        CF.UI.toast('差一點點，看準綠區再收竿！');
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
      ctx.fillStyle = '#1b2419';
      ctx.fillRect(0, 0, this.viewW, this.viewH);

      // World Space
      ctx.save();
      ctx.scale(this.zoom, this.zoom);
      const sxShake = this.shakeTimer > 0 ? Math.sin(this.timeSec * 65) * 2.2 : 0;
      const syShake = this.shakeTimer > 0 ? Math.cos(this.timeSec * 55) * 1.8 : 0;
      ctx.translate(-Math.floor(this.camX) + sxShake, -Math.floor(this.camY) + syShake);

      CF.Renderer.drawWorld(ctx, s, this.camX, this.camY, this.viewW, this.viewH, this.zoom, this.timeSec);

      // World-space drifting cloud shadows (anchored to the ground, NEVER moving with camera!)
      CF.Terrain.drawCloudShadows(ctx, this.timeSec, s.weather);

      // Ambient & burst particles
      const isEvening = s.timeMinutes >= 960;
      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        if (pt.ambient) {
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

      // Real Night/Dusk Cutout Lightmap + Rain
      CF.Terrain.drawLightingAndWeather(ctx, this.viewW, this.viewH, s, this.camX, this.camY, this.zoom, this.timeSec);

      // Fireworks
      this.fireworks.forEach((fw) => {
        ctx.globalAlpha = Math.max(0, fw.life / fw.maxLife);
        ctx.fillStyle = fw.color;
        ctx.fillRect(fw.x, fw.y, 4, 4);
        ctx.globalAlpha = 1;
      });

      // Subtle Washi Nameplates ONLY above key NPCs & unfixed bridge (ZERO emojis!)
      if (this.started && !CF.UI.dialogueOpen) {
        const st = CF.World.stations;
        const vhPos = s.storyStep < 2 ? { x: 20 * TILE + 16, y: 15.6 * TILE } : { x: st.villageHead.x * TILE, y: st.villageHead.y * TILE };
        const labels = [
          { text: '村長', x: vhPos.x, y: vhPos.y - 44 },
          { text: '駄菓子屋婆婆', x: st.dagashiya.x * TILE, y: st.dagashiya.y * TILE - 44 },
          { text: '行商大叔', x: st.peddler.x * TILE, y: st.peddler.y * TILE - 44 },
          { text: s.dog.adopted ? '小豆' : '紙箱小柴犬', x: s.dog.x, y: s.dog.y - 26 }
        ];
        if (!s.restorations.repair_bridge) {
          labels.push({ text: '斷裂木橋（需3杉木）', x: st.bridgeRepair.x * TILE, y: 24.4 * TILE });
        }
        ctx.font = 'bold 11px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        labels.forEach((lb) => {
          const lx = (lb.x - this.camX) * this.zoom;
          const ly = (lb.y - this.camY) * this.zoom;
          if (lx > 40 && lx < this.viewW - 40 && ly > 66 && ly < this.viewH - 76) {
            const w = ctx.measureText(lb.text).width + 12;
            ctx.fillStyle = 'rgba(42, 28, 18, 0.76)';
            ctx.fillRect(lx - w / 2, ly - 11, w, 16);
            ctx.fillStyle = '#fbf4e3';
            ctx.fillText(lb.text, lx, ly + 1);
          }
        });
      }

      // Floating texts
      ctx.font = 'bold 14px "Noto Sans TC", sans-serif';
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
