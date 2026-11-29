/* =========================================================
   EN•joy 生きたマスコット「エンちゃん」エンジン（patch_enchan.js v4）
   ・ホーム名刺3枚目（マイ・エンちゃん面）をクラス名非依存で確実に検出＆巣へ昇格
   ・ホーム見出し右横に縦幅+0pxの「巣」ボタンを常設（どこからでも1タップで巣へ）
   ・背景完全透過SVG（喜怒哀楽・居眠り・まばたき・ぽてぽて歩き・着せ替えレイヤー）
   ・1日3回お散歩 ➔ 見つけてタップで喜んで巣に帰る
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

  function createFreshDayState(prev) {
    const tabs = ['feed', 'en', 'tips', 'shop'];
    const shuffled = [...tabs].sort(() => Math.random() - 0.5);
    return {
      date: todayKey(),
      slots: {
        morning: { tab: shuffled[0], returned: false },
        noon:    { tab: shuffled[1], returned: false },
        night:   { tab: shuffled[2], returned: false }
      },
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

  function getActiveRoamTab() {
    if (lifeState.date !== todayKey()) {
      lifeState = createFreshDayState(lifeState);
      saveLifeState();
    }
    if (lifeState.manualOutTab) return lifeState.manualOutTab;
    const slot = lifeState.slots[currentSlotKey()];
    if (slot && !slot.returned) return slot.tab;
    return '';
  }

  function markReturnedToNest() {
    if (lifeState.manualOutTab) lifeState.manualOutTab = '';
    else if (lifeState.slots[currentSlotKey()]) lifeState.slots[currentSlotKey()].returned = true;
    lifeState.friendship = (lifeState.friendship || 0) + 1;
    lifeState.totalFound = (lifeState.totalFound || 0) + 1;
    saveLifeState();
  }

  // =========================================================
  // 🎨 生きた透過SVGエンちゃんビルダー
  // =========================================================
  function buildLiveEnchanHtml({ mood = 'normal', dir = 'right', item = null, size = '100%', extraClass = '' } = {}) {
    const activeItem = item !== null ? item : (lifeState.item || 'none');
    const itemSvg = ITEM_LAYERS[activeItem]?.svg || '';

    return `
      <div class="en-live-enchan ${extraClass}" data-mood="${mood}" data-dir="${dir}" style="width:${size};height:${size};">
        <svg class="en-char-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <ellipse cx="60" cy="108" rx="31" ry="5.5" fill="rgba(45, 32, 22, 0.14)"/>
          <g class="en-char-body-rig">
            <g class="en-char-foot-l">
              <path d="M38 100 C37 104 40 107 43 105 C45 108 49 107 49 103 C51 105 53 103 51 99 Z"
                    fill="#5c5652" stroke="#3c3531" stroke-width="2" stroke-linejoin="round"/>
            </g>
            <g class="en-char-foot-r">
              <path d="M69 99 C67 103 69 105 71 103 C71 107 75 108 77 105 C80 107 83 104 82 100 Z"
                    fill="#5c5652" stroke="#3c3531" stroke-width="2" stroke-linejoin="round"/>
            </g>
            <path d="M60 20 C79 20 91 34 94 52 C99 63 102 74 99 86 C96 97 82 103 60 103 C38 103 24 97 21 86 C18 74 21 63 26 52 C29 34 41 20 60 20 Z" fill="#ffffff"/>
            <path d="M93 52 C98 63 101 74 98 86 C95 96 81 102 60 102 C43 102 31 98 25 91 C34 96 47 97 62 96 C82 95 92 84 91 64 Z" fill="#f4ead9" opacity="0.9"/>
            <path d="M60 20 C79 20 91 34 94 52 C99 63 102 74 99 86 C96 97 82 103 60 103 C38 103 24 97 21 86 C18 74 21 63 26 52 C29 34 41 20 60 20 Z"
                  fill="none" stroke="#4b3629" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
            <path class="en-char-n-mark" d="M52.5 89 L52.5 76.5 C52.5 71 65.5 71 65.5 77.5 L65.5 89"
                  fill="none" stroke="#c7a783" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>

            <g class="en-face-set en-face-normal">
              <ellipse cx="38.5" cy="56.5" rx="5" ry="2.3" fill="#f3a6a6" opacity="0.78"/>
              <ellipse cx="81.5" cy="56.5" rx="5" ry="2.3" fill="#f3a6a6" opacity="0.78"/>
              <g class="en-char-eyes-norm">
                <circle cx="46.5" cy="50.5" r="3.4" fill="#3a291f"/><circle cx="45.4" cy="49.3" r="1.1" fill="#ffffff"/>
                <circle cx="73.5" cy="50.5" r="3.4" fill="#3a291f"/><circle cx="72.4" cy="49.3" r="1.1" fill="#ffffff"/>
              </g>
              <path d="M54.5 52 Q60 47.5 65.5 52 Q60 59.5 54.5 52 Z" fill="#474442" stroke="#332e2b" stroke-width="1.3" stroke-linejoin="round"/>
              <path d="M57 52 Q60 54.5 63 52" fill="none" stroke="#6b6662" stroke-width="1.1" stroke-linecap="round"/>
            </g>

            <g class="en-face-set en-face-happy">
              <ellipse cx="37.5" cy="56.5" rx="6" ry="2.9" fill="#f48b94" opacity="0.88"/>
              <ellipse cx="82.5" cy="56.5" rx="6" ry="2.9" fill="#f48b94" opacity="0.88"/>
              <path d="M41.5 51.5 Q46.5 45.5 51.5 51.5" fill="none" stroke="#3a291f" stroke-width="2.8" stroke-linecap="round"/>
              <path d="M68.5 51.5 Q73.5 45.5 78.5 51.5" fill="none" stroke="#3a291f" stroke-width="2.8" stroke-linecap="round"/>
              <path d="M54.5 52 Q60 47.5 65.5 52 Q60 61.5 54.5 52 Z" fill="#474442" stroke="#332e2b" stroke-width="1.3" stroke-linejoin="round"/>
              <path d="M57 54.5 Q60 58 63 54.5" fill="#f28482"/>
            </g>

            <g class="en-face-set en-face-angry">
              <ellipse cx="38" cy="57" rx="5.5" ry="2.6" fill="#f87171" opacity="0.8"/>
              <ellipse cx="82" cy="57" rx="5.5" ry="2.6" fill="#f87171" opacity="0.8"/>
              <circle cx="46.5" cy="51.5" r="3.2" fill="#3a291f"/>
              <circle cx="73.5" cy="51.5" r="3.2" fill="#3a291f"/>
              <path d="M42.5 45.5 L50.5 48.5 M77.5 45.5 L69.5 48.5" stroke="#3a291f" stroke-width="2.5" stroke-linecap="round"/>
              <path d="M55.5 53 Q60 49.5 64.5 53 Q60 57.5 55.5 53 Z" fill="#474442" stroke="#332e2b" stroke-width="1.3"/>
            </g>

            <g class="en-face-set en-face-sad">
              <ellipse cx="39" cy="58" rx="4.5" ry="2" fill="#f3a6a6" opacity="0.5"/>
              <ellipse cx="81" cy="58" rx="4.5" ry="2" fill="#f3a6a6" opacity="0.5"/>
              <circle cx="46.5" cy="53" r="3.1" fill="#3a291f"/><circle cx="45.8" cy="52" r="1.2" fill="#ffffff"/>
              <circle cx="73.5" cy="53" r="3.1" fill="#3a291f"/><circle cx="72.8" cy="52" r="1.2" fill="#ffffff"/>
              <path d="M42 48.5 L49.5 46.5 M78 48.5 L70.5 46.5" stroke="#3a291f" stroke-width="2.1" stroke-linecap="round"/>
              <path d="M55.5 55 Q60 52 64.5 55 Q60 58.5 55.5 55 Z" fill="#474442"/>
            </g>

            <g class="en-face-set en-face-sleep">
              <ellipse cx="38.5" cy="57" rx="5.2" ry="2.4" fill="#f3a6a6" opacity="0.72"/>
              <ellipse cx="81.5" cy="57" rx="5.2" ry="2.4" fill="#f3a6a6" opacity="0.72"/>
              <path d="M42 51.5 Q46.5 55.5 51 51.5" fill="none" stroke="#3a291f" stroke-width="2.5" stroke-linecap="round"/>
              <path d="M69 51.5 Q73.5 55.5 78 51.5" fill="none" stroke="#3a291f" stroke-width="2.5" stroke-linecap="round"/>
              <path d="M55.5 53.5 Q60 50.5 64.5 53.5 Q60 58 55.5 53.5 Z" fill="#474442"/>
            </g>

            <g class="en-face-set en-face-surprise">
              <ellipse cx="38.5" cy="56.5" rx="5" ry="2.3" fill="#f3a6a6" opacity="0.82"/>
              <ellipse cx="81.5" cy="56.5" rx="5" ry="2.3" fill="#f3a6a6" opacity="0.82"/>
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
              <circle cx="99" cy="40.5" r="2.6" fill="#ec4899"/>
              <circle cx="107" cy="36.5" r="2.6" fill="#ec4899"/>
            </g>
            <g class="en-fx-group en-fx-angry">
              <path d="M89 19 Q92 24 87 26 M98 19 Q95 24 100 26 M88 30 Q92 27 91 33 M99 30 Q95 27 96 33"
                    fill="none" stroke="#ef4444" stroke-width="2.4" stroke-linecap="round"/>
            </g>
            <g class="en-fx-group en-fx-sad">
              <path d="M92 33 C92 33 96 39 96 42 A4 4 0 0 1 88 42 C88 39 92 33 92 33 Z" fill="#60a5fa"/>
            </g>
            <g class="en-fx-group en-fx-sleep">
              <text class="en-fx-sleep-1" x="85" y="34" font-size="13" font-weight="900" fill="#64748b">z</text>
              <text class="en-fx-sleep-2" x="95" y="24" font-size="16" font-weight="900" fill="#94a3b8">Z</text>
            </g>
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
  // 🚶 1. サイト内お散歩エンジン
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
        actor.classList.remove('is-peeking');
        actor.style.transform = '';
        actor.style.transition = `left ${durSec.toFixed(2)}s linear`;
        liveEl.setAttribute('data-dir', targetX >= roamX ? 'right' : 'left');
        liveEl.setAttribute('data-mood', 'walk');
        roamX = targetX;
        actor.style.left = `${roamX}px`;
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
        actor.style.transform = '';
        liveEl.setAttribute('data-mood', 'normal');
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
      actor.style.transition = 'none';
      actor.style.transform = '';
      actor.style.left = `${Math.round(rect.left)}px`;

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
        if (typeof enToast === 'function') enToast(`エンちゃんが喜んで自分の巣へ帰りました（今日のお散歩 ${cnt}/3）`);

        setTimeout(() => {
          removeRoamActor();
          refreshHomeNestUI();
        }, 980);
      }, 2150);
    });
  }

  // =========================================================
  // 🪺 2. ホーム名刺3枚目 ＝ エンちゃんの「自分の巣（My Nest）」
  //    ＋ ホーム見出し右横「巣」ショートカットピル（縦幅+0px）
  // =========================================================
  let nestPokeCount = 0, nestPokeResetTimer = null;
  let nestMoodOverride = '', nestSpeechOverride = '', nestMoodTimer = null;
  let nestSheetOpen = false;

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
    openEnSheetHtml('マイ・エンちゃん 小物レイヤー', 'SVGレイヤー構造なので、動きや喜怒哀楽に合わせて自動で揺れます', `
      <div class="en-chip-row">
        ${Object.entries(ITEM_LAYERS).map(([k, v]) => `
          <button type="button" class="en-tag-chip ${lifeState.item === k ? 'active' : ''}" data-ecitem="${k}">${esc(v.label)}</button>
        `).join('')}
      </div>
      <div class="en-meta" style="margin-top:4px;">※本番では、業種や巣立ち実績に応じて限定アイテムが増えていく拡張に対応しています。</div>
    `);
    document.querySelectorAll('[data-ecitem]').forEach(btn => {
      btn.onclick = () => {
        lifeState.item = btn.getAttribute('data-ecitem');
        saveLifeState();
        closeEnSheet();
        refreshHomeNestUI();
        if (document.getElementById('enRoamActor')) { removeRoamActor(); syncRoamEnchanForCurrentTab(); }
        enToast(`エンちゃんの小物を「${ITEM_LAYERS[lifeState.item].label}」にしました`);
      };
    });
  }

  // どのHTML構造の名刺でも「3枚目（マイ・エンちゃん面）」を確実に掴む検出器
  function findHomeCard3Face() {
    const home = document.getElementById('view-home');
    if (!home) return null;

    // すでに差し込み済みならそのコンテナを返す
    const existing = home.querySelector('[data-enchan-nest-host="1"]');
    if (existing) return existing;

    // 候補カード群から「エンちゃん / 将来の巣 / 育成 / 3枚目」を含む最も内側のカード要素を特定
    const allCards = Array.from(home.querySelectorAll('.en-card, .card, [class*="face"], [class*="meishi"], [class*="flip"] > div'));
    const matching = allCards.filter(el => {
      if (el.id === 'enHomeInboxGrid' || el.closest('#enHomeInboxGrid')) return false;
      if (el.classList.contains('en-widget-grid') || el.classList.contains('en-wrap')) return false;
      const txt = el.textContent || '';
      return /マイ[・•]?\s*エンちゃん|エンちゃん.*巣|育て|成長|将来ゾーン/.test(txt);
    });

    if (matching.length) {
      // 入れ子の場合は一番内側（子要素に他の候補を含まない要素）を選ぶ
      const innermost = matching.find(el => !matching.some(other => other !== el && el.contains(other))) || matching[0];
      return innermost;
    }
    return null;
  }

  function renderNestContentInto(container, opts = {}) {
    if (!container) return;
    const isSheet = !!opts.inSheet;
    const roamTab = getActiveRoamTab();
    const returnedCnt = getTodayReturnedCount();
    const isSleeping = !roamTab && !nestMoodOverride && isNightSleepHour();
    const curMood = nestMoodOverride || (isSleeping ? 'sleep' : 'normal');

    let speech = nestSpeechOverride;
    if (!speech) {
      if (roamTab) speech = `「${TAB_LABELS[roamTab]}」へおでかけ中！見つけてタップしてね`;
      else if (isSleeping) speech = 'すやすや… いい夢みてるよ（タップで起こす）';
      else speech = 'ただいま！巣でくつろいでるよ（タップでなでてね）';
    }

    if (!isSheet) container.setAttribute('data-enchan-nest-host', '1');

    container.innerHTML = `
      <div class="en-nest-wrap" id="${isSheet ? 'enSheetNestBox' : 'enMyNestBox'}">
        <div class="en-nest-head">
          <span class="en-nest-title">${ecSvg('heart','sm')} マイ・エンちゃんの巣</span>
          <span class="en-nest-head-r">
            <span class="en-nest-count">お散歩 ${returnedCnt}/3 ・ Lv.${lifeState.friendship}</span>
            ${!isSheet ? `<button type="button" class="en-nest-flip-back" data-nest-flip="1">名刺へ ↻</button>` : ''}
          </span>
        </div>

        <div class="en-nest-stage" data-nest-stage="1" title="タップでなでなで！">
          <div class="en-nest-speech">${esc(speech)}</div>
          ${roamTab ? `
            <div class="en-nest-note">
              おでかけ置き手紙：<br>「${esc(TAB_LABELS[roamTab])}」をうろうろしてるよ〜！
            </div>
          ` : `
            <div class="en-nest-actor-slot">
              ${buildLiveEnchanHtml({ mood: curMood, dir: 'right', size: '82px' })}
            </div>
          `}
          ${buildTwigNestSvg()}
        </div>

        <div class="en-nest-controls">
          ${roamTab ? `
            <button type="button" class="en-nest-mini-btn primary" data-nest-find="1">${ecSvg('compass','sm')} さがしに行く</button>
          ` : `
            <button type="button" class="en-nest-mini-btn primary" data-nest-walk="1">${ecSvg('compass','sm')} お散歩へ出す</button>
            <button type="button" class="en-nest-mini-btn" data-nest-sleep="1">${curMood === 'sleep' ? '起こす' : 'ねんね'}</button>
          `}
          <button type="button" class="en-nest-mini-btn" data-nest-item="1">${ecSvg('sparkle','sm')} 小物</button>
          <button type="button" class="en-nest-mini-btn" data-nest-guide="1">${ecSvg('book','sm')} 案内</button>
        </div>
      </div>
    `;

    const rerenderTarget = () => {
      refreshHomeNestUI();
      if (isSheet) {
        const sc = document.getElementById('enNestSheetSlot');
        if (sc) renderNestContentInto(sc, { inSheet: true });
      }
    };

    // 名刺カード側のクリックイベント（次の面へめくる）と衝突しないよう巣内操作は stopPropagation
    container.querySelector('.en-nest-wrap')?.addEventListener('click', e => e.stopPropagation());

    // 「名刺へ ↻」ボタン：名刺の1面目へ戻す
    container.querySelector('[data-nest-flip]')?.addEventListener('click', e => {
      e.stopPropagation();
      if (typeof enViewState !== 'undefined') {
        if (typeof enViewState.cardFace === 'number') enViewState.cardFace = 0;
        if (typeof enViewState.meishiFace === 'number') enViewState.meishiFace = 0;
        if (typeof enViewState.homeCardFace === 'number') enViewState.homeCardFace = 0;
      }
      if (typeof renderEnHome === 'function') renderEnHome();
    });

    // 巣のエンちゃんをタップ（喜ぶ / 4回連打でぷんすか怒る / もう1回なでるとすぐ許す / 居眠り起こす）
    container.querySelector('[data-nest-stage]')?.addEventListener('click', e => {
      e.stopPropagation();
      if (roamTab) {
        if (isSheet && typeof closeEnSheet === 'function') closeEnSheet();
        if (typeof enGoTab === 'function') enGoTab(roamTab);
        return;
      }
      if (nestPokeResetTimer) clearTimeout(nestPokeResetTimer);
      if (nestMoodTimer) clearTimeout(nestMoodTimer);
      nestPokeCount++;
      nestPokeResetTimer = setTimeout(() => { nestPokeCount = 0; }, 4200);

      if (nestMoodOverride === 'angry') {
        nestPokeCount = 0;
        nestMoodOverride = 'happy';
        nestSpeechOverride = 'えへへ… もう許しちゃう♪';
        nestMoodTimer = setTimeout(() => { nestMoodOverride = ''; nestSpeechOverride = ''; rerenderTarget(); }, 2600);
      } else if (nestPokeCount >= 4) {
        nestMoodOverride = 'angry';
        nestSpeechOverride = 'ぷんすか！ツンツンしすぎだよ〜！';
        nestMoodTimer = setTimeout(() => { nestMoodOverride = ''; nestSpeechOverride = ''; rerenderTarget(); }, 3400);
      } else if (curMood === 'sleep') {
        nestMoodOverride = 'surprise';
        nestSpeechOverride = 'ふぁあ… おはよ〜！もう起きるね';
        nestMoodTimer = setTimeout(() => {
          nestMoodOverride = 'happy';
          nestSpeechOverride = 'なでてくれてありがとう♪';
          rerenderTarget();
          nestMoodTimer = setTimeout(() => { nestMoodOverride = ''; nestSpeechOverride = ''; rerenderTarget(); }, 2200);
        }, 650);
      } else {
        nestMoodOverride = 'happy';
        const happyLines = ['わーい♪ なでなで気持ちいいな〜', 'ぽよん♪ 今日もいいご縁あるよ！', 'えへへ、うれしいな〜♪'];
        nestSpeechOverride = happyLines[Math.floor(Math.random() * happyLines.length)];
        nestMoodTimer = setTimeout(() => { nestMoodOverride = ''; nestSpeechOverride = ''; rerenderTarget(); }, 2300);
      }
      rerenderTarget();
    });

    container.querySelector('[data-nest-find]')?.addEventListener('click', e => {
      e.stopPropagation();
      if (isSheet && typeof closeEnSheet === 'function') closeEnSheet();
      if (roamTab && typeof enGoTab === 'function') enGoTab(roamTab);
    });

    container.querySelector('[data-nest-walk]')?.addEventListener('click', e => {
      e.stopPropagation();
      const tabs = ['feed', 'en', 'tips', 'shop'];
      const picked = tabs[Math.floor(Math.random() * tabs.length)];
      lifeState.manualOutTab = picked;
      nestMoodOverride = ''; nestSpeechOverride = '';
      saveLifeState();
      rerenderTarget();
      enToast(`エンちゃんが「${TAB_LABELS[picked]}」へお散歩に出かけました！見つけてね`);
    });

    container.querySelector('[data-nest-sleep]')?.addEventListener('click', e => {
      e.stopPropagation();
      if (nestMoodTimer) clearTimeout(nestMoodTimer);
      if (curMood === 'sleep') {
        nestMoodOverride = 'normal'; nestSpeechOverride = 'ふわぁ、よく寝た〜！';
      } else {
        nestMoodOverride = 'sleep'; nestSpeechOverride = 'おやすみ… すやすや…';
      }
      rerenderTarget();
    });

    container.querySelector('[data-nest-item]')?.addEventListener('click', e => {
      e.stopPropagation();
      openItemWardrobeSheet();
    });

    container.querySelector('[data-nest-guide]')?.addEventListener('click', e => {
      e.stopPropagation();
      if (isSheet && typeof closeEnSheet === 'function') closeEnSheet();
      openEnchanGuide(0);
    });
  }

  function openNestQuickSheet() {
    openEnSheetHtml('マイ・エンちゃんの巣', 'お散歩の行き先確認・なでなで・ねんね・小物着せ替えができます', `<div id="enNestSheetSlot"></div>`);
    const slot = document.getElementById('enNestSheetSlot');
    if (slot) renderNestContentInto(slot, { inSheet: true });
  }

  // ホーム見出しの右横に「巣」ピルボタンを配置（縦幅＋0px・おでかけ状態が一目瞭然）
  function ensureHomeNestHeaderPill() {
    const head = document.querySelector('#view-home .en-sec-head');
    if (!head) return;
    let btn = head.querySelector('#enHomeNestPillBtn');
    const roamTab = getActiveRoamTab();
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'enHomeNestPillBtn';
      btn.type = 'button';
      btn.className = 'en-home-nest-pill';
      head.appendChild(btn);
    }
    btn.classList.toggle('is-out', !!roamTab);
    btn.innerHTML = `
      <span class="en-home-nest-pill-ava">${buildLiveEnchanHtml({ mood: roamTab ? 'walk' : (isNightSleepHour() ? 'sleep' : 'normal'), size: '22px', item: 'none' })}</span>
      <span>${roamTab ? 'お散歩中' : '巣を見る'}</span>
    `;
    btn.onclick = () => {
      // 名刺3枚目があればそこへスクロール＆フォーカス、それ以外は巣シートを開く
      const face3 = findHomeCard3Face();
      if (face3 && face3.offsetParent !== null) {
        face3.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      openNestQuickSheet();
    };
  }

  function refreshHomeNestUI() {
    document.getElementById('enHomeCardPerch')?.remove();
    ensureHomeNestHeaderPill();
    const face3 = findHomeCard3Face();
    if (face3) renderNestContentInto(face3, { inSheet: false });
  }

  // =========================================================
  // 📖 3. 初回3コマ案内ガイド ＆ ヘッダー ＆ 空状態フォロー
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
      desc: '開発ルームの情報をひとまとめにして商品棚へ出品。ホームの名刺3枚目や「巣を見る」からいつでも会いに来てね！',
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
            <div class="en-guide-visual">${buildLiveEnchanHtml({ mood: s.mood, dir: 'right', size: '116px' })}</div>
            <h3 class="en-guide-title">${esc(s.title)}</h3>
            <p class="en-guide-desc">${esc(s.desc)}</p>
            <div class="en-guide-points">${s.points.map(pt => `<div class="en-guide-point-row">${ecSvg('check','sm')}<span>${esc(pt)}</span></div>`).join('')}</div>
          </div>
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

  function ensureHeaderEnchanButton() {
    if (document.getElementById('enHdrEnchanBtn')) return;
    const target =
      document.querySelector('#en-hdr .en-hdr-right') ||
      document.querySelector('.en-hdr-right') ||
      document.querySelector('#topHeader .header-controls');
    if (!target) return;
    const btn = document.createElement('button');
    btn.id = 'enHdrEnchanBtn'; btn.type = 'button'; btn.className = 'en-hdr-enchan-btn'; btn.title = 'エンちゃんの3コマ案内';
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
  // 🔌 4. フック装着（名刺めくり直後の自動差し込みも含む）
  // =========================================================
  let installed = false;
  function installEnchanV4Once() {
    if (installed) return;
    installed = true;

    if (typeof window.renderEnHome === 'function') {
      const origHome = window.renderEnHome;
      window.renderEnHome = function () {
        const res = origHome.apply(this, arguments);
        setTimeout(() => { refreshHomeNestUI(); ensureHeaderEnchanButton(); }, 25);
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

    // ホーム内の名刺タップで3枚目に切り替わった瞬間にも即座に巣へ差し替え
    document.addEventListener('click', e => {
      if (e.target.closest('#bottomNav button[data-tab]')) {
        setTimeout(() => {
          syncRoamEnchanForCurrentTab();
          if (getCurrentMainTab() === 'home') refreshHomeNestUI();
        }, 150);
      } else if (e.target.closest('#view-home') && !e.target.closest('#enMyNestBox')) {
        setTimeout(refreshHomeNestUI, 60);
      }
    });

    window.addEventListener('keydown', e => { if (e.key === 'Escape') closeEnchanGuide(true); });

    let obsTimer = null;
    const obs = new MutationObserver(() => {
      if (obsTimer) return;
      obsTimer = setTimeout(() => {
        obsTimer = null;
        decorateEmptyStates();
        ensureHeaderEnchanButton();
        // まだ巣が入っていない名刺3面目が出現したら即差し込み
        const home = document.getElementById('view-home');
        if (home && home.classList.contains('active') && !home.querySelector('#enMyNestBox')) {
          const face3 = findHomeCard3Face();
          if (face3) renderNestContentInto(face3, { inSheet: false });
        }
      }, 100);
    });
    obs.observe(document.body, { childList: true, subtree: true });

    ensureHeaderEnchanButton();
    refreshHomeNestUI();
    decorateEmptyStates();
    setTimeout(syncRoamEnchanForCurrentTab, 450);

    setTimeout(() => {
      try { if (localStorage.getItem(GUIDE_SEEN_KEY)) return; } catch (e) {}
      if (document.getElementById('view-register')?.classList.contains('active')) return;
      openEnchanGuide(0);
    }, 700);
  }

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(installEnchanV4Once, 500);
  });
})();