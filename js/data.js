window.ChillFarmer = window.ChillFarmer || {};

(function (CF) {
  CF.TILE = 16;

  // Authentic 12-Month Japanese Rural Calendar (1 day = 1 month for rich, unhurried seasonal flow)
  // Player starts in April (index 3, 卯月 Spring Sakura) just like a fresh start in JRLA!
  CF.MONTHS = [
    {
      num: 1, jp: '睦月', season: 'winter', seasonName: '冬', icon: '🎍',
      title: '正月・初詣', weatherPool: ['snow', 'clear', 'snow'],
      grass: ['#d7e3e8', '#c8d7df', '#eef5f8'], dirt: ['#9e8772', '#8a7460'],
      water: ['#4b7f9c', '#3c6c87', '#dff1fa'],
      sakura: ['#e6f0f5', '#bfd0db'], maple: ['#dce8ef', '#b4c5d1'], pine: ['#2c5942', '#d7e8f0'],
      particle: 'snow', eventId: 'm01_hatsumode', eventName: '1月・初詣參拜與抽籤',
      eventDesc: '一月前往山丘稻荷神社搖鈴參拜並抽取新春御神籤。'
    },
    {
      num: 2, jp: '如月', season: 'winter', seasonName: '冬', icon: '👹',
      title: '節分・冬雪圍爐', weatherPool: ['snow', 'clear', 'cloudy'],
      grass: ['#cfdce0', '#c0cfd6', '#e4eef2'], dirt: ['#9a826c', '#856f5b'],
      water: ['#4a7d99', '#3b6a85', '#d7ecf5'],
      sakura: ['#dce6eb', '#b5c6d1'], maple: ['#d3e0e8', '#aabcc9'], pine: ['#2a573f', '#cfe2eb'],
      particle: 'snow', eventId: 'm02_irori', eventName: '2月・圍爐烹煮熱湯',
      eventDesc: '二月寒冬在古民家圍爐裏烹煮熱呼呼的味噌湯或烤魚暖身。'
    },
    {
      num: 3, jp: '彌生', season: 'spring', seasonName: '春', icon: '🎎',
      title: '雛祭・早春萌芽', weatherPool: ['clear', 'clear', 'rain'],
      grass: ['#78ab58', '#6c9f4e', '#89ba68'], dirt: ['#ba9264', '#a37b4f'],
      water: ['#4a98b8', '#3a82a1', '#bee8f7'],
      sakura: ['#ebb2c4', '#cf8aa1'], maple: ['#7ab356', '#5e943f'], pine: ['#2f693e', '#418250'],
      particle: 'sakura', eventId: 'm03_bamboo', eventName: '3月・早春採春筍',
      eventDesc: '三月春暖融雪，走進北山竹林採集剛冒出頭的鮮嫩春筍。'
    },
    {
      num: 4, jp: '卯月', season: 'spring', seasonName: '春', icon: '🌸',
      title: '櫻吹雪・花見', weatherPool: ['clear', 'clear', 'rain'],
      grass: ['#6ea650', '#629946', '#7eb55e'], dirt: ['#bc9466', '#a37c50'],
      water: ['#4898ba', '#3882a3', '#c2ecfa'],
      sakura: ['#f7a8c0', '#de7c9b'], maple: ['#72b053', '#568f3c'], pine: ['#2e663d', '#40804f'],
      particle: 'sakura', eventId: 'm04_hanami', eventName: '4月・櫻花樹下花見',
      eventDesc: '四月櫻花滿開時，坐在緣廊或賞櫻長椅欣賞櫻吹雪。'
    },
    {
      num: 5, jp: '皐月', season: 'spring', seasonName: '春', icon: '🎏',
      title: '端午・鯉魚旗飄揚', weatherPool: ['clear', 'clear', 'cloudy'],
      grass: ['#5fa049', '#549240', '#70b058'], dirt: ['#b88f60', '#9f774c'],
      water: ['#4293b8', '#337d9e', '#bce8f7'],
      sakura: ['#67a652', '#4c853b'], maple: ['#61a34b', '#488236'], pine: ['#2b6339', '#3d7d4b'],
      particle: 'petal_green', eventId: 'm05_koinobori', eventName: '5月・庭院升起鯉魚旗',
      eventDesc: '在作業台製作「鯉魚旗」，五月期間即可在庭院旗桿迎風飄揚！'
    },
    {
      num: 6, jp: '水無月', season: 'summer', seasonName: '夏', icon: '☔',
      title: '梅雨・繡球花開', weatherPool: ['rain', 'rain', 'cloudy'],
      grass: ['#4d8c45', '#437e3c', '#5c9c53'], dirt: ['#9e7950', '#876540'],
      water: ['#3d85a6', '#2e6f8c', '#b3e0f2'],
      sakura: ['#4a8a43', '#366b30'], maple: ['#4c8f45', '#376e31'], pine: ['#265734', '#367045'],
      particle: 'rain_leaf', eventId: 'm06_hydrangea', eventName: '6月・梅雨賞繡球與聽雨',
      eventDesc: '六月梅雨季時，穿著簑笠在庭院拍下盛開的繡球花或雨中漫步。'
    },
    {
      num: 7, jp: '文月', season: 'summer', seasonName: '夏', icon: '🎋',
      title: '七夕・風鈴與螢火', weatherPool: ['clear', 'clear', 'rain'],
      grass: ['#4c9140', '#418236', '#5da150'], dirt: ['#b88d5c', '#9e7548'],
      water: ['#388db5', '#2a7599', '#baf0ff'],
      sakura: ['#45873c', '#31692a'], maple: ['#488c3f', '#346e2c'], pine: ['#245c33', '#357545'],
      particle: 'firefly', eventId: 'm07_tanabata', eventName: '7月・七夕竹許願與捕蟲',
      eventDesc: '七月在庭院裝飾七夕竹，或於夏日樹林捕捉鳴蟬與甲蟲。'
    },
    {
      num: 8, jp: '葉月', season: 'summer', seasonName: '夏', icon: '🎆',
      title: '夏祭・夜空煙火大會', weatherPool: ['clear', 'clear', 'clear'],
      grass: ['#4d8e3e', '#428035', '#5d9e4d'], dirt: ['#ba8e5a', '#a17645'],
      water: ['#3689b3', '#287296', '#b8eeff'],
      sakura: ['#43853a', '#306629'], maple: ['#468a3d', '#336b2b'], pine: ['#235931', '#347344'],
      particle: 'firefly', eventId: 'm08_festival', eventName: '8月・夏祭屋台與夜空煙火',
      eventDesc: '八月傍晚前往南岸夏祭廣場賞燈，欣賞夜空綻放的夏日煙火！'
    },
    {
      num: 9, jp: '長月', season: 'autumn', seasonName: '秋', icon: '🌕',
      title: '十五夜・秋夜月見', weatherPool: ['clear', 'cloudy', 'clear'],
      grass: ['#8c9445', '#7d853c', '#9ca352'], dirt: ['#b08456', '#966d43'],
      water: ['#427f9e', '#326985', '#c4e0ed'],
      sakura: ['#b88f3b', '#946e27'], maple: ['#c96730', '#9e481b'], pine: ['#2b5c3a', '#3c754d'],
      particle: 'maple', eventId: 'm09_tsukimi', eventName: '9月・十五夜賞月吃糰子',
      eventDesc: '九月製作月見糰子，並在緣廊或展望台欣賞滿月秋夜。'
    },
    {
      num: 10, jp: '神無月', season: 'autumn', seasonName: '秋', icon: '🍠',
      title: '金秋豐收・烤地瓜', weatherPool: ['clear', 'clear', 'rain'],
      grass: ['#a38e43', '#917d38', '#b39d50'], dirt: ['#a87c4f', '#8f663d'],
      water: ['#447c99', '#346680', '#c4dce8'],
      sakura: ['#cf7230', '#a34f1a'], maple: ['#d94829', '#a62a14'], pine: ['#2b5938', '#3b704a'],
      particle: 'maple', eventId: 'm10_harvest', eventName: '10月・秋收稻米與炭烤地瓜',
      eventDesc: '十月收成農作，或在圍爐裏烤出香噴噴的炭火烤地瓜。'
    },
    {
      num: 11, jp: '霜月', season: 'autumn', seasonName: '秋', icon: '🍁',
      title: '紅葉狩・深秋楓紅', weatherPool: ['clear', 'cloudy', 'rain'],
      grass: ['#9c8244', '#8a7239', '#ab9052'], dirt: ['#9e754d', '#87613c'],
      water: ['#447691', '#34617a', '#bfd7e3'],
      sakura: ['#bd5a2b', '#8f3c18'], maple: ['#e03c22', '#a82210'], pine: ['#295436', '#386b47'],
      particle: 'maple', eventId: 'm11_momiji', eventName: '11月・紅葉狩攝影留念',
      eventDesc: '十一月楓葉染紅山頭，用底片相機拍下秋日野鳥或紅葉風景。'
    },
    {
      num: 12, jp: '師走', season: 'winter', seasonName: '冬', icon: '🔔',
      title: '大晦日・除夕鐘聲', weatherPool: ['snow', 'cloudy', 'snow'],
      grass: ['#ccd8de', '#bccad1', '#e0ebf0'], dirt: ['#96806c', '#826d5a'],
      water: ['#497894', '#39647d', '#d8ebf5'],
      sakura: ['#dde7ed', '#b7c8d4'], maple: ['#d4e0e8', '#adbfcc'], pine: ['#28523b', '#d4e6f0'],
      particle: 'snow', eventId: 'm12_joya', eventName: '12月・敲響除夕梵鐘',
      eventDesc: '十二月走上西北山丘鐘樓，敲響除夕梵鐘祈願來年平安順遂。'
    }
  ];

  CF.ITEMS = {
    // Seeds
    seed_daikon: { id: 'seed_daikon', name: '白蘿蔔種子', icon: '🌱', category: 'seed', cropId: 'daikon', buy: 15, sell: 5, seasons: ['spring', 'autumn', 'winter'], desc: '日式燉菜經典食材，澆水隔月即成熟。' },
    seed_rice: { id: 'seed_rice', name: '越光稻苗', icon: '🌾', category: 'seed', cropId: 'rice', buy: 22, sell: 8, seasons: ['spring', 'summer', 'autumn'], desc: '日本田園主食稻米，2 個月金黃飽滿。' },
    seed_strawberry: { id: 'seed_strawberry', name: '草莓苗', icon: '🍓', category: 'seed', cropId: 'strawberry', buy: 26, sell: 10, seasons: ['spring'], desc: '春日限定的香甜草莓。' },
    seed_cucumber: { id: 'seed_cucumber', name: '小黃瓜種子', icon: '🥒', category: 'seed', cropId: 'cucumber', buy: 20, sell: 7, seasons: ['summer'], desc: '盛夏脆爽的小黃瓜，最適合配冷泉。' },
    seed_watermelon: { id: 'seed_watermelon', name: '大西瓜種子', icon: '🍉', category: 'seed', cropId: 'watermelon', buy: 34, sell: 12, seasons: ['summer'], desc: '盛夏必備消暑西瓜，2 個月熟透。' },
    seed_sweetpotato: { id: 'seed_sweetpotato', name: '紅薯種塊', icon: '🍠', category: 'seed', cropId: 'sweetpotato', buy: 24, sell: 9, seasons: ['autumn'], desc: '秋日烤地瓜最佳原料。' },
    seed_hakusai: { id: 'seed_hakusai', name: '大白菜種子', icon: '🥬', category: 'seed', cropId: 'hakusai', buy: 22, sell: 8, seasons: ['autumn', 'winter'], desc: '冬日火鍋不可或缺的甜脆白菜。' },

    // Harvested Crops
    daikon: { id: 'daikon', name: '白蘿蔔', icon: '🫜', category: 'crop', sell: 46, stamina: 12, desc: '清脆甘甜的田園白蘿蔔。' },
    rice: { id: 'rice', name: '新收稻米', icon: '🌾', category: 'crop', sell: 78, stamina: 10, desc: '飽滿散發米香的越光新米。' },
    strawberry: { id: 'strawberry', name: '完熟草莓', icon: '🍓', category: 'crop', sell: 72, stamina: 20, desc: '紅潤多汁的春日果實。' },
    cucumber: { id: 'cucumber', name: '清脆小黃瓜', icon: '🥒', category: 'crop', sell: 54, stamina: 16, desc: '浸在山泉水裡冰鎮後清涼解暑。' },
    watermelon: { id: 'watermelon', name: '冰鎮西瓜', icon: '🍉', category: 'crop', sell: 118, stamina: 34, desc: '盛夏在緣廊邊啃西瓜是最棒的享受！' },
    sweetpotato: { id: 'sweetpotato', name: '金黃地瓜', icon: '🍠', category: 'crop', sell: 68, stamina: 18, desc: '鬆軟香甜的秋收地瓜。' },
    hakusai: { id: 'hakusai', name: '霜降白菜', icon: '🥬', category: 'crop', sell: 64, stamina: 16, desc: '歷經寒霜後格外鮮甜的大白菜。' },

    // Materials & Forage
    wood: { id: 'wood', name: '杉木柴火', icon: '🪵', category: 'material', buy: 14, sell: 6, desc: '修繕古民家、修橋、木工與生火必備。' },
    stone: { id: 'stone', name: '溪谷石塊', icon: '🪨', category: 'material', buy: 16, sell: 7, desc: '整修錦鯉池與石垣牆的天然溪石。' },
    bamboo: { id: 'bamboo', name: '青竹', icon: '🎋', category: 'material', sell: 12, desc: '北山竹林砍下的青竹，可製作鹿威し與七夕竹。' },
    weeds: { id: 'weeds', name: '雜草乾草', icon: '🌿', category: 'material', sell: 4, desc: '清理庭院得到的乾草。' },
    bamboo_shoot: { id: 'bamboo_shoot', name: '鮮嫩春筍', icon: '🎍', category: 'forage', sell: 42, stamina: 15, desc: '三月竹林冒出的時令春筍。' },
    tea_leaf: { id: 'tea_leaf', name: '山野茶葉', icon: '🍃', category: 'forage', sell: 32, stamina: 8, desc: '可於灶台烘焙沖泡熱綠茶。' },
    mushroom: { id: 'mushroom', name: '秋山松茸', icon: '🍄', category: 'forage', sell: 65, stamina: 18, desc: '香氣濃郁的秋季珍品山菇。' },
    persimmon: { id: 'persimmon', name: '橙紅甜柿', icon: '🍊', category: 'forage', sell: 48, stamina: 20, desc: '秋日枝頭熟透的甘甜柿子。' },
    chestnut: { id: 'chestnut', name: '山栗子', icon: '🌰', category: 'forage', sell: 44, stamina: 16, desc: '掉落林間的飽滿秋栗。' },

    // Ingredients & Supplies
    miso: { id: 'miso', name: '熟成赤味噌', icon: '🏺', category: 'ingredient', buy: 18, sell: 8, desc: '駄菓子屋婆婆手工釀造的味噌。' },
    sugar: { id: 'sugar', name: '黑糖蜜', icon: '🍯', category: 'ingredient', buy: 16, sell: 6, desc: '做糰子與夏日刨冰的甘甜糖蜜。' },
    soba_flour: { id: 'soba_flour', name: '蕎麥粉', icon: '🥡', category: 'ingredient', buy: 24, sell: 9, desc: '手打跨年蕎麥麵的香氣原料。' },
    koi_food: { id: 'koi_food', name: '錦鯉飼料', icon: '🫧', category: 'ingredient', buy: 15, sell: 5, desc: '撒進池塘餵食錦鯉，讓錦鯉長得更大更鮮豔！' },
    washi_paper: { id: 'washi_paper', name: '手漉和紙', icon: '📜', category: 'material', buy: 22, sell: 8, desc: '修補古民家障子紙門與製作鯉魚旗的材料。' },

    // Fish
    ayu: { id: 'ayu', name: '清溪香魚', icon: '🐟', category: 'fish', sell: 58, stamina: 15, desc: '清澈溪流名產，鹽烤香氣迷人。' },
    iwana: { id: 'iwana', name: '山溪岩魚', icon: '🐠', category: 'fish', sell: 78, stamina: 18, desc: '隱身於上游清潭的珍貴岩魚。' },
    carp: { id: 'carp', name: '川鯉', icon: '🐡', category: 'fish', sell: 66, stamina: 16, desc: '身手矯健的溪河鯉魚。' },
    koi_red: { id: 'koi_red', name: '紅白錦鯉', icon: '🎏', category: 'fish', sell: 145, desc: '優雅的紅白錦鯉！可放流到修好的庭院池塘養育。' },
    koi_gold: { id: 'koi_gold', name: '黃金錦鯉', icon: '✨', category: 'fish', sell: 185, desc: '罕見閃耀金鱗的錦鯉，放入池塘極為華麗！' },

    // Bugs (Bug Net Catching!)
    bug_butterfly: { id: 'bug_butterfly', name: '紋白蝶', icon: '🦋', category: 'bug', sell: 36, desc: '春日穿梭在油菜花與庭院間的白色蝴蝶。' },
    bug_cicada: { id: 'bug_cicada', name: '盛夏油蟬', icon: '🪲', category: 'bug', sell: 48, desc: '夏日停在樹幹高聲鳴唱的夏之風物詩。' },
    bug_kabuto: { id: 'bug_kabuto', name: '獨角仙', icon: '🐞', category: 'bug', sell: 120, desc: '夏夜林間最受歡迎的甲蟲王者！' },
    bug_dragonfly: { id: 'bug_dragonfly', name: '赤蜻蜓', icon: '🦟', category: 'bug', sell: 55, desc: '秋日夕陽下低空盤旋的紅蜻蜓。' },

    // Wildlife Photos (Camera Album!)
    photo_kingfisher: { id: 'photo_kingfisher', name: '翠鳥寫真', icon: '🐦', category: 'photo', sell: 85, desc: '在清溪石頭上捕獲碧藍翠鳥的珍貴底片照片！' },
    photo_tanuki: { id: 'photo_tanuki', name: '山林狸貓寫真', icon: '🦝', category: 'photo', sell: 95, desc: '在北山竹林偶遇圓滾滾狸貓的可愛照片！' },
    photo_owl: { id: 'photo_owl', name: '夜梟寫真', icon: '🦉', category: 'photo', sell: 110, desc: '神社古樹上炯炯有神的貓頭鷹夜景寫真！' },
    photo_hydrangea: { id: 'photo_hydrangea', name: '梅雨繡球寫真', icon: '💐', category: 'photo', sell: 80, desc: '雨珠晶瑩垂掛在藍紫繡球花上的詩意瞬間。' },

    // Cooked Dishes (Kamado & Irori)
    onigiri: { id: 'onigiri', name: '手捏鹽飯糰', icon: '🍙', category: 'dish', sell: 105, stamina: 45, desc: '熱騰騰的新米飯糰，補充大量體力。' },
    miso_soup: { id: 'miso_soup', name: '大根味噌湯', icon: '🍲', category: 'dish', sell: 120, stamina: 55, desc: '白蘿蔔配赤味噌慢火燉煮，暖心暖胃。' },
    grilled_ayu: { id: 'grilled_ayu', name: '圍爐鹽烤香魚', icon: '🍢', category: 'dish', sell: 130, stamina: 52, desc: '插在圍爐炭邊烤到金黃酥香，小豆與三花貓都超愛！' },
    kakigori: { id: 'kakigori', name: '黑糖宇治刨冰', icon: '🍧', category: 'dish', sell: 115, stamina: 48, desc: '盛夏必吃的透心涼日式刨冰。' },
    yakiimo: { id: 'yakiimo', name: '炭火烤地瓜', icon: '🍠', category: 'dish', sell: 125, stamina: 54, desc: '埋在圍爐餘燼中慢烤的蜜香地瓜。' },
    dango: { id: 'dango', name: '月見三色糰子', icon: '🍡', category: 'dish', sell: 135, stamina: 50, desc: '花見與十五夜賞月必備的軟糯和菓子。' },
    toshikoshi_soba: { id: 'toshikoshi_soba', name: '跨年天婦羅蕎麥', icon: '🍜', category: 'dish', sell: 155, stamina: 65, desc: '除夕夜祈求長壽平安的手打熱蕎麥麵。' },
    green_tea: { id: 'green_tea', name: '炭焙熱綠茶', icon: '🍵', category: 'dish', sell: 70, stamina: 34, desc: '坐在緣廊細細啜飲，聽風鈴響起。' }
  };

  CF.CROPS = {
    daikon: { id: 'daikon', name: '白蘿蔔', itemId: 'daikon', days: 1, seasons: ['spring', 'autumn', 'winter'], color: '#f5f8f2', leaf: '#4b9c46' },
    rice: { id: 'rice', name: '越光稻米', itemId: 'rice', days: 2, seasons: ['spring', 'summer', 'autumn'], color: '#ebb946', leaf: '#75a840' },
    strawberry: { id: 'strawberry', name: '草莓', itemId: 'strawberry', days: 1, seasons: ['spring'], color: '#e33b4a', leaf: '#458f41' },
    cucumber: { id: 'cucumber', name: '小黃瓜', itemId: 'cucumber', days: 1, seasons: ['summer'], color: '#398c3e', leaf: '#52a34b' },
    watermelon: { id: 'watermelon', name: '大西瓜', itemId: 'watermelon', days: 2, seasons: ['summer'], color: '#2b6b33', leaf: '#479444' },
    sweetpotato: { id: 'sweetpotato', name: '金黃地瓜', itemId: 'sweetpotato', days: 1, seasons: ['autumn'], color: '#bf496b', leaf: '#5c9442' },
    hakusai: { id: 'hakusai', name: '大白菜', itemId: 'hakusai', days: 1, seasons: ['autumn', 'winter'], color: '#d7ebbd', leaf: '#5c9c4e' }
  };

  CF.COOK_RECIPES = [
    { id: 'onigiri', output: 'onigiri', name: '手捏鹽飯糰', ingredients: { rice: 1 }, desc: '用新收稻米捏出溫熱飯糰（+45體力）。' },
    { id: 'miso_soup', output: 'miso_soup', name: '大根味噌湯', ingredients: { daikon: 1, miso: 1 }, desc: '白蘿蔔配赤味噌慢煮（+55體力）。' },
    { id: 'grilled_ayu', output: 'grilled_ayu', name: '圍爐鹽烤香魚', ingredients: { ayu: 1 }, desc: '炭火鹽烤清溪香魚（+52體力）。' },
    { id: 'kakigori', output: 'kakigori', name: '黑糖宇治刨冰', ingredients: { sugar: 1, tea_leaf: 1 }, desc: '夏日沁涼的宇治抹茶黑糖冰（+48體力）。' },
    { id: 'yakiimo', output: 'yakiimo', name: '炭火烤地瓜', ingredients: { sweetpotato: 1 }, desc: '圍爐餘燼烤出的焦香蜜地瓜（+54體力）。' },
    { id: 'dango', output: 'dango', name: '月見三色糰子', ingredients: { rice: 1, sugar: 1 }, desc: '賞櫻與十五夜賞月必備和菓子（+50體力）。' },
    { id: 'toshikoshi_soba', output: 'toshikoshi_soba', name: '跨年天婦羅蕎麥', ingredients: { soba_flour: 1, mushroom: 1 }, desc: '香氣四溢的傳統跨年熱蕎麥（+65體力）。' },
    { id: 'green_tea', output: 'green_tea', name: '炭焙熱綠茶', ingredients: { tea_leaf: 1 }, desc: '引古井山泉沖泡熱綠茶（+34體力）。' }
  ];

  // DIY Workbench Crafting (authentic JRLA homestead crafting!)
  CF.CRAFT_RECIPES = [
    { id: 'craft_doghouse', flag: 'doghouse', name: '杉木犬小屋', icon: '🐶', req: { wood: 3 }, desc: '在庭院為柴犬「小豆」親手釘一座遮風避雨的木屋。' },
    { id: 'craft_shishi', flag: 'shishi_odoshi', name: '青竹鹿威し', icon: '🎋', req: { bamboo: 2, stone: 1 }, desc: '裝在錦鯉池邊的竹製添水，每隔片刻發出清脆「叩」聲！' },
    { id: 'craft_koinobori', flag: 'koinobori', name: '端午鯉魚旗', icon: '🎏', req: { bamboo: 2, washi_paper: 2 }, desc: '每年 5 月會在庭院高高飄揚的彩繪鯉魚旗。' },
    { id: 'craft_tanabata', flag: 'tanabata', name: '七夕許願竹', icon: '🎋', req: { bamboo: 2, washi_paper: 1 }, desc: '每年 7 月掛滿五色短冊的七夕許願竹飾。' },
    { id: 'craft_shimenawa', flag: 'shimenawa', name: '新春注連繩與門松', icon: '🎍', req: { bamboo: 2, weeds: 3 }, desc: '冬季與正月掛在古民家門前的招福裝飾。' },
    { id: 'craft_camera', flag: 'camera', name: '復古底片相機', icon: '📷', req: { wood: 2, stone: 1 }, desc: '可拍攝山野翠鳥、狸貓、貓頭鷹與繡球花收藏進寫真圖鑑！' }
  ];

  CF.SHOP_CATALOG = [
    { type: 'item', id: 'seed_daikon', price: 15 },
    { type: 'item', id: 'seed_rice', price: 22 },
    { type: 'item', id: 'seed_strawberry', price: 26 },
    { type: 'item', id: 'seed_cucumber', price: 20 },
    { type: 'item', id: 'seed_watermelon', price: 34 },
    { type: 'item', id: 'seed_sweetpotato', price: 24 },
    { type: 'item', id: 'seed_hakusai', price: 22 },
    { type: 'item', id: 'miso', price: 18 },
    { type: 'item', id: 'sugar', price: 16 },
    { type: 'item', id: 'soba_flour', price: 24 },
    { type: 'item', id: 'koi_food', price: 15 },
    { type: 'item', id: 'washi_paper', price: 22 },
    { type: 'item', id: 'wood', price: 14 },
    { type: 'item', id: 'stone', price: 16 },
    { type: 'upgrade', id: 'bug_net', name: '竹柄捕蟲網', icon: '🕸️', price: 55, desc: '可捕捉四季蝴蝶、夏日鳴蟬、獨角仙與秋日赤蜻蜓！' },
    { type: 'upgrade', id: 'windchime', name: '江戶玻璃風鈴', icon: '🎐', price: 85, desc: '掛在緣廊下，微風吹拂叮噹作響。' },
    { type: 'upgrade', id: 'kotatsu', name: '和式暖桌與橘子', icon: '🍊', price: 135, desc: '擺在榻榻米屋內的冬日療癒暖桌。' },
    { type: 'upgrade', id: 'lanterns', name: '庭院與參道石燈籠', icon: '🏮', price: 110, desc: '夜幕降臨時點亮溫暖的石燈籠火光。' }
  ];

  // Authentic JRLA Restoration & Village Milestones
  CF.RESTORATIONS = [
    { id: 'clean_yard', name: '整理庭院雜草', icon: '🌿', desc: '拔除庭院與農地至少 5 處雜草，讓土地重現生機。' },
    { id: 'clean_house', name: '大掃除古民家榻榻米', icon: '🧹', desc: '走進古民家清掃屋內的灰塵與蛛網。' },
    { id: 'repair_shoji', name: '修補破洞障子與屋頂', icon: '📜', desc: '使用 2 柴火＋1 手漉和紙，修好古民家障子拉門。' },
    { id: 'light_hearth', name: '點燃土間灶台與圍爐裏', icon: '🔥', desc: '準備 2 份杉木柴火生火，解鎖日式家常料理！' },
    { id: 'repair_well', name: '修繕古井轆轤', icon: '🪣', desc: '用 2 份杉木柴火修好庭院古井，隨時打水澆灌。' },
    { id: 'restore_pond', name: '開鑿整修庭院錦鯉池', icon: '🎏', desc: '用 3 柴火＋2 溪谷石塊修好乾涸池塘並引入山泉。' },
    { id: 'adopt_shiba', name: '收養紙箱裡的小柴犬', icon: '🐕', desc: '在庭院旁紙箱發現小柴犬「小豆」，餵牠食物成為家人！' },
    { id: 'repair_bridge', name: '修復通往村莊的木橋', icon: '🌉', desc: '用 3 份杉木柴火修好南側斷橋，前往駄菓子屋與村長家！' },
    { id: 'restore_shrine', name: '整理山丘稻荷神社', icon: '⛩️', desc: '攀上北側石階清理參道並搖鈴參拜。' },
    { id: 'befriend_cat', name: '收服村莊三花貓「小花」', icon: '🐈', desc: '在南岸村莊遇見三花貓，餵牠吃魚就會常來緣廊打盹！' }
  ];

  CF.OMIKUJI = [
    { rank: '大吉', color: '#c9382b', msg: '萬事順遂！今日農作與溪釣皆有好運相伴，獲得 35 文福錢！', coins: 35, stamina: 25 },
    { rank: '中吉', color: '#d47a24', msg: '微風和煦，與小動物或村人交談會有溫馨收穫（+20 文）！', coins: 20, stamina: 20 },
    { rank: '小吉', color: '#4f7d4a', msg: '細水長流的平靜一日，泡杯熱茶坐坐緣廊吧（+10 文）！', coins: 10, stamina: 15 },
    { rank: '吉', color: '#3e6b89', msg: '一步一腳印整修古民家，四季風景皆是恩賜！', coins: 15, stamina: 15 }
  ];
})(window.ChillFarmer);
