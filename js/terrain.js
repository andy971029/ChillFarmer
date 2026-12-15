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

  // Bake 6 rich painterly 32x32 grass variations per season palette so terrain feels hand-painted (never flat blocks!)
  function bakeGrassTiles(month) {
    const variants = [];
    const [c0, c1, c2, cDark] = month.grass;
    for (let v = 0; v < 6; v++) {
      const c = makeCanvas(TILE, TILE);
      const ctx = c.getContext('2d');
      ctx.fillStyle = c0;
      ctx.fillRect(0, 0, TILE, TILE);

      // Soft painterly pixel noise clusters
      for (let py = 0; py < TILE; py += 2) {
        for (let px = 0; px < TILE; px += 2) {
          const h = hash(px + v * 37, py + v * 53);
          if (h > 0.72) { ctx.fillStyle = c1; ctx.fillRect(px, py, 2, 2); }
          else if (h < 0.18) { ctx.fillStyle = c2; ctx.fillRect(px, py, 2, 2); }
        }
      }

      // Organic grass blade tufts & seasonal ground details
      for (let b = 0; b < 4; b++) {
        const bx = Math.floor(hash(b + v * 11, 3) * 26) + 2;
        const by = Math.floor(hash(b + v * 17, 7) * 24) + 4;
        ctx.fillStyle = cDark;
        ctx.fillRect(bx, by, 2, 4);
        ctx.fillRect(bx + 2, by + 1, 2, 3);
        ctx.fillStyle = c2;
        ctx.fillRect(bx, by - 1, 2, 2);
      }

      // Seasonal micro-accents
      if (month.num === 4 && v % 2 === 0) {
        ctx.fillStyle = '#f7bfd2';
        ctx.fillRect(6 + v * 3, 12, 3, 2);
        ctx.fillRect(20, 22 - v * 2, 2, 2);
      } else if ((month.num === 10 || month.num === 11) && v % 2 === 1) {
        ctx.fillStyle = '#cf522b';
        ctx.fillRect(8 + v * 2, 14, 3, 2);
        ctx.fillStyle = '#e09034';
        ctx.fillRect(21, 9 + v * 2, 2, 2);
      } else if (month.season === 'winter') {
        ctx.fillStyle = '#f4f9fc';
        ctx.fillRect(4 + v * 3, 8, 8, 3);
        ctx.fillStyle = '#b9cbd6';
        ctx.fillRect(5 + v * 3, 11, 7, 1);
      } else if (v === 2 || v === 5) {
        // Tiny wildflowers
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
    const light = wet ? '#9e7c58' : '#cfb082';
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, TILE, TILE);
    for (let py = 0; py < TILE; py += 2) {
      for (let px = 0; px < TILE; px += 2) {
        const h = hash(px * 3, py * 5);
        if (h > 0.78) { ctx.fillStyle = shade; ctx.fillRect(px, py, 2, 2); }
        else if (h < 0.14) { ctx.fillStyle = light; ctx.fillRect(px, py, 2, 2); }
      }
    }
    // Small worn path pebbles
    ctx.fillStyle = '#998b79';
    ctx.fillRect(7, 11, 3, 2);
    ctx.fillRect(21, 22, 4, 2);
    ctx.fillStyle = '#bdb2a2';
    ctx.fillRect(7, 11, 2, 1);
    ctx.fillRect(22, 22, 2, 1);
    return c;
  }

  function bakeIshigakiTile(month) {
    // Authentic Japanese mountain stone retaining wall (石垣)
    const c = makeCanvas(TILE, TILE);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#47433c';
    ctx.fillRect(0, 0, TILE, TILE);
    // Overhanging grass lip
    ctx.fillStyle = month.grass[1];
    ctx.fillRect(0, 0, TILE, 6);
    ctx.fillStyle = month.grass[3];
    ctx.fillRect(0, 5, TILE, 2);
    // Beveled stone blocks
    const stones = [
      [1, 8, 13, 10, '#7d786e', '#999488'],
      [15, 8, 16, 10, '#6e6a61', '#8a857b'],
      [1, 19, 18, 12, '#736e65', '#8f8a80'],
      [20, 19, 11, 12, '#827d73', '#9e998e']
    ];
    stones.forEach(([x, y, w, h, body, hi]) => {
      ctx.fillStyle = body; ctx.fillRect(x, y, w, h);
      ctx.fillStyle = hi; ctx.fillRect(x + 1, y + 1, w - 2, 2);
      ctx.fillStyle = '#545049'; ctx.fillRect(x, y + h - 2, w, 2);
    });
    if (month.season !== 'winter') {
      ctx.fillStyle = '#4e753d';
      ctx.fillRect(12, 16, 5, 3);
      ctx.fillRect(2, 28, 6, 3);
    }
    return c;
  }

  const Terrain = {
    cacheKey: null,
    grassTiles: [],
    dirtDry: null,
    dirtWet: null,
    cliffTile: null,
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

          if (type === T.GRASS) {
            ctx.drawImage(this.grassTiles[vIdx], x, y);
          } else if (type === T.PATH) {
            ctx.drawImage(wet ? this.dirtWet : this.dirtDry, x, y);
            // Autotiled organic grass shoulder edges so paths blend softly into meadow!
            this.drawPathEdges(ctx, tx, ty, x, y, tiles, month);
          } else if (type === T.CLIFF) {
            ctx.drawImage(this.cliffTile, x, y);
          } else if (type === T.FARM) {
            ctx.fillStyle = wet ? '#694a2d' : '#8c6540';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = wet ? '#785535' : '#9e744b';
            ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
            ctx.fillStyle = '#755233';
            ctx.fillRect(x + 6, y + 10, 6, 2);
            ctx.fillRect(x + 18, y + 22, 6, 2);
          } else if (type === T.STONE_STEP) {
            ctx.fillStyle = '#757168';
            ctx.fillRect(x, y, TILE, TILE);
            for (let sy = 0; sy < TILE; sy += 8) {
              ctx.fillStyle = '#b3aea3'; ctx.fillRect(x + 2, y + sy + 1, TILE - 4, 5);
              ctx.fillStyle = '#ccc7bc'; ctx.fillRect(x + 3, y + sy + 1, TILE - 6, 2);
              ctx.fillStyle = '#5c5850'; ctx.fillRect(x + 1, y + sy + 6, TILE - 2, 2);
            }
          } else if (type === T.SHRINE_FLOOR || type === T.PLAZA) {
            ctx.fillStyle = '#9c968b';
            ctx.fillRect(x, y, TILE, TILE);
            ctx.fillStyle = type === T.SHRINE_FLOOR ? '#cbc5b8' : '#beb7a8';
            ctx.fillRect(x + 1, y + 1, 14, 14);
            ctx.fillRect(x + 17, y + 1, 14, 14);
            ctx.fillRect(x + 1, y + 17, 14, 14);
            ctx.fillRect(x + 17, y + 17, 14, 14);
            ctx.fillStyle = '#ded9cd';
            ctx.fillRect(x + 2, y + 2, 12, 2);
            ctx.fillRect(x + 18, y + 18, 12, 2);
          } else if (type === T.WATER || type === T.WATERFALL) {
            this.drawWaterTile(ctx, tx, ty, x, y, type === T.WATERFALL, tiles, month, timeSec);
          } else if (type === T.POND) {
            this.drawPondTile(ctx, tx, ty, x, y, state, month, timeSec);
          } else if (type === T.BRIDGE) {
            this.drawWaterTile(ctx, tx, ty, x, y, false, tiles, month, timeSec);
            this.drawBridgeTile(ctx, tx, ty, x, y, state);
          } else if (type === T.PIER) {
            this.drawWaterTile(ctx, tx, ty, x, y, false, tiles, month, timeSec);
            this.drawPierTile(ctx, x, y);
          } else {
            ctx.drawImage(this.grassTiles[vIdx], x, y);
          }
        }
      }
    },

    drawPathEdges(ctx, tx, ty, x, y, tiles, month) {
      const T = CF.T;
      const g0 = month.grass[0];
      const g1 = month.grass[1];
      const gDark = month.grass[3];
      if (ty > 0 && tiles[ty - 1][tx] === T.GRASS) {
        ctx.fillStyle = gDark; ctx.fillRect(x, y, TILE, 3);
        ctx.fillStyle = g0; ctx.fillRect(x, y, TILE, 2);
        ctx.fillStyle = g1; ctx.fillRect(x + 4, y + 2, 8, 2); ctx.fillRect(x + 20, y + 2, 6, 2);
      }
      if (ty < CF.MAP_H - 1 && tiles[ty + 1][tx] === T.GRASS) {
        ctx.fillStyle = g0; ctx.fillRect(x, y + TILE - 3, TILE, 3);
        ctx.fillStyle = g1; ctx.fillRect(x + 6, y + TILE - 5, 10, 2);
      }
      if (tx > 0 && tiles[ty][tx - 1] === T.GRASS) {
        ctx.fillStyle = g0; ctx.fillRect(x, y, 3, TILE);
      }
      if (tx < CF.MAP_W - 1 && tiles[ty][tx + 1] === T.GRASS) {
        ctx.fillStyle = g0; ctx.fillRect(x + TILE - 3, y, 3, TILE);
      }
    },

    drawWaterTile(ctx, tx, ty, x, y, isFall, tiles, month, timeSec) {
      const T = CF.T;
      const [wMain, wDeep, wFoam] = month.water;
      ctx.fillStyle = wMain;
      ctx.fillRect(x, y, TILE, TILE);

      // Subtle bank depth & stone shoreline along north edge
      const northLand = ty > 0 && tiles[ty - 1][tx] !== T.WATER && tiles[ty - 1][tx] !== T.WATERFALL && tiles[ty - 1][tx] !== T.BRIDGE && tiles[ty - 1][tx] !== T.PIER;
      if (northLand) {
        ctx.fillStyle = '#5e5548'; ctx.fillRect(x, y, TILE, 6);
        ctx.fillStyle = '#877d6d'; ctx.fillRect(x + 2, y + 1, 12, 4); ctx.fillRect(x + 16, y + 1, 14, 4);
        ctx.fillStyle = wDeep; ctx.fillRect(x, y + 6, TILE, 5);
        ctx.fillStyle = wFoam; ctx.fillRect(x + 2, y + 6, TILE - 4, 2);
      } else {
        // Submerged pebbles
        const h = hash(tx, ty);
        if (h < 0.35) {
          ctx.fillStyle = wDeep;
          ctx.fillRect(x + 8, y + 14, 7, 5);
          ctx.fillRect(x + 20, y + 22, 5, 4);
        }
      }

      if (isFall) {
        const flow = Math.floor((timeSec * 22) % 8);
        for (let rx = 2; rx < TILE; rx += 6) {
          ctx.fillStyle = wFoam;
          ctx.fillRect(x + rx, y + flow, 3, 18);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x + rx, y + ((flow + 10) % 24), 2, 6);
        }
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillRect(x, y + TILE - 6, TILE, 6);
      } else {
        // Animated shimmering water highlights
        const shift = Math.floor((timeSec * 10 + tx * 7 + ty * 3) % 16);
        ctx.fillStyle = wFoam;
        ctx.globalAlpha = 0.65;
        ctx.fillRect(x + ((shift) % 22), y + 12, 8, 2);
        ctx.fillRect(x + ((shift + 11) % 22), y + 24, 6, 2);
        ctx.globalAlpha = 1;
      }
    },

    drawPondTile(ctx, tx, ty, x, y, state, month, timeSec) {
      const pr = CF.POND_RECT;
      if (state.restorations.restore_pond) {
        ctx.fillStyle = '#2d7b96';
        ctx.fillRect(x, y, TILE, TILE);
        const shift = Math.floor((timeSec * 6 + tx * 5) % 14);
        ctx.fillStyle = '#9ee0f2';
        ctx.fillRect(x + 4 + shift, y + 14, 8, 2);
        // Natural mossy stone rim around pond edges
        if (tx === pr.x1) { ctx.fillStyle = '#7d7a70'; ctx.fillRect(x, y, 5, TILE); }
        if (tx === pr.x2) { ctx.fillStyle = '#7d7a70'; ctx.fillRect(x + TILE - 5, y, 5, TILE); }
        if (ty === pr.y1) { ctx.fillStyle = '#918e83'; ctx.fillRect(x, y, TILE, 5); }
        if (ty === pr.y2) { ctx.fillStyle = '#69665e'; ctx.fillRect(x, y + TILE - 5, TILE, 5); }
        // Lotus pad & pink blossom
        if (tx === pr.x1 + 1 && ty === pr.y1 + 1) {
          ctx.fillStyle = '#367a3b'; ctx.fillRect(x + 6, y + 8, 16, 12);
          ctx.fillStyle = '#4fa154'; ctx.fillRect(x + 8, y + 10, 12, 8);
          ctx.fillStyle = '#f7adc7'; ctx.fillRect(x + 12, y + 11, 5, 5);
          ctx.fillStyle = '#fff0a6'; ctx.fillRect(x + 14, y + 13, 2, 2);
        }
      } else {
        // Dry muddy pit waiting to be dug & lined with stone!
        ctx.fillStyle = '#6e5a42'; ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = '#5c4a35'; ctx.fillRect(x + 3, y + 3, TILE - 6, TILE - 6);
        if (tx === pr.x1) { ctx.fillStyle = '#827768'; ctx.fillRect(x, y, 4, TILE); }
        if (ty === pr.y1) { ctx.fillStyle = '#827768'; ctx.fillRect(x, y, TILE, 4); }
        if ((tx + ty) % 2 === 0) {
          ctx.fillStyle = '#4e6638'; ctx.fillRect(x + 8, y + 14, 10, 4);
        }
      }
    },

    drawBridgeTile(ctx, tx, ty, x, y, state) {
      const broken = ty >= 25 && ty <= 26 && !state.restorations.repair_bridge;
      if (broken) {
        ctx.fillStyle = '#664326'; ctx.fillRect(x + 2, y + 2, 12, 7);
        ctx.fillStyle = '#54351c'; ctx.fillRect(x + 16, y + 20, 13, 8);
        return;
      }
      // Warm cedar plank bridge with side railings & reflection below!
      ctx.fillStyle = '#8f5d34'; ctx.fillRect(x + 2, y, TILE - 4, TILE);
      for (let py = 2; py < TILE; py += 6) {
        ctx.fillStyle = '#a87243'; ctx.fillRect(x + 3, y + py, TILE - 6, 4);
        ctx.fillStyle = '#5e3a1d'; ctx.fillRect(x + 2, y + py + 4, TILE - 4, 2);
      }
      if (tx === 23) {
        ctx.fillStyle = '#4f3018'; ctx.fillRect(x, y, 4, TILE);
        ctx.fillStyle = '#b57f4e'; ctx.fillRect(x + 1, y, 2, TILE);
      }
      if (tx === 24) {
        ctx.fillStyle = '#4f3018'; ctx.fillRect(x + TILE - 4, y, 4, TILE);
        ctx.fillStyle = '#b57f4e'; ctx.fillRect(x + TILE - 3, y, 2, TILE);
      }
    },

    drawPierTile(ctx, x, y) {
      ctx.fillStyle = '#7d502b'; ctx.fillRect(x + 2, y, TILE - 4, TILE);
      for (let py = 2; py < TILE; py += 7) {
        ctx.fillStyle = '#9e693b'; ctx.fillRect(x + 3, y + py, TILE - 6, 5);
        ctx.fillStyle = '#523217'; ctx.fillRect(x + 2, y + py + 5, TILE - 4, 2);
      }
      // Corner timber pilings
      ctx.fillStyle = '#4a2c15';
      ctx.fillRect(x + 1, y + TILE - 6, 5, 6);
      ctx.fillRect(x + TILE - 6, y + TILE - 6, 5, 6);
    },

    drawCloudShadows(ctx, viewW, viewH, timeSec, weather) {
      if (weather === 'rain' || weather === 'snow') return;
      ctx.save();
      ctx.fillStyle = 'rgba(28, 42, 34, 0.065)';
      for (let i = 0; i < 3; i++) {
        const cx = ((timeSec * (11 + i * 3) + i * 480) % (viewW + 520)) - 260;
        const cy = 90 + i * 210 + Math.sin(timeSec * 0.2 + i) * 30;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 190, 72, -0.18, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },

    // Real offscreen cutout lightmap for Studio-Ghibli warm lantern/shoji glow at dusk & night!
    drawLightingAndWeather(ctx, viewW, viewH, state, camX, camY, zoom, timeSec) {
      const m = state.timeMinutes;

      // 1. Slanted rain + splashes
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

      // 2. Dawn / Sunset / Night darkness with warm cutout glow pools!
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

        // Punch soft light pools out of darkness layer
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

        // Player subtle personal vision glow
        punch(state.player.x, state.player.y - 8, 95);
        // Kominka warm shoji windows & lit hearth
        if (state.restorations.light_hearth) {
          punch(21 * TILE, 10.5 * TILE, 165);
          punch(17.5 * TILE, 10.5 * TILE, 125);
        }
        // Dagashiya shop window glow
        punch(18 * TILE, 30 * TILE, 120);
        // Stone lanterns
        CF.World.lanterns.forEach((ln) => {
          punch(ln.x * TILE + 16, ln.y * TILE + 12, state.upgrades.lanterns ? 95 : 68);
        });
        // Festival stall in August
        if (CF.MONTHS[state.monthIndex].num === 8) {
          punch(38 * TILE, 31 * TILE, 150);
        }

        ctx.drawImage(this.lightCanvas, 0, 0, viewW, viewH);

        // Warm golden additive glow on top for cozy amber atmosphere!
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
