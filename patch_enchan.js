/* =========================================================
   EN•joy 生きたマスコット「エンちゃん」エンジン（patch_enchan.js v3）
   ・背景完全透過・パーツ別レイヤー構造SVG（羽根なし・帽子なし・小文字n・黒くちばし）
   ・喜怒哀楽＋居眠り＋まばたき＋ぽてぽて歩き（60fps）
   ・1日3回（朝・昼・夜）タブ内を自由にお散歩 ➔ タップで大喜びして自分の巣へ帰還
   ・ホーム名刺3枚目＝エンちゃんの「自分の巣（My Nest）」（寝る・なでる・着せ替え・おでかけ連動）
   ========================================================= */

(function () {
  const GUIDE_SEEN_KEY = 'en_joy_enchan_guide_seen_v1';
  const ENCHAN_STATE_KEY = 'en_joy_enchan_life_v3';

  const TAB_LABELS = {
    feed: '縁を繋げる',
    en:   'EN•ラボ',
    tips: '役立ち',
    shop: 'EN•マルシェ'
  };

  const TAB_QUOTES = {
    feed: [
      'あ、みつかっちゃった！すてきなご縁ないかな〜ってお散歩してたよ♪',
      'みんなのつぶやき、あったかくて好きだな〜。そろそろ巣に帰ろうっと！',
      'おっ、いい出会い見つけた？応援してるね〜！'
    ],
    en: [
      'わっ！ラボの会議をのぞき見してたのバレちゃった♪',
      'ワクワクする企みの匂いがしたんだよ〜！巣で待ってるね！',
      'いいアイデア出そう？エンちゃんも応援してるよ〜！'
    ],
    tips: [
      '旬のおいしいもの調べてたら夢中になっちゃった♪',
      'おなかすいてきちゃったな〜。巣に帰ってひと休みするね！',
      '今日のレシピ、おいしそうだね〜♪'
    ],
    shop: [
      'マルシェの甘〜い匂いに釣られてきちゃった♪',
      '巣立ちした商品、キラキラしてたよ！おうちに帰ろうっと♪',
      'あっ、みつけたね！おみやげ気分で巣に帰るよ〜！'
    ]
  };

  const IDLE_ROAM_LINES = [
    'とことこ…',
    'いいことあるかな？',
    'きょろきょろ…',
    'ぽかぽかだね〜',
    'だれかいるかな？'
  ];

  // 将来どんどん増やせるアイテムレイヤー辞書（デフォルト'none'＝帽子なし厳守）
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
    people:  `<circle cx="9" cy="8" r="3.5"/><path d="M3 19a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5a4.5 4.5 0 0 1 5 4.5"/>`,
    lab:     `<path d="M9 3h6M10 3v6.5L5.2 18.2A2 2 0 0 0 7 21h10a2 2 0 0 0 1.8-2.8L14 9.5V3"/><path d="M8.5 14h7"/>`,
    bag:     `<path d="M6 7h12l1 13H5L6 7Z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/>`,
    check:   `<path d="M20 6 9 17l-5-5"/>`,
    book:    `<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>`,
    sparkle: `<path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8L5.5 9.5l4.7-1.7L12 3z"/>`,
    chevL:   `<path d="m15 18-6-6 6-6"/>`,
    chevR:   `<path d="m9 18 6-6-6-6"/>`,
    compass: `<circle cx="12" cy="12" r="9"/><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8"/>`,
    heart:   `<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.3l7.8-7.8 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>`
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
    if (h < 11) return 'morning';
    if (h < 17) return 'noon';
    return 'night';
  }
  function isNightSleepHour() {
    const h = new Date().getHours();
    return h >= 21 || h < 6;
  }

  // =========================================================
  // 💾 状態管理（1日3回お散歩スケジュール・親密度・装着アイテム）
  // =========================================================
  function createFreshDayState(prev) {
    const tabs = ['feed', 'en', 'tips', 'shop'];
    const shuffled = [...tabs].sort(() => Math.random() - 0.5);
    return {
      date: todayKey(),
      // 朝・昼・夜の3枠それぞれのおでかけ先と帰還フラグ
      slots: {
        morning: { tab: shuffled[0], returned: false },
        noon:    { tab: shuffled[1], returned: false },
        night:   { tab: shuffled[2], returned: false }
      },
      // 手動で「お散歩へ出す」を押した時の臨時おでかけ先
      manualOutTab: '',
      item: prev?.item || 'none',
      friendship: prev?.friendship || 1,
      totalFound: prev?.totalFound || 0
    };
  }

  let lifeState = (function loadLifeState() {
    try {
      const s = JSON.parse(localStorage.getItem(ENCHAN_STATE_KEY) || 'null');
      if (s && s.date === todayKey() && s.slots) return s;
      if (s) return createFreshDayState(s);
    } catch (e) {}
    return createFreshDayState(null);
  })();

  function saveLifeState() {
    try { localStorage.setItem(ENCHAN_STATE_KEY, JSON.stringify(lifeState)); } catch (e) {}
  }

  function getTodayReturnedCount() {
    return ['morning', 'noon', 'night'].filter(k => lifeState.slots[k]?.returned).length;
  }

  // いまエンちゃんがいるおでかけタブ（巣にいる時は ''）
  function getActiveRoamTab() {
    if (lifeState.date !== todayKey()) {
      lifeState = createFreshDayState(lifeState);
      saveLifeState();
    }
    if (lifeState.manualOutTab) return lifeState.manualOutTab;
    const sk = currentSlotKey();
    const slot = lifeState.slots[sk];
    if (slot && !slot.returned) return slot.tab;
    return '';
  }

  function markReturnedToNest() {
    if (lifeState.manualOutTab) {
      lifeState.manualOutTab = '';
    } else {
      const sk = currentSlotKey();
      if (lifeState.slots[sk]) lifeState.slots[sk].returned = true;
    }
    lifeState.friendship = (lifeState.friendship || 0) + 1;
    lifeState.totalFound = (lifeState.totalFound || 0) + 1;
    saveLifeState();
  }

  // =========================================================
  // 🎨 レイヤー構造・背景完全透過「生きた漫画風エンちゃん」SVGビルダー
  //    決定デザイン厳守：純白ぽてっとおもち・羽根なし・帽子なし・小さめ目・黒くちばし・小文字n
  // =========================================================
  function buildLiveEnchanHtml({ mood = 'normal', dir = 'right', item = null, size = '100%', extraClass = '' } = {}) {
    const activeItem = item !== null ? item : (lifeState.item || 'none');
    const itemSvg = ITEM_LAYERS[activeItem]?.svg || '';

    return `
      <div class="en-live-enchan ${extraClass}" data-mood="${mood}" data-dir="${dir}" style="width:${size};height:${size};">
        <svg class="en-char-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <!-- 接地影（背景がどんな色でも自然に浮かず馴染む） -->
          <ellipse cx="60" cy="108" rx="31" ry="5.5" fill="rgba(45, 32, 22, 0.14)"/>

          <!-- 動く本体リグ（おもち伸縮・歩き・ジャンプ・寝息すべて連動） -->
          <g class="en-char-body-rig">
            <!-- 左足・右足（歩くとき交互にパタパタ） -->
            <g class="en-char-foot-l">
              <path d="M38 100 C37 104 40 107 43 105 C45 108 49 107 49 103 C51 105 53 103 51 99 Z"
                    fill="#5c5652" stroke="#3c3531" stroke-width="2" stroke-linejoin="round"/>
            </g>
            <g class="en-char-foot-r">
              <path d="M69 99 C67 103 69 105 71 103 C71 107 75 108 77 105 C80 107 83 104 82 100 Z"
                    fill="#5c5652" stroke="#3c3531" stroke-width="2" stroke-linejoin="round"/>
            </g>

            <!-- ぽてっとした柔らかいおもちボディ（羽根なし・手描き風ライン） -->
            <path d="M60 20
                     C79 20 91 34 94 52
                     C99 63 102 74 99 86
                     C96 97 82 103 60 103
                     C38 103 24 97 21 86
                     C18 74 21 63 26 52
                     C29 34 41 20 60 20 Z"
                  fill="#ffffff"/>
            <!-- 下部と右端のあたたかいクリーム色シェーディング -->
            <path d="M93 52 C98 63 101 74 98 86 C95 96 81 102 60 102 C43 102 31 98 25 91
                     C34 96 47 97 62 96 C82 95 92 84 91 64 Z"
                  fill="#f4ead9" opacity="0.9"/>
            <!-- 手描き風の焦げ茶アウトライン -->
            <path d="M60 20
                     C79 20 91 34 94 52
                     C99 63 102 74 99 86
                     C96 97 82 103 60 103
                     C38 103 24 97 21 86
                     C18 74 21 63 26 52
                     C29 34 41 20 60 20 Z"
                  fill="none" stroke="#4b3629" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>

            <!-- お腹の小文字「n」毛並み模様 -->
            <path class="en-char-n-mark"
                  d="M52.5 89 L52.5 76.5 C52.5 71 65.5 71 65.5 77.5 L65.5 89"
                  fill="none" stroke="#c7a783" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>

            <!-- ===== 表情レイヤー（喜怒哀楽・居眠り・驚き） ===== -->
            <!-- 1) 通常・歩き -->
            <g class="en-face-set en-face-normal">
              <ellipse cx="38.5" cy="56.5" rx="5" ry="2.3" fill="#f3a6a6" opacity="0.78"/>
              <ellipse cx="81.5" cy="56.5" rx="5" ry="2.3" fill="#f3a6a6" opacity="0.78"/>
              <g class="en-char-eyes-norm">
                <circle cx="46.5" cy="50.5" r="3.4" fill="#3a291f"/>
                <circle cx="45.4" cy="49.3" r="1.1" fill="#ffffff"/>
                <circle cx="73.5" cy="50.5" r="3.4" fill="#3a291f"/>
                <circle cx="72.4" cy="49.3" r="1.1" fill="#ffffff"/>
              </g>
              <path d="M54.5 52 Q60 47.5 65.5 52 Q60 59.5 54.5 52 Z" fill="#474442" stroke="#332e2b" stroke-width="1.3" stroke-linejoin="round"/>
              <path d="M57 52 Q60 54.5 63 52" fill="none" stroke="#6b6662" stroke-width="1.1" stroke-linecap="round"/>
            </g>

            <!-- 2) 喜（にっこりアーチ目＋濃いめチーク＋お口ぱか） -->
            <g class="en-face-set en-face-happy">
              <ellipse cx="37.5" cy="56.5" rx="6" ry="2.9" fill="#f48b94" opacity="0.88"/>
              <ellipse cx="82.5" cy="56.5" rx="6" ry="2.9" fill="#f48b94" opacity="0.88"/>
              <path d="M41.5 51.5 Q46.5 45.5 51.5 51.5" fill="none" stroke="#3a291f" stroke-width="2.8" stroke-linecap="round"/>
              <path d="M68.5 51.5 Q73.5 45.5 78.5 51.5" fill="none" stroke="#3a291f" stroke-width="2.8" stroke-linecap="round"/>
              <path d="M54.5 52 Q60 47.5 65.5 52 Q60 61.5 54.5 52 Z" fill="#474442" stroke="#332e2b" stroke-width="1.3" stroke-linejoin="round"/>
              <path d="M57 54.5 Q60 58 63 54.5" fill="#f28482"/>
            </g>

            <!-- 3) 怒（かわいいぷんすか眉＋きゅっと黒くちばし） -->
            <g class="en-face-set en-face-angry">
              <ellipse cx="38" cy="57" rx="5.5" ry="2.6" fill="#f87171" opacity="0.8"/>
              <ellipse cx="82" cy="57" rx="5.5" ry="2.6" fill="#f87171" opacity="0.8"/>
              <circle cx="46.5" cy="51.5" r="3.2" fill="#3a291f"/>
              <circle cx="73.5" cy="51.5" r="3.2" fill="#3a291f"/>
              <path d="M42.5 45.5 L50.5 48.5 M77.5 45.5 L69.5 48.5" stroke="#3a291f" stroke-width="2.5" stroke-linecap="round"/>
              <path d="M55.5 53 Q60 49.5 64.5 53 Q60 57.5 55.5 53 Z" fill="#474442" stroke="#332e2b" stroke-width="1.3"/>
            </g>

            <!-- 4) 哀（しょんぼり目＋うすチーク） -->
            <g class="en-face-set en-face-sad">
              <ellipse cx="39" cy="58" rx="4.5" ry="2" fill="#f3a6a6" opacity="0.5"/>
              <ellipse cx="81" cy="58" rx="4.5" ry="2" fill="#f3a6a6" opacity="0.5"/>
              <circle cx="46.5" cy="53" r="3.1" fill="#3a291f"/>
              <circle cx="45.8" cy="52" r="1.2" fill="#ffffff"/>
              <circle cx="73.5" cy="53" r="3.1" fill="#3a291f"/>
              <circle cx="72.8" cy="52" r="1.2" fill="#ffffff"/>
              <path d="M42 48.5 L49.5 46.5 M78 48.5 L70.5 46.5" stroke="#3a291f" stroke-width="2.1" stroke-linecap="round"/>
              <path d="M55.5 55 Q60 52 64.5 55 Q60 58.5 55.5 55 Z" fill="#474442"/>
            </g>

            <!-- 5) 居眠り（すやすや閉じ目） -->
            <g class="en-face-set en-face-sleep">
              <ellipse cx="38.5" cy="57" rx="5.2" ry="2.4" fill="#f3a6a6" opacity="0.72"/>
              <ellipse cx="81.5" cy="57" rx="5.2" ry="2.4" fill="#f3a6a6" opacity="0.72"/>
              <path d="M42 51.5 Q46.5 55.5 51 51.5" fill="none" stroke="#3a291f" stroke-width="2.5" stroke-linecap="round"/>
              <path d="M69 51.5 Q73.5 55.5 78 51.5" fill="none" stroke="#3a291f" stroke-width="2.5" stroke-linecap="round"/>
              <path d="M55.5 53.5 Q60 50.5 64.5 53.5 Q60 58 55.5 53.5 Z" fill="#474442"/>
            </g>

            <!-- 6) びっくり（見つけた瞬間） -->
            <g class="en-face-set en-face-surprise">
              <ellipse cx="38.5" cy="56.5" rx="5" ry="2.3" fill="#f3a6a6" opacity="0.82"/>
              <ellipse cx="81.5" cy="56.5" rx="5" ry="2.3" fill="#f3a6a6" opacity="0.82"/>
              <circle cx="46.5" cy="49.5" r="4" fill="#3a291f"/>
              <circle cx="45.2" cy="48.2" r="1.4" fill="#ffffff"/>
              <circle cx="73.5" cy="49.5" r="4" fill="#3a291f"/>
              <circle cx="72.2" cy="48.2" r="1.4" fill="#ffffff"/>
              <circle cx="60" cy="54" r="3.4" fill="#474442"/>
            </g>

            <!-- ===== アイテム装着レイヤー（体と一緒にぽよぽよ追従！） ===== -->
            <g class="en-char-item-layer">${itemSvg}</g>
          </g>

          <!-- ===== 漫画風・感情漫符レイヤー ===== -->
          <g class="en-fx-layer">
            <!-- 喜：キラキラ＆音符 -->
            <g class="en-fx-group en-fx-happy">
              <path d="M21 25 L23 20 L25 25 L30 27 L25 29 L23 34 L21 29 L16 27 Z" fill="#f59e0b"/>
              <path d="M97 22 L98.5 18.5 L100 22 L103.5 23.5 L100 25 L98.5 28.5 L97 25 L93.5 23.5 Z" fill="#f97316"/>
              <path d="M101 40 V29 L109 27 V36" fill="none" stroke="#ec4899" stroke-width="2.2" stroke-linecap="round"/>
              <circle cx="99" cy="40.5" r="2.6" fill="#ec4899"/>
              <circle cx="107" cy="36.5" r="2.6" fill="#ec4899"/>
            </g>

            <!-- 怒：ぷんぷんマーク -->
            <g class="en-fx-group en-fx-angry">
              <path d="M89 19 Q92 24 87 26 M98 19 Q95 24 100 26 M88 30 Q92 27 91 33 M99 30 Q95 27 96 33"
                    fill="none" stroke="#ef4444" stroke-width="2.4" stroke-linecap="round"/>
            </g>

            <!-- 哀：しずく -->
            <g class="en-fx-group en-fx-sad">
              <path d="M92 33 C92 33 96 39 96 42 A4 4 0 0 1 88 42 C88 39 92 33 92 33 Z" fill="#60a5fa"/>
            </g>

            <!-- 眠：ふわふわ zZz -->
            <g class="en-fx-group en-fx-sleep">
              <text class="en-fx-sleep-1" x="85" y="34" font-size="13" font-weight="900" fill="#64748b">z</text>
              <text class="en-fx-sleep-2" x="95" y="24" font-size="16" font-weight="900" fill="#94a3b8">Z</text>
            </g>

            <!-- 驚：！マーク -->
            <g class="en-fx-group en-fx-surprise">
              <path d="M60 4 L60 13" stroke="#f97316" stroke-width="3.6" stroke-linecap="round"/>
              <circle cx="60" cy="17.5" r="2" fill="#f97316"/>
            </g>
          </g>
        </svg>
      </div>
    `;
  }

  // =========================================================
  // 🚶 1. サイト内を自由にお散歩 ➔ タップで喜んで巣へ帰るエンジン
  // =========================================================
  let roamTimer = null;
  let bubbleTimer = null;
  let roamCaught = false;
  let roamX = 40;

  function getCurrentMainTab() {
    if (typeof enViewState !== 'undefined' && enViewState.activeMainTab) return enViewState.activeMainTab;
    const activeSec = document.querySelector('main .view-section.active');
    if (!activeSec) return 'home';
    return activeSec.id.replace('view-', '');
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
    // 登録画面中やモーダル表示中は邪魔しない
    const regActive = document.getElementById('view-register')?.classList.contains('active');
    if (regActive) { removeRoamActor(); return; }

    const roamTab = getActiveRoamTab();
    const curTab = getCurrentMainTab();

    // いま開いているタブにエンちゃんが遊びに来ている時だけ出現！
    if (!roamTab || curTab !== roamTab) {
      removeRoamActor();
      return;
    }

    // すでに出現中ならそのまま散歩継続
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
      if (holdMs > 0) {
        bubbleTimer = setTimeout(() => actor.classList.remove('has-bubble'), holdMs);
      }
    };

    // 自由なお散歩AI（歩く・止まってキョロキョロ・端からひょっこり覗く）
    const nextWanderStep = () => {
      if (roamCaught || !document.body.contains(actor)) return;

      const roll = Math.random();
      const boundW = Math.max(120, window.innerWidth - 84);

      if (roll < 0.62) {
        // トコトコ歩く
        const targetX = Math.round(16 + Math.random() * (boundW - 20));
        const dist = Math.abs(targetX - roamX);
        const durSec = Math.max(1.2, Math.min(3.8, dist / 68));
        actor.classList.remove('is-peeking');
        actor.style.transform = '';
        actor.style.transition = `left ${durSec.toFixed(2)}s linear`;
        liveEl.setAttribute('data-dir', targetX >= roamX ? 'right' : 'left');
        liveEl.setAttribute('data-mood', 'walk');
        roamX = targetX;
        actor.style.left = `${roamX}px`;

        if (Math.random() < 0.35) {
          say(IDLE_ROAM_LINES[Math.floor(Math.random() * IDLE_ROAM_LINES.length)], 1800);
        }
        roamTimer = setTimeout(() => {
          if (roamCaught) return;
          liveEl.setAttribute('data-mood', 'normal');
          roamTimer = setTimeout(nextWanderStep, 1100 + Math.random() * 1400);
        }, durSec * 1000 + 80);
      } else if (roll < 0.82) {
        // 画面端からひょっこり覗きポーズ
        const goRightEdge = Math.random() < 0.5;
        actor.classList.add('is-peeking');
        roamX = goRightEdge ? window.innerWidth - 42 : -22;
        liveEl.setAttribute('data-dir', goRightEdge ? 'left' : 'right');
        liveEl.setAttribute('data-mood', 'normal');
        actor.style.left = `${roamX}px`;
        actor.style.transform = goRightEdge ? 'rotate(-16deg)' : 'rotate(16deg)';
        say('ちらっ…', 1700);
        roamTimer = setTimeout(() => {
          if (roamCaught) return;
          actor.style.transform = '';
          nextWanderStep();
        }, 2500);
      } else {
        // その場でひと休み＆まばたき
        actor.style.transform = '';
        liveEl.setAttribute('data-mood', 'normal');
        roamTimer = setTimeout(nextWanderStep, 1800 + Math.random() * 1200);
      }
    };

    // 出現直後のあいさつ＆歩き始め
    roamTimer = setTimeout(nextWanderStep, 600);

    // ★タップで見つけた！ ➔ びっくり ➔ 大喜び ➔ ぴょんぴょん巣へ帰還！
    actor.addEventListener('click', e => {
      e.stopPropagation();
      if (roamCaught) return;
      roamCaught = true;
      clearRoamTimers();

      // 現在の視覚位置でピタッと止める
      const rect = actor.getBoundingClientRect();
      actor.style.transition = 'none';
      actor.style.transform = '';
      actor.style.left = `${Math.round(rect.left)}px`;

      // ① びっくり「！」
      liveEl.setAttribute('data-mood', 'surprise');
      say('あっ！みつかった！', 900);

      // ② 大喜びジャンプ＆タブ専用セリフ
      setTimeout(() => {
        if (!document.body.contains(actor)) return;
        liveEl.setAttribute('data-mood', 'happy');
        const quotes = TAB_QUOTES[roamTab] || TAB_QUOTES.feed;
        say(quotes[Math.floor(Math.random() * quotes.length)], 3000);
      }, 380);

      // ③ 満足して画面端へぴょんぴょん駆けて巣へ帰還！
      setTimeout(() => {
        if (!document.body.contains(actor)) return;
        const exitRight = rect.left > window.innerWidth / 2;
        liveEl.setAttribute('data-dir', exitRight ? 'right' : 'left');
        actor.classList.add('is-running-home');
        actor.style.left = exitRight ? `${window.innerWidth + 90}px` : `-90px`;
        actor.style.opacity = '0';

        markReturnedToNest();
        const cnt = getTodayReturnedCount();
        if (typeof enToast === 'function') {
          enToast(`エンちゃんが喜んで自分の巣へ帰りました（今日のお散歩 ${cnt}/3）`);
        }

        setTimeout(() => {
          removeRoamActor();
          refreshHomeNestUI();
        }, 980);
      }, 2150);
    });
  }

  // =========================================================
  // 🪺 2. ホーム名刺3枚目 ＝ エンちゃんの「自分の巣（My Nest）」
  // =========================================================
  let nestPokeCount = 0;
  let nestPokeResetTimer = null;
  let nestMoodOverride = '';
  let nestSpeechOverride = '';
  let nestMoodTimer = null;

  function buildTwigNestSvg() {
    return `
      <svg class="en-nest-twig-svg" viewBox="0 0 140 34" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <ellipse cx="70" cy="22" rx="56" ry="10" fill="#a16207" opacity="0.25"/>
        <path d="M16 14 Q70 34 124 14 Q118 29 70 31 Q22 29 16 14 Z" fill="#b07d4f" stroke="#6d4728" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M22 18 Q54 27 88 21 M36 25 Q72 30 112 20 M12 16 Q32 24 54 24 M90 25 Q114 23 129 15"
              fill="none" stroke="#6d4728" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M28 14 Q70 25 112 14" fill="none" stroke="#d4a373" stroke-width="2" stroke-linecap="round"/>
      </svg>
    `;
  }

  function openItemWardrobeSheet() {
    openEnSheetHtml('マイ・エンちゃん 小物レイヤー（試作）', 'SVGレイヤー構造なので、動きや喜怒哀楽に合わせて自動で揺れます', `
      <div class="en-chip-row">
        ${Object.entries(ITEM_LAYERS).map(([k, v]) => `
          <button type="button" class="en-tag-chip ${lifeState.item === k ? 'active' : ''}" data-ecitem="${k}">${esc(v.label)}</button>
        `).join('')}
      </div>
      <div class="en-meta" style="margin-top:4px;">※将来の本番では、登録した業種や巣立ち実績に応じて限定アイテムが増えていく仕組みに拡張できます。</div>
    `);
    document.querySelectorAll('[data-ecitem]').forEach(btn => {
      btn.onclick = () => {
        lifeState.item = btn.getAttribute('data-ecitem');
        saveLifeState();
        closeEnSheet();
        refreshHomeNestUI();
        if (document.getElementById('enRoamActor')) {
          removeRoamActor();
          syncRoamEnchanForCurrentTab();
        }
        enToast(`エンちゃんの小物を「${ITEM_LAYERS[lifeState.item].label}」にしました`);
      };
    });
  }

  function findHomeCard3Face() {
    const home = document.getElementById('view-home');
    if (!home) return null;
    // 名刺の3面目（マイ・エンちゃん面）を優先的に検出
    const candidates = home.querySelectorAll('.en-flip-face, .en-card-face, .en-biz-face, [data-face="3"], [data-face="2"]');
    for (const el of candidates) {
      if (el.getAttribute('data-face') === '3' || /エンちゃん|巣|育/.test(el.textContent || '')) {
        return el;
      }
    }
    // フォールバック：フリップカードの3番目面
    const faces = home.querySelectorAll('.en-flip-card > div, .en-card-inner > div');
    if (faces.length >= 3) return faces[2];
    return null;
  }

  function renderNestContentInto(container) {
    if (!container) return;
    const roamTab = getActiveRoamTab();
    const returnedCnt = getTodayReturnedCount();
    const isSleeping = !roamTab && !nestMoodOverride && isNightSleepHour();
    const curMood = nestMoodOverride || (isSleeping ? 'sleep' : 'normal');

    let speech = nestSpeechOverride;
    if (!speech) {
      if (roamTab) speech = `「${TAB_LABELS[roamTab]}」へおでかけ中！見つけてタップしてね`;
      else if (isSleeping) speech = 'すやすや… 今日はいい夢みてるよ（タップで起こす）';
      else speech = 'ただいま！巣でくつろいでるよ（タップでなでてね）';
    }

    container.innerHTML = `
      <div class="en-nest-wrap" id="enMyNestBox" onclick="event.stopPropagation()">
        <div class="en-nest-head">
          <span class="en-nest-title">${ecSvg('heart','sm')} マイ・エンちゃんの巣</span>
          <span class="en-nest-count">お散歩 ${returnedCnt}/3 ・ なかよしLv.${lifeState.friendship}</span>
        </div>

        <div class="en-nest-stage" id="enNestStage" title="タップでなでなで！">
          <div class="en-nest-speech" id="enNestSpeech">${esc(speech)}</div>
          ${roamTab ? `
            <div class="en-nest-note">
              おでかけ置き手紙：<br>「${esc(TAB_LABELS[roamTab])}」をうろうろしてるよ〜！
            </div>
          ` : `
            <div class="en-nest-actor-slot" id="enNestActorSlot">
              ${buildLiveEnchanHtml({ mood: curMood, dir: 'right', size: '78px' })}
            </div>
          `}
          ${buildTwigNestSvg()}
        </div>

        <div class="en-nest-controls">
          ${roamTab ? `
            <button type="button" class="en-nest-mini-btn primary" id="enNestGoFindBtn">${ecSvg('compass','sm')} さがしに行く</button>
          ` : `
            <button type="button" class="en-nest-mini-btn primary" id="enNestSendWalkBtn">${ecSvg('compass','sm')} お散歩へ出す</button>
            <button type="button" class="en-nest-mini-btn" id="enNestSleepBtn">${curMood === 'sleep' ? '起こす' : 'ねんね'}</button>
          `}
          <button type="button" class="en-nest-mini-btn" id="enNestItemBtn">${ecSvg('sparkle','sm')} 小物</button>
          <button type="button" class="en-nest-mini-btn" id="enNestGuideBtn">${ecSvg('book','sm')} 案内</button>
        </div>
      </div>
    `;

    // 巣のエンちゃんをタップ（なでなで → 喜ぶ！／連打しすぎるとぷんすか怒る → なでると照れて戻る！）
    const stage = container.querySelector('#enNestStage');
    stage?.addEventListener('click', e => {
      e.stopPropagation();
      if (roamTab) {
        if (typeof enGoTab === 'function') enGoTab(roamTab);
        return;
      }

      if (nestPokeResetTimer) clearTimeout(nestPokeResetTimer);
      if (nestMoodTimer) clearTimeout(nestMoodTimer);
      nestPokeCount++;
      nestPokeResetTimer = setTimeout(() => { nestPokeCount = 0; }, 4200);

      if (nestMoodOverride === 'angry') {
        // ぷんすかの後にもう1回なでるとすぐ機嫌が直る！
        nestPokeCount = 0;
        nestMoodOverride = 'happy';
        nestSpeechOverride = 'えへへ… もう許しちゃう♪';
        nestMoodTimer = setTimeout(() => { nestMoodOverride = ''; nestSpeechOverride = ''; refreshHomeNestUI(); }, 2600);
      } else if (nestPokeCount >= 4) {
        // 連打しすぎるとぷくーっと膨れてぷんすか！
        nestMoodOverride = 'angry';
        nestSpeechOverride = 'ぷんすか！ツンツンしすぎだよ〜！';
        nestMoodTimer = setTimeout(() => { nestMoodOverride = ''; nestSpeechOverride = ''; refreshHomeNestUI(); }, 3400);
      } else if (curMood === 'sleep') {
        nestMoodOverride = 'surprise';
        nestSpeechOverride = 'ふぁあ… おはよ〜！もう起きるね';
        nestMoodTimer = setTimeout(() => {
          nestMoodOverride = 'happy';
          nestSpeechOverride = 'なでてくれてありがとう♪';
          refreshHomeNestUI();
          nestMoodTimer = setTimeout(() => { nestMoodOverride = ''; nestSpeechOverride = ''; refreshHomeNestUI(); }, 2200);
        }, 650);
      } else {
        nestMoodOverride = 'happy';
        const happyLines = ['わーい♪ なでなで気持ちいいな〜', 'ぽよん♪ 今日もいいご縁あるよ！', 'えへへ、うれしいな〜♪'];
        nestSpeechOverride = happyLines[Math.floor(Math.random() * happyLines.length)];
        nestMoodTimer = setTimeout(() => { nestMoodOverride = ''; nestSpeechOverride = ''; refreshHomeNestUI(); }, 2300);
      }
      refreshHomeNestUI();
    });

    container.querySelector('#enNestGoFindBtn')?.addEventListener('click', e => {
      e.stopPropagation();
      if (roamTab && typeof enGoTab === 'function') enGoTab(roamTab);
    });

    container.querySelector('#enNestSendWalkBtn')?.addEventListener('click', e => {
      e.stopPropagation();
      const tabs = ['feed', 'en', 'tips', 'shop'];
      const picked = tabs[Math.floor(Math.random() * tabs.length)];
      lifeState.manualOutTab = picked;
      nestMoodOverride = ''; nestSpeechOverride = '';
      saveLifeState();
      refreshHomeNestUI();
      enToast(`エンちゃんが「${TAB_LABELS[picked]}」へお散歩に出かけました！見つけてね`);
    });

    container.querySelector('#enNestSleepBtn')?.addEventListener('click', e => {
      e.stopPropagation();
      if (nestMoodTimer) clearTimeout(nestMoodTimer);
      if (curMood === 'sleep') {
        nestMoodOverride = 'normal';
        nestSpeechOverride = 'ふわぁ、よく寝た〜！';
      } else {
        nestMoodOverride = 'sleep';
        nestSpeechOverride = 'おやすみ… すやすや…';
      }
      refreshHomeNestUI();
    });

    container.querySelector('#enNestItemBtn')?.addEventListener('click', e => {
      e.stopPropagation();
      openItemWardrobeSheet();
    });

    container.querySelector('#enNestGuideBtn')?.addEventListener('click', e => {
      e.stopPropagation();
      openEnchanGuide(0);
    });
  }

  function refreshHomeNestUI() {
    // 旧v2の角ちょこん要素があれば掃除
    document.getElementById('enHomeCardPerch')?.remove();

    const face3 = findHomeCard3Face();
    if (face3) {
      renderNestContentInto(face3);
    }
  }

  // =========================================================
  // 📖 3. 初回3コマ案内ガイド ＆ ヘッダー ＆ 空状態フォロー
  // =========================================================
  const GUIDE_SLIDES = [
    {
      step: 'STEP 1 / 3', mood: 'walk', icon: 'people',
      title: 'まずは「縁」で仲間と出会おう',
      desc: '全国の地図やスマート検索から相棒を探せるよ。エンちゃんも1日3回どこかをお散歩してるから見つけてね！',
      points: [
        '気になる相手に「いいね」「保存」「縁を繋ぐ」で合図',
        'お互いの合意でマッチ成立・2人専用ルームが開設',
        '「AIディア」の3点掛け算から企画のタネを発見'
      ]
    },
    {
      step: 'STEP 2 / 3', mood: 'normal', icon: 'lab',
      title: '非公開「EN•ラボ」で安心して試作',
      desc: 'マッチした仲間だけの安全な開発ルームで、原価・試作・食品表示まで一緒に形にしていけるよ。',
      points: [
        'トーク・原価・ゆる約束メモは参加者だけの秘密保護',
        '系統図・魚の骨・ポジショニング図・ホワイトボード完備',
        'タスクに期日を入れると自動で月間カレンダーと同期'
      ]
    },
    {
      step: 'STEP 3 / 3', mood: 'happy', icon: 'bag',
      title: '完成したら「EN•マルシェ」へ巣立ち！',
      desc: '開発ルームの情報をひとまとめにして商品棚へ出品。名刺の3枚目がエンちゃんの「巣」だからいつでも会いに来てね！',
      points: [
        '写真最大6枚・原材料・開発ヒストリーを選んで安全に公開',
        '試作完了まぎわの企画は「巣立ち予定」で先行応援も受付',
        '全国のマルシェ日程や愛用品50:50シェアもここから'
      ]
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
              ${buildLiveEnchanHtml({ mood: s.mood, dir: 'right', size: '116px' })}
            </div>
            <h3 class="en-guide-title">${esc(s.title)}</h3>
            <p class="en-guide-desc">${esc(s.desc)}</p>
            <div class="en-guide-points">
              ${s.points.map(pt => `<div class="en-guide-point-row">${ecSvg('check','sm')}<span>${esc(pt)}</span></div>`).join('')}
            </div>
          </div>
          <div class="en-guide-dots">
            ${GUIDE_SLIDES.map((_, i) => `<button type="button" class="en-guide-dot ${i === guideIdx ? 'active' : ''}" data-gdot="${i}"></button>`).join('')}
          </div>
          <div class="en-guide-foot">
            ${guideIdx > 0 ? `<button type="button" class="en-guide-btn" id="enGuidePrevBtn">${ecSvg('chevL','sm')} 前へ</button>` : ''}
            <button type="button" class="en-guide-btn primary" id="enGuideNextBtn">
              ${isLast ? `${ecSvg('check','sm')} EN•joyをはじめる` : `つぎへ ${ecSvg('chevR','sm')}`}
            </button>
          </div>
        </div>
      `;
      modal.querySelector('#enGuideSkipBtn').onclick = () => closeEnchanGuide(true);
      modal.querySelector('#enGuidePrevBtn')?.addEventListener('click', () => { guideIdx = Math.max(0, guideIdx - 1); renderSlide(); });
      modal.querySelector('#enGuideNextBtn').onclick = () => {
        if (isLast) closeEnchanGuide(true);
        else { guideIdx++; renderSlide(); }
      };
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

  function ensureHeaderEnchanButton() {
    if (document.getElementById('enHdrEnchanBtn')) return;
    const target =
      document.querySelector('#en-hdr .en-hdr-right') ||
      document.querySelector('.en-hdr-right') ||
      document.querySelector('#topHeader .header-controls');
    if (!target) return;

    const btn = document.createElement('button');
    btn.id = 'enHdrEnchanBtn';
    btn.type = 'button';
    btn.className = 'en-hdr-enchan-btn';
    btn.title = 'エンちゃんの3コマ案内';
    btn.innerHTML = `<span class="en-hdr-enchan-ava">${buildLiveEnchanHtml({ mood: 'normal', size: '26px', item: 'none' })}</span><span>案内</span>`;
    btn.onclick = () => openEnchanGuide(0);
    target.prepend(btn);
  }

  function decorateEmptyStates() {
    document.querySelectorAll('.en-area-empty:not([data-enchan-empty="1"])').forEach(box => {
      box.setAttribute('data-enchan-empty', '1');
      const wrap = document.createElement('div');
      wrap.className = 'en-empty-enchan';
      const t = box.textContent || '';
      const msg = t.includes('カート') ? '気になる商品を入れてみてね…'
        : (t.includes('マルシェ') || t.includes('日程')) ? '地域を全国に広げると見つかるかも…'
        : '条件を少し変えると見つかるかも…';

      wrap.innerHTML = `
        <div class="en-empty-enchan-actor">${buildLiveEnchanHtml({ mood: 'sad', size: '60px' })}</div>
        <span class="en-empty-enchan-say">${esc(msg)}</span>
      `;
      box.prepend(wrap);

      // しょんぼりエンちゃんをタップすると励まされてニッコリ元気に！
      const act = wrap.querySelector('.en-live-enchan');
      const say = wrap.querySelector('.en-empty-enchan-say');
      wrap.querySelector('.en-empty-enchan-actor')?.addEventListener('click', () => {
        if (act) act.setAttribute('data-mood', 'happy');
        if (say) say.textContent = 'わっ、ありがとう！また一緒に探そう♪';
      });
    });
  }

  // =========================================================
  // 🔌 4. フック装着＆タブ切替監視
  // =========================================================
  let installed = false;
  function installEnchanV3Once() {
    if (installed) return;
    installed = true;

    if (typeof window.renderEnHome === 'function') {
      const origHome = window.renderEnHome;
      window.renderEnHome = function () {
        const res = origHome.apply(this, arguments);
        setTimeout(() => { refreshHomeNestUI(); ensureHeaderEnchanButton(); }, 20);
        return res;
      };
    }

    if (typeof window.switchView === 'function') {
      const origSw = window.switchView;
      window.switchView = function () {
        const res = origSw.apply(this, arguments);
        setTimeout(() => {
          syncRoamEnchanForCurrentTab();
          if (getCurrentMainTab() === 'home') refreshHomeNestUI();
        }, 120);
        return res;
      };
    }

    document.addEventListener('click', e => {
      if (e.target.closest('#bottomNav button[data-tab]')) {
        setTimeout(() => {
          syncRoamEnchanForCurrentTab();
          if (getCurrentMainTab() === 'home') refreshHomeNestUI();
        }, 150);
      }
    });

    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeEnchanGuide(true);
    });

    let obsTimer = null;
    const obs = new MutationObserver(() => {
      if (obsTimer) return;
      obsTimer = setTimeout(() => {
        obsTimer = null;
        decorateEmptyStates();
        ensureHeaderEnchanButton();
      }, 110);
    });
    obs.observe(document.body, { childList: true, subtree: true });

    ensureHeaderEnchanButton();
    refreshHomeNestUI();
    decorateEmptyStates();
    setTimeout(syncRoamEnchanForCurrentTab, 450);

    // 初回だけ3コマガイド
    setTimeout(() => {
      try { if (localStorage.getItem(GUIDE_SEEN_KEY)) return; } catch (e) {}
      if (document.getElementById('view-register')?.classList.contains('active')) return;
      openEnchanGuide(0);
    }, 700);
  }

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(installEnchanV3Once, 500);
  });
})();