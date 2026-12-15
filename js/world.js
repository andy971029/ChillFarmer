window.ChillFarmer = window.ChillFarmer || {};

(function (CF) {
  const T = {
    GRASS: 0,
    PATH: 1,
    WATER: 2,
    BRIDGE: 3,
    FARM: 4,
    FLOOR_WOOD: 5,
    TATAMI: 6,
    WALL: 7,
    STONE_STEP: 8,
    CLIFF: 9,
    PIER: 10,
    SHRINE_FLOOR: 11,
    POND: 12,
    DOMA: 13,        // Earthen entryway floor inside Kominka
    PLAZA: 14,       // Village / Festival flagstone plaza
    WATERFALL: 15    // Sparkling river waterfall
  };
  CF.T = T;

  const MAP_W = 56;
  const MAP_H = 42;
  CF.MAP_W = MAP_W;
  CF.MAP_H = MAP_H;

  CF.HOUSE_RECT = { x1: 18, y1: 7, x2: 30, y2: 14 };
  CF.POND_RECT = { x1: 27, y1: 17, x2: 32, y2: 20 };
  CF.FARM_RECT = { x1: 15, y1: 17, x2: 22, y2: 21 };

  function createWorldData() {
    const tiles = [];
    for (let y = 0; y < MAP_H; y++) {
      tiles.push(new Array(MAP_W).fill(T.GRASS));
    }

    const fill = (x1, y1, x2, y2, type) => {
      for (let y = y1; y <= y2; y++) {
        for (let x = x1; x <= x2; x++) {
          if (y >= 0 && y < MAP_H && x >= 0 && x < MAP_W) tiles[y][x] = type;
        }
      }
    };

    // Northern mountainside stone embankment (石垣 / cliff)
    fill(0, 0, MAP_W - 1, 2, T.CLIFF);
    fill(0, 3, 2, 16, T.CLIFF);
    fill(16, 3, 55, 4, T.CLIFF);

    // 1. NW Hilltop Inari Shrine & Temple Bell Terrace
    fill(3, 3, 15, 9, T.GRASS);
    fill(5, 4, 14, 8, T.SHRINE_FLOOR);
    fill(8, 9, 10, 15, T.STONE_STEP); // Grand stone steps down to homestead

    // 2. Kominka Farmhouse (x: 18..30, y: 7..14)
    fill(18, 7, 30, 13, T.WALL);
    fill(19, 8, 21, 13, T.DOMA);        // Traditional earthen entryway (土間)
    fill(22, 8, 29, 12, T.TATAMI);      // Tatami & Irori living room (和室)
    fill(22, 13, 29, 13, T.FLOOR_WOOD); // Inner veranda sill
    fill(18, 14, 30, 14, T.FLOOR_WOOD); // Wide wooden Engawa veranda (緣廊)

    // 3. Homestead Dirt Paths
    fill(8, 15, 36, 16, T.PATH);        // Main east-west homestead lane
    fill(23, 16, 25, 24, T.PATH);       // North-south central yard path to bridge
    fill(13, 22, 34, 23, T.PATH);       // Riverside promenade
    fill(36, 14, 42, 15, T.PATH);       // Trail east into Bamboo Woods

    // 4. Farm Plot & Koi Pond
    fill(15, 17, 22, 21, T.FARM);
    fill(27, 17, 32, 20, T.POND);

    // 5. Sparkling Mountain River (y: 25..28) + West Waterfall
    fill(0, 25, MAP_W - 1, 28, T.WATER);
    fill(0, 24, 7, 24, T.WATER);
    fill(4, 24, 6, 25, T.WATERFALL);
    fill(45, 29, 55, 29, T.WATER);

    // Wooden Fishing Pier jutting into river
    fill(18, 24, 19, 26, T.PIER);

    // Village Bridge crossing the river (x: 26..27, y: 24..29)
    fill(26, 24, 27, 29, T.BRIDGE);

    // 6. South Showa Rural Village & Summer Festival Plaza
    fill(12, 32, 48, 33, T.PATH);       // Main village lane
    fill(25, 30, 28, 33, T.PATH);       // Bridge landing
    fill(18, 33, 23, 34, T.PLAZA);      // Dagashiya storefront terrace
    fill(31, 33, 36, 34, T.PLAZA);      // Village Head courtyard
    fill(39, 31, 49, 38, T.PLAZA);      // Summer Festival & Fireworks Plaza!

    // Rich variety of seasonal trees & bamboo groves
    const trees = [
      // Sakura trees (iconic blossoms!)
      { x: 13, y: 12, kind: 'sakura' },
      { x: 12, y: 22, kind: 'sakura' },
      { x: 33, y: 10, kind: 'sakura' },
      { x: 15, y: 31, kind: 'sakura' },
      { x: 37, y: 30, kind: 'sakura' },
      { x: 50, y: 32, kind: 'sakura' },
      // Japanese Maples
      { x: 4, y: 12, kind: 'maple' },
      { x: 6, y: 19, kind: 'maple' },
      { x: 11, y: 18, kind: 'maple' },
      { x: 36, y: 7, kind: 'maple' },
      { x: 48, y: 18, kind: 'maple' },
      { x: 11, y: 35, kind: 'maple' },
      { x: 51, y: 36, kind: 'maple' },
      // Persimmon / Oak Trees (beetles & cicadas love these in summer!)
      { x: 38, y: 11, kind: 'oak' },
      { x: 43, y: 16, kind: 'oak' },
      { x: 46, y: 12, kind: 'oak' },
      { x: 8, y: 31, kind: 'oak' },
      // Pine / Cedar Mountain Trees
      { x: 4, y: 4, kind: 'pine' },
      { x: 15, y: 5, kind: 'pine' },
      { x: 3, y: 20, kind: 'pine' },
      { x: 35, y: 21, kind: 'pine' },
      { x: 52, y: 8, kind: 'pine' },
      { x: 52, y: 16, kind: 'pine' },
      { x: 52, y: 22, kind: 'pine' },
      { x: 5, y: 36, kind: 'pine' },
      { x: 28, y: 38, kind: 'pine' },
      // Weeping Willow by the river
      { x: 22, y: 24, kind: 'willow' },
      { x: 32, y: 24, kind: 'willow' },
      // Lush NE Bamboo Grove
      { x: 40, y: 6, kind: 'bamboo' },
      { x: 42, y: 6, kind: 'bamboo' },
      { x: 44, y: 7, kind: 'bamboo' },
      { x: 47, y: 6, kind: 'bamboo' },
      { x: 49, y: 7, kind: 'bamboo' },
      { x: 41, y: 9, kind: 'bamboo' },
      { x: 43, y: 10, kind: 'bamboo' },
      { x: 48, y: 10, kind: 'bamboo' },
      { x: 41, y: 13, kind: 'bamboo' },
      { x: 45, y: 14, kind: 'bamboo' },
      { x: 49, y: 14, kind: 'bamboo' },
      { x: 40, y: 18, kind: 'bamboo' },
      { x: 44, y: 19, kind: 'bamboo' }
    ];

    const stations = {
      kamado: { x: 20, y: 9, name: '土間竈門灶台' },
      workbench: { x: 20, y: 12, name: '木工作業台' },
      irori: { x: 24, y: 10, name: '和室圍爐裏' },
      futon: { x: 28, y: 9, name: '和式床鋪' },
      engawaSeat: { x: 26, y: 14, name: '古民家緣廊' },
      shojiSpot: { x: 24, y: 13, name: '障子拉門' },
      well: { x: 25, y: 18, name: '庭院古井' },
      pond: { x: 29.5, y: 18.5, name: '庭院錦鯉池' },
      flagpole: { x: 32, y: 14, name: '庭院季節旗桿' },
      hydrangea: { x: 14, y: 19, name: '繡球花叢' },
      shrine: { x: 9, y: 4, name: '山丘稻荷神社' },
      bellTower: { x: 13, y: 5, name: '山丘梵鐘樓' },
      torii1: { x: 9, y: 13, name: '一之鳥居' },
      torii2: { x: 9, y: 9, name: '二之鳥居' },
      pier: { x: 18.5, y: 26, name: '清溪釣魚點' },
      bench: { x: 14, y: 23, name: '賞櫻賞月長椅' },
      bridgeRepair: { x: 26.5, y: 25, name: '村莊木橋' },
      dagashiya: { x: 20, y: 32, name: '駄菓子屋婆婆' },
      villageHead: { x: 33, y: 32, name: '村長' },
      festivalBench: { x: 44, y: 37, name: '夏祭展望長椅' }
    };

    const lanterns = [
      { x: 7, y: 8 },
      { x: 11, y: 8 },
      { x: 7, y: 14 },
      { x: 11, y: 14 },
      { x: 22, y: 15 },
      { x: 30, y: 15 },
      { x: 25, y: 24 },
      { x: 28, y: 24 },
      { x: 24, y: 31 },
      { x: 39, y: 31 },
      { x: 49, y: 31 }
    ];

    function isSolidTile(tx, ty, state) {
      if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return true;
      const t = tiles[ty][tx];
      if (t === T.WATER || t === T.WATERFALL || t === T.CLIFF || t === T.POND || t === T.WALL) return true;

      // Broken bridge blocks crossing river until repaired!
      if (t === T.BRIDGE && ty >= 26 && ty <= 27 && state && !state.restorations.repair_bridge) {
        return true;
      }

      // Shrine building & bell tower footprint
      if (ty === 4 && tx >= 8 && tx <= 10) return true;
      if (ty === 5 && tx >= 12 && tx <= 14) return true;

      // Dagashiya shop & Village Head house footprints (south village)
      if (ty >= 29 && ty <= 31 && tx >= 18 && tx <= 22) return true;
      if (ty >= 29 && ty <= 31 && tx >= 31 && tx <= 35) return true;

      // Fixed station collisions
      if (tx === stations.well.x && ty === stations.well.y) return true;
      if (tx === stations.kamado.x && ty === stations.kamado.y) return true;
      if (tx === stations.workbench.x && ty === stations.workbench.y) return true;
      if (tx === stations.irori.x && ty === stations.irori.y) return true;

      for (let i = 0; i < trees.length; i++) {
        if (trees[i].x === tx && trees[i].y === ty) return true;
      }
      return false;
    }

    return {
      tiles,
      trees,
      stations,
      lanterns,
      isSolidTile
    };
  }

  CF.World = createWorldData();
})(window.ChillFarmer);
