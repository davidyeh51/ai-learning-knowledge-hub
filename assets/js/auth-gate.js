/**
 * AI 學習知識庫 (ai-learning-knowledge-hub)
 * 開放共學存取與 Supabase 雲端連線核心 (AILearnAuth)
 * 已依需求取消 60 天存取金鑰門禁，所有知識庫與簡報內容皆免密碼直接瀏覽。
 */
(function (root) {
  'use strict';

  const SB_URL = 'https://cowljafosekwvxithwjd.supabase.co';
  const SB_PUB_KEY = 'sb_publishable_YP57cbbDJSP7-PvBgtKivA_25uDcp5n';
  const LEGACY_GATE_KEY = 'AI_LEARN_HUB_GATE_TOKEN_V1';

  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[c]));

  const twDate = (v) => {
    if (!v) return '—';
    try {
      return new Date(v).toLocaleDateString('zh-TW', {
        timeZone: 'Asia/Taipei',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      });
    } catch {
      return String(v);
    }
  };

  const twFull = (v) => {
    if (!v) return '—';
    try {
      return new Date(v).toLocaleString('zh-TW', {
        timeZone: 'Asia/Taipei',
        hour12: false,
      });
    } catch {
      return String(v);
    }
  };

  function showToast(msg, isError = false) {
    let el = document.getElementById('aiToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'aiToast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.className = 'ai-toast ' + (isError ? 'ai-toast--err' : 'ai-toast--ok');
    el.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      el.hidden = true;
    }, 4200);
  }

  const sbClient = window.supabase
    ? window.supabase.createClient(SB_URL, SB_PUB_KEY, {
        auth: {
          storageKey: 'AI_LEARN_HUB_SB_AUTH_V1',
          persistSession: true,
          autoRefreshToken: true,
        },
      })
    : null;

  const AILearnAuth = {
    sb: sbClient,
    url: SB_URL,
    pubKey: SB_PUB_KEY,
    esc,
    twDate,
    twFull,
    showToast,
    unlocked: true,
    sessionReady: false,
    keyLabel: '共學團隊成員',
    department: 'AI 學習共學團隊',
    permissions: {
      role: 'member',
      is_owner: false,
      is_admin: false,
      can_manage_keys: false,
      can_rotate: false,
      can_export: true,
      can_edit: true,
    },
    config: {},
    onReadyCallbacks: [],
    onSessionCallbacks: [],

    onReady(fn) {
      if (this._inited) fn(this);
      else this.onReadyCallbacks.push(fn);
    },

    onSessionReady(fn) {
      if (this.sessionReady) fn(this);
      else this.onSessionCallbacks.push(fn);
    },

    async ensureOpenSession() {
      if (!this.sb) return;
      try {
        const resp = await fetch(`${SB_URL}/functions/v1/ai-learn-session`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: SB_PUB_KEY,
          },
          body: '{}',
        });
        if (resp.ok) {
          const res = await resp.json();
          if (res.session?.access_token && res.session?.refresh_token) {
            await this.sb.auth.setSession({
              access_token: res.session.access_token,
              refresh_token: res.session.refresh_token,
            });
          }
          if (res.config?.portal_notice) {
            this.config = res.config;
            const noticeEl = document.getElementById('portalNoticeText');
            if (noticeEl) {
              noticeEl.textContent = res.config.portal_notice;
              noticeEl.parentElement?.classList.remove('hidden');
            }
          }
        }
      } catch (e) {
        console.warn('Supabase open session notice:', e);
      } finally {
        this.sessionReady = true;
        while (this.onSessionCallbacks.length) {
          const fn = this.onSessionCallbacks.shift();
          try { fn(this); } catch (err) { console.error(err); }
        }
      }
    },

    async init() {
      this._inited = true;
      this.unlocked = true;
      try {
        sessionStorage.removeItem(LEGACY_GATE_KEY);
        localStorage.removeItem(LEGACY_GATE_KEY);
      } catch {}

      document.getElementById('authGateOverlay')?.remove();
      document.getElementById('protectedAppRoot')?.classList.remove('hidden');

      while (this.onReadyCallbacks.length) {
        const fn = this.onReadyCallbacks.shift();
        try { fn(this); } catch (e) { console.error(e); }
      }

      if (document.getElementById('teamNotesList') || document.getElementById('portalNoticeText')) {
        await this.ensureOpenSession();
      }
    },
  };

  root.AILearnAuth = AILearnAuth;
})(window);
