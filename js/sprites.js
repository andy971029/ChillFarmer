window.ChillFarmer = window.ChillFarmer || {};

(function (CF) {
  const TILE = CF.TILE;

  // Complete unified 16-bit PNG sprite bank (buildings, trees, characters, pets, bridge, pier, pond & props!)
  const ASSET_URLS = {
    kominka_repaired: 'assets/kominka_repaired.png',
    kominka_broken: 'assets/kominka_broken.png',
    kominka_interior: 'assets/kominka_interior.png',
    kominka_interior_cold: 'assets/kominka_interior_cold.png',
    dagashiya: 'assets/dagashiya.png',
    village_house: 'assets/village_house.png',
    shrine_inari: 'assets/shrine_inari.png',
    torii_gate: 'assets/torii_gate.png',
    bell_tower: 'assets/bell_tower.png',
    stone_well: 'assets/stone_well.png',
    stone_well_broken: 'assets/stone_well_broken.png',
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
    char_player_rain: 'assets/char_player_rain.png',
    char_player_rain_flip: 'assets/char_player_rain_flip.png',
    char_village_head: 'assets/char_village_head.png',
    char_old_lady: 'assets/char_old_lady.png',
    char_peddler: 'assets/char_peddler.png',
    char_miko: 'assets/char_miko.png',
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
    prop_bench: 'assets/prop_bench.png',
    prop_stone_mill: 'assets/prop_stone_mill.png',
    prop_shimenawa: 'assets/prop_shimenawa.png',
    prop_kotatsu: 'assets/prop_kotatsu.png',
    prop_shishi_odoshi: 'assets/prop_shishi_odoshi.png',
    prop_dust: 'assets/prop_dust.png',
    prop_drying_rack: 'assets/prop_drying_rack.png',
    prop_drying_rack_ready: 'assets/prop_drying_rack_ready.png',
    prop_tea_set: 'assets/prop_tea_set.png',
    prop_garden_bonsai: 'assets/prop_garden_bonsai.png',
    prop_hanami_blanket: 'assets/prop_hanami_blanket.png',
    prop_waterfall: 'assets/prop_waterfall.png',
    prop_bonfire: 'assets/prop_bonfire.png',
    prop_koinobori: 'assets/prop_koinobori.png',
    prop_tanabata: 'assets/prop_tanabata.png',
    prop_kadomatsu: 'assets/prop_kadomatsu.png',
    prop_tsukimi_stand: 'assets/prop_tsukimi_stand.png',
    prop_hina_dolls: 'assets/prop_hina_dolls.png',
    prop_teruteru: 'assets/prop_teruteru.png',
    bug_butterfly: 'assets/bug_butterfly.png',
    bug_cicada: 'assets/bug_cicada.png',
    bug_kabuto: 'assets/bug_kabuto.png',
    bug_dragonfly: 'assets/bug_dragonfly.png',
    // Unified 16-bit Wildlife & Forageables
    wildlife_kingfisher: 'assets/wildlife_kingfisher.png',
    wildlife_tanuki: 'assets/wildlife_tanuki.png',
    wildlife_owl: 'assets/wildlife_owl.png',
    forage_bamboo_shoot: 'assets/forage_bamboo_shoot.png',
    forage_mushroom: 'assets/forage_mushroom.png',
    forage_persimmon: 'assets/forage_persimmon.png',
    forage_sansai: 'assets/forage_sansai.png'
  };

  const IMGS = {};
  let loadedCount = 0;
  const totalAssets = Object.keys(ASSET_URLS).length;

  Object.entries(ASSET_URLS).forEach(([key, url]) => {
    const im = new Image();
    im.onload = () => { loadedCount++; };
    im.src = url + '?v=21';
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

      // 2. River Reflections, Swimming Fish Shadows + 16-bit Rocky Waterfall, Bridge, Pier & Koi Pond PNGs!
      this.drawWaterReflections(ctx, month, state, timeSec);
      this.drawRiverFishShadows(ctx, timeSec);
      this.drawWaterfallLayer(ctx, timeSec);
      this.drawRiverStructures(ctx, state);
      this.drawKoiPondLayer(ctx, state, timeSec);

      // April Hanami Crimson Picnic Blanket + Bento & Tea under riverside Sakura tree!
      if (month.num === 4) {
        this.drawHanamiBlanket(ctx, 13.0 * TILE, 21.8 * TILE);
      }

      // 3. Tilled Soil Furrows & Hand-Shaded Crops
      this.drawFarmPlots(ctx, state, timeSec);

      // Ground-plane target tile highlight (under characters so it never blocks the player's face!)
      if (state.activeTarget && state.activeTarget.tileX !== undefined && !state.activeChore) {
        const tx = state.activeTarget.tileX * TILE;
        const ty = state.activeTarget.tileY * TILE;
        ctx.strokeStyle = 'rgba(255, 248, 210, 0.78)';
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 1, ty + 1, TILE - 2, TILE - 2);
      }

      // 4. Kominka Cutaway Interior (revealed seamlessly under fading roof!)
      this.drawKominkaInteriorLayer(ctx, state, month, timeSec);

      // 5. Depth-sorted entities, props, buildings, trees, characters & pets
      const drawables = [];

      // Tall Grass (16-bit botanical clump PNG)
      state.weeds.forEach((w) => {
        if (!w.cleared) {
          drawables.push({
            y: (w.y + 0.85) * TILE,
            draw: () => this.drawSpriteBottom(ctx, month.season === 'autumn' ? 'prop_grass_autumn' : 'prop_grass_green', (w.x + 0.5) * TILE, (w.y + 0.94) * TILE, 38, true)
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

      // October Autumn Fallen-Leaf Bonfire (落葉焚き火)
      if (month.num === 10 && world.stations.bonfire) {
        drawables.push({
          y: (world.stations.bonfire.y + 0.5) * TILE,
          draw: () => this.drawAutumnBonfire(ctx, world.stations.bonfire.x * TILE, world.stations.bonfire.y * TILE, timeSec)
        });
      }

      // Shishi-odoshi bamboo fountain, Courtyard Pine Bonsai & Seasonal Flagpole
      if (state.crafted.shishi_odoshi) {
        drawables.push({ y: 17.8 * TILE, draw: () => this.drawShishiOdoshi(ctx, 28.4 * TILE, 17.0 * TILE, timeSec) });
      }
      if (state.upgrades.garden_bonsai) {
        drawables.push({ y: 19.6 * TILE, draw: () => this.drawSpriteBottom(ctx, 'prop_garden_bonsai', 29.0 * TILE, 19.7 * TILE, 44, true) });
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

      // Wooden Signposts (interactive readable directional boards!)
      world.signposts.forEach((sg) => {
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

      // NPCs (Baked 16-bit shaded sprites with seasonal/festival schedules!)
      const npcs = world.getNpcPositions(state);
      drawables.push({ y: npcs.villageHead.y + 6, draw: () => this.drawNPC(ctx, 'char_village_head', npcs.villageHead.x, npcs.villageHead.y, timeSec, 0) });
      drawables.push({ y: npcs.oldLady.y + 6, draw: () => this.drawNPC(ctx, 'char_old_lady', npcs.oldLady.x, npcs.oldLady.y, timeSec, 1) });
      drawables.push({ y: npcs.peddler.y + 6, draw: () => this.drawNPC(ctx, 'char_peddler', npcs.peddler.x, npcs.peddler.y, timeSec, 2) });
      drawables.push({ y: npcs.miko.y + 6, draw: () => this.drawNPC(ctx, 'char_miko', npcs.miko.x, npcs.miko.y, timeSec, 3) });

      // Pets (Baked 16-bit Shiba Inu & Calico Cat — resting Zzz when napping!)
      drawables.push({
        y: state.dog.y + 6,
        draw: () => {
          const key = !state.dog.adopted ? 'pet_shiba_stray' : (state.dog.facing >= 0 ? 'pet_shiba_r' : 'pet_shiba_l');
          const resting = !!state.dog.resting;
          const hop = state.dog.adopted && !resting ? Math.abs(Math.sin(timeSec * 5)) * 1.4 : 0;
          const dogW = state.dog.adopted ? 34 : 28;
          this.drawSpriteBottom(ctx, key, state.dog.x, state.dog.y + (state.dog.adopted ? 6 : 2) - hop, dogW, state.dog.adopted);
          if (resting) this.drawSleepZzz(ctx, state.dog.x + 12, state.dog.y - 22, timeSec);
        }
      });
      drawables.push({
        y: state.cat.y + 6,
        draw: () => {
          this.drawSpriteBottom(ctx, 'pet_cat', state.cat.x, state.cat.y + 6, 32, true);
          if (state.cat.resting) this.drawSleepZzz(ctx, state.cat.x + 10, state.cat.y - 18, timeSec + 1.3);
        }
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

      // 9. Active chore progress ring (unified target badge is rendered crisply in Game.render!)
      if (state.activeChore) {
        this.drawChoreProgressRing(ctx, state.player.x, state.player.y - 48, state.activeChore.progress);
      }
    },

    drawTargetChevron(ctx, wx, wy, timeSec) {
      const bob = Math.sin(timeSec * 6) * 2.4;
      const cx = Math.round(wx);
      const cy = Math.round(wy + bob);
      ctx.save();
      ctx.fillStyle = 'rgba(42, 29, 20, 0.85)';
      ctx.beginPath();
      ctx.moveTo(cx, cy + 6);
      ctx.lineTo(cx - 7, cy - 3);
      ctx.lineTo(cx + 7, cy - 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f7d154';
      ctx.beginPath();
      ctx.moveTo(cx, cy + 4);
      ctx.lineTo(cx - 5, cy - 2);
      ctx.lineTo(cx + 5, cy - 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },

    drawSpriteBottom(ctx, key, cx, bottomY, targetW, shadow = true) {
      if (!isReady(key)) return;
      const im = IMGS[key];
      const targetH = Math.round(im.naturalHeight * (targetW / im.naturalWidth));
      if (shadow) softShadow(ctx, cx, bottomY - 3, targetW * 0.38, Math.max(4, Math.min(14, targetW * 0.11)), 0.23);
      ctx.drawImage(im, Math.round(cx - targetW / 2), Math.round(bottomY - targetH), targetW, targetH);
    },

    drawWaterfallLayer(ctx, timeSec) {
      // Single cohesive 16-bit rocky mountain waterfall cascading cleanly into the west river inlet!
      const cx = 4.5 * TILE;
      const by = 25.15 * TILE;
      if (isReady('prop_waterfall')) {
        this.drawSpriteBottom(ctx, 'prop_waterfall', cx, by, 160, false);
      }
      // Subtle animated white water mist droplets rising from the splash pool
      ctx.save();
      for (let i = 0; i < 6; i++) {
        const p = (timeSec * 0.9 + i * 0.17) % 1;
        const mx = cx - 22 + ((i * 19) % 44) + Math.sin(timeSec * 3 + i) * 3;
        const my = by - 12 - p * 16;
        ctx.fillStyle = `rgba(240, 252, 255, ${((1 - p) * 0.62).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(mx, my, 1.8 + p * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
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
        ctx.drawImage(IMGS[bKey], Math.round(23 * TILE - 10), Math.round(23 * TILE - 4), 84, 206);
      }
    },

    drawKoiPondLayer(ctx, state, timeSec) {
      const key = state.restorations.restore_pond ? 'pond_restored' : 'pond_dry';
      const px0 = CF.POND_RECT.x1 * TILE - 10;
      const py0 = CF.POND_RECT.y1 * TILE - 6;
      if (isReady(key)) {
        ctx.drawImage(IMGS[key], px0, py0, 180, 140);
      }
      if (state.restorations.restore_pond) {
        // Honest Koi Pond: ONLY render koi actually released/owned in state.pondKoi!
        const list = Array.isArray(state.pondKoi) ? state.pondKoi : [];
        const cx0 = px0 + 90;
        const cy0 = py0 + 72;
        list.forEach((k, i) => {
          const ang = timeSec * (0.65 + i * 0.13) + i * 2.1;
          const vx = Math.cos(ang) * 34;
          const vy = -Math.sin(ang * 1.2) * 18 * 1.2;
          const cx = cx0 + Math.sin(ang) * 34;
          const cy = cy0 + Math.cos(ang * 1.2) * 18;
          const heading = Math.atan2(vy, vx);
          const len = 6 + Math.min(4, k.size * 1.4);
          const wid = 2.6 + (k.size >= 2 ? 0.8 : 0);
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(heading);
          // Subtle underwater shadow
          ctx.fillStyle = 'rgba(18, 42, 52, 0.28)';
          ctx.beginPath(); ctx.ellipse(-1, 2, len, wid, 0, 0, Math.PI * 2); ctx.fill();
          // Wagging tail fin
          const wag = Math.sin(timeSec * 8 + i * 2) * 1.6;
          ctx.fillStyle = '#f6efe4';
          ctx.beginPath(); ctx.moveTo(-len + 1, 0); ctx.lineTo(-len - 4, -2.5 + wag); ctx.lineTo(-len - 4, 2.5 + wag); ctx.closePath(); ctx.fill();
          // Tapered koi body + white Kohaku markings
          ctx.fillStyle = k.color;
          ctx.beginPath(); ctx.ellipse(0, 0, len, wid, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff9f0';
          ctx.beginPath(); ctx.ellipse(-1.5, 0, len * 0.36, wid * 0.78, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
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
      const key = raining
        ? (p.dir === 'right' ? 'char_player_rain_flip' : 'char_player_rain')
        : (p.dir === 'right' ? 'char_player_flip' : 'char_player');
      const fallbackKey = p.dir === 'right' ? 'char_player_flip' : 'char_player';
      const useKey = isReady(key) ? key : fallbackKey;
      if (!isReady(useKey)) return;
      const im = IMGS[useKey];
      const h = 52;
      const w = Math.round(im.naturalWidth * (h / im.naturalHeight));
      const walkBob = p.moving ? Math.abs(Math.sin(timeSec * 12)) * 3.5 : 0;
      const walkTilt = p.moving ? Math.sin(timeSec * 12) * 0.06 : 0;
      const sitBreath = p.sitting ? Math.sin(timeSec * 2.2) * 0.6 : 0;
      const sitOff = p.sitting ? 6 : 0;

      softShadow(ctx, p.x, p.y + 5, p.sitting ? 15 : 14, 5, 0.25);
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y + 7 + sitOff - walkBob + sitBreath));
      if (walkTilt !== 0) ctx.rotate(walkTilt);
      if (p.sitting) {
        // Distinct seated posture: gently compressed lower silhouette + resting knees on Engawa/bench
        ctx.drawImage(im, 0, 0, im.naturalWidth, Math.round(im.naturalHeight * 0.84), Math.round(-w / 2), -Math.round(h * 0.84), w, Math.round(h * 0.84));
        ctx.fillStyle = '#364d63';
        ctx.beginPath(); ctx.ellipse(0, -3, 12, 4.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#233140';
        ctx.fillRect(-10, -2, 20, 2);
      } else {
        ctx.drawImage(im, Math.round(-w / 2), -h, w, h);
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
      const key = repaired ? 'stone_well' : 'stone_well_broken';
      if (isReady(key)) {
        const im = IMGS[key];
        const w = 68;
        const h = Math.round(im.naturalHeight * (w / im.naturalWidth));
        ctx.drawImage(im, Math.round(cx - w / 2), Math.round(bottomY - h), w, h);
      }
    },

    drawTreeSprite(ctx, cx, bottomY, kind, month, timeSec) {
      // Roots & trunk stay 100% anchored on the ground (0px base slide!); only upper canopy gently rustles with independent phase!
      const phase = cx * 0.17 + bottomY * 0.31;
      const drawRootedCanopy = (key, w, shadowRx, shadowRy, swayAmt, spd) => {
        softShadow(ctx, cx, bottomY - 3, shadowRx, shadowRy, 0.22);
        if (!isReady(key)) return;
        const im = IMGS[key];
        const h = Math.round(im.naturalHeight * (w / im.naturalWidth));
        const shear = Math.sin(timeSec * spd + phase) * swayAmt;
        ctx.save();
        ctx.translate(Math.round(cx), Math.round(bottomY));
        ctx.transform(1, 0, shear, 1, 0, 0);
        ctx.drawImage(im, Math.round(-w / 2), -h, w, h);
        ctx.restore();
      };

      if (kind === 'bamboo') {
        drawRootedCanopy('tree_bamboo', 96, 26, 9, 0.016, 1.45);
        return;
      }
      if (kind === 'pine') {
        const pKey = month.season === 'winter' ? 'tree_pine_winter' : 'tree_pine_green';
        drawRootedCanopy(pKey, 116, 38, 12, 0.008, 0.95);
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
      drawRootedCanopy(key, kind === 'sakura' ? 128 : 122, 42, 13, 0.011, 1.15);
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
      const hr = CF.HOUSE_RECT;
      const intKey = state.restorations.light_hearth ? 'kominka_interior' : 'kominka_interior_cold';
      const w = 11.5 * TILE;
      let h = Math.round(w * (218 / 368));
      if (isReady(intKey)) {
        const im = IMGS[intKey];
        h = Math.round(im.naturalHeight * (w / im.naturalWidth));
        const x = Math.round((hr.x1 - 0.25) * TILE);
        const y = Math.round((hr.y2 + 0.55) * TILE - h);
        ctx.drawImage(im, x, y, w, h);
      }

      // Honest Hearth Glow: warm flickering embers ONLY after Milestone 4 (light_hearth)!
      // Matched to cohesive cutaway: LEFT = Tatami Irori (19.95, 11.95), RIGHT = Doma Kamado (23.35, 10.72)
      if (state.restorations.light_hearth) {
        const fl = Math.sin(timeSec * 12) * 1.4;
        ctx.fillStyle = 'rgba(235, 88, 36, 0.72)';
        ctx.beginPath(); ctx.ellipse(23.35 * TILE, 10.72 * TILE, 6.2, 3.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255, 202, 78, 0.85)';
        ctx.beginPath(); ctx.ellipse(23.35 * TILE, 10.72 * TILE + fl * 0.22, 3.6, 2.0, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(235, 84, 34, 0.68)';
        ctx.beginPath(); ctx.ellipse(19.95 * TILE, 11.92 * TILE, 8.2, 3.8, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255, 208, 92, 0.84)';
        ctx.beginPath(); ctx.ellipse(19.95 * TILE, 11.88 * TILE - fl * 0.22, 5.0, 2.2, 0, 0, Math.PI * 2); ctx.fill();
      }

      // Visible Doma Water Jar fill sheen (right Doma ceramic jar at x=25.02, y=10.22!)
      if (state.kamadoWater > 0) {
        const sh = 0.65 + Math.sin(timeSec * 3.2) * 0.2;
        ctx.fillStyle = `rgba(92, 178, 206, ${sh.toFixed(2)})`;
        ctx.beginPath(); ctx.ellipse(25.02 * TILE, 10.22 * TILE, 5.0, 2.2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(220, 248, 255, 0.82)';
        ctx.fillRect(24.92 * TILE, 10.17 * TILE, 4, 1.2);
      }

      // Visible Granite Stone Mill (脫穀石臼) in right Doma at stations.stoneMill!
      this.drawSpriteBottom(ctx, 'prop_stone_mill', 23.0 * TILE, 12.65 * TILE, 32, true);

      // Seasonal Tokonoma Alcove Display (on the upper-left Tatami tokonoma dais!)
      const tx = 20.55 * TILE, ty = 10.16 * TILE;
      if (month.num === 3 && isReady('prop_hina_dolls')) {
        // March Hina-matsuri 3-tier Crimson Hina Dolls Display (16-bit PNG!)
        this.drawSpriteBottom(ctx, 'prop_hina_dolls', tx, ty + 2, 34, true);
      } else if (month.season === 'spring') {
        ctx.fillStyle = '#5c3c26'; ctx.fillRect(tx - 6, ty - 5, 12, 6);
        ctx.fillStyle = '#734f32'; ctx.fillRect(tx - 5, ty - 4, 10, 4);
        ctx.fillStyle = '#f5a6c2';
        ctx.beginPath(); ctx.arc(tx - 3, ty - 9, 3.5, 0, Math.PI * 2); ctx.arc(tx + 3, ty - 10, 3.5, 0, Math.PI * 2); ctx.arc(tx, ty - 13, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe58f'; ctx.fillRect(tx - 1, ty - 11, 2, 2);
      } else if (month.season === 'summer') {
        ctx.fillStyle = '#4e6f85'; ctx.beginPath(); ctx.ellipse(tx, ty - 3, 7, 3.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6d99e0'; ctx.beginPath(); ctx.arc(tx - 2, ty - 8, 4, 0, Math.PI * 2); ctx.arc(tx + 3, ty - 8, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#a5c4fa'; ctx.fillRect(tx - 2, ty - 10, 3, 2);
      } else if (month.season === 'autumn') {
        ctx.strokeStyle = '#d9be7a'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(tx - 4, ty - 3); ctx.quadraticCurveTo(tx - 8, ty - 11, tx - 11, ty - 13); ctx.moveTo(tx + 4, ty - 3); ctx.quadraticCurveTo(tx + 8, ty - 11, tx + 10, ty - 12); ctx.stroke();
        ctx.fillStyle = '#c7482c'; ctx.beginPath(); ctx.arc(tx, ty - 9, 4, 0, Math.PI * 2); ctx.fill();
        if (month.num === 9) {
          ctx.fillStyle = '#8c5e38'; ctx.fillRect(tx - 6, ty - 3, 12, 3);
          ctx.fillStyle = '#fffdf5';
          for (let d = -3; d <= 3; d += 3) { ctx.beginPath(); ctx.arc(tx + d, ty - 5, 2, 0, Math.PI * 2); ctx.fill(); }
          ctx.beginPath(); ctx.arc(tx, ty - 8, 2, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        ctx.fillStyle = '#8c5e38'; ctx.fillRect(tx - 7, ty - 3, 14, 3);
        ctx.fillStyle = '#faf6ec';
        ctx.beginPath(); ctx.ellipse(tx, ty - 5.5, 6.5, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(tx, ty - 9, 4.8, 2.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#eb7d26'; ctx.beginPath(); ctx.arc(tx, ty - 12.2, 2.3, 0, Math.PI * 2); ctx.fill();
      }

      // Soft 16-bit Dust Mounds (prop_dust.png)
      state.dust.forEach((d) => {
        if (!d.cleaned) {
          this.drawSpriteBottom(ctx, 'prop_dust', (d.x + 0.45) * TILE, (d.y + 0.6) * TILE, 28, true);
        }
      });

      // Cozy Tatami Kotatsu on the left tatami area (prop_kotatsu.png)!
      if (state.upgrades.kotatsu) {
        this.drawSpriteBottom(ctx, 'prop_kotatsu', 18.1 * TILE, 12.55 * TILE, 42, true);
      }

      // Engawa Tea Set (緣廊茶道茶具) — displayed on Kominka Engawa once purchased!
      if (state.upgrades.tea_set) {
        this.drawSpriteBottom(ctx, 'prop_tea_set', 21.75 * TILE, 13.78 * TILE, 30, true);
      }

      // Engawa Persimmon Drying Rack (吊るし柿) — visible in autumn, holding persimmons, or whenever drying/ready!
      const dr = state.dryingRack || { drying: 0, ready: 0 };
      if (dr.ready > 0 || dr.drying > 0 || month.season === 'autumn' || (state.inventory && state.inventory.persimmon > 0)) {
        const drKey = dr.ready > 0 ? 'prop_drying_rack_ready' : 'prop_drying_rack';
        this.drawSpriteBottom(ctx, drKey, 19.3 * TILE, 13.72 * TILE, 40, true);
      }

      // September Tsukimi Moon-Viewing Dango & Susuki Stand on the Engawa (16-bit PNG!)
      if (month.num === 9 && isReady('prop_tsukimi_stand')) {
        this.drawSpriteBottom(ctx, 'prop_tsukimi_stand', 20.6 * TILE, 13.78 * TILE, 34, true);
      }

      // June Rainy-Season Teru-Teru Bozu (晴天娃娃) hanging from Engawa eave (16-bit PNG!)
      if (month.num === 6 && isReady('prop_teruteru')) {
        const bx = 22.4 * TILE, by = 13.05 * TILE;
        const sw = Math.sin(timeSec * 3.1) * 0.08;
        ctx.save();
        ctx.translate(Math.round(bx), Math.round(by - 2));
        ctx.rotate(sw);
        const im = IMGS.prop_teruteru;
        const th = 22;
        const tw = Math.round(im.naturalWidth * (th / im.naturalHeight));
        ctx.drawImage(im, Math.round(-tw / 2), 0, tw, th);
        ctx.restore();
      }

      // Refined Edo Glass Windchime (Furin) on East Engawa eave
      if (state.upgrades.windchime) {
        const wx = 25.4 * TILE, wy = 13.15 * TILE;
        const sw = Math.sin(timeSec * 3.8) * 2.4;
        ctx.strokeStyle = '#5c422c'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(wx, wy - 5); ctx.lineTo(wx, wy); ctx.stroke();
        ctx.fillStyle = 'rgba(130, 212, 240, 0.85)';
        ctx.beginPath(); ctx.arc(wx, wy + 2, 4.2, Math.PI, 0); ctx.lineTo(wx + 4.2, wy + 5); ctx.lineTo(wx - 4.2, wy + 5); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#3c6e85'; ctx.lineWidth = 0.9; ctx.stroke();
        ctx.fillStyle = '#fff9f0'; ctx.fillRect(wx - 1.5, wy + 1, 2, 1.5);
        ctx.fillStyle = '#d9483b';
        ctx.beginPath();
        ctx.moveTo(wx - 1.5, wy + 6);
        ctx.lineTo(wx + 1.5, wy + 6);
        ctx.lineTo(wx + 2 + sw, wy + 17);
        ctx.lineTo(wx - 1 + sw, wy + 17);
        ctx.closePath();
        ctx.fill();
      }
    },

    drawKominkaExteriorOverlay(ctx, state, month, timeSec) {
      const hr = CF.HOUSE_RECT;
      const inside =
        state.player.x >= (hr.x1 + 0.5) * TILE &&
        state.player.x <= (hr.x2 + 0.5) * TILE &&
        state.player.y >= (hr.y1 + 0.5) * TILE &&
        state.player.y <= (hr.y2 + 0.1) * TILE;

      state.roofAlpha += ((inside ? 0.0 : 1.0) - state.roofAlpha) * 0.16;
      if (state.roofAlpha < 0.03) return;

      const key = state.restorations.repair_house ? 'kominka_repaired' : 'kominka_broken';
      if (!isReady(key)) return;
      const im = IMGS[key];
      // Exact 1:1 width & engawa baseline lock with kominka_interior.png!
      const w = 11.5 * TILE;
      const h = Math.round(im.naturalHeight * (w / im.naturalWidth));
      const x = Math.round((hr.x1 - 0.25) * TILE);
      const y = Math.round((hr.y2 + 0.55) * TILE - h);

      ctx.save();
      ctx.globalAlpha = state.roofAlpha;
      softShadow(ctx, x + w / 2, y + h - 6, w * 0.46, 16, 0.25);
      ctx.drawImage(im, x, y, w, h);

      if (month.season === 'winter') {
        // Soft pitched winter snowdrifts along roof ridge & eaves
        ctx.fillStyle = 'rgba(238, 246, 252, 0.62)';
        ctx.beginPath();
        ctx.moveTo(x + 42, y + 18);
        ctx.lineTo(x + w - 42, y + 18);
        ctx.lineTo(x + w - 26, y + 36);
        ctx.quadraticCurveTo(x + w * 0.72, y + 29, x + w * 0.5, y + 35);
        ctx.quadraticCurveTo(x + w * 0.28, y + 28, x + 26, y + 36);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(244, 250, 255, 0.52)';
        ctx.beginPath();
        ctx.moveTo(x + 20, y + h * 0.44);
        ctx.quadraticCurveTo(x + w * 0.35, y + h * 0.40, x + w * 0.5, y + h * 0.45);
        ctx.quadraticCurveTo(x + w * 0.75, y + h * 0.41, x + w - 20, y + h * 0.44);
        ctx.lineTo(x + w - 18, y + h * 0.51);
        ctx.lineTo(x + 18, y + h * 0.51);
        ctx.closePath();
        ctx.fill();
      }

      // Crafted New Year Shimenawa rope hanging above Kominka right-side genkan doorway!
      if (state.crafted.shimenawa && isReady('prop_shimenawa')) {
        ctx.drawImage(IMGS.prop_shimenawa, Math.round(x + w * 0.71 - 24), Math.round(y + h * 0.63), 48, 24);
      }

      // January Twin New Year Kadomatsu (門松) flanking front entrance!
      if (month.num === 1 && isReady('prop_kadomatsu')) {
        [x + w * 0.61, x + w * 0.82].forEach((kx) => {
          this.drawSpriteBottom(ctx, 'prop_kadomatsu', kx, y + h - 4, 24, true);
        });
      }

      if (state.restorations.light_hearth) {
        for (let i = 0; i < 4; i++) {
          const p = (timeSec * 0.55 + i * 0.25) % 1;
          const sx = x + w * 0.66 + Math.sin(timeSec * 2 + i * 1.4) * (5 + p * 8);
          const sy = y + 18 - p * 54;
          ctx.fillStyle = `rgba(245, 242, 236, ${(1 - p) * 0.55})`;
          ctx.beginPath(); ctx.arc(sx, sy, 5 + p * 10, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    },

    drawRiverFishShadows(ctx, timeSec) {
      // Subtle underwater river fish shadows swimming near the fishing pier!
      ctx.save();
      const fishPaths = [
        { cx: 14.2 * TILE, cy: 25.3 * TILE, rx: 46, ry: 8, spd: 0.48, len: 8.5, phase: 0.2 },
        { cx: 17.5 * TILE, cy: 26.2 * TILE, rx: 52, ry: 7, spd: -0.42, len: 10.5, phase: 1.9 },
        { cx: 20.0 * TILE, cy: 25.6 * TILE, rx: 38, ry: 6, spd: 0.55, len: 7.5, phase: 3.4 },
        { cx: 11.4 * TILE, cy: 26.0 * TILE, rx: 40, ry: 7, spd: -0.38, len: 9.0, phase: 4.8 }
      ];
      fishPaths.forEach((f) => {
        const a = timeSec * f.spd + f.phase;
        const x = f.cx + Math.cos(a) * f.rx;
        const y = f.cy + Math.sin(a * 1.5) * f.ry;
        const vx = -Math.sin(a) * f.rx * f.spd;
        const vy = Math.cos(a * 1.5) * f.ry * 1.5 * f.spd;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.atan2(vy, vx));
        ctx.fillStyle = 'rgba(14, 44, 58, 0.34)';
        ctx.beginPath(); ctx.ellipse(0, 0, f.len, 2.6, 0, 0, Math.PI * 2); ctx.fill();
        const wag = Math.sin(timeSec * 7 + f.phase) * 1.4;
        ctx.beginPath(); ctx.moveTo(-f.len + 1, 0); ctx.lineTo(-f.len - 4.5, -2.5 + wag); ctx.lineTo(-f.len - 4.5, 2.5 + wag); ctx.closePath(); ctx.fill();
        ctx.restore();
      });
      ctx.restore();
    },

    drawHanamiBlanket(ctx, cx, cy) {
      // Unified 16-bit Japanese Hanami picnic blanket + lacquered bento box & dango under riverside Sakura!
      const bx = Math.round(cx + 56);
      const by = Math.round(cy + 14);
      if (isReady('prop_hanami_blanket')) {
        this.drawSpriteBottom(ctx, 'prop_hanami_blanket', bx, by, 68, true);
      }
    },

    drawAutumnBonfire(ctx, cx, cy, timeSec) {
      // Unified 16-bit October fallen-leaf bonfire (落葉焚き火) + rising woodsmoke puffs!
      if (isReady('prop_bonfire')) {
        this.drawSpriteBottom(ctx, 'prop_bonfire', cx, cy + 12, 54, true);
      }
      // Subtle animated ember shimmer & gentle rising autumn woodsmoke puffs
      for (let i = 0; i < 3; i++) {
        const p = (timeSec * 0.65 + i * 0.33) % 1;
        const sx = cx + Math.sin(timeSec * 2 + i * 2) * (3 + p * 7);
        const sy = cy - 10 - p * 34;
        ctx.fillStyle = `rgba(242, 238, 230, ${((1 - p) * 0.44).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(sx, sy, 3.5 + p * 6.5, 0, Math.PI * 2); ctx.fill();
      }
    },

    drawSleepZzz(ctx, x, y, timeSec) {
      const p = (timeSec * 0.7) % 1;
      ctx.save();
      ctx.font = 'bold 10px sans-serif';
      ctx.fillStyle = `rgba(255, 250, 235, ${((1 - p) * 0.9).toFixed(2)})`;
      ctx.fillText('z', x + p * 6, y - p * 12);
      ctx.restore();
    },

    drawWaterReflections(ctx, month, state, timeSec) {
      // Soft organic feathered water shimmer ellipses (ZERO boxy flat rectangles!)
      ctx.save();
      ctx.globalAlpha = 0.14;
      [
        { x: 11 * TILE + 16, col: month.season === 'spring' ? '#f5b3c8' : month.season === 'autumn' ? '#d98845' : '#579652' },
        { x: 31 * TILE + 16, col: '#3a6e4a' }
      ].forEach((rt, idx) => {
        const wob = Math.sin(timeSec * 2.2 + idx) * 2.5;
        ctx.fillStyle = rt.col;
        ctx.beginPath(); ctx.ellipse(rt.x + wob, 24.7 * TILE, 26, 6.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(rt.x - wob * 0.8, 25.2 * TILE, 18, 4.2, 0, 0, Math.PI * 2); ctx.fill();
      });
      if (month.num === 9 && state.timeMinutes >= 960) {
        ctx.globalAlpha = 0.5;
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
          // Soft organic plowed garden loam mounds matching tile_dirt palette
          const soil = p.watered ? '#4e331f' : '#744f30';
          const ridge = p.watered ? '#3b2415' : '#593b22';
          const hi = p.watered ? '#64442b' : '#906743';
          ctx.fillStyle = soil;
          ctx.beginPath(); ctx.roundRect(x + 2, y + 3, TILE - 4, TILE - 6, 5); ctx.fill();
          ctx.strokeStyle = ridge;
          ctx.lineWidth = 1;
          ctx.stroke();
          for (let ry = 8; ry < TILE - 5; ry += 7) {
            ctx.fillStyle = hi; ctx.fillRect(x + 5, y + ry, TILE - 10, 2);
            ctx.fillStyle = ridge; ctx.fillRect(x + 5, y + ry + 2, TILE - 10, 1.5);
          }
        }
        if (p.cropId) {
          const crop = CF.CROPS[p.cropId];
          const progress = p.growth / crop.days;
          const sw = Math.sin(timeSec * 2.6 + p.x * 1.3 + p.y) * 1.0;
          const cx = x + 16;
          if (progress < 0.5) {
            // Delicate shaded twin sprout leaves
            softShadow(ctx, cx, y + 23, 5, 2, 0.2);
            ctx.fillStyle = '#3b6b30';
            ctx.fillRect(cx - 1, y + 17, 2, 6);
            ctx.fillStyle = '#6db356';
            ctx.beginPath();
            ctx.ellipse(cx - 4 + sw * 0.4, y + 16, 4.2, 2.3, -0.35, 0, Math.PI * 2);
            ctx.ellipse(cx + 4 + sw * 0.4, y + 16, 4.2, 2.3, 0.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#97d478';
            ctx.fillRect(cx - 5, y + 15, 2, 1);
            ctx.fillRect(cx + 3, y + 15, 2, 1);
          } else if (progress < 1) {
            // Lush organic leafy rosette
            softShadow(ctx, cx, y + 24, 9, 3.5, 0.22);
            ctx.fillStyle = '#2d5726';
            ctx.beginPath();
            ctx.ellipse(cx + sw * 0.6, y + 18, 9, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = crop.leaf;
            ctx.beginPath();
            ctx.ellipse(cx - 4 + sw * 0.6, y + 16, 5.5, 4, -0.3, 0, Math.PI * 2);
            ctx.ellipse(cx + 4 + sw * 0.6, y + 16, 5.5, 4, 0.3, 0, Math.PI * 2);
            ctx.ellipse(cx + sw * 0.6, y + 13, 5, 4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#94d474';
            ctx.beginPath(); ctx.ellipse(cx + sw * 0.6, y + 12, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
          } else {
            // Mature organic shaded crop with foliage & soft harvest sparkle
            softShadow(ctx, cx, y + 25, 11, 4, 0.25);
            ctx.fillStyle = '#2b5224';
            ctx.beginPath(); ctx.ellipse(cx, y + 16, 10, 6.5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = crop.leaf;
            ctx.beginPath();
            ctx.ellipse(cx - 5, y + 14, 5.5, 4, -0.35, 0, Math.PI * 2);
            ctx.ellipse(cx + 5, y + 14, 5.5, 4, 0.35, 0, Math.PI * 2);
            ctx.ellipse(cx, y + 11, 5.5, 3.8, 0, 0, Math.PI * 2);
            ctx.fill();
            // Rounded ripe vegetable / grain cluster with warm umber outline & specular highlight
            ctx.fillStyle = '#47301e';
            ctx.beginPath(); ctx.ellipse(cx + sw * 0.5, y + 19, 6.4, 5.8, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = crop.color;
            ctx.beginPath(); ctx.ellipse(cx + sw * 0.5, y + 18.8, 5.3, 4.8, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(255, 252, 238, 0.72)';
            ctx.beginPath(); ctx.ellipse(cx - 1.8 + sw * 0.5, y + 16.8, 2, 1.4, -0.3, 0, Math.PI * 2); ctx.fill();
            if (Math.sin(timeSec * 4.5 + p.x * 2) > 0.35) {
              ctx.fillStyle = '#fff7ba';
              ctx.fillRect(x + 23, y + 6, 2, 4);
              ctx.fillRect(x + 22, y + 7, 4, 2);
            }
          }
        }
      });
    },

    drawForage(ctx, x, y, itemId, timeSec) {
      const bob = Math.sin(timeSec * 3.0 + x) * 0.9;
      const key = itemId === 'bamboo_shoot' ? 'forage_bamboo_shoot'
        : itemId === 'mushroom' ? 'forage_mushroom'
        : itemId === 'persimmon' ? 'forage_persimmon'
        : 'forage_sansai';
      if (isReady(key)) {
        this.drawSpriteBottom(ctx, key, x + 16, y + 26 + bob, 24, true);
      }
    },

    drawBug(ctx, b, timeSec) {
      if (b.fleeTimer > 0) return;
      const bx = b.x + Math.sin(timeSec * 3.4 + b.seed) * (b.flying ? 12 : 0.5);
      const by = b.y + Math.cos(timeSec * 4.2 + b.seed) * (b.flying ? 7 : 0.5);
      const key = b.itemId === 'bug_butterfly' ? 'bug_butterfly'
        : b.itemId === 'bug_dragonfly' ? 'bug_dragonfly'
        : b.itemId === 'bug_kabuto' ? 'bug_kabuto'
        : 'bug_cicada';
      if (isReady(key)) {
        const im = IMGS[key];
        const targetW = b.itemId === 'bug_dragonfly' ? 24 : b.itemId === 'bug_butterfly' ? 22 : 18;
        const targetH = Math.round(im.naturalHeight * (targetW / im.naturalWidth));
        const wingScaleX = b.flying ? (0.82 + Math.abs(Math.sin(timeSec * 14 + b.seed)) * 0.24) : 1;
        if (b.flying) softShadow(ctx, bx, by + 11, 7, 3, 0.18);
        ctx.save();
        ctx.translate(Math.round(bx), Math.round(by));
        ctx.scale(wingScaleX, 1);
        ctx.drawImage(im, Math.round(-targetW / 2), Math.round(-targetH / 2), targetW, targetH);
        ctx.restore();
      }
      // Stealth alert indicator when player approaches too quickly!
      if (b.alert > 0.35) {
        ctx.fillStyle = '#fff5d6';
        ctx.beginPath(); ctx.arc(bx, by - 14, 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#b8372a'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = '#b8372a';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', bx, by - 10.5);
      }
    },

    drawWildlife(ctx, w, timeSec) {
      const bob = Math.sin(timeSec * 2.8 + w.x) > 0.3 ? -1 : 0;
      const key = w.photoId === 'photo_kingfisher' ? 'wildlife_kingfisher'
        : w.photoId === 'photo_tanuki' ? 'wildlife_tanuki'
        : 'wildlife_owl';
      const targetW = w.photoId === 'photo_tanuki' ? 32 : 26;
      if (isReady(key)) {
        this.drawSpriteBottom(ctx, key, w.x, w.y + 10 + bob, targetW, true);
      }
    },

    drawShishiOdoshi(ctx, x, y, timeSec) {
      this.drawSpriteBottom(ctx, 'prop_shishi_odoshi', x + 16, y + 26, 36, true);
      if ((timeSec % 4.5) > 4.05) {
        ctx.fillStyle = 'rgba(176, 234, 250, 0.85)';
        ctx.beginPath();
        ctx.ellipse(x + 7, y + 18, 4.5, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    drawFlagpole(ctx, x, y, month, state, timeSec) {
      const cx = x + 16;
      const by = y + 22;
      const sway = Math.sin(timeSec * 2.4) * 0.025;
      if (month.num === 5 && state.crafted.koinobori && isReady('prop_koinobori')) {
        softShadow(ctx, cx, by + 2, 16, 5, 0.24);
        ctx.save();
        ctx.translate(Math.round(cx), Math.round(by));
        ctx.rotate(sway);
        const im = IMGS.prop_koinobori;
        const h = 98;
        const w = Math.round(im.naturalWidth * (h / im.naturalHeight));
        ctx.drawImage(im, Math.round(-w * 0.22), -h, w, h);
        ctx.restore();
        return;
      }
      if (month.num === 7 && state.crafted.tanabata && isReady('prop_tanabata')) {
        softShadow(ctx, cx, by + 2, 18, 5.5, 0.24);
        ctx.save();
        ctx.translate(Math.round(cx), Math.round(by));
        ctx.rotate(sway);
        const im = IMGS.prop_tanabata;
        const h = 84;
        const w = Math.round(im.naturalWidth * (h / im.naturalHeight));
        ctx.drawImage(im, Math.round(-w / 2), -h, w, h);
        ctx.restore();
        return;
      }
      // Subtle carved mossy stone socket + cedar flagpole in off-festival months
      softShadow(ctx, cx, by + 2, 12, 4, 0.24);
      ctx.fillStyle = '#3b281c';
      ctx.beginPath(); ctx.roundRect(cx - 9, by - 7, 18, 9, 3); ctx.fill();
      ctx.fillStyle = '#857f73';
      ctx.beginPath(); ctx.roundRect(cx - 8, by - 6, 16, 7, 2); ctx.fill();
      ctx.fillStyle = '#3b281c';
      ctx.fillRect(cx - 3, by - 64, 6, 59);
      ctx.fillStyle = '#8f653c';
      ctx.fillRect(cx - 2, by - 63, 4, 57);
      ctx.fillStyle = '#b88a56';
      ctx.fillRect(cx - 1, by - 63, 1.5, 57);
      ctx.fillStyle = '#3b281c';
      ctx.beginPath(); ctx.arc(cx, by - 67, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d9ae46';
      ctx.beginPath(); ctx.arc(cx, by - 67, 3, 0, Math.PI * 2); ctx.fill();
    },

    drawFestivalLanternStrings(ctx, timeSec) {
      // Draped festive string + curved glowing Japanese chochin lanterns (NO flat rects!)
      ctx.save();
      ctx.strokeStyle = '#3b2416';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(35.5 * TILE, 30.6 * TILE - 34);
      ctx.quadraticCurveTo(39.8 * TILE, 31.1 * TILE - 20, 44.2 * TILE, 30.6 * TILE - 34);
      ctx.stroke();

      for (let i = 0; i < 6; i++) {
        const t = (i + 0.5) / 6;
        const x = (35.5 + t * 8.7) * TILE;
        const sag = Math.sin(t * Math.PI) * 14;
        const y = 30.6 * TILE - 33 + sag + Math.sin(timeSec * 2.2 + i) * 1.4;
        const isRed = i % 2 === 0;
        // Soft warm radial lantern halo
        ctx.fillStyle = isRed ? 'rgba(255, 132, 72, 0.24)' : 'rgba(255, 224, 130, 0.26)';
        ctx.beginPath(); ctx.arc(x, y + 7, 13, 0, Math.PI * 2); ctx.fill();
        // Curved chochin body + dark wooden top/bottom rims
        ctx.fillStyle = '#3d2219';
        ctx.beginPath(); ctx.ellipse(x, y + 7, 6.2, 7.6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = isRed ? '#e04a38' : '#fff3cf';
        ctx.beginPath(); ctx.ellipse(x, y + 7, 5, 6.4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = isRed ? '#ffbe66' : '#ffffff';
        ctx.beginPath(); ctx.ellipse(x, y + 7, 2.4, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2d1c14';
        ctx.fillRect(x - 3.5, y - 0.5, 7, 2);
        ctx.fillRect(x - 3.5, y + 12.5, 7, 2);
      }
      ctx.restore();
    },

    drawFishingLine(ctx, player, fishing, timeSec) {
      const rx = player.x + 8;
      const ry = player.y - 20;
      const activePull = fishing.state === 'reeling';
      const biting = fishing.state === 'bite';
      const bobX = fishing.bobberX + (activePull ? Math.sin(timeSec * 14) * 5.5 : 0);
      const bobY = fishing.bobberY + (activePull ? Math.cos(timeSec * 18) * 3.5 : biting ? Math.sin(timeSec * 30) * 3.5 : Math.sin(timeSec * 3.6) * 1.2);
      ctx.save();
      ctx.strokeStyle = 'rgba(240, 248, 255, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      if (activePull) {
        ctx.lineTo(bobX, bobY);
      } else {
        ctx.quadraticCurveTo((rx + bobX) * 0.5, (ry + bobY) * 0.5 + 10, bobX, bobY);
      }
      ctx.stroke();
      const ringR = (activePull ? 6 : 4) + ((timeSec * (activePull ? 20 : 10)) % 11);
      ctx.strokeStyle = (biting || activePull) ? 'rgba(255, 255, 255, 0.82)' : 'rgba(220,245,255,0.55)';
      ctx.lineWidth = activePull ? 1.5 : 1;
      ctx.beginPath(); ctx.ellipse(bobX, bobY + 2, ringR, ringR * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
      px(ctx, bobX - 3, bobY - 4, 6, 4, '#d93d2e');
      px(ctx, bobX - 3, bobY, 6, 3, '#ffffff');
      if (biting) {
        // Iconic Stardew/JRLA golden exclamation burst above bobber!
        ctx.fillStyle = '#3b2416';
        ctx.beginPath(); ctx.roundRect(bobX - 9, bobY - 28, 18, 18, 5); ctx.fill();
        ctx.fillStyle = '#ffe156';
        ctx.font = 'bold 14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', bobX, bobY - 14);
      }
      ctx.restore();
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
