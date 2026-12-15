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
  CF.HOUSE_RECT = { x1: 16, y1: 7, x2: 26, y2: 14 }; // 11x8 tiles (352x256px)
  CF.FARM_RECT = { x1: 13, y1: 17, x2: 19, y2: 20 };  // 7x4 farmable bed
  CF.POND_RECT = { x1: 24, y1: 17, x2: 28, y2: 20 };  // 5x4 Koi pond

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

    // 5. Sparkling Mountain River (y: 24..27) + West Waterfall
    fill(0, 24, MAP_W - 1, 27, T.WATER);
    fill(0, 23, 6, 23, T.WATER);
    fill(3, 23, 5, 24, T.WATERFALL);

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
      // Evergreen Mountain Pines (procedural multi-tier matching dark brown outlines)
      { x: 3, y: 4, kind: 'pine' },
      { x: 15, y: 5, kind: 'pine' },
      { x: 3, y: 20, kind: 'pine' },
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

    // Exact aligned stations matching the painted objects in kominka_interior.png & hero buildings!
    const stations = {
      kamado: { x: 18.1, y: 10.4, name: '土間竈門灶台' },
      waterJar: { x: 19.2, y: 10.4, name: '土間水甕' },
      workbench: { x: 20.1, y: 10.4, name: '木工作業台' },
      stoneMill: { x: 17.2, y: 12.1, name: '脫穀石臼' },
      irori: { x: 23.0, y: 11.4, name: '和室圍爐裏' },
      futon: { x: 24.9, y: 10.8, name: '和式床鋪' },
      engawaSeat: { x: 23.2, y: 13.7, name: '古民家緣廊' },
      dryingRack: { x: 19.6, y: 13.6, name: '緣廊吊柿架' },
      houseRepair: { x: 21.3, y: 13.8, name: '古民家障子與屋頂' },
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
      if (t === T.WATER || t === T.WATERFALL || t === T.CLIFF || t === T.POND) return true;

      // Broken bridge blocks crossing until repaired
      if (t === T.BRIDGE && ty >= 25 && ty <= 26 && state && !state.restorations.repair_bridge) return true;

      // Kominka perimeter walls (back wall y=7..9, left wall x=16, right wall x=26) — open bottom engawa!
      if (tx >= 16 && tx <= 26 && ty >= 7 && ty <= 9) return true;
      if ((tx === 16 || tx === 26) && ty >= 7 && ty <= 13) return true;

      // Shrine & Bell Tower solid bases
      if (ty >= 3 && ty <= 5 && tx >= 5 && tx <= 8) return true;
      if (ty >= 4 && ty <= 5 && tx >= 11 && tx <= 13) return true;

      // Dagashiya & Village Head house footprints
      if (ty >= 28 && ty <= 30 && tx >= 14 && tx <= 20) return true;
      if (ty >= 28 && ty <= 30 && tx >= 28 && tx <= 32) return true;

      // Well & Irori pit solid centers
      if (tx === 21 && ty === 18) return true;
      if (tx === 23 && ty === 11) return true;

      // Tree trunks
      for (let i = 0; i < trees.length; i++) {
        if (trees[i].x === tx && trees[i].y === ty) return true;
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

    return { tiles, trees, stations, signposts, lanterns, isSolidTile, getNpcPositions };
  }

  CF.World = createWorldData();
})(window.ChillFarmer);
