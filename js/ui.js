window.ChillFarmer = window.ChillFarmer || {};

(function (CF) {
  const $ = (id) => document.getElementById(id);

  const WEATHER_META = {
    clear: { label: '晴朗', icon: 'sun' },
    cloudy: { label: '微雲', icon: 'cloud' },
    rain: { label: '細雨', icon: 'rain' },
    snow: { label: '細雪', icon: 'snow' }
  };

  const UI = {
    modalOpen: false,
    dialogueOpen: false,
    drawerOpen: false,
    storyIdx: 0,
    typeTimer: null,

    init() {
      // Populate all bespoke pixel SVG icons (zero emojis!)
      $('title-crest').innerHTML = CF.Icons.svg('shrine', 28);
      $('ico-heart').innerHTML = CF.Icons.svg('heart', 15);
      $('ico-water').innerHTML = CF.Icons.svg('water', 15);
      $('ico-coin').innerHTML = CF.Icons.svg('coin', 15);
      $('btn-menu-toggle').innerHTML = CF.Icons.svg('menu', 18);

      document.querySelectorAll('.drawer-btn').forEach((btn) => {
        const ico = btn.dataset.icon;
        btn.innerHTML = `${CF.Icons.svg(ico, 17)}<span>${btn.textContent}</span>`;
      });

      $('btn-new-game').addEventListener('click', () => {
        CF.Audio.unlock();
        CF.Audio.play('ui');
        this.startStoryIntro();
      });
      $('btn-continue').addEventListener('click', () => {
        CF.Audio.unlock();
        CF.Audio.play('ui');
        CF.Game.continueGame();
      });

      $('btn-story-next').addEventListener('click', () => {
        CF.Audio.play('ui');
        this.storyIdx++;
        if (this.storyIdx >= CF.STORY_INTRO.length) {
          $('story-overlay').classList.add('hidden');
          CF.Game.startNewGame();
        } else {
          this.renderStoryBeat();
        }
      });
      $('btn-story-skip').addEventListener('click', () => {
        CF.Audio.play('ui');
        $('story-overlay').classList.add('hidden');
        CF.Game.startNewGame();
      });

      $('btn-menu-toggle').addEventListener('click', () => {
        CF.Audio.play('ui');
        this.toggleDrawer();
      });

      $('btn-journal').addEventListener('click', () => { this.closeDrawer(); this.openJournal('calendar'); });
      $('btn-bag').addEventListener('click', () => { this.closeDrawer(); this.openBag(); });
      $('btn-map').addEventListener('click', () => { this.closeDrawer(); this.openMap(); });
      $('btn-help').addEventListener('click', () => { this.closeDrawer(); this.openHelp(); });
      $('btn-sound').addEventListener('click', () => {
        const on = CF.Audio.toggle();
        $('btn-sound').innerHTML = `${CF.Icons.svg(on ? 'sound_on' : 'sound_off', 17)}<span>${on ? '音效：開' : '音效：關'}</span>`;
      });

      $('quest-ribbon').addEventListener('click', () => this.openJournal('restorations'));
      $('hud-date-pill').addEventListener('click', () => this.openJournal('calendar'));

      $('modal-close').addEventListener('click', () => this.closeModal());
      $('modal-backdrop').addEventListener('click', (e) => {
        if (e.target === $('modal-backdrop')) this.closeModal();
      });

      $('action-fab').addEventListener('click', () => {
        CF.Audio.unlock();
        if (!this.modalOpen && !this.dialogueOpen) CF.Game.triggerPrimaryAction();
      });

      $('btn-fish-reel').addEventListener('click', () => CF.Game.reelFishing());
      $('btn-fish-cancel').addEventListener('click', () => CF.Game.cancelFishing());

      if (CF.State.hasSave()) $('btn-continue').classList.remove('hidden');
    },

    startStoryIntro() {
      $('title-screen').classList.add('hidden');
      $('story-overlay').classList.remove('hidden');
      this.storyIdx = 0;
      this.renderStoryBeat();
    },

    renderStoryBeat() {
      const beat = CF.STORY_INTRO[this.storyIdx];
      $('story-step-tag').textContent = `序章 ${this.storyIdx + 1} / ${CF.STORY_INTRO.length}`;
      $('story-title').textContent = beat.title;
      $('story-text').textContent = beat.text;
      $('btn-story-next').textContent = this.storyIdx === CF.STORY_INTRO.length - 1 ? '踏入古民家' : '繼續';
    },

    toggleDrawer() {
      this.drawerOpen = !this.drawerOpen;
      $('hud-drawer').classList.toggle('hidden', !this.drawerOpen);
    },

    closeDrawer() {
      this.drawerOpen = false;
      $('hud-drawer').classList.add('hidden');
    },

    showGameHUD() {
      $('title-screen').classList.add('hidden');
      $('story-overlay').classList.add('hidden');
      $('hud-top').classList.remove('hidden');
      $('hud-bottom').classList.remove('hidden');
      $('quest-ribbon').classList.remove('hidden');
      $('area-badge').classList.remove('hidden');
      this.refreshHUD();
      this.renderQuickbar();
    },

    formatTime(mins) {
      const h = Math.floor(mins / 60) % 24;
      const m = Math.floor(mins % 60);
      const hh = String(h).padStart(2, '0');
      const mm = String(m).padStart(2, '0');
      const label = h < 9 ? '晨曦' : h < 16 ? '日照' : h < 19 ? '夕燒' : '夜色';
      return `${hh}:${mm} ${label}`;
    },

    refreshHUD() {
      const s = CF.State.data;
      if (!s) return;
      const month = CF.MONTHS[s.monthIndex];
      const wMeta = WEATHER_META[s.weather] || WEATHER_META.clear;

      if ($('hud-season-icon').dataset.ico !== month.icon) {
        $('hud-season-icon').dataset.ico = month.icon;
        $('hud-season-icon').innerHTML = CF.Icons.svg(month.icon, 22);
      }
      if ($('hud-weather-icon').dataset.ico !== wMeta.icon) {
        $('hud-weather-icon').dataset.ico = wMeta.icon;
        $('hud-weather-icon').innerHTML = CF.Icons.svg(wMeta.icon, 14);
      }

      $('hud-date').textContent = `第 ${s.year} 年・${month.num}月 ${month.jp}`;
      $('hud-time').textContent = this.formatTime(s.timeMinutes);
      $('hud-weather').textContent = wMeta.label;
      $('hud-coins').textContent = s.coins;

      const sp = Math.round((s.stamina / s.maxStamina) * 100);
      const sFill = $('hud-stamina-fill');
      sFill.style.width = `${sp}%`;
      sFill.classList.toggle('low', sp <= 25);
      $('hud-stamina-text').textContent = s.stamina;

      const wp = Math.round((s.water / s.maxWater) * 100);
      $('hud-water-fill').style.width = `${wp}%`;
      $('hud-water-text').textContent = s.water;
      $('quest-text').textContent = CF.State.getNextObjective();

      // Update Region Tag
      const px = s.player.x / CF.TILE;
      const py = s.player.y / CF.TILE;
      const hr = CF.HOUSE_RECT;
      let area = '古民家庭院';
      if (px >= hr.x1 && px <= hr.x2 && py >= hr.y1 && py <= hr.y2) area = '古民家屋內';
      else if (px <= 14 && py <= 13) area = '山丘稻荷神社與鐘樓';
      else if (px >= 34 && py <= 22) area = '東山竹林與神木林';
      else if (py >= 29 && px >= 35) area = '夏祭廣場與展望台';
      else if (py >= 29) area = '青葉村・駄菓子屋';
      else if (py >= 22) area = '清溪河畔與村橋';
      else if (px >= 12 && px <= 20 && py >= 16 && py <= 21) area = '庭院農田';
      $('area-badge').textContent = area;
    },

    getQuickbarItems() {
      const s = CF.State.data;
      const slots = [{ type: 'smart', id: 'smart', icon: 'hand', name: '手作' }];
      Object.keys(s.inventory).forEach((id) => {
        const it = CF.ITEMS[id];
        if (it && it.category === 'seed' && s.inventory[id] > 0 && slots.length < 6) {
          slots.push({
            type: 'item', id, icon: it.icon,
            name: it.name.replace('種子', '').replace('種塊', '').replace('苗', '').slice(0, 3),
            count: s.inventory[id]
          });
        }
      });
      Object.keys(s.inventory).forEach((id) => {
        const it = CF.ITEMS[id];
        if (it && it.category === 'dish' && s.inventory[id] > 0 && slots.length < 6) {
          slots.push({ type: 'item', id, icon: it.icon, name: it.name.slice(0, 3), count: s.inventory[id] });
        }
      });
      return slots.slice(0, 6);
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
          <span class="ico-wrap">${CF.Icons.svg(slot.icon, 20)}</span>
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

    updateActionFAB(target, activeChore) {
      const fab = $('action-fab');
      const hidden = this.modalOpen || this.dialogueOpen || (CF.State.data.fishing && CF.State.data.fishing.active) || (!target && !activeChore);
      if (hidden) {
        fab.classList.add('hidden');
        return;
      }
      fab.classList.remove('hidden');
      const src = activeChore || target;
      const icoName = src.tool || src.icon || 'hand';
      if (fab.dataset.ico !== icoName) {
        fab.dataset.ico = icoName;
        $('action-fab-icon').innerHTML = CF.Icons.svg(icoName, 26);
      }
      $('action-fab-label').textContent = src.shortLabel || '互動';

      // Animate radial SVG progress ring during tactile chores!
      const ring = $('fab-ring-progress');
      const prog = activeChore ? activeChore.progress : 0;
      ring.style.strokeDashoffset = String(220 * (1 - prog));
    },

    // Authentic Typewriter NPC Dialogue Box with Portrait & Choices
    openDialogue(speakerId, speakerName, text, choices) {
      this.closeDrawer();
      this.dialogueOpen = true;
      $('dialogue-box').classList.remove('hidden');
      $('action-fab').classList.add('hidden');
      $('hud-bottom').classList.add('hidden');
      $('dialogue-portrait').innerHTML = CF.Icons.portraitHTML(speakerId);
      $('dialogue-speaker').textContent = speakerName;

      const textEl = $('dialogue-text');
      const choicesEl = $('dialogue-choices');
      textEl.textContent = '';
      choicesEl.innerHTML = '';

      if (this.typeTimer) clearInterval(this.typeTimer);
      let i = 0;
      this.typeTimer = setInterval(() => {
        if (i < text.length) {
          textEl.textContent += text[i];
          if (i % 3 === 0) CF.Audio.play('blip');
          i++;
        } else {
          clearInterval(this.typeTimer);
          this.typeTimer = null;
        }
      }, 22);

      const list = choices && choices.length ? choices : [{ label: '知道了', primary: true, onClick: () => this.closeDialogue() }];
      list.forEach((ch) => {
        const btn = document.createElement('button');
        btn.className = ch.primary ? 'btn-small' : 'btn-small buy';
        btn.textContent = ch.label;
        btn.addEventListener('click', () => {
          if (this.typeTimer) { clearInterval(this.typeTimer); this.typeTimer = null; textEl.textContent = text; }
          CF.Audio.play('ui');
          ch.onClick();
        });
        choicesEl.appendChild(btn);
      });
    },

    closeDialogue() {
      if (this.typeTimer) { clearInterval(this.typeTimer); this.typeTimer = null; }
      this.dialogueOpen = false;
      $('dialogue-box').classList.add('hidden');
      $('hud-bottom').classList.remove('hidden');
      this.refreshHUD();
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

    openModal(title, iconName, tabs, activeTab) {
      this.closeDrawer();
      this.modalOpen = true;
      $('modal-title').textContent = title;
      $('modal-icon').innerHTML = CF.Icons.svg(iconName || 'book', 18);
      $('modal-backdrop').classList.remove('hidden');
      $('action-fab').classList.add('hidden');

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
      this.toast(`享用 ${it.name}，恢復 +${it.stamina} 體力`);
      CF.Game.spawnFloatingText(`+${it.stamina} 體力`, CF.State.data.player.x, CF.State.data.player.y - 30, '#8ee06c');
      this.refreshHUD();
      this.renderQuickbar();
      CF.State.save();
    },

    openBag() {
      CF.Audio.play('ui');
      this.openModal('行囊背包', 'bag');
      const body = $('modal-body');
      const entries = Object.entries(CF.State.data.inventory).filter(([, qty]) => qty > 0);
      if (!entries.length) {
        body.innerHTML = '<div class="section-note">行囊裡目前沒有物品，到庭院割草或採集山菜吧！</div>';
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
            <div class="item-icon-box">${CF.Icons.svg(it.icon, 22)}</div>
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

    openStoneMill() {
      CF.Audio.play('ui');
      this.openModal('土間脫穀石臼', 'mill');
      const body = $('modal-body');
      const paddy = CF.State.getCount('rice');
      body.innerHTML = `
        <div class="section-note">將農田收成的「帶殼稻穗」放入石臼細細脫穀碾磨，就能得到散發清香的「越光白米」，拿去竈門做成飯糰與月見糰子！</div>
        <div class="item-card">
          <div class="item-info">
            <div class="item-icon-box">${CF.Icons.svg('rice_white', 24)}</div>
            <div>
              <div class="item-title">脫穀碾製：越光白米</div>
              <div class="item-desc">消耗 1 束帶殼稻穗 → 產出 2 份越光白米</div>
              <div class="item-meta">持有帶殼稻穗：${paddy}</div>
            </div>
          </div>
          <button id="btn-mill-rice" class="btn-small" ${paddy < 1 ? 'disabled' : ''}>轉動石臼</button>
        </div>
      `;
      $('btn-mill-rice').addEventListener('click', () => {
        if (CF.State.getCount('rice') < 1) return;
        CF.State.addItem('rice', -1);
        CF.State.addItem('white_rice', 2);
        CF.Audio.play('mill');
        this.toast('脫穀完成！獲得 2 份晶瑩「越光白米」');
        CF.State.save();
        this.openStoneMill();
      });
    },

    openCooking() {
      CF.Audio.play('ui');
      this.openModal('竈門與圍爐裏料理', 'cook');
      const body = $('modal-body');
      const s = CF.State.data;
      const month = CF.MONTHS[s.monthIndex];
      body.innerHTML = '<div class="section-note">土間竈門與和室圍爐裏炭火正旺。使用親手收成與脫穀的食材烹煮溫熱鄉土料理！</div>';
      const grid = document.createElement('div');
      grid.className = 'grid-list';

      CF.COOK_RECIPES.forEach((rec) => {
        const out = CF.ITEMS[rec.output];
        const reqParts = Object.entries(rec.ingredients).map(([ingId, qty]) => `${CF.ITEMS[ingId].name} ${CF.State.getCount(ingId)}/${qty}`);
        const canCook = Object.entries(rec.ingredients).every(([ingId, qty]) => CF.State.getCount(ingId) >= qty);
        const card = document.createElement('div');
        card.className = 'item-card';
        card.innerHTML = `
          <div class="item-info">
            <div class="item-icon-box">${CF.Icons.svg(out.icon, 22)}</div>
            <div>
              <div class="item-title">${rec.name}</div>
              <div class="item-desc">${rec.desc}</div>
              <div class="item-meta">食材：${reqParts.join('、')}</div>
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
          s.stats.dishesCooked += 1;
          CF.Audio.play('cook');
          this.toast(`烹煮完成：${rec.name}`);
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
      this.openModal('木工作業台 DIY 製作', 'hammer');
      const body = $('modal-body');
      const s = CF.State.data;
      body.innerHTML = '<div class="section-note">在土間作業台親手釘製犬小屋、青竹鹿威し、季節擺飾與復古底片相機！</div>';
      const grid = document.createElement('div');
      grid.className = 'grid-list';

      CF.CRAFT_RECIPES.forEach((rec) => {
        const owned = !!s.crafted[rec.flag];
        const reqParts = Object.entries(rec.req).map(([id, qty]) => `${CF.ITEMS[id].name} ${CF.State.getCount(id)}/${qty}`);
        const canCraft = !owned && Object.entries(rec.req).every(([id, qty]) => CF.State.getCount(id) >= qty);
        const card = document.createElement('div');
        card.className = 'item-card' + (owned ? ' done' : '');
        card.innerHTML = `
          <div class="item-info">
            <div class="item-icon-box">${CF.Icons.svg(rec.icon, 22)}</div>
            <div>
              <div class="item-title">${rec.name}</div>
              <div class="item-desc">${rec.desc}</div>
              <div class="item-meta">${owned ? '已親手製作完成' : `材料：${reqParts.join('、')}`}</div>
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
          this.toast(`親手完成了「${rec.name}」`);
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
        { id: 'buy', label: '購買種子與道具', onClick: () => this.openShop('buy') },
        { id: 'sell', label: '出售農漁獲與寫真', onClick: () => this.openShop('sell') }
      ];
      this.openModal(tab === 'buy' ? '駄菓子屋婆婆的雜貨舖' : '行商大叔收購攤', 'shop', tabs, tab);
      const body = $('modal-body');
      const s = CF.State.data;
      const month = CF.MONTHS[s.monthIndex];

      if (tab === 'buy') {
        body.innerHTML = `<div class="section-note">現在是 <strong>${month.num}月（${month.jp}・${month.seasonName}）</strong>，持有銅錢：<strong>${s.coins} 文</strong>。</div>`;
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
                <div class="item-icon-box">${CF.Icons.svg(entry.icon, 22)}</div>
                <div>
                  <div class="item-title">${entry.name}</div>
                  <div class="item-desc">${entry.desc}</div>
                  <div class="item-meta">${owned ? '已擁有' : `${entry.price} 文`}</div>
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
              this.toast(`購得「${entry.name}」`);
              CF.State.save();
              this.refreshHUD();
              this.openShop('buy');
            });
            card.appendChild(btn);
          } else {
            const it = CF.ITEMS[entry.id];
            const inSeason = !it.seasons || it.seasons.includes(month.season);
            const tag = it.seasons ? (inSeason ? '｜當季適種' : '｜非本季') : '';
            card.innerHTML = `
              <div class="item-info">
                <div class="item-icon-box">${CF.Icons.svg(it.icon, 22)}</div>
                <div>
                  <div class="item-title">${it.name}</div>
                  <div class="item-desc">${it.desc}</div>
                  <div class="item-meta">${entry.price} 文${tag}</div>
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
              this.toast(`買入 ${it.name}`);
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
        body.innerHTML = `<div class="section-note">把收成的農作、溪魚、昆蟲、山野寫真或料理賣出換取銅錢（目前：<strong>${s.coins} 文</strong>）。</div>`;
        const sellables = Object.entries(s.inventory).filter(([id, qty]) => {
          const it = CF.ITEMS[id];
          return qty > 0 && it && it.sell && it.category !== 'seed';
        });
        if (!sellables.length) {
          body.innerHTML += '<div class="section-note">行囊中暫時沒有可出售的物產。</div>';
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
              <div class="item-icon-box">${CF.Icons.svg(it.icon, 22)}</div>
              <div>
                <div class="item-title">${it.name} × ${qty}</div>
                <div class="item-desc">收購單價 ${it.sell} 文</div>
              </div>
            </div>
          `;
          const wrap = document.createElement('div');
          wrap.style.display = 'flex';
          wrap.style.gap = '6px';
          wrap.style.flexShrink = '0';

          const btn = document.createElement('button');
          btn.className = 'btn-small sell';
          btn.textContent = `賣 1 個`;
          btn.addEventListener('click', () => {
            CF.State.addItem(id, -1);
            s.coins += it.sell;
            CF.Audio.play('coin');
            this.toast(`售出 ${it.name}，獲得 ${it.sell} 文`);
            CF.State.save();
            this.refreshHUD();
            this.renderQuickbar();
            this.openShop('sell');
          });
          wrap.appendChild(btn);

          if (qty > 1) {
            const btnAll = document.createElement('button');
            btnAll.className = 'btn-small';
            btnAll.textContent = `全賣 (+${it.sell * qty})`;
            btnAll.addEventListener('click', () => {
              CF.State.addItem(id, -qty);
              s.coins += it.sell * qty;
              CF.Audio.play('coin');
              this.toast(`售出 ${qty} 個 ${it.name}，獲得 ${it.sell * qty} 文`);
              CF.State.save();
              this.refreshHUD();
              this.renderQuickbar();
              this.openShop('sell');
            });
            wrap.appendChild(btnAll);
          }
          card.appendChild(wrap);
          grid.appendChild(card);
        });
        body.appendChild(grid);
      }
    },

    openVillageQuests() {
      CF.Audio.play('ui');
      this.openModal('青葉村振興委託', 'book');
      const body = $('modal-body');
      const s = CF.State.data;
      const tasks = [
        { id: 'v_bridge', title: '修復通往青葉村的木橋', done: s.restorations.repair_bridge, reward: 80, desc: '讓古民家與青葉村重新連結起來！' },
        { id: 'v_house', title: '修繕古民家破洞屋頂與障子', done: s.restorations.repair_house, reward: 95, desc: '讓百年古民家重新遮風擋雨！' },
        { id: 'v_shrine', title: '整理山丘稻荷神社', done: s.restorations.restore_shrine, reward: 90, desc: '祈求青葉村四季風調雨順。' },
        { id: 'v_pond', title: '整修庭院錦鯉池', done: s.restorations.restore_pond, reward: 100, desc: '打造典雅的日式山水池塘。' },
        { id: 'v_festival', title: '參加八月夏祭夜空煙火大會', done: !!s.eventsCompleted.m08_festival, reward: 120, desc: '八月造訪南岸廣場欣賞夏夜煙火！' }
      ];
      body.innerHTML = '<div class="section-note">完成青葉村與古民家振興目標後，即可向村長領取振興謝禮！</div>';
      const grid = document.createElement('div');
      grid.className = 'grid-list';
      tasks.forEach((tk) => {
        const claimed = !!s.villageRewardsClaimed[tk.id];
        const card = document.createElement('div');
        card.className = 'item-card' + (claimed ? ' done' : '');
        card.innerHTML = `
          <div class="item-info">
            <div class="item-icon-box">${CF.Icons.svg(claimed ? 'sakura' : 'coin', 20)}</div>
            <div>
              <div class="item-title">${tk.title}</div>
              <div class="item-desc">${tk.desc}</div>
              <div class="item-meta">振興謝禮：${tk.reward} 文</div>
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
          this.toast(`領取村長謝禮 +${tk.reward} 文`);
          CF.State.save();
          this.refreshHUD();
          this.openVillageQuests();
        });
        card.appendChild(btn);
        grid.appendChild(card);
      });
      body.appendChild(grid);
    },

    openJournal(tab = 'calendar') {
      CF.Audio.play('ui');
      const tabs = [
        { id: 'calendar', label: '十二月年中行事', onClick: () => this.openJournal('calendar') },
        { id: 'restorations', label: '古民家整修進度', onClick: () => this.openJournal('restorations') },
        { id: 'dex', label: '田園與寫真圖鑑', onClick: () => this.openJournal('dex') }
      ];
      this.openModal('青葉村・田園手帳', 'calendar', tabs, tab);
      const body = $('modal-body');
      const s = CF.State.data;

      if (tab === 'calendar') {
        const doneCount = CF.MONTHS.filter((m) => s.eventsCompleted[m.eventId]).length;
        const curNum = CF.MONTHS[s.monthIndex].num;
        body.innerHTML = `<div class="progress-row"><span>一年十二個月・年中行事</span><span>${doneCount} / 12</span></div>`;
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
              <div class="item-icon-box">${CF.Icons.svg(m.icon, 20)}</div>
              <div>
                <div class="item-title">${m.eventName}${isNow ? '（本月）' : ''}${done ? ' ✓' : ''}</div>
                <div class="item-desc">${m.eventDesc}</div>
              </div>
            </div>
          `;
          grid.appendChild(card);
        });
        body.appendChild(grid);
      } else if (tab === 'restorations') {
        const doneCount = CF.RESTORATIONS.filter((r) => s.restorations[r.id]).length;
        body.innerHTML = `<div class="progress-row"><span>古民家復興里程碑</span><span>${doneCount} / ${CF.RESTORATIONS.length}</span></div>`;
        const grid = document.createElement('div');
        grid.className = 'grid-list';
        CF.RESTORATIONS.forEach((r) => {
          const done = !!s.restorations[r.id];
          const card = document.createElement('div');
          card.className = 'item-card' + (done ? ' done' : '');
          card.innerHTML = `
            <div class="item-info">
              <div class="item-icon-box">${CF.Icons.svg(r.icon, 20)}</div>
              <div>
                <div class="item-title">${r.name}${done ? ' ✓' : ''}</div>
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
        body.innerHTML = `<div class="progress-row"><span>物產・溪魚・昆蟲・野鳥寫真與料理</span><span>${found} / ${allItems.length}</span></div>`;
        const grid = document.createElement('div');
        grid.className = 'grid-list';
        allItems.forEach((it) => {
          const ok = !!s.discovered[it.id];
          const card = document.createElement('div');
          card.className = 'item-card' + (ok ? ' done' : '');
          card.innerHTML = `
            <div class="item-info">
              <div class="item-icon-box">${CF.Icons.svg(ok ? it.icon : 'book', 20)}</div>
              <div>
                <div class="item-title">${ok ? it.name : '尚未發現'}</div>
                <div class="item-desc">${ok ? it.desc : '繼續在四季探索農耕、垂釣、捕蟲、攝影與料理吧。'}</div>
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
      this.openModal('青葉村・全區地圖', 'map');
      const body = $('modal-body');
      const s = CF.State.data;
      const pxPct = ((s.player.x / (CF.MAP_W * CF.TILE)) * 100).toFixed(1);
      const pyPct = ((s.player.y / (CF.MAP_H * CF.TILE)) * 100).toFixed(1);

      body.innerHTML = `
        <div class="section-note">六大連通山村區域，紅標為你目前位置：</div>
        <div style="position:relative; width:100%; height:290px; background:linear-gradient(180deg,#598249 0%,#6da150 58%,#428db0 60%,#428db0 71%,#709954 73%,#618a4a 100%); border:3px solid #432c1d; border-radius:10px; overflow:hidden; font-size:11px; font-weight:800; color:#fff9eb; text-shadow:0 1px 3px rgba(0,0,0,0.85);">
          <div style="position:absolute; left:6%; top:14%; background:rgba(42,29,20,0.62); padding:2px 6px; border-radius:4px;">稻荷神社・梵鐘樓</div>
          <div style="position:absolute; left:36%; top:24%; background:rgba(42,29,20,0.62); padding:2px 6px; border-radius:4px;">古民家（土間・圍爐）</div>
          <div style="position:absolute; left:72%; top:24%; background:rgba(42,29,20,0.62); padding:2px 6px; border-radius:4px;">東山竹林與神木</div>
          <div style="position:absolute; left:24%; top:46%; background:rgba(42,29,20,0.62); padding:2px 6px; border-radius:4px;">農田・古井・錦鯉池</div>
          <div style="position:absolute; left:24%; top:62%; background:rgba(42,29,20,0.62); padding:2px 6px; border-radius:4px;">清溪釣魚點</div>
          <div style="position:absolute; left:46%; top:62%; background:rgba(42,29,20,0.62); padding:2px 6px; border-radius:4px;">村橋${s.restorations.repair_bridge ? '（已通）' : '（待修）'}</div>
          <div style="position:absolute; left:24%; top:80%; background:rgba(42,29,20,0.62); padding:2px 6px; border-radius:4px;">駄菓子屋婆婆</div>
          <div style="position:absolute; left:54%; top:80%; background:rgba(42,29,20,0.62); padding:2px 6px; border-radius:4px;">村長家與行商</div>
          <div style="position:absolute; left:75%; top:80%; background:rgba(42,29,20,0.62); padding:2px 6px; border-radius:4px;">夏祭煙火廣場</div>
          <div style="position:absolute; left:${pxPct}%; top:${pyPct}%; transform:translate(-50%,-115%); z-index:5; display:flex; flex-direction:column; align-items:center;">
            <span style="background:#b83d2e; color:#fff; font-size:10px; padding:1px 6px; border-radius:999px; border:1.5px solid #fff; margin-bottom:2px;">你</span>
            <span style="width:11px; height:11px; background:#e04132; border:2px solid #fff; border-radius:50%; box-shadow:0 0 8px #000;"></span>
          </div>
        </div>
      `;
    },

    openOmikujiResult(result) {
      this.openModal('稻荷神社・御神籤', 'shrine');
      const body = $('modal-body');
      body.innerHTML = `
        <div class="sleep-box">
          <div style="display:inline-block; padding:8px 28px; border:3px solid ${result.color}; color:${result.color}; background:#fffdf7; border-radius:8px; font-size:34px; font-weight:900; letter-spacing:6px;">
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
      this.openModal('鋪床就寢・迎接下個月', 'sleep');
      const s = CF.State.data;
      const cur = CF.MONTHS[s.monthIndex];
      const next = CF.MONTHS[(s.monthIndex + 1) % CF.MONTHS.length];
      const body = $('modal-body');
      body.innerHTML = `
        <div class="sleep-box">
          <div style="margin-bottom:6px">${CF.Icons.svg('sleep', 42)}</div>
          <p>
            現在是 <strong>第 ${s.year} 年・${cur.num}月（${cur.jp}）</strong>。<br/>
            就寢後將<strong>恢復全部體力</strong>，已澆水的農作物會在夜間成長。<br/>
            <strong>明早將迎來【${next.num}月（${next.jp}）${next.title}】！</strong>
          </p>
          <div class="sleep-actions">
            <button id="btn-confirm-sleep" class="btn-primary">晚安，睡到下個月</button>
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
      this.openModal('山居歲月・操作指南', 'book');
      const body = $('modal-body');
      body.innerHTML = `
        <div class="section-note">
          <strong>操作方式</strong><br/>
          • <strong>手機觸控</strong>：在畫面左半邊任意滑動即浮現虛擬搖桿（也可點擊地面自動行走）；靠近物件後點擊右下角<strong>圓形動作按鈕</strong>即揮動工具完成勞動！<br/>
          • <strong>電腦鍵盤</strong>：WASD / 方向鍵移動、空白鍵 / E 執行動作、1–6 切換快捷列、J 年中行事手帳、M 地圖、B 行囊。
        </div>
        <div class="section-note">
          <strong>真實田園工序</strong><br/>
          • <strong>古民家整修</strong>：割草 → 掃除屋內積灰 → 備妥杉木與和紙修繕破洞屋頂與障子 → 土間竈門生火 → 修繕古井與錦鯉池。<br/>
          • <strong>稻米加工</strong>：農田收成「帶殼稻穗」後，走進土間使用<strong>石臼脫穀</strong>成「越光白米」，再於竈門捏製飯糰與月見糰子！<br/>
          • <strong>青葉村探索</strong>：用 3 份杉木修好南側斷橋，拜訪駄菓子屋婆婆、行商大叔、村長、三花貓與八月夏祭煙火廣場！
        </div>
        <div style="text-align:right; margin-top:10px;">
          <button id="btn-reset-save" class="btn-danger">清除存檔重新開始</button>
        </div>
      `;
      $('btn-reset-save').addEventListener('click', () => {
        CF.State.clearSave();
        this.closeModal();
        CF.Game.startNewGame();
        this.toast('已重新展開古民家新生活');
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
        status.textContent = '魚上鉤了！看準綠區按下收竿！';
        status.classList.add('bite');
      }
    }
  };

  CF.UI = UI;
})(window.ChillFarmer);
