/* =========================================================
   EN•joy Ergonomic Master Controller (patch_ergo_master.js)
   ・ヘッダー右上 🔔 通知アイコン常設（右下ボタン重なりを完全解消）
   ・☰メニューへ「UIデザイン切替（エルゴPro ⇄ クラシック）」＆「🛠️ 管理人メディア室」を格納
   ========================================================= */

(function () {
  if (window.__ENJOY_ERGO_MASTER__) return;
  window.__ENJOY_ERGO_MASTER__ = true;

  const UI_MODE_KEY = 'en_joy_ui_mode_v1';

  function getUiMode() {
    const v = localStorage.getItem(UI_MODE_KEY);
    return v === 'classic' ? 'classic' : 'ergo';
  }

  function applyUiMode(mode) {
    const next = mode === 'classic' ? 'classic' : 'ergo';
    localStorage.setItem(UI_MODE_KEY, next);
    document.documentElement.setAttribute('data-en-ui', next);
  }

  window.ENJOY_TOGGLE_UI_MODE = function () {
    const next = getUiMode() === 'ergo' ? 'classic' : 'ergo';
    applyUiMode(next);
    if (typeof enToast === 'function') {
      enToast(next === 'ergo' ? '✨ エルゴノミクスPro UI に切り替えました' : '🕰️ クラシック（今までのUI）に切り替えました');
    }
    return next;
  };

  function getUnreadCount() {
    try {
      const raw = JSON.parse(localStorage.getItem('en_ergo_hub_state_v1') || 'null');
      if (raw && Array.isArray(raw.actions)) {
        return raw.actions.filter(a => a && a.unread).length;
      }
    } catch (e) {}
    return 0;
  }

  function ensureHeaderNotifButton() {
    const inner = document.querySelector('#topHeader .header-inner');
    if (!inner) return;
    let btn = document.getElementById('enHeaderNotifBtn');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'enHeaderNotifBtn';
      btn.type = 'button';
      btn.setAttribute('aria-label', 'アクション通知を開く');
      btn.title = 'アクション・レスキュー・反応一覧';
      btn.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/>
          <path d="M13.73 21a2 2 0 0 1-3.46 0"/>
        </svg>
        <span class="en-hdr-notif-cnt" id="enHdrNotifBadge">0</span>
      `;
      const burger = document.getElementById('enUnifiedBurgerBtn');
      if (burger) inner.insertBefore(btn, burger);
      else inner.appendChild(btn);

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (typeof window.ENJOY_OPEN_ACTION_DRAWER === 'function') {
          window.ENJOY_OPEN_ACTION_DRAWER();
        } else {
          document.getElementById('enGlobalActionFab')?.click();
        }
      });
    }

    const badge = document.getElementById('enHdrNotifBadge');
    if (badge) {
      const cnt = getUnreadCount();
      badge.textContent = String(cnt);
      badge.classList.toggle('is-zero', cnt <= 0);
    }
  }

  function injectMasterItemsIntoMenuDrawer() {
    const body = document.getElementById('enHdrDrawerBody');
    if (!body || body.querySelector('#enMenuMasterSection')) return;
    const isErgo = getUiMode() === 'ergo';

    const sec = document.createElement('div');
    sec.id = 'enMenuMasterSection';
    sec.innerHTML = `
      <div class="en-hdr-d-sec-title">✨ デザイン切替 ＆ 管理人ツール</div>
      <div class="en-hdr-d-group">
        <button type="button" class="en-hdr-d-item highlight" id="enMenuSwitchUiMode">
          <span class="en-hdr-d-ico">${isErgo ? '✨' : '🕰️'}</span>
          <span class="en-hdr-d-txt">
            <strong>UIモード：${isErgo ? 'エルゴノミクスPro' : 'クラシック（今まで）'}</strong>
            <small>タップで新UIと今までのUIをいつでも切替できます</small>
          </span>
          <span class="en-hdr-d-arrow">切替</span>
        </button>
        <button type="button" class="en-hdr-d-item" id="enMenuOpenAdminMedia">
          <span class="en-hdr-d-ico">🛠️</span>
          <span class="en-hdr-d-txt">
            <strong>管理人メディア室（写真WebPアップ）</strong>
            <small>農家・野菜・料理写真のWeb登録＆シーズン採用審査</small>
          </span>
          <span class="en-hdr-d-arrow">開く ➔</span>
        </button>
      </div>
    `;
    body.prepend(sec);

    sec.querySelector('#enMenuSwitchUiMode')?.addEventListener('click', () => {
      window.ENJOY_TOGGLE_UI_MODE();
      sec.remove();
      injectMasterItemsIntoMenuDrawer();
    });
    sec.querySelector('#enMenuOpenAdminMedia')?.addEventListener('click', () => {
      document.getElementById('enHdrDrawerClose')?.click();
      if (typeof window.ENJOY_OPEN_ADMIN_MEDIA === 'function') {
        window.ENJOY_OPEN_ADMIN_MEDIA();
      } else {
        document.getElementById('enP4AdminFab')?.click();
      }
    });
  }


  /* === CONTEXT_FAB_UNIFIED_V1 === */
  const PLUS_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';

  function detectActiveMainTab() {
    const activeSec = document.querySelector('main .view-section.active');
    if (activeSec && activeSec.id) {
      const t = activeSec.id.replace('view-', '');
      if (['home', 'feed', 'en', 'tips', 'shop'].includes(t)) return t;
    }
    return (typeof enViewState !== 'undefined' && enViewState.activeMainTab) || 'home';
  }

  function resolveContextFabSpec() {
    const mainTab = detectActiveMainTab();

    // 1. 🌿 役立ちコーナー：今見ている4サブタブに合わせて切替
    if (mainTab === 'tips') {
      const activeTipTab = document.querySelector('#view-tips .en-tips-tab.active')?.getAttribute('data-tptab') || 'shun';
      if (activeTipTab === 'shun') {
        return {
          label: '旬写真を応募',
          fn: () => {
            if (typeof window.ENJOY_OPEN_USER_PHOTO_FORM === 'function') window.ENJOY_OPEN_USER_PHOTO_FORM();
            else document.getElementById('enP4OpenPhotoPost')?.click();
          }
        };
      }
      if (activeTipTab === 'recipe') {
        return {
          label: 'レシピ投稿',
          fn: () => {
            if (typeof window.ENJOY_OPEN_RECIPE_FORM === 'function') window.ENJOY_OPEN_RECIPE_FORM();
            else document.getElementById('enP4OpenRecipeForm')?.click();
          }
        };
      }
      if (activeTipTab === 'fifty') {
        return {
          label: '50:50登録',
          fn: () => {
            if (typeof window.ENJOY_OPEN_FIFTY_SHEET === 'function') window.ENJOY_OPEN_FIFTY_SHEET();
          }
        };
      }
      // ニュース・日程タブ（日程サブ表示中はマルシェ掲載へ直行）
      const activeNewsSub = document.querySelector('#view-tips [data-tnav].active')?.getAttribute('data-tnav') || 'news';
      if (activeNewsSub === 'events') {
        return {
          label: 'マルシェ掲載',
          fn: () => {
            if (typeof window.ENJOY_OPEN_EVENT_SHEET === 'function') window.ENJOY_OPEN_EVENT_SHEET();
          }
        };
      }
      return {
        label: '日程・50:50',
        fn: () => {
          if (typeof openEnSheetHtml !== 'function') return;
          openEnSheetHtml('役立ちへ登録する', 'マルシェ開催日程や50:50おすすめ商品を登録できます', `
            <button type="button" class="en-sheet-item" id="enFabTipEv"><span>📅 EN•joy / 主催マルシェ日程を掲載</span><span>➔</span></button>
            <button type="button" class="en-sheet-item" id="enFabTip50"><span>⚖️ 50:50 おすすめ商品を登録</span><span>➔</span></button>
            <button type="button" class="en-sheet-item" id="enFabTipRec"><span>👩‍🍳 旬レシピを投稿する</span><span>➔</span></button>
          `);
          setTimeout(() => {
            document.getElementById('enFabTipEv')?.addEventListener('click', () => { closeEnSheet(); window.ENJOY_OPEN_EVENT_SHEET?.(); });
            document.getElementById('enFabTip50')?.addEventListener('click', () => { closeEnSheet(); window.ENJOY_OPEN_FIFTY_SHEET?.(); });
            document.getElementById('enFabTipRec')?.addEventListener('click', () => { closeEnSheet(); window.ENJOY_OPEN_RECIPE_FORM?.(); });
          }, 0);
        }
      };
    }

    // 2. 🤝 縁：今見ている4サブタブに合わせて切替
    if (mainTab === 'feed') {
      const sub = (typeof enViewState !== 'undefined' && enViewState.enSubTab) || 'tweet';
      if (sub === 'people') {
        return {
          label: '出会いたいカード',
          fn: () => {
            if (typeof window.ENJOY_OPEN_MEET_CARD === 'function') window.ENJOY_OPEN_MEET_CARD();
            else document.getElementById('enP3EditMeetCardBtn')?.click();
          }
        };
      }
      if (sub === 'aidea') {
        return {
          label: '1人準備室',
          fn: () => {
            if (typeof window.ENJOY_CREATE_LAB === 'function') window.ENJOY_CREATE_LAB(true);
            else if (typeof openCreateSoloLabSheet === 'function') openCreateSoloLabSheet();
          }
        };
      }
      if (sub === 'research') {
        return {
          label: '意見を書く',
          fn: () => {
            const inp = document.getElementById('enPollFreeInput');
            if (inp) { inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); inp.focus(); }
          }
        };
      }
      return {
        label: 'つぶやく',
        fn: () => { if (typeof openCreateTweetSheet === 'function') openCreateTweetSheet(); }
      };
    }

    // 3. 🧪 開発室：1人準備室 / 共創ルーム作成
    if (mainTab === 'en') {
      return {
        label: 'ルーム作成',
        fn: () => {
          if (typeof openEnSheetHtml !== 'function') { window.ENJOY_CREATE_LAB?.(true); return; }
          openEnSheetHtml('🧪 開発ルームを新しくつくる', '1人準備室から始めて、後から共創ルームへ昇格もできます', `
            <button type="button" class="en-sheet-item" id="enFabNewSolo"><span>🟣 1人準備室をつくる（KJ法・ホワイトボード完備）</span><span>➔</span></button>
            <button type="button" class="en-sheet-item" id="enFabNewTeam"><span>🟢 共創ルームをつくる（色分け・PW・同業制御）</span><span>➔</span></button>
          `);
          setTimeout(() => {
            document.getElementById('enFabNewSolo')?.addEventListener('click', () => { closeEnSheet(); window.ENJOY_CREATE_LAB?.(true); });
            document.getElementById('enFabNewTeam')?.addEventListener('click', () => { closeEnSheet(); window.ENJOY_CREATE_LAB?.(false); });
          }, 0);
        }
      };
    }

    // 4. 🛒 マルシェ：15秒レスキュー出品へ直行
    if (mainTab === 'shop') {
      return {
        label: 'レスキュー出品',
        fn: () => {
          if (typeof window.ENJOY_OPEN_RESCUE_POST === 'function') window.ENJOY_OPEN_RESCUE_POST();
        }
      };
    }

    // 5. 🏠 ホーム：よく使う作成ショートカット
    return {
      label: 'クイック作成',
      fn: () => {
        if (typeof openEnSheetHtml !== 'function') return;
        openEnSheetHtml('＋ クイック作成', '今やりたいことを選んでください', `
          <button type="button" class="en-sheet-item" id="enFabHomeTw"><span>💬 つぶやき・ほしいを投稿</span><span>➔</span></button>
          <button type="button" class="en-sheet-item" id="enFabHomeRec"><span>👩‍🍳 30秒パシャッとレシピ投稿</span><span>➔</span></button>
          <button type="button" class="en-sheet-item" id="enFabHomeLab"><span>🟣 1人準備室（開発ノート）をつくる</span><span>➔</span></button>
          <button type="button" class="en-sheet-item" id="enFabHomeRsc"><span>🚨 15秒レスキュー出品（マルシェ）</span><span>➔</span></button>
        `);
        setTimeout(() => {
          document.getElementById('enFabHomeTw')?.addEventListener('click', () => { closeEnSheet(); if (typeof openCreateTweetSheet === 'function') openCreateTweetSheet(); });
          document.getElementById('enFabHomeRec')?.addEventListener('click', () => { closeEnSheet(); window.ENJOY_OPEN_RECIPE_FORM?.(); });
          document.getElementById('enFabHomeLab')?.addEventListener('click', () => { closeEnSheet(); window.ENJOY_CREATE_LAB?.(true); });
          document.getElementById('enFabHomeRsc')?.addEventListener('click', () => { closeEnSheet(); window.ENJOY_OPEN_RESCUE_POST?.(); });
        }, 0);
      }
    };
  }

  function syncUnifiedActionFab() {
    let fab = document.getElementById('en-action-fab');
    if (!fab) {
      fab = document.createElement('button');
      fab.id = 'en-action-fab';
      document.body.appendChild(fab);
    }
    const spec = resolveContextFabSpec();
    fab.innerHTML = `${PLUS_SVG} <span>${spec.label}</span>`;
    fab.onclick = spec.fn;
  }

  window.updateActionFab = syncUnifiedActionFab;

  applyUiMode(getUiMode());

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      window.updateActionFab = syncUnifiedActionFab;
      ensureHeaderNotifButton();
      syncUnifiedActionFab();
      setTimeout(syncUnifiedActionFab, 450);

      // タブ・サブタブ切替や画面遷移のたびに即座にFABを同期
      ['renderEnTips', 'renderEnFeed', 'renderEnShop', 'renderEnLab', 'renderEnHome', 'switchView'].forEach(fnName => {
        const orig = window[fnName];
        if (typeof orig === 'function' && !orig.__ctxFabHooked) {
          const wrapped = function (...args) {
            const res = orig.apply(this, args);
            requestAnimationFrame(syncUnifiedActionFab);
            return res;
          };
          wrapped.__ctxFabHooked = true;
          window[fnName] = wrapped;
        }
      });

      document.addEventListener('click', (e) => {
        setTimeout(() => {
          ensureHeaderNotifButton();
          syncUnifiedActionFab();
        }, 80);
        if (e.target.closest('#enUnifiedBurgerBtn')) {
          setTimeout(injectMasterItemsIntoMenuDrawer, 40);
        }
      });
    }, 360);
  });
})();
