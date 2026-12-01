/**
 * McKinsey 10-Minute Briefing Deck Engine (deck.js)
 * 整合 60 天存取金鑰門禁 (AILearnAuth)、鍵盤快捷鍵、10 分鐘配速計時、
 * 三段式講稿備忘錄、簡報內關鍵字搜尋、總覽跳頁與 SVG 全螢幕放大
 */
(function () {
  'use strict';

  const Auth = window.AILearnAuth;
  let slides = [];
  let currentIndex = 0;
  let notesVisible = true;
  let timerSeconds = 600; // 10 minutes
  let timerRunning = false;
  let timerHandle = null;

  function formatMMSS(sec) {
    const neg = sec < 0;
    const abs = Math.abs(sec);
    const m = String(Math.floor(abs / 60)).padStart(2, '0');
    const s = String(abs % 60).padStart(2, '0');
    return `${neg ? '-' : ''}${m}:${s}`;
  }

  function updateTimerDisplay() {
    const el = document.getElementById('deckTimerBtn');
    if (!el) return;
    el.textContent = `${timerRunning ? '⏸' : '▶'} 10分簡報 ${formatMMSS(timerSeconds)}`;
    el.style.color = timerSeconds <= 60 ? '#FCA5A5' : '#7DD3FC';
  }

  function toggleTimer() {
    timerRunning = !timerRunning;
    if (timerRunning) {
      timerHandle = setInterval(() => {
        timerSeconds -= 1;
        updateTimerDisplay();
      }, 1000);
    } else {
      clearInterval(timerHandle);
    }
    updateTimerDisplay();
  }

  function renderNotesForSlide(slideEl) {
    const c1 = slideEl.getAttribute('data-note-conclusion') || '—';
    const c2 = slideEl.getAttribute('data-note-detail') || '—';
    const c3 = slideEl.getAttribute('data-note-transition') || '—';
    const e1 = document.getElementById('noteConclusion');
    const e2 = document.getElementById('noteDetail');
    const e3 = document.getElementById('noteTransition');
    if (e1) e1.textContent = c1;
    if (e2) e2.textContent = c2;
    if (e3) e3.textContent = c3;
  }

  function goToSlide(idx, updateHash = true) {
    if (!slides.length) return;
    const target = Math.max(0, Math.min(slides.length - 1, idx));
    currentIndex = target;

    slides.forEach((s, i) => s.classList.toggle('active', i === target));

    const counter = document.getElementById('slideCounter');
    if (counter) counter.textContent = `第 ${target + 1} / ${slides.length} 頁`;

    const fill = document.getElementById('deckProgressFill');
    if (fill) fill.style.width = `${((target + 1) / slides.length) * 100}%`;

    document.querySelectorAll('.slide-dot').forEach((d, i) => {
      d.classList.toggle('active', i === target);
    });

    renderNotesForSlide(slides[target]);

    if (updateHash) {
      history.replaceState(null, '', `#slide-${target + 1}`);
    }
  }

  function buildDotsAndOverview() {
    const dotsWrap = document.getElementById('slideDots');
    const ovGrid = document.getElementById('overviewGrid');
    if (dotsWrap) {
      dotsWrap.innerHTML = slides.map((_, i) => `
        <button class="slide-dot" data-go="${i}" title="第 ${i + 1} 頁">${i + 1}</button>
      `).join('');
      dotsWrap.querySelectorAll('[data-go]').forEach((b) => {
        b.addEventListener('click', () => goToSlide(Number(b.getAttribute('data-go'))));
      });
    }
    if (ovGrid) {
      ovGrid.innerHTML = slides.map((s, i) => {
        const ey = s.querySelector('.slide-eyebrow')?.textContent || `P${String(i + 1).padStart(2, '0')}`;
        const tt = s.querySelector('.action-title')?.textContent || '';
        const ar = s.querySelector('.archetype-tag')?.textContent || '';
        return `
          <button class="overview-tile" data-ov-go="${i}">
            <div style="display:flex;justify-content:space-between;gap:6px;font-size:11px;font-weight:700;color:#0284C7;margin-bottom:4px;">
              <span>P${String(i + 1).padStart(2, '0')} · ${Auth.esc(ey.split('·')[0].trim())}</span>
              <span style="color:#64748B;">${Auth.esc(ar)}</span>
            </div>
            <div style="font-size:13px;font-weight:800;color:#051C2C;line-height:1.4;">${Auth.esc(tt)}</div>
          </button>
        `;
      }).join('');
      ovGrid.querySelectorAll('[data-ov-go]').forEach((b) => {
        b.addEventListener('click', () => {
          goToSlide(Number(b.getAttribute('data-ov-go')));
          document.getElementById('overviewModal')?.classList.add('hidden');
        });
      });
    }
  }

  function runDeckSearch(q) {
    const list = document.getElementById('deckSearchResults');
    if (!list) return;
    const kw = String(q || '').trim().toLowerCase();
    if (!kw) {
      list.innerHTML = '<div style="color:#64748B;font-size:13px;margin-top:10px;">輸入關鍵字即時篩選 15 頁投影片與三段式講稿（例如：元敘事、POA、康奈爾、限制條件、記憶宮殿）。</div>';
      return;
    }
    const hits = [];
    slides.forEach((s, i) => {
      const txt = `${s.textContent} ${s.getAttribute('data-note-conclusion') || ''} ${s.getAttribute('data-note-detail') || ''}`.toLowerCase();
      if (txt.includes(kw)) {
        hits.push({
          idx: i,
          title: s.querySelector('.action-title')?.textContent || `第 ${i + 1} 頁`,
          archetype: s.querySelector('.archetype-tag')?.textContent || '',
        });
      }
    });
    if (!hits.length) {
      list.innerHTML = `<div style="color:#BE123C;font-size:13px;margin-top:10px;">本簡報中查無「${Auth.esc(q)}」。</div>`;
      return;
    }
    list.innerHTML = hits.map((h) => `
      <button class="overview-tile" style="width:100%;margin-top:8px;" data-search-go="${h.idx}">
        <div style="font-size:11px;font-weight:700;color:#0284C7;">P${String(h.idx + 1).padStart(2, '0')} · ${Auth.esc(h.archetype)}</div>
        <div style="font-size:13.5px;font-weight:800;color:#051C2C;margin-top:2px;">${Auth.esc(h.title)}</div>
      </button>
    `).join('');
    list.querySelectorAll('[data-search-go]').forEach((b) => {
      b.addEventListener('click', () => {
        goToSlide(Number(b.getAttribute('data-search-go')));
        document.getElementById('deckSearchModal')?.classList.add('hidden');
      });
    });
  }

  function parseInitialHash() {
    const m = window.location.hash.match(/^#slide-(\d+)$/);
    if (m) return Math.max(0, parseInt(m[1], 10) - 1);
    return 0;
  }

  function initDeck() {
    slides = Array.from(document.querySelectorAll('.slide'));
    buildDotsAndOverview();
    goToSlide(parseInitialHash(), false);
    updateTimerDisplay();

    document.getElementById('prevSlideBtn')?.addEventListener('click', () => goToSlide(currentIndex - 1));
    document.getElementById('nextSlideBtn')?.addEventListener('click', () => goToSlide(currentIndex + 1));

    const toggleNotesBtn = document.getElementById('toggleNotesBtn');
    const notesPanel = document.getElementById('presenterNotesPanel');
    toggleNotesBtn?.addEventListener('click', () => {
      notesVisible = !notesVisible;
      notesPanel?.classList.toggle('hidden', !notesVisible);
      toggleNotesBtn.classList.toggle('deck-btn--active', notesVisible);
    });

    document.getElementById('deckTimerBtn')?.addEventListener('click', toggleTimer);
    document.getElementById('deckTimerResetBtn')?.addEventListener('click', () => {
      clearInterval(timerHandle);
      timerRunning = false;
      timerSeconds = 600;
      updateTimerDisplay();
    });

    document.getElementById('openOverviewBtn')?.addEventListener('click', () => {
      document.querySelectorAll('.overview-tile').forEach((t, i) => t.classList.toggle('active', i === currentIndex));
      document.getElementById('overviewModal')?.classList.remove('hidden');
    });
    document.getElementById('closeOverviewBtn')?.addEventListener('click', () => {
      document.getElementById('overviewModal')?.classList.add('hidden');
    });

    document.getElementById('openDeckSearchBtn')?.addEventListener('click', () => {
      document.getElementById('deckSearchModal')?.classList.remove('hidden');
      const inp = document.getElementById('deckSearchInput');
      if (inp) { inp.focus(); runDeckSearch(inp.value); }
    });
    document.getElementById('closeDeckSearchBtn')?.addEventListener('click', () => {
      document.getElementById('deckSearchModal')?.classList.add('hidden');
    });
    document.getElementById('deckSearchInput')?.addEventListener('input', (e) => runDeckSearch(e.target.value));

    document.getElementById('fullscreenBtn')?.addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
      else document.exitFullscreen?.();
    });

    // Zoom any SVG inside deck
    document.querySelectorAll('.svg-frame img').forEach((img) => {
      img.addEventListener('click', () => {
        const m = document.getElementById('svgZoomModal');
        const zi = document.getElementById('svgZoomImg');
        const zt = document.getElementById('svgZoomTitle');
        if (m && zi && zt) {
          zt.textContent = img.alt || 'SVG 圖解放大檢視';
          zi.src = img.src;
          m.classList.remove('hidden');
        }
      });
    });
    document.getElementById('closeSvgZoomBtn')?.addEventListener('click', () => {
      document.getElementById('svgZoomModal')?.classList.add('hidden');
    });

    document.addEventListener('keydown', (e) => {
      if (!Auth.unlocked) return;
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') {
        if (e.key === 'Escape') {
          document.getElementById('deckSearchModal')?.classList.add('hidden');
        }
        return;
      }
      if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); goToSlide(currentIndex + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); goToSlide(currentIndex - 1); }
      else if (e.key === 'Home') { e.preventDefault(); goToSlide(0); }
      else if (e.key === 'End') { e.preventDefault(); goToSlide(slides.length - 1); }
      else if (e.key.toLowerCase() === 'n') { toggleNotesBtn?.click(); }
      else if (e.key.toLowerCase() === 'g') { document.getElementById('openOverviewBtn')?.click(); }
      else if (e.key === '/') { e.preventDefault(); document.getElementById('openDeckSearchBtn')?.click(); }
      else if (e.key === 'Escape') {
        document.getElementById('overviewModal')?.classList.add('hidden');
        document.getElementById('deckSearchModal')?.classList.add('hidden');
        document.getElementById('svgZoomModal')?.classList.add('hidden');
        document.getElementById('rotateKeyModal')?.classList.add('hidden');
      }
    });

    window.addEventListener('hashchange', () => goToSlide(parseInitialHash(), false));
  }

  document.addEventListener('DOMContentLoaded', () => {
    Auth.onReady(() => initDeck());
    Auth.init();
  });
})();
