window.ChillFarmer = window.ChillFarmer || {};

(function (CF) {
  const $ = (id) => document.getElementById(id);

  const WEATHER_LABELS = {
    clear: '☀️ 晴朗微風',
    cloudy: '⛅ 淡雲清風',
    rain: '☔ 細雨綿綿（農地自動澆水）',
    snow: '❄️ 細雪紛飛'
  };

  const UI = {
    modalOpen: false,
    modalMode: null,

    init() {
      $('btn-new-game').addEventListener('click', () => {
        CF.Audio.unlock();
        CF.Audio.play('ui');
        CF.Game.startNewGame();
      });
      $('btn-continue').addEventListener('click', () => {
        CF.Audio.unlock();
        CF.Audio.play('ui');
        CF.Game.continueGame();
      });
      $('btn-sound').addEventListener('click', () => {
        const on = CF.Audio.toggle();
        $('btn-sound').textContent = on ? '🔊' : '🔇';
      });
      $('btn-map').addEventListener('click', () => this.openMap());
      $('btn-journal').addEventListener('click', () => this.openJournal('calendar'));
      $('btn-bag').addEventListener('click', () => this.openBag());
      $('btn-help').addEventListener('click', () => this.openHelp());
      $('quest-tracker').addEventListener('click', () => this.openJournal('restorations'));

      $('modal-close').addEventListener('click', () => this.closeModal());
      $('modal-backdrop').addEventListener('click', (e) => {
        if (e.target === $('modal-backdrop')) this.closeModal();
      });
      $('action-prompt').addEventListener('click', () => {
        if (!this.modalOpen) CF.Game.triggerPrimaryAction();
      });
      $('btn-fish-reel').addEventListener('click', () => CF.Game.reelFishing());
      $('btn-fish-cancel').addEventListener('click', () => CF.Game.cancelFishing());

      if (CF.State.hasSave()) $('btn-continue').classList.remove('hidden');
      if ('ontouchstart' in window || window.innerWidth < 760) this.bindTouchControls();
    },

    bindTouchControls() {
      const wrap = $('touch-controls');
      wrap.classList.remove('hidden');
      wrap.querySelectorAll('.dpad-btn').forEach((btn) => {
        const dir = btn.dataset.dir;
        const set = (v) => { CF.Game.touchDirs[dir] = v; };
        btn.addEventListener('pointerdown', (e) => { e.preventDefault(); set(true); });
        btn.addEventListener('pointerup', () => set(false));
        btn.addEventListener('pointerleave', () => set(false));
        btn.addEventListener('pointercancel', () => set(false));
      });
      $('btn-touch-action').addEventListener('click', () => {
        CF.Audio.unlock();
        if (CF.State.data && CF.State.data.fishing && CF.State.data.fishing.active) CF.Game.reelFishing();
        else CF.Game.triggerPrimaryAction();
      });
    },

    showGameHUD() {
      $('title-screen').classList.add('hidden');
      $('hud-top').classList.remove('hidden');
      $('hud-bottom').classList.remove('hidden');
      $('quest-tracker').classList.remove('hidden');
      $('area-badge').classList.remove('hidden');
      this.refreshHUD();
      this.renderQuickbar();
    },

    formatTime(mins) {
      const h = Math.floor(mins / 60) % 24;
      const m = Math.floor(mins % 60);
      const hh = String(h).padStart(2, '0');
      const mm = String(m).padStart(2, '0');
      let label = '日照';
      if (h < 9) label = '晨曦';
      else if (h < 16) label = '日照';
      else if (h < 19) label = '夕燒';
      else label = '夜色';
      return `${hh}:${mm} ${label}`;
    },

    refreshHUD() {
      const s = CF.State.data;
      if (!s) return;
      const month = CF.MONTHS[s.monthIndex];
      $('hud-season-icon').textContent = month.icon;
      $('hud-date').textContent = `第 ${s.year} 年・${month.num}月（${month.jp}）`;
      $('hud-time').textContent = this.formatTime(s.timeMinutes);
      $('hud-weather').textContent = WEATHER_LABELS[s.weather] || month.title;
      $('hud-coins').textContent = s.coins;

      const sp = Math.round((s.stamina / s.maxStamina) * 100);
      const sFill = $('hud-stamina-fill');
      sFill.style.width = `${sp}%`;
      sFill.classList.toggle('low', sp <= 25);
      $('hud-stamina-text').textContent = `${s.stamina}/${s.maxStamina}`;

      const wp = Math.round((s.water / s.maxWater) * 100);
      $('hud-water-fill').style.width = `${wp}%`;
      $('hud-water-text').textContent = `${s.water}/${s.maxWater}`;

      $('quest-text').textContent = CF.State.getNextObjective();

      // Dynamic 6-region area badge
      const px = s.player.x / CF.TILE;
      const py = s.player.y / CF.TILE;
      const hr = CF.HOUSE_RECT;
      let area = '🌿 古民家庭院';
      if (px >= hr.x1 && px <= hr.x2 && py >= hr.y1 && py <= hr.y2) area = '🏡 古民家屋內';
      else if (px <= 16 && py <= 14) area = '⛩️ 山丘稻荷神社與鐘樓';
      else if (px >= 36 && py <= 23) area = '🎋 北山竹林與神木林';
      else if (py >= 29 && px >= 37) area = '🎆 南岸夏祭廣場與展望台';
      else if (py >= 29) area = '🏮 昭和山村・駄菓子屋';
      else if (py >= 22) area = '🏞️ 清溪河畔與村橋';
      else if (px >= 14 && px <= 23 && py >= 16 && py <= 22) area = '🌱 庭院農田';
      $('area-badge').textContent = area;
    },

    getQuickbarItems() {
      const s = CF.State.data;
      const slots = [{ type: 'smart', id: 'smart', icon: '✋', name: '萬能手作' }];
      Object.keys(s.inventory).forEach((id) => {
        const it = CF.ITEMS[id];
        if (it && it.category === 'seed' && s.inventory[id] > 0 && slots.length < 7) {
          slots.push({
            type: 'item', id, icon: it.icon,
            name: it.name.replace('種子', '').replace('種苗', '').replace('種塊', '').replace('苗', '').slice(0, 4),
            count: s.inventory[id]
          });
        }
      });
      Object.keys(s.inventory).forEach((id) => {
        const it = CF.ITEMS[id];
        if (it && it.category === 'dish' && s.inventory[id] > 0 && slots.length < 7) {
          slots.push({ type: 'item', id, icon: it.icon, name: it.name.slice(0, 4), count: s.inventory[id] });
        }
      });
      return slots.slice(0, 7);
    },

    renderQuickbar() {
      const s = CF.State.data;
      if (!s) return;
      const slots = this.getQuickbarItems();
      if (s.selectedQuickIndex >= slots.length) s.selectedQuickIndex = 0;

      const bar = $('quickbar');
      bar.innerHTML = '';
      slots.forEach((slot, idx) => {
        const el = document.createElement('div');
        el.className = 'qslot' + (idx === s.selectedQuickIndex ? ' active' : '');
        el.innerHTML = `
          <span class="qslot-num">${idx + 1}</span>
          ${slot.count ? `<span class="qslot-count">${slot.count}</span>` : ''}
          <span class="qslot-icon">${slot.icon}</span>
          <span class="qslot-name">${slot.name}</span>
        `;
        el.addEventListener('click', () => {
          CF.Audio.play('ui');
          if (idx === s.selectedQuickIndex && slot.type === 'item' && CF.ITEMS[slot.id].category === 'dish') {
            this.eatItem(slot.id);
          } else {
            s.selectedQuickIndex = idx;
            this.renderQuickbar();
          }
        });
        bar.appendChild(el);
      });
    },

    getSelectedSlot() {
      const slots = this.getQuickbarItems();
      return slots[CF.State.data.selectedQuickIndex || 0] || slots[0];
    },

    setActionPrompt(text) {
      const el = $('action-prompt');
      if (!text || this.modalOpen || (CF.State.data.fishing && CF.State.data.fishing.active)) {
        el.classList.add('hidden');
        return;
      }
      $('action-label').textContent = text;
      el.classList.remove('hidden');
    },

    toast(msg) {
      const box = $('toast-container');
      const div = document.createElement('div');
      div.className = 'toast';
      div.textContent = msg;
      box.appendChild(div);
      setTimeout(() => {
        div.style.opacity = '0';
        div.style.transition = 'opacity 0.3s ease';
        setTimeout(() => div.remove(), 320);
      }, 2800);
    },

    openModal(title, mode, tabs, activeTab) {
      this.modalOpen = true;
      this.modalMode = mode;
      $('modal-title').textContent = title;
      $('modal-backdrop').classList.remove('hidden');
      this.setActionPrompt(null);

      const tabsEl = $('modal-tabs');
      if (tabs && tabs.length) {
        tabsEl.classList.remove('hidden');
        tabsEl.innerHTML = '';
        tabs.forEach((t) => {
          const btn = document.createElement('button');
          btn.className = 'tab-btn' + (t.id === activeTab ? ' active' : '');
          btn.textContent = t.label;
          btn.addEventListener('click', () => { CF.Audio.play('ui'); t.onClick(); });
          tabsEl.appendChild(btn);
        });
      } else {
        tabsEl.classList.add('hidden');
        tabsEl.innerHTML = '';
      }
    },

    closeModal() {
      if (!this.modalOpen) return;
      this.modalOpen = false;
      this.modalMode = null;
      $('modal-backdrop').classList.add('hidden');
      CF.Audio.play('ui');
      this.refreshHUD();
      this.renderQuickbar();
    },

    eatItem(itemId) {
      const it = CF.ITEMS[itemId];
      if (!it || !it.stamina || CF.State.getCount(itemId) <= 0) return;
      CF.State.addItem(itemId, -1);
      CF.State.recoverStamina(it.stamina);
      CF.Audio.play('harvest');
      this.toast(`😋 享用了 ${it.name}，恢復 +${it.stamina} 體力！`);
      CF.Game.spawnFloatingText(`+${it.stamina} 體力`, CF.State.data.player.x, CF.State.data.player.y - 16, '#8ee06c');
      this.refreshHUD();
      this.renderQuickbar();
      CF.State.save();
    },

    openBag() {
      CF.Audio.play('ui');
      this.openModal('🎒 行囊背包', 'bag');
      const body = $('modal-body');
      const s = CF.State.data;
      const entries = Object.entries(s.inventory).filter(([, qty]) => qty > 0);
      if (!entries.length) {
        body.innerHTML = '<div class="section-note">背包目前空空的，去庭院採集或農作吧！</div>';
        return;
      }
      const grid = document.createElement('div');
      grid.className = 'grid-list';
      entries.forEach(([id, qty]) => {
        const it = CF.ITEMS[id];
        if (!it) return;
        const card = document.createElement('div');
        card.className = 'item-card';
        card.innerHTML = `
          <div class="item-info">
            <span class="item-icon">${it.icon}</span>
            <div>
              <div class="item-title">${it.name} × ${qty}</div>
              <div class="item-desc">${it.desc}</div>
              ${it.stamina ? `<div class="item-meta">食用恢復 +${it.stamina} 體力</div>` : ''}
            </div>
          </div>
        `;
        if (it.stamina) {
          const btn = document.createElement('button');
          btn.className = 'btn-small';
          btn.textContent = '食用';
          btn.addEventListener('click', () => { this.eatItem(id); this.openBag(); });
          card.appendChild(btn);
        }
        grid.appendChild(card);
      });
      body.innerHTML = '';
      body.appendChild(grid);
    },

    openCooking() {
      CF.Audio.play('ui');
      this.openModal('🔥 土間竈門與圍爐裏料理', 'cook');
      const body = $('modal-body');
      body.innerHTML = '<div class="section-note">柴火正溫暖燃燒。用四季農漁獲烹煮道地的日式鄉土料理吧！</div>';
      const grid = document.createElement('div');
      grid.className = 'grid-list';
      const month = CF.MONTHS[CF.State.data.monthIndex];

      CF.COOK_RECIPES.forEach((rec) => {
        const out = CF.ITEMS[rec.output];
        const reqParts = Object.entries(rec.ingredients).map(([ingId, qty]) => {
          const have = CF.State.getCount(ingId);
          const ing = CF.ITEMS[ingId];
          return `${ing.icon}${ing.name} ${have}/${qty}`;
        });
        const canCook = Object.entries(rec.ingredients).every(([ingId, qty]) => CF.State.getCount(ingId) >= qty);

        const card = document.createElement('div');
        card.className = 'item-card';
        card.innerHTML = `
          <div class="item-info">
            <span class="item-icon">${out.icon}</span>
            <div>
              <div class="item-title">${rec.name}</div>
              <div class="item-desc">${rec.desc}</div>
              <div class="item-meta">材料：${reqParts.join('、')}</div>
            </div>
          </div>
        `;
        const btn = document.createElement('button');
        btn.className = 'btn-small';
        btn.textContent = '烹飪';
        btn.disabled = !canCook;
        btn.addEventListener('click', () => {
          Object.entries(rec.ingredients).forEach(([ingId, qty]) => CF.State.addItem(ingId, -qty));
          CF.State.addItem(rec.output, 1);
          CF.State.data.stats.dishesCooked += 1;
          CF.Audio.play('cook');
          this.toast(`🍲 完成了「${rec.name}」！`);
          // Monthly tradition triggers
          if (month.num === 2 && (rec.output === 'miso_soup' || rec.output === 'grilled_ayu')) CF.State.completeEvent('m02_irori');
          if (month.num === 9 && rec.output === 'dango') CF.State.completeEvent('m09_tsukimi');
          if (month.num === 10 && rec.output === 'yakiimo') CF.State.completeEvent('m10_harvest');
          CF.State.save();
          this.refreshHUD();
          this.renderQuickbar();
          this.openCooking();
        });
        card.appendChild(btn);
        grid.appendChild(card);
      });
      body.appendChild(grid);
    },

    openWorkbench() {
      CF.Audio.play('ui');
      this.openModal('🔨 木工作業台 DIY 製作', 'craft');
      const body = $('modal-body');
      const s = CF.State.data;
      body.innerHTML = '<div class="section-note">利用杉木、青竹、溪石與手漉和紙，親手打造古民家設施、季節擺飾與底片相機！</div>';
      const grid = document.createElement('div');
      grid.className = 'grid-list';

      CF.CRAFT_RECIPES.forEach((rec) => {
        const owned = !!s.crafted[rec.flag];
        const reqParts = Object.entries(rec.req).map(([id, qty]) => `${CF.ITEMS[id].icon}${CF.ITEMS[id].name} ${CF.State.getCount(id)}/${qty}`);
        const canCraft = !owned && Object.entries(rec.req).every(([id, qty]) => CF.State.getCount(id) >= qty);

        const card = document.createElement('div');
        card.className = 'item-card' + (owned ? ' done' : '');
        card.innerHTML = `
          <div class="item-info">
            <span class="item-icon">${rec.icon}</span>
            <div>
              <div class="item-title">${rec.name}</div>
              <div class="item-desc">${rec.desc}</div>
              <div class="item-meta">${owned ? '✅ 已親手製作完成' : `材料：${reqParts.join('、')}`}</div>
            </div>
          </div>
        `;
        const btn = document.createElement('button');
        btn.className = 'btn-small';
        btn.textContent = owned ? '已完成' : '製作';
        btn.disabled = !canCraft;
        btn.addEventListener('click', () => {
          Object.entries(rec.req).forEach(([id, qty]) => CF.State.addItem(id, -qty));
          s.crafted[rec.flag] = true;
          CF.Audio.play('craft');
          this.toast(`🔨 親手完成了「${rec.name}」！`);
          const month = CF.MONTHS[s.monthIndex];
          if (rec.flag === 'koinobori' && month.num === 5) CF.State.completeEvent('m05_koinobori');
          if (rec.flag === 'tanabata' && month.num === 7) CF.State.completeEvent('m07_tanabata');
          CF.State.save();
          this.refreshHUD();
          this.openWorkbench();
        });
        card.appendChild(btn);
        grid.appendChild(card);
      });
      body.appendChild(grid);
    },

    openShop(tab = 'buy') {
      CF.Audio.play('ui');
      const tabs = [
        { id: 'buy', label: '🛍️ 購買種子與雜貨', onClick: () => this.openShop('buy') },
        { id: 'sell', label: '🪙 出售農漁獲與寫真', onClick: () => this.openShop('sell') }
      ];
      this.openModal('🏮 駄菓子屋婆婆的雜貨舖', 'shop', tabs, tab);
      const body = $('modal-body');
      const s = CF.State.data;
      const month = CF.MONTHS[s.monthIndex];

      if (tab === 'buy') {
        body.innerHTML = `<div class="section-note">婆婆：「歡迎來村莊逛逛呀！現在是 <strong>${month.num}月（${month.jp}・${month.seasonName}）</strong>，你手上有 <strong>${s.coins} 文</strong>。」</div>`;
        const grid = document.createElement('div');
        grid.className = 'grid-list';
        CF.SHOP_CATALOG.forEach((entry) => {
          const card = document.createElement('div');
          card.className = 'item-card';
          if (entry.type === 'upgrade') {
            const owned = !!s.upgrades[entry.id];
            if (owned) card.classList.add('done');
            card.innerHTML = `
              <div class="item-info">
                <span class="item-icon">${entry.icon}</span>
                <div>
                  <div class="item-title">${entry.name}</div>
                  <div class="item-desc">${entry.desc}</div>
                  <div class="item-meta">${owned ? '✅ 已擁有' : `${entry.price} 文`}</div>
                </div>
              </div>
            `;
            const btn = document.createElement('button');
            btn.className = 'btn-small buy';
            btn.textContent = owned ? '已擁有' : '購買';
            btn.disabled = owned || s.coins < entry.price;
            btn.addEventListener('click', () => {
              s.coins -= entry.price;
              s.upgrades[entry.id] = true;
              CF.Audio.play('restore');
              this.toast(`✨ 買下了「${entry.name}」！`);
              CF.State.save();
              this.refreshHUD();
              this.openShop('buy');
            });
            card.appendChild(btn);
          } else {
            const it = CF.ITEMS[entry.id];
            const inSeason = !it.seasons || it.seasons.includes(month.season);
            const seasonTag = it.seasons ? (inSeason ? '✨ 當季適種' : '（非本季）') : '';
            card.innerHTML = `
              <div class="item-info">
                <span class="item-icon">${it.icon}</span>
                <div>
                  <div class="item-title">${it.name}</div>
                  <div class="item-desc">${it.desc}</div>
                  <div class="item-meta">${entry.price} 文 ${seasonTag}</div>
                </div>
              </div>
            `;
            const btn = document.createElement('button');
            btn.className = 'btn-small buy';
            btn.textContent = '買 1 個';
            btn.disabled = s.coins < entry.price;
            btn.addEventListener('click', () => {
              s.coins -= entry.price;
              CF.State.addItem(entry.id, 1);
              CF.Audio.play('coin');
              this.toast(`🛍️ 買了 ${it.name}`);
              CF.State.save();
              this.refreshHUD();
              this.renderQuickbar();
              this.openShop('buy');
            });
            card.appendChild(btn);
          }
          grid.appendChild(card);
        });
        body.appendChild(grid);
      } else {
        body.innerHTML = `<div class="section-note">將親手種的農作、溪魚、昆蟲、山野寫真或料理賣給駄菓子屋婆婆吧！（持有：<strong>${s.coins} 文</strong>）</div>`;
        const sellables = Object.entries(s.inventory).filter(([id, qty]) => {
          const it = CF.ITEMS[id];
          return qty > 0 && it && it.sell && it.category !== 'seed';
        });
        if (!sellables.length) {
          body.innerHTML += '<div class="section-note">目前背包中沒有可出售的物品。</div>';
          return;
        }
        const grid = document.createElement('div');
        grid.className = 'grid-list';
        sellables.forEach(([id, qty]) => {
          const it = CF.ITEMS[id];
          const card = document.createElement('div');
          card.className = 'item-card';
          card.innerHTML = `
            <div class="item-info">
              <span class="item-icon">${it.icon}</span>
              <div>
                <div class="item-title">${it.name} × ${qty}</div>
                <div class="item-desc">單價 ${it.sell} 文</div>
              </div>
            </div>
          `;
          const btnWrap = document.createElement('div');
          btnWrap.style.display = 'flex';
          btnWrap.style.gap = '6px';
          btnWrap.style.flexShrink = '0';

          const btn = document.createElement('button');
          btn.className = 'btn-small sell';
          btn.textContent = `賣 1 個 (+${it.sell})`;
          btn.addEventListener('click', () => {
            CF.State.addItem(id, -1);
            s.coins += it.sell;
            CF.Audio.play('coin');
            this.toast(`🪙 賣出 ${it.name}，獲得 ${it.sell} 文！`);
            CF.State.save();
            this.refreshHUD();
            this.renderQuickbar();
            this.openShop('sell');
          });
          btnWrap.appendChild(btn);

          if (qty > 1) {
            const btnAll = document.createElement('button');
            btnAll.className = 'btn-small';
            btnAll.textContent = `全賣 (+${it.sell * qty})`;
            btnAll.addEventListener('click', () => {
              CF.State.addItem(id, -qty);
              s.coins += it.sell * qty;
              CF.Audio.play('coin');
              this.toast(`🪙 賣出 ${qty} 個 ${it.name}，獲得 ${it.sell * qty} 文！`);
              CF.State.save();
              this.refreshHUD();
              this.renderQuickbar();
              this.openShop('sell');
            });
            btnWrap.appendChild(btnAll);
          }
          card.appendChild(btnWrap);
          grid.appendChild(card);
        });
        body.appendChild(grid);
      }
    },

    openVillageHead() {
      CF.Audio.play('ui');
      this.openModal('🏛️ 村長的山村振興委託', 'village');
      const body = $('modal-body');
      const s = CF.State.data;
      const tasks = [
        { id: 'v_bridge', title: '修復通往村莊的木橋', done: s.restorations.repair_bridge, reward: 80, desc: '讓古民家與村莊重新連結起來！' },
        { id: 'v_shrine', title: '整理山丘稻荷神社', done: s.restorations.restore_shrine, reward: 90, desc: '祈求山村五穀豐登。' },
        { id: 'v_pond', title: '整修庭院錦鯉池', done: s.restorations.restore_pond, reward: 100, desc: '打造讓旅人稱羨的日式山水庭院。' },
        { id: 'v_shoji', title: '修補古民家障子與屋頂', done: s.restorations.repair_shoji, reward: 85, desc: '讓百年古民家重新煥發光彩！' },
        { id: 'v_festival', title: '參與八月夏祭與煙火大會', done: !!s.eventsCompleted.m08_festival, reward: 120, desc: '八月造訪南岸夏祭廣場賞燈觀煙火！' }
      ];

      body.innerHTML = '<div class="section-note">村長：「多虧你搬進古民家，這座寧靜的山村又熱鬧起來了！完成委託別忘了來領取振興謝禮喔。」</div>';
      const grid = document.createElement('div');
      grid.className = 'grid-list';
      tasks.forEach((tk) => {
        const claimed = !!s.villageRewardsClaimed[tk.id];
        const card = document.createElement('div');
        card.className = 'item-card' + (claimed ? ' done' : '');
        card.innerHTML = `
          <div class="item-info">
            <span class="item-icon">${claimed ? '💮' : tk.done ? '🎁' : '📜'}</span>
            <div>
              <div class="item-title">${tk.title}</div>
              <div class="item-desc">${tk.desc}</div>
              <div class="item-meta">謝禮：${tk.reward} 文</div>
            </div>
          </div>
        `;
        const btn = document.createElement('button');
        btn.className = 'btn-small sell';
        btn.textContent = claimed ? '已領取' : tk.done ? '領取謝禮' : '進行中';
        btn.disabled = claimed || !tk.done;
        btn.addEventListener('click', () => {
          s.villageRewardsClaimed[tk.id] = true;
          s.coins += tk.reward;
          CF.Audio.play('restore');
          this.toast(`🪙 領取村長謝禮 +${tk.reward} 文！`);
          CF.State.save();
          this.refreshHUD();
          this.openVillageHead();
        });
        card.appendChild(btn);
        grid.appendChild(card);
      });
      body.appendChild(grid);
    },

    openJournal(tab = 'calendar') {
      CF.Audio.play('ui');
      const tabs = [
        { id: 'calendar', label: '📅 十二月年中行事', onClick: () => this.openJournal('calendar') },
        { id: 'restorations', label: '🏡 古民家與村莊', onClick: () => this.openJournal('restorations') },
        { id: 'dex', label: '📷 田園寫真圖鑑', onClick: () => this.openJournal('dex') }
      ];
      this.openModal('📖 田園生活手帳', 'journal', tabs, tab);
      const body = $('modal-body');
      const s = CF.State.data;

      if (tab === 'calendar') {
        const doneCount = CF.MONTHS.filter((m) => s.eventsCompleted[m.eventId]).length;
        const curNum = CF.MONTHS[s.monthIndex].num;
        body.innerHTML = `<div class="progress-row"><span>一年十二個月・年中行事收集</span><span>${doneCount} / 12</span></div>`;
        const grid = document.createElement('div');
        grid.className = 'grid-list';
        CF.MONTHS.forEach((m) => {
          const done = !!s.eventsCompleted[m.eventId];
          const isNow = m.num === curNum;
          const card = document.createElement('div');
          card.className = 'item-card' + (done ? ' done' : '');
          if (isNow && !done) card.style.borderColor = '#c9922c';
          card.innerHTML = `
            <div class="item-info">
              <span class="item-icon">${done ? '💮' : m.icon}</span>
              <div>
                <div class="item-title">${m.eventName} ${isNow ? '（本月）' : ''}</div>
                <div class="item-desc">${m.eventDesc}</div>
              </div>
            </div>
          `;
          grid.appendChild(card);
        });
        body.appendChild(grid);
      } else if (tab === 'restorations') {
        const doneCount = CF.RESTORATIONS.filter((r) => s.restorations[r.id]).length;
        body.innerHTML = `<div class="progress-row"><span>古民家復興與山村里程碑</span><span>${doneCount} / ${CF.RESTORATIONS.length}</span></div>`;
        const grid = document.createElement('div');
        grid.className = 'grid-list';
        CF.RESTORATIONS.forEach((r) => {
          const done = !!s.restorations[r.id];
          const card = document.createElement('div');
          card.className = 'item-card' + (done ? ' done' : '');
          card.innerHTML = `
            <div class="item-info">
              <span class="item-icon">${done ? '✅' : r.icon}</span>
              <div>
                <div class="item-title">${r.name}</div>
                <div class="item-desc">${r.desc}</div>
              </div>
            </div>
          `;
          grid.appendChild(card);
        });
        body.appendChild(grid);
      } else {
        const allItems = Object.values(CF.ITEMS).filter((it) => it.category !== 'seed' && it.category !== 'ingredient');
        const found = allItems.filter((it) => s.discovered[it.id]).length;
        body.innerHTML = `<div class="progress-row"><span>已發現農作・溪魚・昆蟲・野鳥寫真與料理</span><span>${found} / ${allItems.length}</span></div>`;
        const grid = document.createElement('div');
        grid.className = 'grid-list';
        allItems.forEach((it) => {
          const ok = !!s.discovered[it.id];
          const card = document.createElement('div');
          card.className = 'item-card' + (ok ? ' done' : '');
          card.innerHTML = `
            <div class="item-info">
              <span class="item-icon">${ok ? it.icon : '❓'}</span>
              <div>
                <div class="item-title">${ok ? it.name : '尚未發現'}</div>
                <div class="item-desc">${ok ? it.desc : '繼續體驗農作、溪釣、捕蟲、攝影與烹飪吧。'}</div>
              </div>
            </div>
          `;
          grid.appendChild(card);
        });
        body.appendChild(grid);
      }
    },

    openMap() {
      CF.Audio.play('ui');
      this.openModal('🗺️ 山村全區手繪地圖', 'map');
      const body = $('modal-body');
      const s = CF.State.data;
      const pxPct = ((s.player.x / (CF.MAP_W * CF.TILE)) * 100).toFixed(1);
      const pyPct = ((s.player.y / (CF.MAP_H * CF.TILE)) * 100).toFixed(1);

      body.innerHTML = `
        <div class="section-note">六大連通山村區域，紅點為你目前所在位置：</div>
        <div style="position:relative; width:100%; height:310px; background:linear-gradient(180deg,#5b854a 0%,#6ea352 55%,#448eb0 58%,#448eb0 68%,#749e58 70%,#68914f 100%); border:3px solid #4a3122; border-radius:10px; overflow:hidden; font-size:12px; font-weight:800; color:#fff8e6; text-shadow:0 1px 3px rgba(0,0,0,0.85);">
          <div style="position:absolute; left:8%; top:12%;">⛩️ 稻荷神社＆鐘樓</div>
          <div style="position:absolute; left:38%; top:24%;">🏡 古民家（土間・圍爐・緣廊）</div>
          <div style="position:absolute; left:72%; top:24%;">🎋 北山竹林神木</div>
          <div style="position:absolute; left:24%; top:43%;">🌱 庭院農田・古井・錦鯉池</div>
          <div style="position:absolute; left:26%; top:60%;">🎣 清溪釣點</div>
          <div style="position:absolute; left:46%; top:60%;">🌉 村莊木橋${s.restorations.repair_bridge ? '（已通）' : '（待修）'}</div>
          <div style="position:absolute; left:26%; top:76%;">🏮 駄菓子屋婆婆</div>
          <div style="position:absolute; left:54%; top:76%;">🏛️ 村長家</div>
          <div style="position:absolute; left:72%; top:80%;">🎆 夏祭煙火廣場</div>
          <div style="position:absolute; left:${pxPct}%; top:${pyPct}%; transform:translate(-50%,-120%); z-index:5; display:flex; flex-direction:column; align-items:center;" title="你在這裡">
            <span style="background:#c9382b; color:#fff; font-size:10px; padding:1px 6px; border-radius:999px; border:1px solid #fff; margin-bottom:2px;">你</span>
            <span style="width:12px; height:12px; background:#e03c28; border:2px solid #fff; border-radius:50%; box-shadow:0 0 8px #000;"></span>
          </div>
        </div>
      `;
    },

    openOmikujiResult(result) {
      this.openModal('⛩️ 稻荷神社・御神籤', 'omikuji');
      const body = $('modal-body');
      body.innerHTML = `
        <div class="sleep-box">
          <div style="display:inline-block; padding:8px 26px; border:3px solid ${result.color}; color:${result.color}; background:#fffdf7; border-radius:8px; font-size:34px; font-weight:900; letter-spacing:6px;">
            ${result.rank}
          </div>
          <p>${result.msg}</p>
          <button id="btn-ok-omikuji" class="btn-primary">收下祝福</button>
        </div>
      `;
      $('btn-ok-omikuji').addEventListener('click', () => this.closeModal());
    },

    openSleepConfirm() {
      CF.Audio.play('ui');
      this.openModal('🌙 鋪床就寢（迎接下個月）', 'sleep');
      const s = CF.State.data;
      const cur = CF.MONTHS[s.monthIndex];
      const next = CF.MONTHS[(s.monthIndex + 1) % CF.MONTHS.length];

      const body = $('modal-body');
      body.innerHTML = `
        <div class="sleep-box">
          <div style="font-size:44px">🛌</div>
          <p>
            現在是 <strong>第 ${s.year} 年・${cur.num}月（${cur.jp}）</strong>。<br/>
            就寢後將<strong>恢復全部體力</strong>，已澆水的農作物會在夜間成長。<br/>
            <strong>✨ 明早將迎來【${next.num}月（${next.jp}）${next.icon} ${next.title}】！</strong>
          </p>
          <div class="sleep-actions">
            <button id="btn-confirm-sleep" class="btn-primary">晚安，迎接下個月</button>
            <button id="btn-cancel-sleep" class="btn-secondary">再逛一下</button>
          </div>
        </div>
      `;
      $('btn-confirm-sleep').addEventListener('click', () => {
        this.closeModal();
        CF.Game.sleepUntilNextMonth();
      });
      $('btn-cancel-sleep').addEventListener('click', () => this.closeModal());
    },

    openHelp() {
      CF.Audio.play('ui');
      this.openModal('❓ 山居歲月・完整遊玩指南', 'help');
      const body = $('modal-body');
      body.innerHTML = `
        <div class="section-note">
          <strong>🎮 操作方式</strong><br/>
          • <strong>WASD / 方向鍵 / 點擊地面</strong>：自由漫步山村。<br/>
          • <strong>空白鍵 / E / 點擊提示</strong>：智慧互動（除草、打掃、翻土播種澆水、伐木採石砍竹、修繕設施、釣魚、捕蟲、拍照、料理、製作、參拜、敲鐘）。<br/>
          • <strong>1~7</strong> 切換快捷列 ／ <strong>M</strong> 山村地圖 ／ <strong>J</strong> 十二月年中行事手帳 ／ <strong>B</strong> 行囊背包。
        </div>
        <div class="section-note">
          <strong>🏮 日本田園生活亮點</strong><br/>
          • <strong>古民家</strong>：左側土間有「竈門灶台」與「木工作業台」，右側和室有「圍爐裏」、「床の間季節擺飾」與「和式床鋪」，南側「緣廊」可坐下賞景回體力。<br/>
          • <strong>修復南側村橋</strong>：收集 3 份杉木柴火修好斷橋，即可過河拜訪<strong>駄菓子屋婆婆</strong>（買捕蟲網、種子、和紙、風鈴、暖桌）、<strong>村長</strong>（領謝禮）、<strong>三花貓小花</strong>，以及 8 月的<strong>夏祭煙火廣場</strong>！<br/>
          • <strong>捕蟲與攝影</strong>：買捕蟲網抓四季蝴蝶／蟬／獨角仙／赤蜻蜓；在作業台做出底片相機拍翠鳥、狸貓、貓頭鷹與六月繡球花！
        </div>
        <div style="text-align:right; margin-top:12px;">
          <button id="btn-reset-save" class="btn-danger">清除存檔並重新開始</button>
        </div>
      `;
      $('btn-reset-save').addEventListener('click', () => {
        CF.State.clearSave();
        this.closeModal();
        CF.Game.startNewGame();
        this.toast('🌱 已重新展開古民家新生活！');
      });
    },

    updateFishingUI(fishing) {
      const box = $('fishing-ui');
      if (!fishing || !fishing.active) { box.classList.add('hidden'); return; }
      box.classList.remove('hidden');
      const status = $('fishing-status');
      $('fishing-zone').style.left = `${fishing.zoneStart * 100}%`;
      $('fishing-zone').style.width = `${fishing.zoneWidth * 100}%`;
      $('fishing-marker').style.left = `${fishing.markerPos * 100}%`;
      if (fishing.state === 'waiting') {
        status.textContent = '拋竿中…靜待清溪魚訊';
        status.classList.remove('bite');
      } else {
        status.textContent = '💦 魚上鉤了！看準綠區按下收竿！';
        status.classList.add('bite');
      }
    }
  };

  CF.UI = UI;
})(window.ChillFarmer);
