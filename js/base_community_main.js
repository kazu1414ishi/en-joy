/* =========================================================
   EN•joy Community Main (js/base_community_main.js)
   ・1階層目：つぶやき ｜ 地域のつくり手（2タブ固定）
   ・つぶやき：つぶやき / ブログ切替・任意カテゴリ＋#ハッシュタグ検索・ブログ1行自動紐づけ
   ・電波強度チェック：投稿モーダル内に常時表示＋入力自動退避＋オフライン自動下書き保護
   ・地域のつくり手：2列リスト ⇄ 淡色ワイドマップ（赤い血管線ゼロ＋下部フロートカード）
   ・全データ操作は window.ENJOY_STORE 経由のみ（デモデータ0行）
   ========================================================= */

(function () {
  "use strict";

  const SEC = window.ENJOY_SECURITY;
  const STORE = window.ENJOY_STORE;
  const SHELL = window.ENJOY_SHELL;

  if (!SEC || !STORE || !SHELL) return;

  // ---------------------------------------------------------
  // 1. 画面状態 ＆ 定数定義
  // ---------------------------------------------------------
  let mainSubTab = "feed";       // 'feed' | 'makers'
  let feedMode = "tweet";        // 'tweet' | 'blog'
  let makerMode = "list";        // 'list' | 'map'

  let feedSearchOpen = false;
  let feedQuery = "";
  let feedCategory = "all";      // 'all' | 'none' | 'want' | 'trouble' | 'idea' | 'report' | 'daily' | 'blog'
  let feedTag = "";

  let makerFilterOpen = false;
  let makerQuery = "";
  let makerArea = "all";         // 'all' | '北河内' | '大阪' | '京都' | ...
  let makerRole = "all";         // 'all' | 'farm' | 'factory' | 'design' | 'shop' | 'craft'
  let selectedMakerId = "";

  const FEED_CATS = Object.freeze([
    { id: "all",     label: "すべて" },
    { id: "want",    label: "ほしい" },
    { id: "trouble", label: "困りごと" },
    { id: "idea",    label: "ひらめき" },
    { id: "report",  label: "試作レポ" },
    { id: "daily",   label: "日常" },
    { id: "blog",    label: "ブログ" },
    { id: "none",    label: "カテゴリなし" }
  ]);

  const ROLE_META = Object.freeze({
    farm:    { label: "農家・一次産業", color: "#2F855A", mark: "農" },
    factory: { label: "加工・工房",     color: "#E06D1F", mark: "工" },
    design:  { label: "デザイン・印刷", color: "#7C3AED", mark: "デ" },
    shop:    { label: "販売・カフェ",   color: "#C2410C", mark: "店" },
    craft:   { label: "つくり手・特技", color: "#3D5245", mark: "技" }
  });

  // 市町村代表座標（約100m丸め・プライバシー保護）
  const AREA_COORDS = Object.freeze({
    "枚方": [34.814, 135.650],
    "寝屋川": [34.766, 135.628],
    "交野": [34.788, 135.680],
    "高槻": [34.848, 135.617],
    "東大阪": [34.679, 135.601],
    "守口": [34.737, 135.564],
    "門真": [34.739, 135.587],
    "四條畷": [34.739, 135.639],
    "大東": [34.712, 135.623],
    "大阪": [34.694, 135.502],
    "京田辺": [34.815, 135.768],
    "宇治": [34.884, 135.800],
    "八幡": [34.876, 135.708],
    "京都": [35.012, 135.768],
    "神戸": [34.690, 135.196],
    "兵庫": [34.691, 135.183],
    "奈良": [34.685, 135.833],
    "滋賀": [35.004, 135.869]
  });

  const AREA_PRESETS = Object.freeze([
    { id: "all",   label: "すべての地域" },
    { id: "北河内", label: "北河内（枚方・寝屋川・交野）" },
    { id: "大阪",   label: "大阪府" },
    { id: "京都",   label: "京都府" }
  ]);

  function safeImgSrc(url) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    if (/^data:image\/(webp|png|jpeg|svg\+xml);/i.test(raw)) return raw;
    return SEC.sanitizeUrl(raw);
  }

  function resolveApproxLatLng(maker) {
    if (typeof maker.lat === "number" && typeof maker.lng === "number") {
      return [Math.round(maker.lat * 1000) / 1000, Math.round(maker.lng * 1000) / 1000];
    }
    const text = String(maker.area || "");
    const keys = Object.keys(AREA_COORDS).sort((a, b) => b.length - a.length);
    for (const k of keys) {
      if (text.includes(k)) return AREA_COORDS[k];
    }
    return null;
  }

  function matchesAreaPreset(areaText, preset) {
    if (preset === "all") return true;
    const raw = String(areaText || "");
    if (preset === "北河内") {
      return /枚方|寝屋川|交野|守口|門真|大東|四條畷|北河内/.test(raw);
    }
    return raw.includes(preset);
  }

  // 本文内の #ハッシュタグ だけ安全なボタンへ変換（XSS防止のため先に全エスケープ）
  function renderTextWithHashtags(text) {
    const escaped = SEC.escapeHtml(text || "");
    return escaped.replace(/#([^\s#、。,.!！?？&lt;&gt;&quot;&#39;]+)/g, (full, tag) => {
      return `<button type="button" class="comm-hashtag" data-pick-tag="${tag}">#${tag}</button>`;
    });
  }

  // ブログ本文の「## 見出し」を安全に構造化
  function renderBlogBodyHtml(body) {
    const lines = String(body || "").split(/\r?\n/);
    const blocks = [];
    let buf = [];
    const flushBuf = () => {
      if (!buf.length) return;
      blocks.push(`<p>${renderTextWithHashtags(buf.join("\n"))}</p>`);
      buf = [];
    };
    lines.forEach((line) => {
      const trimmed = line.trim();
      if (trimmed.startsWith("## ")) {
        flushBuf();
        blocks.push(`<h3>${SEC.escapeHtml(trimmed.slice(3).trim())}</h3>`);
      } else if (!trimmed) {
        flushBuf();
      } else {
        buf.push(line);
      }
    });
    flushBuf();
    return blocks.join("");
  }

  // ---------------------------------------------------------
  // 2. Leaflet 遅延ローダー（マップ初回タップ時のみ読み込み）
  // ---------------------------------------------------------
  let leafletLoadPromise = null;
  let leafletMap = null;
  let mapMarkers = [];

  function destroyMap() {
    if (leafletMap) {
      try { leafletMap.remove(); } catch {}
      leafletMap = null;
    }
    mapMarkers = [];
  }

  function ensureLeafletLoaded() {
    if (typeof window.L !== "undefined") return Promise.resolve(true);
    if (!navigator.onLine) return Promise.resolve(false);
    if (leafletLoadPromise) return leafletLoadPromise;

    leafletLoadPromise = new Promise((resolve) => {
      let settled = false;
      const done = (ok) => {
        if (settled) return;
        settled = true;
        if (!ok) leafletLoadPromise = null;
        resolve(ok);
      };

      if (!document.getElementById("enjoyLeafletCss")) {
        const link = document.createElement("link");
        link.id = "enjoyLeafletCss";
        link.rel = "stylesheet";
        link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
        document.head.appendChild(link);
      }

      const script = document.createElement("script");
      script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
      script.async = true;
      script.onload = () => done(typeof window.L !== "undefined");
      script.onerror = () => done(false);
      document.head.appendChild(script);

      setTimeout(() => done(typeof window.L !== "undefined"), 6000);
    });

    return leafletLoadPromise;
  }

  // ---------------------------------------------------------
  // 3. フィルタロジック（つぶやき / ブログ / つくり手）
  // ---------------------------------------------------------
  function collectPopularTags(tweets, blogs) {
    const counts = new Map();
    [...(tweets || []), ...(blogs || [])].forEach((item) => {
      (item.tags || []).forEach((t) => {
        counts.set(t, (counts.get(t) || 0) + 1);
      });
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12)
      .map(([tag]) => tag);
  }

  function filterTweets(list) {
    const q = feedQuery.trim().toLowerCase();
    return (list || []).filter((t) => {
      if (feedCategory !== "all" && (t.category || "none") !== feedCategory) return false;
      if (feedTag && !(t.tags || []).includes(feedTag)) return false;
      if (q) {
        const blob = `${t.authorName} ${t.authorArea} ${t.categoryLabel} ${t.body} ${t.linkedBlogTitle} ${(t.tags || []).join(" ")}`.toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });
  }

  function filterBlogs(list) {
    const q = feedQuery.trim().toLowerCase();
    return (list || []).filter((b) => {
      if (feedTag && !(b.tags || []).includes(feedTag)) return false;
      if (q) {
        const blob = `${b.authorName} ${b.authorArea} ${b.category} ${b.title} ${b.body} ${(b.tags || []).join(" ")}`.toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });
  }

  function filterMakers(list) {
    const q = makerQuery.trim().toLowerCase();
    return (list || []).filter((m) => {
      if (!matchesAreaPreset(m.area, makerArea)) return false;
      if (makerRole !== "all" && (m.role || "craft") !== makerRole) return false;
      if (q) {
        const blob = `${m.name} ${m.area} ${m.roleLabel} ${m.bio} ${m.lookingFor || ""} ${(m.tags || []).join(" ")}`.toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });
  }

  function countFeedFilters() {
    let n = 0;
    if (feedQuery.trim()) n += 1;
    if (feedMode === "tweet" && feedCategory !== "all") n += 1;
    if (feedTag) n += 1;
    return n;
  }

  function countMakerFilters() {
    let n = 0;
    if (makerQuery.trim()) n += 1;
    if (makerArea !== "all") n += 1;
    if (makerRole !== "all") n += 1;
    return n;
  }

  // ---------------------------------------------------------
  // 4. UIビルダー：つぶやき ＆ ブログ
  // ---------------------------------------------------------
  function buildFeedToolbar(activeCnt) {
    return `
      <div class="comm-toolbar">
        <div class="comm-seg" role="tablist" aria-label="投稿タイプ切替">
          <button type="button" class="comm-seg-btn ${feedMode === "tweet" ? "active" : ""}" data-feed-mode="tweet">つぶやき</button>
          <button type="button" class="comm-seg-btn ${feedMode === "blog" ? "active" : ""}" data-feed-mode="blog">ブログ</button>
        </div>

        <div class="comm-tool-right">
          <button type="button" class="comm-tool-icon-btn ${feedSearchOpen || activeCnt > 0 ? "is-active" : ""}" id="commToggleFeedSearch" aria-expanded="${feedSearchOpen ? "true" : "false"}">
            <span>🔍</span>
            ${activeCnt > 0 ? `<span class="comm-tool-cnt">${activeCnt}</span>` : ""}
          </button>
          <button type="button" class="comm-post-btn" id="commOpenPostBtn">＋ 投稿</button>
        </div>
      </div>
    `;
  }

  function buildFeedSearchPanel(popularTags) {
    if (!feedSearchOpen) return "";
    return `
      <div class="comm-search-panel">
        <div class="comm-search-row">
          <input id="commFeedQueryIn" class="field-input" type="search" value="${SEC.escapeHtml(feedQuery)}" placeholder="キーワード・地域・#タグで探す" autocomplete="off" />
          <button type="button" class="btn btn-primary btn-sm" id="commFeedSearchApply">検索</button>
        </div>

        ${
          feedMode === "tweet"
            ? `
          <div>
            <div class="muted-text" style="margin-bottom:5px;font-weight:800;">カテゴリ</div>
            <div class="comm-chip-group">
              ${FEED_CATS.map(
                (c) => `<button type="button" class="comm-chip ${feedCategory === c.id ? "active" : ""}" data-feed-cat="${c.id}">${SEC.escapeHtml(c.label)}</button>`
              ).join("")}
            </div>
          </div>
        `
            : ""
        }

        ${
          popularTags.length
            ? `
          <div>
            <div class="muted-text" style="margin-bottom:5px;font-weight:800;">ハッシュタグ</div>
            <div class="comm-chip-group">
              ${popularTags
                .map(
                  (t) => `<button type="button" class="comm-chip is-tag ${feedTag === t ? "active" : ""}" data-pick-tag="${SEC.escapeHtml(t)}">#${SEC.escapeHtml(t)}</button>`
                )
                .join("")}
            </div>
          </div>
        `
            : ""
        }
      </div>
    `;
  }

  function buildFeedActivePills() {
    const pills = [];
    if (feedQuery.trim()) pills.push({ key: "query", label: `「${feedQuery.trim()}」` });
    if (feedMode === "tweet" && feedCategory !== "all") {
      const cat = FEED_CATS.find((c) => c.id === feedCategory);
      if (cat) pills.push({ key: "cat", label: cat.label });
    }
    if (feedTag) pills.push({ key: "tag", label: `#${feedTag}` });
    if (!pills.length) return "";

    return `
      <div class="comm-active-pills">
        ${pills
          .map(
            (p) => `<button type="button" class="comm-active-pill" data-clear-feed="${p.key}">${SEC.escapeHtml(p.label)} ✕</button>`
          )
          .join("")}
        <button type="button" class="comm-active-pill is-clear" data-clear-feed="all">すべて解除</button>
      </div>
    `;
  }

  function buildTweetsListHtml(tweets, likedIds, seededIds) {
    if (!tweets.length) {
      return `
        <div class="home-empty-card">
          <p style="margin:0;font-weight:800;">該当するつぶやきがまだありません</p>
          <p class="muted-text" style="margin:0;">カテゴリなしでも気軽に投稿できます。試作のメモや「ほしい」を話してみましょう。</p>
          <button type="button" class="btn btn-primary btn-sm" id="commEmptyPostBtn">最初のつぶやきを書く</button>
        </div>
      `;
    }

    return `
      <div class="comm-feed-list">
        ${tweets
          .map((t) => {
            const ava = safeImgSrc(t.authorAvatar);
            const photo = safeImgSrc(t.photoUrl);
            const thumb = safeImgSrc(t.linkedBlogThumb);
            const isLiked = likedIds.includes(t.id);
            const isSeeded = seededIds.includes(t.id);
            const cmCount = Array.isArray(t.comments) ? t.comments.length : 0;

            return `
              <article class="comm-tweet-card">
                <div class="comm-author-row">
                  <div class="comm-author-left">
                    <div class="comm-avatar">
                      ${ava ? `<img src="${SEC.escapeHtml(ava)}" alt="" loading="lazy" />` : SEC.escapeHtml((t.authorName || "M").slice(0, 1))}
                    </div>
                    <div style="min-width:0;">
                      <div class="comm-author-name">${SEC.escapeHtml(t.authorName || "メンバー")}</div>
                      <div class="comm-author-meta">${SEC.escapeHtml(t.authorArea || "エリア未設定")} ・ ${SEC.escapeHtml(t.time || "")}</div>
                    </div>
                  </div>
                  ${t.categoryLabel ? `<span class="comm-cat-badge">${SEC.escapeHtml(t.categoryLabel)}</span>` : ""}
                </div>

                <p class="comm-tweet-body">${renderTextWithHashtags(t.body || "")}</p>

                ${
                  t.linkedBlogId
                    ? `
                  <button type="button" class="comm-linked-blog" data-open-blog="${SEC.escapeHtml(t.linkedBlogId)}">
                    <div class="comm-linked-blog-left">
                      ${thumb ? `<img class="comm-linked-blog-thumb" src="${SEC.escapeHtml(thumb)}" alt="" loading="lazy" />` : `<div class="comm-linked-blog-thumb" style="display:grid;place-items:center;">📝</div>`}
                      <div style="min-width:0;">
                        <div class="muted-text" style="font-size:10.5px;font-weight:800;">ブログ記事を読む</div>
                        <div class="comm-linked-blog-title">${SEC.escapeHtml(t.linkedBlogTitle || "ブログを開く")}</div>
                      </div>
                    </div>
                    <span style="color:var(--accent);font-weight:900;font-size:13px;">➔</span>
                  </button>
                `
                    : ""
                }

                ${photo ? `<img class="comm-tweet-photo" src="${SEC.escapeHtml(photo)}" alt="添付写真" loading="lazy" />` : ""}

                <div class="comm-tweet-actions">
                  <button type="button" class="comm-act-btn ${isLiked ? "is-on" : ""}" data-react-like="${SEC.escapeHtml(t.id)}">
                    ${isLiked ? "♥" : "♡"} 応援 ${Number(t.likes || 0)}
                  </button>
                  <button type="button" class="comm-act-btn ${isSeeded ? "is-on" : ""}" data-react-seed="${SEC.escapeHtml(t.id)}">
                    🌱 種にする ${Number(t.seeds || 0)}
                  </button>
                  <button type="button" class="comm-act-btn" data-open-comments="${SEC.escapeHtml(t.id)}">
                    💬 ${cmCount}
                  </button>
                </div>
              </article>
            `;
          })
          .join("")}
      </div>
    `;
  }

  function buildBlogsListHtml(blogs) {
    if (!blogs.length) {
      return `
        <div class="home-empty-card">
          <p style="margin:0;font-weight:800;">まだブログ記事がありません</p>
          <p class="muted-text" style="margin:0;">農園日記や試作ストーリーを投稿すると、つぶやきにも自動で1行お知らせが流れます。</p>
          <button type="button" class="btn btn-primary btn-sm" id="commEmptyBlogBtn">最初のブログを書く</button>
        </div>
      `;
    }

    return `
      <div class="comm-feed-list">
        ${blogs
          .map((b) => {
            const cover = safeImgSrc(b.coverUrl);
            const excerpt = String(b.body || "").replace(/^##\s+/gm, "").replace(/\n+/g, " ").slice(0, 96);
            return `
              <button type="button" class="comm-blog-card" data-open-blog="${SEC.escapeHtml(b.id)}">
                ${cover ? `<img class="comm-blog-cover" src="${SEC.escapeHtml(cover)}" alt="${SEC.escapeHtml(b.title)}" loading="lazy" />` : ""}
                <div class="comm-blog-body">
                  <div class="comm-author-row">
                    <span class="comm-cat-badge">${SEC.escapeHtml(b.category || "ブログ")}</span>
                    <span class="muted-text">${SEC.escapeHtml(b.time || "")}</span>
                  </div>
                  <h3 class="comm-blog-title">${SEC.escapeHtml(b.title)}</h3>
                  <p class="comm-blog-excerpt">${SEC.escapeHtml(excerpt)}</p>
                  <div class="comm-author-meta">${SEC.escapeHtml(b.authorName || "メンバー")} ・ ${SEC.escapeHtml(b.authorArea || "")}</div>
                </div>
              </button>
            `;
          })
          .join("")}
      </div>
    `;
  }

  // ---------------------------------------------------------
  // 5. UIビルダー：地域のつくり手（2列リスト ⇄ 淡色ワイドマップ）
  // ---------------------------------------------------------
  function buildMakerToolbar(activeCnt) {
    return `
      <div class="comm-toolbar">
        <div class="comm-seg" role="tablist" aria-label="表示切替">
          <button type="button" class="comm-seg-btn ${makerMode === "list" ? "active" : ""}" data-maker-mode="list">リスト</button>
          <button type="button" class="comm-seg-btn ${makerMode === "map" ? "active" : ""}" data-maker-mode="map">マップ</button>
        </div>

        <button type="button" class="comm-tool-icon-btn ${makerFilterOpen || activeCnt > 0 ? "is-active" : ""}" id="commToggleMakerFilter" aria-expanded="${makerFilterOpen ? "true" : "false"}">
          <span>🔍 絞り込み</span>
          ${activeCnt > 0 ? `<span class="comm-tool-cnt">${activeCnt}</span>` : ""}
        </button>
      </div>
    `;
  }

  function buildMakerFilterPanel() {
    if (!makerFilterOpen) return "";
    return `
      <div class="comm-search-panel">
        <div class="comm-search-row">
          <input id="commMakerQueryIn" class="field-input" type="search" value="${SEC.escapeHtml(makerQuery)}" placeholder="名前・得意なこと・素材（例：小ロット、みかん）" autocomplete="off" />
          <button type="button" class="btn btn-primary btn-sm" id="commMakerSearchApply">適用</button>
        </div>

        <div>
          <div class="muted-text" style="margin-bottom:5px;font-weight:800;">エリア</div>
          <div class="comm-chip-group">
            ${AREA_PRESETS.map(
              (a) => `<button type="button" class="comm-chip ${makerArea === a.id ? "active" : ""}" data-maker-area="${SEC.escapeHtml(a.id)}">${SEC.escapeHtml(a.label)}</button>`
            ).join("")}
          </div>
        </div>

        <div>
          <div class="muted-text" style="margin-bottom:5px;font-weight:800;">職種・役割</div>
          <div class="comm-chip-group">
            <button type="button" class="comm-chip ${makerRole === "all" ? "active" : ""}" data-maker-role="all">すべて</button>
            ${Object.entries(ROLE_META)
              .map(
                ([k, v]) => `<button type="button" class="comm-chip ${makerRole === k ? "active" : ""}" data-maker-role="${k}">${SEC.escapeHtml(v.label)}</button>`
              )
              .join("")}
          </div>
        </div>
      </div>
    `;
  }

  function buildMakerActivePills() {
    const pills = [];
    if (makerQuery.trim()) pills.push({ key: "query", label: `「${makerQuery.trim()}」` });
    if (makerArea !== "all") pills.push({ key: "area", label: `📍 ${makerArea}` });
    if (makerRole !== "all" && ROLE_META[makerRole]) pills.push({ key: "role", label: ROLE_META[makerRole].label });
    if (!pills.length) return "";

    return `
      <div class="comm-active-pills">
        ${pills
          .map(
            (p) => `<button type="button" class="comm-active-pill" data-clear-maker="${p.key}">${SEC.escapeHtml(p.label)} ✕</button>`
          )
          .join("")}
        <button type="button" class="comm-active-pill is-clear" data-clear-maker="all">すべて解除</button>
      </div>
    `;
  }

  function buildMakersListHtml(makers, likedMakerIds) {
    if (!makers.length) {
      return `
        <div class="home-empty-card">
          <p style="margin:0;font-weight:800;">条件に合うつくり手が見つかりません</p>
          <p class="muted-text" style="margin:0;">エリアや職種の絞り込みを広げると他の地域のメンバーも表示されます。</p>
          ${countMakerFilters() > 0 ? `<button type="button" class="btn btn-soft btn-sm" data-clear-maker="all">絞り込みをリセット</button>` : ""}
        </div>
      `;
    }

    return `
      <div class="comm-maker-grid">
        ${makers
          .map((m) => {
            const cover = safeImgSrc(m.coverUrl || m.avatarUrl);
            const liked = likedMakerIds.includes(m.id);
            const roleInfo = ROLE_META[m.role] || ROLE_META.craft;
            return `
              <article class="comm-maker-card" data-open-maker="${SEC.escapeHtml(m.id)}">
                <div class="comm-maker-media">
                  ${cover ? `<img src="${SEC.escapeHtml(cover)}" alt="${SEC.escapeHtml(m.name)}" loading="lazy" />` : `<div style="width:100%;height:100%;display:grid;place-items:center;color:var(--ink-sub);font-weight:800;">${SEC.escapeHtml((m.name || "M").slice(0, 2))}</div>`}
                  <span class="comm-maker-area-pill">${SEC.escapeHtml(m.area || "エリア未設定")}</span>
                  <button type="button" class="comm-maker-like-btn ${liked ? "is-liked" : ""}" data-like-maker="${SEC.escapeHtml(m.id)}" aria-label="応援する">${liked ? "♥" : "♡"}</button>
                </div>
                <div class="comm-maker-info">
                  <div class="comm-maker-name">${SEC.escapeHtml(m.name)}</div>
                  <div class="comm-maker-tags">
                    <span class="comm-maker-tag">${SEC.escapeHtml(m.roleLabel || roleInfo.label)}</span>
                    ${m.mapVisible === false ? `<span class="comm-maker-tag is-nomap">地図非掲載</span>` : ""}
                  </div>
                  <p class="comm-maker-bio">${SEC.escapeHtml(m.bio || "プロフィール準備中")}</p>
                </div>
              </article>
            `;
          })
          .join("")}
      </div>
    `;
  }

  function buildMapFloatCardHtml(maker, likedMakerIds) {
    if (!maker) return "";
    const img = safeImgSrc(maker.coverUrl || maker.avatarUrl);
    const liked = likedMakerIds.includes(maker.id);
    return `
      <div class="comm-map-float-card" id="commMapFloatCard">
        ${img ? `<img class="comm-map-float-img" src="${SEC.escapeHtml(img)}" alt="" />` : `<div class="comm-map-float-img" style="display:grid;place-items:center;font-weight:900;">${SEC.escapeHtml((maker.name || "M").slice(0, 2))}</div>`}
        <div class="comm-map-float-info">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <strong style="font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${SEC.escapeHtml(maker.name)}</strong>
            <button type="button" class="icon-btn" id="commMapFloatClose" style="width:26px;height:26px;font-size:12px;" aria-label="閉じる">✕</button>
          </div>
          <div class="muted-text" style="font-size:11.5px;">📍 ${SEC.escapeHtml(maker.area)} ・ ${SEC.escapeHtml(maker.roleLabel || "")}</div>
          <div class="comm-map-float-foot">
            <button type="button" class="btn btn-primary btn-sm" style="min-height:30px;padding:4px 11px;font-size:12px;" data-open-maker="${SEC.escapeHtml(maker.id)}">詳細を見る</button>
            <button type="button" class="btn btn-soft btn-sm" style="min-height:30px;padding:4px 11px;font-size:12px;" data-like-maker="${SEC.escapeHtml(maker.id)}">${liked ? "♥ 応援済" : "♡ 応援"}</button>
          </div>
        </div>
      </div>
    `;
  }

  // ---------------------------------------------------------
  // 6. マップ初期化（赤い血管線ゼロ＋下部フロートカード連動）
  // ---------------------------------------------------------
  async function mountCleanMap(container, makers, likedMakerIds) {
    destroyMap();
    const stage = container.querySelector("#commMapStage");
    const mapEl = container.querySelector("#commLeafletMap");
    if (!stage || !mapEl) return;

    // mapVisible === false は絶対に地図ピンに出さない（DATA_SCOPE プライバシー保護）
    const pinTargets = makers
      .filter((m) => m.mapVisible !== false)
      .map((m) => ({ maker: m, coords: resolveApproxLatLng(m) }))
      .filter((x) => Array.isArray(x.coords));

    const hiddenCount = makers.filter((m) => m.mapVisible === false).length;
    const statusPill = container.querySelector("#commMapStatusPill");
    if (statusPill) {
      statusPill.textContent = hiddenCount > 0
        ? `地図 ${pinTargets.length}件（非掲載 ${hiddenCount}件はリスト表示）`
        : `地図表示 ${pinTargets.length}件`;
    }

    const ok = await ensureLeafletLoaded();
    if (!ok || !document.body.contains(mapEl)) {
      // オフライン・読込失敗時は自動でエリア別リストへフォールバック
      stage.outerHTML = `
        <div class="card" style="text-align:center;">
          <p style="margin:0 0 6px;font-weight:800;">オフラインまたは通信弱のためリスト表示へ切り替えました</p>
          <p class="muted-text" style="margin:0 0 10px;">電波が戻ると淡色マップが表示されます。</p>
          ${buildMakersListHtml(makers, likedMakerIds)}
        </div>
      `;
      return;
    }

    const L = window.L;
    leafletMap = L.map(mapEl, {
      center: [34.790, 135.650], // 北河内（寝屋川・枚方）中心
      zoom: 11,
      minZoom: 5,
      maxZoom: 16,
      zoomControl: false,
      attributionControl: true
    });

    // ① 優先：国土地理院・淡色地図（APIキー不要・無料・file://でも本番でも即表示）
    let fallbackApplied = false;
    let errCount = 0;
    const gsiPale = L.tileLayer("https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">国土地理院</a>'
    }).addTo(leafletMap);

    // ② フォールバック：OpenStreetMap（万一の地理院障害時のみ自動切替）
    gsiPale.on("tileerror", () => {
      errCount += 1;
      if (!fallbackApplied && errCount >= 4 && leafletMap) {
        fallbackApplied = true;
        leafletMap.removeLayer(gsiPale);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 18,
          attribution: "&copy; OpenStreetMap contributors"
        }).addTo(leafletMap);
      }
    });

    const renderFloatSlot = () => {
      const slot = stage.querySelector("#commMapFloatSlot");
      if (!slot) return;
      const picked = pinTargets.find((x) => x.maker.id === selectedMakerId)?.maker || null;
      slot.innerHTML = buildMapFloatCardHtml(picked, likedMakerIds);

      slot.querySelector("#commMapFloatClose")?.addEventListener("click", () => {
        selectedMakerId = "";
        refreshPinIcons();
        renderFloatSlot();
      });
      slot.querySelector("[data-open-maker]")?.addEventListener("click", () => {
        if (picked) openMakerDetailModal(picked, likedMakerIds);
      });
      slot.querySelector("[data-like-maker]")?.addEventListener("click", () => {
        if (!picked) return;
        const res = STORE.toggleMakerLike(picked.id);
        SHELL.showToast(res.active ? `${picked.name}さんを応援しました` : "応援を解除しました");
        renderCommunity();
      });
    };

    const makeIcon = (maker, selected) => {
      const role = ROLE_META[maker.role] || ROLE_META.craft;
      return L.divIcon({
        className: "comm-pin-wrap",
        iconSize: [34, 34],
        iconAnchor: [17, 32],
        html: `<div class="comm-pin ${selected ? "is-selected" : ""}" style="--pin-color:${role.color};"><span>${SEC.escapeHtml(role.mark)}</span></div>`
      });
    };

    const refreshPinIcons = () => {
      mapMarkers.forEach((item) => {
        item.marker.setIcon(makeIcon(item.maker, item.maker.id === selectedMakerId));
      });
    };

    mapMarkers = pinTargets.map(({ maker, coords }) => {
      const marker = L.marker(coords, { icon: makeIcon(maker, maker.id === selectedMakerId) }).addTo(leafletMap);
      marker.on("click", () => {
        selectedMakerId = maker.id;
        refreshPinIcons();
        leafletMap.panTo(coords, { animate: true });
        renderFloatSlot();
      });
      return { maker, coords, marker };
    });

    leafletMap.on("click", () => {
      if (!selectedMakerId) return;
      selectedMakerId = "";
      refreshPinIcons();
      renderFloatSlot();
    });

    const fitAllPins = () => {
      if (!leafletMap) return;
      if (pinTargets.length >= 2) {
        const bounds = L.latLngBounds(pinTargets.map((x) => x.coords));
        leafletMap.fitBounds(bounds, { padding: [46, 46], maxZoom: 13 });
      } else if (pinTargets.length === 1) {
        leafletMap.setView(pinTargets[0].coords, 12);
      } else {
        leafletMap.setView([34.790, 135.650], 11);
      }
    };

    stage.querySelector("#commMapFitAllBtn")?.addEventListener("click", fitAllPins);
    stage.querySelector("#commMapGpsBtn")?.addEventListener("click", () => {
      if (!navigator.geolocation) {
        SHELL.showToast("位置情報が利用できません");
        return;
      }
      SHELL.showToast("現在地付近へ移動中...");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = Math.round(pos.coords.latitude * 1000) / 1000;
          const lng = Math.round(pos.coords.longitude * 1000) / 1000;
          leafletMap?.setView([lat, lng], 12, { animate: true });
        },
        () => SHELL.showToast("位置情報が許可されませんでした"),
        { timeout: 6000 }
      );
    });

    renderFloatSlot();
    setTimeout(() => {
      if (!leafletMap) return;
      leafletMap.invalidateSize();
      fitAllPins();
    }, 80);
  }

  // ---------------------------------------------------------
  // 7. モーダル群（投稿＆電波強度保護 / ブログ閲覧 / コメント / つくり手詳細）
  // ---------------------------------------------------------
  function buildNetworkBannerHtml() {
    const net = STORE.getNetworkStatus();
    const cls = net.level === "offline" ? "is-offline" : net.level === "weak" ? "is-weak" : "is-good";
    const icon = net.level === "offline" ? "📵" : net.level === "weak" ? "📶" : "🟢";
    return `
      <div class="comm-net-bar ${cls}" id="commComposerNetBar">
        <div>
          <div>${icon} ${SEC.escapeHtml(net.label)}</div>
          <div style="font-size:11px;font-weight:700;opacity:0.86;">${SEC.escapeHtml(net.detail)}</div>
        </div>
      </div>
    `;
  }

  function openPostComposerModal(initialKind) {
    const backup = STORE.getComposerBackup();
    let kind = backup?.kind || initialKind || feedMode;
    if (kind !== "blog") kind = "tweet";

    const renderComposer = () => {
      const curBackup = STORE.getComposerBackup();
      const titleVal = curBackup?.kind === kind ? (curBackup.title || "") : "";
      const bodyVal = curBackup?.kind === kind ? (curBackup.body || "") : "";
      const catVal = curBackup?.kind === kind ? (curBackup.category || "none") : "none";
      const net = STORE.getNetworkStatus();

      SHELL.openModal(
        kind === "blog" ? "ブログを書く（つぶやきへ1行自動連動）" : "つぶやきを投稿",
        `
          ${buildNetworkBannerHtml()}

          <div class="comm-seg" style="width:100%;display:grid;grid-template-columns:1fr 1fr;">
            <button type="button" class="comm-seg-btn ${kind === "tweet" ? "active" : ""}" data-comp-kind="tweet">つぶやき</button>
            <button type="button" class="comm-seg-btn ${kind === "blog" ? "active" : ""}" data-comp-kind="blog">ブログ記事</button>
          </div>

          ${
            kind === "blog"
              ? `
            <div>
              <label for="commBlogTitleIn" style="display:block;font-weight:800;margin-bottom:4px;">記事タイトル</label>
              <input id="commBlogTitleIn" class="field-input" type="text" maxlength="80" value="${SEC.escapeHtml(titleVal)}" placeholder="例：規格外みかん50kgがシロップになるまで" />
            </div>
            <div>
              <label for="commBlogCatIn" style="display:block;font-weight:800;margin-bottom:4px;">テーマ（任意）</label>
              <input id="commBlogCatIn" class="field-input" type="text" maxlength="20" value="${SEC.escapeHtml(catVal === "none" ? "" : catVal)}" placeholder="例：開発レポ、農園日記、マルシェ日記" />
            </div>
          `
              : `
            <div>
              <label for="commTweetCatSel" style="display:block;font-weight:800;margin-bottom:4px;">カテゴリ（つけなくてもOK）</label>
              <select id="commTweetCatSel" class="field-select">
                <option value="none" ${catVal === "none" ? "selected" : ""}>カテゴリなし</option>
                <option value="want" ${catVal === "want" ? "selected" : ""}>ほしい</option>
                <option value="trouble" ${catVal === "trouble" ? "selected" : ""}>困りごと</option>
                <option value="idea" ${catVal === "idea" ? "selected" : ""}>ひらめき</option>
                <option value="report" ${catVal === "report" ? "selected" : ""}>試作レポ</option>
                <option value="daily" ${catVal === "daily" ? "selected" : ""}>日常</option>
              </select>
            </div>
          `
          }

          <div>
            <label for="commBodyIn" style="display:block;font-weight:800;margin-bottom:4px;">
              ${kind === "blog" ? "本文（行頭に「## 見出し」で見出しになります・#タグ対応）" : "本文（#ハッシュタグ を入れると後から検索できます）"}
            </label>
            <textarea id="commBodyIn" class="field-textarea" rows="${kind === "blog" ? 7 : 4}" maxlength="${kind === "blog" ? 4000 : 1000}" placeholder="${kind === "blog" ? "## きっかけ\n試作のストーリーや写真を残しましょう #小ロット" : "いま考えていることや募集を書いてみましょう #北河内"}">${SEC.escapeHtml(bodyVal)}</textarea>
          </div>

          <div>
            <label for="commPhotoIn" style="display:block;font-weight:800;margin-bottom:4px;">写真（任意・自動でWebP軽量化＆EXIF位置情報除去）</label>
            <input id="commPhotoIn" class="field-input" type="file" accept="image/*" />
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <button type="button" class="btn btn-soft" id="commSaveDraftBtn">下書き保存</button>
            <button type="button" class="btn btn-primary" id="commPublishBtn">
              ${net.online ? "公開する" : "オフライン（下書きへ）"}
            </button>
          </div>
        `,
        (bodyEl) => {
          const readForm = () => ({
            kind,
            title: bodyEl.querySelector("#commBlogTitleIn")?.value || "",
            category:
              kind === "blog"
                ? bodyEl.querySelector("#commBlogCatIn")?.value || "ブログ"
                : bodyEl.querySelector("#commTweetCatSel")?.value || "none",
            body: bodyEl.querySelector("#commBodyIn")?.value || ""
          });

          // 入力するたびに端末へ自動退避（電波が弱い場所で落ちても消えない）
          const syncBackup = () => {
            const cur = readForm();
            if (cur.title || cur.body) STORE.saveComposerBackup(cur);
            else STORE.saveComposerBackup(null);
          };

          bodyEl.querySelectorAll("input[type='text'], textarea, select").forEach((el) => {
            el.addEventListener("input", syncBackup);
            el.addEventListener("change", syncBackup);
          });

          // 電波変化のリアルタイム反映
          const onNetChange = () => {
            const bar = bodyEl.querySelector("#commComposerNetBar");
            if (!bar || !document.body.contains(bar)) {
              window.removeEventListener("online", onNetChange);
              window.removeEventListener("offline", onNetChange);
              return;
            }
            bar.outerHTML = buildNetworkBannerHtml();
            const pubBtn = bodyEl.querySelector("#commPublishBtn");
            if (pubBtn) pubBtn.textContent = STORE.getNetworkStatus().online ? "公開する" : "オフライン（下書きへ）";
          };
          window.addEventListener("online", onNetChange);
          window.addEventListener("offline", onNetChange);

          bodyEl.querySelectorAll("[data-comp-kind]").forEach((btn) => {
            btn.addEventListener("click", () => {
              syncBackup();
              kind = btn.getAttribute("data-comp-kind") === "blog" ? "blog" : "tweet";
              renderComposer();
            });
          });

          bodyEl.querySelector("#commSaveDraftBtn")?.addEventListener("click", async () => {
            const form = readForm();
            const file = bodyEl.querySelector("#commPhotoIn")?.files?.[0];
            let photoUrl = "";
            if (file) {
              try {
                const { blob } = await SEC.convertImageToSafeWebP(file);
                photoUrl = await new Promise((res) => {
                  const r = new FileReader();
                  r.onload = () => res(String(r.result || ""));
                  r.readAsDataURL(blob);
                });
              } catch {}
            }
            const res = STORE.saveDraft({ ...form, photoUrl });
            if (res.ok) {
              STORE.saveComposerBackup(null);
              SHELL.closeModal();
              SHELL.showToast("下書きへ保存しました（ホームの「下書き」からいつでも再開できます）");
            } else {
              SHELL.showToast(res.error || "下書きを保存できませんでした");
            }
          });

          bodyEl.querySelector("#commPublishBtn")?.addEventListener("click", async () => {
            const form = readForm();
            const file = bodyEl.querySelector("#commPhotoIn")?.files?.[0] || null;
            const res =
              kind === "blog"
                ? await STORE.postCommunityBlog({ ...form, file })
                : await STORE.postCommunityTweet({ ...form, file });

            if (res.ok) {
              feedMode = kind;
              SHELL.closeModal();
              SHELL.showToast(
                kind === "blog"
                  ? "ブログを公開しました！つぶやきにも1行お知らせを紐づけました"
                  : "つぶやきを投稿しました！"
              );
              await renderCommunity();
            } else if (res.savedAsDraft) {
              SHELL.closeModal();
              SHELL.showToast(res.error);
            } else {
              SHELL.showToast(res.error || "投稿できませんでした");
            }
          });
        }
      );
    };

    renderComposer();
  }

  function openBlogReaderModal(blog) {
    if (!blog) return;
    const cover = safeImgSrc(blog.coverUrl);
    SHELL.openModal(
      blog.title || "ブログ記事",
      `
        <div class="comm-blog-reader">
          ${cover ? `<img src="${SEC.escapeHtml(cover)}" alt="" style="width:100%;border-radius:14px;display:block;border:1px solid var(--line);" />` : ""}
          <div class="comm-author-row">
            <span class="comm-cat-badge">${SEC.escapeHtml(blog.category || "ブログ")}</span>
            <span class="muted-text">${SEC.escapeHtml(blog.authorName)} ・ ${SEC.escapeHtml(blog.time || "")}</span>
          </div>
          ${renderBlogBodyHtml(blog.body)}
        </div>
      `,
      (bodyEl) => {
        bodyEl.querySelectorAll("[data-pick-tag]").forEach((btn) => {
          btn.addEventListener("click", () => {
            feedTag = btn.getAttribute("data-pick-tag") || "";
            mainSubTab = "feed";
            SHELL.closeModal();
            renderCommunity();
          });
        });
      }
    );
  }

  function openTweetCommentsModal(tweet) {
    if (!tweet) return;
    const comments = Array.isArray(tweet.comments) ? tweet.comments : [];
    SHELL.openModal(
      "コメント",
      `
        <div class="card" style="background:var(--surface-soft);">
          <div style="font-weight:900;font-size:13px;margin-bottom:4px;">${SEC.escapeHtml(tweet.authorName)}</div>
          <p class="comm-tweet-body" style="font-size:13px;">${SEC.escapeHtml(tweet.body)}</p>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;">
          ${
            comments.length
              ? comments
                  .map(
                    (c) => `
                    <div class="card" style="padding:10px 12px;">
                      <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:3px;">
                        <strong>${SEC.escapeHtml(c.author)}</strong>
                        <span class="muted-text">${SEC.escapeHtml(c.time || "")}</span>
                      </div>
                      <div style="font-size:13px;">${SEC.escapeHtml(c.body)}</div>
                    </div>
                  `
                  )
                  .join("")
              : `<div class="muted-text" style="text-align:center;padding:8px;">最初のコメントを送ってみましょう</div>`
          }
        </div>

        <div class="comm-search-row">
          <input id="commCommentIn" class="field-input" type="text" maxlength="300" placeholder="ひとことコメントを書く" />
          <button type="button" class="btn btn-primary btn-sm" id="commCommentSend">送信</button>
        </div>
      `,
      (bodyEl) => {
        bodyEl.querySelector("#commCommentSend")?.addEventListener("click", async () => {
          const val = bodyEl.querySelector("#commCommentIn")?.value || "";
          const res = STORE.addTweetComment(tweet.id, val);
          if (res.ok) {
            SHELL.closeModal();
            SHELL.showToast("コメントを送信しました");
            await renderCommunity();
          } else {
            SHELL.showToast(res.error || "送信できませんでした");
          }
        });
      }
    );
  }

  function openMakerDetailModal(maker, likedMakerIds) {
    if (!maker) return;
    const cover = safeImgSrc(maker.coverUrl || maker.avatarUrl);
    const liked = likedMakerIds.includes(maker.id);
    SHELL.openModal(
      maker.name || "つくり手プロフィール",
      `
        ${cover ? `<img src="${SEC.escapeHtml(cover)}" alt="" style="width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:14px;display:block;border:1px solid var(--line);" />` : ""}
        <div class="comm-author-row">
          <span class="comm-cat-badge">${SEC.escapeHtml(maker.roleLabel || "つくり手")}</span>
          <span class="muted-text">📍 ${SEC.escapeHtml(maker.area || "")}</span>
        </div>
        <p style="margin:0;line-height:1.65;">${SEC.escapeHtml(maker.bio || "")}</p>
        ${
          maker.lookingFor
            ? `<div class="card" style="padding:10px 12px;background:var(--surface-soft);"><strong style="font-size:12px;">探している相手・コラボ：</strong><div style="font-size:13px;margin-top:2px;">${SEC.escapeHtml(maker.lookingFor)}</div></div>`
            : ""
        }
        ${
          (maker.tags || []).length
            ? `<div class="comm-chip-group">${maker.tags.map((t) => `<span class="comm-maker-tag">#${SEC.escapeHtml(t)}</span>`).join("")}</div>`
            : ""
        }
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <button type="button" class="btn btn-soft" id="commMakerLikeModalBtn">${liked ? "♥ 応援済み" : "♡ 応援する"}</button>
          <button type="button" class="btn btn-primary" id="commMakerToLabBtn">enLAB を見る ➔</button>
        </div>
      `,
      (bodyEl) => {
        bodyEl.querySelector("#commMakerLikeModalBtn")?.addEventListener("click", async () => {
          const res = STORE.toggleMakerLike(maker.id);
          SHELL.closeModal();
          SHELL.showToast(res.active ? `${maker.name}さんを応援しました` : "応援を解除しました");
          await renderCommunity();
        });
        bodyEl.querySelector("#commMakerToLabBtn")?.addEventListener("click", () => {
          SHELL.closeModal();
          SHELL.switchTab("enlab");
        });
      }
    );
  }

  // ---------------------------------------------------------
  // 8. メイン描画 ＆ イベント結線
  // ---------------------------------------------------------
  async function renderCommunity() {
    const container = document.getElementById("view-community");
    if (!container) return;

    destroyMap();
    const data = await STORE.getCommunityData();
    const likedTweets = data.likedTweetIds || [];
    const seededTweets = data.seededTweetIds || [];
    const likedMakers = data.likedMakerIds || [];

    let bodyHtml = "";
    if (mainSubTab === "feed") {
      const popularTags = collectPopularTags(data.tweets, data.blogs);
      const visibleTweets = filterTweets(data.tweets);
      const visibleBlogs = filterBlogs(data.blogs);
      bodyHtml = `
        ${buildFeedToolbar(countFeedFilters())}
        ${buildFeedSearchPanel(popularTags)}
        ${buildFeedActivePills()}
        ${feedMode === "tweet" ? buildTweetsListHtml(visibleTweets, likedTweets, seededTweets) : buildBlogsListHtml(visibleBlogs)}
      `;
    } else {
      const visibleMakers = filterMakers(data.makers);
      bodyHtml = `
        ${buildMakerToolbar(countMakerFilters())}
        ${buildMakerFilterPanel()}
        ${buildMakerActivePills()}
        ${
          makerMode === "list"
            ? buildMakersListHtml(visibleMakers, likedMakers)
            : `
              <div class="comm-map-stage" id="commMapStage">
                <div id="commLeafletMap"></div>
                <div class="comm-map-top-left">
                  <span class="comm-map-status-pill" id="commMapStatusPill">地図を読み込み中...</span>
                </div>
                <div class="comm-map-top-right">
                  <button type="button" class="comm-map-ctrl-btn" id="commMapFitAllBtn">全体</button>
                  <button type="button" class="comm-map-ctrl-btn" id="commMapGpsBtn">📍 現在地</button>
                </div>
                <div id="commMapFloatSlot"></div>
              </div>
            `
        }
      `;
    }

    container.innerHTML = `
      <div class="comm-wrap">
        <div class="comm-tabs" role="tablist" aria-label="みんなタブ">
          <button type="button" role="tab" class="comm-tab ${mainSubTab === "feed" ? "active" : ""}" data-comm-tab="feed" aria-selected="${mainSubTab === "feed" ? "true" : "false"}">つぶやき</button>
          <button type="button" role="tab" class="comm-tab ${mainSubTab === "makers" ? "active" : ""}" data-comm-tab="makers" aria-selected="${mainSubTab === "makers" ? "true" : "false"}">地域のつくり手</button>
        </div>
        ${bodyHtml}
      </div>
    `;

    // 1階層目タブ切替
    container.querySelectorAll("[data-comm-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        mainSubTab = btn.getAttribute("data-comm-tab") === "makers" ? "makers" : "feed";
        renderCommunity();
      });
    });

    if (mainSubTab === "feed") {
      container.querySelectorAll("[data-feed-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          feedMode = btn.getAttribute("data-feed-mode") === "blog" ? "blog" : "tweet";
          renderCommunity();
        });
      });

      container.querySelector("#commToggleFeedSearch")?.addEventListener("click", () => {
        feedSearchOpen = !feedSearchOpen;
        renderCommunity();
      });

      const qIn = container.querySelector("#commFeedQueryIn");
      container.querySelector("#commFeedSearchApply")?.addEventListener("click", () => {
        feedQuery = qIn?.value || "";
        renderCommunity();
      });
      qIn?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          feedQuery = qIn.value || "";
          renderCommunity();
        }
      });

      container.querySelectorAll("[data-feed-cat]").forEach((btn) => {
        btn.addEventListener("click", () => {
          feedCategory = btn.getAttribute("data-feed-cat") || "all";
          renderCommunity();
        });
      });

      container.querySelectorAll("[data-pick-tag]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const picked = btn.getAttribute("data-pick-tag") || "";
          feedTag = feedTag === picked ? "" : picked;
          renderCommunity();
        });
      });

      container.querySelectorAll("[data-clear-feed]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const k = btn.getAttribute("data-clear-feed");
          if (k === "all" || k === "query") feedQuery = "";
          if (k === "all" || k === "cat") feedCategory = "all";
          if (k === "all" || k === "tag") feedTag = "";
          renderCommunity();
        });
      });

      container.querySelector("#commOpenPostBtn")?.addEventListener("click", () => openPostComposerModal(feedMode));
      container.querySelector("#commEmptyPostBtn")?.addEventListener("click", () => openPostComposerModal("tweet"));
      container.querySelector("#commEmptyBlogBtn")?.addEventListener("click", () => openPostComposerModal("blog"));

      container.querySelectorAll("[data-open-blog]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-open-blog");
          const found = (data.blogs || []).find((b) => b.id === id);
          if (found) openBlogReaderModal(found);
          else SHELL.showToast("ブログ記事が見つかりませんでした");
        });
      });

      container.querySelectorAll("[data-react-like]").forEach((btn) => {
        btn.addEventListener("click", () => {
          STORE.toggleTweetReaction(btn.getAttribute("data-react-like"), "like");
          renderCommunity();
        });
      });
      container.querySelectorAll("[data-react-seed]").forEach((btn) => {
        btn.addEventListener("click", () => {
          STORE.toggleTweetReaction(btn.getAttribute("data-react-seed"), "seed");
          renderCommunity();
        });
      });
      container.querySelectorAll("[data-open-comments]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-open-comments");
          const found = (data.tweets || []).find((t) => t.id === id);
          if (found) openTweetCommentsModal(found);
        });
      });
    } else {
      const visibleMakers = filterMakers(data.makers);

      container.querySelectorAll("[data-maker-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          makerMode = btn.getAttribute("data-maker-mode") === "map" ? "map" : "list";
          renderCommunity();
        });
      });

      container.querySelector("#commToggleMakerFilter")?.addEventListener("click", () => {
        makerFilterOpen = !makerFilterOpen;
        renderCommunity();
      });

      const mqIn = container.querySelector("#commMakerQueryIn");
      container.querySelector("#commMakerSearchApply")?.addEventListener("click", () => {
        makerQuery = mqIn?.value || "";
        renderCommunity();
      });
      mqIn?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          makerQuery = mqIn.value || "";
          renderCommunity();
        }
      });

      container.querySelectorAll("[data-maker-area]").forEach((btn) => {
        btn.addEventListener("click", () => {
          makerArea = btn.getAttribute("data-maker-area") || "all";
          renderCommunity();
        });
      });

      container.querySelectorAll("[data-maker-role]").forEach((btn) => {
        btn.addEventListener("click", () => {
          makerRole = btn.getAttribute("data-maker-role") || "all";
          renderCommunity();
        });
      });

      container.querySelectorAll("[data-clear-maker]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const k = btn.getAttribute("data-clear-maker");
          if (k === "all" || k === "query") makerQuery = "";
          if (k === "all" || k === "area") makerArea = "all";
          if (k === "all" || k === "role") makerRole = "all";
          renderCommunity();
        });
      });

      container.querySelectorAll("[data-like-maker]").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const id = btn.getAttribute("data-like-maker");
          const res = STORE.toggleMakerLike(id);
          SHELL.showToast(res.active ? "応援を送りました！" : "応援を解除しました");
          renderCommunity();
        });
      });

      container.querySelectorAll("[data-open-maker]").forEach((el) => {
        el.addEventListener("click", () => {
          const id = el.getAttribute("data-open-maker");
          const found = (data.makers || []).find((m) => m.id === id);
          if (found) openMakerDetailModal(found, likedMakers);
        });
      });

      if (makerMode === "map") {
        await mountCleanMap(container, visibleMakers, likedMakers);
      }
    }
  }

  SHELL.registerViewRenderer("community", renderCommunity);
})();