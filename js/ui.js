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
    _modalRaf: null,
    _hudCache: {},
    _fabCache: {},

    init() {
      // Populate all bespoke 16-bit pixel icons (zero emojis!)
      $('title-crest').innerHTML = CF.Icons.svg('shrine', 28);
      $('ico-heart').innerHTML = CF.Icons.svg('heart', 18);
      $('ico-water').innerHTML = CF.Icons.svg('water', 18);
      $('ico-coin').innerHTML = CF.Icons.svg('coin', 18);

      document.querySelectorAll('.bnav-btn').forEach((btn) => {
        const ico = btn.dataset.icon;
        btn.innerHTML = `${CF.Icons.svg(ico, 22)}<span>${btn.textContent}</span>`;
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

      $('btn-journal').addEventListener('click', () => {
        const hasReward = CF.State.data && CF.State.getUnclaimedVillageQuests().length > 0;
        this.openJournal(hasReward ? 'village' : 'calendar');
      });
      $('btn-bag').addEventListener('click', () => this.openBag());
      $('btn-map').addEventListener('click', () => this.openMap());
      $('btn-help').addEventListener('click', () => this.openHelp());
      $('btn-sound').addEventListener('click', () => {
        CF.Audio.unlock();
        this.openAudioSettings();
      });
      this.updateSoundButtonLabel();

      $('quest-ribbon').addEventListener('click', () => {
        const hasReward = CF.State.data && CF.State.getUnclaimedVillageQuests().length > 0;
        this.openJournal(hasReward ? 'village' : 'restorations');
      });
      $('hud-date-pill').addEventListener('click', () => this.openJournal('calendar'));

      $('modal-close').addEventListener('click', () => this.closeModal());
      $('modal-backdrop').addEventListener('click', (e) => {
        if (e.target === $('modal-backdrop')) this.closeModal();
      });

      $('action-fab').addEventListener('click', () => {
        CF.Audio.unlock();
        const isFishing = CF.State.data && CF.State.data.fishing && CF.State.data.fishing.active;
        if (!this.modalOpen && !this.dialogueOpen && !isFishing) CF.Game.triggerPrimaryAction();
      });

      $('btn-fish-reel').addEventListener('click', () => CF.Game.handleFishingPress());
      $('btn-fish-cancel').addEventListener('click', () => CF.Game.cancelFishing());
      if ($('btn-fish-cancel-2')) $('btn-fish-cancel-2').addEventListener('click', () => CF.Game.cancelFishing());
      if ($('fish-treasure-ico')) $('fish-treasure-ico').innerHTML = CF.Icons.svg('treasure', 22);
      if ($('fish-target-ico')) $('fish-target-ico').innerHTML = CF.Icons.svg('fish', 24);
      const holdBtn = $('btn-fish-hold');
      if (holdBtn) {
        holdBtn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          CF.Audio.unlock();
          CF.Game.fishHolding = true;
          holdBtn.classList.add('pressed');
          try { holdBtn.setPointerCapture(e.pointerId); } catch (err) {}
        });
        const releaseHold = () => {
          CF.Game.fishHolding = false;
          holdBtn.classList.remove('pressed');
        };
        holdBtn.addEventListener('pointerup', releaseHold);
        holdBtn.addEventListener('pointercancel', releaseHold);
        holdBtn.addEventListener('pointerleave', releaseHold);
      }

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

    toggleDrawer() {},
    closeDrawer() {},

    showGameHUD() {
      this._hudCache = {};
      this._fabCache = {};
      $('title-screen').classList.add('hidden');
      $('story-overlay').classList.add('hidden');
      $('hud-top').classList.remove('hidden');
      $('hud-bottom').classList.remove('hidden');
      if ($('bottom-nav')) $('bottom-nav').classList.remove('hidden');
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
      const c = this._hudCache;

      if (c.seasonIcon !== month.icon) {
        c.seasonIcon = month.icon;
        $('hud-season-icon').dataset.ico = month.icon;
        $('hud-season-icon').innerHTML = CF.Icons.svg(month.icon, 22);
      }
      if (c.weatherIcon !== wMeta.icon) {
        c.weatherIcon = wMeta.icon;
        $('hud-weather-icon').dataset.ico = wMeta.icon;
        $('hud-weather-icon').innerHTML = CF.Icons.svg(wMeta.icon, 14);
      }

      const dayLabel = (CF.DAY_PARTS && CF.DAY_PARTS[s.dayPart || 1]) || '上旬';
      const dateStr = `第 ${s.year} 年・${month.num}月${dayLabel} ${month.jp}`;
      if (c.dateStr !== dateStr) { c.dateStr = dateStr; $('hud-date').textContent = dateStr; }

      const timeStr = this.formatTime(s.timeMinutes);
      if (c.timeStr !== timeStr) { c.timeStr = timeStr; $('hud-time').textContent = timeStr; }

      if (c.weatherLabel !== wMeta.label) { c.weatherLabel = wMeta.label; $('hud-weather').textContent = wMeta.label; }
      if (c.coins !== s.coins) { c.coins = s.coins; $('hud-coins').textContent = s.coins; }

      const sp = Math.round((s.stamina / s.maxStamina) * 100);
      if (c.stamina !== s.stamina || c.sp !== sp) {
        c.stamina = s.stamina;
        c.sp = sp;
        const sFill = $('hud-stamina-fill');
        sFill.style.width = `${sp}%`;
        sFill.classList.toggle('low', sp <= 25);
        $('hud-stamina-text').textContent = s.stamina;
      }

      const wp = Math.round((s.water / s.maxWater) * 100);
      if (c.water !== s.water || c.wp !== wp) {
        c.water = s.water;
        c.wp = wp;
        $('hud-water-fill').style.width = `${wp}%`;
        $('hud-water-text').textContent = s.water;
      }

      const obj = CF.State.getObjectiveInfo();
      const questTitle = obj.shortTitle || obj.text;
      if (c.questTitle !== questTitle) { c.questTitle = questTitle; $('quest-text').textContent = questTitle; }
      const questBadge = obj.badge || '';
      if (c.questBadge !== questBadge && $('quest-badge')) {
        c.questBadge = questBadge;
        $('quest-badge').textContent = questBadge;
      }
      if (c.rewardReady !== obj.isRewardReady) {
        c.rewardReady = obj.isRewardReady;
        $('quest-ribbon').classList.toggle('reward-ready', !!obj.isRewardReady);
        if ($('quest-seal')) $('quest-seal').textContent = obj.isRewardReady ? '賞' : '務';
        if ($('btn-journal')) $('btn-journal').classList.toggle('has-badge', !!obj.isRewardReady);
      }

      // Update Region Tag (scene-aware!)
      let area = '古民家庭院';
      if (s.scene === 'house') {
        const tier = s.homeTier || 1;
        const tLabel = tier >= 3 ? '職人雅居' : tier >= 2 ? '溫馨古民家' : '老舊古民家';
        area = `古民家屋內・Lv.${tier} ${tLabel}`;
      } else {
        const px = s.player.x / CF.TILE;
        const py = s.player.y / CF.TILE;
        if (px <= 14 && py <= 13) area = '山丘稻荷神社與鐘樓';
        else if (px >= 34 && py <= 22) area = '東山竹林與神木林';
        else if (py >= 29 && px >= 35) area = '夏祭廣場與展望台';
        else if (py >= 29) area = '青葉村・駄菓子屋';
        else if (py >= 22) area = '清溪河畔與村橋';
        else if (px >= 12 && px <= 20 && py >= 16 && py <= 21) area = '庭院農田';
      }
      if (c.area !== area) { c.area = area; $('area-badge').textContent = area; }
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
      const hintEl = $('fab-target-hint');
      const fc = this._fabCache;
      const hidden = this.modalOpen || this.dialogueOpen || (CF.State.data.fishing && CF.State.data.fishing.active) || (!target && !activeChore);
      if (hidden) {
        if (fc.hidden !== true) {
          fc.hidden = true;
          fab.classList.add('hidden');
          if (hintEl) hintEl.classList.add('hidden');
        }
        return;
      }
      if (fc.hidden !== false) { fc.hidden = false; fab.classList.remove('hidden'); }
      const src = activeChore || target;
      const icoName = src.tool || src.icon || 'hand';
      if (fc.ico !== icoName) {
        fc.ico = icoName;
        fab.dataset.ico = icoName;
        $('action-fab-icon').innerHTML = CF.Icons.svg(icoName, 26);
      }
      const lbl = src.shortLabel || '互動';
      if (fc.label !== lbl) {
        fc.label = lbl;
        $('action-fab-label').textContent = lbl;
      }
      if (hintEl) {
        const hintText = activeChore ? `${activeChore.shortLabel}…` : (target && target.hint ? target.hint : '');
        if (fc.hint !== hintText) {
          fc.hint = hintText;
          hintEl.textContent = hintText;
        }
        hintEl.classList.toggle('hidden', !hintText);
      }

      // Animate radial SVG progress ring during tactile chores (dirty-checked!)
      const prog = activeChore ? Math.round(activeChore.progress * 100) / 100 : 0;
      if (fc.prog !== prog) {
        fc.prog = prog;
        $('fab-ring-progress').style.strokeDashoffset = String(220 * (1 - prog));
      }
    },

    // Authentic Typewriter NPC Dialogue Box with Portrait & Choices
    openDialogue(speakerId, speakerName, text, choices) {
      this.closeDrawer();
      this.dialogueOpen = true;
      $('dialogue-box').classList.remove('hidden');
      $('action-fab').classList.add('hidden');
      if ($('fab-target-hint')) $('fab-target-hint').classList.add('hidden');
      $('hud-bottom').classList.add('hidden');
      if ($('bottom-nav')) $('bottom-nav').classList.add('hidden');
      $('area-badge').classList.add('hidden');
      this._fabCache.hidden = true;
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
      if ($('bottom-nav')) $('bottom-nav').classList.remove('hidden');
      $('area-badge').classList.remove('hidden');
      this.refreshHUD();
    },

    preserveScroll(renderFn) {
      const body = $('modal-body');
      const prevTop = body ? body.scrollTop : 0;
      renderFn();
      if (body) body.scrollTop = prevTop;
    },

    updateSoundButtonLabel() {
      const btn = $('btn-sound');
      if (!btn) return;
      const on = CF.Audio.isEnabled();
      btn.innerHTML = `${CF.Icons.svg(on ? 'sound_on' : 'sound_off', 22)}<span>${on ? '音效' : '靜音'}</span>`;
    },

    openAudioSettings() {
      CF.Audio.play('ui');
      this.openModal('環境音景與音量設定', CF.Audio.isEnabled() ? 'sound_on' : 'sound_off');
      const body = $('modal-body');
      const on = CF.Audio.isEnabled();
      const bgmPct = Math.round(CF.Audio.getBgmVolume() * 100);
      const sfxPct = Math.round(CF.Audio.getSfxVolume() * 100);
      body.innerHTML = `
        <div class="section-note">自由調整四季五聲主旋律、溪水雨聲爐火環境音景與農耕互動音效的音量（自動儲存偏好）。</div>
        <div class="audio-row">
          <label>整體音訊</label>
          <button id="btn-audio-master" class="btn-small ${on ? '' : 'sell'}">${on ? '已開啟（點此靜音）' : '已靜音（點此開啟）'}</button>
        </div>
        <div class="audio-row">
          <label for="slider-bgm">音樂與環境音</label>
          <input id="slider-bgm" class="audio-slider" type="range" min="0" max="100" value="${bgmPct}" />
          <span id="val-bgm" class="audio-val">${bgmPct}%</span>
        </div>
        <div class="audio-row">
          <label for="slider-sfx">互動與工具音效</label>
          <input id="slider-sfx" class="audio-slider" type="range" min="0" max="100" value="${sfxPct}" />
          <span id="val-sfx" class="audio-val">${sfxPct}%</span>
        </div>
        <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:10px;">
          <button id="btn-audio-test" class="btn-secondary">試聽清脆風鈴</button>
          <button id="btn-audio-done" class="btn-primary small-btn">完成</button>
        </div>
      `;
      $('btn-audio-master').addEventListener('click', () => {
        CF.Audio.toggle();
        this.updateSoundButtonLabel();
        this.openAudioSettings();
      });
      $('slider-bgm').addEventListener('input', (e) => {
        const v = Number(e.target.value);
        $('val-bgm').textContent = `${v}%`;
        CF.Audio.setBgmVolume(v / 100);
      });
      $('slider-sfx').addEventListener('input', (e) => {
        const v = Number(e.target.value);
        $('val-sfx').textContent = `${v}%`;
        CF.Audio.setSfxVolume(v / 100);
      });
      $('btn-audio-test').addEventListener('click', () => CF.Audio.play('bell'));
      $('btn-audio-done').addEventListener('click', () => this.closeModal());
    },

    openTanabataWish() {
      CF.Audio.play('ui');
      this.openModal('七夕許願短冊', 'bamboo');
      const body = $('modal-body');
      const s = CF.State.data;
      const doneWish = s.tanabataWish;
      body.innerHTML = `<div class="section-note">${doneWish ? '今年已將短冊高掛在七夕竹枝上，微風正輕輕搖曳著你的心願！' : '挑選一張五色短冊寫下今年夏天的心願，掛上七夕竹枝獲得四季祝福！'}</div>`;
      const grid = document.createElement('div');
      grid.className = 'grid-list';
      CF.TANABATA_WISHES.forEach((w) => {
        const picked = doneWish === w.id;
        const card = document.createElement('div');
        card.className = 'item-card' + (picked ? ' done' : '');
        card.innerHTML = `
          <div class="item-info">
            <div class="item-icon-box" style="background:${w.color}; border-color:#432c1d;">${CF.Icons.svg('bamboo', 20)}</div>
            <div>
              <div class="item-title">${w.title}${picked ? '（已掛上）' : ''}</div>
              <div class="item-desc">${w.desc}</div>
            </div>
          </div>
        `;
        const btn = document.createElement('button');
        btn.className = 'btn-small';
        btn.textContent = picked ? '已許願' : doneWish ? '明年再許' : '掛上短冊';
        btn.disabled = !!doneWish;
        btn.addEventListener('click', () => {
          s.tanabataWish = w.id;
          s.coins += w.bonusCoins;
          CF.Audio.play('restore');
          CF.State.completeEvent('m07_tanabata');
          this.toast(`已將「${w.title}」短冊掛上七夕竹！（獲得 +${w.bonusCoins} 文祝福）`);
          CF.State.save();
          this.refreshHUD();
          this.openTanabataWish();
        });
        card.appendChild(btn);
        grid.appendChild(card);
      });
      body.appendChild(grid);
    },

    openCameraViewfinder(subject) {
      CF.Audio.play('ui');
      this.openModal(`復古底片相機・${subject.name}`, 'camera');
      const body = $('modal-body');
      const s = CF.State.data;
      const month = CF.MONTHS[s.monthIndex];

      body.innerHTML = `
        <div class="section-note">等「<strong>${subject.name}</strong>」移動到中央金色對焦框內時按下快門，拍出珍藏寫真！</div>
        <div class="minigame-canvas-wrap">
          <canvas id="cam-vf-canvas" class="minigame-canvas" width="480" height="270"></canvas>
        </div>
        <div style="display:flex; justify-content:center; gap:10px;">
          <button id="btn-cam-shutter" class="btn-primary">按下快門（拍攝）</button>
          <button id="btn-cam-cancel" class="btn-secondary">收起相機</button>
        </div>
      `;

      const cv = $('cam-vf-canvas');
      const ctx = cv.getContext('2d');
      const W = cv.width, H = cv.height;
      let t = 0;
      let lastTs = performance.now();
      let sx = W * 0.5, sy = H * 0.5;
      const spriteImg = new Image();
      if (subject.spritePath) spriteImg.src = subject.spritePath + '?v=17';

      const drawFrame = (now) => {
        if (!this.modalOpen || !$('cam-vf-canvas')) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;
        t += dt * 1.5;
        sx = W * 0.5 + Math.sin(t * 1.45) * 125;
        sy = H * 0.5 + Math.cos(t * 1.05) * 44;

        // Scenic Japanese seasonal backdrop
        const bgTop = month.season === 'winter' ? '#b8d0de' : month.season === 'autumn' ? '#e3b588' : '#a8d6e8';
        const bgBot = month.grass[0];
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, bgTop);
        grad.addColorStop(0.55, '#d8e6cc');
        grad.addColorStop(0.56, bgBot);
        grad.addColorStop(1, month.grass[3]);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        // Subject sprite scaled crisply in viewfinder
        ctx.imageSmoothingEnabled = false;
        if (spriteImg.complete && spriteImg.naturalWidth > 0) {
          const sw = 88;
          const sh = Math.round(spriteImg.naturalHeight * (sw / spriteImg.naturalWidth));
          ctx.fillStyle = 'rgba(20, 26, 18, 0.25)';
          ctx.beginPath(); ctx.ellipse(sx, sy + sh * 0.42, 30, 10, 0, 0, Math.PI * 2); ctx.fill();
          ctx.drawImage(spriteImg, Math.round(sx - sw / 2), Math.round(sy - sh / 2), sw, sh);
        } else {
          ctx.fillStyle = '#5c8bd6';
          ctx.beginPath(); ctx.arc(sx, sy, 26, 0, Math.PI * 2); ctx.fill();
        }

        // Rule-of-thirds viewfinder grid & center focus brackets
        ctx.strokeStyle = 'rgba(255, 252, 240, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(W / 3, 0); ctx.lineTo(W / 3, H);
        ctx.moveTo((W * 2) / 3, 0); ctx.lineTo((W * 2) / 3, H);
        ctx.moveTo(0, H / 3); ctx.lineTo(W, H / 3);
        ctx.moveTo(0, (H * 2) / 3); ctx.lineTo(W, (H * 2) / 3);
        ctx.stroke();

        const inFocus = Math.hypot(sx - W / 2, sy - H / 2) < 58;
        ctx.strokeStyle = inFocus ? '#f7d154' : 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 3;
        const bx = W / 2 - 58, by = H / 2 - 46, bw = 116, bh = 92;
        // 4 corner brackets
        const cLen = 18;
        ctx.beginPath();
        ctx.moveTo(bx, by + cLen); ctx.lineTo(bx, by); ctx.lineTo(bx + cLen, by);
        ctx.moveTo(bx + bw - cLen, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + cLen);
        ctx.moveTo(bx, by + bh - cLen); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + cLen, by + bh);
        ctx.moveTo(bx + bw - cLen, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by + bh - cLen);
        ctx.stroke();

        // Vintage film HUD text
        ctx.fillStyle = inFocus ? '#ffe57f' : '#fff';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(inFocus ? '● FOCUS LOCK' : '○ TRACKING...', 14, 24);
        ctx.textAlign = 'right';
        ctx.fillText(`Y${s.year} ${month.num}M`, W - 14, 24);

        this._modalRaf = requestAnimationFrame(drawFrame);
      };
      this._modalRaf = requestAnimationFrame(drawFrame);

      $('btn-cam-shutter').addEventListener('click', () => {
        const dist = Math.hypot(sx - W / 2, sy - H / 2);
        const perfect = dist < 58;
        const rating = perfect ? '特寫絕佳' : '構圖清晰';
        this.closeModal();
        CF.Game.completeCameraPhoto(subject, rating, perfect);
      });
      $('btn-cam-cancel').addEventListener('click', () => this.closeModal());
    },

    openGoldfishGame() {
      const s = CF.State.data;
      if (s.stamina < 4) { CF.Game.warnTired(); return; }
      if (s.coins < 15) { this.toast('參加撈金魚屋台需要 15 文入場費！'); return; }
      s.coins -= 15;
      CF.State.spendStamina(4);
      CF.State.save();
      this.refreshHUD();

      CF.Audio.play('ui');
      this.openModal('八月夏祭・撈金魚屋台（金魚すくい）', 'koi');
      const body = $('modal-body');
      let poiHp = 3;
      let caughtCount = 0;
      let rareCaught = false;
      let gameOver = false;
      const canWinRareKoi = !s.dailyFlags.wonFestivalKoi;

      body.innerHTML = `
        <div class="section-note" id="gf-status">入場費 15 文（-4體力），點擊游過的金魚下網撈起！紙網耐久：<strong id="gf-hp">3 / 3</strong>｜已撈獲：<strong id="gf-score">0 / 8</strong> 尾</div>
        <div class="minigame-canvas-wrap">
          <canvas id="gf-canvas" class="minigame-canvas" width="480" height="250"></canvas>
        </div>
        <div style="display:flex; justify-content:center; gap:10px;">
          <button id="btn-gf-close" class="btn-secondary">離開屋台</button>
        </div>
      `;

      const cv = $('gf-canvas');
      const ctx = cv.getContext('2d');
      const W = cv.width, H = cv.height;
      const fishes = [];
      for (let i = 0; i < 8; i++) {
        const isGold = canWinRareKoi && i === 0;
        const isRedKoi = canWinRareKoi && i === 1;
        fishes.push({
          x: 60 + Math.random() * (W - 120),
          y: 40 + Math.random() * (H - 80),
          vx: (Math.random() > 0.5 ? 1 : -1) * (48 + Math.random() * 44),
          vy: (Math.random() - 0.5) * 44,
          col: isGold ? '#f7c531' : isRedKoi ? '#e64732' : (i % 2 === 0 ? '#eb6842' : '#d93d32'),
          rare: isGold ? 'koi_gold' : isRedKoi ? 'koi_red' : null,
          caught: false
        });
      }
      let splash = null;
      let lastTs = performance.now();

      const drawPool = (now) => {
        if (!this.modalOpen || !$('gf-canvas')) return;
        const dt = Math.min(0.05, (now - lastTs) / 1000);
        lastTs = now;

        ctx.fillStyle = '#4794b2';
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = '#754b2a';
        ctx.lineWidth = 10;
        ctx.strokeRect(0, 0, W, H);

        fishes.forEach((f) => {
          if (f.caught) return;
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          if (f.x < 28) { f.x = 28; f.vx = Math.abs(f.vx); }
          if (f.x > W - 28) { f.x = W - 28; f.vx = -Math.abs(f.vx); }
          if (f.y < 28) { f.y = 28; f.vy = Math.abs(f.vy); }
          if (f.y > H - 28) { f.y = H - 28; f.vy = -Math.abs(f.vy); }
          const ang = Math.atan2(f.vy, f.vx);
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(ang);
          ctx.fillStyle = 'rgba(14, 40, 52, 0.25)';
          ctx.beginPath(); ctx.ellipse(-1, 4, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = f.col;
          ctx.beginPath(); ctx.ellipse(0, 0, 12, 5.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff9f0';
          ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-18, -5); ctx.lineTo(-18, 5); ctx.closePath(); ctx.fill();
          if (f.rare) {
            ctx.strokeStyle = '#fff5b8'; ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.restore();
        });

        if (splash) {
          splash.r += dt * 70;
          splash.a -= dt * 2.2;
          if (splash.a <= 0) splash = null;
          else {
            ctx.strokeStyle = `rgba(255, 252, 240, ${splash.a.toFixed(2)})`;
            ctx.lineWidth = 2.5;
            ctx.beginPath(); ctx.arc(splash.x, splash.y, splash.r, 0, Math.PI * 2); ctx.stroke();
          }
        }

        if (!gameOver) this._modalRaf = requestAnimationFrame(drawPool);
      };
      this._modalRaf = requestAnimationFrame(drawPool);

      const scoopAt = (ev) => {
        if (gameOver) return;
        const rect = cv.getBoundingClientRect();
        const mx = (ev.clientX - rect.left) * (W / rect.width);
        const my = (ev.clientY - rect.top) * (H / rect.height);
        splash = { x: mx, y: my, r: 8, a: 1 };
        CF.Audio.play('water');

        const hit = fishes.find((f) => !f.caught && Math.hypot(f.x - mx, f.y - my) < 28);
        if (hit) {
          hit.caught = true;
          caughtCount += 1;
          s.coins += 10;
          if (hit.rare && !rareCaught && !s.dailyFlags.wonFestivalKoi) {
            rareCaught = true;
            s.dailyFlags.wonFestivalKoi = true;
            CF.State.addItem(hit.rare, 1);
            this.toast(`撈起今日頭獎「${CF.ITEMS[hit.rare].name}」！可放流到庭院錦鯉池！`);
          }
          CF.Audio.play('catch');
          CF.State.completeEvent('m08_festival');
          if ($('gf-score')) $('gf-score').textContent = `${caughtCount} / ${fishes.length}`;
          if (fishes.every((f) => f.caught)) {
            gameOver = true;
            s.coins += 25;
            CF.Audio.play('restore');
            if ($('gf-status')) $('gf-status').innerHTML = `大滿貫！池中 <strong>8 尾金魚全數撈起</strong>（總計獎金 ${caughtCount * 10 + 25} 文）！`;
            this.toast('夏祭撈金魚大滿貫！額外獲得屋台老闆賀禮 +25 文！');
          }
          CF.State.save();
          this.refreshHUD();
        } else {
          poiHp -= 1;
          if ($('gf-hp')) $('gf-hp').textContent = `${poiHp} / 3`;
          if (poiHp <= 0) {
            gameOver = true;
            if ($('gf-status')) $('gf-status').innerHTML = `紙網破了！本次撈金魚共收穫 <strong>${caughtCount}</strong> 尾（獲得 ${caughtCount * 10} 文）！`;
            this.toast(`夏祭撈金魚結束！共撈起 ${caughtCount} 尾金魚！`);
          }
        }
      };

      cv.addEventListener('pointerdown', scoopAt);
      $('btn-gf-close').addEventListener('click', () => this.closeModal());
    },

    openSignpost(sg) {
      CF.Audio.play('ui');
      this.openModal(sg.title || '山村指引牌', 'map');
      const body = $('modal-body');
      const lines = (sg.text || '').split('\n').map((l) => `<p style="margin:7px 0; font-size:15.5px; font-weight:700; color:var(--wood-dark); line-height:1.55;">${l}</p>`).join('');
      body.innerHTML = `
        <div class="sleep-box" style="text-align:left; padding:12px 14px; background:var(--paper-card); border:2px solid #cbb796; border-radius:10px;">
          ${lines}
        </div>
        <div style="text-align:center; margin-top:14px;">
          <button id="btn-ok-sign" class="btn-primary small-btn">收起路牌</button>
        </div>
      `;
      $('btn-ok-sign').addEventListener('click', () => this.closeModal());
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
      if (this._modalRaf) { cancelAnimationFrame(this._modalRaf); this._modalRaf = null; }
      this.closeDrawer();
      this.modalOpen = true;
      $('modal-title').textContent = title;
      $('modal-icon').innerHTML = CF.Icons.svg(iconName || 'book', 18);
      $('modal-backdrop').classList.remove('hidden');
      $('action-fab').classList.add('hidden');
      if ($('fab-target-hint')) $('fab-target-hint').classList.add('hidden');
      this._fabCache.hidden = true;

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
      if (this._modalRaf) { cancelAnimationFrame(this._modalRaf); this._modalRaf = null; }
      if (!this.modalOpen) return;
      this.modalOpen = false;
      $('modal-backdrop').classList.add('hidden');
      this._fabCache.hidden = null;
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

    openBag(cat = 'all') {
      CF.Audio.play('ui');
      const tabs = [
        { id: 'all', label: '全部', onClick: () => this.openBag('all') },
        { id: 'seed', label: '種子', onClick: () => this.openBag('seed') },
        { id: 'produce', label: '農漁產', onClick: () => this.openBag('produce') },
        { id: 'dish', label: '料理', onClick: () => this.openBag('dish') },
        { id: 'material', label: '資材寫真', onClick: () => this.openBag('material') }
      ];
      this.openModal('行囊背包', 'bag', tabs, cat);
      const body = $('modal-body');
      const allEntries = Object.entries(CF.State.data.inventory).filter(([id, qty]) => qty > 0 && CF.ITEMS[id]);
      const matchCat = (it) => {
        if (cat === 'all') return true;
        if (cat === 'seed') return it.category === 'seed';
        if (cat === 'produce') return it.category === 'crop' || it.category === 'forage' || it.category === 'fish' || it.category === 'bug';
        if (cat === 'dish') return it.category === 'dish';
        return it.category === 'material' || it.category === 'ingredient' || it.category === 'photo';
      };
      const entries = allEntries.filter(([id]) => matchCat(CF.ITEMS[id]));
      if (!entries.length) {
        body.innerHTML = `<div class="section-note">${allEntries.length ? '這個分類目前沒有物品，切換上方分頁查看其他行囊物品吧！' : '行囊裡目前沒有物品，到庭院割草或採集山菜吧！'}</div>`;
        return;
      }
      const grid = document.createElement('div');
      grid.className = 'grid-list';
      entries.forEach(([id, qty]) => {
        const it = CF.ITEMS[id];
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
          btn.addEventListener('click', () => { this.eatItem(id); this.preserveScroll(() => this.openBag(cat)); });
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
      const s = CF.State.data;
      const paddy = CF.State.getCount('rice');
      const canMill = paddy >= 1 && s.stamina >= 3;
      body.innerHTML = `
        <div class="section-note">將農田收成的「帶殼稻穗」放入石臼細細脫穀碾磨，就能得到散發清香的「越光白米」，拿去竈門做成飯糰與月見糰子！</div>
        <div class="item-card">
          <div class="item-info">
            <div class="item-icon-box">${CF.Icons.svg('rice_white', 24)}</div>
            <div>
              <div class="item-title">脫穀碾製：越光白米</div>
              <div class="item-desc">消耗 1 束帶殼稻穗 ＋ 3 體力 → 產出 2 份越光白米</div>
              <div class="item-meta">持有帶殼稻穗：${paddy}｜目前體力：${s.stamina}</div>
            </div>
          </div>
          <button id="btn-mill-rice" class="btn-small" ${!canMill ? 'disabled' : ''}>${paddy < 1 ? '缺稻穗' : s.stamina < 3 ? '體力不足' : '轉動石臼'}</button>
        </div>
      `;
      $('btn-mill-rice').addEventListener('click', () => {
        if (CF.State.getCount('rice') < 1) return;
        if (!CF.State.spendStamina(3)) { CF.Game.warnTired(); return; }
        CF.State.addItem('rice', -1);
        CF.State.addItem('white_rice', 2);
        CF.Audio.play('mill');
        this.toast('石臼碾磨完成！獲得 2 份晶瑩「越光白米」（-3體力）');
        CF.Game.spawnFloatingText('+2 越光白米', CF.HOUSE_STATIONS.stoneMill.x * CF.TILE, (CF.HOUSE_STATIONS.stoneMill.y - 0.8) * CF.TILE, '#fff9db');
        CF.State.save();
        this.refreshHUD();
        this.preserveScroll(() => this.openStoneMill());
      });
    },

    openDryingRack() {
      CF.Audio.play('ui');
      this.openModal('緣廊吊柿架（吊るし柿）', 'persimmon');
      const body = $('modal-body');
      const s = CF.State.data;
      const dr = s.dryingRack || { drying: 0, ready: 0 };
      const freshCount = CF.State.getCount('persimmon');
      body.innerHTML = `
        <div class="section-note">把山林採來的「橙紅甜柿」削皮串綁掛在古民家緣廊下，吹過一夜山風就會變成甘甜霜糖的「緣廊吊るし柿」！</div>
        <div class="grid-list">
          <div class="item-card">
            <div class="item-info">
              <div class="item-icon-box">${CF.Icons.svg('persimmon', 22)}</div>
              <div>
                <div class="item-title">掛上甜柿晾曬（目前晾曬中：${dr.drying} / 4）</div>
                <div class="item-desc">消耗 1 顆橙紅甜柿 ＋ 2 體力，睡過隔日即成吊るし柿。</div>
                <div class="item-meta">持有甜柿：${freshCount} 顆</div>
              </div>
            </div>
            <button id="btn-hang-persimmon" class="btn-small" ${freshCount < 1 || dr.drying >= 4 || s.stamina < 2 ? 'disabled' : ''}>掛上緣廊</button>
          </div>
          <div class="item-card ${dr.ready > 0 ? 'done' : ''}">
            <div class="item-info">
              <div class="item-icon-box">${CF.Icons.svg('persimmon', 22)}</div>
              <div>
                <div class="item-title">收取完成：緣廊吊るし柿（${dr.ready} 串）</div>
                <div class="item-desc">食用恢復 +42 體力，或以 92 文高價售給行商大叔！</div>
              </div>
            </div>
            <button id="btn-collect-persimmon" class="btn-small sell" ${dr.ready < 1 ? 'disabled' : ''}>收取柿乾</button>
          </div>
        </div>
      `;
      $('btn-hang-persimmon').addEventListener('click', () => {
        if (CF.State.getCount('persimmon') < 1 || dr.drying >= 4) return;
        if (!CF.State.spendStamina(2)) { CF.Game.warnTired(); return; }
        CF.State.addItem('persimmon', -1);
        dr.drying += 1;
        s.dryingRack = dr;
        CF.Audio.play('craft');
        this.toast('已將甜柿串掛在緣廊下日曬，明早就能收成！');
        CF.State.save();
        this.refreshHUD();
        this.preserveScroll(() => this.openDryingRack());
      });
      $('btn-collect-persimmon').addEventListener('click', () => {
        if (dr.ready < 1) return;
        const n = dr.ready;
        dr.ready = 0;
        s.dryingRack = dr;
        CF.State.addItem('dried_persimmon', n);
        CF.Audio.play('harvest');
        this.toast(`收下 ${n} 串甘甜「緣廊吊るし柿」！`);
        CF.State.save();
        this.refreshHUD();
        this.renderQuickbar();
        this.preserveScroll(() => this.openDryingRack());
      });
    },

    openCooking() {
      CF.Audio.play('ui');
      this.openModal('竈門與圍爐裏料理', 'cook');
      const body = $('modal-body');
      const s = CF.State.data;
      const month = CF.MONTHS[s.monthIndex];
      const woodQty = CF.State.getCount('wood');
      const cookStam = (s.homeUpgrades && s.homeUpgrades.big_kamado) ? 2 : 3;
      body.innerHTML = `
        <div class="section-note" style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:8px;">
          <div>
            <strong>竈門柴火：${s.hearthFuel}/${s.maxHearthFuel}</strong> ｜ <strong>土間水甕：${s.kamadoWater}/${s.maxKamadoWater}</strong> ｜ <strong>體力：${s.stamina}</strong><br/>
            <span style="font-size:13.5px; color:var(--ink-muted);">每道料理耗 ${cookStam} 體力與 1 柴火${cookStam < 3 ? '（雙口大竈省力加成！）' : ''}（炊湯茶飯類另耗 1 水甕山泉）。</span>
          </div>
          <button id="btn-refuel-hearth" class="btn-small buy" ${woodQty < 1 || s.hearthFuel >= s.maxHearthFuel ? 'disabled' : ''}>添柴 +4（耗1杉木）</button>
        </div>
      `;
      $('btn-refuel-hearth').addEventListener('click', () => {
        if (CF.State.getCount('wood') < 1 || s.hearthFuel >= s.maxHearthFuel) return;
        CF.State.addItem('wood', -1);
        s.hearthFuel = Math.min(s.maxHearthFuel, s.hearthFuel + 4);
        CF.Audio.play('cook');
        this.toast(`已添入杉木柴火！竈門柴火 ${s.hearthFuel}/${s.maxHearthFuel}`);
        CF.State.save();
        this.refreshHUD();
        this.preserveScroll(() => this.openCooking());
      });

      const grid = document.createElement('div');
      grid.className = 'grid-list';

      CF.COOK_RECIPES.forEach((rec) => {
        const out = CF.ITEMS[rec.output];
        const reqParts = Object.entries(rec.ingredients).map(([ingId, qty]) => `${CF.ITEMS[ingId].name} ${CF.State.getCount(ingId)}/${qty}`);
        const hasIng = Object.entries(rec.ingredients).every(([ingId, qty]) => CF.State.getCount(ingId) >= qty);
        const hasFuel = s.hearthFuel >= 1;
        const hasWater = !rec.needsWater || s.kamadoWater >= 1;
        const hasStam = s.stamina >= cookStam;
        const canCook = hasIng && hasFuel && hasWater && hasStam;
        const card = document.createElement('div');
        card.className = 'item-card';
        card.innerHTML = `
          <div class="item-info">
            <div class="item-icon-box">${CF.Icons.svg(out.icon, 22)}</div>
            <div>
              <div class="item-title">${rec.name}</div>
              <div class="item-desc">${rec.desc}</div>
              <div class="item-meta">食材：${reqParts.join('、')}${rec.needsWater ? '｜需山泉水' : '｜炭火直烤'}</div>
            </div>
          </div>
        `;
        const btn = document.createElement('button');
        btn.className = 'btn-small';
        btn.textContent = !hasIng ? '缺食材' : !hasFuel ? '缺柴火' : !hasWater ? '水甕空' : !hasStam ? '體力不足' : '烹飪';
        btn.disabled = !canCook;
        btn.addEventListener('click', () => {
          if (!CF.State.spendStamina(cookStam)) { CF.Game.warnTired(); return; }
          Object.entries(rec.ingredients).forEach(([ingId, qty]) => CF.State.addItem(ingId, -qty));
          s.hearthFuel = Math.max(0, s.hearthFuel - 1);
          if (rec.needsWater) {
            s.kamadoWater = Math.max(0, s.kamadoWater - 1);
            s.kamadoWaterFilled = s.kamadoWater > 0;
          }
          CF.State.addItem(rec.output, 1);
          s.stats.dishesCooked += 1;
          CF.Audio.play('cook');
          this.toast(`烹煮完成：${rec.name}（-${cookStam}體力）`);
          if (month.num === 2 && (rec.output === 'miso_soup' || rec.output === 'grilled_ayu')) CF.State.completeEvent('m02_irori');
          if (month.num === 9 && rec.output === 'dango') CF.State.completeEvent('m09_tsukimi');
          if (month.num === 10 && rec.output === 'yakiimo') CF.State.completeEvent('m10_harvest');
          CF.State.save();
          this.refreshHUD();
          this.renderQuickbar();
          this.preserveScroll(() => this.openCooking());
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
      body.innerHTML = `<div class="section-note">在土間作業台親手釘製犬小屋、青竹鹿威し、季節擺飾與復古底片相機！（每件製作耗 6 體力，目前體力：<strong>${s.stamina}</strong>）</div>`;
      const grid = document.createElement('div');
      grid.className = 'grid-list';

      CF.CRAFT_RECIPES.forEach((rec) => {
        const owned = !!s.crafted[rec.flag];
        const reqParts = Object.entries(rec.req).map(([id, qty]) => `${CF.ITEMS[id].name} ${CF.State.getCount(id)}/${qty}`);
        const hasMat = Object.entries(rec.req).every(([id, qty]) => CF.State.getCount(id) >= qty);
        const canCraft = !owned && hasMat && s.stamina >= 6;
        const card = document.createElement('div');
        card.className = 'item-card' + (owned ? ' done' : '');
        card.innerHTML = `
          <div class="item-info">
            <div class="item-icon-box">${CF.Icons.svg(rec.icon, 22)}</div>
            <div>
              <div class="item-title">${rec.name}</div>
              <div class="item-desc">${rec.desc}</div>
              <div class="item-meta">${owned ? '已親手製作完成' : `材料：${reqParts.join('、')}｜耗 6 體力`}</div>
            </div>
          </div>
        `;
        const btn = document.createElement('button');
        btn.className = 'btn-small';
        btn.textContent = owned ? '已完成' : !hasMat ? '缺材料' : s.stamina < 6 ? '體力不足' : '製作';
        btn.disabled = !canCraft;
        btn.addEventListener('click', () => {
          if (!CF.State.spendStamina(6)) { CF.Game.warnTired(); return; }
          Object.entries(rec.req).forEach(([id, qty]) => CF.State.addItem(id, -qty));
          s.crafted[rec.flag] = true;
          CF.Audio.play('craft');
          this.toast(`親手完成了「${rec.name}」（-6體力）`);
          const month = CF.MONTHS[s.monthIndex];
          if (rec.flag === 'koinobori' && month.num === 5) CF.State.completeEvent('m05_koinobori');
          if (rec.flag === 'tanabata' && month.num === 7) CF.State.completeEvent('m07_tanabata');
          CF.State.save();
          this.refreshHUD();
          this.preserveScroll(() => this.openWorkbench());
        });
        card.appendChild(btn);
        grid.appendChild(card);
      });
      body.appendChild(grid);
    },

    openHomeUpgrades() {
      CF.Audio.play('ui');
      const s = CF.State.data;
      if (!s.homeUpgrades) s.homeUpgrades = { big_kamado: false, big_jar: false, tokonoma_art: false, pantry: false };
      const tier = s.homeTier || 1;
      const tierName = tier >= 3 ? '職人雅居（Lv.3）' : tier >= 2 ? '溫馨古民家（Lv.2）' : '老舊古民家（Lv.1）';
      this.openModal('古民家裝潢與家園升級', 'hammer');
      const body = $('modal-body');

      const ownedCount = CF.HOME_UPGRADES.filter((u) => {
        if (u.kind === 'tier') return tier >= u.targetTier;
        if (u.kind === 'home') return !!s.homeUpgrades[u.flag];
        return !!s.upgrades[u.flag];
      }).length;

      body.innerHTML = `
        <div class="section-note">
          <strong>目前家園等級：${tierName}</strong>（已完成 ${ownedCount}/${CF.HOME_UPGRADES.length} 項裝潢）<br/>
          體力上限 <strong>${s.maxStamina}</strong>｜柴火上限 <strong>${s.maxHearthFuel}</strong>｜水甕容量 <strong>${s.maxKamadoWater}</strong>｜銅錢 <strong>${s.coins} 文</strong><br/>
          <span style="font-size:13.5px; color:var(--ink-muted);">升級房間等級與添購家具都會即時改變屋內裝潢並提供永久生活加成！</span>
        </div>
      `;

      const grid = document.createElement('div');
      grid.className = 'grid-list';
      CF.HOME_UPGRADES.forEach((u) => {
        const done = u.kind === 'tier' ? tier >= u.targetTier
          : u.kind === 'home' ? !!s.homeUpgrades[u.flag]
          : !!s.upgrades[u.flag];
        const lockedByTier = u.reqTier && tier < u.reqTier;
        const reqEntries = Object.entries(u.req || {});
        const hasMats = reqEntries.every(([id, q]) => CF.State.getCount(id) >= q);
        const hasCoins = s.coins >= (u.coins || 0);
        const canBuild = !done && !lockedByTier && hasMats && hasCoins;

        const costParts = [];
        if (u.coins > 0) costParts.push(`${u.coins} 文`);
        reqEntries.forEach(([id, q]) => costParts.push(`${CF.ITEMS[id].name} ${CF.State.getCount(id)}/${q}`));

        const card = document.createElement('div');
        card.className = 'item-card' + (done ? ' done' : '');
        card.innerHTML = `
          <div class="item-info">
            <div class="item-icon-box">${CF.Icons.svg(u.icon, 22)}</div>
            <div>
              <div class="item-title">${u.name}</div>
              <div class="item-desc">${u.desc}</div>
              <div class="item-meta">${done ? '已升級完工' : lockedByTier ? `需先升級至 Lv.${u.reqTier}` : `需求：${costParts.join('、')}`}</div>
            </div>
          </div>
        `;
        const btn = document.createElement('button');
        btn.className = done ? 'btn-small' : 'btn-small buy';
        btn.textContent = done ? '已完成' : lockedByTier ? '未解鎖' : (!hasCoins || !hasMats) ? '資材不足' : '升級施工';
        btn.disabled = !canBuild;
        btn.addEventListener('click', () => {
          if (!canBuild) return;
          if (u.coins > 0) s.coins -= u.coins;
          reqEntries.forEach(([id, q]) => CF.State.addItem(id, -q));
          if (u.kind === 'tier') {
            s.homeTier = Math.max(s.homeTier || 1, u.targetTier);
            if (u.targetTier >= 2) CF.State.completeRestoration('repair_house');
            if (u.targetTier >= 3) {
              s.maxStamina = 120;
              s.stamina = Math.min(s.maxStamina, s.stamina + 20);
            }
          } else if (u.kind === 'home') {
            s.homeUpgrades[u.flag] = true;
            if (u.flag === 'big_kamado') s.maxHearthFuel = 14;
            if (u.flag === 'big_jar') s.maxKamadoWater = 12;
          } else {
            s.upgrades[u.flag] = true;
          }
          CF.Audio.play('restore');
          CF.Game.spawnBurst(s.player.x, s.player.y - 16, '#ffe57f', 22);
          this.toast(`家園升級完成：「${u.name}」！`);
          CF.State.save();
          this.refreshHUD();
          this.preserveScroll(() => this.openHomeUpgrades());
        });
        card.appendChild(btn);
        grid.appendChild(card);
      });
      body.appendChild(grid);
    },

    openPantryModal() {
      CF.Audio.play('ui');
      this.openModal('原木農產儲藏茶櫃', 'bag');
      const body = $('modal-body');
      const s = CF.State.data;
      const entries = Object.entries(s.inventory).filter(([id, qty]) => qty > 0 && CF.ITEMS[id]);
      let totalSell = 0, totalItems = 0;
      entries.forEach(([id, qty]) => {
        totalItems += qty;
        if (CF.ITEMS[id].sell) totalSell += CF.ITEMS[id].sell * qty;
      });
      const fishKinds = Object.keys(s.fishRecords || {}).length;
      const photoCnt = Array.isArray(s.photoAlbum) ? s.photoAlbum.length : 0;
      body.innerHTML = `
        <div class="section-note">
          <strong>行囊總計：${totalItems} 件物品</strong>（${entries.length} 種）｜<strong>行商預估收購總值：${totalSell} 文</strong><br/>
          已記錄溪魚圖鑑 <strong>${fishKinds} 種</strong>｜珍藏山野寫真 <strong>${photoCnt} 張</strong>
        </div>
        <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:10px; margin-top:10px;">
          <button id="btn-pantry-bag" class="btn-primary small-btn">打開行囊背包</button>
          <button id="btn-pantry-book" class="btn-secondary">查看圖鑑與寫真冊</button>
        </div>
      `;
      $('btn-pantry-bag').addEventListener('click', () => this.openBag('all'));
      $('btn-pantry-book').addEventListener('click', () => this.openJournal('dex'));
    },

    openShop(tab = 'buy', filter = 'all') {
      CF.Audio.play('ui');
      const tabs = [
        { id: 'buy', label: '購買種子與道具', onClick: () => this.openShop('buy', filter) },
        { id: 'sell', label: '出售農漁獲與寫真', onClick: () => this.openShop('sell', filter) }
      ];
      this.openModal(tab === 'buy' ? '駄菓子屋婆婆的雜貨舖' : '行商大叔收購攤', 'shop', tabs, tab);
      const body = $('modal-body');
      const s = CF.State.data;
      const month = CF.MONTHS[s.monthIndex];

      if (tab === 'buy') {
        body.innerHTML = `
          <div class="section-note">現在是 <strong>${month.num}月（${month.jp}・${month.seasonName}）</strong>，持有銅錢：<strong>${s.coins} 文</strong>。</div>
          <div class="shop-filter-row" id="shop-filters"></div>
        `;
        const filterDefs = [
          { id: 'all', label: '全部商品' },
          { id: 'season', label: '當季適種種子' },
          { id: 'upgrade', label: '職人工具與擺飾' }
        ];
        const filterRow = $('shop-filters');
        filterDefs.forEach((f) => {
          const b = document.createElement('button');
          b.className = 'filter-pill' + (filter === f.id ? ' active' : '');
          b.textContent = f.label;
          b.addEventListener('click', () => this.openShop('buy', f.id));
          filterRow.appendChild(b);
        });

        const list = CF.SHOP_CATALOG.filter((entry) => {
          if (filter === 'upgrade') return entry.type === 'upgrade';
          if (filter === 'season') {
            if (entry.type !== 'item') return false;
            const it = CF.ITEMS[entry.id];
            return it && it.category === 'seed' && it.seasons && it.seasons.includes(month.season);
          }
          return true;
        });

        const grid = document.createElement('div');
        grid.className = 'grid-list';
        list.forEach((entry) => {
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
              if (entry.id === 'copper_can') { s.maxWater = 12; s.water = 12; }
              CF.Audio.play('restore');
              this.toast(`購得「${entry.name}」${entry.id === 'copper_can' ? '（水壺容量擴充至 12 格並已裝滿！）' : ''}`);
              CF.State.save();
              this.refreshHUD();
              this.preserveScroll(() => this.openShop('buy', filter));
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
            const wrap = document.createElement('div');
            wrap.style.display = 'flex';
            wrap.style.gap = '5px';
            wrap.style.flexShrink = '0';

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
              this.preserveScroll(() => this.openShop('buy', filter));
            });
            wrap.appendChild(btn);

            const btn5 = document.createElement('button');
            btn5.className = 'btn-small';
            btn5.textContent = '×5';
            btn5.title = `一次買 5 個（${entry.price * 5} 文）`;
            btn5.disabled = s.coins < entry.price * 5;
            btn5.addEventListener('click', () => {
              s.coins -= entry.price * 5;
              CF.State.addItem(entry.id, 5);
              CF.Audio.play('coin');
              this.toast(`買入 5 個 ${it.name}（-${entry.price * 5} 文）`);
              CF.State.save();
              this.refreshHUD();
              this.renderQuickbar();
              this.preserveScroll(() => this.openShop('buy', filter));
            });
            wrap.appendChild(btn5);

            card.appendChild(wrap);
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
            this.preserveScroll(() => this.openShop('sell'));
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
              this.preserveScroll(() => this.openShop('sell'));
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
      this.openModal('青葉村振興委託（村長領獎處）', 'book');
      const body = $('modal-body');
      const s = CF.State.data;
      const tasks = CF.State.getVillageQuests();
      const unclaimedCnt = CF.State.getUnclaimedVillageQuests().length;
      body.innerHTML = `<div class="section-note">${unclaimedCnt > 0 ? `<strong>太棒了！你有 ${unclaimedCnt} 項振興謝禮可直接領取！</strong>` : '完成青葉村與古民家振興目標後，即可找青葉村村長領取銅錢謝禮！'}</div>`;
      const grid = document.createElement('div');
      grid.className = 'grid-list';
      tasks.forEach((tk) => {
        const claimed = !!s.villageRewardsClaimed[tk.id];
        const card = document.createElement('div');
        card.className = 'item-card' + (claimed ? ' done' : '');
        card.innerHTML = `
          <div class="item-info">
            <div class="item-icon-box">${CF.Icons.svg(claimed ? 'sakura' : 'coin', 24)}</div>
            <div>
              <div class="item-title">${tk.title}（${tk.progress}）</div>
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
          this.preserveScroll(() => this.openVillageQuests());
        });
        card.appendChild(btn);
        grid.appendChild(card);
      });
      body.appendChild(grid);
    },

    openJournal(tab = 'calendar') {
      CF.Audio.play('ui');
      const unclaimedCnt = CF.State.getUnclaimedVillageQuests().length;
      const tabs = [
        { id: 'calendar', label: '十二月行事', onClick: () => this.openJournal('calendar') },
        { id: 'restorations', label: '古民家整修', onClick: () => this.openJournal('restorations') },
        { id: 'village', label: unclaimedCnt > 0 ? `振興委託(${unclaimedCnt})` : '振興委託', onClick: () => this.openJournal('village') },
        { id: 'dex', label: '田園圖鑑', onClick: () => this.openJournal('dex') }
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
              <div class="item-icon-box">${CF.Icons.svg(m.icon, 24)}</div>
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
        const obj = CF.State.getObjectiveInfo();
        body.innerHTML = `
          <div class="section-note"><strong>目前目標指引：</strong>${obj.text}${obj.location ? `<br/><strong>前往地點：</strong>${obj.location}` : ''}</div>
          <div class="progress-row"><span>古民家復興里程碑</span><span>${doneCount} / ${CF.RESTORATIONS.length}</span></div>
        `;
        const grid = document.createElement('div');
        grid.className = 'grid-list';
        CF.RESTORATIONS.forEach((r) => {
          const done = !!s.restorations[r.id];
          const card = document.createElement('div');
          card.className = 'item-card' + (done ? ' done' : '');
          card.innerHTML = `
            <div class="item-info">
              <div class="item-icon-box">${CF.Icons.svg(r.icon, 24)}</div>
              <div>
                <div class="item-title">${r.name}${done ? ' ✓' : ''}</div>
                <div class="item-desc">${r.desc}</div>
              </div>
            </div>
          `;
          grid.appendChild(card);
        });
        body.appendChild(grid);
      } else if (tab === 'village') {
        const tasks = CF.State.getVillageQuests();
        const claimedCnt = tasks.filter((t) => s.villageRewardsClaimed[t.id]).length;
        const vhLoc = CF.State.getVillageHeadLocationLabel();
        body.innerHTML = `
          <div class="section-note">
            <strong>獎勵領取方式：</strong>完成下列振興委託後，請找<strong>【青葉村村長】</strong>交談領取銅錢謝禮！<br/>
            <strong>村長目前位置：</strong>${vhLoc}（可點下方「地圖」查看金色村民標記）
          </div>
          <div class="progress-row"><span>青葉村振興委託進度</span><span>已領 ${claimedCnt} / ${tasks.length}</span></div>
        `;
        const grid = document.createElement('div');
        grid.className = 'grid-list';
        tasks.forEach((tk) => {
          const claimed = !!s.villageRewardsClaimed[tk.id];
          const ready = tk.done && !claimed;
          const card = document.createElement('div');
          card.className = 'item-card' + (claimed ? ' done' : '');
          if (ready) card.style.borderColor = '#d49022';
          card.innerHTML = `
            <div class="item-info">
              <div class="item-icon-box">${CF.Icons.svg(claimed ? 'sakura' : 'coin', 24)}</div>
              <div>
                <div class="item-title">${tk.title}（${tk.progress}）</div>
                <div class="item-desc">${tk.desc}</div>
                <div class="item-meta">${claimed ? '已領取村長謝禮 ✓' : ready ? `已完成！請找青葉村村長（${vhLoc}）領取 +${tk.reward} 文` : `完成謝禮：${tk.reward} 文（找青葉村村長領取）`}</div>
              </div>
            </div>
          `;
          grid.appendChild(card);
        });
        body.appendChild(grid);
      } else {
        const allItems = Object.values(CF.ITEMS).filter((it) => it.category !== 'seed' && it.category !== 'ingredient');
        const found = allItems.filter((it) => s.discovered[it.id]).length;
        const dogHearts = '♥'.repeat(Math.min(5, s.dog.affection || 0)) + '♡'.repeat(Math.max(0, 5 - Math.min(5, s.dog.affection || 0)));
        const catHearts = '♥'.repeat(Math.min(5, s.cat.affection || 0)) + '♡'.repeat(Math.max(0, 5 - Math.min(5, s.cat.affection || 0)));
        const album = Array.isArray(s.photoAlbum) ? s.photoAlbum : [];

        body.innerHTML = `
          <div class="progress-row"><span>寵物夥伴親密度</span><span>♥ 滿 3 心會帶來小禮物</span></div>
          <div class="grid-list" style="margin-bottom:14px;">
            <div class="item-card ${s.dog.adopted ? 'done' : ''}">
              <div class="item-info">
                <div class="item-icon-box">${CF.Icons.svg('dog', 22)}</div>
                <div>
                  <div class="item-title">柴犬「小豆」${s.dog.adopted ? '（已收養）' : '（庭院紙箱）'}</div>
                  <div class="pet-heart-row">${dogHearts}</div>
                </div>
              </div>
            </div>
            <div class="item-card ${s.cat.befriended ? 'done' : ''}">
              <div class="item-info">
                <div class="item-icon-box">${CF.Icons.svg('cat', 22)}</div>
                <div>
                  <div class="item-title">三花貓「小花」${s.cat.befriended ? '（常駐緣廊）' : '（青葉村口）'}</div>
                  <div class="pet-heart-row">${catHearts}</div>
                </div>
              </div>
            </div>
          </div>
          <div class="progress-row"><span>山野寫真冊</span><span>${album.length} 張珍藏</span></div>
          ${album.length ? `<div class="photo-album-grid">${album.slice(-8).reverse().map((ph) => `
            <div class="photo-polaroid">
              <div class="photo-frame-box">${CF.Icons.svg(ph.icon || 'photo', 26)}</div>
              <div class="item-title" style="font-size:14px;">${ph.name}</div>
              <div class="item-desc" style="font-size:12.5px;">第${ph.year}年 ${ph.monthNum}月｜${ph.rating}</div>
            </div>`).join('')}</div>` : '<div class="section-note">尚未拍攝寫真。在土間木工作業台製作「復古底片相機」，透過取景框捕捉翠鳥、狸貓、夜梟與繡球花吧！</div>'}
          <div class="progress-row"><span>物產・溪魚・昆蟲・料理圖鑑</span><span>${found} / ${allItems.length}</span></div>
        `;
        const grid = document.createElement('div');
        grid.className = 'grid-list';
        allItems.forEach((it) => {
          const ok = !!s.discovered[it.id];
          const recCm = s.fishRecords && s.fishRecords[it.id];
          const card = document.createElement('div');
          card.className = 'item-card' + (ok ? ' done' : '');
          card.innerHTML = `
            <div class="item-info">
              <div class="item-icon-box">${CF.Icons.svg(ok ? it.icon : 'book', 20)}</div>
              <div>
                <div class="item-title">${ok ? it.name : '尚未發現'}</div>
                <div class="item-desc">${ok ? it.desc : '繼續在四季探索農耕、垂釣、捕蟲、攝影與料理吧。'}</div>
                ${recCm ? `<div class="item-meta">最大釣獲紀錄：${recCm} cm</div>` : ''}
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
      const month = CF.MONTHS[s.monthIndex];

      body.innerHTML = `
        <div class="section-note">六大連通山村區域（${month.num}月・${month.seasonName}），紅標為你目前位置：</div>
        <div class="village-map-wrap">
          <canvas id="village-map-canvas" class="village-map-canvas" width="576" height="456"></canvas>
        </div>
        <div class="village-map-legend">
          <span class="map-legend-item"><span class="map-dot" style="background:#d43f2f;"></span>目前位置</span>
          <span class="map-legend-item"><span class="map-dot" style="background:#f2b632;"></span>村民位置</span>
          <span class="map-legend-item"><span class="map-dot" style="background:#6d5b7b;"></span>古民家／民宅</span>
          <span class="map-legend-item"><span class="map-dot" style="background:#c73a2c;"></span>稻荷神社・鳥居</span>
          <span class="map-legend-item"><span class="map-dot" style="background:#4b93b3;"></span>清溪與錦鯉池</span>
          <span class="map-legend-item"><span class="map-dot" style="background:#a37648;"></span>${s.restorations.repair_bridge ? '村橋（已暢通）' : '村橋（待修繕）'}</span>
        </div>
      `;

      const cv = $('village-map-canvas');
      if (!cv) return;
      const ctx = cv.getContext('2d');
      const W = cv.width, H = cv.height;
      const sx = W / CF.MAP_W, sy = H / CF.MAP_H;
      const T = CF.T;
      const tiles = CF.World.tiles;

      // 1. Hand-tinted Washi topographical terrain base from live world tiles!
      for (let ty = 0; ty < CF.MAP_H; ty++) {
        for (let tx = 0; tx < CF.MAP_W; tx++) {
          const t = tiles[ty][tx];
          let col = month.grass[0];
          if (t === T.PATH) col = '#ccb080';
          else if (t === T.WATER) col = month.water[0];
          else if (t === T.WATERFALL) col = month.water[2];
          else if (t === T.CLIFF) col = '#7c766b';
          else if (t === T.STONE_STEP || t === T.SHRINE_FLOOR) col = '#c9c2b2';
          else if (t === T.PLAZA) col = '#bdb5a4';
          else if (t === T.FARM) col = '#8c633e';
          else if (t === T.POND) col = s.restorations.restore_pond ? '#4f9cb8' : '#9c8c72';
          else if (t === T.BRIDGE) col = s.restorations.repair_bridge ? '#a67444' : '#5897b3';
          else if (t === T.PIER) col = '#9c6e42';
          ctx.fillStyle = col;
          ctx.fillRect(tx * sx, ty * sy, sx + 0.6, sy + 0.6);
        }
      }

      // Soft warm washi-paper vignette & subtle ink border
      ctx.fillStyle = 'rgba(246, 236, 212, 0.14)';
      ctx.fillRect(0, 0, W, H);

      // 2. Render miniature trees & bamboo groves for organic silhouette!
      CF.World.trees.forEach((tr) => {
        const cx = (tr.x + 0.5) * sx;
        const cy = (tr.y + 0.5) * sy;
        ctx.fillStyle = tr.kind === 'sakura'
          ? (month.season === 'spring' ? '#f5adc4' : month.season === 'autumn' ? '#cf6c36' : '#5c944c')
          : tr.kind === 'maple'
          ? (month.season === 'autumn' ? '#d44b2c' : '#4a8542')
          : tr.kind === 'bamboo' ? '#5ea14a' : '#2f5c3a';
        ctx.beginPath();
        ctx.arc(cx, cy, tr.kind === 'bamboo' ? 5.5 : 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(42, 30, 20, 0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // 3. Draw landmark silhouettes (Kominka, Shrine, Torii, Bell Tower, Farm rows, Pond, Village houses)
      const drawRoofBox = (x1, y1, wT, hT, roofCol, label, insideLabel) => {
        const x = x1 * sx, y = y1 * sy, w = wT * sx, h = hT * sy;
        ctx.fillStyle = 'rgba(32, 22, 14, 0.28)';
        ctx.fillRect(x + 2, y + 3, w, h);
        ctx.fillStyle = roofCol;
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#362418';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(x, y, w, h);
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath(); ctx.moveTo(x + 3, y + h * 0.45); ctx.lineTo(x + w - 3, y + h * 0.45); ctx.stroke();
        if (label) {
          ctx.font = 'bold 10px "Noto Sans TC", sans-serif';
          ctx.textAlign = 'center';
          const tw = ctx.measureText(label).width + 10;
          const ly = insideLabel ? y + h * 0.54 : y + h + 13;
          ctx.fillStyle = 'rgba(42, 29, 20, 0.84)';
          ctx.beginPath(); ctx.roundRect(x + w / 2 - tw / 2, ly - 10, tw, 15, 4); ctx.fill();
          ctx.fillStyle = '#fff9eb';
          ctx.fillText(label, x + w / 2, ly + 1);
        }
      };

      // Farm crop rows
      ctx.strokeStyle = 'rgba(64, 42, 22, 0.5)';
      ctx.lineWidth = 1.5;
      for (let fy = CF.FARM_RECT.y1; fy <= CF.FARM_RECT.y2; fy++) {
        ctx.beginPath();
        ctx.moveTo(CF.FARM_RECT.x1 * sx + 3, (fy + 0.5) * sy);
        ctx.lineTo((CF.FARM_RECT.x2 + 1) * sx - 3, (fy + 0.5) * sy);
        ctx.stroke();
      }
      // Stone Koi Pond outline
      ctx.strokeStyle = '#5c574d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse((CF.POND_RECT.x1 + 2.5) * sx, (CF.POND_RECT.y1 + 2) * sy, 2.3 * sx, 1.7 * sy, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Live Villager Position Dots (placed neatly at NPC spots before roof labels so they never cover house text!)
      const npcs = CF.World.getNpcPositions(s);
      Object.values(npcs).forEach((pos) => {
        const nx = (pos.x / CF.TILE) * sx;
        const ny = (pos.y / CF.TILE) * sy;
        ctx.fillStyle = '#f2b632';
        ctx.beginPath(); ctx.arc(nx, ny, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#432c1d'; ctx.lineWidth = 1.5; ctx.stroke();
      });

      // Key Landmarks
      drawRoofBox(5.2, 3.2, 3.4, 2.8, '#b53a2c', '稻荷神社');
      drawRoofBox(10.8, 3.8, 2.6, 2.2, '#4d5c69', '梵鐘樓');
      drawRoofBox(16.2, 7.6, 10.6, 5.8, s.restorations.repair_house ? '#4a5a6e' : '#635b52', '古民家', true);
      drawRoofBox(14.8, 28.4, 5.2, 3.4, '#4e5c6b', '駄菓子屋', true);
      drawRoofBox(28.0, 28.4, 4.8, 3.4, '#56616e', '村長家', true);

      // Twin red Torii bars
      ctx.fillStyle = '#c73a2c';
      ctx.fillRect(7.2 * sx, 9.2 * sy, 2.6 * sx, 3);
      ctx.fillRect(7.2 * sx, 12.6 * sy, 2.6 * sx, 3);

      // Region pill tags positioned cleanly without overlapping player start or buildings
      const drawTag = (tx, ty, text) => {
        const x = tx * sx, y = ty * sy;
        ctx.font = 'bold 10px "Noto Sans TC", sans-serif';
        ctx.textAlign = 'center';
        const tw = ctx.measureText(text).width + 10;
        ctx.fillStyle = 'rgba(42, 29, 20, 0.80)';
        ctx.beginPath(); ctx.roundRect(x - tw / 2, y - 9, tw, 15, 4); ctx.fill();
        ctx.fillStyle = '#fff9eb';
        ctx.fillText(text, x, y + 2);
      };
      drawTag(40.5, 13.5, '東山竹林');
      drawTag(16.5, 21.8, '農田・釣魚點');
      drawTag(26.5, 16.5, '錦鯉池');
      drawTag(24.0, 25.8, s.restorations.repair_bridge ? '青葉村橋' : '斷橋（待修）');
      drawTag(39.8, 33.4, '夏祭煙火廣場');

      // Compass Rose in top-right corner
      const rx = W - 28, ry = 28;
      ctx.fillStyle = 'rgba(246, 239, 224, 0.88)';
      ctx.beginPath(); ctx.arc(rx, ry, 15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#432c1d'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = '#b83d2e';
      ctx.beginPath(); ctx.moveTo(rx, ry - 11); ctx.lineTo(rx - 4, ry); ctx.lineTo(rx + 4, ry); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#432c1d';
      ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('北', rx, ry + 10);

      // Subtle golden objective ring on Illustrated Map (so checking Map always shows where current task / Village Head is!)
      const mapObj = CF.State.getObjectiveInfo();
      if (mapObj && mapObj.targetX !== null && mapObj.targetY !== null) {
        const ox = (mapObj.targetX / CF.TILE) * sx;
        const oy = (mapObj.targetY / CF.TILE) * sy;
        ctx.fillStyle = mapObj.isRewardReady ? 'rgba(196, 66, 48, 0.25)' : 'rgba(235, 184, 58, 0.28)';
        ctx.beginPath(); ctx.arc(ox, oy, 12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = mapObj.isRewardReady ? '#c44230' : '#d99e26';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(ox, oy, 8.5, 0, Math.PI * 2); ctx.stroke();
      }

      // Crisp Player Pin (shows Kominka pin cleanly when inside dedicated house scene!)
      const ppx = (s.scene === 'house' ? 21.5 : (s.player.x / CF.TILE)) * sx;
      const ppy = (s.scene === 'house' ? 11.2 : (s.player.y / CF.TILE)) * sy;
      ctx.fillStyle = 'rgba(212, 63, 47, 0.28)';
      ctx.beginPath(); ctx.arc(ppx, ppy, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d43f2f';
      ctx.beginPath(); ctx.arc(ppx, ppy, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fffdf7'; ctx.lineWidth = 2; ctx.stroke();

      const pinText = s.scene === 'house' ? '你在屋內' : '你在這';
      ctx.font = 'bold 10px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      const pillW = Math.max(42, Math.ceil(ctx.measureText(pinText).width) + 12);
      const pillX = Math.max(pillW / 2 + 4, Math.min(W - pillW / 2 - 4, ppx));
      const labelAbove = ppy > 36;
      const ly = labelAbove ? ppy - 17 : ppy + 21;
      ctx.fillStyle = '#b83d2e';
      ctx.beginPath(); ctx.roundRect(pillX - pillW / 2, ly - 9, pillW, 16, 8); ctx.fill();
      ctx.strokeStyle = '#fffdf7'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.fillText(pinText, pillX, ly + 2.5);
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
      this.openModal('鋪床就寢・迎接明日晨光', 'sleep');
      const s = CF.State.data;
      const cur = CF.MONTHS[s.monthIndex];
      const nextMonth = CF.MONTHS[(s.monthIndex + 1) % CF.MONTHS.length];
      const curPart = CF.DAY_PARTS[s.dayPart || 1] || '上旬';
      const nextDayDesc = s.dayPart < 3
        ? `【${cur.num}月 ${CF.DAY_PARTS[s.dayPart + 1]}（${cur.jp}）】`
        : `【${nextMonth.num}月 上旬（${nextMonth.jp}）${nextMonth.title}】`;
      const body = $('modal-body');
      body.innerHTML = `
        <div class="sleep-box">
          <div style="margin-bottom:6px">${CF.Icons.svg('sleep', 42)}</div>
          <p>
            現在是 <strong>第 ${s.year} 年・${cur.num}月 ${curPart}（${cur.jp}）</strong>。<br/>
            每月分為上／中／下旬三日，就寢後將<strong>恢復全部體力</strong>，已澆水的農作物會在夜間成長、緣廊吊柿會完成日曬！<br/>
            明早將迎來 <strong>${nextDayDesc}</strong>。
          </p>
          <div class="sleep-actions" style="flex-wrap:wrap;">
            <button id="btn-confirm-day" class="btn-primary">晚安，睡到隔日</button>
            ${s.dayPart < 3 ? `<button id="btn-confirm-month" class="btn-secondary">快轉至 ${nextMonth.num} 月</button>` : ''}
            <button id="btn-cancel-sleep" class="btn-secondary">再逛一下</button>
          </div>
        </div>
      `;
      $('btn-confirm-day').addEventListener('click', () => {
        this.closeModal();
        CF.Game.sleepUntilNextDay();
      });
      if ($('btn-confirm-month')) {
        $('btn-confirm-month').addEventListener('click', () => {
          this.closeModal();
          CF.Game.sleepUntilNextMonth();
        });
      }
      $('btn-cancel-sleep').addEventListener('click', () => this.closeModal());
    },

    openHelp() {
      CF.Audio.play('ui');
      this.openModal('設定與遊玩指南', 'book');
      const body = $('modal-body');
      body.innerHTML = `
        <div class="section-note">
          <strong>操作方式</strong><br/>
          • <strong>手機觸控</strong>：在畫面左半邊任意滑動即浮現虛擬搖桿（也可點擊地面自動行走）；靠近物件出現互動標示後，點擊右側<strong>圓形動作按鈕</strong>即執行！<br/>
          • <strong>電腦鍵盤</strong>：WASD / 方向鍵移動、空白鍵 / E 執行動作、1–6 切換快捷列、J 手帳委託、M 地圖、B 行囊。
        </div>
        <div class="section-note">
          <strong>古民家進屋與家園升級</strong><br/>
          • <strong>進屋／出門</strong>：走到古民家正門口互動「<strong>進屋</strong>」即切換至獨立室內地圖，踩到屋內右下玄關踏階互動「<strong>出門</strong>」返回庭院。<br/>
          • <strong>慢慢升級家裡</strong>：屋內設有「<strong>家居整修帳</strong>」，可逐步將古民家從 Lv.1 升級至 Lv.3 職人雅居（提升體力上限至 120），並添購雙口大竈、信樂燒水甕、和室暖桌、茶道茶組、山水掛軸與原木茶櫃！
        </div>
        <div class="section-note">
          <strong>垂釣、任務與村民交談</strong><br/>
          • <strong>清溪垂釣（星露谷風格）</strong>：拋竿見「！」拉竿上鉤後，<strong>按住畫面／空白鍵／按住上浮鈕</strong>控制綠色浮標條上下移動，讓魚保持在綠區內即可集滿進度釣起（留意偶爾出現的寶箱！）。<br/>
          • <strong>任務手帖與交談</strong>：點擊左上書籤或底部「手帖」可檢視整修、年中行事與振興委託；與所有村民互動皆先「交談」，再於對話中選擇領獎、進商店或閒聊。
        </div>
        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; gap:10px; margin-top:12px;">
          <button id="btn-open-audio-from-help" class="btn-secondary">音量與環境音設定</button>
          <button id="btn-reset-save" class="btn-danger">清除存檔重新開始</button>
        </div>
      `;
      $('btn-open-audio-from-help').addEventListener('click', () => this.openAudioSettings());
      $('btn-reset-save').addEventListener('click', () => {
        CF.Audio.play('ui');
        this.openResetConfirm();
      });
    },

    openResetConfirm() {
      this.openModal('確認清除存檔？', 'book');
      const body = $('modal-body');
      body.innerHTML = `
        <div class="sleep-box">
          <p>清除後將刪除目前的古民家整修進度、行囊物品、圖鑑與金幣，並從第一年四月重新開始。<br/><strong>此操作無法復原，確定要重新開始嗎？</strong></p>
          <div class="sleep-actions">
            <button id="btn-confirm-reset" class="btn-danger">確定清除並重來</button>
            <button id="btn-cancel-reset" class="btn-secondary">返回指南</button>
          </div>
        </div>
      `;
      $('btn-confirm-reset').addEventListener('click', () => {
        CF.State.clearSave();
        this.closeModal();
        CF.Game.startNewGame();
        this.toast('已重新展開古民家新生活');
      });
      $('btn-cancel-reset').addEventListener('click', () => this.openHelp());
    },

    updateFishingUI(fishing) {
      const box = $('fishing-ui');
      if (!fishing || !fishing.active) {
        box.classList.add('hidden');
        this._fishIcoCache = null;
        return;
      }
      box.classList.remove('hidden');
      const castCard = $('fish-cast-card');
      const reelPanel = $('fish-reel-panel');
      const status = $('fishing-status');

      if (fishing.state === 'waiting' || fishing.state === 'bite') {
        castCard.classList.remove('hidden');
        reelPanel.classList.add('hidden');
        const reelBtn = $('btn-fish-reel');
        if (fishing.state === 'waiting') {
          status.textContent = '拋竿靜待清溪魚訊…';
          status.classList.remove('bite');
          if (reelBtn) reelBtn.textContent = '等待中';
        } else {
          status.textContent = '「！」魚咬鉤了！快按拉竿！';
          status.classList.add('bite');
          if (reelBtn) reelBtn.textContent = '拉竿上鉤！';
        }
        return;
      }

      // Phase 3: Stardew Valley Vertical Catch-Bar Column!
      castCard.classList.add('hidden');
      reelPanel.classList.remove('hidden');
      const isKoi = fishing.fishId === 'koi_red' || fishing.fishId === 'koi_gold';
      const icoKey = isKoi ? 'koi' : 'fish';
      if (this._fishIcoCache !== icoKey && $('fish-target-ico')) {
        this._fishIcoCache = icoKey;
        $('fish-target-ico').innerHTML = CF.Icons.svg(icoKey, 24);
      }

      const catchBar = $('fish-catch-bar');
      if (catchBar) {
        catchBar.style.bottom = `${(fishing.barPos * 100).toFixed(2)}%`;
        catchBar.style.height = `${(fishing.barHeight * 100).toFixed(2)}%`;
        catchBar.classList.toggle('catching', !!fishing.catching);
      }

      const fishIco = $('fish-target-ico');
      if (fishIco) {
        fishIco.style.bottom = `${(fishing.fishPos * 100).toFixed(2)}%`;
      }

      const progFill = $('fish-prog-fill');
      if (progFill) {
        const pct = Math.max(0, Math.min(100, fishing.progress * 100));
        progFill.style.height = `${pct.toFixed(1)}%`;
        const col = pct < 25 ? 'linear-gradient(180deg, #e86848, #b83223)'
          : pct < 55 ? 'linear-gradient(180deg, #f2be49, #cc8222)'
          : 'linear-gradient(180deg, #86db5c, #499635)';
        progFill.style.background = col;
      }

      const tWrap = $('fish-treasure-wrap');
      if (tWrap) {
        if (fishing.hasTreasure && !fishing.treasureCaught) {
          tWrap.classList.remove('hidden');
          tWrap.style.bottom = `${(fishing.treasurePos * 100).toFixed(2)}%`;
          const tFill = $('fish-treasure-fill');
          if (tFill) tFill.style.width = `${Math.round((fishing.treasureProgress || 0) * 100)}%`;
        } else {
          tWrap.classList.add('hidden');
        }
      }

      const holdBtn = $('btn-fish-hold');
      if (holdBtn) holdBtn.classList.toggle('pressed', !!CF.Game.fishHolding);
    }
  };

  CF.UI = UI;
})(window.ChillFarmer);
