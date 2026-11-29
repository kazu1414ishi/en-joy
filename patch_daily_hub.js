/* =========================================================
   EN•joy 毎日ひらく柱：今日の2択投票 × 夜間JSON「今朝の旬」
   （patch_daily_hub.js v1）
   ・全ユーザー常設（エンちゃんONでもシンプルOFFでも毎日1回ひらく理由を提供）
   ・ホーム：極薄2列ブロック（左：1タップ2択投票 / 右：今朝の旬＆栄養）
   ・役立ち：C:\ENjoy_Research の enjoy_daily_feed.json を自動接続＆可視化
   ・投票＆閲覧で応援スタンプ＋エンちゃん親密度へ自動加点
   ========================================================= */

(function () {
  const HUB_STORE_KEY = 'en_joy_daily_hub_v1';
  const ENCHAN_STATE_KEY = 'en_joy_enchan_life_v3';
  let dailyHubInstalled = false;

  const DH_SVG = {
    vote:    `<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>`,
    leaf:    `<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>`,
    trend:   `<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>`,
    sparkle: `<path d="M12 3l1.8 4.8L18.5 9.5l-4.7 1.7L12 16l-1.8-4.8L5.5 9.5l4.7-1.7L12 3z"/>`,
    check:   `<path d="M20 6 9 17l-5-5"/>`,
    ext:     `<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>`,
    refresh: `<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>`,
    chevR:   `<path d="m9 18 6-6-6-6"/>`
  };

  function dhSvg(name, cls = '') {
    return `<svg class="en-dh-svg ${cls}" viewBox="0 0 24 24" aria-hidden="true">${DH_SVG[name] || ''}</svg>`;
  }
  function esc(str) {
    return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }
  function cleanText(str, max = 300) {
    return window.EN_SECURITY ? window.EN_SECURITY.sanitizePlainText(str, max) : String(str ?? '').slice(0, max);
  }
  function cleanUrl(u) {
    return window.EN_SECURITY ? window.EN_SECURITY.sanitizeUrl(u) : (/^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '');
  }
  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // =========================================================
  // 💾 ローカル状態（投票履歴・応援スタンプ・役立ち内タブ）
  // =========================================================
  let hubState = (function loadHubState() {
    try {
      const s = JSON.parse(localStorage.getItem(HUB_STORE_KEY) || 'null');
      if (s && s.votes) return s;
    } catch (e) {}
    return {
      votes: {},          // pollId -> 'a' | 'b'
      stampCount: 0,
      lastStampDate: '',
      tipsSubTab: 'shun'  // 'shun' | 'trend' | 'poll'
    };
  })();

  function saveHubState() {
    try { localStorage.setItem(HUB_STORE_KEY, JSON.stringify(hubState)); } catch (e) {}
  }

  function earnDailyStamp(reasonLabel) {
    const today = todayKey();
    const isNewDay = hubState.lastStampDate !== today;
    if (isNewDay) {
      hubState.lastStampDate = today;
      hubState.stampCount = (hubState.stampCount || 0) + 1;
      saveHubState();

      // エンちゃん側データがあれば親密度も静かに+1連動
      try {
        const ec = JSON.parse(localStorage.getItem(ENCHAN_STATE_KEY) || 'null');
        if (ec) {
          ec.friendship = (ec.friendship || 1) + 1;
          localStorage.setItem(ENCHAN_STATE_KEY, JSON.stringify(ec));
        }
      } catch (e) {}
      if (typeof enToast === 'function') {
        enToast(`${reasonLabel}（今日の応援スタンプ獲得・累計${hubState.stampCount}日）`);
      }
      return true;
    }
    return false;
  }

  // =========================================================
  // 🌙 夜間自動リサーチJSON（enjoy_daily_feed.json）データ＆フォールバック
  //    ※日本食品標準成分表（八訂）ベースの栄養表示・関西トレンド・レシピ対応
  // =========================================================
  function createFallbackFeed() {
    const imgs = (typeof EN_IMAGES !== 'undefined') ? EN_IMAGES : {};
    return {
      loadedFromJson: false,
      sourcePath: 'sample',
      updatedAt: '今朝 05:00 更新（サンプル）',
      seasonal: [
        {
          id: 'shun-1',
          name: '完熟 温州みかん（関西・和歌山）',
          season: '11月〜1月が最盛期',
          area: '大阪府 南河内・和歌山県',
          photo: imgs.citrus || 'https://picsum.photos/seed/en-mikan/400/400',
          highlight: 'ビタミンC 32mg / β-クリプトキサンチン豊富（八訂）',
          nutrition: '100gあたり：エネルギー 49kcal ／ ビタミンC 32mg ／ 食物繊維 1.0g ／ カリウム 150mg',
          recipeTitle: '皮ごと刻むだけ！5分ホットみかん紅茶＆即席マーマレード',
          recipeSteps: '① 無農薬みかんの皮を薄切りにしてレンジ600Wで1分半 ② 果肉ときび砂糖小さじ2を混ぜてお湯や紅茶を注ぐだけ。',
          labHint: '規格外Sサイズを皮ごと低温乾燥させると、香り高い冬限定ティーバッグ企画に◎'
        },
        {
          id: 'shun-2',
          name: '冬どり 完熟ミニトマト＆聖護院かぶ',
          season: '寒締めで糖度UP',
          area: '大阪府 枚方市・京都府',
          photo: imgs.tomato || 'https://picsum.photos/seed/en-winterveg/400/400',
          highlight: 'リコピン濃縮・食物繊維 1.5g（八訂）',
          nutrition: '100gあたり：エネルギー 30kcal ／ ビタミンC 32mg ／ 食物繊維 1.4g ／ カリウム 290mg',
          recipeTitle: 'かぶとドライトマトの塩麹ほっこりポトフ',
          recipeSteps: '① 4等分したかぶとドライトマト・塩麹大さじ1を鍋へ ② 弱火12分でとろとろ旨みスープの完成。',
          labHint: '冬場の「温活×無添加スープの素」はマルシェ試食で即買いされやすい鉄板ジャンル！'
        }
      ],
      trends: [
        { title: '関西検索急上昇：「無添加 子ども おやつ」「規格外 フルーツ 取り寄せ」', tag: 'pytrends 関西', score: '急上昇 +185%', summary: '年末年始の手土産＆子どもの冬休みおやつ需要で小ロット無添加系が伸びています。', url: '' },
        { title: '小規模食品メーカー向け：窓付きクラフト袋×1色シールの低原価ギフトが人気', tag: '農食ニュース', score: '注目', summary: '初期版代をかけずに50袋からテスト販売を始める地域コラボ事例が急増中。', url: '' },
        { title: '週末の関西・全国マルシェで「試食カップ＋開発ストーリーPOP」の購入率2.1倍', tag: 'マルシェ動向', score: '現場データ', summary: '価格だけでなく「誰がどう作ったか」が見えるブースにリピーターが定着する傾向。', url: '' }
      ],
      polls: [
        {
          id: 'dp-pack-01',
          tag: '開発ルームからのお願い',
          q: '無添加ドライトマト、手土産ならどっちのパッケージが買いたい？',
          optA: '窓付きクラフト袋',
          optB: 'ころんと丸い小瓶',
          votesA: 34,
          votesB: 19,
          labId: 'lab-001'
        },
        {
          id: 'dp-taste-02',
          tag: '新商品の味決め2択',
          q: '冬のクラフト柑橘シロップ、飲みたいのはどっち？',
          optA: '生姜入りポカポカ系',
          optB: '皮のほろ苦大人系',
          votesA: 28,
          votesB: 24,
          labId: 'lab-002'
        },
        {
          id: 'dp-price-03',
          tag: 'マルシェ価格アンケート',
          q: 'マルシェのお試しサイズ、手に取りやすいのは？',
          optA: 'ワンコイン ¥500',
          optB: '3種食べ比べ ¥1,200',
          votesA: 41,
          votesB: 32,
          labId: ''
        }
      ]
    };
  }

  let feedData = createFallbackFeed();
  window.EN_DAILY_FEED = feedData;

  function normalizeExternalFeed(json, path) {
    const base = createFallbackFeed();
    const out = {
      loadedFromJson: true,
      sourcePath: path,
      updatedAt: cleanText(json.updated_at || json.generated_at || '最新JSON同期済', 36),
      seasonal: base.seasonal,
      trends: base.trends,
      polls: base.polls
    };

    const rawShun = json.seasonal_produce || json.seasonal || json.shun || json.recipes;
    if (Array.isArray(rawShun) && rawShun.length) {
      out.seasonal = rawShun.slice(0, 6).map((item, i) => ({
        id: 'shun-json-' + i,
        name: cleanText(item.name || item.title || item.ingredient || '今朝の旬食材', 40),
        season: cleanText(item.season || item.peak || '今が旬', 24),
        area: cleanText(item.area || item.origin || '関西・全国', 30),
        photo: cleanUrl(item.image_url || item.image || item.photo || '') || base.seasonal[i % base.seasonal.length].photo,
        highlight: cleanText(item.nutrition_highlight || item.highlight || item.nutrition_summary || '日本食品標準成分表（八訂）参照', 60),
        nutrition: cleanText(item.nutrition || item.nutrition_detail || '季節のビタミン・ミネラルが豊富です', 140),
        recipeTitle: cleanText(item.recipe_title || item.recipe?.title || `${item.name || '旬食材'}のかんたん1品`, 50),
        recipeSteps: cleanText(item.recipe_steps || item.recipe?.steps || item.summary || '素材の味を活かしてシンプルに調理するのがおすすめです。', 220),
        labHint: cleanText(item.lab_hint || item.biz_hint || '旬の規格外素材を活かした小ロット試作のヒントに！', 120)
      }));
    }

    const rawNews = json.news || json.agri_news || json.rss_items || [];
    const rawTrends = json.trends || json.pytrends || [];
    const combinedTrends = [];
    if (Array.isArray(rawTrends)) {
      rawTrends.slice(0, 4).forEach(t => {
        combinedTrends.push({
          title: cleanText(t.title || t.keyword || t.query || '', 80),
          tag: cleanText(t.tag || 'pytrends 関西', 20),
          score: cleanText(t.score || t.growth || '急上昇', 18),
          summary: cleanText(t.summary || t.note || '関西エリアで検索関心が伸びているキーワードです。', 140),
          url: cleanUrl(t.url || '')
        });
      });
    }
    if (Array.isArray(rawNews)) {
      rawNews.slice(0, 5).forEach(n => {
        combinedTrends.push({
          title: cleanText(n.title || '', 80),
          tag: cleanText(n.source || n.category || '農食RSS', 20),
          score: cleanText(n.published || '新着', 18),
          summary: cleanText(n.summary || n.description || '', 150),
          url: cleanUrl(n.url || n.link || '')
        });
      });
    }
    if (combinedTrends.length) out.trends = combinedTrends.filter(x => x.title);

    const rawPolls = json.daily_polls || json.polls;
    if (Array.isArray(rawPolls) && rawPolls.length) {
      out.polls = rawPolls.map((p, i) => ({
        id: 'dp-json-' + i,
        tag: cleanText(p.tag || '今日の2択', 20),
        q: cleanText(p.q || p.question || '', 80),
        optA: cleanText(p.optA || p.option_a || 'A案', 24),
        optB: cleanText(p.optB || p.option_b || 'B案', 24),
        votesA: Number(p.votesA || p.votes_a || 12),
        votesB: Number(p.votesB || p.votes_b || 10),
        labId: p.labId || ''
      }));
    }

    return out;
  }

 async function loadDailyFeedJson() {
    // 1. 本番配管（ENJOY_API：Cloudflare R2 + IndexedDB）から優先取得
    if (window.ENJOY_API) {
      try {
        const daily = await window.ENJOY_API.getDailyFeed();
        if (daily && typeof daily === 'object') {
          feedData = normalizeExternalFeed(daily, 'R2 / IndexedDB');
          window.EN_DAILY_FEED = feedData;
          injectHomeDailyBlock();
          injectTipsDailyHub();
          return;
        }
        // enjoy_daily_feed.json がまだR2に無い間は、同期済みの旬マスターで補完表示
        const seasonal = await window.ENJOY_API.getSeasonalItems();
        if (Array.isArray(seasonal) && seasonal.length) {
          const mapped = seasonal.map((it) => ({
            ...it,
            season: it.season || (Array.isArray(it.months) && it.months.length ? `${it.months.join('・')}月が旬` : '今が旬'),
          }));
          feedData = normalizeExternalFeed(
            { updated_at: 'R2 同期済', seasonal: mapped },
            'R2 / IndexedDB (seasonal)'
          );
          window.EN_DAILY_FEED = feedData;
          injectHomeDailyBlock();
          injectTipsDailyHub();
          return;
        }
      } catch (e) {
        console.warn('[EN•joy] ENJOY_API からの日次フィード取得スキップ:', e);
      }
      return;
    }

    // 2. ENJOY_API 未導入環境向けのフォールバック
    for (const path of ['./enjoy_daily_feed.json', './data/enjoy_daily_feed.json']) {
      try {
        const res = await fetch(path, { cache: 'no-store' });
        if (!res.ok) continue;
        const json = await res.json();
        if (!json || typeof json !== 'object') continue;
        feedData = normalizeExternalFeed(json, path);
        window.EN_DAILY_FEED = feedData;
        injectHomeDailyBlock();
        injectTipsDailyHub();
        return;
      } catch (e) {}
    }
  }

  // 進行中ラボの公開投票があれば先頭に合流
  function getAllPolls() {
    const list = [];
    if (typeof enViewState !== 'undefined' && Array.isArray(enViewState.labs) && typeof getRoomProData === 'function') {
      enViewState.labs.filter(l => l.mode === 'my_active').forEach(l => {
        const d = getRoomProData(l.id);
        const pl = d?.polls?.[0];
        if (pl && Array.isArray(pl.options) && pl.options.length >= 2) {
          list.push({
            id: 'lab-poll-' + l.id + '-' + (pl.id || '0'),
            tag: `進行中ラボ：${l.title.slice(0, 12)}`,
            q: pl.title,
            optA: pl.options[0].label,
            optB: pl.options[1].label,
            votesA: Number(pl.options[0].votes || 1),
            votesB: Number(pl.options[1].votes || 1),
            labId: l.id
          });
        }
      });
    }
    return [...list, ...(feedData.polls || [])];
  }

  function getPollStats(poll) {
    const picked = hubState.votes[poll.id] || '';
    const a = (poll.votesA || 0) + (picked === 'a' ? 1 : 0);
    const b = (poll.votesB || 0) + (picked === 'b' ? 1 : 0);
    const tot = Math.max(1, a + b);
    const pctA = Math.round((a / tot) * 100);
    return { picked, a, b, tot, pctA, pctB: 100 - pctA };
  }

  function castDailyVote(pollId, choice) {
    const prev = hubState.votes[pollId];
    hubState.votes[pollId] = choice;
    saveHubState();
    const gotStamp = earnDailyStamp('投票ありがとう！開発チームへ届きます');
    if (!gotStamp && prev !== choice && typeof enToast === 'function') {
      enToast('1タップ投票を受け付けました！');
    }
    injectHomeDailyBlock();
    injectTipsDailyHub();
  }

  // =========================================================
  // 📖 詳細シート（今朝の旬レシピ / みんなの2択投票一覧）
  // =========================================================
  function openShunDetailSheet(item) {
    if (!item || typeof openEnSheetHtml !== 'function') return;
    openEnSheetHtml(item.name, `${item.season} ・ ${item.area}`, `
      <img class="en-feed-img" style="border-radius:14px;max-height:190px;object-fit:cover;" src="${item.photo}" alt="">
      <div class="en-formula">
        <strong>栄養メモ（日本食品標準成分表・八訂ベース）</strong>
        <div>${esc(item.nutrition)}</div>
      </div>
      <div class="en-formula">
        <strong>かんたん1品：${esc(item.recipeTitle)}</strong>
        <div>${esc(item.recipeSteps)}</div>
      </div>
      <div class="en-meta" style="color:var(--en-accent);font-weight:800;">つくり手ヒント：${esc(item.labHint)}</div>
      <button type="button" class="en-act-btn primary" style="justify-content:center;" id="enDhGoTipsBtn">
        ${dhSvg('leaf','sm')} 役立ちタブで今日の旬・トレンドを全部見る
      </button>
    `);
    document.getElementById('enDhGoTipsBtn')?.addEventListener('click', () => {
      closeEnSheet();
      if (typeof enGoTab === 'function') enGoTab('tips');
    });
  }

  function openAllPollsSheet() {
    const renderSheet = () => {
      const polls = getAllPolls();
      openEnSheetHtml('みんなの2択投票（開発参加）', `1タップで商品づくりに参加できます ・ 応援スタンプ累計 ${hubState.stampCount}日`, `
        ${polls.map(p => {
          const st = getPollStats(p);
          return `
            <div class="en-trend-row" style="gap:7px;">
              <div class="en-trend-head">
                <span class="en-pill" style="font-size:9.5px;">${esc(p.tag)}</span>
                <span class="en-meta" style="font-size:10px;">計${st.tot}票</span>
              </div>
              <div style="font-weight:900;font-size:12.5px;">${esc(p.q)}</div>
              <div class="en-dh-ab-row">
                <button type="button" class="en-dh-ab-btn ${st.picked === 'a' ? 'picked' : ''}" data-spoll="${p.id}:a">${esc(p.optA)} (${st.pctA}%)</button>
                <button type="button" class="en-dh-ab-btn ${st.picked === 'b' ? 'picked' : ''}" data-spoll="${p.id}:b">${esc(p.optB)} (${st.pctB}%)</button>
              </div>
            </div>
          `;
        }).join('')}
      `);
      document.querySelectorAll('[data-spoll]').forEach(btn => {
        btn.onclick = () => {
          const [pid, ch] = btn.getAttribute('data-spoll').split(':');
          castDailyVote(pid, ch);
          renderSheet();
        };
      });
    };
    renderSheet();
  }

  // =========================================================
  // 🏠 1. ホーム画面へ「極薄2列ブロック（今日の2択 × 今朝の旬）」を常設注入
  // =========================================================
  function injectHomeDailyBlock() {
    const wrap = document.querySelector('#view-home .en-wrap');
    if (!wrap) return;

    const polls = getAllPolls();
    // 未投票のものを優先表示（全部投票済みなら1件目）
    const activePoll = polls.find(p => !hubState.votes[p.id]) || polls[0];
    const pStat = activePoll ? getPollStats(activePoll) : null;
    const topShun = feedData.seasonal?.[0];

    let grid = wrap.querySelector('#enDailyHomeGrid');
    if (!grid) {
      grid = document.createElement('div');
      grid.id = 'enDailyHomeGrid';
      grid.className = 'en-daily-home-grid';
      const inbox = wrap.querySelector('#enHomeInboxGrid');
      const widgets = wrap.querySelector('.en-widget-grid');
      if (inbox) inbox.after(grid);
      else if (widgets) wrap.insertBefore(grid, widgets);
      else wrap.appendChild(grid);
    }

    grid.innerHTML = `
      <!-- 左：今日の2択投票（その場で1タップ！） -->
      <div class="en-dh-tile">
        <div class="en-dh-head">
          <span class="en-dh-kicker">${dhSvg('vote','sm')} 今日の2択</span>
          <span class="en-dh-badge ${pStat?.picked ? 'done' : ''}">${pStat?.picked ? '投票済' : `スタンプ${hubState.stampCount}`}</span>
        </div>
        ${activePoll ? `
          <div class="en-dh-q" id="enDhOpenPollsTitle" title="タップで全ての投票を見る">${esc(activePoll.q)}</div>
          ${!pStat.picked ? `
            <div class="en-dh-ab-row">
              <button type="button" class="en-dh-ab-btn" data-hpoll="${activePoll.id}:a">${esc(activePoll.optA)}</button>
              <button type="button" class="en-dh-ab-btn" data-hpoll="${activePoll.id}:b">${esc(activePoll.optB)}</button>
            </div>
          ` : `
            <div class="en-dh-res-bars" id="enDhOpenPollsBars" style="cursor:pointer;">
              <div class="en-dh-bar-line ${pStat.picked === 'a' ? 'is-picked' : ''}">
                <div class="en-dh-bar-top"><span>${esc(activePoll.optA)}</span><span>${pStat.pctA}%</span></div>
                <div class="en-dh-bar-track"><i style="width:${pStat.pctA}%"></i></div>
              </div>
              <div class="en-dh-bar-line ${pStat.picked === 'b' ? 'is-picked' : ''}">
                <div class="en-dh-bar-top"><span>${esc(activePoll.optB)}</span><span>${pStat.pctB}%</span></div>
                <div class="en-dh-bar-track"><i style="width:${pStat.pctB}%"></i></div>
              </div>
            </div>
          `}
        ` : '<div class="en-meta">準備中</div>'}
      </div>

      <!-- 右：今朝の旬＆栄養（夜間リサーチJSON連動） -->
      <div class="en-dh-tile is-clickable" id="enDhShunTile">
        <div class="en-dh-head">
          <span class="en-dh-kicker">${dhSvg('leaf','sm')} 今朝の旬</span>
          <span class="en-dh-badge">${feedData.loadedFromJson ? '今朝同期' : '毎日更新'}</span>
        </div>
        ${topShun ? `
          <div class="en-dh-shun-row">
            <img class="en-dh-shun-thumb" src="${topShun.photo}" alt="" loading="lazy">
            <div class="en-dh-shun-txt">
              <div class="en-dh-shun-name">${esc(topShun.name)}</div>
              <div class="en-dh-shun-sub">${esc(topShun.highlight)}</div>
            </div>
          </div>
          <div class="en-dh-shun-foot">
            <span>レシピ・栄養を見る</span>
            <span>${dhSvg('chevR','sm')}</span>
          </div>
        ` : '<div class="en-meta">準備中</div>'}
      </div>
    `;

    grid.querySelectorAll('[data-hpoll]').forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const [pid, ch] = btn.getAttribute('data-hpoll').split(':');
        castDailyVote(pid, ch);
      };
    });
    grid.querySelector('#enDhOpenPollsTitle')?.addEventListener('click', openAllPollsSheet);
    grid.querySelector('#enDhOpenPollsBars')?.addEventListener('click', openAllPollsSheet);
    grid.querySelector('#enDhShunTile')?.addEventListener('click', () => {
      if (topShun) openShunDetailSheet(topShun);
    });
  }

  // =========================================================
  // 🥬 2. 役立ちタブへ「夜間リサーチJSON統合ボード」を注入
  // =========================================================
  function injectTipsDailyHub() {
    /* === TIPS_HUB_RETIRED === */
    document.getElementById('enTipsDailyHub')?.remove();
    return;
    const tipsSec = document.getElementById('view-tips');
    if (!tipsSec) return;
    // ロック中画面（Stage 2ロック）ではなく、通常描画済みの .en-wrap を優先ターゲットに
    const targetWrap = tipsSec.querySelector('.en-wrap');
    if (!targetWrap) return;

    let hub = targetWrap.querySelector('#enTipsDailyHub');
    if (!hub) {
      hub = document.createElement('div');
      hub.id = 'enTipsDailyHub';
      hub.className = 'en-tips-daily-hub';
      const head = targetWrap.querySelector('.en-sec-head');
      if (head) head.after(hub);
      else targetWrap.prepend(hub);
    }

    const tab = (!hubState.tipsSubTab || hubState.tipsSubTab === 'poll') ? 'shun' : hubState.tipsSubTab;
    const polls = getAllPolls();

    let bodyHtml = '';
    if (tab === 'shun') {
      bodyHtml = `
        <div class="en-shun-card-list">
          ${(feedData.seasonal || []).map((item, idx) => `
            <div class="en-shun-card" data-shunidx="${idx}">
              <img src="${item.photo}" alt="" loading="lazy">
              <div class="en-shun-card-body">
                <div class="en-between"><span class="en-pill" style="font-size:9px;padding:1.5px 6px;">${esc(item.season)}</span></div>
                <div class="en-title" style="font-size:12.5px;">${esc(item.name)}</div>
                <div class="en-meta" style="font-size:10.5px;">${esc(item.highlight)}</div>
                <div class="en-meta" style="font-size:10.5px;color:var(--en-accent);font-weight:800;">レシピ：${esc(item.recipeTitle)}</div>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    } else if (tab === 'trend') {
      bodyHtml = (feedData.trends || []).map(tr => `
        <div class="en-trend-row">
          <div class="en-trend-head">
            <span class="en-pill" style="font-size:9.5px;">${esc(tr.tag)}</span>
            <span class="en-trend-score">${esc(tr.score)}</span>
          </div>
          <div style="font-weight:900;font-size:12px;">${esc(tr.title)}</div>
          <div class="en-meta" style="font-size:11px;">${esc(tr.summary)}</div>
          ${tr.url ? `<a href="${esc(tr.url)}" target="_blank" rel="noopener" class="en-meta" style="color:var(--en-accent);font-weight:800;text-decoration:none;">${dhSvg('ext','sm')} 記事を見る</a>` : ''}
        </div>
      `).join('');
    } else {
      bodyHtml = polls.map(p => {
        const st = getPollStats(p);
        return `
          <div class="en-trend-row" style="gap:6px;">
            <div class="en-trend-head">
              <span class="en-pill" style="font-size:9.5px;">${esc(p.tag)}</span>
              <span class="en-meta" style="font-size:10px;">計${st.tot}票</span>
            </div>
            <div style="font-weight:900;font-size:12px;">${esc(p.q)}</div>
            <div class="en-dh-ab-row">
              <button type="button" class="en-dh-ab-btn ${st.picked === 'a' ? 'picked' : ''}" data-tpoll="${p.id}:a">${esc(p.optA)} (${st.pctA}%)</button>
              <button type="button" class="en-dh-ab-btn ${st.picked === 'b' ? 'picked' : ''}" data-tpoll="${p.id}:b">${esc(p.optB)} (${st.pctB}%)</button>
            </div>
          </div>
        `;
      }).join('');
    }

    hub.innerHTML = `
      <div class="en-tips-daily-top">
        <span class="en-tips-daily-title">${dhSvg('sparkle','sm')} 今朝のEN•joy 配信ボード</span>
        <span class="en-dh-badge ${feedData.loadedFromJson ? 'done' : ''}">
          ${dhSvg('refresh','sm')} ${esc(feedData.updatedAt)}
        </span>
      </div>

      <div class="en-tips-daily-tabs">
        <button type="button" class="en-tips-dtab ${tab === 'shun' ? 'active' : ''}" data-dtab="shun">${dhSvg('leaf','sm')} 旬・レシピ</button>
        <button type="button" class="en-tips-dtab ${tab === 'trend' ? 'active' : ''}" data-dtab="trend">${dhSvg('trend','sm')} トレンド</button>
      </div>

      <div style="display:flex;flex-direction:column;gap:7px;">${bodyHtml}</div>
    `;

    hub.querySelectorAll('[data-dtab]').forEach(b => {
      b.onclick = () => {
        hubState.tipsSubTab = b.getAttribute('data-dtab');
        saveHubState();
        injectTipsDailyHub();
      };
    });
    hub.querySelectorAll('[data-shunidx]').forEach(el => {
      el.onclick = () => {
        const it = feedData.seasonal?.[Number(el.getAttribute('data-shunidx'))];
        if (it) openShunDetailSheet(it);
      };
    });
    hub.querySelectorAll('[data-tpoll]').forEach(b => {
      b.onclick = () => {
        const [pid, ch] = b.getAttribute('data-tpoll').split(':');
        castDailyVote(pid, ch);
      };
    });
  }

  // =========================================================
  // 🔌 3. フック装着
  // =========================================================
  function installDailyHubOnce() {
    if (dailyHubInstalled) return;
    dailyHubInstalled = true;

    if (typeof window.renderEnHome === 'function') {
      const origHome = window.renderEnHome;
      window.renderEnHome = function () {
        const res = origHome.apply(this, arguments);
        setTimeout(injectHomeDailyBlock, 30);
        return res;
      };
    }

    if (typeof window.renderEnTips === 'function') {
      const origTips = window.renderEnTips;
      window.renderEnTips = function () {
        const res = origTips.apply(this, arguments);
        setTimeout(injectTipsDailyHub, 30);
        return res;
      };
    }

    document.addEventListener('click', e => {
      if (e.target.closest('#bottomNav [data-tab="tips"]')) {
        setTimeout(injectTipsDailyHub, 100);
      } else if (e.target.closest('#bottomNav [data-tab="home"]')) {
        setTimeout(injectHomeDailyBlock, 100);
      }
    });

    injectHomeDailyBlock();
    injectTipsDailyHub();
    loadDailyFeedJson();
  }

  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(installDailyHubOnce, 540);
  });
})();