/* =========================================================
   EN•joy Base Common Store (js/base_common_store.js)
   ・全画面唯一のDB窓口（window.ENJOY_STORE）
   ・本番モード：Supabase + Cloudflare R2 + IndexedDB(3ストア) + 許可localStorage
   ・デモモード：window.ENJOY_DEMO_DB（仮想メモリDB・本番DB/localStorage汚染ゼロ）
   ・通常リセット時は sb-* ログイン認証キーを保護、ログアウト時は機密IDBを即消去
   ========================================================= */

(function () {
  "use strict";

  const CFG = window.ENJOY_CONFIG;
  const ENV = window.ENJOY_ENV;
  const SEC = window.ENJOY_SECURITY;

  if (!CFG || !ENV || !SEC) {
    console.error("[EN•joy] config / security が先に読み込まれていません");
    return;
  }

  // ---------------------------------------------------------
  // 1. Supabase クライアント初期化（本番モード時のみ）
  // ---------------------------------------------------------
  let sbClient = null;
  function getSupabase() {
    if (ENV.isDemoMode()) return null;
    if (sbClient) return sbClient;
    if (window.supabase && typeof window.supabase.createClient === "function") {
      sbClient = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true
        }
      });
    }
    return sbClient;
  }

  // ---------------------------------------------------------
  // 2. Layer 3: IndexedDB ラッパー（3ストア厳密分離）
  // ---------------------------------------------------------
  const IDB_STORES = CFG.IDB.STORES;

  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(CFG.IDB.NAME, CFG.IDB.VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        Object.values(IDB_STORES).forEach((name) => {
          if (!db.objectStoreNames.contains(name)) {
            db.createObjectStore(name);
          }
        });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbGet(storeName, key) {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, "readonly");
        const req = tx.objectStore(storeName).get(key);
        req.onsuccess = () => resolve(req.result ?? null);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return null;
    }
  }

  async function idbSet(storeName, key, val) {
    try {
      const db = await openDB();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, "readwrite");
        tx.objectStore(storeName).put(val, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      return false;
    }
  }

  async function idbDelete(storeName, key) {
    try {
      const db = await openDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(storeName, "readwrite");
        tx.objectStore(storeName).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch {
      return false;
    }
  }

  async function idbClear(storeName) {
    try {
      const db = await openDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(storeName, "readwrite");
        tx.objectStore(storeName).clear();
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch {
      return false;
    }
  }

  // ---------------------------------------------------------
  // 3. R2 静的データ 3層キャッシュ同期（version.json ハッシュ比較）
  // ---------------------------------------------------------
  let _memStaticResult = null;
  let _staticSyncInFlight = null;

  async function syncStaticData(options = {}) {
    if (ENV.isDemoMode()) {
      return { data: {}, updated: false, offline: false, demo: true };
    }
    const force = Boolean(options.force);
    if (!force && _memStaticResult) return _memStaticResult;
    if (!force && _staticSyncInFlight) return _staticSyncInFlight;

    _staticSyncInFlight = (async () => {
      const base = CFG.R2_PUBLIC_BASE_URL.replace(/\/$/, "");
      const localVer = await idbGet(IDB_STORES.STATIC, "__version_manifest__");

      const currentData = {
        seasonal: await idbGet(IDB_STORES.STATIC, "enjoy_seasonal_master"),
        recipesIndex:
          (await idbGet(IDB_STORES.STATIC, "recipes_index")) ||
          (await idbGet(IDB_STORES.STATIC, "enjoy_recipes_db")),
        dailyFeed: await idbGet(IDB_STORES.STATIC, "enjoy_daily_feed")
      };

      if (!navigator.onLine) {
        _memStaticResult = { data: currentData, updated: false, offline: true };
        return _memStaticResult;
      }

      try {
        const res = await fetch(
          `${base}/version.json?t=${Math.floor(Date.now() / 60000)}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error(`version.json HTTP ${res.status}`);
        const remoteVer = await res.json();

        const hasCore = Boolean(currentData.seasonal || currentData.dailyFeed);
        if (!force && localVer && localVer.version === remoteVer.version && hasCore) {
          _memStaticResult = { data: currentData, updated: false, offline: false };
          return _memStaticResult;
        }

        const targets = [
          { keys: ["enjoy_seasonal_master"], storeKey: "enjoy_seasonal_master", prop: "seasonal" },
          { keys: ["recipes_index", "enjoy_recipes_db"], storeKey: "recipes_index", prop: "recipesIndex" },
          { keys: ["enjoy_daily_feed"], storeKey: "enjoy_daily_feed", prop: "dailyFeed" }
        ];

        await Promise.all(
          targets.map(async ({ keys, storeKey, prop }) => {
            const matchedKey = keys.find((k) => remoteVer.files?.[k]);
            if (!matchedKey) return;
            const fileMeta = remoteVer.files[matchedKey];
            const prevHash = localVer?.files?.[matchedKey]?.hash;
            if (!force && prevHash === fileMeta.hash && currentData[prop]) return;

            const fileUrl = fileMeta.url || `${base}/${fileMeta.path}`;
            const fRes = await fetch(
              `${fileUrl}?h=${encodeURIComponent(fileMeta.hash || Date.now())}`,
              { cache: "no-store" }
            );
            if (!fRes.ok) throw new Error(`${matchedKey} HTTP ${fRes.status}`);
            const json = await fRes.json();
            await idbSet(IDB_STORES.STATIC, storeKey, json);
            currentData[prop] = json;
          })
        );

        await idbSet(IDB_STORES.STATIC, "__version_manifest__", remoteVer);
        _memStaticResult = { data: currentData, updated: true, offline: false };
        return _memStaticResult;
      } catch (err) {
        console.warn("[EN•joy] R2同期スキップ（キャッシュ継続）:", err.message);
        _memStaticResult = { data: currentData, updated: false, offline: false };
        return _memStaticResult;
      }
    })();

    try {
      return await _staticSyncInFlight;
    } finally {
      _staticSyncInFlight = null;
    }
  }

  // ---------------------------------------------------------
  // 4. A案：未実装テーブル用の単一仮ストア（本番に架空データ0件）
  // ---------------------------------------------------------
  function createEmptyDraftStore() {
    return {
      marche_products: [],
      enlab_rooms: [],
      notifications: [],
      poll_votes: {},
      daily_stamps: {
        current: 0,
        goal: 7,
        totalCount: 0,
        lastStampDate: "",
        rewards: []
      },
      affiliate_50: {
        rakutenId: "",
        amazonTag: "",
        totalClicks: 0,
        totalEarnedYen: 0
      },
      user_mode: "maker"
    };
  }

  let _draftCache = null;

  function loadDraftStore() {
    if (_draftCache) return _draftCache;
    const empty = createEmptyDraftStore();
    try {
      const raw = localStorage.getItem(CFG.PREF_KEYS.DRAFT_STORE);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !SEC.hasDangerousKeys(parsed)) {
          _draftCache = {
            ...empty,
            ...parsed,
            daily_stamps: { ...empty.daily_stamps, ...(parsed.daily_stamps || {}) },
            affiliate_50: { ...empty.affiliate_50, ...(parsed.affiliate_50 || {}) }
          };
          return _draftCache;
        }
      }
    } catch {
      /* ignore */
    }
    _draftCache = empty;
    return _draftCache;
  }

  function saveDraftStoreNow() {
    if (ENV.isDemoMode() || !_draftCache) return;
    try {
      localStorage.setItem(CFG.PREF_KEYS.DRAFT_STORE, JSON.stringify(_draftCache));
    } catch {
      /* ignore */
    }
  }

  // iOS PWA 対策：画面離脱・非表示時に即時保存
  window.addEventListener("pagehide", saveDraftStoreNow);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") saveDraftStoreNow();
  });

  // ---------------------------------------------------------
  // 5. 端末表示設定（文字サイズ・エンちゃん標準ON・ドット）
  // ---------------------------------------------------------
  function getPreferences() {
    if (ENV.isDemoMode() && window.ENJOY_DEMO_DB?.getPreferences) {
      return window.ENJOY_DEMO_DB.getPreferences();
    }
    let font = "normal";
    let enchan = "lively"; // 確定仕様：エンちゃんは標準ON
    try {
      const f = localStorage.getItem(CFG.PREF_KEYS.FONT);
      if (f === "normal" || f === "large") font = f;
      const e = localStorage.getItem(CFG.PREF_KEYS.ENCHAN);
      if (e === "lively" || e === "nest_only" || e === "simple") enchan = e;
    } catch {
      /* ignore */
    }
    return { font, enchan };
  }

  function setFontSize(mode) {
    const safe = mode === "large" ? "large" : "normal";
    if (ENV.isDemoMode() && window.ENJOY_DEMO_DB?.setFontSize) {
      window.ENJOY_DEMO_DB.setFontSize(safe);
    } else {
      try {
        localStorage.setItem(CFG.PREF_KEYS.FONT, safe);
      } catch {
        /* ignore */
      }
    }
    document.documentElement.setAttribute("data-font", safe);
    return safe;
  }

  function setEnchanMode(mode) {
    const safe = ["lively", "nest_only", "simple"].includes(mode) ? mode : "lively";
    if (ENV.isDemoMode() && window.ENJOY_DEMO_DB?.setEnchanMode) {
      window.ENJOY_DEMO_DB.setEnchanMode(safe);
    } else {
      try {
        localStorage.setItem(CFG.PREF_KEYS.ENCHAN, safe);
      } catch {
        /* ignore */
      }
    }
    return safe;
  }

  function getTabDots() {
    if (ENV.isDemoMode() && window.ENJOY_DEMO_DB?.getTabDots) {
      return { ...window.ENJOY_DEMO_DB.getTabDots(), home: false };
    }
    const base = { home: false, community: false, enlab: false, season: false, marche: false };
    try {
      const saved = JSON.parse(localStorage.getItem(CFG.PREF_KEYS.TAB_DOTS) || "null");
      if (saved && typeof saved === "object") {
        return {
          home: false, // 守り事：ホームには点けない
          community: Boolean(saved.community),
          enlab: Boolean(saved.enlab),
          season: Boolean(saved.season),
          marche: Boolean(saved.marche)
        };
      }
    } catch {
      /* ignore */
    }
    return base;
  }

  function clearTabDot(tabId) {
    if (!tabId || tabId === "home") return getTabDots();
    if (ENV.isDemoMode() && window.ENJOY_DEMO_DB?.clearTabDot) {
      return window.ENJOY_DEMO_DB.clearTabDot(tabId);
    }
    const dots = getTabDots();
    if (Object.prototype.hasOwnProperty.call(dots, tabId)) {
      dots[tabId] = false;
      try {
        localStorage.setItem(CFG.PREF_KEYS.TAB_DOTS, JSON.stringify(dots));
      } catch {
        /* ignore */
      }
    }
    return dots;
  }

  // ---------------------------------------------------------
  // 6. 認証・プロフィール（本番：users_profiles）
  // ---------------------------------------------------------
  let _sessionUser = null;
  let _currentProfile = null;

  async function refreshSessionAndProfile() {
    if (ENV.isDemoMode() && window.ENJOY_DEMO_DB) {
      _sessionUser = window.ENJOY_DEMO_DB.getSessionUser();
      _currentProfile = window.ENJOY_DEMO_DB.getProfile();
      return { user: _sessionUser, profile: _currentProfile };
    }

    const sb = getSupabase();
    if (!sb) return { user: null, profile: null };

    try {
      const { data } = await sb.auth.getSession();
      _sessionUser = data?.session?.user || null;
      if (!_sessionUser) {
        _currentProfile = null;
        return { user: null, profile: null };
      }
      const { data: prof } = await sb
        .from(CFG.TABLES.PROFILES)
        .select("*")
        .eq("user_id", _sessionUser.id)
        .maybeSingle();

      _currentProfile = prof || {
        user_id: _sessionUser.id,
        display_name: _sessionUser.email ? _sessionUser.email.split("@")[0] : "メンバー",
        public_area: "",
        bio: "",
        map_visible: true,
        is_admin: false,
        diag_type: ""
      };
      return { user: _sessionUser, profile: _currentProfile };
    } catch (err) {
      console.warn("[EN•joy] セッション確認スキップ:", err.message);
      return { user: null, profile: null };
    }
  }

  async function updateProfileSettings(patch) {
    if (ENV.isDemoMode() && window.ENJOY_DEMO_DB?.updateProfile) {
      _currentProfile = window.ENJOY_DEMO_DB.updateProfile(patch);
      return { ok: true, profile: _currentProfile };
    }

    const draft = loadDraftStore();
    if (patch.user_mode) {
      draft.user_mode = patch.user_mode === "buyer" ? "buyer" : "maker";
      saveDraftStoreNow();
    }

    const sb = getSupabase();
    if (!sb || !_sessionUser) {
      return { ok: true, profile: _currentProfile, localOnly: true };
    }

    const safePayload = { user_id: _sessionUser.id };
    if (typeof patch.map_visible === "boolean") safePayload.map_visible = patch.map_visible;
    if (typeof patch.display_name === "string") {
      safePayload.display_name = SEC.sanitizePlainText(patch.display_name, 40);
    }
    if (typeof patch.public_area === "string") {
      safePayload.public_area = SEC.sanitizePlainText(patch.public_area, 40);
    }

    try {
      const { data, error } = await sb
        .from(CFG.TABLES.PROFILES)
        .upsert(safePayload, { onConflict: "user_id" })
        .select()
        .maybeSingle();
      if (error) throw error;
      _currentProfile = data || { ..._currentProfile, ...safePayload };
      return { ok: true, profile: _currentProfile };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }

  async function sendMagicLink(email) {
    if (ENV.isDemoMode()) return { ok: false, error: "デモモードではログイン不要です" };
    const sb = getSupabase();
    if (!sb) return { ok: false, error: "クラウド接続が初期化されていません" };
    const cleanEmail = String(email || "").trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      return { ok: false, error: "正しいメールアドレスを入力してください" };
    }
    const { error } = await sb.auth.signInWithOtp({
      email: cleanEmail,
      options: { emailRedirectTo: window.location.origin + window.location.pathname }
    });
    return error ? { ok: false, error: error.message } : { ok: true };
  }

  async function signInWithGoogle() {
    if (ENV.isDemoMode()) return { ok: false, error: "デモモードではログイン不要です" };
    const sb = getSupabase();
    if (!sb) return { ok: false, error: "クラウド接続が初期化されていません" };
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + window.location.pathname }
    });
    return error ? { ok: false, error: error.message } : { ok: true };
  }

  // ---------------------------------------------------------
  // 7. ホーム画面「3段の棚」データ取得・投票・スタンプ
  // ---------------------------------------------------------
  function todayYmd() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function resolveR2AssetUrl(pathOrUrl) {
    const raw = String(pathOrUrl || "").trim();
    if (!raw) return "";
    if (/^https?:\/\//i.test(raw)) return SEC.sanitizeUrl(raw);
    const base = CFG.R2_PUBLIC_BASE_URL.replace(/\/$/, "");
    return `${base}/${raw.replace(/^\/+/, "")}`;
  }

  function pickMorningSeasonFromR2(staticData, officialPhoto) {
    const feed = staticData?.dailyFeed;
    const seasonalRaw = staticData?.seasonal;
    const monthNow = new Date().getMonth() + 1;

    // 優先1: enjoy_daily_feed.json の今朝の旬
    const feedItem =
      feed?.morning_season ||
      feed?.seasonal_highlight ||
      (Array.isArray(feed?.seasonal_items) ? feed.seasonal_items[0] : null) ||
      (Array.isArray(feed?.seasonal) ? feed.seasonal[0] : null);

    if (feedItem) {
      const img =
        officialPhoto?.image_url ||
        resolveR2AssetUrl(feedItem.image_url || feedItem.image || feedItem.photo || "");
      return {
        id: feedItem.id || "r2-morning",
        title: feedItem.name || feedItem.title || "今朝の旬食材",
        note: feedItem.note || feedItem.summary || feedItem.description || feedItem.nutrition_summary || "",
        tag: feedItem.season_label || `${monthNow}月の旬`,
        imageUrl: img
      };
    }

    // 優先2: enjoy_seasonal_master.json の当月食材
    const list = Array.isArray(seasonalRaw) ? seasonalRaw : (seasonalRaw?.items || []);
    const matched =
      list.find((it) => Array.isArray(it.months) && it.months.includes(monthNow)) ||
      list[0] ||
      null;

    if (matched) {
      const img =
        officialPhoto?.image_url ||
        resolveR2AssetUrl(matched.image_url || matched.image || matched.webp_path || "");
      return {
        id: matched.id || "r2-master",
        title: matched.name || matched.title || "今月の旬食材",
        note: matched.short_note || matched.description || matched.nutrition || "",
        tag: `${monthNow}月の旬`,
        imageUrl: img
      };
    }

    // 優先3: Supabase official 旬写真
    if (officialPhoto) {
      return {
        id: officialPhoto.id,
        title: officialPhoto.target_name || "みんなの旬写真",
        note: officialPhoto.caption || "",
        tag: officialPhoto.season_label || `${monthNow}月の旬`,
        imageUrl: officialPhoto.image_url || ""
      };
    }

    return null;
  }

  function pickTodayPollFromR2(staticData, myVoteMap) {
    const feed = staticData?.dailyFeed;
    const rawPoll =
      feed?.today_poll ||
      (Array.isArray(feed?.daily_polls) ? feed.daily_polls[0] : null) ||
      (Array.isArray(feed?.polls) ? feed.polls[0] : null);

    if (!rawPoll || !Array.isArray(rawPoll.options) || rawPoll.options.length < 2) {
      return null;
    }

    const pollId = String(rawPoll.id || `poll-${todayYmd()}`);
    const myChoice = myVoteMap[pollId] || null;
    const options = rawPoll.options.slice(0, 2).map((opt, idx) => {
      const key = String(opt.key || (idx === 0 ? "A" : "B"));
      const baseCount = Number(opt.count || opt.votes || 0);
      return {
        key,
        label: String(opt.label || opt.text || `選択肢${key}`),
        count: baseCount + (myChoice === key ? 1 : 0)
      };
    });

    return {
      id: pollId,
      question: String(rawPoll.question || rawPoll.title || "今日の2択アンケート"),
      options,
      myChoice
    };
  }

  async function getHomeData() {
    if (ENV.isDemoMode() && window.ENJOY_DEMO_DB?.getHomeData) {
      return window.ENJOY_DEMO_DB.getHomeData();
    }

    const [{ data: staticData }, officialPhoto] = await Promise.all([
      syncStaticData(),
      fetchLatestOfficialSeasonPhoto()
    ]);

    const draft = loadDraftStore();

    // 1段目：今朝の旬（R2 ＋ Supabase official 写真）
    const season = pickMorningSeasonFromR2(staticData, officialPhoto);

    // 2段目：縁から生まれた、ひと品（商品優先 → 発売前は公開中の enLAB ストーリー → 0件は null）
    let story = null;
    if (draft.marche_products.length > 0) {
      const p = draft.marche_products[0];
      story = {
        id: p.id,
        statusType: "product",
        badge: "マルシェで販売中",
        title: p.title,
        makers: p.makers || "",
        storyText: p.storyText || "",
        imageUrl: p.imageUrl || "",
        targetTab: "marche"
      };
    } else {
      const pubLab = draft.enlab_rooms.find((r) => r && r.fanPublic && r.publicStory);
      if (pubLab) {
        story = {
          id: pubLab.id,
          statusType: "enlab",
          badge: "enLAB で誕生中",
          title: pubLab.title,
          makers: pubLab.makers || "",
          storyText: pubLab.publicStory,
          imageUrl: pubLab.imageUrl || "",
          targetTab: "enlab"
        };
      }
    }

    // 3段目：今日の参加イベント（2択 ＋ スタンプ進捗）
    const poll = pickTodayPollFromR2(staticData, draft.poll_votes);
    const st = draft.daily_stamps;
    const stamp = {
      current: st.current,
      goal: st.goal || 7,
      totalCount: st.totalCount,
      stampedToday: st.lastStampDate === todayYmd(),
      rewards: Array.isArray(st.rewards) ? st.rewards : []
    };

    return {
      season,
      story,
      event: { poll, stamp }
    };
  }

  async function fetchLatestOfficialSeasonPhoto() {
    const sb = getSupabase();
    if (!sb || !navigator.onLine) return null;
    try {
      const { data } = await sb
        .from(CFG.TABLES.SEASON_PHOTOS)
        .select("id, target_name, season_label, image_url, caption")
        .eq("status", "official")
        .order("votes_count", { ascending: false })
        .limit(1);
      return Array.isArray(data) && data.length ? data[0] : null;
    } catch {
      return null;
    }
  }

  async function voteDailyPoll(pollId, choiceKey) {
    if (ENV.isDemoMode() && window.ENJOY_DEMO_DB?.voteDailyPoll) {
      return window.ENJOY_DEMO_DB.voteDailyPoll(pollId, choiceKey);
    }

    const draft = loadDraftStore();
    draft.poll_votes[pollId] = choiceKey;

    // スタンプ加算（1日1回）
    const today = todayYmd();
    let rewardedNow = false;
    if (draft.daily_stamps.lastStampDate !== today) {
      draft.daily_stamps.lastStampDate = today;
      draft.daily_stamps.totalCount += 1;
      draft.daily_stamps.current += 1;
      if (draft.daily_stamps.current >= draft.daily_stamps.goal) {
        draft.daily_stamps.current = 0;
        draft.daily_stamps.rewards.unshift({
          id: "rw-" + Date.now(),
          title: "7スタンプ達成特典（試食・優先案内枠）",
          date: today,
          status: "利用可能"
        });
        rewardedNow = true;
      }
    }
    saveDraftStoreNow();

    // ログイン済みなら Supabase research_votes へ保存
    const sb = getSupabase();
    if (sb && _sessionUser) {
      try {
        await sb.from(CFG.TABLES.RESEARCH_VOTES).upsert(
          { poll_id: pollId, user_id: _sessionUser.id, choice_key: choiceKey },
          { onConflict: "poll_id,user_id" }
        );
      } catch (err) {
        console.warn("[EN•joy] 投票クラウド同期スキップ:", err.message);
      }
    }

    const homeData = await getHomeData();
    return { ok: true, rewardedNow, event: homeData.event };
  }

  // ---------------------------------------------------------
  // 8. お知らせ ＆ 50:50アフィリエイト設定（右上メニュー）
  // ---------------------------------------------------------
  function getNotifications() {
    if (ENV.isDemoMode() && window.ENJOY_DEMO_DB?.getNotifications) {
      return window.ENJOY_DEMO_DB.getNotifications();
    }
    return loadDraftStore().notifications;
  }

  function markNotificationRead(id) {
    if (ENV.isDemoMode() && window.ENJOY_DEMO_DB?.markNotificationRead) {
      return window.ENJOY_DEMO_DB.markNotificationRead(id);
    }
    const draft = loadDraftStore();
    const target = draft.notifications.find((n) => n.id === id);
    if (target) target.unread = false;
    saveDraftStoreNow();
    return draft.notifications;
  }

  function markAllNotificationsRead() {
    if (ENV.isDemoMode() && window.ENJOY_DEMO_DB?.markAllNotificationsRead) {
      return window.ENJOY_DEMO_DB.markAllNotificationsRead();
    }
    const draft = loadDraftStore();
    draft.notifications.forEach((n) => {
      n.unread = false;
    });
    saveDraftStoreNow();
    return draft.notifications;
  }

  function getAffiliate50() {
    if (ENV.isDemoMode() && window.ENJOY_DEMO_DB?.getAffiliate50) {
      return window.ENJOY_DEMO_DB.getAffiliate50();
    }
    return { ...loadDraftStore().affiliate_50 };
  }

  function saveAffiliate50(payload) {
    const clean = {
      rakutenId: SEC.sanitizePlainText(payload?.rakutenId || "", 80),
      amazonTag: SEC.sanitizePlainText(payload?.amazonTag || "", 80)
    };
    if (ENV.isDemoMode() && window.ENJOY_DEMO_DB?.saveAffiliate50) {
      return window.ENJOY_DEMO_DB.saveAffiliate50(clean);
    }
    const draft = loadDraftStore();
    draft.affiliate_50 = { ...draft.affiliate_50, ...clean };
    saveDraftStoreNow();
    return { ...draft.affiliate_50 };
  }

  // ---------------------------------------------------------
  // 9. 画像アップロード（WebP変換＋EXIF除去）／受取パス（24h TTL）
  // ---------------------------------------------------------
  async function uploadSafeWebP(file, storagePath) {
    if (ENV.isDemoMode()) {
      return { ok: false, error: "デモモードでは画像アップロードできません" };
    }
    const sb = getSupabase();
    if (!sb || !_sessionUser) {
      return { ok: false, error: "アップロードするにはログインが必要です" };
    }
    const { blob } = await SEC.convertImageToSafeWebP(file);
    const { error } = await sb.storage.from(CFG.STORAGE_BUCKET).upload(storagePath, blob, {
      contentType: "image/webp",
      upsert: true
    });
    if (error) return { ok: false, error: error.message };
    const { data } = sb.storage.from(CFG.STORAGE_BUCKET).getPublicUrl(storagePath);
    return { ok: true, url: data?.publicUrl || "" };
  }

  async function saveTempPickupPass(orderId, passObj, expireAtIso) {
    const expireAt =
      expireAtIso || new Date(Date.now() + CFG.LIMITS.TEMP_PASS_TTL_MS).toISOString();
    return idbSet(IDB_STORES.PASS, orderId, { ...passObj, expireAt });
  }

  async function getTempPickupPass(orderId) {
    const item = await idbGet(IDB_STORES.PASS, orderId);
    if (!item) return null;
    if (Date.now() > new Date(item.expireAt).getTime()) {
      await idbDelete(IDB_STORES.PASS, orderId);
      return null;
    }
    return item;
  }

  async function purgeTempPickupPass(orderId) {
    return idbDelete(IDB_STORES.PASS, orderId);
  }

  // ---------------------------------------------------------
  // 10. 安全なキャッシュ掃除（sb-* 保護） ＆ ログアウト（機密即パージ）
  // ---------------------------------------------------------
  async function resetLocalCachesOnly() {
    if (ENV.isDemoMode()) {
      window.location.reload();
      return;
    }
    _memStaticResult = null;
    _draftCache = null;

    // 許可外キーと仮ストアを掃除（Supabase 認証トークン sb-* は絶対保護）
    SEC.sweepLegacyLocalStorage();
    try {
      localStorage.removeItem(CFG.PREF_KEYS.DRAFT_STORE);
      localStorage.removeItem(CFG.PREF_KEYS.TAB_DOTS);
    } catch {
      /* ignore */
    }

    await idbClear(IDB_STORES.STATIC);
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    window.location.reload();
  }

  async function secureLogout() {
    if (ENV.isDemoMode()) {
      window.location.reload();
      return;
    }
    const sb = getSupabase();
    if (sb) {
      await sb.auth.signOut().catch(() => {});
    }
    await idbClear(IDB_STORES.OFFLINE);
    await idbClear(IDB_STORES.PASS);
    _sessionUser = null;
    _currentProfile = null;
    window.location.reload();
  }

  // ---------------------------------------------------------
  // 11. 起動初期化
  // ---------------------------------------------------------
  async function init() {
    // 初期表示設定を即時反映
    const prefs = getPreferences();
    document.documentElement.setAttribute("data-font", prefs.font);

    // 本番モードのみ、旧バージョンの残留 localStorage キーを自動掃除（sb-* は保護）
    if (!ENV.isDemoMode()) {
      SEC.sweepLegacyLocalStorage();
    }

    await refreshSessionAndProfile();
    return {
      demo: ENV.isDemoMode(),
      user: _sessionUser,
      profile: _currentProfile,
      prefs
    };
  }

  window.ENJOY_STORE = Object.freeze({
    init,
    isDemo: () => ENV.isDemoMode(),
    getSessionUser: () => _sessionUser,
    getProfile: () => _currentProfile,
    getUserMode: () => (ENV.isDemoMode() ? window.ENJOY_DEMO_DB.getUserMode() : loadDraftStore().user_mode),
    refreshSessionAndProfile,
    updateProfileSettings,
    sendMagicLink,
    signInWithGoogle,
    syncStaticData,
    getHomeData,
    voteDailyPoll,
    getPreferences,
    setFontSize,
    setEnchanMode,
    getTabDots,
    clearTabDot,
    getNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    getAffiliate50,
    saveAffiliate50,
    uploadSafeWebP,
    saveOfflineShopping: (data) => idbSet(IDB_STORES.OFFLINE, "shopping_list", data),
    getOfflineShopping: () => idbGet(IDB_STORES.OFFLINE, "shopping_list"),
    saveTempPickupPass,
    getTempPickupPass,
    purgeTempPickupPass,
    resetLocalCachesOnly,
    secureLogout
  });
})();