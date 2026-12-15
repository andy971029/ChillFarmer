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

  // Serene seamless painterly meadow tiles (low-contrast, zero repetitive grid seams or noisy white dots!)
  function bakeGrassTiles(month) {
    const variants = [];
    const [c0, c1, c2, cDark] = month.grass;
    for (let v = 0; v < 12; v++) {
      const c = makeCanvas(TILE, TILE);
      const ctx = c.getContext('2d');
      ctx.fillStyle = c0;
      ctx.fillRect(0, 0, TILE, TILE);

      // Soft low-contrast organic dappled patches (subtle, never checkerboard!)
      ctx.globalAlpha = 0.28;
      for (let i = 0; i < 6; i++) {
        const px = Math.floor(hash(i + v * 19, 13) * 26);
        const py = Math.floor(hash(i + v * 31, 29) * 26);
        const pw = 4 + Math.floor(hash(i * 3, v + 5) * 6);
        const ph = 3 + Math.floor(hash(i * 7, v + 11) * 5);
        ctx.fillStyle = i % 2 === 0 ? c1 : c2;
        ctx.fillRect(px, py, pw, ph);
      }
      ctx.globalAlpha = 1;

      // Delicate sporadic grass tufts (only 1-2 per tile, varied positions!)
      const tuftCount = (v % 3 === 0) ? 2 : 1;
      for (let b = 0; b < tuftCount; b++) {
        const bx = 3 + Math.floor(hash(b * 13 + v * 41, 7) * 23);
        const by = 4 + Math.floor(hash(b * 17 + v * 23, 19) * 22);
        ctx.fillStyle = cDark;
        ctx.globalAlpha = 0.42;
        ctx.fillRect(bx, by + 2, 1, 2);
        ctx.fillRect(bx + 2, by + 1, 1, 3);
        ctx.fillRect(bx + 4, by + 2, 1, 2);
        ctx.fillStyle = c2;
        ctx.globalAlpha = 0.52;
        ctx.fillRect(bx + 1, by + 1, 1, 2);
        ctx.fillRect(bx + 3, by, 1, 2);
      }
      ctx.globalAlpha = 1;

      // Rare tasteful seasonal ground accents (~20% of tiles only, never noisy!)
      if (month.num === 4 && (v === 2 || v === 9)) {
        ctx.fillStyle = 'rgba(247, 198, 216, 0.85)';
        ctx.fillRect(8 + v, 14, 2, 2);
        if (v === 2) ctx.fillRect(21, 9, 2, 1);
      } else if ((month.num === 10 || month.num === 11) && (v === 3 || v === 8)) {
        ctx.fillStyle = v === 3 ? '#c75930' : '#d68f38';
        ctx.fillRect(10 + v, 13, 3, 2);
      } else if (month.season === 'winter' && v % 3 === 0) {
        ctx.fillStyle = 'rgba(244, 249, 252, 0.85)';
        ctx.fillRect(4 + (v % 5) * 2, 10 + (v % 3) * 4, 10, 3);
        ctx.fillStyle = 'rgba(185, 203, 214, 0.7)';
        ctx.fillRect(5 + (v % 5) * 2, 13 + (v % 3) * 4, 9, 1);
      } else if (v === 5) {
        ctx.fillStyle = month.season === 'summer' ? 'rgba(244, 224, 118, 0.85)' : 'rgba(252, 246, 214, 0.82)';
        ctx.fillRect(13, 18, 2, 2);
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
    flagstone: new Image(),
    cliff: new Image(),
    stoneStep: new Image(),
    riverWater: new Image()
  };
  NB_TILES.dirt.src = 'assets/tile_dirt.png?v=12';
  NB_TILES.flagstone.src = 'assets/tile_flagstone.png?v=12';
  NB_TILES.cliff.src = 'assets/tile_cliff.png?v=12';
  NB_TILES.stoneStep.src = 'assets/tile_stone_step.png?v=12';
  NB_TILES.riverWater.src = 'assets/tile_river_water.png?v=20';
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
          const vIdx = Math.floor(hash(tx * 7 + ty * 3, ty * 11 + tx * 5) * 12) % 12;

          if (type === T.GRASS || type === T.POND || type === T.HOUSE_FLOOR || type === T.WATERFALL) {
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
            if (tileReady(NB_TILES.cliff)) {
              ctx.drawImage(NB_TILES.cliff, (tx % 2) * 32, 0, 32, 32, x, y, TILE, TILE);
              // Soft overhanging seasonal grass lip at top of stone cliff
              ctx.fillStyle = month.grass[1];
              ctx.fillRect(x, y, TILE, 5);
              ctx.fillStyle = month.grass[3];
              ctx.fillRect(x, y + 4, TILE, 2);
            } else {
              ctx.drawImage(this.cliffTile, x, y);
            }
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
            if (tileReady(NB_TILES.stoneStep)) {
              ctx.drawImage(NB_TILES.stoneStep, 0, 0, 32, 32, x, y, TILE, TILE);
            } else {
              ctx.fillStyle = '#6e6a60';
              ctx.fillRect(x, y, TILE, TILE);
              for (let sy = 0; sy < TILE; sy += 8) {
                ctx.fillStyle = '#b5b0a5'; ctx.fillRect(x + 2, y + sy + 1, TILE - 4, 5);
                ctx.fillStyle = '#d1ccc0'; ctx.fillRect(x + 3, y + sy + 1, TILE - 6, 2);
                ctx.fillStyle = '#57534b'; ctx.fillRect(x + 1, y + sy + 6, TILE - 2, 2);
              }
            }
          } else if (type === T.SHRINE_FLOOR || type === T.PLAZA) {
            if (tileReady(NB_TILES.flagstone)) {
              const sx = (tx % 2) * 32, sy = (ty % 2) * 32;
              ctx.drawImage(NB_TILES.flagstone, sx, sy, 32, 32, x, y, TILE, TILE);
            } else {
              ctx.drawImage(type === T.SHRINE_FLOOR ? this.shrineFloorTile : this.plazaTile, x, y);
            }
          } else if (type === T.WATER || type === T.BRIDGE || type === T.PIER) {
            this.drawWaterTile(ctx, tx, ty, x, y, tiles, month, timeSec);
          } else {
            ctx.drawImage(this.grassTiles[vIdx], x, y);
          }
        }
      }

      // Draw cohesive cedar timber frame around the entire Farm Bed!
      this.drawFarmBedBorder(ctx);
    },

    drawFarmBedBorder(ctx) {
      // Hand-crafted weathered cedar timber border + corner stakes matching bridge & bench palette!
      const fr = CF.FARM_RECT;
      const x0 = fr.x1 * TILE - 5;
      const y0 = fr.y1 * TILE - 5;
      const w = (fr.x2 - fr.x1 + 1) * TILE + 10;
      const h = (fr.y2 - fr.y1 + 1) * TILE + 10;

      // Ground contact shadow under garden bed frame
      ctx.fillStyle = 'rgba(28, 22, 14, 0.22)';
      ctx.fillRect(x0 + 2, y0 + h - 1, w - 2, 4);

      const drawBeam = (bx, by, bw, bh, horiz) => {
        ctx.fillStyle = '#473121';
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = '#8b5e38';
        ctx.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
        ctx.fillStyle = '#ad7b4c';
        if (horiz) ctx.fillRect(bx + 1, by + 1, bw - 2, 2);
        else ctx.fillRect(bx + 1, by + 1, 2, bh - 2);
        ctx.fillStyle = '#634127';
        if (horiz) {
          for (let sx = bx + 28; sx < bx + bw - 12; sx += 32) ctx.fillRect(sx, by + 1, 1, bh - 2);
        } else {
          for (let sy = by + 28; sy < by + bh - 12; sy += 32) ctx.fillRect(bx + 1, sy, bw - 2, 1);
        }
      };

      drawBeam(x0, y0, w, 6, true);
      drawBeam(x0, y0 + h - 6, w, 6, true);
      drawBeam(x0, y0, 6, h, false);
      drawBeam(x0 + w - 6, y0, 6, h, false);

      // Four sturdy cedar corner posts
      [[x0 - 1, y0 - 2], [x0 + w - 7, y0 - 2], [x0 - 1, y0 + h - 7], [x0 + w - 7, y0 + h - 7]].forEach(([px, py]) => {
        ctx.fillStyle = '#3d281a';
        ctx.fillRect(px, py, 8, 9);
        ctx.fillStyle = '#754d2d';
        ctx.fillRect(px + 1, py + 1, 6, 7);
        ctx.fillStyle = '#b88856';
        ctx.fillRect(px + 1, py + 1, 6, 3);
      });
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

    drawWaterTile(ctx, tx, ty, x, y, tiles, month, timeSec) {
      const T = CF.T;
      const [wMain, wDeep, wFoam] = month.water;

      // Seamless 16-bit hand-painted river pebble & ripple texture drifting gently downstream!
      if (tileReady(NB_TILES.riverWater)) {
        const imgW = NB_TILES.riverWater.naturalWidth; // 128
        const imgH = NB_TILES.riverWater.naturalHeight; // 128
        const drift = Math.floor(timeSec * 8) % imgW;
        const sx0 = ((tx * TILE - drift) % imgW + imgW) % imgW;
        const sy0 = ((ty * TILE) % imgH + imgH) % imgH;
        const partW = Math.min(TILE, imgW - sx0);
        ctx.drawImage(NB_TILES.riverWater, sx0, sy0, partW, TILE, x, y, partW + 0.5, TILE + 0.5);
        if (partW < TILE) {
          ctx.drawImage(NB_TILES.riverWater, 0, sy0, TILE - partW, TILE, x + partW, y, TILE - partW + 0.5, TILE + 0.5);
        }
        // Subtle seasonal color glaze & mid-channel depth shading
        if (month.season === 'winter') {
          ctx.fillStyle = 'rgba(210, 232, 245, 0.18)';
          ctx.fillRect(x, y, TILE + 0.5, TILE + 0.5);
        } else if (month.season === 'autumn') {
          ctx.fillStyle = 'rgba(130, 108, 72, 0.08)';
          ctx.fillRect(x, y, TILE + 0.5, TILE + 0.5);
        }
        if (ty === 25 || ty === 26) {
          ctx.fillStyle = wDeep;
          ctx.globalAlpha = ty === 25 ? 0.16 : 0.12;
          ctx.fillRect(x, y, TILE + 0.5, TILE + 0.5);
          ctx.globalAlpha = 1;
        }
      } else {
        ctx.fillStyle = wMain;
        ctx.fillRect(x, y, TILE + 0.75, TILE + 0.75);
      }

      const isWet = (gx, gy) => {
        if (gx < 0 || gy < 0 || gx >= CF.MAP_W || gy >= CF.MAP_H) return true;
        const t = tiles[gy][gx];
        return t === T.WATER || t === T.BRIDGE || t === T.PIER;
      };

      // Real Nano Banana mossy stone masonry embankment along North bank!
      if (!isWet(tx, ty - 1)) {
        if (tileReady(NB_TILES.cliff)) {
          ctx.drawImage(NB_TILES.cliff, (tx % 2) * 32, 12, 32, 14, x, y, TILE, 11);
          ctx.fillStyle = month.grass[1];
          ctx.fillRect(x, y, TILE, 3);
          ctx.fillStyle = month.grass[3];
          ctx.fillRect(x + 2, y + 3, 10, 1);
          ctx.fillRect(x + 18, y + 3, 11, 1);
        } else {
          ctx.fillStyle = '#5c554a'; ctx.fillRect(x, y, TILE, 9);
          ctx.fillStyle = '#8b8374'; ctx.fillRect(x + 1, y + 2, 14, 6); ctx.fillRect(x + 16, y + 2, 15, 6);
        }
        // Deep water shadow cast beneath overhanging stone bank + gentle shoreline foam shimmer
        ctx.fillStyle = 'rgba(18, 44, 58, 0.36)';
        ctx.fillRect(x, y + 11, TILE, 6);
        ctx.fillStyle = wFoam;
        ctx.globalAlpha = 0.28 + Math.sin(timeSec * 2.5 + tx * 0.9) * 0.08;
        ctx.fillRect(x + 3, y + 12, 11, 1.5);
        ctx.fillRect(x + 19, y + 13, 8, 1.5);
        ctx.globalAlpha = 1;
      } else if (!isWet(tx, ty + 1)) {
        // Soft natural mossy grass & river-stone South bank
        ctx.fillStyle = 'rgba(22, 52, 66, 0.28)';
        ctx.fillRect(x, y + TILE - 10, TILE, 5);
        ctx.fillStyle = '#5c554a';
        ctx.fillRect(x, y + TILE - 6, TILE, 6);
        ctx.fillStyle = '#857e70';
        ctx.fillRect(x + 1, y + TILE - 6, 13, 2);
        ctx.fillRect(x + 16, y + TILE - 6, 14, 2);
        ctx.fillStyle = month.grass[0];
        ctx.fillRect(x, y + TILE - 3, TILE, 3);
        ctx.fillStyle = month.grass[1];
        ctx.fillRect(x + 3, y + TILE - 4, 9, 2);
        ctx.fillRect(x + 19, y + TILE - 4, 8, 2);
      }
    },

    drawCloudShadows(ctx, timeSec, weather) {
      if (weather === 'rain' || weather === 'snow') return;
      const worldW = CF.MAP_W * TILE;
      const spanX = worldW + 520;
      const clouds = [
        { speed: 9.5, ox: 120, y: 190, rx: 145, ry: 54 },
        { speed: 11.2, ox: 640, y: 470, rx: 165, ry: 60 },
        { speed: 8.8, ox: 1180, y: 740, rx: 150, ry: 56 },
        { speed: 10.4, ox: 410, y: 980, rx: 170, ry: 62 },
        { speed: 9.0, ox: 1420, y: 310, rx: 135, ry: 48 }
      ];
      ctx.save();
      ctx.fillStyle = 'rgba(24, 38, 30, 0.055)';
      for (let i = 0; i < clouds.length; i++) {
        const cl = clouds[i];
        const cx = ((timeSec * cl.speed + cl.ox) % spanX) - 260;
        const cy = cl.y + Math.sin(timeSec * 0.14 + i * 1.7) * 14;
        ctx.beginPath();
        ctx.ellipse(cx, cy, cl.rx, cl.ry, -0.14, 0, Math.PI * 2);
        ctx.ellipse(cx - cl.rx * 0.42, cy + cl.ry * 0.18, cl.rx * 0.58, cl.ry * 0.65, -0.1, 0, Math.PI * 2);
        ctx.ellipse(cx + cl.rx * 0.44, cy - cl.ry * 0.12, cl.rx * 0.55, cl.ry * 0.62, -0.18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },

    drawRainSplashes(ctx, state, camX, camY, viewW, viewH, zoom, timeSec) {
      if (state.weather !== 'rain') return;
      const vw = viewW / zoom;
      const vh = viewH / zoom;
      const hr = CF.HOUSE_RECT;
      const insideHouse = state.roofAlpha < 0.35;
      const tiles = CF.World.tiles;
      const T = CF.T;
      ctx.save();
      // Deterministic world-anchored rain splash ripples so droplets stay planted on ground, roofs & water as camera pans!
      const cell = 76;
      const gx0 = Math.max(0, Math.floor(camX / cell) - 1);
      const gx1 = Math.min(Math.ceil((CF.MAP_W * TILE) / cell), Math.ceil((camX + vw) / cell) + 1);
      const gy0 = Math.max(0, Math.floor(camY / cell) - 1);
      const gy1 = Math.min(Math.ceil((CF.MAP_H * TILE) / cell), Math.ceil((camY + vh) / cell) + 1);
      for (let gy = gy0; gy <= gy1; gy++) {
        for (let gx = gx0; gx <= gx1; gx++) {
          const seed = hash(gx * 19 + 7, gy * 31 + 13);
          const period = 0.65 + (seed % 0.45);
          const phase = ((timeSec / period) + seed * 7.3) % 1;
          const cycle = Math.floor((timeSec / period) + seed * 7.3);
          const jx = hash(gx * 41 + cycle * 13, gy * 17 + 5);
          const jy = hash(gx * 23 + 3, gy * 53 + cycle * 11);
          const wx = gx * cell + jx * (cell - 8) + 4;
          const wy = gy * cell + jy * (cell - 8) + 4;
          // Skip interior tatami/doma floor when the roof cutaway is open!
          if (insideHouse && wx >= (hr.x1 + 0.3) * TILE && wx <= (hr.x2 + 0.7) * TILE && wy >= (hr.y1 + 0.8) * TILE && wy <= (hr.y2 + 0.1) * TILE) {
            continue;
          }
          const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
          const t = (tiles[ty] && tiles[ty][tx] !== undefined) ? tiles[ty][tx] : T.GRASS;
          const onWater = t === T.WATER || t === T.POND || t === T.WATERFALL;
          const alpha = Math.sin(phase * Math.PI) * (onWater ? 0.58 : 0.34);
          if (alpha < 0.04) continue;
          const r = (onWater ? 2.5 : 1.6) + phase * (onWater ? 7.5 : 4.2);
          ctx.strokeStyle = onWater ? `rgba(228, 246, 255, ${alpha.toFixed(3)})` : `rgba(214, 232, 244, ${alpha.toFixed(3)})`;
          ctx.lineWidth = onWater ? 1.15 : 0.9;
          ctx.beginPath();
          ctx.ellipse(wx, wy, r, r * 0.48, 0, 0, Math.PI * 2);
          ctx.stroke();
          // Tiny vertical splash crown right at impact start
          if (phase < 0.24) {
            ctx.fillStyle = `rgba(235, 248, 255, ${(alpha * 1.15).toFixed(3)})`;
            ctx.fillRect(wx - 0.8, wy - 2.2 - phase * 6, 1.6, 2.2);
          }
        }
      }
      ctx.restore();
    },

    drawLightingAndWeather(ctx, viewW, viewH, state, camX, camY, zoom, timeSec) {
      const m = state.timeMinutes;

      if (state.weather === 'rain') {
        // 1. Subtle cozy overcast blue-slate atmosphere + soft upper mountain mist
        const overcast = ctx.createLinearGradient(0, 0, 0, viewH);
        overcast.addColorStop(0, 'rgba(34, 56, 78, 0.22)');
        overcast.addColorStop(0.45, 'rgba(38, 60, 82, 0.13)');
        overcast.addColorStop(1, 'rgba(26, 44, 62, 0.16)');
        ctx.fillStyle = overcast;
        ctx.fillRect(0, 0, viewW, viewH);

        // Soft drifting valley mist band near top
        const mistShift = Math.sin(timeSec * 0.35) * 30;
        const mistGrad = ctx.createRadialGradient(viewW * 0.5 + mistShift, viewH * 0.12, 20, viewW * 0.5 + mistShift, viewH * 0.12, viewW * 0.75);
        mistGrad.addColorStop(0, 'rgba(210, 228, 240, 0.13)');
        mistGrad.addColorStop(1, 'rgba(210, 228, 240, 0)');
        ctx.fillStyle = mistGrad;
        ctx.fillRect(0, 0, viewW, viewH * 0.45);

        // 2. Multi-depth delicate tapered rain streaks (far fine mist drizzle, mid steady rain, near subtle drops)
        const windSkew = -0.22 + Math.sin(timeSec * 0.45) * 0.04;
        const layers = [
          { count: 52, speed: 390, len: 11, width: 0.75, alpha: 0.20, col: '200, 225, 242' },
          { count: 58, speed: 540, len: 17, width: 1.05, alpha: 0.34, col: '220, 240, 255' },
          { count: 22, speed: 700, len: 23, width: 1.25, alpha: 0.26, col: '238, 250, 255' }
        ];
        ctx.save();
        ctx.lineCap = 'round';
        for (let li = 0; li < layers.length; li++) {
          const L = layers[li];
          const spanW = viewW + 160;
          const spanH = viewH + 100;
          const dx = L.len * windSkew;
          const dy = L.len;
          // Draw soft tail pass
          ctx.strokeStyle = `rgba(${L.col}, ${(L.alpha * 0.55).toFixed(3)})`;
          ctx.lineWidth = L.width;
          ctx.beginPath();
          for (let i = 0; i < L.count; i++) {
            const h1 = hash(i * 17 + li * 97, li * 31 + 11);
            const h2 = hash(i * 29 + li * 53, li * 47 + 7);
            const spd = L.speed * (0.86 + h2 * 0.28);
            const rx = (((h1 * spanW) + timeSec * spd * windSkew - camX * zoom * (0.35 + li * 0.25)) % spanW + spanW) % spanW - 80;
            const ry = (((h2 * spanH) + timeSec * spd - camY * zoom * (0.35 + li * 0.25)) % spanH + spanH) % spanH - 50;
            ctx.moveTo(rx, ry);
            ctx.lineTo(rx + dx, ry + dy);
          }
          ctx.stroke();
          // Draw crisp brighter droplet leading tip (gives realistic tapered raindrop feel!)
          ctx.strokeStyle = `rgba(${L.col}, ${L.alpha.toFixed(3)})`;
          ctx.lineWidth = L.width * 1.05;
          ctx.beginPath();
          for (let i = 0; i < L.count; i++) {
            const h1 = hash(i * 17 + li * 97, li * 31 + 11);
            const h2 = hash(i * 29 + li * 53, li * 47 + 7);
            const spd = L.speed * (0.86 + h2 * 0.28);
            const rx = (((h1 * spanW) + timeSec * spd * windSkew - camX * zoom * (0.35 + li * 0.25)) % spanW + spanW) % spanW - 80;
            const ry = (((h2 * spanH) + timeSec * spd - camY * zoom * (0.35 + li * 0.25)) % spanH + spanH) % spanH - 50;
            ctx.moveTo(rx + dx * 0.55, ry + dy * 0.55);
            ctx.lineTo(rx + dx, ry + dy);
          }
          ctx.stroke();
        }
        ctx.restore();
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
          punch(19.95 * TILE, 11.7 * TILE, 165);
          punch(23.35 * TILE, 10.6 * TILE, 125);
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
        if (state.restorations.light_hearth) {
          warmGlow(19.95 * TILE, 11.7 * TILE, 125, 0.22);
          warmGlow(23.35 * TILE, 10.6 * TILE, 92, 0.18);
        }
        CF.World.lanterns.forEach((ln) => warmGlow(ln.x * TILE + 16, ln.y * TILE + 12, 65, 0.18));
        ctx.restore();
      }
    }
  };

  CF.Terrain = Terrain;
})(window.ChillFarmer);
