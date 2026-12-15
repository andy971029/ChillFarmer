window.ChillFarmer = window.ChillFarmer || {};

(function (CF) {
  // Unified 16-bit Nano Banana pixel-art UI & Item Icons (matching world sprites 1:1!)
  const ICON_ASSETS = {
    // Tools & Actions
    hand: 'assets/ico_hand.png',
    sickle: 'assets/ico_sickle.png',
    broom: 'assets/ico_broom.png',
    hammer: 'assets/ico_hammer.png',
    axe: 'assets/ico_axe.png',
    hoe: 'assets/ico_hoe.png',
    watering_can: 'assets/ico_watering_can.png',
    fishing_rod: 'assets/ico_fishing_rod.png',
    bug_net: 'assets/ico_bug_net.png',
    camera: 'assets/ico_camera.png',
    cook: 'assets/ico_cook.png',
    mill: 'assets/prop_stone_mill.png',
    talk: 'assets/ico_talk.png',
    sleep: 'assets/ico_sleep.png',
    shrine: 'assets/ico_shrine.png',
    bell: 'assets/ico_bell.png',
    shop: 'assets/ico_shop.png',
    sit: 'assets/ico_sit.png',

    // HUD, Weather & Navigation
    heart: 'assets/ico_heart.png',
    water: 'assets/ico_water.png',
    coin: 'assets/ico_coin.png',
    calendar: 'assets/ico_calendar.png',
    map: 'assets/ico_map.png',
    bag: 'assets/ico_bag.png',
    book: 'assets/ico_book.png',
    settings: 'assets/ico_settings.png',
    sound_on: 'assets/ico_sound_on.png',
    sound_off: 'assets/ico_sound_off.png',
    scroll: 'assets/ico_scroll.png',
    treasure: 'assets/ico_treasure.png',
    sun: 'assets/ico_sun.png',
    cloud: 'assets/ico_cloud.png',
    rain: 'assets/ico_rain.png',
    snow: 'assets/ico_snow.png',

    // Seasons, Pets, Crops, Materials & Dishes
    sakura: 'assets/ico_sakura.png',
    maple: 'assets/tree_maple_autumn.png',
    pine: 'assets/prop_kadomatsu.png',
    dog: 'assets/ico_dog.png',
    cat: 'assets/ico_cat.png',
    seed: 'assets/ico_seed.png',
    daikon: 'assets/ico_daikon.png',
    rice: 'assets/ico_rice.png',
    rice_white: 'assets/ico_onigiri.png',
    strawberry: 'assets/ico_strawberry.png',
    watermelon: 'assets/ico_watermelon.png',
    sweetpotato: 'assets/ico_sweetpotato.png',
    wood: 'assets/ico_wood.png',
    stone: 'assets/ico_stone.png',
    bamboo: 'assets/ico_bamboo.png',
    weeds: 'assets/prop_grass_green.png',
    tea: 'assets/forage_sansai.png',
    mushroom: 'assets/ico_mushroom.png',
    persimmon: 'assets/ico_persimmon.png',
    koi_food: 'assets/ico_seed.png',
    fish: 'assets/ico_fish.png',
    grilled_fish: 'assets/ico_fish.png',
    koi: 'assets/ico_koi.png',
    bug: 'assets/bug_kabuto.png',
    onigiri: 'assets/ico_onigiri.png',
    soup: 'assets/ico_soup.png',
    dango: 'assets/ico_dango.png',
    tea_cup: 'assets/ico_tea_cup.png'
  };

  // Warm #3b281c dark-brown pixel-outlined SVG fallbacks for pure UI controls & secondary items
  const SVG_MAP = {
    menu: '<rect x="2" y="2.5" width="12" height="2.4" rx="0.8" fill="#4d311f" stroke="#2e1c11" stroke-width="0.6"/><rect x="2" y="6.8" width="12" height="2.4" rx="0.8" fill="#4d311f" stroke="#2e1c11" stroke-width="0.6"/><rect x="2" y="11.1" width="12" height="2.4" rx="0.8" fill="#4d311f" stroke="#2e1c11" stroke-width="0.6"/>',
    sound_on: '<path d="M2.5 6 H5.5 L9.8 2.8 V13.2 L5.5 10 H2.5 Z" fill="#825636" stroke="#3b281c" stroke-width="1"/><path d="M11.6 5.2 C13.4 6.8 13.4 9.2 11.6 10.8" stroke="#3b281c" stroke-width="1.5" fill="none" stroke-linecap="round"/>',
    sound_off: '<path d="M2.5 6 H5.5 L9.8 2.8 V13.2 L5.5 10 H2.5 Z" fill="#9c8a7a" stroke="#3b281c" stroke-width="1"/><path d="M11.2 5.8 L14.2 10.2 M14.2 5.8 L11.2 10.2" stroke="#b83d2e" stroke-width="1.6" stroke-linecap="round"/>',
    cloud: '<path d="M4 12 H12 C13.5 12 14.5 10.8 14.5 9.5 C14.5 8.2 13.5 7.2 12.2 7.1 C11.8 5.2 10.1 4 8.2 4 C6 4 4.3 5.7 4.2 7.8 C2.9 8.1 2 9.1 2 10.3 C2 11.3 2.9 12 4 12 Z" fill="#cfd8de" stroke="#3b281c" stroke-width="1"/>',
    washi: '<rect x="3" y="2.5" width="10" height="11" rx="1" fill="#faf3e3" stroke="#3b281c" stroke-width="1.1"/><path d="M5 6 H11 M5 9 H9.5" stroke="#a69070" stroke-width="1.1"/>',
    miso: '<rect x="3.5" y="5" width="9" height="8.5" rx="2" fill="#8c4427" stroke="#3b281c" stroke-width="1.1"/><rect x="4.5" y="2.8" width="7" height="2.4" rx="0.8" fill="#e0cda9" stroke="#3b281c" stroke-width="0.9"/>',
    sugar: '<rect x="3.5" y="5" width="9" height="8.5" rx="2" fill="#c98b34" stroke="#3b281c" stroke-width="1.1"/><rect x="4.5" y="2.8" width="7" height="2.4" rx="0.8" fill="#f5ead4" stroke="#3b281c" stroke-width="0.9"/>',
    cucumber: '<rect x="5.8" y="2.2" width="4.4" height="11.6" rx="2" fill="#469646" stroke="#284d25" stroke-width="1" transform="rotate(20 8 8)"/><rect x="7.1" y="4" width="1.5" height="7" fill="#77c96d" transform="rotate(20 8 8)"/>',
    hakusai: '<ellipse cx="8" cy="9" rx="4.6" ry="5.2" fill="#6fb051" stroke="#2d4d23" stroke-width="1"/><ellipse cx="8" cy="10" rx="2.7" ry="3.6" fill="#ebf5db"/>',
    photo: '<rect x="2" y="2.5" width="12" height="11" rx="1" fill="#fbf6ea" stroke="#3b281c" stroke-width="1.1"/><rect x="3.5" y="4" width="9" height="6.2" fill="#72abc4"/><path d="M3.5 10.2 L6.5 6.8 L9 9.2 L11 7.6 L12.5 10.2 Z" fill="#4e8549"/>',
    kakigori: '<path d="M3.8 9.8 H12.2 L10.2 13.8 H5.8 Z" fill="#6aa5c7" stroke="#3b281c" stroke-width="1"/><path d="M3.8 9.8 C3.8 5 12.2 5 12.2 9.8 Z" fill="#fffdf8" stroke="#3b281c" stroke-width="1"/><path d="M5.4 7.5 C7 6 9 6 10.6 7.5" stroke="#5aa649" stroke-width="2" fill="none"/>',
    firework: '<path d="M8 2 V5 M8 11 V14 M2 8 H5 M11 8 H14 M4 4 L6 6 M10 10 L12 12 M12 4 L10 6 M6 10 L4 12" stroke="#e69a28" stroke-width="1.6" stroke-linecap="round"/><circle cx="8" cy="8" r="2" fill="#d94638" stroke="#3b281c" stroke-width="0.7"/>'
  };

  // Unified 16-bit Nano Banana raster portraits for all villagers & pets!
  const PORTRAIT_ASSETS = {
    old_lady: { src: 'assets/portrait_old_lady.png', alt: '駄菓子屋婆婆' },
    village_head: { src: 'assets/portrait_village_head.png', alt: '青葉村村長' },
    peddler: { src: 'assets/portrait_peddler.png', alt: '行商大叔' },
    miko: { src: 'assets/portrait_miko.png', alt: '稻荷神社巫女・楓' },
    shiba: { src: 'assets/portrait_shiba.png', alt: '柴犬「小豆」' },
    cat: { src: 'assets/portrait_cat.png', alt: '三花貓「小花」' }
  };

  CF.Icons = {
    svg(name, size = 20) {
      const asset = ICON_ASSETS[name];
      if (asset) {
        return `<img class="px-ico" src="${asset}?v=21" width="${size}" height="${size}" alt="" />`;
      }
      const inner = SVG_MAP[name];
      if (inner) {
        return `<svg class="px-ico" width="${size}" height="${size}" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">${inner}</svg>`;
      }
      return `<img class="px-ico" src="assets/ico_hand.png?v=21" width="${size}" height="${size}" alt="" />`;
    },

    portraitHTML(speakerId) {
      const meta = PORTRAIT_ASSETS[speakerId] || PORTRAIT_ASSETS.village_head;
      return `<img class="portrait-img" src="${meta.src}?v=21" alt="${meta.alt}" />`;
    }
  };
})(window.ChillFarmer);
