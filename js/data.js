window.ChillFarmer = window.ChillFarmer || {};

(function (CF) {
  CF.TILE = 32;
  CF.DAY_PARTS = ['', '上旬', '中旬', '下旬'];

  // Authentic 12-Month Japanese Rural Calendar (starts in April / 卯月 Sakura season)
  CF.MONTHS = [
    {
      num: 1, jp: '睦月', season: 'winter', seasonName: '冬', icon: 'pine',
      title: '正月・初詣祈福', weatherPool: ['snow', 'clear', 'snow'],
      grass: ['#d5e1e8', '#c6d5de', '#ebf3f7', '#a6b9c4'], dirt: ['#9c8773', '#85715e'],
      water: ['#477b96', '#36657d', '#dcf0fa'], particle: 'snow',
      eventId: 'm01_hatsumode', eventName: '1月・初詣參拜與御神籤',
      eventDesc: '一月走上覆雪石階，於山丘稻荷神社搖鈴參拜並抽取新春御神籤。'
    },
    {
      num: 2, jp: '如月', season: 'winter', seasonName: '冬', icon: 'snow',
      title: '節分・圍爐暖冬', weatherPool: ['snow', 'clear', 'cloudy'],
      grass: ['#cddae0', '#becdd6', '#e3edf2', '#9fb2bd'], dirt: ['#96816d', '#806c59'],
      water: ['#457894', '#34637a', '#d4ebf5'], particle: 'snow',
      eventId: 'm02_irori', eventName: '2月・節分撒豆與圍爐熱湯',
      eventDesc: '二月寒冬在緣廊體驗「節分撒豆」驅邪招福，或在圍爐裏烹煮熱呼呼的大根味噌湯。'
    },
    {
      num: 3, jp: '彌生', season: 'spring', seasonName: '春', icon: 'sakura',
      title: '雛祭・早春萌芽', weatherPool: ['clear', 'clear', 'rain'],
      grass: ['#75a656', '#679949', '#88ba68', '#4f7d36'], dirt: ['#ba9468', '#9e784e'],
      water: ['#4694b5', '#347c9c', '#bce7f7'], particle: 'sakura',
      eventId: 'm03_bamboo', eventName: '3月・雛祭雛人形與採春筍',
      eventDesc: '三月和室擺起華麗三層雛人形，走進東側竹林採集鮮嫩春筍迎接早春！'
    },
    {
      num: 4, jp: '卯月', season: 'spring', seasonName: '春', icon: 'sakura',
      title: '櫻吹雪・春日花見', weatherPool: ['clear', 'clear', 'rain'],
      grass: ['#6ea14f', '#609443', '#80b560', '#487530'], dirt: ['#bc9568', '#a17a50'],
      water: ['#4494b8', '#337d9e', '#c2ecfa'], particle: 'sakura',
      eventId: 'm04_hanami', eventName: '4月・櫻花樹下花見野餐',
      eventDesc: '四月櫻樹下鋪起緋紅花見野餐墊，坐上河畔長椅或緣廊伴隨櫻吹雪靜靜賞櫻。'
    },
    {
      num: 5, jp: '皐月', season: 'spring', seasonName: '春', icon: 'koi',
      title: '端午・鯉魚旗飄揚', weatherPool: ['clear', 'clear', 'cloudy'],
      grass: ['#5e9947', '#518c3c', '#70ad58', '#3d702b'], dirt: ['#b58e62', '#9c754b'],
      water: ['#3e8fb5', '#2f789c', '#bce8f7'], particle: 'petal_green',
      eventId: 'm05_koinobori', eventName: '5月・升起端午鯉魚旗',
      eventDesc: '在土間作業台親手製作「端午鯉魚旗」，五月時於庭院旗桿迎風飛舞。'
    },
    {
      num: 6, jp: '水無月', season: 'summer', seasonName: '夏', icon: 'rain',
      title: '梅雨・繡球花開', weatherPool: ['rain', 'rain', 'cloudy'],
      grass: ['#4c8743', '#407838', '#5c9952', '#305e29'], dirt: ['#99764e', '#80603c'],
      water: ['#3982a3', '#2a6b8a', '#b3e0f2'], particle: 'rain_leaf',
      eventId: 'm06_hydrangea', eventName: '6月・梅雨賞繡球與聽雨',
      eventDesc: '六月梅雨季時，穿著簑笠雨衣欣賞或拍下庭院盛開的藍紫繡球花。'
    },
    {
      num: 7, jp: '文月', season: 'summer', seasonName: '夏', icon: 'bamboo',
      title: '七夕・風鈴與螢火', weatherPool: ['clear', 'clear', 'rain'],
      grass: ['#4b8c3f', '#3f7d34', '#5ca150', '#2e6125'], dirt: ['#b58c5c', '#997246'],
      water: ['#3589b3', '#277094', '#baf0ff'], particle: 'firefly',
      eventId: 'm07_tanabata', eventName: '7月・七夕短冊許願與捕蟬',
      eventDesc: '七月在庭院七夕竹掛上心願短冊（可選豐收／漁運／招財祝福），或捕捉夏日鳴蟬。'
    },
    {
      num: 8, jp: '葉月', season: 'summer', seasonName: '夏', icon: 'firework',
      title: '夏祭・夜空煙火大會', weatherPool: ['clear', 'clear', 'clear'],
      grass: ['#4c8a3d', '#407a32', '#5c9c4c', '#2e5e24'], dirt: ['#b88d5a', '#9c7344'],
      water: ['#3385b0', '#256c91', '#b8eeff'], particle: 'firefly',
      eventId: 'm08_festival', eventName: '8月・夏祭撈金魚與夜空煙火',
      eventDesc: '八月造訪南岸夏祭屋台遊玩「金魚すくい」撈金魚，並於展望台欣賞夜空煙火大會！'
    },
    {
      num: 9, jp: '長月', season: 'autumn', seasonName: '秋', icon: 'sleep',
      title: '十五夜・秋夜月見', weatherPool: ['clear', 'cloudy', 'clear'],
      grass: ['#899144', '#7a823a', '#9ca352', '#5f662b'], dirt: ['#ad8356', '#916a41'],
      water: ['#3e7b99', '#2e6580', '#c4e0ed'], particle: 'maple',
      eventId: 'm09_tsukimi', eventName: '9月・十五夜緣廊月見賞月',
      eventDesc: '九月傍晚在緣廊月見糰子台靜賞滿月倒影（白天可選擇靜候月出），感受秋夜詩意。'
    },
    {
      num: 10, jp: '神無月', season: 'autumn', seasonName: '秋', icon: 'rice',
      title: '金秋豐收・炭烤地瓜', weatherPool: ['clear', 'clear', 'rain'],
      grass: ['#a18c43', '#8f7b37', '#b39d52', '#6e5e27'], dirt: ['#a67b4f', '#8a623b'],
      water: ['#417894', '#31627a', '#c4dce8'], particle: 'maple',
      eventId: 'm10_harvest', eventName: '10月・秋收落葉焚火烤地瓜',
      eventDesc: '十月收成秋作，或在庭院冒煙的落葉焚火堆中烤出香氣撲鼻的炭火烤地瓜！'
    },
    {
      num: 11, jp: '霜月', season: 'autumn', seasonName: '秋', icon: 'maple',
      title: '紅葉狩・滿山楓紅', weatherPool: ['clear', 'cloudy', 'rain'],
      grass: ['#998043', '#876f37', '#ab9052', '#695527'], dirt: ['#9c744c', '#825e39'],
      water: ['#40738c', '#305d73', '#bfd7e3'], particle: 'maple',
      eventId: 'm11_momiji', eventName: '11月・紅葉狩山野攝影',
      eventDesc: '十一月楓紅染遍山頭，用底片相機拍下珍貴的山野飛鳥或狸貓寫真。'
    },
    {
      num: 12, jp: '師走', season: 'winter', seasonName: '冬', icon: 'bell',
      title: '大晦日・除夕梵鐘', weatherPool: ['snow', 'cloudy', 'snow'],
      grass: ['#cbd7de', '#bac8d1', '#e0ebf0', '#96a8b3'], dirt: ['#947f6b', '#7d6956'],
      water: ['#457591', '#356078', '#d8ebf5'], particle: 'snow',
      eventId: 'm12_joya', eventName: '12月・除夕三響梵鐘祈願',
      eventDesc: '十二月歲末登上西北山丘鐘樓，敲響三聲莊嚴除夕梵鐘（除舊・祈安・迎春）！'
    }
  ];

  // Opening story prologue (authentic JRLA arrival feeling!)
  CF.STORY_INTRO = [
    {
      title: '告別喧囂的都市',
      text: '厭倦了日復一日的忙碌與高樓霓虹，你背起簡單的行囊，沿著蜿蜒的山谷小路，來到了被櫻花與清溪環抱的「青葉村」。'
    },
    {
      title: '沉睡已久的古民家',
      text: '山坡上靜靜佇立著一棟年久失修的老古民家——庭院雜草叢生、屋瓦長滿青苔、障子拉門破了洞，池塘也乾涸已久。'
    },
    {
      title: '屬於你的慢活四季',
      text: '從揮動鐮刀割草、擦拭木廊、生火煮水開始，親手修復這座山中小屋，與柴犬、三花貓及村民一同度過溫柔的一年十二個月吧。'
    }
  ];

  CF.ITEMS = {
    // Seeds
    seed_daikon: { id: 'seed_daikon', name: '白蘿蔔種子', icon: 'seed', category: 'seed', cropId: 'daikon', buy: 15, sell: 5, seasons: ['spring', 'autumn', 'winter'], desc: '日式燉菜必備的白蘿蔔，澆水隔日成熟。' },
    seed_rice: { id: 'seed_rice', name: '越光稻苗', icon: 'rice', category: 'seed', cropId: 'rice', buy: 22, sell: 8, seasons: ['spring', 'summer', 'autumn'], desc: '收成稻穗後可在土間石臼脫穀成白米！' },
    seed_strawberry: { id: 'seed_strawberry', name: '草莓苗', icon: 'strawberry', category: 'seed', cropId: 'strawberry', buy: 26, sell: 10, seasons: ['spring'], desc: '春季限定的香甜完熟草莓。' },
    seed_cucumber: { id: 'seed_cucumber', name: '小黃瓜種子', icon: 'cucumber', category: 'seed', cropId: 'cucumber', buy: 20, sell: 7, seasons: ['summer'], desc: '盛夏脆爽解暑的小黃瓜。' },
    seed_watermelon: { id: 'seed_watermelon', name: '大西瓜種子', icon: 'watermelon', category: 'seed', cropId: 'watermelon', buy: 34, sell: 12, seasons: ['summer'], desc: '盛夏緣廊最棒的冰鎮大西瓜。' },
    seed_sweetpotato: { id: 'seed_sweetpotato', name: '紅薯種塊', icon: 'sweetpotato', category: 'seed', cropId: 'sweetpotato', buy: 24, sell: 9, seasons: ['autumn'], desc: '秋日炭火烤地瓜最佳原料。' },
    seed_hakusai: { id: 'seed_hakusai', name: '大白菜種子', icon: 'hakusai', category: 'seed', cropId: 'hakusai', buy: 22, sell: 8, seasons: ['autumn', 'winter'], desc: '冬日暖鍋鮮甜爽口的大白菜。' },

    // Harvested Crops & Processed Farm Goods (Real JRLA milling step!)
    daikon: { id: 'daikon', name: '白蘿蔔', icon: 'daikon', category: 'crop', sell: 48, stamina: 12, desc: '清脆多汁的田園白蘿蔔。' },
    rice: { id: 'rice', name: '帶殼稻穗', icon: 'rice', category: 'crop', sell: 55, desc: '剛割下的金黃稻穗，拿到土間石臼即可脫穀碾成「越光白米」！' },
    white_rice: { id: 'white_rice', name: '越光白米', icon: 'rice_white', category: 'ingredient', sell: 95, desc: '在石臼細心脫穀碾製的晶瑩白米，可煮飯糰與月見糰子！' },
    strawberry: { id: 'strawberry', name: '完熟草莓', icon: 'strawberry', category: 'crop', sell: 74, stamina: 20, desc: '酸甜多汁的春日果實。' },
    cucumber: { id: 'cucumber', name: '清脆小黃瓜', icon: 'cucumber', category: 'crop', sell: 56, stamina: 16, desc: '井水冰鎮後清涼脆口。' },
    watermelon: { id: 'watermelon', name: '冰鎮西瓜', icon: 'watermelon', category: 'crop', sell: 120, stamina: 34, desc: '盛夏消暑的甘甜大西瓜。' },
    sweetpotato: { id: 'sweetpotato', name: '金黃地瓜', icon: 'sweetpotato', category: 'crop', sell: 70, stamina: 18, desc: '鬆軟蜜香的秋季地瓜。' },
    hakusai: { id: 'hakusai', name: '霜降白菜', icon: 'hakusai', category: 'crop', sell: 66, stamina: 16, desc: '歷經寒霜格外清甜。' },

    // Materials & Forage
    wood: { id: 'wood', name: '杉木柴火', icon: 'wood', category: 'material', buy: 14, sell: 6, desc: '修繕古民家屋頂、修村橋、木工與竈門生火必備。' },
    stone: { id: 'stone', name: '溪谷石塊', icon: 'stone', category: 'material', buy: 16, sell: 7, desc: '整修錦鯉池與製作鹿威し的天然溪石。' },
    bamboo: { id: 'bamboo', name: '青竹', icon: 'bamboo', category: 'material', sell: 12, desc: '竹林砍下的青竹，可製作鹿威し、鯉魚旗與七夕竹。' },
    weeds: { id: 'weeds', name: '乾草雜草', icon: 'weeds', category: 'material', sell: 4, desc: '割除高草得到的乾草，可編織新春注連繩或賣給行商大叔。' },
    washi_paper: { id: 'washi_paper', name: '手漉和紙', icon: 'washi', category: 'material', buy: 22, sell: 8, desc: '糊補古民家破洞障子門與製作鯉魚旗的材料。' },
    bamboo_shoot: { id: 'bamboo_shoot', name: '鮮嫩春筍', icon: 'bamboo', category: 'forage', sell: 44, stamina: 15, desc: '三月竹林剛冒出的時令春筍。' },
    tea_leaf: { id: 'tea_leaf', name: '山野生茶葉', icon: 'tea', category: 'forage', sell: 32, stamina: 8, desc: '摘下的新鮮茶葉，可在竈門炒焙沖泡成熱綠茶。' },
    mushroom: { id: 'mushroom', name: '秋山松茸', icon: 'mushroom', category: 'forage', sell: 68, stamina: 18, desc: '林間採到的濃郁秋季山菇。' },
    persimmon: { id: 'persimmon', name: '橙紅甜柿', icon: 'persimmon', category: 'forage', sell: 48, stamina: 20, desc: '掛在緣廊曬成柿餅也很棒的甘甜柿子。' },

    // Seasonings & Supplies
    miso: { id: 'miso', name: '熟成赤味噌', icon: 'miso', category: 'ingredient', buy: 18, sell: 8, desc: '駄菓子屋婆婆釀造的香醇味噌。' },
    sugar: { id: 'sugar', name: '黑糖蜜', icon: 'sugar', category: 'ingredient', buy: 16, sell: 6, desc: '做糰子與夏日宇治刨冰的甘甜糖蜜。' },
    soba_flour: { id: 'soba_flour', name: '手打蕎麥粉', icon: 'washi', category: 'ingredient', buy: 24, sell: 9, desc: '製作除夕跨年蕎麥麵的香氣原料。' },
    koi_food: { id: 'koi_food', name: '錦鯉飼料', icon: 'koi_food', category: 'ingredient', buy: 15, sell: 5, desc: '撒進池塘餵養錦鯉，讓錦鯉越長越華麗！' },

    // Seasonal Fish (with realistic cm size ranges!)
    yamame: { id: 'yamame', name: '清溪山女魚', icon: 'fish', category: 'fish', sell: 72, stamina: 16, minCm: 18, maxCm: 34, desc: '春日清流中閃耀朱點斑紋的溪流女王。' },
    ayu: { id: 'ayu', name: '清溪香魚', icon: 'fish', category: 'fish', sell: 58, stamina: 15, minCm: 15, maxCm: 28, desc: '清澈山溪名產，圍爐鹽烤香氣四溢。' },
    iwana: { id: 'iwana', name: '山溪岩魚', icon: 'fish', category: 'fish', sell: 78, stamina: 18, minCm: 22, maxCm: 42, desc: '棲息於溪谷上游的珍貴溪魚。' },
    carp: { id: 'carp', name: '川鯉', icon: 'fish', category: 'fish', sell: 66, stamina: 16, minCm: 32, maxCm: 64, desc: '活力充沛的溪流大鯉魚。' },
    salmon: { id: 'salmon', name: '溯溪秋鮭', icon: 'fish', category: 'fish', sell: 110, stamina: 24, minCm: 44, maxCm: 78, desc: '秋季溯游回清溪的肥美大秋鮭！' },
    wakasagi: { id: 'wakasagi', name: '寒冬公魚', icon: 'fish', category: 'fish', sell: 64, stamina: 14, minCm: 8, maxCm: 16, desc: '冬日冰涼溪水中成群游動的銀亮小魚。' },
    koi_red: { id: 'koi_red', name: '紅白錦鯉', icon: 'koi', category: 'fish', sell: 150, minCm: 28, maxCm: 52, desc: '可放流到修好的庭院池塘中細心養育！' },
    koi_gold: { id: 'koi_gold', name: '黃金錦鯉', icon: 'koi', category: 'fish', sell: 195, minCm: 30, maxCm: 58, desc: '罕見閃耀金鱗的錦鯉，放流池塘格外耀眼！' },

    // Bugs
    bug_butterfly: { id: 'bug_butterfly', name: '紋白蝶', icon: 'bug', category: 'bug', sell: 38, desc: '春日穿梭花草間的潔白蝴蝶。' },
    bug_cicada: { id: 'bug_cicada', name: '盛夏油蟬', icon: 'bug', category: 'bug', sell: 50, desc: '夏日午後樹幹上高歌的鳴蟬。' },
    bug_kabuto: { id: 'bug_kabuto', name: '獨角仙', icon: 'bug', category: 'bug', sell: 125, desc: '夏夜樹林最受歡迎的甲蟲王者！' },
    bug_dragonfly: { id: 'bug_dragonfly', name: '赤蜻蜓', icon: 'bug', category: 'bug', sell: 56, desc: '秋日夕陽下漫飛的紅蜻蜓。' },

    // Wildlife Photos
    photo_kingfisher: { id: 'photo_kingfisher', name: '清溪翠鳥寫真', icon: 'photo', category: 'photo', sell: 90, desc: '底片定格了碧藍翠鳥停駐河石的瞬間。' },
    photo_tanuki: { id: 'photo_tanuki', name: '山林狸貓寫真', icon: 'photo', category: 'photo', sell: 100, desc: '竹林深處偶遇圓滾滾狸貓的珍貴寫真。' },
    photo_owl: { id: 'photo_owl', name: '神社夜梟寫真', icon: 'photo', category: 'photo', sell: 115, desc: '稻荷神社古木上貓頭鷹的靜謐寫真。' },
    photo_hydrangea: { id: 'photo_hydrangea', name: '梅雨繡球寫真', icon: 'photo', category: 'photo', sell: 85, desc: '細雨晶瑩垂落藍紫繡球花上的詩意瞬間。' },

    // Cooked Dishes
    onigiri: { id: 'onigiri', name: '手捏鹽飯糰', icon: 'onigiri', category: 'dish', sell: 115, stamina: 48, desc: '用石臼碾出的越光白米現捏而成（+48體力）。' },
    miso_soup: { id: 'miso_soup', name: '大根味噌湯', icon: 'soup', category: 'dish', sell: 125, stamina: 56, desc: '白蘿蔔配赤味噌在土間竈門慢燉（+56體力）。' },
    grilled_ayu: { id: 'grilled_ayu', name: '圍爐鹽烤香魚', icon: 'grilled_fish', category: 'dish', sell: 135, stamina: 54, desc: '插在圍爐炭邊烤到金黃酥香（+54體力）。' },
    kakigori: { id: 'kakigori', name: '宇治黑糖刨冰', icon: 'kakigori', category: 'dish', sell: 120, stamina: 48, desc: '盛夏必吃的沁涼日式刨冰（+48體力）。' },
    yakiimo: { id: 'yakiimo', name: '炭火烤地瓜', icon: 'sweetpotato', category: 'dish', sell: 128, stamina: 55, desc: '埋在圍爐餘燼中慢烤的蜜香地瓜（+55體力）。' },
    dango: { id: 'dango', name: '月見三色糰子', icon: 'dango', category: 'dish', sell: 145, stamina: 52, desc: '賞櫻與十五夜賞月必備的軟糯和菓子（+52體力）。' },
    toshikoshi_soba: { id: 'toshikoshi_soba', name: '跨年熱蕎麥麵', icon: 'soup', category: 'dish', sell: 165, stamina: 68, desc: '歲末祈求長壽平安的手打熱蕎麥（+68體力）。' },
    green_tea: { id: 'green_tea', name: '炭焙熱綠茶', icon: 'tea_cup', category: 'dish', sell: 75, stamina: 36, desc: '引古井清泉沖泡的清香熱茶（+36體力）。' },
    dried_persimmon: { id: 'dried_persimmon', name: '緣廊吊るし柿', icon: 'persimmon', category: 'dish', sell: 92, stamina: 42, desc: '掛在古民家緣廊吹著山風日曬而成的霜糖甜柿乾（+42體力）。' },
    sakura_mochi: { id: 'sakura_mochi', name: '櫻葉櫻餅', icon: 'sakura', category: 'dish', sell: 135, stamina: 50, desc: '鹽漬櫻葉裹著淡粉紅糯米與蜜餡的春日茶點（+50體力）。' },
    ozoni: { id: 'ozoni', name: '新春雜煮年糕湯', icon: 'soup', category: 'dish', sell: 160, stamina: 66, desc: '白蘿蔔、赤味噌與軟糯年糕慢燉的正月賀歲暖湯（+66體力）。' }
  };

  CF.CROPS = {
    daikon: { id: 'daikon', name: '白蘿蔔', itemId: 'daikon', days: 1, seasons: ['spring', 'autumn', 'winter'], color: '#f2f5ed', leaf: '#4b9c46' },
    rice: { id: 'rice', name: '越光稻米', itemId: 'rice', days: 2, seasons: ['spring', 'summer', 'autumn'], color: '#ebb946', leaf: '#75a840' },
    strawberry: { id: 'strawberry', name: '草莓', itemId: 'strawberry', days: 1, seasons: ['spring'], color: '#e33b4a', leaf: '#458f41' },
    cucumber: { id: 'cucumber', name: '小黃瓜', itemId: 'cucumber', days: 1, seasons: ['summer'], color: '#398c3e', leaf: '#52a34b' },
    watermelon: { id: 'watermelon', name: '大西瓜', itemId: 'watermelon', days: 2, seasons: ['summer'], color: '#2b6b33', leaf: '#479444' },
    sweetpotato: { id: 'sweetpotato', name: '金黃地瓜', itemId: 'sweetpotato', days: 1, seasons: ['autumn'], color: '#bf496b', leaf: '#5c9442' },
    hakusai: { id: 'hakusai', name: '大白菜', itemId: 'hakusai', days: 1, seasons: ['autumn', 'winter'], color: '#d7ebbd', leaf: '#5c9c4e' }
  };

  CF.COOK_RECIPES = [
    { id: 'onigiri', output: 'onigiri', name: '手捏鹽飯糰', needsWater: true, ingredients: { white_rice: 1 }, desc: '用土間水甕山泉炊煮越光白米現捏（+48體力）。' },
    { id: 'miso_soup', output: 'miso_soup', name: '大根味噌湯', needsWater: true, ingredients: { daikon: 1, miso: 1 }, desc: '白蘿蔔與赤味噌於竈門慢燉暖胃湯品（+56體力）。' },
    { id: 'grilled_ayu', output: 'grilled_ayu', name: '圍爐鹽烤香魚', needsWater: false, ingredients: { ayu: 1 }, desc: '圍爐炭火慢烤清溪香魚（+54體力）。' },
    { id: 'green_tea', output: 'green_tea', name: '炭焙熱綠茶', needsWater: true, ingredients: { tea_leaf: 1 }, desc: '引古井清泉於竈門炒焙山野茶葉（+36體力）。' },
    { id: 'kakigori', output: 'kakigori', name: '宇治黑糖刨冰', needsWater: true, ingredients: { sugar: 1, tea_leaf: 1 }, desc: '盛夏沁涼的宇治抹茶黑糖刨冰（+48體力）。' },
    { id: 'yakiimo', output: 'yakiimo', name: '炭火烤地瓜', needsWater: false, ingredients: { sweetpotato: 1 }, desc: '圍爐餘燼慢烤的香甜烤地瓜（+55體力）。' },
    { id: 'dango', output: 'dango', name: '月見三色糰子', needsWater: true, ingredients: { white_rice: 1, sugar: 1 }, desc: '軟糯香甜的花見與賞月和菓子（+52體力）。' },
    { id: 'sakura_mochi', output: 'sakura_mochi', name: '櫻葉櫻餅', needsWater: true, ingredients: { white_rice: 1, sugar: 1 }, desc: '包裹鹽漬櫻葉與甘甜黑糖蜜的春日和菓子（+50體力）。' },
    { id: 'ozoni', output: 'ozoni', name: '新春雜煮年糕湯', needsWater: true, ingredients: { white_rice: 1, daikon: 1, miso: 1 }, desc: '正月必備的豐盛白蘿蔔年糕暖湯（+66體力）。' },
    { id: 'toshikoshi_soba', output: 'toshikoshi_soba', name: '跨年熱蕎麥麵', needsWater: true, ingredients: { soba_flour: 1, mushroom: 1 }, desc: '除夕夜必吃的暖心手打熱蕎麥（+68體力）。' }
  ];

  CF.CRAFT_RECIPES = [
    { id: 'craft_doghouse', flag: 'doghouse', name: '杉木犬小屋', icon: 'dog', req: { wood: 3 }, desc: '在庭院為柴犬「小豆」親手釘一座溫暖木屋。' },
    { id: 'craft_shishi', flag: 'shishi_odoshi', name: '青竹鹿威し', icon: 'bamboo', req: { bamboo: 2, stone: 1 }, desc: '裝在錦鯉池邊的竹製添水，定時發出清脆叩聲！' },
    { id: 'craft_koinobori', flag: 'koinobori', name: '端午鯉魚旗', icon: 'koi', req: { bamboo: 2, washi_paper: 2 }, desc: '每年 5 月會在庭院旗桿高高飄揚的鯉魚旗。' },
    { id: 'craft_tanabata', flag: 'tanabata', name: '七夕許願竹', icon: 'bamboo', req: { bamboo: 2, washi_paper: 1 }, desc: '每年 7 月掛滿五色短冊的七夕許願竹飾。' },
    { id: 'craft_shimenawa', flag: 'shimenawa', name: '新春注連繩與門松', icon: 'pine', req: { bamboo: 2, weeds: 3 }, desc: '冬日與正月掛在古民家門前的招福裝飾。' },
    { id: 'craft_camera', flag: 'camera', name: '復古底片相機', icon: 'camera', req: { wood: 2, stone: 1 }, desc: '可拍攝翠鳥、山林狸貓、夜梟與六月繡球花！' }
  ];

  // Progressive Kominka Interior Renovation & Furnishing System (upgradable step-by-step inside the dedicated house scene!)
  CF.HOME_UPGRADES = [
    {
      id: 'tier_2', kind: 'tier', targetTier: 2, name: '翻新古民家屋瓦、障子與榻榻米（Lv.2）',
      icon: 'hammer', coins: 0, req: { wood: 2, washi_paper: 1 },
      desc: '全面修繕外觀破洞屋瓦並翻新屋內榻榻米與和紙障子，同步完成整修里程碑！'
    },
    {
      id: 'tier_3', kind: 'tier', targetTier: 3, reqTier: 2, name: '擴建職人雅居與絹織床鋪（Lv.3）',
      icon: 'sleep', coins: 180, req: { wood: 4, stone: 2, washi_paper: 2 },
      desc: '換上全新藺草榻榻米、緋紅絹織高級床鋪與暖光紙燈，體力上限永久提升至 120！'
    },
    {
      id: 'big_kamado', kind: 'home', flag: 'big_kamado', name: '職人雙口銅蓋大竈',
      icon: 'cook', coins: 120, req: { wood: 3, stone: 2 },
      desc: '強化土間竈門火力，柴火儲量上限擴增至 14 份，烹煮料理體力消耗減半（僅 2 體）！'
    },
    {
      id: 'big_jar', kind: 'home', flag: 'big_jar', name: '大型信樂燒陶水甕',
      icon: 'water', coins: 95, req: { stone: 2 },
      desc: '換裝大容量信樂燒山泉水甕，儲水上限倍增至 12 格，連續料理更順手！'
    },
    {
      id: 'tokonoma_art', kind: 'home', flag: 'tokonoma_art', name: '床の間山水掛軸與花道席',
      icon: 'sakura', coins: 90, req: { bamboo: 2, washi_paper: 1 },
      desc: '以金邊山水掛軸與季節花道妝點床の間，每日在屋內醒來額外獲得 +15 文朝露吉運！'
    },
    {
      id: 'pantry', kind: 'home', flag: 'pantry', name: '原木農產儲藏茶櫃',
      icon: 'bag', coins: 110, req: { wood: 4 },
      desc: '在土間增設溫潤原木茶櫃，隨時在屋內檢視行囊估值與整理收藏！'
    },
    {
      id: 'kotatsu', kind: 'upgrade', flag: 'kotatsu', name: '和室暖桌與蜜柑（炬燵）',
      icon: 'cook', coins: 135, req: {},
      desc: '擺入和室榻榻米，靠在暖桌旁品茶小憩每日額外恢復 +18 體力！'
    },
    {
      id: 'tea_set', kind: 'upgrade', flag: 'tea_set', name: '職人手繪茶道茶組',
      icon: 'tea_cup', coins: 145, req: {},
      desc: '擺設於和室茶桌，每日靜坐品茗的體力恢復量大幅提升至 +25 體力！'
    }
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
    { type: 'upgrade', id: 'bug_net', name: '竹柄捕蟲網', icon: 'bug_net', price: 55, desc: '可捕捉四季蝴蝶、夏日鳴蟬、獨角仙與赤蜻蜓。' },
    { type: 'upgrade', id: 'windchime', name: '江戶玻璃風鈴', icon: 'bell', price: 85, desc: '掛在緣廊下，微風吹拂時叮噹清脆作響。' },
    { type: 'upgrade', id: 'kotatsu', name: '和式暖桌與蜜柑', icon: 'cook', price: 135, desc: '擺在榻榻米和室內的冬日療癒暖桌。' },
    { type: 'upgrade', id: 'lanterns', name: '石燈籠點燈油火', icon: 'sun', price: 110, desc: '夜幕低垂時，庭院與神社石燈籠透出溫暖光芒。' },
    { type: 'upgrade', id: 'copper_can', name: '職人銅製水壺', icon: 'watering_can', price: 160, desc: '手工鍛造的大容量銅壺，將儲水量倍增至 12 格！' },
    { type: 'upgrade', id: 'bamboo_rod', name: '名匠竹製釣竿', icon: 'fishing_rod', price: 180, desc: '輕巧柔韌的和竿，大幅加寬釣魚綠區並提升稀魚與大魚機率！' },
    { type: 'upgrade', id: 'tea_set', name: '職人手繪茶道茶組', icon: 'tea_cup', price: 145, desc: '擺設於和室茶桌的手繪陶茶組，每日品茗歇息恢復量提升至 +25 體力！' },
    { type: 'upgrade', id: 'garden_bonsai', name: '枯山水松樹盆栽', icon: 'pine', price: 210, desc: '於庭院錦鯉池畔擺置職人手修青松盆栽，增添山居雅致風韻。' }
  ];

  CF.RESTORATIONS = [
    { id: 'clean_yard', name: '以鐮刀割除庭院高草', icon: 'sickle', desc: '割除至少 5 處雜草，清理出整齊的庭院與農地。' },
    { id: 'clean_house', name: '清掃屋內榻榻米與土間', icon: 'broom', desc: '走進古民家掃除積灰，讓老房子煥然一新。' },
    { id: 'repair_house', name: '修繕破洞屋頂與糊補障子', icon: 'hammer', desc: '備妥 2 杉木＋1 和紙，修好破洞屋瓦與障子拉門。' },
    { id: 'light_hearth', name: '點燃土間竈門與圍爐裏', icon: 'cook', desc: '備妥 2 杉木柴火點燃灶台，解鎖日式鄉土料理！' },
    { id: 'repair_well', name: '修繕庭院古井轆轤', icon: 'watering_can', desc: '用 2 杉木修好古井，隨時汲取清涼山泉水。' },
    { id: 'restore_pond', name: '開鑿庭院錦鯉池', icon: 'koi', desc: '備妥 3 杉木＋2 溪谷石塊整修乾涸池塘引入泉水。' },
    { id: 'adopt_shiba', name: '收養紙箱裡的小柴犬「小豆」', icon: 'dog', desc: '餵食庭院紙箱旁的小柴犬，讓牠成為你的家人！' },
    { id: 'repair_bridge', name: '修復通往青葉村的木橋', icon: 'hammer', desc: '用 3 杉木修好南側斷橋，解鎖駄菓子屋、行商與村長家！' },
    { id: 'restore_shrine', name: '整理山丘稻荷神社', icon: 'shrine', desc: '走上西北石階穿過雙鳥居參拜山丘稻荷神社。' },
    { id: 'befriend_cat', name: '收服青葉村三花貓「小花」', icon: 'cat', desc: '過橋去村莊餵食三花貓，牠便會常來古民家緣廊作伴！' }
  ];

  CF.SEASONAL_FISH = {
    spring: [
      { id: 'yamame', weight: 34 }, { id: 'ayu', weight: 28 }, { id: 'carp', weight: 18 },
      { id: 'iwana', weight: 10 }, { id: 'koi_red', weight: 7 }, { id: 'koi_gold', weight: 3 }
    ],
    summer: [
      { id: 'ayu', weight: 40 }, { id: 'carp', weight: 22 }, { id: 'iwana', weight: 18 },
      { id: 'koi_red', weight: 13 }, { id: 'koi_gold', weight: 7 }
    ],
    autumn: [
      { id: 'salmon', weight: 36 }, { id: 'carp', weight: 24 }, { id: 'iwana', weight: 20 },
      { id: 'ayu', weight: 10 }, { id: 'koi_red', weight: 7 }, { id: 'koi_gold', weight: 3 }
    ],
    winter: [
      { id: 'wakasagi', weight: 44 }, { id: 'iwana', weight: 26 }, { id: 'carp', weight: 18 },
      { id: 'koi_red', weight: 8 }, { id: 'koi_gold', weight: 4 }
    ]
  };

  CF.TANABATA_WISHES = [
    { id: 'harvest', title: '祈願五穀豐收', color: '#8ad47b', desc: '七月起農田收成時有機會額外多收 1 份作物！', bonusCoins: 20 },
    { id: 'fishing', title: '祈願清溪滿載', color: '#69bfe8', desc: '溪釣更容易釣起大體型名魚與珍貴錦鯉！', bonusCoins: 20 },
    { id: 'prosper', title: '祈願青葉村安康', color: '#f27999', desc: '獲得星辰祝福與 65 文夏祭零用錢！', bonusCoins: 65 }
  ];

  CF.OMIKUJI = [
    { rank: '大吉', color: '#b8372a', msg: '萬事亨通！山神庇佑今日農作與溪釣大豐收，獲贈 35 文福錢！', coins: 35, stamina: 25 },
    { rank: '中吉', color: '#c77320', msg: '清風徐來，與小動物和村民往來會有意想不到的溫暖收穫（+20 文）！', coins: 20, stamina: 20 },
    { rank: '小吉', color: '#457340', msg: '細水長流的寧靜一日，泡杯熱茶坐坐緣廊吧（+15 文）！', coins: 15, stamina: 15 },
    { rank: '吉', color: '#39627d', msg: '踏實整修古民家，四季景色皆是最好的回饋（+15 文）！', coins: 15, stamina: 15 }
  ];
})(window.ChillFarmer);
