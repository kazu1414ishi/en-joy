/* =========================================================
   EN•joy 生きたマスコット「エンちゃん」完全統合エンジン（patch_enchan.js v5）
   ・patch_views.js の名刺3枚目(#enProfTrack .en-prof-slide:nth-child(3))へ確実に差し込み
   ・外見（3枚目＝のぞき窓・縦幅+0px） ⇄ タップで「エンちゃんの巣（詳細モーダル）」
   ・3段階表示モード（にぎやか / ひかえめ / シンプルOFF）＆ 設定ハブ(⚙️)へ自動追加
   ・ご縁Lv（巣が4段階進化）/ なつき度ゲージ / マイラボのたまご棚 / 遊びに来る仲間
   ========================================================= */

(function () {
  const GUIDE_SEEN_KEY = 'en_joy_enchan_guide_seen_v1';
  const ENCHAN_STATE_KEY = 'en_joy_enchan_life_v3';

  const TAB_LABELS = { feed: '縁を繋げる', en: 'EN•ラボ', tips: '役立ち', shop: 'EN•マルシェ' };
  const MODE_LABELS = {
    lively:    { name: 'にぎやか', sub: 'お散歩＋巣', desc: '1日3回お散歩＋名刺3枚目の巣（標準）' },
    nest_only: { name: 'ひかえめ', sub: '巣だけ表示', desc: '作業中のお散歩OFF・名刺3枚目の巣だけ会える' },
    simple:    { name: 'シンプル', sub: 'キャラOFF',  desc: 'キャラ非表示・名刺3枚目を実用活動ログへ切替' }
  };

  const TAB_QUOTES = {
    feed: ['あ、みつかっちゃった！すてきなご縁ないかな〜ってお散歩してたよ♪', 'みんなのつぶやき、あったかくて好きだな〜。そろそろ巣に帰ろうっと！'],
    en:   ['わっ！ラボの会議をのぞき見してたのバレちゃった♪', 'ワクワクする企みの匂いがしたんだよ〜！巣で待ってるね！'],
    tips: ['旬のおいしいもの調べてたら夢中になっちゃった♪', 'おなかすいてきちゃったな〜。巣に帰ってひと休みするね！'],
    shop: ['マルシェの甘〜い匂いに釣られてきちゃった♪', '巣立ちした商品、キラキラしてたよ！おうちに帰ろうっと♪']
  };
  const IDLE_ROAM_LINES = ['とことこ…', 'いいことあるかな？', 'きょろきょろ…', 'ぽかぽかだね〜', 'だれかいるかな？'];

  const ITEM_LAYERS = {
    none:   { label: 'なし（そのまま）', svg: '' },
    sprout: {
      label: 'わかば',
      svg: `<g class="en-item-head">
              <path d="M60 20 Q60 11 54 8" fill="none" stroke="#4d7c0f" stroke-width="2.4" stroke-linecap="round"/>
              <path d="M54 8 C47 6 44 12 49 15 C53 17 57 14 57 11 Z" fill="#84cc16" stroke="#3f6212" stroke-width="1.6"/>
              <path d="M60 14 C65 7 73 9 71 15 C69 19 63 18 60 15 Z" fill="#65a30d" stroke="#3f6212" stroke-width="1.6"/>
            </g>`
    },
    tomato: {
      label: 'ミニトマト',
      svg: `<g class="en-item-side">
              <circle cx="93" cy="91" r="9.5" fill="#ef4444" stroke="#4b3629" stroke-width="2.2"/>
              <circle cx="90" cy="87.5" r="2.2" fill="#ffffff" opacity="0.65"/>
              <path d="M93 81 L90 78 M93 81 L96 78 M93 81 L93 76.5" stroke="#15803d" stroke-width="2" stroke-linecap="round"/>
            </g>`
    },
    flower: {
      label: 'ちいさなお花',
      svg: `<g class="en-item-head" transform="translate(80,26)">
              <circle cx="0" cy="-6" r="4.2" fill="#fde047" stroke="#4b3629" stroke-width="1.5"/>
              <circle cx="5.7" cy="-1.8" r="4.2" fill="#fde047" stroke="#4b3629" stroke-width="1.5"/>
              <circle cx="3.5" cy="4.8" r="4.2" fill="#fde047" stroke="#4b3629" stroke-width="1.5"/>
              <circle cx="-3.5" cy="4.8" r="4.2" fill="#fde047" stroke="#4b3629" stroke-width="1.5"/>
              <circle cx="-5.7" cy="-1.8" r="4.2" fill="#fde047" stroke="#4b3629" stroke-width="1.5"/>
              <circle cx="0" cy="0" r="3.4" fill="#f97316"/>
            </g>`
    },
    star: {
      label: 'お星さま',
      svg: `<g class="en-item-head">
              <polygon points="84,18 86.4,23.2 92,23.8 87.8,27.6 89,33 84,30.1 79,33 80.2,27.6 76,23.8 81.6,23.2"
                       fill="#fbbf24" stroke="#4b3629" stroke-width="1.7" stroke-linejoin="round"/>
            </g>`
    }
  };

  const EC_SVG = {
    check:   `<path d="M20 6 9 17l-5-5"/>`,
    book:    `<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>`,
    sparkle: `<path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8L5.5 9.5l4.7-1.7L12 3z"/>`,
    chevL:   `<path d="m15 18-6-6 6-6"/>`,
    chevR:   `<path d="m9 18 6-6-6-6"/>`,
    compass: `<circle cx="12" cy="12" r="9"/><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8"/>`,
    heart:   `<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.3l7.8-7.8 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>`,
    users:   `<circle cx="9" cy="8" r="3.5"/><path d="M3 19a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5a4.5 4.5 0 0 1 5 4.5"/>`,
    lab:     `<path d="M9 3h6M10 3v6.5L5.2 18.2A2 2 0 0 0 7 21h10a2 2 0 0 0 1.8-2.8L14 9.5V3"/><path d="M8.5 14h7"/>`,
    x:       `<path d="M18 6 6 18M6 6l12 12"/>`,
    moon:    `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>`
  };

  function ecSvg(name, cls = '') {
    return `<svg class="en-ec-svg ${cls}" viewBox="0 0 24 24" aria-hidden="true">${EC_SVG[name] || ''}</svg>`;
  }
  function esc(str) {
    return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function currentSlotKey() {
    const h = new Date().getHours();
    return h < 11 ? 'morning' : h < 17 ? 'noon' : 'night';
  }
  function isNightSleepHour() {
    const h = new Date().getHours();
    return h >= 21 || h < 6;
  }

  // =========================================================
  // 💾 状態管理（3段階モード / なつき度 / ご縁Lv / お散歩）
  // =========================================================
  function createFreshDayState(prev) {
    const tabs = ['feed', 'en', 'tips', 'shop'];
    const shuffled = [...tabs].sort(() => Math.random() - 0.5);
    return {
      date: todayKey(),
      displayMode: prev?.displayMode || 'lively', // 'lively' | 'nest_only' | 'simple'
      slots: {
        morning: { tab: shuffled[0], returned: false },
        noon:    { tab: shuffled[1], returned: false },
        night:   { tab: shuffled[2], returned: false }
      },
      manualOutTab: '',
      item: prev?.item || 'none',
      affection: prev?.affection || 18, // なつき度ポイント（100でMAXゲージ循環）
      friendship: prev?.friendship || 1,
      totalFound: prev?.totalFound || 0
    };
  }

  let lifeState = (function loadLifeState() {
    try {
      const s = JSON.parse(localStorage.getItem(ENCHAN_STATE_KEY) || 'null');
      if (s && s.date === todayKey() && s.slots) {
        if (!['lively', 'nest_only', 'simple'].includes(s.displayMode)) s.displayMode = 'lively';
        if (typeof s.affection !== 'number') s.affection = Math.min(100, (s.friendship || 1) * 14);
        return s;
      }
      if (s) return createFreshDayState(s);
    } catch (e) {}
    return createFreshDayState(null);
  })();

  function saveLifeState() {
    try { localStorage.setItem(ENCHAN_STATE_KEY, JSON.stringify(lifeState)); } catch (e) {}
  }

  function getDisplayMode() {
    return lifeState.displayMode || 'lively';
  }

  function setDisplayMode(mode) {
    if (!['lively', 'nest_only', 'simple'].includes(mode)) return;
    lifeState.displayMode = mode;
    saveLifeState();
    if (mode !== 'lively') removeRoamActor();
    else syncRoamEnchanForCurrentTab();
    updateHeaderGuideButton();
    patchHomeSlide3();
    if (document.getElementById('en-nest-modal')?.classList.contains('open')) {
      if (mode === 'simple') closeNestDetailModal();
      else renderNestDetailModal();
    }
    if (typeof enToast === 'function') {
      enToast(`表示モードを「${MODE_LABELS[mode].name}（${MODE_LABELS[mode].sub}）」に変更しました`);
    }
  }
  window.setEnchanDisplayMode = setDisplayMode;

  function getTodayReturnedCount() {
    return ['morning', 'noon', 'night'].filter(k => lifeState.slots[k]?.returned).length;
  }

  function getActiveRoamTab() {
    if (getDisplayMode() !== 'lively') return '';
    if (lifeState.date !== todayKey()) { lifeState = createFreshDayState(lifeState); saveLifeState(); }
    if (lifeState.manualOutTab) return lifeState.manualOutTab;
    const slot = lifeState.slots[currentSlotKey()];
    return (slot && !slot.returned) ? slot.tab : '';
  }

  function addAffection(pts) {
    lifeState.affection = Math.min(999, (lifeState.affection || 0) + pts);
    lifeState.friendship = Math.max(1, Math.floor(lifeState.affection / 25) + 1);
    saveLifeState();
  }

  function markReturnedToNest() {
    if (lifeState.manualOutTab) lifeState.manualOutTab = '';
    else if (lifeState.slots[currentSlotKey()]) lifeState.slots[currentSlotKey()].returned = true;
    lifeState.totalFound = (lifeState.totalFound || 0) + 1;
    addAffection(15);
  }

  // ご縁Lv（アプリ全体の活動から算出するのでシンプルOFF中でもちゃんと育つ！）
  function computeGrowthMetrics() {
    let stamps = 0, votes = 0, savedProds = 0, watchedHatch = 0;
    try {
      const dh = JSON.parse(localStorage.getItem('en_joy_daily_hub_v1') || 'null');
      stamps = dh?.stampCount || 0;
      votes = Object.keys(dh?.votes || {}).length;
    } catch (e) {}
    try {
      const mp = JSON.parse(localStorage.getItem('en_joy_marche_pro_v1') || 'null');
      savedProds = Object.values(mp?.savedProducts || {}).filter(Boolean).length;
      watchedHatch = Object.values(mp?.watchedHatchIds || {}).filter(Boolean).length;
    } catch (e) {}

    const activeLabs = typeof enViewState !== 'undefined' ? (enViewState.labs || []).filter(l => l.mode === 'my_active').length : 1;
    const gradCount = typeof enViewState !== 'undefined' ? Object.values(enViewState.graduatedIds || {}).filter(Boolean).length : 0;
    const likes = typeof enViewState !== 'undefined' ? Object.values(enViewState.likedIds || {}).filter(Boolean).length : 0;

    const totalExp = 40 + stamps * 20 + votes * 12 + activeLabs * 25 + gradCount * 80 + likes * 6 + savedProds * 8 + watchedHatch * 10 + (lifeState.totalFound || 0) * 15;
    const goenLv = Math.max(1, Math.floor(totalExp / 60) + 1);
    const goenPct = Math.round(((totalExp % 60) / 60) * 100);

    const affPct = Math.min(100, Math.round(((lifeState.affection || 18) % 50) * 2) || 100);
    const affRank = Math.max(1, Math.floor((lifeState.affection || 18) / 50) + 1);

    // 巣の進化ランク（4段階：en. の将来像へ近づく）
    const nestTier = goenLv >= 8 ? 4 : goenLv >= 5 ? 3 : goenLv >= 3 ? 2 : 1;
    const tierNames = {
      1: 'Lv1〜2：あたたかい小枝の巣',
      2: 'Lv3〜4：わかばとお花の巣',
      3: 'Lv5〜7：木組みシェルフ付きの巣',
      4: 'Lv8〜：古民家縁側テラス「en.」'
    };

    return { goenLv, goenPct, affRank, affPct, nestTier, tierLabel: tierNames[nestTier], stamps, activeLabs, savedProds, gradCount };
  }

  // =========================================================
  // 🎨 生きた透過SVGエンちゃん ＆ たまごSVGビルダー
  // =========================================================
  function buildLiveEnchanHtml({ mood = 'normal', dir = 'right', item = null, size = '100%', tint = '' } = {}) {
    const activeItem = item !== null ? item : (lifeState.item || 'none');
    const itemSvg = ITEM_LAYERS[activeItem]?.svg || '';
    const shadeColor = tint || '#f4ead9';

    return `
      <div class="en-live-enchan" data-mood="${mood}" data-dir="${dir}" style="width:${size};height:${size};">
        <svg class="en-char-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <ellipse cx="60" cy="108" rx="31" ry="5.5" fill="rgba(45, 32, 22, 0.14)"/>
          <g class="en-char-body-rig">
            <g class="en-char-foot-l"><path d="M38 100 C37 104 40 107 43 105 C45 108 49 107 49 103 C51 105 53 103 51 99 Z" fill="#5c5652" stroke="#3c3531" stroke-width="2" stroke-linejoin="round"/></g>
            <g class="en-char-foot-r"><path d="M69 99 C67 103 69 105 71 103 C71 107 75 108 77 105 C80 107 83 104 82 100 Z" fill="#5c5652" stroke="#3c3531" stroke-width="2" stroke-linejoin="round"/></g>
            <path d="M60 20 C79 20 91 34 94 52 C99 63 102 74 99 86 C96 97 82 103 60 103 C38 103 24 97 21 86 C18 74 21 63 26 52 C29 34 41 20 60 20 Z" fill="#ffffff"/>
            <path d="M93 52 C98 63 101 74 98 86 C95 96 81 102 60 102 C43 102 31 98 25 91 C34 96 47 97 62 96 C82 95 92 84 91 64 Z" fill="${shadeColor}" opacity="0.9"/>
            <path d="M60 20 C79 20 91 34 94 52 C99 63 102 74 99 86 C96 97 82 103 60 103 C38 103 24 97 21 86 C18 74 21 63 26 52 C29 34 41 20 60 20 Z" fill="none" stroke="#4b3629" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
            <path class="en-char-n-mark" d="M52.5 89 L52.5 76.5 C52.5 71 65.5 71 65.5 77.5 L65.5 89" fill="none" stroke="#c7a783" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>

            <g class="en-face-set en-face-normal">
              <ellipse cx="38.5" cy="56.5" rx="5" ry="2.3" fill="#f3a6a6" opacity="0.78"/><ellipse cx="81.5" cy="56.5" rx="5" ry="2.3" fill="#f3a6a6" opacity="0.78"/>
              <g class="en-char-eyes-norm"><circle cx="46.5" cy="50.5" r="3.4" fill="#3a291f"/><circle cx="45.4" cy="49.3" r="1.1" fill="#ffffff"/><circle cx="73.5" cy="50.5" r="3.4" fill="#3a291f"/><circle cx="72.4" cy="49.3" r="1.1" fill="#ffffff"/></g>
              <path d="M54.5 52 Q60 47.5 65.5 52 Q60 59.5 54.5 52 Z" fill="#474442" stroke="#332e2b" stroke-width="1.3" stroke-linejoin="round"/>
            </g>
            <g class="en-face-set en-face-happy">
              <ellipse cx="37.5" cy="56.5" rx="6" ry="2.9" fill="#f48b94" opacity="0.88"/><ellipse cx="82.5" cy="56.5" rx="6" ry="2.9" fill="#f48b94" opacity="0.88"/>
              <path d="M41.5 51.5 Q46.5 45.5 51.5 51.5" fill="none" stroke="#3a291f" stroke-width="2.8" stroke-linecap="round"/>
              <path d="M68.5 51.5 Q73.5 45.5 78.5 51.5" fill="none" stroke="#3a291f" stroke-width="2.8" stroke-linecap="round"/>
              <path d="M54.5 52 Q60 47.5 65.5 52 Q60 61.5 54.5 52 Z" fill="#474442" stroke="#332e2b" stroke-width="1.3"/><path d="M57 54.5 Q60 58 63 54.5" fill="#f28482"/>
            </g>
            <g class="en-face-set en-face-angry">
              <ellipse cx="38" cy="57" rx="5.5" ry="2.6" fill="#f87171" opacity="0.8"/><ellipse cx="82" cy="57" rx="5.5" ry="2.6" fill="#f87171" opacity="0.8"/>
              <circle cx="46.5" cy="51.5" r="3.2" fill="#3a291f"/><circle cx="73.5" cy="51.5" r="3.2" fill="#3a291f"/>
              <path d="M42.5 45.5 L50.5 48.5 M77.5 45.5 L69.5 48.5" stroke="#3a291f" stroke-width="2.5" stroke-linecap="round"/>
              <path d="M55.5 53 Q60 49.5 64.5 53 Q60 57.5 55.5 53 Z" fill="#474442"/>
            </g>
            <g class="en-face-set en-face-sad">
              <ellipse cx="39" cy="58" rx="4.5" ry="2" fill="#f3a6a6" opacity="0.5"/><ellipse cx="81" cy="58" rx="4.5" ry="2" fill="#f3a6a6" opacity="0.5"/>
              <circle cx="46.5" cy="53" r="3.1" fill="#3a291f"/><circle cx="73.5" cy="53" r="3.1" fill="#3a291f"/>
              <path d="M42 48.5 L49.5 46.5 M78 48.5 L70.5 46.5" stroke="#3a291f" stroke-width="2.1" stroke-linecap="round"/>
              <path d="M55.5 55 Q60 52 64.5 55 Q60 58.5 55.5 55 Z" fill="#474442"/>
            </g>
            <g class="en-face-set en-face-sleep">
              <ellipse cx="38.5" cy="57" rx="5.2" ry="2.4" fill="#f3a6a6" opacity="0.72"/><ellipse cx="81.5" cy="57" rx="5.2" ry="2.4" fill="#f3a6a6" opacity="0.72"/>
              <path d="M42 51.5 Q46.5 55.5 51 51.5" fill="none" stroke="#3a291f" stroke-width="2.5" stroke-linecap="round"/>
              <path d="M69 51.5 Q73.5 55.5 78 51.5" fill="none" stroke="#3a291f" stroke-width="2.5" stroke-linecap="round"/>
              <path d="M55.5 53.5 Q60 50.5 64.5 53.5 Q60 58 55.5 53.5 Z" fill="#474442"/>
            </g>
            <g class="en-face-set en-face-surprise">
              <ellipse cx="38.5" cy="56.5" rx="5" ry="2.3" fill="#f3a6a6" opacity="0.82"/><ellipse cx="81.5" cy="56.5" rx="5" ry="2.3" fill="#f3a6a6" opacity="0.82"/>
              <circle cx="46.5" cy="49.5" r="4" fill="#3a291f"/><circle cx="45.2" cy="48.2" r="1.4" fill="#ffffff"/>
              <circle cx="73.5" cy="49.5" r="4" fill="#3a291f"/><circle cx="72.2" cy="48.2" r="1.4" fill="#ffffff"/>
              <circle cx="60" cy="54" r="3.4" fill="#474442"/>
            </g>

            <g class="en-char-item-layer">${itemSvg}</g>
          </g>

          <g class="en-fx-layer">
            <g class="en-fx-group en-fx-happy">
              <path d="M21 25 L23 20 L25 25 L30 27 L25 29 L23 34 L21 29 L16 27 Z" fill="#f59e0b"/>
              <path d="M97 22 L98.5 18.5 L100 22 L103.5 23.5 L100 25 L98.5 28.5 L97 25 L93.5 23.5 Z" fill="#f97316"/>
              <path d="M101 40 V29 L109 27 V36" fill="none" stroke="#ec4899" stroke-width="2.2" stroke-linecap="round"/>
              <circle cx="99" cy="40.5" r="2.6" fill="#ec4899"/><circle cx="107" cy="36.5" r="2.6" fill="#ec4899"/>
            </g>
            <g class="en-fx-group en-fx-angry"><path d="M89 19 Q92 24 87 26 M98 19 Q95 24 100 26 M88 30 Q92 27 91 33 M99 30 Q95 27 96 33" fill="none" stroke="#ef4444" stroke-width="2.4" stroke-linecap="round"/></g>
            <g class="en-fx-group en-fx-sad"><path d="M92 33 C92 33 96 39 96 42 A4 4 0 0 1 88 42 C88 39 92 33 92 33 Z" fill="#60a5fa"/></g>
            <g class="en-fx-group en-fx-sleep"><text class="en-fx-sleep-1" x="85" y="34" font-size="13" font-weight="900" fill="#64748b">z</text><text class="en-fx-sleep-2" x="95" y="24" font-size="16" font-weight="900" fill="#94a3b8">Z</text></g>
            <g class="en-fx-group en-fx-surprise"><path d="M60 4 L60 13" stroke="#f97316" stroke-width="3.6" stroke-linecap="round"/><circle cx="60" cy="17.5" r="2" fill="#f97316"/></g>
          </g>
        </svg>
      </div>
    `;
  }

  function buildTwigNestSvg(cls = 'en-nest-twig-svg') {
    return `
      <svg class="${cls}" viewBox="0 0 140 34" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="70" cy="22" rx="56" ry="10" fill="#a16207" opacity="0.25"/>
        <path d="M16 14 Q70 34 124 14 Q118 29 70 31 Q22 29 16 14 Z" fill="#b07d4f" stroke="#6d4728" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M22 18 Q54 27 88 21 M36 25 Q72 30 112 20 M12 16 Q32 24 54 24 M90 25 Q114 23 129 15" fill="none" stroke="#6d4728" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M28 14 Q70 25 112 14" fill="none" stroke="#d4a373" stroke-width="2" stroke-linecap="round"/>
      </svg>
    `;
  }

  function buildLabEggSvg(pct, color = '#f97316') {
    const cracked = pct >= 55;
    return `
      <svg class="en-egg-svg ${pct >= 25 ? 'is-wobble' : ''}" width="38" height="40" viewBox="0 0 44 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="22" cy="43" rx="13" ry="3.5" fill="rgba(45,32,22,0.16)"/>
        <path d="M22 4 C33 4 38 20 38 30 C38 39 31 43 22 43 C13 43 6 39 6 30 C6 20 11 4 22 4 Z" fill="#fffdf8" stroke="#4b3629" stroke-width="2.4"/>
        <circle cx="15" cy="22" r="3" fill="${color}" opacity="0.35"/>
        <circle cx="29" cy="29" r="3.6" fill="${color}" opacity="0.35"/>
        ${cracked ? `<path d="M14 19 L19 23 L23 18 L28 24 L32 21" fill="none" stroke="#4b3629" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
      </svg>
    `;
  }

  // =========================================================
  // 🚶 1. サイト内お散歩エンジン（にぎやかモードのみ）
  // =========================================================
  let roamTimer = null, bubbleTimer = null, roamCaught = false, roamX = 40;

  function getCurrentMainTab() {
    if (typeof enViewState !== 'undefined' && enViewState.activeMainTab) return enViewState.activeMainTab;
    const activeSec = document.querySelector('main .view-section.active');
    return activeSec ? activeSec.id.replace('view-', '') : 'home';
  }
  function clearRoamTimers() {
    if (roamTimer) { clearTimeout(roamTimer); roamTimer = null; }
    if (bubbleTimer) { clearTimeout(bubbleTimer); bubbleTimer = null; }
  }
  function removeRoamActor() {
    clearRoamTimers();
    document.getElementById('en-roam-layer')?.remove();
  }

  function syncRoamEnchanForCurrentTab() {
    if (getDisplayMode() !== 'lively') { removeRoamActor(); return; }
    if (document.getElementById('view-register')?.classList.contains('active')) { removeRoamActor(); return; }
    const roamTab = getActiveRoamTab();
    const curTab = getCurrentMainTab();
    if (!roamTab || curTab !== roamTab) { removeRoamActor(); return; }
    if (document.getElementById('enRoamActor')) return;

    roamCaught = false;
    const layer = document.createElement('div');
    layer.id = 'en-roam-layer';
    const maxW = Math.max(120, window.innerWidth - 88);
    roamX = Math.round(24 + Math.random() * (maxW - 40));
    const initDir = roamX > maxW / 2 ? 'left' : 'right';

    layer.innerHTML = `
      <div class="en-roam-actor" id="enRoamActor" style="left:${roamX}px;" title="エンちゃんを見つけた！タップしてみて">
        <div class="en-roam-bubble" id="enRoamBubble"></div>
        ${buildLiveEnchanHtml({ mood: 'normal', dir: initDir, size: '68px' })}
      </div>
    `;
    document.body.appendChild(layer);

    const actor = layer.querySelector('#enRoamActor');
    const bubble = layer.querySelector('#enRoamBubble');
    const liveEl = actor.querySelector('.en-live-enchan');

    const say = (text, holdMs = 2600) => {
      if (bubbleTimer) clearTimeout(bubbleTimer);
      bubble.textContent = text;
      actor.classList.add('has-bubble');
      if (holdMs > 0) bubbleTimer = setTimeout(() => actor.classList.remove('has-bubble'), holdMs);
    };

    const nextWanderStep = () => {
      if (roamCaught || !document.body.contains(actor)) return;
      const roll = Math.random();
      const boundW = Math.max(120, window.innerWidth - 84);
      if (roll < 0.62) {
        const targetX = Math.round(16 + Math.random() * (boundW - 20));
        const durSec = Math.max(1.2, Math.min(3.8, Math.abs(targetX - roamX) / 68));
        actor.classList.remove('is-peeking'); actor.style.transform = '';
        actor.style.transition = `left ${durSec.toFixed(2)}s linear`;
        liveEl.setAttribute('data-dir', targetX >= roamX ? 'right' : 'left');
        liveEl.setAttribute('data-mood', 'walk');
        roamX = targetX; actor.style.left = `${roamX}px`;
        if (Math.random() < 0.35) say(IDLE_ROAM_LINES[Math.floor(Math.random() * IDLE_ROAM_LINES.length)], 1800);
        roamTimer = setTimeout(() => {
          if (roamCaught) return;
          liveEl.setAttribute('data-mood', 'normal');
          roamTimer = setTimeout(nextWanderStep, 1100 + Math.random() * 1400);
        }, durSec * 1000 + 80);
      } else if (roll < 0.82) {
        const goRightEdge = Math.random() < 0.5;
        actor.classList.add('is-peeking');
        roamX = goRightEdge ? window.innerWidth - 42 : -22;
        liveEl.setAttribute('data-dir', goRightEdge ? 'left' : 'right');
        liveEl.setAttribute('data-mood', 'normal');
        actor.style.left = `${roamX}px`;
        actor.style.transform = goRightEdge ? 'rotate(-16deg)' : 'rotate(16deg)';
        say('ちらっ…', 1700);
        roamTimer = setTimeout(() => { if (!roamCaught) { actor.style.transform = ''; nextWanderStep(); } }, 2500);
      } else {
        actor.style.transform = ''; liveEl.setAttribute('data-mood', 'normal');
        roamTimer = setTimeout(nextWanderStep, 1800 + Math.random() * 1200);
      }
    };
    roamTimer = setTimeout(nextWanderStep, 600);

    actor.addEventListener('click', e => {
      e.stopPropagation();
      if (roamCaught) return;
      roamCaught = true;
      clearRoamTimers();
      const rect = actor.getBoundingClientRect();
      actor.style.transition = 'none'; actor.style.transform = ''; actor.style.left = `${Math.round(rect.left)}px`;

      liveEl.setAttribute('data-mood', 'surprise');
      say('あっ！みつかった！', 900);

      setTimeout(() => {
        if (!document.body.contains(actor)) return;
        liveEl.setAttribute('data-mood', 'happy');
        const quotes = TAB_QUOTES[roamTab] || TAB_QUOTES.feed;
        say(quotes[Math.floor(Math.random() * quotes.length)], 3000);
      }, 380);

      setTimeout(() => {
        if (!document.body.contains(actor)) return;
        const exitRight = rect.left > window.innerWidth / 2;
        liveEl.setAttribute('data-dir', exitRight ? 'right' : 'left');
        actor.classList.add('is-running-home');
        actor.style.left = exitRight ? `${window.innerWidth + 90}px` : `-90px`;
        actor.style.opacity = '0';

        markReturnedToNest();
        const cnt = getTodayReturnedCount();
        if (typeof enToast === 'function') enToast(`エンちゃんが喜んで巣へ帰りました（お散歩 ${cnt}/3・なつき度UP）`);
        setTimeout(() => { removeRoamActor(); patchHomeSlide3(); }, 980);
      }, 2150);
    });
  }

  // =========================================================
  // 🪪 2. 名刺3枚目（#enProfTrack .en-prof-slide:nth-child(3)）ピンポイント差し替え
  // =========================================================
  function patchHomeSlide3() {
    // 旧v4のピルや残骸があれば掃除
    document.getElementById('enHomeNestPillBtn')?.remove();
    document.getElementById('enHomeCardPerch')?.remove();

    const slides = document.querySelectorAll('#enProfTrack .en-prof-slide');
    if (slides.length < 3) return;
    const slide3 = slides[2];

    const mode = getDisplayMode();
    const m = computeGrowthMetrics();
    const roamTab = getActiveRoamTab();
    const returnedCnt = getTodayReturnedCount();

    if (mode === 'simple') {
      // シンプル（OFF）モード：キャラ演出ゼロの実用活動ログカード
      slide3.innerHTML = `
        <div id="enSlide3SimpleCard">
          <div class="en-slide3-top">
            <span class="en-slide3-kicker">ACTIVITY LOG（シンプル表示）</span>
            <button type="button" class="en-slide3-open-pill" id="enSlide3ToSettingsBtn">表示設定</button>
          </div>
          <div class="en-slide3-simple-grid">
            <div class="en-slide3-simple-stat"><strong>${m.stamps}日</strong><span>応援スタンプ</span></div>
            <div class="en-slide3-simple-stat"><strong>${m.activeLabs}件</strong><span>進行中ラボ</span></div>
            <div class="en-slide3-simple-stat"><strong>${m.savedProds}品</strong><span>保存した商品</span></div>
          </div>
        </div>
      `;
      slide3.querySelector('#enSlide3ToSettingsBtn')?.addEventListener('click', e => {
        e.stopPropagation();
        if (typeof openSettingsHub === 'function') openSettingsHub();
      });
      return;
    }

    // にぎやか / ひかえめモード：のぞき窓（縦幅+0px）
    const isSleep = !roamTab && isNightSleepHour();
    const statusLine = roamTab
      ? `「${TAB_LABELS[roamTab]}」へお散歩中！（タップでさがす）`
      : isSleep
        ? `すやすや居眠り中 ・ お散歩 ${returnedCnt}/3`
        : `巣でくつろぎ中 ・ お散歩 ${returnedCnt}/3`;

    slide3.innerHTML = `
      <div class="en-slide3-peep" id="enSlide3PeepTrigger" title="タップでエンちゃんの巣（詳細ルーム）を開く">
        <div class="en-slide3-nest-mini">
          ${roamTab ? `
            <div class="en-slide3-out-tag">おでかけ中<br>${esc(TAB_LABELS[roamTab])}</div>
          ` : `
            <div class="en-slide3-char-box">${buildLiveEnchanHtml({ mood: isSleep ? 'sleep' : 'normal', dir: 'right', size: '56px' })}</div>
          `}
          ${buildTwigNestSvg('en-slide3-twig')}
        </div>

        <div class="en-slide3-info">
          <div class="en-slide3-top">
            <span class="en-slide3-kicker">MY EN-CHAN NEST</span>
            <span class="en-slide3-open-pill">巣を開く ➔</span>
          </div>
          <div class="en-slide3-title">マイ・エンちゃん <span style="font-size:11px;opacity:0.9;">ご縁Lv.${m.goenLv}</span></div>
          <div class="en-slide3-gauges">
            <div class="en-slide3-g-item">
              <span>ご縁経験値 ${m.goenPct}%</span>
              <div class="en-slide3-g-track"><i style="width:${Math.max(8, m.goenPct)}%"></i></div>
            </div>
            <div class="en-slide3-g-item">
              <span>なつき度 ${m.affPct}%</span>
              <div class="en-slide3-g-track"><i style="width:${Math.max(8, m.affPct)}%"></i></div>
            </div>
          </div>
          <div class="en-slide3-sub">${esc(statusLine)}</div>
        </div>
      </div>
    `;

    // 横スワイプ（名刺切替）とタップ（巣を開く）を綺麗に分離
    const trigger = slide3.querySelector('#enSlide3PeepTrigger');
    if (trigger) {
      let downX = 0, downY = 0;
      trigger.addEventListener('pointerdown', e => { downX = e.clientX; downY = e.clientY; });
      trigger.addEventListener('click', e => {
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 12) return;
        e.stopPropagation();
        if (typeof enViewState !== 'undefined') enViewState.slideFixed = true;
        openNestDetailModal();
      });
    }
  }

  // =========================================================
  // 🪺 3. タップで開く「エンちゃんの巣（詳細ルームモーダル）」
  // =========================================================
  let nestPokeCount = 0, nestPokeResetTimer = null;
  let nestMoodOverride = '', nestSpeechOverride = '', nestMoodTimer = null;

  function closeNestDetailModal() {
    document.getElementById('en-nest-modal')?.classList.remove('open');
  }

  function openItemWardrobeSheet() {
    openEnSheetHtml('マイ・エンちゃん 小物レイヤー', '動きや喜怒哀楽に合わせて自動で一緒に揺れます', `
      <div class="en-chip-row">
        ${Object.entries(ITEM_LAYERS).map(([k, v]) => `
          <button type="button" class="en-tag-chip ${lifeState.item === k ? 'active' : ''}" data-ecitem="${k}">${esc(v.label)}</button>
        `).join('')}
      </div>
      <div class="en-meta" style="margin-top:4px;">※業種や巣立ち実績に応じて限定アイテムを増やせるSVGレイヤー構造です。</div>
    `);
    document.querySelectorAll('[data-ecitem]').forEach(btn => {
      btn.onclick = () => {
        lifeState.item = btn.getAttribute('data-ecitem');
        saveLifeState();
        closeEnSheet();
        patchHomeSlide3();
        renderNestDetailModal();
        if (document.getElementById('enRoamActor')) { removeRoamActor(); syncRoamEnchanForCurrentTab(); }
        enToast(`小物を「${ITEM_LAYERS[lifeState.item].label}」にしました`);
      };
    });
  }

  function collectLabEggs() {
    const labs = (typeof enViewState !== 'undefined' && Array.isArray(enViewState.labs))
      ? enViewState.labs.filter(l => l.mode === 'my_active') : [];
    const colors = ['#f97316', '#10b981', '#3b82f6', '#a855f7'];
    return labs.map((l, idx) => {
      const graduated = !!(enViewState?.graduatedIds?.[l.id]);
      let pct = 35;
      if (typeof getRoomProData === 'function' && typeof getLaunchGateStatus === 'function') {
        const d = getRoomProData(l.id);
        pct = Math.max(20, getLaunchGateStatus(d).pct || (d.stage || 0) * 25);
      }
      return {
        labId: l.id,
        title: l.title,
        graduated,
        pct: graduated ? 100 : pct,
        color: colors[idx % colors.length]
      };
    });
  }

  function collectGuestFriends() {
    const guests = [];
    // 1) マッチ済みの相手・コラボ仲間
    if (typeof enViewState !== 'undefined' && Array.isArray(enViewState.quickAsks)) {
      enViewState.quickAsks.forEach(q => {
        guests.push({ name: q.name.split('（')[0], role: q.matched ? 'マッチ相棒' : '気になる相手', tint: '#dbeafe', item: 'sprout', tab: 'feed' });
      });
    }
    // 2) マルシェ「巣立ち予定」で通知ONにした応援先
    try {
      const mp = JSON.parse(localStorage.getItem('en_joy_marche_pro_v1') || 'null');
      const watchedIds = Object.entries(mp?.watchedHatchIds || {}).filter(([, v]) => v).map(([k]) => k);
      if (watchedIds.length) {
        guests.push({ name: '巣立ち応援チーム', role: `通知ON (${watchedIds.length}件)`, tint: '#fde68a', item: 'star', tab: 'shop' });
      }
    } catch (e) {}
    // 3) 既定の地域仲間
    if (guests.length < 3) {
      guests.push({ name: '山田農園のエンちゃん', role: '枚方・トマト仲間', tint: '#fee2e2', item: 'tomato', tab: 'feed' });
      guests.push({ name: 'アトリエ木漏れ日', role: 'デザイン相談仲間', tint: '#fef3c7', item: 'flower', tab: 'en' });
    }
    return guests.slice(0, 5);
  }

  function renderNestDetailModal() {
    let modal = document.getElementById('en-nest-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'en-nest-modal';
      modal.onclick = e => { if (e.target === modal) closeNestDetailModal(); };
      document.body.appendChild(modal);
    }

    const mode = getDisplayMode();
    const m = computeGrowthMetrics();
    const roamTab = getActiveRoamTab();
    const returnedCnt = getTodayReturnedCount();
    const isSleeping = !roamTab && !nestMoodOverride && isNightSleepHour();
    const curMood = nestMoodOverride || (isSleeping ? 'sleep' : 'normal');

    let speech = nestSpeechOverride;
    if (!speech) {
      if (roamTab) speech = `「${TAB_LABELS[roamTab]}」をお散歩中！見つけてタップしてね`;
      else if (isSleeping) speech = 'すやすや… いい夢みてるよ（タップで起こす）';
      else speech = 'ただいま！なでなでしてね（連打するとぷんすか！）';
    }

    const eggs = collectLabEggs();
    const guests = collectGuestFriends();

    modal.innerHTML = `
      <div class="en-nest-modal-shell">
        <div class="en-nest-mhead">
          <strong style="font-size:13.5px;font-weight:900;display:inline-flex;align-items:center;gap:5px;">
            ${ecSvg('heart','sm')} マイ・エンちゃんの巣
          </strong>
          <button type="button" class="en-act-btn" style="padding:5px 9px;" id="enNestModalClose">${ecSvg('x','sm')}</button>
        </div>

        <div class="en-nest-mbody">
          <!-- 1) 進化する巣ステージ -->
          <div class="en-nest-room-stage" data-tier="${m.nestTier}" id="enNestModalStage">
            <div class="en-nest-speech">${esc(speech)}</div>
            ${roamTab ? `
              <div class="en-nest-note">
                おでかけ置き手紙：<br>「${esc(TAB_LABELS[roamTab])}」をうろうろしてるよ〜！
              </div>
            ` : `
              <div class="en-nest-actor-slot">
                ${buildLiveEnchanHtml({ mood: curMood, dir: 'right', size: '96px' })}
              </div>
            `}
            ${buildTwigNestSvg('en-nest-twig-svg')}
            <span class="en-nest-tier-tag">${esc(m.tierLabel)}</span>
          </div>

          <!-- 2) アクションボタン -->
          <div class="en-nest-controls">
            ${roamTab ? `
              <button type="button" class="en-nest-mini-btn primary" id="enNmGoFind">${ecSvg('compass','sm')} さがしに行く</button>
            ` : `
              ${mode === 'lively' ? `<button type="button" class="en-nest-mini-btn primary" id="enNmSendWalk">${ecSvg('compass','sm')} お散歩へ出す</button>` : ''}
              <button type="button" class="en-nest-mini-btn" id="enNmSleep">${ecSvg('moon','sm')} ${curMood === 'sleep' ? '起こす' : 'ねんね'}</button>
            `}
            <button type="button" class="en-nest-mini-btn" id="enNmItem">${ecSvg('sparkle','sm')} 小物</button>
            <button type="button" class="en-nest-mini-btn" id="enNmGuide">${ecSvg('book','sm')} 3コマ案内</button>
          </div>

          <!-- 3) ご縁Lv ＆ なつき度 2大ゲージ -->
          <div class="en-nest-stats-grid">
            <div class="en-nest-stat-card">
              <div class="en-between">
                <strong style="font-size:12px;">ご縁 Lv.${m.goenLv}</strong>
                <span class="en-meta" style="font-size:10px;">${m.goenPct}%</span>
              </div>
              <div class="en-nest-bar-track"><i style="width:${Math.max(6, m.goenPct)}%"></i></div>
              <div class="en-meta" style="font-size:10px;">投票・ラボ・応援で巣が進化</div>
            </div>
            <div class="en-nest-stat-card">
              <div class="en-between">
                <strong style="font-size:12px;">なつき度 Rank.${m.affRank}</strong>
                <span class="en-meta" style="font-size:10px;">お散歩 ${returnedCnt}/3</span>
              </div>
              <div class="en-nest-bar-track green"><i style="width:${Math.max(8, m.affPct)}%"></i></div>
              <div class="en-meta" style="font-size:10px;">お散歩発見・なでなででUP</div>
            </div>
          </div>

          <!-- 4) マイラボのたまご棚（開発進捗連動・巣立ちで孵化！） -->
          <div class="en-nest-sec">
            <div class="en-between">
              <strong style="font-size:12.5px;">${ecSvg('lab','sm')} マイラボのたまご棚（${eggs.length}）</strong>
              <span class="en-meta" style="font-size:10px;">巣立ち公開で孵化します</span>
            </div>
            <div class="en-egg-shelf">
              ${eggs.map(eg => `
                <div class="en-egg-card" data-egglab="${eg.labId}" data-egggrad="${eg.graduated ? '1' : '0'}">
                  <div class="en-egg-icon-box">
                    ${eg.graduated
                      ? buildLiveEnchanHtml({ mood: 'happy', size: '42px', item: 'star', tint: '#fef3c7' })
                      : buildLabEggSvg(eg.pct, eg.color)}
                  </div>
                  <div class="en-egg-txt">
                    <div class="en-egg-name">${esc(eg.title)}</div>
                    <div class="en-egg-sub">${eg.graduated ? '孵化済！マルシェを見る' : `完成度 ${eg.pct}% ・ 開発室へ`}</div>
                  </div>
                </div>
              `).join('') || '<div class="en-meta">進行中ラボを作るとたまごが増えます</div>'}
            </div>
          </div>

          <!-- 5) 遊びに来ている仲間（応援・マッチ連動） -->
          <div class="en-nest-sec">
            <div class="en-between">
              <strong style="font-size:12.5px;">${ecSvg('users','sm')} 巣へ遊びに来ている仲間</strong>
              <span class="en-meta" style="font-size:10px;">タップで相手タブへ</span>
            </div>
            <div class="en-guest-row">
              ${guests.map(g => `
                <div class="en-guest-chip" data-guesttab="${g.tab}">
                  <div style="width:48px;height:48px;">${buildLiveEnchanHtml({ mood: 'normal', size: '48px', item: g.item, tint: g.tint })}</div>
                  <div class="en-guest-name">${esc(g.name)}</div>
                  <div class="en-guest-role">${esc(g.role)}</div>
                </div>
              `).join('')}
            </div>
          </div>

          <!-- 6) 3段階表示モード切替（誰でも自分好みに即変更） -->
          <div class="en-nest-sec">
            <div class="en-between">
              <strong style="font-size:12px;">エンちゃん表示モード（いつでも変更OK）</strong>
            </div>
            <div class="en-mode-seg">
              ${['lively', 'nest_only', 'simple'].map(k => `
                <button type="button" class="en-mode-seg-btn ${mode === k ? 'active' : ''}" data-setecmode="${k}">
                  <span>${MODE_LABELS[k].name}</span>
                  <small>${MODE_LABELS[k].sub}</small>
                </button>
              `).join('')}
            </div>
            <div class="en-meta" style="font-size:10.5px;">${esc(MODE_LABELS[mode].desc)}</div>
          </div>
        </div>
      </div>
    `;

    // イベントバインド
    modal.querySelector('#enNestModalClose').onclick = closeNestDetailModal;

    modal.querySelector('#enNestModalStage')?.addEventListener('click', () => {
      if (roamTab) {
        closeNestDetailModal();
        if (typeof enGoTab === 'function') enGoTab(roamTab);
        return;
      }
      if (nestPokeResetTimer) clearTimeout(nestPokeResetTimer);
      if (nestMoodTimer) clearTimeout(nestMoodTimer);
      nestPokeCount++;
      nestPokeResetTimer = setTimeout(() => { nestPokeCount = 0; }, 4200);

      if (nestMoodOverride === 'angry') {
        nestPokeCount = 0; nestMoodOverride = 'happy'; nestSpeechOverride = 'えへへ… もう許しちゃう♪';
        addAffection(3);
        nestMoodTimer = setTimeout(() => { nestMoodOverride = ''; nestSpeechOverride = ''; renderNestDetailModal(); }, 2600);
      } else if (nestPokeCount >= 4) {
        nestMoodOverride = 'angry'; nestSpeechOverride = 'ぷんすか！ツンツンしすぎだよ〜！';
        nestMoodTimer = setTimeout(() => { nestMoodOverride = ''; nestSpeechOverride = ''; renderNestDetailModal(); }, 3400);
      } else if (curMood === 'sleep') {
        nestMoodOverride = 'surprise'; nestSpeechOverride = 'ふぁあ… おはよ〜！もう起きるね';
        nestMoodTimer = setTimeout(() => {
          nestMoodOverride = 'happy'; nestSpeechOverride = 'なでてくれてありがとう♪'; addAffection(3);
          renderNestDetailModal();
          nestMoodTimer = setTimeout(() => { nestMoodOverride = ''; nestSpeechOverride = ''; renderNestDetailModal(); }, 2200);
        }, 650);
      } else {
        nestMoodOverride = 'happy';
        const lines = ['わーい♪ なでなで気持ちいいな〜', 'ぽよん♪ 今日もいいご縁あるよ！', 'えへへ、うれしいな〜♪'];
        nestSpeechOverride = lines[Math.floor(Math.random() * lines.length)];
        addAffection(3);
        nestMoodTimer = setTimeout(() => { nestMoodOverride = ''; nestSpeechOverride = ''; renderNestDetailModal(); }, 2300);
      }
      patchHomeSlide3();
      renderNestDetailModal();
    });

    modal.querySelector('#enNmGoFind')?.addEventListener('click', () => {
      closeNestDetailModal();
      if (roamTab && typeof enGoTab === 'function') enGoTab(roamTab);
    });
    modal.querySelector('#enNmSendWalk')?.addEventListener('click', () => {
      const tabs = ['feed', 'en', 'tips', 'shop'];
      const picked = tabs[Math.floor(Math.random() * tabs.length)];
      lifeState.manualOutTab = picked; nestMoodOverride = ''; nestSpeechOverride = '';
      saveLifeState(); patchHomeSlide3(); renderNestDetailModal();
      enToast(`エンちゃんが「${TAB_LABELS[picked]}」へお散歩に出かけました！`);
    });
    modal.querySelector('#enNmSleep')?.addEventListener('click', () => {
      if (nestMoodTimer) clearTimeout(nestMoodTimer);
      if (curMood === 'sleep') { nestMoodOverride = 'normal'; nestSpeechOverride = 'ふわぁ、よく寝た〜！'; }
      else { nestMoodOverride = 'sleep'; nestSpeechOverride = 'おやすみ… すやすや…'; }
      renderNestDetailModal();
    });
    modal.querySelector('#enNmItem')?.addEventListener('click', openItemWardrobeSheet);
    modal.querySelector('#enNmGuide')?.addEventListener('click', () => { closeNestDetailModal(); openEnchanGuide(0); });

    modal.querySelectorAll('[data-egglab]').forEach(el => {
      el.onclick = () => {
        const lid = el.getAttribute('data-egglab');
        const isGrad = el.getAttribute('data-egggrad') === '1';
        closeNestDetailModal();
        if (isGrad && typeof enGoTab === 'function') enGoTab('shop');
        else if (typeof openEnRoomModal === 'function') openEnRoomModal(lid, 'progress', false);
      };
    });
    modal.querySelectorAll('[data-guesttab]').forEach(el => {
      el.onclick = () => {
        closeNestDetailModal();
        if (typeof enGoTab === 'function') enGoTab(el.getAttribute('data-guesttab'));
      };
    });
    modal.querySelectorAll('[data-setecmode]').forEach(b => {
      b.onclick = () => setDisplayMode(b.getAttribute('data-setecmode'));
    });
  }

  function openNestDetailModal() {
    renderNestDetailModal();
    document.getElementById('en-nest-modal')?.classList.add('open');
  }
  window.openEnchanNestModal = openNestDetailModal;

  // =========================================================
  // ⚙️ 4. 設定ハブ(openSettingsHub)へ「3段階表示モード」を自動追加
  // =========================================================
  function injectModeRowIntoSettings() {
    const content = document.getElementById('en-sheet-content');
    if (!content || content.querySelector('#enSettingsModeRow')) return;
    const groups = content.querySelectorAll('.en-settings-group');
    const detailGroup = groups[1] || groups[0];
    if (!detailGroup) return;

    const mode = getDisplayMode();
    const row = document.createElement('button');
    row.id = 'enSettingsModeRow';
    row.type = 'button';
    row.className = 'en-settings-row';
    row.innerHTML = `
      <div>エンちゃん表示モード<small>現在：${MODE_LABELS[mode].name}（${MODE_LABELS[mode].sub}）</small></div>
      <span class="en-pill">${MODE_LABELS[mode].name} ↻</span>
    `;
    row.onclick = () => {
      const order = ['lively', 'nest_only', 'simple'];
      const next = order[(order.indexOf(getDisplayMode()) + 1) % order.length];
      setDisplayMode(next);
      if (typeof openSettingsHub === 'function') openSettingsHub();
    };
    detailGroup.prepend(row);
  }

  // =========================================================
  // 📖 5. 初回3コマ案内ガイド ＆ ヘッダー案内ボタン ＆ 空状態
  // =========================================================
  const GUIDE_SLIDES = [
    {
      step: 'STEP 1 / 3', mood: 'walk',
      title: 'まずは「縁」で仲間と出会おう',
      desc: '全国の地図やスマート検索から相棒を探せるよ。エンちゃんも1日3回どこかをお散歩してるから見つけてね！',
      points: ['気になる相手に「いいね」「保存」「縁を繋ぐ」で合図', 'お互いの合意でマッチ成立・2人専用ルームが開設', '「AIディア」の3点掛け算から企画のタネを発見']
    },
    {
      step: 'STEP 2 / 3', mood: 'normal',
      title: '非公開「EN•ラボ」で安心して試作',
      desc: 'マッチした仲間だけの安全な開発ルームで、原価・試作・食品表示まで一緒に形にしていけるよ。',
      points: ['トーク・原価・ゆる約束メモは参加者だけの秘密保護', '系統図・魚の骨・ポジショニング図・ホワイトボード完備', 'タスクに期日を入れると自動で月間カレンダーと同期']
    },
    {
      step: 'STEP 3 / 3', mood: 'happy',
      title: '完成したら「EN•マルシェ」へ巣立ち！',
      desc: '名刺の3枚目がエンちゃんの「巣」だよ。毎日の2択投票や今朝の旬チェックもホームから1タップで楽しめるよ！',
      points: ['写真最大6枚・原材料・開発ヒストリーを選んで安全に公開', '試作完了まぎわの企画は「巣立ち予定」で先行応援も受付', '全国のマルシェ日程や愛用品50:50シェアもここから']
    }
  ];

  let guideIdx = 0;
  function closeEnchanGuide(markSeen) {
    if (markSeen) { try { localStorage.setItem(GUIDE_SEEN_KEY, '1'); } catch (e) {} }
    document.getElementById('en-enchan-guide-modal')?.classList.remove('open');
  }

  function openEnchanGuide(startIndex = 0) {
    guideIdx = Math.max(0, Math.min(GUIDE_SLIDES.length - 1, startIndex));
    let modal = document.getElementById('en-enchan-guide-modal');
    if (!modal) {
      modal = document.createElement('div'); modal.id = 'en-enchan-guide-modal';
      modal.onclick = e => { if (e.target === modal) closeEnchanGuide(true); };
      document.body.appendChild(modal);
    }
    const renderSlide = () => {
      const s = GUIDE_SLIDES[guideIdx];
      const isLast = guideIdx === GUIDE_SLIDES.length - 1;
      modal.innerHTML = `
        <div class="en-guide-card">
          <div class="en-guide-top"><span class="en-guide-step-pill">${s.step}</span><button type="button" class="en-guide-skip" id="enGuideSkipBtn">スキップ</button></div>
          <div class="en-guide-stage" id="enGuideSwipeArea">
            <div class="en-guide-visual">${buildLiveEnchanHtml({ mood: s.mood, dir: 'right', size: '112px' })}</div>
            <h3 class="en-guide-title">${esc(s.title)}</h3>
            <p class="en-guide-desc">${esc(s.desc)}</p>
            <div class="en-guide-points">${s.points.map(pt => `<div class="en-guide-point-row">${ecSvg('check','sm')}<span>${esc(pt)}</span></div>`).join('')}</div>
          </div>
          <div class="en-guide-mode-hint">※お散歩やキャラ表示は設定からいつでも「ひかえめ」「シンプル（OFF）」にできます</div>
          <div class="en-guide-dots">${GUIDE_SLIDES.map((_, i) => `<button type="button" class="en-guide-dot ${i === guideIdx ? 'active' : ''}" data-gdot="${i}"></button>`).join('')}</div>
          <div class="en-guide-foot">
            ${guideIdx > 0 ? `<button type="button" class="en-guide-btn" id="enGuidePrevBtn">${ecSvg('chevL','sm')} 前へ</button>` : ''}
            <button type="button" class="en-guide-btn primary" id="enGuideNextBtn">${isLast ? `${ecSvg('check','sm')} EN•joyをはじめる` : `つぎへ ${ecSvg('chevR','sm')}`}</button>
          </div>
        </div>
      `;
      modal.querySelector('#enGuideSkipBtn').onclick = () => closeEnchanGuide(true);
      modal.querySelector('#enGuidePrevBtn')?.addEventListener('click', () => { guideIdx = Math.max(0, guideIdx - 1); renderSlide(); });
      modal.querySelector('#enGuideNextBtn').onclick = () => { if (isLast) closeEnchanGuide(true); else { guideIdx++; renderSlide(); } };
      modal.querySelectorAll('[data-gdot]').forEach(b => { b.onclick = () => { guideIdx = Number(b.getAttribute('data-gdot')); renderSlide(); }; });
      const sw = modal.querySelector('#enGuideSwipeArea');
      if (sw) {
        let sx = 0;
        sw.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
        sw.addEventListener('touchend', e => {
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

  function updateHeaderGuideButton() {
    const target =
      document.querySelector('#en-hdr .en-hdr-right') ||
      document.querySelector('.en-hdr-right') ||
      document.querySelector('#topHeader .header-controls');
    if (!target) return;

    let btn = document.getElementById('enHdrEnchanBtn');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'enHdrEnchanBtn'; btn.type = 'button'; btn.className = 'en-hdr-enchan-btn';
      btn.onclick = () => openEnchanGuide(0);
      target.prepend(btn);
    }
    const isSimple = getDisplayMode() === 'simple';
    btn.title = 'EN•joy 使い方ガイド';
    btn.innerHTML = isSimple
      ? `<span style="padding:3px 4px;display:inline-flex;align-items:center;gap:3px;">${ecSvg('book','sm')} 案内</span>`
      : `<span class="en-hdr-enchan-ava">${buildLiveEnchanHtml({ mood: 'normal', size: '24px', item: 'none' })}</span><span>案内</span>`;
  }

  function decorateEmptyStates() {
    if (getDisplayMode() === 'simple') return;
    document.querySelectorAll('.en-area-empty:not([data-enchan-empty="1"])').forEach(box => {
      box.setAttribute('data-enchan-empty', '1');
      const wrap = document.createElement('div');
      wrap.className = 'en-empty-enchan';
      const t = box.textContent || '';
      const msg = t.includes('カート') ? '気になる商品を入れてみてね…'
        : (t.includes('マルシェ') || t.includes('日程')) ? '地域を全国に広げると見つかるかも…'
        : '条件を少し変えると見つかるかも…';
      wrap.innerHTML = `<div class="en-empty-enchan-actor">${buildLiveEnchanHtml({ mood: 'sad', size: '60px' })}</div><span class="en-empty-enchan-say">${esc(msg)}</span>`;
      box.prepend(wrap);
      const act = wrap.querySelector('.en-live-enchan');
      const say = wrap.querySelector('.en-empty-enchan-say');
      wrap.querySelector('.en-empty-enchan-actor')?.addEventListener('click', () => {
        if (act) act.setAttribute('data-mood', 'happy');
        if (say) say.textContent = 'わっ、ありがとう！また一緒に探そう♪';
      });
    });
  }

  // =========================================================
  // 🔌 6. フック装着
  // =========================================================
  let installed = false;
  function installEnchanV5Once() {
    if (installed) return;
    installed = true;

    if (typeof window.renderEnHome === 'function') {
      const origHome = window.renderEnHome;
      window.renderEnHome = function () {
        const res = origHome.apply(this, arguments);
        patchHomeSlide3();
        updateHeaderGuideButton();
        return res;
      };
    }

    if (typeof window.openSettingsHub === 'function') {
      const origSet = window.openSettingsHub;
      window.openSettingsHub = function () {
        const res = origSet.apply(this, arguments);
        injectModeRowIntoSettings();
        return res;
      };
    }

    if (typeof window.switchView === 'function') {
      const origSw = window.switchView;
      window.switchView = function () {
        const res = origSw.apply(this, arguments);
        setTimeout(() => {
          syncRoamEnchanForCurrentTab();
          if (getCurrentMainTab() === 'home') patchHomeSlide3();
        }, 120);
        return res;
      };
    }

    document.addEventListener('click', e => {
      if (e.target.closest('#bottomNav button[data-tab]')) {
        setTimeout(() => {
          syncRoamEnchanForCurrentTab();
          if (getCurrentMainTab() === 'home') patchHomeSlide3();
        }, 150);
      }
    });

    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') { closeEnchanGuide(true); closeNestDetailModal(); }
    });

    let obsTimer = null;
    const obs = new MutationObserver(() => {
      if (obsTimer) return;
      obsTimer = setTimeout(() => {
        obsTimer = null;
        decorateEmptyStates();
        updateHeaderGuideButton();
        // 3枚目が未パッチ状態に戻っていたら即座に再差し込み
        const slides = document.querySelectorAll('#enProfTrack .en-prof-slide');
        if (slides.length >= 3 && !slides[2].querySelector('#enSlide3PeepTrigger, #enSlide3SimpleCard')) {
          patchHomeSlide3();
        }
      }, 100);
    });
    obs.observe(document.body, { childList: true, subtree: true });

    updateHeaderGuideButton();
    patchHomeSlide3();
    decorateEmptyStates();
    setTimeout(syncRoamEnchanForCurrentTab, 450);

    setTimeout(() => {
      try { if (localStorage.getItem(GUIDE_SEEN_KEY)) return; } catch (e) {}
      if (document.getElementById('view-register')?.classList.contains('active')) return;
      openEnchanGuide(0);
    }, 700);
  }

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(installEnchanV5Once, 500);
  });
})();