/* =========================================================
   EN•joy Ergonomic Hub & Unified Notification Engine (patch_ergo_v1.js)
   ・スマホ下スクロール時のヘッダー自動格納（視界90%開放）
   ・ホーム一括アクションハブ（レスキュー・未読反応・ラボ・新部屋割り）
   ・マルシェ2段化（SOSレスキュー有無自動切替＋商品棚＋巣立ち予定トグル）
   ・役立ち（50:50＆マルシェ日程2タブ直結）／縁（みんなのリサーチ多肢・自由記述・締切）
   ・右上ひょっこりエンちゃん通知（入力中自動保留・静かモード）
   ========================================================= */

(function () {
  if (window.__ENJOY_ERGO_V1__) return;
  window.__ENJOY_ERGO_V1__ = true;

  const STORE_KEY = 'en_ergo_hub_state_v1';

  // 純白・もち丸・小さな黒目・黒いくちばし・控えめほっぺ・お腹に小文字n・帽子なし・羽根なし
  const ENCHAN_SVG = `
    <svg width="36" height="36" viewBox="0 0 64 64" aria-hidden="true">
      <ellipse cx="32" cy="36" rx="22" ry="20" fill="#ffffff" stroke="#d8e2dc" stroke-width="1.8"/>
      <circle cx="24.5" cy="29" r="2.3" fill="#18181b"/>
      <circle cx="39.5" cy="29" r="2.3" fill="#18181b"/>
      <polygon points="32,33.2 29.4,30.2 34.6,30.2" fill="#18181b"/>
      <ellipse cx="20.5" cy="33" rx="2.6" ry="1.5" fill="#f8b4b4" opacity="0.55"/>
      <ellipse cx="43.5" cy="33" rx="2.6" ry="1.5" fill="#f8b4b4" opacity="0.55"/>
      <text x="32" y="48" text-anchor="middle" font-size="12" font-weight="800" fill="#64748b" font-family="system-ui, sans-serif">n</text>
    </svg>
  `;

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function loadStore() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (raw && typeof raw === 'object') return raw;
    } catch (e) {}
    return {
      quietMode: false,
      rescueActive: true,
      rescueReservedIds: [],
      shelfCat: 'push',
      showNesting: false,
      tipsBridgeTab: 'marche',
      pollVotes: {},
      pollComments: {},
      actions: [
        {
          id: 'act-rescue-1',
          type: 'rescue',
          unread: true,
          time: '今朝 08:20',
          title: '枚方の完熟トマト 規格外レスキュー便（残り3袋）',
          detail: '本日17:00まで・枚方市駅ちかく直売受け渡し／レシピ付き',
          targetTab: 'shop'
        },
        {
          id: 'act-feed-1',
          type: 'feed',
          unread: true,
          time: '12分前',
          title: 'つぶやきに「いいね 4件」「種にする 1件」が届きました',
          detail: '「冬大根の皮ごとクラフトピクルス」に反応あり',
          targetTab: 'feed'
        },
        {
          id: 'act-lab-1',
          type: 'lab',
          unread: true,
          time: '35分前',
          title: '開発ルームに新着フィードバックが届いています',
          detail: 'パッケージ窓サイズについて2件のコメント',
          targetTab: 'en'
        }
      ]
    };
  }

  let ergoState = loadStore();
  let cachedDailyFeed = null;
  let queuedToasts = [];
  let toastTimer = null;

  function saveStore() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(ergoState));
    } catch (e) {}
  }

  function isUserTypingOrDrawing() {
    const ae = document.activeElement;
    if (ae && (/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) || ae.isContentEditable)) return true;
    const roomModal = document.getElementById('en-room-modal');
    if (roomModal && roomModal.classList.contains('open')) return true;
    return false;
  }

  function goTab(tabName) {
    if (typeof window.switchView === 'function') {
      window.switchView(tabName);
    } else {
      document.querySelector(`#bottomNav button[data-tab="${tabName}"]`)?.click();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* =========================================================
     1. スマホ下スクロールでヘッダー自動格納（90%情報開放）
     ========================================================= */
  function initMobileAutoHideHeader() {
    let lastY = window.scrollY || 0;
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY || 0;
        const isPc = document.documentElement.classList.contains('en-pc-mode');
        if (isPc || y < 36) {
          document.documentElement.classList.remove('en-mob-scroll-down');
        } else if (y - lastY > 14) {
          document.documentElement.classList.add('en-mob-scroll-down');
        } else if (lastY - y > 10) {
          document.documentElement.classList.remove('en-mob-scroll-down');
        }
        lastY = y;
        ticking = false;
      });
    }, { passive: true });
  }

  /* =========================================================
     2. 右上ひょっこりエンちゃん通知（作業中自動保留）
     ========================================================= */
  function ensureEnchanToastDom() {
    let el = document.getElementById('enEnchanPeekToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'enEnchanPeekToast';
      el.innerHTML = `
        <div class="ergo-enchan-avatar">${ENCHAN_SVG}</div>
        <div style="min-width:0;flex:1;">
          <div class="ergo-enchan-msg-title" id="enEnchanToastTitle">エンちゃんよりお知らせ</div>
          <div class="ergo-enchan-msg-body" id="enEnchanToastBody"></div>
        </div>
      `;
      document.body.appendChild(el);
    }
    return el;
  }

  function showEnchanPeek(title, body, targetTab = 'home') {
    if (ergoState.quietMode) return;
    if (isUserTypingOrDrawing()) {
      queuedToasts.push({ title, body, targetTab });
      return;
    }
    const el = ensureEnchanToastDom();
    el.querySelector('#enEnchanToastTitle').textContent = title;
    el.querySelector('#enEnchanToastBody').textContent = body;
    el.onclick = () => {
      el.classList.remove('is-show');
      if (targetTab) goTab(targetTab);
    };
    el.classList.add('is-show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), 4600);
  }

  // 入力終了時に保留していた通知を1回まとめて出す
  document.addEventListener('focusout', () => {
    setTimeout(() => {
      if (queuedToasts.length > 0 && !isUserTypingOrDrawing()) {
        const count = queuedToasts.length;
        const last = queuedToasts[queuedToasts.length - 1];
        queuedToasts = [];
        const msg = count > 1 ? `${last.body}（ほか${count - 1}件の反応）` : last.body;
        showEnchanPeek('おつかれさま！反応が来てるよ', msg, last.targetTab);
      }
    }, 350);
  });

  window.ENJOY_NOTIFY = function (item) {
    const newItem = {
      id: 'act-' + Date.now(),
      type: item.type || 'feed',
      unread: true,
      time: 'たった今',
      title: item.title || '新しい反応が届きました',
      detail: item.detail || '',
      targetTab: item.targetTab || 'home'
    };
    ergoState.actions.unshift(newItem);
    saveStore();
    window.ENJOY_OPEN_ACTION_DRAWER = openActionDrawer;
    renderGlobalFab();
    renderHomeHub();
    showEnchanPeek('エンちゃんが見つけたよ！', newItem.title, newItem.targetTab);
  };

  /* =========================================================
     3. 右下フロート通知センター ＆ ドロワー
     ========================================================= */
  let drawerFilter = 'all';

  function renderGlobalFab() {
    let fab = document.getElementById('enGlobalActionFab');
    if (!fab) {
      fab = document.createElement('button');
      fab.id = 'enGlobalActionFab';
      fab.type = 'button';
      fab.addEventListener('click', openActionDrawer);
      document.body.appendChild(fab);
    }
    const unread = ergoState.actions.filter(a => a.unread).length;
    const hdrBadge = document.getElementById('enHdrNotifBadge');
    if (hdrBadge) {
      hdrBadge.textContent = String(unread);
      hdrBadge.classList.toggle('is-zero', unread <= 0);
    }
    fab.innerHTML = `
      <span>🔔 アクション</span>
      <span class="ergo-fab-count ${unread === 0 ? 'zero' : ''}">${unread}</span>
    `;
  }

  function openActionDrawer() {
    window.ENJOY_OPEN_ACTION_DRAWER = openActionDrawer;
    let bd = document.getElementById('enActionDrawerBackdrop');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'enActionDrawerBackdrop';
      bd.addEventListener('click', (e) => {
        if (e.target === bd) bd.classList.remove('open');
      });
      document.body.appendChild(bd);
    }
    renderActionDrawerBody(bd);
    bd.classList.add('open');
  }

  function renderActionDrawerBody(bd) {
    const filtered = ergoState.actions.filter(a => drawerFilter === 'all' || a.type === drawerFilter);
    bd.innerHTML = `
      <div class="ergo-drawer" role="dialog" aria-label="アクション通知センター">
        <div class="ergo-drawer-head">
          <div>
            <div class="ergo-kicker">UNIFIED INBOX</div>
            <div class="ergo-title" style="font-size:15px;">全アクション＆受取予定</div>
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <button type="button" class="ergo-btn" id="enDrawerQuietBtn" style="padding:5px 9px;font-size:11.5px;">
              ${ergoState.quietMode ? '🔕 静か中' : '🔔 通知ON'}
            </button>
            <button type="button" class="ergo-btn" id="enDrawerCloseBtn" style="padding:5px 10px;">✕</button>
          </div>
        </div>
        <div style="padding:10px 16px 0;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <div class="ergo-chip-row">
            ${[
              ['all', 'すべて'],
              ['rescue', 'レスキュー'],
              ['feed', '縁・反応'],
              ['lab', '開発室']
            ].map(([k, lbl]) => `<button type="button" class="ergo-chip ${drawerFilter === k ? 'active' : ''}" data-df="${k}">${lbl}</button>`).join('')}
          </div>
          <button type="button" class="ergo-btn" id="enDrawerMarkAll" style="padding:4px 9px;font-size:11px;">すべて既読</button>
        </div>
        <div class="ergo-drawer-body">
          ${filtered.length ? filtered.map(a => `
            <div class="ergo-act-row ${a.unread ? 'unread' : ''}" data-actid="${esc(a.id)}">
              <div class="ergo-act-row-meta">
                <span>${a.type === 'rescue' ? '🚨 レスキュー' : a.type === 'lab' ? '🧪 開発室' : '💬 縁・反応'}</span>
                <span>${esc(a.time)} ${a.unread ? '●' : ''}</span>
              </div>
              <div style="font-size:13px;font-weight:800;color:var(--ergo-ink);">${esc(a.title)}</div>
              <div style="font-size:12px;color:var(--ergo-sub);">${esc(a.detail)}</div>
            </div>
          `).join('') : '<div style="padding:20px;text-align:center;color:var(--ergo-sub);font-size:13px;">該当するアクションはありません</div>'}
          <div style="margin-top:8px;padding-top:10px;border-top:1px dashed var(--ergo-line);display:flex;justify-content:flex-end;">
            <button type="button" class="ergo-btn" id="enTestEnchanBtn" style="font-size:11.5px;">🕊️ エンちゃん通知をテスト表示</button>
          </div>
        </div>
      </div>
    `;

    bd.querySelector('#enDrawerCloseBtn')?.addEventListener('click', () => bd.classList.remove('open'));
    bd.querySelector('#enDrawerQuietBtn')?.addEventListener('click', () => {
      ergoState.quietMode = !ergoState.quietMode;
      saveStore();
      renderActionDrawerBody(bd);
    });
    bd.querySelector('#enDrawerMarkAll')?.addEventListener('click', () => {
      ergoState.actions.forEach(a => { a.unread = false; });
      saveStore();
      renderGlobalFab();
      renderHomeHub();
      renderActionDrawerBody(bd);
    });
    bd.querySelector('#enTestEnchanBtn')?.addEventListener('click', () => {
      bd.classList.remove('open');
      ergoState.quietMode = false;
      saveStore();
      showEnchanPeek('新しいいいねが届いたよ！', 'あなたの投稿に「種にする」が付きました。タップして見に行こう！', 'feed');
    });
    bd.querySelectorAll('[data-df]').forEach(btn => {
      btn.addEventListener('click', () => {
        drawerFilter = btn.getAttribute('data-df');
        renderActionDrawerBody(bd);
      });
    });
    bd.querySelectorAll('[data-actid]').forEach(row => {
      row.addEventListener('click', () => {
        const id = row.getAttribute('data-actid');
        const target = ergoState.actions.find(x => x.id === id);
        if (target) {
          target.unread = false;
          saveStore();
          renderGlobalFab();
          renderHomeHub();
          bd.classList.remove('open');
          goTab(target.targetTab || 'home');
        }
      });
    });
  }

  /* =========================================================
     4. 🏠 ホーム一括アクションハブ（とりあえずホームで安心）
     ========================================================= */
  function renderHomeHub() {
    const wrap = document.querySelector('#view-home .en-wrap') || document.getElementById('view-home');
    if (!wrap) return;

    let hub = document.getElementById('enErgoHomeHub');
    if (!hub) {
      hub = document.createElement('section');
      hub.id = 'enErgoHomeHub';
      hub.className = 'ergo-panel';
      wrap.prepend(hub);
    }

    const unreadList = ergoState.actions.filter(a => a.unread);
    const feedUnread = unreadList.filter(a => a.type === 'feed').length;
    const labUnread = unreadList.filter(a => a.type === 'lab').length;
    const myLabs = (typeof enViewState !== 'undefined' && Array.isArray(enViewState.labs))
      ? enViewState.labs.filter(l => l.mode === 'my_active' || l.mode === 'my_solo')
      : [];

    hub.innerHTML = `
      <div class="ergo-panel-head">
        <div>
          <div class="ergo-kicker">HOME ACTION HUB</div>
          <h2 class="ergo-title">今日のアクション</h2>
        </div>
        <button type="button" class="ergo-btn" id="enHubOpenDrawer">
          🔔 すべて見る（未読 ${unreadList.length}）
        </button>
      </div>

      <div class="ergo-hub-grid">
        <button type="button" class="ergo-hub-card ${ergoState.rescueActive ? 'is-sos' : ''}" data-hubgo="shop">
          <div class="ergo-hub-card-top">
            <span>🚨 ご近所レスキュー＆受取</span>
            <span class="ergo-badge ${ergoState.rescueActive ? 'sos' : 'muted'}">
              ${ergoState.rescueActive ? 'SOS 発生中' : '待機中'}
            </span>
          </div>
          <div class="ergo-hub-card-main">
            ${ergoState.rescueActive ? '枚方の完熟トマト 残り3袋（本日17:00締切）' : '現在レスキュー待ちはありません'}
          </div>
          <div class="ergo-hub-card-sub">
            ${ergoState.rescueActive ? 'タップしてマルシェ最上段のレスキュー便へ直行 ➔' : 'マルシェの商品棚（今月の推し・新着）を見る ➔'}
          </div>
        </button>

        <button type="button" class="ergo-hub-card" id="enHubReactCard">
          <div class="ergo-hub-card-top">
            <span>💬 つぶやき・つくり手の反応</span>
            <span class="ergo-badge ${feedUnread ? 'green' : 'muted'}">未読 ${feedUnread}件</span>
          </div>
          <div class="ergo-hub-card-main">
            ${feedUnread ? 'いいね・種にする・コメントが届いています' : '未確認の反応はありません'}
          </div>
          <div class="ergo-hub-card-sub">
            反応一覧ドロワーを開く ／ 縁のリサーチへ進む ➔
          </div>
        </button>

        <button type="button" class="ergo-hub-card" data-hubgo="en">
          <div class="ergo-hub-card-top">
            <span>🧪 開発室・進行中ラボ</span>
            <span class="ergo-badge ${labUnread ? 'amber' : 'green'}">${myLabs.length}件 稼働中</span>
          </div>
          <div class="ergo-hub-card-main">
            ${myLabs[0] ? esc(myLabs[0].title) : '1人準備室・共創ラボを開く'}
          </div>
          <div class="ergo-hub-card-sub">
            ${labUnread ? `新着コメント ${labUnread}件あり・すぐ続きから再開 ➔` : 'アイディアを種から諸元へ育てる ➔'}
          </div>
        </button>
      </div>

      <div class="ergo-room-strip" aria-label="部屋ガイドショートカット">
        <button type="button" class="ergo-room-pill" data-hubgo="shop">🛒 マルシェ（レスキュー＆商品棚）</button>
        <button type="button" class="ergo-room-pill" data-hubgo="tips">🌿 役立ち（旬・レシピ・50:50・日程）</button>
        <button type="button" class="ergo-room-pill" data-hubgo="feed">🤝 縁（つぶやき・つくり手・リサーチ）</button>
        <button type="button" class="ergo-room-pill" data-hubgo="en">🧪 開発室（1人準備・共創ルーム）</button>
      </div>
    `;

    hub.querySelector('#enHubOpenDrawer')?.addEventListener('click', openActionDrawer);
    hub.querySelector('#enHubReactCard')?.addEventListener('click', openActionDrawer);
    hub.querySelectorAll('[data-hubgo]').forEach(btn => {
      btn.addEventListener('click', () => goTab(btn.getAttribute('data-hubgo')));
    });
  }

  /* =========================================================
     5. 🛒 マルシェ2段シンプル構成（レスキュー上段 ＋ 商品棚下段）
     ========================================================= */
  const SHELF_ITEMS = [
    { id: 'sh-1', cat: 'push', badge: '今月の推し', title: '北河内・完熟みかんの皮ごとクラフトシロップ', maker: '枚方フルーツラボ', price: '¥1,180', note: '無添加・きび砂糖仕立て／200ml' },
    { id: 'sh-2', cat: 'push', badge: '今月の推し', title: '規格外れんこんの塩麹パリパリチップス', maker: '寝屋川ベジ工房', price: '¥580', note: '窓付きクラフト袋・油ひかえめ' },
    { id: 'sh-3', cat: 'popular', badge: '人気No.1', title: '冬大根とゆずの甘酢ピクルス（小瓶）', maker: '京阪発酵チーム', price: '¥760', note: '八訂栄養バランス監修・手土産人気' },
    { id: 'sh-4', cat: 'popular', badge: 'リピート多', title: '朝採れほうれん草の米粉ガレット焼き菓子', maker: 'こめこ日和', price: '¥640', note: 'グルテンフリー・鉄分たっぷり' },
    { id: 'sh-5', cat: 'new', badge: '新着', title: '完熟いちごと米麹の砂糖不使用ジャム', maker: '交野ベリー農園×工房', price: '¥980', note: '今週巣立ち！初回限定ロット' },
    { id: 'sh-6', cat: 'new', badge: '新着', title: '寒ぶり出汁の無添加ほっこり味噌玉セット', maker: 'EN•joy 共創テスト販売', price: '¥850', note: 'お湯を注ぐだけ6食入り' }
  ];

  const NESTING_ITEMS = [
    { id: 'ns-1', title: '規格外さつまいもの「焼き芋バターサンド」', stage: '試作第3回・食品表示確認中', goal: '12月中旬マルシェお披露目予定' },
    { id: 'ns-2', title: '北河内ハーブ×ゆずのノンアルホットドリンク', stage: 'パッケージ窓サイズ投票中', goal: '年内小ロット販売予定' }
  ];

  function renderMarcheTwoTier() {
    const wrap = document.querySelector('#view-shop .en-wrap') || document.getElementById('view-shop');
    if (!wrap) return;

    let box = document.getElementById('enErgoMarcheTop');
    if (!box) {
      box = document.createElement('section');
      box.id = 'enErgoMarcheTop';
      box.className = 'ergo-panel';
      wrap.prepend(box);
    }

    const reserved = ergoState.rescueReservedIds.includes('rsc-hirakata-tomato');
    const items = SHELF_ITEMS.filter(x => ergoState.shelfCat === 'all' || x.cat === ergoState.shelfCat);

    box.innerHTML = `
      ${ergoState.rescueActive ? `
        <div class="ergo-sos-banner">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <span class="ergo-badge sos"><span class="ergo-sos-pulse"></span> レスキューSOS発生中</span>
            <button type="button" class="ergo-btn" id="enToggleRescueDemo" style="padding:4px 9px;font-size:11px;">無い時の見た目を確認</button>
          </div>
          <div style="margin-top:8px;font-size:15px;font-weight:900;color:#7f1d1d;">
            枚方・完熟トマト（割れあり規格外 1.2kg）— 残り3袋
          </div>
          <div style="margin-top:4px;font-size:12.5px;color:#991b1b;">
            受取期限：本日 17:00まで ／ 受け渡し：枚方市駅ちかく直売所（レシピ付き ¥400）
          </div>
          <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="ergo-btn ${reserved ? 'primary' : 'sos'}" id="enReserveRescueBtn">
              ${reserved ? '✅ 受取予約済み（ホームに連動中）' : '🍅 レスキューを受け取りに行く（予約）'}
            </button>
          </div>
        </div>
      ` : `
        <div class="ergo-sos-empty">
          <span>🌱 <strong>レスキュー便：</strong>現在レスキュー待ちはありません（発生すると最上段にSOSでお知らせします）</span>
          <button type="button" class="ergo-btn" id="enToggleRescueDemo" style="padding:4px 9px;font-size:11px;">SOS表示テスト</button>
        </div>
      `}

      <div class="ergo-panel-head" style="margin-bottom:8px;">
        <div>
          <div class="ergo-kicker">EN•MARCHE SHELF</div>
          <h2 class="ergo-title">${ergoState.showNesting ? '🐣 巣立ち予定（進行中プロジェクト）' : '🛍️ 商品棚（完成・販売中）'}</h2>
        </div>
        <button type="button" class="ergo-btn ${ergoState.showNesting ? 'primary' : ''}" id="enToggleNestingBtn">
          ${ergoState.showNesting ? '🛍️ 完成商品へ戻る' : '🐣 巣立ち予定を見る'}
        </button>
      </div>

      ${!ergoState.showNesting ? `
        <div class="ergo-shelf-controls">
          <div class="ergo-chip-row">
            ${[
              ['push', '✨ 今月の推し'],
              ['popular', '🔥 人気商品'],
              ['new', '🆕 最近販売'],
              ['all', 'すべて']
            ].map(([k, lbl]) => `<button type="button" class="ergo-chip ${ergoState.shelfCat === k ? 'active' : ''}" data-scat="${k}">${lbl}</button>`).join('')}
          </div>
        </div>
        <div class="ergo-shelf-grid">
          ${items.map(it => `
            <div class="ergo-item-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <span class="ergo-badge green">${esc(it.badge)}</span>
                <span class="ergo-item-price">${esc(it.price)}</span>
              </div>
              <div style="font-size:13.5px;font-weight:800;line-height:1.35;">${esc(it.title)}</div>
              <div style="font-size:11.5px;color:var(--ergo-sub);">${esc(it.maker)} ／ ${esc(it.note)}</div>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="ergo-shelf-grid">
          ${NESTING_ITEMS.map(ns => `
            <div class="ergo-item-card" style="background:#fcfdf9;">
              <span class="ergo-badge amber" style="width:fit-content;">${esc(ns.stage)}</span>
              <div style="font-size:14px;font-weight:800;">${esc(ns.title)}</div>
              <div style="font-size:12px;color:var(--ergo-sub);">目安：${esc(ns.goal)}</div>
              <div style="font-size:11.5px;color:var(--ergo-green);font-weight:700;">※開発ルームのアンケートや試食フィードバック貢献で先行優先権が貯まります</div>
            </div>
          `).join('')}
        </div>
      `}
    `;

    box.querySelector('#enToggleRescueDemo')?.addEventListener('click', () => {
      ergoState.rescueActive = !ergoState.rescueActive;
      saveStore();
      renderMarcheTwoTier();
      renderHomeHub();
    });
    box.querySelector('#enReserveRescueBtn')?.addEventListener('click', () => {
      if (!reserved) {
        ergoState.rescueReservedIds.push('rsc-hirakata-tomato');
        saveStore();
        window.ENJOY_NOTIFY({
          type: 'rescue',
          title: 'レスキュー受取を予約しました！（本日17:00まで）',
          detail: 'ホーム最上段のアクションハブからいつでも確認できます',
          targetTab: 'home'
        });
      }
      renderMarcheTwoTier();
    });
    box.querySelector('#enToggleNestingBtn')?.addEventListener('click', () => {
      ergoState.showNesting = !ergoState.showNesting;
      saveStore();
      renderMarcheTwoTier();
    });
    box.querySelectorAll('[data-scat]').forEach(btn => {
      btn.addEventListener('click', () => {
        ergoState.shelfCat = btn.getAttribute('data-scat');
        saveStore();
        renderMarcheTwoTier();
      });
    });
  }

  /* =========================================================
     6. 🌿 役立ち拡張（マルシェ日程×ニュース2タブ ＋ 50:50アフィ）
     ========================================================= */
  function renderTipsExtensions() {
    const wrap = document.querySelector('#view-tips .en-wrap') || document.getElementById('view-tips');
    if (!wrap) return;

    let sec = document.getElementById('enErgoTipsBridge');
    if (!sec) {
      sec = document.createElement('section');
      sec.id = 'enErgoTipsBridge';
      sec.className = 'ergo-panel';
      wrap.appendChild(sec);
    }

    const marcheList = (cachedDailyFeed?.marche_events || []).slice(0, 6);
    const newsList = (cachedDailyFeed?.news || []).slice(0, 6);

    sec.innerHTML = `
      <div class="ergo-panel-head">
        <div>
          <div class="ergo-kicker">DAILY UTILITY &amp; 50:50</div>
          <h2 class="ergo-title">マルシェ日程・農食ニュース ＆ 50:50厳選アイテム</h2>
        </div>
      </div>
      <div class="ergo-chip-row" style="margin-bottom:12px;">
        <button type="button" class="ergo-chip ${ergoState.tipsBridgeTab === 'marche' ? 'active' : ''}" data-tbt="marche">📅 マルシェ日程（R2連動）</button>
        <button type="button" class="ergo-chip ${ergoState.tipsBridgeTab === 'news' ? 'active' : ''}" data-tbt="news">📰 農食・OEMニュース</button>
        <button type="button" class="ergo-chip ${ergoState.tipsBridgeTab === 'aff50' ? 'active' : ''}" data-tbt="aff50">🤝 50:50 厳選道具＆調味料</button>
      </div>
      ${ergoState.tipsBridgeTab === 'marche' ? `
        <div style="display:grid;gap:8px;">
          ${marcheList.length ? marcheList.map(ev => `
            <div style="padding:10px 12px;border-radius:12px;border:1px solid var(--ergo-line);background:#fff;">
              <div style="display:flex;justify-content:space-between;gap:8px;font-size:11.5px;font-weight:800;color:var(--ergo-green);">
                <span>${esc(ev.date_text || ev.date || '')}</span>
                <span>${esc(ev.pref || '関西・全国')}</span>
              </div>
              <div style="font-size:13px;font-weight:800;margin-top:3px;">${esc(ev.title)}</div>
              ${ev.url ? `<a href="${esc(ev.url)}" target="_blank" rel="noopener" style="font-size:11.5px;color:var(--ergo-green);font-weight:700;">詳細を見る ↗</a>` : ''}
            </div>
          `).join('') : '<div style="font-size:12.5px;color:var(--ergo-sub);">R2の最新マルシェ日程を読み込み中…</div>'}
        </div>
      ` : ergoState.tipsBridgeTab === 'news' ? `
        <div style="display:grid;gap:8px;">
          ${newsList.length ? newsList.map(n => `
            <div style="padding:10px 12px;border-radius:12px;border:1px solid var(--ergo-line);background:#fff;">
              <div style="font-size:11px;font-weight:700;color:var(--ergo-sub);">${esc(n.source)} ／ ${esc(n.published)}</div>
              <div style="font-size:13px;font-weight:800;margin-top:3px;">${esc(n.title)}</div>
              ${n.url ? `<a href="${esc(n.url)}" target="_blank" rel="noopener" style="font-size:11.5px;color:var(--ergo-green);font-weight:700;">記事を開く ↗</a>` : ''}
            </div>
          `).join('') : '<div style="font-size:12.5px;color:var(--ergo-sub);">最新ニュースを読み込み中…</div>'}
        </div>
      ` : `
        <div class="ergo-shelf-grid">
          <div class="ergo-item-card">
            <span class="ergo-badge green" style="width:fit-content;">50:50 レシピ連動</span>
            <div style="font-size:13.5px;font-weight:800;">木桶仕込み・国産丸大豆しょうゆ（無添加）</div>
            <div style="font-size:12px;color:var(--ergo-sub);">ユーザー投稿レシピからワンタップ紐づけ対象／収益の50%を共創コミュニティへ還元</div>
          </div>
          <div class="ergo-item-card">
            <span class="ergo-badge green" style="width:fit-content;">50:50 小ロット包材</span>
            <div style="font-size:13.5px;font-weight:800;">窓付きクラフトスタンド袋（50枚小ロット）</div>
            <div style="font-size:12px;color:var(--ergo-sub);">ドライ野菜・焼き菓子の初回マルシェテスト販売向け定番資材</div>
          </div>
        </div>
      `}
    `;

    sec.querySelectorAll('[data-tbt]').forEach(btn => {
      btn.addEventListener('click', () => {
        ergoState.tipsBridgeTab = btn.getAttribute('data-tbt');
        saveStore();
        renderTipsExtensions();
      });
    });
  }

  /* =========================================================
     7. 🤝 縁：みんなのリサーチ（多肢・自由記述・締切付き）
     ========================================================= */
  /* === UNIFY_CLEAN_JS_V1 === */
  function renderFeedResearchPanel() {
    const isResearchTab = (typeof enViewState !== 'undefined' && enViewState.enSubTab === 'research');
    const existing = document.getElementById('enErgoFeedResearch');
    if (!isResearchTab) {
      if (existing) existing.remove();
      return;
    }
    const mount = document.getElementById('enFeedResearchMount') || document.querySelector('#view-feed .en-wrap') || document.getElementById('view-feed');
    if (!mount) return;
    let box = document.getElementById('enErgoFeedResearch');
    if (!box) {
      box = document.createElement('section');
      box.id = 'enErgoFeedResearch';
      box.className = 'ergo-panel';
      mount.appendChild(box);
    }

    const r2Poll = (cachedDailyFeed?.daily_polls || [])[0];
    const pollId = r2Poll?.id || 'poll-multi-default';
    const question = r2Poll?.question || '冬マルシェの試作お菓子、いちばん手に取ってみたい仕様は？';
    const options = r2Poll
      ? [
          { key: 'a', label: r2Poll.option_a, base: 14 },
          { key: 'b', label: r2Poll.option_b, base: 11 },
          { key: 'c', label: 'まずは試食パック（300円）で両方試したい', base: 9 },
          { key: 'd', label: 'ギフト用の詰め合わせボックスがほしい', base: 6 }
        ]
      : [
          { key: 'a', label: '中身が見える窓付きクラフト袋', base: 14 },
          { key: 'b', label: '持ち歩けるくすみカラー小袋', base: 11 },
          { key: 'c', label: 'まずは試食サイズで試したい', base: 9 },
          { key: 'd', label: '手土産用のギフト箱セット', base: 6 }
        ];

    const myVote = ergoState.pollVotes[pollId] || null;
    const total = options.reduce((s, o) => s + o.base + (myVote === o.key ? 1 : 0), 0);
    const comments = ergoState.pollComments[pollId] || [];

    box.innerHTML = `
      <div class="ergo-panel-head">
        <div>
          <div class="ergo-kicker">COMMUNITY RESEARCH（縁・投票＆声）</div>
          <h2 class="ergo-title">みんなのリサーチ・投票</h2>
        </div>
        <span class="ergo-badge amber">締切：あと3日 / 目標50票</span>
      </div>
      <div style="font-size:14px;font-weight:800;margin-bottom:4px;">${esc(question)}</div>
      <div style="font-size:12px;color:var(--ergo-sub);margin-bottom:6px;">
        ${esc(r2Poll?.reason || '開発ルームの仕様決定に直結！具体的なコメントで「つくり手認定👏」が付くと先行優先権が貯まります')}
      </div>

      <div>
        ${options.map(o => {
          const cnt = o.base + (myVote === o.key ? 1 : 0);
          const pct = Math.round((cnt / Math.max(1, total)) * 100);
          return `
            <button type="button" class="ergo-poll-opt ${myVote === o.key ? 'selected' : ''}" data-vkey="${o.key}">
              ${myVote ? `<div class="ergo-poll-bar" style="width:${pct}%;"></div>` : ''}
              <span>${esc(o.label)}</span>
              <span>${myVote ? `${pct}% (${cnt}票)` : '選ぶ'}</span>
            </button>
          `;
        }).join('')}
      </div>

      <div style="margin-top:12px;display:flex;gap:8px;align-items:center;">
        <input type="text" id="enPollFreeInput" placeholder="現状の悩みや「こうしてほしい！」をひとこと（自由記述）" style="flex:1;padding:9px 12px;font-size:13px;">
        <button type="button" class="ergo-btn primary" id="enPollCommentSend">送る</button>
      </div>
      ${comments.length ? `
        <div style="margin-top:9px;display:flex;flex-direction:column;gap:6px;">
          ${comments.slice(0, 4).map(c => `
            <div style="padding:8px 11px;border-radius:10px;background:#f8fafc;font-size:12.5px;">💬 ${esc(c)}</div>
          `).join('')}
        </div>
      ` : ''}
    `;

    box.querySelectorAll('[data-vkey]').forEach(btn => {
      btn.addEventListener('click', () => {
        ergoState.pollVotes[pollId] = btn.getAttribute('data-vkey');
        saveStore();
        renderFeedResearchPanel();
        showEnchanPeek('投票ありがとう！', 'あなたの1票が商品づくりに反映されました！自由記述もぜひどうぞ', 'feed');
      });
    });

    box.querySelector('#enPollCommentSend')?.addEventListener('click', () => {
      const inp = box.querySelector('#enPollFreeInput');
      const txt = (inp?.value || '').trim();
      if (!txt) return;
      if (!ergoState.pollComments[pollId]) ergoState.pollComments[pollId] = [];
      ergoState.pollComments[pollId].unshift(txt);
      saveStore();
      renderFeedResearchPanel();
      showEnchanPeek('ナイスな視点ありがとう！', 'つくり手が「参考になった👏」すると先行優先ポイントが貯まるよ！', 'feed');
    });
  }

  /* =========================================================
     8. R2データ同期＆全画面への安全な反映
     ========================================================= */
  async function loadFeedAndRenderAll() {
    try {
      if (window.ENJOY_API && typeof window.ENJOY_API.getDailyFeed === 'function') {
        cachedDailyFeed = await window.ENJOY_API.getDailyFeed();
      }
    } catch (e) {}
    renderAllErgo();
  }

  /* === ERGO_DEDUP_V2 === */
  function renderAllErgo() {
    document.getElementById('enErgoMarcheTop')?.remove();
    document.getElementById('enErgoTipsBridge')?.remove();
    renderGlobalFab();
    renderHomeHub();
    renderFeedResearchPanel();
  }

  function hookViewRenders() {
    ['renderEnHome', 'renderEnShop', 'renderEnTips', 'renderEnFeed', 'switchView'].forEach(fnName => {
      const orig = window[fnName];
      if (typeof orig === 'function' && !orig.__ergoHooked) {
        const wrapped = function (...args) {
          const res = orig.apply(this, args);
          requestAnimationFrame(renderAllErgo);
          return res;
        };
        wrapped.__ergoHooked = true;
        window[fnName] = wrapped;
      }
    });
  }

  window.ENJOY_RENDER_FEED_RESEARCH = renderFeedResearchPanel;
  window.ENJOY_OPEN_ACTION_DRAWER = openActionDrawer;

  window.addEventListener('DOMContentLoaded', () => {
    initMobileAutoHideHeader();
    setTimeout(() => {
      hookViewRenders();
      loadFeedAndRenderAll();
    }, 260);
    setTimeout(() => {
      hookViewRenders();
      renderAllErgo();
    }, 740);
    setTimeout(() => {
      if (!document.body.classList.contains('en-in-register')) {
        const unread = ergoState.actions.filter(a => a.unread).length;
        if (unread > 0) {
          showEnchanPeek('おかえり！エンちゃんだよ', `未確認のアクションが${unread}件あるよ。ホームや右上の🔔から見れるよ！`, 'home');
        }
      }
    }, 1800);
  });
})();

/* === STEP5_RESEARCH_CLOUD_SYNC === */
(function () {
  if (window.__ENJOY_RESEARCH_CLOUD_WIRED__) return;
  window.__ENJOY_RESEARCH_CLOUD_WIRED__ = true;

  function detectPollId(box) {
    const activeChip = box.querySelector('.ergo-chip.active, [data-pollid].active');
    const idAttr = activeChip?.getAttribute('data-pollid') || activeChip?.getAttribute('data-pid');
    if (idAttr) return idAttr;
    const heading = box.querySelector('.ergo-title, h3, strong');
    return (heading?.textContent || 'research-default').trim().slice(0, 60);
  }

  // キャプチャ段階でイベントを拾い、入力欄クリア前・再描画前に確実にクラウドへ保存
  document.addEventListener('click', (e) => {
    const box = e.target?.closest?.('#enErgoFeedResearch');
    if (!box || !window.ENJOY_CLOUD?.isLoggedIn()) return;

    // 1. 多肢投票ボタン (.ergo-poll-opt)
    const optBtn = e.target.closest('.ergo-poll-opt');
    if (optBtn) {
      const pollId =
        optBtn.getAttribute('data-pollid') ||
        optBtn.getAttribute('data-pid') ||
        detectPollId(box);
      const choiceKey =
        optBtn.getAttribute('data-optid') ||
        optBtn.getAttribute('data-opt') ||
        optBtn.getAttribute('data-vote') ||
        (optBtn.querySelector('span')?.textContent || optBtn.textContent || 'option').trim().slice(0, 40);
      window.ENJOY_CLOUD.saveResearchVoteToCloud(pollId, choiceKey, '');
      return;
    }

    // 2. 自由記述コメント送信ボタン
    const clickedBtn = e.target.closest('button');
    const freeInp = box.querySelector('#enPollFreeInput');
    if (clickedBtn && freeInp && !clickedBtn.classList.contains('ergo-chip')) {
      const txt = (freeInp.value || '').trim();
      if (txt) {
        const pollId = detectPollId(box);
        window.ENJOY_CLOUD.saveResearchVoteToCloud(pollId, 'comment', txt);
      }
    }
  }, true);
})();
