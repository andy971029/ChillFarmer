window.ChillFarmer = window.ChillFarmer || {};

(function (CF) {
  const TILE = CF.TILE;

  // Complete unified 16-bit PNG sprite bank (buildings, trees, characters, pets, bridge, pier, pond & props!)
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
    tree_pine_green: 'assets/tree_pine_green.png',
    tree_pine_winter: 'assets/tree_pine_winter.png',
    tree_bamboo: 'assets/tree_bamboo.png',
    // Real Nano Banana sliced 16-bit characters & pets!
    char_player: 'assets/char_player.png',
    char_player_flip: 'assets/char_player_flip.png',
    char_village_head: 'assets/char_village_head.png',
    char_old_lady: 'assets/char_old_lady.png',
    char_peddler: 'assets/char_peddler.png',
    pet_shiba_r: 'assets/pet_shiba_r.png',
    pet_shiba_l: 'assets/pet_shiba_l.png',
    pet_shiba_stray: 'assets/pet_shiba_stray.png',
    pet_cat: 'assets/pet_cat.png',
    // Architectural & Garden Props
    bridge_repaired: 'assets/bridge_repaired.png',
    bridge_broken: 'assets/bridge_broken.png',
    fishing_pier: 'assets/fishing_pier.png',
    pond_restored: 'assets/pond_restored.png',
    pond_dry: 'assets/pond_dry.png',
    prop_lantern_lit: 'assets/prop_lantern_lit.png',
    prop_lantern_off: 'assets/prop_lantern_off.png',
    prop_signpost: 'assets/prop_signpost.png',
    prop_hydrangea_bloom: 'assets/prop_hydrangea_bloom.png',
    prop_hydrangea_leaf: 'assets/prop_hydrangea_leaf.png',
    prop_doghouse: 'assets/prop_doghouse.png',
    prop_box: 'assets/prop_box.png',
    prop_grass_green: 'assets/prop_grass_green.png',
    prop_grass_autumn: 'assets/prop_grass_autumn.png',
    prop_log: 'assets/prop_log.png',
    prop_rock: 'assets/prop_rock.png',
    prop_festival_stall: 'assets/prop_festival_stall.png',
    prop_bench: 'assets/prop_bench.png'
  };

  const IMGS = {};
  let loadedCount = 0;
  const totalAssets = Object.keys(ASSET_URLS).length;

  Object.entries(ASSET_URLS).forEach(([key, url]) => {
    const im = new Image();
    im.onload = () => { loadedCount++; };
    im.src = url + '?v=8';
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
    getLoadProgress() { return loadedCount / totalAssets; },

    drawWorld(ctx, state, camX, camY, viewW, viewH, zoom, timeSec) {
      const month = CF.MONTHS[state.monthIndex];
      const world = CF.World;

      // 1. Painterly Seamless Terrain (meadow, organic paths, stone plaza, river, cedar-framed farm loam)
      CF.Terrain.drawTerrainLayer(ctx, state, camX, camY, viewW, viewH, zoom, timeSec);

      // 2. River Reflections + Full 16-bit Bridge, Fishing Pier, & Organic Stone Koi Pond PNGs!
      this.drawWaterReflections(ctx, month, state, timeSec);
      this.drawRiverStructures(ctx, state);
      this.drawKoiPondLayer(ctx, state, timeSec);

      // 3. Tilled Soil Furrows & Hand-Shaded Crops
      this.drawFarmPlots(ctx, state, timeSec);

      // 4. Kominka Cutaway Interior (revealed seamlessly under fading roof!)
      this.drawKominkaInteriorLayer(ctx, state, month, timeSec);

      // 5. Depth-sorted entities, props, buildings, trees, characters & pets
      const drawables = [];

      // Tall Grass (16-bit shaded PNG)
      state.weeds.forEach((w) => {
        if (!w.cleared) {
          drawables.push({
            y: (w.y + 0.85) * TILE,
            draw: () => this.drawSpriteBottom(ctx, month.season === 'autumn' ? 'prop_grass_autumn' : 'prop_grass_green', (w.x + 0.5) * TILE, (w.y + 0.92) * TILE, 34, true)
          });
        }
      });

      // Cedar Logs, Mossy Rocks, Harvestable Bamboo
      state.logs.forEach((l) => {
        if (!l.chopped) {
          drawables.push({
            y: (l.y + 0.82) * TILE,
            draw: () => {
              const cx = (l.x + 0.5) * TILE, by = (l.y + 0.9) * TILE;
              if (l.kind === 'wood') this.drawSpriteBottom(ctx, 'prop_log', cx, by, 40, true);
              else if (l.kind === 'stone') this.drawSpriteBottom(ctx, 'prop_rock', cx, by, 38, true);
              else this.drawSpriteBottom(ctx, 'tree_bamboo', cx, by, 48, true);
            }
          });
        }
      });

      // Seasonal Forageables
      state.forage.forEach((f) => {
        if (!f.picked) drawables.push({ y: (f.y + 0.8) * TILE, draw: () => this.drawForage(ctx, f.x * TILE, f.y * TILE, f.itemId, timeSec) });
      });

      // Catchable Bugs & Photographable Wildlife
      state.bugs.forEach((b) => { if (!b.caught) drawables.push({ y: b.y + 12, draw: () => this.drawBug(ctx, b, timeSec) }); });
      state.wildlife.forEach((w) => { if (w.visible) drawables.push({ y: w.y + 12, draw: () => this.drawWildlife(ctx, w, timeSec) }); });

      // Hydrangea Bush (16-bit PNG)
      const hydKey = (month.num === 6 || month.num === 7) ? 'prop_hydrangea_bloom' : 'prop_hydrangea_leaf';
      drawables.push({
        y: (world.stations.hydrangea.y + 0.8) * TILE,
        draw: () => this.drawSpriteBottom(ctx, hydKey, (world.stations.hydrangea.x + 0.5) * TILE, (world.stations.hydrangea.y + 0.95) * TILE, 50, true)
      });

      // Cardboard Box (before Shiba adopted) & Cedar Doghouse (after crafted)
      if (!state.dog.adopted) {
        drawables.push({ y: 15.8 * TILE, draw: () => this.drawSpriteBottom(ctx, 'prop_box', 14.6 * TILE, 16.0 * TILE, 36, true) });
      }
      if (state.crafted.doghouse) {
        drawables.push({ y: 15.5 * TILE, draw: () => this.drawSpriteBottom(ctx, 'prop_doghouse', 14.2 * TILE, 15.6 * TILE, 54, true) });
      }

      // Shishi-odoshi bamboo fountain & Seasonal Flagpole
      if (state.crafted.shishi_odoshi) {
        drawables.push({ y: 17.8 * TILE, draw: () => this.drawShishiOdoshi(ctx, 28.4 * TILE, 17.0 * TILE, timeSec) });
      }
      drawables.push({
        y: (world.stations.flagpole.y + 0.8) * TILE,
        draw: () => this.drawFlagpole(ctx, world.stations.flagpole.x * TILE, world.stations.flagpole.y * TILE, month, state, timeSec)
      });

      // Stone Lanterns (16-bit mossy carved pagoda lantern PNG!)
      const isNight = state.timeMinutes >= 1000 || state.timeMinutes < 380;
      const lnKey = (state.upgrades.lanterns || isNight) ? 'prop_lantern_lit' : 'prop_lantern_off';
      world.lanterns.forEach((ln) => {
        drawables.push({
          y: (ln.y + 0.8) * TILE,
          draw: () => this.drawSpriteBottom(ctx, lnKey, (ln.x + 0.5) * TILE, (ln.y + 0.9) * TILE, 34, true)
        });
      });

      // Wooden Signposts (positioned cleanly with zero overlap on lanterns or NPCs!)
      [{ x: 10.6, y: 14.4 }, { x: 32.5, y: 14.4 }, { x: 20.6, y: 22.0 }, { x: 25.4, y: 29.4 }].forEach((sg) => {
        drawables.push({
          y: (sg.y + 0.7) * TILE,
          draw: () => this.drawSpriteBottom(ctx, 'prop_signpost', (sg.x + 0.5) * TILE, (sg.y + 0.85) * TILE, 34, true)
        });
      });

      // Benches (16-bit cedar bench PNG!)
      drawables.push({ y: (world.stations.bench.y + 0.6) * TILE, draw: () => this.drawSpriteBottom(ctx, 'prop_bench', (world.stations.bench.x + 0.5) * TILE, (world.stations.bench.y + 0.75) * TILE, 50, true) });
      drawables.push({ y: (world.stations.festivalBench.y + 0.6) * TILE, draw: () => this.drawSpriteBottom(ctx, 'prop_bench', (world.stations.festivalBench.x + 0.5) * TILE, (world.stations.festivalBench.y + 0.75) * TILE, 50, true) });

      // Stone Well (stone_well.png)
      drawables.push({
        y: (world.stations.well.y + 0.75) * TILE,
        draw: () => this.drawWellSprite(ctx, world.stations.well.x * TILE, world.stations.well.y * TILE, state.restorations.repair_well)
      });

      // Inari Shrine, Twin Torii Gates, Temple Bell Tower
      drawables.push({ y: 6.4 * TILE, draw: () => this.drawSpriteBottom(ctx, 'shrine_inari', 6.8 * TILE, 6.4 * TILE, 176, true) });
      drawables.push({
        y: 6.6 * TILE,
        draw: () => {
          const off = state.bellSwing > 0 ? Math.sin(state.bellSwing * 18) * 1.8 : 0;
          this.drawSpriteBottom(ctx, 'bell_tower', 12.2 * TILE + off, 6.6 * TILE, 138, true);
        }
      });
      drawables.push({ y: 12.9 * TILE, draw: () => this.drawSpriteBottom(ctx, 'torii_gate', 8.5 * TILE, 13.0 * TILE, 134, false) });
      drawables.push({ y: 9.3 * TILE, draw: () => this.drawSpriteBottom(ctx, 'torii_gate', 8.5 * TILE, 9.4 * TILE, 134, false) });

      // South Aoba Village: Showa Dagashiya & Village Head House
      drawables.push({ y: 32.3 * TILE, draw: () => this.drawSpriteBottom(ctx, 'dagashiya', 17.5 * TILE, 32.3 * TILE, 224, true) });
      drawables.push({ y: 32.3 * TILE, draw: () => this.drawSpriteBottom(ctx, 'village_house', 30.5 * TILE, 32.3 * TILE, 218, true) });

      // August Festival Yatai Stall (16-bit PNG!)
      if (month.num === 8) {
        drawables.push({ y: 31.8 * TILE, draw: () => this.drawSpriteBottom(ctx, 'prop_festival_stall', 39.5 * TILE, 32.0 * TILE, 132, true) });
      }

      // Trees & Bamboo
      world.trees.forEach((tr) => {
        drawables.push({
          y: (tr.y + 0.9) * TILE,
          draw: () => this.drawTreeSprite(ctx, tr.x * TILE + 16, (tr.y + 0.9) * TILE, tr.kind, month, timeSec)
        });
      });

      // NPCs (Baked 16-bit shaded sprites!)
      const vhPos = state.storyStep < 2 ? { x: 20 * TILE + 16, y: 15.6 * TILE } : { x: world.stations.villageHead.x * TILE, y: world.stations.villageHead.y * TILE };
      drawables.push({ y: vhPos.y + 6, draw: () => this.drawNPC(ctx, 'char_village_head', vhPos.x, vhPos.y, timeSec, 0) });
      drawables.push({ y: world.stations.dagashiya.y * TILE + 6, draw: () => this.drawNPC(ctx, 'char_old_lady', world.stations.dagashiya.x * TILE, world.stations.dagashiya.y * TILE, timeSec, 1) });
      drawables.push({ y: world.stations.peddler.y * TILE + 6, draw: () => this.drawNPC(ctx, 'char_peddler', world.stations.peddler.x * TILE, world.stations.peddler.y * TILE, timeSec, 2) });

      // Pets (Baked 16-bit Shiba Inu & Calico Cat!)
      drawables.push({
        y: state.dog.y + 6,
        draw: () => {
          const key = !state.dog.adopted ? 'pet_shiba_stray' : (state.dog.facing >= 0 ? 'pet_shiba_r' : 'pet_shiba_l');
          const hop = state.dog.adopted ? Math.abs(Math.sin(timeSec * 5)) * 1.4 : 0;
          this.drawSpriteBottom(ctx, key, state.dog.x, state.dog.y + 6 - hop, 36, true);
        }
      });
      drawables.push({
        y: state.cat.y + 6,
        draw: () => this.drawSpriteBottom(ctx, 'pet_cat', state.cat.x, state.cat.y + 6, 32, true)
      });

      // Player (Baked 16-bit 4-dir walk frames + rain cape + animated visible tools!)
      const rainingOut = state.weather === 'rain' && state.roofAlpha > 0.5;
      drawables.push({
        y: state.player.y + 6,
        draw: () => this.drawPlayerSprite(ctx, state.player, state.activeChore, rainingOut, state.fishing && state.fishing.active, timeSec)
      });

      drawables.sort((a, b) => a.y - b.y);
      for (let i = 0; i < drawables.length; i++) drawables[i].draw();

      // 6. Kominka Exterior Roof Overlay (fades smoothly on enter!)
      this.drawKominkaExteriorOverlay(ctx, state, month, timeSec);

      // 7. August Festival hanging paper lanterns
      if (month.num === 8) this.drawFestivalLanternStrings(ctx, timeSec);

      // 8. Fishing line & bobber
      if (state.fishing && state.fishing.active) this.drawFishingLine(ctx, state.player, state.fishing, timeSec);

      // 9. Target tile highlight & active chore progress ring
      if (state.activeTarget && state.activeTarget.tileX !== undefined && !state.activeChore) {
        const tx = state.activeTarget.tileX * TILE;
        const ty = state.activeTarget.tileY * TILE;
        ctx.strokeStyle = 'rgba(255, 248, 210, 0.82)';
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 1, ty + 1, TILE - 2, TILE - 2);
      }
      if (state.activeChore) {
        this.drawChoreProgressRing(ctx, state.player.x, state.player.y - 48, state.activeChore.progress);
      }
    },

    drawSpriteBottom(ctx, key, cx, bottomY, targetW, shadow = true) {
      if (!isReady(key)) return;
      const im = IMGS[key];
      const targetH = Math.round(im.naturalHeight * (targetW / im.naturalWidth));
      if (shadow) softShadow(ctx, cx, bottomY - 3, targetW * 0.38, Math.max(4, Math.min(14, targetW * 0.11)), 0.23);
      ctx.drawImage(im, Math.round(cx - targetW / 2), Math.round(bottomY - targetH), targetW, targetH);
    },

    drawRiverStructures(ctx, state) {
      // Full 16-bit wooden fishing pier (x: 16..18, y: 23..26)
      if (isReady('fishing_pier')) {
        ctx.drawImage(IMGS.fishing_pier, Math.round(16 * TILE - 6), Math.round(23 * TILE - 2), 76, 102);
      }
      // Full 16-bit cedar footbridge with Giboshi brass caps (x: 23..25, y: 23..29)
      const bKey = state.restorations.repair_bridge ? 'bridge_repaired' : 'bridge_broken';
      if (isReady(bKey)) {
        // Soft water reflection shadow under bridge
        ctx.fillStyle = 'rgba(20, 44, 58, 0.24)';
        ctx.fillRect(23 * TILE - 6, 24.4 * TILE, 80, 122);
        ctx.drawImage(IMGS[bKey], Math.round(23 * TILE - 10), Math.round(23 * TILE - 4), 84, 198);
      }
    },

    drawKoiPondLayer(ctx, state, timeSec) {
      const key = state.restorations.restore_pond ? 'pond_restored' : 'pond_dry';
      const px0 = CF.POND_RECT.x1 * TILE - 6;
      const py0 = CF.POND_RECT.y1 * TILE - 3;
      if (isReady(key)) {
        ctx.drawImage(IMGS[key], px0, py0, 172, 134);
      }
      if (state.restorations.restore_pond) {
        const list = state.pondKoi && state.pondKoi.length ? state.pondKoi : [{ color: '#e64732', size: 1 }];
        const cx0 = px0 + 86;
        const cy0 = py0 + 68;
        list.forEach((k, i) => {
          const ang = timeSec * (0.7 + i * 0.14) + i * 2.1;
          const cx = cx0 + Math.sin(ang) * 38;
          const cy = cy0 + Math.cos(ang * 1.2) * 20;
          const w = 8 + Math.min(5, k.size * 2);
          const h = 4 + (k.size >= 2 ? 2 : 0);
          px(ctx, cx, cy, w, h, k.color);
          px(ctx, cx + 2, cy, Math.max(3, w / 3), h, '#ffffff');
        });
      }
    },

    drawNPC(ctx, key, cx, cy, timeSec, phase) {
      const breathe = Math.sin(timeSec * 2.5 + phase) > 0.4 ? -1 : 0;
      if (!isReady(key)) return;
      const im = IMGS[key];
      const h = 50;
      const w = Math.round(im.naturalWidth * (h / im.naturalHeight));
      softShadow(ctx, cx, cy + 5, 13, 5, 0.24);
      ctx.drawImage(im, Math.round(cx - w / 2), Math.round(cy + 7 + breathe - h), w, h);
    },

    drawPlayerSprite(ctx, p, activeChore, raining, fishing, timeSec) {
      const key = p.dir === 'right' ? 'char_player_flip' : 'char_player';
      if (!isReady(key)) return;
      const im = IMGS[key];
      const h = 52;
      const w = Math.round(im.naturalWidth * (h / im.naturalHeight));
      const walkBob = p.moving ? Math.abs(Math.sin(timeSec * 12)) * 3.5 : 0;
      const walkTilt = p.moving ? Math.sin(timeSec * 12) * 0.06 : 0;
      const sitOff = p.sitting ? 4 : 0;

      softShadow(ctx, p.x, p.y + 5, 14, 5, 0.25);
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y + 7 + sitOff - walkBob));
      if (walkTilt !== 0) ctx.rotate(walkTilt);
      ctx.drawImage(im, Math.round(-w / 2), -h, w, h);
      // Rainy-day woven bamboo umbrella / hat tint shimmer when outdoors in rain
      if (raining) {
        ctx.fillStyle = 'rgba(218, 188, 114, 0.22)';
        ctx.beginPath();
        ctx.arc(0, -h + 12, 16, Math.PI, 0);
        ctx.fill();
      }
      ctx.restore();

      // Animated Held Tool during Chores!
      if (activeChore) {
        const swing = Math.sin(timeSec * 16);
        const tx = p.dir === 'left' ? p.x - 16 : p.dir === 'right' ? p.x + 14 : p.x + 12;
        const ty = p.dir === 'up' ? p.y - 24 : p.y - 14;
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(swing * 0.78);
        const tool = activeChore.tool || 'hand';
        if (tool === 'sickle') {
          px(ctx, -2, -2, 4, 11, '#7d4e28');
          px(ctx, -2, -11, 13, 4, '#dce6ed');
          px(ctx, 7, -13, 4, 7, '#f2f9fc');
        } else if (tool === 'broom') {
          px(ctx, -1, -13, 3, 19, '#7d4e28');
          px(ctx, -6, 4, 13, 9, '#d9b25f');
        } else if (tool === 'hammer' || tool === 'axe' || tool === 'hoe') {
          px(ctx, -1, -4, 3, 15, '#7d4e28');
          px(ctx, -7, -11, 14, 7, '#5e6b75');
          px(ctx, -6, -10, 12, 3, '#b5c2cc');
        } else if (tool === 'watering_can') {
          px(ctx, -6, -4, 12, 9, '#4c8bab');
          px(ctx, 6, -6, 6, 3, '#7ac0e0');
        }
        ctx.restore();
      } else if (fishing) {
        px(ctx, p.x + 10, p.y - 24, 3, 24, '#7d532d');
      }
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
        const pKey = month.season === 'winter' ? 'tree_pine_winter' : 'tree_pine_green';
        softShadow(ctx, cx, bottomY - 4, 38, 12, 0.23);
        if (isReady(pKey)) {
          const im = IMGS[pKey];
          const w = 116;
          const h = Math.round(im.naturalHeight * (w / im.naturalWidth));
          ctx.drawImage(im, Math.round(cx - w / 2 + sway * 0.4), Math.round(bottomY - h), w, h);
        }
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
      px(ctx, cx - 7, bottomY - 28, 14, 28, '#4a2e1d');
      px(ctx, cx - 5, bottomY - 26, 8, 24, '#6b452d');
      const winter = month.season === 'winter';
      const cDark = winter ? '#335947' : '#234a31';
      const cMid = winter ? '#4b7862' : '#316642';
      const cHi = winter ? '#e6f2f7' : '#4a8a5b';
      [{ y: bottomY - 24, w: 68, h: 24 }, { y: bottomY - 44, w: 56, h: 24 }, { y: bottomY - 64, w: 42, h: 22 }, { y: bottomY - 80, w: 26, h: 18 }].forEach((t, idx) => {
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
      if (isReady('kominka_interior')) ctx.drawImage(IMGS.kominka_interior, x, y, w, h);

      if (state.restorations.light_hearth) {
        const fl = Math.sin(timeSec * 13) * 2;
        px(ctx, 18.15 * TILE - 6, 10.65 * TILE - 3, 12, 7, '#e04f24');
        px(ctx, 18.15 * TILE - 4, 10.65 * TILE - 2 + fl * 0.4, 8, 5, '#ffb73b');
        px(ctx, 23.15 * TILE - 8, 11.75 * TILE - 4, 16, 8, '#d94521');
        px(ctx, 23.15 * TILE - 5, 11.75 * TILE - 3 - fl * 0.4, 10, 6, '#ffc247');
      }

      state.dust.forEach((d) => {
        if (!d.cleaned) {
          const dx = d.x * TILE, dy = d.y * TILE;
          softShadow(ctx, dx + 14, dy + 16, 14, 7, 0.26);
          px(ctx, dx + 5, dy + 10, 18, 9, '#7a7266');
          px(ctx, dx + 8, dy + 7, 12, 10, '#968d7f');
          px(ctx, dx + 10, dy + 9, 6, 4, '#bab1a0');
        }
      });

      if (state.upgrades.kotatsu) {
        const cx = 22.8 * TILE, cy = 11.6 * TILE;
        px(ctx, cx - 20, cy - 12, 40, 28, '#4a261e');
        px(ctx, cx - 18, cy - 10, 36, 24, '#b84233');
        px(ctx, cx - 13, cy - 6, 26, 16, '#8c5a32');
        px(ctx, cx - 11, cy - 5, 22, 13, '#ab7243');
        px(ctx, cx - 3, cy - 1, 7, 5, '#f2ede2');
        px(ctx, cx - 2, cy - 2, 3, 3, '#f08924');
        px(ctx, cx + 1, cy - 1, 3, 3, '#f08924');
      }

      if (state.upgrades.windchime) {
        const wx = 25.0 * TILE, wy = 13.3 * TILE;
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

      state.roofAlpha += ((inside ? 0.0 : 1.0) - state.roofAlpha) * 0.14;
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

      if (month.season === 'winter') {
        ctx.fillStyle = 'rgba(240, 248, 255, 0.38)';
        ctx.fillRect(x + 28, y + 12, w - 56, h * 0.4);
      }

      if (state.restorations.light_hearth) {
        for (let i = 0; i < 4; i++) {
          const p = (timeSec * 0.55 + i * 0.25) % 1;
          const sx = x + w * 0.36 + Math.sin(timeSec * 2 + i * 1.4) * (5 + p * 8);
          const sy = y + 18 - p * 54;
          ctx.fillStyle = `rgba(245, 242, 236, ${(1 - p) * 0.55})`;
          ctx.beginPath(); ctx.arc(sx, sy, 5 + p * 10, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    },

    drawWaterReflections(ctx, month, state, timeSec) {
      ctx.save();
      ctx.globalAlpha = 0.2;
      [
        { x: 11 * TILE + 16, col: month.season === 'spring' ? '#f5a8c0' : month.season === 'autumn' ? '#cf6e30' : '#4a8a44' },
        { x: 31 * TILE + 16, col: '#2e5e3a' }
      ].forEach((rt, idx) => {
        const wob = Math.sin(timeSec * 3 + idx) * 3;
        ctx.fillStyle = rt.col;
        ctx.fillRect(rt.x - 28 + wob, 24.4 * TILE, 56, 10);
        ctx.fillRect(rt.x - 20 - wob, 25.0 * TILE, 40, 8);
      });
      if (month.num === 9 && state.timeMinutes >= 960) {
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = '#fff3b5';
        ctx.beginPath(); ctx.ellipse(14.5 * TILE, 25.6 * TILE, 16, 10, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    },

    drawFarmPlots(ctx, state, timeSec) {
      Object.values(state.plots).forEach((p) => {
        const x = p.x * TILE;
        const y = p.y * TILE;
        if (p.tilled) {
          // Organic rounded plowed soil mounds (NOT rigid squares!)
          const soil = p.watered ? '#4a2e1a' : '#734b2c';
          const ridge = p.watered ? '#362011' : '#59381f';
          const hi = p.watered ? '#613f26' : '#8f633e';
          ctx.fillStyle = soil;
          ctx.beginPath(); ctx.roundRect(x + 2, y + 3, TILE - 4, TILE - 6, 5); ctx.fill();
          for (let ry = 7; ry < TILE - 5; ry += 7) {
            px(ctx, x + 5, y + ry, TILE - 10, 2, hi);
            px(ctx, x + 5, y + ry + 2, TILE - 10, 2, ridge);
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
            softShadow(ctx, x + 16, y + 24, 9, 3, 0.2);
            px(ctx, x + 8 + sw, y + 10, 16, 13, '#33692c');
            px(ctx, x + 10 + sw, y + 8, 12, 11, crop.leaf);
            px(ctx, x + 13 + sw, y + 6, 6, 5, '#8cd672');
          } else {
            softShadow(ctx, x + 16, y + 25, 11, 4, 0.26);
            px(ctx, x + 6, y + 7, 20, 13, '#2b5924');
            px(ctx, x + 8, y + 5, 16, 11, crop.leaf);
            px(ctx, x + 10 + sw, y + 12, 12, 12, '#3b281c');
            px(ctx, x + 11 + sw, y + 13, 10, 10, crop.color);
            px(ctx, x + 13 + sw, y + 15, 3, 3, '#ffffff');
            if (Math.sin(timeSec * 5 + p.x * 2) > 0.25) px(ctx, x + 23, y + 5, 3, 3, '#fff6a8');
          }
        }
      });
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

    drawFestivalLanternStrings(ctx, timeSec) {
      for (let lx = 36; lx <= 44; lx += 1.6) {
        const x = lx * TILE;
        const y = 31.2 * TILE - 32 + Math.sin(timeSec * 2 + lx) * 2;
        const col = Math.floor(lx) % 2 === 0 ? '#e64539' : '#fff5de';
        px(ctx, x, y, 8, 10, '#3d2219');
        px(ctx, x + 1, y + 1, 6, 8, col);
      }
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
      ctx.beginPath(); ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(42, 29, 20, 0.78)'; ctx.fill();
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(246, 239, 224, 0.25)'; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, progress));
      ctx.strokeStyle = '#f2c14e'; ctx.stroke();
      ctx.restore();
    }
  };

  CF.Renderer = Renderer;
})(window.ChillFarmer);
