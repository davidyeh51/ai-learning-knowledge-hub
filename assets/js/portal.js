/**
 * AI 學習知識庫門戶主控制器 (portal.js)
 * 功能：可擴充書籍模組渲染、全域關鍵字即時檢索、10張重繪SVG藝廊、40組即用提示詞庫、
 *      Supabase RLS 團隊共學筆記同步、60天金鑰管理控制台
 */
(function () {
  'use strict';

  const Auth = window.AILearnAuth;
  const esc = Auth.esc;

  const state = {
    library: null,
    searchIndex: [],
    promptsData: null,
    activeBookCat: 'all',
    activeSvgBook: 'all',
    activePromptCat: 'all',
    promptQuery: '',
    notes: [],
  };

  const SVG_GALLERY = [
    { book: 'AI-04', file: 'assets/svg/ima-fig-01-dual-wing-architecture.svg', code: 'AI-04 · FIG 01', title: 'ima（知識翼）× WorkBuddy（執行翼）× Skill 三角範式', ref: '前言 ＋ 1.3.3 節重繪', slide: 'decks/ima-workbuddy.html#slide-1' },
    { book: 'AI-04', file: 'assets/svg/ima-fig-02-irap-dynamic-architecture.svg', code: 'AI-04 · FIG 02', title: '從靜態圖書館到 PARA，升級 AI 時代 IRAP 四層動態架構', ref: '第 2 章 圖2-1 至 圖2-3', slide: 'decks/ima-workbuddy.html#slide-3' },
    { book: 'AI-04', file: 'assets/svg/ima-fig-03-knowledge-flow-three-brains.svg', code: 'AI-04 · FIG 03', title: 'Resources→Area 3+1 閉環 × 個人/團隊公腦/開放大腦', ref: '第 3 章 圖3-1 ＋ 第 4 章 表4-1', slide: 'decks/ima-workbuddy.html#slide-4' },
    { book: 'AI-04', file: 'assets/svg/ima-fig-04-workbuddy-six-capabilities.svg', code: 'AI-04 · FIG 04', title: 'WorkBuddy 六大能力全景 × 三級記憶層級與優先級', ref: '第 6 章 圖6-30 至 圖6-33', slide: 'decks/ima-workbuddy.html#slide-5' },
    { book: 'AI-04', file: 'assets/svg/ima-fig-05-quadrant-closed-loop.svg', code: 'AI-04 · FIG 05', title: '頻率×複雜度四象限篩選 ×「取—用—存」工作閉環', ref: '第 7 章 圖7-7/7-12/7-16', slide: 'decks/ima-workbuddy.html#slide-7' },
    { book: 'AI-04', file: 'assets/svg/ima-fig-06-skill-progressive-loading.svg', code: 'AI-04 · FIG 06', title: 'Skill 三層漸進加載 × Prompt/Skill/MCP 分工 × 三層迭代', ref: '第 8 章 圖8-1 ＋ 表8-1/8-2', slide: 'decks/ima-workbuddy.html#slide-9' },
    { book: 'AI-04', file: 'assets/svg/ima-fig-07-expert-team-cockpit.svg', code: 'AI-04 · FIG 07', title: '技能→專家→1+N 專家團四種拓撲 × 企業駕駛艙系統', ref: '第 9 章 圖9-3/9-4 重繪', slide: 'decks/ima-workbuddy.html#slide-11' },
    { book: 'AI-04', file: 'assets/svg/ima-fig-08-personas-dual-brain.svg', code: 'AI-04 · FIG 08', title: '四大職業實戰藍圖 ×「雙腦循環」底座與四能力三底線', ref: '第 10–13 章 ＋ 結語重繪', slide: 'decks/ima-workbuddy.html#slide-14' },
    { book: 'AI-03', file: 'assets/svg/codex-fig-01-positioning-architecture.svg', code: 'AI-03 · FIG 01', title: 'Codex「AI 工程師」定位 × 主線案例 6 部曲價值鏈', ref: '前言 ＋ 圖1-1 重繪', slide: 'decks/codex-100-cases.html#slide-1' },
    { book: 'AI-03', file: 'assets/svg/codex-fig-02-boundary-project-structure.svg', code: 'AI-03 · FIG 02', title: '能力邊界三類紅綠燈 × 項目對話目錄三層歸檔', ref: '表2-1 ＋ 圖1-8 重繪', slide: 'decks/codex-100-cases.html#slide-2' },
    { book: 'AI-03', file: 'assets/svg/codex-fig-03-instruction-agentsmd.svg', code: 'AI-03 · FIG 03', title: '一條高效指令 5 要素 × AGENTS.md 雙層記憶架構', ref: '圖4-1 ＋ 圖6-1/6-2 重繪', slide: 'decks/codex-100-cases.html#slide-4' },
    { book: 'AI-03', file: 'assets/svg/codex-fig-04-sandbox-data-security.svg', code: 'AI-03 · FIG 04', title: '三色資料分級紅綠燈 × 安全沙箱三層隔離機制', ref: '圖5-1 ＋ 圖7-1 重繪', slide: 'decks/codex-100-cases.html#slide-5' },
    { book: 'AI-03', file: 'assets/svg/codex-fig-05-local-cloud-multiagent.svg', code: 'AI-03 · FIG 05', title: '本地 vs 雲端決策 × 多智能體並行 × 斷點落盤', ref: '圖8-1 ＋ 圖9-1 ＋ 圖10-1 重繪', slide: 'decks/codex-100-cases.html#slide-6' },
    { book: 'AI-03', file: 'assets/svg/codex-fig-06-plugins-skill-mcp.svg', code: 'AI-03 · FIG 06', title: '插件・Skill・MCP 三層生態 × 雙瀏覽器安全分流', ref: '圖11-1 ＋ Ch20 雙瀏覽器圖', slide: 'decks/codex-100-cases.html#slide-7' },
    { book: 'AI-03', file: 'assets/svg/codex-fig-07-knowledge-skill-anatomy.svg', code: 'AI-03 · FIG 07', title: 'Obsidian 知識庫後臺 × SKILL.md 漸進式加載剖析', ref: '圖21-1 ＋ 圖23-1/23-2/23-3 重繪', slide: 'decks/codex-100-cases.html#slide-12' },
    { book: 'AI-03', file: 'assets/svg/codex-fig-08-pro-dev-triggers.svg', code: 'AI-03 · FIG 08', title: '接活開發閉環 × 測試驅動 × GitHub @codex & Triggers', ref: 'Ch24–25 開發流程整理', slide: 'decks/codex-100-cases.html#slide-14' },
    { book: 'AI-02', file: 'assets/svg/token-fig-01-energy-chain.svg', code: 'AI-02 · FIG 01', title: '能源→Token→智能價值鏈 × 三個 Token 本質對照', ref: '前言 圖0-1 ＋ 表0-1 重繪', slide: 'decks/understand-token.html#slide-1' },
    { book: 'AI-02', file: 'assets/svg/token-fig-02-book-architecture.svg', code: 'AI-02 · FIG 02', title: '《一本書讀懂Token》全書 9 章五階段邏輯骨架圖', ref: '全書邏輯總覽', slide: 'decks/understand-token.html#slide-2' },
    { book: 'AI-02', file: 'assets/svg/token-fig-03-bpe-multimodal.svg', code: 'AI-02 · FIG 03', title: 'BPE 分詞實例 × 多模態消耗量級 × 自迴歸接龍', ref: '第 2 章 圖2-1 ＋ 圖2-2 重繪', slide: 'decks/understand-token.html#slide-4' },
    { book: 'AI-02', file: 'assets/svg/token-fig-04-llm-pipeline-context.svg', code: 'AI-02 · FIG 04', title: '大模型內部 4 步處理 × 上下文工作臺面防遺忘 4 招', ref: '第 3 章 圖3-1 ＋ 圖3-3 重繪', slide: 'decks/understand-token.html#slide-6' },
    { book: 'AI-02', file: 'assets/svg/token-fig-05-cost-snowball-agent.svg', code: 'AI-02 · FIG 05', title: '多輪歷史稅 × Agent 8 步放大器 × 三大省費機制', ref: '第 4 章 圖4-2 ＋ 圖4-3 重繪', slide: 'decks/understand-token.html#slide-7' },
    { book: 'AI-02', file: 'assets/svg/token-fig-06-six-inferences.svg', code: 'AI-02 · FIG 06', title: 'Token 機制推導出的 6 大 AI 使用鐵律矩陣', ref: '第 6 章 6.1–6.6 節整理', slide: 'decks/understand-token.html#slide-10' },
    { book: 'AI-02', file: 'assets/svg/token-fig-07-prompt-agent-playbook.svg', code: 'AI-02 · FIG 07', title: '高效提示詞 5 步改寫 × Agent 控費 5 規則 × ROI 公式', ref: '第 7 章 7.1–7.5 節藍圖', slide: 'decks/understand-token.html#slide-12' },
    { book: 'AI-02', file: 'assets/svg/token-fig-08-price-curve-timeless.svg', code: 'AI-02 · FIG 08', title: 'Token 價格 97%+ 下降曲線 × 會變操作層 vs 不變原理層', ref: '第 9 章 圖9-1 ＋ 圖9-2 重繪', slide: 'decks/understand-token.html#slide-15' },
    { book: 'AI-01', file: 'assets/svg/fig-01-formula-paradigm.svg', code: 'AI-01 · FIG 01', title: '傳統 vs AI 學習公式 ＋ 三大痛點破局', ref: '前言圖 ＋ 圖 1.1 重繪', slide: 'decks/ai-learning-assistant.html#slide-1' },
    { book: 'AI-01', file: 'assets/svg/fig-02-book-architecture.svg', code: 'AI-01 · FIG 02', title: '全書 11 章五階學習作業系統骨架圖', ref: '全書邏輯總覽', slide: 'decks/ai-learning-assistant.html#slide-2' },
    { book: 'AI-01', file: 'assets/svg/fig-03-framework-prompt-tiers.svg', code: 'AI-01 · FIG 03', title: '框架思維三支柱 × 入門三維 × 提問四層次階梯', ref: '圖 1.2 ＋ 圖 2.1 ＋ 圖 2.3 重繪', slide: 'decks/ai-learning-assistant.html#slide-4' },
    { book: 'AI-01', file: 'assets/svg/fig-04-metanarrative-bloom.svg', code: 'AI-01 · FIG 04', title: '元敘事四步反思引擎 × 智能導師布魯姆六層金字塔', ref: '第 2.5 節 ＋ 第 3.2 節重構', slide: 'decks/ai-learning-assistant.html#slide-5' },
    { book: 'AI-01', file: 'assets/svg/fig-05-classic-models-matrix.svg', code: 'AI-01 · FIG 05', title: '四大經典思維模型：刻意練習 × SQ3R × POA × 第一性原理', ref: '圖 5.1 至圖 5.5 整合重繪', slide: 'decks/ai-learning-assistant.html#slide-7' },
    { book: 'AI-01', file: 'assets/svg/fig-06-planning-workflow.svg', code: 'AI-01 · FIG 06', title: '最佳學習策略五步 × 三段規劃模板 × NLP 六層解碼', ref: '圖 6.1 ＋ 圖 6.2 ＋ 第 7.5 節', slide: 'decks/ai-learning-assistant.html#slide-9' },
    { book: 'AI-01', file: 'assets/svg/fig-07-error-loop-selflearn.svg', code: 'AI-01 · FIG 07', title: '錯題五步閉環 × 陌生領域三步 × 跨界五步與專家三略', ref: 'Ch8 ＋ 圖 9.1 / 9.2 / 9.3 重繪', slide: 'decks/ai-learning-assistant.html#slide-11' },
    { book: 'AI-01', file: 'assets/svg/fig-08-brain-memory-system.svg', code: 'AI-01 · FIG 08', title: '左右腦協同 × 記不住五大真因 × 三大記憶術對照', ref: '圖 10.1 至圖 10.6 重繪', slide: 'decks/ai-learning-assistant.html#slide-12' },
    { book: 'AI-01', file: 'assets/svg/fig-09-cornell-ai-system.svg', code: 'AI-01 · FIG 09', title: '康奈爾筆記三區黃金佈局 × 六類有效提問飛輪', ref: '圖 11.1 ＋ 圖 11.2 重繪', slide: 'decks/ai-learning-assistant.html#slide-13' },
    { book: 'AI-01', file: 'assets/svg/fig-10-argument-synthesis.svg', code: 'AI-01 · FIG 10', title: '全書 11 章論證脈絡因果疊代閉環圖', ref: '全書邏輯串聯原創圖', slide: 'decks/ai-learning-assistant.html#slide-14' },
  ];

  function highlightText(text, terms) {
    let html = esc(text || '');
    for (const t of terms) {
      if (!t) continue;
      const safe = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      html = html.replace(new RegExp(`(${safe})`, 'gi'), '<mark>$1</mark>');
    }
    return html;
  }

  async function copyText(str, label = '內容') {
    try {
      await navigator.clipboard.writeText(str);
      Auth.showToast(`已複製${label}至剪貼簿！`);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = str;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      Auth.showToast(`已複製${label}至剪貼簿！`);
    }
  }

  /* ---------------- Data Loading ---------------- */
  async function loadAllData() {
    const [libRes, idxRes, prRes] = await Promise.all([
      fetch('data/library.json').then((r) => r.json()),
      fetch('data/search-index.json').then((r) => r.json()),
      fetch('data/prompts-40.json').then((r) => r.json()),
    ]);
    state.library = libRes;
    state.searchIndex = idxRes.entries || [];
    state.promptsData = prRes;

    renderHeroMetrics();
    renderBookCategories();
    renderBooks();
    renderSvgGallery();
    renderPromptCategories();
    renderPrompts();
  }

  function renderHeroMetrics() {
    const books = state.library?.books || [];
    const pub = books.filter((b) => b.status === 'published');
    const slides = pub.reduce((acc, b) => acc + (b.slidesCount || 0), 0);
    const svgs = pub.reduce((acc, b) => acc + (b.svgCount || 0), 0);
    const prompts = state.promptsData?.count || 0;

    const set = (id, v) => { const el = document.getElementById(id); if (el) el.innerHTML = v; };
    set('metricBooks', `${pub.length} <span>/ ${books.length} 席</span>`);
    set('metricSlides', `${slides} <span>頁</span>`);
    set('metricSvgs', `${svgs} <span>張</span>`);
    set('metricPrompts', `${prompts} <span>組</span>`);
  }

  /* ---------------- Global Keyword Search ---------------- */
  function runGlobalSearch(rawQuery) {
    const q = String(rawQuery || '').trim();
    const panel = document.getElementById('globalSearchPanel');
    const listEl = document.getElementById('globalSearchList');
    const countEl = document.getElementById('globalSearchCount');
    if (!panel || !listEl || !countEl) return;

    if (!q) {
      panel.classList.add('hidden');
      return;
    }

    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const matches = [];

    // 1. Search slides & SVGs from search-index.json
    for (const item of state.searchIndex) {
      const hay = `${item.title} ${item.summary} ${item.archetype} ${item.page} ${item.bookTitle} ${(item.keywords || []).join(' ')}`.toLowerCase();
      if (terms.every((t) => hay.includes(t))) {
        matches.push({
          kind: item.type === 'svg' ? '重繪 SVG' : '簡報投影片',
          pillClass: item.type === 'svg' ? 'pill-gold' : 'pill-navy',
          code: `${item.bookCode} · ${item.page}`,
          title: item.title,
          snippet: item.summary,
          url: item.url,
          copyPayload: null,
        });
      }
    }

    // 2. Search 40 prompts
    for (const p of state.promptsData?.prompts || []) {
      const hay = `${p.id} ${p.title} ${p.categoryLabel} ${p.chapter} ${p.template}`.toLowerCase();
      if (terms.every((t) => hay.includes(t))) {
        matches.push({
          kind: '附錄提示詞',
          pillClass: 'pill-blue',
          code: `${p.id} · ${p.chapter}`,
          title: p.title,
          snippet: p.template.slice(0, 140) + (p.template.length > 140 ? '…' : ''),
          url: p.slideUrl,
          copyPayload: p.template,
          promptId: p.id,
        });
      }
    }

    // 3. Search team cloud notes
    for (const n of state.notes || []) {
      const hay = `${n.title} ${n.content} ${n.slide_ref} ${n.author_label}`.toLowerCase();
      if (terms.every((t) => hay.includes(t))) {
        matches.push({
          kind: '團隊雲端筆記',
          pillClass: 'pill-green',
          code: n.slide_ref,
          title: n.title,
          snippet: n.content,
          url: '#team-notes',
          copyPayload: null,
        });
      }
    }

    countEl.textContent = `關鍵字「${q}」共命中 ${matches.length} 筆結果`;
    panel.classList.remove('hidden');

    if (!matches.length) {
      listEl.innerHTML = `<div style="grid-column:1/-1;color:#64748B;font-size:13.5px;padding:8px 0;">查無相符結果，建議嘗試：<code>元敘事</code>、<code>康奈爾</code>、<code>POA</code>、<code>刻意練習</code>、<code>錯題</code>、<code>記憶宮殿</code>、<code>四層次</code>。</div>`;
      return;
    }

    listEl.innerHTML = matches.slice(0, 24).map((m, i) => `
      <div class="search-result-item">
        <div class="search-meta">
          <span class="pill ${m.pillClass}">${esc(m.kind)}</span>
          <span class="pill pill-slate">${esc(m.code)}</span>
        </div>
        <div style="font-weight:800;font-size:14px;color:#051C2C;line-height:1.35;">${highlightText(m.title, terms)}</div>
        <div style="font-size:12.5px;color:#475569;line-height:1.5;">${highlightText(m.snippet, terms)}</div>
        <div style="margin-top:auto;padding-top:6px;display:flex;gap:8px;flex-wrap:wrap;">
          <a class="btn btn-primary btn-sm" href="${esc(m.url)}">前往檢視 →</a>
          ${m.copyPayload ? `<button class="btn btn-outline btn-sm" data-copy-search="${i}">複製提示詞</button>` : ''}
        </div>
      </div>
    `).join('');

    listEl.querySelectorAll('[data-copy-search]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-copy-search'));
        if (matches[idx]?.copyPayload) copyText(matches[idx].copyPayload, `提示詞 ${matches[idx].promptId}`);
      });
    });
  }

  /* ---------------- Extensible Book Library ---------------- */
  function renderBookCategories() {
    const wrap = document.getElementById('bookCategoryTabs');
    if (!wrap || !state.library) return;
    wrap.innerHTML = state.library.categories.map((c) => `
      <button class="tab-btn ${c.id === state.activeBookCat ? 'active' : ''}" data-book-cat="${esc(c.id)}">${esc(c.label)}</button>
    `).join('');
    wrap.querySelectorAll('[data-book-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeBookCat = btn.getAttribute('data-book-cat');
        renderBookCategories();
        renderBooks();
      });
    });
  }

  function renderBooks() {
    const grid = document.getElementById('booksGrid');
    if (!grid || !state.library) return;
    const books = state.library.books.filter(
      (b) => state.activeBookCat === 'all' || b.category === state.activeBookCat,
    );

    grid.innerHTML = books.map((b) => {
      if (b.status === 'published') {
        const modsHtml = (b.modules || []).map((m) => `
          <a class="module-chip" href="${esc(b.deckUrl)}#slide-${m.slide}">
            <strong>${esc(m.range)} · ${esc(m.name)}</strong>
            <span>${esc(m.desc)}</span>
          </a>
        `).join('');

        return `
          <article class="book-card book-card--featured">
            <div class="book-visual">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <span class="pill pill-navy">${esc(b.code)} · ${esc(b.badge)}</span>
                <span style="font-size:11.5px;color:#64748B;">點擊圖表可全螢幕放大</span>
              </div>
              <img src="${esc(b.coverSvg)}" alt="${esc(b.title)} 核心公式重繪圖" data-zoom-svg="${esc(b.coverSvg)}" data-zoom-title="${esc(b.title)} — 核心範式重繪圖">
              <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
                <span class="pill pill-blue">${b.slidesCount} 頁麥肯錫簡報</span>
                <span class="pill pill-gold">${b.svgCount} 張原創重繪 SVG</span>
                ${b.promptsCount > 0 ? `<span class="pill pill-green">${b.promptsCount} 組即用提示詞</span>` : ''}
              </div>
            </div>
            <div class="book-body">
              <div>
                <div style="font-size:11.5px;font-weight:700;color:#0284C7;margin-bottom:4px;">${esc(b.categoryLabel)} ｜ ${esc(b.readingTime)}</div>
                <h3 class="book-title">${esc(b.title)}</h3>
                <p class="book-subtitle">${esc(b.author)}</p>
                <div style="font-size:11.5px;color:#64748B;margin-top:2px;">${esc(b.sourceMeta)}</div>
              </div>
              <div class="book-thesis"><strong>一句話核心主張：</strong>${esc(b.coreThesis)}</div>
              <div class="module-chips">${modsHtml}</div>
              <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:auto;padding-top:8px;">
                <a class="btn btn-primary" href="${esc(b.deckUrl)}">開啟 10 分鐘麥肯錫簡報 →</a>
                ${b.promptsCount > 0 ? `<a class="btn btn-outline" href="#prompts-section">檢索 ${b.promptsCount} 組提示詞</a>` : ''}
                <a class="btn btn-outline" href="#svg-gallery" data-filter-svg="${esc(b.code)}">瀏覽 ${b.svgCount} 張重繪 SVG</a>
              </div>
            </div>
          </article>
        `;
      }

      return `
        <article class="book-card book-card--planned">
          <div class="book-body">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span class="pill pill-slate">${esc(b.code)} · ${esc(b.badge)}</span>
              <span style="font-size:11.5px;color:#64748B;">${esc(b.categoryLabel)}</span>
            </div>
            <h3 class="book-title" style="font-size:17px;">${esc(b.title)}</h3>
            <p class="book-subtitle" style="font-size:12.5px;">${esc(b.subtitle)}</p>
            <div style="font-size:12px;color:#475569;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:8px;padding:10px 12px;">
              ${esc(b.coreThesis)}
            </div>
            <div style="margin-top:auto;padding-top:6px;display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:#64748B;">
              <span>${esc(b.sourceMeta)}</span>
            </div>
          </div>
        </article>
      `;
    }).join('');

    bindSvgZoomTriggers(grid);
    grid.querySelectorAll('[data-filter-svg]').forEach((a) => {
      a.addEventListener('click', () => {
        state.activeSvgBook = a.getAttribute('data-filter-svg') || 'all';
        renderSvgGallery();
      });
    });
  }

  /* ---------------- 34 Redrawn SVG Gallery ---------------- */
  function renderSvgBookTabs() {
    const wrap = document.getElementById('svgBookTabs');
    if (!wrap) return;
    const tabs = [
      { id: 'all', label: `全部圖解 (${SVG_GALLERY.length})` },
      { id: 'AI-04', label: 'AI-04 ima×WorkBuddy (8)' },
      { id: 'AI-03', label: 'AI-03 Codex實戰 (8)' },
      { id: 'AI-02', label: 'AI-02 讀懂 Token (8)' },
      { id: 'AI-01', label: 'AI-01 學習助手 (10)' },
    ];
    wrap.innerHTML = tabs.map((t) => `
      <button class="tab-btn ${t.id === state.activeSvgBook ? 'active' : ''}" data-svg-book="${esc(t.id)}">${esc(t.label)}</button>
    `).join('');
    wrap.querySelectorAll('[data-svg-book]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeSvgBook = btn.getAttribute('data-svg-book');
        renderSvgBookTabs();
        renderSvgGallery();
      });
    });
  }

  function renderSvgGallery() {
    renderSvgBookTabs();
    const grid = document.getElementById('svgGalleryGrid');
    if (!grid) return;
    const list = state.activeSvgBook === 'all'
      ? SVG_GALLERY
      : SVG_GALLERY.filter((item) => item.book === state.activeSvgBook);
    grid.innerHTML = list.map((item) => `
      <div class="svg-card">
        <div class="svg-thumb" data-zoom-svg="${esc(item.file)}" data-zoom-title="${esc(item.code)} · ${esc(item.title)}">
          <img src="${esc(item.file)}" alt="${esc(item.title)}" loading="lazy">
        </div>
        <div class="svg-info">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <span class="pill ${item.book === 'AI-04' ? 'pill-green' : item.book === 'AI-03' ? 'pill-gold' : item.book === 'AI-02' ? 'pill-blue' : 'pill-navy'}">${esc(item.code)}</span>
            <span style="font-size:11px;color:#64748B;">${esc(item.ref)}</span>
          </div>
          <div style="font-weight:800;font-size:14px;color:#051C2C;">${esc(item.title)}</div>
          <div style="margin-top:auto;display:flex;gap:8px;padding-top:4px;">
            <button class="btn btn-outline btn-sm" data-zoom-svg="${esc(item.file)}" data-zoom-title="${esc(item.code)} · ${esc(item.title)}">全螢幕檢視</button>
            <a class="btn btn-blue btn-sm" href="${esc(item.slide)}">直達簡報頁 →</a>
          </div>
        </div>
      </div>
    `).join('');
    bindSvgZoomTriggers(grid);
  }

  function bindSvgZoomTriggers(rootEl) {
    rootEl.querySelectorAll('[data-zoom-svg]').forEach((el) => {
      el.addEventListener('click', () => {
        const src = el.getAttribute('data-zoom-svg');
        const title = el.getAttribute('data-zoom-title') || 'SVG 圖解預覽';
        const modal = document.getElementById('svgZoomModal');
        const img = document.getElementById('svgZoomImg');
        const hd = document.getElementById('svgZoomTitle');
        if (modal && img && hd) {
          hd.textContent = title;
          img.src = src;
          img.alt = title;
          modal.classList.remove('hidden');
        }
      });
    });
  }

  /* ---------------- 40 Practical Prompts Explorer ---------------- */
  function renderPromptCategories() {
    const wrap = document.getElementById('promptCategoryTabs');
    if (!wrap || !state.promptsData) return;
    wrap.innerHTML = state.promptsData.categories.map((c) => `
      <button class="tab-btn ${c.id === state.activePromptCat ? 'active' : ''}" data-prompt-cat="${esc(c.id)}">${esc(c.label)}</button>
    `).join('');
    wrap.querySelectorAll('[data-prompt-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activePromptCat = btn.getAttribute('data-prompt-cat');
        renderPromptCategories();
        renderPrompts();
      });
    });
  }

  function renderPrompts() {
    const grid = document.getElementById('promptGrid');
    const cnt = document.getElementById('promptMatchCount');
    if (!grid || !state.promptsData) return;

    const q = state.promptQuery.trim().toLowerCase();
    const terms = q ? q.split(/\s+/).filter(Boolean) : [];

    const filtered = state.promptsData.prompts.filter((p) => {
      if (state.activePromptCat !== 'all' && p.category !== state.activePromptCat) return false;
      if (!terms.length) return true;
      const hay = `${p.id} ${p.title} ${p.categoryLabel} ${p.template}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });

    if (cnt) cnt.textContent = `顯示 ${filtered.length} / ${state.promptsData.count} 組提示詞`;

    grid.innerHTML = filtered.map((p) => `
      <div class="prompt-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="pill pill-navy">${esc(p.id)}</span>
          <span class="pill pill-blue">${esc(p.categoryLabel)} · ${esc(p.chapter)}</span>
        </div>
        <div style="font-weight:800;font-size:14.5px;color:#051C2C;">${highlightText(p.title, terms)}</div>
        <pre class="prompt-pre">${highlightText(p.template, terms)}</pre>
        <div style="display:flex;gap:8px;justify-content:space-between;align-items:center;margin-top:auto;">
          <button class="btn btn-accent btn-sm" data-copy-prompt="${esc(p.id)}">一鍵複製提示詞</button>
          <a class="btn btn-outline btn-sm" href="${esc(p.slideUrl)}">對應簡報頁 →</a>
        </div>
      </div>
    `).join('');

    grid.querySelectorAll('[data-copy-prompt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-copy-prompt');
        const found = state.promptsData.prompts.find((x) => x.id === id);
        if (found) copyText(found.template, `提示詞 ${found.id}（${found.title}）`);
      });
    });
  }

  /* ---------------- Supabase RLS Team Cloud Notes ---------------- */
  const NOTE_TYPE_LABEL = {
    insight: { text: '洞見萃取', cls: 'pill-navy', itemCls: '' },
    action: { text: '行動實驗', cls: 'pill-gold', itemCls: 'note-item--action' },
    prompt_exp: { text: '提示詞實測', cls: 'pill-blue', itemCls: '' },
    question: { text: '討論與查核', cls: 'pill-slate', itemCls: 'note-item--question' },
  };

  async function loadTeamNotes() {
    const listEl = document.getElementById('teamNotesList');
    if (!Auth.sb || !listEl) return;

    const { data, error } = await Auth.sb
      .from('ai_learn_notes')
      .select('id,book_slug,slide_ref,note_type,title,content,author_label,status,created_at')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      listEl.innerHTML = `<div class="gate-error">無法載入雲端筆記：${esc(error.message)}</div>`;
      return;
    }

    state.notes = data || [];
    if (!state.notes.length) {
      listEl.innerHTML = `<div style="color:#64748B;font-size:13px;">尚無團隊筆記，歡迎新增第一則實戰心得！</div>`;
      return;
    }

    listEl.innerHTML = state.notes.map((n) => {
      const meta = NOTE_TYPE_LABEL[n.note_type] || NOTE_TYPE_LABEL.insight;
      const applied = n.status === 'applied';
      return `
        <div class="note-item ${meta.itemCls}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <span class="pill ${meta.cls}">${esc(meta.text)}</span>
              <span class="pill pill-slate">${esc(n.slide_ref)}</span>
              <span class="pill ${applied ? 'pill-green' : 'pill-gold'}">${applied ? '已落地應用' : '持續追蹤'}</span>
            </div>
            <span style="font-size:11px;color:#64748B;">${esc(n.author_label)} · ${esc(Auth.twDate(n.created_at))}</span>
          </div>
          <div style="font-weight:800;font-size:14.5px;color:#051C2C;margin-bottom:4px;">${esc(n.title)}</div>
          <div style="font-size:13px;color:#334155;white-space:pre-line;">${esc(n.content)}</div>
          ${Auth.permissions.can_edit ? `
            <div style="margin-top:10px;display:flex;gap:8px;">
              <button class="btn btn-outline btn-sm" data-toggle-note="${esc(n.id)}" data-next-status="${applied ? 'open' : 'applied'}">
                ${applied ? '標記為追蹤中' : '✓ 標記為已落地'}
              </button>
              ${Auth.permissions.is_admin ? `<button class="btn btn-outline btn-sm" style="color:#BE123C;border-color:#FECDD3;" data-del-note="${esc(n.id)}">刪除</button>` : ''}
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-toggle-note]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-toggle-note');
        const nextStatus = btn.getAttribute('data-next-status');
        const { error: uErr } = await Auth.sb
          .from('ai_learn_notes')
          .update({ status: nextStatus, updated_at: new Date().toISOString() })
          .eq('id', id);
        if (uErr) return Auth.showToast('更新狀態失敗：' + uErr.message, true);
        Auth.showToast('已更新團隊共學筆記狀態！');
        loadTeamNotes();
      });
    });

    listEl.querySelectorAll('[data-del-note]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!confirm('確定刪除此則團隊共學筆記？')) return;
        const id = btn.getAttribute('data-del-note');
        const { error: dErr } = await Auth.sb.from('ai_learn_notes').delete().eq('id', id);
        if (dErr) return Auth.showToast('刪除失敗：' + dErr.message, true);
        Auth.showToast('已刪除該則筆記。');
        loadTeamNotes();
      });
    });
  }

  async function submitTeamNote(e) {
    e.preventDefault();
    if (!Auth.sb) return;
    const title = String(document.getElementById('noteTitle')?.value || '').trim();
    const content = String(document.getElementById('noteContent')?.value || '').trim();
    const noteType = String(document.getElementById('noteType')?.value || 'insight');
    const slideRef = String(document.getElementById('noteSlideRef')?.value || '全書總覽').trim();

    if (!title || !content) {
      return Auth.showToast('請填寫標題與心得內容。', true);
    }

    const btn = document.getElementById('noteSubmitBtn');
    if (btn) btn.disabled = true;
    try {
      const { error } = await Auth.sb.from('ai_learn_notes').insert([{
        book_slug: 'ai-learning-assistant',
        slide_ref: slideRef,
        note_type: noteType,
        title,
        content,
        author_label: Auth.keyLabel || '團隊成員',
        status: 'open',
      }]);
      if (error) throw error;
      document.getElementById('teamNoteForm')?.reset();
      Auth.showToast('已同步新增至 Supabase 團隊共學雲端資料庫！');
      await loadTeamNotes();
    } catch (err) {
      Auth.showToast('寫入筆記失敗：' + (err.message || err), true);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  /* ---------------- OWNER/ADMIN 60-Day Key Management Console ---------------- */
  async function loadAdminKeyConsole() {
    const tbody = document.getElementById('adminKeysTableBody');
    const logBody = document.getElementById('adminAuditLogBody');
    const noticeInput = document.getElementById('adminNoticeInput');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="7" style="color:#64748B;">載入雲端金鑰清單中…</td></tr>';
    try {
      const res = await Auth.apiCall({ action: 'admin_overview' });
      if (noticeInput && res.config) noticeInput.value = res.config.portal_notice || '';

      tbody.innerHTML = (res.keys || []).map((k) => {
        const expMs = Date.parse(k.expires_at);
        const daysLeft = Number.isFinite(expMs) ? Math.ceil((expMs - Date.now()) / 86400000) : 60;
        const expired = k.enforce_expiry && daysLeft <= 0;
        const statusPill = !k.enabled
          ? '<span class="pill pill-slate">已停用／舊鑰</span>'
          : expired
          ? '<span class="pill" style="background:#FFF1F2;color:#BE123C;">滿 60 天鎖定</span>'
          : daysLeft <= 14
          ? `<span class="pill pill-gold">即將到期 (${daysLeft}天)</span>`
          : `<span class="pill pill-green">有效 (餘 ${daysLeft} 天)</span>`;

        return `
          <tr>
            <td><strong>${esc(k.label)}</strong>${k.is_current ? ' <span class="pill pill-blue">目前使用中</span>' : ''}<div style="font-size:11px;color:#64748B;">${esc(k.department)}</div></td>
            <td><code>${esc(k.key_hint)}</code></td>
            <td><span class="pill pill-navy">${esc(k.scope.toUpperCase())}</span></td>
            <td>${statusPill}</td>
            <td>${esc(Auth.twDate(k.expires_at))}</td>
            <td>${k.usage_count || 0} 次<div style="font-size:10.5px;color:#64748B;">${k.last_used_at ? esc(Auth.twDate(k.last_used_at)) : '尚未登入'}</div></td>
            <td style="white-space:nowrap;">
              <button class="btn btn-accent btn-sm" data-admin-rotate="${esc(k.id)}">60天換發</button>
              ${!k.is_current ? `<button class="btn btn-outline btn-sm" data-admin-toggle="${esc(k.id)}" data-next="${!k.enabled}">${k.enabled ? '停用' : '啟用'}</button>` : ''}
              ${!k.is_current ? `<button class="btn btn-outline btn-sm" style="color:#BE123C;" data-admin-del="${esc(k.id)}">刪除</button>` : ''}
            </td>
          </tr>
        `;
      }).join('');

      if (logBody) {
        logBody.innerHTML = (res.audit_logs || []).slice(0, 20).map((l) => `
          <tr>
            <td style="white-space:nowrap;">${esc(Auth.twFull(l.created_at))}</td>
            <td>${esc(l.actor_label)}</td>
            <td><code>${esc(l.action)}</code></td>
            <td>${esc(l.target || '—')}</td>
          </tr>
        `).join('');
      }

      tbody.querySelectorAll('[data-admin-rotate]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!confirm('確定立即執行 60 天金鑰換發？舊金鑰將立即失效並產生一組全新 60 天效期金鑰。')) return;
          try {
            const out = await Auth.apiCall({ action: 'admin_rotate_key', id: btn.getAttribute('data-admin-rotate') });
            if (out.self_rotated && out.gate_token) {
              Auth.setGateToken(out.gate_token);
              if (out.rotation) Auth.rotation = out.rotation;
              Auth.updateRotationUI();
            }
            showIssuedKeyResult(out.key?.label || '金鑰', out.plaintext_key, out.key?.expires_at);
            loadAdminKeyConsole();
          } catch (err) {
            Auth.showToast(err.message, true);
          }
        });
      });

      tbody.querySelectorAll('[data-admin-toggle]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          try {
            await Auth.apiCall({
              action: 'update_access_key',
              id: btn.getAttribute('data-admin-toggle'),
              enabled: btn.getAttribute('data-next') === 'true',
            });
            Auth.showToast('已更新金鑰啟用狀態。');
            loadAdminKeyConsole();
          } catch (err) {
            Auth.showToast(err.message, true);
          }
        });
      });

      tbody.querySelectorAll('[data-admin-del]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!confirm('確定永久刪除此筆金鑰紀錄？')) return;
          try {
            await Auth.apiCall({ action: 'delete_access_key', id: btn.getAttribute('data-admin-del') });
            Auth.showToast('已刪除該組金鑰紀錄。');
            loadAdminKeyConsole();
          } catch (err) {
            Auth.showToast(err.message, true);
          }
        });
      });
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="7" style="color:#BE123C;">${esc(err.message)}</td></tr>`;
    }
  }

  function showIssuedKeyResult(label, plaintext, expiresAt) {
    const box = document.getElementById('adminIssuedKeyBanner');
    if (!box) return;
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
        <div>
          <strong>🔑 新金鑰已簽發（僅顯示一次，後端僅存 Salted SHA-256 雜湊）：</strong>
          <div style="margin-top:4px;">對象：<strong>${esc(label)}</strong> ｜ 60 天效期至 <strong>${esc(Auth.twDate(expiresAt))}</strong></div>
          <div style="margin-top:6px;"><code style="font-size:16px;padding:4px 10px;background:#fff;border:1.5px solid #047857;border-radius:6px;user-select:all;">${esc(plaintext)}</code></div>
        </div>
        <button class="btn btn-primary btn-sm" id="copyIssuedKeyBtn">複製新金鑰</button>
      </div>
    `;
    box.classList.remove('hidden');
    document.getElementById('copyIssuedKeyBtn')?.addEventListener('click', () => copyText(plaintext, '新簽發金鑰'));
  }

  window.__refreshAdminKeyConsole = loadAdminKeyConsole;

  /* ---------------- Event Binding ---------------- */
  function bindEvents() {
    const searchInput = document.getElementById('globalSearchInput');
    const searchBtn = document.getElementById('globalSearchBtn');
    const clearSearchBtn = document.getElementById('clearGlobalSearchBtn');

    let timer = null;
    searchInput?.addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(() => runGlobalSearch(searchInput.value), 160);
    });
    searchInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runGlobalSearch(searchInput.value);
      }
    });
    searchBtn?.addEventListener('click', () => runGlobalSearch(searchInput?.value || ''));
    clearSearchBtn?.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      runGlobalSearch('');
    });

    document.querySelectorAll('[data-search-chip]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const kw = chip.getAttribute('data-search-chip');
        if (searchInput) searchInput.value = kw;
        runGlobalSearch(kw);
        document.getElementById('globalSearchPanel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInput?.focus();
      }
      if (e.key === 'Escape') {
        document.getElementById('svgZoomModal')?.classList.add('hidden');
        document.getElementById('rotateKeyModal')?.classList.add('hidden');
        document.getElementById('adminKeyModal')?.classList.add('hidden');
      }
    });

    const promptSearch = document.getElementById('promptSearchInput');
    promptSearch?.addEventListener('input', () => {
      state.promptQuery = promptSearch.value;
      renderPrompts();
    });

    document.getElementById('closeSvgZoomBtn')?.addEventListener('click', () => {
      document.getElementById('svgZoomModal')?.classList.add('hidden');
    });
    document.getElementById('svgZoomModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'svgZoomModal') e.currentTarget.classList.add('hidden');
    });

    document.getElementById('teamNoteForm')?.addEventListener('submit', submitTeamNote);

    // Admin Key Console
    document.getElementById('openAdminKeyConsoleBtn')?.addEventListener('click', () => {
      document.getElementById('adminIssuedKeyBanner')?.classList.add('hidden');
      document.getElementById('adminKeyModal')?.classList.remove('hidden');
      loadAdminKeyConsole();
    });
    document.getElementById('closeAdminKeyModalBtn')?.addEventListener('click', () => {
      document.getElementById('adminKeyModal')?.classList.add('hidden');
    });

    document.getElementById('adminCreateKeyForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const label = String(document.getElementById('newKeyLabel')?.value || '').trim();
      const department = String(document.getElementById('newKeyDept')?.value || 'AI 學習共學團隊').trim();
      const scope = String(document.getElementById('newKeyScope')?.value || 'member');
      const expiresDays = Number(document.getElementById('newKeyDays')?.value || 60);
      try {
        const res = await Auth.apiCall({
          action: 'create_access_key',
          label,
          department,
          scope,
          expires_days: expiresDays,
        });
        e.target.reset();
        const daysEl = document.getElementById('newKeyDays');
        if (daysEl) daysEl.value = '60';
        showIssuedKeyResult(res.key.label, res.plaintext_key, res.key.expires_at);
        Auth.showToast('已簽發全新 60 天存取金鑰！');
        loadAdminKeyConsole();
      } catch (err) {
        Auth.showToast(err.message, true);
      }
    });

    document.getElementById('adminNoticeForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const notice = String(document.getElementById('adminNoticeInput')?.value || '').trim();
      try {
        await Auth.apiCall({ action: 'update_portal_config', portal_notice: notice });
        Auth.config.portal_notice = notice;
        Auth.updateRotationUI();
        Auth.showToast('已更新知識庫公告訊息！');
      } catch (err) {
        Auth.showToast(err.message, true);
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    Auth.onReady(async () => {
      await loadAllData();
      await loadTeamNotes();
    });
    Auth.init();
  });
})();
