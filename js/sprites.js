window.ChillFarmer = window.ChillFarmer || {};

(function (CF) {
  const TILE = CF.TILE;

  function hash(x, y) {
    let n = (x * 374761393 + y * 668265263) ^ (x * 1274126177);
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) / 4294967295;
  }

  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
  }

  function circleGlow(ctx, x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const Renderer = {
    drawWorld(ctx, state, camX, camY, viewW, viewH, scale, timeSec) {
      const T = CF.T;
      const month = CF.MONTHS[state.monthIndex];
      const world = CF.World;
      const startX = Math.max(0, Math.floor(camX / TILE) - 2);
      const endX = Math.min(CF.MAP_W - 1, Math.ceil((camX + viewW / scale) / TILE) + 2);
      const startY = Math.max(0, Math.floor(camY / TILE) - 2);
      const endY = Math.min(CF.MAP_H - 1, Math.ceil((camY + viewH / scale) / TILE) + 2);

      // 1. Base ground tiles with lush pixel texture & autotiled path softening
      for (let ty = startY; ty <= endY; ty++) {
        for (let tx = startX; tx <= endX; tx++) {
          this.drawTile(ctx, tx, ty, world.tiles[ty][tx], month, state, timeSec);
        }
      }

      // 2. Farm fence & tilled/cropped farm plots
      this.drawFarmFence(ctx);
      this.drawFarmPlots(ctx, state, month, timeSec);

      // 3. Kominka interior (Doma, Kamado, Workbench, Tatami, Irori, Tokonoma, Futon, Kotatsu)
      this.drawHouseInterior(ctx, state, month, timeSec);

      // 4. Pond Koi + Shishi-odoshi bamboo fountain
      if (state.restorations.restore_pond) {
        this.drawPondKoi(ctx, state, timeSec);
      }

      // 5. River pebbles, swimming fish shadows & September Full Moon reflection
      this.drawRiverDetails(ctx, month, state.timeMinutes, timeSec);

      // 6. Depth-sorted entities, props, buildings, NPCs, wildlife, trees
      const drawables = [];

      // Weeds
      state.weeds.forEach((w) => {
        if (!w.cleared) {
          drawables.push({
            y: (w.y + 0.72) * TILE,
            draw: () => this.drawWeed(ctx, w.x * TILE, w.y * TILE, month)
          });
        }
      });

      // Logs & Stones & Bamboo stalks (harvestable materials)
      state.logs.forEach((l) => {
        if (!l.chopped) {
          drawables.push({
            y: (l.y + 0.8) * TILE,
            draw: () => this.drawResourceNode(ctx, l.x * TILE, l.y * TILE, l.kind)
          });
        }
      });

      // Seasonal Forageables
      state.forage.forEach((f) => {
        if (!f.picked) {
          drawables.push({
            y: (f.y + 0.75) * TILE,
            draw: () => this.drawForage(ctx, f.x * TILE, f.y * TILE, f.itemId, timeSec)
          });
        }
      });

      // Catchable seasonal Bugs!
      state.bugs.forEach((b) => {
        if (!b.caught) {
          drawables.push({
            y: b.y + 8,
            draw: () => this.drawBug(ctx, b, timeSec)
          });
        }
      });

      // Photographable Wildlife!
      state.wildlife.forEach((w) => {
        if (w.visible) {
          drawables.push({
            y: w.y + 8,
            draw: () => this.drawWildlifeSpot(ctx, w, timeSec)
          });
        }
      });

      // Hydrangea bush (blooms vividly in June!)
      drawables.push({
        y: (world.stations.hydrangea.y + 0.85) * TILE,
        draw: () => this.drawHydrangea(ctx, world.stations.hydrangea.x * TILE, world.stations.hydrangea.y * TILE, month)
      });

      // Cardboard box (before dog adopted) or Cedar Doghouse (after crafted)
      if (!state.dog.adopted) {
        drawables.push({
          y: 15.8 * TILE,
          draw: () => this.drawCardboardBox(ctx, 16 * TILE, 15 * TILE)
        });
      }
      if (state.crafted.doghouse) {
        drawables.push({
          y: 14.9 * TILE,
          draw: () => this.drawDoghouse(ctx, 15 * TILE, 14 * TILE)
        });
      }

      // Shishi-odoshi bamboo fountain at pond corner
      if (state.crafted.shishi_odoshi) {
        drawables.push({
          y: 17.8 * TILE,
          draw: () => this.drawShishiOdoshi(ctx, 32 * TILE, 17 * TILE, timeSec)
        });
      }

      // Yard Flagpole (May Koinobori / July Tanabata!)
      drawables.push({
        y: (world.stations.flagpole.y + 0.9) * TILE,
        draw: () => this.drawFlagpole(ctx, world.stations.flagpole.x * TILE, world.stations.flagpole.y * TILE, month, state, timeSec)
      });

      // Stone Lanterns
      world.lanterns.forEach((ln) => {
        drawables.push({
          y: (ln.y + 0.92) * TILE,
          draw: () => this.drawLantern(ctx, ln.x * TILE, ln.y * TILE, state, timeSec)
        });
      });

      // Wooden Signposts
      [
        { x: 11, y: 15 },
        { x: 35, y: 15 },
        { x: 24, y: 23 },
        { x: 28, y: 31 }
      ].forEach((sg) => {
        drawables.push({
          y: (sg.y + 0.85) * TILE,
          draw: () => this.drawSignpost(ctx, sg.x * TILE, sg.y * TILE)
        });
      });

      // Stone Well
      drawables.push({
        y: (world.stations.well.y + 0.95) * TILE,
        draw: () => this.drawWell(ctx, world.stations.well.x * TILE, world.stations.well.y * TILE, state.restorations.repair_well)
      });

      // Benches (Riverside Hanami/Tsukimi bench & Festival Overlook bench)
      drawables.push({
        y: (world.stations.bench.y + 0.72) * TILE,
        draw: () => this.drawBench(ctx, world.stations.bench.x * TILE, world.stations.bench.y * TILE)
      });
      drawables.push({
        y: (world.stations.festivalBench.y + 0.72) * TILE,
        draw: () => this.drawBench(ctx, world.stations.festivalBench.x * TILE, world.stations.festivalBench.y * TILE)
      });

      // Shrine Altar, Purification Basin, Temple Bell Tower, Twin Torii Gates
      drawables.push({
        y: (world.stations.shrine.y + 0.5) * TILE,
        draw: () => this.drawShrineAltar(ctx, world.stations.shrine.x * TILE, world.stations.shrine.y * TILE, state.restorations.restore_shrine, month)
      });
      drawables.push({
        y: 7.8 * TILE,
        draw: () => this.drawChozuya(ctx, 6 * TILE, 7 * TILE, timeSec)
      });
      drawables.push({
        y: (world.stations.bellTower.y + 0.6) * TILE,
        draw: () => this.drawBellTower(ctx, world.stations.bellTower.x * TILE, world.stations.bellTower.y * TILE, month, state.bellSwing)
      });
      drawables.push({
        y: (world.stations.torii1.y + 0.95) * TILE,
        draw: () => this.drawTorii(ctx, world.stations.torii1.x * TILE, world.stations.torii1.y * TILE)
      });
      drawables.push({
        y: (world.stations.torii2.y + 0.95) * TILE,
        draw: () => this.drawTorii(ctx, world.stations.torii2.x * TILE, world.stations.torii2.y * TILE)
      });

      // South Village: Dagashiya Storefront + Postbox + Old Lady NPC
      drawables.push({
        y: 31.8 * TILE,
        draw: () => this.drawDagashiya(ctx, 18 * TILE, 29 * TILE, month, state.timeMinutes)
      });
      drawables.push({
        y: 31.9 * TILE,
        draw: () => this.drawPostbox(ctx, 23 * TILE, 31 * TILE)
      });
      drawables.push({
        y: (world.stations.dagashiya.y + 0.5) * TILE,
        draw: () => this.drawOldLady(ctx, world.stations.dagashiya.x * TILE, world.stations.dagashiya.y * TILE, timeSec)
      });

      // South Village: Village Head House & NPC
      drawables.push({
        y: 31.8 * TILE,
        draw: () => this.drawVillageHouse(ctx, 31 * TILE, 29 * TILE, month, state.timeMinutes)
      });
      drawables.push({
        y: (world.stations.villageHead.y + 0.5) * TILE,
        draw: () => this.drawVillageHead(ctx, world.stations.villageHead.x * TILE, world.stations.villageHead.y * TILE, timeSec)
      });

      // August Summer Festival Lantern Arches & Yatai Stall!
      if (month.num === 8) {
        drawables.push({
          y: 32.5 * TILE,
          draw: () => this.drawFestivalStall(ctx, 42 * TILE, 31 * TILE, timeSec)
        });
      }

      // Trees & Bamboo
      world.trees.forEach((tr) => {
        drawables.push({
          y: (tr.y + 0.95) * TILE,
          draw: () => this.drawTree(ctx, tr.x * TILE, tr.y * TILE, tr.kind, month, timeSec)
        });
      });

      // Shiba Inu ("小豆")
      drawables.push({
        y: state.dog.y + 10,
        draw: () => this.drawDog(ctx, state.dog, timeSec)
      });

      // Calico Cat ("小花")
      drawables.push({
        y: state.cat.y + 10,
        draw: () => this.drawCat(ctx, state.cat, timeSec)
      });

      // Player
      drawables.push({
        y: state.player.y + 10,
        draw: () => this.drawPlayer(ctx, state.player, state, timeSec)
      });

      drawables.sort((a, b) => a.y - b.y);
      for (let i = 0; i < drawables.length; i++) {
        drawables[i].draw();
      }

      // 7. Kominka Gabled Roof (smoothly fades when player enters house!)
      this.drawKominkaRoof(ctx, state, month, timeSec);

      // 8. August Festival hanging overhead lantern strings
      if (month.num === 8) {
        this.drawFestivalLanternStrings(ctx, timeSec);
      }

      // 9. Fishing rod line & bobber
      if (state.fishing && state.fishing.active) {
        this.drawFishingLine(ctx, state.player, state.fishing, timeSec);
      }

      // 10. Context highlight box
      if (state.activeTarget && state.activeTarget.tileX !== undefined) {
        const tx = state.activeTarget.tileX * TILE;
        const ty = state.activeTarget.tileY * TILE;
        ctx.strokeStyle = 'rgba(255, 246, 198, 0.88)';
        ctx.lineWidth = 1;
        ctx.strokeRect(tx + 0.5, ty + 0.5, TILE - 1, TILE - 1);
      }
    },

    drawTile(ctx, tx, ty, type, month, state, timeSec) {
      const T = CF.T;
      const x = tx * TILE;
      const y = ty * TILE;
      const h = hash(tx, ty);
      const tiles = CF.World.tiles;

      switch (type) {
        case T.GRASS: {
          const base = h > 0.62 ? month.grass[0] : h > 0.25 ? month.grass[1] : month.grass[2];
          px(ctx, x, y, TILE, TILE, base);
          // Lush painterly grass blades & clover speckles
          if (h > 0.45) {
            px(ctx, x + 3, y + 6, 1, 3, month.grass[1]);
            px(ctx, x + 5, y + 5, 1, 3, month.grass[2]);
            px(ctx, x + 11, y + 12, 2, 1, month.grass[1]);
          }
          if (month.num === 4 && h < 0.14) {
            // Fallen sakura petals on spring lawn
            px(ctx, x + 4, y + 10, 2, 1, '#ffd4e4');
            px(ctx, x + 11, y + 5, 1, 2, '#f5b3cb');
          } else if (month.num === 9 && h < 0.1) {
            // Autumn silver pampas grass (芒草)
            px(ctx, x + 7, y + 5, 1, 7, '#a89652');
            px(ctx, x + 6, y + 3, 3, 3, '#e8e0c5');
          } else if ((month.num === 10 || month.num === 11) && h < 0.14) {
            // Fallen maple leaves
            px(ctx, x + 4, y + 9, 2, 2, '#d94d26');
            px(ctx, x + 10, y + 6, 2, 1, '#e68c2e');
          } else if (month.season === 'winter' && h > 0.55) {
            px(ctx, x + 3, y + 7, 5, 2, '#f5fafc');
          } else if (month.season !== 'winter' && h < 0.06) {
            px(ctx, x + 8, y + 9, 2, 2, '#fff5b8');
          }
          break;
        }
        case T.PATH: {
          const wet = state.weather === 'rain';
          const cMain = wet ? month.dirt[1] : month.dirt[0];
          const cEdge = wet ? '#755638' : month.dirt[1];
          px(ctx, x, y, TILE, TILE, cMain);
          if (h > 0.55) px(ctx, x + 3, y + 5, 3, 2, cEdge);
          if (h < 0.25) px(ctx, x + 10, y + 11, 2, 2, '#d1ad82');
          // Soften grass border edges organically
          if (ty > 0 && tiles[ty - 1][tx] === T.GRASS) {
            px(ctx, x, y, TILE, 2, month.grass[1]);
            if (h > 0.4) px(ctx, x + 4, y + 2, 4, 1, month.grass[0]);
          }
          if (ty < CF.MAP_H - 1 && tiles[ty + 1][tx] === T.GRASS) {
            px(ctx, x, y + TILE - 2, TILE, 2, month.grass[1]);
          }
          break;
        }
        case T.PLAZA: {
          px(ctx, x, y, TILE, TILE, '#b8b0a0');
          px(ctx, x + 1, y + 1, 6, 6, '#c7bfb0');
          px(ctx, x + 9, y + 1, 6, 6, '#c2b9a9');
          px(ctx, x + 1, y + 9, 6, 6, '#c2b9a9');
          px(ctx, x + 9, y + 9, 6, 6, '#ccc4b6');
          break;
        }
        case T.FARM: {
          px(ctx, x, y, TILE, TILE, '#8c6640');
          px(ctx, x + 1, y + 1, TILE - 2, TILE - 2, '#a37a4e');
          if (h > 0.5) px(ctx, x + 4, y + 6, 3, 1, '#855f39');
          break;
        }
        case T.WATER: {
          px(ctx, x, y, TILE, TILE, month.water[0]);
          if (h < 0.2) px(ctx, x + 4, y + 9, 4, 3, month.water[1]); // submerged river pebble
          const wave = Math.floor((timeSec * 2.2 + tx * 0.8 + ty * 0.5) % 5);
          if ((tx + ty) % 2 === 0) {
            px(ctx, x + 1 + wave * 2, y + 5, 5, 1, month.water[2]);
          } else {
            px(ctx, x + 9 - wave, y + 11, 4, 1, month.water[2]);
          }
          if (ty > 0 && tiles[ty - 1][tx] !== T.WATER && tiles[ty - 1][tx] !== T.WATERFALL) {
            px(ctx, x, y, TILE, 3, '#73654e'); // river embankment edge
            px(ctx, x, y + 3, TILE, 1, month.water[2]); // shoreline foam
          }
          break;
        }
        case T.WATERFALL: {
          px(ctx, x, y, TILE, TILE, month.water[0]);
          const f = Math.floor((timeSec * 12) % 4);
          for (let rx = 2; rx < 14; rx += 4) {
            px(ctx, x + rx, y + f, 2, 12, month.water[2]);
          }
          px(ctx, x, y + 13, TILE, 3, '#eefaff');
          break;
        }
        case T.POND: {
          if (state.restorations.restore_pond) {
            px(ctx, x, y, TILE, TILE, '#32829e');
            const w = Math.floor((timeSec * 1.6 + tx) % 4);
            px(ctx, x + 3 + w, y + 7, 5, 1, '#a6e2f2');
            if (tx === CF.POND_RECT.x1) px(ctx, x, y, 2, TILE, '#8c8a80');
            if (tx === CF.POND_RECT.x2) px(ctx, x + TILE - 2, y, 2, TILE, '#8c8a80');
            if (ty === CF.POND_RECT.y1) px(ctx, x, y, TILE, 2, '#9e9b90');
            if (ty === CF.POND_RECT.y2) px(ctx, x, y + TILE - 2, TILE, 2, '#737068');
            // Blooming lotus pad
            if (tx === 28 && ty === 18) {
              px(ctx, x + 3, y + 5, 8, 6, '#3f8a42');
              px(ctx, x + 6, y + 6, 3, 3, '#f7adc7');
            }
            if (tx === 31 && ty === 19) {
              px(ctx, x + 5, y + 6, 6, 5, '#47944a');
            }
          } else {
            px(ctx, x, y, TILE, TILE, '#756248');
            px(ctx, x + 2, y + 2, TILE - 4, TILE - 4, '#63513a');
            if (h > 0.45) px(ctx, x + 4, y + 6, 5, 2, '#536b3b');
            if (tx === CF.POND_RECT.x1) px(ctx, x, y, 2, TILE, '#857d70');
            if (ty === CF.POND_RECT.y1) px(ctx, x, y, TILE, 2, '#857d70');
          }
          break;
        }
        case T.BRIDGE: {
          px(ctx, x, y, TILE, TILE, month.water[0]);
          const brokenMid = ty >= 26 && ty <= 27 && !state.restorations.repair_bridge;
          if (brokenMid) {
            // Broken weathered planks — clear visual cue to repair!
            px(ctx, x + 1, y + 1, 6, 4, '#6b472b');
            px(ctx, x + 9, y + 10, 6, 4, '#5e3e24');
            px(ctx, x + 3, y + 6, 10, 1, month.water[2]);
          } else {
            px(ctx, x + 1, y, TILE - 2, TILE, '#96653c');
            px(ctx, x + 1, y + 3, TILE - 2, 1, '#6e4727');
            px(ctx, x + 1, y + 8, TILE - 2, 1, '#6e4727');
            px(ctx, x + 1, y + 13, TILE - 2, 1, '#6e4727');
            if (tx === 26) px(ctx, x, y, 2, TILE, '#57361d');
            if (tx === 27) px(ctx, x + TILE - 2, y, 2, TILE, '#57361d');
          }
          break;
        }
        case T.PIER: {
          px(ctx, x, y, TILE, TILE, month.water[0]);
          px(ctx, x + 1, y, TILE - 2, TILE, '#8f6039');
          px(ctx, x + 1, y + 4, TILE - 2, 1, '#664021');
          px(ctx, x + 1, y + 10, TILE - 2, 1, '#664021');
          break;
        }
        case T.FLOOR_WOOD: {
          px(ctx, x, y, TILE, TILE, '#a87547');
          px(ctx, x, y + 4, TILE, 1, '#855830');
          px(ctx, x, y + 10, TILE, 1, '#855830');
          px(ctx, x, y + 15, TILE, 1, '#6e4624');
          break;
        }
        case T.DOMA: {
          // Traditional earthen Doma floor
          px(ctx, x, y, TILE, TILE, '#7c6e5c');
          px(ctx, x + 1, y + 1, TILE - 2, TILE - 2, '#8a7b67');
          if (h > 0.5) px(ctx, x + 4, y + 6, 3, 2, '#6e604f');
          break;
        }
        case T.TATAMI: {
          const clean = state.restorations.clean_house;
          px(ctx, x, y, TILE, TILE, clean ? '#cec68b' : '#a8a072');
          px(ctx, x, y, TILE, 1, '#445937'); // dark green tatami brocade border (畳縁)
          px(ctx, x, y + TILE - 1, TILE, 1, '#445937');
          px(ctx, x, y, 1, TILE, '#8f8a58');
          break;
        }
        case T.WALL: {
          px(ctx, x, y, TILE, TILE, '#f0e7d8');
          px(ctx, x, y, TILE, 3, '#473021');
          px(ctx, x, y + TILE - 3, TILE, 3, '#473021');
          px(ctx, x, y, 2, TILE, '#473021');
          px(ctx, x + TILE - 2, y, 2, TILE, '#473021');
          break;
        }
        case T.STONE_STEP: {
          px(ctx, x, y, TILE, TILE, '#8f8b80');
          px(ctx, x + 1, y + 1, TILE - 2, 6, '#b8b4a9');
          px(ctx, x + 1, y + 9, TILE - 2, 6, '#b0aca1');
          px(ctx, x, y + 7, TILE, 1, '#69655c');
          px(ctx, x, y + 15, TILE, 1, '#69655c');
          break;
        }
        case T.SHRINE_FLOOR: {
          px(ctx, x, y, TILE, TILE, '#c2bbb0');
          px(ctx, x + 1, y + 1, TILE - 2, TILE - 2, '#d4cdc2');
          if (h > 0.7) px(ctx, x + 5, y + 5, 2, 2, '#b0a99e');
          break;
        }
        case T.CLIFF: {
          // Japanese Ishigaki (石垣) stone retaining wall + mossy top grass
          px(ctx, x, y, TILE, TILE, '#57524a');
          px(ctx, x, y, TILE, 4, month.grass[1]);
          px(ctx, x + 1, y + 5, 6, 4, '#7d776d');
          px(ctx, x + 8, y + 5, 7, 4, '#6e685f');
          px(ctx, x + 1, y + 10, 9, 5, '#6b655c');
          px(ctx, x + 11, y + 10, 4, 5, '#7a746a');
          if (h > 0.65 && month.season !== 'winter') px(ctx, x + 3, y + 8, 3, 2, '#4d733d'); // moss
          break;
        }
      }
    },

    drawFarmFence(ctx) {
      const y = CF.FARM_RECT.y1 * TILE - 3;
      for (let tx = CF.FARM_RECT.x1; tx <= CF.FARM_RECT.x2; tx++) {
        const x = tx * TILE;
        px(ctx, x, y, 2, 5, '#694429');
        if (tx < CF.FARM_RECT.x2) px(ctx, x + 2, y + 1, TILE - 2, 1, '#9c7046');
      }
    },

    drawFarmPlots(ctx, state, month, timeSec) {
      Object.values(state.plots).forEach((p) => {
        const x = p.x * TILE;
        const y = p.y * TILE;
        if (p.tilled) {
          const soil = p.watered ? '#52341e' : '#7a5232';
          const ridge = p.watered ? '#402715' : '#634024';
          px(ctx, x + 1, y + 1, TILE - 2, TILE - 2, soil);
          px(ctx, x + 2, y + 4, TILE - 4, 2, ridge);
          px(ctx, x + 2, y + 9, TILE - 4, 2, ridge);
          px(ctx, x + 2, y + 13, TILE - 4, 1, ridge);
        }
        if (p.cropId) {
          const crop = CF.CROPS[p.cropId];
          const progress = p.growth / crop.days;
          const sway = Math.sin(timeSec * 3 + p.x) * 0.6;
          if (progress < 0.5) {
            px(ctx, x + 7, y + 9, 2, 4, '#5fa849');
            px(ctx, x + 5, y + 8, 2, 2, '#82d166');
            px(ctx, x + 9, y + 8, 2, 2, '#82d166');
          } else if (progress < 1) {
            px(ctx, x + 5 + sway, y + 6, 6, 6, crop.leaf);
            px(ctx, x + 4, y + 8, 8, 4, '#3d7d37');
          } else {
            px(ctx, x + 4, y + 4, 8, 7, crop.leaf);
            px(ctx, x + 5 + sway, y + 7, 6, 6, crop.color);
            px(ctx, x + 6 + sway, y + 8, 2, 2, '#ffffff');
            if (Math.sin(timeSec * 5 + p.x * 2) > 0.3) {
              px(ctx, x + 12, y + 2, 2, 2, '#fff5a8');
            }
          }
        }
      });
    },

    drawHouseInterior(ctx, state, month, timeSec) {
      // 1. Doma Kamado Clay Stove at (20, 9)
      const kx = 20 * TILE;
      const ky = 9 * TILE;
      px(ctx, kx, ky, TILE, TILE, '#75685a');
      px(ctx, kx + 1, ky + 2, 14, 12, '#c4b8a5'); // clay plaster body
      px(ctx, kx + 3, ky + 3, 10, 6, '#2b2b2b');  // iron rice pot (羽釜)
      px(ctx, kx + 5, ky + 2, 6, 2, '#7d532d');   // wooden lid
      if (state.restorations.light_hearth) {
        const fl = Math.sin(timeSec * 12) > 0 ? 1 : 0;
        px(ctx, kx + 5, ky + 10, 6, 4, '#e05024');
        px(ctx, kx + 6, ky + 10 + fl, 4, 3, '#ffbc42');
        circleGlow(ctx, kx + 8, ky + 11, 20, 'rgba(255, 165, 65, 0.24)');
      } else {
        px(ctx, kx + 5, ky + 10, 6, 4, '#3d3733');
      }

      // 2. DIY Wooden Workbench at (20, 12)
      const wx = 20 * TILE;
      const wy = 12 * TILE;
      px(ctx, wx, wy + 2, 16, 11, '#8c5a32');
      px(ctx, wx + 1, wy + 3, 14, 6, '#b57d4a');
      px(ctx, wx + 3, wy + 4, 6, 2, '#d9b17c'); // plank
      px(ctx, wx + 11, wy + 4, 3, 4, '#9ea8b0'); // saw tool

      // 3. Tatami Room Irori Sunken Hearth at (24, 10)
      const ix = 24 * TILE;
      const iy = 10 * TILE;
      px(ctx, ix - 2, iy - 2, 20, 20, '#4a3122');
      px(ctx, ix + 1, iy + 1, 14, 14, '#59524b'); // ash bed
      if (state.restorations.light_hearth) {
        const fl = Math.sin(timeSec * 10 + 1) > 0 ? 1 : 0;
        px(ctx, ix + 5, iy + 5, 6, 6, '#d94826');
        px(ctx, ix + 6, iy + 4 + fl, 4, 5, '#fca738');
        px(ctx, ix + 7, iy + 6, 2, 3, '#fff3a1');
        // Hanging Jizaikagi iron kettle
        px(ctx, ix + 5, iy + 1, 6, 4, '#242424');
        circleGlow(ctx, ix + 8, iy + 8, 28, 'rgba(255, 158, 60, 0.25)');
      } else {
        px(ctx, ix + 5, iy + 6, 6, 4, '#736c65');
      }

      // 4. Tokonoma Seasonal Alcove at (26, 8)
      const tx = 26 * TILE;
      const ty = 8 * TILE;
      px(ctx, tx, ty, 16, 12, '#8c5c36');
      px(ctx, tx + 2, ty + 1, 12, 9, '#ebe0c8');
      // Seasonal ornament changes by month!
      if (month.num === 1 || month.num === 12) {
        // Kagami Mochi (鏡餅)
        px(ctx, tx + 5, ty + 6, 6, 3, '#ffffff');
        px(ctx, tx + 6, ty + 4, 4, 2, '#ffffff');
        px(ctx, tx + 7, ty + 2, 2, 2, '#f08c24');
      } else if (month.num === 3) {
        // Hina Dolls (雛人形)
        px(ctx, tx + 3, ty + 6, 10, 4, '#c73a2c');
        px(ctx, tx + 4, ty + 3, 3, 3, '#f7b2c7');
        px(ctx, tx + 9, ty + 3, 3, 3, '#4c7399');
      } else if (month.num === 9) {
        // Tsukimi Dango pyramid
        px(ctx, tx + 5, ty + 7, 6, 2, '#7d532d');
        px(ctx, tx + 5, ty + 5, 6, 2, '#fffdf5');
        px(ctx, tx + 6, ty + 3, 4, 2, '#fffdf5');
      } else {
        // Seasonal ikebana flower vase
        px(ctx, tx + 6, ty + 6, 4, 4, '#466a85');
        px(ctx, tx + 5, ty + 3, 6, 3, month.num === 4 ? '#f7a8c0' : '#58a34d');
      }

      // 5. Futon Bed at (28, 9)
      const fx = 28 * TILE;
      const fy = 9 * TILE;
      px(ctx, fx + 1, fy, 14, 15, '#f5efe6');
      px(ctx, fx + 2, fy + 4, 12, 10, '#3e6282');
      px(ctx, fx + 2, fy + 4, 12, 2, '#bd4233');
      px(ctx, fx + 4, fy + 1, 8, 3, '#fffdf7');

      // 6. Kotatsu (if purchased) at (26, 11)
      if (state.upgrades.kotatsu) {
        const cx = 26 * TILE;
        const cy = 11 * TILE;
        px(ctx, cx - 2, cy - 2, 20, 18, '#b84637');
        px(ctx, cx + 1, cy + 1, 14, 12, '#8c5a32');
        px(ctx, cx + 4, cy + 4, 3, 3, '#f2efe6');
        px(ctx, cx + 10, cy + 6, 3, 3, '#f28b22');
      }

      // 7. Shoji sliding doors along y=13 (torn before repair_shoji!)
      const shojiRepaired = state.restorations.repair_shoji;
      for (let sx = 22; sx <= 29; sx++) {
        if (sx === 24 || sx === 25) continue; // open doorway
        const bx = sx * TILE;
        const by = 13 * TILE;
        px(ctx, bx, by, TILE, 3, '#543824');
        px(ctx, bx + 2, by, TILE - 4, 2, shojiRepaired ? '#fff7e0' : '#c9bfa8');
        if (!shojiRepaired && sx % 2 === 0) {
          px(ctx, bx + 6, by, 4, 2, '#3b2d22'); // torn shoji paper!
        }
      }

      // 8. Wind chime on Engawa
      if (state.upgrades.windchime) {
        const fx2 = 28 * TILE + 8;
        const fy2 = 14 * TILE + 2;
        const sw = Math.sin(timeSec * 4) * 1.5;
        px(ctx, fx2, fy2, 3, 3, '#88d8f5');
        px(ctx, fx2 + 1 + sw, fy2 + 3, 1, 5, '#eb5959');
      }

      // 9. Dust piles before house cleaning
      state.dust.forEach((d) => {
        if (!d.cleaned) {
          const dx = d.x * TILE;
          const dy = d.y * TILE;
          px(ctx, dx + 3, dy + 5, 10, 6, '#7a7265');
          px(ctx, dx + 5, dy + 3, 6, 8, '#918878');
          px(ctx, dx + 7, dy + 6, 3, 2, '#b8af9e');
        }
      });
    },

    drawKominkaRoof(ctx, state, month, timeSec) {
      const hr = CF.HOUSE_RECT;
      const inside =
        state.player.x >= (hr.x1 + 0.3) * TILE &&
        state.player.x <= (hr.x2 + 0.7) * TILE &&
        state.player.y >= (hr.y1 + 0.3) * TILE &&
        state.player.y <= (hr.y2 + 0.15) * TILE;

      const targetAlpha = inside ? 0.07 : 1.0;
      state.roofAlpha += (targetAlpha - state.roofAlpha) * 0.14;
      if (state.roofAlpha < 0.04) return;

      ctx.save();
      ctx.globalAlpha = state.roofAlpha;
      const rx = hr.x1 * TILE - 5;
      const ry = (hr.y1 - 1.2) * TILE;
      const rw = (hr.x2 - hr.x1 + 1) * TILE + 10;
      const rh = 7 * TILE + 2;

      const roofMain = month.season === 'winter' ? '#dbe7ee' : '#454f5c';
      const roofDark = month.season === 'winter' ? '#b3c4cf' : '#2f3742';
      const ridge = month.season === 'winter' ? '#f7fbfd' : '#657180';

      // Traditional tiled kawara roof
      px(ctx, rx, ry, rw, rh, roofMain);
      for (let y = ry + 6; y < ry + rh - 5; y += 7) {
        px(ctx, rx + 2, y, rw - 4, 2, roofDark);
      }
      // Roof ridge beam & Onigawara end tiles
      px(ctx, rx + 8, ry + 15, rw - 16, 7, ridge);
      px(ctx, rx + 4, ry + 13, 8, 10, '#272d36');
      px(ctx, rx + rw - 12, ry + 13, 8, 10, '#272d36');
      // White plaster gable accent
      px(ctx, rx + 14, ry + rh - 10, 14, 7, '#f0e7d8');
      px(ctx, rx + rw - 28, ry + rh - 10, 14, 7, '#f0e7d8');
      // Damaged roof patch before shoji/roof repair
      if (!state.restorations.repair_shoji) {
        px(ctx, rx + 44, ry + 34, 14, 8, '#6e4e35');
        px(ctx, rx + 47, ry + 36, 8, 4, '#36271d');
      }
      // Wooden eaves
      px(ctx, rx, ry + rh - 3, rw, 3, '#4f3220');

      // Warm glowing shoji window reflection on outside at evening/night!
      if (state.timeMinutes >= 1020 || state.timeMinutes < 380) {
        circleGlow(ctx, (hr.x1 + 6.5) * TILE, (hr.y2) * TILE, 42, 'rgba(255, 200, 110, 0.28)');
      }

      // New Year Shimenawa & Kadomatsu (Dec/Jan if crafted!)
      if (state.crafted.shimenawa && (month.num === 12 || month.num === 1)) {
        const dx = 24.5 * TILE;
        const dy = 13.4 * TILE;
        px(ctx, dx - 6, dy - 4, 12, 3, '#d9b85b');
        px(ctx, dx - 1, dy - 3, 2, 3, '#e87c24');
        // Twin Kadomatsu bamboo by veranda
        px(ctx, dx - 22, dy + 2, 5, 9, '#579644');
        px(ctx, dx + 17, dy + 2, 5, 9, '#579644');
      }

      // Chimney smoke if hearth is lit!
      if (state.restorations.light_hearth) {
        for (let i = 0; i < 3; i++) {
          const p = (timeSec * 0.65 + i * 0.33) % 1;
          const sx = 20 * TILE + 6 + Math.sin(timeSec * 2 + i) * 3;
          const sy = ry + 10 - p * 26;
          ctx.fillStyle = `rgba(242, 240, 234, ${(1 - p) * 0.55})`;
          ctx.fillRect(sx, sy, 5 + p * 4, 4 + p * 3);
        }
      }

      ctx.restore();
    },

    drawPondKoi(ctx, state, timeSec) {
      const list = state.pondKoi && state.pondKoi.length ? state.pondKoi : [{ color: '#e84a35', size: 1 }];
      list.forEach((k, i) => {
        const cx = 29.5 * TILE + Math.sin(timeSec * (0.65 + i * 0.12) + i * 2.1) * 28;
        const cy = 18.5 * TILE + Math.cos(timeSec * (0.85 + i * 0.1) + i * 1.6) * 16;
        const w = 4 + Math.min(3, k.size);
        const h = 2 + (k.size >= 2 ? 1 : 0);
        px(ctx, cx, cy, w, h, k.color);
        px(ctx, cx + 1, cy, 2, h, '#ffffff');
      });
    },

    drawRiverDetails(ctx, month, timeMinutes, timeSec) {
      for (let i = 0; i < 6; i++) {
        const fx = (timeSec * 11 + i * 155) % (CF.MAP_W * TILE);
        const fy = (26 + (i % 2)) * TILE + 6 + Math.sin(timeSec * 2 + i) * 3;
        ctx.fillStyle = 'rgba(18, 52, 70, 0.42)';
        ctx.fillRect(fx, fy, 6, 2);
      }
      // September Harvest Moon shimmering on the river at dusk/night!
      if (month.num === 9 && timeMinutes >= 980) {
        const mx = 16 * TILE;
        const my = 26.5 * TILE;
        circleGlow(ctx, mx, my, 24, 'rgba(255, 240, 170, 0.35)');
        px(ctx, mx - 5, my - 4, 10, 8, 'rgba(255, 245, 195, 0.75)');
      }
    },

    drawWell(ctx, x, y, repaired) {
      px(ctx, x + 2, y + 6, 12, 9, '#8c8980');
      px(ctx, x + 4, y + 7, 8, 5, '#347c9e');
      px(ctx, x + 2, y + 13, 12, 2, '#636059');
      px(ctx, x + 2, y - 5, 2, 12, '#6e472f');
      px(ctx, x + 12, y - 5, 2, 12, '#6e472f');
      if (repaired) {
        px(ctx, x, y - 9, 16, 5, '#593924');
        px(ctx, x + 1, y - 10, 14, 2, '#7d5336');
        px(ctx, x + 7, y - 4, 2, 7, '#ccb589');
        px(ctx, x + 6, y + 3, 4, 4, '#8f6039');
      } else {
        px(ctx, x + 1, y - 5, 13, 3, '#594230');
      }
    },

    drawCardboardBox(ctx, x, y) {
      px(ctx, x + 2, y + 4, 12, 9, '#b88d5c');
      px(ctx, x + 3, y + 5, 10, 7, '#cf9f69');
      px(ctx, x + 2, y + 4, 12, 2, '#997044');
    },

    drawDoghouse(ctx, x, y) {
      px(ctx, x + 1, y + 2, 14, 12, '#b37a47');
      px(ctx, x - 1, y - 2, 18, 6, '#9c3a2b');
      px(ctx, x + 2, y - 4, 12, 3, '#b84635');
      px(ctx, x + 5, y + 7, 6, 7, '#382519'); // cozy entrance
    },

    drawShishiOdoshi(ctx, x, y, timeSec) {
      const tip = (timeSec % 4.5) > 4.0 ? 2 : 0;
      px(ctx, x + 4, y + 7, 8, 6, '#7a7870'); // stone basin
      px(ctx, x + 3, y + 3 + tip, 10, 3, '#63a348'); // rocking bamboo tube
      if (tip > 0) px(ctx, x + 1, y + 6, 3, 4, '#a6e6fa'); // splash!
    },

    drawFlagpole(ctx, x, y, month, state, timeSec) {
      px(ctx, x + 7, y - 24, 2, 36, '#8f6942');
      px(ctx, x + 6, y - 26, 4, 3, '#e3b53b');
      const wave = Math.sin(timeSec * 5) * 1.5;
      if (month.num === 5 && state.crafted.koinobori) {
        // Iconic May Koinobori Carp Streamers!
        px(ctx, x + 9, y - 22 + wave * 0.4, 12, 4, '#2f5d8c');
        px(ctx, x + 9, y - 16 + wave * 0.6, 10, 4, '#d94536');
        px(ctx, x + 9, y - 10 + wave * 0.8, 8, 3, '#52a34b');
      } else if (month.num === 7 && state.crafted.tanabata) {
        // July Tanabata Bamboo with colorful wish tanzaku strips!
        px(ctx, x + 4, y - 18, 8, 6, '#5ea84c');
        px(ctx, x + 3, y - 12 + wave * 0.5, 2, 5, '#ff7799');
        px(ctx, x + 7, y - 11 - wave * 0.5, 2, 5, '#66ccff');
        px(ctx, x + 11, y - 12 + wave * 0.4, 2, 5, '#ffe066');
      }
    },

    drawHydrangea(ctx, x, y, month) {
      px(ctx, x + 1, y + 5, 14, 9, '#3a7a3e');
      px(ctx, x + 3, y + 3, 10, 8, '#4b944f');
      if (month.num === 6 || month.num === 7) {
        // Iconic June Rainy-Season Blue & Violet Hydrangea clusters!
        px(ctx, x + 3, y + 4, 4, 4, '#6ea3f0');
        px(ctx, x + 9, y + 3, 4, 4, '#9b7ef0');
        px(ctx, x + 6, y + 7, 4, 4, '#79b8fa');
      }
    },

    drawWeed(ctx, x, y, month) {
      const c1 = month.season === 'autumn' ? '#7a7537' : '#357030';
      const c2 = month.season === 'autumn' ? '#9e9547' : '#4f9645';
      px(ctx, x + 3, y + 7, 2, 6, c1);
      px(ctx, x + 6, y + 5, 2, 8, c2);
      px(ctx, x + 9, y + 6, 2, 7, c1);
      px(ctx, x + 11, y + 8, 2, 5, c2);
    },

    drawResourceNode(ctx, x, y, kind) {
      if (kind === 'stone') {
        px(ctx, x + 2, y + 6, 12, 8, '#75726b');
        px(ctx, x + 4, y + 4, 8, 7, '#99958c');
        px(ctx, x + 5, y + 5, 3, 2, '#bdb9b0');
      } else if (kind === 'bamboo') {
        px(ctx, x + 4, y + 2, 3, 12, '#539440');
        px(ctx, x + 9, y + 4, 3, 10, '#467d35');
        px(ctx, x + 4, y + 6, 3, 1, '#8fd173');
        px(ctx, x + 9, y + 9, 3, 1, '#8fd173');
      } else {
        px(ctx, x + 2, y + 7, 12, 6, '#6e472b');
        px(ctx, x + 3, y + 8, 10, 2, '#8c5e3c');
        px(ctx, x + 12, y + 8, 2, 4, '#cfa97e');
      }
    },

    drawForage(ctx, x, y, itemId, timeSec) {
      const bob = Math.sin(timeSec * 4 + x) > 0 ? 0 : 1;
      if (itemId === 'bamboo_shoot') {
        px(ctx, x + 6, y + 5 + bob, 4, 8, '#87633c');
        px(ctx, x + 7, y + 3 + bob, 2, 4, '#79a847');
      } else if (itemId === 'mushroom') {
        px(ctx, x + 6, y + 9, 4, 4, '#ede2cc');
        px(ctx, x + 4, y + 5 + bob, 8, 5, '#b84333');
        px(ctx, x + 6, y + 6 + bob, 2, 1, '#fff3d6');
      } else if (itemId === 'persimmon') {
        px(ctx, x + 5, y + 6 + bob, 6, 6, '#eb7723');
        px(ctx, x + 6, y + 4 + bob, 4, 2, '#4a7a38');
      } else if (itemId === 'chestnut') {
        px(ctx, x + 5, y + 7 + bob, 6, 5, '#6e3a21');
        px(ctx, x + 6, y + 10 + bob, 4, 2, '#d4b48c');
      } else {
        px(ctx, x + 4, y + 7 + bob, 8, 5, '#3b8c42');
        px(ctx, x + 6, y + 5 + bob, 4, 3, '#6cc468');
      }
    },

    drawBug(ctx, b, timeSec) {
      const bx = b.x + Math.sin(timeSec * 3.5 + b.seed) * (b.flying ? 8 : 0.5);
      const by = b.y + Math.cos(timeSec * 4.2 + b.seed) * (b.flying ? 5 : 0.5);
      const flap = Math.sin(timeSec * 18 + b.seed) > 0 ? 1 : 0;
      if (b.itemId === 'bug_butterfly') {
        px(ctx, bx, by, 2, 2, '#fff9db');
        if (flap) px(ctx, bx + 2, by - 1, 2, 2, '#fff9db');
      } else if (b.itemId === 'bug_dragonfly') {
        px(ctx, bx, by, 4, 1, '#e03c28');
        if (flap) px(ctx, bx + 1, by - 2, 2, 5, 'rgba(255,255,255,0.7)');
      } else if (b.itemId === 'bug_kabuto') {
        px(ctx, bx, by, 4, 5, '#3d2214');
        px(ctx, bx + 1, by - 2, 2, 2, '#241209'); // iconic beetle horn!
      } else {
        // Cicada
        px(ctx, bx, by, 3, 5, '#594228');
        px(ctx, bx + 1, by + 1, 1, 3, '#9c8360');
      }
    },

    drawWildlifeSpot(ctx, w, timeSec) {
      const bob = Math.sin(timeSec * 3 + w.x) > 0 ? 0 : 1;
      if (w.photoId === 'photo_kingfisher') {
        px(ctx, w.x - 2, w.y + bob, 5, 4, '#2494c7'); // vivid turquoise back
        px(ctx, w.x - 1, w.y + 2 + bob, 3, 2, '#eb7c28'); // orange chest
        px(ctx, w.x + 3, w.y + 1 + bob, 3, 1, '#242424'); // beak
      } else if (w.photoId === 'photo_tanuki') {
        px(ctx, w.x - 4, w.y + bob, 8, 6, '#7a5a3a');
        px(ctx, w.x - 2, w.y + 1 + bob, 4, 3, '#d9c7a9');
        px(ctx, w.x - 2, w.y + 1 + bob, 1, 1, '#1c1814');
        px(ctx, w.x + 1, w.y + 1 + bob, 1, 1, '#1c1814');
      } else if (w.photoId === 'photo_owl') {
        px(ctx, w.x - 3, w.y - 2 + bob, 6, 7, '#876d53');
        px(ctx, w.x - 2, w.y - 1 + bob, 2, 2, '#ffe36e');
        px(ctx, w.x + 1, w.y - 1 + bob, 2, 2, '#ffe36e');
      }
    },

    drawSignpost(ctx, x, y) {
      px(ctx, x + 7, y + 6, 2, 8, '#5c3c24');
      px(ctx, x + 2, y + 2, 12, 6, '#b88652');
      px(ctx, x + 3, y + 3, 10, 4, '#deb783');
      px(ctx, x + 4, y + 4, 7, 1, '#5c3c24');
      px(ctx, x + 4, y + 6, 5, 1, '#5c3c24');
    },

    drawLantern(ctx, x, y, state, timeSec) {
      px(ctx, x + 5, y + 10, 6, 5, '#8c8982');
      px(ctx, x + 6, y + 5, 4, 6, '#a3a098');
      px(ctx, x + 4, y + 2, 8, 4, '#78756e');
      const isNight = state.timeMinutes >= 1020 || state.timeMinutes < 380;
      if (state.upgrades.lanterns || isNight) {
        const glow = 0.78 + Math.sin(timeSec * 6 + x) * 0.14;
        px(ctx, x + 6, y + 6, 4, 3, '#ffe285');
        circleGlow(ctx, x + 8, y + 7, 22, `rgba(255, 205, 105, ${(0.28 * glow).toFixed(2)})`);
      }
    },

    drawBench(ctx, x, y) {
      px(ctx, x - 2, y + 5, 20, 5, '#9e6238');
      px(ctx, x - 2, y + 4, 20, 2, '#c48350');
      px(ctx, x, y + 10, 3, 4, '#5e381e');
      px(ctx, x + 13, y + 10, 3, 4, '#5e381e');
    },

    drawTorii(ctx, x, y) {
      const cx = x + 8;
      px(ctx, cx - 15, y - 16, 4, 28, '#c73a2c');
      px(ctx, cx + 11, y - 16, 4, 28, '#c73a2c');
      px(ctx, cx - 20, y - 18, 40, 4, '#b32e22');
      px(ctx, cx - 21, y - 20, 42, 3, '#29221f');
      px(ctx, cx - 16, y - 10, 32, 3, '#c73a2c');
      px(ctx, cx - 2, y - 16, 4, 7, '#29221f');
    },

    drawShrineAltar(ctx, x, y, restored, month) {
      const cx = x + 8;
      px(ctx, cx - 22, y - 19, 44, 13, month.season === 'winter' ? '#dce7ed' : '#4a3426');
      px(ctx, cx - 24, y - 12, 48, 4, '#362419');
      px(ctx, cx - 18, y - 6, 36, 17, '#ebe0c9');
      px(ctx, cx - 18, y - 6, 3, 17, '#bd3a2c');
      px(ctx, cx + 15, y - 6, 3, 17, '#bd3a2c');
      px(ctx, cx - 2, y - 6, 4, 4, '#e8b93a');
      px(ctx, cx - 1, y - 2, 2, 7, '#e8e2d5');
      px(ctx, cx - 9, y + 6, 18, 6, '#7a4f2f');
      px(ctx, cx - 7, y + 7, 14, 2, '#472c18');
      if (restored) {
        px(ctx, cx - 10, y - 5, 2, 4, '#ffffff');
        px(ctx, cx + 8, y - 5, 2, 4, '#ffffff');
      }
    },

    drawChozuya(ctx, x, y, timeSec) {
      // Shrine water purification basin (手水舎)
      px(ctx, x + 1, y + 6, 14, 8, '#8c8980');
      px(ctx, x + 3, y + 7, 10, 4, '#4ca3c7');
      px(ctx, x + 2, y - 4, 2, 11, '#6e472f');
      px(ctx, x + 12, y - 4, 2, 11, '#6e472f');
      px(ctx, x, y - 7, 16, 4, '#4f3524');
      if (Math.sin(timeSec * 6) > 0) px(ctx, x + 7, y + 6, 2, 3, '#b8edff');
    },

    drawBellTower(ctx, x, y, month, swing) {
      const cx = x + 8;
      const off = swing > 0 ? Math.sin(swing * 18) * 3 : 0;
      px(ctx, cx - 16, y - 16, 32, 9, month.season === 'winter' ? '#dce7ed' : '#4a525e');
      px(ctx, cx - 14, y - 7, 3, 18, '#5c3c24');
      px(ctx, cx + 11, y - 7, 3, 18, '#5c3c24');
      // Bronze Japanese Temple Bell (梵鐘)
      px(ctx, cx - 5 + off, y - 6, 10, 11, '#3e544a');
      px(ctx, cx - 6 + off, y + 3, 12, 3, '#2d3d36');
    },

    drawDagashiya(ctx, x, y, month, timeMinutes) {
      // Showa-era countryside wooden General Store (駄菓子屋)
      const w = 5 * TILE;
      const h = 3 * TILE;
      px(ctx, x, y, w, h, '#785032');
      px(ctx, x - 3, y - 6, w + 6, 16, month.season === 'winter' ? '#dce7ed' : '#4c5766');
      // Indigo & cream traditional noren awning
      px(ctx, x + 2, y + 14, w - 4, 8, '#365880');
      for (let nx = 6; nx < w - 8; nx += 14) {
        px(ctx, x + nx, y + 16, 8, 5, '#f6efe0');
      }
      // Glowing shop interior window
      const warm = timeMinutes >= 1000 ? '#ffe08a' : '#d6c7ab';
      px(ctx, x + 8, y + 26, w - 16, 16, warm);
      if (timeMinutes >= 1000) circleGlow(ctx, x + w / 2, y + 36, 34, 'rgba(255, 205, 110, 0.25)');
      // Colorful jars & goods on display counter
      px(ctx, x + 12, y + 34, 6, 6, '#e04a3f');
      px(ctx, x + 24, y + 34, 6, 6, '#66ab4e');
      px(ctx, x + 36, y + 34, 6, 6, '#ebb83b');
      px(ctx, x + 50, y + 34, 6, 6, '#5698d4');
    },

    drawVillageHouse(ctx, x, y, month, timeMinutes) {
      const w = 5 * TILE;
      const h = 3 * TILE;
      px(ctx, x, y + 6, w, h - 6, '#ebe0cc');
      px(ctx, x - 3, y - 6, w + 6, 18, month.season === 'winter' ? '#dce7ed' : '#5c3c2a');
      px(ctx, x + 10, y + 22, 16, 16, timeMinutes >= 1000 ? '#ffe08a' : '#85603e');
      px(ctx, x + 46, y + 22, 18, 14, timeMinutes >= 1000 ? '#ffe08a' : '#b8a890');
    },

    drawPostbox(ctx, x, y) {
      // Classic Japanese round red postbox (丸型ポスト)
      px(ctx, x + 6, y + 10, 4, 5, '#424242');
      px(ctx, x + 5, y + 3, 6, 8, '#cf3229');
      px(ctx, x + 4, y + 2, 8, 2, '#b0241c');
      px(ctx, x + 6, y + 5, 4, 1, '#262626');
    },

    drawOldLady(ctx, x, y, timeSec) {
      const bob = Math.sin(timeSec * 2.8) > 0 ? 0 : 1;
      px(ctx, x + 4, y + 2 + bob, 8, 8, '#6e4e7a'); // plum kimono jacket
      px(ctx, x + 5, y + 4 + bob, 6, 5, '#f2ede4'); // white apron
      px(ctx, x + 5, y - 4 + bob, 6, 6, '#f5d2ad');
      px(ctx, x + 5, y - 6 + bob, 6, 3, '#d4d4d4'); // silver hair bun
      px(ctx, x + 6, y - 2 + bob, 1, 1, '#222');
      px(ctx, x + 9, y - 2 + bob, 1, 1, '#222');
    },

    drawVillageHead(ctx, x, y, timeSec) {
      const bob = Math.sin(timeSec * 2.5 + 1) > 0 ? 0 : 1;
      px(ctx, x + 4, y + 2 + bob, 8, 9, '#3d5947'); // dark haori coat
      px(ctx, x + 5, y - 4 + bob, 6, 6, '#f2cca4');
      px(ctx, x + 5, y - 6 + bob, 6, 2, '#999999');
      px(ctx, x + 6, y - 1 + bob, 4, 1, '#c4c4c4'); // neat mustache
    },

    drawFestivalStall(ctx, x, y, timeSec) {
      // August Summer Festival Yatai stall (屋台)
      px(ctx, x, y, 48, 24, '#8c5630');
      px(ctx, x - 2, y - 8, 52, 10, '#cc352b');
      for (let i = 0; i < 5; i++) {
        px(ctx, x + i * 10 + 1, y - 6, 5, 6, '#fff8eb');
      }
      // Glowing paper lanterns on stall
      const gl = 0.8 + Math.sin(timeSec * 5) * 0.15;
      px(ctx, x + 4, y + 4, 5, 6, '#ff6644');
      px(ctx, x + 39, y + 4, 5, 6, '#ff6644');
      circleGlow(ctx, x + 24, y + 8, 38, `rgba(255, 165, 90, ${(0.28 * gl).toFixed(2)})`);
    },

    drawFestivalLanternStrings(ctx, timeSec) {
      for (let lx = 40; lx <= 48; lx += 2) {
        const x = lx * TILE;
        const y = 33 * TILE - 18 + Math.sin(timeSec * 2 + lx) * 1.2;
        const col = lx % 4 === 0 ? '#e64539' : '#fff5de';
        px(ctx, x, y, 5, 6, col);
        circleGlow(ctx, x + 2, y + 3, 14, 'rgba(255, 190, 105, 0.22)');
      }
    },

    drawTree(ctx, x, y, kind, month, timeSec) {
      const sway = Math.sin(timeSec * 1.5 + x * 0.12) * 0.9;
      if (kind === 'bamboo') {
        px(ctx, x + 4, y - 24, 3, 36, '#4f8f3d');
        px(ctx, x + 10, y - 19, 3, 31, '#3e7830');
        for (let k = -18; k < 8; k += 6) {
          px(ctx, x + 4, y + k, 3, 1, '#84bf67');
          px(ctx, x + 10, y + k + 2, 3, 1, '#71ab55');
        }
        px(ctx, x + sway, y - 26, 15, 8, '#5ca346');
        px(ctx, x + 3 + sway, y - 30, 10, 6, '#7ac25d');
        return;
      }

      // Soft dappled ground shadow
      ctx.fillStyle = 'rgba(18, 28, 16, 0.22)';
      ctx.fillRect(x - 4, y + 9, 24, 6);

      // Trunk with roots
      px(ctx, x + 5, y - 3, 6, 15, '#593924');
      px(ctx, x + 6, y - 1, 2, 12, '#734b30');
      px(ctx, x + 3, y + 10, 10, 2, '#593924');

      if (kind === 'pine') {
        px(ctx, x - 4 + sway, y - 8, 24, 8, month.pine[0]);
        px(ctx, x - 2 + sway, y - 16, 20, 9, month.pine[1]);
        px(ctx, x + 1 + sway, y - 23, 14, 8, month.pine[0]);
        px(ctx, x + 4 + sway, y - 28, 8, 6, month.pine[1]);
      } else if (kind === 'willow') {
        const wc = month.season === 'winter' ? '#d4e2ea' : '#589c52';
        px(ctx, x - 5 + sway, y - 20, 26, 12, wc);
        // Hanging swaying willow curtains
        for (let i = -4; i <= 16; i += 4) {
          px(ctx, x + i + sway * 1.4, y - 9, 2, 14, wc);
        }
      } else {
        let cMain = month.sakura[0];
        let cDark = month.sakura[1];
        if (kind === 'maple') { cMain = month.maple[0]; cDark = month.maple[1]; }
        else if (kind === 'oak') {
          cMain = month.season === 'winter' ? '#d9e5ec' : month.season === 'autumn' ? '#ba7a2f' : '#3f7d3a';
          cDark = month.season === 'winter' ? '#b0c2cc' : month.season === 'autumn' ? '#8c551c' : '#2d5c2a';
        }
        // Organic rounded layered pixel canopy
        px(ctx, x - 7 + sway, y - 15, 30, 13, cDark);
        px(ctx, x - 5 + sway, y - 21, 26, 15, cMain);
        px(ctx, x - 1 + sway, y - 26, 18, 9, cMain);
        px(ctx, x + 2 + sway, y - 22, 7, 4, 'rgba(255,255,255,0.24)');
        // Autumn orange persimmons on oak trees!
        if (kind === 'oak' && month.season === 'autumn') {
          px(ctx, x, y - 13, 3, 3, '#f07822');
          px(ctx, x + 11, y - 16, 3, 3, '#f07822');
        }
      }
    },

    drawDog(ctx, dog, timeSec) {
      const x = Math.round(dog.x);
      const y = Math.round(dog.y);
      const wag = Math.sin(timeSec * (dog.adopted ? 12 : 5)) * 1.5;
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(x - 5, y + 3, 10, 3);
      px(ctx, x - 6, y - 4 + wag, 3, 3, '#d98a3b');
      px(ctx, x - 5, y - 4, 10, 6, '#d98a3b');
      px(ctx, x - 3, y - 1, 6, 3, '#f7e9d0');
      px(ctx, x - 4, y + 1, 2, 3, '#f2dfc2');
      px(ctx, x + 2, y + 1, 2, 3, '#f2dfc2');
      const hx = dog.facing >= 0 ? x + 2 : x - 7;
      px(ctx, hx, y - 8, 6, 6, '#e09342');
      px(ctx, hx + 1, y - 5, 4, 3, '#faeed9');
      px(ctx, hx, y - 10, 2, 2, '#c47529');
      px(ctx, hx + 4, y - 10, 2, 2, '#c47529');
      px(ctx, hx + 1, y - 6, 1, 1, '#1f1916');
      px(ctx, hx + 4, y - 6, 1, 1, '#1f1916');
      if (dog.adopted) px(ctx, hx + 1, y - 2, 4, 2, '#c9382b'); // red bandana!
    },

    drawCat(ctx, cat, timeSec) {
      // Cute Calico Cat ("小花")
      const x = Math.round(cat.x);
      const y = Math.round(cat.y);
      const tail = Math.sin(timeSec * 4) * 1.5;
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x - 4, y + 3, 8, 2);
      px(ctx, x - 5, y - 5 + tail, 2, 4, '#2e2926'); // tail
      px(ctx, x - 4, y - 3, 8, 5, '#fffaf2');       // white body
      px(ctx, x - 3, y - 3, 3, 3, '#de7f31');       // orange calico patch
      px(ctx, x + 1, y - 2, 2, 2, '#332d29');       // dark patch
      px(ctx, x + 1, y - 7, 5, 5, '#fffaf2');       // head
      px(ctx, x + 1, y - 9, 2, 2, '#de7f31');       // ear 1
      px(ctx, x + 4, y - 9, 2, 2, '#332d29');       // ear 2
      px(ctx, x + 2, y - 5, 1, 1, '#1a1715');
      px(ctx, x + 5, y - 5, 1, 1, '#1a1715');
    },

    drawPlayer(ctx, p, state, timeSec) {
      const x = Math.round(p.x);
      const y = Math.round(p.y);
      const step = p.moving ? Math.sin(timeSec * 14) * 1.5 : 0;
      const raining = state.weather === 'rain' && state.roofAlpha > 0.5;

      ctx.fillStyle = 'rgba(18, 22, 16, 0.28)';
      ctx.fillRect(x - 5, y + 4, 10, 4);

      if (!p.sitting) {
        px(ctx, x - 4, y + 3 + (step > 0 ? -1 : 0), 3, 3, '#473121');
        px(ctx, x + 1, y + 3 + (step < 0 ? -1 : 0), 3, 3, '#473121');
      }

      // Traditional Samue outfit (or straw rain cape in the rain!)
      const coatColor = raining ? '#c7ab69' : '#395575';
      px(ctx, x - 5, y - 5, 10, 9, coatColor);
      px(ctx, x - 5, y - 1, 10, 2, raining ? '#8f743b' : '#24384f');
      px(ctx, x - 1, y - 5, 2, 4, '#f2ede2');

      // Head
      px(ctx, x - 4, y - 12, 8, 7, '#f5d2ad');
      if (p.dir !== 'up') {
        px(ctx, x - 3, y - 9, 1, 2, '#241c18');
        px(ctx, x + 2, y - 9, 1, 2, '#241c18');
      }

      // Conical straw rain hat (笠) in rain or classic farmer straw hat
      if (raining) {
        px(ctx, x - 8, y - 13, 16, 3, '#d6b667');
        px(ctx, x - 6, y - 16, 12, 3, '#e8ca7d');
        px(ctx, x - 3, y - 18, 6, 2, '#f2d994');
      } else {
        px(ctx, x - 7, y - 14, 14, 3, '#dec176');
        px(ctx, x - 5, y - 16, 10, 3, '#edd38e');
        px(ctx, x - 5, y - 13, 10, 1, '#b84232');
      }

      if (p.actionTimer > 0) {
        const swingX = p.dir === 'left' ? x - 12 : p.dir === 'right' ? x + 6 : x + 4;
        const swingY = p.dir === 'up' ? y - 12 : y - 2;
        px(ctx, swingX, swingY, 6, 6, '#e0c694');
      }
      if (state.fishing && state.fishing.active) {
        px(ctx, x + 3, y - 8, 2, 14, '#7d532d');
      }
    },

    drawFishingLine(ctx, player, fishing, timeSec) {
      const rx = player.x + 4;
      const ry = player.y - 6;
      const bx = fishing.bobberX;
      const by = fishing.bobberY + (fishing.state === 'bite' ? Math.sin(timeSec * 30) * 2.5 : Math.sin(timeSec * 4) * 0.8);
      ctx.strokeStyle = 'rgba(240, 248, 255, 0.8)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(bx, by);
      ctx.stroke();

      ctx.strokeStyle = fishing.state === 'bite' ? '#ffffff' : 'rgba(220,245,255,0.55)';
      ctx.beginPath();
      ctx.arc(bx, by + 2, 3 + ((timeSec * 8) % 5), 0, Math.PI * 2);
      ctx.stroke();

      px(ctx, bx - 2, by - 2, 4, 3, '#d93d2e');
      px(ctx, bx - 2, by + 1, 4, 2, '#ffffff');
    },

    drawAtmosphere(ctx, viewW, viewH, state, timeSec) {
      const m = state.timeMinutes;
      let r = 0, g = 0, b = 0, a = 0;

      if (state.weather === 'rain') {
        r = 40; g = 65; b = 95; a = 0.16;
      } else if (m < 460) {
        const t = Math.max(0, (460 - m) / 100);
        r = 255; g = 198; b = 148; a = 0.14 * t;
      } else if (m >= 960 && m < 1120) {
        const t = Math.sin(((m - 960) / 160) * Math.PI);
        r = 238; g = 112; b = 52; a = 0.30 * t;
      } else if (m >= 1120) {
        const t = Math.min(1, (m - 1120) / 120);
        r = 18; g = 28; b = 64; a = 0.22 + 0.34 * t;
      }

      if (a > 0.01) {
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
        ctx.fillRect(0, 0, viewW, viewH);
      }

      // Slanted pixel Raindrops in screen space!
      if (state.weather === 'rain') {
        ctx.strokeStyle = 'rgba(205, 232, 255, 0.48)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let i = 0; i < 65; i++) {
          const rx = ((i * 97 + timeSec * 120) % (viewW + 100)) - 50;
          const ry = ((i * 61 + timeSec * 520) % (viewH + 60)) - 30;
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 5, ry + 14);
        }
        ctx.stroke();
      }
    }
  };

  CF.Renderer = Renderer;
})(window.ChillFarmer);
