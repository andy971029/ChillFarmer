window.ChillFarmer = window.ChillFarmer || {};

(function (CF) {
  // Bespoke 16x16 pixel-art SVG icon set (ZERO system emojis anywhere in UI!)
  const SVG_MAP = {
    // Tools & Actions
    hand: '<rect x="5" y="6" width="6" height="7" fill="#f0c89c"/><rect x="4" y="5" width="2" height="4" fill="#f0c89c"/><rect x="7" y="3" width="2" height="5" fill="#f0c89c"/><rect x="10" y="4" width="2" height="5" fill="#f0c89c"/><rect x="5" y="12" width="6" height="2" fill="#c79565"/>',
    sickle: '<rect x="3" y="10" width="3" height="4" fill="#8c5832"/><path d="M5 10 L7 8 L12 8 L13 4 L11 2 L7 2 L5 4 L7 5 L10 5 L10 7 L6 7 Z" fill="#cfd8de"/><rect x="10" y="3" width="2" height="3" fill="#eef5f8"/>',
    broom: '<rect x="10" y="2" width="2" height="7" fill="#8c5832"/><path d="M6 8 L12 8 L14 14 L4 14 Z" fill="#d4ad5d"/><rect x="6" y="9" width="6" height="2" fill="#b54032"/><rect x="5" y="12" width="2" height="2" fill="#a8833b"/><rect x="9" y="12" width="2" height="2" fill="#a8833b"/>',
    hammer: '<rect x="7" y="7" width="2" height="7" fill="#8c5832"/><rect x="3" y="3" width="10" height="4" fill="#5e6973"/><rect x="4" y="4" width="8" height="2" fill="#929fa8"/>',
    hoe: '<rect x="7" y="6" width="2" height="8" fill="#8c5832"/><rect x="3" y="3" width="8" height="3" fill="#6b7680"/><rect x="3" y="5" width="3" height="3" fill="#9aa6b0"/>',
    watering_can: '<rect x="5" y="6" width="7" height="6" fill="#4f89a8"/><rect x="6" y="7" width="5" height="4" fill="#70afd1"/><rect x="2" y="5" width="4" height="2" fill="#4f89a8"/><rect x="12" y="7" width="2" height="4" fill="#3a6a85"/><rect x="7" y="4" width="3" height="2" fill="#3a6a85"/>',
    axe: '<rect x="7" y="6" width="2" height="8" fill="#8c5832"/><path d="M4 3 L11 3 L12 7 L8 8 L4 6 Z" fill="#8996a1"/><rect x="4" y="3" width="2" height="4" fill="#dce6ed"/>',
    fishing_rod: '<path d="M3 13 L11 3 L12 4 L4 14 Z" fill="#8c5832"/><rect x="11" y="4" width="1" height="7" fill="#d9eef7"/><rect x="10" y="10" width="3" height="2" fill="#d64234"/><rect x="10" y="12" width="3" height="2" fill="#ffffff"/>',
    bug_net: '<path d="M3 13 L9 7 L10 8 L4 14 Z" fill="#8c5832"/><circle cx="11" cy="5" r="3.5" fill="#e6f2ed" stroke="#4a3122" stroke-width="1.2"/>',
    camera: '<rect x="2" y="5" width="12" height="8" rx="1" fill="#453c38"/><rect x="5" y="3" width="4" height="2" fill="#5e544f"/><circle cx="8" cy="9" r="2.8" fill="#9ec4d9" stroke="#26201d" stroke-width="1"/><rect x="11" y="6" width="2" height="1" fill="#e35646"/>',
    talk: '<rect x="2" y="3" width="12" height="8" rx="2" fill="#fbf5e6" stroke="#4a3122" stroke-width="1.2"/><path d="M5 11 L4 14 L8 11 Z" fill="#fbf5e6"/><rect x="5" y="6" width="6" height="1.5" fill="#6e4a2f"/><rect x="5" y="8.5" width="4" height="1.5" fill="#6e4a2f"/>',
    cook: '<rect x="3" y="7" width="10" height="6" rx="1" fill="#363230"/><rect x="4" y="5" width="8" height="2" fill="#9e673b"/><rect x="5" y="13" width="6" height="2" fill="#e36429"/><rect x="6" y="2" width="1" height="2" fill="#d9d2c5"/><rect x="9" y="2" width="1" height="2" fill="#d9d2c5"/>',
    mill: '<rect x="3" y="8" width="10" height="5" fill="#858179"/><rect x="4" y="4" width="8" height="4" fill="#a39e95"/><rect x="11" y="2" width="2" height="5" fill="#8c5832"/>',
    sleep: '<path d="M10 3 A5 5 0 1 0 13 11 A4 4 0 1 1 10 3 Z" fill="#f0c756"/>',
    shrine: '<rect x="2" y="4" width="12" height="2" fill="#2e2420"/><rect x="3" y="6" width="10" height="2" fill="#c73a2c"/><rect x="4" y="8" width="2" height="6" fill="#c73a2c"/><rect x="10" y="8" width="2" height="6" fill="#c73a2c"/><rect x="3" y="9" width="10" height="1.5" fill="#b32e22"/>',
    bell: '<path d="M5 6 C5 3 11 3 11 6 L12 12 L4 12 Z" fill="#4f7565"/><rect x="7" y="2" width="2" height="2" fill="#3b594d"/><rect x="4" y="11" width="8" height="2" fill="#385448"/>',
    shop: '<rect x="2" y="6" width="12" height="8" fill="#a87346"/><rect x="2" y="3" width="12" height="4" fill="#3b5e85"/><rect x="4" y="4" width="2" height="3" fill="#f6efe0"/><rect x="10" y="4" width="2" height="3" fill="#f6efe0"/>',
    sit: '<rect x="2" y="7" width="12" height="3" fill="#a66c3e"/><rect x="3" y="10" width="2" height="4" fill="#6b4223"/><rect x="11" y="10" width="2" height="4" fill="#6b4223"/>',

    // HUD & UI
    heart: '<path d="M8 14 L3 9 C1.5 7.5 1.5 5 3.5 3.8 C5 3 6.8 3.6 8 5.2 C9.2 3.6 11 3 12.5 3.8 C14.5 5 14.5 7.5 13 9 Z" fill="#d1493b"/>',
    water: '<path d="M8 2 C8 2 13 8 13 10.5 C13 13 10.8 14.5 8 14.5 C5.2 14.5 3 13 3 10.5 C3 8 8 2 8 2 Z" fill="#4a9cc2"/><rect x="6" y="8" width="1.5" height="3" fill="#b5e7fa"/>',
    coin: '<circle cx="8" cy="8" r="6" fill="#dba032" stroke="#7d5314" stroke-width="1.2"/><rect x="6.5" y="6.5" width="3" height="3" fill="#6e4712"/>',
    calendar: '<rect x="2" y="3" width="12" height="11" rx="1" fill="#f6efe0" stroke="#4a3122" stroke-width="1.2"/><rect x="2" y="3" width="12" height="3.5" fill="#b84232"/><rect x="4" y="8" width="2" height="2" fill="#4a3122"/><rect x="7" y="8" width="2" height="2" fill="#4a3122"/><rect x="10" y="8" width="2" height="2" fill="#b84232"/><rect x="4" y="11" width="2" height="2" fill="#4a3122"/>',
    map: '<path d="M2 4 L6 2.5 L10 4 L14 2.5 L14 12 L10 13.5 L6 12 L2 13.5 Z" fill="#e8d8b5" stroke="#593c26" stroke-width="1.1"/><path d="M6 2.5 L6 12 M10 4 L10 13.5" stroke="#a68d65" stroke-width="1"/><circle cx="8" cy="8" r="1.5" fill="#c73a2c"/>',
    bag: '<rect x="3" y="5" width="10" height="9" rx="2" fill="#8f5c34" stroke="#472d18" stroke-width="1.2"/><rect x="5" y="3" width="6" height="3" rx="1" fill="#6b4223"/><rect x="6" y="8" width="4" height="3" fill="#d4a653"/>',
    book: '<rect x="3" y="2" width="10" height="12" rx="1" fill="#496e52" stroke="#2c4532" stroke-width="1.2"/><rect x="5" y="2" width="1.5" height="12" fill="#324f39"/><rect x="7.5" y="5" width="4" height="3" fill="#f2e8cf"/>',
    sound_on: '<path d="M3 6 L6 6 L10 3 L10 13 L6 10 L3 10 Z" fill="#4a3122"/><path d="M12 5.5 C13.5 7 13.5 9 12 10.5" stroke="#4a3122" stroke-width="1.4" fill="none"/>',
    sound_off: '<path d="M3 6 L6 6 L10 3 L10 13 L6 10 L3 10 Z" fill="#8c7a6b"/><path d="M11 6 L14 10 M14 6 L11 10" stroke="#b84232" stroke-width="1.5"/>',
    menu: '<rect x="2" y="3" width="12" height="2" rx="1" fill="#4a3122"/><rect x="2" y="7" width="12" height="2" rx="1" fill="#4a3122"/><rect x="2" y="11" width="12" height="2" rx="1" fill="#4a3122"/>',
    sun: '<circle cx="8" cy="8" r="3.5" fill="#e6a135"/><path d="M8 1.5 V3.5 M8 12.5 V14.5 M1.5 8 H3.5 M12.5 8 H14.5 M3.5 3.5 L5 5 M11 11 L12.5 12.5 M12.5 3.5 L11 5 M5 11 L3.5 12.5" stroke="#e6a135" stroke-width="1.3"/>',
    cloud: '<path d="M4 12 H12 C13.5 12 14.5 10.8 14.5 9.5 C14.5 8.2 13.5 7.2 12.2 7.1 C11.8 5.2 10.1 4 8.2 4 C6 4 4.3 5.7 4.2 7.8 C2.9 8.1 2 9.1 2 10.3 C2 11.3 2.9 12 4 12 Z" fill="#a8b5bd"/>',
    rain: '<path d="M4 9 H12 C13.2 9 14 8.2 14 7 C14 5.9 13.2 5 12 5 C11.6 3.5 10.2 2.5 8.5 2.5 C6.6 2.5 5 4 4.8 5.8 C3.5 6 2.5 7 2.5 8 C2.5 8.6 3.2 9 4 9 Z" fill="#8299ad"/><path d="M5 11 L4 14 M8.5 11 L7.5 14 M12 11 L11 14" stroke="#4a9cc2" stroke-width="1.4"/>',
    snow: '<path d="M8 2 V14 M2 8 H14 M4 4 L12 12 M12 4 L4 12" stroke="#7eb3d1" stroke-width="1.5"/>',

    // Seasons & Nature Items
    sakura: '<circle cx="8" cy="4.5" r="2.5" fill="#f5a6bf"/><circle cx="11.5" cy="7.2" r="2.5" fill="#f5a6bf"/><circle cx="10" cy="11.2" r="2.5" fill="#e88aa8"/><circle cx="6" cy="11.2" r="2.5" fill="#e88aa8"/><circle cx="4.5" cy="7.2" r="2.5" fill="#f5a6bf"/><circle cx="8" cy="8" r="1.6" fill="#ffe17d"/>',
    maple: '<path d="M8 2 L9.5 6 L13.5 5 L11 8.5 L13 11 L9 10.5 L8 14 L7 10.5 L3 11 L5 8.5 L2.5 5 L6.5 6 Z" fill="#d4472c"/>',
    pine: '<path d="M8 2 L12 7 L10 7 L13 11 L3 11 L6 7 L4 7 Z" fill="#3a7545"/><rect x="7" y="11" width="2" height="3" fill="#6b4426"/>',
    seed: '<path d="M8 13 C5 13 4 10 5 7 C6 5 8 3 8 3 C8 3 10 5 11 7 C12 10 11 13 8 13 Z" fill="#9c7344"/><path d="M8 5 C10 3 12 3 13 4 C11 6 9 6 8 5 Z" fill="#66a84c"/>',
    daikon: '<path d="M6 6 H10 L9 14 H7 Z" fill="#f2f5ed" stroke="#858c7e" stroke-width="0.8"/><path d="M5 3 L8 6 L11 3 L9 2 L8 4 L7 2 Z" fill="#4f9948"/>',
    rice: '<path d="M4 13 C5 9 8 5 12 3" stroke="#7d9e3c" stroke-width="1.5" fill="none"/><circle cx="8" cy="7" r="1.4" fill="#e8bf4d"/><circle cx="10" cy="5.5" r="1.4" fill="#e8bf4d"/><circle cx="6.5" cy="9" r="1.4" fill="#d9ab3b"/><circle cx="11.5" cy="4" r="1.3" fill="#f2cf66"/>',
    rice_white: '<ellipse cx="8" cy="9" rx="5" ry="4" fill="#fffdf5" stroke="#c9bfa9" stroke-width="1"/><path d="M3 10 Q8 14 13 10 L12 13 H4 Z" fill="#476c8a"/>',
    strawberry: '<path d="M8 14 C5 13 3.5 9.5 4.5 6.5 C5.5 4.5 10.5 4.5 11.5 6.5 C12.5 9.5 11 13 8 14 Z" fill="#db3d4b"/><path d="M5 5 L8 3 L11 5 L8 6.2 Z" fill="#4b9445"/><circle cx="7" cy="8.5" r="0.6" fill="#ffe699"/><circle cx="9.5" cy="9.5" r="0.6" fill="#ffe699"/>',
    cucumber: '<rect x="6" y="2.5" width="4" height="11" rx="2" fill="#3f8f41" transform="rotate(20 8 8)"/><rect x="7" y="4" width="1.5" height="7" fill="#66b85e" transform="rotate(20 8 8)"/>',
    watermelon: '<circle cx="8" cy="8.5" r="5.5" fill="#327538"/><path d="M5 4 Q6.5 8.5 5 13 M8 3 V14 M11 4 Q9.5 8.5 11 13" stroke="#1e4d23" stroke-width="1.2" fill="none"/>',
    sweetpotato: '<ellipse cx="8" cy="8.5" rx="5.5" ry="3.5" fill="#a83e5d" transform="rotate(-22 8 8.5)"/><ellipse cx="7.5" cy="8" rx="3" ry="1.5" fill="#c95b7b" transform="rotate(-22 8 8.5)"/>',
    hakusai: '<ellipse cx="8" cy="9" rx="4.5" ry="5" fill="#75b557"/><ellipse cx="8" cy="10" rx="2.8" ry="3.5" fill="#e6f2d3"/>',
    wood: '<rect x="2" y="6" width="11" height="5" rx="1.5" fill="#82532e"/><ellipse cx="12.5" cy="8.5" rx="1.8" ry="2.5" fill="#cfa77a"/><path d="M4 7.5 H10" stroke="#5e3a1e" stroke-width="1"/>',
    stone: '<path d="M3 11 L4 6 L8 4 L12 6 L13 11 L10 13 H5 Z" fill="#8c8981"/><path d="M5 7 L8 5.5 L10 7" stroke="#bab7ae" stroke-width="1.2" fill="none"/>',
    bamboo: '<rect x="5" y="2" width="2.5" height="12" fill="#529440"/><rect x="9" y="3" width="2.5" height="11" fill="#427d33"/><rect x="5" y="6" width="2.5" height="1" fill="#9bd47d"/><rect x="9" y="9" width="2.5" height="1" fill="#9bd47d"/>',
    weeds: '<path d="M4 13 L3 7 L6 11 L8 4 L10 11 L13 6 L12 13 Z" fill="#569447"/>',
    washi: '<rect x="3" y="3" width="10" height="10" fill="#faf3e3" stroke="#b8a686" stroke-width="1.2"/><path d="M5 6 H11 M5 9 H9" stroke="#d4c4a5" stroke-width="1"/>',
    tea: '<path d="M3 11 C4 5 10 3 13 4 C12 10 8 13 3 11 Z" fill="#469148"/><path d="M4 10 L11 5" stroke="#7acc76" stroke-width="1"/>',
    mushroom: '<rect x="6.5" y="8" width="3" height="5" fill="#ede2cc"/><path d="M3 9 C3 4 13 4 13 9 Z" fill="#a84932"/><circle cx="6" cy="6.5" r="0.9" fill="#f7ebd2"/><circle cx="10" cy="7" r="0.8" fill="#f7ebd2"/>',
    persimmon: '<circle cx="8" cy="9" r="4.8" fill="#e87424"/><path d="M5 5 L8 3.5 L11 5 L8 6.5 Z" fill="#467a38"/>',
    miso: '<rect x="4" y="5" width="8" height="8" rx="2" fill="#8c4427"/><rect x="5" y="3" width="6" height="2" fill="#d9c6a3"/>',
    sugar: '<rect x="4" y="5" width="8" height="8" rx="2" fill="#c98b34"/><rect x="5" y="3" width="6" height="2" fill="#f2e6cf"/>',
    koi_food: '<rect x="4" y="4" width="8" height="9" rx="1" fill="#d6c5a3"/><circle cx="6.5" cy="8" r="1.2" fill="#8c5832"/><circle cx="9.5" cy="9.5" r="1.2" fill="#8c5832"/>',
    fish: '<ellipse cx="7.5" cy="8" rx="5" ry="3" fill="#5796b8"/><path d="M12 8 L14.5 5.5 V10.5 Z" fill="#437b99"/><circle cx="5" cy="7.3" r="0.8" fill="#1e2429"/>',
    koi: '<ellipse cx="7.5" cy="8" rx="5" ry="3" fill="#f7f4ed"/><path d="M6 5.5 Q8 8 6 10.5" fill="#e04632"/><path d="M12 8 L14.5 5.5 V10.5 Z" fill="#e04632"/><circle cx="4.8" cy="7.3" r="0.8" fill="#1e2429"/>',
    bug: '<ellipse cx="8" cy="9" rx="3.5" ry="4" fill="#4a2c1a"/><path d="M8 5 L6 2 M8 5 L10 2" stroke="#301a0e" stroke-width="1.3"/>',
    photo: '<rect x="2" y="3" width="12" height="10" fill="#fbf6ea" stroke="#4a3122" stroke-width="1.1"/><rect x="3.5" y="4.5" width="9" height="6" fill="#6ea6bf"/><path d="M3.5 10.5 L6.5 7 L9 9.5 L11 8 L12.5 10.5 Z" fill="#4f854b"/>',
    onigiri: '<path d="M8 3 L13.5 12.5 H2.5 Z" fill="#fffdf7" stroke="#c9bfa9" stroke-width="0.9"/><rect x="5.5" y="9.5" width="5" height="3.2" fill="#2c332d"/>',
    soup: '<path d="M3 7 H13 C13 11.5 10.8 13.5 8 13.5 C5.2 13.5 3 11.5 3 7 Z" fill="#4d3222"/><ellipse cx="8" cy="7" rx="5" ry="1.8" fill="#c9853c"/>',
    grilled_fish: '<path d="M2 13 L14 3" stroke="#c7a573" stroke-width="1.2"/><ellipse cx="8" cy="8" rx="4.5" ry="2.4" fill="#c97b3e" transform="rotate(-32 8 8)"/>',
    dango: '<path d="M3 13 L13 3" stroke="#b89463" stroke-width="1.2"/><circle cx="5.5" cy="10.5" r="2" fill="#7ec26b"/><circle cx="8" cy="8" r="2" fill="#fffdf5"/><circle cx="10.5" cy="5.5" r="2" fill="#f5a2b8"/>',
    tea_cup: '<rect x="4" y="6" width="8" height="6.5" rx="1.5" fill="#4f6e59"/><ellipse cx="8" cy="6.2" rx="4" ry="1.3" fill="#82b858"/>',
    kakigori: '<path d="M4 10 H12 L10 13.5 H6 Z" fill="#6ea8c9"/><path d="M4 10 C4 5.5 12 5.5 12 10 Z" fill="#ffffff"/><path d="M5.5 7.5 C7 6 9 6 10.5 7.5" stroke="#5da84c" stroke-width="2" fill="none"/>',
    dog: '<rect x="4" y="6" width="8" height="7" rx="2" fill="#d98b3b"/><path d="M4 6 L5.5 3 L7 6 Z M12 6 L10.5 3 L9 6 Z" fill="#c47529"/><rect x="6" y="9" width="4" height="3" fill="#faf0dc"/><circle cx="6.3" cy="8" r="0.8" fill="#221a15"/><circle cx="9.7" cy="8" r="0.8" fill="#221a15"/>',
    cat: '<rect x="4" y="6" width="8" height="7" rx="2" fill="#fffaf0"/><path d="M4 6 L5.5 3 L7 6 Z" fill="#de7f31"/><path d="M12 6 L10.5 3 L9 6 Z" fill="#38322e"/><circle cx="6.3" cy="8.5" r="0.8" fill="#221a15"/><circle cx="9.7" cy="8.5" r="0.8" fill="#221a15"/>',
    firework: '<path d="M8 2 V5 M8 11 V14 M2 8 H5 M11 8 H14 M4 4 L6 6 M10 10 L12 12 M12 4 L10 6 M6 10 L4 12" stroke="#f0a835" stroke-width="1.5"/><circle cx="8" cy="8" r="1.5" fill="#e04a3f"/>'
  };

  // Bespoke 16-bit style SVG portraits for NPCs without external JPG (matching portrait_old_lady.png!)
  const PORTRAITS = {
    village_head: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
      <rect width="64" height="64" fill="#f4ebda"/>
      <path d="M12 64 L16 44 L48 44 L52 64 Z" fill="#3b5745"/>
      <path d="M24 44 L32 58 L40 44 Z" fill="#f5efe2"/>
      <path d="M20 44 L29 64 M44 44 L35 64" stroke="#283d30" stroke-width="3"/>
      <rect x="27" y="38" width="10" height="8" fill="#e8ba90"/>
      <rect x="20" y="16" width="24" height="24" rx="6" fill="#f2caa2" stroke="#593a24" stroke-width="1.5"/>
      <path d="M19 20 C19 10 45 10 45 20 L43 16 L21 16 Z" fill="#8f9499"/>
      <rect x="19" y="17" width="4" height="10" fill="#8f9499"/>
      <rect x="41" y="17" width="4" height="10" fill="#8f9499"/>
      <rect x="25" y="24" width="4" height="2" fill="#73787d"/>
      <rect x="35" y="24" width="4" height="2" fill="#73787d"/>
      <rect x="26" y="27" width="2.5" height="2.5" fill="#2e2119"/>
      <rect x="35.5" y="27" width="2.5" height="2.5" fill="#2e2119"/>
      <rect x="23" y="30" width="4" height="2" fill="#e69e83" opacity="0.6"/>
      <rect x="37" y="30" width="4" height="2" fill="#e69e83" opacity="0.6"/>
      <path d="M26 34 Q32 31 38 34 Q32 36 26 34 Z" fill="#d9dde0"/>
      <path d="M29 36 Q32 38 35 36" stroke="#8c5438" stroke-width="1.5" fill="none"/>
    </svg>`,
    peddler: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
      <rect width="64" height="64" fill="#f4ebda"/>
      <path d="M12 64 L16 44 L48 44 L52 64 Z" fill="#355275"/>
      <rect x="18" y="45" width="4" height="19" fill="#c79e63"/>
      <rect x="42" y="45" width="4" height="19" fill="#c79e63"/>
      <path d="M26 44 L32 54 L38 44 Z" fill="#f5efe2"/>
      <rect x="27" y="38" width="10" height="8" fill="#d9a577"/>
      <rect x="20" y="16" width="24" height="24" rx="6" fill="#e6b68a" stroke="#593a24" stroke-width="1.5"/>
      <rect x="19" y="15" width="26" height="6" rx="2" fill="#f5f0e6" stroke="#475b73" stroke-width="1.2"/>
      <rect x="22" y="17" width="20" height="2" fill="#355275"/>
      <rect x="26" y="26" width="2.5" height="2.5" fill="#261b14"/>
      <rect x="35.5" y="26" width="2.5" height="2.5" fill="#261b14"/>
      <path d="M27 33 Q32 37 37 33" stroke="#7d462b" stroke-width="1.8" fill="none"/>
    </svg>`,
    shiba: `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">
      <rect width="64" height="64" fill="#f4ebda"/>
      <path d="M16 64 L20 44 L44 44 L48 64 Z" fill="#d98938"/>
      <path d="M22 44 L42 44 L38 52 L26 52 Z" fill="#c73a2c"/>
      <path d="M17 24 L21 10 L29 20 Z M47 24 L43 10 L35 20 Z" fill="#c47327" stroke="#593518" stroke-width="1.5"/>
      <rect x="18" y="18" width="28" height="25" rx="8" fill="#e39442" stroke="#593518" stroke-width="1.5"/>
      <path d="M20 32 C20 26 44 26 44 32 L44 42 L20 42 Z" fill="#faf0dc"/>
      <circle cx="26" cy="28" r="2.2" fill="#261b14"/>
      <circle cx="38" cy="28" r="2.2" fill="#261b14"/>
      <ellipse cx="32" cy="33" rx="3" ry="2" fill="#261b14"/>
      <path d="M28 37 Q32 40 36 37" stroke="#734528" stroke-width="1.5" fill="none"/>
    </svg>`
  };

  CF.Icons = {
    svg(name, size = 18) {
      const inner = SVG_MAP[name] || SVG_MAP.hand;
      return `<svg class="px-ico" width="${size}" height="${size}" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">${inner}</svg>`;
    },

    portraitHTML(speakerId) {
      if (speakerId === 'old_lady') {
        return `<img class="portrait-img" src="assets/portrait_old_lady.png" alt="駄菓子屋婆婆" />`;
      }
      return PORTRAITS[speakerId] || PORTRAITS.village_head;
    }
  };
})(window.ChillFarmer);
