/**
 * AI 學習知識庫 (ai-learning-knowledge-hub)
 * 60 天強制輪替存取金鑰門禁與管理核心 (AILearnAuth)
 * 對接 Supabase Edge Function: ai-learn-admin
 * 安全原則：前端僅含公開 SUPABASE_URL 與 Publishable Key，絕無 service_role 私鑰或明文密碼
 */
(function (root) {
  'use strict';

  const SB_URL = 'https://cowljafosekwvxithwjd.supabase.co';
  const SB_PUB_KEY = 'sb_publishable_YP57cbbDJSP7-PvBgtKivA_25uDcp5n';
  const GATE_STORAGE_KEY = 'AI_LEARN_HUB_GATE_TOKEN_V1';

  const ROLE_LABELS = {
    owner: 'OWNER｜知識庫擁有者',
    admin: 'ADMIN｜管理員',
    member: 'MEMBER｜共學團隊成員',
    viewer: 'VIEWER｜唯讀訪客',
  };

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
    ROLE_LABELS,
    esc,
    twDate,
    twFull,
    showToast,
    unlocked: false,
    keyLabel: '',
    department: '',
    permissions: {
      role: 'viewer',
      is_owner: false,
      is_admin: false,
      can_manage_keys: false,
      can_rotate: true,
      can_export: false,
      can_edit: false,
    },
    rotation: null,
    config: {},
    onReadyCallbacks: [],

    onReady(fn) {
      if (this.unlocked) fn(this);
      else this.onReadyCallbacks.push(fn);
    },

    getGateToken() {
      return sessionStorage.getItem(GATE_STORAGE_KEY) || localStorage.getItem(GATE_STORAGE_KEY) || '';
    },

    setGateToken(tok) {
      if (tok) {
        sessionStorage.setItem(GATE_STORAGE_KEY, tok);
        localStorage.setItem(GATE_STORAGE_KEY, tok);
      } else {
        sessionStorage.removeItem(GATE_STORAGE_KEY);
        localStorage.removeItem(GATE_STORAGE_KEY);
      }
    },

    async apiCall(body) {
      const gt = this.getGateToken();
      const headers = {
        'Content-Type': 'application/json',
        apikey: SB_PUB_KEY,
      };
      if (gt) headers['x-ai-learn-gate'] = gt;

      const resp = await fetch(`${SB_URL}/functions/v1/ai-learn-admin`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ ...body, gate_token: gt }),
      });
      const data = await resp.json().catch(() => ({ error: '伺服器回應格式異常' }));
      if (!resp.ok) throw new Error(data.error || `驗證錯誤 (HTTP ${resp.status})`);
      return data;
    },

    generateStrongKey(prefix = 'AILR') {
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const seg = (n) => {
        const arr = new Uint8Array(n);
        crypto.getRandomValues(arr);
        return Array.from(arr, (x) => chars[x % chars.length]).join('');
      };
      return `${prefix}-${seg(4)}-${seg(4)}`;
    },

    showGate(errMsg = '') {
      this.unlocked = false;
      const gateEl = document.getElementById('authGateOverlay');
      const appEl = document.getElementById('protectedAppRoot');
      if (gateEl) gateEl.classList.remove('hidden');
      if (appEl) appEl.classList.add('hidden');

      const errBox = document.getElementById('gateErrorMsg');
      if (errBox) {
        errBox.textContent = errMsg || '';
        errBox.classList.toggle('hidden', !errMsg);
      }
      setTimeout(() => document.getElementById('gateKeyInput')?.focus(), 60);
    },

    async applySession(res) {
      if (res.session?.access_token && res.session?.refresh_token && this.sb) {
        try {
          await this.sb.auth.setSession({
            access_token: res.session.access_token,
            refresh_token: res.session.refresh_token,
          });
        } catch (e) {
          console.warn('RLS session sync warning:', e);
        }
      }
      this.unlocked = true;
      this.keyLabel = res.key_label || '授權成員';
      this.department = res.department || 'AI 學習共學團隊';
      this.permissions = { ...this.permissions, ...(res.permissions || {}) };
      this.rotation = res.rotation || null;
      this.config = res.config || {};

      const gateEl = document.getElementById('authGateOverlay');
      const appEl = document.getElementById('protectedAppRoot');
      if (gateEl) gateEl.classList.add('hidden');
      if (appEl) appEl.classList.remove('hidden');

      this.updateRotationUI();

      while (this.onReadyCallbacks.length) {
        const fn = this.onReadyCallbacks.shift();
        try { fn(this); } catch (e) { console.error(e); }
      }
    },

    updateRotationUI() {
      const pill = document.getElementById('keyRotationPill');
      const banner = document.getElementById('keyRotationBanner');
      const bannerTxt = document.getElementById('keyRotationBannerText');
      const adminBtn = document.getElementById('openAdminKeyConsoleBtn');
      const noticeEl = document.getElementById('portalNoticeText');

      if (adminBtn) {
        adminBtn.classList.toggle('hidden', !this.permissions.is_admin);
      }

      if (noticeEl && this.config?.portal_notice) {
        noticeEl.textContent = this.config.portal_notice;
        noticeEl.parentElement?.classList.remove('hidden');
      }

      if (this.rotation && pill) {
        const days = this.rotation.days_remaining;
        pill.textContent = `${this.keyLabel} · 金鑰餘 ${days} 天`;
        pill.title = `目前金鑰 (${this.rotation.key_hint}) 效期至 ${twDate(this.rotation.due_at)}，每 60 天強制輪替一次`;
        pill.classList.toggle('rotation-pill--warn', Boolean(this.rotation.should_remind));
      }

      if (this.rotation && banner && bannerTxt) {
        if (this.rotation.should_remind) {
          bannerTxt.textContent = `⚠️ 金鑰 60 天輪替提醒：您目前使用的金鑰（${this.rotation.key_hint}）將於 ${twDate(this.rotation.due_at)} 到期（剩餘 ${this.rotation.days_remaining} 天），到期後將自動鎖定，請儘早完成更換。`;
          banner.classList.remove('hidden');
        } else {
          banner.classList.add('hidden');
        }
      }

      const rotSummary = document.getElementById('rotateCurrentSummary');
      if (rotSummary && this.rotation) {
        rotSummary.innerHTML = `目前身分：<strong>${esc(this.keyLabel)}</strong>（<code>${esc(this.rotation.key_hint)}</code>）｜下次 60 天到期日：<strong>${esc(twDate(this.rotation.due_at))}</strong>（剩餘 <strong>${this.rotation.days_remaining}</strong> 天）`;
      }
    },

    async init() {
      this.bindCommonEvents();
      const existingToken = this.getGateToken();
      if (!existingToken) {
        this.showGate('');
        return;
      }
      try {
        const res = await this.apiCall({ action: 'validate_gate' });
        if (res.gate_valid) {
          await this.applySession(res);
        } else {
          this.setGateToken('');
          this.showGate('通行憑證已失效或金鑰已屆 60 天輪替期限，請重新輸入最新金鑰。');
        }
      } catch (err) {
        this.setGateToken('');
        this.showGate(err.message || '連線驗證失敗，請重新輸入金鑰。');
      }
    },

    async submitUnlock(e) {
      if (e) e.preventDefault();
      const input = document.getElementById('gateKeyInput');
      const errBox = document.getElementById('gateErrorMsg');
      const btn = document.getElementById('gateSubmitBtn');
      const rawKey = String(input?.value || '').trim();

      if (!rawKey) {
        if (errBox) {
          errBox.textContent = '請輸入 60 天存取金鑰。';
          errBox.classList.remove('hidden');
        }
        return;
      }

      if (btn) {
        btn.disabled = true;
        btn.textContent = '雲端金鑰驗證中…';
      }
      if (errBox) errBox.classList.add('hidden');

      try {
        const res = await this.apiCall({ action: 'verify_key', access_key: rawKey });
        this.setGateToken(res.gate_token);
        if (input) input.value = '';
        await this.applySession(res);
        showToast(`歡迎進入 AI 學習知識庫，${res.key_label}！（60 天效期尚餘 ${res.rotation?.days_remaining ?? 60} 天）`);
      } catch (err) {
        if (errBox) {
          errBox.textContent = err.message || '存取金鑰驗證失敗';
          errBox.classList.remove('hidden');
        }
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.textContent = '驗證金鑰並進入知識庫 →';
        }
      }
    },

    async lockAndLogout() {
      this.setGateToken('');
      try {
        if (this.sb) await this.sb.auth.signOut({ scope: 'local' });
      } catch {}
      this.showGate('已安全鎖定並登出 AI 學習知識庫。');
    },

    openRotateModal() {
      const m = document.getElementById('rotateKeyModal');
      if (!m) return;
      document.getElementById('rotateKeyForm')?.reset();
      const msg = document.getElementById('rotateKeyFeedback');
      if (msg) { msg.textContent = ''; msg.classList.add('hidden'); }
      this.updateRotationUI();
      m.classList.remove('hidden');
      setTimeout(() => document.getElementById('rotCurrentKey')?.focus(), 50);
    },

    closeRotateModal() {
      document.getElementById('rotateKeyModal')?.classList.add('hidden');
    },

    fillGeneratedRotateKey() {
      const prefix = this.permissions.is_owner ? 'AILR' : this.permissions.is_admin ? 'ADMN' : 'TEAM';
      const k = this.generateStrongKey(prefix);
      const n1 = document.getElementById('rotNewKey1');
      const n2 = document.getElementById('rotNewKey2');
      if (n1) { n1.type = 'text'; n1.value = k; }
      if (n2) { n2.type = 'text'; n2.value = k; }
    },

    async submitRotateSelf(e) {
      if (e) e.preventDefault();
      const cur = String(document.getElementById('rotCurrentKey')?.value || '').trim();
      const n1 = String(document.getElementById('rotNewKey1')?.value || '').trim();
      const n2 = String(document.getElementById('rotNewKey2')?.value || '').trim();
      const msg = document.getElementById('rotateKeyFeedback');
      const btn = document.getElementById('rotSubmitBtn');

      if (n1 !== n2) {
        if (msg) {
          msg.className = 'gate-error';
          msg.textContent = '兩次輸入的新金鑰不一致，請確認後重試。';
          msg.classList.remove('hidden');
        }
        return;
      }

      if (btn) btn.disabled = true;
      try {
        const res = await this.apiCall({
          action: 'rotate_key',
          current_key: cur,
          new_key: n1,
        });
        this.setGateToken(res.gate_token);
        this.permissions = { ...this.permissions, ...(res.permissions || {}) };
        this.rotation = res.rotation;
        this.updateRotationUI();

        if (msg) {
          msg.className = 'gate-policy-box';
          msg.style.borderLeftColor = '#047857';
          msg.style.background = '#ECFDF5';
          msg.innerHTML = `
            <div><strong>✅ 60 天金鑰輪替成功！</strong>舊金鑰已立即作廢，新效期至 <strong>${esc(twDate(res.rotation?.due_at))}</strong>。</div>
            <div style="margin-top:6px;">請立即複製並妥善保存您的新金鑰：<code style="padding:3px 8px;background:#fff;border:1px solid #10B981;border-radius:4px;font-size:14px;user-select:all;">${esc(n1)}</code></div>
          `;
          msg.classList.remove('hidden');
        }
        showToast('已完成 60 天金鑰更換並重新起算 60 天週期！');
        if (typeof root.__refreshAdminKeyConsole === 'function') root.__refreshAdminKeyConsole();
      } catch (err) {
        if (msg) {
          msg.className = 'gate-error';
          msg.textContent = err.message || '更換金鑰失敗';
          msg.classList.remove('hidden');
        }
      } finally {
        if (btn) btn.disabled = false;
      }
    },

    bindCommonEvents() {
      if (this._bound) return;
      this._bound = true;
      document.getElementById('gateUnlockForm')?.addEventListener('submit', (e) => this.submitUnlock(e));
      document.getElementById('btnLockLogout')?.addEventListener('click', () => this.lockAndLogout());
      document.getElementById('openRotateKeyModalBtn')?.addEventListener('click', () => this.openRotateModal());
      document.getElementById('bannerRotateBtn')?.addEventListener('click', () => this.openRotateModal());
      document.getElementById('closeRotateKeyModalBtn')?.addEventListener('click', () => this.closeRotateModal());
      document.getElementById('btnGenRandomKey')?.addEventListener('click', () => this.fillGeneratedRotateKey());
      document.getElementById('rotateKeyForm')?.addEventListener('submit', (e) => this.submitRotateSelf(e));
    },
  };

  root.AILearnAuth = AILearnAuth;
})(window);
