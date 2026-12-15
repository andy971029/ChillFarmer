window.ChillFarmer = window.ChillFarmer || {};

(function (CF) {
  const T = {
    GRASS: 0,
    PATH: 1,
    WATER: 2,
    BRIDGE: 3,
    FARM: 4,
    STONE_STEP: 5,
    CLIFF: 6,
    PIER: 7,
    SHRINE_FLOOR: 8,
    POND: 9,
    PLAZA: 10,
    WATERFALL: 11,
    HOUSE_FLOOR: 12
  };
  CF.T = T;

  const MAP_W = 48;
  const MAP_H = 38;
  CF.MAP_W = MAP_W;
  CF.MAP_H = MAP_H;

  // Exact tile rects matching our high-res generated sprites (TILE = 32px)
  CF.HOUSE_RECT = { x1: 16, y1: 7, x2: 26, y2: 14 }; // Outdoor Kominka solid footprint
  CF.FARM_RECT = { x1: 13, y1: 17, x2: 19, y2: 20 };  // 7x4 farmable bed
  CF.POND_RECT = { x1: 24, y1: 17, x2: 28, y2: 20 };  // 5x4 Koi pond tile region
  // Exact visible stone-rim ellipse of pond_restored.png / pond_dry.png (drawn at 758,538 180x140, bbox 8..172, 13..131)
  CF.POND_ELLIPSE = { cx: 848, cy: 610, rx: 77, ry: 53 };

  // Dedicated Indoor Kominka Room Map (18x11 tiles = 576x342px spacious full-scene interior!)
  CF.HOUSE_MAP = { w: 18, h: 11, pxW: 576, pxH: 342 };
  CF.HOUSE_STATIONS = {
    exitDoor:   { x: 13.2, y: 9.0,  name: '玄關出門' },
    homeDesk:   { x: 9.1,  y: 4.95, name: '家居整修帳' },
    futon:      { x: 3.8,  y: 5.0,  name: '和式床鋪' },
    teaTable:   { x: 3.75, y: 6.5,  name: '和室茶桌' },
    irori:      { x: 6.72, y: 6.25, name: '和室圍爐裏' },
    kamado:     { x: 12.1, y: 4.95, name: '土間竈門灶台' },
    waterJar:   { x: 14.85, y: 4.95, name: '土間水甕' },
    workbench:  { x: 15.1, y: 6.0,  name: '木工作業台' },
    stoneMill:  { x: 11.4, y: 7.55, name: '脫穀石臼' },
    pantry:     { x: 15.1, y: 7.55, name: '原木農產茶櫃' }
  };

  function createWorldData() {
    const tiles = [];
    for (let y = 0; y < MAP_H; y++) tiles.push(new Array(MAP_W).fill(T.GRASS));

    const fill = (x1, y1, x2, y2, type) => {
      for (let y = y1; y <= y2; y++) {
        for (let x = x1; x <= x2; x++) {
          if (y >= 0 && y < MAP_H && x >= 0 && x < MAP_W) tiles[y][x] = type;
        }
      }
    };

    // Northern mountain stone embankments (石垣)
    fill(0, 0, MAP_W - 1, 1, T.CLIFF);
    fill(0, 2, 1, 15, T.CLIFF);
    fill(15, 2, MAP_W - 1, 3, T.CLIFF);

    // 1. NW Hilltop Inari Shrine & Temple Bell Courtyard (with continuous Ishigaki stone terrace lip!)
    fill(2, 2, 14, 8, T.GRASS);
    fill(4, 5, 13, 8, T.SHRINE_FLOOR);
    // Natural stone retaining wall along the hilltop southern drop-off flanking the stairway
    fill(2, 9, 6, 9, T.CLIFF);
    fill(10, 9, 15, 9, T.CLIFF);
    // Stone stairway from shrine down to homestead dirt road (y: 9..14) + paved landing
    fill(7, 9, 9, 14, T.STONE_STEP);
    fill(6, 15, 10, 15, T.PATH);

    // 2. Kominka Farmhouse Footprint (interior is rendered by kominka_interior.png!)
    fill(16, 7, 26, 14, T.HOUSE_FLOOR);

    // 3. Homestead Dirt Paths
    fill(7, 15, 34, 15, T.PATH);
    fill(20, 15, 22, 23, T.PATH);
    fill(12, 22, 28, 22, T.PATH);
    fill(34, 14, 38, 15, T.PATH); // East bamboo woods trail

    // 4. Farm Plot & Koi Pond
    fill(13, 17, 19, 20, T.FARM);
    fill(24, 17, 28, 20, T.POND);

    // 5. Sparkling Mountain River (y: 24..27) + West Mountain Cliff Waterfall Inlet (x: 2..6, y: 22..23)
    fill(0, 24, MAP_W - 1, 27, T.WATER);
    fill(2, 22, 6, 23, T.WATERFALL);

    // Fishing Pier & Repairable Village Bridge
    fill(16, 23, 17, 25, T.PIER);
    fill(23, 23, 24, 28, T.BRIDGE);

    // 6. South Aoba Village & Summer Festival Plaza
    fill(10, 32, 43, 33, T.PATH);
    fill(22, 29, 25, 32, T.PATH);
    fill(15, 32, 20, 33, T.PLAZA); // Dagashiya stone terrace
    fill(28, 32, 33, 33, T.PLAZA); // Village Head courtyard
    fill(35, 30, 44, 36, T.PLAZA); // August Summer Festival & Fireworks Plaza

    // Trees positioned with generous visual spacing for 140px high-detail sprites
    const trees = [
      // Majestic Sakura Trees
      { x: 12, y: 12, kind: 'sakura' },
      { x: 11, y: 21, kind: 'sakura' },
      { x: 30, y: 10, kind: 'sakura' },
      { x: 12, y: 31, kind: 'sakura' },
      { x: 34, y: 29, kind: 'sakura' },
      { x: 45, y: 31, kind: 'sakura' },
      // Vibrant Japanese Maples
      { x: 3, y: 11, kind: 'maple' },
      { x: 6, y: 18, kind: 'maple' },
      { x: 34, y: 7, kind: 'maple' },
      { x: 42, y: 19, kind: 'maple' },
      { x: 8, y: 35, kind: 'maple' },
      { x: 45, y: 36, kind: 'maple' },
      // Evergreen Mountain Pines (framing waterfall gorge & mountain ridges!)
      { x: 3, y: 4, kind: 'pine' },
      { x: 15, y: 5, kind: 'pine' },
      { x: 3, y: 20, kind: 'pine' },
      { x: 6, y: 20, kind: 'pine' },
      { x: 31, y: 21, kind: 'pine' },
      { x: 45, y: 8, kind: 'pine' },
      { x: 45, y: 16, kind: 'pine' },
      { x: 4, y: 34, kind: 'pine' },
      // East Bamboo Grove (gorgeous tree_bamboo.png clusters!)
      { x: 37, y: 8, kind: 'bamboo' },
      { x: 40, y: 7, kind: 'bamboo' },
      { x: 43, y: 9, kind: 'bamboo' },
      { x: 38, y: 12, kind: 'bamboo' },
      { x: 41, y: 13, kind: 'bamboo' },
      { x: 37, y: 17, kind: 'bamboo' },
      { x: 40, y: 18, kind: 'bamboo' }
    ];

    // Outdoor stations (Indoor stations live in dedicated CF.HOUSE_STATIONS!)
    const stations = {
      houseDoor: { x: 22.4, y: 14.85, name: '古民家玄關大門' },
      dryingRack: { x: 18.0, y: 14.8, name: '庭院吊柿架' },
      houseRepair: { x: 24.4, y: 14.85, name: '古民家屋頂與障子' },
      well: { x: 21.5, y: 18.0, name: '庭院古井' },
      pond: { x: 26.0, y: 18.5, name: '庭院錦鯉池' },
      flagpole: { x: 29.5, y: 14.5, name: '庭院旗桿' },
      bonfire: { x: 28.8, y: 16.4, name: '秋日落葉焚火堆' },
      hydrangea: { x: 11.5, y: 18.5, name: '梅雨繡球花叢' },
      shrine: { x: 6.8, y: 6.4, name: '山丘稻荷神社' },
      bellTower: { x: 12.2, y: 6.5, name: '山丘除夕梵鐘' },
      torii1: { x: 8.0, y: 12.6, name: '一之鳥居' },
      torii2: { x: 8.0, y: 9.0, name: '二之鳥居' },
      pier: { x: 16.5, y: 25.0, name: '清溪木棧道' },
      bench: { x: 13.0, y: 21.8, name: '河畔賞櫻長椅' },
      bridgeRepair: { x: 23.5, y: 24.4, name: '青葉村木橋' },
      dagashiya: { x: 17.5, y: 32.5, name: '駄菓子屋婆婆' },
      peddler: { x: 26.2, y: 31.6, name: '行商大叔' },
      villageHead: { x: 30.5, y: 32.5, name: '青葉村村長' },
      miko: { x: 9.2, y: 6.9, name: '稻荷神社巫女・楓' },
      festivalStall: { x: 39.5, y: 32.8, name: '夏祭撈金魚屋台' },
      festivalBench: { x: 39.5, y: 35.0, name: '夏祭煙火展望台' }
    };

    const signposts = [
      { id: 'sg_shrine', x: 10.6, y: 14.4, title: '山道指引牌', text: '↑ 稻荷神社・山丘除夕梵鐘（沿石階登頂）\n→ 古民家庭院與和室緣廊' },
      { id: 'sg_bamboo', x: 32.5, y: 14.4, title: '東山林道指引牌', text: '→ 東山竹林與神木林（春季採春筍、秋季採香菇與柿子）\n← 古民家與庭院古井' },
      { id: 'sg_river', x: 19.3, y: 21.3, title: '清溪河畔指引牌', text: '← 清溪釣魚木棧道（四季溪魚與錦鯉）\n↓ 青葉村木橋（修橋後通往駄菓子屋與村長家）' },
      { id: 'sg_village', x: 25.4, y: 29.4, title: '青葉村廣場指引牌', text: '← 駄菓子屋婆婆（種子、食材、捕蟲網與風鈴）\n→ 村長家、行商大叔與八月夏祭煙火廣場' }
    ];

    const lanterns = [
      { x: 6, y: 8.2 },
      { x: 10, y: 8.2 },
      { x: 6.2, y: 14.2 },
      { x: 9.8, y: 14.2 },
      { x: 19.2, y: 15.6 },
      { x: 24.5, y: 15.6 },
      { x: 22.0, y: 23.0 },
      { x: 25.2, y: 23.0 },
      { x: 21.5, y: 31.2 },
      { x: 35.5, y: 30.5 },
      { x: 43.5, y: 30.5 }
    ];

    function isSolidTile(tx, ty, state) {
      if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return true;
      const t = tiles[ty][tx];
      // Note: T.POND uses exact curved stone-rim ellipse collision inside collidesWorldRect() instead of a blocky rectangle!
      if (t === T.WATER || t === T.WATERFALL || t === T.CLIFF) return true;

      // Broken bridge blocks crossing until repaired
      if (t === T.BRIDGE && ty >= 25 && ty <= 26 && state && !state.restorations.repair_bridge) return true;

      // Kominka outdoor building is completely solid (enter via front doorway -> dedicated indoor scene!)
      if (tx >= 16 && tx <= 26 && ty >= 7 && ty <= 14) return true;

      // Shrine & Bell Tower solid bases
      if (ty >= 3 && ty <= 5 && tx >= 5 && tx <= 8) return true;
      if (ty >= 4 && ty <= 5 && tx >= 11 && tx <= 13) return true;

      // Dagashiya & Village Head house footprints (matching full painted wall width!)
      if (ty >= 28 && ty <= 31 && tx >= 14 && tx <= 20) return true;
      if (ty >= 28 && ty <= 31 && tx >= 27 && tx <= 33) return true;

      // Well basin (y=17 matches painted stone curb!)
      if (tx === 21 && ty === 17) return true;

      return false;
    }

    // Dedicated Indoor Kominka Room Collision (18x11 tiles = 576x342px)
    function collidesHouseRect(x1, y1, x2, y2, state) {
      const T = CF.TILE;
      const hit = (bx1, by1, bx2, by2) => x1 < bx2 && x2 > bx1 && y1 < by2 && y2 > by1;

      // Outer walls (left wall x=2.1, right wall x=16.05, north furniture wall y=4.6)
      if (x1 < 2.15 * T || x2 > 16.05 * T || y1 < 4.55 * T) return true;
      // South wall (open ONLY at bottom-right genkan exit steps x: 11.85..14.55!)
      if (y2 > 8.35 * T) {
        const inGenkan = x1 >= 11.85 * T && x2 <= 14.55 * T && y2 <= 9.52 * T;
        if (!inGenkan) return true;
      }

      // Solid indoor furniture footprints matching house_room_lv*.png pixel-for-pixel (leaving full tile-wide walkways!)
      if (hit(2.55 * T, 4.15 * T, 4.82 * T, 5.18 * T)) return true;   // Upper-left Futon
      if (hit(2.85 * T, 6.08 * T, 4.68 * T, 6.92 * T)) return true;   // Low Tea Table
      if (hit(5.38 * T, 5.75 * T, 8.12 * T, 7.08 * T)) return true;   // Sunken Irori Hearth Pit
      if (hit(8.72 * T, 4.45 * T, 9.58 * T, 5.15 * T)) return true;   // Home Renovation Blueprint Desk
      if (hit(11.22 * T, 3.8 * T, 14.15 * T, 5.22 * T)) return true;  // Kamado Stove + Firewood
      if (hit(14.55 * T, 3.9 * T, 15.52 * T, 5.12 * T)) return true;  // Clay Water Jar
      if (hit(14.88 * T, 5.35 * T, 15.98 * T, 6.68 * T)) return true; // Carpentry Workbench
      if (hit(10.95 * T, 7.22 * T, 11.82 * T, 7.82 * T)) return true; // Granite Stone Mill
      if (state && state.homeUpgrades && state.homeUpgrades.pantry) {
        if (hit(14.92 * T, 7.18 * T, 15.95 * T, 7.88 * T)) return true; // Upgraded Pantry Cabinet
      }
      return false;
    }

    // Pixel-accurate solid footprint check matching actual visible bases of buildings, waterfall, pond ellipse, trees, lanterns, benches, well & props!
    function collidesWorldRect(x1, y1, x2, y2, state) {
      if (state && state.scene === 'house') {
        return collidesHouseRect(x1, y1, x2, y2, state);
      }
      const T = CF.TILE;
      // 1. Check tile grid barriers at all 4 corners
      const pts = [[x1, y1], [x2, y1], [x1, y2], [x2, y2]];
      for (let i = 0; i < pts.length; i++) {
        if (isSolidTile(Math.floor(pts[i][0] / T), Math.floor(pts[i][1] / T), state)) return true;
      }

      const hit = (bx1, by1, bx2, by2) => x1 < bx2 && x2 > bx1 && y1 < by2 && y2 > by1;

      // 1a. Kominka outdoor building + front engawa stilts (ZERO walking underneath the porch!)
      if (hit(15.85 * T, 7.0 * T, 27.15 * T, 14.52 * T)) return true;

      // 1b. West Mountain Waterfall full mossy cliff & boulder footprint (ZERO walking onto waterfall rocks!)
      if (hit(2.0 * T, 21.15 * T, 7.05 * T, 25.1 * T)) return true;

      // 1c. Koi Pond exact curved stone-rim ellipse (zero invisible grass corners, zero rock clipping!)
      const pe = CF.POND_ELLIPSE;
      const nearX = Math.max(x1, Math.min(pe.cx, x2));
      const nearY = Math.max(y1, Math.min(pe.cy, y2));
      const edx = (nearX - pe.cx) / pe.rx;
      const edy = (nearY - pe.cy) / pe.ry;
      if (edx * edx + edy * edy < 1) return true;

      // 2. Building lower wall skirts matching exact visual bases & depth-sort y (leaving porch steps & NPCs fully reachable!)
      if (hit(14.3 * T, 28.0 * T, 20.7 * T, 31.95 * T)) return true; // Dagashiya walls
      if (hit(27.4 * T, 28.0 * T, 33.6 * T, 31.95 * T)) return true; // Village Head house walls
      if (hit(4.3 * T, 3.2 * T, 9.3 * T, 6.15 * T)) return true;     // Inari Shrine base
      if (hit(10.4 * T, 4.0 * T, 14.0 * T, 6.35 * T)) return true;   // Bell Tower base

      // 3. Stone Well exact stone curb base (cx = 21.5, bottomY = 18.0, exact depth-sort match!)
      if (hit(20.6 * T, 17.0 * T, 22.4 * T, 17.95 * T)) return true;

      // 4. Tree & Bamboo trunks ONLY (never blocking the leafy canopy above!)
      for (let i = 0; i < trees.length; i++) {
        const tr = trees[i];
        const cx = tr.x * T + 16;
        const by = (tr.y + 0.85) * T;
        if (hit(cx - 9, by - 12, cx + 9, by + 2)) return true;
      }

      // 5. Stone Lantern pedestals (narrow base so players never get wedged behind them!)
      for (let i = 0; i < lanterns.length; i++) {
        const ln = lanterns[i];
        const cx = (ln.x + 0.5) * T;
        const by = (ln.y + 0.82) * T;
        if (hit(cx - 8, by - 10, cx + 8, by + 2)) return true;
      }

      // 6. Wooden Signpost posts
      for (let i = 0; i < signposts.length; i++) {
        const sg = signposts[i];
        const cx = (sg.x + 0.5) * T;
        const by = (sg.y + 0.8) * T;
        if (hit(cx - 6, by - 8, cx + 6, by + 2)) return true;
      }

      // 7. Hydrangea bush, benches, flagpole socket, doghouse, bonfire, festival stall, unchopped logs/rocks
      const hydX = (stations.hydrangea.x + 0.5) * T, hydY = (stations.hydrangea.y + 0.85) * T;
      if (hit(hydX - 16, hydY - 14, hydX + 16, hydY + 2)) return true;

      const b1x = (stations.bench.x + 0.5) * T, b1y = (stations.bench.y + 0.65) * T;
      if (hit(b1x - 18, b1y - 10, b1x + 18, b1y + 3)) return true;
      const b2x = (stations.festivalBench.x + 0.5) * T, b2y = (stations.festivalBench.y + 0.65) * T;
      if (hit(b2x - 18, b2y - 10, b2x + 18, b2y + 3)) return true;

      const fpx = (stations.flagpole.x + 0.5) * T, fpy = (stations.flagpole.y + 0.7) * T;
      if (hit(fpx - 7, fpy - 8, fpx + 7, fpy + 2)) return true;

      if (state) {
        if (state.crafted && state.crafted.doghouse) {
          if (hit(13.55 * T, 14.9 * T, 14.85 * T, 15.6 * T)) return true;
        }
        const month = CF.MONTHS[state.monthIndex];
        if (month && month.num === 8) {
          // August Festival Yatai Stall solid counter footprint (39.5*T, 32.0*T)
          if (hit(37.7 * T, 30.6 * T, 41.3 * T, 31.95 * T)) return true;
        }
        if (month && month.num === 10 && stations.bonfire) {
          const bfx = stations.bonfire.x * T, bfy = stations.bonfire.y * T;
          if (hit(bfx - 14, bfy - 8, bfx + 14, bfy + 8)) return true;
        }
        if (Array.isArray(state.logs)) {
          for (let i = 0; i < state.logs.length; i++) {
            const l = state.logs[i];
            if (l.chopped) continue;
            const lx = (l.x + 0.5) * T, ly = (l.y + 0.8) * T;
            if (hit(lx - 11, ly - 10, lx + 11, ly + 2)) return true;
          }
        }
      }

      return false;
    }

    // Dynamic seasonal & festival NPC schedule (August Summer Festival Plaza, January Hatsumode Shrine!)
    function getNpcPositions(state) {
      const T = CF.TILE;
      const month = CF.MONTHS[state ? state.monthIndex : 3] || CF.MONTHS[3];
      if (month.num === 8) {
        return {
          oldLady: { x: 36.6 * T, y: 32.2 * T },
          villageHead: { x: 36.8 * T, y: 34.6 * T },
          peddler: { x: 42.5 * T, y: 32.4 * T },
          miko: { x: 42.4 * T, y: 34.8 * T }
        };
      }
      if (month.num === 1) {
        return {
          villageHead: { x: 4.5 * T, y: 7.7 * T },
          oldLady: { x: stations.dagashiya.x * T, y: stations.dagashiya.y * T },
          peddler: { x: 10.9 * T, y: 8.1 * T },
          miko: { x: stations.miko.x * T, y: stations.miko.y * T }
        };
      }
      const vhPos = state && state.storyStep < 2
        ? { x: 20.5 * T, y: 15.6 * T }
        : { x: stations.villageHead.x * T, y: stations.villageHead.y * T };
      return {
        villageHead: vhPos,
        oldLady: { x: stations.dagashiya.x * T, y: stations.dagashiya.y * T },
        peddler: { x: stations.peddler.x * T, y: stations.peddler.y * T },
        miko: { x: stations.miko.x * T, y: stations.miko.y * T }
      };
    }

    return { tiles, trees, stations, signposts, lanterns, isSolidTile, collidesWorldRect, collidesHouseRect, getNpcPositions };
  }

  CF.World = createWorldData();
})(window.ChillFarmer);
