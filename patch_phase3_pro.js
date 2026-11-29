/* =========================================================
   EN•joy Phase 3 Pro Engine (patch_phase3_pro.js)
   1) 開発室（色分け・メンバー・任意PW・公開スコープ・1人準備室ホワイトボード＆KJ/発想フレーム/DR/タイムスタンプ）
   2) 地域のつくり手マップPro（1タップ即詳細・いいねでピン色変え・自動クラスタリング・同業ブロック・出会いたいカード）
   ========================================================= */

(function () {
  if (window.__ENJOY_PHASE3_PRO__) return;
  window.__ENJOY_PHASE3_PRO__ = true;

  const LAB_STORE_KEY = 'en_phase3_studios_v1';
  const MAKER_STORE_KEY = 'en_phase3_makers_v1';

  const THEMES = {
    green:  { name: 'フォレスト', accent: '#246a36', tint: '#f3fbf5', modalBg: '#eef7f0', border: 'rgba(36,106,54,0.28)' },
    amber:  { name: 'ハニー',     accent: '#c26d0a', tint: '#fffbf0', modalBg: '#fdf6e7', border: 'rgba(194,109,10,0.28)' },
    blue:   { name: 'オーシャン', accent: '#1d4ed8', tint: '#f2f7ff', modalBg: '#edf3fe', border: 'rgba(29,78,216,0.25)' },
    purple: { name: 'ラベンダー', accent: '#7c3aed', tint: '#f8f5ff', modalBg: '#f3eefe', border: 'rgba(124,58,237,0.25)' },
    rose:   { name: 'テラコッタ', accent: '#be123c', tint: '#fff4f6', modalBg: '#fdeef1', border: 'rgba(190,18,60,0.25)' },
    slate:  { name: 'クラフト',   accent: '#334155', tint: '#f8fafc', modalBg: '#f1f5f9', border: 'rgba(51,65,85,0.25)' }
  };

  const PROCESS_TAGS = ['生産（農家）', '一次加工', '菓子・パン製造', '発酵・飲料', 'デザイン・包材', '販売・カフェ'];

  const SCOPES = {
    open:         { label: 'オープン共創', desc: '登録会員全員に公開（未登録ゲスト非公開）' },
    cross_only:   { label: '異業種限定（同業ブロック）', desc: '指定した同業工程を自動除外＆最初は抽象テーマのみ開示' },
    same_welcome: { label: '同業コラボ歓迎', desc: '共同仕入れ・生産ライン共有できる同業を優先表示' },
    closed_pw:    { label: 'クローズド（PW/招待）', desc: 'パスワード入力者・承認メンバーのみ閲覧可能' }
  };

  function esc(s) {
    return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function makeStamp(seedText) {
    const now = new Date();
    const iso = now.toISOString().replace('T', ' ').slice(0, 19);
    let h = 2166136261;
    const str = `${iso}|${seedText}`;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return { at: iso + ' JST', hash: 'ENJ-' + ((h >>> 0).toString(16).toUpperCase().padStart(8, '0')) };
  }

  function getMyProfileInfo() {
    try {
      if (typeof state !== 'undefined' && state.profile) {
        return {
          name: state.profile.displayName || 'あなた',
          role: state.profile.mainRole || 'つくり手・企画',
          area: state.profile.area || '大阪府 寝屋川・枚方エリア'
        };
      }
    } catch (e) {}
    return { name: 'あなた', role: 'つくり手・企画', area: '大阪府 北河内エリア' };
  }

  /* =========================================================
     PART A: 開発室スタジオ Pro データ＆UI
     ========================================================= */
  function defaultLabs() {
    const me = getMyProfileInfo();
    return [
      {
        id: 'p3-solo-1',
        title: '【1人準備室】完熟みかん皮ごとクラフトシロップ構想',
        isSolo: true,
        theme: 'purple',
        scope: 'cross_only',
        excludedTags: ['発酵・飲料'],
        password: '',
        members: [{ name: me.name, role: '発案オーナー' }],
        createdStamp: makeStamp('mikan-syrup'),
        stickies: [
          { id: 'st1', cat: 'issue', text: '規格外みかんの皮が大量に余って廃棄になりやすい' },
          { id: 'st2', cat: 'mat',   text: '北河内の無農薬みかん＋米麹甘酒でやさしい甘み' },
          { id: 'st3', cat: 'idea',  text: 'お湯割り＆炭酸割り両対応の200ml小瓶' },
          { id: 'st4', cat: 'sales', text: '冬マルシェの試飲ブースで手土産需要を狙う' }
        ],
        mindBranches: ['無添加・砂糖控えめ', 'ホットゆず併用ギフト', '店頭QRでレシピ案内'],
        logicNodes: [
          { why: 'なぜ小ロット初動で赤字になりやすい？', how: '既製ガラス瓶＋シール印刷で初期資材費を3万円以下に抑える' },
          { why: 'なぜリピートに繋がらない？', how: '瓶のラベル裏に「3分でできるアレンジ3選」を載せる' }
        ],
        matrix: {
          q1: ['200mlクラフトシロップ（高付加価値×手軽）'],
          q2: ['贈答用2本ギフト箱（高単価×じっくり）'],
          q3: ['マルシェ300円試飲カップ（低単価×手軽）'],
          q4: ['1L業務用シロップ（低単価×要説明）']
        },
        spec: {
          target: '30〜40代・無添加おやつと手土産を探すファミリー層',
          costGoal: '原価320円 / 売価1,180円（粗利72%）',
          shelfLife: '常温90日（殺菌条件・水分活性を確認）',
          package: '200mlガラス瓶＋耐水クラフトラベル',
          drChecks: { temp: true, allergen: true, label: false, cost: true }
        },
        drawingDataUrl: ''
      },
      {
        id: 'p3-team-1',
        title: '規格外れんこん「塩麹パリパリチップス」共創ルーム',
        isSolo: false,
        theme: 'green',
        scope: 'open',
        excludedTags: [],
        password: '',
        members: [
          { name: me.name, role: '企画・諸元' },
          { name: '寝屋川ベジ農園', role: '生産（農家）' },
          { name: 'ミホ包装設計', role: 'デザイン・包材' }
        ],
        createdStamp: makeStamp('renkon-chips'),
        stickies: [
          { id: 'st5', cat: 'issue', text: '節割れれんこんはスーパーに出せないが味は極上' },
          { id: 'st6', cat: 'idea',  text: '窓付きクラフト袋で断面のかわいさを見せる' },
          { id: 'st7', cat: 'sales', text: 'マルシェ580円・3袋まとめ買い1,500円' }
        ],
        mindBranches: ['塩麹うす味', '七味おつまみ版', '子ども向けノンフライ試作'],
        logicNodes: [
          { why: '湿気って食感が落ちるリスクは？', how: '防湿アルミ蒸着＋乾燥剤＋窓サイズ最小化で検証' }
        ],
        matrix: {
          q1: ['窓付きクラフト袋 580円'],
          q2: ['季節野菜3種アソート缶'],
          q3: ['お試し小袋 300円'],
          q4: []
        },
        spec: {
          target: 'マルシェ来場者・ヘルシーおやつ派',
          costGoal: '原価180円 / 売価580円',
          shelfLife: '常温45日',
          package: '窓付きクラフトスタンド袋（50枚小ロット）',
          drChecks: { temp: true, allergen: false, label: true, cost: true }
        },
        drawingDataUrl: ''
      },
      {
        id: 'p3-team-2',
        title: '【秘密開発】古民家カフェ向け・発酵あんこバター試作',
        isSolo: false,
        theme: 'amber',
        scope: 'closed_pw',
        excludedTags: ['菓子・パン製造'],
        password: 'enjoy',
        members: [
          { name: me.name, role: 'オーナー' },
          { name: '京阪こうじ工房', role: '発酵・飲料' }
        ],
        createdStamp: makeStamp('ferment-anko'),
        stickies: [
          { id: 'st8', cat: 'mat', text: '砂糖ゼロ・小豆と米麹だけで甘みテスト中（テストPW: enjoy）' }
        ],
        mindBranches: ['冷蔵瓶詰め', 'トースト試食会'],
        logicNodes: [],
        matrix: { q1: ['発酵あんこ小瓶'], q2: [], q3: [], q4: [] },
        spec: {
          target: '健康志向の朝食・ギフト層',
          costGoal: '原価290円 / 売価920円',
          shelfLife: '要冷蔵14日',
          package: '広口ガラス瓶',
          drChecks: { temp: false, allergen: true, label: false, cost: false }
        },
        drawingDataUrl: ''
      }
    ];
  }

  function loadLabs() {
    try {
      const raw = JSON.parse(localStorage.getItem(LAB_STORE_KEY) || 'null');
      if (Array.isArray(raw) && raw.length) return raw;
    } catch (e) {}
    return defaultLabs();
  }

  let labs = loadLabs();
  let labFilter = 'all';
  let activeStudioId = null;
  let activeStudioTab = 'kj';
  let kjGroupedView = false;
  let frameworkMode = 'mind';
  const unlockedLabIds = new Set();

  function saveLabs() {
    try { localStorage.setItem(LAB_STORE_KEY, JSON.stringify(labs)); } catch (e) {}
  }

  function renderLabPanel() {
    const wrap = document.querySelector('#view-en .en-wrap') || document.getElementById('view-en');
    if (!wrap) return;

    let panel = document.getElementById('enP3LabPanel');
    if (!panel) {
      panel = document.createElement('section');
      panel.id = 'enP3LabPanel';
      panel.className = 'p3-panel';
      wrap.prepend(panel);
    }

    const filtered = labs.filter(l => {
      if (labFilter === 'solo') return l.isSolo;
      if (labFilter === 'team') return !l.isSolo;
      if (labFilter === 'locked') return !!l.password;
      return true;
    });

    panel.innerHTML = `
      <div class="p3-head">
        <div>
          <div class="p3-kicker">EN•LAB STUDIO PRO（色分け・メンバー・任意PW・ボード統合）</div>
          <h2 class="p3-title">1人準備室 ＆ 共創開発ルーム</h2>
          <div class="p3-sub">アイディアを温める1人準備室から、仲間との商品開発まで</div>
        </div>
        <div class="p3-row">
          <button type="button" class="p3-btn primary" id="enP3NewSoloBtn">＋ 1人準備室をつくる</button>
          <button type="button" class="p3-btn" id="enP3NewTeamBtn">＋ 共創ルームをつくる</button>
        </div>
      </div>

      <div class="p3-scroll-row" style="margin-bottom:12px;">
        ${[
          ['all', `すべて (${labs.length})`],
          ['solo', `🟣 1人準備室 (${labs.filter(x => x.isSolo).length})`],
          ['team', `🟢 共創ルーム (${labs.filter(x => !x.isSolo).length})`],
          ['locked', `🔒 PW保護 (${labs.filter(x => !!x.password).length})`]
        ].map(([k, lbl]) => `<button type="button" class="p3-chip ${labFilter === k ? 'active' : ''}" data-lf="${k}">${lbl}</button>`).join('')}
      </div>

      <div class="p3-room-grid">
        ${filtered.map(lab => {
          const th = THEMES[lab.theme] || THEMES.green;
          const sc = SCOPES[lab.scope] || SCOPES.open;
          const drDone = Object.values(lab.spec?.drChecks || {}).filter(Boolean).length;
          return `
            <div class="p3-room-card" data-openlab="${esc(lab.id)}" style="--p3-accent:${th.accent};--p3-tint:${th.tint};--p3-border:${th.border};">
              <div class="p3-row" style="justify-content:space-between;">
                <div class="p3-row">
                  <span class="p3-badge ${lab.isSolo ? 'solo' : 'team'}">
                    ${lab.isSolo ? '👤 1人準備中' : `👥 ${lab.members.length}人共創`}
                  </span>
                  <span class="p3-badge scope">${esc(sc.label)}</span>
                </div>
                ${lab.password ? '<span class="p3-badge lock">🔒 PWあり</span>' : ''}
              </div>
              <div style="font-size:14.5px;font-weight:900;line-height:1.35;color:#172026;">${esc(lab.title)}</div>
              <div class="p3-members-row">
                ${lab.members.map(m => `
                  <span class="p3-avatar">
                    <span class="p3-avatar-dot">${esc(m.name.slice(0, 1))}</span>
                    <span>${esc(m.name)}</span>
                  </span>
                `).join('')}
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:#52606d;padding-top:6px;border-top:1px dashed rgba(15,23,42,0.10);">
                <span>付箋 ${lab.stickies.length}枚 ／ DR ${drDone}/4</span>
                <span style="font-weight:800;color:${th.accent};">スタジオを開く ➔</span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    panel.querySelectorAll('[data-lf]').forEach(b => {
      b.addEventListener('click', () => {
        labFilter = b.getAttribute('data-lf');
        renderLabPanel();
      });
    });
    panel.querySelectorAll('[data-openlab]').forEach(card => {
      card.addEventListener('click', () => requestOpenStudio(card.getAttribute('data-openlab')));
    });
    panel.querySelector('#enP3NewSoloBtn')?.addEventListener('click', () => createNewLab(true));
    panel.querySelector('#enP3NewTeamBtn')?.addEventListener('click', () => createNewLab(false));
  }

  function createNewLab(isSolo) {
    const title = window.prompt(isSolo ? '1人準備室のアイディア名を入力してください' : '共創ルームのプロジェクト名を入力してください');
    if (!title || !title.trim()) return;
    const me = getMyProfileInfo();
    const newLab = {
      id: 'p3-lab-' + Date.now(),
      title: title.trim(),
      isSolo,
      theme: isSolo ? 'purple' : 'blue',
      scope: isSolo ? 'cross_only' : 'open',
      excludedTags: [],
      password: '',
      members: [{ name: me.name, role: 'オーナー' }],
      createdStamp: makeStamp(title.trim()),
      stickies: [{ id: 'st-' + Date.now(), cat: 'idea', text: '最初のひらめき：ここから自由に付箋や図解を増やそう！' }],
      mindBranches: ['ターゲット像', 'いちばんの強み'],
      logicNodes: [],
      matrix: { q1: [], q2: [], q3: [], q4: [] },
      spec: { target: '', costGoal: '', shelfLife: '', package: '', drChecks: { temp: false, allergen: false, label: false, cost: false } },
      drawingDataUrl: ''
    };
    labs.unshift(newLab);
    saveLabs();
    renderLabPanel();
    openStudioModal(newLab.id);
  }

  function requestOpenStudio(labId) {
    const lab = labs.find(x => x.id === labId);
    if (!lab) return;
    if (lab.password && !unlockedLabIds.has(lab.id)) {
      openPwDialog(lab);
      return;
    }
    openStudioModal(labId);
  }

  function openPwDialog(lab) {
    let bd = document.getElementById('enP3PwBackdrop');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'enP3PwBackdrop';
      document.body.appendChild(bd);
    }
    bd.innerHTML = `
      <div class="p3-mini-dialog">
        <div class="p3-kicker">PASSWORD PROTECTED ROOM</div>
        <h3 class="p3-title" style="margin-bottom:6px;">🔒 ${esc(lab.title)}</h3>
        <p class="p3-sub" style="margin-bottom:12px;">この開発ルームにはパスワードが設定されています（デモルームの初期PWは <strong>enjoy</strong> です）。</p>
        <input type="password" id="enP3PwInput" placeholder="パスワードを入力" style="width:100%;padding:10px 12px;font-size:14px;box-sizing:border-box;">
        <div id="enP3PwErr" style="color:#dc2626;font-size:12px;font-weight:700;margin-top:6px;min-height:16px;"></div>
        <div class="p3-row" style="justify-content:flex-end;margin-top:10px;">
          <button type="button" class="p3-btn" id="enP3PwCancel">閉じる</button>
          <button type="button" class="p3-btn primary" id="enP3PwSubmit">ロック解除して入る</button>
        </div>
      </div>
    `;
    bd.classList.add('open');
    const inp = bd.querySelector('#enP3PwInput');
    setTimeout(() => inp?.focus(), 60);
    const tryUnlock = () => {
      if ((inp?.value || '') === lab.password) {
        unlockedLabIds.add(lab.id);
        bd.classList.remove('open');
        openStudioModal(lab.id);
      } else {
        bd.querySelector('#enP3PwErr').textContent = 'パスワードが一致しません';
      }
    };
    bd.querySelector('#enP3PwCancel')?.addEventListener('click', () => bd.classList.remove('open'));
    bd.querySelector('#enP3PwSubmit')?.addEventListener('click', tryUnlock);
    inp?.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryUnlock(); });
  }

  function openStudioModal(labId) {
    activeStudioId = labId;
    let bd = document.getElementById('enP3StudioBackdrop');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'enP3StudioBackdrop';
      bd.addEventListener('click', (e) => { if (e.target === bd) closeStudioModal(); });
      document.body.appendChild(bd);
    }
    bd.classList.add('open');
    renderStudioModal();
  }

  function closeStudioModal() {
    document.getElementById('enP3StudioBackdrop')?.classList.remove('open');
    renderLabPanel();
  }

  function renderStudioModal() {
    const bd = document.getElementById('enP3StudioBackdrop');
    const lab = labs.find(x => x.id === activeStudioId);
    if (!bd || !lab) return;
    const th = THEMES[lab.theme] || THEMES.green;
    const sc = SCOPES[lab.scope] || SCOPES.open;

    bd.innerHTML = `
      <div class="p3-studio-modal" style="--p3-accent:${th.accent};--p3-modal-bg:${th.modalBg};">
        <div class="p3-studio-header">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
            <div style="min-width:0;">
              <div class="p3-row" style="margin-bottom:4px;">
                <span class="p3-badge ${lab.isSolo ? 'solo' : 'team'}">${lab.isSolo ? '👤 1人準備室' : `👥 ${lab.members.length}人共創ルーム`}</span>
                <span class="p3-badge scope">${esc(sc.label)}</span>
                ${lab.password ? '<span class="p3-badge lock">🔒 PW保護</span>' : ''}
              </div>
              <div style="font-size:16px;font-weight:900;color:#172026;">${esc(lab.title)}</div>
              <div class="p3-members-row" style="margin-top:6px;">
                <span style="font-size:11px;font-weight:800;color:#64748b;">参加中：</span>
                ${lab.members.map(m => `<span class="p3-avatar"><span class="p3-avatar-dot">${esc(m.name.slice(0,1))}</span>${esc(m.name)}<small style="color:#64748b;">(${esc(m.role)})</small></span>`).join('')}
                ${lab.isSolo ? '<button type="button" class="p3-btn primary" id="enP3PromoteBtn" style="padding:4px 10px;font-size:11px;">🚀 共創ルームへ昇格</button>' : '<button type="button" class="p3-btn soft" id="enP3AddMemberBtn" style="padding:4px 9px;font-size:11px;">＋ メンバー追加</button>'}
              </div>
            </div>
            <div class="p3-row" style="flex-shrink:0;">
              <button type="button" class="p3-btn primary" id="enP3OpenLegacyProBtn" title="原価計算・SVG魚の骨・写真赤入れWB・ゆる約束メモ・月間カレンダーを開く">🧰 本格14種ボード</button>
              <button type="button" class="p3-btn" id="enP3CloseStudio">✕ 閉じる</button>
            </div>
          </div>

          <div class="p3-scroll-row">
            ${[
              ['kj', '📝 付箋・KJ法'],
              ['board', '🎨 ホワイトボード'],
              ['frame', '🧠 マインド/ロジック/2軸'],
              ['spec', '📋 諸元・DR＆原本証明'],
              ['settings', '⚙️ 色・パスワード・同業制御']
            ].map(([k, lbl]) => `<button type="button" class="p3-chip ${activeStudioTab === k ? 'active' : ''}" data-stab="${k}">${lbl}</button>`).join('')}
          </div>
        </div>

        <div class="p3-studio-body" id="enP3StudioBody"></div>
      </div>
    `;

    bd.querySelector('#enP3CloseStudio')?.addEventListener('click', closeStudioModal);
    bd.querySelector('#enP3OpenLegacyProBtn')?.addEventListener('click', () => {
      closeStudioModal();
      const firstId = (typeof enViewState !== 'undefined' && enViewState.labs?.[0]?.id) || 'lab-001';
      if (typeof window.openEnRoomModal === 'function') window.openEnRoomModal(firstId, 'board', false);
    });
    bd.querySelector('#enP3PromoteBtn')?.addEventListener('click', () => {
      lab.isSolo = false;
      lab.theme = lab.theme === 'purple' ? 'green' : lab.theme;
      saveLabs();
      renderStudioModal();
      if (window.ENJOY_NOTIFY) {
        window.ENJOY_NOTIFY({ type: 'lab', title: `「${lab.title}」を共創ルームへ昇格しました！`, detail: '仲間を招待して一緒に磨き上げよう', targetTab: 'en' });
      }
    });
    bd.querySelector('#enP3AddMemberBtn')?.addEventListener('click', () => {
      const mName = window.prompt('招待するメンバー名を入力（例：枚方デザイン室）');
      if (!mName || !mName.trim()) return;
      const mRole = window.prompt('担当役割を入力（例：デザイン・包材 / 生産 / 販売）', 'デザイン・包材') || '共創メンバー';
      lab.members.push({ name: mName.trim(), role: mRole.trim() });
      saveLabs();
      renderStudioModal();
    });
    bd.querySelectorAll('[data-stab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeStudioTab = btn.getAttribute('data-stab');
        renderStudioModal();
      });
    });

    const body = bd.querySelector('#enP3StudioBody');
    if (activeStudioTab === 'kj') renderStudioKjTab(body, lab);
    else if (activeStudioTab === 'board') renderStudioBoardTab(body, lab);
    else if (activeStudioTab === 'frame') renderStudioFrameTab(body, lab);
    else if (activeStudioTab === 'spec') renderStudioSpecTab(body, lab);
    else renderStudioSettingsTab(body, lab);
  }

  function renderStudioKjTab(body, lab) {
    const catMeta = {
      issue: '🔥 課題・困りごと',
      idea:  '💡 アイディア・強み',
      mat:   '🥬 素材・配合',
      sales: '🛒 販路・見せ方'
    };
    body.innerHTML = `
      <div class="p3-panel" style="margin-bottom:12px;">
        <div class="p3-row" style="justify-content:space-between;margin-bottom:8px;">
          <div style="font-size:13.5px;font-weight:900;">付箋をポンポン貼って、ボタン1つでKJ法（親和図）に整理！</div>
          <button type="button" class="p3-btn ${kjGroupedView ? 'primary' : ''}" id="enP3ToggleKjBtn">
            ${kjGroupedView ? '📋 ふせん一覧に戻す' : '✨ KJ法で自動グルーピング'}
          </button>
        </div>
        <div class="p3-row">
          <select id="enP3StickyCat" style="padding:8px 10px;font-size:12.5px;">
            <option value="idea">💡 アイディア</option>
            <option value="issue">🔥 課題</option>
            <option value="mat">🥬 素材・配合</option>
            <option value="sales">🛒 販路・価格</option>
          </select>
          <input type="text" id="enP3StickyInput" placeholder="思いついたことを短く入力（Enterで即貼り付け）" style="flex:1;min-width:200px;padding:9px 12px;font-size:13px;">
          <button type="button" class="p3-btn primary" id="enP3AddStickyBtn">＋ 貼る</button>
        </div>
      </div>

      ${!kjGroupedView ? `
        <div class="p3-sticky-grid">
          ${lab.stickies.map(st => `
            <div class="p3-sticky cat-${esc(st.cat)}">
              <div style="display:flex;justify-content:space-between;font-size:10.5px;opacity:0.75;">
                <span>${catMeta[st.cat] || '💡 メモ'}</span>
                <button type="button" data-delst="${esc(st.id)}" style="border:none;background:none;cursor:pointer;font-size:12px;">✕</button>
              </div>
              <div>${esc(st.text)}</div>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="p3-kj-cols">
          ${Object.entries(catMeta).map(([k, lbl]) => {
            const group = lab.stickies.filter(s => s.cat === k);
            return `
              <div class="p3-kj-col">
                <div style="font-size:12.5px;font-weight:900;margin-bottom:8px;">${lbl}（${group.length}）</div>
                <div style="display:flex;flex-direction:column;gap:7px;">
                  ${group.length ? group.map(st => `<div class="p3-sticky cat-${k}">${esc(st.text)}</div>`).join('') : '<div style="font-size:11.5px;color:#94a3b8;">まだ付箋がありません</div>'}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;

    const addSticky = () => {
      const cat = body.querySelector('#enP3StickyCat')?.value || 'idea';
      const inp = body.querySelector('#enP3StickyInput');
      const txt = (inp?.value || '').trim();
      if (!txt) return;
      lab.stickies.unshift({ id: 'st-' + Date.now(), cat, text: txt });
      saveLabs();
      renderStudioKjTab(body, lab);
    };
    body.querySelector('#enP3AddStickyBtn')?.addEventListener('click', addSticky);
    body.querySelector('#enP3StickyInput')?.addEventListener('keydown', e => { if (e.key === 'Enter') addSticky(); });
    body.querySelector('#enP3ToggleKjBtn')?.addEventListener('click', () => {
      kjGroupedView = !kjGroupedView;
      renderStudioKjTab(body, lab);
    });
    body.querySelectorAll('[data-delst]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-delst');
        lab.stickies = lab.stickies.filter(x => x.id !== id);
        saveLabs();
        renderStudioKjTab(body, lab);
      });
    });
  }

  function renderStudioBoardTab(body, lab) {
    body.innerHTML = `
      <div class="p3-panel">
        <div class="p3-row" style="justify-content:space-between;margin-bottom:10px;">
          <div class="p3-row">
            <span style="font-size:12.5px;font-weight:800;">ペン色：</span>
            ${['#172026', '#246a36', '#e11d48', '#2563eb', '#d97706'].map((c, idx) =>
              `<button type="button" class="p3-swatch ${idx === 0 ? 'active' : ''}" data-pcol="${c}" style="background:${c};width:24px;height:24px;"></button>`
            ).join('')}
            <select id="enP3PenSize" style="padding:4px 8px;font-size:12px;">
              <option value="2.5">細ペン</option>
              <option value="5" selected>標準ペン</option>
              <option value="12">太マーカー</option>
              <option value="22">消しゴム</option>
            </select>
          </div>
          <div class="p3-row">
            <button type="button" class="p3-btn soft" id="enP3ClearCanvas">🗑️ 消去</button>
            <button type="button" class="p3-btn primary" id="enP3SavePng">⬇️ 画像保存</button>
          </div>
        </div>
        <div class="p3-canvas-wrap">
          <canvas id="enP3DrawCanvas"></canvas>
        </div>
        <div style="font-size:11.5px;color:#52606d;margin-top:7px;">※パッケージのラフ図や断面イメージを指・マウスで描くと自動でこのルームに保存されます</div>
      </div>
    `;

    const canvas = body.querySelector('#enP3DrawCanvas');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(600, Math.floor(rect.width || 720));
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (lab.drawingDataUrl) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      img.src = lab.drawingDataUrl;
    }

    let color = '#172026';
    let drawing = false;

    body.querySelectorAll('[data-pcol]').forEach(sw => {
      sw.addEventListener('click', () => {
        body.querySelectorAll('[data-pcol]').forEach(x => x.classList.remove('active'));
        sw.classList.add('active');
        color = sw.getAttribute('data-pcol');
      });
    });

    const getPos = (e) => {
      const r = canvas.getBoundingClientRect();
      const cx = e.touches ? e.touches[0].clientX : e.clientX;
      const cy = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: (cx - r.left) * (canvas.width / r.width),
        y: (cy - r.top) * (canvas.height / r.height)
      };
    };

    const startDraw = (e) => {
      e.preventDefault();
      drawing = true;
      const p = getPos(e);
      const sz = Number(body.querySelector('#enP3PenSize')?.value || 5);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.globalCompositeOperation = sz >= 22 ? 'destination-out' : 'source-over';
      ctx.strokeStyle = color;
      ctx.lineWidth = sz;
    };
    const moveDraw = (e) => {
      if (!drawing) return;
      e.preventDefault();
      const p = getPos(e);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    };
    const endDraw = () => {
      if (!drawing) return;
      drawing = false;
      try {
        lab.drawingDataUrl = canvas.toDataURL('image/png');
        saveLabs();
      } catch (e) {}
    };

    canvas.addEventListener('mousedown', startDraw);
    canvas.addEventListener('mousemove', moveDraw);
    window.addEventListener('mouseup', endDraw);
    canvas.addEventListener('touchstart', startDraw, { passive: false });
    canvas.addEventListener('touchmove', moveDraw, { passive: false });
    canvas.addEventListener('touchend', endDraw);

    body.querySelector('#enP3ClearCanvas')?.addEventListener('click', () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      lab.drawingDataUrl = '';
      saveLabs();
    });
    body.querySelector('#enP3SavePng')?.addEventListener('click', () => {
      const a = document.createElement('a');
      a.download = `${lab.id}_board.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
    });
  }

  function renderStudioFrameTab(body, lab) {
    body.innerHTML = `
      <div class="p3-scroll-row" style="margin-bottom:12px;">
        <button type="button" class="p3-chip ${frameworkMode === 'mind' ? 'active' : ''}" data-fm="mind">🌳 マインドマップ</button>
        <button type="button" class="p3-chip ${frameworkMode === 'logic' ? 'active' : ''}" data-fm="logic">🔍 ロジックツリー（Why / How）</button>
        <button type="button" class="p3-chip ${frameworkMode === 'matrix' ? 'active' : ''}" data-fm="matrix">📐 2軸マトリックス法</button>
      </div>

      ${frameworkMode === 'mind' ? `
        <div class="p3-panel">
          <div style="text-align:center;padding:12px;border-radius:14px;background:var(--p3-modal-bg);border:2px solid var(--p3-accent);font-weight:900;font-size:15px;">
            🎯 中心テーマ：${esc(lab.title)}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0;">
            ${(lab.mindBranches || []).map((b, i) => `
              <span class="p3-badge scope" style="padding:7px 12px;font-size:12.5px;">
                🌿 ${esc(b)}
                <button type="button" data-delbr="${i}" style="border:none;background:none;cursor:pointer;margin-left:4px;">✕</button>
              </span>
            `).join('')}
          </div>
          <div class="p3-row">
            <input type="text" id="enP3BranchInp" placeholder="連想・旬食材・シーンの枝を追加（例：クリスマス限定ラベル）" style="flex:1;padding:9px 12px;">
            <button type="button" class="p3-btn primary" id="enP3AddBranchBtn">＋ 枝を伸ばす</button>
          </div>
        </div>
      ` : frameworkMode === 'logic' ? `
        <div class="p3-panel">
          <div style="font-size:13px;font-weight:900;margin-bottom:8px;">課題（Why）➔ 解決策（How）の分解ツリー</div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
            ${(lab.logicNodes || []).map((n, i) => `
              <div style="padding:10px 12px;border-radius:12px;background:#f8fafc;border-left:4px solid var(--p3-accent);">
                <div style="font-size:12.5px;font-weight:800;color:#b91c1c;">❓ Why：${esc(n.why)}</div>
                <div style="font-size:13px;font-weight:800;color:#166534;margin-top:4px;">✅ How：${esc(n.how)}</div>
              </div>
            `).join('') || '<div style="font-size:12px;color:#64748b;">下のフォームから課題と対策を追加しよう</div>'}
          </div>
          <div style="display:grid;gap:8px;">
            <input type="text" id="enP3WhyInp" placeholder="Why（なぜ困る？例：冷蔵配送だと送料が高すぎる）" style="padding:9px 12px;">
            <input type="text" id="enP3HowInp" placeholder="How（どう解決する？例：常温90日の焼き菓子・シロップ仕様にする）" style="padding:9px 12px;">
            <button type="button" class="p3-btn primary" id="enP3AddLogicBtn" style="width:fit-content;">＋ ロジックを追加</button>
          </div>
        </div>
      ` : `
        <div class="p3-panel">
          <div style="font-size:13px;font-weight:900;">2軸ポジショニング（価格帯 × 手軽さ）で空き市場を発見</div>
          <div class="p3-matrix-grid">
            ${[
              ['q1', '✨ 高付加価値 × 手軽（狙い目）'],
              ['q2', '🎁 高単価 × じっくり贈答'],
              ['q3', '🪙 気軽 × 手軽（試食・入口）'],
              ['q4', '📦 まとめ買い・業務用']
            ].map(([qk, qlbl]) => `
              <div class="p3-quad">
                <div style="font-size:12px;font-weight:900;color:#246a36;margin-bottom:6px;">${qlbl}</div>
                <div style="display:flex;flex-direction:column;gap:5px;margin-bottom:8px;">
                  ${(lab.matrix?.[qk] || []).map(item => `<div style="padding:6px 8px;border-radius:8px;background:#f8fafc;font-size:12px;font-weight:700;">・${esc(item)}</div>`).join('')}
                </div>
                <button type="button" class="p3-btn soft" data-addq="${qk}" style="padding:4px 8px;font-size:11px;">＋ 案を置く</button>
              </div>
            `).join('')}
          </div>
        </div>
      `}
    `;

    body.querySelectorAll('[data-fm]').forEach(btn => {
      btn.addEventListener('click', () => { frameworkMode = btn.getAttribute('data-fm'); renderStudioFrameTab(body, lab); });
    });
    body.querySelector('#enP3AddBranchBtn')?.addEventListener('click', () => {
      const v = (body.querySelector('#enP3BranchInp')?.value || '').trim();
      if (!v) return;
      lab.mindBranches.push(v);
      saveLabs();
      renderStudioFrameTab(body, lab);
    });
    body.querySelectorAll('[data-delbr]').forEach(b => {
      b.addEventListener('click', () => {
        lab.mindBranches.splice(Number(b.getAttribute('data-delbr')), 1);
        saveLabs();
        renderStudioFrameTab(body, lab);
      });
    });
    body.querySelector('#enP3AddLogicBtn')?.addEventListener('click', () => {
      const w = (body.querySelector('#enP3WhyInp')?.value || '').trim();
      const h = (body.querySelector('#enP3HowInp')?.value || '').trim();
      if (!w || !h) return;
      lab.logicNodes.push({ why: w, how: h });
      saveLabs();
      renderStudioFrameTab(body, lab);
    });
    body.querySelectorAll('[data-addq]').forEach(b => {
      b.addEventListener('click', () => {
        const qk = b.getAttribute('data-addq');
        const txt = window.prompt('この象限に置く商品案を入力');
        if (!txt || !txt.trim()) return;
        if (!lab.matrix) lab.matrix = { q1: [], q2: [], q3: [], q4: [] };
        lab.matrix[qk].push(txt.trim());
        saveLabs();
        renderStudioFrameTab(body, lab);
      });
    });
  }

  function renderStudioSpecTab(body, lab) {
    const sp = lab.spec || {};
    const dr = sp.drChecks || {};
    body.innerHTML = `
      <div class="p3-panel">
        <div class="p3-kicker">ORIGINAL TIMESTAMP PROOF（パクリ対策・発案原本ログ）</div>
        <div style="margin-top:5px;padding:10px 12px;border-radius:11px;background:#f8fafc;border:1px solid rgba(15,23,42,0.10);font-size:12px;">
          <div><strong>発案日時：</strong>${esc(lab.createdStamp?.at || '')}</div>
          <div><strong>原本証明ID：</strong><code>${esc(lab.createdStamp?.hash || '')}</code>（オーナー：${esc(lab.members[0]?.name || 'あなた')}）</div>
        </div>
      </div>

      <div class="p3-panel">
        <div class="p3-kicker">PRODUCT SPECIFICATION（商品諸元シート）</div>
        <div style="display:grid;gap:10px;margin-top:10px;">
          <label style="font-size:12px;font-weight:800;">ターゲット層<input type="text" id="spTarget" value="${esc(sp.target)}" style="width:100%;margin-top:4px;padding:9px 11px;box-sizing:border-box;"></label>
          <label style="font-size:12px;font-weight:800;">原価・売価目標<input type="text" id="spCost" value="${esc(sp.costGoal)}" style="width:100%;margin-top:4px;padding:9px 11px;box-sizing:border-box;"></label>
          <label style="font-size:12px;font-weight:800;">賞味期限・保存温度帯<input type="text" id="spShelf" value="${esc(sp.shelfLife)}" style="width:100%;margin-top:4px;padding:9px 11px;box-sizing:border-box;"></label>
          <label style="font-size:12px;font-weight:800;">包材・小ロット仕様<input type="text" id="spPkg" value="${esc(sp.package)}" style="width:100%;margin-top:4px;padding:9px 11px;box-sizing:border-box;"></label>
        </div>

        <div style="margin-top:14px;padding-top:12px;border-top:1px dashed rgba(15,23,42,0.12);">
          <div style="font-size:13px;font-weight:900;margin-bottom:8px;">🛡️ DR（デザインレビュー）販売前リスクチェック</div>
          <div style="display:grid;gap:7px;font-size:13px;font-weight:700;">
            <label><input type="checkbox" id="drTemp" ${dr.temp ? 'checked' : ''}> 温度変化・結露・湿気テストを確認した</label>
            <label><input type="checkbox" id="drAllergen" ${dr.allergen ? 'checked' : ''}> アレルゲン混入（特定原材料等）を確認した</label>
            <label><input type="checkbox" id="drLabel" ${dr.label ? 'checked' : ''}> 食品表示法（原材料・栄養成分・期限）の原稿を確認した</label>
            <label><input type="checkbox" id="drCost" ${dr.cost ? 'checked' : ''}> 資材・送料・マルシェ出店料込みの採算を確認した</label>
          </div>
        </div>

        <div class="p3-row" style="margin-top:14px;">
          <button type="button" class="p3-btn primary" id="enP3SaveSpecBtn">💾 諸元とDRを保存</button>
        </div>
      </div>
    `;

    body.querySelector('#enP3SaveSpecBtn')?.addEventListener('click', () => {
      lab.spec = {
        target: body.querySelector('#spTarget')?.value || '',
        costGoal: body.querySelector('#spCost')?.value || '',
        shelfLife: body.querySelector('#spShelf')?.value || '',
        package: body.querySelector('#spPkg')?.value || '',
        drChecks: {
          temp: !!body.querySelector('#drTemp')?.checked,
          allergen: !!body.querySelector('#drAllergen')?.checked,
          label: !!body.querySelector('#drLabel')?.checked,
          cost: !!body.querySelector('#drCost')?.checked
        }
      };
      saveLabs();
      renderStudioModal();
      if (window.ENJOY_NOTIFY) {
        window.ENJOY_NOTIFY({ type: 'lab', title: '諸元シート＆DRチェックを保存しました', detail: lab.title, targetTab: 'en' });
      }
    });
  }

  function renderStudioSettingsTab(body, lab) {
    body.innerHTML = `
      <div class="p3-panel">
        <div style="font-size:13.5px;font-weight:900;margin-bottom:8px;">🎨 ルームのテーマカラー（一覧カード＋ルーム背景に反映）</div>
        <div class="p3-row" style="margin-bottom:16px;">
          ${Object.entries(THEMES).map(([k, t]) => `
            <button type="button" class="p3-swatch ${lab.theme === k ? 'active' : ''}" data-setth="${k}" title="${t.name}" style="background:${t.accent};"></button>
          `).join('')}
        </div>

        <div style="font-size:13.5px;font-weight:900;margin-bottom:8px;">🛡️ 公開スコープ ＆ 同業ブロック制御</div>
        <div style="display:grid;gap:7px;margin-bottom:14px;">
          ${Object.entries(SCOPES).map(([k, s]) => `
            <label style="padding:9px 11px;border-radius:11px;border:1.5px solid ${lab.scope === k ? 'var(--p3-accent)' : 'rgba(15,23,42,0.10)'};background:#fff;cursor:pointer;">
              <input type="radio" name="p3Scope" value="${k}" ${lab.scope === k ? 'checked' : ''}>
              <strong>${esc(s.label)}</strong>
              <div style="font-size:11.5px;color:#52606d;margin-left:20px;">${esc(s.desc)}</div>
            </label>
          `).join('')}
        </div>

        <div style="font-size:12.5px;font-weight:800;margin-bottom:6px;">除外したい同業工程タグ（異業種限定モード時に自動非表示）</div>
        <div class="p3-row" style="margin-bottom:16px;">
          ${PROCESS_TAGS.map(tag => {
            const on = (lab.excludedTags || []).includes(tag);
            return `<button type="button" class="p3-chip ${on ? 'active' : ''}" data-extag="${esc(tag)}">${on ? '🚫 ' : ''}${esc(tag)}</button>`;
          }).join('')}
        </div>

        <div style="font-size:13.5px;font-weight:900;margin-bottom:6px;">🔒 任意パスワードロック（空欄にすると解除）</div>
        <div class="p3-row">
          <input type="text" id="enP3SetPwInp" value="${esc(lab.password || '')}" placeholder="例：秘密の合い言葉（空欄でロックなし）" style="flex:1;padding:9px 12px;">
          <button type="button" class="p3-btn primary" id="enP3SaveSettingsBtn">設定を保存</button>
        </div>
      </div>
    `;

    body.querySelectorAll('[data-setth]').forEach(sw => {
      sw.addEventListener('click', () => {
        lab.theme = sw.getAttribute('data-setth');
        saveLabs();
        renderStudioModal();
      });
    });
    body.querySelectorAll('[data-extag]').forEach(b => {
      b.addEventListener('click', () => {
        const tag = b.getAttribute('data-extag');
        if (!lab.excludedTags) lab.excludedTags = [];
        if (lab.excludedTags.includes(tag)) lab.excludedTags = lab.excludedTags.filter(x => x !== tag);
        else lab.excludedTags.push(tag);
        saveLabs();
        renderStudioSettingsTab(body, lab);
      });
    });
    body.querySelector('#enP3SaveSettingsBtn')?.addEventListener('click', () => {
      const checked = body.querySelector('input[name="p3Scope"]:checked');
      if (checked) lab.scope = checked.value;
      lab.password = (body.querySelector('#enP3SetPwInp')?.value || '').trim();
      if (lab.password) unlockedLabIds.add(lab.id);
      saveLabs();
      renderStudioModal();
      renderLabPanel();
    });
  }

  /* =========================================================
     PART B: 地域のつくり手マップ Pro（1タップ・ピン色・クラスタ・同業制御・出会いたいカード）
     ========================================================= */
  const BASE_MAKERS = [
    {
      id: 'mk-1', name: '枚方フルーツラボ（さちこ）', area: '大阪府 枚方市', lat: 34.814, lng: 135.650,
      tags: ['生産（農家）', '一次加工'], peerPolicy: 'cross_only', seeking: 'パッケージデザイナー・焼き菓子工房',
      bio: '完熟みかん・いちごの規格外を活かした無添加シロップを研究中。デザインや販路で組める異業種さん募集中！',
      photo: 'https://pub-de1dbf8262fb4d0089a1215294646e2a.r2.dev/images/seasonal/mikan.webp',
      likedMe: true
    },
    {
      id: 'mk-2', name: '寝屋川ベジ農園（けんじ）', area: '大阪府 寝屋川市', lat: 34.766, lng: 135.628,
      tags: ['生産（農家）'], peerPolicy: 'same_welcome', seeking: '共同出荷できる農家さん・小ロット加工工房',
      bio: '冬大根・ほうれん草・れんこんを露地栽培。規格外野菜のレスキューや共同仕入れも大歓迎です！',
      photo: 'https://pub-de1dbf8262fb4d0089a1215294646e2a.r2.dev/images/seasonal/daikon.webp',
      likedMe: true
    },
    {
      id: 'mk-3', name: 'こめこ日和工房（あやか）', area: '大阪府 交野市', lat: 34.789, lng: 135.680,
      tags: ['菓子・パン製造'], peerPolicy: 'cross_only', seeking: '地元の柑橘・野菜農家さん',
      bio: '米粉の無添加焼き菓子を製造。同業ではなく、素材を直接分けてくれる農家さんとオリジナル商品を作りたい！',
      photo: 'https://pub-de1dbf8262fb4d0089a1215294646e2a.r2.dev/images/seasonal/ichigo.webp',
      likedMe: false
    },
    {
      id: 'mk-4', name: 'ミホ包装＆POP設計', area: '京都府 宇治市', lat: 34.884, lng: 135.799,
      tags: ['デザイン・包材'], peerPolicy: 'open', seeking: '初回マルシェ出店を控えたつくり手さん',
      bio: '小ロット50枚から作れる窓付きクラフト袋・食品表示レイアウト・店頭POPが得意です。',
      photo: 'https://pub-de1dbf8262fb4d0089a1215294646e2a.r2.dev/images/seasonal/yuzu.webp',
      likedMe: false
    },
    {
      id: 'mk-5', name: '京阪こうじ発酵ラボ', area: '大阪府 高槻市', lat: 34.848, lng: 135.617,
      tags: ['発酵・飲料', '一次加工'], peerPolicy: 'same_welcome', seeking: '発酵OEMの空きラインを共有できる工房',
      bio: '米麹甘酒・塩麹ベースの小ロット試作に対応。同業の工房さんとの技術交換や原料シェアも歓迎！',
      photo: 'https://pub-de1dbf8262fb4d0089a1215294646e2a.r2.dev/images/seasonal/renkon.webp',
      likedMe: true
    },
    {
      id: 'mk-6', name: '古民家カフェ en.準備室', area: '京都府 京都市左京区', lat: 35.026, lng: 135.780,
      tags: ['販売・カフェ'], peerPolicy: 'open', seeking: '委託販売できる地域のお菓子・瓶詰め商品',
      bio: '週末マルシェの委託棚＆試食会スペースを開放中。ストーリーのある商品に出会いたいです！',
      photo: 'https://pub-de1dbf8262fb4d0089a1215294646e2a.r2.dev/images/seasonal/ringo.webp',
      likedMe: false
    }
  ];

  function loadMakerState() {
    try {
      const raw = JSON.parse(localStorage.getItem(MAKER_STORE_KEY) || 'null');
      if (raw && typeof raw === 'object') return raw;
    } catch (e) {}
    return {
      myTags: ['一次加工'],
      viewMode: 'list', peerFilter: 'all', // all | cross_only | same_only
      likedIds: [],
      selectedId: 'mk-1',
      crowdDemoCount: 0,
      myMeetCard: {
        published: false,
        title: '',
        bio: '',
        seeking: '',
        peerPolicy: 'cross_only',
        photoUrl: 'https://pub-de1dbf8262fb4d0089a1215294646e2a.r2.dev/images/seasonal/hakusai.webp'
      }
    };
  }

  let mkState = loadMakerState();
  let mapInstance = null;
  let markersLayer = null;

  function saveMakerState() {
    try { localStorage.setItem(MAKER_STORE_KEY, JSON.stringify(mkState)); } catch (e) {}
  }

  function buildAllMakers() {
    const list = [...BASE_MAKERS];
    if (mkState.myMeetCard?.published) {
      const me = getMyProfileInfo();
      list.unshift({
        id: 'mk-me',
        name: `${me.name}（あなたの出会いたいカード）`,
        area: me.area,
        lat: 34.775,
        lng: 135.635,
        tags: mkState.myTags.length ? mkState.myTags : ['一次加工'],
        peerPolicy: mkState.myMeetCard.peerPolicy || 'cross_only',
        seeking: mkState.myMeetCard.seeking || '一緒に試作・販売できる仲間',
        bio: mkState.myMeetCard.bio || '出会いたいカードを公開中！',
        photo: mkState.myMeetCard.photoUrl,
        likedMe: false,
        isMe: true
      });
    }
    // ユーザー増加時のクラスタリング検証用デモピン
    for (let i = 0; i < (mkState.crowdDemoCount || 0); i++) {
      const seedLat = 34.68 + ((i * 37) % 100) * 0.0038;
      const seedLng = 135.48 + ((i * 53) % 100) * 0.0036;
      const tag = PROCESS_TAGS[i % PROCESS_TAGS.length];
      list.push({
        id: `mk-demo-${i}`,
        name: `関西つくり手メンバー #${i + 1}`,
        area: i % 2 === 0 ? '大阪府 北河内・市内' : '京都府 南部エリア',
        lat: seedLat,
        lng: seedLng,
        tags: [tag],
        peerPolicy: i % 3 === 0 ? 'same_welcome' : 'cross_only',
        seeking: '小ロット共創・マルシェ共同出店パートナー',
        bio: `${tag}の現場から参加中。ユーザー数が増えても自動で数字クラスタにまとまります！`,
        photo: 'https://pub-de1dbf8262fb4d0089a1215294646e2a.r2.dev/images/seasonal/horenso.webp',
        likedMe: false
      });
    }
    return list;
  }

  function getFilteredMakers() {
    const all = buildAllMakers();
    const mySet = new Set(mkState.myTags || []);
    return all.filter(m => {
      if (m.isMe) return true;
      const isSameIndustry = (m.tags || []).some(t => mySet.has(t));
      if (mkState.peerFilter === 'cross_only') return !isSameIndustry;
      if (mkState.peerFilter === 'same_only') return isSameIndustry;
      return true;
    });
  }

    function renderMakersPanel() {
    /* === ERGO_MASTER_MAKERS_V2 === */
    const isPeopleTab = (typeof enViewState !== 'undefined' && enViewState.enSubTab === 'people');
    const existing = document.getElementById('enP3MakersPanel');
    if (!isPeopleTab) {
      if (existing) existing.remove();
      if (mapInstance) { try { mapInstance.remove(); } catch (e) {} mapInstance = null; }
      return;
    }
    const mount = document.getElementById('enFeedPeopleProMount') || document.querySelector('#view-feed .en-wrap') || document.getElementById('view-feed');
    if (!mount) return;
    let panel = document.getElementById('enP3MakersPanel');
    if (!panel) {
      panel = document.createElement('section');
      panel.id = 'enP3MakersPanel';
      panel.className = 'p3-panel';
      mount.appendChild(panel);
    }

    if (!mkState.viewMode) mkState.viewMode = 'list'; // 'list' | 'map'
    const isMap = mkState.viewMode === 'map';
    const filteredAll = getFilteredMakers();
    const filtered = mkState.likedOnly ? filteredAll.filter(m => mkState.likedIds.includes(m.id)) : filteredAll;
    const selected = filtered.find(m => m.id === mkState.selectedId) || filtered[0] || null;
    if (selected) mkState.selectedId = selected.id;
    const receivedLikes = BASE_MAKERS.filter(m => m.likedMe);

    panel.innerHTML = `
      <div class="mk-toolbar">
        <div class="mk-seg" role="tablist" aria-label="表示切替">
          <button type="button" class="mk-seg-btn ${!isMap ? 'active' : ''}" data-mkview="list">📋 リスト</button>
          <button type="button" class="mk-seg-btn ${isMap ? 'active' : ''}" data-mkview="map">🗺️ マップ</button>
        </div>
        <button type="button" class="p3-btn primary" id="enP3EditMeetCardBtn" style="padding:7px 12px;font-size:12px;">
          💌 ${mkState.myMeetCard?.published ? '出会いたいカード編集' : '出会いたいカード'}
        </button>
      </div>

      <div class="p3-scroll-row" style="margin-bottom:10px;">
        <button type="button" class="p3-chip ${!mkState.likedOnly && mkState.peerFilter === 'all' ? 'active' : ''}" data-pf="all">すべて (${filteredAll.length})</button>
        <button type="button" class="p3-chip ${!mkState.likedOnly && mkState.peerFilter === 'cross_only' ? 'active' : ''}" data-pf="cross_only">🛡️ 異業種のみ</button>
        <button type="button" class="p3-chip ${!mkState.likedOnly && mkState.peerFilter === 'same_only' ? 'active' : ''}" data-pf="same_only">🤝 同業コラボ</button>
        <button type="button" class="p3-chip ${mkState.likedOnly ? 'active' : ''}" id="enP3LikedOnlyBtn">♥ いいね済 (${mkState.likedIds.length})</button>
        <button type="button" class="p3-chip ${mkState.tagDrawerOpen ? 'active' : ''}" id="enP3ToggleTagDrawer">⚙️ 自分の業種 (${(mkState.myTags || []).length})</button>
      </div>

      ${mkState.tagDrawerOpen ? `
        <div class="mk-tag-drawer">
          <div style="font-size:11.5px;font-weight:800;color:#26633d;margin-bottom:6px;">自分の工程タグを選ぶと「異業種のみ / 同業コラボ」が自動で切り替わります</div>
          <div class="p3-row">
            ${PROCESS_TAGS.map(t => {
              const on = (mkState.myTags || []).includes(t);
              return `<button type="button" class="p3-chip ${on ? 'active' : ''}" style="height:28px;font-size:11.5px;padding:0 10px;" data-mytag="${esc(t)}">${esc(t)}</button>`;
            }).join('')}
          </div>
        </div>
      ` : ''}

      ${!isMap ? `
        <!-- 📋 リスト表示：写真全面の見やすい2列（PC3列）カード -->
        ${receivedLikes.length ? `
          <div class="p3-scroll-row" style="margin-bottom:10px;padding:7px 10px;border-radius:12px;background:#fff5f7;border:1px solid #fecdd3;align-items:center;">
            <span style="font-size:11.5px;font-weight:800;color:#be123c;flex-shrink:0;">💗 あなたへいいね：</span>
            ${receivedLikes.map(m => `<button type="button" class="p3-chip" style="height:26px;font-size:11px;padding:0 9px;" data-openmkmodal="${esc(m.id)}">${esc(m.name.split('（')[0])}</button>`).join('')}
          </div>
        ` : ''}

        ${filtered.length ? `
          <div class="mk-list-grid">
            ${filtered.map(m => {
              const liked = mkState.likedIds.includes(m.id);
              return `
                <article class="mk-card" data-openmkmodal="${esc(m.id)}">
                  <div class="mk-card-media">
                    <img src="${esc(m.photo)}" alt="${esc(m.name)}" loading="lazy" onerror="this.style.display='none'">
                    <span class="mk-card-area">${esc(m.area)}</span>
                    ${!m.isMe ? `<button type="button" class="mk-card-like-pill ${liked ? 'is-liked' : ''}" data-quicklike="${esc(m.id)}" aria-label="いいね">${liked ? '♥' : '♡'}</button>` : ''}
                  </div>
                  <div class="mk-card-body">
                    <div class="mk-card-name">${esc(m.name)}</div>
                    <div class="p3-row" style="gap:4px;">
                      ${(m.tags || []).slice(0, 2).map(t => `<span class="p3-badge team" style="font-size:10px;padding:2px 6px;">${esc(t)}</span>`).join('')}
                    </div>
                    <div class="mk-card-bio">${esc(m.bio)}</div>
                    <div class="mk-card-seek">探している相手：${esc(m.seeking)}</div>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        ` : '<div style="padding:24px;text-align:center;color:#52606d;font-size:13px;">条件に合うつくり手がいません。上のフィルタを切り替えてみてください。</div>'}
      ` : `
        <!-- 🗺️ マップ表示：マップを選んだ時だけ地図＆1タップ詳細カードを表示 -->
        <div class="p3-map-layout">
          <div>
            <div class="mk-map-stage">
              <div id="enP3MakerMap"></div>
              <button type="button" class="mk-map-mini-btn" id="enP3CrowdDemoBtn">
                ${mkState.crowdDemoCount ? '👥 増加デモ解除' : '👥 +20人クラスタ'}
              </button>
            </div>
            ${receivedLikes.length ? `
              <div class="p3-scroll-row" style="margin-top:8px;padding:7px 10px;border-radius:11px;background:#fff5f7;border:1px solid #fecdd3;align-items:center;">
                <span style="font-size:11.5px;font-weight:800;color:#be123c;flex-shrink:0;">💗 あなたへいいね：</span>
                ${receivedLikes.map(m => `<button type="button" class="p3-chip" style="height:25px;font-size:11px;padding:0 9px;" data-jump-mk="${esc(m.id)}">${esc(m.name.split('（')[0])}</button>`).join('')}
              </div>
            ` : ''}
          </div>
          <div id="enP3MakerDetailSlot"></div>
        </div>
      `}
    `;

    panel.querySelectorAll('[data-mkview]').forEach(b => {
      b.addEventListener('click', () => {
        const next = b.getAttribute('data-mkview');
        if (mkState.viewMode !== next) {
          mkState.viewMode = next;
          if (next === 'list' && mapInstance) { try { mapInstance.remove(); } catch (e) {} mapInstance = null; }
          saveMakerState();
          renderMakersPanel();
        }
      });
    });
    panel.querySelectorAll('[data-pf]').forEach(b => {
      b.addEventListener('click', () => {
        mkState.likedOnly = false;
        mkState.peerFilter = b.getAttribute('data-pf');
        saveMakerState();
        renderMakersPanel();
      });
    });
    panel.querySelector('#enP3LikedOnlyBtn')?.addEventListener('click', () => {
      mkState.likedOnly = !mkState.likedOnly;
      saveMakerState();
      renderMakersPanel();
    });
    panel.querySelector('#enP3ToggleTagDrawer')?.addEventListener('click', () => {
      mkState.tagDrawerOpen = !mkState.tagDrawerOpen;
      saveMakerState();
      renderMakersPanel();
    });
    panel.querySelectorAll('[data-mytag]').forEach(b => {
      b.addEventListener('click', () => {
        const tag = b.getAttribute('data-mytag');
        if (mkState.myTags.includes(tag)) mkState.myTags = mkState.myTags.filter(x => x !== tag);
        else mkState.myTags.push(tag);
        saveMakerState();
        renderMakersPanel();
      });
    });
    panel.querySelector('#enP3EditMeetCardBtn')?.addEventListener('click', openMeetCardEditor);

    // リスト上のいいねボタン（マップのピン色とも完全連動）
    panel.querySelectorAll('[data-quicklike]').forEach(b => {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = b.getAttribute('data-quicklike');
        const target = buildAllMakers().find(x => x.id === id);
        if (mkState.likedIds.includes(id)) {
          mkState.likedIds = mkState.likedIds.filter(x => x !== id);
        } else {
          mkState.likedIds.push(id);
          if (window.ENJOY_NOTIFY && target) {
            window.ENJOY_NOTIFY({ type: 'feed', title: `${target.name} さんに「いいね♥」を送りました`, detail: 'マップ上でもローズピンクのピンで表示されます', targetTab: 'feed' });
          }
        }
        saveMakerState();
        renderMakersPanel();
      });
    });

    // リストカードタップ ➔ 詳細シートを開く（マップで見るボタン付き）
    panel.querySelectorAll('[data-openmkmodal]').forEach(el => {
      el.addEventListener('click', () => {
        const id = el.getAttribute('data-openmkmodal');
        mkState.selectedId = id;
        saveMakerState();
        const m = buildAllMakers().find(x => x.id === id);
        if (!m || typeof openEnSheetHtml !== 'function') return;
        const liked = mkState.likedIds.includes(m.id);
        const policyLabel = m.peerPolicy === 'cross_only' ? '🛡️ 異業種と組みたい' : m.peerPolicy === 'same_welcome' ? '🤝 同業コラボ歓迎' : '🌐 業種問わず歓迎';
        openEnSheetHtml(m.name, `${m.area} ・ ${policyLabel}`, `
          <img src="${esc(m.photo)}" style="width:100%;max-height:190px;object-fit:cover;border-radius:14px;" alt="">
          <div class="p3-row">${(m.tags || []).map(t => `<span class="p3-badge team">${esc(t)}</span>`).join('')}</div>
          <p style="font-size:13px;line-height:1.55;margin:4px 0;">${esc(m.bio)}</p>
          <div style="padding:9px 11px;border-radius:11px;background:#f8fafc;font-size:12.5px;"><strong>探している相手：</strong>${esc(m.seeking)}</div>
          <div class="p3-row" style="margin-top:6px;">
            ${!m.isMe ? `<button type="button" class="p3-btn ${liked ? 'pink' : 'primary'}" id="enSheetMkLike" style="flex:1;">${liked ? '♥ いいね済み' : '♡ いいねを送る'}</button>` : ''}
            <button type="button" class="p3-btn" id="enSheetMkToMap">🗺️ マップで見る</button>
          </div>
        `);
        document.getElementById('enSheetMkLike')?.addEventListener('click', () => {
          if (mkState.likedIds.includes(m.id)) mkState.likedIds = mkState.likedIds.filter(x => x !== m.id);
          else mkState.likedIds.push(m.id);
          saveMakerState();
          if (typeof closeEnSheet === 'function') closeEnSheet();
          renderMakersPanel();
        });
        document.getElementById('enSheetMkToMap')?.addEventListener('click', () => {
          mkState.viewMode = 'map';
          mkState.selectedId = m.id;
          saveMakerState();
          if (typeof closeEnSheet === 'function') closeEnSheet();
          renderMakersPanel();
        });
      });
    });

    if (isMap) {
      panel.querySelector('#enP3CrowdDemoBtn')?.addEventListener('click', () => {
        mkState.crowdDemoCount = mkState.crowdDemoCount ? 0 : 20;
        saveMakerState();
        renderMakersPanel();
      });
      panel.querySelectorAll('[data-jump-mk]').forEach(b => {
        b.addEventListener('click', () => {
          mkState.selectedId = b.getAttribute('data-jump-mk');
          saveMakerState();
          renderMakerDetailCard();
          renderMapMarkers();
        });
      });
      initOrRefreshLeafletMap();
      renderMakerDetailCard();
    } else if (mapInstance) {
      try { mapInstance.remove(); } catch (e) {}
      mapInstance = null;
    }
  }

  function renderMakerDetailCard() {
    const slot = document.getElementById('enP3MakerDetailSlot');
    if (!slot) return;
    const list = getFilteredMakers();
    const m = list.find(x => x.id === mkState.selectedId) || list[0];
    if (!m) {
      slot.innerHTML = '<div class="p3-panel">条件に合うつくり手がいません。フィルタを緩めてみてください。</div>';
      return;
    }
    const isLiked = mkState.likedIds.includes(m.id);
    const policyLabel = m.peerPolicy === 'cross_only' ? '🛡️ 異業種と組みたい' : m.peerPolicy === 'same_welcome' ? '🤝 同業コラボ歓迎' : '🌐 だれでも歓迎';

    slot.innerHTML = `
      <div class="p3-maker-card">
        <div class="p3-maker-hero">
          <img src="${esc(m.photo)}" alt="${esc(m.name)}" onerror="this.style.display='none'">
          <span class="p3-badge ${isLiked ? 'lock' : 'team'}" style="position:absolute;top:10px;left:10px;background:${isLiked ? '#e11d48' : 'rgba(255,255,255,0.92)'};color:${isLiked ? '#fff' : '#166534'};">
            ${isLiked ? '♥ いいね済み' : esc(m.area)}
          </span>
          ${m.likedMe ? '<span class="p3-badge" style="position:absolute;top:10px;right:10px;background:#fff1f2;color:#be123c;">✨ あなたにいいね済</span>' : ''}
        </div>
        <div class="p3-maker-body">
          <div style="font-size:16px;font-weight:900;color:#172026;">${esc(m.name)}</div>
          <div class="p3-row">
            ${(m.tags || []).map(t => `<span class="p3-badge team">${esc(t)}</span>`).join('')}
            <span class="p3-badge scope">${policyLabel}</span>
          </div>
          <div style="font-size:12.5px;color:#334155;line-height:1.5;">${esc(m.bio)}</div>
          <div style="padding:8px 10px;border-radius:10px;background:#f8fafc;font-size:12px;">
            <strong>🔍 いま探している相手：</strong>${esc(m.seeking)}
          </div>
          ${!m.isMe ? `
            <div class="p3-row" style="margin-top:4px;">
              <button type="button" class="p3-btn ${isLiked ? 'pink' : 'primary'}" id="enP3ToggleLikeBtn" style="flex:1;">
                ${isLiked ? '♥ いいね済み（解除する）' : '♡ いいねを送る'}
              </button>
              <button type="button" class="p3-btn" id="enP3InviteLabBtn">🧪 ルーム相談</button>
            </div>
          ` : '<div style="font-size:12px;color:#246a36;font-weight:800;">✅ あなたのカードがマップ上に公開されています</div>'}
        </div>
      </div>
    `;

    slot.querySelector('#enP3ToggleLikeBtn')?.addEventListener('click', () => {
      if (mkState.likedIds.includes(m.id)) {
        mkState.likedIds = mkState.likedIds.filter(x => x !== m.id);
      } else {
        mkState.likedIds.push(m.id);
        if (window.ENJOY_NOTIFY) {
          window.ENJOY_NOTIFY({
            type: 'feed',
            title: `${m.name} さんに「いいね♥」を送りました！`,
            detail: 'マップ上のピンがローズピンクに変わりました。相手からも反応があるとエンちゃんがお知らせします',
            targetTab: 'feed'
          });
        }
      }
      saveMakerState();
      renderMakerDetailCard();
      renderMapMarkers();
    });

    slot.querySelector('#enP3InviteLabBtn')?.addEventListener('click', () => {
      if (window.ENJOY_NOTIFY) {
        window.ENJOY_NOTIFY({
          type: 'lab',
          title: `${m.name} さんへ「秘密保持つき共創リクエスト」を準備しました`,
          detail: '開発室で異業種限定ルームを作って招待できます',
          targetTab: 'en'
        });
      }
    });
  }

  function initOrRefreshLeafletMap() {
    const el = document.getElementById('enP3MakerMap');
    if (!el || typeof window.L === 'undefined') return;

    if (mapInstance) {
      try { mapInstance.remove(); } catch (e) {}
      mapInstance = null;
    }

    mapInstance = L.map(el, { zoomControl: true }).setView([34.81, 135.66], 11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 18
    }).addTo(mapInstance);
    markersLayer = L.layerGroup().addTo(mapInstance);

    mapInstance.on('zoomend moveend', renderMapMarkers);
    renderMapMarkers();
    setTimeout(() => { try { mapInstance?.invalidateSize(); } catch (e) {} }, 180);
  }

  // ズーム連動スマートクラスタリング（外部ライブラリ不要・オフラインでもエラーゼロ）
  function renderMapMarkers() {
    if (!mapInstance || !markersLayer || typeof window.L === 'undefined') return;
    markersLayer.clearLayers();
    const list = getFilteredMakers();
    const zoom = mapInstance.getZoom();
    const cellPx = zoom >= 14 ? 0 : 48; // 高ズームでは全展開、広域では48px圏内を自動集約

    const clusters = [];
    list.forEach(m => {
      const pt = mapInstance.latLngToLayerPoint([m.lat, m.lng]);
      if (cellPx > 0) {
        const hit = clusters.find(c => Math.hypot(c.pt.x - pt.x, c.pt.y - pt.y) < cellPx);
        if (hit) {
          hit.items.push(m);
          return;
        }
      }
      clusters.push({ pt, items: [m] });
    });

    clusters.forEach(c => {
      if (c.items.length > 1) {
        const avgLat = c.items.reduce((s, x) => s + x.lat, 0) / c.items.length;
        const avgLng = c.items.reduce((s, x) => s + x.lng, 0) / c.items.length;
        const icon = L.divIcon({
          className: '',
          html: `<div class="p3-cluster-marker">${c.items.length}<small>人</small></div>`,
          iconSize: [40, 40],
          iconAnchor: [20, 20]
        });
        const marker = L.marker([avgLat, avgLng], { icon });
        marker.on('click', () => {
          mapInstance.setView([avgLat, avgLng], Math.min(15, mapInstance.getZoom() + 2), { animate: true });
        });
        markersLayer.addLayer(marker);
      } else {
        const m = c.items[0];
        const liked = mkState.likedIds.includes(m.id);
        const sel = mkState.selectedId === m.id;
        const baseColor = m.isMe ? '#7c3aed' : '#246a36';
        const icon = L.divIcon({
          className: '',
          html: `<div class="p3-pin-marker ${liked ? 'is-liked' : ''} ${sel ? 'is-selected' : ''}" style="background:${baseColor};"><span>${liked ? '♥' : m.isMe ? '★' : '🌱'}</span></div>`,
          iconSize: [34, 34],
          iconAnchor: [17, 34]
        });
        const marker = L.marker([m.lat, m.lng], { icon });
        // 1タップで即詳細展開（2回押し不要）
        marker.on('click', () => {
          mkState.selectedId = m.id;
          saveMakerState();
          renderMakerDetailCard();
          renderMapMarkers();
        });
        markersLayer.addLayer(marker);
      }
    });
  }

  function openMeetCardEditor() {
    let bd = document.getElementById('enP3CardEditorBackdrop');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'enP3CardEditorBackdrop';
      bd.addEventListener('click', (e) => { if (e.target === bd) bd.classList.remove('open'); });
      document.body.appendChild(bd);
    }
    const me = getMyProfileInfo();
    const mc = mkState.myMeetCard || {};
    const autoBio = `${me.area}で「${(mkState.myTags || ['一次加工']).join('・')}」に取り組んでいます。地域の旬食材や規格外素材を活かした、心に残る小ロット商品づくりを一緒に楽しめる仲間と出会いたいです！`;
    const autoSeeking = 'デザイン・包材の方、または地元の旬野菜・果物農家さん';

    bd.innerHTML = `
      <div class="p3-mini-dialog">
        <div class="p3-kicker">MEET CARD（出会いたい人だけ公開する意思表示）</div>
        <h3 class="p3-title" style="margin-bottom:6px;">💌 あなたの出会いたいカード</h3>
        <div class="p3-sub" style="margin-bottom:12px;">登録情報から自動で下書きを作成できます。公開ONにした人だけマップに表示されます。</div>

        <label style="display:flex;align-items:center;gap:8px;padding:10px;border-radius:11px;background:#f0fdf4;border:1px solid #bbf7d0;font-size:13px;font-weight:800;margin-bottom:12px;">
          <input type="checkbox" id="mcPub" ${mc.published ? 'checked' : ''}> この出会いたいカードをマップに公開する（出会いたい意思表示）
        </label>

        <div style="display:grid;gap:10px;">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
              <label style="font-size:12px;font-weight:800;">自己紹介・できること</label>
              <button type="button" class="p3-btn soft" id="mcAutoFillBtn" style="padding:3px 9px;font-size:11px;">✨ 登録内容から自動下書き</button>
            </div>
            <textarea id="mcBio" rows="3" style="width:100%;padding:9px 11px;box-sizing:border-box;">${esc(mc.bio || autoBio)}</textarea>
          </div>
          <label style="font-size:12px;font-weight:800;">いま探している相手<input type="text" id="mcSeek" value="${esc(mc.seeking || autoSeeking)}" style="width:100%;margin-top:4px;padding:9px 11px;box-sizing:border-box;"></label>
          <label style="font-size:12px;font-weight:800;">同業者への公開スタンス
            <select id="mcPolicy" style="width:100%;margin-top:4px;padding:9px 11px;box-sizing:border-box;">
              <option value="cross_only" ${mc.peerPolicy === 'cross_only' ? 'selected' : ''}>🛡️ 異業種と組みたい（同業には詳細を控える）</option>
              <option value="same_welcome" ${mc.peerPolicy === 'same_welcome' ? 'selected' : ''}>🤝 同業コラボ歓迎（原料シェア・共同生産したい）</option>
              <option value="open" ${mc.peerPolicy === 'open' ? 'selected' : ''}>🌐 業種問わず広く出会いたい</option>
            </select>
          </label>
        </div>

        <div class="p3-row" style="justify-content:flex-end;margin-top:14px;">
          <button type="button" class="p3-btn" id="mcCancel">閉じる</button>
          <button type="button" class="p3-btn primary" id="mcSave">💾 カードを保存する</button>
        </div>
      </div>
    `;

    bd.classList.add('open');
    bd.querySelector('#mcAutoFillBtn')?.addEventListener('click', () => {
      bd.querySelector('#mcBio').value = autoBio;
      bd.querySelector('#mcSeek').value = autoSeeking;
    });
    bd.querySelector('#mcCancel')?.addEventListener('click', () => bd.classList.remove('open'));
    bd.querySelector('#mcSave')?.addEventListener('click', () => {
      mkState.myMeetCard = {
        ...mc,
        published: !!bd.querySelector('#mcPub')?.checked,
        bio: (bd.querySelector('#mcBio')?.value || '').trim(),
        seeking: (bd.querySelector('#mcSeek')?.value || '').trim(),
        peerPolicy: bd.querySelector('#mcPolicy')?.value || 'cross_only',
        photoUrl: mc.photoUrl || 'https://pub-de1dbf8262fb4d0089a1215294646e2a.r2.dev/images/seasonal/hakusai.webp'
      };
      if (mkState.myMeetCard.published) mkState.selectedId = 'mk-me';
      saveMakerState();
      bd.classList.remove('open');
      renderMakersPanel();
    });
  }

  /* =========================================================
     初期化＆画面切替フック
     ========================================================= */
  window.ENJOY_OPEN_MEET_CARD = openMeetCardEditor;
  window.ENJOY_CREATE_LAB = createNewLab;
  window.ENJOY_RENDER_MAKERS_PANEL = renderMakersPanel;
  window.ENJOY_RENDER_LAB_PANEL = renderLabPanel;

  function renderPhase3All() {
    renderLabPanel();
    renderMakersPanel();
  }

  function installHooks() {
    ['renderEnLab', 'renderEnFeed', 'switchView'].forEach(fnName => {
      const orig = window[fnName];
      if (typeof orig === 'function' && !orig.__p3Hooked) {
        const wrapped = function (...args) {
          const res = orig.apply(this, args);
          requestAnimationFrame(() => {
            renderPhase3All();
            setTimeout(() => { try { mapInstance?.invalidateSize(); } catch (e) {} }, 160);
          });
          return res;
        };
        wrapped.__p3Hooked = true;
        window[fnName] = wrapped;
      }
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
      installHooks();
      renderPhase3All();
    }, 320);
    setTimeout(() => {
      installHooks();
      renderPhase3All();
    }, 720);
  });
})();
