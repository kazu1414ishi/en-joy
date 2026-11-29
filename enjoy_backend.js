// enjoy_backend.js
(function () {
  const cfg = window.ENJOY_CONFIG;
  if (!cfg) {
    console.error("[EN•joy] enjoy_config.js が先に読み込まれていません");
    return;
  }

  // 1. Supabase クライアント初期化
  const supabaseClient = window.supabase.createClient(
    cfg.SUPABASE_URL,
    cfg.SUPABASE_ANON_KEY,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    }
  );

  // 2. Layer 3: IndexedDB ラッパー
  const DB_NAME = "enjoy_cache_db";
  const DB_VERSION = 1;
  const STORES = {
    STATIC: "static_json",
    OFFLINE: "offline_user",
    PASS: "temp_passes",
  };

  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        Object.values(STORES).forEach((name) => {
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
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbSet(storeName, key, val) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).put(val, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function idbClear(storeName) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  // 3. R2 静的データ 3層キャッシュ同期（重複通信ガード付き）
  let _memSyncResult = null;
  let _syncInFlight = null;

  async function syncStaticData(options = {}) {
    const force = Boolean(options.force);
    if (!force && _memSyncResult) {
      return _memSyncResult;
    }
    if (!force && _syncInFlight) {
      return _syncInFlight;
    }

    _syncInFlight = (async () => {
      const base = cfg.R2_PUBLIC_BASE_URL.replace(/\/$/, "");
      const localVer = await idbGet(STORES.STATIC, "__version_manifest__");

      let currentData = {
        seasonal: await idbGet(STORES.STATIC, "enjoy_seasonal_master"),
        recipesIndex:
          (await idbGet(STORES.STATIC, "recipes_index")) ||
          (await idbGet(STORES.STATIC, "enjoy_recipes_db")),
        dailyFeed: await idbGet(STORES.STATIC, "enjoy_daily_feed"),
      };

      if (!navigator.onLine) {
        console.info("[EN•joy] オフラインのためIndexedDBキャッシュを使用");
        _memSyncResult = { data: currentData, updated: false, offline: true };
        return _memSyncResult;
      }

      try {
        const res = await fetch(
          `${base}/version.json?t=${Math.floor(Date.now() / 60000)}`,
          { cache: "no-store" }
        );
        if (!res.ok) throw new Error(`version.json HTTP ${res.status}`);
        const remoteVer = await res.json();

        const hasCoreData = Boolean(currentData.seasonal);
        if (
          !force &&
          localVer &&
          localVer.version === remoteVer.version &&
          hasCoreData
        ) {
          _memSyncResult = { data: currentData, updated: false, offline: false };
          return _memSyncResult;
        }

        const targets = [
          { keys: ["enjoy_seasonal_master"], storeKey: "enjoy_seasonal_master", prop: "seasonal" },
          { keys: ["recipes_index", "enjoy_recipes_db"], storeKey: "recipes_index", prop: "recipesIndex" },
          { keys: ["enjoy_daily_feed"], storeKey: "enjoy_daily_feed", prop: "dailyFeed" },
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
            await idbSet(STORES.STATIC, storeKey, json);
            currentData[prop] = json;
          })
        );

        await idbSet(STORES.STATIC, "__version_manifest__", remoteVer);
        console.info("[EN•joy] R2最新データを同期完了:", remoteVer.version);
        _memSyncResult = { data: currentData, updated: true, offline: false };
        return _memSyncResult;
      } catch (err) {
        console.warn("[EN•joy] R2同期スキップ（キャッシュ継続）:", err.message);
        _memSyncResult = { data: currentData, updated: false, offline: false };
        return _memSyncResult;
      }
    })();

    try {
      return await _syncInFlight;
    } finally {
      _syncInFlight = null;
    }
  }

  // 4. 受け取りパス（RESERVED_ONLY）の期限付き一時保存＆強制消去
  async function saveTempPickupPass(orderId, passObj, expireAtIso) {
    await idbSet(STORES.PASS, orderId, {
      ...passObj,
      expireAt: expireAtIso || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    });
  }

  async function getTempPickupPass(orderId) {
    const item = await idbGet(STORES.PASS, orderId);
    if (!item) return null;
    if (Date.now() > new Date(item.expireAt).getTime()) {
      await purgeTempPickupPass(orderId);
      return null;
    }
    return item;
  }

  async function purgeTempPickupPass(orderId) {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORES.PASS, "readwrite");
      tx.objectStore(STORES.PASS).delete(orderId);
      tx.oncomplete = () => resolve(true);
    });
  }

  // 5. ログアウト＆キャッシュリセット
  async function secureLogout() {
    await supabaseClient.auth.signOut();
    await idbClear(STORES.OFFLINE);
    await idbClear(STORES.PASS);
    window.location.reload();
  }

  async function hardResetCache() {
    _memSyncResult = null;
    await idbClear(STORES.STATIC);
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    window.location.reload();
  }

  // 6. 画面表示用データ取得ヘルパー（旬一覧・レシピ一覧・日次フィード）
  async function getSeasonalItems() {
    const { data } = await syncStaticData();
    const raw = data?.seasonal;
    if (!raw) return [];
    return Array.isArray(raw) ? raw : (raw.items || []);
  }

  async function getRecipesIndex() {
    const { data } = await syncStaticData();
    const raw = data?.recipesIndex;
    if (!raw) return [];
    return Array.isArray(raw) ? raw : (raw.recipes_index || raw.recipes || []);
  }

  async function getDailyFeed() {
    const { data } = await syncStaticData();
    return data?.dailyFeed || null;
  }

  window.ENJOY_API = {
    sb: supabaseClient,
    syncStaticData,
    getSeasonalItems,
    getRecipesIndex,
    getDailyFeed,
    saveOfflineShopping: (data) => idbSet(STORES.OFFLINE, "shopping_list", data),
    getOfflineShopping: () => idbGet(STORES.OFFLINE, "shopping_list"),
    saveTempPickupPass,
    getTempPickupPass,
    purgeTempPickupPass,
    secureLogout,
    hardResetCache,
  };
})();