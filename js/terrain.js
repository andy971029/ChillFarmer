window.ChillFarmer = window.ChillFarmer || {};

(function (CF) {
  const TILE = 32;

  function hash(x, y) {
    let n = (x * 374761393 + y * 668265263) ^ (x * 1274126177);
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) / 4294967295;
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // Rich low-contrast painterly meadow tiles (smooth, calm, zero noisy grid seams!)
  function bakeGrassTiles(month) {
    const variants = [];
    const [c0, c1, c2, cDark] = month.grass;
    for (let v = 0; v < 6; v++) {
      const c = makeCanvas(TILE, TILE);
      const ctx = c.getContext('2d');
      ctx.fillStyle = c0;
      ctx.fillRect(0, 0, TILE, TILE);

      // Gentle dithered organic patches
      for (let py = 0; py < TILE; py += 4) {
        for (let px = 0; px < TILE; px += 4) {
          const h = hash(px + v * 37, py + v * 53);
          if (h > 0.68) { ctx.fillStyle = c1; ctx.fillRect(px, py, 4, 4); }
          else if (h < 0.22) { ctx.fillStyle = c2; ctx.fillRect(px, py, 3, 3); }
        }
      }

      // Soft hand-shaded grass blade tufts
      for (let b = 0; b < 3; b++) {
        const bx = Math.floor(hash(b + v * 11, 3) * 24) + 3;
        const by = Math.floor(hash(b + v * 17, 7) * 22) + 5;
        ctx.fillStyle = cDark;
        ctx.fillRect(bx, by + 1, 2, 3);
        ctx.fillRect(bx + 3, by + 2, 2, 2);
        ctx.fillStyle = c2;
        ctx.fillRect(bx + 1, by, 2, 2);
      }

      if (month.num === 4 && v % 2 === 0) {
        ctx.fillStyle = '#f7c2d4';
        ctx.fillRect(6 + v * 3, 12, 3, 2);
        ctx.fillRect(20, 22 - v * 2, 2, 2);
      } else if ((month.num === 10 || month.num === 11) && v % 2 === 1) {
        ctx.fillStyle = '#cf522b';
        ctx.fillRect(8 + v * 2, 14, 3, 2);
        ctx.fillStyle = '#e09034';
        ctx.fillRect(21, 9 + v * 2, 2, 2);
      } else if (month.season === 'winter') {
        ctx.fillStyle = '#f4f9fc';
        ctx.fillRect(4 + v * 3, 8, 9, 3);
        ctx.fillStyle = '#b9cbd6';
        ctx.fillRect(5 + v * 3, 11, 8, 1);
      } else if (v === 2 || v === 5) {
        ctx.fillStyle = month.season === 'summer' ? '#f5e169' : '#fff7cc';
        ctx.fillRect(10 + v * 2, 18, 2, 2);
        ctx.fillRect(22, 8 + v, 2, 2);
      }
      variants.push(c);
    }
    return variants;
  }

  function bakeDirtTile(month, wet) {
    const c = makeCanvas(TILE, TILE);
    const ctx = c.getContext('2d');
    const base = wet ? month.dirt[1] : month.dirt[0];
    const shade = wet ? '#694e34' : month.dirt[1];
    const light = wet ? '#9c7b57' : '#d1b386';
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, TILE, TILE);
    for (let py = 0; py < TILE; py += 4) {
      for (let px = 0; px < TILE; px += 4) {
        const h = hash(px * 3, py * 5);
        if (h > 0.72) { ctx.fillStyle = shade; ctx.fillRect(px, py, 4, 3); }
        else if (h < 0.16) { ctx.fillStyle = light; ctx.fillRect(px, py, 3, 2); }
      }
    }
    // Natural smooth stepping pebbles
    ctx.fillStyle = '#8c7e6c';
    ctx.fillRect(7, 11, 4, 3);
    ctx.fillRect(21, 22, 4, 3);
    ctx.fillStyle = '#bfb4a4';
    ctx.fillRect(7, 11, 3, 1);
    ctx.fillRect(21, 22, 2, 1);
    return c;
  }

  function bakeIshigakiTile(month) {
    const c = makeCanvas(TILE, TILE);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#433e38';
    ctx.fillRect(0, 0, TILE, TILE);
    ctx.fillStyle = month.grass[1];
    ctx.fillRect(0, 0, TILE, 6);
    ctx.fillStyle = month.grass[3];
    ctx.fillRect(0, 5, TILE, 2);
    const stones = [
      [1, 8, 13, 10, '#7d786e', '#9e998e'],
      [15, 8, 16, 10, '#6e6a61', '#8d887e'],
      [1, 19, 18, 12, '#736e65', '#928d83'],
      [20, 19, 11, 12, '#827d73', '#a39e93']
    ];
    stones.forEach(([x, y, w, h, body, hi]) => {
      ctx.fillStyle = body; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = hi; ctx.fillRect(x + 1, y + 1, w - 2, 2);
      ctx.fillStyle = '#524e47'; ctx.fillRect(x, y + h - 2, w, 2);
    });
    if (month.season !== 'winter') {
      ctx.fillStyle = '#4f783e';
      ctx.fillRect(12, 16, 5, 3);
      ctx.fillRect(2, 28, 6, 3);
    }
    return c;
  }

  function bakeFlagstoneTile(isShrine) {
    // Organic weathered Japanese stone pavers with mossy mortar cracks (NOT flat grey grid!)
    const c = makeCanvas(TILE, TILE);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#6b675c'; // warm mossy mortar crevice
    ctx.fillRect(0, 0, TILE, TILE);
    const stones = [
      [1, 1, 14, 13, isShrine ? '#cfc9bc' : '#bfb8a9'],
      [17, 1, 14, 15, isShrine ? '#c4beb2' : '#b5aea0'],
      [1, 16, 15, 15, isShrine ? '#c7c1b4' : '#b8b1a3'],
      [18, 18, 13, 13, isShrine ? '#d4cec2' : '#c4bdb0']
    ];
    stones.forEach(([x, y, w, h, col]) => {
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255,252,244,0.35)';
      ctx.fillRect(x + 1, y + 1, w - 2, 2);
      ctx.fillStyle = 'rgba(60,55,48,0.22)';
      ctx.fillRect(x, y + h - 2, w, 2);
    });
    // Tiny moss accents in mortar crevices
    ctx.fillStyle = '#5f874a';
    ctx.fillRect(15, 14, 3, 3);
    ctx.fillRect(0, 14, 2, 2);
    return c;
  }

  const NB_TILES = {
    dirt: new Image(),
    flagstone: new Image()
  };
  NB_TILES.dirt.src = 'assets/tile_dirt.png?v=10';
  NB_TILES.flagstone.src = 'assets/tile_flagstone.png?v=10';
  const tileReady = (im) => im && im.complete && im.naturalWidth > 0;

  const Terrain = {
    cacheKey: null,
    grassTiles: [],
    dirtDry: null,
    dirtWet: null,
    cliffTile: null,
    plazaTile: null,
    shrineFloorTile: null,
    lightCanvas: null,
    lightCtx: null,

    ensureBaked(month) {
      const key = `${month.num}_${month.season}`;
      if (this.cacheKey === key) return;
      this.cacheKey = key;
      this.grassTiles = bakeGrassTiles(month);
      this.dirtDry = bakeDirtTile(month, false);
      this.dirtWet = bakeDirtTile(month, true);
      this.cliffTile = bakeIshigakiTile(month);
      this.plazaTile = bakeFlagstoneTile(false);
      this.shrineFloorTile = bakeFlagstoneTile(true);
    },

    drawTerrainLayer(ctx, state, camX, camY, viewW, viewH, zoom, timeSec) {
      const T = CF.T;
      const month = CF.MONTHS[state.monthIndex];
      this.ensureBaked(month);
      const tiles = CF.World.tiles;

      const startX = Math.max(0, Math.floor(camX / TILE) - 1);
      const endX = Math.min(CF.MAP_W - 1, Math.ceil((camX + viewW / zoom) / TILE) + 1);
      const startY = Math.max(0, Math.floor(camY / TILE) - 1);
      const endY = Math.min(CF.MAP_H - 1, Math.ceil((camY + viewH / zoom) / TILE) + 1);
      const wet = state.weather === 'rain';

      for (let ty = startY; ty <= endY; ty++) {
        for (let tx = startX; tx <= endX; tx++) {
          const type = tiles[ty][tx];
          const x = tx * TILE;
          const y = ty * TILE;
          const vIdx = Math.floor(hash(tx, ty) * 6) % 6;

          if (type === T.GRASS || type === T.POND || type === T.HOUSE_FLOOR) {
            ctx.drawImage(this.grassTiles[vIdx], x, y);
          } else if (type === T.PATH) {
            if (tileReady(NB_TILES.dirt)) {
              const sx = (tx % 2) * 32, sy = (ty % 2) * 32;
              ctx.drawImage(NB_TILES.dirt, sx, sy, 32, 32, x, y, TILE, TILE);
              if (wet) { ctx.fillStyle = 'rgba(42, 28, 16, 0.24)'; ctx.fillRect(x, y, TILE, TILE); }
            } else {
              ctx.drawImage(wet ? this.dirtWet : this.dirtDry, x, y);
            }
            this.drawPathEdges(ctx, tx, ty, x, y, tiles, month);
          } else if (type === T.CLIFF) {
            ctx.drawImage(this.cliffTile, x, y);
          } else if (type === T.FARM) {
            if (tileReady(NB_TILES.dirt)) {
              const sx = (tx % 2) * 32, sy = (ty % 2) * 32;
              ctx.drawImage(NB_TILES.dirt, sx, sy, 32, 32, x, y, TILE, TILE);
              ctx.fillStyle = wet ? 'rgba(54, 34, 18, 0.48)' : 'rgba(68, 42, 22, 0.34)';
              ctx.fillRect(x, y, TILE, TILE);
            } else {
              ctx.fillStyle = wet ? '#69492c' : '#8a623d';
              ctx.fillRect(x, y, TILE, TILE);
            }
          } else if (type === T.STONE_STEP) {
            ctx.fillStyle = '#6e6a60';
            ctx.fillRect(x, y, TILE, TILE);
            for (let sy = 0; sy < TILE; sy += 8) {
              ctx.fillStyle = '#b5b0a5'; ctx.fillRect(x + 2, y + sy + 1, TILE - 4, 5);
              ctx.fillStyle = '#d1ccc0'; ctx.fillRect(x + 3, y + sy + 1, TILE - 6, 2);
              ctx.fillStyle = '#57534b'; ctx.fillRect(x + 1, y + sy + 6, TILE - 2, 2);
            }
          } else if (type === T.SHRINE_FLOOR || type === T.PLAZA) {
            if (tileReady(NB_TILES.flagstone)) {
              const sx = (tx % 2) * 32, sy = (ty % 2) * 32;
              ctx.drawImage(NB_TILES.flagstone, sx, sy, 32, 32, x, y, TILE, TILE);
            } else {
              ctx.drawImage(type === T.SHRINE_FLOOR ? this.shrineFloorTile : this.plazaTile, x, y);
            }
          } else if (type === T.WATER || type === T.WATERFALL || type === T.BRIDGE || type === T.PIER) {
            this.drawWaterTile(ctx, tx, ty, x, y, type === T.WATERFALL, tiles, month, timeSec);
          } else {
            ctx.drawImage(this.grassTiles[vIdx], x, y);
          }
        }
      }

      // Draw cohesive cedar timber frame around the entire Farm Bed!
      this.drawFarmBedBorder(ctx);
    },

    drawFarmBedBorder(ctx) {
      const fr = CF.FARM_RECT;
      const x0 = fr.x1 * TILE - 4;
      const y0 = fr.y1 * TILE - 4;
      const w = (fr.x2 - fr.x1 + 1) * TILE + 8;
      const h = (fr.y2 - fr.y1 + 1) * TILE + 8;
      ctx.strokeStyle = '#3b2416';
      ctx.lineWidth = 6;
      ctx.strokeRect(x0, y0, w, h);
      ctx.strokeStyle = '#8f5f36';
      ctx.lineWidth = 4;
      ctx.strokeRect(x0, y0, w, h);
      ctx.strokeStyle = '#b88251';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x0 - 1, y0 - 1, w + 2, h + 2);
    },

    drawPathEdges(ctx, tx, ty, x, y, tiles, month) {
      const T = CF.T;
      const g0 = month.grass[0];
      const g1 = month.grass[1];
      const gDark = month.grass[3];
      const isGrass = (gx, gy) => gx >= 0 && gy >= 0 && gx < CF.MAP_W && gy < CF.MAP_H && tiles[gy][gx] === T.GRASS;
      if (isGrass(tx, ty - 1)) {
        ctx.fillStyle = gDark; ctx.fillRect(x, y, TILE, 4);
        ctx.fillStyle = g0; ctx.fillRect(x, y, TILE, 2);
        ctx.fillStyle = g1; ctx.fillRect(x + 3, y + 2, 9, 3); ctx.fillRect(x + 19, y + 2, 8, 3);
      }
      if (isGrass(tx, ty + 1)) {
        ctx.fillStyle = g0; ctx.fillRect(x, y + TILE - 4, TILE, 4);
        ctx.fillStyle = g1; ctx.fillRect(x + 5, y + TILE - 6, 10, 3);
      }
      if (isGrass(tx - 1, ty)) {
        ctx.fillStyle = g0; ctx.fillRect(x, y, 4, TILE);
        ctx.fillStyle = g1; ctx.fillRect(x + 3, y + 6, 2, 10);
      }
      if (isGrass(tx + 1, ty)) {
        ctx.fillStyle = g0; ctx.fillRect(x + TILE - 4, y, 4, TILE);
        ctx.fillStyle = g1; ctx.fillRect(x + TILE - 5, y + 12, 2, 10);
      }
    },

    drawWaterTile(ctx, tx, ty, x, y, isFall, tiles, month, timeSec) {
      const T = CF.T;
      const [wMain, wDeep, wFoam] = month.water;
      // Seamless multi-depth mountain stream matching stone_well's turquoise palette (zero repeating mirror circles!)
      ctx.fillStyle = wMain;
      ctx.fillRect(x, y, TILE, TILE);
      // Gentle horizontal water depth gradient across stream channel
      if (ty === 25 || ty === 26) {
        ctx.fillStyle = wDeep;
        ctx.globalAlpha = 0.28;
        ctx.fillRect(x, y, TILE, TILE);
        ctx.globalAlpha = 1;
      }

      const isWet = (gx, gy) => {
        if (gx < 0 || gy < 0 || gx >= CF.MAP_W || gy >= CF.MAP_H) return true;
        const t = tiles[gy][gx];
        return t === T.WATER || t === T.WATERFALL || t === T.BRIDGE || t === T.PIER;
      };

      // Organic mossy stone embankment along North shoreline
      if (!isWet(tx, ty - 1)) {
        ctx.fillStyle = '#4f483e'; ctx.fillRect(x, y, TILE, 7);
        ctx.fillStyle = '#877f70'; ctx.fillRect(x + 1, y + 1, 13, 5); ctx.fillRect(x + 16, y + 1, 15, 5);
        ctx.fillStyle = '#a8a090'; ctx.fillRect(x + 2, y + 1, 11, 2); ctx.fillRect(x + 17, y + 1, 12, 2);
        if (month.season !== 'winter') { ctx.fillStyle = '#537d42'; ctx.fillRect(x + 11, y + 3, 6, 3); }
        ctx.fillStyle = wDeep; ctx.fillRect(x, y + 7, TILE, 6);
        ctx.fillStyle = wFoam; ctx.globalAlpha = 0.6; ctx.fillRect(x + 2, y + 8, TILE - 4, 2); ctx.globalAlpha = 1;
      } else if (!isWet(tx, ty + 1)) {
        // Soft mossy grass & stone lip along South shoreline
        ctx.fillStyle = wDeep; ctx.fillRect(x, y + TILE - 8, TILE, 4);
        ctx.fillStyle = '#756e60'; ctx.fillRect(x, y + TILE - 4, TILE, 4);
        ctx.fillStyle = month.grass[1]; ctx.fillRect(x + 2, y + TILE - 3, 12, 3); ctx.fillRect(x + 18, y + TILE - 3, 12, 3);
      } else {
        // Deeper riverbed pebbles & organic water bands
        const h = hash(tx, ty);
        if (h < 0.35) {
          ctx.fillStyle = wDeep;
          ctx.beginPath();
          ctx.ellipse(x + 14, y + 18, 7, 4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (isFall) {
        const flow = Math.floor((timeSec * 24) % 8);
        for (let rx = 2; rx < TILE; rx += 6) {
          ctx.fillStyle = wFoam; ctx.fillRect(x + rx, y + flow, 3, 18);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(x + rx, y + ((flow + 10) % 24), 2, 6);
        }
        ctx.fillStyle = 'rgba(255,255,255,0.78)';
        ctx.fillRect(x, y + TILE - 6, TILE, 6);
      } else {
        // Smooth flowing current streaks
        const shift = (timeSec * 14 + tx * 9 + ty * 5) % TILE;
        ctx.fillStyle = wFoam;
        ctx.globalAlpha = 0.45;
        ctx.fillRect(x + Math.floor(shift % 20), y + 13, 10, 2);
        ctx.fillRect(x + Math.floor((shift + 13) % 20), y + 23, 8, 1.5);
        ctx.globalAlpha = 1;
      }
    },

    drawCloudShadows(ctx, viewW, viewH, timeSec, weather) {
      if (weather === 'rain' || weather === 'snow') return;
      ctx.save();
      ctx.fillStyle = 'rgba(24, 38, 30, 0.06)';
      for (let i = 0; i < 3; i++) {
        const cx = ((timeSec * (11 + i * 3) + i * 480) % (viewW + 520)) - 260;
        const cy = 90 + i * 210 + Math.sin(timeSec * 0.2 + i) * 30;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 195, 74, -0.18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },

    drawLightingAndWeather(ctx, viewW, viewH, state, camX, camY, zoom, timeSec) {
      const m = state.timeMinutes;

      if (state.weather === 'rain') {
        ctx.fillStyle = 'rgba(32, 54, 82, 0.17)';
        ctx.fillRect(0, 0, viewW, viewH);
        ctx.strokeStyle = 'rgba(210, 236, 255, 0.48)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let i = 0; i < 75; i++) {
          const rx = ((i * 97 + timeSec * 145) % (viewW + 100)) - 50;
          const ry = ((i * 61 + timeSec * 560) % (viewH + 60)) - 30;
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 6, ry + 16);
        }
        ctx.stroke();
      }

      let darkR = 16, darkG = 24, darkB = 52, darkA = 0;
      if (m < 460) {
        const t = Math.max(0, (460 - m) / 100);
        ctx.fillStyle = `rgba(255, 200, 145, ${(0.14 * t).toFixed(3)})`;
        ctx.fillRect(0, 0, viewW, viewH);
      } else if (m >= 950 && m < 1120) {
        const t = Math.sin(((m - 950) / 170) * Math.PI);
        ctx.fillStyle = `rgba(235, 110, 48, ${(0.28 * t).toFixed(3)})`;
        ctx.fillRect(0, 0, viewW, viewH);
        darkA = 0.16 * Math.max(0, (m - 1020) / 100);
      } else if (m >= 1120) {
        darkA = 0.22 + 0.42 * Math.min(1, (m - 1120) / 110);
      }

      if (darkA > 0.02) {
        if (!this.lightCanvas || this.lightCanvas.width !== Math.ceil(viewW / 2) || this.lightCanvas.height !== Math.ceil(viewH / 2)) {
          this.lightCanvas = makeCanvas(Math.max(1, Math.ceil(viewW / 2)), Math.max(1, Math.ceil(viewH / 2)));
          this.lightCtx = this.lightCanvas.getContext('2d');
        }
        const lctx = this.lightCtx;
        const lw = this.lightCanvas.width;
        const lh = this.lightCanvas.height;
        lctx.globalCompositeOperation = 'source-over';
        lctx.clearRect(0, 0, lw, lh);
        lctx.fillStyle = `rgba(${darkR},${darkG},${darkB},${darkA.toFixed(3)})`;
        lctx.fillRect(0, 0, lw, lh);

        lctx.globalCompositeOperation = 'destination-out';
        const punch = (wx, wy, wr) => {
          const sx = ((wx - camX) * zoom) / 2;
          const sy = ((wy - camY) * zoom) / 2;
          const sr = (wr * zoom) / 2;
          if (sx + sr < 0 || sy + sr < 0 || sx - sr > lw || sy - sr > lh) return;
          const g = lctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
          g.addColorStop(0, 'rgba(0,0,0,0.95)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          lctx.fillStyle = g;
          lctx.beginPath();
          lctx.arc(sx, sy, sr, 0, Math.PI * 2);
          lctx.fill();
        };

        punch(state.player.x, state.player.y - 8, 95);
        if (state.restorations.light_hearth) {
          punch(21 * TILE, 10.5 * TILE, 165);
          punch(17.5 * TILE, 10.5 * TILE, 125);
        }
        punch(17.5 * TILE, 31 * TILE, 130);
        CF.World.lanterns.forEach((ln) => punch(ln.x * TILE + 16, ln.y * TILE + 12, state.upgrades.lanterns ? 95 : 68));
        if (CF.MONTHS[state.monthIndex].num === 8) punch(38 * TILE, 31 * TILE, 150);

        ctx.drawImage(this.lightCanvas, 0, 0, viewW, viewH);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const warmGlow = (wx, wy, wr, alpha) => {
          const sx = (wx - camX) * zoom;
          const sy = (wy - camY) * zoom;
          const sr = wr * zoom;
          if (sx + sr < 0 || sy + sr < 0 || sx - sr > viewW || sy - sr > viewH) return;
          const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
          g.addColorStop(0, `rgba(255, 190, 95, ${alpha})`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, Math.PI * 2);
          ctx.fill();
        };
        if (state.restorations.light_hearth) warmGlow(21 * TILE, 10.5 * TILE, 125, 0.22);
        CF.World.lanterns.forEach((ln) => warmGlow(ln.x * TILE + 16, ln.y * TILE + 12, 65, 0.18));
        ctx.restore();
      }
    }
  };

  CF.Terrain = Terrain;
})(window.ChillFarmer);
