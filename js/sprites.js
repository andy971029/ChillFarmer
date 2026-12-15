window.ChillFarmer = window.ChillFarmer || {};

(function (CF) {
  const TILE = CF.TILE;

  // High-craft generated PNG asset bank (all clean RGBA with zero magenta halos!)
  const ASSET_URLS = {
    kominka_repaired: 'assets/kominka_repaired.png',
    kominka_broken: 'assets/kominka_broken.png',
    kominka_interior: 'assets/kominka_interior.png',
    dagashiya: 'assets/dagashiya.png',
    village_house: 'assets/village_house.png',
    shrine_inari: 'assets/shrine_inari.png',
    torii_gate: 'assets/torii_gate.png',
    bell_tower: 'assets/bell_tower.png',
    stone_well: 'assets/stone_well.png',
    tree_sakura_spring: 'assets/tree_sakura_spring.png',
    tree_sakura_summer: 'assets/tree_sakura_summer.png',
    tree_sakura_autumn: 'assets/tree_sakura_autumn.png',
    tree_sakura_winter: 'assets/tree_sakura_winter.png',
    tree_maple_spring: 'assets/tree_maple_spring.png',
    tree_maple_autumn: 'assets/tree_maple_autumn.png',
    tree_maple_winter: 'assets/tree_maple_winter.png',
    tree_bamboo: 'assets/tree_bamboo.png'
  };

  const IMGS = {};
  let loadedCount = 0;
  const totalAssets = Object.keys(ASSET_URLS).length;

  Object.entries(ASSET_URLS).forEach(([key, url]) => {
    const im = new Image();
    im.onload = () => { loadedCount++; };
    im.src = url + '?v=5';
    IMGS[key] = im;
  });

  function isReady(key) {
    const im = IMGS[key];
    return im && im.complete && im.naturalWidth > 0;
  }

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function softShadow(ctx, x, y, rx, ry, alpha = 0.24) {
    ctx.fillStyle = `rgba(22, 28, 18, ${alpha})`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const Renderer = {
    getLoadProgress() {
      return loadedCount / totalAssets;
    },

    drawWorld(ctx, state, camX, camY, viewW, viewH, zoom, timeSec) {
      const month = CF.MONTHS[state.monthIndex];
      const world = CF.World;

      // 1. Painterly Terrain Layer (grass, autotiled paths, Ishigaki walls, sparkling river, bridge, pond)
      CF.Terrain.drawTerrainLayer(ctx, state, camX, camY, viewW, viewH, zoom, timeSec);

      // 2. River Reflections (soft shimmering reflections of riverside sakura trees & bridge!)
      this.drawWaterReflections(ctx, month, state, timeSec);

      // 3. Farm Fence & Tilled/Watered Farm Plots
      this.drawFarmFence(ctx);
      this.drawFarmPlots(ctx, state, timeSec);

      // 4. Kominka Cutaway Interior (ALWAYS drawn under the fading roof!)
      this.drawKominkaInteriorLayer(ctx, state, month, timeSec);

      // 5. Pond Koi fish
      if (state.restorations.restore_pond) {
        this.drawPondKoi(ctx, state, timeSec);
      }

      // 6. Depth-sorted world objects (high-res generated sprites + expressive animated characters!)
      const drawables = [];

      // Overgrown Tall Grass / Weeds (rich multi-blade shaded tufts!)
      state.weeds.forEach((w) => {
        if (!w.cleared) {
          drawables.push({
            y: (w.y + 0.8) * TILE,
            draw: () => this.drawTallGrass(ctx, w.x * TILE, w.y * TILE, month, timeSec)
          });
        }
      });

      // Resource Nodes (Cedar Logs / Mossy Boulders / Green Bamboo)
      state.logs.forEach((l) => {
        if (!l.chopped) {
          drawables.push({
            y: (l.y + 0.82) * TILE,
            draw: () => this.drawResourceNode(ctx, l.x * TILE, l.y * TILE, l.kind)
          });
        }
      });

      // Seasonal Forageables
      state.forage.forEach((f) => {
        if (!f.picked) {
          drawables.push({
            y: (f.y + 0.8) * TILE,
            draw: () => this.drawForage(ctx, f.x * TILE, f.y * TILE, f.itemId, timeSec)
          });
        }
      });

      // Catchable Bugs & Photographable Wildlife
      state.bugs.forEach((b) => {
        if (!b.caught) drawables.push({ y: b.y + 12, draw: () => this.drawBug(ctx, b, timeSec) });
      });
      state.wildlife.forEach((w) => {
        if (w.visible) drawables.push({ y: w.y + 12, draw: () => this.drawWildlife(ctx, w, timeSec) });
      });

      // Hydrangea Bush
      drawables.push({
        y: (world.stations.hydrangea.y + 0.8) * TILE,
        draw: () => this.drawHydrangea(ctx, world.stations.hydrangea.x * TILE, world.stations.hydrangea.y * TILE, month)
      });

      // Cardboard Box (before adoption) & Cedar Doghouse (after crafted)
      if (!state.dog.adopted) {
        drawables.push({ y: 15.8 * TILE, draw: () => this.drawCardboardBox(ctx, 14.2 * TILE, 15.1 * TILE) });
      }
      if (state.crafted.doghouse) {
        drawables.push({ y: 15.4 * TILE, draw: () => this.drawDoghouse(ctx, 13.5 * TILE, 14.3 * TILE) });
      }

      // Shishi-odoshi bamboo fountain
      if (state.crafted.shishi_odoshi) {
        drawables.push({ y: 17.8 * TILE, draw: () => this.drawShishiOdoshi(ctx, 28.4 * TILE, 17.0 * TILE, timeSec) });
      }

      // Seasonal Flagpole (May Koinobori / July Tanabata)
      drawables.push({
        y: (world.stations.flagpole.y + 0.8) * TILE,
        draw: () => this.drawFlagpole(ctx, world.stations.flagpole.x * TILE, world.stations.flagpole.y * TILE, month, state, timeSec)
      });

      // Stone Lanterns
      world.lanterns.forEach((ln) => {
        drawables.push({ y: (ln.y + 0.8) * TILE, draw: () => this.drawStoneLantern(ctx, ln.x * TILE, ln.y * TILE, state, timeSec) });
      });

      // Wooden Signposts
      [{ x: 10.6, y: 14.4 }, { x: 32.5, y: 14.4 }, { x: 22.0, y: 22.2 }, { x: 25.6, y: 31.4 }].forEach((sg) => {
        drawables.push({ y: (sg.y + 0.7) * TILE, draw: () => this.drawSignpost(ctx, sg.x * TILE, sg.y * TILE) });
      });

      // Benches
      drawables.push({ y: (world.stations.bench.y + 0.6) * TILE, draw: () => this.drawBench(ctx, world.stations.bench.x * TILE, world.stations.bench.y * TILE) });
      drawables.push({ y: (world.stations.festivalBench.y + 0.6) * TILE, draw: () => this.drawBench(ctx, world.stations.festivalBench.x * TILE, world.stations.festivalBench.y * TILE) });

      // HERO SPRITE: Stone Well (stone_well.png)
      drawables.push({
        y: (world.stations.well.y + 0.75) * TILE,
        draw: () => this.drawWellSprite(ctx, world.stations.well.x * TILE, world.stations.well.y * TILE, state.restorations.repair_well)
      });

      // HERO SPRITES: Inari Shrine, Twin Torii Gates, Temple Bell Tower
      drawables.push({
        y: 6.4 * TILE,
        draw: () => this.drawHeroCentered(ctx, 'shrine_inari', 6.8 * TILE, 6.4 * TILE, 176, true)
      });
      drawables.push({
        y: 6.6 * TILE,
        draw: () => this.drawBellTowerSprite(ctx, 12.2 * TILE, 6.6 * TILE, state.bellSwing)
      });
      drawables.push({
        y: 12.9 * TILE,
        draw: () => this.drawHeroCentered(ctx, 'torii_gate', 8.5 * TILE, 13.0 * TILE, 134, false)
      });
      drawables.push({
        y: 9.3 * TILE,
        draw: () => this.drawHeroCentered(ctx, 'torii_gate', 8.5 * TILE, 9.4 * TILE, 134, false)
      });

      // HERO SPRITE: Showa Dagashiya General Store (dagashiya.png) — cleanly south of riverbank!
      drawables.push({
        y: 32.3 * TILE,
        draw: () => this.drawHeroCentered(ctx, 'dagashiya', 17.5 * TILE, 32.3 * TILE, 224, true)
      });

      // HERO SPRITE: Village Head House (village_house.png matching 16-bit craft!)
      drawables.push({
        y: 32.3 * TILE,
        draw: () => this.drawHeroCentered(ctx, 'village_house', 30.5 * TILE, 32.3 * TILE, 218, true)
      });

      // August Festival Yatai Stall
      if (month.num === 8) {
        drawables.push({
          y: 31.5 * TILE,
          draw: () => this.drawFestivalStall(ctx, 37.5 * TILE, 29.2 * TILE, timeSec)
        });
      }

      // HERO SPRITES: Seasonal Sakura, Maple, Bamboo & Evergreen Pine Trees!
      world.trees.forEach((tr) => {
        drawables.push({
          y: (tr.y + 0.9) * TILE,
          draw: () => this.drawTreeSprite(ctx, tr.x * TILE + 16, (tr.y + 0.9) * TILE, tr.kind, month, timeSec)
        });
      });

      // NPCs (Village Head, Dagashiya Old Lady, Traveling Peddler)
      const vhPos = state.storyStep < 2 ? { x: 20 * TILE + 16, y: 15.6 * TILE } : { x: 30.5 * TILE, y: 31.8 * TILE };
      drawables.push({
        y: vhPos.y + 8,
        draw: () => this.drawCharacter(ctx, vhPos.x, vhPos.y, 'down', false, timeSec, 'village_head', null, false)
      });
      drawables.push({
        y: world.stations.dagashiya.y * TILE + 8,
        draw: () => this.drawCharacter(ctx, world.stations.dagashiya.x * TILE, world.stations.dagashiya.y * TILE, 'down', false, timeSec, 'old_lady', null, false)
      });
      drawables.push({
        y: world.stations.peddler.y * TILE + 8,
        draw: () => this.drawCharacter(ctx, world.stations.peddler.x * TILE, world.stations.peddler.y * TILE, 'down', false, timeSec, 'peddler', null, false)
      });

      // Pets: Shiba Inu ("小豆") & Calico Cat ("小花")
      drawables.push({ y: state.dog.y + 8, draw: () => this.drawShiba(ctx, state.dog, timeSec) });
      drawables.push({ y: state.cat.y + 8, draw: () => this.drawCalicoCat(ctx, state.cat, timeSec) });

      // Player Character (with real animated held tools & straw rain cape in rain!)
      const rainingOut = state.weather === 'rain' && state.roofAlpha > 0.5;
      drawables.push({
        y: state.player.y + 8,
        draw: () => this.drawCharacter(ctx, state.player.x, state.player.y, state.player.dir, state.player.moving, timeSec, 'player', state.activeChore, rainingOut, state.player.sitting, state.fishing && state.fishing.active)
      });

      drawables.sort((a, b) => a.y - b.y);
      for (let i = 0; i < drawables.length; i++) drawables[i].draw();

      // 7. HERO SPRITE: Kominka Exterior Roof (kominka_broken.png / kominka_repaired.png) smoothly fading when inside!
      this.drawKominkaExteriorOverlay(ctx, state, month, timeSec);

      // 8. August Festival hanging overhead paper lanterns
      if (month.num === 8) this.drawFestivalLanternStrings(ctx, timeSec);

      // 9. Fishing line & bobber
      if (state.fishing && state.fishing.active) {
        this.drawFishingLine(ctx, state.player, state.fishing, timeSec);
      }

      // 10. Subtle tile target cursor & active chore progress ring in world space!
      if (state.activeTarget && state.activeTarget.tileX !== undefined && !state.activeChore) {
        const tx = state.activeTarget.tileX * TILE;
        const ty = state.activeTarget.tileY * TILE;
        ctx.strokeStyle = 'rgba(255, 248, 210, 0.85)';
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 1, ty + 1, TILE - 2, TILE - 2);
      }
      if (state.activeChore) {
        this.drawChoreProgressRing(ctx, state.player.x, state.player.y - 46, state.activeChore.progress);
      }
    },

    drawHeroCentered(ctx, key, cx, bottomY, targetW, shadow = true) {
      if (!isReady(key)) return;
      const im = IMGS[key];
      const targetH = Math.round(im.naturalHeight * (targetW / im.naturalWidth));
      if (shadow) softShadow(ctx, cx, bottomY - 4, targetW * 0.44, 14, 0.24);
      ctx.drawImage(im, Math.round(cx - targetW / 2), Math.round(bottomY - targetH), targetW, targetH);
    },

    drawWellSprite(ctx, cx, bottomY, repaired) {
      softShadow(ctx, cx, bottomY - 4, 30, 10, 0.24);
      if (isReady('stone_well')) {
        const im = IMGS.stone_well;
        const w = 68;
        const h = Math.round(im.naturalHeight * (w / im.naturalWidth));
        ctx.save();
        if (!repaired) ctx.filter = 'saturate(0.55) brightness(0.84)';
        ctx.drawImage(im, Math.round(cx - w / 2), Math.round(bottomY - h), w, h);
        ctx.restore();
      }
    },

    drawBellTowerSprite(ctx, cx, bottomY, swing) {
      const off = swing > 0 ? Math.sin(swing * 18) * 2.5 : 0;
      this.drawHeroCentered(ctx, 'bell_tower', cx + off * 0.4, bottomY, 138, true);
    },

    drawTreeSprite(ctx, cx, bottomY, kind, month, timeSec) {
      const sway = Math.sin(timeSec * 1.4 + cx * 0.02) * 1.4;
      if (kind === 'bamboo') {
        softShadow(ctx, cx, bottomY - 2, 26, 9, 0.2);
        if (isReady('tree_bamboo')) {
          const im = IMGS.tree_bamboo;
          const w = 96;
          const h = Math.round(im.naturalHeight * (w / im.naturalWidth));
          ctx.drawImage(im, Math.round(cx - w / 2 + sway * 0.5), Math.round(bottomY - h), w, h);
        }
        return;
      }
      if (kind === 'pine') {
        this.drawCedarPine(ctx, cx, bottomY, month, sway);
        return;
      }

      let key = 'tree_sakura_spring';
      if (kind === 'sakura') {
        key = month.season === 'spring' ? 'tree_sakura_spring'
          : month.season === 'summer' ? 'tree_sakura_summer'
          : month.season === 'autumn' ? 'tree_sakura_autumn'
          : 'tree_sakura_winter';
      } else if (kind === 'maple') {
        key = month.season === 'autumn' ? 'tree_maple_autumn'
          : month.season === 'winter' ? 'tree_maple_winter'
          : 'tree_maple_spring';
      }

      softShadow(ctx, cx, bottomY - 4, 42, 13, 0.23);
      if (isReady(key)) {
        const im = IMGS[key];
        const w = kind === 'sakura' ? 128 : 122;
        const h = Math.round(im.naturalHeight * (w / im.naturalWidth));
        ctx.drawImage(im, Math.round(cx - w / 2 + sway * 0.45), Math.round(bottomY - h), w, h);
      }
    },

    drawCedarPine(ctx, cx, bottomY, month, sway) {
      softShadow(ctx, cx, bottomY - 2, 30, 10, 0.24);
      // Shaded multi-tier Japanese cedar matching our warm dark-brown outline style
      px(ctx, cx - 7, bottomY - 28, 14, 28, '#4a2e1d');
      px(ctx, cx - 5, bottomY - 26, 8, 24, '#6b452d');
      const winter = month.season === 'winter';
      const cDark = winter ? '#335947' : '#234a31';
      const cMid = winter ? '#4b7862' : '#316642';
      const cHi = winter ? '#e6f2f7' : '#4a8a5b';
      const tiers = [
        { y: bottomY - 24, w: 68, h: 24 },
        { y: bottomY - 44, w: 56, h: 24 },
        { y: bottomY - 64, w: 42, h: 22 },
        { y: bottomY - 80, w: 26, h: 18 }
      ];
      tiers.forEach((t, idx) => {
        const sx = cx + sway * (0.25 + idx * 0.12);
        ctx.fillStyle = '#241b16';
        ctx.beginPath(); ctx.moveTo(sx, t.y - t.h); ctx.lineTo(sx - t.w / 2 - 2, t.y + 2); ctx.lineTo(sx + t.w / 2 + 2, t.y + 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = cDark;
        ctx.beginPath(); ctx.moveTo(sx, t.y - t.h + 2); ctx.lineTo(sx - t.w / 2, t.y); ctx.lineTo(sx + t.w / 2, t.y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = cMid;
        ctx.beginPath(); ctx.moveTo(sx, t.y - t.h + 2); ctx.lineTo(sx - t.w * 0.38, t.y - 3); ctx.lineTo(sx + t.w * 0.34, t.y - 3); ctx.closePath(); ctx.fill();
        ctx.fillStyle = cHi;
        ctx.beginPath(); ctx.moveTo(sx, t.y - t.h + 2); ctx.lineTo(sx - t.w * 0.22, t.y - t.h * 0.45); ctx.lineTo(sx + t.w * 0.16, t.y - t.h * 0.45); ctx.closePath(); ctx.fill();
      });
    },

    drawKominkaInteriorLayer(ctx, state, month, timeSec) {
      const x = CF.HOUSE_RECT.x1 * TILE;
      const y = (CF.HOUSE_RECT.y1 - 0.15) * TILE;
      const w = 11 * TILE;
      const h = Math.round(w * (275 / 360));
      if (isReady('kominka_interior')) {
        ctx.drawImage(IMGS.kominka_interior, x, y, w, h);
      }

      // Live animated fire inside Kamado & Irori when hearth is lit!
      if (state.restorations.light_hearth) {
        const fl = Math.sin(timeSec * 13) * 2;
        // Kamado firebox glow
        const kx = 18.15 * TILE;
        const ky = 10.65 * TILE;
        px(ctx, kx - 6, ky - 3, 12, 7, '#e04f24');
        px(ctx, kx - 4, ky - 2 + fl * 0.4, 8, 5, '#ffb73b');
        // Irori pit glowing embers
        const ix = 23.15 * TILE;
        const iy = 11.75 * TILE;
        px(ctx, ix - 8, iy - 4, 16, 8, '#d94521');
        px(ctx, ix - 5, iy - 3 - fl * 0.4, 10, 6, '#ffc247');
      }

      // Dust & Cobweb piles inside house before clean_house!
      state.dust.forEach((d) => {
        if (!d.cleaned) {
          const dx = d.x * TILE;
          const dy = d.y * TILE;
          softShadow(ctx, dx + 14, dy + 16, 14, 7, 0.28);
          px(ctx, dx + 5, dy + 10, 18, 9, '#7a7266');
          px(ctx, dx + 8, dy + 7, 12, 10, '#968d7f');
          px(ctx, dx + 10, dy + 9, 6, 4, '#bab1a0');
        }
      });

      // Kotatsu inside tatami room if purchased!
      if (state.upgrades.kotatsu) {
        const cx = 22.8 * TILE;
        const cy = 11.6 * TILE;
        px(ctx, cx - 20, cy - 12, 40, 28, '#4a261e');
        px(ctx, cx - 18, cy - 10, 36, 24, '#b84233');
        px(ctx, cx - 13, cy - 6, 26, 16, '#8c5a32');
        px(ctx, cx - 11, cy - 5, 22, 13, '#ab7243');
        // Tangerines bowl on kotatsu
        px(ctx, cx - 3, cy - 1, 7, 5, '#f2ede2');
        px(ctx, cx - 2, cy - 2, 3, 3, '#f08924');
        px(ctx, cx + 1, cy - 1, 3, 3, '#f08924');
      }

      // Windchime hanging on Engawa
      if (state.upgrades.windchime) {
        const wx = 25.0 * TILE;
        const wy = 13.3 * TILE;
        const sw = Math.sin(timeSec * 4) * 2;
        px(ctx, wx, wy, 6, 6, '#82d4f0');
        px(ctx, wx + 2 + sw, wy + 6, 2, 10, '#e04f4f');
      }
    },

    drawKominkaExteriorOverlay(ctx, state, month, timeSec) {
      const hr = CF.HOUSE_RECT;
      const inside =
        state.player.x >= (hr.x1 + 0.5) * TILE &&
        state.player.x <= (hr.x2 + 0.5) * TILE &&
        state.player.y >= (hr.y1 + 0.5) * TILE &&
        state.player.y <= (hr.y2 + 0.1) * TILE;

      const target = inside ? 0.0 : 1.0;
      state.roofAlpha += (target - state.roofAlpha) * 0.14;
      if (state.roofAlpha < 0.03) return;

      const key = state.restorations.repair_house ? 'kominka_repaired' : 'kominka_broken';
      if (!isReady(key)) return;
      const im = IMGS[key];
      const w = 11.4 * TILE;
      const h = Math.round(im.naturalHeight * (w / im.naturalWidth));
      const x = Math.round((hr.x1 - 0.2) * TILE);
      const y = Math.round((hr.y2 + 0.55) * TILE - h);

      ctx.save();
      ctx.globalAlpha = state.roofAlpha;
      softShadow(ctx, x + w / 2, y + h - 6, w * 0.46, 16, 0.25);
      ctx.drawImage(im, x, y, w, h);

      // Gentle winter snow dusting on roof in Dec/Jan/Feb
      if (month.season === 'winter') {
        ctx.fillStyle = 'rgba(240, 248, 255, 0.42)';
        ctx.fillRect(x + 28, y + 12, w - 56, h * 0.42);
      }

      // Chimney woodsmoke curling gently into the sky when hearth is lit!
      if (state.restorations.light_hearth) {
        for (let i = 0; i < 4; i++) {
          const p = (timeSec * 0.55 + i * 0.25) % 1;
          const sx = x + w * 0.36 + Math.sin(timeSec * 2 + i * 1.4) * (5 + p * 8);
          const sy = y + 18 - p * 54;
          ctx.fillStyle = `rgba(245, 242, 236, ${(1 - p) * 0.55})`;
          ctx.beginPath();
          ctx.arc(sx, sy, 5 + p * 10, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    },

    drawWaterReflections(ctx, month, state, timeSec) {
      ctx.save();
      ctx.globalAlpha = 0.2;
      // Soft inverted sakura & willow reflections shimmering on the clear mountain river!
      const refTrees = [
        { x: 11 * TILE + 16, col: month.season === 'spring' ? '#f5a8c0' : month.season === 'autumn' ? '#cf6e30' : '#4a8a44' },
        { x: 31 * TILE + 16, col: '#2e5e3a' }
      ];
      refTrees.forEach((rt, idx) => {
        const wob = Math.sin(timeSec * 3 + idx) * 3;
        ctx.fillStyle = rt.col;
        ctx.fillRect(rt.x - 28 + wob, 24.4 * TILE, 56, 10);
        ctx.fillRect(rt.x - 20 - wob, 25.0 * TILE, 40, 8);
      });
      // September Harvest Moon shimmering on the water!
      if (month.num === 9 && state.timeMinutes >= 960) {
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = '#fff3b5';
        ctx.beginPath();
        ctx.ellipse(14.5 * TILE, 25.6 * TILE, 16, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },

    drawFarmFence(ctx) {
      const y = CF.FARM_RECT.y1 * TILE - 8;
      for (let tx = CF.FARM_RECT.x1; tx <= CF.FARM_RECT.x2; tx++) {
        const x = tx * TILE;
        px(ctx, x, y, 5, 11, '#4a2e1b');
        px(ctx, x + 1, y + 1, 3, 9, '#855834');
        if (tx < CF.FARM_RECT.x2) {
          px(ctx, x + 5, y + 3, TILE - 5, 3, '#6e4729');
          px(ctx, x + 5, y + 3, TILE - 5, 1, '#a67549');
        }
      }
    },

    drawFarmPlots(ctx, state, timeSec) {
      Object.values(state.plots).forEach((p) => {
        const x = p.x * TILE;
        const y = p.y * TILE;
        if (p.tilled) {
          const soil = p.watered ? '#4f321c' : '#7a5232';
          const ridge = p.watered ? '#3b2413' : '#633f23';
          const hi = p.watered ? '#634127' : '#946741';
          px(ctx, x + 2, y + 2, TILE - 4, TILE - 4, soil);
          for (let ry = 6; ry < TILE - 4; ry += 7) {
            px(ctx, x + 4, y + ry, TILE - 8, 2, hi);
            px(ctx, x + 4, y + ry + 2, TILE - 8, 2, ridge);
          }
        }
        if (p.cropId) {
          const crop = CF.CROPS[p.cropId];
          const progress = p.growth / crop.days;
          const sw = Math.sin(timeSec * 3 + p.x) * 1.2;
          if (progress < 0.5) {
            px(ctx, x + 14, y + 17, 4, 8, '#3f7d36');
            px(ctx, x + 9, y + 14, 6, 4, '#6dc25b');
            px(ctx, x + 17, y + 14, 6, 4, '#6dc25b');
          } else if (progress < 1) {
            px(ctx, x + 8 + sw, y + 10, 16, 13, '#33692c');
            px(ctx, x + 10 + sw, y + 8, 12, 11, crop.leaf);
            px(ctx, x + 13 + sw, y + 6, 6, 5, '#8cd672');
          } else {
            softShadow(ctx, x + 16, y + 24, 10, 4, 0.25);
            px(ctx, x + 7, y + 7, 18, 13, '#2d5e26');
            px(ctx, x + 9, y + 5, 14, 11, crop.leaf);
            px(ctx, x + 10 + sw, y + 12, 12, 12, '#3b281c');
            px(ctx, x + 11 + sw, y + 13, 10, 10, crop.color);
            px(ctx, x + 13 + sw, y + 15, 3, 3, '#ffffff');
            if (Math.sin(timeSec * 5 + p.x * 2) > 0.25) {
              px(ctx, x + 23, y + 5, 3, 3, '#fff6a8');
            }
          }
        }
      });
    },

    drawPondKoi(ctx, state, timeSec) {
      const list = state.pondKoi && state.pondKoi.length ? state.pondKoi : [{ color: '#e64732', size: 1 }];
      const cx0 = 26.5 * TILE;
      const cy0 = 19.0 * TILE;
      list.forEach((k, i) => {
        const ang = timeSec * (0.7 + i * 0.14) + i * 2.1;
        const cx = cx0 + Math.sin(ang) * 44;
        const cy = cy0 + Math.cos(ang * 1.25) * 24;
        const w = 8 + Math.min(5, k.size * 2);
        const h = 4 + (k.size >= 2 ? 2 : 0);
        px(ctx, cx, cy, w, h, k.color);
        px(ctx, cx + 2, cy, Math.max(3, w / 3), h, '#ffffff');
      });
    },

    drawTallGrass(ctx, x, y, month, timeSec) {
      const sw = Math.sin(timeSec * 2.5 + x * 0.08) * 1.5;
      const cDark = month.season === 'autumn' ? '#635c28' : '#2b5c27';
      const cMid = month.season === 'autumn' ? '#8c833c' : '#43823b';
      const cHi = month.season === 'autumn' ? '#b3a954' : '#65ab57';
      softShadow(ctx, x + 16, y + 25, 11, 4, 0.2);
      const blades = [[6, 12, 14], [11, 8, 18], [16, 10, 16], [21, 9, 17], [25, 13, 13]];
      blades.forEach(([bx, top, len], idx) => {
        px(ctx, x + bx + sw * 0.5, y + top, 3, len, cDark);
        px(ctx, x + bx + 1 + sw * 0.5, y + top + 1, 2, len - 3, idx % 2 === 0 ? cMid : cHi);
      });
    },

    drawResourceNode(ctx, x, y, kind) {
      softShadow(ctx, x + 16, y + 25, 12, 4, 0.25);
      if (kind === 'stone') {
        px(ctx, x + 5, y + 11, 22, 15, '#47443e');
        px(ctx, x + 6, y + 12, 20, 13, '#7d7a72');
        px(ctx, x + 8, y + 9, 16, 10, '#9e9a90');
        px(ctx, x + 10, y + 10, 8, 4, '#c4c0b6');
        px(ctx, x + 7, y + 20, 7, 4, '#4d783e');
      } else if (kind === 'bamboo') {
        px(ctx, x + 9, y + 4, 6, 22, '#2d5724');
        px(ctx, x + 10, y + 5, 4, 20, '#559642');
        px(ctx, x + 17, y + 8, 6, 18, '#2d5724');
        px(ctx, x + 18, y + 9, 4, 16, '#488237');
        px(ctx, x + 10, y + 12, 4, 2, '#96d479');
        px(ctx, x + 18, y + 17, 4, 2, '#96d479');
      } else {
        // Cedar log with wood rings
        px(ctx, x + 4, y + 13, 24, 12, '#3d2415');
        px(ctx, x + 5, y + 14, 22, 10, '#73492c');
        px(ctx, x + 6, y + 15, 18, 4, '#94623e');
        px(ctx, x + 23, y + 15, 4, 8, '#d4af82');
      }
    },

    drawForage(ctx, x, y, itemId, timeSec) {
      const bob = Math.sin(timeSec * 3.5 + x) * 1.2;
      softShadow(ctx, x + 16, y + 25, 9, 3, 0.22);
      if (itemId === 'bamboo_shoot') {
        px(ctx, x + 11, y + 10 + bob, 10, 15, '#47301b');
        px(ctx, x + 12, y + 11 + bob, 8, 13, '#8a653d');
        px(ctx, x + 14, y + 7 + bob, 4, 7, '#79ab46');
      } else if (itemId === 'mushroom') {
        px(ctx, x + 12, y + 16, 8, 9, '#ebe0cb');
        px(ctx, x + 7, y + 9 + bob, 18, 9, '#4d2018');
        px(ctx, x + 8, y + 10 + bob, 16, 7, '#ba4634');
        px(ctx, x + 11, y + 12 + bob, 3, 2, '#fff3d6');
        px(ctx, x + 18, y + 13 + bob, 3, 2, '#fff3d6');
      } else if (itemId === 'persimmon') {
        px(ctx, x + 10, y + 12 + bob, 12, 12, '#693212');
        px(ctx, x + 11, y + 13 + bob, 10, 10, '#eb7723');
        px(ctx, x + 13, y + 10 + bob, 6, 3, '#467a38');
      } else {
        px(ctx, x + 9, y + 12 + bob, 14, 11, '#26592b');
        px(ctx, x + 10, y + 13 + bob, 12, 9, '#469c4c');
        px(ctx, x + 13, y + 11 + bob, 6, 4, '#79cf74');
      }
    },

    drawBug(ctx, b, timeSec) {
      const bx = b.x + Math.sin(timeSec * 3.4 + b.seed) * (b.flying ? 12 : 0.5);
      const by = b.y + Math.cos(timeSec * 4.2 + b.seed) * (b.flying ? 7 : 0.5);
      const flap = Math.sin(timeSec * 18 + b.seed) > 0 ? 1 : 0;
      if (b.itemId === 'bug_butterfly') {
        px(ctx, bx - 3, by - 2, 4, 4, '#fff9db');
        if (flap) px(ctx, bx + 2, by - 3, 4, 4, '#fff9db');
      } else if (b.itemId === 'bug_dragonfly') {
        px(ctx, bx - 4, by, 8, 2, '#e03c28');
        if (flap) px(ctx, bx - 1, by - 4, 3, 10, 'rgba(255,255,255,0.72)');
      } else if (b.itemId === 'bug_kabuto') {
        px(ctx, bx - 3, by - 3, 7, 9, '#2b160c');
        px(ctx, bx - 2, by - 2, 5, 7, '#4d2b18');
        px(ctx, bx - 1, by - 6, 3, 4, '#241209');
      } else {
        px(ctx, bx - 2, by - 3, 5, 8, '#4a3520');
        px(ctx, bx - 1, by - 2, 3, 6, '#876f50');
      }
    },

    drawWildlife(ctx, w, timeSec) {
      const bob = Math.sin(timeSec * 3 + w.x) > 0 ? 0 : 1;
      softShadow(ctx, w.x, w.y + 8, 8, 3, 0.22);
      if (w.photoId === 'photo_kingfisher') {
        px(ctx, w.x - 5, w.y - 3 + bob, 10, 8, '#1a5a7a');
        px(ctx, w.x - 4, w.y - 2 + bob, 8, 6, '#289fd6');
        px(ctx, w.x - 2, w.y + 1 + bob, 6, 4, '#eb7c28');
        px(ctx, w.x + 5, w.y - 1 + bob, 5, 2, '#242424');
      } else if (w.photoId === 'photo_tanuki') {
        px(ctx, w.x - 8, w.y - 4 + bob, 16, 12, '#473220');
        px(ctx, w.x - 7, w.y - 3 + bob, 14, 10, '#856444');
        px(ctx, w.x - 4, w.y - 1 + bob, 8, 6, '#ded0b6');
        px(ctx, w.x - 3, w.y + bob, 2, 2, '#1f1a16');
        px(ctx, w.x + 2, w.y + bob, 2, 2, '#1f1a16');
      } else {
        px(ctx, w.x - 6, w.y - 6 + bob, 12, 13, '#544232');
        px(ctx, w.x - 5, w.y - 5 + bob, 10, 11, '#8c7258');
        px(ctx, w.x - 4, w.y - 2 + bob, 3, 3, '#ffe36e');
        px(ctx, w.x + 1, w.y - 2 + bob, 3, 3, '#ffe36e');
      }
    },

    drawCardboardBox(ctx, x, y) {
      softShadow(ctx, x + 16, y + 22, 14, 5, 0.24);
      px(ctx, x + 4, y + 6, 24, 18, '#593d23');
      px(ctx, x + 5, y + 7, 22, 16, '#c49660');
      px(ctx, x + 6, y + 8, 20, 5, '#d9ac77');
      px(ctx, x + 5, y + 13, 22, 2, '#8c663b');
    },

    drawDoghouse(ctx, x, y) {
      softShadow(ctx, x + 18, y + 28, 18, 6, 0.24);
      px(ctx, x + 3, y + 8, 30, 22, '#4a2e1b');
      px(ctx, x + 5, y + 10, 26, 18, '#b57c48');
      px(ctx, x, y + 2, 36, 10, '#4f2119');
      px(ctx, x + 2, y + 3, 32, 8, '#a83c2c');
      px(ctx, x + 12, y + 15, 12, 13, '#2e1d13');
    },

    drawShishiOdoshi(ctx, x, y, timeSec) {
      const tip = (timeSec % 4.5) > 4.0 ? 4 : 0;
      px(ctx, x + 6, y + 14, 18, 11, '#5e5c55');
      px(ctx, x + 8, y + 15, 14, 8, '#7d7a72');
      px(ctx, x + 4, y + 8 + tip, 20, 5, '#599c43');
      if (tip > 0) px(ctx, x + 1, y + 13, 6, 7, '#a8e8fc');
    },

    drawFlagpole(ctx, x, y, month, state, timeSec) {
      px(ctx, x + 14, y - 48, 4, 68, '#543822');
      px(ctx, x + 15, y - 47, 2, 66, '#966d43');
      px(ctx, x + 12, y - 52, 8, 6, '#e3b53b');
      const wv = Math.sin(timeSec * 5) * 3;
      if (month.num === 5 && state.crafted.koinobori) {
        px(ctx, x + 18, y - 44 + wv * 0.4, 24, 8, '#2b5a8a');
        px(ctx, x + 18, y - 32 + wv * 0.6, 20, 7, '#d94536');
        px(ctx, x + 18, y - 21 + wv * 0.8, 16, 6, '#4fa148');
      } else if (month.num === 7 && state.crafted.tanabata) {
        px(ctx, x + 8, y - 36, 16, 10, '#58a346');
        px(ctx, x + 6, y - 24 + wv * 0.4, 4, 10, '#ff7799');
        px(ctx, x + 14, y - 22 - wv * 0.4, 4, 10, '#66ccff');
        px(ctx, x + 22, y - 24 + wv * 0.3, 4, 10, '#ffe066');
      }
    },

    drawHydrangea(ctx, x, y, month) {
      softShadow(ctx, x + 16, y + 24, 16, 6, 0.22);
      px(ctx, x + 2, y + 8, 28, 18, '#244d26');
      px(ctx, x + 4, y + 6, 24, 16, '#3a7a3e');
      px(ctx, x + 7, y + 5, 18, 12, '#4d9652');
      if (month.num === 6 || month.num === 7) {
        // Lush June Hydrangea flower spheres!
        px(ctx, x + 5, y + 7, 8, 8, '#6ca3f0');
        px(ctx, x + 7, y + 8, 4, 4, '#a6ccff');
        px(ctx, x + 17, y + 6, 9, 8, '#967af0');
        px(ctx, x + 19, y + 7, 4, 4, '#c7b5ff');
        px(ctx, x + 12, y + 13, 8, 8, '#7ab8fa');
      }
    },

    drawStoneLantern(ctx, x, y, state, timeSec) {
      softShadow(ctx, x + 16, y + 26, 10, 4, 0.22);
      px(ctx, x + 9, y + 18, 14, 9, '#57544d');
      px(ctx, x + 10, y + 19, 12, 7, '#87837a');
      px(ctx, x + 11, y + 9, 10, 10, '#737067');
      px(ctx, x + 12, y + 10, 8, 8, '#9c988e');
      px(ctx, x + 7, y + 4, 18, 6, '#57544d');
      px(ctx, x + 8, y + 5, 16, 4, '#87837a');
      const isNight = state.timeMinutes >= 1000 || state.timeMinutes < 380;
      if (state.upgrades.lanterns || isNight) {
        const flick = Math.sin(timeSec * 8 + x) > 0 ? '#ffe896' : '#ffd166';
        px(ctx, x + 13, y + 12, 6, 5, flick);
      }
    },

    drawSignpost(ctx, x, y) {
      softShadow(ctx, x + 16, y + 24, 9, 3, 0.22);
      px(ctx, x + 14, y + 12, 4, 14, '#4a2e1b');
      px(ctx, x + 5, y + 4, 22, 12, '#4a2e1b');
      px(ctx, x + 6, y + 5, 20, 10, '#bd8a55');
      px(ctx, x + 7, y + 6, 18, 8, '#deb885');
      px(ctx, x + 9, y + 8, 12, 2, '#5e3c24');
      px(ctx, x + 9, y + 11, 9, 2, '#5e3c24');
    },

    drawBench(ctx, x, y) {
      softShadow(ctx, x + 16, y + 22, 18, 5, 0.22);
      px(ctx, x - 2, y + 8, 36, 10, '#4a2c18');
      px(ctx, x, y + 9, 32, 8, '#a66b3d');
      px(ctx, x, y + 9, 32, 3, '#c78854');
      px(ctx, x + 3, y + 18, 5, 6, '#59361e');
      px(ctx, x + 24, y + 18, 5, 6, '#59361e');
    },

    drawVillageHeadHouse(ctx, x, y, month, timeMinutes) {
      const w = 152, h = 122;
      softShadow(ctx, x + w / 2, y + h - 4, w * 0.46, 14, 0.24);
      // Cream shikkui timber walls
      px(ctx, x + 8, y + 54, w - 16, h - 58, '#473020');
      px(ctx, x + 12, y + 58, w - 24, h - 64, '#ede2cd');
      // Timber posts
      for (let bx = 12; bx < w - 12; bx += 32) px(ctx, x + bx, y + 58, 5, h - 64, '#593924');
      // Sliding wooden door & glowing shoji window
      px(ctx, x + 24, y + 72, 34, 44, '#6e4729');
      px(ctx, x + 28, y + 76, 26, 36, '#8c5e3a');
      const winCol = timeMinutes >= 1000 ? '#ffe08a' : '#d6c8ad';
      px(ctx, x + 84, y + 74, 42, 26, '#543622');
      px(ctx, x + 87, y + 77, 36, 20, winCol);
      // Steep slate tiled roof
      const rMain = month.season === 'winter' ? '#d9e5ec' : '#46505e';
      const rDark = month.season === 'winter' ? '#b3c4cf' : '#2e3640';
      px(ctx, x, y + 10, w, 52, '#242a33');
      px(ctx, x + 3, y + 13, w - 6, 46, rMain);
      for (let ry = 20; ry < 56; ry += 9) px(ctx, x + 4, y + ry, w - 8, 3, rDark);
      px(ctx, x + 12, y + 8, w - 24, 9, '#626f80');
    },

    drawFestivalStall(ctx, x, y, timeSec) {
      const w = 112, h = 72;
      softShadow(ctx, x + w / 2, y + h - 2, 52, 10, 0.24);
      px(ctx, x + 6, y + 22, w - 12, h - 24, '#4a2c19');
      px(ctx, x + 10, y + 26, w - 20, h - 30, '#8f5a33');
      // Red & white matsuri striped awning
      px(ctx, x, y + 4, w, 22, '#3d1b16');
      for (let i = 0; i < 7; i++) {
        px(ctx, x + 2 + i * 15, y + 6, 15, 18, i % 2 === 0 ? '#cc362b' : '#faf2e1');
      }
      // Glowing paper chochin lanterns
      const sw = Math.sin(timeSec * 4) * 1.5;
      [x + 14, x + 52, x + 90].forEach((lx) => {
        px(ctx, lx + sw, y + 26, 10, 12, '#ff6644');
        px(ctx, lx + 2 + sw, y + 28, 6, 8, '#ffe08a');
      });
    },

    drawFestivalLanternStrings(ctx, timeSec) {
      for (let lx = 36; lx <= 44; lx += 1.6) {
        const x = lx * TILE;
        const y = 31.2 * TILE - 32 + Math.sin(timeSec * 2 + lx) * 2;
        const col = Math.floor(lx) % 2 === 0 ? '#e64539' : '#fff5de';
        px(ctx, x, y, 8, 10, '#3d2219');
        px(ctx, x + 1, y + 1, 6, 8, col);
      }
    },

    // Rich 28x42 16-bit character sprite with soft dark-brown outlines & animated visible tools!
    drawCharacter(ctx, cx, cy, dir, moving, timeSec, role, activeChore, raining, sitting, fishing) {
      const x = Math.round(cx);
      const y = Math.round(cy);
      const bob = moving ? Math.abs(Math.sin(timeSec * 12)) * 2.2 : 0;
      const stride = moving ? Math.sin(timeSec * 12) * 3 : 0;

      softShadow(ctx, x, y + 5, 10, 4, 0.28);

      // Legs / Straw sandals
      if (!sitting) {
        px(ctx, x - 6, y - 2 + (stride > 0 ? -2 : 0), 5, 7, '#3b2619');
        px(ctx, x + 1, y - 2 + (stride < 0 ? -2 : 0), 5, 7, '#3b2619');
        px(ctx, x - 5, y + 2 + (stride > 0 ? -2 : 0), 4, 3, '#c7a46c');
        px(ctx, x + 2, y + 2 + (stride < 0 ? -2 : 0), 4, 3, '#c7a46c');
      }

      // Outfit palette per character
      let coat = '#375473', coatHi = '#4d7196', obi = '#22364a', hair = '#2e221b';
      if (role === 'village_head') { coat = '#365441'; coatHi = '#4c735a'; obi = '#22362a'; hair = '#9ca1a6'; }
      else if (role === 'old_lady') { coat = '#6b4775'; coatHi = '#875c94'; obi = '#f5efe2'; hair = '#d4d7db'; }
      else if (role === 'peddler') { coat = '#2f4d73'; coatHi = '#456a99'; obi = '#bd8e52'; hair = '#30241e'; }
      else if (raining) { coat = '#c2a35b'; coatHi = '#dec076'; obi = '#856b32'; }

      // Torso with dark-brown outline & shading folds
      px(ctx, x - 9, y - 18 - bob, 18, 17, '#332219');
      px(ctx, x - 8, y - 17 - bob, 16, 15, coat);
      px(ctx, x - 6, y - 16 - bob, 6, 12, coatHi);
      px(ctx, x - 8, y - 8 - bob, 16, 4, obi);
      // White inner kimono collar
      px(ctx, x - 3, y - 17 - bob, 6, 6, '#f5efe2');
      // Old lady white apron
      if (role === 'old_lady') px(ctx, x - 6, y - 12 - bob, 12, 9, '#f5efe2');

      // Head with warm skin shading
      px(ctx, x - 8, y - 32 - bob, 16, 15, '#3b2619');
      px(ctx, x - 7, y - 31 - bob, 14, 13, '#f2cba3');
      px(ctx, x - 6, y - 30 - bob, 12, 5, '#fad9b8');

      // Hair / Face
      px(ctx, x - 7, y - 32 - bob, 14, 5, hair);
      if (role === 'old_lady') px(ctx, x - 4, y - 36 - bob, 8, 5, hair); // bun
      if (role === 'peddler') px(ctx, x - 8, y - 30 - bob, 16, 4, '#f5efe2'); // headband
      if (dir !== 'up') {
        px(ctx, x - 4, y - 24 - bob, 2, 3, '#261b15');
        px(ctx, x + 2, y - 24 - bob, 2, 3, '#261b15');
        px(ctx, x - 6, y - 21 - bob, 2, 2, 'rgba(224,126,110,0.55)');
        px(ctx, x + 4, y - 21 - bob, 2, 2, 'rgba(224,126,110,0.55)');
        if (role === 'village_head') px(ctx, x - 3, y - 20 - bob, 6, 2, '#d9dde0'); // mustache
      }

      // Iconic Japanese straw farmer hat (or conical straw rain hat in rain!) for player
      if (role === 'player') {
        if (raining) {
          px(ctx, x - 14, y - 33 - bob, 28, 5, '#4a3219');
          px(ctx, x - 13, y - 32 - bob, 26, 4, '#d6b667');
          px(ctx, x - 9, y - 37 - bob, 18, 6, '#e8ca7d');
          px(ctx, x - 5, y - 40 - bob, 10, 4, '#f2d994');
        } else {
          px(ctx, x - 12, y - 34 - bob, 24, 5, '#4a3219');
          px(ctx, x - 11, y - 33 - bob, 22, 4, '#dec176');
          px(ctx, x - 8, y - 38 - bob, 16, 6, '#edd38e');
          px(ctx, x - 8, y - 34 - bob, 16, 2, '#b84232');
        }
      }

      // Animated Visible Held Tool during Chores!
      if (role === 'player' && activeChore) {
        const swing = Math.sin(timeSec * 16);
        const tx = dir === 'left' ? x - 16 : dir === 'right' ? x + 10 : x + 8;
        const ty = dir === 'up' ? y - 22 : y - 12;
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(swing * 0.75);
        const tool = activeChore.tool || 'hand';
        if (tool === 'sickle') {
          px(ctx, -2, -2, 4, 10, '#85532b');
          px(ctx, -2, -10, 12, 4, '#dce6ed');
          px(ctx, 6, -12, 4, 6, '#eef7fa');
        } else if (tool === 'broom') {
          px(ctx, -1, -12, 3, 18, '#85532b');
          px(ctx, -5, 4, 11, 8, '#d4ad5d');
        } else if (tool === 'hammer' || tool === 'axe' || tool === 'hoe') {
          px(ctx, -1, -4, 3, 14, '#85532b');
          px(ctx, -6, -10, 13, 6, '#6e7a85');
          px(ctx, -5, -9, 10, 3, '#aebbc7');
        } else if (tool === 'watering_can') {
          px(ctx, -5, -4, 11, 9, '#4c8bab');
          px(ctx, 5, -6, 6, 3, '#72b5d6');
        }
        ctx.restore();
      } else if (role === 'player' && fishing) {
        px(ctx, x + 7, y - 22, 3, 24, '#7d532d');
      }
    },

    drawShiba(ctx, dog, timeSec) {
      const x = Math.round(dog.x);
      const y = Math.round(dog.y);
      const wag = Math.sin(timeSec * (dog.adopted ? 12 : 5)) * 2.5;
      softShadow(ctx, x, y + 5, 10, 4, 0.24);
      px(ctx, x - 11, y - 8 + wag, 5, 5, '#c77426');
      px(ctx, x - 9, y - 9, 18, 12, '#4a2c16');
      px(ctx, x - 8, y - 8, 16, 10, '#de8c3a');
      px(ctx, x - 5, y - 3, 10, 5, '#faf0dc');
      px(ctx, x - 7, y + 1, 4, 5, '#f2dfc2');
      px(ctx, x + 3, y + 1, 4, 5, '#f2dfc2');
      const hx = dog.facing >= 0 ? x + 3 : x - 13;
      px(ctx, hx - 1, y - 16, 12, 11, '#4a2c16');
      px(ctx, hx, y - 15, 10, 9, '#e69745');
      px(ctx, hx + 2, y - 10, 6, 4, '#faf0dc');
      px(ctx, hx, y - 19, 4, 4, '#c47225');
      px(ctx, hx + 6, y - 19, 4, 4, '#c47225');
      px(ctx, hx + 2, y - 12, 2, 2, '#1f1814');
      px(ctx, hx + 6, y - 12, 2, 2, '#1f1814');
      if (dog.adopted) px(ctx, hx + 1, y - 6, 8, 3, '#c73a2c');
    },

    drawCalicoCat(ctx, cat, timeSec) {
      const x = Math.round(cat.x);
      const y = Math.round(cat.y);
      const tail = Math.sin(timeSec * 4) * 2.5;
      softShadow(ctx, x, y + 5, 8, 3, 0.22);
      px(ctx, x - 10, y - 9 + tail, 3, 8, '#302a27');
      px(ctx, x - 8, y - 8, 16, 11, '#42342c');
      px(ctx, x - 7, y - 7, 14, 9, '#fffaf0');
      px(ctx, x - 5, y - 7, 5, 5, '#de7f31');
      px(ctx, x + 1, y - 5, 4, 4, '#36302c');
      px(ctx, x + 2, y - 14, 10, 9, '#42342c');
      px(ctx, x + 3, y - 13, 8, 7, '#fffaf0');
      px(ctx, x + 3, y - 16, 3, 3, '#de7f31');
      px(ctx, x + 8, y - 16, 3, 3, '#36302c');
      px(ctx, x + 4, y - 10, 2, 2, '#1f1916');
      px(ctx, x + 8, y - 10, 2, 2, '#1f1916');
    },

    drawFishingLine(ctx, player, fishing, timeSec) {
      const rx = player.x + 8;
      const ry = player.y - 20;
      const bx = fishing.bobberX;
      const by = fishing.bobberY + (fishing.state === 'bite' ? Math.sin(timeSec * 30) * 3 : Math.sin(timeSec * 4) * 1);
      ctx.strokeStyle = 'rgba(240, 248, 255, 0.82)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(bx, by); ctx.stroke();

      ctx.strokeStyle = fishing.state === 'bite' ? '#ffffff' : 'rgba(220,245,255,0.6)';
      ctx.beginPath(); ctx.arc(bx, by + 2, 5 + ((timeSec * 12) % 9), 0, Math.PI * 2); ctx.stroke();

      px(ctx, bx - 3, by - 4, 6, 4, '#d93d2e');
      px(ctx, bx - 3, by, 6, 3, '#ffffff');
    },

    drawChoreProgressRing(ctx, cx, cy, progress) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(42, 29, 20, 0.78)';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(246, 239, 224, 0.25)';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, progress));
      ctx.strokeStyle = '#f2c14e';
      ctx.stroke();
      ctx.restore();
    }
  };

  CF.Renderer = Renderer;
})(window.ChillFarmer);
