/* =========================================================
   EN•joy マスコット「エンちゃん」アプリ統合パッチ
   （patch_enchan.js v1）
   1) 初回3コマ案内ガイド（スワイプ＆ドット対応・スキップ可・いつでも再表示）
   2) ヘッダーのエンちゃん案内ボタン ＆ ホーム「マイ・エンちゃん」枠
   3) 全タブの空状態（.en-area-empty）へエンちゃんひとこと自動フォロー
   ・画像ファイル：./enchan_guide.png（未配置時は軽量SVGエンちゃんへ自動退避）
   ========================================================= */

(function () {
  const GUIDE_SEEN_KEY = 'en_joy_enchan_guide_seen_v1';
  const ENCHAN_IMG_SRC = './enchan_guide.png';

  // 画像未配置でも壊れないよう、純白おもち・小文字n・黒くちばしの軽量SVGフォールバック
  const FALLBACK_ENCHAN_SVG = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <rect width="120" height="120" rx="60" fill="#ffffff"/>
      <path d="M60 18 C82 18 98 46 98 72 C98 93 82 102 60 102 C38 102 22 93 22 72 C22 46 38 18 60 18 Z" fill="#fffdf9" stroke="#4a382c" stroke-width="3.2"/>
      <circle cx="46" cy="46" r="3.4" fill="#3a2a20"/>
      <circle cx="74" cy="46" r="3.4" fill="#3a2a20"/>
      <ellipse cx="38" cy="52" rx="4.5" ry="2.2" fill="#f3a6a6" opacity="0.75"/>
      <ellipse cx="82" cy="52" rx="4.5" ry="2.2" fill="#f3a6a6" opacity="0.75"/>
      <path d="M55 49 Q60 45 65 49 Q60 56 55 49 Z" fill="#3b3b3b"/>
      <path d="M53 84 L53 72 C53 67 67 67 67 72 L67 84" fill="none" stroke="#c8ab8c" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M40 101 Q45 106 50 102 M70 102 Q75 106 80 101" fill="none" stroke="#4a4a4a" stroke-width="3.5" stroke-linecap="round"/>
    </svg>`
  );

  const EC_SVG = {
    people:  `<circle cx="9" cy="8" r="3.5"/><path d="M3 19a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5a4.5 4.5 0 0 1 5 4.5"/>`,
    lab:     `<path d="M9 3h6M10 3v6.5L5.2 18.2A2 2 0 0 0 7 21h10a2 2 0 0 0 1.8-2.8L14 9.5V3"/><path d="M8.5 14h7"/>`,
    bag:     `<path d="M6 7h12l1 13H5L6 7Z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/>`,
    check:   `<path d="M20 6 9 17l-5-5"/>`,
    book:    `<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>`,
    sparkle: `<path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8L5.5 9.5l4.7-1.7L12 3z"/>`,
    chevL:   `<path d="m15 18-6-6 6-6"/>`,
    chevR:   `<path d="m9 18 6-6-6-6"/>`,
    refresh: `<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5"/>`
  };

  function ecSvg(name, cls = '') {
    return `<svg class="en-ec-svg ${cls}" viewBox="0 0 24 24" aria-hidden="true">${EC_SVG[name] || ''}</svg>`;
  }
  function esc(str) {
    return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function enchanImgTag(alt = 'エンちゃん') {
    return `<img src="${ENCHAN_IMG_SRC}" alt="${esc(alt)}" onerror="this.onerror=null;this.src='${FALLBACK_ENCHAN_SVG}'">`;
  }

  // =========================================================
  // 📖 1. エンちゃんの「初回3コマ案内ガイド」
  // =========================================================
  const GUIDE_SLIDES = [
    {
      step: 'STEP 1 / 3',
      icon: 'people',
      title: 'まずは「縁」で仲間と出会おう',
      desc: '農家さん・加工工房・デザイナー・お店・応援する人。全国の地図やスマート検索から、ワクワクする相棒を探せるよ。',
      points: [
        '気になる相手に「いいね」「保存」「縁を繋ぐ」で合図',
        'お互いが合意するとマッチ成立・2人専用ルームが開設',
        '「AIディア」の3点掛け算から新しい企画のタネも発見'
      ]
    },
    {
      step: 'STEP 2 / 3',
      icon: 'lab',
      title: '非公開「EN•ラボ」で安心して試作',
      desc: 'マッチした仲間だけの安全な開発ルームで、アイデア出しから原価・試作・食品表示まで一緒に形にしていけるよ。',
      points: [
        'トーク・原価・ゆる約束メモはルーム参加者だけの秘密保護',
        '系統図・魚の骨・ポジショニング図・ホワイトボードも完備',
        'タスクに期日を入れると自動で月間カレンダーと同期'
      ]
    },
    {
      step: 'STEP 3 / 3',
      icon: 'bag',
      title: '完成したら「EN•マルシェ」へ巣立ち！',
      desc: '開発ルームの情報をひとまとめにして商品棚へ出品。誕生ストーリーごとファンに届いて、リアルマルシェへも広がるよ。',
      points: [
        '写真最大6枚・原材料・開発ヒストリーを選んで安全に公開',
        '試作完了まぎわの企画は「巣立ち予定」で先行応援も受付',
        '全国のマルシェ日程や愛用品50:50シェアもここからチェック'
      ]
    }
  ];

  let guideIdx = 0;

  function closeEnchanGuide(markSeen) {
    if (markSeen) {
      try { localStorage.setItem(GUIDE_SEEN_KEY, '1'); } catch (e) {}
    }
    document.getElementById('en-enchan-guide-modal')?.classList.remove('open');
  }

  function openEnchanGuide(startIndex = 0) {
    guideIdx = Math.max(0, Math.min(GUIDE_SLIDES.length - 1, startIndex));
    let modal = document.getElementById('en-enchan-guide-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'en-enchan-guide-modal';
      modal.onclick = e => { if (e.target === modal) closeEnchanGuide(true); };
      document.body.appendChild(modal);
    }

    const renderSlide = () => {
      const s = GUIDE_SLIDES[guideIdx];
      const isLast = guideIdx === GUIDE_SLIDES.length - 1;
      modal.innerHTML = `
        <div class="en-guide-card">
          <div class="en-guide-top">
            <span class="en-guide-step-pill">${s.step}</span>
            <button type="button" class="en-guide-skip" id="enGuideSkipBtn">スキップ</button>
          </div>

          <div class="en-guide-stage" id="enGuideSwipeArea">
            <div class="en-guide-visual">
              ${enchanImgTag('案内するエンちゃん')}
              <span class="en-guide-badge-orb">${ecSvg(s.icon)}</span>
            </div>
            <h3 class="en-guide-title">${esc(s.title)}</h3>
            <p class="en-guide-desc">${esc(s.desc)}</p>
            <div class="en-guide-points">
              ${s.points.map(pt => `<div class="en-guide-point-row">${ecSvg('check','sm')}<span>${esc(pt)}</span></div>`).join('')}
            </div>
          </div>

          <div class="en-guide-dots">
            ${GUIDE_SLIDES.map((_, i) => `<button type="button" class="en-guide-dot ${i === guideIdx ? 'active' : ''}" data-gdot="${i}" aria-label="${i + 1}コマ目"></button>`).join('')}
          </div>

          <div class="en-guide-foot">
            ${guideIdx > 0
              ? `<button type="button" class="en-guide-btn" id="enGuidePrevBtn">${ecSvg('chevL','sm')} 前へ</button>`
              : ''}
            <button type="button" class="en-guide-btn primary" id="enGuideNextBtn">
              ${isLast ? `${ecSvg('check','sm')} EN•joyをはじめる` : `つぎへ ${ecSvg('chevR','sm')}`}
            </button>
          </div>
        </div>
      `;

      modal.querySelector('#enGuideSkipBtn').onclick = () => closeEnchanGuide(true);
      modal.querySelector('#enGuidePrevBtn')?.addEventListener('click', () => { guideIdx = Math.max(0, guideIdx - 1); renderSlide(); });
      modal.querySelector('#enGuideNextBtn').onclick = () => {
        if (isLast) {
          closeEnchanGuide(true);
          if (typeof enToast === 'function') enToast('エンちゃん：いつでも上のアイコンから案内を見返せるよ！');
        } else {
          guideIdx++;
          renderSlide();
        }
      };
      modal.querySelectorAll('[data-gdot]').forEach(b => {
        b.onclick = () => { guideIdx = Number(b.getAttribute('data-gdot')); renderSlide(); };
      });

      // スマホ横スワイプ切替
      const swipeEl = modal.querySelector('#enGuideSwipeArea');
      if (swipeEl) {
        let sx = 0;
        swipeEl.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
        swipeEl.addEventListener('touchend', e => {
          const dx = e.changedTouches[0].clientX - sx;
          if (dx < -40 && guideIdx < GUIDE_SLIDES.length - 1) { guideIdx++; renderSlide(); }
          else if (dx > 40 && guideIdx > 0) { guideIdx--; renderSlide(); }
        }, { passive: true });
      }
    };

    renderSlide();
    modal.classList.add('open');
  }

  window.openEnchanGuide = openEnchanGuide;

  // =========================================================
  // 🏠 2. ホーム画面「マイ・エンちゃん」お出迎え枠
  // =========================================================
  let homeTipIdx = 0;

  function getEnchanTips() {
    const h = new Date().getHours();
    const greet = h < 11 ? 'おはよう！' : h < 18 ? 'こんにちは！' : 'おつかれさま！';
    const rawName = (typeof enViewState !== 'undefined' && enViewState.profile?.name && enViewState.profile.name !== 'マイ名刺')
      ? enViewState.profile.name + 'さん、'
      : '';
    return [
      `${greet}${rawName}今日もステキなご縁が生まれそうだね。気になる相手をマップで探してみる？`,
      'コラボを始める前に、ラボの「ゆる約束メモ」で試作費や分け方を話しておくと安心だよ。',
      'つぶやき投稿から愛用品を「50:50」に同時登録できるよ。現場のイチオシを広めよう！',
      '商品ができたら「巣立ちゲート」の一括取り込みで、マルシェ商品棚へサクッと出品できるよ。',
      'マルシェ日程は全国対応！自分たちの主催イベントも公式枠に載せられるよ。'
    ];
  }

  function injectHomeEnchanWidget() {
    const wrap = document.querySelector('#view-home .en-wrap');
    if (!wrap || wrap.querySelector('#enHomeEnchanCard')) return;

    const tips = getEnchanTips();
    const card = document.createElement('div');
    card.id = 'enHomeEnchanCard';
    card.className = 'en-home-enchan-card';
    card.innerHTML = `
      <div class="en-home-enchan-portrait" id="enHomeEnchanAva" title="タップするとエンちゃんが反応します">
        ${enchanImgTag('マイ・エンちゃん')}
      </div>
      <div class="en-home-enchan-body">
        <div class="en-home-enchan-top">
          <span class="en-home-enchan-name">${ecSvg('sparkle','sm')} マイ・エンちゃん</span>
          <span class="en-meta" style="font-size:10px;">タップでひとこと</span>
        </div>
        <div class="en-home-enchan-bubble" id="enHomeEnchanSay">${esc(tips[homeTipIdx % tips.length])}</div>
        <div class="en-home-enchan-acts">
          <button type="button" class="en-home-enchan-pill primary" id="enHomeOpenGuideBtn">${ecSvg('book','sm')} 3コマ案内</button>
          <button type="button" class="en-home-enchan-pill" id="enHomeNextTipBtn">${ecSvg('refresh','sm')} つぎのヒント</button>
        </div>
      </div>
    `;

    // ホーム最上部の見出し直後へすっきり配置
    const head = wrap.querySelector('.en-sec-head');
    if (head) head.after(card);
    else wrap.prepend(card);

    const hopAndSay = () => {
      const ava = card.querySelector('#enHomeEnchanAva');
      const say = card.querySelector('#enHomeEnchanSay');
      const allTips = getEnchanTips();
      homeTipIdx = (homeTipIdx + 1) % allTips.length;
      if (say) say.textContent = allTips[homeTipIdx];
      if (ava) {
        ava.classList.remove('is-hopping');
        void ava.offsetWidth;
        ava.classList.add('is-hopping');
      }
    };

    card.querySelector('#enHomeEnchanAva')?.addEventListener('click', hopAndSay);
    card.querySelector('#enHomeNextTipBtn')?.addEventListener('click', hopAndSay);
    card.querySelector('#enHomeOpenGuideBtn')?.addEventListener('click', () => openEnchanGuide(0));
  }

  // =========================================================
  // 🧭 3. ヘッダーにエンちゃん案内ボタンを常設
  // =========================================================
  function ensureHeaderEnchanButton() {
    if (document.getElementById('enHdrEnchanBtn')) return;
    // カスタムヘッダー(patch_header.js)優先、無ければ元のtopHeaderへ配置
    const target =
      document.querySelector('#en-hdr .en-hdr-right') ||
      document.querySelector('.en-hdr-right') ||
      document.querySelector('#topHeader .header-controls');
    if (!target) return;

    const btn = document.createElement('button');
    btn.id = 'enHdrEnchanBtn';
    btn.type = 'button';
    btn.className = 'en-hdr-enchan-btn';
    btn.title = 'エンちゃんの3コマ案内を開く';
    btn.innerHTML = `<span class="en-hdr-enchan-ava">${enchanImgTag('エンちゃん')}</span><span>案内</span>`;
    btn.onclick = () => openEnchanGuide(0);
    target.prepend(btn);
  }

  // =========================================================
  // 💬 4. 全画面の空状態（.en-area-empty）へエンちゃんを自動配置
  // =========================================================
  function pickEmptyComment(text) {
    const t = String(text || '');
    if (t.includes('カート')) return '気になる商品を見つけたら入れてみてね';
    if (t.includes('マルシェ') || t.includes('日程')) return '地域を全国に広げると見つかるかも！';
    if (t.includes('メンバー') || t.includes('範囲')) return '青ピンを動かしたり範囲を広げてみよう';
    if (t.includes('ラボ')) return '新しい企画のタネを育ててみよう！';
    return '条件を少し変えると見つかるかも！';
  }

  function decorateEmptyStates() {
    document.querySelectorAll('.en-area-empty:not([data-enchan-empty="1"])').forEach(box => {
      box.setAttribute('data-enchan-empty', '1');
      const wrap = document.createElement('div');
      wrap.className = 'en-empty-enchan';
      wrap.innerHTML = `
        <div class="en-empty-enchan-ava">${enchanImgTag('エンちゃん')}</div>
        <span class="en-empty-enchan-say">${esc(pickEmptyComment(box.textContent))}</span>
      `;
      box.prepend(wrap);
    });
  }

  // =========================================================
  // 🔌 5. フック＆初回自動案内（登録画面以外で1回だけ発火）
  // =========================================================
  let installed = false;
  function installEnchanOnce() {
    if (installed) return;
    installed = true;

    if (typeof window.renderEnHome === 'function') {
      const origHome = window.renderEnHome;
      window.renderEnHome = function () {
        const res = origHome.apply(this, arguments);
        injectHomeEnchanWidget();
        ensureHeaderEnchanButton();
        return res;
      };
    }

    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeEnchanGuide(true);
    });

    // 空状態＆ヘッダー再描画を軽量監視して自動デコレーション
    let obsTimer = null;
    const obs = new MutationObserver(() => {
      if (obsTimer) return;
      obsTimer = setTimeout(() => {
        obsTimer = null;
        decorateEmptyStates();
        ensureHeaderEnchanButton();
      }, 90);
    });
    obs.observe(document.body, { childList: true, subtree: true });

    // 初回だけ3コマ案内ガイドを自動表示（登録フォーム編集中は邪魔しない）
    const maybeAutoShowGuide = () => {
      try {
        if (localStorage.getItem(GUIDE_SEEN_KEY)) return;
      } catch (e) {}
      const regSec = document.getElementById('view-register');
      if (regSec && regSec.classList.contains('active')) return;
      openEnchanGuide(0);
    };

    ensureHeaderEnchanButton();
    injectHomeEnchanWidget();
    decorateEmptyStates();
    setTimeout(maybeAutoShowGuide, 650);
  }

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(installEnchanOnce, 480);
  });
})();